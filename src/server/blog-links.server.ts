// Blog-Autopilot: Prüfung der Links auf die Website des Kunden.
//
// Anlass (Kundenrückmeldung 12/2026): Ein Artikel verlinkte eine überholte
// Fassung eines Dokuments, alte Blogbeiträge als Ziel für aktuelle Angebote
// und ein falsches Anfrageformular. Links auf die eigene Domain wurden bis
// dahin gar nicht geprüft.
//
// Dieses Modul
//   - liest alle Links auf die Kunden-Domain aus dem Text (inkl. CTA) und die
//     Quellen der Kundenfakten,
//   - ruft die Ziele ab und bewertet sie (nicht erreichbar, alter
//     Blogbeitrag, Jahr im Titel, Dokument nicht mehr auf der Website
//     verlinkt, Sprungmarke fehlt),
//   - liefert den Fingerabdruck der Links: Prüfen, Freigeben und Exportieren
//     verlangen, dass Ezy One genau diese Links bestätigt hat.
//
// Bewusst ohne Import aus blog-pipeline.server (die Pipeline importiert von hier).

import { normalisiereDomain } from "@/server/blog-autopilot.server";

const UA = "Mozilla/5.0 (compatible; EzyHubBot/1.0; +https://ezyhub.ch)";

/** Blogbeitrag gilt ab diesem Alter als fragliches Linkziel (Hinweis). */
export const BEITRAG_ALT_MONATE = 12;
/** Ältere Beiträge kommen gar nicht mehr in die Auswahl für interne Links. */
export const BEITRAG_MAX_MONATE = 24;
/** So lange gilt eine Bestätigung der Links (die Website ändert sich). */
export const LINKS_OK_TAGE = 3;
/** So frisch muss die Prüfung sein, damit sie bestätigt werden kann. */
export const PRUEFUNG_FRISCH_STUNDEN = 24;

const DATEI_ENDUNG = /\.(pdf|docx?|xlsx?|pptx?|zip)(?=$|[?#])/i;
const DATEI_IM_HTML =
  /(?:https?:\/\/[^\s"'<>()\\]+|\/[^\s"'<>()\\]+)\.(?:pdf|docx?|xlsx?|pptx?)\b/gi;

export type LinkRolle = "link" | "cta" | "fakt";
export type LinkEintrag = { url: string; text: string; rolle: LinkRolle };
export type LinkBefund = LinkEintrag & {
  art: "seite" | "beitrag" | "dokument" | "unbekannt";
  titel: string | null;
  /** Veröffentlichungsdatum (JJJJ-MM-TT), nur bei Beiträgen bekannt. */
  datum: string | null;
  hinweise: string[];
  /** Vermutlich richtige Adresse (neuere Fassung eines Dokuments). */
  vorschlag: string | null;
};
export type LinkPruefung = { at: string; hash: string; liste: LinkBefund[] };

const norm = (u: string): string =>
  String(u || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");

function eigen(url: string, domain: string): boolean {
  try {
    const h = normalisiereDomain(new URL(url).hostname);
    const d = normalisiereDomain(domain);
    return !!h && !!d && (h === d || h.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

const klartext = (html: string): string =>
  String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

export const istDatei = (url: string): boolean => DATEI_ENDUNG.test(String(url || ""));

/** Links auf die Kunden-Domain im Text, je Adresse einmal, CTA markiert. */
export function interneLinks(html: string, domain: string): LinkEintrag[] {
  const text = String(html || "");
  const out = new Map<string, LinkEintrag>();
  for (const m of text.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = (m[1].match(/\bhref="([^"]*)"/i) || [])[1] || "";
    if (!/^https?:\/\//i.test(href) || !eigen(href, domain)) continue;
    // CTA: der Link steht in einem Absatz (oder alten Block) mit Klasse ezyrank-cta.
    const davor = text.slice(0, m.index ?? 0);
    const offen = davor.slice(Math.max(davor.lastIndexOf("<p"), davor.lastIndexOf("<div")));
    const cta = /^<(p|div)\b[^>]*\bezyrank-cta\b/i.test(offen) && !/<\/(p|div)>/i.test(offen);
    if (!out.has(href))
      out.set(href, { url: href, text: klartext(m[2]).slice(0, 160), rolle: cta ? "cta" : "link" });
  }
  return [...out.values()];
}

/** Fingerabdruck der Links (Adresse, Ankertext, Rolle): ändert sich einer, gilt die Bestätigung nicht mehr. */
export function linkHash(links: LinkEintrag[]): string {
  const s = links
    .map((l) => `${l.rolle}|${l.url}|${l.text}`)
    .sort()
    .join("\n");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${links.length}-${h.toString(36)}`;
}

/** Höchste Jahreszahl im Text, wenn sie vor dem laufenden Jahr liegt (sonst null). */
export function altesJahr(text: string, jahr: number): number | null {
  const jahre = [...String(text || "").matchAll(/(?<!\d)(20[0-4]\d)(?!\d)/g)].map((m) =>
    Number(m[1]),
  );
  if (!jahre.length) return null;
  const max = Math.max(...jahre);
  return max < jahr ? max : null;
}

function letztesStueck(url: string): string {
  try {
    const teile = new URL(url).pathname.split("/").filter(Boolean);
    return decodeURIComponent(teile[teile.length - 1] || "");
  } catch {
    return "";
  }
}

export function monateAlt(datum: string | null | undefined, jetzt: Date): number | null {
  const t = datum ? Date.parse(String(datum)) : NaN;
  if (!Number.isFinite(t)) return null;
  return (jetzt.getTime() - t) / (30.44 * 86_400_000);
}

/**
 * Taugt ein Blogbeitrag als Vorschlag für einen internen Link? Nicht, wenn
 * Titel oder Adresse ein vergangenes Jahr nennen («… 2024 buchen») oder der
 * Beitrag älter als BEITRAG_MAX_MONATE ist.
 */
export function beitragAlsLinkziel(
  b: { url: string; titel?: string | null; datum?: string | null },
  jetzt: Date = new Date(),
): boolean {
  const jahr = jetzt.getFullYear();
  if (altesJahr(`${b.titel ?? ""} ${letztesStueck(b.url)}`, jahr) != null) return false;
  const alt = monateAlt(b.datum, jetzt);
  return alt == null || alt <= BEITRAG_MAX_MONATE;
}

/** Was die Zielseite über sich sagt: Titel, Beitrag oder Seite, Datum. */
export function seitenInfo(html: string): {
  titel: string | null;
  beitrag: boolean;
  datum: string | null;
} {
  const h = String(html || "");
  const titel = klartext((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "") || null;
  const body = (h.match(/<body\b[^>]*\bclass="([^"]*)"/i) || [])[1] || "";
  const beitrag =
    /(^|\s)single-post(\s|$)/.test(body) || /<article\b[^>]*\bclass="[^"]*\btype-post\b/i.test(h);
  const zeit =
    (h.match(/<meta[^>]+property="article:published_time"[^>]+content="([^"]+)"/i) || [])[1] ||
    (h.match(/<meta[^>]+content="([^"]+)"[^>]+property="article:published_time"/i) || [])[1] ||
    "";
  const datum = /^\d{4}-\d{2}-\d{2}/.test(zeit) ? zeit.slice(0, 10) : null;
  return { titel, beitrag, datum };
}

/** Alle Dokumente (PDF, Office), die eine Seite verlinkt, als absolute Adressen. */
export function dateiLinks(html: string, basis: string): string[] {
  const out = new Set<string>();
  const roh = String(html || "")
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&");
  for (const m of roh.matchAll(DATEI_IM_HTML)) {
    try {
      out.add(new URL(m[0], basis).toString());
    } catch {
      // unbrauchbare Adresse: überspringen
    }
  }
  return [...out];
}

/** Namensstamm eines Dokuments bis zur ersten Ziffer («seminardokumentation»). */
export function dateiStamm(url: string): string {
  const name = letztesStueck(url)
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "");
  const stamm = name.replace(/\d[\s\S]*$/, "").replace(/[-_.\s]+$/, "");
  return stamm.length >= 5 ? stamm : "";
}

const monatJahr = (datum: string): string => `${datum.slice(5, 7)}.${datum.slice(0, 4)}`;

export type Abruf = { status: number; html: string };

/**
 * Einen Link bewerten (rein, ohne Netz). `abruf.status` 0 = nicht abrufbar.
 * `dateien` = alle Dokumente, die die geprüften Seiten der Website verlinken;
 * null, wenn keine Seite gelesen werden konnte.
 */
export function bewerteLink(
  e: LinkEintrag,
  abruf: Abruf,
  ctx: {
    jetzt: Date;
    blog: Map<string, string | null>;
    dateien: string[] | null;
  },
): LinkBefund {
  const hinweise: string[] = [];
  const jahr = ctx.jetzt.getFullYear();
  const datei = istDatei(e.url);
  let art: LinkBefund["art"] = datei ? "dokument" : "unbekannt";
  let titel: string | null = null;
  let datum: string | null = null;
  let vorschlag: string | null = null;

  if (abruf.status === 404 || abruf.status === 410) {
    hinweise.push(`Nicht erreichbar (${abruf.status}). Link ersetzen oder entfernen.`);
  } else if (abruf.status === 0 || abruf.status >= 400) {
    hinweise.push("Liess sich nicht automatisch prüfen. Bitte von Hand öffnen.");
  }

  if (datei) {
    if (ctx.dateien) {
      const ziel = norm(e.url);
      if (!ctx.dateien.some((d) => norm(d) === ziel)) {
        const stamm = dateiStamm(e.url);
        const andere = stamm ? ctx.dateien.find((d) => dateiStamm(d) === stamm) : undefined;
        if (andere) {
          vorschlag = andere;
          hinweise.push(
            "Die Website verlinkt inzwischen eine andere Fassung dieses Dokuments. Link und Angaben daraus prüfen.",
          );
        } else {
          hinweise.push(
            "Auf den geprüften Seiten der Website nicht verlinkt. Bitte prüfen, ob es noch die aktuelle Fassung ist.",
          );
        }
      }
    }
  } else if (abruf.html) {
    const info = seitenInfo(abruf.html);
    titel = info.titel;
    const imBlog = ctx.blog.has(norm(e.url));
    art = info.beitrag || imBlog ? "beitrag" : "seite";
    if (art === "beitrag") {
      datum = info.datum ?? ctx.blog.get(norm(e.url)) ?? null;
      const alt = monateAlt(datum, ctx.jetzt);
      if (e.rolle === "cta")
        hinweise.push("Der CTA zeigt auf einen Blogbeitrag statt auf eine Seite.");
      if (datum && alt != null && alt > BEITRAG_ALT_MONATE)
        hinweise.push(
          `Blogbeitrag vom ${monatJahr(datum)}. Für aktuelle Angebote, Preise oder Kontakt die passende Seite verlinken.`,
        );
    }
    const frag = (e.url.match(/#([^#?]+)$/) || [])[1];
    if (frag) {
      const id = frag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!new RegExp(`\\b(id|name)=["']${id}["']`, "i").test(abruf.html))
        hinweise.push(`Die Sprungmarke #${frag} gibt es auf der Zielseite nicht.`);
    }
  }

  const j = altesJahr(`${titel ?? ""} ${letztesStueck(e.url)}`, jahr);
  if (j != null)
    hinweise.push(`Titel oder Adresse nennt ${j}. Bitte prüfen, ob es eine aktuelle Fassung gibt.`);

  return { ...e, art, titel, datum, hinweise, vorschlag };
}

async function holeSeite(url: string, holen: typeof fetch, timeoutMs: number): Promise<Abruf> {
  try {
    const r = await holen(url, {
      headers: { "User-Agent": UA, Accept: "text/html,*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return { status: r.status, html: r.ok ? await r.text() : "" };
  } catch {
    return { status: 0, html: "" };
  }
}

/** Dokument: nur der Status zählt, der Inhalt wird nicht geladen. */
async function holeStatus(url: string, holen: typeof fetch, timeoutMs: number): Promise<Abruf> {
  let status = 0;
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await holen(url, {
        method,
        headers: { "User-Agent": UA, ...(method === "GET" ? { Range: "bytes=0-0" } : {}) },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      try {
        await r.body?.cancel();
      } catch {
        // Antwort ohne Körper
      }
      if (r.status < 400) return { status: r.status, html: "" };
      status = r.status;
    } catch {
      status = 0;
    }
  }
  return { status, html: "" };
}

/** Nacheinander in kleinen Gruppen (Hoster sperren bei zu vielen Abrufen auf einmal). */
async function inGruppen<T, R>(liste: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < liste.length; i += n)
    out.push(...(await Promise.all(liste.slice(i, i + n).map(f))));
  return out;
}

/**
 * Links des Artikels und Quellen der Kundenfakten gegen die Website prüfen.
 * Wirft nie: was sich nicht abrufen lässt, wird als Hinweis vermerkt.
 */
export async function pruefeInterneLinks(opts: {
  html: string;
  domain: string;
  fakten?: Array<{ label?: string | null; source_url?: string | null }>;
  /** Bekannte Blogbeiträge des Kunden (Adresse, Datum). */
  blog?: Array<{ url: string; datum?: string | null }>;
  /** Weitere Seiten der Website, auf denen Dokumente verlinkt sein können. */
  seiten?: string[];
  holen?: typeof fetch;
  jetzt?: Date;
  timeoutMs?: number;
}): Promise<LinkPruefung> {
  const holen = opts.holen ?? fetch;
  const jetzt = opts.jetzt ?? new Date();
  const timeoutMs = opts.timeoutMs ?? 8000;
  const links = interneLinks(opts.html, opts.domain);
  const hash = linkHash(links);

  // Quellen der Kundenfakten: je Adresse einmal, sofern nicht schon im Text verlinkt.
  const fakt = new Map<string, string[]>();
  for (const f of opts.fakten ?? []) {
    const u = String(f?.source_url || "").trim();
    if (!/^https?:\/\//i.test(u) || !eigen(u, opts.domain)) continue;
    fakt.set(u, [...(fakt.get(u) ?? []), String(f?.label || "").trim()].filter(Boolean));
  }
  const eintraege: LinkEintrag[] = [
    ...links,
    ...[...fakt.entries()]
      .filter(
        ([u]) => !links.some((l) => norm(l.url) === norm(u) && istDatei(u) === istDatei(l.url)),
      )
      .map(([u, labels]) => ({
        url: u,
        text: `Kundenfakten: ${labels.slice(0, 3).join(", ")}${labels.length > 3 ? ` und ${labels.length - 3} weitere` : ""}`,
        rolle: "fakt" as const,
      })),
  ].slice(0, 20);

  const blog = new Map<string, string | null>(
    (opts.blog ?? []).map((b) => [norm(b.url), b.datum ? String(b.datum).slice(0, 10) : null]),
  );

  const abrufe = new Map<string, Abruf>();
  const ohneAnker = (u: string) => u.replace(/#.*$/, "");
  const seitenZiele = [
    ...new Set(eintraege.filter((e) => !istDatei(e.url)).map((e) => ohneAnker(e.url))),
  ];
  const dateiZiele = [...new Set(eintraege.filter((e) => istDatei(e.url)).map((e) => e.url))];
  await inGruppen(seitenZiele, 4, async (u) => abrufe.set(u, await holeSeite(u, holen, timeoutMs)));
  await inGruppen(dateiZiele, 4, async (u) => abrufe.set(u, await holeStatus(u, holen, timeoutMs)));

  // Dokumente: Welche Fassungen verlinkt die Website heute?
  let dateien: string[] | null = null;
  if (dateiZiele.length) {
    const referenz = [
      ...new Set([
        `https://${normalisiereDomain(opts.domain)}/`,
        ...(opts.seiten ?? []).filter((u) => eigen(u, opts.domain) && !istDatei(u)).map(ohneAnker),
      ]),
    ]
      .filter((u) => !abrufe.has(u))
      .slice(0, 6);
    await inGruppen(referenz, 4, async (u) => abrufe.set(u, await holeSeite(u, holen, timeoutMs)));
    const gelesen = [...abrufe.entries()].filter(([, a]) => a.html);
    if (gelesen.length) dateien = [...new Set(gelesen.flatMap(([u, a]) => dateiLinks(a.html, u)))];
  }

  const liste = eintraege.map((e) =>
    bewerteLink(
      e,
      abrufe.get(istDatei(e.url) ? e.url : ohneAnker(e.url)) ?? { status: 0, html: "" },
      {
        jetzt,
        blog,
        dateien,
      },
    ),
  );
  return { at: jetzt.toISOString(), hash, liste };
}

// ── Bestätigung ─────────────────────────────────────────────────────────────

/** Stand der Links eines Artikels für Anzeige und Sperren. */
export function linkStand(
  article: any,
  project: any,
  jetzt: Date = new Date(),
): { anzahl: number; hash: string; bestaetigt: boolean; geprueft: boolean; hinweise: number } {
  const links = interneLinks(article?.content_html || "", project?.domain || "");
  const hash = linkHash(links);
  const okInfo = article?.job?.links_ok;
  const p: LinkPruefung | null = article?.job?.pruefung?.links_intern ?? null;
  const alter = (iso: string | undefined) =>
    iso ? (jetzt.getTime() - Date.parse(iso)) / 3_600_000 : Number.POSITIVE_INFINITY;
  const geprueft = !!p && p.hash === hash && alter(p.at) <= PRUEFUNG_FRISCH_STUNDEN;
  const bestaetigt =
    links.length === 0 || (okInfo?.hash === hash && alter(okInfo?.at) <= LINKS_OK_TAGE * 24);
  const hinweise = p && p.hash === hash ? p.liste.filter((l) => l.hinweise.length).length : 0;
  return { anzahl: links.length, hash, bestaetigt, geprueft, hinweise };
}
