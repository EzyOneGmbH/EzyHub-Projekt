// Admin → Blog-Übersicht (29.12.2026): alle Blog-Projekte auf einer Seite,
// aufgebaut wie das bisherige Sheet «SEO Blog Overview» (Dashboard, Blogs je
// Jahr, Clients). Die Zahlen rechnet /api/admin/blog-uebersicht aus dem Hub,
// es wird nichts von Hand gepflegt.
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { P, api } from "./blogBasis";
import type {
  BlogUebersicht,
  KundenZeile,
  UebersichtStufe,
  UebersichtZeile,
} from "@/lib/blogUebersicht";
import { stufeText } from "@/lib/blogUebersicht";

const MONATE = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

/** «2026-12-10» → «10.12.2026». */
const datumCh = (tag: string | null): string =>
  tag ? `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${tag.slice(0, 4)}` : "–";

/** «2026-12» oder «2026-12-10» → «Dezember 2026». */
const monatCh = (tag: string | null): string =>
  tag ? `${MONATE[Number(tag.slice(5, 7)) - 1] ?? ""} ${tag.slice(0, 4)}` : "–";

const STUFEN_FARBE: Record<UebersichtStufe, [string, string]> = {
  thema: [P.muted, "rgba(43,0,51,.06)"],
  geplant: [P.muted, "rgba(43,0,51,.06)"],
  schreibt: [P.accent, P.accentDim],
  faktencheck: [P.orange, P.orangeDim],
  pruefung: [P.accent, P.accentDim],
  freigabe: [P.accent, P.accentDim],
  freigegeben: [P.green, P.greenDim],
  live: [P.green, P.greenDim],
  fehler: [P.red, P.redDim],
};

const PROJEKT_STATUS: Record<string, [string, string, string]> = {
  active: ["Aktiv", P.green, P.greenDim],
  paused: ["Pausiert", P.muted, "rgba(43,0,51,.06)"],
  onboarding: ["Einrichtung", P.orange, P.orangeDim],
};

const karte: CSSProperties = {
  background: P.card,
  border: `1px solid ${P.border}`,
  borderRadius: 14,
  boxShadow: P.shadow,
};
const th: CSSProperties = {
  textAlign: "left",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: 0.3,
  textTransform: "uppercase",
  color: P.dim,
  padding: "10px 12px",
  borderBottom: `1px solid ${P.border}`,
  whiteSpace: "nowrap",
};
const td: CSSProperties = {
  fontSize: 13,
  color: P.text,
  padding: "10px 12px",
  borderBottom: `1px solid ${P.border}`,
  verticalAlign: "top",
};
const feld: CSSProperties = {
  border: `1px solid ${P.input}`,
  borderRadius: 9,
  padding: "8px 10px",
  fontSize: 13,
  background: P.card,
  color: P.text,
};

function Marke({ text, farbe, grund }: { text: string; farbe: string; grund: string }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 9px",
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        color: farbe,
        background: grund,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
}

function Kachel({ titel, wert, warnung }: { titel: string; wert: number; warnung?: boolean }) {
  return (
    <div style={{ ...karte, padding: "14px 16px", flex: "1 1 140px", minWidth: 140 }}>
      <div style={{ fontSize: 12, color: P.muted }}>{titel}</div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          marginTop: 4,
          color: warnung && wert > 0 ? P.red : P.text,
        }}
      >
        {wert.toLocaleString("de-CH")}
      </div>
    </div>
  );
}

function Tabelle({ kopf, children, leer }: { kopf: string[]; children: ReactNode; leer: boolean }) {
  return (
    <div style={{ ...karte, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {kopf.map((k) => (
              <th key={k} style={th}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {children}
          {leer && (
            <tr>
              <td style={{ ...td, color: P.muted, borderBottom: "none" }} colSpan={kopf.length}>
                Keine Einträge.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const blogLink = (clientId: string) => `/ezyrank?tab=blog&client=${encodeURIComponent(clientId)}`;

function Titel({ z }: { z: UebersichtZeile }) {
  const ziel = z.art === "artikel" ? `/ezyrank/blog/artikel/${z.id}` : blogLink(z.clientId);
  return (
    <a href={ziel} style={{ color: P.text, textDecoration: "none", fontWeight: 500 }}>
      {z.titel}
    </a>
  );
}

type Ansicht = "anstehend" | "kunden" | "archiv";

export function BlogUebersichtPage() {
  const [daten, setDaten] = useState<BlogUebersicht | null>(null);
  const [fehler, setFehler] = useState("");
  const [laedt, setLaedt] = useState(true);
  const [ansicht, setAnsicht] = useState<Ansicht>("anstehend");
  const [kunde, setKunde] = useState("");
  const [jahr, setJahr] = useState(0);
  const [suche, setSuche] = useState("");

  const laden = useCallback(async () => {
    setLaedt(true);
    const r = await api("/api/admin/blog-uebersicht");
    if (r.ok && r.json?.ok) {
      setDaten(r.json.uebersicht);
      setFehler("");
    } else setFehler(r.json?.error || "Die Übersicht konnte nicht geladen werden.");
    setLaedt(false);
  }, []);
  useEffect(() => {
    void laden();
  }, [laden]);

  const passt = useCallback(
    (z: UebersichtZeile) => {
      if (kunde && z.projectId !== kunde) return false;
      const s = suche.trim().toLowerCase();
      return !s || `${z.titel} ${z.keyword} ${z.kunde}`.toLowerCase().includes(s);
    },
    [kunde, suche],
  );
  const anstehend = useMemo(() => (daten?.anstehend ?? []).filter(passt), [daten, passt]);
  const aktivesJahr = jahr || daten?.jahre[0] || 0;
  const archiv = useMemo(
    () =>
      (daten?.archiv ?? []).filter(
        (z) => passt(z) && (!aktivesJahr || z.live?.startsWith(String(aktivesJahr))),
      ),
    [daten, passt, aktivesJahr],
  );

  if (!daten)
    return (
      <div style={{ padding: 24, color: fehler ? P.red : P.muted, fontSize: 14 }}>
        {fehler || "Übersicht wird geladen …"}
      </div>
    );

  const k = daten.kpi;
  const reiter: [Ansicht, string, number][] = [
    ["anstehend", "Anstehend", daten.anstehend.length],
    ["kunden", "Kunden", daten.kunden.length],
    ["archiv", "Live-Artikel", daten.archiv.length],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: P.text }}>
            Blog-Übersicht
          </h1>
          <div style={{ fontSize: 13, color: P.muted, marginTop: 4 }}>
            Alle Blog-Projekte, Stand {datumCh(daten.heute)} · {monatCh(daten.heute)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void laden()}
          disabled={laedt}
          style={{ ...feld, cursor: laedt ? "default" : "pointer", fontWeight: 600 }}
        >
          {laedt ? "Lädt …" : "Aktualisieren"}
        </button>
      </div>
      {fehler && <div style={{ color: P.red, fontSize: 13 }}>{fehler}</div>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Kachel titel="Live dieses Jahr" wert={k.liveJahr} />
        <Kachel titel="Live diesen Monat" wert={k.liveMonat} />
        <Kachel titel="Offen gesamt" wert={k.offen} />
        <Kachel titel="In Prüfung" wert={k.inPruefung} />
        <Kachel titel="Überfällig" wert={k.ueberfaellig} warnung />
        <Kachel titel="Nächste 7 Tage" wert={k.naechste7} />
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 320px", minWidth: 280 }}>
          <Tabelle kopf={["Pipeline", "Anzahl"]} leer={false}>
            {daten.pipeline.map((p) => (
              <tr key={p.id}>
                <td style={td}>
                  <Marke
                    text={p.text}
                    farbe={STUFEN_FARBE[p.id][0]}
                    grund={STUFEN_FARBE[p.id][1]}
                  />
                </td>
                <td style={{ ...td, fontWeight: 600 }}>{p.anzahl.toLocaleString("de-CH")}</td>
              </tr>
            ))}
          </Tabelle>
        </div>
        <div style={{ flex: "1 1 320px", minWidth: 280 }}>
          <Tabelle kopf={["Monat", "Vereinbart", "Geplant / in Arbeit", "Live"]} leer={false}>
            {daten.monate.map((m) => (
              <tr key={m.monat}>
                <td style={{ ...td, fontWeight: 600 }}>{monatCh(m.monat)}</td>
                <td style={td}>{m.soll}</td>
                <td style={td}>{m.offen}</td>
                <td style={td}>{m.live}</td>
              </tr>
            ))}
          </Tabelle>
          <div style={{ fontSize: 12, color: P.dim, marginTop: 8 }}>
            «Vereinbart» ist die Summe der Artikel pro Monat aus den Projekteinstellungen.
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {reiter.map(([id, text, n]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAnsicht(id)}
            style={{
              ...feld,
              cursor: "pointer",
              fontWeight: 600,
              color: ansicht === id ? "#fff" : P.text,
              background: ansicht === id ? P.accent : P.card,
              borderColor: ansicht === id ? P.accent : P.input,
            }}
          >
            {text} ({n.toLocaleString("de-CH")})
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {ansicht !== "kunden" && (
          <>
            <select
              aria-label="Kunde"
              value={kunde}
              onChange={(e) => setKunde(e.target.value)}
              style={feld}
            >
              <option value="">Alle Kunden</option>
              {daten.kunden.map((x) => (
                <option key={x.projectId} value={x.projectId}>
                  {x.kunde}
                </option>
              ))}
            </select>
            {ansicht === "archiv" && (
              <select
                aria-label="Jahr"
                value={aktivesJahr}
                onChange={(e) => setJahr(Number(e.target.value))}
                style={feld}
              >
                {daten.jahre.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            )}
            <input
              aria-label="Suche"
              placeholder="Titel oder Keyword"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
              style={{ ...feld, minWidth: 180 }}
            />
          </>
        )}
      </div>

      {ansicht === "anstehend" && (
        <Tabelle
          kopf={["Kunde", "Monat", "Termin", "Titel", "Hauptkeyword", "Status"]}
          leer={!anstehend.length}
        >
          {anstehend.map((z) => (
            <tr key={`${z.art}-${z.id}`}>
              <td style={td}>
                <a href={blogLink(z.clientId)} style={{ color: P.accent, textDecoration: "none" }}>
                  {z.kunde}
                </a>
              </td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{monatCh(z.termin)}</td>
              <td
                style={{
                  ...td,
                  whiteSpace: "nowrap",
                  color: z.ueberfaellig ? P.red : P.text,
                  fontWeight: z.ueberfaellig ? 600 : 400,
                }}
              >
                {datumCh(z.termin)}
                {z.ueberfaellig ? " · überfällig" : ""}
              </td>
              <td style={td}>
                <Titel z={z} />
              </td>
              <td style={{ ...td, color: P.muted }}>{z.keyword || "–"}</td>
              <td style={td}>
                <Marke
                  text={stufeText(z.stufe)}
                  farbe={STUFEN_FARBE[z.stufe][0]}
                  grund={STUFEN_FARBE[z.stufe][1]}
                />
              </td>
            </tr>
          ))}
        </Tabelle>
      )}

      {ansicht === "kunden" && (
        <Tabelle
          kopf={[
            "Kunde",
            "Automatik",
            "Pro Monat",
            "Dieser Monat",
            "Offen",
            "Nächster Termin",
            "Zuletzt live",
            "Live dieses Jahr",
            "Gedächtnis",
            "Sprache",
          ]}
          leer={!daten.kunden.length}
        >
          {daten.kunden.map((x: KundenZeile) => {
            const [text, farbe, grund] = PROJEKT_STATUS[x.status] ?? [
              x.status,
              P.muted,
              P.accentDim,
            ];
            return (
              <tr key={x.projectId}>
                <td style={td}>
                  <a
                    href={blogLink(x.clientId)}
                    style={{ color: P.accent, textDecoration: "none", fontWeight: 600 }}
                  >
                    {x.kunde}
                  </a>
                  <div style={{ fontSize: 12, color: P.dim }}>{x.domain}</div>
                </td>
                <td style={td}>
                  <Marke text={text} farbe={farbe} grund={grund} />
                </td>
                <td style={td}>{x.soll || "–"}</td>
                <td style={{ ...td, color: x.luecke ? P.red : P.text, whiteSpace: "nowrap" }}>
                  {x.liveMonat} live · {x.geplantMonat} geplant
                  {x.luecke ? " · fehlt" : ""}
                </td>
                <td style={td}>
                  {x.offen}
                  {x.ueberfaellig > 0 && (
                    <span style={{ color: P.red }}> · {x.ueberfaellig} überfällig</span>
                  )}
                </td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>{datumCh(x.naechsterTermin)}</td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>{datumCh(x.letzterLive)}</td>
                <td style={td}>{x.liveJahr}</td>
                <td style={{ ...td, whiteSpace: "nowrap", color: x.fakten ? P.text : P.orange }}>
                  {x.regeln} Regeln · {x.fakten} Fakten
                </td>
                <td style={{ ...td, color: P.muted }}>{x.sprache || "–"}</td>
              </tr>
            );
          })}
        </Tabelle>
      )}

      {ansicht === "archiv" && (
        <Tabelle
          kopf={[
            "Kunde",
            "Monat",
            "Live seit",
            "Titel",
            "Hauptkeyword",
            "Wörter",
            "Herkunft",
            "Link",
          ]}
          leer={!archiv.length}
        >
          {archiv.map((z) => (
            <tr key={z.id}>
              <td style={td}>
                <a href={blogLink(z.clientId)} style={{ color: P.accent, textDecoration: "none" }}>
                  {z.kunde}
                </a>
              </td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{monatCh(z.live)}</td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{datumCh(z.live)}</td>
              <td style={td}>
                <Titel z={z} />
              </td>
              <td style={{ ...td, color: P.muted }}>{z.keyword || "–"}</td>
              <td style={td}>{z.woerter ? z.woerter.toLocaleString("de-CH") : "–"}</td>
              <td style={{ ...td, color: P.muted, whiteSpace: "nowrap" }}>
                {z.extern ? "Website" : "Blog-Agent"}
              </td>
              <td style={td}>
                {z.url ? (
                  <a href={z.url} target="_blank" rel="noreferrer" style={{ color: P.accent }}>
                    öffnen
                  </a>
                ) : (
                  "–"
                )}
              </td>
            </tr>
          ))}
        </Tabelle>
      )}
    </div>
  );
}
