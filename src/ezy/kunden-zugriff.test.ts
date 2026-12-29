// Kunden-Zugriff (14.09.2026): Kunden-Accounts (Rolle viewer) liegen im eigenen
// Admin-Tab, das Team zeigt nur noch Mitarbeiter/Admins. Die Tests sichern die
// Trennung (Filter) und die Verdrahtung im Admin-Scope (App-Registry).
import { describe, expect, it } from "vitest";
import {
  kundenDetailLink,
  kundenfaehigeApps,
  nurKundenAccounts,
  nurTeam,
  portalAppsFuerKunden,
  sichtbareAppsFuerKunde,
  zugewieseneKunden,
} from "./data/kundenZugriff";
import { ALLE_APPS, APP_SCOPES, EZY_APPS, appDeaktiviert, currentAppOf } from "./data/appRegistry";
import {
  appEnabledFor,
  appSichtbarFuerRolle,
  featureEnabledFor,
  portalVisibleFor,
} from "./data/useClientAppAccess";

describe("Kunden-Zugriff: sichtbare Apps je Kunde", () => {
  // Reaktivierung ist seit 14.10.2026 vorübergehend deaktiviert (appRegistry).
  it("Portal-Apps sind genau EzyRank/EzyAI/EzyPerformance (Reaktivierung deaktiviert)", () => {
    expect(kundenfaehigeApps(EZY_APPS).map((a) => a.id)).toEqual(["seo", "geo", "ads"]);
    expect(appDeaktiviert("reakt")).toBe(true);
    expect(EZY_APPS.some((a) => a.id === "reakt")).toBe(false);
    expect(ALLE_APPS.some((a) => a.id === "reakt")).toBe(true); // Definition bleibt
    expect(appDeaktiviert("seo")).toBe(false);
  });

  it("keine Zeile = App aktiv, Zeile mit enabled=false = gesperrt", () => {
    const apps = kundenfaehigeApps(EZY_APPS);
    const map = new Map([
      [
        "c1",
        new Map([
          ["ads", { enabled: false }],
          ["seo", { enabled: true }],
        ]),
      ],
    ]);
    const c1 = Object.fromEntries(
      sichtbareAppsFuerKunde("c1", apps, map).map((a) => [a.id, a.enabled]),
    );
    expect(c1).toEqual({ seo: true, geo: true, ads: false });
    // Kunde ohne Zeilen und ohne Map: alles aktiv (Legacy-Default)
    expect(sichtbareAppsFuerKunde("c9", apps, null).every((a) => a.enabled)).toBe(true);
  });

  it("Portal-App-Switcher: Kunden-Login darf Apps öffnen, die für seinen Kunden frei sind", () => {
    const map = new Map([
      ["c1", new Map([["ads", { enabled: false }]])], // seo/geo ohne Zeile = aktiv
      [
        "c2",
        new Map([
          ["seo", { enabled: false }],
          ["geo", { enabled: false }],
        ]),
      ], // ads ohne Zeile = aktiv
      [
        "c3",
        new Map([
          ["seo", { enabled: false }],
          ["geo", { enabled: false }],
          ["ads", { enabled: false }],
        ]),
      ],
    ]);
    expect(portalAppsFuerKunden(["c1"], map)).toEqual(["seo", "geo"]);
    expect(portalAppsFuerKunden(["c2"], map)).toEqual(["ads"]);
    // zwei Kunden: Vereinigung — c2 bringt ads dazu
    expect(portalAppsFuerKunden(["c1", "c2"], map)).toEqual(["seo", "geo", "ads"]);
    // alles gesperrt → keine App (Portal-Auffangnetz)
    expect(portalAppsFuerKunden(["c3"], map)).toEqual([]);
    // kein Kunde → keine App; ohne Map = Legacy-Default alles aktiv
    expect(portalAppsFuerKunden([], map)).toEqual([]);
    expect(portalAppsFuerKunden(["c9"], null)).toEqual(["seo", "geo", "ads"]);
  });

  it("Deep-Link öffnet Kunden-Detail im App-Zugriff", () => {
    expect(kundenDetailLink("c1")).toBe("/admin?app=admin&client=c1&tab=access");
  });
});

const users = [
  { userId: "u1", role: "owner", email: "chef@agentur.ch", clientIds: [] },
  { userId: "u2", role: "member", email: "ma@agentur.ch", clientIds: ["c1"] },
  { userId: "u3", role: "viewer", email: "kunde@firma.ch", clientIds: ["c1"] },
  { userId: "u4", role: "viewer", email: null, clientIds: [] },
];
const clients = [
  { id: "c1", name: "Faith in Humanity", domain: "faithinhumanity.ch" },
  { id: "c2", name: "Zweiter Kunde", domain: "zwei.ch" },
];

describe("Kunden-Zugriff: Trennung Kunden-Accounts vs. Team", () => {
  it("zeigt nur Kunden-Accounts (viewer)", () => {
    expect(nurKundenAccounts(users).map((u) => u.userId)).toEqual(["u3", "u4"]);
    expect(nurKundenAccounts(undefined)).toEqual([]);
    expect(nurTeam(null)).toEqual([]);
  });

  it("Team-Filter (Gegenstück) lässt keine viewer durch", () => {
    const team = nurTeam(users);
    expect(team.map((u) => u.role)).toEqual(["owner", "member"]);
    expect(team.length + nurKundenAccounts(users).length).toBe(users.length);
  });

  it("löst Kunden-Ids in Namen auf, unbekannte Ids bleiben sichtbar", () => {
    const k = zugewieseneKunden(["c1", "deadbeef-0000"], clients);
    expect(k[0]).toMatchObject({ id: "c1", name: "Faith in Humanity" });
    expect(k[1].name).toBe("Unbekannt (deadbeef)");
    expect(zugewieseneKunden(undefined, clients)).toEqual([]);
  });
});

describe("Kunden-Zugriff: Admin-Scope", () => {
  it("ist als Admin-Seite registriert und wird der Admin-App zugeordnet", () => {
    expect(APP_SCOPES.admin.pages).toContain("kunden-zugriff");
    expect(APP_SCOPES.admin.pages).toContain("team");
    expect(currentAppOf("kunden-zugriff", "")).toBe("admin");
  });

  it("führt die Blog-Übersicht nur im Admin", () => {
    expect(APP_SCOPES.admin.pages).toContain("blog-uebersicht");
    expect(currentAppOf("blog-uebersicht", "")).toBe("admin");
    for (const [id, scope] of Object.entries(APP_SCOPES))
      if (id !== "admin") expect(scope.pages).not.toContain("blog-uebersicht");
  });

  it("taucht in keiner anderen App auf", () => {
    for (const [id, scope] of Object.entries(APP_SCOPES)) {
      if (id === "admin") continue;
      expect(scope.pages).not.toContain("kunden-zugriff");
    }
  });
});

// Portal-Sichtbarkeit (Volkan 01.10.2026): «steuern, was der Kunde sieht,
// ohne dass es uns selbst betrifft» — portal_visible wirkt nur auf viewer.
describe("Kunden-Zugriff: Portal-Sichtbarkeit getrennt von der Team-Sicht", () => {
  const map = new Map([
    [
      "c1",
      new Map([
        ["seo", { enabled: true, features: [], portal: false }],
        ["geo", { enabled: true, features: [], portal: true }],
        ["ads", { enabled: false, features: [], portal: true }],
      ]),
    ],
  ]);

  it("ausgeblendete App fehlt im Portal, bleibt aber für das Team aktiv", () => {
    expect(appEnabledFor(map, "c1", "seo")).toBe(true);
    expect(portalVisibleFor(map, "c1", "seo")).toBe(false);
    expect(appSichtbarFuerRolle(map, "c1", "seo", "owner")).toBe(true);
    expect(appSichtbarFuerRolle(map, "c1", "seo", "member")).toBe(true);
    expect(appSichtbarFuerRolle(map, "c1", "seo", "viewer")).toBe(false);
  });

  it("intern inaktive App ist auch im Portal unsichtbar", () => {
    expect(portalVisibleFor(map, "c1", "ads")).toBe(false);
    expect(appSichtbarFuerRolle(map, "c1", "ads", "viewer")).toBe(false);
    expect(appSichtbarFuerRolle(map, "c1", "ads", "admin")).toBe(false);
  });

  it("keine Zeile = sichtbar (Legacy-Default)", () => {
    expect(portalVisibleFor(map, "c9", "seo")).toBe(true);
    expect(portalVisibleFor(null, "c1", "reakt")).toBe(true);
  });

  it("App-Switcher und Chips folgen der Portal-Sichtbarkeit", () => {
    expect(portalAppsFuerKunden(["c1"], map)).toEqual(["geo"]);
    const chips = sichtbareAppsFuerKunde("c1", kundenfaehigeApps(EZY_APPS), map);
    expect(chips.map((a) => [a.id, a.enabled, a.portal])).toEqual([
      ["seo", true, false],
      ["geo", true, true],
      ["ads", false, false],
    ]);
  });
});

describe("Kunden-Zugriff: Blog-Autopilot ist ein Zusatz-Flag", () => {
  const e = (enabled: boolean, features: string[]) => ({ enabled, features });
  const m = (entry: any) => new Map([["c1", new Map([["seo", entry]])]]) as any;

  it("ohne Zeile: übrige Funktionen frei, Blog-Autopilot aus", () => {
    const map = new Map() as any;
    expect(featureEnabledFor(map, "c1", "seo", "blog")).toBe(true);
    expect(featureEnabledFor(map, "c1", "seo", "blog_autopilot")).toBe(false);
  });

  it("nur das Flag gesetzt: alle übrigen Funktionen bleiben frei", () => {
    const map = m(e(true, ["blog_autopilot"]));
    expect(featureEnabledFor(map, "c1", "seo", "blog_autopilot")).toBe(true);
    for (const f of ["seo", "blog", "conversions", "reports"])
      expect(featureEnabledFor(map, "c1", "seo", f)).toBe(true);
  });

  it("eingeschränkte Liste plus Flag: Einschränkung gilt weiter", () => {
    const map = m(e(true, ["seo", "blog_autopilot"]));
    expect(featureEnabledFor(map, "c1", "seo", "seo")).toBe(true);
    expect(featureEnabledFor(map, "c1", "seo", "blog")).toBe(false);
    expect(featureEnabledFor(map, "c1", "seo", "blog_autopilot")).toBe(true);
  });

  it("leere Liste schaltet den Blog-Autopiloten nicht frei", () => {
    expect(featureEnabledFor(m(e(true, [])), "c1", "seo", "blog_autopilot")).toBe(false);
  });
});
