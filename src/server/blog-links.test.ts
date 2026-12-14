import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

const {
  altesJahr,
  beitragAlsLinkziel,
  bewerteLink,
  dateiLinks,
  dateiStamm,
  interneLinks,
  linkHash,
  linkStand,
  pruefeInterneLinks,
  seitenInfo,
} = await import("./blog-links.server");

const D = "beispielhotel.ch";
const JETZT = new Date("2026-12-14T09:00:00Z");

const ARTIKEL =
  `<p>Laut <a href="https://${D}/wp-content/uploads/2025/05/Seminardokumentation-2025-2026_de.pdf">Seminardokumentation</a> passt es.</p>` +
  `<p>Die <a href="https://${D}/seminarpauschalen/">Seminarpauschalen</a> und ein <a href="https://extern.ch/x" rel="nofollow noopener">Verband</a>.</p>` +
  `<p>Mehr unter <a href="https://www.${D}/raeume/#pauschalen">Räume</a>.</p>` +
  `<p class="ezyrank-cta ezyrank-cta-text">Fragen?</p>` +
  `<p class="ezyrank-cta ezyrank-cta-button"><a href="https://${D}/kontakt/"><strong>Jetzt anfragen</strong></a></p>`;

const seite = (o: { titel: string; body?: string; datum?: string; rest?: string }) =>
  `<html><head><title>${o.titel}</title>${
    o.datum ? `<meta property="article:published_time" content="${o.datum}T10:00:00+01:00" />` : ""
  }</head><body class="${o.body ?? "page"}">${o.rest ?? ""}</body></html>`;

describe("interneLinks", () => {
  it("nimmt nur Links der Kunden-Domain und erkennt den CTA", () => {
    const l = interneLinks(ARTIKEL, D);
    expect(l.map((x) => x.rolle)).toEqual(["link", "link", "link", "cta"]);
    expect(l[3]).toMatchObject({ url: `https://${D}/kontakt/`, text: "Jetzt anfragen" });
    expect(l.some((x) => x.url.includes("extern.ch"))).toBe(false);
  });

  it("der Fingerabdruck ändert sich mit Adresse oder Ankertext", () => {
    const a = linkHash(interneLinks(ARTIKEL, D));
    expect(linkHash(interneLinks(ARTIKEL, D))).toBe(a);
    expect(linkHash(interneLinks(ARTIKEL.replace("/kontakt/", "/anfrage/"), D))).not.toBe(a);
    expect(linkHash(interneLinks(ARTIKEL.replace(">Räume<", ">Konferenzräume<"), D))).not.toBe(a);
  });
});

describe("Helfer", () => {
  it("altesJahr meldet nur vergangene Jahre", () => {
    expect(altesJahr("Firmen-Meeting 2024 buchen", 2026)).toBe(2024);
    expect(altesJahr("Seminardokumentation-2025-2026", 2026)).toBeNull();
    expect(altesJahr("Preise 2027", 2026)).toBeNull();
    expect(altesJahr("ohne Jahr, 12000 Liter", 2026)).toBeNull();
  });

  it("beitragAlsLinkziel schliesst alte und datierte Beiträge aus", () => {
    const u = `https://${D}/beitrag/`;
    expect(beitragAlsLinkziel({ url: u, titel: "Tipps", datum: "2026-03-01" }, JETZT)).toBe(true);
    expect(beitragAlsLinkziel({ url: u, titel: "Tipps", datum: "2024-10-03" }, JETZT)).toBe(false);
    expect(beitragAlsLinkziel({ url: u, titel: "Meeting 2024 buchen", datum: null }, JETZT)).toBe(
      false,
    );
    expect(beitragAlsLinkziel({ url: `https://${D}/angebot_2025/`, titel: "Angebot" }, JETZT)).toBe(
      false,
    );
    expect(beitragAlsLinkziel({ url: u, titel: "Tipps" }, JETZT)).toBe(true);
  });

  it("seitenInfo unterscheidet Beitrag und Seite", () => {
    const b = seitenInfo(
      seite({ titel: "Neu", body: "single single-post postid-1", datum: "2024-10-03" }),
    );
    expect(b).toEqual({ titel: "Neu", beitrag: true, datum: "2024-10-03" });
    // WordPress-Seiten tragen oft auch ein Veröffentlichungsdatum: bleibt eine Seite.
    expect(seitenInfo(seite({ titel: "Räume", datum: "2024-08-13" })).beitrag).toBe(false);
  });

  it("dateiLinks findet absolute, relative und maskierte Adressen", () => {
    const html =
      `<a href="https://${D}/wp-content/uploads/2026/12/Doku-2027.pdf">x</a>` +
      `<a href='/files/agb.pdf?v=2'>y</a>` +
      `<script>var u="https:\\/\\/${D}\\/wp-content\\/uploads\\/plan.docx"</script>`;
    expect(dateiLinks(html, `https://${D}/raeume/`).sort()).toEqual([
      `https://${D}/files/agb.pdf`,
      `https://${D}/wp-content/uploads/2026/12/Doku-2027.pdf`,
      `https://${D}/wp-content/uploads/plan.docx`,
    ]);
  });

  it("dateiStamm reicht bis zur ersten Ziffer", () => {
    expect(dateiStamm(`https://${D}/a/Seminardokumentation-2027_de_261203.pdf`)).toBe(
      "seminardokumentation",
    );
    expect(dateiStamm(`https://${D}/a/Seminardokumentation-2025-2026_de.pdf`)).toBe(
      "seminardokumentation",
    );
    expect(dateiStamm(`https://${D}/a/2026.pdf`)).toBe("");
  });
});

describe("bewerteLink", () => {
  const ctx = { jetzt: JETZT, blog: new Map<string, string | null>(), dateien: null };
  const link = (url: string, rolle: "link" | "cta" | "fakt" = "link") => ({
    url,
    text: "x",
    rolle,
  });

  it("alter Blogbeitrag bekommt einen Hinweis, eine Seite nicht", () => {
    const alt = bewerteLink(
      link(`https://${D}/neue-ladestation/`),
      {
        status: 200,
        html: seite({ titel: "Ladestation", body: "single-post", datum: "2024-10-03" }),
      },
      ctx,
    );
    expect(alt.art).toBe("beitrag");
    expect(alt.hinweise.join(" ")).toContain("Blogbeitrag vom 10.2024");
    const s = bewerteLink(
      link(`https://${D}/raeume/`),
      { status: 200, html: seite({ titel: "Räume", datum: "2024-08-13" }) },
      ctx,
    );
    expect(s).toMatchObject({ art: "seite", hinweise: [] });
  });

  it("Jahr im Titel, tote Seite und fehlende Sprungmarke", () => {
    const j = bewerteLink(
      link(`https://${D}/pauschalen/`),
      { status: 200, html: seite({ titel: "Pauschalen: jetzt Meeting 2024 buchen" }) },
      ctx,
    );
    expect(j.hinweise.join(" ")).toContain("nennt 2024");
    expect(
      bewerteLink(link(`https://${D}/weg/`), { status: 404, html: "" }, ctx).hinweise[0],
    ).toContain("Nicht erreichbar (404)");
    const html = seite({ titel: "Räume", rest: `<div id="pauschalen"></div>` });
    expect(
      bewerteLink(link(`https://${D}/raeume/#pauschalen`), { status: 200, html }, ctx).hinweise,
    ).toEqual([]);
    expect(
      bewerteLink(link(`https://${D}/raeume/#kontakt`), { status: 200, html }, ctx).hinweise.join(
        " ",
      ),
    ).toContain("#kontakt");
  });

  it("Dokument: andere Fassung auf der Website wird vorgeschlagen", () => {
    const neu = `https://${D}/wp-content/uploads/2026/12/Seminardokumentation-2027_de.pdf`;
    const alt = `https://${D}/wp-content/uploads/2025/05/Seminardokumentation-2025-2026_de.pdf`;
    const b = bewerteLink(link(alt), { status: 200, html: "" }, { ...ctx, dateien: [neu] });
    expect(b).toMatchObject({ art: "dokument", vorschlag: neu });
    expect(b.hinweise.join(" ")).toContain("andere Fassung");
    expect(
      bewerteLink(link(neu), { status: 200, html: "" }, { ...ctx, dateien: [neu] }).hinweise,
    ).toEqual([]);
    expect(
      bewerteLink(link(alt), { status: 200, html: "" }, { ...ctx, dateien: [] }).hinweise.join(" "),
    ).toContain("nicht verlinkt");
    // Ohne gelesene Seiten keine Aussage.
    expect(bewerteLink(link(neu), { status: 200, html: "" }, ctx).hinweise).toEqual([]);
  });

  it("CTA auf einen Blogbeitrag wird gemeldet", () => {
    const b = bewerteLink(
      link(`https://${D}/kontakt-beitrag/`, "cta"),
      { status: 200, html: seite({ titel: "Kontakt", body: "single-post", datum: "2026-10-01" }) },
      ctx,
    );
    expect(b.hinweise.join(" ")).toContain("CTA zeigt auf einen Blogbeitrag");
  });
});

describe("pruefeInterneLinks", () => {
  const NEU = `https://${D}/wp-content/uploads/2026/12/Seminardokumentation-2027_de.pdf`;
  const seiten: Record<string, string> = {
    [`https://${D}/seminarpauschalen/`]: seite({
      titel: "Seminarpauschalen: Firmen-Meeting 2024 buchen",
      body: "single-post",
      datum: "2024-01-09",
    }),
    [`https://www.${D}/raeume/`]: seite({
      titel: "Konferenzräume",
      rest: `<div id="pauschalen"></div><a href="${NEU}">Doku</a>`,
    }),
    [`https://${D}/kontakt/`]: seite({ titel: "Kontakt" }),
    [`https://${D}/`]: seite({ titel: "Start" }),
  };
  const holen = (async (url: any, init?: any) => {
    const u = String(url);
    if (u.endsWith(".pdf")) return new Response(null, { status: 200 });
    const html = seiten[u];
    if (init?.method === "HEAD") return new Response(null, { status: html ? 200 : 404 });
    return html
      ? new Response(html, { status: 200, headers: { "content-type": "text/html" } })
      : new Response("", { status: 404 });
  }) as typeof fetch;

  it("findet veraltetes Dokument, alten Beitrag und prüft Kundenfakten mit", async () => {
    const p = await pruefeInterneLinks({
      html: ARTIKEL,
      domain: D,
      fakten: [
        { label: "Zimmer", source_url: `https://${D}/angebot_2025/` },
        {
          label: "Preise",
          source_url: `https://${D}/wp-content/uploads/2025/05/Seminardokumentation-2025-2026_de.pdf`,
        },
      ],
      holen,
      jetzt: JETZT,
    });
    expect(p.hash).toBe(linkHash(interneLinks(ARTIKEL, D)));
    const nach = (teil: string) => p.liste.find((l) => l.url.includes(teil))!;
    expect(nach("Seminardokumentation-2025").vorschlag).toBe(NEU);
    expect(nach("/seminarpauschalen/").hinweise.length).toBe(2);
    expect(nach("/raeume/").hinweise).toEqual([]);
    expect(nach("/kontakt/")).toMatchObject({ rolle: "cta", art: "seite", hinweise: [] });
    // Faktenquelle, die nicht im Text verlinkt ist: eigener Eintrag, hier 404 und Jahr in der Adresse.
    const fakt = nach("/angebot_2025/");
    expect(fakt.rolle).toBe("fakt");
    expect(fakt.hinweise.length).toBe(2);
    // Das im Text verlinkte Dokument erscheint nicht doppelt als Faktenquelle.
    expect(p.liste.filter((l) => l.url.includes("Seminardokumentation-2025")).length).toBe(1);
  });

  it("wirft nicht, wenn nichts erreichbar ist", async () => {
    const tot = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    const p = await pruefeInterneLinks({ html: ARTIKEL, domain: D, holen: tot, jetzt: JETZT });
    expect(p.liste.length).toBe(4);
    expect(p.liste.every((l) => l.hinweise.length > 0)).toBe(true);
  });
});

describe("linkStand", () => {
  const project = { domain: D };
  const hash = linkHash(interneLinks(ARTIKEL, D));
  const vor = (h: number) => new Date(JETZT.getTime() - h * 3_600_000).toISOString();

  it("ohne Bestätigung gesperrt, mit passender Bestätigung frei", () => {
    expect(linkStand({ content_html: ARTIKEL, job: {} }, project, JETZT).bestaetigt).toBe(false);
    const ok = { content_html: ARTIKEL, job: { links_ok: { hash, at: vor(2) } } };
    expect(linkStand(ok, project, JETZT)).toMatchObject({ anzahl: 4, bestaetigt: true });
  });

  it("geänderter Link oder alte Bestätigung heben die Freigabe auf", () => {
    const geaendert = {
      content_html: ARTIKEL.replace("/kontakt/", "/anfrage/"),
      job: { links_ok: { hash, at: vor(2) } },
    };
    expect(linkStand(geaendert, project, JETZT).bestaetigt).toBe(false);
    const alt = { content_html: ARTIKEL, job: { links_ok: { hash, at: vor(24 * 4) } } };
    expect(linkStand(alt, project, JETZT).bestaetigt).toBe(false);
  });

  it("Artikel ohne interne Links braucht keine Bestätigung", () => {
    expect(linkStand({ content_html: "<p>Text</p>", job: {} }, project, JETZT).bestaetigt).toBe(
      true,
    );
  });

  it("zählt Hinweise nur aus einer Prüfung der heutigen Links", () => {
    const liste = [{ hinweise: ["x"] }, { hinweise: [] }];
    const a = {
      content_html: ARTIKEL,
      job: { pruefung: { links_intern: { hash, at: vor(1), liste } } },
    };
    expect(linkStand(a, project, JETZT)).toMatchObject({ geprueft: true, hinweise: 1 });
    const b = {
      content_html: ARTIKEL,
      job: { pruefung: { links_intern: { hash: "x", at: vor(1), liste } } },
    };
    expect(linkStand(b, project, JETZT)).toMatchObject({ geprueft: false, hinweise: 0 });
  });
});
