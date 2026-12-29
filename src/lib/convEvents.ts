// Conversion-Events (01.10.2026, Morosani-Befund): GA4-E-Commerce-Funnel-
// Schritte sind KEINE Conversions. «begin_checkout» passte auf das Kauf-Muster
// (/checkout/) und zählte als Purchase — Morosani organisch 62 statt 37 Käufe.
// Geteilt von Live-Route, Populate-Snapshot und Conversions-Tab.

const FUNNEL_EVENT_RE =
  /^(begin_checkout|add_to_cart|remove_from_cart|view_cart|add_payment_info|add_shipping_info|add_to_wishlist|view_item|view_item_list|select_item|view_promotion|select_promotion)$/i;

/** GA4-Standard-Funnel-Schritt (Warenkorb, Checkout-Beginn …), kein Abschluss. */
export function isFunnelEvent(eventName: unknown): boolean {
  return FUNNEL_EVENT_RE.test(String(eventName ?? "").trim());
}

type Kanal = { channel?: string; revenue?: number | string | null };

/**
 * Umsatz für die Kachel «Generated»: nur Organic Search (EzyRank) bzw.
 * Organic Search + AI Assistant (EzyAI). Fehlt der Kanal-Split oder der
 * Kanal-Umsatz, gilt der Gesamtumsatz (`organisch: false`).
 */
export function generatedUmsatz(
  channels: Kanal[] | null | undefined,
  mitKi: boolean,
  gesamt: number,
): { umsatz: number; organisch: boolean } {
  const passend = (channels ?? []).filter((ch) => istOrganischerKanal(ch.channel, mitKi));
  if (!passend.some((ch) => ch.revenue != null)) return { umsatz: gesamt, organisch: false };
  return {
    umsatz: passend.reduce((a, ch) => a + (Number(ch.revenue) || 0), 0),
    organisch: true,
  };
}

type PromoZeile = { channel?: unknown; coupon?: unknown; value?: unknown };

/**
 * Teilt den Betrag der Kachel «Generated» in Buchungen mit und ohne Promocode
 * (25.12.2026). «Ohne» ist der Rest zum Kachelbetrag, damit beide zusammen
 * immer die Kachel ergeben. null = keine Buchung mit Promocode, kein Schalter.
 */
export function generatedNachPromo(
  rows: PromoZeile[] | null | undefined,
  mitKi: boolean,
  generated: { umsatz: number; organisch: boolean },
): { mit: number; ohne: number } | null {
  const promo = (rows ?? []).filter(
    (r) => r.coupon && (!generated.organisch || istOrganischerKanal(r.channel, mitKi)),
  );
  if (!promo.length) return null;
  const summe = promo.reduce((a, r) => a + (Number(r.value) || 0), 0);
  const mit = Math.min(summe, generated.umsatz);
  return { mit, ohne: generated.umsatz - mit };
}

export type ConvBreakdown = { phone: number; mail: number; maps: number; contact: number };
export type ConvBucket = keyof ConvBreakdown;

/** Kanäle, die als «organisch» zählen: Organic Search, in EzyAI plus AI Assistant. */
export function istOrganischerKanal(channel: unknown, mitKi: boolean): boolean {
  const ch = String(channel ?? "");
  return /^organic search$/i.test(ch) || (mitKi && /^ai assistant$/i.test(ch));
}

/**
 * Lead-Breakdown je GA4-Kanal (01.10.2026): Zeilen eventName × Kanal →
 * { Kanal: {phone, mail, maps, contact} }. Funnel-Schritte zählen nie.
 */
export function breakdownJeKanal(
  rows: Array<{ eventName: string; channel: string; count: number }>,
  bucketOf: (eventName: string) => ConvBucket | null,
): Record<string, ConvBreakdown> {
  const out: Record<string, ConvBreakdown> = {};
  for (const r of rows) {
    if (isFunnelEvent(r.eventName)) continue;
    const b = bucketOf(r.eventName);
    if (!b) continue;
    const ch = r.channel || "(other)";
    out[ch] ??= { phone: 0, mail: 0, maps: 0, contact: 0 };
    out[ch][b] += Number(r.count) || 0;
  }
  return out;
}

/**
 * Organischer Lead-Breakdown für die Kacheln Phone/Mail/Maps/Contact.
 * null = Snapshot ohne Kanal-Aufteilung (ältere Läufe) → Aufrufer zeigt den
 * Gesamtwert und beschriftet ihn als «alle Kanäle».
 */
export function organischerBreakdown(
  jeKanal: Record<string, Partial<ConvBreakdown>> | null | undefined,
  mitKi: boolean,
): ConvBreakdown | null {
  if (!jeKanal || typeof jeKanal !== "object") return null;
  const sum: ConvBreakdown = { phone: 0, mail: 0, maps: 0, contact: 0 };
  for (const [ch, b] of Object.entries(jeKanal)) {
    if (!istOrganischerKanal(ch, mitKi) || !b) continue;
    for (const k of Object.keys(sum) as ConvBucket[]) sum[k] += Number(b[k]) || 0;
  }
  return sum;
}

/**
 * Käufe als Transaktionen zählen (02.10.2026, Morosani: doppelt feuernde
 * Kauf-Tags blähten die Event-Zahl ~3,5-fach auf). Für `purchase` gilt die Zahl
 * eindeutiger Buchungsnummern (GA4 `transactions`), sofern vorhanden; sonst und
 * für alle anderen Events die Event-Zahl.
 */
export function kaufZaehler(
  eventName: unknown,
  eventCount: number,
  transactions: number | null,
): number {
  if (String(eventName ?? "") === "purchase" && transactions != null && transactions > 0) {
    return transactions;
  }
  return eventCount;
}

export type KaufJeKanal = Record<string, { keyEvents: number; transactions: number }>;

/**
 * Kanal-Conversions (Key Events) um doppelte `purchase`-Events bereinigen:
 * Conversions − purchase-Key-Events + Transaktionen. Nur wenn `purchase` in dem
 * Kanal als Key Event zählt und Transaktionen hat; sonst unverändert.
 */
export function kanaeleKaeufeBereinigt<T extends { channel?: string; conversions?: number | null }>(
  channels: T[],
  kauf: KaufJeKanal | null | undefined,
): T[] {
  if (!kauf) return channels;
  return channels.map((ch) => {
    const k = kauf[String(ch.channel ?? "")];
    if (!k || ch.conversions == null || !(k.keyEvents > 0) || !(k.transactions > 0)) return ch;
    return {
      ...ch,
      conversions: Math.max(0, Number(ch.conversions) - k.keyEvents + k.transactions),
    };
  });
}

type Ga4Call = (body: unknown) => Promise<{
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}>;

/** purchase je Kanal: Key Events + Transaktionen. null = Abfrage nicht möglich. */
export async function ladeKaufJeKanal(
  call: Ga4Call,
  dateRanges: unknown,
): Promise<KaufJeKanal | null> {
  try {
    const r = await call({
      dateRanges,
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "keyEvents" }, { name: "transactions" }],
      dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "purchase" } } },
    });
    const out: KaufJeKanal = {};
    for (const row of r.rows ?? []) {
      out[row.dimensionValues?.[0]?.value ?? "(other)"] = {
        keyEvents: Number(row.metricValues?.[0]?.value ?? 0) || 0,
        transactions: Number(row.metricValues?.[1]?.value ?? 0) || 0,
      };
    }
    return out;
  } catch {
    return null;
  }
}

// ── ChatGPT Ads im Kanal «AI Assistant» (05.11.2026, Morosani) ─────────────
// Kunden-Option clients.metadata.ezyai_ads_in_organic: bezahlte ChatGPT-Klicks
// (Quelle chatgpt/openai, Kanal «Paid …»/«Cross-network») werden in der
// Kanal-Tabelle aus ihrem Paid-Kanal in «AI Assistant» verschoben — gleiche
// Zählweise wie EzyAI Organic mit dieser Option. Summe aller Kanäle bleibt gleich.

type KanalZeile = {
  channel?: string;
  sessions?: number | null;
  conversions?: number | null;
  revenue?: number | null;
};
export type ChatgptAdsJeKanal = Record<
  string,
  { sessions: number; conversions: number; revenue: number }
>;

const KI_KANAL = "AI Assistant";
const PAID_KANAL_RE = /^(paid|cross-network)/i;

/** Verschiebt ChatGPT-Ads-Werte aus den Paid-Kanälen nach «AI Assistant». */
export function chatgptAdsInKiKanal<T extends KanalZeile>(
  channels: T[],
  ads: ChatgptAdsJeKanal | null | undefined,
): T[] {
  if (!ads) return channels;
  const minus = (a: number | null | undefined, b: number) =>
    a == null ? a : Math.max(0, Number(a) - b);
  const plus = (a: number | null | undefined, b: number) => (a == null ? a : Number(a) + b);
  let summe = { sessions: 0, conversions: 0, revenue: 0 };
  const out = channels.map((ch) => {
    const k = ads[String(ch.channel ?? "")];
    if (!k || !PAID_KANAL_RE.test(String(ch.channel ?? ""))) return ch;
    summe = {
      sessions: summe.sessions + k.sessions,
      conversions: summe.conversions + k.conversions,
      revenue: summe.revenue + k.revenue,
    };
    return {
      ...ch,
      sessions: minus(ch.sessions, k.sessions),
      conversions: minus(ch.conversions, k.conversions),
      revenue: minus(ch.revenue, k.revenue),
    };
  });
  if (!summe.sessions && !summe.conversions && !summe.revenue) return channels;
  const i = out.findIndex(
    (ch) => String(ch.channel ?? "").toLowerCase() === KI_KANAL.toLowerCase(),
  );
  if (i >= 0) {
    const ch = out[i];
    out[i] = {
      ...ch,
      sessions: plus(ch.sessions, summe.sessions),
      conversions: plus(ch.conversions, summe.conversions),
      revenue: plus(ch.revenue, summe.revenue),
    };
  } else {
    out.push({
      channel: KI_KANAL,
      sessions: summe.sessions,
      conversions: summe.conversions,
      revenue: summe.revenue,
    } as T);
  }
  return out.sort((a, b) => Number(b.sessions ?? 0) - Number(a.sessions ?? 0));
}

/** ChatGPT-Ads je Paid-Kanal aus GA4. null = Abfrage nicht möglich. */
export async function ladeChatgptAdsJeKanal(
  call: Ga4Call,
  dateRanges: unknown,
): Promise<ChatgptAdsJeKanal | null> {
  try {
    const r = await call({
      dateRanges,
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }, { name: "conversions" }, { name: "totalRevenue" }],
      dimensionFilter: {
        filter: {
          fieldName: "sessionSource",
          stringFilter: {
            matchType: "PARTIAL_REGEXP",
            value: "chatgpt|openai",
            caseSensitive: false,
          },
        },
      },
    });
    const out: ChatgptAdsJeKanal = {};
    for (const row of r.rows ?? []) {
      const kanal = row.dimensionValues?.[0]?.value ?? "";
      if (!PAID_KANAL_RE.test(kanal)) continue;
      out[kanal] = {
        sessions: Number(row.metricValues?.[0]?.value ?? 0) || 0,
        conversions: Number(row.metricValues?.[1]?.value ?? 0) || 0,
        revenue: Number(row.metricValues?.[2]?.value ?? 0) || 0,
      };
    }
    return out;
  } catch {
    return null;
  }
}

// ── Zählregeln (02.10.2026, GTM-Conversion-Audit) ─────────────────────────────
// Vorher zu grob: «form» zählte form_start/form_aborted, «submit» Suche und
// Newsletter, «tel» ohne Wortgrenze traf «Bestellen»/«Hotels», «kauf» Ticket-
// Klicks; Müll-Events (gtm.dom, Mews distributor*/ga4_*, Eventname = Mess-ID)
// wurden mitgezählt; Anfragen wie booking_request/seminar_request fehlten.

const MUELL_RE = /^(gtm\.|ga4_|distributor)|^G-[A-Z0-9]{6,}$|^google_analytics$/i;
const KEIN_LEAD_RE =
  /^form_(start|aborted?|abandon\w*|submit|interaction)$|search|newsletter|signup|sign_up|login/i;

/** Technische oder fehlkonfigurierte Events, die nie als Conversion zählen. */
export function isMuellEvent(eventName: unknown): boolean {
  return MUELL_RE.test(String(eventName ?? "").trim());
}

const BUCKET_RE: Array<{ key: ConvBucket; re: RegExp }> = [
  // «tel» nur am Wortanfang (nicht «Bes-tel-len», «Ho-tel-s»); phone/call/anruf überall
  { key: "phone", re: /phone|call|anruf|(^|[^a-z])tel/i },
  { key: "mail", re: /mail/i },
  { key: "maps", re: /(^|[^a-z])map|route|direction|wegbeschreibung|standort/i },
  {
    key: "contact",
    re: /contact|kontakt|lead|anfrage|offerte|offer|quote|request|formular|form_submitted|form_success|reserv/i,
  },
];

/** Lead-Kategorie eines GA4-Events (Phone/Mail/Maps/Contact) oder null. */
export function convBucketVon(eventName: unknown): ConvBucket | null {
  const n = String(eventName ?? "").trim();
  if (!n || isMuellEvent(n) || isFunnelEvent(n) || KEIN_LEAD_RE.test(n)) return null;
  return BUCKET_RE.find((b) => b.re.test(n))?.key ?? null;
}

/** Abschluss-Event (Kauf/Buchung), keine Funnel-Schritte, kein Ticket-«Kaufen»-Klick. */
export function isKaufEvent(eventName: unknown): boolean {
  const n = String(eventName ?? "").trim();
  if (!n || isMuellEvent(n) || isFunnelEvent(n)) return false;
  return /purchase|transaction|^order$|_order$|^order_/i.test(n);
}

/**
 * Käufe ohne Wert ausblenden (20.10.2026, Campagnola): Mews meldet je Buchung
 * zusätzlich «purchase» ohne Betrag/Nummer, die ein Fremd-Tag an GA4 weitergibt.
 * Gibt es im Ergebnis echte Käufe mit Wert, sind wertlose Kaufzeilen Duplikate
 * und fallen weg. Ohne einen einzigen Kauf mit Wert bleibt alles stehen (Kunden
 * ohne Umsatz-Tracking).
 */
export function ohneWertloseKaeufe<T extends { eventName?: unknown; value?: unknown }>(
  rows: T[],
): T[] {
  const mitWert = rows.some((r) => isKaufEvent(r.eventName) && Number(r.value) > 0);
  if (!mitWert) return rows;
  return rows.filter((r) => !isKaufEvent(r.eventName) || Number(r.value) > 0);
}

// ── Übersicht je Conversion (29.12.2026, Pandinavia) ──────────────────────────
// Eine Zeile je Ereignis mit «organisch» und «alle Kanäle». Quelle ist eine
// eigene GA4-Abfrage Ereignis × Kanal: die Detailliste ist auf 200 Zeilen
// gekürzt und ergäbe bei grossen Kunden zu tiefe Summen.

export type EventJeKanal = { eventName: string; channel: string; count: number };
export type UebersichtZeile = { eventName: string; organisch: number; alle: number };

/** Anzahl je Ereignis und Kanal, `purchase` als Transaktionen. null = nicht möglich. */
export async function ladeEventsJeKanal(
  call: Ga4Call,
  dateRanges: unknown,
  eventNames: string[],
): Promise<EventJeKanal[] | null> {
  if (!eventNames.length) return [];
  const body = (mitTx: boolean) => ({
    dateRanges,
    dimensions: [{ name: "eventName" }, { name: "sessionDefaultChannelGroup" }],
    metrics: [{ name: "eventCount" }, ...(mitTx ? [{ name: "transactions" }] : [])],
    dimensionFilter: {
      filter: { fieldName: "eventName", inListFilter: { values: eventNames } },
    },
    limit: 1000,
  });
  try {
    const r = await call(body(true)).catch(() => call(body(false)));
    const roh = (r.rows ?? []).map((row) => ({
      eventName: row.dimensionValues?.[0]?.value ?? "",
      channel: row.dimensionValues?.[1]?.value || "(other)",
      count: Number(row.metricValues?.[0]?.value ?? 0) || 0,
      tx: Number(row.metricValues?.[1]?.value ?? 0) || 0,
    }));
    const mitTx = roh.some((x) => x.eventName === "purchase" && x.tx > 0);
    return roh
      .map(({ tx, ...x }) => (mitTx && x.eventName === "purchase" ? { ...x, count: tx } : x))
      .filter((x) => x.count > 0);
  } catch {
    return null;
  }
}

type UebersichtDetail = {
  eventName?: unknown;
  channel?: unknown;
  count?: unknown;
  value?: unknown;
};

/**
 * Übersicht für den Conversions-Tab, häufigste zuerst. Ältere Snapshots ohne
 * `eventsJeKanal` rechnen aus der Detailliste, sofern sie vollständig ist und
 * den Kanal kennt; sonst null (keine Übersicht statt falscher Summen).
 */
export function conversionUebersicht(o: {
  eventsJeKanal?: EventJeKanal[] | null;
  rows?: UebersichtDetail[] | null;
  mitKi: boolean;
  ignoriert?: ReadonlySet<string>;
  umgeordnet?: Array<{ von: string; nach: string }>;
}): UebersichtZeile[] | null {
  let basis: EventJeKanal[];
  if (Array.isArray(o.eventsJeKanal)) {
    basis = [
      ...o.eventsJeKanal,
      // Manuell umgeordnete Buchungen (Detailliste enthält sie bereits).
      ...(o.umgeordnet ?? []).flatMap((u) => [
        { eventName: "purchase", channel: u.von, count: -1 },
        { eventName: "purchase", channel: u.nach, count: 1 },
      ]),
    ];
  } else {
    const rows = o.rows ?? [];
    if (!rows.length || rows.length >= 200 || rows.some((r) => r.channel == null)) return null;
    basis = ohneWertloseKaeufe(rows).map((r) => ({
      eventName: String(r.eventName ?? ""),
      channel: String(r.channel),
      count: Number(r.count) || 0,
    }));
  }
  const map = new Map<string, UebersichtZeile>();
  for (const e of basis) {
    if (o.ignoriert?.has(e.eventName) || isFunnelEvent(e.eventName)) continue;
    if (!convBucketVon(e.eventName) && !isKaufEvent(e.eventName)) continue;
    const z = map.get(e.eventName) ?? { eventName: e.eventName, organisch: 0, alle: 0 };
    z.alle += e.count;
    if (istOrganischerKanal(e.channel, o.mitKi)) z.organisch += e.count;
    map.set(e.eventName, z);
  }
  return [...map.values()]
    .filter((z) => z.alle > 0)
    .sort((a, b) => b.alle - a.alle || a.eventName.localeCompare(b.eventName));
}

const STANDARD_NAMEN: Record<string, string> = {
  purchase: "Kauf",
  generate_lead: "Anfrage",
  contact_form: "Kontaktformular",
  phone_click: "Telefon-Klick",
  mail_click: "E-Mail-Klick",
  email_click: "E-Mail-Klick",
  maps_click: "Route/Karte",
};

/** Anzeigename ohne hinterlegtes Label: üblicher Name oder lesbarer Eventname. */
export function conversionStandardName(eventName: string): string {
  return STANDARD_NAMEN[eventName] ?? eventName.replace(/_/g, " ");
}
