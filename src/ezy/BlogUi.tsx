// Gemeinsame UI-Bausteine des Blog-Assistenten. Eigene Datei, damit die
// Schritt-Module nicht zirkulär aus BlogEinrichtung importieren (TDZ-Fehler
// «Cannot access before initialization» im Produktions-Bundle).
import { useEffect, useState, type ReactNode } from "react";
import { P, TON, artikelStatus } from "@/ezy/blogBasis";

// ── Bausteine ───────────────────────────────────────────────────────────────

export function Titel({ a, b }: { a: string; b: string }) {
  return (
    <h1
      style={{
        fontSize: "clamp(26px, 5vw, 34px)",
        lineHeight: 1.15,
        margin: "0 0 28px",
        fontWeight: 700,
        textWrap: "balance" as any,
      }}
    >
      <span style={{ color: P.text, display: "block" }}>{a}</span>
      <span style={{ color: P.zweitzeile, display: "block" }}>{b}</span>
    </h1>
  );
}

export function Karte({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <section
      style={{
        background: P.card,
        borderRadius: 18,
        boxShadow: P.shadow,
        padding: "22px 22px",
        display: "flex",
        flexDirection: "column",
        gap: 16,
        ...style,
      }}
    >
      {children}
    </section>
  );
}

export function Feld({
  label,
  hilfe,
  children,
  id,
}: {
  label: string;
  hilfe?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label htmlFor={id} style={{ fontSize: 13, fontWeight: 700, color: P.text }}>
        {label}
      </label>
      {children}
      {hilfe && <div style={{ fontSize: 12, color: P.dim }}>{hilfe}</div>}
    </div>
  );
}

export function Knopf({
  children,
  onClick,
  art = "primaer",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  art?: "primaer" | "sekundaer" | "text";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const basis: React.CSSProperties = {
    minHeight: 44,
    padding: "0 22px",
    borderRadius: 99,
    fontSize: 15,
    fontWeight: 700,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.55 : 1,
    fontFamily: "inherit",
  };
  const stil: Record<string, React.CSSProperties> = {
    primaer: { ...basis, border: "none", background: P.grad, color: "#fff" },
    sekundaer: { ...basis, border: `1px solid ${P.input}`, background: "#fff", color: P.text },
    text: { ...basis, border: "none", background: "transparent", color: P.muted, padding: "0 8px" },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={stil[art]}>
      {children}
    </button>
  );
}

export function Hinweis({
  children,
  ton = "info",
}: {
  children: ReactNode;
  ton?: "info" | "fehler" | "ok";
}) {
  const f =
    ton === "fehler"
      ? [P.redDim, P.red]
      : ton === "ok"
        ? [P.greenDim, P.green]
        : [P.accentDim, P.accent];
  return (
    <div
      role={ton === "fehler" ? "alert" : undefined}
      style={{
        background: f[0],
        color: ton === "info" ? P.muted : f[1],
        borderRadius: 12,
        padding: "10px 14px",
        fontSize: 13.5,
      }}
    >
      {children}
    </div>
  );
}

export function Chip({
  children,
  onRemove,
  ton = "neutral",
  title,
}: {
  children: ReactNode;
  onRemove?: () => void;
  ton?: "neutral" | "offen";
  title?: string;
}) {
  return (
    <span
      title={title}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 6px 6px 12px",
        borderRadius: 99,
        fontSize: 13.5,
        background: ton === "offen" ? P.orangeDim : P.accentDim,
        color: P.text,
        border: ton === "offen" ? `1px dashed ${P.orange}` : "1px solid transparent",
      }}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Entfernen"
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            width: 28,
            height: 28,
            borderRadius: 99,
            color: P.muted,
            fontSize: 16,
          }}
        >
          ×
        </button>
      )}
    </span>
  );
}

export function Favicon({ domain, size = 18 }: { domain: string; size?: number }) {
  const [weg, setWeg] = useState(false);
  useEffect(() => setWeg(false), [domain]);
  if (!domain || weg) return null;
  return (
    <img
      src={`https://${domain}/favicon.ico`}
      alt=""
      width={size}
      height={size}
      onError={() => setWeg(true)}
      style={{ borderRadius: 4, flexShrink: 0 }}
    />
  );
}

export function Fuss({
  zurueck,
  weiter,
  weiterText = "Weiter",
  weiterAus,
  busy,
}: {
  zurueck?: () => void;
  weiter?: () => void;
  weiterText?: string;
  weiterAus?: boolean;
  busy?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        marginTop: 28,
        flexWrap: "wrap",
      }}
    >
      <div>
        {zurueck && (
          <Knopf art="text" onClick={zurueck}>
            ← Zurück
          </Knopf>
        )}
      </div>
      {weiter && (
        <Knopf onClick={weiter} disabled={weiterAus || busy}>
          {busy ? "Speichert…" : weiterText}
        </Knopf>
      )}
    </div>
  );
}

export function StatusMarke({
  status,
  agentur,
  geprueft,
}: {
  status: string;
  agentur: boolean;
  geprueft: boolean;
}) {
  const s = artikelStatus(status, { agentur, geprueft });
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 26,
        padding: "0 10px",
        borderRadius: 99,
        fontSize: 12.5,
        fontWeight: 700,
        color: s.farbe,
        background: s.grund,
        whiteSpace: "nowrap",
      }}
    >
      {s.text}
    </span>
  );
}

/** Umschalter mit zwei bis fünf Segmenten (Unter-Tabs, Zeitraum, Ansicht). */
export function Segmente<T extends string>({
  wert,
  optionen,
  onChange,
  label,
  klein,
}: {
  wert: T;
  optionen: { id: T; label: string }[];
  onChange: (id: T) => void;
  label: string;
  klein?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{
        display: "inline-flex",
        maxWidth: "100%",
        overflowX: "auto",
        background: "rgba(43,0,51,.05)",
        borderRadius: 12,
        padding: 3,
        gap: 2,
      }}
    >
      {optionen.map((o) => {
        const an = o.id === wert;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={an}
            onClick={() => onChange(o.id)}
            style={{
              minHeight: klein ? 38 : 44,
              padding: klein ? "0 12px" : "0 16px",
              border: "none",
              borderRadius: 10,
              background: an ? "#fff" : "transparent",
              boxShadow: an ? "0 1px 3px rgba(43,0,51,.10)" : "none",
              color: an ? P.text : P.muted,
              fontSize: klein ? 13 : 14,
              fontWeight: an ? 700 : 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
              fontFamily: "inherit",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Karte mit Kopfzeile: Titel links, Aktionen rechts. */
export function Block({
  titel,
  rechts,
  children,
  style,
}: {
  titel?: string;
  rechts?: ReactNode;
  children: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <section
      aria-label={titel}
      style={{
        background: P.card,
        borderRadius: 16,
        boxShadow: "0 1px 2px rgba(43,0,51,.04), 0 10px 28px -20px rgba(43,0,51,.16)",
        padding: "18px 20px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        minWidth: 0,
        color: P.text,
        ...style,
      }}
    >
      {(titel || rechts) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "6px 16px",
          }}
        >
          {titel && <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{titel}</h2>}
          {rechts}
        </div>
      )}
      {children}
    </section>
  );
}

/** Filter-Chip mit Anzahl (Statusfilter in Kalender und Optimierung). */
export function FilterChip({
  an,
  onClick,
  children,
  anzahl,
}: {
  an: boolean;
  onClick: () => void;
  children: ReactNode;
  anzahl?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={an}
      onClick={onClick}
      style={{
        minHeight: 44,
        padding: "0 14px",
        borderRadius: 99,
        border: `1px solid ${an ? P.accent : P.input}`,
        background: an ? P.accentDim : "#fff",
        color: an ? P.accent : P.muted,
        fontSize: 13.5,
        fontWeight: 700,
        cursor: "pointer",
        whiteSpace: "nowrap",
        fontFamily: "inherit",
      }}
    >
      {children}
      {anzahl !== undefined && (
        <span style={{ marginLeft: 6, fontWeight: 600, opacity: 0.75 }}>{anzahl}</span>
      )}
    </button>
  );
}

/** Schwierigkeit 0–100 in Worten, damit die Zahl nicht allein steht. */
export function Schwierigkeit({ wert }: { wert: number | null | undefined }) {
  if (wert === null || wert === undefined) return <span style={{ color: P.dim }}>—</span>;
  const s =
    wert <= 30
      ? { text: "Leicht", ...TON.gruen }
      : wert <= 60
        ? { text: "Mittel", ...TON.orange }
        : { text: "Schwer", ...TON.rot };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 24,
        padding: "0 9px",
        borderRadius: 99,
        fontSize: 12.5,
        fontWeight: 700,
        color: s.farbe,
        background: s.grund,
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {Math.round(wert)} · {s.text}
    </span>
  );
}
