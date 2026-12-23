// Käufe einzeln statt zusammengezählt (23.12.2026, Hôtel des Horlogers): die
// Detailliste im Conversions-Tab zeigt je Buchung eine Zeile mit Buchungsnummer
// und Promocode. Der Code stammt aus dem Parameter `coupon` am GA4-Event
// purchase, sonst aus der URL der Einstiegsseite (z. B. ?promoCode=APBB, gilt
// auch rückwirkend). Er belegt, dass mit dem Code gesucht wurde, nicht dass die
// Rate tatsächlich rabattiert war. Geteilt von Live-Route und Populate-Snapshot.

export type ConvZeile = {
  date: string; // "YYYYMMDD" wie GA4
  eventName: string;
  description: string;
  country: string;
  source: string;
  device: string;
  channel: string;
  count: number;
  value: number;
  transactionId?: string;
  coupon?: string;
};

type Ga4Call = (body: unknown) => Promise<{
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}>;

const CODE_PARAMETER = new Set(["promocode", "promo_code", "couponcode", "coupon_code", "coupon"]);

/** Einheitliche Schreibweise («apbb » = «APBB»); leer oder «(not set)» → null. */
export function codeNormalisiert(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s || /^\((not set|other|data not available)\)$/i.test(s)) return null;
  return s.toUpperCase().slice(0, 40);
}

/** Promocode aus einem Pfad oder einer URL mit Query-String. */
export function codeAusUrl(url: unknown): string | null {
  const s = String(url ?? "");
  const i = s.indexOf("?");
  if (i < 0) return null;
  for (const [k, v] of new URLSearchParams(s.slice(i + 1).split("#")[0])) {
    if (!CODE_PARAMETER.has(k.toLowerCase())) continue;
    const code = codeNormalisiert(v);
    if (code) return code;
  }
  return null;
}

/** Käufe mit Buchungsnummer, je Nummer eine Zeile. null = Abfrage nicht möglich. */
export async function ladeKaufZeilen(
  call: Ga4Call,
  dateRanges: unknown,
): Promise<ConvZeile[] | null> {
  try {
    const r = await call({
      dateRanges,
      dimensions: [
        { name: "date" },
        { name: "country" },
        { name: "sessionSource" },
        { name: "deviceCategory" },
        { name: "sessionDefaultChannelGroup" },
        { name: "transactionId" },
        { name: "orderCoupon" },
        { name: "landingPagePlusQueryString" },
      ],
      metrics: [{ name: "eventCount" }, { name: "eventValue" }, { name: "purchaseRevenue" }],
      dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "purchase" } } },
      orderBys: [{ dimension: { dimensionName: "date" }, desc: true }],
      limit: 10000,
    });
    // Dieselbe Nummer kann mehrfach kommen (doppelt feuernde Tags): eine Zeile,
    // Herkunft und Betrag vom Event mit dem höchsten Wert.
    const jeNummer = new Map<
      string,
      { zeile: ConvZeile; kauf: string | null; einstieg: string | null }
    >();
    for (const row of r.rows ?? []) {
      const d = (i: number) => row.dimensionValues?.[i]?.value ?? "";
      const m = (i: number) => Number(row.metricValues?.[i]?.value ?? 0) || 0;
      const nummer = d(5).trim();
      if (!nummer || nummer === "(not set)") continue;
      // purchaseRevenue ist je Nummer dedupliziert; ohne Umsatz der Event-Wert.
      const wert = m(2) > 0 ? m(2) : m(1) / Math.max(1, m(0));
      const zeile: ConvZeile = {
        date: d(0),
        eventName: "purchase",
        description: "purchase",
        country: d(1),
        source: d(2),
        device: d(3),
        channel: d(4),
        count: 1,
        value: Math.round(wert * 100) / 100,
        transactionId: nummer,
      };
      const kauf = codeNormalisiert(d(6));
      const einstieg = codeAusUrl(d(7));
      const da = jeNummer.get(nummer);
      if (!da) {
        jeNummer.set(nummer, { zeile, kauf, einstieg });
        continue;
      }
      da.kauf ??= kauf;
      da.einstieg ??= einstieg;
      if (zeile.value > da.zeile.value) da.zeile = zeile;
    }
    return [...jeNummer.values()].map(({ zeile, kauf, einstieg }) => {
      const code = kauf ?? einstieg;
      return code ? { ...zeile, coupon: code } : zeile;
    });
  } catch {
    return null;
  }
}

/**
 * Ersetzt die zusammengezählten purchase-Zeilen durch die Einzelbuchungen,
 * neueste zuerst. Sammelzeilen ohne passende Buchungsnummer (gleicher Tag und
 * Kanal) bleiben stehen — Kunden ohne transaction_id sehen dasselbe wie bisher.
 */
export function kaeufeEinzeln<T extends Record<string, unknown>>(
  rows: T[],
  kaeufe: ConvZeile[] | null,
): Array<T | ConvZeile> {
  if (!kaeufe?.length) return rows;
  const key = (z: Record<string, unknown>) => `${z.date}|${z.channel}`;
  const mitNummer = new Set(kaeufe.map(key));
  return [...rows.filter((r) => r.eventName !== "purchase" || !mitNummer.has(key(r))), ...kaeufe]
    .map((zeile, i) => ({ zeile, i }))
    .sort((a, b) => String(b.zeile.date).localeCompare(String(a.zeile.date)) || a.i - b.i)
    .map(({ zeile }) => zeile);
}
