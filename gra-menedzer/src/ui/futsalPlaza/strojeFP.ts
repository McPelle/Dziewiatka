// 2.2.0 UBIÓR: stroje meczu hali i plaży z TEGO SAMEGO doboru co 11 × 11 (strojeDane.dobierzStroje → strojSedziego3d.zKompletemSedziow):
// drużyny, obaj bramkarze i sędziowie w kolorach, które się odróżniają. Dotąd scena brała barwy klubów wprost (goście w drugiej barwie
// tylko przy identycznym odcieniu — dwa niebieskie kluby grały w niebieskim), bramkarze mieli stałą żółtą i zieloną koszulkę (żółty
// bramkarz żółtych drużyn), a sędziowie nie widzieli strojów meczu.
// Źródła: FIFA Futsal Laws of the Game 2025-26, Law 4 pkt 3 (kolory drużyn, bramkarzy i sędziów rozróżnialne; zawodnik zastępujący
// bramkarza — koszulka bramkarska z WŁASNYM numerem, regulamin może wymagać tego samego koloru co podstawowy bramkarz: pkt 6);
// Beach Soccer Laws 2024/25, Law 4 (te same zasady kolorów). Komplety klubów bez danych — z barw klubu (kity: MODEL, jak w 11 × 11).
import { KOMPLETY_2026, strojeRywala, type StrojRywala } from "../../engine/generatorReprezentacji";
import { uzupelnijDo3, type KompletZ } from "../../engine/reprezentacjeZagraniczne/komplety3";
import type { KompletGry } from "../../engine/klubyEuropejskieRealne";
import type { Klub } from "../../engine/types";
import { zmieniajacyStrojFP } from "../../engine/futsalPlaza/komplety";
import { STROJE_HALI, STROJE_PLAZY, type StrojHali } from "../../data/strojeHali";
import { dobierzStroje, kity, roznicaKolorow, type Kit, type Wzor } from "../strojeDane";
import { kodKadry } from "../reprezentacje/herbFederacji";
import { bramkarzeZ } from "../reprezentacje/strojeReprezentacji";
import { zKompletemSedziow } from "../three/strojSedziego3d";

const wz = (w?: string): Wzor => (w === "pasy" || w === "rekaw" ? w : "jednolity");
/** Wzór kompletu kadry: prosty w `wzor`, bogatszy (szachownica Chorwacji, obręcze, szarfa, połówki) w `wzorSvg` — jak w 11 × 11, żeby doszedł na koszulkę. */
const wzory = (w?: string): Pick<Kit, "wzor" | "wzorSvg"> => ({ wzor: wz(w), ...(w && w !== wz(w) ? { wzorSvg: w as Kit["wzorSvg"] } : {}) });
/** Komplety kadry („Polska”, „Hiszpania U-19”, „Portugalia (kobiety)”) — te same dane co mecz reprezentacji 11 × 11; null — to nie kadra. */
export function kompletyKadryFP(nazwa: string): { pole: Kit[]; bramkarz: Kit[] } | null {
  if (!kodKadry(nazwa)) return null;
  const kraj = nazwa.trim().replace(/\s*\((kobiety|K)\)$/i, "").replace(/\s+U-?\d{2}$/i, "").trim();
  if (kraj === "Polska") { const k = KOMPLETY_2026.map((x) => ({ br: !!x.bramkarz, kit: { nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, ...wzory(x.wzor), spodenki: x.spodenki, getry: x.getry } as Kit })); return { pole: k.filter((x) => !x.br).map((x) => x.kit), bramkarz: k.filter((x) => x.br).map((x) => x.kit) }; }
  const sr = strojeRywala(kraj, "A"), kit = (r: StrojRywala, n: string): Kit => ({ nazwa: n, baza: r.baza, dodatek: r.dodatek ?? r.spodenki, ...wzory(r.wzor), spodenki: r.spodenki, getry: r.getry ?? r.baza });
  const pole = [kit(sr.dom, "Domowy"), ...(sr.wyj ? [kit(sr.wyj, "Wyjazdowy")] : []), ...(sr.trzeci ? [kit(sr.trzeci, "Trzeci")] : [])];
  // 2.3.0: zawsze 3 komplety z pola — kadra bez danych (albo mecz otwarty, zanim się wczytały) dostaje rezerwowy tą samą regułą co kadry 11 × 11
  if (pole.length < 3) for (const r of uzupelnijDo3<KompletZ>(kraj, pole.map((k, i) => ({ koszulka: k.baza, spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza, kolor2: k.dodatek, rodzaj: (["domowy", "wyjazdowy"] as const)[i] })), [])) if (r.generowany) pole.push({ nazwa: "Rezerwowy", baza: r.koszulka, dodatek: r.kolor2 ?? r.spodenki, wzor: "jednolity", spodenki: r.spodenki, getry: r.getry, bezZrodla: true });
  const br = sr.bramkarze?.length ? sr.bramkarze.map((b, i) => kit(b, `Bramkarski ${i + 1}`)) : bramkarzeZ(kraj, pole.map((p) => ({ ...p, zrodlo: "realny" }) as unknown as KompletGry), "A").map((b) => ({ nazwa: b.nazwa, baza: b.baza, dodatek: b.dodatek, ...wzory(b.wzor), spodenki: b.spodenki, getry: b.getry }) as Kit);
  return { pole, bramkarz: br };
}
/** Komplety klubu na hali albo na plaży: najpierw prawdziwe (data/strojeHali), potem do 3 + 3 z doboru 11 × 11 — bez kompletów w barwie, którą klub już ma. */
export function kompletyKlubuFP(nazwa: string, dysc?: "futsal" | "plaza"): ReturnType<typeof kity> {
  const k = kity({ nazwa }), r = (dysc === "plaza" ? STROJE_PLAZY : STROJE_HALI)[nazwa]; if (!r) return k;
  const NAZWY = ["Domowy", "Wyjazdowy", "Trzeci"], ROLE = ["dom", "wyj", "trzeci"] as const;
  const zbierz = (mam: readonly StrojHali[], reszta: Kit[], br: boolean): Kit[] => {
    const o = mam.map(([baza, dodatek, spodenki, getry, w], i): Kit => ({ nazwa: br ? `Bramkarski ${i + 1}` : NAZWY[i], baza, dodatek, wzor: w === "rekaw" || w === "pasy" ? w : "jednolity", ...(w === "prazki" || w === "pasSrodek" ? { wzorSvg: w } : {}), spodenki, getry, kolnierz: reszta[i]?.kolnierz, rola: br ? "br" : ROLE[i], prawdziwy: true }));
    for (const x of [...reszta.filter((q) => o.every((y) => roznicaKolorow(y.baza, q.baza) > 150)), ...reszta]) if (o.length < 3 && !o.some((y) => y.baza === x.baza)) o.push({ ...x, nazwa: br ? `Bramkarski ${o.length + 1}` : NAZWY[o.length], rola: br ? "br" : ROLE[o.length] });
    return o;
  };
  return { pole: zbierz(r.pole, k.pole, false), bramkarz: zbierz(r.bramkarz, k.bramkarz, true) };
}
/** Stroje meczu hali / plaży; bramkarze i sędziowie odróżnialni. Przy podobnych barwach w futsalu klubów strój zmienia GOSPODARZ
 *  (regulamin Futsal Ekstraklasy art. 32.1 b — komplety.zmieniajacyStrojFP), goście grają w swoim podstawowym; na plaży i w meczach kadr
 *  gospodarz gra w domowym, a komplet dobiera gość. */
export function strojeMeczuFP(nazwy: [string, string], liga: string, poziom: number, dysc?: "futsal" | "plaza"): ReturnType<typeof zKompletemSedziow> | undefined {
  try {
    const [a, b] = nazwy.map((nazwa) => ({ nazwa }) as Klub), k = nazwy.map((n) => kompletyKadryFP(n) ?? kompletyKlubuFP(n, dysc)) as [ReturnType<typeof kity>, ReturnType<typeof kity>];
    const kadry = nazwy.some((n) => !!kodKadry(n));
    if (dysc && !kadry && zmieniajacyStrojFP({ dysc }) === "a") {
      const o = dobierzStroje(b, a, "gosc", [0, 0], [k[1], k[0]]); // role odwrócone: goście ogłaszają strój, gospodarz się dostosowuje
      return zKompletemSedziow({ ...o, dom: o.gosc, gosc: o.dom, wyborDom: o.wyborGosc, wyborGosc: o.wyborDom, uwagi: [] }, liga, poziom);
    }
    // gość zaczyna od wyjazdowego; gdy wyjazdowy jest tylko z doboru, a domowy prawdziwy — najpierw próbuje prawdziwego
    const g = k[1].pole; if (g[0]?.prawdziwy && g[1] && !g[1].prawdziwy) k[1] = { ...k[1], pole: [g[1], g[0], ...g.slice(2)] };
    return zKompletemSedziow(dobierzStroje(a, b, "dom", undefined, k), liga, poziom, kadry ? "mistrzostwa świata" : undefined);
  } catch { return undefined; } // błąd danych: scena wraca do barw klubów, mecz się nie zatrzymuje
}
/** Komplet lotnego bramkarza (futsal): koszulka bramkarska, spodenki i getry drużyny — termo w kolorze tej koszulki, lajkry w kolorze tych spodenek. */
export function kitLotnegoFP<K extends { baza: string; dodatek: string; spodenki?: string; getry?: string }>(d: { pole: K; br: K }): K {
  return { ...d.br, spodenki: d.pole.spodenki ?? d.pole.dodatek, getry: d.pole.getry ?? d.pole.baza };
}
