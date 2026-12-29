// Palette, Typen und Hilfsfunktionen des Blog-Assistenten, ohne Komponenten.
// Die Komponenten stehen in BlogUi.tsx: So funktioniert Fast Refresh, und die
// Lint-Regel react-refresh/only-export-components bleibt ohne Ausnahme.
import { authedJson } from "@/lib/authed-fetch";

// Palette = src/ezy/theme.js (CD 2025)
export const P = {
  bg: "#FCFCFC",
  card: "#ffffff",
  text: "#0D0D0D",
  muted: "#5d5563",
  dim: "#8b8092",
  zweitzeile: "#9a8f9d",
  border: "rgba(43,0,51,.08)",
  input: "rgba(43,0,51,.14)",
  accent: "#77008C",
  accentDim: "rgba(119,0,140,.08)",
  grad: "linear-gradient(135deg,#71008B,#B9009C)",
  green: "#00915f",
  greenDim: "rgba(0,145,95,.10)",
  orange: "#c38300",
  orangeDim: "rgba(195,131,0,.12)",
  red: "#df202e",
  redDim: "rgba(223,32,46,.08)",
  shadow: "0 1px 2px rgba(43,0,51,.04), 0 12px 32px -20px rgba(43,0,51,.22)",
};

// Der Blog ist in EzyRank und in EzyAI derselbe. Der Rücksprung aus den
// Vollbild-Seiten (Artikel, Einrichtung) führt in das Produkt zurück, in dem
// der Blog zuletzt offen war.
export type BlogHerkunft = "ezyrank" | "ezyai";
const HERKUNFT = "ezyBlogHerkunft.v1";

export function merkeBlogHerkunft(h: BlogHerkunft): void {
  try {
    window.localStorage.setItem(HERKUNFT, h);
  } catch {
    // ohne Speicher: Rücksprung nach EzyRank
  }
}

function blogHerkunft(): BlogHerkunft {
  try {
    return window.localStorage.getItem(HERKUNFT) === "ezyai" ? "ezyai" : "ezyrank";
  } catch {
    return "ezyrank";
  }
}

/** Startseite des Produkts, aus dem der Blog geöffnet wurde. */
export function blogHeim(): string {
  return blogHerkunft() === "ezyai" ? "/ezyai" : "/ezyrank";
}

/** Link zurück in den Blog, mit Kunde direkt in dessen Blog. */
export function blogZurueck(clientId?: string | null): string {
  const kunde = clientId ? `&client=${encodeURIComponent(clientId)}` : "";
  return blogHerkunft() === "ezyai" ? `/ezyai?bereich=blog${kunde}` : `/ezyrank?tab=blog${kunde}`;
}

export type Kunde = {
  id: string;
  name: string;
  domain: string;
  projekt: { id: string; status: string; onboarding_step: number } | null;
};

export const api = (pfad: string, method = "GET", body?: unknown) =>
  authedJson<any>(pfad, {
    method,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

export const domainVon = (raw: string) => {
  let d = String(raw || "")
    .trim()
    .toLowerCase();
  d = d.replace(/^https?:\/\//, "").replace(/^www\./, "");
  d = d.split(/[/?#]/)[0] || "";
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : "";
};

export const eingabe: React.CSSProperties = {
  border: `1px solid ${P.input}`,
  borderRadius: 10,
  padding: "11px 12px",
  fontSize: 15,
  background: "#fff",
  color: P.text,
  minHeight: 44,
  width: "100%",
  boxSizing: "border-box",
  fontFamily: "inherit",
};

// ── Kontext für die Schritte ───────────────────────────────────────────────

export type Ctx = {
  kunde: Kunde;
  project: any;
  ergebnis: any | null;
  setProject: (p: any) => void;
  gehe: (step: number) => void;
  /** Felder speichern, Schritt als erledigt markieren und weitergehen. */
  weiter: (step: number, patch?: Record<string, unknown>) => Promise<boolean>;
  busy: boolean;
  fehler: string | null;
  setFehler: (f: string | null) => void;
  neuLaden: () => Promise<void>;
};

// ── Artikelstatus (Kalender und Artikelansicht) ────────────────────────────

export const TON = {
  grau: { farbe: P.muted, grund: "rgba(43,0,51,.06)" },
  akzent: { farbe: P.accent, grund: P.accentDim },
  orange: { farbe: "#8a5d00", grund: P.orangeDim },
  gruen: { farbe: "#00704a", grund: P.greenDim },
  rot: { farbe: "#c01623", grund: P.redDim },
};

/** Status in Worten. Der Kunde sieht interne Zwischenschritte als «Ezy One prüft». */
export function artikelStatus(
  status: string,
  { agentur, geprueft }: { agentur: boolean; geprueft: boolean },
): { text: string; farbe: string; grund: string } {
  switch (status) {
    case "geplant":
      return { text: "Geplant", ...TON.grau };
    case "freigegeben":
    case "schreibt":
      return { text: "Wird geschrieben", ...TON.akzent };
    case "faktencheck":
      return agentur
        ? { text: "Faktencheck offen", ...TON.orange }
        : { text: "Ezy One prüft", ...TON.grau };
    case "entwurf_wp":
      if (agentur)
        return { text: geprueft ? "Wartet auf Freigabe" : "Bereit zur Prüfung", ...TON.akzent };
      return geprueft
        ? { text: "Bereit zur Freigabe", ...TON.akzent }
        : { text: "Ezy One prüft", ...TON.grau };
    case "kunde_freigegeben":
      return { text: "Freigegeben", ...TON.gruen };
    case "live":
      return { text: "Live", ...TON.gruen };
    case "fehler":
      return { text: "Fehler", ...TON.rot };
    default:
      return { text: status, ...TON.grau };
  }
}

export const MODUS_TEXT: Record<string, string> = {
  neu: "Neuer Artikel",
  refresh: "Überarbeitung",
  vorschlag: "Vorschlag",
};

/** «2026-11-12» als lokaler Tag (nicht als UTC-Zeitpunkt, sonst rutscht das Datum). */
export function tagLokal(ymd: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export const datumText = (d: Date | null, mitJahr = false) =>
  d
    ? new Intl.DateTimeFormat("de-CH", {
        day: "numeric",
        month: "long",
        ...(mitJahr ? { year: "numeric" } : {}),
      }).format(d)
    : "";

export const zeitText = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat("de-CH", {
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso))
    : "";

// ── Blog-Tab (Dashboard, Kalender, Optimierung, Einstellungen) ─────────────

export const HAARLINIE = "rgba(43,0,51,.06)";

/** Zahl in Schweizer Schreibweise, «—» wenn kein Wert da ist. */
export const zahl = (n: number | null | undefined, stellen = 0) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "—"
    : new Intl.NumberFormat("de-CH", {
        minimumFractionDigits: stellen,
        maximumFractionDigits: stellen,
      }).format(Number(n));

export const ARTIKELTYP_TEXT: Record<string, string> = {
  ratgeber: "Ratgeber",
  anleitung: "Anleitung",
  erklaerung: "Erklärung",
  uebersicht: "Übersicht",
};

export const verweisStil: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 44,
  color: P.accent,
  fontSize: 14,
  fontWeight: 700,
  textDecoration: "none",
  background: "transparent",
  border: "none",
  padding: 0,
  cursor: "pointer",
  fontFamily: "inherit",
};

export function montag(d: Date): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

export function plusTage(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Ein Kalendereintrag: ein Artikel oder ein freigegebenes Thema ohne Artikel. */
export type Eintrag = {
  schluessel: string;
  artikelId: string | null;
  topicId: string | null;
  titel: string;
  modus: string;
  status: string;
  tag: Date | null;
  geprueft: boolean;
  ungesendet: boolean;
  fehler: string | null;
  volume: number | null;
  difficulty: number | null;
  typ: string | null;
  liveSeit: string | null;
};

export function eintraegeAus(daten: any, nurHub: boolean): Eintrag[] {
  if (!daten) return [];
  const artikel: Eintrag[] = (daten.articles ?? []).map((a: any) => ({
    schluessel: `a-${a.id}`,
    artikelId: a.id,
    topicId: a.topic_id ?? null,
    titel: a.title || a.focus_keyword || "Ohne Titel",
    modus: a.modus || "neu",
    status: a.status,
    tag: tagLokal(a.scheduled_for) ?? tagLokal(a.created_at),
    geprueft: !!a.review,
    ungesendet:
      !nurHub &&
      !!a.wp_post_id &&
      !!a.bearbeitet?.at &&
      (!a.wordpress?.at || a.wordpress.at < a.bearbeitet.at),
    fehler: a.error ?? null,
    volume: a.volume ?? null,
    difficulty: a.difficulty ?? null,
    typ: a.article_type ?? null,
    liveSeit: a.published_at ?? null,
  }));
  const themen: Eintrag[] = (daten.geplant ?? []).map((t: any) => ({
    schluessel: `t-${t.id}`,
    artikelId: null,
    topicId: t.id,
    titel: t.title || t.keyword,
    modus: t.kind === "refresh" ? "refresh" : "neu",
    status: "geplant",
    tag: tagLokal(t.scheduled_for),
    geprueft: false,
    ungesendet: false,
    fehler: null,
    volume: t.volume ?? null,
    difficulty: t.difficulty ?? null,
    typ: t.article_type ?? null,
    liveSeit: null,
  }));
  return [...artikel, ...themen];
}

/** Wohin ein Eintrag führt. Kunden sehen einen Artikel erst nach der Prüfung. */
export function eintragVerweis(
  e: Eintrag,
  agentur: boolean,
): { text: string; stark: boolean } | null {
  if (!e.artikelId) return null;
  if (e.status === "entwurf_wp") {
    if (agentur)
      return { text: e.geprueft ? "Ansehen" : "Prüfen und freigeben", stark: !e.geprueft };
    return e.geprueft ? { text: "Prüfen und freigeben", stark: true } : null;
  }
  if (e.status === "faktencheck")
    return agentur ? { text: "Faktencheck öffnen", stark: true } : null;
  if (e.status === "kunde_freigegeben" || e.status === "live")
    return { text: "Ansehen", stark: false };
  return null;
}
