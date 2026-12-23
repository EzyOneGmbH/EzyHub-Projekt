import { describe, expect, it } from "vitest";
import {
  codeAusUrl,
  codeNormalisiert,
  ladePromoBuchungen,
  promoJeCode,
  promoVon,
} from "./promoBuchungen";

const zeile = (dims: string[], umsatz: number) => ({
  dimensionValues: dims.map((value) => ({ value })),
  metricValues: [{ value: String(umsatz) }],
});

describe("promoBuchungen", () => {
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

  it("zählt jede Buchung einmal, coupon am Kauf geht der Einstiegs-URL vor", async () => {
    const p = await ladePromoBuchungen(
      async () => ({
        rows: [
          zeile(["20261217", "A1", "LVMHBB", "/x?promoCode=apbb", "Direct", "(direct)"], 500),
          zeile(["20261216", "B2", "", "/x?promoCode=apbb", "Organic Search", "bing"], 434.5),
          zeile(["20261216", "B2", "(not set)", "/", "Organic Search", "bing"], 0),
          zeile(["20261215", "C3", "", "/", "Organic Search", "google"], 100),
          zeile(["20261215", "(not set)", "APBB", "/", "Direct", "(direct)"], 0),
        ],
      }),
      [],
    );
    expect(p?.gesamt).toEqual({ buchungen: 3, umsatz: 1034.5 });
    expect(p?.buchungen.map((b) => [b.nummer, b.code, b.herkunft, b.umsatz])).toEqual([
      ["A1", "LVMHBB", "kauf", 500],
      ["B2", "APBB", "einstieg", 434.5],
    ]);
  });

  it("GA4-Fehler ergibt null, ohne Code wird nichts angezeigt", async () => {
    expect(
      await ladePromoBuchungen(async () => {
        throw new Error("GA4 HTTP 400");
      }, []),
    ).toBeNull();
    expect(promoVon({ promo: { buchungen: [], gesamt: { buchungen: 3, umsatz: 1 } } })).toBeNull();
    expect(promoVon({})).toBeNull();
    expect(promoVon(null)).toBeNull();
  });

  it("summiert je Code", () => {
    const b = (code: string, umsatz: number) => ({
      datum: "20261216",
      nummer: code + umsatz,
      code,
      herkunft: "kauf" as const,
      umsatz,
      kanal: "",
      quelle: "",
    });
    expect(promoJeCode([b("JLCBB", 300), b("APBB", 200), b("APBB", 250)])).toEqual([
      { code: "APBB", buchungen: 2, umsatz: 450 },
      { code: "JLCBB", buchungen: 1, umsatz: 300 },
    ]);
  });
});
