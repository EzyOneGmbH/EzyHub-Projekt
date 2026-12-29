// Blog-Übersicht über alle Kunden (Admin, 29.12.2026): rechnet aus Projekten,
// Artikeln und offenen Themen dieselben Sichten, die bisher im Sheet «SEO Blog
// Overview» von Hand gepflegt wurden: Kennzahlen, Pipeline, Monatsstand,
// anstehende Artikel, Stand je Kunde und das Archiv der Live-Artikel.
// Reine Funktionen ohne Datenbankzugriff, damit sie sich direkt testen lassen.

export type UebersichtStufe =
  | "thema"
  | "geplant"
  | "schreibt"
  | "faktencheck"
  | "pruefung"
  | "freigabe"
  | "freigegeben"
  | "live"
  | "fehler";

/** Reihenfolge der Pipeline, wie sie in der Übersicht steht. */
export const STUFEN: { id: UebersichtStufe; text: string }[] = [
  { id: "thema", text: "Thema geplant" },
  { id: "geplant", text: "Artikel geplant" },
  { id: "schreibt", text: "Wird geschrieben" },
  { id: "faktencheck", text: "Faktencheck offen" },
  { id: "pruefung", text: "Bereit zur Prüfung" },
  { id: "freigabe", text: "Wartet auf Freigabe" },
  { id: "freigegeben", text: "Freigegeben" },
  { id: "live", text: "Live" },
  { id: "fehler", text: "Fehler" },
];

export const stufeText = (s: UebersichtStufe): string => STUFEN.find((x) => x.id === s)?.text ?? s;

export type ProjektEingabe = {
  id: string;
  client_id: string;
  kunde: string;
  domain: string;
  status: string;
  articles_per_month: number | null;
  language: string | null;
  regeln: number;
  fakten: number;
};

export type ArtikelEingabe = {
  id: string;
  project_id: string;
  status: string;
  title: string | null;
  focus_keyword: string | null;
  scheduled_for: string | null;
  published_at: string | null;
  wp_permalink: string | null;
  word_count: number | null;
  geprueft: boolean;
  extern: boolean;
};

export type ThemaEingabe = {
  id: string;
  project_id: string;
  title: string | null;
  keyword: string | null;
  scheduled_for: string | null;
};

export type UebersichtZeile = {
  id: string;
  art: "artikel" | "thema";
  projectId: string;
  clientId: string;
  kunde: string;
  titel: string;
  keyword: string;
  stufe: UebersichtStufe;
  /** Geplanter Termin (JJJJ-MM-TT) oder null. */
  termin: string | null;
  /** Tag der Veröffentlichung (JJJJ-MM-TT, Zeit Zürich) oder null. */
  live: string | null;
  url: string | null;
  woerter: number | null;
  /** Vor dem Blog-Agenten entstanden und von der Website übernommen. */
  extern: boolean;
  ueberfaellig: boolean;
};

export type KundenZeile = {
  projectId: string;
  clientId: string;
  kunde: string;
  domain: string;
  status: string;
  soll: number;
  sprache: string;
  regeln: number;
  fakten: number;
  liveJahr: number;
  liveMonat: number;
  /** Offene Artikel und Themen mit Termin im laufenden Monat. */
  geplantMonat: number;
  offen: number;
  ueberfaellig: number;
  naechsterTermin: string | null;
  letzterLive: string | null;
  /** Im laufenden Monat weniger live oder geplant als vereinbart. */
  luecke: boolean;
};

export type BlogUebersicht = {
  heute: string;
  kpi: {
    liveJahr: number;
    liveMonat: number;
    offen: number;
    inPruefung: number;
    ueberfaellig: number;
    naechste7: number;
  };
  pipeline: { id: UebersichtStufe; text: string; anzahl: number }[];
  monate: { monat: string; offen: number; live: number; soll: number }[];
  anstehend: UebersichtZeile[];
  kunden: KundenZeile[];
  /** Live-Artikel, neueste zuerst. */
  archiv: UebersichtZeile[];
  jahre: number[];
};

const ZUERICH = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Zurich",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Zeitstempel → Kalendertag in Zürich (JJJJ-MM-TT); ungültig → null. */
export function tagZuerich(iso: string | null | undefined): string | null {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : ZUERICH.format(d);
}

/** Kalendertag plus n Tage. */
export function plusTage(tag: string, n: number): string {
  const d = new Date(`${tag}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Folgemonat zu «JJJJ-MM». */
export function naechsterMonat(monat: string): string {
  const [j, m] = monat.split("-").map(Number);
  return m === 12 ? `${j + 1}-01` : `${j}-${String(m + 1).padStart(2, "0")}`;
}

export function artikelStufe(status: string, geprueft: boolean): UebersichtStufe {
  switch (status) {
    case "geplant":
      return "geplant";
    case "freigegeben":
    case "schreibt":
      return "schreibt";
    case "faktencheck":
      return "faktencheck";
    case "entwurf_wp":
      return geprueft ? "freigabe" : "pruefung";
    case "kunde_freigegeben":
      return "freigegeben";
    case "live":
      return "live";
    default:
      return "fehler";
  }
}

const nachTermin = (a: UebersichtZeile, b: UebersichtZeile) =>
  (a.termin ?? "9999").localeCompare(b.termin ?? "9999") || a.kunde.localeCompare(b.kunde, "de");

export function baueBlogUebersicht(
  projekte: ProjektEingabe[],
  artikel: ArtikelEingabe[],
  themen: ThemaEingabe[],
  heute: string,
): BlogUebersicht {
  const jeProjekt = new Map(projekte.map((p) => [p.id, p]));
  const jahr = heute.slice(0, 4);
  const monat = heute.slice(0, 7);
  const folgemonat = naechsterMonat(monat);
  const in7 = plusTage(heute, 7);

  const zeilen: UebersichtZeile[] = [];
  for (const a of artikel) {
    const p = jeProjekt.get(a.project_id);
    if (!p) continue;
    const stufe = artikelStufe(a.status, a.geprueft);
    const termin = tagZuerich(a.scheduled_for);
    zeilen.push({
      id: a.id,
      art: "artikel",
      projectId: p.id,
      clientId: p.client_id,
      kunde: p.kunde,
      titel: (a.title || "").trim() || "(ohne Titel)",
      keyword: (a.focus_keyword || "").trim(),
      stufe,
      termin,
      live: stufe === "live" ? tagZuerich(a.published_at) : null,
      url: a.wp_permalink || null,
      woerter: a.word_count ?? null,
      extern: a.extern,
      ueberfaellig: stufe !== "live" && !!termin && termin < heute,
    });
  }
  for (const t of themen) {
    const p = jeProjekt.get(t.project_id);
    if (!p) continue;
    const termin = tagZuerich(t.scheduled_for);
    zeilen.push({
      id: t.id,
      art: "thema",
      projectId: p.id,
      clientId: p.client_id,
      kunde: p.kunde,
      titel: (t.title || t.keyword || "").trim() || "(ohne Titel)",
      keyword: (t.keyword || "").trim(),
      stufe: "thema",
      termin,
      live: null,
      url: null,
      woerter: null,
      extern: false,
      ueberfaellig: !!termin && termin < heute,
    });
  }

  const liveZeilen = zeilen.filter((z) => z.stufe === "live");
  const offene = zeilen.filter((z) => z.stufe !== "live");
  const sollGesamt = projekte.reduce((s, p) => s + (p.articles_per_month ?? 0), 0);

  const kunden: KundenZeile[] = projekte
    .map((p) => {
      const eigene = zeilen.filter((z) => z.projectId === p.id);
      const live = eigene.filter((z) => z.stufe === "live");
      const offen = eigene.filter((z) => z.stufe !== "live");
      const soll = p.articles_per_month ?? 0;
      const liveMonat = live.filter((z) => z.live?.startsWith(monat)).length;
      const geplantMonat = offen.filter((z) => z.termin?.startsWith(monat)).length;
      const termine = offen
        .map((z) => z.termin)
        .filter((t): t is string => !!t && t >= heute)
        .sort();
      const liveTage = live
        .map((z) => z.live)
        .filter((t): t is string => !!t)
        .sort();
      return {
        projectId: p.id,
        clientId: p.client_id,
        kunde: p.kunde,
        domain: p.domain,
        status: p.status,
        soll,
        sprache: p.language || "",
        regeln: p.regeln,
        fakten: p.fakten,
        liveJahr: live.filter((z) => z.live?.startsWith(jahr)).length,
        liveMonat,
        geplantMonat,
        offen: offen.length,
        ueberfaellig: offen.filter((z) => z.ueberfaellig).length,
        naechsterTermin: termine[0] ?? null,
        letzterLive: liveTage[liveTage.length - 1] ?? null,
        luecke: soll > 0 && liveMonat + geplantMonat < soll,
      };
    })
    .sort((a, b) => a.kunde.localeCompare(b.kunde, "de"));

  const jahre = [
    ...new Set(liveZeilen.map((z) => Number(z.live?.slice(0, 4))).filter(Boolean)),
  ].sort((a, b) => b - a);

  return {
    heute,
    kpi: {
      liveJahr: liveZeilen.filter((z) => z.live?.startsWith(jahr)).length,
      liveMonat: liveZeilen.filter((z) => z.live?.startsWith(monat)).length,
      offen: offene.length,
      inPruefung: offene.filter((z) => ["faktencheck", "pruefung", "freigabe"].includes(z.stufe))
        .length,
      ueberfaellig: offene.filter((z) => z.ueberfaellig).length,
      naechste7: offene.filter((z) => !!z.termin && z.termin >= heute && z.termin <= in7).length,
    },
    pipeline: STUFEN.map((s) => ({
      ...s,
      anzahl: zeilen.filter((z) => z.stufe === s.id).length,
    })),
    monate: [monat, folgemonat].map((m) => ({
      monat: m,
      offen: offene.filter((z) => z.termin?.startsWith(m)).length,
      live: liveZeilen.filter((z) => z.live?.startsWith(m)).length,
      soll: sollGesamt,
    })),
    anstehend: [...offene].sort(nachTermin),
    kunden,
    archiv: [...liveZeilen].sort(
      (a, b) => (b.live ?? "").localeCompare(a.live ?? "") || a.kunde.localeCompare(b.kunde, "de"),
    ),
    jahre,
  };
}
