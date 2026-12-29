import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ahrefsKpisFromResult, useEzyLatestRun } from "@/ezy/data/useEzyLatestRun";
import { Block, Schwierigkeit, Segmente } from "@/ezy/BlogUi";
import {
  ARTIKELTYP_TEXT,
  HAARLINIE,
  P,
  api,
  datumText,
  eingabe,
  verweisStil,
  zahl,
  zeitText,
  type Eintrag,
} from "@/ezy/blogBasis";
import type { BlogTab } from "@/ezy/BlogBereich";

// Blog-Dashboard: Kennzahlen, Suchverkehr, die nächsten Artikel, letzte
// Aktivität und die ersten Schritte.

const BLAU = "#2563eb";
const GUT = "#00704a";
const SCHLECHT = "#c01623";

type Gruppe = "artikel" | "pruefung" | "einstellung";
const EREIGNIS: Record<string, { text: string; gruppe: Gruppe; farbe: string }> = {
  "article.queued": { text: "Artikel eingeplant", gruppe: "artikel", farbe: P.accent },
  "article.draft_ready": { text: "Entwurf bereit", gruppe: "artikel", farbe: P.accent },
  "article.reviewed": { text: "Von Ezy One geprüft", gruppe: "pruefung", farbe: P.green },
  "article.approved": { text: "Freigegeben", gruppe: "artikel", farbe: P.green },
  "article.published": { text: "Veröffentlicht", gruppe: "artikel", farbe: P.green },
  "article.index_requested": {
    text: "Bei Suchmaschinen gemeldet",
    gruppe: "artikel",
    farbe: P.accent,
  },
  "article.wp_synced": {
    text: "Änderungen an WordPress gesendet",
    gruppe: "artikel",
    farbe: P.accent,
  },
  "article.factcheck_open": { text: "Faktencheck offen", gruppe: "pruefung", farbe: P.orange },
  "article.failed": { text: "Artikel fehlgeschlagen", gruppe: "artikel", farbe: P.red },
  "article.edited": { text: "Artikel bearbeitet", gruppe: "artikel", farbe: P.accent },
  "audit.done": { text: "Chancen-Prüfung abgeschlossen", gruppe: "pruefung", farbe: P.green },
  "audit.failed": { text: "Chancen-Prüfung fehlgeschlagen", gruppe: "pruefung", farbe: P.red },
  "onboarding.completed": {
    text: "Einrichtung abgeschlossen",
    gruppe: "einstellung",
    farbe: P.green,
  },
  "onboarding.topics_approved": {
    text: "Themenplan freigegeben",
    gruppe: "einstellung",
    farbe: P.green,
  },
  "wp.connected": { text: "WordPress verbunden", gruppe: "einstellung", farbe: P.green },
  "wp.test_failed": { text: "WordPress-Test fehlgeschlagen", gruppe: "einstellung", farbe: P.red },
  "project.updated": { text: "Einstellungen geändert", gruppe: "einstellung", farbe: P.dim },
  "autopilot.paused": { text: "Automatik ausgeschaltet", gruppe: "einstellung", farbe: P.dim },
  "autopilot.resumed": { text: "Automatik eingeschaltet", gruppe: "einstellung", farbe: P.green },
  "rule.created": { text: "Schreibregel hinzugefügt", gruppe: "einstellung", farbe: P.dim },
  "rule.enabled": { text: "Schreibregel aktiviert", gruppe: "einstellung", farbe: P.dim },
  "rule.disabled": { text: "Schreibregel deaktiviert", gruppe: "einstellung", farbe: P.dim },
  "competitors.updated": { text: "Wettbewerber aktualisiert", gruppe: "einstellung", farbe: P.dim },
  "opportunity.decision": { text: "Chance entschieden", gruppe: "pruefung", farbe: P.dim },
};

const prozent = (jetzt: number, vorher: number): number | null =>
  vorher > 0 ? ((jetzt - vorher) / vorher) * 100 : null;

function Delta({
  diff,
  text,
  gutWennTiefer,
}: {
  diff: number | null;
  text: string;
  gutWennTiefer?: boolean;
}) {
  if (diff === null || !Number.isFinite(diff)) return null;
  const stil = { fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap" } as const;
  if (Math.abs(diff) < 0.05) return <span style={{ ...stil, color: P.dim }}>unverändert</span>;
  const gut = gutWennTiefer ? diff < 0 : diff > 0;
  return (
    <span style={{ ...stil, color: gut ? GUT : SCHLECHT }}>
      {diff > 0 ? "▲" : "▼"} {text}
    </span>
  );
}

function Kachel({ titel, wert, zusatz }: { titel: string; wert: ReactNode; zusatz?: ReactNode }) {
  return (
    <div
      style={{
        background: P.card,
        borderRadius: 12,
        boxShadow: "0 1px 2px rgba(43,0,51,.04), 0 10px 28px -20px rgba(43,0,51,.16)",
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 4,
        minWidth: 0,
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 600, color: P.muted }}>{titel}</span>
      <span
        style={{
          fontSize: 26,
          fontWeight: 800,
          lineHeight: 1.15,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {wert}
      </span>
      <span style={{ fontSize: 12.5, color: P.dim, minHeight: 18 }}>{zusatz}</span>
    </div>
  );
}

function Kennzahl({ titel, wert, delta }: { titel: string; wert: string; delta: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: P.muted }}>{titel}</span>
      <span style={{ fontSize: 20, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
        {wert}
      </span>
      {delta}
    </div>
  );
}

const zelle = {
  padding: "10px 12px",
  borderTop: `1px solid ${HAARLINIE}`,
  fontSize: 13.5,
  textAlign: "right",
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
} as const;
const kopf = {
  padding: "8px 12px",
  fontSize: 12,
  fontWeight: 700,
  color: P.dim,
  textAlign: "right",
  whiteSpace: "nowrap",
} as const;

function Suchverkehr({
  clientId,
  tage,
  setTage,
  daten,
}: {
  clientId: string;
  tage: string;
  setTage: (t: string) => void;
  daten: any;
}) {
  const [offen, setOffen] = useState(false);
  const verlauf = useMemo(
    () =>
      (daten?.verlauf ?? []).map((z: any) => ({
        ...z,
        label: `${z.date.slice(8, 10)}.${z.date.slice(5, 7)}.`,
      })),
    [daten],
  );
  const s = daten?.summe;
  const v = daten?.vorher;
  const bereit = daten?.verbunden && !daten?.fehler && s;

  return (
    <Block
      titel="Suchverkehr"
      rechts={
        <Segmente
          klein
          label="Zeitraum"
          wert={tage}
          onChange={setTage}
          optionen={[
            { id: "7", label: "7 Tage" },
            { id: "28", label: "28 Tage" },
            { id: "90", label: "90 Tage" },
          ]}
        />
      }
    >
      {!daten && <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Daten werden geladen…</p>}
      {daten && !daten.verbunden && (
        <div style={{ fontSize: 14, color: P.muted, lineHeight: 1.5 }}>
          Die Google Search Console ist noch nicht verbunden. Sobald sie verbunden ist, siehst du
          hier, wie oft die Website in der Suche erscheint und angeklickt wird.
          <div>
            <a href={`/ezyrank/blog/einrichtung/6?client=${clientId}`} style={verweisStil}>
              Search Console verbinden
            </a>
          </div>
        </div>
      )}
      {daten?.verbunden && daten.fehler && (
        <p style={{ margin: 0, color: P.muted, fontSize: 14 }}>
          Die Daten von Google lassen sich gerade nicht laden. Bitte später nochmals versuchen.
        </p>
      )}
      {bereit && (
        <>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: P.muted }}>
            <span>
              <span
                aria-hidden
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: P.accent,
                  marginRight: 6,
                }}
              />
              Impressionen <b style={{ color: P.text }}>{zahl(s.impressions)}</b>
            </span>
            <span>
              <span
                aria-hidden
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: BLAU,
                  marginRight: 6,
                }}
              />
              Klicks <b style={{ color: P.text }}>{zahl(s.clicks)}</b>
            </span>
          </div>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={verlauf} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="blogImpr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={P.accent} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={P.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={HAARLINIE} vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke={P.dim}
                  fontSize={11}
                  minTickGap={24}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="imp"
                  stroke={P.dim}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <YAxis
                  yAxisId="kl"
                  orientation="right"
                  stroke={P.dim}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  labelFormatter={(_: any, p: any) => {
                    const d = p?.[0]?.payload?.date;
                    return d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : "";
                  }}
                  formatter={(w: any, name: any) => [zahl(Number(w)), name]}
                  contentStyle={{
                    background: P.card,
                    border: `1px solid ${P.border}`,
                    borderRadius: 8,
                    color: P.muted,
                    fontSize: 13,
                  }}
                />
                <Area
                  yAxisId="imp"
                  type="monotone"
                  dataKey="impressions"
                  name="Impressionen"
                  stroke={P.accent}
                  strokeWidth={2}
                  fill="url(#blogImpr)"
                />
                <Bar
                  yAxisId="kl"
                  dataKey="clicks"
                  name="Klicks"
                  fill={BLAU}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div>
            <button
              type="button"
              aria-expanded={offen}
              onClick={() => setOffen((o) => !o)}
              style={verweisStil}
            >
              {offen ? "Details ausblenden" : "Details anzeigen"}
            </button>
          </div>
          {offen && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 16,
                }}
              >
                <Kennzahl
                  titel="Impressionen"
                  wert={zahl(s.impressions)}
                  delta={(() => {
                    const d = prozent(s.impressions, v?.impressions ?? 0);
                    return <Delta diff={d} text={`${zahl(Math.abs(d ?? 0), 1)} %`} />;
                  })()}
                />
                <Kennzahl
                  titel="Klicks"
                  wert={zahl(s.clicks)}
                  delta={(() => {
                    const d = prozent(s.clicks, v?.clicks ?? 0);
                    return <Delta diff={d} text={`${zahl(Math.abs(d ?? 0), 1)} %`} />;
                  })()}
                />
                <Kennzahl
                  titel="Klickrate"
                  wert={`${zahl(s.ctr * 100, 1)} %`}
                  delta={(() => {
                    const d = v?.impressions ? (s.ctr - v.ctr) * 100 : null;
                    return <Delta diff={d} text={`${zahl(Math.abs(d ?? 0), 1)} Punkte`} />;
                  })()}
                />
                <Kennzahl
                  titel="Ø Position"
                  wert={zahl(s.position, 1)}
                  delta={(() => {
                    const d = v?.impressions ? s.position - v.position : null;
                    return (
                      <Delta
                        diff={d}
                        gutWennTiefer
                        text={`${zahl(Math.abs(d ?? 0), 1)} ${(d ?? 0) < 0 ? "besser" : "schlechter"}`}
                      />
                    );
                  })()}
                />
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: P.dim }}>
                Vergleich mit den {tage} Tagen davor.
              </p>
              {(daten.anfragen ?? []).length > 0 && (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 480 }}>
                    <thead>
                      <tr>
                        <th style={{ ...kopf, textAlign: "left" }}>Suchanfrage</th>
                        <th style={kopf}>Klicks</th>
                        <th style={kopf}>Impressionen</th>
                        <th style={kopf}>Klickrate</th>
                        <th style={kopf}>Position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daten.anfragen.map((q: any) => (
                        <tr key={q.query}>
                          <td style={{ ...zelle, textAlign: "left", whiteSpace: "normal" }}>
                            {q.query}
                          </td>
                          <td style={zelle}>{zahl(q.clicks)}</td>
                          <td style={zelle}>{zahl(q.impressions)}</td>
                          <td style={zelle}>{zahl(q.ctr * 100, 1)} %</td>
                          <td style={zelle}>{zahl(q.position, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div>
                <a href={`/ezyrank?tab=seo&client=${clientId}`} style={verweisStil}>
                  Mehr im SEO-Tab
                </a>
              </div>
            </>
          )}
        </>
      )}
    </Block>
  );
}

function AktivitaetZeile({ e }: { e: any }) {
  const art = EREIGNIS[e.type] ?? { text: e.type, farbe: P.dim };
  const zusatz =
    e.type === "onboarding.topics_approved" && e.info?.anzahl
      ? `${e.info.anzahl} Themen`
      : e.type === "project.updated" && e.info?.felder?.length
        ? `${e.info.felder.length} ${e.info.felder.length === 1 ? "Feld" : "Felder"}`
        : null;
  return (
    <li
      style={{
        display: "flex",
        gap: 12,
        alignItems: "flex-start",
        padding: "10px 0",
        borderTop: `1px solid ${HAARLINIE}`,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 8,
          height: 8,
          borderRadius: 99,
          background: art.farbe,
          marginTop: 7,
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{art.text}</div>
        {(e.titel || zusatz) && (
          <div style={{ fontSize: 13.5, color: P.muted, overflowWrap: "anywhere" }}>
            {e.article_id && e.titel ? (
              <a
                href={`/ezyrank/blog/artikel/${e.article_id}`}
                style={{ color: P.accent, fontWeight: 600, textDecoration: "none" }}
              >
                {e.titel}
              </a>
            ) : (
              e.titel || zusatz
            )}
          </div>
        )}
      </div>
      <span style={{ fontSize: 12.5, color: P.dim, whiteSpace: "nowrap", marginTop: 2 }}>
        {zeitText(e.at)}
      </span>
    </li>
  );
}

function AktivitaetDialog({ events, zu }: { events: any[]; zu: () => void }) {
  const [suche, setSuche] = useState("");
  const [gruppe, setGruppe] = useState<"alle" | Gruppe>("alle");
  useEffect(() => {
    const taste = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") zu();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [zu]);
  const q = suche.trim().toLowerCase();
  const liste = events.filter((e) => {
    const art = EREIGNIS[e.type];
    if (gruppe !== "alle" && art?.gruppe !== gruppe) return false;
    return !q || `${art?.text ?? ""} ${e.titel ?? ""}`.toLowerCase().includes(q);
  });
  return (
    <div
      onClick={zu}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(20,0,26,.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Alle Aktivitäten"
        onClick={(ev) => ev.stopPropagation()}
        style={{
          background: P.card,
          color: P.text,
          borderRadius: 16,
          width: "min(640px, 100%)",
          maxHeight: "min(720px, 90vh)",
          display: "flex",
          flexDirection: "column",
          padding: 20,
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Alle Aktivitäten</h2>
          <button type="button" onClick={zu} style={verweisStil}>
            Schliessen
          </button>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            autoFocus
            type="search"
            aria-label="Aktivitäten durchsuchen"
            placeholder="Suchen"
            value={suche}
            onChange={(ev) => setSuche(ev.target.value)}
            style={{ ...eingabe, flex: "1 1 200px", width: "auto" }}
          />
          <select
            aria-label="Art der Aktivität"
            value={gruppe}
            onChange={(ev) => setGruppe(ev.target.value as "alle" | Gruppe)}
            style={{ ...eingabe, flex: "0 1 180px", width: "auto" }}
          >
            <option value="alle">Alle Arten</option>
            <option value="artikel">Artikel</option>
            <option value="pruefung">Prüfungen</option>
            <option value="einstellung">Einstellungen</option>
          </select>
        </div>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, overflowY: "auto" }}>
          {liste.map((e) => (
            <AktivitaetZeile key={e.id} e={e} />
          ))}
          {liste.length === 0 && (
            <li style={{ color: P.dim, fontSize: 14, padding: "10px 0" }}>
              Keine Aktivität gefunden.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

const WIRKUNG_GRUND: Record<string, string> = {
  frisch: "Google liefert die ersten Zahlen einige Tage nach dem Live-Gang.",
  url: "Die Adresse des Artikels gehört nicht zur verbundenen Search Console.",
  fehler: "Die Zahlen von Google lassen sich gerade nicht laden.",
};

function WirkungWert({
  jetzt,
  vorher,
  stellen = 0,
  gutWennTiefer,
}: {
  jetzt: number;
  vorher?: number | null;
  stellen?: number;
  gutWennTiefer?: boolean;
}) {
  const d = vorher === null || vorher === undefined ? null : jetzt - vorher;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
      <span>{zahl(jetzt, stellen)}</span>
      {d !== null && (
        <Delta
          diff={d}
          gutWennTiefer={gutWennTiefer}
          text={
            gutWennTiefer
              ? `${zahl(Math.abs(d), stellen)} ${d < 0 ? "besser" : "schlechter"}`
              : zahl(Math.abs(d), stellen)
          }
        />
      )}
    </div>
  );
}

function WirkungJeArtikel({ clientId, daten }: { clientId: string; daten: any }) {
  const hinweis = { margin: 0, color: P.muted, fontSize: 14, lineHeight: 1.5 } as const;
  const artikel: any[] = daten?.verbunden ? (daten.artikel ?? []) : [];
  const mitVergleich = artikel.some((a) => a.vor);
  return (
    <Block titel="Wirkung je Artikel">
      {!daten && <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Daten werden geladen…</p>}
      {daten?.fehler && <p style={hinweis}>Die Daten lassen sich gerade nicht laden.</p>}
      {daten && !daten.fehler && !daten.verbunden && (
        <div style={hinweis}>
          Die Google Search Console ist noch nicht verbunden. Sobald sie verbunden ist, siehst du
          hier, was jeder Artikel in der Suche bringt.
          <div>
            <a href={`/ezyrank/blog/einrichtung/6?client=${clientId}`} style={verweisStil}>
              Search Console verbinden
            </a>
          </div>
        </div>
      )}
      {daten?.verbunden && artikel.length === 0 && (
        <p style={hinweis}>
          Noch ist kein Artikel live. Sobald Artikel veröffentlicht sind, siehst du hier, wie oft
          sie in der Suche erscheinen und angeklickt werden.
        </p>
      )}
      {artikel.length > 0 && (
        <>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
              <thead>
                <tr>
                  <th style={{ ...kopf, textAlign: "left" }}>Artikel</th>
                  <th style={kopf}>Klicks</th>
                  <th style={kopf}>Impressionen</th>
                  <th style={kopf}>Ø Position</th>
                </tr>
              </thead>
              <tbody>
                {artikel.map((a) => {
                  const live = new Date(a.liveSeit);
                  const seit = Number.isNaN(live.getTime()) ? "" : datumText(live, true);
                  return (
                    <tr key={a.id}>
                      <td
                        style={{
                          ...zelle,
                          textAlign: "left",
                          whiteSpace: "normal",
                          verticalAlign: "top",
                        }}
                      >
                        <a
                          href={`/ezyrank/blog/artikel/${a.id}`}
                          style={{ fontWeight: 700, color: P.text, overflowWrap: "anywhere" }}
                        >
                          {a.titel}
                        </a>
                        <div style={{ fontSize: 12.5, color: P.dim, marginTop: 2 }}>
                          {a.modus === "refresh" ? "Überarbeitung" : "Neuer Artikel"}
                          {seit ? ` · live seit ${seit}` : ""}
                          {a.nach && a.tage < daten.tage
                            ? ` · bisher ${a.tage === 1 ? "1 Tag" : `${a.tage} Tage`} gemessen`
                            : ""}
                        </div>
                      </td>
                      {a.nach ? (
                        <>
                          <td style={{ ...zelle, verticalAlign: "top" }}>
                            <WirkungWert jetzt={a.nach.clicks} vorher={a.vor?.clicks} />
                          </td>
                          <td style={{ ...zelle, verticalAlign: "top" }}>
                            <WirkungWert jetzt={a.nach.impressions} vorher={a.vor?.impressions} />
                          </td>
                          <td style={{ ...zelle, verticalAlign: "top" }}>
                            {a.nach.impressions > 0 ? (
                              <WirkungWert
                                jetzt={a.nach.position}
                                vorher={a.vor?.impressions ? a.vor.position : null}
                                stellen={1}
                                gutWennTiefer
                              />
                            ) : (
                              "—"
                            )}
                          </td>
                        </>
                      ) : (
                        <td
                          colSpan={3}
                          style={{
                            ...zelle,
                            whiteSpace: "normal",
                            color: P.muted,
                            verticalAlign: "top",
                          }}
                        >
                          {WIRKUNG_GRUND[a.grund] ?? WIRKUNG_GRUND.fehler}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, color: P.dim }}>
            Gemessen werden die ersten {daten.tage} Tage nach dem Live-Gang, Quelle: Google Search
            Console.
            {mitVergleich
              ? " Bei Überarbeitungen steht darunter die Veränderung zu gleich vielen Tagen davor."
              : ""}
          </p>
        </>
      )}
    </Block>
  );
}

const marke = {
  display: "inline-flex",
  alignItems: "center",
  padding: "3px 10px",
  borderRadius: 99,
  fontSize: 12.5,
  fontWeight: 600,
  background: P.accentDim,
  color: P.text,
  whiteSpace: "nowrap",
} as const;

const THEMA_STUFE: Record<string, { text: string; farbe: string }> = {
  stark: { text: "Gut abgedeckt", farbe: GUT },
  aufbau: { text: "Im Aufbau", farbe: P.text },
  leer: { text: "Noch offen", farbe: P.muted },
};

function ThemenAutoritaet({ clientId, daten }: { clientId: string; daten: any }) {
  const hinweis = { margin: 0, color: P.muted, fontSize: 14, lineHeight: 1.5 } as const;
  const themen: any[] = daten?.themen ?? [];
  const ohne = daten?.ohneThema ?? { live: 0, geplant: 0 };
  return (
    <Block titel="Themen-Autorität">
      {!daten && <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Daten werden geladen…</p>}
      {daten?.fehler && <p style={hinweis}>Die Daten lassen sich gerade nicht laden.</p>}
      {daten && !daten.fehler && themen.length === 0 && (
        <p style={hinweis}>
          Für diesen Blog sind noch keine Themen festgelegt. Sie entstehen bei der Analyse in der
          Einrichtung.
        </p>
      )}
      {themen.length > 0 && (
        <>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
              <thead>
                <tr>
                  <th style={{ ...kopf, textAlign: "left" }}>Thema</th>
                  <th style={kopf}>Live</th>
                  <th style={kopf}>In Arbeit</th>
                  <th style={kopf}>Offene Chancen</th>
                  <th style={kopf}>Stand</th>
                </tr>
              </thead>
              <tbody>
                {themen.map((t) => {
                  const stufe = THEMA_STUFE[t.stufe] ?? THEMA_STUFE.leer;
                  return (
                    <tr key={t.name}>
                      <td
                        style={{
                          ...zelle,
                          textAlign: "left",
                          whiteSpace: "normal",
                          fontWeight: 700,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {t.name}
                      </td>
                      <td style={zelle}>{zahl(t.live)}</td>
                      <td style={zelle}>{zahl(t.geplant)}</td>
                      <td style={zelle}>{zahl(t.chancen)}</td>
                      <td style={zelle}>
                        <span style={{ ...marke, color: stufe.farbe }}>{stufe.text}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, color: P.dim }}>
            Ein Thema gilt ab {daten.stark} Live-Artikeln als gut abgedeckt. «In Arbeit» sind
            geplante Themen und Artikel, die noch nicht live sind.
            {ohne.live + ohne.geplant > 0
              ? ` Ohne Thema: ${zahl(ohne.live)} live, ${zahl(ohne.geplant)} in Arbeit.`
              : ""}{" "}
            <a href={`/ezyrank/blog/einrichtung/7?client=${clientId}`} style={verweisStil}>
              Zum Themenplan
            </a>
          </p>
        </>
      )}
    </Block>
  );
}

function InterneVerlinkung({ daten }: { daten: any }) {
  const hinweis = { margin: 0, color: P.muted, fontSize: 14, lineHeight: 1.5 } as const;
  const artikel: any[] = daten?.links?.artikel ?? [];
  const ziel = Number(daten?.links?.ziel ?? 0);
  const ohneEingang = artikel.filter((a) => a.eingehend === 0).length;
  return (
    <Block titel="Interne Verlinkung">
      {!daten && <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Daten werden geladen…</p>}
      {daten?.fehler && <p style={hinweis}>Die Daten lassen sich gerade nicht laden.</p>}
      {daten && !daten.fehler && artikel.length === 0 && (
        <p style={hinweis}>
          Noch ist kein Artikel live. Sobald Artikel veröffentlicht sind, siehst du hier, wie gut
          sie untereinander verlinkt sind.
        </p>
      )}
      {artikel.length > 0 && (
        <>
          <p style={hinweis}>
            {artikel.length === 1
              ? "Erst ein Artikel ist live. Links zwischen Artikeln entstehen ab dem zweiten."
              : ohneEingang === 0
                ? "Jeder Artikel wird von mindestens einem anderen Artikel verlinkt."
                : `${zahl(ohneEingang)} von ${zahl(artikel.length)} Artikeln ${
                    ohneEingang === 1 ? "wird" : "werden"
                  } noch von keinem anderen Artikel verlinkt.`}
          </p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
              <thead>
                <tr>
                  <th style={{ ...kopf, textAlign: "left" }}>Artikel</th>
                  <th style={kopf}>Links im Text</th>
                  <th style={kopf}>Links von anderen Artikeln</th>
                </tr>
              </thead>
              <tbody>
                {artikel.map((a) => (
                  <tr key={a.id}>
                    <td
                      style={{
                        ...zelle,
                        textAlign: "left",
                        whiteSpace: "normal",
                        verticalAlign: "top",
                      }}
                    >
                      <a
                        href={`/ezyrank/blog/artikel/${a.id}`}
                        style={{ fontWeight: 700, color: P.text, overflowWrap: "anywhere" }}
                      >
                        {a.titel}
                      </a>
                      {a.vorschlaege?.length > 0 && (
                        <div style={{ fontSize: 12.5, color: P.dim, marginTop: 2 }}>
                          Passt als Link in:{" "}
                          {a.vorschlaege.map((v: any, i: number) => (
                            <span key={v.id}>
                              {i > 0 ? ", " : ""}
                              <a href={`/ezyrank/blog/artikel/${v.id}`} style={verweisStil}>
                                {v.titel}
                              </a>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        ...zelle,
                        verticalAlign: "top",
                        color: ziel > 0 && a.ausgehend < ziel ? SCHLECHT : P.text,
                      }}
                    >
                      {zahl(a.ausgehend)}
                    </td>
                    <td
                      style={{
                        ...zelle,
                        verticalAlign: "top",
                        color: artikel.length > 1 && a.eingehend === 0 ? SCHLECHT : P.text,
                      }}
                    >
                      {zahl(a.eingehend)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, color: P.dim }}>
            «Links im Text» zählt Links auf Seiten der eigenen Website
            {ziel > 0 ? `, Ziel laut Einstellungen: ${zahl(ziel)} pro Artikel` : ""}. «Links von
            anderen Artikeln» zählt nur Artikel aus diesem Blog-Autopiloten.
          </p>
        </>
      )}
    </Block>
  );
}

type KiSeiteDaten = { url: string; fragen: { frage: string; system: string }[]; systeme: string[] };

function KiSeite({ titel, href, seite }: { titel: string; href: string; seite: KiSeiteDaten }) {
  const [offen, setOffen] = useState(false);
  const n = seite.fragen.length;
  const extern = /^https?:/i.test(href);
  return (
    <li
      style={{
        borderTop: `1px solid ${HAARLINIE}`,
        padding: "10px 0",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 12,
        }}
      >
        <a
          href={href}
          {...(extern ? { target: "_blank", rel: "noreferrer" } : {})}
          style={{
            fontSize: 14.5,
            fontWeight: 700,
            color: P.text,
            minWidth: 0,
            overflowWrap: "anywhere",
          }}
        >
          {titel}
        </a>
        {n > 0 && (
          <button
            type="button"
            onClick={() => setOffen((o) => !o)}
            aria-expanded={offen}
            style={verweisStil}
          >
            {n === 1 ? "1 Frage" : `${n} Fragen`} {offen ? "ausblenden" : "anzeigen"}
          </button>
        )}
      </div>
      {seite.systeme.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {seite.systeme.map((x) => (
            <span key={x} style={marke}>
              {x}
            </span>
          ))}
        </div>
      )}
      {offen && (
        <ul
          style={{
            margin: 0,
            padding: "0 0 0 18px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
            fontSize: 13.5,
            lineHeight: 1.45,
          }}
        >
          {seite.fragen.map((f, i) => (
            <li key={i}>
              {f.frage}
              {f.system ? <span style={{ color: P.dim }}> · {f.system}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const kiPfad = (url: string): string => {
  try {
    const u = new URL(url);
    return u.pathname === "/" ? u.hostname : u.pathname;
  } catch {
    return url;
  }
};

function KiRing({ score }: { score: number | null }) {
  const r = 40;
  const umfang = 2 * Math.PI * r;
  const anteil = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100;
  return (
    <svg
      width={104}
      height={104}
      viewBox="0 0 104 104"
      role="img"
      aria-label={score === null ? "Noch kein Score" : `Score ${zahl(score)} von 100`}
      style={{ flexShrink: 0 }}
    >
      <circle cx={52} cy={52} r={r} fill="none" stroke={P.accentDim} strokeWidth={10} />
      {anteil > 0 && (
        <circle
          cx={52}
          cy={52}
          r={r}
          fill="none"
          stroke={P.accent}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${umfang * anteil} ${umfang}`}
          transform="rotate(-90 52 52)"
        />
      )}
      <text
        x={52}
        y={50}
        textAnchor="middle"
        dominantBaseline="middle"
        style={{ fontSize: 26, fontWeight: 800, fill: P.text }}
      >
        {score === null ? "—" : zahl(score)}
      </text>
      <text x={52} y={73} textAnchor="middle" style={{ fontSize: 11, fill: P.dim }}>
        von 100
      </text>
    </svg>
  );
}

function KiVerlauf({ punkte }: { punkte: { datum: string; score: number | null }[] }) {
  const p = punkte.filter((x) => x.score !== null) as { datum: string; score: number }[];
  const klein = { fontSize: 12.5, color: P.dim, lineHeight: 1.45 } as const;
  if (p.length < 2) return <span style={klein}>Der Verlauf erscheint ab der zweiten Messung.</span>;
  const B = 240;
  const H = 56;
  const max = Math.max(10, ...p.map((x) => x.score));
  const linie = p
    .map(
      (x, i) =>
        `${((i / (p.length - 1)) * B).toFixed(1)},${(H - 4 - (x.score / max) * (H - 8)).toFixed(1)}`,
    )
    .join(" ");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: P.muted }}>Score im Verlauf</div>
      <svg
        viewBox={`0 0 ${B} ${H}`}
        width="100%"
        height={H}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Score-Verlauf über ${p.length} Messungen, von ${zahl(p[0].score)} auf ${zahl(p[p.length - 1].score)}`}
      >
        <polygon points={`0,${H} ${linie} ${B},${H}`} fill={P.accentDim} />
        <polyline
          points={linie}
          fill="none"
          stroke={P.accent}
          strokeWidth={2}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div style={{ ...klein, display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span>{datumText(new Date(p[0].datum), true)}</span>
        <span>{p.length} Messungen</span>
        <span>{datumText(new Date(p[p.length - 1].datum), true)}</span>
      </div>
    </div>
  );
}

type KiSystem = { name: string; gefragt: number; beantwortet: number; grund?: string };
type KiFrage = {
  frage: string;
  thema: string;
  genannt: boolean;
  systeme: { name: string; ergebnis: "zitiert" | "erwaehnt" | "nicht" }[];
};

const KI_ERGEBNIS = {
  zitiert: { text: "als Quelle genannt", bg: P.greenDim, farbe: "#00704a" },
  erwaehnt: { text: "erwähnt", bg: P.accentDim, farbe: P.accent },
  nicht: { text: "nicht genannt", bg: "rgba(43,0,51,.05)", farbe: P.muted },
} as const;

function KiSysteme({ systeme }: { systeme: KiSystem[] }) {
  const aktiv = systeme.filter((x) => x.beantwortet > 0);
  const stumm = systeme.filter((x) => x.beantwortet === 0);
  // Stumme Systeme nach Grund bündeln, damit nicht jede Zeile dasselbe sagt.
  const gruppen = new Map<string, string[]>();
  for (const x of stumm) {
    const grund = x.grund && x.grund !== "Keine Antwort" ? x.grund : "";
    gruppen.set(grund, [...(gruppen.get(grund) ?? []), x.name]);
  }
  return (
    <div style={{ ...KI_KARTE, flex: 1 }}>
      <div style={KI_TITEL}>KI-Systeme in dieser Messung</div>
      {aktiv.length > 0 && (
        <ul style={KI_LISTE}>
          {aktiv.map((x) => (
            <li key={x.name} style={KI_ZEILE}>
              <span style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{x.name}</span>
              <KiBalken anteil={x.gefragt > 0 ? x.beantwortet / x.gefragt : 0} farbe={P.accent} />
              <span style={KI_WERT}>
                <b>{zahl(x.beantwortet)}</b>
                <span style={{ color: P.dim }}> von {zahl(x.gefragt)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {[...gruppen.entries()].map(([grund, namen]) => (
        <div key={grund || "ohne"} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 12.5, color: P.dim }}>
            Ohne Antwort{grund ? ` · ${grund}` : ""}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {namen.map((n) => (
              <span
                key={n}
                style={{
                  padding: "3px 10px",
                  borderRadius: 99,
                  background: "rgba(43,0,51,.05)",
                  color: P.muted,
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      ))}
      {stumm.length > 0 && (
        <p style={KI_NOTIZ}>
          {aktiv.length === 0
            ? "Kein System hat geantwortet. Diese Messung sagt deshalb noch nichts aus."
            : `${aktiv.length} von ${systeme.length} Systemen ${
                aktiv.length === 1 ? "hat" : "haben"
              } geantwortet. Der Score beruht nur auf diesen Antworten.`}
        </p>
      )}
    </div>
  );
}

function KiFragen({ fragen, anzahl }: { fragen: KiFrage[]; anzahl: number }) {
  const [alle, setAlle] = useState(false);
  const sicht = alle ? fragen : fragen.slice(0, 5);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "baseline",
          columnGap: 12,
        }}
      >
        <div style={{ fontSize: 14.5, fontWeight: 700 }}>Gemessene Fragen</div>
        {fragen.length > 5 && (
          <button
            type="button"
            onClick={() => setAlle((x) => !x)}
            aria-expanded={alle}
            style={{
              ...verweisStil,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {alle ? "Weniger anzeigen" : `Alle ${fragen.length} anzeigen`}
          </button>
        )}
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {sicht.map((f) => (
          <li
            key={f.frage}
            style={{
              borderTop: `1px solid ${HAARLINIE}`,
              padding: "9px 0",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <span style={{ fontSize: 14, lineHeight: 1.45, overflowWrap: "anywhere" }}>
              {f.frage}
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {f.systeme.map((x) => {
                const e = KI_ERGEBNIS[x.ergebnis] ?? KI_ERGEBNIS.nicht;
                return (
                  <span key={x.name} style={{ ...marke, background: e.bg, color: e.farbe }}>
                    {x.name}: {e.text}
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {anzahl > fragen.length && alle && (
        <p style={{ margin: 0, fontSize: 13, color: P.muted }}>
          und {anzahl - fragen.length} weitere Fragen.
        </p>
      )}
    </div>
  );
}

type KiMarke = { name: string; nennungen: number; anteil: number; selbst: boolean };
type KiWettbewerb = {
  marken: KiMarke[];
  anzahl: number;
  rang: number | null;
  eigeneNennungen: number;
};
type KiBesucher = {
  stand: string | null;
  sitzungen: number;
  conversions: number;
  systeme: { name: string; sitzungen: number; conversions: number }[];
};

const KI_KARTE = {
  border: "1px solid rgba(43,0,51,.1)",
  borderRadius: 14,
  background: P.card,
  padding: "16px 18px",
  display: "flex",
  flexDirection: "column",
  gap: 12,
  minWidth: 0,
} as const;
const KI_TITEL = { fontSize: 14.5, fontWeight: 700 } as const;
const KI_NOTIZ = { margin: 0, fontSize: 12.5, color: P.dim, lineHeight: 1.5 } as const;
const KI_LISTE = {
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: 2,
} as const;
// Feste Wertspalte: so enden alle Balken einer Liste an derselben Stelle.
const KI_ZEILE = {
  display: "grid",
  gridTemplateColumns: "minmax(90px, 170px) minmax(40px, 1fr) 78px",
  alignItems: "center",
  columnGap: 12,
  fontSize: 13.5,
  padding: "6px 8px",
  margin: "0 -8px",
  borderRadius: 8,
} as const;
const KI_WERT = {
  fontVariantNumeric: "tabular-nums",
  textAlign: "right",
  whiteSpace: "nowrap",
} as const;

function KiBalken({ anteil, farbe }: { anteil: number; farbe: string }) {
  return (
    <span
      aria-hidden
      style={{
        height: 6,
        borderRadius: 99,
        background: "rgba(43,0,51,.07)",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          display: "block",
          height: "100%",
          width: `${Math.round(Math.max(0, Math.min(1, anteil)) * 100)}%`,
          borderRadius: 99,
          background: farbe,
        }}
      />
    </span>
  );
}

function KiWettbewerber({ daten }: { daten: KiWettbewerb }) {
  const max = Math.max(1, ...daten.marken.map((m) => m.nennungen));
  const mehr = daten.anzahl - daten.marken.length;
  return (
    <div style={{ ...KI_KARTE, flex: 1 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={KI_TITEL}>Im Vergleich mit anderen</div>
        <p style={{ margin: 0, fontSize: 13.5, color: P.muted, lineHeight: 1.5 }}>
          {daten.rang
            ? `Du liegst auf Platz ${zahl(daten.rang)} von ${zahl(daten.anzahl)} genannten Marken.`
            : "Du wirst noch nicht genannt. Diese Marken nennen die KI-Systeme stattdessen."}
        </p>
      </div>
      <ul style={KI_LISTE}>
        {daten.marken.map((m) => (
          <li
            key={`${m.selbst ? "selbst" : "marke"}-${m.name}`}
            style={{ ...KI_ZEILE, background: m.selbst ? P.accentDim : "transparent" }}
          >
            <span
              style={{
                fontWeight: m.selbst ? 800 : 600,
                color: m.selbst ? P.accent : P.text,
                overflowWrap: "anywhere",
              }}
            >
              {m.name}
              {m.selbst ? " (du)" : ""}
            </span>
            <KiBalken
              anteil={m.nennungen / max}
              farbe={m.selbst ? P.accent : "rgba(43,0,51,.32)"}
            />
            <span style={KI_WERT}>
              <b>{zahl(m.nennungen)}</b>
              <span style={{ color: P.dim }}> · {zahl(m.anteil)} %</span>
            </span>
          </li>
        ))}
      </ul>
      <p style={{ ...KI_NOTIZ, marginTop: "auto" }}>
        Nennungen in den Antworten und Anteil an allen Nennungen.
        {mehr > 0 ? ` ${zahl(mehr)} weitere ${mehr === 1 ? "Marke" : "Marken"} nicht gezeigt.` : ""}
      </p>
    </div>
  );
}

function KiBesuche({ daten, verbunden }: { daten: KiBesucher | null; verbunden: boolean }) {
  const max = Math.max(1, ...(daten?.systeme ?? []).map((x) => x.sitzungen));
  const leer = !daten || daten.systeme.length === 0;
  return (
    <div style={KI_KARTE}>
      <div style={KI_TITEL}>Besucher aus KI-Systemen</div>
      {leer ? (
        <p style={{ margin: 0, fontSize: 13.5, color: P.muted, lineHeight: 1.5 }}>
          {verbunden
            ? "Bisher kam kein Besuch von einem KI-System auf deine Website."
            : "Dafür braucht es Google Analytics. Sobald es verbunden ist, siehst du hier, wie viele Besucher von ChatGPT, Perplexity und anderen KI-Systemen kommen."}
        </p>
      ) : (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 28, rowGap: 8 }}>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>
                {zahl(daten.sitzungen)}
              </div>
              <div style={{ fontSize: 12.5, color: P.dim }}>
                {daten.sitzungen === 1 ? "Besuch" : "Besuche"} in 30 Tagen
              </div>
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>
                {zahl(daten.conversions)}
              </div>
              <div style={{ fontSize: 12.5, color: P.dim }}>
                {daten.conversions === 1 ? "Conversion" : "Conversions"}
              </div>
            </div>
          </div>
          <ul style={KI_LISTE}>
            {daten.systeme.map((x) => (
              <li key={x.name} style={KI_ZEILE}>
                <span style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{x.name}</span>
                <KiBalken anteil={x.sitzungen / max} farbe={P.accent} />
                <span style={KI_WERT}>
                  <b>{zahl(x.sitzungen)}</b>
                  {x.conversions > 0 && (
                    <span style={{ color: P.dim }}> · {zahl(x.conversions)} Conv.</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p style={KI_NOTIZ}>
            Aus Google Analytics
            {daten.stand ? `, Stand ${datumText(new Date(daten.stand), true)}` : ""}.
          </p>
        </>
      )}
    </div>
  );
}

function KiSichtbarkeit({
  daten,
  clientId,
  agentur,
}: {
  daten: any;
  clientId: string;
  agentur: boolean;
}) {
  const hinweis = { margin: 0, color: P.muted, fontSize: 14, lineHeight: 1.5 } as const;
  const liste = { listStyle: "none", margin: 0, padding: 0 } as const;
  const bereit = daten && !daten.fehler && daten.gemessen;
  const wert = (v: number | null) => (v === null || v === undefined ? "—" : zahl(v));
  const delta = (d: number | null, einheit = "") =>
    d === null || d === undefined ? null : (
      <Delta diff={d} text={`${zahl(Math.abs(d))}${einheit}`} />
    );
  const artikel: (KiSeiteDaten & { id: string; titel: string })[] = bereit
    ? (daten.artikel ?? [])
    : [];
  const weitere: KiSeiteDaten[] = bereit ? (daten.weitere ?? []) : [];
  const basis = bereit ? daten.basis : null;
  const systeme: KiSystem[] = bereit ? (daten.systemStand ?? []) : [];
  const fragen: KiFrage[] = bereit ? (daten.fragen ?? []) : [];
  const fragenAnzahl: number = bereit ? (daten.fragenAnzahl ?? fragen.length) : 0;
  const ohne: number = bereit ? (daten.fragenOhneNennung ?? 0) : 0;
  const offen = fragen.filter((f) => !f.genannt).slice(0, 3);
  const antwortet = systeme.some((x) => x.beantwortet > 0);
  const wettbewerb: KiWettbewerb | null = bereit ? (daten.wettbewerb ?? null) : null;
  const besucher: KiBesucher | null = bereit ? (daten.besucher ?? null) : null;
  // EzyAI öffnet den zuletzt gewählten Kunden, deshalb hier denselben vormerken.
  const merkeKunde = () => {
    try {
      window.localStorage.setItem("ezyai.clientId", clientId);
    } catch {
      // ohne Speicher öffnet EzyAI den zuletzt gewählten Kunden
    }
  };
  return (
    <Block
      titel="KI-Sichtbarkeit"
      rechts={
        <span
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: 14,
            rowGap: 2,
          }}
        >
          {bereit && daten.stand ? (
            <span style={{ fontSize: 12.5, color: P.dim }}>
              Messung vom {datumText(new Date(daten.stand), true)}
            </span>
          ) : null}
          <a href="/ezyai" onClick={merkeKunde} style={verweisStil}>
            Zum EzyAI-Dashboard
          </a>
        </span>
      }
    >
      {!daten && <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Daten werden geladen…</p>}
      {daten?.fehler && <p style={hinweis}>Die KI-Daten lassen sich gerade nicht laden.</p>}
      {daten && !daten.fehler && !daten.gemessen && (
        <p style={hinweis}>
          Für diese Website gibt es noch keine KI-Messung. Sobald eine vorliegt, siehst du hier, bei
          welchen Fragen ChatGPT, Gemini und andere KI-Systeme dich nennen und welche Artikel sie
          als Quelle verwenden.
        </p>
      )}
      {bereit && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <KiRing score={daten.score} />
              {delta(daten.scoreDelta, " Punkte")}
            </div>
            <div
              style={{
                flex: "1 1 280px",
                minWidth: 0,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: 14,
              }}
            >
              <Kennzahl
                titel="Erwähnungen"
                wert={wert(daten.erwaehnungen)}
                delta={delta(daten.erwaehnungenDelta)}
              />
              <Kennzahl titel="Zitate" wert={wert(daten.zitate)} delta={delta(daten.zitateDelta)} />
              <Kennzahl
                titel="Zitierte Seiten"
                wert={wert(daten.seiten)}
                delta={delta(daten.seitenDelta)}
              />
              <Kennzahl
                titel="Marke erkannt"
                wert={
                  basis?.marke?.gefragt > 0
                    ? `${zahl(basis.marke.erkannt)} von ${zahl(basis.marke.gefragt)}`
                    : "—"
                }
                delta={
                  <span style={{ fontSize: 12.5, color: P.dim }}>
                    {basis?.marke?.gefragt > 0 ? "Fragen direkt nach der Marke" : "Nicht gemessen"}
                  </span>
                }
              />
            </div>
            <div style={{ flex: "1 1 220px", minWidth: 0 }}>
              <KiVerlauf punkte={daten.verlauf ?? []} />
            </div>
          </div>

          {basis && basis.fragen > 0 && (
            <p style={{ margin: 0, fontSize: 12.5, color: P.dim, lineHeight: 1.5 }}>
              Der Score beruht auf {zahl(basis.fragen)} allgemeinen{" "}
              {basis.fragen === 1 ? "Frage" : "Fragen"} ohne Markennamen. Die Markenerkennung zählt
              nicht zum Score.
            </p>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            {wettbewerb && wettbewerb.marken.length > 0 && (
              <div style={{ flex: "3 1 380px", minWidth: 0, display: "flex" }}>
                <KiWettbewerber daten={wettbewerb} />
              </div>
            )}
            <div
              style={{
                flex: "2 1 280px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <KiBesuche daten={besucher} verbunden={!!daten.analyticsVerbunden} />
              {systeme.length > 0 && <KiSysteme systeme={systeme} />}
            </div>
          </div>

          {ohne > 0 && (systeme.length === 0 || antwortet) && (
            <div
              style={{
                background: P.accentDim,
                borderRadius: 12,
                padding: "12px 14px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ fontSize: 14.5, fontWeight: 700 }}>Das kannst du tun</div>
              <p style={{ ...hinweis, color: P.text }}>
                Bei {zahl(ohne)} von {zahl(fragenAnzahl)} Fragen wirst du noch nicht genannt. Ein
                Artikel, der eine solche Frage klar beantwortet, erhöht die Chance auf eine Nennung.
              </p>
              {offen.length > 0 && (
                <ul
                  style={{
                    margin: 0,
                    padding: "0 0 0 18px",
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  {offen.map((f) => (
                    <li key={f.frage} style={{ overflowWrap: "anywhere" }}>
                      {f.frage}
                    </li>
                  ))}
                </ul>
              )}
              {agentur && (
                <a
                  href={`/ezyrank/blog/einrichtung/7?client=${clientId}`}
                  style={{ ...verweisStil, alignSelf: "flex-start" }}
                >
                  Themen im Plan ergänzen
                </a>
              )}
            </div>
          )}

          {fragen.length > 0 && <KiFragen fragen={fragen} anzahl={fragenAnzahl} />}

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700 }}>KI-Zitate je Artikel</div>
            {artikel.length > 0 ? (
              <>
                <p style={{ ...hinweis, fontSize: 13.5 }}>
                  {artikel.length} von {daten.artikelLive} Live-Artikeln{" "}
                  {artikel.length === 1 ? "wird" : "werden"} von KI-Systemen als Quelle genannt.
                </p>
                <ul style={liste}>
                  {artikel.map((a) => (
                    <KiSeite
                      key={a.id}
                      titel={a.titel}
                      href={`/ezyrank/blog/artikel/${a.id}`}
                      seite={a}
                    />
                  ))}
                </ul>
              </>
            ) : (
              <p style={hinweis}>
                {daten.artikelLive > 0
                  ? "Noch nennt kein KI-System einen deiner Live-Artikel als Quelle. Neue Artikel können frühestens in der nächsten Messung auftauchen."
                  : "Noch ist kein Artikel live. Sobald Artikel veröffentlicht sind, siehst du hier, welche davon KI-Systeme als Quelle nennen."}
              </p>
            )}
          </div>

          {weitere.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700 }}>Weitere zitierte Seiten</div>
              <ul style={liste}>
                {weitere.map((w) => (
                  <KiSeite key={w.url} titel={kiPfad(w.url)} href={w.url} seite={w} />
                ))}
              </ul>
              {daten.weitereAnzahl > weitere.length && (
                <p style={{ ...hinweis, fontSize: 13 }}>
                  und {daten.weitereAnzahl - weitere.length} weitere Seiten.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </Block>
  );
}

export default function BlogDashboard({
  clientId,
  projekt,
  daten,
  eintraege,
  agentur,
  gehe,
}: {
  clientId: string;
  projekt: any;
  daten: any;
  eintraege: Eintrag[];
  agentur: boolean;
  gehe: (t: BlogTab) => void;
}) {
  const projektId: string = projekt.id;
  const [tage, setTage] = useState("28");
  const [verkehr, setVerkehr] = useState<Record<string, any>>({});
  const [events, setEvents] = useState<any[] | null>(null);
  const [alle, setAlle] = useState(false);
  const [kiDaten, setKiDaten] = useState<any>(null);
  const [wirkung, setWirkung] = useState<any>(null);
  const [struktur, setStruktur] = useState<any>(null);

  const { run: ahrefsRun } = useEzyLatestRun(clientId, "ahrefs");
  const ahrefs = ahrefsRun ? ahrefsKpisFromResult(ahrefsRun.result) : null;
  // Dieselbe Messung wie im Block «KI-Sichtbarkeit» weiter unten.

  useEffect(() => {
    setVerkehr({});
    setEvents(null);
    setKiDaten(null);
    setWirkung(null);
    setStruktur(null);
  }, [projektId]);

  useEffect(() => {
    let aktiv = true;
    void api(`/api/blog/projects/${projektId}/struktur`).then((r) => {
      if (aktiv) setStruktur(r.ok && r.json?.ok ? r.json : { fehler: true });
    });
    return () => {
      aktiv = false;
    };
  }, [projektId]);

  useEffect(() => {
    let aktiv = true;
    void api(`/api/blog/projects/${projektId}/wirkung`).then((r) => {
      if (aktiv) setWirkung(r.ok && r.json?.ok ? r.json : { fehler: true });
    });
    return () => {
      aktiv = false;
    };
  }, [projektId]);

  useEffect(() => {
    let aktiv = true;
    void api(`/api/blog/projects/${projektId}/ki`).then((r) => {
      if (aktiv) setKiDaten(r.ok && r.json?.ok ? r.json : { fehler: true });
    });
    return () => {
      aktiv = false;
    };
  }, [projektId]);

  // Die Kachel braucht immer 28 Tage, die Karte den gewählten Zeitraum.
  useEffect(() => {
    let aktiv = true;
    for (const t of new Set(["28", tage])) {
      if (verkehr[t]) continue;
      void api(`/api/blog/projects/${projektId}/traffic?tage=${t}`).then((r) => {
        if (!aktiv) return;
        setVerkehr((alt) => ({
          ...alt,
          [t]: r.ok && r.json?.ok ? r.json : { verbunden: true, fehler: true },
        }));
      });
    }
    return () => {
      aktiv = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projektId, tage]);

  useEffect(() => {
    let aktiv = true;
    void api(`/api/blog/projects/${projektId}/activity`).then((r) => {
      if (aktiv) setEvents(r.ok && r.json?.ok ? (r.json.events ?? []) : []);
    });
    return () => {
      aktiv = false;
    };
  }, [projektId]);

  const v28 = verkehr["28"];
  const klicks = v28?.verbunden && !v28.fehler ? v28.summe : null;
  const klickDelta = klicks ? prozent(klicks.clicks, v28.vorher?.clicks ?? 0) : null;

  const live = eintraege.filter((e) => e.status === "live");
  const vor28 = Date.now() - 28 * 86_400_000;
  const neuLive = live.filter((e) => e.liveSeit && Date.parse(e.liveSeit) >= vor28).length;

  const heute = new Date();
  heute.setHours(0, 0, 0, 0);
  const kommend = eintraege
    .filter(
      (e) =>
        ["geplant", "freigegeben", "schreibt"].includes(e.status) &&
        e.tag &&
        e.tag.getTime() >= heute.getTime(),
    )
    .sort((a, b) => a.tag!.getTime() - b.tag!.getTime());
  const letzter = kommend[kommend.length - 1]?.tag ?? null;

  const nurHub = projekt.publish_mode === "hub_only";
  const schritte = [
    { text: "Einrichtung abgeschlossen", fertig: true },
    nurHub
      ? { text: "Artikel erscheinen nur im Hub", fertig: true }
      : {
          text: "WordPress verbunden",
          fertig: projekt.wordpress?.status === "verbunden",
          href: `/ezyrank/blog/einrichtung/6?client=${clientId}`,
        },
    {
      text: "Search Console verbunden",
      fertig: !!v28?.verbunden,
      href: `/ezyrank/blog/einrichtung/6?client=${clientId}`,
    },
    {
      text: "Themenplan freigegeben",
      fertig: eintraege.length > 0,
      href: `/ezyrank/blog/einrichtung/7?client=${clientId}`,
    },
    {
      text: "Erster Artikel geprüft",
      fertig: eintraege.some(
        (e) => e.geprueft || e.status === "kunde_freigegeben" || e.status === "live",
      ),
    },
    { text: "Erster Artikel live", fertig: live.length > 0 },
  ] as { text: string; fertig: boolean; href?: string }[];
  const erledigt = schritte.filter((s) => s.fertig).length;
  const schritteBereit = !!daten && !!v28;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 12,
        }}
      >
        <Kachel
          titel="Artikel live"
          wert={daten ? zahl(live.length) : "—"}
          zusatz={neuLive > 0 ? `${neuLive} neu in 28 Tagen` : "Seit Start des Autopiloten"}
        />
        <Kachel
          titel="Klicks, letzte 28 Tage"
          wert={klicks ? zahl(klicks.clicks) : "—"}
          zusatz={
            klicks ? (
              <>
                <Delta diff={klickDelta} text={`${zahl(Math.abs(klickDelta ?? 0), 1)} %`} /> zum
                Vorzeitraum
              </>
            ) : v28 && !v28.verbunden ? (
              "Search Console nicht verbunden"
            ) : null
          }
        />
        <Kachel
          titel="Backlinks"
          wert={ahrefs?.backlinks ? zahl(ahrefs.backlinks) : "—"}
          zusatz="Links von anderen Websites"
        />
        <Kachel
          titel="Domain Rating"
          wert={ahrefs?.score ? zahl(ahrefs.score) : "—"}
          zusatz="Stärke der Website, 0 bis 100"
        />
      </div>

      <KiSichtbarkeit daten={kiDaten} clientId={clientId} agentur={agentur} />

      <Suchverkehr clientId={clientId} tage={tage} setTage={setTage} daten={verkehr[tage]} />

      <WirkungJeArtikel clientId={clientId} daten={wirkung} />

      <ThemenAutoritaet clientId={clientId} daten={struktur} />

      <InterneVerlinkung daten={struktur} />

      <Block
        titel="Als Nächstes"
        rechts={
          <button type="button" onClick={() => gehe("kalender")} style={verweisStil}>
            Zum Kalender
          </button>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: P.muted }}>
          {kommend.length > 0 && letzter
            ? `${kommend.length} Artikel geplant bis ${datumText(letzter, true)}.`
            : "Im Moment ist kein Artikel geplant. Neue Themen gibst du im Themenplan frei."}
        </p>
        {kommend.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            {kommend.slice(0, 8).map((e) => (
              <div
                key={e.schluessel}
                style={{
                  border: `1px solid ${P.border}`,
                  borderRadius: 12,
                  padding: 14,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}
                >
                  <b>{datumText(e.tag!)}</b>
                  <span style={{ color: P.dim }}>
                    {e.modus === "refresh"
                      ? "Überarbeitung"
                      : (ARTIKELTYP_TEXT[e.typ ?? ""] ?? "Artikel")}
                  </span>
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 700, overflowWrap: "anywhere", flex: 1 }}>
                  {e.titel}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    fontSize: 12.5,
                    color: P.muted,
                  }}
                >
                  <span>{e.volume != null ? `${zahl(e.volume)} Suchen/Monat` : ""}</span>
                  {e.difficulty != null && <Schwierigkeit wert={e.difficulty} />}
                </div>
              </div>
            ))}
          </div>
        )}
      </Block>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 16,
          alignItems: "start",
        }}
      >
        <Block
          titel="Letzte Aktivität"
          rechts={
            (events?.length ?? 0) > 5 ? (
              <button type="button" onClick={() => setAlle(true)} style={verweisStil}>
                Alle anzeigen
              </button>
            ) : undefined
          }
        >
          {events === null ? (
            <p style={{ margin: 0, color: P.dim, fontSize: 14 }}>Wird geladen…</p>
          ) : events.length === 0 ? (
            <p style={{ margin: 0, color: P.muted, fontSize: 14 }}>Noch keine Aktivität.</p>
          ) : (
            <ul style={{ listStyle: "none", margin: "-10px 0 0", padding: 0 }}>
              {events.slice(0, 5).map((e) => (
                <AktivitaetZeile key={e.id} e={e} />
              ))}
            </ul>
          )}
        </Block>

        {schritteBereit && erledigt < schritte.length && (
          <Block
            titel="Erste Schritte"
            rechts={
              <span style={{ fontSize: 13, fontWeight: 700, color: P.muted }}>
                {erledigt} von {schritte.length}
              </span>
            }
          >
            <div
              role="progressbar"
              aria-label="Erste Schritte"
              aria-valuemin={0}
              aria-valuemax={schritte.length}
              aria-valuenow={erledigt}
              style={{ height: 6, borderRadius: 99, background: "rgba(43,0,51,.07)" }}
            >
              <div
                style={{
                  width: `${(erledigt / schritte.length) * 100}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: P.grad,
                }}
              />
            </div>
            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              {schritte.map((s) => (
                <li
                  key={s.text}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    minHeight: 40,
                    fontSize: 14,
                    color: s.fertig ? P.muted : P.text,
                    fontWeight: s.fertig ? 500 : 700,
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 99,
                      flexShrink: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#fff",
                      background: s.fertig ? P.green : "transparent",
                      border: s.fertig ? "none" : `2px solid ${P.input}`,
                    }}
                  >
                    {s.fertig ? "✓" : ""}
                  </span>
                  <span style={{ flex: 1 }}>
                    {s.text}
                    <span style={{ position: "absolute", left: -9999 }}>
                      {s.fertig ? " (erledigt)" : " (offen)"}
                    </span>
                  </span>
                  {!s.fertig && s.href && (agentur || !s.href.includes("/6?")) && (
                    <a href={s.href} style={{ ...verweisStil, fontSize: 13.5 }}>
                      Öffnen
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>

      {alle && events && <AktivitaetDialog events={events} zu={() => setAlle(false)} />}
    </div>
  );
}
