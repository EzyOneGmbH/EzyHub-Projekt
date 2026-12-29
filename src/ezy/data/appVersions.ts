// Versionierung je Web-App (Volkan 13.08.): unten rechts in jeder App eine
// dezente Versionsnummer, damit Kunden & Team sehen, dass laufend Updates
// kommen. Vorgehen bei jedem Release: NEUEN Eintrag oben in changelog[] der
// betroffenen App einfügen (date = ISO, note = kurzer deutscher Satz) und
// version auf den neuen Wert setzen. Die Nummer der App = version.
//
// Semver light: MAJOR = großer Umbau, MINOR = neues Feature/Redesign,
// PATCH = Fix/Detailschliff.

export type AppVersionInfo = {
  version: string;
  changelog: Array<{ version: string; date: string; note: string }>;
};

// Schlüssel = EzyAppId (appRegistry). EzyAI läuft als eigene Route (geo).
export const APP_VERSIONS: Record<string, AppVersionInfo> = {
  // EzyRank (SEO)
  seo: {
    version: "2.7.19",
    changelog: [
      {
        version: "2.7.19",
        date: "2026-12-29",
        note: "Conversions: Neue Übersicht mit einer Zeile je Conversion, organisch und über alle Kanäle. Übersicht und Detailliste zeigen die im Admin Center hinterlegten Namen, und Ereignisse, die dort nicht zählen, erscheinen nicht mehr",
      },
      {
        version: "2.7.18",
        date: "2026-12-29",
        note: "Blog: Nach dem Entwurf prüft der Autopilot Stil und Schreibweise (KI-typische Wendungen, Werbewörter, Gedankenstriche, Satzrhythmus, Aufbau, Länge der SEO-Felder) und überarbeitet die gemeldeten Stellen in einem Lektorat. Die Schweizer Schreibweise bleibt dabei verbindlich: «ss», Anführungszeichen «…», Tausender mit Apostroph. Der Artikel zeigt die verbleibenden Befunde unter «Prüfung». Zitate aus dem Haus lassen sich als Kundenfakt mit Name und Funktion hinterlegen",
      },
      {
        version: "2.7.17",
        date: "2026-12-29",
        note: "Blog: Vor dem Schreiben liest der Autopilot bis zu drei veröffentlichte Artikel der Kundenwebsite und übernimmt deren Tonfall, Anrede und Wortwahl. Ausführliche Artikel gehen kurzen Meldungen vor, die Schreibregeln des Kunden haben Vorrang",
      },
      {
        version: "2.7.16",
        date: "2026-12-25",
        note: "Conversions: Die Kachel «Generated» lässt sich umschalten zwischen allen Buchungen, Buchungen mit Promocode und Buchungen ohne Promocode",
      },
      {
        version: "2.7.15",
        date: "2026-12-23",
        note: "Conversions: Die Liste der organischen Conversions zeigt jede Buchung einzeln, mit Buchungsnummer und Promocode, und lässt sich auf Buchungen mit Promocode filtern. Die separate Karte «Buchungen mit Promocode» entfällt",
      },
      {
        version: "2.7.14",
        date: "2026-12-23",
        note: "Conversions: neue Karte «Buchungen mit Promocode» mit Code, Datum, Buchungsnummer, Kanal und Wert, filterbar je Code. Sie erscheint bei Kunden, bei denen im Zeitraum mindestens eine Buchung mit Promocode vorliegt",
      },
      {
        version: "2.7.13",
        date: "2026-12-16",
        note: "Blog: Neue und überarbeitete Artikel erhalten vor dem Fazit einen Abschnitt «Häufige Fragen» mit drei bis fünf Fragen und kurzen, für sich verständlichen Antworten. Die Antworten stützen sich nur auf belegte Angaben und enthalten keine Links",
      },
      {
        version: "2.7.12",
        date: "2026-12-14",
        note: "Blog: Links auf die Website des Kunden werden geprüft (veraltete Dokumente, alte Blogbeiträge, fehlende Sprungmarken, CTA). Ezy One bestätigt die Links, bevor ein Artikel geprüft, freigegeben oder exportiert werden kann. Als interne Links schlägt der Autopilot zuerst Seiten vor, alte Beiträge fallen weg",
      },
      {
        version: "2.7.11",
        date: "2026-12-09",
        note: "Blog-Editor: neues Feld «Anpassungen mit KI». Korrekturwünsche (zum Beispiel die Rückmeldung des Kunden) einfügen, die KI ändert nur die betroffenen Stellen und speichert eine neue Version",
      },
      {
        version: "2.7.10",
        date: "2026-11-25",
        note: "Blog-Tab «Optimierung»: der obere Bereich zeigt nur noch Artikel mit Optimierungsbedarf, je Artikel mit den Massnahmen und dem Weg in den Editor. Stabile Artikel werden nur noch als Anzahl genannt",
      },
      {
        version: "2.7.9",
        date: "2026-11-25",
        note: "Blog-Tab «Optimierung»: alle veröffentlichten Artikel mit Einschätzung (Optimieren, Auffrischen, In Ordnung). «Mit KI optimieren» schreibt eine Überarbeitung als Entwurf und öffnet sie im Editor; der Artikel auf der Website bleibt bis zur Freigabe unverändert",
      },
      {
        version: "2.7.8",
        date: "2026-11-23",
        note: "Blog: neuer Zustand «Automatik aus» – der Blog ist sichtbar, geschrieben wird nur von Hand; die Agentur schaltet die Automatik im Blog-Bereich ein oder aus. Bereits veröffentlichte Artikel der Website erscheinen als «Bestehender Artikel» mit Verweis auf die Website",
      },
      {
        version: "2.7.7",
        date: "2026-11-23",
        note: "Übersicht «Alle Kunden»: Der Visibility Index nimmt den neuesten Lauf mit vorhandenem Sistrix-Wert. Fällt ein einzelner Sistrix-Abruf aus, bleibt der letzte gültige Wert sichtbar und es erscheint kein Warndreieck; erst ab drei Tagen Rückstand wird das Datum des Werts als Hinweis genannt",
      },
      {
        version: "2.7.6",
        date: "2026-11-19",
        note: "Übersicht «Alle Kunden»: Top 3, Top 10 und Visibility Index der Performance-Tabelle zeigen bei Zeiträumen bis gestern den neuesten Stand (wie die Kacheln); bleibt die App über Mitternacht offen, rückt der Zeitraum im Stundentakt automatisch nach",
      },
      {
        version: "2.7.5",
        date: "2026-11-05",
        note: "Widget Brand/Non-Brand mit Positions-Buckets (Top 3, Top 10, 11–20, 21+) aus dem SEO-Dashboard entfernt",
      },
      {
        version: "2.7.4",
        date: "2026-11-05",
        note: "Diagramm «Keywords in Top 3 / Top 10» jetzt auch in der Kundenansicht",
      },
      {
        version: "2.7.3",
        date: "2026-11-05",
        note: "Diagramm «Keywords in Top 3 / Top 10» reicht immer bis gestern; Tage ohne Messung zeigen den letzten Stand",
      },
      {
        version: "2.7.2",
        date: "2026-11-05",
        note: "Nur Team: Diagramm «Keywords in Top 3 / Top 10» zeigt die Entwicklung je Messtag, gleiche Zählung wie die Kacheln",
      },
      {
        version: "2.7.1",
        date: "2026-11-01",
        note: "Content-Massnahmen: Keyword optional (aus GSC bzw. Title/H1), «Nicht im Index» liefert eine Diagnose (Status, noindex, Canonical, robots.txt, Sitemap, GSC-Prüfung, interne Links), gesperrte Artikel werden über DataForSEO gelesen, Modal-Texte ohne ß; Content-Sync schreibt die Zahlen jetzt zuerst für alle Kunden",
      },
      {
        version: "2.7.0",
        date: "2026-11-01",
        note: "Content-Massnahmen für Automationen: /api/admin/content-actions liefert die offenen Massnahmen je Kunde (Texte und Regeln wie im Massnahmen-Modal), /api/admin/content-actions/recommendation die KI-Empfehlung mit Top 5 Google Schweiz und internen Links (7 Tage Cache)",
      },
      {
        version: "2.6.3",
        date: "2026-10-20",
        note: "Conversion-Liste: Käufe ohne Wert werden ausgeblendet, sobald im Zeitraum echte Käufe mit Umsatz vorliegen (Doppelmeldungen von Buchungsmaschinen wie Mews)",
      },
      {
        version: "2.6.2",
        date: "2026-10-20",
        note: "Conversions: einzelne Buchungen ohne erkennbare Herkunft (GA4 «Unassigned») lassen sich je Kunde von Ezy One einem Kanal zuordnen — sie zählen dann in Kanal-Tabelle, «Generated» und Detailliste dort, markiert mit ¹ und Fussnote",
      },
      {
        version: "2.6.1",
        date: "2026-10-20",
        note: "Conversion-Log: Datum nicht mehr wählbar — jeder Eintrag zeigt automatisch Datum und Uhrzeit der Erfassung (auch im CSV-Export)",
      },
      {
        version: "2.6.0",
        date: "2026-10-15",
        note: "Neuer Tab «Conversion-Log» (je Kunde in der Tab-Auswahl zuschaltbar): telefonische Leads mit Datum, Firma, Telefonnummer, Person und Grund erfassen, inkl. «eingetragen von», Suche und CSV-Export. Kunden-Logins lassen sich unter Kundenzugriff auf «Nur Conversion-Log» beschränken — sie sehen dann ausschliesslich diese Seite",
      },
      {
        version: "2.5.0",
        date: "2026-10-15",
        note: "Nur Team-Ansicht: Kundenkontext für Agenten (Ziele, Zielgruppe, Wettbewerber, Tonalität, Notizen), Keyword-Cluster nach Suchabsicht (Kannibalisierung/Lücken), Berichte aus Vorlagen mit Freigabe-Link, Local SEO auf Abruf (Maps-Raster + Konkurrenz-Bewertungen) — Kundenportal unverändert",
      },
      {
        version: "2.4.18",
        date: "2026-10-15",
        note: "Team-Ansicht Rankings: Money-Pin 📌 entfernt (ohne Funktion) — Merkliste ★ bleibt",
      },
      {
        version: "2.4.17",
        date: "2026-10-15",
        note: "Nur Team-Ansicht: Striking Distance (Quick Wins Pos. 5–20 mit Potenzial), Spalte «Mobil» (Vollcrawl Mo/Fr), Merkliste ★, Money-Pin 📌 und «+ Tracken» für Search-Console-Begriffe — Kundenportal unverändert",
      },
      {
        version: "2.4.16",
        date: "2026-10-15",
        note: "Agentur-Übersicht (Kacheln und Tabelle): Top 3 / Top 10 zählen jetzt genau wie im Kunden-Dashboard (getrackte Keywords + Search-Console-Begriffe der Tabelle) — gleiche Zahlen überall",
      },
      {
        version: "2.4.15",
        date: "2026-10-08",
        note: "Rankings: Kacheln Top 3 / Top 10 / Verbessert / Verschlechtert zählen jetzt genau die Zeilen und die Positionsspalte der Tabelle (vorher nur exakte Crawl-Treffer — deshalb z. B. 28 statt 46)",
      },
      {
        version: "2.4.14",
        date: "2026-10-07",
        note: "Conversions › Kanäle: bei EzyPerformance-Kunden kommen Conversions und Conversion-Wert für «Paid Search» und «Cross-network» aus Google Ads (wie EzyPerformance) statt aus GA4 — markiert mit «Google Ads» und †",
      },
      {
        version: "2.4.13",
        date: "2026-10-05",
        note: "Zeitraum-Vergleich (vorher-Werte) wieder aktiv: GA4 lehnt «dateRange» als Dimension neu ab (HTTP 400) — Vergleichsabfrage angepasst, betraf Organic/Switzerland Traffic und die Vergleiche in Übersicht und Conversions bei allen Kunden",
      },
      {
        version: "2.4.12",
        date: "2026-10-05",
        note: "Organic Traffic / Switzerland Traffic: «vorher» passt jetzt immer zum gewählten Zeitraum (gleich lange Vorperiode bzw. gewählter Vergleich, live aus GA4) — vorher konnte ein 28-Tage-Snapshot einspringen (z.B. 1'503 statt 5 Tage) und Vergleichsdaten waren um einen Tag verschoben",
      },
      {
        version: "2.4.11",
        date: "2026-10-05",
        note: "Sichtbarkeit (organisch): Länderauswahl zeigt die organischen Besuche im gewählten Zeitraum (statt Summe über alle Monate) und ist danach sortiert",
      },
      {
        version: "2.4.10",
        date: "2026-10-05",
        note: "Sichtbarkeit (organisch): Länderauswahl oben rechts — alle Länder mit organischem Traffic (nach Besuchen sortiert), das gewählte Land erscheint als zweite Linie",
      },
      {
        version: "2.4.9",
        date: "2026-10-05",
        note: "Sichtbarkeit (organisch): Keywords-Linie entfernt, neu zusätzlich die organischen Besuche aus der Schweiz (GA4) als zweite Linie",
      },
      {
        version: "2.4.8",
        date: "2026-10-05",
        note: "Sichtbarkeit (organisch): Monatsverlauf wird jeden Monat ab dem 3. aktualisiert — vorher konnte der 27-Tage-Abstand den letzten vollen Monat (z.B. September) bis zu 4 Wochen zurückhalten",
      },
      {
        version: "2.4.7",
        date: "2026-10-02",
        note: "Conversions: Zählregeln bereinigt — form_start/form_aborted, Suche, Newsletter und Login zählen nicht mehr als Kontakt; «tel» nur als eigenes Wort (nicht «Hotels», «Bestellen»); technische Events (gtm.*, Mews distributor*/ga4_*, Mess-ID als Name) ausgefiltert; Anfragen wie booking_request, seminar_request und Offerten neu sichtbar; Ticket-«Kaufen»-Klicks keine Käufe mehr",
      },
      {
        version: "2.4.6",
        date: "2026-10-02",
        note: "Conversions: Käufe zählen als Buchungen (eindeutige Buchungsnummern) statt als Events — doppelt feuernde Kauf-Tags blähen die Zahl nicht mehr auf, auch rückwirkend; ohne Buchungsnummer bleibt die Event-Zahl",
      },
      {
        version: "2.4.5",
        date: "2026-10-02",
        note: "Conversions: rekonstruierte organische Buchungen stehen jetzt direkt in der Kanal-Tabelle (Zeile Organic Search, mit ≈ und Fussnote, anteilig auf den Zeitraum) statt in einer eigenen Karte",
      },
      {
        version: "2.4.4",
        date: "2026-10-02",
        note: "Conversions: neue Karte «Organische Buchungen vor dem Tracking-Fix (Schätzung)» zeigt nachträglich rekonstruierte organische Buchungen und Umsätze je Monat, getrennt von den Live-Kacheln (zuerst für Hotel des Horlogers)",
      },
      {
        version: "2.4.3",
        date: "2026-10-02",
        note: "Conversions: das Panel «Conversion-Kandidaten» ist eingeklappt und zeigt die Kandidaten erst nach Klick auf die Kopfzeile (Zähler offen/freigegeben bleiben sichtbar, Zustand wird gemerkt)",
      },
      {
        version: "2.4.2",
        date: "2026-10-01",
        note: "Conversions: die Kacheln Phone, Mail, Maps und Contact sowie «Lead Visits» in der Übersicht zählen jetzt nur organische Kontakte (Organic Search) statt aller Kanäle",
      },
      {
        version: "2.4.1",
        date: "2026-10-01",
        note: "Conversions: Funnel-Schritte wie «begin_checkout» oder «add_to_cart» zählen nicht mehr als Kauf und erscheinen nicht mehr in der Conversion-Liste; die Kachel «Generated» zeigt den organischen Umsatz statt des Umsatzes aller Kanäle",
      },
      {
        version: "2.4.0",
        date: "2026-09-30",
        note: "Visibility Index je Kunde im passenden Sistrix-Länderindex: für Websites aus der Romandie lässt sich z. B. der französische Index wählen (Einstellung im SEO-Dashboard, nur Admins) — Kachel und Performance-Tabelle zeigen das Land an und vergleichen nur Werte desselben Landes",
      },
      {
        version: "2.3.2",
        date: "2026-09-29",
        note: "Die Performance-Tabelle der Agentur-Übersicht ist nur noch für Mitarbeiter sichtbar — Kunden im Kundenportal sehen weiterhin die Kacheln",
      },
      {
        version: "2.3.1",
        date: "2026-09-29",
        note: "Performance-Tabelle: Veränderungen bei Top 3 und Top 10 werden nur noch angezeigt, wenn beide Messungen nach derselben Methode gezählt wurden — Vergleiche mit Läufen vor der Umstellung vom 14.09. sind als «Methode geändert» markiert statt als Scheinverlust",
      },
      {
        version: "2.3.0",
        date: "2026-09-29",
        note: "Agentur-Übersicht mit Performance-Tabelle wie in EzyPerformance: alle Kunden auf einen Blick mit organischem Traffic, Traffic aus der Schweiz samt Anteil, Top-3- und Top-10-Keywords sowie Sistrix-Visibility-Index — Zeitraum und Vergleich aus der Kopfzeile, sortier- und filterbar, mit Summenzeile und CSV-Export",
      },
      {
        version: "2.2.0",
        date: "2026-09-13",
        note: "Conversion-Scout kennt jetzt den Google Tag Manager: bestehende GA4-Event-Tags des Kunden (z. B. purchase, mail_click) erscheinen als Kandidaten «GTM-Event» und werden bei Freigabe direkt als Key Event markiert — ohne zusätzliches Basisevent; Kontakt-Kandidaten zeigen an, wenn sie via GTM schon gemessen werden",
      },
      {
        version: "2.1.0",
        date: "2026-09-11",
        note: "Rankings mit Maps-Kasten: Kunden mit hinterlegtem Standort werden aus ihrer Stadt gecrawlt (so wie ihr Google seht) und die Spalte «Maps» zeigt den Platz im Google-Maps-Kasten; Vollcrawl aller Keywords alle 5 Tage, internationale Messung alle 10 Tage. Visibility Index neu echt aus Sistrix, Domain Rating aus Ahrefs; Kacheln Organic Keywords sowie die Widgets Ranking-Verteilung, Verweisende Domains und Entwicklung entfernt",
      },
      {
        version: "2.0.0",
        date: "2026-09-09",
        note: "Rankings neu als Hybrid: die Position kommt täglich aus der Google Search Console (Ø der letzten 7 Tage, Schweiz, in der Tabelle mit «Ø» markiert), der Crawl misst Money-Keywords alle 5 Tage und alle Keywords einmal im Monat — dadurch alle Keywords mit Sichtbarkeit abgedeckt, nicht nur die getrackten",
      },
      {
        version: "1.9.0",
        date: "2026-09-09",
        note: "Backlinks & Autorität und der Site-Audit kommen wieder aus Ahrefs (Domain Rating, Backlink-Verlauf, Issue-Liste) — der Tab «Local Grid» wurde entfernt",
      },
      {
        version: "1.8.0",
        date: "2026-08-31",
        note: "Conversion-Scout zeigt alle CTAs der Website: interne CTA-Buttons/Zielseiten (Kontakt, Buchen, Offerte …) und externe CTA-Links erscheinen als Kandidaten — ihr entscheidet selbst, welche als Conversion freigegeben werden",
      },
      {
        version: "1.7.0",
        date: "2026-08-31",
        note: "Rankings vereinheitlicht: das separate Widget «Top Non-Brand-Suchanfragen» ist in der Rankings-Tabelle aufgegangen (alles an einem Ort) — neu mit Suchfeld zum schnellen Finden von Keywords",
      },
      {
        version: "1.6.1",
        date: "2026-08-31",
        note: "Auch die Tabelle «Top-Suchbegriffe (Search Console)» zeigt jetzt die Δ-7-Tage-Bewegung je Suchbegriff (sortierbar, grün/orange)",
      },
      {
        version: "1.6.0",
        date: "2026-08-31",
        note: "Non-Brand-Suchanfragen mit Entwicklung: Δ-7-Tage-Spalte im Widget «Top Non-Brand-Suchanfragen» und echte Δ 7T/Δ 28T für GSC-Queries in der Rankings-Tabelle (grün = verbessert, orange = verschlechtert)",
      },
      {
        version: "1.5.4",
        date: "2026-08-31",
        note: "KI-Conversions separiert: die Detailliste in EzyRank zeigt rein organische Conversions — KI-Conversions erscheinen nur noch im EzyAI-Conversions-Tab",
      },
      {
        version: "1.5.3",
        date: "2026-08-31",
        note: "Detailliste im Conversions-Tab schliesst Direktzugriffe jetzt auch im Snapshot-Fallback sicher aus",
      },
      {
        version: "1.5.2",
        date: "2026-08-31",
        note: "Detailliste im Conversions-Tab zeigt neben organischen auch KI-Conversions (ChatGPT/Perplexity/… — Referrals, keine bezahlten KI-Klicks)",
      },
      {
        version: "1.5.1",
        date: "2026-08-31",
        note: "Conversions-Tab: die detaillierte Einzel-Auflistung zeigt nur noch organische Conversions (Kanal «Organic Search»); die Event-Übersicht bleibt vollständig",
      },
      {
        version: "1.5.0",
        date: "2026-08-31",
        note: "Conversion-Kandidaten sind benennbar: der vergebene Name wird zum GA4-Eventnamen und ausgelöste Conversions erscheinen im Conversions-Tab unter diesem Namen",
      },
      {
        version: "1.4.1",
        date: "2026-08-27",
        note: "Conversion-Scout erkennt zusätzlich Hotel-Buchungsmaschinen (Mews, re:guest, Seekda u. a.) und Buchungs-Pfade als Cross-Domain-Ziel",
      },
      {
        version: "1.4.0",
        date: "2026-08-27",
        note: "Conversion-Scout erkennt jetzt auch Cross-Domain-Checkout-Ziele (z. B. RaiseNow/Stripe): der Klick zum externen Kauf/zur Spende wird als GA4 Key Event messbar; Hinweis-Schritte für den echten Betrag (nur organische Messung)",
      },
      {
        version: "1.3.0",
        date: "2026-08-26",
        note: "Conversion-Scout im Conversions-Tab: erkannte Kontakt- und Download-Ziele einzeln prüfen, mit Wert freigeben und als GA4 Key Event scharfschalten (nur organische Messung)",
      },
      { version: "1.2.0", date: "2026-08-13", note: "Kundenreihenfolge überall alphabetisch" },
      {
        version: "1.1.0",
        date: "2026-08-12",
        note: "Datumsfilter wirkt auf KPIs, geteilter Zeitraum + Cache",
      },
      {
        version: "1.0.0",
        date: "2026-08-10",
        note: "Ezy One Corporate Design + Waben-Hintergrund",
      },
    ],
  },
  // EzyAI (KI-Sichtbarkeit)
  geo: {
    version: "1.41.0",
    changelog: [
      {
        version: "1.41.0",
        date: "2026-12-29",
        note: "Google KI-Übersichten & KI-Modus: Die Zahlen kommen jetzt live aus der Search Console, mit Vergleich je Seite, Land und Gerät. Der CSV-Import entfällt und bleibt nur als Rückfall",
      },
      {
        version: "1.40.5",
        date: "2026-12-25",
        note: "Conversions: Die Kachel «Generated» lässt sich umschalten zwischen allen Buchungen, Buchungen mit Promocode und Buchungen ohne Promocode",
      },
      {
        version: "1.40.4",
        date: "2026-12-23",
        note: "Conversions: Die Liste der Conversions zeigt jede Buchung einzeln, mit Buchungsnummer und Promocode",
      },
      {
        version: "1.40.3",
        date: "2026-12-03",
        note: "Conversions-Karte: Der Hinweis «Letzte KI-Conversion …» bei Zeiträumen ohne KI-Conversion entfällt",
      },
      {
        version: "1.40.2",
        date: "2026-11-23",
        note: "ChatGPT Ads: Der automatische Sync schreibt die Daten jetzt gebündelt statt Zeile für Zeile. Vorher reichte das Kontingent eines Laufs nicht für alle Konten, und die letzten der Liste blieben tagelang ohne neue Zahlen. Reicht es einmal nicht, kommen die offenen Konten beim nächsten Lauf zuerst dran",
      },
      {
        version: "1.40.1",
        date: "2026-11-23",
        note: "ChatGPT Ads: Das Attributionsfenster der Conversions (30 Tage Klick, 1 Tag View) steht jetzt unter der Kampagnentabelle neben dem Sync-Zeitpunkt",
      },
      {
        version: "1.40.0",
        date: "2026-11-23",
        note: "ChatGPT Ads: Plattform-Targeting mit getrennten Browsern (Desktop, iOS, Android) neben «Web gesamt» und den Apps — im Kampagnen-Assistenten, im Targeting-Editor und in der Aufteilung nach Plattform; Conversions werden überall mit demselben Attributionsfenster abgerufen (30 Tage Klick, 1 Tag View); neues «Protokoll von OpenAI» im Änderungsverlauf zeigt auch Änderungen, die direkt im OpenAI Ads Manager gemacht wurden",
      },
      {
        version: "1.39.2",
        date: "2026-11-19",
        note: "Übersicht «Alle Kunden»: Besucher und Conversions der Kunden-Kacheln werden jede Stunde aus GA4 neu geschrieben (vorher nur mit dem Messlauf, etwa alle 6 Tage) — die offene Seite lädt stündlich still nach, das Badge zeigt den Stand der Zahlen",
      },
      {
        version: "1.39.1",
        date: "2026-11-05",
        note: "Mit der Option «ChatGPT Ads in Organic mitzählen» zeigt auch die Kanal-Tabelle auf der Conversion-Seite (EzyRank) die ChatGPT-Ads-Besucher unter «AI Assistant» statt unter «Paid …» — Summe aller Kanäle bleibt gleich",
      },
      {
        version: "1.39.0",
        date: "2026-11-05",
        note: "Kunden-Option «ChatGPT Ads in Organic mitzählen» (zuerst Morosani): bezahlte ChatGPT-Klicks zählen auf Wunsch in KI-Besuchern, Conversions, Traffic und Performance-Tabelle mit — wie bei Searchable; andere bezahlte Quellen bleiben draussen",
      },
      {
        version: "1.38.0",
        date: "2026-11-02",
        note: "Organic-Conversions: Klicks auf eine externe Buchungsmaschine (z.B. Mews) zählen jetzt als KI-Conversion — auch rückwirkend, ohne Eingriff auf der Website (GA4-Erweiterte-Messung «ausgehende Klicks»); mit Datum, Uhrzeit, Ort und Seite in der Detailliste",
      },
      {
        version: "1.37.0",
        date: "2026-10-26",
        note: "Traffic › Google KI mit Historie: jeder CSV-Upload speichert die Tageswerte (bis 16 Monate) und führt sie mit früheren Uploads zusammen — Impressionen, Verlauf und Datumstabelle folgen danach frei dem Zeitraum und Vergleich oben im Portal; Seiten/Länder/Geräte stammen aus dem passendsten Export",
      },
      {
        version: "1.36.1",
        date: "2026-10-26",
        note: "«Google KI» ist kein eigener Tab mehr: der Search-Console-Bericht «Generative KI» steht jetzt im Traffic-Tab unter den KI-Besuchern",
      },
      {
        version: "1.36.0",
        date: "2026-10-26",
        note: "Insights › neuer Tab «Google KI»: Search-Console-Bericht «Generative KI» (KI-Übersichten + KI-Modus) mit Impressionen je Seite, Land, Gerät und Tag inkl. Vorperiode. Google bietet ihn nicht per API an — Export als CSV/ZIP hochladen; sobald die API ihn liefert, kommen die Daten automatisch",
      },
      {
        version: "1.35.0",
        date: "2026-10-15",
        note: "Ads › Kampagnen: Drill-down wie im Ads Manager (Klick auf eine Kampagne zeigt nur ihre Anzeigengruppen, Klick auf eine Gruppe nur ihre Anzeigen, Filter-Hinweis mit ×), Anzeigengruppe duplizieren kopiert die Anzeigen mit, Kontexthinweise unter «Anzeigengruppe bearbeiten» editierbar, Name auf-/absteigend sortierbar",
      },
      {
        version: "1.34.0",
        date: "2026-10-15",
        note: "Nur Team-Ansicht: KI-Share-of-Voice & zitierte Quellen auf Abruf (Google AI Overview CH bzw. ChatGPT — Erwähnungsanteil gegenüber Wettbewerbern, meistzitierte Domains/Seiten, Kosten je Messung). EzyPilot antwortet nach klaren Regeln: direkte Antwort zuerst, Tabellen für Daten, keine erfundenen Zahlen, Rückfrage vor grossen kostenpflichtigen Abfragen — Kundenansicht unverändert",
      },
      {
        version: "1.33.0",
        date: "2026-10-12",
        note: "Ads › Conversions im Aufbau des OpenAI Ads Managers: Kennzahlen (Ereignisse, Nutzung des Conversion-Ziels, Warnungen) und Tabs Datenquelle, Conversion-Ereignisse (Basisereignis, Pixel, verwendet von, Attribution), Ereignisstream (live von OpenAI) und Diagnose",
      },
      {
        version: "1.32.0",
        date: "2026-10-12",
        note: "EzyAI-Ansicht je Kunde: neuer Dienst «EzyAI Organic für Kundenlogins» im Admin Center. Zusammen mit «ChatGPT Ads für Kundenlogins» lässt sich pro Kunde festlegen, ob der Kunde nur Organic, nur Ads oder beides sieht",
      },
      {
        version: "1.31.1",
        date: "2026-10-07",
        note: "Conversions-Karte: Hat der gewählte Zeitraum keine KI-Conversion, steht dort, wann die letzte war («Letzte KI-Conversion: 22.08.2026 · Kontaktformular (ChatGPT)») und wie viele es in 12 Monaten gab",
      },
      {
        version: "1.31.0",
        date: "2026-10-06",
        note: "Conversions: GA4-Key-Events lassen sich im Hub ausschliessen (Admin Center → Kunde → Conversions, Häkchen «Zählt als Conversion» entfernen) — z. B. aus Universal Analytics übernommene Engagement-Ziele wie «4 Seiten besucht», die KI-Conversions künstlich erhöhen",
      },
      {
        version: "1.30.6",
        date: "2026-10-02",
        note: "Conversions: Zählregeln bereinigt (Formular-Rauschen, Suche, Newsletter, technische Events raus; Anfragen wie booking_request sichtbar)",
      },
      {
        version: "1.30.5",
        date: "2026-10-02",
        note: "Conversions: Käufe zählen als Buchungen (Buchungsnummern) statt als Events, auch in der Kanal-Tabelle",
      },
      {
        version: "1.30.4",
        date: "2026-10-02",
        note: "Conversions: rekonstruierte organische Buchungen in der Kanal-Tabelle (Organic Search, mit ≈ und Fussnote) statt eigener Karte",
      },
      {
        version: "1.30.3",
        date: "2026-10-02",
        note: "Conversions: Karte mit nachträglich rekonstruierten organischen Buchungen je Monat (Schätzung, getrennt von den Live-Kacheln)",
      },
      {
        version: "1.30.2",
        date: "2026-10-02",
        note: "ChatGPT Ads werden jetzt stündlich automatisch mit dem OpenAI Ads Manager abgeglichen (vorher alle 12 Stunden)",
      },
      {
        version: "1.30.1",
        date: "2026-10-02",
        note: "Zwischenspeicher der Zeitraum-Daten einmalig erneuert, damit nirgends mehr alte Organic-Zahlen inkl. ChatGPT-Ads-Klicks angezeigt werden",
      },
      {
        version: "1.30.0",
        date: "2026-10-02",
        note: "Organic zählt bezahlte KI-Klicks nicht mehr mit: Besucher aus ChatGPT Ads (GA4 chatgpt / cpc, Kanal «Paid …») fallen aus KI-Besuchern, Conversions, Conversion-Detail, Performance-Tabelle, LLM-Analytics und Traffic-KI-Anteil heraus — sie erscheinen im Ads-Report",
      },
      {
        version: "1.29.2",
        date: "2026-10-02",
        note: "ChatGPT Ads in der Kundenansicht (Kundenlogins): Bereiche «Conversions» und «Event-Log» ausgeblendet — Kunden sehen Dashboard, Kampagnen und Report",
      },
      {
        version: "1.29.1",
        date: "2026-10-01",
        note: "Kampagne duplizieren: Ziel, Gebotstyp, Budget, Standorte und Zeitplan werden auch übernommen, wenn sie nur in den Hub-Spalten stehen (Demo-Konten, ältere Syncs)",
      },
      {
        version: "1.29.0",
        date: "2026-10-01",
        note: "ChatGPT Ads: Kampagnen 1:1 duplizieren wie im OpenAI Ads Manager — Kampagne mit allen Einstellungen, auf Wunsch inkl. aller Anzeigengruppen (mit Kontexthinweisen) und Anzeigen (mit Bildern); die Kopie wird pausiert angelegt",
      },
      {
        version: "1.28.3",
        date: "2026-10-01",
        note: "Conversions: die Kacheln Phone, Mail, Maps und Contact zählen jetzt nur Kontakte aus Organic Search und KI-Assistenten statt aller Kanäle",
      },
      {
        version: "1.28.2",
        date: "2026-10-01",
        note: "Conversions: Funnel-Schritte wie «begin_checkout» zählen nicht mehr als Kauf; die Kachel «Generated» zeigt den Umsatz aus Organic Search und KI-Assistenten statt aller Kanäle",
      },
      {
        version: "1.28.1",
        date: "2026-09-29",
        note: "Ads-Performance-Tabelle: Demo-Konten (Testdaten) zählen nicht mehr in die Summenzeile",
      },
      {
        version: "1.28.0",
        date: "2026-09-29",
        note: "Agentur-Übersicht: Performance-Tabelle wie in EzyRank/EzyPerformance — Organic (KI-Besucher, KI-Conversions, Conv.-Rate, Score, Erwähnungen, Zitate) und Ads (Kosten, Impressionen, Klicks, CTR, Ø CPC, Ø CPM, Conversions, Kosten/Conv., GA4-Sessions/-Conversions) je Kunde mit Vergleichszeitraum, Suche, Filtern, Summenzeile und CSV-Export; Umschalter Kacheln/Tabelle",
      },
      {
        version: "1.27.0",
        date: "2026-09-25",
        note: "ChatGPT Ads: Anzeigen zeigen jetzt ihr echtes Bild (offizielle OpenAI-Vorschau statt Platzhalter); Klick öffnet die Anzeigen-Vorschau als Pop-up. Report-Tab: Kontexthinweise je Kampagne und Anzeigengruppe",
      },
      {
        version: "1.26.1",
        date: "2026-09-25",
        note: "Ads-Report: unter jedem Land zusätzlich die Regionen aus GA4 (Kantone/Bundesländer) mit Sessions, Nutzern und Conversions — je Kampagne und in «Regionen gesamt»",
      },
      {
        version: "1.26.0",
        date: "2026-09-25",
        note: "Neuer Tab «Report» im Ads-Modus: ChatGPT Ads (Impressionen, Klicks, CTR, Ø CPC, Ø CPM, Spend, Conversions) und GA4 (Sessions, Nutzer, Conversions aus Quelle ChatGPT / CPC) kombiniert je Kampagne — aufklappbar nach Region — plus Regionen gesamt",
      },
      {
        version: "1.25.4",
        date: "2026-09-25",
        note: "Standardzeitraum je Kunde: EzyAI öffnet einen Kunden mit hinterlegtem Standard (z. B. Gasser AG: 90 Tage) immer in diesem Zeitraum; eine andere Auswahl im Kopf gilt bis zum nächsten Öffnen",
      },
      {
        version: "1.25.3",
        date: "2026-09-23",
        note: "Conversion-Detail kompakter: Spalte «Land» statt Ort mit Stadt, Spalte «Seite» entfernt",
      },
      {
        version: "1.25.2",
        date: "2026-09-23",
        note: "Conversions-Karte: Anzeigenamen und Arten erscheinen sofort, auch wenn das Gerät noch einen älteren Zwischenstand gespeichert hatte",
      },
      {
        version: "1.25.1",
        date: "2026-09-23",
        note: "Conversions-Karte zeigt die Conversions nach Art (alle eingerichteten Arten, auch mit 0 — z. B. «Suchformular 8 · Download 0»)",
      },
      {
        version: "1.25.0",
        date: "2026-09-23",
        note: "Anzeigename je Conversion: Im Admin Center (Kunde → Conversions) lässt sich jedes GA4-Ereignis benennen (z. B. «Suchformular» statt form_submit); EzyAI zeigt diesen Namen im Conversion-Detail, der GA4-Name bleibt als Tooltip",
      },
      {
        version: "1.24.2",
        date: "2026-09-23",
        note: "Conversion-Detail je KI-Engine listet jede Conversion einzeln: Zeitpunkt auf die Minute und die Seite, auf der sie ausgelöst wurde; Stadt, wo GA4 sie freigibt. Unterdrückt GA4 die feinen Zeilen (Datenschwelle), fällt die Ansicht auf Tagesgruppen mit «×n» zurück",
      },
      {
        version: "1.24.0",
        date: "2026-09-23",
        note: "Conversions rückwirkend: Im Admin Center (Kunde → Conversions) lässt sich je GA4-Ereignis «Zählt als Conversion» setzen. EzyAI zählt dieses Ereignis dann mit seiner Ereignis-Anzahl statt als Key-Event — dadurch erscheinen z. B. Formular-Sendungen aus KI-Quellen auch für Zeiträume vor der Key-Event-Markierung in GA4. Dazu neu: GA4-Key-Events lassen sich direkt aus dem Hub markieren",
      },
      {
        version: "1.23.0",
        date: "2026-09-23",
        note: "Datumsfilter wirkt jetzt im Conversions-Tab der Insights: Besucher und Conversions je KI-Engine werden für den gewählten Zeitraum live aus GA4 geladen (vorher immer der nächtliche 30-Tage-Schnappschuss); der Zeitraum steht in der Kopfzeile der Karte, der Schnappschuss bleibt Rückfall",
      },
      {
        version: "1.22.0",
        date: "2026-09-22",
        note: "Kundenlogins mit ChatGPT-Ads-Konto sehen in EzyAI jetzt den Organic/Ads-Schalter und den Ads-Modus schreibgeschützt (Dashboard, Kampagnen, Conversions, Event-Log). Im Admin Center gibt es dafür den Dienst «ChatGPT Ads für Kundenlogins», standardmässig an, je Kunde abschaltbar",
      },
      {
        version: "1.21.2",
        date: "2026-09-22",
        note: "EzyAI Kundenansicht: die Kopfzeilen-Aktionen «LLM-Überblick», Benachrichtigungen und der EzyPilot-Knopf sind ausgeblendet; auf der Agentur-Übersicht bleiben sie",
      },
      {
        version: "1.21.1",
        date: "2026-09-22",
        note: "EzyAI: der Bereich «Ezy Tools» ist in der Kundenansicht deaktiviert — Eintrag in der Seitenleiste und in der mobilen Leiste ausgeblendet; eine gespeicherte Tools-Ansicht fällt auf das Dashboard zurück",
      },
      {
        version: "1.21.0",
        date: "2026-09-22",
        note: "Agentur-Übersicht neu verteilt: die Organic-Kacheln zeigen jetzt Besucher und Conversions (KI-Verweise, exakt wie die Kopfzeile des Traffic-Tabs), die Ads-Kacheln zeigen Werbebudget, Impressionen und Klicks im Layout der EzyPerformance-Übersicht",
      },
      {
        version: "1.20.4",
        date: "2026-09-22",
        note: "Ads-Agenturübersicht: je Kachel nur noch Besucher und Conversions — Ausgaben und Impressionen stehen im Tooltip",
      },
      {
        version: "1.20.3",
        date: "2026-09-22",
        note: "Ads-Agenturübersicht: der Ausgabenbetrag brach in der Kachel um und machte die Kacheln ungleich hoch — jetzt ohne Rappen, die Währung steht im Label",
      },
      {
        version: "1.20.2",
        date: "2026-09-22",
        note: "Ads-Agenturübersicht sieht jetzt genau wie die Organic-Übersicht aus: gleicher Titel «Agentur-Übersicht», gleiche Bühnenbreite (die breite Ansicht gilt nur noch für die Kampagnen-Tabellen eines Kunden), gleiche Kachelbreite und drei Kennzahlen in einer Reihe (Ausgaben, Klicks, Conversions). Impressionen und der Kampagnenstand stehen im Tooltip der Kachel, die Fusszeile erscheint nur noch bei einem Sync-Fehler",
      },
      {
        version: "1.20.1",
        date: "2026-09-22",
        note: "Ads-Agenturübersicht: jede Kachel trägt jetzt wie im Organic-Modus das Datum oben rechts — hier der letzte Sync, damit eine veraltete Kachel als solche erkennbar ist",
      },
      {
        version: "1.20.0",
        date: "2026-09-22",
        note: "Agentur-Übersicht jetzt auch im Ads-Modus: «Alle Kunden» zeigt eine Kachel je aktivem ChatGPT-Ads-Konto mit Ausgaben, Impressionen, Klicks und Conversions der letzten 30 Tage, Demo-Kennzeichnung, Anzahl laufender Kampagnen und Sync-Fehler im Klartext — vorher stand dort nur der Hinweis, einen Kunden zu wählen",
      },
      {
        version: "1.19.0",
        date: "2026-09-15",
        note: "Fünf Korrekturen nach dem Abgleich mit OpenAIs eigenen Vorgaben: die Herkunfts-Adresse eingelieferter Conversions wird jetzt auf Ursprung und Pfad gekürzt und auf http(s) begrenzt (vorher wanderten Abfrageparameter mit personenbezogenen Daten ungefiltert an OpenAI), eigene Conversion-Events lassen sich nicht mehr als Kampagnenziel setzen, mehr als ein Ziel je Kampagne wird angemerkt, Kampagne/Anzeigengruppe/Anzeige werden mit einem inhaltsabgeleiteten Wiederholungsschlüssel angelegt (schützt vor Doppelanlage nach Zeitüberschreitung), und die Bildprüfung folgt der Vorgabe mit mindestens 256 Pixel und bis 10 MB statt der vorher zu strengen 640 Pixel und 6 MB",
      },
      {
        version: "1.18.0",
        date: "2026-09-15",
        note: "Website-Snippet korrigiert und kopierfertig: OpenAI verlangt bei jedem Messaufruf das Pflichtfeld type (Seitenaufruf contents, Lead customer_action) — das fehlte bisher. Der Lead zählt neu erst, wenn das Formular wirklich erfolgreich war (Contact Form 7, WPForms, Elementor, Gravity, Ninja werden automatisch erkannt) statt schon beim Klick auf Senden; Suchformulare bleiben aussen vor, und event_id samt oppref liegen bereits beim Laden im Formular, damit die Entdopplung mit dem Server-Event sicher greift",
      },
      {
        version: "1.17.0",
        date: "2026-09-15",
        note: "Neuer «Technik-Check der Website» unter Ads → Einstellungen: prüft die Kundendomain gegen die OpenAI-Anforderungen für den Measurement-Pixel (HTTPS, SDK im <head>, Pixel-ID Soll/Ist, page_viewed, Conversion-Events, event_id-Deduplizierung, CSP-Freigaben, Cookie-Banner, Tag-Manager, Debug-Flag) — mit Klartext-Hinweis je Punkt und einem Live-Check, der die bei OpenAI eingegangenen Events abruft",
      },
      {
        version: "1.16.1",
        date: "2026-09-15",
        note: "Kampagnen: die Menüs am rechten Rand (Erstellen, Status, Exportieren, Tabellenaktionen) öffnen jetzt rechtsbündig — vorher liefen die Einträge aus dem Bild",
      },
      {
        version: "1.16.0",
        date: "2026-09-15",
        note: "Neuer Ads-Bereich «Einstellungen»: Werbekonto verbinden und verwalten (Status, Sync, Review, Not-Aus, anderen API-Key hinterlegen), Pixel anlegen, Server-Key erzeugen, Conversion-Events definieren und der Ingest-Token — alles an einem Ort statt verstreut unter Zielgruppen und Conversions",
      },
      {
        version: "1.15.2",
        date: "2026-09-15",
        note: "Ads-Modus nutzt die volle Bildschirmbreite — Dashboard und Kampagnen-Tabellen sind nicht mehr auf 1180 Pixel eingeschnuert",
      },
      {
        version: "1.15.1",
        date: "2026-09-15",
        note: "Kampagnen-Ansicht luftiger (Spalten Aktionen und CPM neu ausgeblendet, im Dialog «Spalten anpassen» zuschaltbar): «Trends bei Kennzahlen» rutscht auf schmalen Bildschirmen unter die Tabelle (statt sie zusammenzuquetschen), kompaktere Zeilen und Spalten, kein doppelter Titel mehr — stattdessen steht das Werbekonto oben — und die Konto-Leiste sitzt in der Fusszeile",
      },
      {
        version: "1.15.0",
        date: "2026-09-15",
        note: "Kampagnen-Bereich wie im OpenAI Ads Manager: Ebenen-Tabs Kampagnen/Anzeigengruppen/Anzeigen mit denselben Spalten (inkl. CTC 30 T., Durchschn. CPC/CPM, Budget, Start/Ende, Kontexthinweise, Gebotsstrategie), Aktiv-Schalter, Sortierung, Filter, «Spalten anpassen», Tabellenaktionen, Zeilen-Menü (Insights, Änderungsverlauf, Bearbeiten, Duplizieren, Archivieren), Mehrfachauswahl mit Status/Export, Panel «Trends bei Kennzahlen», Summenzeile und Anzeigen-Dialog mit Vorschau und Landingpage-Parametern",
      },
      {
        version: "1.14.0",
        date: "2026-09-15",
        note: "ChatGPT-Ads-Dashboard wie im OpenAI Ads Manager: Leistungstrend mit Ausgaben, Impressionen, Klicks und CPC (Δ zur Vorperiode), Segmentierung nach Land/Gerät/Plattform, Kampagnen-Filter, Zeitraum 7T/14T/30T/Benutzerdefiniert und überlagertem Linienchart; Sync holt 31 Tage. Pixel-Konfiguration ist in den Bereich Conversions gezogen",
      },
      {
        version: "1.13.1",
        date: "2026-09-14",
        note: "Insights: Filterleiste (Stand-Datum, Themen- und Branded-Filter) ausgeblendet — sie gehörte zu den nicht mehr sichtbaren Analyse-Tabs",
      },
      {
        version: "1.13.0",
        date: "2026-09-14",
        note: "Traffic ist kein eigener Bereich mehr, sondern ein Tab «Traffic» neben Conversions im Insights-Dashboard (Vergleichsperiode direkt im Tab)",
      },
      {
        version: "1.12.1",
        date: "2026-09-14",
        note: "Ausgeblendet: die Matrix «SEO × KI-Sichtbarkeit» im Traffic-Bereich sowie die Karte «KI-Crawler auf der Website» samt Ingest-Token unter Insights",
      },
      {
        version: "1.12.0",
        date: "2026-09-14",
        note: "EzyAI fokussiert: die Bereiche LLM Analytics, Your Prompts, Content und Chancen sowie die Insights-Tabs Sichtbarkeit, Erwähnungen, Marke, Quellen und Themen sind ausgeblendet — sichtbar bleiben Insights (Conversions), Traffic, Site Health, Issues und der ChatGPT-Ads-Modus",
      },
      {
        version: "1.11.0",
        date: "2026-09-13",
        note: "ChatGPT Ads komplett aus EzyHub steuerbar: Kampagnen-Wizard (Kampagne, Anzeigengruppe und Anzeige mit Bild in einem Zug, Duplizieren), Anzeigengruppen und Anzeigen anlegen/bearbeiten/pausieren/archivieren, Kampagnen-Details (Laufzeitbudget, Start/Ende), Regionen ausschliessen, Aufschlüsselung nach Land/Gerät/Plattform, Konto-Review-Status und Not-Aus, Konto-Auswahl beim Verbinden, Zielgruppen ergänzen/entfernen — nur Konto/Zahlung, Pixel-Häkchen und Review-Einsprüche bleiben im Ads Manager",
      },
      {
        version: "1.10.1",
        date: "2026-09-13",
        note: "Kampagnen: Spend/Klicks/Conversions des echten OpenAI-Kontos werden jetzt geladen — der Insights-Abruf nutzte ein falsches Zeitraum-Format und fragte keine Metriken an (still 0); Sync-Fehler beim Reporting werden neu in der Konto-Karte angezeigt",
      },
      {
        version: "1.10.0",
        date: "2026-09-13",
        note: "ChatGPT Ads (Advertiser API v2.3): Conversions-Setup direkt in EzyHub — Pixel anlegen, Server-Key sicher erzeugen, Conversion-Events definieren und Kampagnen zuweisen; «Live-Events (OpenAI)» zeigt, ob Pixel-/Server-Events bei OpenAI wirklich ankommen (auch bei GTM-Einbau); Kampagnen mit Conversions, CPA und ROAS/Umsatz; Anzeigen je Kampagne mit Review-Status und Vorschau",
      },
      {
        version: "1.9.1",
        date: "2026-09-01",
        note: "Geo-Targeting: Ländernamen aus dem echten OpenAI-Konto werden direkt übernommen (statt nur der ID)",
      },
      {
        version: "1.9.0",
        date: "2026-09-01",
        note: "ChatGPT Ads ausgebaut (neue Advertiser-API-Funktionen): Geo-Targeting je Kampagne (Länder/Kantone/Regionen mit Suche), Bulk-Aktionen (mehrere Kampagnen auf einmal pausieren/aktivieren) und neuer Bereich «Zielgruppen» — Kundenlisten datenschutzkonform (im Browser gehasht) hochladen und Kampagnen zuweisen (ein-/ausschliessen)",
      },
      {
        version: "1.8.5",
        date: "2026-09-01",
        note: "Website-Snippet: Button «Installation prüfen» — EzyHub ruft die Kunden-Website ab und bestätigt SDK, Pixel-ID, Seitenaufruf-Messung und Formular-Hook; damit lässt sich die Pixel-Verifikation im OpenAI Ads Manager abhaken",
      },
      {
        version: "1.8.4",
        date: "2026-09-01",
        note: "Ads-Modus, Conversions: fertiges Website-Snippet (offizielles OpenAI-Pixel) je Kunde zum Kopieren — misst Seitenaufrufe und Formular-Leads, übernimmt die Klick-Attribution (oppref) automatisch und gibt event_id/oppref als Formular-Felder fürs Server-Tracking mit",
      },
      {
        version: "1.8.3",
        date: "2026-09-01",
        note: "Kampagnen: der «Verbinden»-Button war durch einen Farbfehler unsichtbar (weiss auf weiss) — jetzt sichtbar; Enter im Key-Feld verbindet ebenfalls, Fehler beim Verbinden werden deutlich rot angezeigt",
      },
      {
        version: "1.8.2",
        date: "2026-09-01",
        note: "Conversions wieder wie gewohnt: der Tab im Insights-Bereich (Besucher je KI-Engine, aufklappbare Einzel-Conversions, Regionen-Karte) ist zurück — er war verschwunden, weil die Daten am Mess-Report hingen; der separate Bereich im EzyRank-Stil ist wieder entfernt",
      },
      {
        version: "1.8.1",
        date: "2026-09-01",
        note: "Bereich «Conversions» in der EzyAI-Navigation: organische und KI-Conversions (ChatGPT/Perplexity/… Referrals) an einem Ort — schliesst die Lücke aus der KI-Separierung vom 31.08.",
      },
      {
        version: "1.8.0",
        date: "2026-08-31",
        note: "ChatGPT-Ads-Kampagnen-Management: Konto verbinden, Kampagnen pausieren/aktivieren, Tagesbudget ändern, Performance (Spend/Klicks/CTR) — inkl. Demo-Modus bis zur CH-Freischaltung",
      },
      {
        version: "1.7.1",
        date: "2026-08-28",
        note: "Citations zählen wieder korrekt (Google verpackt Quellen neu als Weiterleitungs-Links); Kachel «Referenzierte Seiten» entfernt, Erwähnungen und Citations laufen breiter",
      },
      {
        version: "1.7.0",
        date: "2026-08-26",
        note: "ChatGPT Ads: Organic/Ads-Schalter in der Seitenleiste, Conversion-Tracking über die OpenAI Conversions API (Dashboard, Conversions, Event-Log)",
      },
      {
        version: "1.6.3",
        date: "2026-08-25",
        note: "Verlauf im Prompt-Detail entfernt, Marken-Prompts stehen in Liste und Anfragen-Matrix immer am Ende",
      },
      {
        version: "1.6.2",
        date: "2026-08-24",
        note: "Antworten-Filter vereinfacht (Erfolgreichste Prompts inkl. Marken-Prompts als Standard, nur noch 2 Filter), Google-KI-Messung wieder im 2-Tage-Takt",
      },
      {
        version: "1.6.1",
        date: "2026-08-24",
        note: "Echte KI-Suche in die Anfragen-Matrix integriert (Marken + Folgefragen im Antwort-Dialog), separate Karte entfernt",
      },
      {
        version: "1.6.0",
        date: "2026-08-23",
        note: "Bereich KI-Konkurrenz entfernt, Kopfzeile kompakter (Zeitraum als Dropdown)",
      },
      {
        version: "1.5.0",
        date: "2026-08-21",
        note: "Chancen: Team-Verantwortliche, Fällig-Filter + Benachrichtigung, robuste Fingerprints, Fehler je Quelle sichtbar",
      },
      {
        version: "1.4.0",
        date: "2026-08-18",
        note: "Chancen-Workflow (Status/Verantwortliche/Wiedervorlage), Your Prompts als Bereich, eigene Zeiträume + Vergleich, Brief-Detailansicht",
      },
      {
        version: "1.3.0",
        date: "2026-08-13",
        note: "Kundenreihenfolge alphabetisch, Layout wie EzyRank",
      },
      {
        version: "1.2.0",
        date: "2026-08-13",
        note: "aivis: Prompt-Verlauf, Sentiment, Chancen-Queue",
      },
      {
        version: "1.1.0",
        date: "2026-08-11",
        note: "Datumsfilter in den Header, geteilter Zeitraum",
      },
      {
        version: "1.0.0",
        date: "2026-08-10",
        note: "Ezy One Corporate Design + Waben-Hintergrund",
      },
    ],
  },
  // EzyPerformance (Ads)
  ads: {
    version: "1.5.1",
    changelog: [
      {
        version: "1.5.1",
        date: "2026-11-19",
        note: "Übersicht «Alle Kunden»: Werbebudget, ROAS und Umsatz der Kunden-Kacheln kommen jetzt aus demselben stündlich aktualisierten Stand wie die Performance-Tabelle und gelten für den Zeitraum der Kopfzeile (vorher: gespeicherter Stand alle 4 Stunden, je nach Lauf über 7, 14, 30 oder 90 Tage)",
      },
      {
        version: "1.5.0",
        date: "2026-10-06",
        note: "Neues Ads-Dashboard (löst das Data-Studio-Dashboard ab): Tabs Übersicht, Massnahmen, Kampagnen, Autopilot und Freigaben; Übersicht mit Umsatz/ROAS/Budget, «Das Wichtigste auf einen Blick», 8 Kennzahlen mit Veränderung, Top-Kampagnen, Conversions nach Art (Hauptziel/Soft), Karte «Woher kommen die Buchungen?» (Welt/Europa/Schweiz mit Kantonen) und Top-Städte, «Wer bucht?» (Alter, Geschlecht, Gerät), Suchbegriffe mit Marken-Kennzeichnung und Glossar; Kampagnen-Tab mit Impressionsanteil oben/ganz oben, Kampagnen- und PMax-Asset-Gruppen-Tabelle sowie Tagesverlauf. «Aktualisieren» funktioniert wieder (lud bisher nie neu), Daten passen sich automatisch dem gewählten Zeitraum an",
      },
      {
        version: "1.4.2",
        date: "2026-09-29",
        note: "Die Performance-Tabelle der Agentur-Übersicht ist nur noch für Mitarbeiter sichtbar — Kunden im Kundenportal sehen weiterhin die Kacheln",
      },
      { version: "1.4.1", date: "2026-09-29", note: "Paket «Performance» heisst jetzt «Premium»" },
      {
        version: "1.4.0",
        date: "2026-09-28",
        note: "Paket-Tags je Kunde (Starter, Medium, Performance): Owner/Admin wählen das Paket per Klick in der Performance-Tabelle oder im Ads-Dashboard des Kunden; das Tag erscheint auf den Kacheln, in der Tabelle (mit Paket-Filter samt Anzahl) und im CSV-Export",
      },
      {
        version: "1.3.0",
        date: "2026-09-25",
        note: "Agentur-Übersicht mit Umschalter «Kacheln / Performance-Tabelle»: alle Konten in einer sortierbaren Tabelle (Kosten, Impressionen, Klicks, CTR, Ø CPC, Umsatz, ROAS) mit Veränderung zum Vergleichszeitraum, Conversions getrennt in Buchungen und Allgemein plus Kosten je Buchung, Suche, Filter, Summenzeile und CSV-Export; Zeitraum und Vergleich kommen aus der Kopfzeile",
      },
      { version: "1.2.0", date: "2026-08-13", note: "Kundenreihenfolge alphabetisch" },
      { version: "1.1.0", date: "2026-08-11", note: "Datumsfilter + Widget-Deckkraft korrigiert" },
      {
        version: "1.0.0",
        date: "2026-08-10",
        note: "Ezy One Corporate Design + Waben-Hintergrund",
      },
    ],
  },
  // EzyAI – Analyse (Lead-Pre-Check, intern)
  analyse: {
    version: "1.4.0",
    changelog: [
      {
        version: "1.4.0",
        date: "2026-08-18",
        note: "Läuft im Hintergrund weiter (Server-Worker), Lead→Kunde-Übernahme, Methodik & Datenquellen",
      },
      {
        version: "1.3.0",
        date: "2026-08-17",
        note: "6 Engines (neu Grok & DeepSeek), Themen-Nischen-Prompts aus der Website",
      },
      {
        version: "1.2.0",
        date: "2026-08-14",
        note: "15 Prompts je Lauf, max. 3 Brand — Rest neutrale Alternativen-Suchen",
      },
      {
        version: "1.1.0",
        date: "2026-08-14",
        note: "AI-Crawler-Zugriff je Bot (15 Bots, robots.txt-Detail-Panel)",
      },
      {
        version: "1.0.0",
        date: "2026-08-14",
        note: "Erstversion: Wizard, Prompt-Runner, SiteHealth, Benchmark, PDF",
      },
    ],
  },
  // Reaktivierung (intern)
  reakt: {
    version: "1.0.0",
    changelog: [{ version: "1.0.0", date: "2026-08-10", note: "Ezy One Corporate Design" }],
  },
  // Admin
  admin: {
    version: "1.3.0",
    changelog: [
      {
        version: "1.3.0",
        date: "2026-12-29",
        note: "Blog-Übersicht: alle Blog-Projekte mit Kennzahlen, Pipeline, Terminen und Stand je Kunde",
      },
      {
        version: "1.2.0",
        date: "2026-08-17",
        note: "Einsatzbereitschaft je Kunde, geführte Aktionen, Konfigurations-Warnungen, Änderungsprotokoll",
      },
      { version: "1.1.0", date: "2026-08-13", note: "Kundenliste alphabetisch" },
      { version: "1.0.0", date: "2026-08-10", note: "Ezy One Corporate Design" },
    ],
  },
};

/** Versionsinfo je App-Scope; Fallback auf ein Plattform-Minimum. */
export function versionFor(appId: string | null | undefined): AppVersionInfo {
  return (appId && APP_VERSIONS[appId]) || { version: "1.0.0", changelog: [] };
}
