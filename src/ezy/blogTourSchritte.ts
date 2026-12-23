// Schritte der Blog-Führung und der Merker, ob sie schon gesehen wurde.

export const TOUR_SCHRITTE = [
  {
    tab: "dashboard",
    titel: "Dashboard: dein Überblick",
    text: "Hier siehst du, was als Nächstes ansteht, welche Artikel live sind und wie sich Klicks, Sichtbarkeit bei Google und in KI-Antworten entwickeln.",
  },
  {
    tab: "kalender",
    titel: "Kalender: der Plan",
    text: "Jede Woche auf einen Blick: geplante Themen, Artikel in Arbeit und fertige Artikel. Ein Klick auf einen Artikel öffnet den Text samt Quellen. Live geht nichts ohne Freigabe.",
  },
  {
    tab: "optimierung",
    titel: "Optimierung: neue Chancen",
    text: "Der Autopilot prüft regelmässig, für welche Suchbegriffe ein neuer Artikel oder eine Überarbeitung am meisten bringt. Aus diesen Vorschlägen entstehen die nächsten Themen.",
  },
  {
    tab: "einstellungen",
    titel: "Einstellungen: so schreibt der Autopilot",
    text: "Unternehmen, Sprache, Ton, Wettbewerber und Schreibregeln. Was hier steht, gilt für jeden künftigen Artikel.",
  },
  {
    tab: "integrationen",
    titel: "Integrationen: die Verbindungen",
    text: "WordPress, Search Console und Analytics. Hier siehst du, ob alles verbunden ist und wann die Verbindung zuletzt geprüft wurde.",
  },
] as const;

const MERKER = "ezyBlogTour.v1";

export function tourGesehen(): boolean {
  try {
    return window.localStorage.getItem(MERKER) === "1";
  } catch {
    // ohne Speicher nicht bei jedem Besuch von selbst zeigen
    return true;
  }
}

export function merkeTourGesehen(): void {
  try {
    window.localStorage.setItem(MERKER, "1");
  } catch {
    // nicht merken
  }
}
