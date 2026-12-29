// Blog-Autopilot: Stilprüfung, Schweizer Schreibweise und Lektorat ohne Netz.
import { describe, expect, it } from "vitest";
import {
  fuersLektorat,
  lektoratPrompt,
  LektoratSchema,
  lektoratSicher,
  pruefeStil,
  schweizerText,
  schweizerZeichen,
  wendeAn,
} from "./blog-stil.server";

const FAQ =
  "<h2>Häufige Fragen zum Seminarraum</h2><h3>Frage eins?</h3><p>Antwort eins.</p><h3>Frage zwei?</h3><p>Antwort zwei.</p><h3>Frage drei?</h3><p>Antwort drei.</p><h2>Fazit</h2><p>Der Raum passt für zwölf Personen.</p>";
const regeln = (html: string, mehr: Record<string, unknown> = {}) =>
  pruefeStil({ html: html + FAQ, sprache: "de-CH", ...mehr }).map((b) => b.regel);

describe("schweizerZeichen", () => {
  it("setzt deutsche und englische Anführungszeichen auf «…»", () => {
    expect(schweizerZeichen("<p>Sie nennt es „Moonwatch“.</p>", "de-CH").html).toBe(
      "<p>Sie nennt es «Moonwatch».</p>",
    );
    expect(schweizerZeichen("<p>The “Fifty Fathoms” von 1953.</p>", "de-CH").html).toBe(
      "<p>The «Fifty Fathoms» von 1953.</p>",
    );
  });

  it("ersetzt gerade Zeichen nur paarweise und nie in Tags", () => {
    const r = schweizerZeichen(
      '<p><a href="https://x.ch/a">Der "Villeret"</a> hat 40 mm.</p>',
      "de-CH",
    );
    expect(r.html).toBe('<p><a href="https://x.ch/a">Der «Villeret»</a> hat 40 mm.</p>');
    const zoll = '<p>Ein Bildschirm mit 27" Diagonale.</p>';
    expect(schweizerZeichen(zoll, "de-CH").html).toBe(zoll);
  });

  it("entfernt Leerzeichen innen und lässt andere Sprachen in Ruhe", () => {
    expect(schweizerText("Das « Angebot » gilt", "de-CH")).toBe("Das «Angebot» gilt");
    expect(schweizerText("Le « prix » est fixe", "fr-CH")).toBe("Le « prix » est fixe");
    expect(schweizerText("Er sagt „ja“", "de-DE")).toBe("Er sagt „ja“");
  });

  it("behält Faktencheck-Markierungen", () => {
    const html = '<p><span data-claim="3">„1735“ gegründet</span>.</p>';
    expect(schweizerZeichen(html, "de-CH").html).toBe(
      '<p><span data-claim="3">«1735» gegründet</span>.</p>',
    );
  });
});

describe("pruefeStil", () => {
  it("meldet Werbewörter, Floskeln und «nicht nur …, sondern auch»", () => {
    const r = regeln(
      "<p>In der heutigen Zeit ist die Lage entscheidend. Das Haus bietet nicht nur Zimmer, sondern auch massgeschneiderte Pakete.</p>",
    );
    expect(r).toContain("Einstiegsfloskel");
    expect(r).toContain("Werbewort");
    expect(r).toContain("«nicht nur …, sondern auch»");
  });

  it("meldet Gedankenstriche als Stilmittel, aber keine Bereiche", () => {
    expect(regeln("<p>Der Raum ist hell – und das zählt am Nachmittag.</p>")).toContain(
      "Gedankenstrich",
    );
    expect(
      regeln("<p>Geöffnet ist von 10:00 – 18:30 Uhr, gebaut wurde 1918–1922.</p>"),
    ).not.toContain("Gedankenstrich");
  });

  it("meldet Etiketten mit Doppelpunkt", () => {
    expect(regeln("<p>Das Ergebnis: Die Gruppe spart einen Tag.</p>")).toContain(
      "Etikett mit Doppelpunkt",
    );
    expect(regeln("<p>Die Gruppe spart einen Tag, weil die Anreise entfällt.</p>")).not.toContain(
      "Etikett mit Doppelpunkt",
    );
  });

  it("meldet Verstösse gegen die Schweizer Schreibweise", () => {
    const r = pruefeStil({
      html: "<p>Die Straße kostet 1.500 Franken oder 49,90 CHF, „alles inklusive“.</p>" + FAQ,
      sprache: "de-CH",
    });
    const namen = r.map((b) => b.regel);
    expect(namen).toContain("ß statt ss");
    expect(namen).toContain("Anführungszeichen");
    expect(namen).toContain("Tausendertrennung");
    expect(namen).toContain("Dezimalpunkt bei Beträgen");
    expect(r.find((b) => b.regel === "Tausendertrennung")!.text).toContain("1'500");
    expect(r.every((b) => b.art === "schweiz" || b.art === "stil")).toBe(true);
  });

  it("lässt Schweizer Text ohne Muster durch", () => {
    const html =
      "<p>Der Seminarraum fasst zwölf Personen und kostet CHF 1'500 pro Tag. Wer mit dem Velo anreist, parkiert im Hof.</p>";
    expect(pruefeStil({ html: html + FAQ, sprache: "de-CH" })).toEqual([]);
    // Datum und Uhrzeit sind keine Tausender
    expect(regeln("<p>Die Boutique öffnet am 30.01.2027 um 10.30 Uhr.</p>")).toEqual([]);
  });

  it("prüft Aufbau, Keyword und SEO-Felder", () => {
    const r = pruefeStil({
      html: "<h2>Lage</h2><p>Der Raum liegt am See.</p>",
      sprache: "de-CH",
      keyword: "Seminarraum Luzern",
      seoTitle: "x".repeat(61),
      meta: "y".repeat(156),
    }).map((b) => b.regel);
    expect(r).toEqual(
      expect.arrayContaining([
        "Häufige Fragen fehlen",
        "Keyword im ersten Absatz",
        "Keyword in einer Überschrift",
        "SEO-Titel zu lang",
        "Meta-Description zu lang",
      ]),
    );
    const vorschlag = pruefeStil({
      html: "<h2>Lage</h2><p>Der Raum liegt am See.</p>",
      sprache: "de-CH",
      modus: "vorschlag",
    });
    expect(vorschlag).toEqual([]);
  });

  it("findet das Keyword auch mit Füllwörtern dazwischen", () => {
    const html =
      "<p>Am Schwanenplatz 8 in Luzern befinden sich drei Boutiquen.</p><h2>Was der Schwanenplatz 8 in Luzern bietet</h2><p>Mehr dazu.</p>";
    const r = regeln(html, { keyword: "Schwanenplatz 8 Luzern" });
    expect(r).not.toContain("Keyword im ersten Absatz");
    expect(r).not.toContain("Keyword in einer Überschrift");
    expect(regeln(html, { keyword: "Kapellbrücke Luzern" })).toContain("Keyword im ersten Absatz");
  });

  it("meldet mechanische Übergänge erst bei Häufung", () => {
    const p = (s: string) => `<p>${s} kommt ein weiterer Punkt dazu, der hier steht.</p>`;
    expect(regeln(p("Zudem") + p("Darüber hinaus"))).not.toContain("Mechanische Übergänge");
    expect(regeln(p("Zudem") + p("Darüber hinaus") + p("Ausserdem"))).toContain(
      "Mechanische Übergänge",
    );
  });

  it("prüft deutsche Stilmuster nicht in anderen Sprachen", () => {
    const r = pruefeStil({
      html: "<p>Une offre entscheidend – vraiment.</p>" + FAQ,
      sprache: "fr-CH",
    });
    expect(r.filter((b) => b.art === "stil" || b.art === "schweiz")).toEqual([]);
  });

  it("gibt dem Lektorat nur Stil und Schreibweise", () => {
    const alle = pruefeStil({
      html: "<p>Die Lage ist einzigartig.</p>",
      sprache: "de-CH",
      seoTitle: "x".repeat(70),
    });
    expect(alle.some((b) => b.art === "struktur")).toBe(true);
    expect(fuersLektorat(alle).map((b) => b.regel)).toEqual(["Werbewort"]);
  });
});

describe("Lektorat", () => {
  const html =
    '<p>Die Lage ist einzigartig. <span data-claim="1">Das Haus zählt 42 Zimmer</span>, siehe <a href="https://x.ch/zimmer">Zimmer</a>.</p>';

  it("verlangt im Auftrag die Schweizer Schreibweise", () => {
    const p = lektoratPrompt({
      html,
      befunde: [
        {
          art: "stil",
          regel: "Werbewort",
          text: "«einzigartig» …",
          stelle: "Die Lage ist einzigartig.",
        },
      ],
      sprachZeile: "Sprache: de-CH",
      sprache: "de-CH",
    });
    expect(p).toContain("Schweizer Schreibweise ist Pflicht");
    expect(p).toContain("nie «ß»");
    expect(p).toContain("1. Werbewort");
    expect(p).toContain(html);
    const fr = lektoratPrompt({
      html,
      befunde: [],
      sprachZeile: "Sprache: fr-CH",
      sprache: "fr-CH",
    });
    expect(fr).not.toContain("Schweizer Schreibweise ist Pflicht");
  });

  it("nimmt eine Überarbeitung an, die Zahlen, Links und Markierungen behält", () => {
    const r = wendeAn(html, [
      { alt: "Die Lage ist einzigartig.", neu: "Das Haus liegt direkt am See." },
    ]);
    expect(r.gemacht).toBe(1);
    expect(lektoratSicher(html, r.html)).toEqual({ ok: true });
  });

  it("verwirft Überarbeitungen, die Fakten anfassen", () => {
    expect(lektoratSicher(html, html.replace("42", "44")).grund).toBe("Zahlen verändert");
    expect(lektoratSicher(html, html.replace("/zimmer", "/suiten")).grund).toBe("Links verändert");
    expect(
      lektoratSicher(html, html.replace('<span data-claim="1">', "").replace("</span>", "")).grund,
    ).toBe("Faktencheck-Markierungen verändert");
    const lang = `<p>${"Wort ".repeat(100)}</p>`;
    expect(lektoratSicher(lang, `<p>${"Wort ".repeat(80)}</p>`).grund).toBe(
      "Text um mehr als 10 % gekürzt",
    );
  });

  it("liest unvollständige KI-Antworten ohne Fehler", () => {
    expect(LektoratSchema.parse({}).aenderungen).toEqual([]);
    expect(LektoratSchema.parse({ aenderungen: [{ alt: "a" }] }).aenderungen[0]).toEqual({
      alt: "a",
      neu: "",
      alle: false,
    });
  });
});
