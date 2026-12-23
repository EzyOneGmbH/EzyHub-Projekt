// Karte «Buchungen mit Promocode» im Conversions-Tab (23.12.2026, Hôtel des
// Horlogers). Zeigt alle Kanäle und erscheint nur, wenn im Zeitraum mindestens
// eine Buchung mit Code vorliegt. Daten: lib/promoBuchungen (Feld `promo`).
import { useMemo, useState } from "react";
import { promoJeCode } from "@/lib/promoBuchungen";
import { C } from "./theme";

const chf = (n) => `${Math.round(n).toLocaleString("de-CH")} CHF`;
const tag = (d) =>
  typeof d === "string" && d.length === 8
    ? `${d.slice(6, 8)}.${d.slice(4, 6)}.${d.slice(0, 4)}`
    : d;

export default function ConvPromoBuchungen({ promo }) {
  const [auswahl, setAuswahl] = useState(null);
  const codes = useMemo(() => promoJeCode(promo.buchungen), [promo.buchungen]);
  // Code nach einem Zeitraumwechsel nicht mehr vorhanden → wieder alle zeigen.
  const code = codes.some((c) => c.code === auswahl) ? auswahl : null;
  const liste = code ? promo.buchungen.filter((b) => b.code === code) : promo.buchungen;
  const umsatz = promo.buchungen.reduce((a, b) => a + b.umsatz, 0);
  const anteil = promo.gesamt.buchungen
    ? Math.round((promo.buchungen.length / promo.gesamt.buchungen) * 100)
    : 0;
  const zelle = { padding: "6px 8px" };
  const rechts = { ...zelle, textAlign: "right" };
  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 14,
        padding: 16,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, color: C.textMuted }}>
        Buchungen mit Promocode (alle Kanäle)
      </div>
      <div style={{ fontSize: 12, color: C.textDim, margin: "4px 0 12px" }}>
        {promo.buchungen.length.toLocaleString("de-CH")} von{" "}
        {promo.gesamt.buchungen.toLocaleString("de-CH")} Buchungen ({anteil}%), {chf(umsatz)} von{" "}
        {chf(promo.gesamt.umsatz)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {[{ code: null, buchungen: promo.buchungen.length, umsatz }, ...codes].map((c) => (
          <button
            key={c.code ?? "__alle"}
            type="button"
            aria-pressed={code === c.code}
            onClick={() => setAuswahl(c.code)}
            style={{
              fontSize: 12,
              fontWeight: 600,
              padding: "4px 12px",
              borderRadius: 999,
              cursor: "pointer",
              border: `1px solid ${code === c.code ? C.accent : C.border}`,
              background: code === c.code ? `${C.accent}22` : "transparent",
              color: code === c.code ? C.accent : C.textMuted,
            }}
          >
            {c.code ?? "Alle Codes"} ({c.buchungen.toLocaleString("de-CH")}) · {chf(c.umsatz)}
          </button>
        ))}
      </div>
      <div
        style={{
          overflow: "auto",
          WebkitOverflowScrolling: "touch",
          maxHeight: 400,
        }}
      >
        <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ color: C.textDim, textAlign: "left" }}>
              <th style={zelle}>Promocode</th>
              <th style={zelle}>Datum</th>
              <th style={zelle}>Buchungsnummer</th>
              <th style={zelle}>Kanal</th>
              <th style={zelle}>Quelle</th>
              <th style={rechts}>Wert</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((b) => (
              <tr key={b.nummer} style={{ borderTop: `1px solid ${C.border}` }}>
                <td style={{ ...zelle, color: C.text, fontWeight: 600 }}>{b.code}</td>
                <td style={{ ...zelle, color: C.textMuted }}>{tag(b.datum)}</td>
                <td style={{ ...zelle, color: C.textMuted }}>{b.nummer}</td>
                <td style={{ ...zelle, color: C.textMuted }}>{b.kanal || "—"}</td>
                <td style={{ ...zelle, color: C.textMuted }}>{b.quelle || "—"}</td>
                <td style={rechts}>{b.umsatz > 0 ? chf(b.umsatz) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>
        Gezählt werden Buchungen, bei denen mit einem Promocode gesucht wurde. Ob die gebuchte Rate
        damit vergünstigt war, zeigt nur das Buchungssystem.
        {promo.buchungen.some((b) => b.herkunft === "einstieg")
          ? " Ein Teil der Codes stammt aus der Adresse der Einstiegsseite; später eingegebene Codes fehlen bei diesen älteren Buchungen."
          : ""}
      </div>
    </div>
  );
}
