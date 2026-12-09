// Stroje reprezentacji (Polska i rywale) dla podglądu i meczu: komplety z pola z danych (prawdziwe, 2026) + 3 komplety bramkarskie
// i wybór kompletów kontrastujących w meczu (jak dobierzStroje dla klubów: gospodarz w domowym, gość w pierwszym niezlewającym się;
// bramkarze kontrastują z obiema drużynami i ze sobą — Przepisy gry, prawidło 4). Bez logo producentów i bez reklam
// (reprezentacje: zakaz reklam na strojach — UEFA Equipment Regulations art. 26.02; naszywki rozgrywek — generatorNaszywek).
import type { KatZ, ReprezentacjaZ } from "../../engine/reprezentacjeZagraniczne";
import { kompletyZ, type KompletGry } from "../../engine/reprezentacjeZagraniczne";
import { roznicaKolorow } from "../strojeDane";
import { kolnierzeKadry } from "../../engine/generatorKolnierzy/kadry";

/** Paleta typowych kompletów bramkarskich (barwy używane przez producentów w kolekcjach bramkarskich). */
const PALETA_BR: [string, string][] = [["#1f1f24", "#9ad13a"], ["#f2d21b", "#16161a"], ["#2db84c", "#0c3b1c"], ["#ff6a13", "#1a1a1a"], ["#6a2bb8", "#f2f2f2"],
  ["#1c9bd8", "#0a2a4a"], ["#e5457b", "#1a1a1a"], ["#8a8f98", "#1a1a1a"], ["#c8ff3a", "#1a1a1a"], ["#0d6b6b", "#e8f6f6"], ["#b0122d", "#f3f3f3"], ["#ffffff", "#2a2a2a"]];
const hasz = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** 3 komplety bramkarskie kontrastujące z kompletami z pola (i ze sobą). Źródła publicznego brak → GENEROWANE (oznaczone). */
export function bramkarzeZ(kraj: string, pole: KompletGry[], kat: string = "A"): KompletGry[] {
  const h = hasz(kraj), out: KompletGry[] = [];
  for (let i = 0; i < PALETA_BR.length && out.length < 3; i++) {
    const [b, d] = PALETA_BR[(h + i * 5) % PALETA_BR.length];
    if (pole.some((p) => roznicaKolorow(p.baza, b) < 150) || out.some((o) => roznicaKolorow(o.baza, b) < 150)) continue;
    out.push({ nazwa: `Bramkarski ${out.length + 1}`, baza: b, dodatek: d, wzor: "jednolity", spodenki: b, getry: b, zrodlo: "generowany" });
  }
  const kody = kolnierzeKadry(kraj, kat, out.map((o) => ({ rola: "br", baza: o.baza, dodatek: o.dodatek }))); // kołnierze bramkarzy (#1155)
  return out.map((o, i) => ({ ...o, kolnierz: kody[i] }));
}

export interface StrojeMeczuZ { dom: KompletGry; gosc: KompletGry; brDom: KompletGry; brGosc: KompletGry; uwagi: string[] }

/** Wybór strojów na mecz reprezentacji (gospodarz → gość): domowy gospodarza, gość w pierwszym kontrastującym; bramkarze — kontrast. */
export function strojeMeczuZ(dom: { r: ReprezentacjaZ | null; kraj: string }, gosc: { r: ReprezentacjaZ | null; kraj: string }, kat: KatZ): StrojeMeczuZ | null {
  const pd = dom.r ? kompletyZ(dom.r, kat) : [], pg = gosc.r ? kompletyZ(gosc.r, kat) : [];
  if (!pd.length || !pg.length) return null;
  const uwagi: string[] = [];
  const d = pd[0];
  const g = pg.find((k) => roznicaKolorow(k.baza, d.baza) >= 140 && roznicaKolorow(k.spodenki, d.spodenki) >= 60) ?? pg.find((k) => roznicaKolorow(k.baza, d.baza) >= 140) ?? pg[pg.length - 1];
  if (g !== pg[0]) uwagi.push(`${gosc.kraj} gra w komplecie „${g.nazwa}” — domowy zlewa się z kompletem gospodarzy.`);
  const bd = bramkarzeZ(dom.kraj, pd, kat), bg = bramkarzeZ(gosc.kraj, pg, kat);
  const ok = (b: KompletGry, inny?: KompletGry) => roznicaKolorow(b.baza, d.baza) >= 150 && roznicaKolorow(b.baza, g.baza) >= 150 && (!inny || roznicaKolorow(b.baza, inny.baza) >= 150);
  const brDom = bd.find((b) => ok(b)) ?? bd[0];
  const brGosc = bg.find((b) => ok(b, brDom)) ?? bg[0];
  return { dom: d, gosc: g, brDom, brGosc, uwagi };
}
