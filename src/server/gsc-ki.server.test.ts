import { describe, expect, it } from "vitest";
import { geraetName, ladeKiLive, landNameAusGsc, mitVergleich } from "./gsc-ki.server";

function fakeGsc(daten: (dim: string, start: string) => Array<[string, number]>) {
  const calls: any[] = [];
  const fetchImpl = (async (_u: any, init: any) => {
    const body = JSON.parse(String(init.body));
    calls.push(body);
    return Response.json({
      rows: daten(body.dimensions[0], body.startDate).map(([k, impressions]) => ({
        keys: [k],
        clicks: 0,
        impressions,
        ctr: 0,
      })),
    });
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

const basis = {
  site: "https://x.ch/",
  accessToken: "t",
  startDate: "2026-12-01",
  endDate: "2026-12-02",
};

describe("ladeKiLive", () => {
  it("fragt jede Abfrage mit scope GENERATIVE_AI ab und ohne Vergleich nur einmal je Dimension", async () => {
    const { fetchImpl, calls } = fakeGsc(() => []);
    const r = await ladeKiLive({ ...basis, fetchImpl });
    expect(calls).toHaveLength(4);
    expect(calls.every((c) => c.scope === "GENERATIVE_AI" && c.type === undefined)).toBe(true);
    expect(r.import.totalImp).toBe(0);
    expect(r.import.totalImpPrev).toBeNull();
    // keine Einblendungen = Messwert 0, nicht «keine Daten»
    expect(r.historie).toEqual({ von: "2026-12-01", bis: "2026-12-02", anzahl: 0 });
  });

  it("führt Vergleich, Totale und Tageswerte zusammen", async () => {
    const { fetchImpl, calls } = fakeGsc((dim, start) => {
      const jetzt = start === "2026-12-01";
      if (dim === "date")
        return jetzt
          ? [
              ["2026-12-02", 7],
              ["2026-12-01", 5],
            ]
          : [["2026-11-29", 4]];
      if (dim === "country") return jetzt ? [["che", 12]] : [["deu", 4]];
      if (dim === "device") return jetzt ? [["MOBILE", 12]] : [["MOBILE", 4]];
      return jetzt
        ? [
            ["https://x.ch/a", 3],
            ["https://x.ch/b", 9],
          ]
        : [["https://x.ch/a", 4]];
    });
    const r = await ladeKiLive({
      ...basis,
      vergleich: { von: "2026-11-29", bis: "2026-11-30" },
      fetchImpl,
    });
    expect(calls).toHaveLength(8);
    expect(r.import.totalImp).toBe(12);
    expect(r.import.totalImpPrev).toBe(4);
    expect(r.tage.map((t) => t.datum)).toEqual(["2026-11-29", "2026-12-01", "2026-12-02"]);
    expect(r.import.tabellen.page).toEqual([
      { key: "https://x.ch/b", imp: 9, impPrev: 0 },
      { key: "https://x.ch/a", imp: 3, impPrev: 4 },
    ]);
    expect(r.import.tabellen.country).toEqual([
      { key: "Schweiz", imp: 12, impPrev: 0 },
      { key: "Deutschland", imp: 0, impPrev: 4 },
    ]);
    expect(r.import.tabellen.device).toEqual([{ key: "Mobil", imp: 12, impPrev: 4 }]);
  });
});

describe("Hilfen", () => {
  it("ohne Vergleich bleibt impPrev null", () => {
    expect(mitVergleich([{ key: "a", imp: 1 }], null)).toEqual([
      { key: "a", imp: 1, impPrev: null },
    ]);
  });
  it("übersetzt Länder und Geräte, Unbekanntes bleibt stehen", () => {
    expect(landNameAusGsc("CHE")).toBe("Schweiz");
    expect(landNameAusGsc("zzz")).toBe("Unbekannte Region");
    expect(landNameAusGsc("qqq")).toBe("qqq");
    expect(geraetName("DESKTOP")).toBe("Computer");
    expect(geraetName("tv")).toBe("tv");
  });
});
