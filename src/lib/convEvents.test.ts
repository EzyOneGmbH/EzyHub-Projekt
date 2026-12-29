import { describe, expect, it } from "vitest";
import {
  conversionStandardName,
  conversionUebersicht,
  ladeEventsJeKanal,
  ohneWertloseKaeufe,
  convBucketVon,
  isKaufEvent,
  isMuellEvent,
  kaufZaehler,
  kanaeleKaeufeBereinigt,
  breakdownJeKanal,
  generatedNachPromo,
  generatedUmsatz,
  isFunnelEvent,
  organischerBreakdown,
} from "./convEvents";

describe("isFunnelEvent", () => {
  it("Funnel-Schritte sind keine Conversions", () => {
    expect(isFunnelEvent("begin_checkout")).toBe(true);
    expect(isFunnelEvent("add_to_cart")).toBe(true);
    expect(isFunnelEvent("view_item_list")).toBe(true);
  });
  it("Abschluesse und Leads bleiben", () => {
    expect(isFunnelEvent("purchase")).toBe(false);
    expect(isFunnelEvent("checkout_complete")).toBe(false);
    expect(isFunnelEvent("phone_click")).toBe(false);
    expect(isFunnelEvent(null)).toBe(false);
  });
});

describe("generatedUmsatz", () => {
  // Morosani 04.09.–01.10.2026 (gekuerzt)
  const kanaele = [
    { channel: "Direct", revenue: 4772 },
    { channel: "Paid Search", revenue: 21573 },
    { channel: "Organic Search", revenue: 10149.9 },
    { channel: "AI Assistant", revenue: 120 },
  ];
  it("EzyRank: nur Organic Search statt Gesamtumsatz", () => {
    expect(generatedUmsatz(kanaele, false, 45731)).toEqual({ umsatz: 10149.9, organisch: true });
  });
  it("EzyAI: Organic Search plus AI Assistant", () => {
    expect(generatedUmsatz(kanaele, true, 45731)).toEqual({ umsatz: 10269.9, organisch: true });
  });
  it("ohne Kanal-Split oder Kanal-Umsatz: Gesamtumsatz, als nicht organisch markiert", () => {
    expect(generatedUmsatz(null, false, 500)).toEqual({ umsatz: 500, organisch: false });
    expect(generatedUmsatz([{ channel: "Organic Search" }], false, 500)).toEqual({
      umsatz: 500,
      organisch: false,
    });
  });
  it("organischer Kanal ohne Umsatz = 0, nicht Gesamtumsatz", () => {
    expect(generatedUmsatz([{ channel: "Organic Search", revenue: 0 }], false, 900)).toEqual({
      umsatz: 0,
      organisch: true,
    });
  });
});

describe("generatedNachPromo", () => {
  const rows = [
    { channel: "Organic Search", coupon: "APBB", value: 300 },
    { channel: "Organic Search", value: 700 },
    { channel: "AI Assistant", coupon: "APBB", value: 50 },
    { channel: "Paid Search", coupon: "APBB", value: 900 },
  ];
  it("EzyRank: nur organische Buchungen, Summe ergibt die Kachel", () => {
    expect(generatedNachPromo(rows, false, { umsatz: 1000, organisch: true })).toEqual({
      mit: 300,
      ohne: 700,
    });
  });
  it("EzyAI zählt AI Assistant mit, ohne Kanal-Split zählen alle Kanäle", () => {
    expect(generatedNachPromo(rows, true, { umsatz: 1050, organisch: true })?.mit).toBe(350);
    expect(generatedNachPromo(rows, false, { umsatz: 1950, organisch: false })?.mit).toBe(1250);
  });
  it("ohne Promocode kein Schalter, «ohne» nie negativ", () => {
    expect(generatedNachPromo([rows[1], rows[3]], false, { umsatz: 700, organisch: true })).toBe(
      null,
    );
    expect(generatedNachPromo(rows, false, { umsatz: 299, organisch: true })?.ohne).toBe(0);
  });
});

describe("Lead-Breakdown je Kanal", () => {
  const bucketOf = (n: string) =>
    /phone|tel/.test(n)
      ? "phone"
      : /mail/.test(n)
        ? "mail"
        : /form|contact/.test(n)
          ? "contact"
          : null;
  const jeKanal = breakdownJeKanal(
    [
      { eventName: "phone_click", channel: "Organic Search", count: 4 },
      { eventName: "phone_click", channel: "Paid Search", count: 9 },
      { eventName: "mail_click", channel: "Organic Search", count: 2 },
      { eventName: "contact_form", channel: "AI Assistant", count: 1 },
      { eventName: "begin_checkout", channel: "Organic Search", count: 50 },
      { eventName: "page_view", channel: "Organic Search", count: 999 },
    ],
    bucketOf,
  );
  it("gruppiert je Kanal, Funnel- und Nicht-Lead-Events zählen nicht", () => {
    expect(jeKanal["Organic Search"]).toEqual({ phone: 4, mail: 2, maps: 0, contact: 0 });
    expect(jeKanal["Paid Search"]).toEqual({ phone: 9, mail: 0, maps: 0, contact: 0 });
  });
  it("EzyRank: nur Organic Search, EzyAI: plus AI Assistant", () => {
    expect(organischerBreakdown(jeKanal, false)).toEqual({
      phone: 4,
      mail: 2,
      maps: 0,
      contact: 0,
    });
    expect(organischerBreakdown(jeKanal, true)).toEqual({ phone: 4, mail: 2, maps: 0, contact: 1 });
  });
  it("ohne Kanal-Aufteilung (alte Snapshots) null, leere Aufteilung = 0", () => {
    expect(organischerBreakdown(null, false)).toBeNull();
    expect(organischerBreakdown({}, false)).toEqual({ phone: 0, mail: 0, maps: 0, contact: 0 });
  });
});

describe("Käufe als Transaktionen", () => {
  it("purchase zählt Transaktionen, andere Events die Event-Zahl", () => {
    expect(kaufZaehler("purchase", 5, 2)).toBe(2);
    expect(kaufZaehler("purchase", 5, 0)).toBe(5); // ohne Buchungsnummer: Events behalten
    expect(kaufZaehler("purchase", 5, null)).toBe(5);
    expect(kaufZaehler("phone_click", 5, 0)).toBe(5);
    expect(kaufZaehler("order", 3, 1)).toBe(3);
  });
  it("Kanal-Conversions: doppelte Kauf-Events durch Transaktionen ersetzen", () => {
    const ch = [
      { channel: "Organic Search", conversions: 40, sessions: 1 },
      { channel: "Direct", conversions: 15, sessions: 1 },
      { channel: "Referral", conversions: 3, sessions: 1 },
    ];
    const r = kanaeleKaeufeBereinigt(ch, {
      "Organic Search": { keyEvents: 37, transactions: 11 },
      Direct: { keyEvents: 0, transactions: 4 }, // purchase kein Key Event -> unverändert
    });
    expect(r.map((c) => c.conversions)).toEqual([14, 15, 3]);
    expect(kanaeleKaeufeBereinigt(ch, null)).toBe(ch);
  });
});

describe("Zählregeln (Audit 02.10.2026)", () => {
  const b = convBucketVon;
  it("Telefon: echte Klicks ja, «Bestellen»/«Hotels» nein", () => {
    for (const n of [
      "phone_click",
      "contact_phone_click",
      "telefonnummer_klick",
      "ClickToCall",
      "pro_phone_click",
      "Kontakt_Telefon",
    ])
      expect(b(n)).toBe("phone");
    expect(b("Click_Gutschein_Bestellen")).toBeNull();
    expect(b("distributorStepHotels")).toBeNull();
    expect(b("hotel_select")).toBeNull();
  });
  it("Mail und Maps", () => {
    expect(b("mail_click")).toBe("mail");
    expect(b("Kontakt_Email")).toBe("mail");
    expect(b("mailto")).toBe("mail");
    expect(b("maps_click")).toBe("maps");
    expect(b("sitemap_view")).toBeNull();
  });
  it("Kontakt: echte Anfragen ja, Formular-Rauschen nein", () => {
    for (const n of [
      "contact_form",
      "generate_lead",
      "anfrage_kontaktformular",
      "offerte_anfrage",
      "booking_request_de",
      "seminar_request",
      "contact_request",
      "form_submitted",
      "Kontakt_Form_Submit",
    ])
      expect(b(n)).toBe("contact");
    for (const n of [
      "form_start",
      "form_aborted",
      "form_submit",
      "Engagement_Search_Query_Submit",
      "Kontakt_Newsletter_Signup",
      "newsletter_signup",
      "signup_click",
      "view_search_results",
    ])
      expect(b(n)).toBeNull();
  });
  it("Müll-Events zählen nie", () => {
    for (const n of [
      "gtm.dom",
      "G-14HEGP45HE",
      "Google_Analytics",
      "distributorStepRooms",
      "ga4_CalendarLoaded",
    ]) {
      expect(isMuellEvent(n)).toBe(true);
      expect(b(n)).toBeNull();
    }
    expect(isMuellEvent("purchase")).toBe(false);
  });
  it("Kauf: purchase/order ja, Ticket-«Kaufen»-Klick und Funnel nein", () => {
    expect(isKaufEvent("purchase")).toBe(true);
    expect(isKaufEvent("order")).toBe(true);
    expect(isKaufEvent("Click_Ski_und_Bergbahntickets_Kaufen")).toBe(false);
    expect(isKaufEvent("begin_checkout")).toBe(false);
    expect(isKaufEvent("G-14HEGP45HE")).toBe(false);
  });
});

describe("ohneWertloseKaeufe", () => {
  it("entfernt Käufe ohne Wert, wenn es Käufe mit Wert gibt", () => {
    const rows = [
      { eventName: "purchase", value: 0 },
      { eventName: "purchase", value: 1350.2 },
      { eventName: "phone_click", value: 0 },
    ];
    expect(ohneWertloseKaeufe(rows)).toEqual([
      { eventName: "purchase", value: 1350.2 },
      { eventName: "phone_click", value: 0 },
    ]);
  });
  it("lässt alles stehen, wenn kein Kauf einen Wert hat", () => {
    const rows = [
      { eventName: "purchase", value: 0 },
      { eventName: "mail_click", value: 0 },
    ];
    expect(ohneWertloseKaeufe(rows)).toBe(rows);
  });
});

describe("conversionUebersicht", () => {
  const eventsJeKanal = [
    { eventName: "offer_pdf_export", channel: "Organic Search", count: 18 },
    { eventName: "offer_pdf_export", channel: "AI Assistant", count: 5 },
    { eventName: "offer_pdf_export", channel: "Direct", count: 8 },
    { eventName: "musteranfrage", channel: "Organic Search", count: 3 },
    { eventName: "order", channel: "Organic Search", count: 4 },
    { eventName: "add_to_cart", channel: "Organic Search", count: 99 },
    { eventName: "newsletter_anmeldung", channel: "Direct", count: 4 },
  ];
  it("eine Zeile je Conversion, organisch und alle Kanäle", () => {
    expect(conversionUebersicht({ eventsJeKanal, mitKi: false })).toEqual([
      { eventName: "offer_pdf_export", organisch: 18, alle: 31 },
      { eventName: "order", organisch: 4, alle: 4 },
      { eventName: "musteranfrage", organisch: 3, alle: 3 },
    ]);
    expect(conversionUebersicht({ eventsJeKanal, mitKi: true })?.[0].organisch).toBe(23);
  });
  it("ignorierte Ereignisse fallen weg", () => {
    const u = conversionUebersicht({ eventsJeKanal, mitKi: false, ignoriert: new Set(["order"]) });
    expect(u?.map((z) => z.eventName)).toEqual(["offer_pdf_export", "musteranfrage"]);
  });
  it("umgeordnete Buchung wechselt den Kanal, die Summe bleibt", () => {
    const u = conversionUebersicht({
      eventsJeKanal: [
        { eventName: "purchase", channel: "Unassigned", count: 2 },
        { eventName: "purchase", channel: "Organic Search", count: 1 },
      ],
      mitKi: false,
      umgeordnet: [{ von: "Unassigned", nach: "Organic Search" }],
    });
    expect(u).toEqual([{ eventName: "purchase", organisch: 2, alle: 3 }]);
  });
  it("alter Snapshot: aus der Detailliste, gekürzte Liste ergibt null", () => {
    const zeile = { eventName: "phone_click", channel: "Direct", count: 1 };
    expect(conversionUebersicht({ rows: [zeile, zeile], mitKi: false })).toEqual([
      { eventName: "phone_click", organisch: 0, alle: 2 },
    ]);
    expect(conversionUebersicht({ rows: Array(200).fill(zeile), mitKi: false })).toBeNull();
    expect(
      conversionUebersicht({ rows: [{ eventName: "phone_click", count: 1 }], mitKi: false }),
    ).toBeNull();
  });
});

describe("ladeEventsJeKanal", () => {
  const zeile = (e: string, k: string, n: string, tx: string) => ({
    dimensionValues: [{ value: e }, { value: k }],
    metricValues: [{ value: n }, { value: tx }],
  });
  it("purchase zählt als Transaktionen, Events ohne Buchungsnummer fallen weg", async () => {
    const call = async () => ({
      rows: [
        zeile("purchase", "Organic Search", "9", "3"),
        zeile("purchase", "Direct", "2", "0"),
        zeile("phone_click", "Direct", "4", "0"),
      ],
    });
    expect(await ladeEventsJeKanal(call, [], ["purchase", "phone_click"])).toEqual([
      { eventName: "purchase", channel: "Organic Search", count: 3 },
      { eventName: "phone_click", channel: "Direct", count: 4 },
    ]);
  });
  it("Fehler ergibt null, ohne Ereignisse keine Abfrage", async () => {
    const kaputt = async () => {
      throw new Error("GA4");
    };
    expect(await ladeEventsJeKanal(kaputt, [], ["purchase"])).toBeNull();
    expect(await ladeEventsJeKanal(kaputt, [], [])).toEqual([]);
  });
});

describe("conversionStandardName", () => {
  it("üblicher Name, sonst lesbarer Eventname", () => {
    expect(conversionStandardName("email_click")).toBe("E-Mail-Klick");
    expect(conversionStandardName("offerte_anfrage")).toBe("offerte anfrage");
  });
});
