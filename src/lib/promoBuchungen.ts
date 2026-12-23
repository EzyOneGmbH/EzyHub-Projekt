// Buchungen mit Promocode (23.12.2026, Hôtel des Horlogers): welche Käufe liefen
// über einen Code, je Buchungsnummer. Zwei Quellen, in dieser Reihenfolge:
//   1. «kauf»     — Parameter `coupon` am GA4-Event purchase (orderCoupon)
//   2. «einstieg» — Code in der URL der Einstiegsseite (z. B. ?promoCode=APBB),
//                   gilt auch rückwirkend für Käufe ohne coupon-Parameter
// Beides belegt, dass mit dem Code gesucht wurde, nicht dass die Rate
// tatsächlich rabattiert war. Geteilt von Live-Route und Populate-Snapshot.

export type PromoBuchung = {
  datum: string; // "YYYYMMDD" wie GA4
  nummer: string;
  code: string;
  herkunft: "kauf" | "einstieg";
  umsatz: number;
  kanal: string;
  quelle: string;
};

export type PromoBuchungen = {
  buchungen: PromoBuchung[]; // nur Käufe mit Code, neueste zuerst
  gesamt: { buchungen: number; umsatz: number }; // alle Käufe im Zeitraum
};

type Ga4Call = (body: unknown) => Promise<{
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
}>;

const CODE_PARAMETER = new Set(["promocode", "promo_code", "couponcode", "coupon_code", "coupon"]);

const rappen = (n: number) => Math.round(n * 100) / 100;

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

/** Käufe je Buchungsnummer laden. null = Abfrage nicht möglich. */
export async function ladePromoBuchungen(
  call: Ga4Call,
  dateRanges: unknown,
): Promise<PromoBuchungen | null> {
  try {
    const r = await call({
      dateRanges,
      dimensions: [
        { name: "date" },
        { name: "transactionId" },
        { name: "orderCoupon" },
        { name: "landingPagePlusQueryString" },
        { name: "sessionDefaultChannelGroup" },
        { name: "sessionSource" },
      ],
      metrics: [{ name: "purchaseRevenue" }],
      dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "purchase" } } },
      orderBys: [{ dimension: { dimensionName: "date" }, desc: true }],
      limit: 10000,
    });
    // Eine Buchung zählt einmal, auch wenn das Event mehrfach kam. Umsatz: GA4
    // schreibt ihn nur dem ersten Event zu, darum das Maximum der Zeilen.
    const jeNummer = new Map<
      string,
      Omit<PromoBuchung, "code" | "herkunft"> & { kauf: string | null; einstieg: string | null }
    >();
    for (const row of r.rows ?? []) {
      const d = (i: number) => row.dimensionValues?.[i]?.value ?? "";
      const nummer = d(1).trim();
      if (!nummer || nummer === "(not set)") continue;
      const umsatz = Number(row.metricValues?.[0]?.value ?? 0) || 0;
      const kauf = codeNormalisiert(d(2));
      const einstieg = codeAusUrl(d(3));
      const da = jeNummer.get(nummer);
      if (!da) {
        jeNummer.set(nummer, {
          datum: d(0),
          nummer,
          umsatz,
          kanal: d(4),
          quelle: d(5),
          kauf,
          einstieg,
        });
        continue;
      }
      da.kauf ??= kauf;
      da.einstieg ??= einstieg;
      if (umsatz > da.umsatz) {
        Object.assign(da, { datum: d(0), umsatz, kanal: d(4), quelle: d(5) });
      }
    }
    const alle = [...jeNummer.values()];
    return {
      buchungen: alle.flatMap(({ kauf, einstieg, ...b }) => {
        const code = kauf ?? einstieg;
        return code
          ? [
              {
                ...b,
                umsatz: rappen(b.umsatz),
                code,
                herkunft: kauf ? "kauf" : "einstieg",
              } as const,
            ]
          : [];
      }),
      gesamt: {
        buchungen: alle.length,
        umsatz: rappen(alle.reduce((a, b) => a + b.umsatz, 0)),
      },
    };
  } catch {
    return null;
  }
}

/** Liest das Feld `promo` aus einem ga4_conversions-Ergebnis; null = nichts zu zeigen. */
export function promoVon(result: unknown): PromoBuchungen | null {
  const p = (result as { promo?: PromoBuchungen } | null | undefined)?.promo;
  return p && Array.isArray(p.buchungen) && p.buchungen.length > 0 && p.gesamt ? p : null;
}

/** Summen je Code, nach Umsatz sortiert. */
export function promoJeCode(
  buchungen: PromoBuchung[],
): Array<{ code: string; buchungen: number; umsatz: number }> {
  const m = new Map<string, { code: string; buchungen: number; umsatz: number }>();
  for (const b of buchungen) {
    const z = m.get(b.code) ?? { code: b.code, buchungen: 0, umsatz: 0 };
    z.buchungen += 1;
    z.umsatz = rappen(z.umsatz + b.umsatz);
    m.set(b.code, z);
  }
  return [...m.values()].sort((a, b) => b.umsatz - a.umsatz || b.buchungen - a.buchungen);
}
