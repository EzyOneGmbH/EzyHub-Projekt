// Blog-Autopilot: «Anpassungen mit KI». Ersetzungen und Prompt ohne Netz.
import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

import { AnpassungSchema, anpassungPrompt, wendeAn } from "./blog-anpassung.server";

const HTML =
  '<p>Stand 2025/2026. <span data-claim="1">Der Bus hält vor dem Haus</span>.</p><p>Preise Stand 2025/2026.</p>';

describe("wendeAn", () => {
  it("ersetzt eine eindeutige Stelle und lässt Markierungen stehen", () => {
    const r = wendeAn(HTML, [
      { alt: "Der Bus hält vor dem Haus", neu: "Die Haltestelle liegt vor dem Haus" },
    ]);
    expect(r.gemacht).toBe(1);
    expect(r.nicht).toEqual([]);
    expect(r.html).toContain('<span data-claim="1">Die Haltestelle liegt vor dem Haus</span>');
  });

  it("ersetzt mehrfache Stellen nur mit «alle»", () => {
    const ohne = wendeAn(HTML, [{ alt: "2025/2026", neu: "2027" }]);
    expect(ohne.gemacht).toBe(0);
    expect(ohne.html).toBe(HTML);
    expect(ohne.nicht[0].grund).toBe("Stelle kommt 2-mal vor");
    const mit = wendeAn(HTML, [{ alt: "2025/2026", neu: "2027", alle: true }]);
    expect(mit.gemacht).toBe(1);
    expect(mit.html).not.toContain("2025/2026");
  });

  it("meldet nicht gefundene Stellen und wendet den Rest an", () => {
    const r = wendeAn(HTML, [
      { alt: "gibt es nicht", neu: "x" },
      { alt: "Preise Stand", neu: "Preise mit Stand" },
      { alt: "", neu: "leer" },
      { alt: "Haus", neu: "Haus" },
    ]);
    expect(r.gemacht).toBe(1);
    expect(r.nicht).toEqual([{ alt: "gibt es nicht", neu: "x", grund: "Stelle nicht gefunden" }]);
    expect(r.html).toContain("Preise mit Stand");
  });

  it("wendet der Reihe nach an", () => {
    const r = wendeAn("<p>a b</p>", [
      { alt: "a b", neu: "a c" },
      { alt: "a c", neu: "d" },
    ]);
    expect(r.html).toBe("<p>d</p>");
    expect(r.gemacht).toBe(2);
  });
});

describe("AnpassungSchema", () => {
  it("ist tolerant bei fehlenden Feldern", () => {
    const v = AnpassungSchema.parse({ aenderungen: [{ alt: "a", neu: "b" }], offen: "x" });
    expect(v.aenderungen).toEqual([{ alt: "a", neu: "b", alle: false }]);
    expect(v.title).toBeNull();
    expect(v.offen).toEqual([]);
  });
});

describe("anpassungPrompt", () => {
  it("enthält Wünsche, Artikel und Sprachregel", () => {
    const p = anpassungPrompt(
      { title: "Titel", content_html: HTML, excerpt: "Kurz" },
      { name: "Hotel", domain: "hotel.ch", language: "de-CH" },
      "Bitte 2027 statt 2025/2026",
    );
    expect(p).toContain("Bitte 2027 statt 2025/2026");
    expect(p).toContain(HTML);
    expect(p).toContain("nie «ß»");
    expect(p.indexOf("## Korrekturwünsche")).toBeLessThan(p.indexOf("## Artikel"));
  });
});
