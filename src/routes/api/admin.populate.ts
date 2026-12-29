import { createFileRoute } from "@tanstack/react-router";
import { AsyncLocalStorage } from "node:async_hooks";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getGoogleAccessToken } from "@/server/google-tokens.server";
import { redactSecrets } from "@/server/google-oauth.server";
import { normalizeCanonryBase } from "@/lib/canonry-url";
import { fetchAdsSnapshot } from "@/server/google-ads.server";
import { fetchAworkForClient } from "@/routes/api/awork.tasks";
import {
  backlinkAuth,
  dfsAuth,
  fetchBacklinkOverview,
  normalizeDomain,
} from "@/server/backlink-overview.server";
import { fetchKeywordMetrics } from "@/server/keyword-metrics.server";
import { zeitraum, ga4DateRange, type Zeitraum, heuteYmdZuerich } from "@/lib/date-range";
import { sistrixLandVon } from "@/lib/sistrixLand";
import {
  breakdownJeKanal,
  convBucketVon,
  isFunnelEvent,
  isKaufEvent,
  kanaeleKaeufeBereinigt,
  kaufZaehler,
  ladeEventsJeKanal,
  ladeKaufJeKanal,
  type ConvBreakdown,
  type ConvBucket,
} from "@/lib/convEvents";
import { seoHistoryGuardAb } from "@/lib/seoHistoryGuard";
import { ga4Coverage, ga4CoverageSammler, ga4RunReportUrl } from "@/server/ga4.server";
import { adsInOrganic } from "@/server/aivis-attribution.server";
import { chatgptAdsInKiKanal, ladeChatgptAdsJeKanal } from "@/lib/convEvents";
import { kaeufeEinzeln, ladeKaufZeilen } from "@/lib/kaufZeilen";
import {
  gscTotals,
  gscRows,
  summiereZeilen,
  sortiereNach,
  GSC_END_LAG_DAYS,
} from "@/server/gsc.server";

function slugify(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// Machine-triggerable data population (no user session). Protected by a shared
// secret (ADMIN_AUTOMATION_SECRET) — inert until that env var is set. Runs only
// predefined data jobs (Ahrefs / Core Web Vitals / GSC / GA4) and writes
// audit_runs for existing clients. No arbitrary SQL, no destructive ops.

const Body = z.object({
  client: z.string().optional(), // client name (ilike) or uuid
  all: z.boolean().optional(), // populate every client
  jobs: z
    .array(
      z.enum([
        "ahrefs",
        "pagespeed",
        "gsc",
        "gsc_queries",
        "seo_history",
        "ga4",
        "ga4_traffic",
        "ga4_conversions",
        "ai_visibility",
        "google_ads",
        "awork_tasks",
        "geo",
      ]),
    )
    .optional(),
  days: z.number().int().min(1).max(90).default(28),
  runGeo: z.boolean().optional(), // geo job: also trigger a Canonry sweep (costs)
  geoSlug: z.string().optional(), // geo job: force a specific Canonry project slug
  // Skip a job when a succeeded run of its audit_type exists within this many hours.
  // 0 = always run. The 12h cron passes e.g. 6 so duplicate triggers don't double-spend.
  minIntervalHours: z.number().min(0).max(168).default(0),
  force: z.boolean().optional(), // ignore the freshness guard
  debug: z.boolean().optional(), // return diagnostics instead of running jobs
  // Stündlicher Gratis-Takt (11.10.2026): heutigen Lauf je Kunde/Messart
  // AKTUALISIEREN statt eine neue Zeile anzulegen (1 Zeile pro Tag), kein
  // n8n-Heartbeat (Execution-Limit).
  ersetzeHeute: z.boolean().optional(),
});

// audit_type written by each job (for the freshness guard).
const JOB_AUDIT_TYPE: Record<string, string> = {
  ahrefs: "ahrefs",
  pagespeed: "pagespeed",
  gsc: "gsc_summary",
  gsc_queries: "gsc_queries",
  seo_history: "seo_history",
  ga4: "ga4_summary",
  ga4_traffic: "ga4_traffic",
  ga4_conversions: "ga4_conversions",
  ai_visibility: "canonry_ai_visibility",
  google_ads: "google_ads",
  awork_tasks: "awork_tasks",
};

// GSC-Datenpuffer (Dashboard-Ausbau 2026-07-11, WP2): die letzten ~2 Tage sind in
// GSC unvollstaendig -> endDate = heute minus 3 Tage fuer ALLE GSC-Abrufe im populate.
// Zeitraum-Vereinheitlichung (13.09.2026): genau N inklusive Kalendertage
// (frueher «end minus N» = N+1 Tage).
function gscRange(days: number): Zeitraum & { start: string; end: string } {
  const zr = zeitraum({ days, endLagDays: GSC_END_LAG_DAYS, maxDays: 90 });
  return { ...zr, start: zr.startDate, end: zr.endDate };
}

// Brand-Term-Fallback (WP2): ist clients.brand_terms leer, gilt der Domain-Stamm
// in drei Varianten ("hotel-ava.ch" -> "hotel ava", "hotel-ava", "hotelava").
function brandTermsOf(c: any): string[] {
  const configured = Array.isArray(c.brand_terms)
    ? c.brand_terms.map((t: unknown) => String(t).toLowerCase().trim()).filter(Boolean)
    : [];
  if (configured.length) return configured;
  const stem = String(c.domain || "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(".")[0]
    .toLowerCase();
  if (!stem) return [];
  return [...new Set([stem.replace(/-/g, " "), stem, stem.replace(/-/g, "")])];
}

// AI-referral source hostnames (substring match on GA4 sessionSource).
const AI_SOURCE_PATTERNS = [
  "chatgpt",
  "openai",
  "perplexity",
  "gemini",
  "bard",
  "copilot",
  "claude",
  "anthropic",
  "you.com",
  "phind",
  "poe.com",
];
const isAiSource = (s: string) => AI_SOURCE_PATTERNS.some((p) => s.toLowerCase().includes(p));
// GA4 conversion-event buckets: Zählregeln zentral in lib/convEvents (02.10.2026).
const CONV_BUCKET_LABEL: Record<string, string> = {
  phone: "Phone Click",
  mail: "Mail Click",
  maps: "Maps Click",
  contact: "Contact Form",
};
const convBucketOf = (n: string) => convBucketVon(n);

async function ranWithin(clientId: string, auditType: string, hours: number): Promise<boolean> {
  if (!hours || hours <= 0) return false;
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  const { data } = await supabaseAdmin
    .from("audit_runs")
    .select("id")
    .eq("client_id", clientId)
    .eq("audit_type", auditType)
    .eq("status", "succeeded")
    .gte("created_at", since)
    .limit(1)
    .maybeSingle();
  return !!data;
}

const isUuid = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));
const num = (v: unknown) => (typeof v === "number" ? v : null);
const nowIso = () => new Date().toISOString();

async function ownerOf(orgId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("app_users")
    .select("user_id, role")
    .eq("organization_id", orgId)
    .limit(20);
  const o = (data || []).find((r: any) => ["owner", "admin"].includes(r.role)) || (data || [])[0];
  return (o as any)?.user_id || null;
}
// Schreibmodus je Anfrage (stündlicher Gratis-Takt): AsyncLocalStorage statt
// Modul-Variable, weil eine Worker-Instanz mehrere Anfragen parallel bedient.
const schreibModus = new AsyncLocalStorage<{ ersetzeHeute: boolean }>();

/** Beginn des heutigen Tages in Schweizer Zeit als ISO-Zeitpunkt (UTC). */
export function zuerichTagesbeginnIso(jetzt: Date = new Date()): string {
  const [y, m, d] = heuteYmdZuerich(jetzt.getTime()).split("-").map(Number);
  const utcMitternacht = Date.UTC(y, m - 1, d);
  const ref = new Date(utcMitternacht);
  const zh = new Date(ref.toLocaleString("en-US", { timeZone: "Europe/Zurich" }));
  const utc = new Date(ref.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(utcMitternacht - (zh.getTime() - utc.getTime())).toISOString();
}

async function insertRun(row: Record<string, unknown>) {
  if (schreibModus.getStore()?.ersetzeHeute && row.status === "succeeded") {
    const { data: heute } = await supabaseAdmin
      .from("audit_runs")
      .select("id")
      .eq("client_id", row.client_id as string)
      .eq("audit_type", row.audit_type as string)
      .eq("status", "succeeded")
      .gte("created_at", zuerichTagesbeginnIso())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if ((heute as { id?: string } | null)?.id) {
      const jetzt = nowIso();
      await supabaseAdmin
        .from("audit_runs")
        .update({
          result: row.result,
          input: row.input,
          started_at: (row.started_at as string) ?? jetzt,
          finished_at: (row.finished_at as string) ?? jetzt,
          created_at: jetzt,
        } as never)
        .eq("id", (heute as { id: string }).id);
      return;
    }
  }
  await supabaseAdmin.from("audit_runs").insert(row as never);
}

async function jobPagespeed(c: any, uid: string, _days: number) {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) return { skipped: "GOOGLE_API_KEY fehlt" };
  if (!c.domain) return { skipped: "keine Domain" };
  const target = `https://${String(c.domain).replace(/^https?:\/\//, "")}`;
  const u = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  u.searchParams.set("url", target);
  u.searchParams.set("key", key);
  u.searchParams.set("strategy", "mobile");
  u.searchParams.append("category", "performance");
  const r = await fetch(u, { signal: AbortSignal.timeout(60_000) });
  const json: any = await r.json().catch(() => ({}));
  if (!r.ok) return { error: redactSecrets(json?.error?.message || `PSI HTTP ${r.status}`) };
  const field = json?.loadingExperience?.metrics ?? {};
  const lab = json?.lighthouseResult?.audits ?? {};
  // WP5/A5.1 (Dashboard-Ausbau): Herkunft kennzeichnen — echte CrUX-Felddaten der
  // URL ("field"), Origin-Fallback ("field-origin") oder nur Lighthouse-Labor ("lab").
  const hasUrlField = !!field?.LARGEST_CONTENTFUL_PAINT_MS || !!field?.INTERACTION_TO_NEXT_PAINT;
  const originFallback = json?.loadingExperience?.origin_fallback === true;
  const hasOriginField =
    !!json?.originLoadingExperience?.metrics?.LARGEST_CONTENTFUL_PAINT_MS ||
    !!json?.originLoadingExperience?.metrics?.INTERACTION_TO_NEXT_PAINT;
  const dataOrigin =
    hasUrlField && !originFallback
      ? "field"
      : hasUrlField || hasOriginField
        ? "field-origin"
        : "lab";
  const metrics = {
    dataOrigin,
    lcp: num(field?.LARGEST_CONTENTFUL_PAINT_MS?.percentile),
    inp: num(field?.INTERACTION_TO_NEXT_PAINT?.percentile),
    cls:
      typeof field?.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === "number"
        ? field.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100
        : null,
    lcpLab: num(lab?.["largest-contentful-paint"]?.numericValue),
    clsLab: num(lab?.["cumulative-layout-shift"]?.numericValue),
    performanceScore:
      typeof json?.lighthouseResult?.categories?.performance?.score === "number"
        ? Math.round(json.lighthouseResult.categories.performance.score * 100)
        : null,
    strategy: "mobile",
    url: target,
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "pagespeed",
    status: "succeeded",
    input: { url: target, strategy: "mobile" },
    result: { metrics },
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { score: metrics.performanceScore, lcp: metrics.lcp ?? metrics.lcpLab, dataOrigin };
}

async function jobAhrefs(c: any, uid: string) {
  // Gleiche Abrufe/Result-Form wie /api/ahrefs/overview, geteilt über
  // backlink-overview.server.ts (Provider-Weiche: seit 09.09.2026 Ahrefs,
  // BACKLINK_PROVIDER=dataforseo als Rückweg). audit_type bleibt "ahrefs"
  // (Feld-Kontinuität: Panel, Freshness-Guard und Dashboard-Filter).
  const { provider, auth, missing } = backlinkAuth();
  if (!auth) return { skipped: `${missing} fehlt` };
  const domain = normalizeDomain(String(c.domain || ""));
  if (!domain) return { skipped: "keine Domain" };
  const { all_failed: allFailed, ...result } = await fetchBacklinkOverview(domain, auth, provider, {
    sistrixLand: sistrixLandVon(c.metadata),
  });
  const failMsg = `Alle Backlink-Sektionen fehlgeschlagen (${provider})`;
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "ahrefs",
    status: allFailed ? "failed" : "succeeded",
    input: { domain },
    result,
    error: allFailed ? failMsg : null,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return allFailed ? { error: failMsg } : { ok: true, provider };
}

async function jobGsc(c: any, uid: string, days: number) {
  if (!c.gsc_property) return { skipped: "kein gsc_property" };
  const { accessToken } = await getGoogleAccessToken(c.id);
  // WP2: GSC-Puffer — endDate = heute-3 (letzte ~2 Tage unvollstaendig).
  const { start, end } = gscRange(days);
  // Zeitraum-/GSC-Vereinheitlichung (13.09.2026): Gesamttotale aus einer
  // eigenen Abfrage OHNE Dimension (frueher Summe ueber max. 1000 Query-Zeilen
  // → bei grossen Properties zu wenig Klicks/Impressionen, zu gute Ø-Position);
  // Query-Zeilen separat fuer die Tabelle, mit Coverage-Kennzeichnung.
  const basis = { site: String(c.gsc_property), accessToken, startDate: start, endDate: end };
  let totals;
  let rowsRes;
  try {
    totals = await gscTotals(basis);
    rowsRes = await gscRows({
      ...basis,
      dimensions: ["query"],
      rowLimit: 1000, // nativ nach Klicks sortiert (API-Vertrag, kein orderBy)
      totals,
    });
  } catch (e) {
    return { error: redactSecrets(e) };
  }
  const keywords = rowsRes.rows.map((x: any) => ({
    query: x.keys[0],
    clicks: x.clicks,
    impressions: x.impressions,
    ctr: x.ctr,
    position: x.position,
  }));
  const result = {
    days,
    range: { from: start, to: end },
    metrics: {
      clicks: totals.clicks,
      impressions: totals.impressions,
      ctr: totals.ctr,
      position: totals.position,
      quelle: totals.quelle,
    },
    coverage: rowsRes.coverage,
    // Top 250 (2026-07-19): Dashboard paginiert 10er-weise; mehr Tiefe fuer
    // Suchbegriff-Tabelle + Rank-Seed-Fallback.
    topQueries: keywords.slice(0, 250),
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "gsc_summary",
    status: "succeeded",
    input: { days },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { imported: keywords.length };
}

// Sichtbarkeits-Historie aus ECHTEN Daten (2026-08-13, User-Wunsch): monatliche
// GA4-organisch-Besuche (bis 36 Monate) + GSC-Klicks/Impressionen/Query-Anzahl
// je Monat (GSC-API-Limit ~16 Monate) -> type 'seo_history'. Speist das
// Dashboard-Widget "Sichtbarkeit (organisch)" (ersetzt die DFS-Labs-Kurve).
// Nur VOLLE Monate (der laufende wuerde als Einbruch wirken). Monats-Guard:
// 1x pro Kalendermonat ab dem 3. (GA4/GSC haben den Vormonat dann fertig
// verarbeitet), force uebergeht ihn. Vorher 27-Tage-Abstand (05.10.2026):
// ein Lauf am 10.09. sperrte bis 07.10. → Widget hing beim August.
async function jobSeoHistory(c: any, uid: string, force = false) {
  if (!c.gsc_property && !c.ga4_property) return { skipped: "kein gsc/ga4 property" };
  try {
    const { data: prev } = await supabaseAdmin
      .from("audit_runs")
      .select("created_at")
      .eq("client_id", c.id)
      .eq("audit_type", "seo_history")
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (
      !force &&
      (prev as any)?.created_at &&
      Date.parse((prev as any).created_at) >= seoHistoryGuardAb(new Date()).getTime()
    )
      return { skipped: "fresh (Monats-Guard)" };
  } catch {
    /* weiter */
  }
  const { accessToken } = await getGoogleAccessToken(c.id);
  // Lokale Datums-Strings OHNE toISOString (UTC-Verschiebung wuerde den
  // Monatsersten auf den Vortag kippen).
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const now = new Date();
  const endFull = new Date(now.getFullYear(), now.getMonth(), 0); // letzter Tag des Vormonats
  const months = new Map<string, Record<string, unknown>>();
  const ensure = (m: string) => {
    if (!months.has(m)) months.set(m, { month: m });
    return months.get(m) as Record<string, unknown>;
  };
  let ga4ok = false,
    gscok = false;
  // GA4-Coverage (21.09.2026): 36-Monats-Abfrage kann an der Aufbewahrungsfrist
  // gekuerzt sein (DATA_TRUNCATION_TYPE_PROPERTY/_DATE_RANGE) — wird ausgewiesen.
  let ga4Cov = null as ReturnType<typeof ga4Coverage> | null;
  if (c.ga4_property) {
    try {
      const propertyId = String(c.ga4_property).replace(/^properties\//, "");
      const start = new Date(endFull.getFullYear(), endFull.getMonth() - 35, 1);
      const r = await fetch(ga4RunReportUrl(propertyId), {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate: ymd(start), endDate: ymd(endFull) }],
          // countryId (05.10.2026): Widget zeigt zusaetzlich «davon Schweiz».
          dimensions: [{ name: "yearMonth" }, { name: "countryId" }],
          metrics: [{ name: "sessions" }],
          dimensionFilter: {
            filter: {
              fieldName: "sessionDefaultChannelGroup",
              stringFilter: { value: "Organic Search", matchType: "EXACT" },
            },
          },
          limit: 10000,
        }),
      });
      if (r.ok) {
        const j: any = await r.json();
        ga4Cov = ga4Coverage(j);
        for (const row of j.rows ?? []) {
          const ym = String(row.dimensionValues?.[0]?.value ?? "");
          if (!/^\d{6}$/.test(ym)) continue;
          const e = ensure(`${ym.slice(0, 4)}-${ym.slice(4)}`);
          const n = Number(row.metricValues?.[0]?.value ?? 0);
          e.ga4Organic = Number(e.ga4Organic ?? 0) + n;
          e.ga4OrganicCH = Number(e.ga4OrganicCH ?? 0);
          const land = String(row.dimensionValues?.[1]?.value ?? "");
          if (land === "CH") e.ga4OrganicCH = Number(e.ga4OrganicCH) + n;
          // Je Land (05.10.2026): Laenderauswahl im Widget.
          if (/^[A-Z]{2}$/.test(land) && n > 0) {
            const je = (e.ga4ByCountry ??= {}) as Record<string, number>;
            je[land] = (je[land] ?? 0) + n;
          }
        }
        ga4ok = true;
      }
    } catch {
      /* GA4 optional */
    }
  }
  if (c.gsc_property) {
    // Klicks/Impressionen je Monat aus der Aggregat-Abfrage (exakt, inkl.
    // anonymisierter Queries); die Distinct-Query-Zaehlung braucht die
    // query-Dimension → paginiert bis 50'000 Zeilen, Kuerzung wird markiert.
    for (let i = 15; i >= 0; i--) {
      const mEnd = new Date(endFull.getFullYear(), endFull.getMonth() - i + 1, 0);
      const mStart = new Date(mEnd.getFullYear(), mEnd.getMonth(), 1);
      try {
        const basis = {
          site: String(c.gsc_property),
          accessToken,
          startDate: ymd(mStart),
          endDate: ymd(mEnd),
        };
        const totals = await gscTotals(basis);
        const e = ensure(ymd(mStart).slice(0, 7));
        e.gscClicks = totals.clicks;
        e.gscImpressions = totals.impressions;
        try {
          const { rows, coverage } = await gscRows({
            ...basis,
            dimensions: ["query"],
            rowLimit: 50_000,
          });
          e.gscQueries = rows.length;
          if (coverage.truncated) e.gscQueriesTruncated = true;
        } catch {
          /* Query-Anzahl optional */
        }
        gscok = true;
      } catch {
        /* Monat fehlt dann */
      }
    }
  }
  if (!months.size) return { error: "keine GA4/GSC-Monatsdaten" };
  const list = [...months.values()].sort((a, b) => String(a.month).localeCompare(String(b.month)));
  const result = {
    months: list,
    sources: { ga4: ga4ok, gsc: gscok },
    ga4Coverage: ga4Cov,
    fetchedAt: nowIso(),
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "seo_history",
    status: "succeeded",
    input: { months: list.length },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { months: list.length, ga4: ga4ok, gsc: gscok };
}

// DataForSEO-Live-Call, der das VOLLE result-Array zurueckgibt (dfsCall aus
// backlink-overview.server liefert nur result[0] — fuer search_volume ist aber
// jedes Array-Element ein Keyword). Fehler -> null, nie werfen.
async function dfsList(
  path: string,
  task: Record<string, unknown>,
  auth: string,
  timeoutMs = 30000,
): Promise<unknown[] | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.dataforseo.com/v3/${path}`, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify([task]),
      signal: ctrl.signal,
    });
    const j: any = await res.json().catch(() => null);
    const taskObj = j?.tasks?.[0];
    if (!res.ok || !taskObj || (taskObj.status_code && taskObj.status_code >= 40000)) return null;
    return Array.isArray(taskObj.result) ? taskObj.result : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// WP2 (Dashboard-Ausbau 2026-07-11): Query-Level-GSC mit Brand/Non-Brand-Split
// + Positions-Buckets (Non-Brand) + Top-Non-Brand-Queries -> type 'gsc_queries'.
// forceDfs (2026-08-13): Wochen-Guard der DFS-Anreicherung uebergehen.
async function jobGscQueries(c: any, uid: string, days: number, forceDfs = false) {
  if (!c.gsc_property) return { skipped: "kein gsc_property" };
  const { accessToken } = await getGoogleAccessToken(c.id);
  const { start, end } = gscRange(days);
  // 13.09.2026: Gesamttotale aggregiert (ohne Dimension), Query-Zeilen
  // paginiert (bis 50'000, > 1'000 Queries werden nicht mehr abgeschnitten),
  // Coverage im Resultat — Brand/Non-Brand-Summen bleiben Zeilen-Summen und
  // werden gegen die Totale ausgewiesen (Rest = anonymisierte/ungelistete Queries).
  const basis = { site: String(c.gsc_property), accessToken, startDate: start, endDate: end };
  let totals;
  let json: { rows: any[] };
  let coverage;
  try {
    totals = await gscTotals(basis);
    const rr = await gscRows({
      ...basis,
      dimensions: ["query"],
      rowLimit: 50_000, // nativ nach Klicks sortiert (API-Vertrag, kein orderBy)
      totals,
    });
    json = { rows: rr.rows };
    coverage = rr.coverage;
  } catch (e) {
    return { error: redactSecrets(e) };
  }
  const terms = brandTermsOf(c);
  const isBrand = (q: string) => {
    const s = q.toLowerCase();
    return terms.some((t) => t && s.includes(t));
  };
  const brand = { clicks: 0, impressions: 0, queries: 0 };
  const nonbrand = { clicks: 0, impressions: 0, queries: 0 };
  const mkBucket = () => ({ queries: 0, clicks: 0, impressions: 0 });
  const buckets = {
    top3: mkBucket(),
    top10: mkBucket(),
    pos11to20: mkBucket(),
    pos21plus: mkBucket(),
  };
  const nonbrandRows: Array<{
    query: string;
    clicks: number;
    impressions: number;
    position: number;
  }> = [];
  for (const row of json.rows ?? []) {
    const q = String(row.keys?.[0] ?? "");
    const clicks = Number(row.clicks ?? 0);
    const impressions = Number(row.impressions ?? 0);
    const position = Number(row.position ?? 0);
    if (isBrand(q)) {
      brand.clicks += clicks;
      brand.impressions += impressions;
      brand.queries += 1;
      continue;
    }
    nonbrand.clicks += clicks;
    nonbrand.impressions += impressions;
    nonbrand.queries += 1;
    // Bucket ueber die Durchschnittsposition der Query (top10 = 4-10).
    const b =
      position < 4
        ? buckets.top3
        : position <= 10
          ? buckets.top10
          : position <= 20
            ? buckets.pos11to20
            : buckets.pos21plus;
    b.queries += 1;
    b.clicks += clicks;
    b.impressions += impressions;
    if (impressions >= 10)
      nonbrandRows.push({
        query: q,
        clicks,
        impressions,
        position: Math.round(position * 10) / 10,
      });
  }
  nonbrandRows.sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
  // Rankende Seite je Query (11.09.2026, Volkan: URL-Spalte immer fuellen):
  // zweite GSC-Abfrage mit query+page, nach Impressionen sortiert -> erste
  // Seite je Query = die meistgezeigte. Best-effort, Fehler lassen pageUrl leer.
  const pageByQuery = new Map<string, string>();
  try {
    const { rows: prRoh } = await gscRows({
      ...basis,
      dimensions: ["query", "page"],
      rowLimit: 5000,
    });
    // Meistgezeigte Seite je Query: lokal nach Impressionen sortiert
    // (die API kennt kein orderBy, liefert nativ nach Klicks).
    const pr = sortiereNach(prRoh, "impressions");
    for (const row of pr) {
      const q = String(row.keys?.[0] ?? "");
      const p = String(row.keys?.[1] ?? "");
      if (q && p && !pageByQuery.has(q)) pageByQuery.set(q, p);
    }
  } catch {
    /* pageUrl optional */
  }
  // ── DFS-Anreicherung (2026-08-13, User-Wunsch): jede angezeigte GSC-Query
  // bekommt via DataForSEO eine Labs-Position/-URL (ranked_keywords, google.ch)
  // und ein Suchvolumen (google_ads search_volume, Batch bis 1000). WOCHEN-GUARD:
  // DataForSEO wird nur gerufen, wenn die juengste gsc_queries-Zeile keine
  // frische Anreicherung (<6.5 Tage) traegt — sonst Werte aus dem Vorlauf
  // uebernehmen, damit der 12h-Cron die Wochen-Kosten (~0.20 USD/Kunde) nicht
  // vervielfacht. Fehler sind immer non-fatal (Felder bleiben null).
  const shown: Array<Record<string, unknown>> = nonbrandRows.slice(0, 1000).map((r) => ({
    ...r,
    dfsPos: null,
    dfsUrl: null,
    pageUrl: pageByQuery.get(r.query) ?? null,
    volume: null,
  }));
  let dfsEnrichedAt: string | null = null;
  try {
    const { data: prevRun } = await supabaseAdmin
      .from("audit_runs")
      .select("result")
      .eq("client_id", c.id)
      .eq("audit_type", "gsc_queries")
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const prev: any = (prevRun as any)?.result;
    const prevAt = prev?.dfsEnrichedAt ? Date.parse(prev.dfsEnrichedAt) : 0;
    const auth = dfsAuth();
    if (auth && (forceDfs || Date.now() - prevAt > 6.5 * 86400000)) {
      // Frisch anreichern (1x/Woche): nur noch der Volumen-Batch. Das Labs-
      // Ranking-Universum (ranked_keywords) ist seit 09.09.2026 gestrichen
      // (Volkan): GSC liefert Position + Seite fuer dieselben Queries selbst,
      // das Dashboard faellt bei dfsPos=null ohnehin auf die GSC-Position
      // zurueck (_posSrc "gsc"). dfsPos/dfsUrl bleiben als Felder (null).
      // Sanitizing (2026-08-13): google_ads/search_volume verwirft den GANZEN
      // Task, wenn EIN Keyword ungueltig ist. GSC-Queries enthalten auch
      // Unsichtbares (Zero-Width-Space u.ae.) — deshalb: unsichtbare Zeichen
      // strippen, Whitespace kollabieren, dann WHITELIST (nur Buchstaben inkl.
      // Akzente/Umlaute, Ziffern, Leerzeichen, Bindestrich, Punkt) und in
      // 500er-Chunks senden, damit ein Ausreisser nicht alles kostet.
      const adsClean = (raw: string) =>
        String(raw)
          .normalize("NFC")
          .replace(/[\u200B-\u200F\uFEFF\u00AD\u2060]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();
      const adsSafe = (q: string) =>
        q.length > 0 &&
        q.length <= 80 &&
        q.split(" ").length <= 10 &&
        /^[\p{L}\p{N} \-.]+$/u.test(q);
      const missing = [
        ...new Set(shown.map((r) => adsClean(String(r.query))).filter((q) => adsSafe(q))),
      ];
      // Volumen seit 09.09.2026 aus dem Google Ads Keyword Planner (kostenlos,
      // keyword-metrics.server.ts); DataForSEO nur noch als Fallback, wenn der
      // Planner nicht antwortet (kein Ads-Konto erreichbar o. ae.).
      const vol = new Map<string, number>();
      const planner = missing.length ? await fetchKeywordMetrics(missing, 2756, "de") : null;
      if (planner?.ok) {
        for (const k of planner.keywords)
          if (typeof k.search_volume === "number") vol.set(k.kw, k.search_volume);
      } else {
        for (let i = 0; i < missing.length; i += 500) {
          const sv = await dfsList(
            "keywords_data/google_ads/search_volume/live",
            { keywords: missing.slice(i, i + 500), location_code: 2756, language_code: "de" },
            auth,
          );
          for (const it of (sv ?? []) as any[]) {
            const kw = String(it?.keyword ?? "").toLowerCase();
            if (kw && typeof it?.search_volume === "number") vol.set(kw, it.search_volume);
          }
        }
      }
      for (const r of shown) r.volume = vol.get(adsClean(String(r.query))) ?? null;
      dfsEnrichedAt = nowIso();
    } else if (prevAt > 0 && Array.isArray(prev?.topNonbrandQueries)) {
      // Reuse: Anreicherung des Vorlaufs auf die aktuellen Rows uebertragen.
      const prevMap = new Map<string, any>(
        prev.topNonbrandQueries.map((q: any) => [String(q.query).toLowerCase(), q]),
      );
      for (const r of shown) {
        const p = prevMap.get(String(r.query).toLowerCase());
        if (!p) continue;
        r.dfsPos = p.dfsPos ?? null;
        r.dfsUrl = p.dfsUrl ?? null;
        r.volume = p.volume ?? null;
      }
      dfsEnrichedAt = prev.dfsEnrichedAt;
    }
  } catch {
    /* Anreicherung best-effort — GSC-Kernergebnis bleibt unberuehrt */
  }
  const result = {
    range: { from: start, to: end },
    // Gesamttotale (aggregiert) + Coverage der Query-Zeilen (13.09.2026).
    totals,
    coverage: {
      ...coverage,
      // Klicks/Impressionen, die in keiner gelieferten Query-Zeile stecken
      // (anonymisierte Queries bzw. Kuerzung) — fuer die Kennzeichnung im UI.
      ungelistetKlicks: Math.max(0, totals.clicks - brand.clicks - nonbrand.clicks),
      ungelistetImpressionen: Math.max(
        0,
        totals.impressions - brand.impressions - nonbrand.impressions,
      ),
    },
    brand,
    nonbrand,
    buckets_nonbrand: buckets,
    // Gesamter Non-Brand-Bestand pro Kunde (2026-08-12): Cap 250 -> 1000, damit
    // das Rankings-Widget den vollen GSC-Keyword-Bestand mergen kann (Filter
    // Impressions >= 10 bleibt als Rauschgrenze). Dashboard paginiert 10er-weise.
    topNonbrandQueries: shown,
    ...(dfsEnrichedAt ? { dfsEnrichedAt } : {}),
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "gsc_queries",
    status: "succeeded",
    input: { days, brandTerms: terms },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { brand: brand.queries, nonbrand: nonbrand.queries };
}

async function jobGa4(c: any, uid: string, days: number) {
  if (!c.ga4_property) return { skipped: "kein ga4_property" };
  const { accessToken } = await getGoogleAccessToken(c.id);
  const propertyId = String(c.ga4_property).replace(/^properties\//, "");
  const base = ga4RunReportUrl(propertyId);
  // 13.09.2026: explizite Daten — "NdaysAgo".."today" waren N+1 Tage.
  const zr = zeitraum({ days, maxDays: 90 });
  const dateRanges = [ga4DateRange(zr)];
  // GA4-Coverage (21.09.2026): responseMetaData aller Reports → coverage im Snapshot.
  const cov = ga4CoverageSammler();
  const call = async (b: unknown) => {
    const r = await fetch(base, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(b),
    });
    if (!r.ok) throw new Error(`GA4 HTTP ${r.status}: ${await r.text().catch(() => "")}`);
    return cov.erfasse((await r.json()) as any);
  };
  const CORE = [
    "sessions",
    "totalUsers",
    "newUsers",
    "engagedSessions",
    "screenPageViews",
    "bounceRate",
    "averageSessionDuration",
  ];
  const core = await call({ dateRanges, metrics: CORE.map((name) => ({ name })) });
  const cv = core.rows?.[0]?.metricValues ?? [];
  const metrics: Record<string, number> = {};
  CORE.forEach((n, i) => (metrics[n] = Number(cv[i]?.value ?? 0)));
  try {
    const opt = await call({
      dateRanges,
      metrics: [{ name: "conversions" }, { name: "totalRevenue" }],
    });
    const ov = opt.rows?.[0]?.metricValues ?? [];
    metrics.conversions = Number(ov[0]?.value ?? 0);
    metrics.totalRevenue = Number(ov[1]?.value ?? 0);
  } catch {
    metrics.conversions = 0;
    metrics.totalRevenue = 0;
  }
  let series: any[] = [];
  try {
    const tr = await call({
      dateRanges,
      dimensions: [{ name: "date" }],
      metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "screenPageViews" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    });
    series = (tr.rows ?? []).map((x: any) => ({
      date: x.dimensionValues?.[0]?.value ?? "",
      sessions: Number(x.metricValues?.[0]?.value ?? 0),
      totalUsers: Number(x.metricValues?.[1]?.value ?? 0),
      pageViews: Number(x.metricValues?.[2]?.value ?? 0),
    }));
  } catch {
    /* trend optional */
  }
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "ga4_summary",
    status: "succeeded",
    input: { days },
    result: {
      days,
      range: { from: zr.startDate, to: zr.endDate },
      metrics,
      series,
      coverage: cov.coverage(),
    },
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { sessions: metrics.sessions };
}

// GEO: ensure a Canonry project + set client.canonry_project (+ optional sweep).
async function jobGeo(c: any, opts: { runGeo?: boolean; geoSlug?: string }) {
  const base = process.env.CANONRY_BASE_URL;
  const key = process.env.CANONRY_API_KEY;
  if (!base || !key) return { skipped: "Canonry not configured" };
  const slug = opts.geoSlug || c.canonry_project || slugify(c.name || c.domain || "");
  if (!slug) return { skipped: "kein Slug" };
  const root = normalizeCanonryBase(base);
  const H = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const proj = `${root}/projects/${encodeURIComponent(slug)}`;
  // 1. create (idempotent)
  await fetch(proj, {
    method: "PUT",
    headers: H,
    body: JSON.stringify({
      displayName: c.name || slug,
      canonicalDomain: String(c.domain || `${slug}.example`).replace(/^https?:\/\//, ""),
      country: String(c.country || "CH")
        .toUpperCase()
        .slice(0, 2),
      language: c.language || "de",
    }),
  }).catch(() => {});
  // 2. persist slug on the client
  await supabaseAdmin.from("clients").update({ canonry_project: slug }).eq("id", c.id);
  // 3. ensure queries exist (generate if none)
  let queries = 0;
  try {
    const qr = await fetch(`${proj}/queries`, { headers: H });
    const qj: any = await qr.json().catch(() => []);
    queries = Array.isArray(qj) ? qj.length : qj?.queries?.length || 0;
  } catch {
    /* optional */
  }
  if (queries === 0) {
    try {
      const g = await fetch(`${proj}/queries/generate`, {
        method: "POST",
        headers: H,
        body: JSON.stringify({ provider: "perplexity", count: 8 }),
      });
      const gj: any = await g.json().catch(() => ({}));
      const qs: string[] = gj?.queries || [];
      if (qs.length) {
        await fetch(`${proj}/queries`, {
          method: "POST",
          headers: H,
          body: JSON.stringify({ queries: qs }),
        });
        queries = qs.length;
      }
    } catch {
      /* optional */
    }
  }
  // 4. optional sweep (costs)
  let run: string | null = null;
  if (opts.runGeo) {
    // Sweep every configured public AI assistant Canonry knows about (dynamic, so
    // new providers are picked up automatically). "local"/llama is self-hosted and
    // not a visibility target, so it is excluded.
    let sweepProviders = ["openai", "perplexity", "gemini", "claude"];
    try {
      const sr = await fetch(`${root}/settings`, { headers: H });
      const sj: any = await sr.json().catch(() => ({}));
      const configured = (sj?.providers || [])
        .filter((p: any) => p?.configured && p?.name && p.name !== "local")
        .map((p: any) => String(p.name));
      if (configured.length) sweepProviders = configured;
    } catch {
      /* fall back to the static list */
    }
    try {
      const rr = await fetch(`${proj}/runs`, {
        method: "POST",
        headers: H,
        body: JSON.stringify({
          trigger: "manual",
          providers: sweepProviders,
          noLocation: true,
        }),
      });
      const rj: any = await rr.json().catch(() => ({}));
      run = rj?.id || rj?.status || (rr.ok ? "queued" : `HTTP ${rr.status}`);
    } catch (e) {
      run = redactSecrets(e);
    }
  }
  return { slug, queries, run };
}

// GA4 traffic intelligence (channels, AI-referral, Google-vs-AI, top pages, countries).
async function jobGa4Traffic(c: any, uid: string, days: number) {
  if (!c.ga4_property) return { skipped: "kein ga4_property" };
  const { accessToken } = await getGoogleAccessToken(c.id);
  const propertyId = String(c.ga4_property).replace(/^properties\//, "");
  const base = ga4RunReportUrl(propertyId);
  // 13.09.2026: explizite Daten — "NdaysAgo".."today" waren N+1 Tage.
  const zr = zeitraum({ days, maxDays: 90 });
  const dateRanges = [ga4DateRange(zr)];
  // GA4-Coverage (21.09.2026): responseMetaData aller Reports → coverage im Snapshot.
  const cov = ga4CoverageSammler();
  const call = async (b: unknown) => {
    const r = await fetch(base, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(b),
    });
    if (!r.ok) throw new Error(`GA4 HTTP ${r.status}: ${await r.text().catch(() => "")}`);
    return cov.erfasse((await r.json()) as any);
  };
  let channels: any[] = [];
  try {
    // WP3 (Dashboard-Ausbau): conversions + revenue je Kanal ADDITIV mitziehen —
    // bestehendes Feld sessions bleibt unveraendert (Hooks!).
    const ch = await call({
      dateRanges,
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }, { name: "conversions" }, { name: "totalRevenue" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    });
    channels = (ch.rows ?? []).map((r: any) => ({
      channel: r.dimensionValues?.[0]?.value ?? "(other)",
      sessions: Number(r.metricValues?.[0]?.value ?? 0),
      conversions: Number(r.metricValues?.[1]?.value ?? 0),
      revenue: Number(r.metricValues?.[2]?.value ?? 0),
    }));
    // Kunden-Option ezyai_ads_in_organic: ChatGPT Ads → «AI Assistant» (05.11.2026)
    if (await adsInOrganic(c.id))
      channels = chatgptAdsInKiKanal(channels, await ladeChatgptAdsJeKanal(call, dateRanges));
  } catch {
    // Fallback ohne conversions/revenue (aeltere Properties): nur sessions.
    try {
      const ch = await call({
        dateRanges,
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      });
      channels = (ch.rows ?? []).map((r: any) => ({
        channel: r.dimensionValues?.[0]?.value ?? "(other)",
        sessions: Number(r.metricValues?.[0]?.value ?? 0),
      }));
    } catch {
      /* optional */
    }
  }
  let aiBySource: any[] = [];
  try {
    const src = await call({
      dateRanges,
      dimensions: [{ name: "sessionSource" }],
      metrics: [{ name: "sessions" }, { name: "totalUsers" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 200,
    });
    aiBySource = (src.rows ?? [])
      .map((r: any) => ({
        source: r.dimensionValues?.[0]?.value ?? "",
        sessions: Number(r.metricValues?.[0]?.value ?? 0),
        users: Number(r.metricValues?.[1]?.value ?? 0),
      }))
      .filter((r: any) => isAiSource(r.source));
  } catch {
    /* optional */
  }
  const aiSessions = aiBySource.reduce((a, r) => a + r.sessions, 0);
  const aiUsers = aiBySource.reduce((a, r) => a + r.users, 0);
  let totalSessions = 0;
  try {
    const t = await call({ dateRanges, metrics: [{ name: "sessions" }] });
    totalSessions = Number(t.rows?.[0]?.metricValues?.[0]?.value ?? 0);
  } catch {
    /* optional */
  }
  const googleSessions = channels
    .filter((c2) => /organic|paid|search|google/i.test(c2.channel))
    .reduce((a, c2) => a + c2.sessions, 0);
  let aiSeries: any[] = [];
  try {
    const ds = await call({
      dateRanges,
      dimensions: [{ name: "date" }],
      metrics: [{ name: "sessions" }],
      dimensionFilter: {
        filter: {
          fieldName: "sessionSource",
          inListFilter: { values: AI_SOURCE_PATTERNS, caseSensitive: false },
        },
      },
      orderBys: [{ dimension: { dimensionName: "date" } }],
    });
    aiSeries = (ds.rows ?? []).map((r: any) => ({
      date: r.dimensionValues?.[0]?.value ?? "",
      aiSessions: Number(r.metricValues?.[0]?.value ?? 0),
    }));
  } catch {
    /* optional */
  }
  let topPages: any[] = [];
  try {
    const tp = await call({
      dateRanges,
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: 15,
    });
    topPages = (tp.rows ?? []).map((r: any) => ({
      path: r.dimensionValues?.[0]?.value ?? "",
      views: Number(r.metricValues?.[0]?.value ?? 0),
    }));
  } catch {
    /* optional */
  }
  let countries: any[] = [];
  try {
    const co = await call({
      dateRanges,
      dimensions: [{ name: "country" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 10,
    });
    countries = (co.rows ?? []).map((r: any) => ({
      country: r.dimensionValues?.[0]?.value ?? "(unknown)",
      sessions: Number(r.metricValues?.[0]?.value ?? 0),
    }));
  } catch {
    /* optional */
  }
  // Country share, nur organische Suche (2026-08-13, User-Wunsch): speist
  // "Switzerland Traffic (organisch)" — gleiche Form wie countries.
  let countriesOrganic: any[] = [];
  try {
    const co = await call({
      dateRanges,
      // countryId (05.10.2026): Laenderauswahl im Sichtbarkeits-Widget.
      dimensions: [{ name: "country" }, { name: "countryId" }],
      metrics: [{ name: "sessions" }],
      dimensionFilter: {
        filter: {
          fieldName: "sessionDefaultChannelGroup",
          stringFilter: { value: "Organic Search", matchType: "EXACT" },
        },
      },
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 250,
    });
    countriesOrganic = (co.rows ?? []).map((r: any) => ({
      country: r.dimensionValues?.[0]?.value ?? "(unknown)",
      countryId: r.dimensionValues?.[1]?.value ?? "",
      sessions: Number(r.metricValues?.[0]?.value ?? 0),
    }));
  } catch {
    /* optional */
  }
  const result = {
    days,
    range: { from: zr.startDate, to: zr.endDate },
    channels,
    aiReferral: { sessions: aiSessions, users: aiUsers, bySource: aiBySource },
    googleVsAi: {
      google: googleSessions,
      ai: aiSessions,
      other: Math.max(0, totalSessions - googleSessions - aiSessions),
      total: totalSessions,
    },
    aiSeries,
    topPages,
    countries,
    countriesOrganic,
    coverage: cov.coverage(),
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "ga4_traffic",
    status: "succeeded",
    input: { days },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { ai: aiSessions, channels: channels.length };
}

// GA4 conversion detail (event buckets + revenue + daily series).
async function jobGa4Conversions(c: any, uid: string, days: number) {
  if (!c.ga4_property) return { skipped: "kein ga4_property" };
  const { accessToken } = await getGoogleAccessToken(c.id);
  const propertyId = String(c.ga4_property).replace(/^properties\//, "");
  const base = ga4RunReportUrl(propertyId);
  // 13.09.2026: explizite Daten — "NdaysAgo".."today" waren N+1 Tage.
  const zr = zeitraum({ days, maxDays: 90 });
  const dateRanges = [ga4DateRange(zr)];
  // GA4-Coverage (21.09.2026): responseMetaData aller Reports → coverage im Snapshot.
  const cov = ga4CoverageSammler();
  const call = async (b: unknown) => {
    const r = await fetch(base, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(b),
    });
    if (!r.ok) throw new Error(`GA4 HTTP ${r.status}: ${await r.text().catch(() => "")}`);
    return cov.erfasse((await r.json()) as any);
  };
  let events: any[] = [];
  const breakdown = { phone: 0, mail: 0, maps: 0, contact: 0 };
  try {
    const ev = await call({
      dateRanges,
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "eventCount" }],
      orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
      limit: 200,
    });
    events = (ev.rows ?? []).map((r: any) => ({
      eventName: r.dimensionValues?.[0]?.value ?? "",
      count: Number(r.metricValues?.[0]?.value ?? 0),
    }));
    for (const e of events) {
      const b = convBucketOf(e.eventName);
      if (b) breakdown[b] += e.count;
    }
  } catch {
    /* optional */
  }
  // Lead-Breakdown je Kanal (01.10.2026): die Kacheln Phone/Mail/Maps/Contact
  // zeigen organisch statt alle Kanäle. null = Abfrage fehlgeschlagen →
  // UI fällt auf den Gesamtwert zurück.
  let breakdownByChannel: Record<string, ConvBreakdown> | null = null;
  const leadNames = events
    .map((e: any) => e.eventName as string)
    .filter((n: string) => !isFunnelEvent(n) && convBucketOf(n));
  if (leadNames.length === 0) breakdownByChannel = {};
  else
    try {
      const bc = await call({
        dateRanges,
        dimensions: [{ name: "eventName" }, { name: "sessionDefaultChannelGroup" }],
        metrics: [{ name: "eventCount" }],
        dimensionFilter: {
          filter: { fieldName: "eventName", inListFilter: { values: leadNames } },
        },
        limit: 1000,
      });
      breakdownByChannel = breakdownJeKanal(
        (bc.rows ?? []).map((r: any) => ({
          eventName: r.dimensionValues?.[0]?.value ?? "",
          channel: r.dimensionValues?.[1]?.value ?? "",
          count: Number(r.metricValues?.[0]?.value ?? 0),
        })),
        (n) => convBucketOf(n) as ConvBucket | null,
      );
    } catch {
      /* optional */
    }
  let revenue = 0,
    purchases = 0;
  try {
    const rev = await call({
      dateRanges,
      metrics: [{ name: "totalRevenue" }, { name: "transactions" }],
    });
    const mv = rev.rows?.[0]?.metricValues ?? [];
    revenue = Number(mv[0]?.value ?? 0);
    purchases = Number(mv[1]?.value ?? 0);
  } catch {
    /* optional */
  }
  let series: any[] = [];
  try {
    const tr = await call({
      dateRanges,
      dimensions: [{ name: "date" }],
      metrics: [{ name: "conversions" }, { name: "totalRevenue" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    });
    series = (tr.rows ?? []).map((r: any) => ({
      date: r.dimensionValues?.[0]?.value ?? "",
      conversions: Number(r.metricValues?.[0]?.value ?? 0),
      revenue: Number(r.metricValues?.[1]?.value ?? 0),
    }));
  } catch {
    /* optional */
  }
  // Detailed conversion listing (EzyRank-style rows). Filter to conversion event
  // NAMES so high-volume events (page_view, …) don't crowd out the rows.
  const convNames = events
    .map((e: any) => e.eventName)
    .filter((n: string) => !isFunnelEvent(n) && (convBucketOf(n) || isKaufEvent(n)));
  let rows: any[] = [];
  if (convNames.length > 0) {
    try {
      const rowsBody = (mitTx: boolean) => ({
        dateRanges,
        dimensions: [
          { name: "date" },
          { name: "eventName" },
          { name: "country" },
          { name: "sessionSource" },
          { name: "deviceCategory" },
          // Kanal additiv (31.08.): Conversions-Tab-Detailliste filtert auf
          // Organic; EzyAI braucht dieselben Zeilen ungefiltert (KI-Quellen).
          { name: "sessionDefaultChannelGroup" },
        ],
        // transactions (02.10.2026): Käufe als Buchungen statt Events zählen.
        metrics: [
          { name: "eventCount" },
          { name: "eventValue" },
          ...(mitTx ? [{ name: "transactions" }] : []),
        ],
        dimensionFilter: {
          filter: { fieldName: "eventName", inListFilter: { values: convNames } },
        },
        orderBys: [{ dimension: { dimensionName: "date" }, desc: true }],
        limit: 250,
      });
      const dr = await call(rowsBody(true)).catch(() => call(rowsBody(false)));
      rows = (dr.rows ?? []).map((r: any) => {
        const dv = r.dimensionValues ?? [];
        const mv = r.metricValues ?? [];
        const eventName = dv[1]?.value ?? "";
        const b = convBucketOf(eventName);
        return {
          date: dv[0]?.value ?? "",
          eventName,
          description: b ? CONV_BUCKET_LABEL[b] : eventName,
          country: dv[2]?.value ?? "",
          source: dv[3]?.value ?? "",
          device: dv[4]?.value ?? "",
          channel: dv[5]?.value ?? "",
          count: kaufZaehler(
            eventName,
            Number(mv[0]?.value ?? 0),
            mv[2] ? Number(mv[2].value ?? 0) : null,
          ),
          value: Number(mv[1]?.value ?? 0),
        };
      });
    } catch {
      /* optional */
    }
  }
  // WP3 (Dashboard-Ausbau): Kanal-Split additiv auch in ga4_conversions.
  let channels: any[] = [];
  try {
    const ch = await call({
      dateRanges,
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }, { name: "conversions" }, { name: "totalRevenue" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    });
    channels = (ch.rows ?? []).map((r: any) => ({
      channel: r.dimensionValues?.[0]?.value ?? "(other)",
      sessions: Number(r.metricValues?.[0]?.value ?? 0),
      conversions: Number(r.metricValues?.[1]?.value ?? 0),
      revenue: Number(r.metricValues?.[2]?.value ?? 0),
    }));
    // Doppelte purchase-Events in den Kanal-Conversions durch Transaktionen ersetzen.
    channels = kanaeleKaeufeBereinigt(channels, await ladeKaufJeKanal(call, dateRanges));
    // Kunden-Option ezyai_ads_in_organic: ChatGPT Ads → «AI Assistant» (05.11.2026)
    if (await adsInOrganic(c.id))
      channels = chatgptAdsInKiKanal(channels, await ladeChatgptAdsJeKanal(call, dateRanges));
  } catch {
    /* optional — Feld fehlt dann, UI blendet den Block aus */
  }
  // Je Buchung eine Zeile mit Nummer und Promocode (23.12.2026).
  const zeilen = kaeufeEinzeln(
    rows.slice(0, 200),
    purchases > 0 ? await ladeKaufZeilen(call, dateRanges) : null,
  );
  // Übersicht je Conversion (29.12.2026): Ereignis × Kanal, ungekürzt.
  const eventsJeKanal = await ladeEventsJeKanal(call, dateRanges, convNames);
  const result = {
    days,
    range: { from: zr.startDate, to: zr.endDate },
    breakdown,
    ...(breakdownByChannel ? { breakdownByChannel } : {}),
    events: events.slice(0, 25),
    ...(eventsJeKanal ? { eventsJeKanal } : {}),
    rows: zeilen.slice(0, 1000),
    revenue,
    purchases,
    series,
    ...(channels.length ? { channels } : {}),
    coverage: cov.coverage(),
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "ga4_conversions",
    status: "succeeded",
    input: { days },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return {
    revenue,
    leads: breakdown.phone + breakdown.mail + breakdown.maps + breakdown.contact,
    rows: rows.length,
  };
}

// AI Visibility — pull Canonry analytics into a canonry_ai_visibility snapshot.
async function jobAiVisibility(c: any, uid: string) {
  const baseUrl = process.env.CANONRY_BASE_URL;
  const key = process.env.CANONRY_API_KEY;
  if (!baseUrl || !key) return { skipped: "Canonry not configured" };
  if (!c.canonry_project) return { skipped: "kein canonry_project" };
  const root = normalizeCanonryBase(baseUrl);
  const p = encodeURIComponent(c.canonry_project);
  const get = async (path: string) => {
    try {
      const r = await fetch(`${root}${path}`, {
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return { ok: false as const, status: r.status, error: `HTTP ${r.status}` };
      return { ok: true as const, data: await r.json().catch(() => null) };
    } catch (e) {
      return { ok: false as const, error: redactSecrets(e) };
    }
  };
  const [visibility, metrics, sources, contentSources, health, competitors] = await Promise.all([
    get(`/projects/${p}/citations/visibility`),
    get(`/projects/${p}/analytics/metrics?window=all`),
    get(`/projects/${p}/analytics/sources?window=all&limit=50`),
    get(`/projects/${p}/content/sources`),
    get(`/projects/${p}/health/latest`),
    get(`/projects/${p}/competitors`),
  ]);
  const allFailed =
    !visibility.ok && !metrics.ok && !sources.ok && !contentSources.ok && !health.ok;
  const result = {
    generated_at: nowIso(),
    project: c.canonry_project,
    domain: c.domain ?? null,
    visibility: visibility.ok ? visibility.data : null,
    metrics: metrics.ok ? metrics.data : null,
    sources: sources.ok ? sources.data : null,
    contentSources: contentSources.ok ? contentSources.data : null,
    health: health.ok ? health.data : null,
    competitors: competitors.ok ? competitors.data : null,
  };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "canonry_ai_visibility",
    status: allFailed ? "failed" : "succeeded",
    input: { project: c.canonry_project },
    result,
    error: allFailed ? "All Canonry AI-visibility sections failed" : null,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return { ok: !allFailed };
}

// Google Ads — pull metrics into a google_ads snapshot (shared helper).
async function jobGoogleAds(c: any, uid: string, days: number) {
  const snap = await fetchAdsSnapshot(c.id, c.google_ads_customer, days);
  if (!snap.ok || !snap.result) return { skipped: snap.skipped || "Ads-Abruf fehlgeschlagen" };
  const r = snap.result;
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "google_ads",
    status: "succeeded",
    input: { days },
    result: r,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return {
    cost: r.totals.cost,
    clicks: r.totals.clicks,
    campaigns: r.campaigns.length,
    ...(r.error ? { error: r.error } : {}),
  };
}

// AWORK — match client to an AWORK project by name, pull its task board.
async function jobAworkTasks(c: any, uid: string) {
  const key = process.env.AWORK_API_KEY;
  if (!key) return { skipped: "AWORK_API_KEY fehlt" };
  const result: any = await fetchAworkForClient(c.name, key);
  if (result?.error) return { error: String(result.error).slice(0, 200) };
  await insertRun({
    client_id: c.id,
    organization_id: c.organization_id,
    triggered_by: uid,
    audit_type: "awork_tasks",
    status: "succeeded",
    input: { clientName: c.name },
    result,
    started_at: nowIso(),
    finished_at: nowIso(),
  });
  return {
    project: result?.project?.name ?? null,
    tasks: result?.counts?.total ?? 0,
    note: result?.note ?? undefined,
    _debug: result?._debug ?? undefined,
  };
}

export const Route = createFileRoute("/api/admin/populate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const roh = await request
          .clone()
          .json()
          .catch(() => ({}));
        return schreibModus.run({ ersetzeHeute: roh?.ersetzeHeute === true }, () =>
          populateAusfuehren(request),
        );
      },
    },
  },
});

async function populateAusfuehren(request: Request): Promise<Response> {
  const secret = process.env.ADMIN_AUTOMATION_SECRET;
  if (!secret)
    return Response.json(
      { ok: false, error: "ADMIN_AUTOMATION_SECRET not configured" },
      { status: 503 },
    );
  if ((request.headers.get("authorization") || "") !== `Bearer ${secret}`)
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ ok: false, error: "Invalid input" }, { status: 400 });
  const { client: sel, all, jobs, days, runGeo, geoSlug, minIntervalHours, force } = parsed.data;
  const wanted =
    jobs && jobs.length
      ? jobs
      : ([
          "ahrefs",
          "pagespeed",
          "gsc",
          "gsc_queries",
          "seo_history",
          "ga4",
          "ga4_traffic",
          "ga4_conversions",
          "ai_visibility",
        ] as const);

  // select("*"): tolerant gegenueber noch nicht applizierter Migration
  // (brand_terms/revenue_mode) — Deploy-Reihenfolge darf den 12h-Cron nie brechen.
  const query = supabaseAdmin.from("clients").select("*");
  let clients: any[] = [];
  // Pausierte Kunden (Admin-Status "paused") nehmen an Sammel-Läufen
  // nicht teil (Volkan 27.08.: deaktivieren statt löschen).
  if (all)
    clients = ((await query).data || []).filter(
      (c: any) => (c?.metadata ?? {})?.status !== "paused",
    );
  else if (sel && isUuid(sel)) clients = (await query.eq("id", sel)).data || [];
  else if (sel) clients = (await query.ilike("name", `%${sel}%`)).data || [];
  else return Response.json({ ok: false, error: "client oder all erforderlich" }, { status: 400 });
  if (!clients.length)
    return Response.json({ ok: false, error: "Kein Kunde gefunden" }, { status: 404 });

  // App-Freischaltung je Kunde (Volkan 09.09.2026: «nur Kunden updaten,
  // die im EzyRank auch verfuegbar sind» — z. B. Morosani Posthotel/
  // Schweizerhof/fiftyone sind reine EzyPerformance-Kunden). Semantik wie
  // appEnabledFor: keine Zeile = frei, enabled=false = gesperrt. Gilt nur
  // fuer Sammel-Laeufe (all:true); gezielte Einzelaufrufe bleiben frei.
  const appOff = new Map<string, Set<string>>();
  if (all) {
    try {
      const { data: caa } = await supabaseAdmin
        .from("client_app_access")
        .select("client_id, app, enabled")
        .in("app", ["seo", "geo"]);
      for (const r of (caa || []) as any[]) {
        if (r.enabled === false) {
          if (!appOff.has(r.client_id)) appOff.set(r.client_id, new Set());
          appOff.get(r.client_id)!.add(String(r.app));
        }
      }
    } catch {
      /* Tabelle optional — dann alle Apps frei (Legacy) */
    }
  }
  const SEO_JOBS = new Set(["ahrefs", "pagespeed", "gsc", "gsc_queries", "seo_history"]);
  // GA4-Schnappschuesse (23.09.2026): braucht EzyRank UND EzyAI — der
  // Conversions-Tab, der Traffic-Tab und die Agentur-Kacheln von EzyAI
  // lesen ga4_traffic/ga4_conversions. Seit 09.09. hingen sie am
  // EzyRank-Gate; EzyAI-only-Kunden (Gasser, Bomatec, Visionary, …)
  // bekamen zwei Wochen keine GA4-Daten mehr. Jetzt: nur gesperrt, wenn
  // BEIDE Apps aus sind.
  const GA4_JOBS = new Set(["ga4", "ga4_traffic", "ga4_conversions"]);
  const jobGesperrt = (clientId: string, job: string): string | null => {
    const off = appOff.get(clientId);
    if (!off) return null;
    if (off.has("seo") && SEO_JOBS.has(job)) return "nicht in EzyRank (App-Zugriff aus)";
    if (off.has("seo") && off.has("geo") && GA4_JOBS.has(job))
      return "weder in EzyRank noch in EzyAI (App-Zugriff aus)";
    if (off.has("geo") && job === "ai_visibility") return "nicht in EzyAI (App-Zugriff aus)";
    return null;
  };

  // --- Diagnostics: why is a dashboard empty? ---
  if (parsed.data.debug) {
    const cBase = process.env.CANONRY_BASE_URL;
    const cKey = process.env.CANONRY_API_KEY;
    const dbg: any[] = [];
    for (const c of clients) {
      const d: any = {
        client: c.name,
        domain: c.domain,
        canonry_project: c.canonry_project ?? null,
        gsc_property: c.gsc_property ?? null,
        ga4_property: c.ga4_property ?? null,
        google_ads_customer: c.google_ads_customer ?? null,
        canonryEnv: { baseSet: !!cBase, keySet: !!cKey },
      };
      if (cBase && cKey && c.canonry_project) {
        try {
          const root = normalizeCanonryBase(cBase);
          const r = await fetch(`${root}/projects/${encodeURIComponent(c.canonry_project)}`, {
            headers: { Authorization: `Bearer ${cKey}`, Accept: "application/json" },
            signal: AbortSignal.timeout(10_000),
          });
          d.canonryProjectFetch = { status: r.status, ok: r.ok };
          if (!r.ok)
            d.canonryProjectFetch.body = redactSecrets(
              (await r.text().catch(() => "")).slice(0, 150),
            );
        } catch (e) {
          d.canonryProjectFetch = { error: redactSecrets(e) };
        }
      }
      try {
        const { data: ar } = await supabaseAdmin
          .from("audit_runs")
          .select("audit_type, created_at")
          .eq("client_id", c.id)
          .order("created_at", { ascending: false })
          .limit(8);
        d.recentAuditRuns = (ar || []).map((x: any) => x.audit_type);
      } catch (e) {
        d.recentAuditRuns = redactSecrets(e);
      }
      dbg.push(d);
    }
    return Response.json({ ok: true, debug: dbg });
  }

  const results: any[] = [];
  let metaOk = 0;
  let metaFail = 0;
  for (const c of clients) {
    const clientStartedAt = nowIso();
    const uid = await ownerOf(c.organization_id);
    const jr: Record<string, unknown> = {};
    if (!uid) {
      results.push({ client: c.name, error: "Kein Org-User für triggered_by" });
      continue;
    }
    for (const j of wanted) {
      try {
        const gesperrt = jobGesperrt(c.id, j);
        if (gesperrt) {
          jr[j] = { skipped: gesperrt };
          continue;
        }
        // Freshness guard: skip data jobs that ran recently (avoids double-spend
        // when more than one 12h trigger fires). geo is guarded by its own sweep.
        const at = JOB_AUDIT_TYPE[j];
        if (at && !force && (await ranWithin(c.id, at, minIntervalHours))) {
          jr[j] = { skipped: "fresh" };
          continue;
        }
        if (j === "ahrefs") jr.ahrefs = await jobAhrefs(c, uid);
        else if (j === "pagespeed") jr.pagespeed = await jobPagespeed(c, uid, days);
        else if (j === "gsc") jr.gsc = await jobGsc(c, uid, days);
        else if (j === "gsc_queries") jr.gsc_queries = await jobGscQueries(c, uid, days, force);
        else if (j === "seo_history") jr.seo_history = await jobSeoHistory(c, uid, force);
        else if (j === "ga4") jr.ga4 = await jobGa4(c, uid, days);
        else if (j === "ga4_traffic") jr.ga4_traffic = await jobGa4Traffic(c, uid, days);
        else if (j === "ga4_conversions")
          jr.ga4_conversions = await jobGa4Conversions(c, uid, days);
        else if (j === "ai_visibility") jr.ai_visibility = await jobAiVisibility(c, uid);
        else if (j === "google_ads") jr.google_ads = await jobGoogleAds(c, uid, days);
        else if (j === "awork_tasks") jr.awork_tasks = await jobAworkTasks(c, uid);
        else if (j === "geo") jr.geo = await jobGeo(c, { runGeo, geoSlug });
      } catch (e) {
        jr[j] = { error: redactSecrets(e) };
      }
    }
    // WP4/A4.1 (Dashboard-Ausbau): Frische-Metadaten je Lauf — auch bei
    // Teilfehlern. Quelle -> ok | fail | skipped (+ ts, kurzer Fehler).
    try {
      const srcOf = (v: any, extra?: Record<string, unknown>) => {
        if (!v) return { status: "skipped" as const, ts: nowIso() };
        if (v.error)
          return {
            status: "fail" as const,
            error: String(v.error).slice(0, 160),
            ts: nowIso(),
          };
        if (v.skipped)
          return {
            status: "skipped" as const,
            note: String(v.skipped).slice(0, 80),
            ts: nowIso(),
          };
        return { status: "ok" as const, ts: nowIso(), ...(extra || {}) };
      };
      const cruxOrigin = (jr.pagespeed as any)?.dataOrigin;
      const sources: Record<string, unknown> = {
        ahrefs: srcOf(jr.ahrefs),
        gsc: srcOf(jr.gsc),
        gsc_queries: srcOf(jr.gsc_queries),
        crux: srcOf(jr.pagespeed, cruxOrigin ? { dataOrigin: cruxOrigin } : undefined),
        ga4: srcOf(jr.ga4),
        ga4_traffic: srcOf(jr.ga4_traffic),
        ga4_conversions: srcOf(jr.ga4_conversions),
        canonry: srcOf(jr.ai_visibility),
      };
      for (const s of Object.values(sources) as any[]) {
        if (s.status === "ok") metaOk++;
        else if (s.status === "fail") metaFail++;
      }
      await insertRun({
        client_id: c.id,
        organization_id: c.organization_id,
        triggered_by: uid,
        audit_type: "populate_meta",
        status: "succeeded",
        input: { jobs: wanted },
        result: { startedAt: clientStartedAt, finishedAt: nowIso(), sources },
        started_at: clientStartedAt,
        finished_at: nowIso(),
      });
    } catch {
      /* Meta-Zeile darf den Lauf nie scheitern lassen */
    }
    results.push({ client: c.name, domain: c.domain, jobs: jr });
  }
  // WP4/A4.2: Heartbeat an den n8n-Watchdog (5s-Timeout, darf den Lauf nie
  // scheitern lassen). Secret aus Env; Ergebnis wird zur Diagnose in der
  // Antwort mitgegeben (sent | no-secret | error:<kurz>).
  let heartbeat = "no-secret";
  try {
    const hbSecret = process.env.N8N_AGENT_WEBHOOK_SECRET;
    // Stündlicher Gratis-Takt: kein Heartbeat (n8n-Execution-Limit, Juli 2026).
    if (schreibModus.getStore()?.ersetzeHeute) heartbeat = "skip:stuendlich";
    else if (hbSecret) {
      try {
        const hr = await fetch("https://ezyone.app.n8n.cloud/webhook/agent-heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Ezy-Auth": hbSecret },
          body: JSON.stringify({
            client: "ezyhub",
            agent: "populate-job",
            status: metaFail > 0 ? "fehler" : "ok",
            note: `${metaOk} Quellen ok, ${metaFail} fail`,
          }),
          signal: AbortSignal.timeout(5000),
        });
        heartbeat = hr.ok ? "sent" : `error:HTTP ${hr.status}`;
      } catch (e) {
        heartbeat = `error:${String((e as Error)?.message || e).slice(0, 60)}`;
      }
    }
  } catch {
    /* nie den Lauf scheitern lassen */
  }
  return Response.json({ ok: true, count: clients.length, heartbeat, results });
}
