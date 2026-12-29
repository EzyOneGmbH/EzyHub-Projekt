// Search-Console-Bericht «Generative KI» (KI-Übersichten + KI-Modus) live aus
// der API: searchAnalytics/query mit scope GENERATIVE_AI (seit 12/2026).
import type { KiImport, KiTag, KiZeile } from "@/lib/gsc-ki-import";
import { landName } from "@/lib/seoHistLaender";
import { gscRows } from "./gsc.server";

export type KiLive = {
  tage: KiTag[];
  historie: { von: string; bis: string; anzahl: number } | null;
  import: Omit<KiImport, "dateien">;
};

type Zeitraum = { von: string; bis: string };

const GERAETE: Record<string, string> = { desktop: "Computer", mobile: "Mobil", tablet: "Tablet" };

// ISO 3166-1 alpha-3 (so liefert GSC die Länder) → alpha-2 für Intl.DisplayNames
const ALPHA3 =
  "abwAW afgAF agoAO aiaAI alaAX albAL andAD areAE argAR armAM asmAS ataAQ atfTF atgAG " +
  "ausAU autAT azeAZ bdiBI belBE benBJ besBQ bfaBF bgdBD bgrBG bhrBH bhsBS bihBA blmBL " +
  "blrBY blzBZ bmuBM bolBO braBR brbBB brnBN btnBT bvtBV bwaBW cafCF canCA cckCC cheCH " +
  "chlCL chnCN civCI cmrCM codCD cogCG cokCK colCO comKM cpvCV criCR cubCU cuwCW cxrCX " +
  "cymKY cypCY czeCZ deuDE djiDJ dmaDM dnkDK domDO dzaDZ ecuEC egyEG eriER eshEH espES " +
  "estEE ethET finFI fjiFJ flkFK fraFR froFO fsmFM gabGA gbrGB geoGE ggyGG ghaGH gibGI " +
  "ginGN glpGP gmbGM gnbGW gnqGQ grcGR grdGD grlGL gtmGT gufGF gumGU guyGY hkgHK hmdHM " +
  "hndHN hrvHR htiHT hunHU idnID imnIM indIN iotIO irlIE irnIR irqIQ islIS isrIL itaIT " +
  "jamJM jeyJE jorJO jpnJP kazKZ kenKE kgzKG khmKH kirKI knaKN korKR kwtKW laoLA lbnLB " +
  "lbrLR lbyLY lcaLC lieLI lkaLK lsoLS ltuLT luxLU lvaLV macMO mafMF marMA mcoMC mdaMD " +
  "mdgMG mdvMV mexMX mhlMH mkdMK mliML mltMT mmrMM mneME mngMN mnpMP mozMZ mrtMR msrMS " +
  "mtqMQ musMU mwiMW mysMY mytYT namNA nclNC nerNE nfkNF ngaNG nicNI niuNU nldNL norNO " +
  "nplNP nruNR nzlNZ omnOM pakPK panPA pcnPN perPE phlPH plwPW pngPG polPL priPR prkKP " +
  "prtPT pryPY psePS pyfPF qatQA reuRE rouRO rusRU rwaRW sauSA sdnSD senSN sgpSG sgsGS " +
  "shnSH sjmSJ slbSB sleSL slvSV smrSM somSO spmPM srbRS ssdSS stpST surSR svkSK svnSI " +
  "sweSE swzSZ sxmSX sycSC syrSY tcaTC tcdTD tgoTG thaTH tjkTJ tklTK tkmTM tlsTL tonTO " +
  "ttoTT tunTN turTR tuvTV twnTW tzaTZ ugaUG ukrUA umiUM uryUY usaUS uzbUZ vatVA vctVC " +
  "venVE vgbVG virVI vnmVN vutVU wlfWF wsmWS yemYE zafZA zmbZM zweZW xkkXK";
const ALPHA2 = new Map(ALPHA3.split(" ").map((x) => [x.slice(0, 3), x.slice(3)]));

export function geraetName(key: string): string {
  return GERAETE[key.toLowerCase()] || key;
}

export function landNameAusGsc(key: string): string {
  const k = key.toLowerCase();
  if (k === "zzz") return "Unbekannte Region";
  const a2 = ALPHA2.get(k);
  return a2 ? landName(a2) : key;
}

/** Zeilen beider Zeiträume je Schlüssel zusammenführen, meiste Impressionen zuerst. */
export function mitVergleich(
  aktuell: Array<{ key: string; imp: number }>,
  vorher: Array<{ key: string; imp: number }> | null,
): KiZeile[] {
  const out = new Map<string, KiZeile>();
  for (const z of aktuell) out.set(z.key, { key: z.key, imp: z.imp, impPrev: vorher ? 0 : null });
  for (const z of vorher || [])
    out.set(z.key, { key: z.key, imp: out.get(z.key)?.imp ?? 0, impPrev: z.imp });
  return [...out.values()].sort(
    (a, b) => b.imp - a.imp || (b.impPrev || 0) - (a.impPrev || 0) || a.key.localeCompare(b.key),
  );
}

/** KI-Bericht einer Property für einen Zeitraum, optional mit Vergleich. */
export async function ladeKiLive(o: {
  site: string;
  accessToken: string;
  startDate: string;
  endDate: string;
  vergleich?: Zeitraum | null;
  fetchImpl?: typeof fetch;
}): Promise<KiLive> {
  const lade = async (dim: string, z: Zeitraum, name = (k: string) => k) =>
    (
      await gscRows({
        site: o.site,
        accessToken: o.accessToken,
        startDate: z.von,
        endDate: z.bis,
        fetchImpl: o.fetchImpl,
        filter: { scope: "GENERATIVE_AI" },
        dimensions: [dim],
      })
    ).rows.map((r) => ({ key: name(String(r.keys?.[0] ?? "")), imp: Number(r.impressions) || 0 }));
  const beide = (dim: string, name?: (k: string) => string) =>
    Promise.all([
      lade(dim, { von: o.startDate, bis: o.endDate }, name),
      o.vergleich ? lade(dim, o.vergleich, name) : Promise.resolve(null),
    ]);

  const [seiten, laender, geraete, datum] = await Promise.all([
    beide("page"),
    beide("country", landNameAusGsc),
    beide("device", geraetName),
    beide("date"),
  ]);

  // Map: überlappende Zeiträume dürfen keinen Tag doppelt zählen
  const jeTag = new Map([...(datum[1] || []), ...datum[0]].map((z) => [z.key, z.imp]));
  const tage = [...jeTag]
    .map(([d, imp]) => ({ datum: d, imp }))
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const summe = (z: Array<{ imp: number }>) => z.reduce((s, x) => s + x.imp, 0);

  return {
    tage,
    // Auch ohne Einblendungen gesetzt: 0 ist hier ein Messwert, keine Lücke
    historie: {
      von: tage[0]?.datum ?? o.startDate,
      bis: tage[tage.length - 1]?.datum ?? o.endDate,
      anzahl: tage.length,
    },
    import: {
      tabellen: {
        page: mitVergleich(...seiten),
        country: mitVergleich(...laender),
        device: mitVergleich(...geraete),
        date: datum[0]
          .map((z) => ({ key: z.key, imp: z.imp, impPrev: null }))
          .sort((a, b) => a.key.localeCompare(b.key)),
      },
      startDate: o.startDate,
      endDate: o.endDate,
      compareStart: o.vergleich?.von ?? null,
      compareEnd: o.vergleich?.bis ?? null,
      totalImp: summe(datum[0]),
      totalImpPrev: datum[1] ? summe(datum[1]) : null,
    },
  };
}
