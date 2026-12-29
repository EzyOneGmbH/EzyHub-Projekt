import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cacheGet, cachePut } from "./rangeStore";

// Browser-Zwischenspeicher (06.10.2026, Volkan: «lokal zwischenspeichern, damit
// alles schneller lädt»): der letzte Stand je Kunde/Messart wird sofort gezeigt,
// die Datenbank-Abfrage läuft still dahinter. Sehr grosse Läufe bleiben draussen,
// damit der Speicher (~5 MB) nicht überläuft.
const LS_MAX_ZEICHEN = 250_000;
function speichereLauf(key: string, run: LatestRun) {
  try {
    if (JSON.stringify(run).length <= LS_MAX_ZEICHEN) cachePut(key, run);
  } catch {
    /* best effort */
  }
}

const isUuid = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ""));

export type LatestRun = {
  id: string;
  audit_type: string;
  status: string;
  result: any;
  created_at: string;
} | null;

// Sitzungs-Cache (2026-07-21): audit_runs-Zeilen (z. B. rankings) ändern sich
// höchstens einmal je Messlauf — Tab-/Kunden-Wechsel innerhalb weniger Minuten
// müssen nicht erneut abfragen. Kurzer TTL, damit frische Pushes zeitnah sichtbar sind.
const RUN_CACHE = new Map<string, { at: number; run: LatestRun }>();
const RUN_CACHE_TTL_MS = 3 * 60 * 1000;

// Zeitraum-Anbindung (Volkan 22.08.): der gewählte Zeitraum soll die Bereiche
// aus den GESPEICHERTEN Messläufen bedienen — `until` wählt den letzten Lauf
// zum Ende des Zeitraums statt stur den neuesten. Ein Zeitraum, der heute
// endet (alle Presets), verhält sich exakt wie zuvor; nur historische eigene
// Zeiträume springen auf den damaligen Stand. Kein `until`/heute → Cache-Key
// "latest" (unverändert).
const untilKey = (until?: Date | null): string => {
  if (!until || !(until instanceof Date) || isNaN(until.getTime())) return "latest";
  const heute = new Date();
  const key = `${until.getFullYear()}-${until.getMonth() + 1}-${until.getDate()}`;
  const heuteKey = `${heute.getFullYear()}-${heute.getMonth() + 1}-${heute.getDate()}`;
  return key === heuteKey ? "latest" : key;
};
const untilKeyIso = (endKey: string): string => {
  const [y, m, d] = endKey.split("-").map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
};

export type Naeherung = {
  /** true = der Lauf liegt INNERHALB des gewaehlten Zeitraums (bzw. Zeitraum endet heute). */
  exakt: boolean;
  /** Messdatum des angezeigten Laufs (YYYY-MM-DD) */
  standDatum: string | null;
  /** Abstand des Laufs zum Zeitraum-Ende in Tagen (0 = am Ende gemessen) */
  abstandTage: number | null;
};

/**
 * Latest succeeded audit_runs row of a given audit_type for a client.
 * Optionales `until`: letzter Lauf bis zum Ende dieses Tages (Zeitraum-Ende).
 * Optionales `from` (13.09.2026): Zeitraum-Anfang — liegt der gefundene Lauf
 * VOR dem Zeitraum, wird er weiterhin geliefert, aber als Naeherung markiert
 * (naeherung.exakt=false), damit die UI das sichtbar macht statt still einen
 * ungefaehr passenden Snapshot als Stand des Zeitraums auszugeben.
 */
export function useEzyLatestRun(
  clientId: string | undefined,
  auditType: string,
  until?: Date | null,
  from?: Date | null,
): {
  run: LatestRun;
  loading: boolean;
  refresh: (force?: boolean) => Promise<void>;
  naeherung: Naeherung;
} {
  const [run, setRun] = useState<LatestRun>(null);
  const [loading, setLoading] = useState(false);
  const endKey = untilKey(until);
  const naeherung: Naeherung = (() => {
    if (!run) return { exakt: true, standDatum: null, abstandTage: null };
    const runMs = Date.parse(run.created_at);
    const standDatum = Number.isFinite(runMs) ? new Date(runMs).toISOString().slice(0, 10) : null;
    const endeMs = endKey === "latest" ? Date.now() : Date.parse(untilKeyIso(endKey)) || Date.now();
    const abstandTage = Number.isFinite(runMs)
      ? Math.max(0, Math.floor((endeMs - runMs) / 864e5))
      : null;
    const fromMs =
      from instanceof Date && !isNaN(from.getTime())
        ? new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
        : null;
    const exakt =
      endKey === "latest" || fromMs == null || !Number.isFinite(runMs) || runMs >= fromMs;
    return { exakt, standDatum, abstandTage };
  })();

  // force === true (strikt, damit onClick-Events nicht als force zaehlen)
  // umgeht den Sitzungs-Cache — fuer den "Aktualisieren"-Button der DataStatus-Leiste.
  const refresh = useCallback(
    async (force?: boolean) => {
      if (!clientId || !isUuid(clientId)) {
        setRun(null);
        return;
      }
      const cacheId = `${clientId}|${auditType}|${endKey}`;
      const hit = force === true ? undefined : RUN_CACHE.get(cacheId);
      if (hit && Date.now() - hit.at < RUN_CACHE_TTL_MS) {
        setRun(hit.run);
        return;
      }
      const lsKey = `run:${cacheId}`;
      const gespeichert = force === true ? null : cacheGet(lsKey);
      if (gespeichert) setRun(gespeichert.data as LatestRun);
      setLoading(!gespeichert); // mit gespeichertem Stand kein Ladebalken
      try {
        let q = supabase
          .from("audit_runs")
          .select("id, audit_type, status, result, created_at")
          .eq("client_id", clientId)
          .eq("audit_type", auditType)
          .eq("status", "succeeded");
        if (endKey !== "latest") q = q.lte("created_at", untilKeyIso(endKey));
        const { data } = await q.order("created_at", { ascending: false }).limit(1).maybeSingle();
        const row = (data as LatestRun) || null;
        RUN_CACHE.set(cacheId, { at: Date.now(), run: row });
        speichereLauf(lsKey, row);
        setRun(row);
      } catch {
        if (!gespeichert) setRun(null);
      } finally {
        setLoading(false);
      }
    },
    [clientId, auditType, endKey],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { run, loading, refresh, naeherung };
}

/** Extract SEO KPIs from an Ahrefs overview audit_runs.result. */
export function ahrefsKpisFromResult(result: any): {
  traffic: number;
  keywords: number;
  score: number;
  visibility: number;
  /** Land des Sistrix-Index (30.09.2026, «ch» wenn nicht gespeichert). */
  visibilityLand: string;
  backlinks: number;
} {
  const r = result || {};
  // Ahrefs API nests as { domain_rating: { domain_rating: { domain_rating: 26.0, ahrefs_rank: ... } } }
  // DataForSEO (source:"dataforseo", seit 06.08.2026): { domain_rating: { rank },
  //   backlinks_stats: { backlinks, referring_domains }, metrics: { organic_traffic_etv, organic_keywords } }
  const drNode = r.domain_rating?.domain_rating ?? r.domain_rating ?? {};
  const dr =
    (typeof drNode === "number" ? drNode : drNode?.domain_rating) ??
    r.domain_rating?.domain?.domain_rating ??
    r.domain_rating?.rank ??
    0;
  const m = r.metrics?.metrics ?? r.metrics ?? {};
  // backlinks-stats: Ahrefs { metrics: { all_time, live, live_refdomains } } | DFS { backlinks, referring_domains }
  const bl = r.backlinks_stats?.metrics ?? r.backlinks_stats ?? {};
  return {
    traffic:
      Number(m.org_traffic ?? m.paid_traffic ?? 0) ||
      Math.round(Number(m.organic_traffic_etv ?? 0)) ||
      0,
    keywords: Number(m.org_keywords ?? m.paid_keywords ?? m.organic_keywords ?? 0) || 0,
    score: Number(dr) || 0,
    // Visibility = Sistrix-Sichtbarkeitsindex (seit 11.09.2026, result.sistrix);
    // aeltere Laeufe ohne Sistrix-Feld liefern 0 -> Kachel zeigt «—».
    visibility: Number(r.sistrix?.visibility_index ?? 0) || 0,
    visibilityLand: String(r.sistrix?.country || "ch").toLowerCase(),
    backlinks: Number(bl.live ?? bl.all_time ?? bl.backlinks ?? 0) || 0,
  };
}

/**
 * Weekly referring-domains trend from a backlink overview result.
 * Ahrefs refdomains-history: { refdomains: [{ date, refdomains }] }.
 * DataForSEO (seit 06.08.2026): { items: [{ date, referring_domains, backlinks }] }.
 */
export function ahrefsRefdomainsSeriesFromResult(
  result: any,
): Array<{ date: string; refdomains: number }> {
  const rows = result?.refdomains_history?.refdomains ?? result?.refdomains_history?.items;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row: any) => ({
      date: String(row?.date ?? "").slice(0, 10),
      refdomains: Number(row?.refdomains ?? row?.referring_domains ?? 0) || 0,
    }))
    .filter((row) => row.date);
}

/**
 * Ranking distribution buckets from a gsc_summary result's topQueries[].position.
 * Reflects the imported GSC top-keywords (not the full keyword universe).
 */
export function gscRankingDistributionFromResult(
  result: any,
): Array<{ name: string; value: number }> {
  const rows = Array.isArray(result?.topQueries) ? result.topQueries : [];
  const buckets = [
    { name: "Top 3", value: 0 },
    { name: "4–10", value: 0 },
    { name: "11–20", value: 0 },
    { name: "21–50", value: 0 },
    { name: "51–100", value: 0 },
  ];
  for (const q of rows) {
    const p = Number(q?.position ?? 0);
    if (p <= 0) continue;
    if (p <= 3) buckets[0].value++;
    else if (p <= 10) buckets[1].value++;
    else if (p <= 20) buckets[2].value++;
    else if (p <= 50) buckets[3].value++;
    else buckets[4].value++;
  }
  return buckets.filter((b) => b.value > 0);
}

/** Extract Conversion KPIs from a GA4 summary audit_runs.result. */
export function ga4KpisFromResult(result: any): {
  sessions: number;
  totalUsers: number;
  newUsers: number;
  engagedSessions: number;
  screenPageViews: number;
  bounceRate: number;
  averageSessionDuration: number;
  conversions: number;
  totalRevenue: number;
  series: Array<{ date: string; sessions: number; totalUsers: number; pageViews: number }>;
} {
  const m = result?.metrics || {};
  return {
    sessions: Number(m.sessions ?? 0) || 0,
    totalUsers: Number(m.totalUsers ?? 0) || 0,
    newUsers: Number(m.newUsers ?? 0) || 0,
    engagedSessions: Number(m.engagedSessions ?? 0) || 0,
    screenPageViews: Number(m.screenPageViews ?? 0) || 0,
    bounceRate: Number(m.bounceRate ?? 0) || 0,
    averageSessionDuration: Number(m.averageSessionDuration ?? 0) || 0,
    conversions: Number(m.conversions ?? 0) || 0,
    totalRevenue: Number(m.totalRevenue ?? 0) || 0,
    series: Array.isArray(result?.series) ? result.series : [],
  };
}

/** Extract Search Console KPIs from a gsc_summary audit_runs.result. */
export function gscKpisFromResult(result: any): {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
} {
  const m = result?.metrics || {};
  return {
    clicks: Number(m.clicks ?? 0) || 0,
    impressions: Number(m.impressions ?? 0) || 0,
    ctr: Number(m.ctr ?? 0) || 0,
    position: Number(m.position ?? 0) || 0,
    topQueries: Array.isArray(result?.topQueries) ? result.topQueries : [],
  };
}

/** Extract Core Web Vitals from a pagespeed audit_runs.result (field data, lab fallback). */
export function pagespeedKpisFromResult(result: any): {
  lcp: number | null;
  inp: number | null;
  cls: number | null;
  performanceScore: number | null;
} {
  const m = result?.metrics || {};
  const lcp = typeof m.lcp === "number" ? m.lcp : typeof m.lcpLab === "number" ? m.lcpLab : null;
  const cls = typeof m.cls === "number" ? m.cls : typeof m.clsLab === "number" ? m.clsLab : null;
  return {
    lcp,
    inp: typeof m.inp === "number" ? m.inp : null,
    cls,
    performanceScore: typeof m.performanceScore === "number" ? m.performanceScore : null,
  };
}

/** Extract GA4 traffic-intelligence from a ga4_traffic audit_runs.result. */
export function ga4TrafficFromResult(result: any): {
  channels: Array<{ channel: string; sessions: number }>;
  aiReferral: {
    sessions: number;
    users: number;
    bySource: Array<{ source: string; sessions: number; users: number }>;
  };
  googleVsAi: { google: number; ai: number; other: number; total: number };
  aiSeries: Array<{ date: string; aiSessions: number }>;
  topPages: Array<{ path: string; views: number }>;
  countries: Array<{ country: string; sessions: number }>;
  countriesOrganic: Array<{ country: string; countryId?: string; sessions: number }>;
} {
  const r = result || {};
  return {
    channels: Array.isArray(r.channels) ? r.channels : [],
    aiReferral: {
      sessions: Number(r.aiReferral?.sessions ?? 0) || 0,
      users: Number(r.aiReferral?.users ?? 0) || 0,
      bySource: Array.isArray(r.aiReferral?.bySource) ? r.aiReferral.bySource : [],
    },
    googleVsAi: {
      google: Number(r.googleVsAi?.google ?? 0) || 0,
      ai: Number(r.googleVsAi?.ai ?? 0) || 0,
      other: Number(r.googleVsAi?.other ?? 0) || 0,
      total: Number(r.googleVsAi?.total ?? 0) || 0,
    },
    aiSeries: Array.isArray(r.aiSeries) ? r.aiSeries : [],
    topPages: Array.isArray(r.topPages) ? r.topPages : [],
    countries: Array.isArray(r.countries) ? r.countries : [],
    countriesOrganic: Array.isArray(r.countriesOrganic) ? r.countriesOrganic : [],
  };
}

/** Extract GA4 conversion detail from a ga4_conversions audit_runs.result. */
export function ga4ConversionsFromResult(result: any): {
  breakdown: { phone: number; mail: number; maps: number; contact: number };
  /** Lead-Breakdown je GA4-Kanal (seit 01.10.2026; ältere Snapshots: null). */
  breakdownByChannel: Record<
    string,
    { phone?: number; mail?: number; maps?: number; contact?: number }
  > | null;
  events: Array<{ eventName: string; count: number }>;
  /** Ereignis × Kanal (seit 29.12.2026; ältere Snapshots: null). */
  eventsJeKanal: Array<{ eventName: string; channel: string; count: number }> | null;
  rows: Array<{
    date: string;
    eventName: string;
    description: string;
    country: string;
    source: string;
    device: string;
    channel?: string; // sessionDefaultChannelGroup (seit 31.08.; alte Snapshots ohne)
    count: number;
    value: number;
    transactionId?: string; // Käufe je Buchung (seit 23.12.2026)
    coupon?: string; // Promocode der Buchung
  }>;
  revenue: number;
  purchases: number;
  series: Array<{ date: string; conversions: number; revenue: number }>;
} {
  const r = result || {};
  const b = r.breakdown || {};
  return {
    breakdown: {
      phone: Number(b.phone ?? 0) || 0,
      mail: Number(b.mail ?? 0) || 0,
      maps: Number(b.maps ?? 0) || 0,
      contact: Number(b.contact ?? 0) || 0,
    },
    breakdownByChannel:
      r.breakdownByChannel && typeof r.breakdownByChannel === "object"
        ? r.breakdownByChannel
        : null,
    events: Array.isArray(r.events) ? r.events : [],
    eventsJeKanal: Array.isArray(r.eventsJeKanal) ? r.eventsJeKanal : null,
    rows: Array.isArray(r.rows) ? r.rows : [],
    revenue: Number(r.revenue ?? 0) || 0,
    purchases: Number(r.purchases ?? 0) || 0,
    series: Array.isArray(r.series) ? r.series : [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Health-Dekomposition (Dashboard-Ausbau 2026-07-11, WP4/A4.3 + B4).
// WICHTIG: Die Uebersicht hatte bisher KEINEN eigenen 0-100-Score; der bestehende
// Health-Score des Systems ist agent_runs.health_score (vom Agenten berechnet,
// Formel unveraendert/serverseitig). Diese Util AGGREGIERT NICHTS NEU — sie
// exponiert die real vorhandenen Teilmetriken als Komponenten-Chips und leitet
// deltaDriver aus dem Vergleich zum jeweils vorherigen Lauf ab.
// ─────────────────────────────────────────────────────────────────────────────

export type HealthComponents = {
  score: number | null; // letzter agent_runs.health_score (bestehende Groesse)
  components: Array<{ key: string; label: string; value: number | null; suffix: string }>;
  deltaDriver: string | null;
};

/** Pure Berechnung — gemeinsame Util, damit keine Duplikate in Tabs entstehen. */
export function computeHealthComponents(input: {
  score?: { cur: number | null; prev: number | null };
  pagespeed?: { cur: any; prev: any };
  ahrefs?: { cur: any; prev: any };
  gsc?: { cur: any; prev: any };
  canonry?: { cur: any; prev: any };
}): HealthComponents {
  const comp: HealthComponents["components"] = [];
  const drivers: Array<{ label: string; delta: number; hint: string }> = [];
  const push = (
    key: string,
    label: string,
    cur: number | null,
    prev: number | null,
    suffix: string,
    hint: string,
  ) => {
    if (cur == null) return;
    comp.push({ key, label, value: cur, suffix });
    if (prev != null && prev !== cur) drivers.push({ label, delta: cur - prev, hint });
  };
  const ps = (r: any) =>
    typeof r?.metrics?.performanceScore === "number" ? r.metrics.performanceScore : null;
  push("technik", "Technik", ps(input.pagespeed?.cur), ps(input.pagespeed?.prev), "/100", "CWV");
  const dr = (r: any) => {
    if (!r) return null;
    const k = ahrefsKpisFromResult(r);
    return k.score || null;
  };
  push("seo", "SEO", dr(input.ahrefs?.cur), dr(input.ahrefs?.prev), " DR", "Autoritaet");
  const clicks = (r: any) => (r ? Number(r?.metrics?.clicks ?? 0) || 0 : null);
  push("nachfrage", "Nachfrage", clicks(input.gsc?.cur), clicks(input.gsc?.prev), " Klicks", "GSC");
  const ki = (r: any) => (r ? aiVisibilityScoreFromResult(r).score : null);
  push("ki", "KI", ki(input.canonry?.cur), ki(input.canonry?.prev), "/100", "AI-Sichtbarkeit");

  let deltaDriver: string | null = null;
  const scoreCur = input.score?.cur ?? null;
  const scorePrev = input.score?.prev ?? null;
  const gesamt = scoreCur != null && scorePrev != null ? scoreCur - scorePrev : null;
  if (drivers.length) {
    drivers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const d = drivers[0];
    const sign = (n: number) =>
      n > 0 ? `+${Math.round(n * 10) / 10}` : `${Math.round(n * 10) / 10}`;
    deltaDriver =
      gesamt != null && gesamt !== 0
        ? `${sign(gesamt)} gesamt, davon ${sign(d.delta)} ${d.label} (${d.hint})`
        : `groesste Veraenderung: ${sign(d.delta)} ${d.label} (${d.hint})`;
  } else if (gesamt != null && gesamt !== 0) {
    deltaDriver = `${gesamt > 0 ? "+" : ""}${gesamt} gesamt`;
  }
  return { score: scoreCur, components: comp, deltaDriver };
}

/** Letzte 2 Laeufe je Typ + letzter Agent-Health-Score -> HealthComponents. */
export function useEzyHealthComponents(clientId: string | undefined): {
  health: HealthComponents | null;
  populateMeta: any | null;
} {
  const [health, setHealth] = useState<HealthComponents | null>(null);
  const [populateMeta, setPopulateMeta] = useState<any | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!clientId || !isUuid(clientId)) {
        setHealth(null);
        setPopulateMeta(null);
        return;
      }
      try {
        const TYPES = [
          "pagespeed",
          "ahrefs",
          "gsc_summary",
          "canonry_ai_visibility",
          "populate_meta",
        ];
        const { data } = await supabase
          .from("audit_runs")
          .select("audit_type, result, created_at, status")
          .eq("client_id", clientId)
          .in("audit_type", TYPES)
          .eq("status", "succeeded")
          .order("created_at", { ascending: false })
          .limit(40);
        const byType: Record<string, any[]> = {};
        for (const row of data || []) {
          (byType[(row as any).audit_type] ||= []).push(row);
        }
        const pair = (t: string) => ({
          cur: byType[t]?.[0]?.result ?? null,
          prev: byType[t]?.[1]?.result ?? null,
        });
        const { data: runs } = await supabase
          .from("agent_runs")
          .select("health_score, run_at")
          .eq("client_id", clientId)
          .not("health_score", "is", null)
          .order("run_at", { ascending: false })
          .limit(2);
        const score = {
          cur: (runs?.[0] as any)?.health_score ?? null,
          prev: (runs?.[1] as any)?.health_score ?? null,
        };
        if (!alive) return;
        setHealth(
          computeHealthComponents({
            score,
            pagespeed: pair("pagespeed"),
            ahrefs: pair("ahrefs"),
            gsc: pair("gsc_summary"),
            canonry: pair("canonry_ai_visibility"),
          }),
        );
        const pm = byType["populate_meta"]?.[0];
        setPopulateMeta(pm ? { ...(pm as any).result, created_at: (pm as any).created_at } : null);
      } catch {
        if (alive) {
          setHealth(null);
          setPopulateMeta(null);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [clientId]);
  return { health, populateMeta };
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Visibility (Canonry) — extractors over a canonry_ai_visibility snapshot.
// Snapshot shape: { visibility, metrics, sources, contentSources, health, competitors }.
// ─────────────────────────────────────────────────────────────────────────────

export type AiVisibilityLabel = "Low" | "Medium" | "High";

/** 0–100 visibility score from Canonry health.overallCitedRate (citation rate). */
export function aiVisibilityScoreFromResult(result: any): {
  score: number;
  label: AiVisibilityLabel;
} {
  const rate =
    Number(result?.health?.overallCitedRate ?? result?.metrics?.overall?.citationRate ?? 0) || 0;
  const score = Math.round(Math.max(0, Math.min(1, rate)) * 100);
  const label: AiVisibilityLabel = score > 60 ? "High" : score >= 25 ? "Medium" : "Low";
  return { score, label };
}

/**
 * Headline KPIs with period-over-period deltas.
 * Mentions/Citations deltas come from the last two metric buckets; referenced-page
 * count has no native time series, so its delta is null (shown without a delta).
 */
export function aiVisibilityKpisFromResult(result: any): {
  mentions: number;
  citations: number;
  referencedPages: number;
  mentionsDelta: number | null;
  citationsDelta: number | null;
} {
  const overall = result?.metrics?.overall || {};
  const summary = result?.visibility?.summary || {};
  const citations =
    Number(overall.cited ?? summary.queriesCitedOnly ?? 0) +
    (overall.cited != null ? 0 : Number(summary.queriesCitedAndMentioned ?? 0));
  const mentions = Number(
    overall.mentionedCount ??
      Number(summary.queriesMentionedOnly ?? 0) + Number(summary.queriesCitedAndMentioned ?? 0),
  );
  // Referenced pages = unique own-domain grounding URIs across all queries.
  const seen = new Set<string>();
  for (const s of result?.contentSources?.sources ?? []) {
    for (const g of s?.groundingSources ?? []) {
      if (g?.isOurDomain && g?.uri) seen.add(String(g.uri));
    }
  }
  const referencedPages = seen.size;

  const pct = (cur: number, prev: number): number | null =>
    prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null;
  const buckets = Array.isArray(result?.metrics?.buckets) ? result.metrics.buckets : [];
  let citationsDelta: number | null = null;
  let mentionsDelta: number | null = null;
  if (buckets.length >= 2) {
    const last = buckets[buckets.length - 1];
    const prev = buckets[buckets.length - 2];
    citationsDelta = pct(Number(last?.cited ?? 0), Number(prev?.cited ?? 0));
    mentionsDelta = pct(Number(last?.mentionedCount ?? 0), Number(prev?.mentionedCount ?? 0));
  }
  return { mentions, citations, referencedPages, mentionsDelta, citationsDelta };
}

/** Time-series buckets normalized for charting (full window; slice client-side). */
export function aiVisibilitySeriesFromResult(
  result: any,
): Array<{ date: string; cited: number; mentioned: number; citationRate: number }> {
  const buckets = Array.isArray(result?.metrics?.buckets) ? result.metrics.buckets : [];
  return buckets
    .map((b: any) => ({
      date: String(b?.endDate ?? b?.startDate ?? ""),
      cited: Number(b?.cited ?? 0) || 0,
      mentioned: Number(b?.mentionedCount ?? 0) || 0,
      citationRate: Number(b?.citationRate ?? 0) || 0,
    }))
    .filter((b: { date: string }) => b.date);
}

/**
 * Per-LLM distribution from Canonry health.providerBreakdown
 * ({ provider: { cited, citedRate, total } }). Returns raw provider keys —
 * label via canonryProviderLabel in the component.
 */
export function aiVisibilityProvidersFromResult(
  result: any,
): Array<{ provider: string; cited: number; total: number; rate: number }> {
  const pb = result?.health?.providerBreakdown;
  if (!pb || typeof pb !== "object") return [];
  return Object.entries(pb)
    .map(([provider, v]: [string, any]) => ({
      provider,
      cited: Number(v?.cited ?? 0) || 0,
      total: Number(v?.total ?? 0) || 0,
      rate: Number(v?.citedRate ?? 0) || 0,
    }))
    .sort((a, b) => b.cited - a.cited || a.provider.localeCompare(b.provider));
}

/** Cited-source domains from Canonry analytics/sources.ranked.entries. */
export function aiVisibilitySourcesFromResult(result: any): Array<{
  domain: string;
  count: number;
  percentage: number;
  label: string;
  surfaceClass: string;
}> {
  const entries = result?.sources?.ranked?.entries;
  if (!Array.isArray(entries)) return [];
  return entries.map((e: any) => ({
    domain: String(e?.domain ?? ""),
    count: Number(e?.count ?? 0) || 0,
    percentage: Number(e?.percentage ?? 0) || 0,
    label: String(e?.label ?? e?.category ?? ""),
    surfaceClass: String(e?.surfaceClass ?? ""),
  }));
}

/**
 * Top queries (used as the "Topics" view — Canonry's unit is queries, not topics).
 * Includes a per-query Share-of-Voice: citedCount / totalProviders.
 */
export function aiVisibilityTopicsFromResult(
  result: any,
): Array<{ query: string; cited: number; mentioned: number; providers: number; sov: number }> {
  const byQuery = Array.isArray(result?.visibility?.byQuery) ? result.visibility.byQuery : [];
  return byQuery
    .map((q: any) => {
      const providers = Number(q?.totalProviders ?? 0) || 0;
      const cited = Number(q?.citedCount ?? 0) || 0;
      return {
        query: String(q?.query ?? ""),
        cited,
        mentioned: Number(q?.mentionedCount ?? 0) || 0,
        providers,
        sov: providers > 0 ? Math.round((cited / providers) * 1000) / 10 : 0,
      };
    })
    .filter((q: { query: string }) => q.query)
    .sort(
      (a: { cited: number; sov: number }, b: { cited: number; sov: number }) =>
        b.cited - a.cited || b.sov - a.sov,
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Google Ads — extractors over a google_ads snapshot.
// ─────────────────────────────────────────────────────────────────────────────

export function googleAdsFromResult(result: any): {
  totals: {
    cost: number;
    clicks: number;
    impressions: number;
    conversions: number;
    conversionValue: number;
  };
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  series: Array<{
    date: string;
    cost: number;
    clicks: number;
    impressions: number;
    conversions: number;
  }>;
  campaigns: Array<{
    name: string;
    status: string;
    cost: number;
    clicks: number;
    impressions: number;
    conversions: number;
    conversionValue: number;
    roas: number;
  }>;
  conversionActions: Array<{ name: string; count: number; value: number }>;
  primary: { name: string; count: number; value: number } | null;
  prev: {
    cost: number;
    clicks: number;
    impressions: number;
    conversions: number;
    conversionValue: number;
    ctr: number;
    cpc: number;
    primaryCount: number;
  };
} {
  const r = result || {};
  const t = r.totals || {};
  const p = r.prev || {};
  return {
    totals: {
      cost: Number(t.cost ?? 0) || 0,
      clicks: Number(t.clicks ?? 0) || 0,
      impressions: Number(t.impressions ?? 0) || 0,
      conversions: Number(t.conversions ?? 0) || 0,
      conversionValue: Number(t.conversionValue ?? 0) || 0,
    },
    ctr: Number(r.ctr ?? 0) || 0,
    cpc: Number(r.cpc ?? 0) || 0,
    cpa: Number(r.cpa ?? 0) || 0,
    roas: Number(r.roas ?? 0) || 0,
    series: Array.isArray(r.series) ? r.series : [],
    campaigns: Array.isArray(r.campaigns) ? r.campaigns : [],
    conversionActions: Array.isArray(r.conversionActions) ? r.conversionActions : [],
    primary: r.primary ?? null,
    prev: {
      cost: Number(p.cost ?? 0) || 0,
      clicks: Number(p.clicks ?? 0) || 0,
      impressions: Number(p.impressions ?? 0) || 0,
      conversions: Number(p.conversions ?? 0) || 0,
      conversionValue: Number(p.conversionValue ?? 0) || 0,
      ctr: Number(p.ctr ?? 0) || 0,
      cpc: Number(p.cpc ?? 0) || 0,
      primaryCount: Number(p.primaryCount ?? 0) || 0,
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// AWORK — extractor over an awork_tasks snapshot.
// ─────────────────────────────────────────────────────────────────────────────

export function aworkTasksFromResult(result: any): {
  project: { id: string; name: string } | null;
  projects: Array<{ id: string; name: string }>;
  statuses: Array<{
    id: string;
    name: string;
    type?: string;
    order?: number;
    color?: string | null;
    icon?: string | null;
  }>;
  tasklists: Array<{
    id: string;
    name: string;
    order?: number;
    color?: string | null;
    projectId?: string;
    projectName?: string;
  }>;
  tasks: Array<{
    id: string;
    name: string;
    project?: string;
    projectId?: string;
    statusId: string;
    statusName: string;
    statusType: string;
    statusColor?: string | null;
    statusIcon?: string | null;
    assignees: Array<{ id?: string; initials: string; name: string }>;
    dueOn: string | null;
    isPrio: boolean;
    listId?: string;
    list: string;
    hasSubtasks?: boolean;
    subtasksDoneCount?: number;
    subtasksCount?: number;
    trackedDuration?: number;
    plannedDuration?: number;
    commentsCount?: number;
    parentId?: string | null;
  }>;
  counts: { total: number; done: number };
  note: string | null;
} {
  const r = result || {};
  return {
    project: r.project ?? null,
    projects: Array.isArray(r.projects) ? r.projects : [],
    statuses: Array.isArray(r.statuses) ? r.statuses : [],
    tasklists: Array.isArray(r.tasklists) ? r.tasklists : [],
    tasks: Array.isArray(r.tasks) ? r.tasks : [],
    counts: { total: Number(r.counts?.total ?? 0) || 0, done: Number(r.counts?.done ?? 0) || 0 },
    note: r.note ?? null,
  };
}
