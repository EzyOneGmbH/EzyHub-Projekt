import { describe, expect, it } from "vitest";
import {
  artikelStufe,
  baueBlogUebersicht,
  naechsterMonat,
  plusTage,
  tagZuerich,
  type ArtikelEingabe,
  type ProjektEingabe,
  type ThemaEingabe,
} from "./blogUebersicht";

const projekt = (id: string, kunde: string, soll = 1): ProjektEingabe => ({
  id,
  client_id: `c-${id}`,
  kunde,
  domain: `${id}.ch`,
  status: "paused",
  articles_per_month: soll,
  language: "de-CH",
  regeln: 8,
  fakten: 14,
});

const artikel = (id: string, project_id: string, x: Partial<ArtikelEingabe>): ArtikelEingabe => ({
  id,
  project_id,
  status: "live",
  title: `Titel ${id}`,
  focus_keyword: `kw ${id}`,
  scheduled_for: null,
  published_at: null,
  wp_permalink: null,
  word_count: 1500,
  geprueft: false,
  extern: false,
  ...x,
});

describe("Blog-Übersicht: Hilfen", () => {
  it("rechnet Zeitstempel auf den Kalendertag in Zürich um", () => {
    expect(tagZuerich("2026-12-31T23:30:00Z")).toBe("2027-01-01");
    expect(tagZuerich("2026-06-30T21:59:00Z")).toBe("2026-06-30");
    expect(tagZuerich("2026-12-10")).toBe("2026-12-10");
    expect(tagZuerich("kein Datum")).toBeNull();
    expect(tagZuerich(null)).toBeNull();
  });

  it("zählt Tage und Monate über den Jahreswechsel", () => {
    expect(plusTage("2026-12-29", 7)).toBe("2027-01-05");
    expect(naechsterMonat("2026-12")).toBe("2027-01");
    expect(naechsterMonat("2026-03")).toBe("2026-04");
  });

  it("unterscheidet bei Entwürfen geprüft und ungeprüft", () => {
    expect(artikelStufe("entwurf_wp", false)).toBe("pruefung");
    expect(artikelStufe("entwurf_wp", true)).toBe("freigabe");
    expect(artikelStufe("freigegeben", false)).toBe("schreibt");
    expect(artikelStufe("unbekannt", false)).toBe("fehler");
  });
});

describe("Blog-Übersicht: Auswertung", () => {
  const projekte = [projekt("a", "Hotel Ava"), projekt("b", "Bären", 2), projekt("z", "Zeta", 0)];
  const alle: ArtikelEingabe[] = [
    artikel("1", "a", { published_at: "2026-12-10T08:00:00Z", extern: true }),
    artikel("2", "a", { published_at: "2026-05-15T08:00:00Z" }),
    artikel("3", "a", { published_at: "2025-11-01T08:00:00Z" }),
    artikel("4", "a", { status: "entwurf_wp", scheduled_for: "2026-12-20" }),
    artikel("5", "b", { status: "entwurf_wp", geprueft: true, scheduled_for: "2027-01-03" }),
    artikel("6", "b", { status: "faktencheck", scheduled_for: "2027-01-20" }),
    artikel("7", "b", { status: "fehler" }),
    artikel("8", "fremd", { published_at: "2026-12-01T08:00:00Z" }),
  ];
  const themen: ThemaEingabe[] = [
    { id: "t1", project_id: "b", title: "", keyword: "Berghotel", scheduled_for: "2026-12-31" },
  ];
  const u = baueBlogUebersicht(projekte, alle, themen, "2026-12-29");

  it("liefert die Kennzahlen des Sheets", () => {
    expect(u.kpi).toEqual({
      liveJahr: 2,
      liveMonat: 1,
      offen: 5,
      inPruefung: 3,
      ueberfaellig: 1,
      naechste7: 2,
    });
  });

  it("zählt die Pipeline je Stufe und lässt Artikel fremder Projekte weg", () => {
    const zahl = Object.fromEntries(u.pipeline.map((p) => [p.id, p.anzahl]));
    expect(zahl).toMatchObject({
      thema: 1,
      pruefung: 1,
      freigabe: 1,
      faktencheck: 1,
      live: 3,
      fehler: 1,
    });
    expect(u.archiv.map((z) => z.id)).toEqual(["1", "2", "3"]);
    expect(u.jahre).toEqual([2026, 2025]);
  });

  it("zeigt laufenden und nächsten Monat mit Soll", () => {
    expect(u.monate).toEqual([
      { monat: "2026-12", offen: 2, live: 1, soll: 3 },
      { monat: "2027-01", offen: 2, live: 0, soll: 3 },
    ]);
  });

  it("sortiert Anstehendes nach Termin, ohne Termin zuletzt", () => {
    expect(u.anstehend.map((z) => z.id)).toEqual(["4", "t1", "5", "6", "7"]);
    expect(u.anstehend[0].ueberfaellig).toBe(true);
    expect(u.anstehend[1]).toMatchObject({ art: "thema", titel: "Berghotel", stufe: "thema" });
  });

  it("rechnet den Stand je Kunde und meldet Lücken zum Soll", () => {
    const [ava, baeren, zeta] = [
      u.kunden.find((k) => k.projectId === "a")!,
      u.kunden.find((k) => k.projectId === "b")!,
      u.kunden.find((k) => k.projectId === "z")!,
    ];
    expect(ava).toMatchObject({
      liveJahr: 2,
      liveMonat: 1,
      geplantMonat: 1,
      offen: 1,
      ueberfaellig: 1,
      naechsterTermin: null,
      letzterLive: "2026-12-10",
      luecke: false,
    });
    expect(baeren).toMatchObject({
      soll: 2,
      liveMonat: 0,
      geplantMonat: 1,
      offen: 4,
      naechsterTermin: "2026-12-31",
      luecke: true,
    });
    expect(zeta).toMatchObject({ offen: 0, luecke: false, letzterLive: null });
    expect(u.kunden.map((k) => k.kunde)).toEqual(["Bären", "Hotel Ava", "Zeta"]);
  });
});
