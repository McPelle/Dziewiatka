// Stroje reprezentacji (Polska i rywale) dla podglądu i meczu: komplety z pola z danych (prawdziwe, 2026) + 3 komplety bramkarskie
// i wybór kompletów kontrastujących w meczu (jak dobierzStroje dla klubów: gospodarz w domowym, gość w pierwszym niezlewającym się;
// bramkarze kontrastują z obiema drużynami i ze sobą — Przepisy gry, prawidło 4). Bez logo producentów i bez reklam
// (reprezentacje: zakaz reklam na strojach — UEFA Equipment Regulations art. 26.02; naszywki rozgrywek — generatorNaszywek).
import type { KatZ, ReprezentacjaZ } from "../../engine/reprezentacjeZagraniczne";
import { kompletyZ, type KompletGry } from "../../engine/reprezentacjeZagraniczne";
import { roznicaKolorow, zlewaSieBr, zapasowyBr, type Kit } from "../strojeDane";
import { BRAMKARSKIE_KADR } from "../../data/reprezentacje-zagraniczne/bramkarskie";
import { kolnierzeKadry } from "../../engine/generatorKolnierzy/kadry";

/** Paleta typowych kompletów bramkarskich (barwy używane przez producentów w kolekcjach bramkarskich). */
const PALETA_BR: [string, string][] = [["#1f1f24", "#9ad13a"], ["#f2d21b", "#16161a"], ["#2db84c", "#0c3b1c"], ["#ff6a13", "#1a1a1a"], ["#6a2bb8", "#f2f2f2"],
  ["#1c9bd8", "#0a2a4a"], ["#e5457b", "#1a1a1a"], ["#8a8f98", "#1a1a1a"], ["#c8ff3a", "#1a1a1a"], ["#0d6b6b", "#e8f6f6"], ["#b0122d", "#f3f3f3"], ["#ffffff", "#2a2a2a"]];
const hasz = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** 3 komplety bramkarskie: najpierw prawdziwe (data/reprezentacje-zagraniczne/bramkarskie), brakujące do trzech GENEROWANE (oznaczone) — w barwach,
 *  które odróżniają się od kompletów z pola i od pozostałych bramkarskich. */
export function bramkarzeZ(kraj: string, pole: KompletGry[], kat: string = "A"): KompletGry[] {
  const h = hasz(kraj), out: KompletGry[] = (BRAMKARSKIE_KADR[kraj] ?? []).slice(0, 3).map(([b, d, s, g], i) => ({ nazwa: `Bramkarski ${i + 1}`, baza: b, dodatek: d, wzor: "jednolity", spodenki: s, getry: g, zrodlo: "realny" }));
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
  // KROK 1 „stroje ULTRA” (IFAB prawidło 4): bramkarz odróżnia się od OBU drużyn — ten sam próg co w meczach klubów (zlewaSieBr);
  // drugi bramkarz najlepiej w innym kolorze; gdy żaden z 3 kompletów nie pasuje — zapasowa koszulka bramkarska (jak w klubach)
  const para = paraBramkarzyZ(bd, bg, [d, g]), brDom = para?.[0] ?? bramkarzMeczuZ(bd, [d, g], [], dom.kraj), brGosc = para?.[1] ?? bramkarzMeczuZ(bg, [d, g], [brDom], gosc.kraj);
  return { dom: d, gosc: g, brDom, brGosc, uwagi };
}

/** Komplet gry → Kit (porównania kolorów strojeDane: wzory obręczy/szarfy/połówek jako wzorSvg). */
export function kitZKompletuGry(k: Pick<KompletGry, "nazwa" | "baza" | "dodatek" | "wzor" | "spodenki" | "getry">): Kit {
  const prosty = k.wzor === "jednolity" || k.wzor === "pasy" || k.wzor === "rekaw";
  return { nazwa: k.nazwa, baza: k.baza, dodatek: k.dodatek, wzor: prosty ? (k.wzor as Kit["wzor"]) : "jednolity", ...(prosty ? {} : { wzorSvg: k.wzor as Kit["wzorSvg"] }), spodenki: k.spodenki, getry: k.getry };
}
/** Obaj bramkarze meczu: pierwsza para kompletów (w kolejności użycia), w której każdy odróżnia się od obu drużyn i od drugiego bramkarza;
 *  gdy takiej nie ma — null i każdy osobno (bramkarzMeczuZ): drużyny mają pierwszeństwo, bramkarz z bramkarzem „tylko, gdy da się uniknąć”. */
export function paraBramkarzyZ<A extends KompletGry, B extends KompletGry>(bd: A[], bg: B[], pola: Parameters<typeof bramkarzMeczuZ>[1]): [A, B] | null {
  const P = pola.map(kitZKompletuGry), wolne = <T extends KompletGry>(L: T[]) => L.filter((b) => !P.some((p) => zlewaSieBr(kitZKompletuGry(b), p))), D = wolne(bd), G = wolne(bg);
  for (let s = 0; s < D.length + G.length - 1; s++) for (let i = 0; i <= s; i++) { const a = D[i], b = G[s - i]; if (a && b && !zlewaSieBr(kitZKompletuGry(b), kitZKompletuGry(a))) return [a, b]; }
  return null;
}
/** Bramkarz kadry na mecz (Prawidło 4): pierwszy z 3 kompletów, który nie zlewa się z żadną drużyną z pola (`pola`) — spośród nich
 *  najlepiej różny od drugiego bramkarza (`inni`); gdy żaden — zapasowa koszulka bramkarska w kolorze odmiennym od wszystkich. */
export function bramkarzMeczuZ<T extends KompletGry>(lista: T[], pola: Pick<KompletGry, "nazwa" | "baza" | "dodatek" | "wzor" | "spodenki" | "getry">[], inni: Pick<KompletGry, "nazwa" | "baza" | "dodatek" | "wzor" | "spodenki" | "getry">[], kraj: string): T | KompletGry {
  const P = pola.map(kitZKompletuGry), I = inni.map(kitZKompletuGry);
  const ok = (b: KompletGry) => !P.some((p) => zlewaSieBr(kitZKompletuGry(b), p));
  const dobry = lista.find((b) => ok(b) && !I.some((x) => zlewaSieBr(kitZKompletuGry(b), x))) ?? lista.find(ok);
  if (dobry) return dobry;
  const baza = lista[0] ?? { nazwa: "Bramkarski", baza: "#c6ff00", dodatek: "#1a1a1a", wzor: "jednolity" as const, spodenki: "#c6ff00", getry: "#c6ff00", zrodlo: "generowany" as const };
  const z = zapasowyBr(kitZKompletuGry(baza), [...P, ...I], kraj);
  return { ...baza, nazwa: "Bramkarski zapasowy", baza: z.baza, dodatek: z.dodatek, wzor: "rekaw", spodenki: z.baza, getry: z.baza, zrodlo: "generowany" };
}
