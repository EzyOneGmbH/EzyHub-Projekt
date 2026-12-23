import { describe, expect, it } from "vitest";
import { codeAusUrl, codeNormalisiert, kaeufeEinzeln, ladeKaufZeilen } from "./kaufZeilen";

const ga4 = (
  datum: string,
  kanal: string,
  nummer: string,
  coupon: string,
  einstieg: string,
  [anzahl, wert, umsatz]: [number, number, number],
) => ({
  dimensionValues: [datum, "Switzerland", "bing", "desktop", kanal, nummer, coupon, einstieg].map(
    (value) => ({ value }),
  ),
  metricValues: [anzahl, wert, umsatz].map((n) => ({ value: String(n) })),
});
const ORG = "Organic Search";

describe("kaufZeilen", () => {
  it("vereinheitlicht Codes und verwirft leere Werte", () => {
    expect(codeNormalisiert(" apbb ")).toBe("APBB");
    expect(codeNormalisiert("")).toBeNull();
    expect(codeNormalisiert("(not set)")).toBeNull();
  });

  it("liest den Code aus der Einstiegs-URL", () => {
    expect(codeAusUrl("/RoomSelection?arrivalDate=2027-02-09&promoCode=apbb")).toBe("APBB");
    expect(codeAusUrl("/RoomSelection?promoCode=&arrivalDate=2027-02-09")).toBeNull();
    expect(codeAusUrl("/watch-lovers/")).toBeNull();
    expect(codeAusUrl("(not set)")).toBeNull();
  });

  it("liefert je Buchungsnummer eine Zeile mit Code und Wert", async () => {
    const z = await ladeKaufZeilen(
      async () => ({
        rows: [
          ga4("20261217", ORG, "A1", "LVMHBB", "/x?promoCode=apbb", [1, 500, 500]),
          ga4("20261216", ORG, "B2", "", "/x?promoCode=apbb", [2, 869, 434.5]),
          ga4("20261216", "Direct", "B2", "(not set)", "/", [1, 0, 0]),
          ga4("20261215", ORG, "C3", "", "/", [2, 200, 0]),
          ga4("20261215", ORG, "(not set)", "APBB", "/", [1, 50, 0]),
        ],
      }),
      [],
    );
    expect(z?.map((r) => [r.transactionId, r.coupon, r.channel, r.count, r.value])).toEqual([
      ["A1", "LVMHBB", ORG, 1, 500],
      ["B2", "APBB", ORG, 1, 434.5],
      ["C3", undefined, ORG, 1, 100],
    ]);
  });

  it("GA4-Fehler ergibt null", async () => {
    expect(
      await ladeKaufZeilen(async () => {
        throw new Error("GA4 HTTP 400");
      }, []),
    ).toBeNull();
  });

  it("ersetzt Sammelzeilen, behält Leads und Käufe ohne Nummer", () => {
    const rows = [
      { date: "20261217", eventName: "mail_click", channel: ORG, count: 1, value: 0 },
      { date: "20261216", eventName: "purchase", channel: ORG, count: 2, value: 900 },
      { date: "20261215", eventName: "purchase", channel: ORG, count: 1, value: 70 },
    ];
    const kauf = (transactionId: string, value: number) => ({
      date: "20261216",
      eventName: "purchase",
      description: "purchase",
      country: "",
      source: "",
      device: "",
      channel: ORG,
      count: 1,
      value,
      transactionId,
    });
    const neu = kaeufeEinzeln(rows, [kauf("A", 400), kauf("B", 500)]);
    expect(neu.map((r) => [r.date, r.eventName, r.value])).toEqual([
      ["20261217", "mail_click", 0],
      ["20261216", "purchase", 400],
      ["20261216", "purchase", 500],
      ["20261215", "purchase", 70],
    ]);
    expect(kaeufeEinzeln(rows, null)).toBe(rows);
    expect(kaeufeEinzeln(rows, [])).toBe(rows);
  });
});
