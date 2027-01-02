// Komplety strojów klubów (3 dla zawodników z pola + 3 bramkarskie) i dobór na mecz bez kolizji kolorów —
// tak jak przed meczem robi sędzia: gospodarz gra w wybranym komplecie, gość zakłada taki, który się nie zlewa,
// bramkarze muszą się różnić od obu drużyn, a sędzia zakłada kolor różny od wszystkich.
import { okazjaMeczu, okolicznosciowy } from "../data/strojeOkolicznosciowe";
import type { Klub } from "../engine/types";
import { barwyKlubu, hashNazwy, odcien } from "./barwy";
import { zrodloBarw } from "../data/barwy";
import { STROJE_BRAMKARZY } from "../data/strojeBramkarzy";
import { STROJE_KLUBOW } from "../data/stroje";
import { kolnierzeDruzyny, jestKodemKolnierza } from "../engine/generatorKolnierzy";
import { druzynaKlubu, wRejestrze } from "../engine/generatorKolnierzy/rejestr";
import { solKlubuWSwiecie } from "../engine/generatorKolnierzy/swiat";
import type { SolKolnierza } from "../engine/generatorKolnierzy/generator";

export type Wzor = "jednolity" | "pasy" | "rekaw";
/** Rola kompletu z pola (podpis w UI: Domowy / Wyjazdowy / Trzeci). */
export type RolaKompletu = "dom" | "wyj" | "trzeci";
/** Wzór bogatszej grafiki stroju (StrojSvg, wzorStroju): obręcze, szarfa, połówki, szachownica, prążki, gradient, tonalny nadruk. */
export type WzorSvg = "poziome" | "szarfa" | "polowki" | "szachownica" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient" | "tonalny";
/** Komplet. `wzor` (3 wzory) czyta też portret (Twarz.tsx); `wzorSvg` to bogatszy wzór grafiki stroju (StrojSvg.tsx), a
 *  `spodenki`/`getry` — kolory z danych strojów (gdy brak: spodenki w drugim kolorze, getry w kolorze koszulki). */
export interface Kit { baza: string; dodatek: string; wzor: Wzor; nazwa: string; wzorSvg?: WzorSvg; spodenki?: string; getry?: string; /** kołnierz: kod generatora kołnierzy („K1.…”, nadawany w kity) albo krój z danych ("okragly" | "v" | "polo" | "stojka") */ kolnierz?: string; /** krój z danych (podpowiedź dla generatora kołnierzy) */ kolnierzDane?: string; /** kolor numerów, kołnierza, rękawy z danych */ wyglad?: import("./three/wzorStroju").WygladKompletu;
  /** rola kompletu z pola / bramkarski */ rola?: RolaKompletu | "br"; /** komplet z prawdziwych danych (nie z generatora) */ prawdziwy?: boolean;
  /** prawdziwy strój okolicznościowy: tylko na swój mecz (data/strojeOkolicznosciowe), nie jako zwykły trzeci */ okazja?: true;
  /** komplet BEZ ŹRÓDŁA — nasz model w barwach klubu (generator), nie oryginał; dane, nie pokazujemy w UI (KROK 1 „stroje ULTRA”) */ bezZrodla?: true }

export const PODPIS_ROLI: Record<RolaKompletu, string> = { dom: "Domowy", wyj: "Wyjazdowy", trzeci: "Trzeci" };
/** Rola kompletu z podpisu w danych („Domowy 2026/27 wg …”, „Specjalny/trzeci”, „Wariant”…). */
export function rolaZNazwy(n: string): RolaKompletu | null {
  const x = n.trim().toLowerCase();
  if (/^domow/.test(x)) return "dom";
  if (/^wyjazd/.test(x)) return "wyj";
  if (/^(trzeci|specjaln|rezerw|wariant|alternat|dedyk)/.test(x)) return "trzeci";
  return null;
}

// Paleta typowych barw bramkarskich (producenci co sezon: neon, zieleń, róż, czerń, pomarańcz, fiolet, turkus, szarość…) w 3 rodzinach —
// komplety bramkarza z RÓŻNYCH rodzin (jasny/neonowy, ciemny, ciepły), żeby na każdy mecz któryś odróżniał się od obu drużyn.
const RODZINY_BR: [string, string][][] = [
  [["#c6ff00", "#1a1a1a"], ["#f1c40f", "#1a1a1a"], ["#ffb300", "#3e2723"], ["#26c6da", "#0b3a40"], ["#a7ffeb", "#004d40"], ["#ffffff", "#111111"]],
  [["#111111", "#f1c40f"], ["#5e35b1", "#d1c4e9"], ["#004d40", "#a7ffeb"], ["#1565c0", "#bbdefb"], ["#6a1b9a", "#e1bee7"], ["#37474f", "#c6ff00"]],
  [["#ff7a00", "#1a1a1a"], ["#d81b60", "#ffffff"], ["#ff4081", "#1a1a1a"], ["#b71c1c", "#ffcdd2"], ["#1b8a3a", "#0c3d1a"], ["#00a5a8", "#003d3e"], ["#7f8c8d", "#212121"], ["#8d6e63", "#1a1a1a"]],
];
const PODPIS_BR = (i: number) => `Bramkarski ${i + 1}`;
/** Stroje bramkarskie: prawdziwe (z danych) zostają, brakujące — generator: komplety z różnych rodzin barw, wyraźnie różne od siebie
 *  i od WSZYSTKICH kompletów z pola (PZPN IX/140 § 13 ust. 3 — koszulka bramkarza kontrastuje z obiema drużynami). Pierwszy
 *  („Bramkarski 1”) — ten, który odróżnia się od domowego i wyjazdowego. Podpisy: Bramkarski 1–3. */
function strojeBramkarza(nazwa: string, pole: Kit[]): Kit[] {
  const baza = nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "");
  const real = STROJE_BRAMKARZY[nazwa] ?? STROJE_BRAMKARZY[baza];
  const h = hashNazwy(baza);
  const wynik: Kit[] = (real ?? []).slice(0, 3).map((r) => ({ baza: r.baza, dodatek: r.dodatek, wzor: r.wzor, nazwa: "", rola: "br" as const, prawdziwy: true, ...((r as { wzorSvg?: WzorSvg }).wzorSvg ? { wzorSvg: (r as { wzorSvg?: WzorSvg }).wzorSvg } : {}), ...kolorySpodenek(r as { spodenki?: string; getry?: string }) }));
  const kit = ([b, d]: [string, string], i: number): Kit => ({ baza: b, dodatek: d, wzor: (h >>> (i + 3)) % 3 === 0 ? "rekaw" : "jednolity", nazwa: "", rola: "br", bezZrodla: true });
  const zajeteRodziny = new Set(wynik.map((w) => RODZINY_BR.findIndex((r) => r.some(([c]) => roznicaKolorow(c, w.baza) < 120))));
  const kolejnosc = [0, 1, 2].map((i) => (h + i) % 3);
  for (const prog of [0.1, 0.2, 0.35]) {
    for (const ri of kolejnosc) {
      if (wynik.length >= 3) break;
      if (zajeteRodziny.has(ri) && prog < 0.35) continue;
      const rod = RODZINY_BR[ri];
      for (let j = 0; j < rod.length; j++) {
        const k = kit(rod[(j + (h >>> 5)) % rod.length], wynik.length);
        if (pole.some((p) => podobienstwo(k, p) > prog || roznicaKolorow(k.baza, p.baza) < 130)) continue;
        if (wynik.some((w) => roznicaKolorow(w.baza, k.baza) < 150)) continue;
        wynik.push(k); zajeteRodziny.add(ri); break;
      }
    }
  }
  // dopełnienie: najpierw kolory odróżniające się od WSZYSTKICH kompletów z pola (PZPN IX/140 § 13 ust. 3), dopiero potem dowolne
  for (const zPolem of [true, false]) for (const [b, d] of RODZINY_BR.flat()) {
    if (wynik.length >= 3) break;
    const k = kit([b, d], wynik.length);
    if (zPolem && pole.some((p) => !kontrastBr(k, p))) continue;
    if (!wynik.some((w) => roznicaKolorow(w.baza, b) < 100)) wynik.push(k);
  }
  // pierwszy wybór: komplet niekolidujący z domowym i wyjazdowym (kolejność danych zostaje, jeśli pierwszy jest dobry)
  const [dom, wyj] = pole;
  const ok = (k: Kit) => !zlewaSieBr(k, dom) && !zlewaSieBr(k, wyj);
  const i0 = wynik.findIndex(ok);
  if (i0 > 0) wynik.unshift(...wynik.splice(i0, 1));
  return wynik.slice(0, 3).map((k, i) => ({ ...k, nazwa: PODPIS_BR(i) }));
}

/** Bramkarski wyraźnie inny niż komplet z pola (ten sam próg co stały test scripts/stroje-komplet K02). */
function kontrastBr(br: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">, p: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">): boolean {
  return roznicaKolorow(br.baza, p.baza) >= 60 || podobienstwo(br, p) < 0.6;
}
/** Generowany komplet z pola nie może zlewać się z prawdziwym strojem bramkarskim klubu (bramkarz kontrastuje z polem). */
const kolidujeZBr = (k: Kit, br: Kit[]) => br.some((b) => zlewaSieBr(b, k));
const jasn = (hex: string) => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const BIALY = "#f4f4f2", GRANAT = "#16213a", CZARNY = "#151515", ANTRACYT = "#3b3f45";

/** Czy komplet jest w barwach klubu (którykolwiek z głównych kolorów koszulki lub spodenek blisko barw). */
export function wBarwachKlubu(k: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">, barwy: [string, string]): boolean {
  const w = k.wzorSvg ?? k.wzor, wzorzysty = w === "pasy" || w === "poziome" || w === "polowki" || w === "szachownica";
  return (wzorzysty ? [k.baza, k.dodatek] : [k.baza]).some((x) => barwy.some((b) => roznicaKolorow(x, b) < 140));
}

/** Domowy z barw klubu: kluby bez danych o strojach dostają klasyczne wzory polskich boisk (pasy, obręcze, szarfa, prążki,
 *  gradient, tonalny nadruk) — deterministycznie z nazwy, każdy klub stale ten sam. */
function domowyZBarw(nazwa: string, p: string, d: string): Kit {
  const h = hashNazwy(nazwa);
  const wzorPole: Wzor = h % 3 === 0 ? "pasy" : h % 3 === 1 ? "rekaw" : "jednolity";
  const hz = h >>> 4;
  const wzorSvg: WzorSvg | undefined = wzorPole === "jednolity" ? ([("poziome"), ("szarfa"), ("prazki"), ("gradient"), ("tonalny"), undefined, undefined] as (WzorSvg | undefined)[])[hz % 7] : undefined;
  const spodenki = (hz >>> 3) % 4 === 0 ? p : undefined; // część klubów gra w spodenkach w kolorze koszulki
  return { baza: p, dodatek: d, wzor: wzorPole, nazwa: PODPIS_ROLI.dom, rola: "dom", ...(wzorSvg ? { wzorSvg } : {}), ...(spodenki ? { spodenki } : {}) };
}
/** Wyjazdowy: wyraźny kontrast z domowym, z akcentem barw klubu (biały / odwrócone barwy / granat / czerń). */
function wyjazdowyDo(nazwa: string, dom: Kit, p: string, d: string, br: Kit[] = []): Kit {
  const h = hashNazwy(nazwa) >>> 9;
  const jasnyDom = jasn(dom.baza) > 0.6;
  const kand: [string, string][] = jasnyDom ? [[GRANAT, p], [d, p], [CZARNY, p], [odcien(p, -0.5), d]] : [[BIALY, p], [d, p], [GRANAT, p], [CZARNY, p]];
  if (h % 3 === 0) [kand[0], kand[1]] = [kand[1], kand[0]]; // część klubów gra na wyjeździe w odwróconych barwach
  const wz: Wzor = h % 4 === 1 ? "rekaw" : "jednolity";
  const zrob = ([b, a]: [string, string]): Kit => ({ baza: b, dodatek: roznicaKolorow(a, b) < 120 ? (jasn(b) > 0.6 ? GRANAT : BIALY) : a, wzor: wz, nazwa: PODPIS_ROLI.wyj, rola: "wyj" });
  // gdy barwy klubu nie dają kontrastu (np. domowy w biało-czarne pasy) — klasyczne kolory wyjazdowe spoza barw
  const zapas: [string, string][] = [["#c8102e", BIALY], ["#0b5fa5", BIALY], ["#1b7a3a", BIALY], ["#f2c500", CZARNY], ["#5b2a86", BIALY], ["#e06a1b", CZARNY], ["#8fb8de", GRANAT]];
  const lista = [...kand, ...zapas].map(zrob);
  const ok = lista.find((k) => podobienstwo(k, dom) < 0.2 && roznicaKolorow(k.baza, dom.baza) >= 200 && roznicaKolorow(k.baza, dom.dodatek) >= 120 && !kolidujeZBr(k, br));
  const kara = (k: Kit) => podobienstwo(k, dom) + (br.some((b) => !kontrastBr(b, k)) ? 2 : 0);
  return ok ?? lista.sort((a, b) => kara(a) - kara(b))[0];
}
/** Trzeci komplet: w niższych ligach zwykle kolor uzupełniający barw klubu (drugi kolor herbu) albo czerń/antracyt/granat. */
function trzeciDo(nazwa: string, dom: Kit, wyj: Kit, p: string, d: string, br: Kit[] = []): Kit {
  const h = hashNazwy(nazwa) >>> 13;
  const kand: [string, string][] = [[d, p], [CZARNY, p], [ANTRACYT, p], [odcien(p, -0.35), d], [GRANAT, d], [BIALY, p], ["#7a1f2b", BIALY], ["#c9a227", CZARNY], ["#0b5fa5", BIALY], ["#c8102e", BIALY], ["#1b7a3a", BIALY], ["#e06a1b", CZARNY], ["#8fb8de", GRANAT]];
  const zrob = ([b, a]: [string, string], i: number): Kit => ({ baza: b, dodatek: roznicaKolorow(a, b) < 120 ? (jasn(b) > 0.6 ? CZARNY : BIALY) : a, wzor: (h + i) % 2 ? "rekaw" : "jednolity", nazwa: PODPIS_ROLI.trzeci, rola: "trzeci" });
  const lista = kand.map(zrob);
  const dobry = (k: Kit) => podobienstwo(k, dom) < 0.3 && podobienstwo(k, wyj) < 0.3 && roznicaKolorow(k.baza, dom.baza) >= 150 && roznicaKolorow(k.baza, wyj.baza) >= 150 && !kolidujeZBr(k, br);
  const kara = (k: Kit) => Math.max(podobienstwo(k, dom), podobienstwo(k, wyj)) + (br.some((b) => !kontrastBr(b, k)) ? 2 : 0);
  return lista.find(dobry) ?? lista.sort((a, b) => kara(a) - kara(b))[0];
}

/** Czyści pamięć kompletów (budowa rejestru kołnierzy — scripts/kolnierze/buduj.ts). */
/** Pełny wzór koszulki do malowania (także obręcze, szarfa, połówki, szachownica, prążki) — `wzor` sam ma tylko trzy proste. Każda scena 3D maluje strój tym wzorem. */
export const pelnyWzor = (k: { wzor?: string; wzorSvg?: string } | null | undefined): Wzor | WzorSvg => (k?.wzorSvg ?? k?.wzor ?? "jednolity") as Wzor | WzorSvg;
export function wyczyscPamiecKitow() { pamiecKitow.clear(); }
const pamiecKitow = new Map<string, { real: unknown; br: unknown; barwy: string; sol: string; wynik: { pole: Kit[]; bramkarz: Kit[] } }>();
/** Komplety klubu: 3 z pola w stałej kolejności [Domowy, Wyjazdowy, Trzeci] i 3 bramkarskie [Bramkarski 1–3].
 *  Prawdziwe komplety z danych (data/stroje.ts; rezerwy — jak pierwsza drużyna) zawsze zostają — rola wg podpisu w danych;
 *  brakujące role uzupełnia generator z barw klubu. Prawdziwy „domowy” bez daty sezonu, który nie ma nic wspólnego z barwami
 *  klubu (dane o barwach z prawdziwych źródeł / herbu), przechodzi na komplet trzeci — domowy jest w barwach klubu. */
/** Numery rozwiązań kolizji kołnierzy klubu spoza rejestru (zapisane w klubie albo z aktywnego świata gry). */
function solKlubu(klub: Pick<Klub, "nazwa"> & { kolnierzSol?: SolKolnierza }): SolKolnierza | undefined {
  return wRejestrze(klub.nazwa) ? undefined : (klub.kolnierzSol ?? solKlubuWSwiecie(klub.nazwa));
}
export function kity(klub: Pick<Klub, "nazwa"> & { kolnierzSol?: SolKolnierza }, kategoria?: string): { pole: Kit[]; bramkarz: Kit[] } {
  if (kategoria) {
    const k = kity(klub), s = solKlubu(klub);
    const solR = s ? Object.fromEntries(Object.entries(s).filter(([g]) => !g.startsWith("^")).map(([g, v]) => [`^${g}`, v])) : undefined;
    return { pole: kolnierzeKitow(klub.nazwa, k.pole, kategoria, undefined, solR), bramkarz: kolnierzeKitow(klub.nazwa, k.bramkarz, kategoria, k.pole, solR) };
  }
  const sol = solKlubu(klub), solKl = sol && Object.keys(sol).length ? JSON.stringify(sol) : "";
  const bazaN = klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "");
  const real = STROJE_KLUBOW[klub.nazwa] ?? STROJE_KLUBOW[bazaN];
  const brReal = STROJE_BRAMKARZY[klub.nazwa] ?? STROJE_BRAMKARZY[bazaN];
  const [p, d] = barwyKlubu(klub.nazwa);
  const kl = `${p}${d}`;
  const z = pamiecKitow.get(klub.nazwa);
  if (z && z.real === real && z.br === brReal && z.barwy === kl && z.sol === solKl) return z.wynik;
  const sloty: Partial<Record<RolaKompletu, Kit>> = {};
  const bezRoli: Kit[] = [];
  for (const r of (real ?? []).slice(0, 3)) {
    const k: Kit = { baza: r.baza, dodatek: r.dodatek, wzor: r.wzor, nazwa: "", prawdziwy: true, ...kolorySpodenek(r), ...((r as { wzorSvg?: WzorSvg }).wzorSvg ? { wzorSvg: (r as { wzorSvg?: WzorSvg }).wzorSvg } : {}), ...((r as { wyglad?: unknown }).wyglad ? { wyglad: (r as { wyglad?: unknown }).wyglad } : {}), ...(okolicznosciowy(klub.nazwa, r.nazwa) ? { okazja: true as const } : {}) } as Kit; // wyglad: osobna barwa rękawów (kadry); wzorSvg: obręcze/szarfa/połówki (kluby zagraniczne — klubyEuropejskieRealne/gosc.ts)
    // ten sam komplet drugi raz pod inną nazwą (dane generatora województw) — nie zajmuje miejsca innej roli
    const klucz = (x: Kit) => [x.baza, x.dodatek, x.wzor, x.spodenki, x.getry].join("|").toLowerCase();
    if ([...Object.values(sloty), ...bezRoli].some((x) => x && klucz(x) === klucz(k))) continue;
    const rola = rolaZNazwy(r.nazwa);
    if (rola && !sloty[rola]) sloty[rola] = k; else bezRoli.push(k);
  }
  for (const k of bezRoli) { const wolna = (["dom", "wyj", "trzeci"] as const).find((x) => !sloty[x]); if (wolna) sloty[wolna] = k; }
  // podejrzany „domowy” (bez daty sezonu, spoza barw klubu, barwy z prawdziwych danych) → komplet trzeci
  const zSezonu = (real ?? []).some((r) => /\d{4}\/\d{2}/.test(r.nazwa));
  if (sloty.dom && !zSezonu && zrodloBarw(klub.nazwa) !== "inne" && !wBarwachKlubu(sloty.dom, [p, d]) && !sloty.trzeci) { sloty.trzeci = sloty.dom; delete sloty.dom; }
  // prawdziwy wyjazdowy bez daty sezonu, który zlewa się z domowym (np. ta sama koszulka, inne spodenki) — nie nadaje się na
  // wyjazd: zostaje jako komplet trzeci, a wyjazdowy dobiera generator
  if (!zSezonu && sloty.dom && sloty.wyj && zlewaSie(sloty.dom, sloty.wyj) && !sloty.trzeci) { sloty.trzeci = sloty.wyj; delete sloty.wyj; }
  // domowy z barw klubu; gdy zlewa się z prawdziwym wyjazdowym — wariant gładki albo odwrócone barwy
  if (!sloty.dom) {
    const gen = domowyZBarw(klub.nazwa, p, d);
    const warianty: Kit[] = [gen, { ...gen, wzor: "jednolity", wzorSvg: undefined }, { ...gen, baza: d, dodatek: p, wzor: "jednolity", wzorSvg: undefined, spodenki: undefined }];
    const inne = [sloty.wyj, sloty.trzeci].filter(Boolean) as Kit[];
    const kara = (k: Kit) => Math.max(0, ...inne.map((x) => podobienstwo(k, x)));
    sloty.dom = warianty.find((k) => kara(k) < 0.3) ?? [...warianty].sort((a, b) => kara(a) - kara(b))[0];
  }
  // prawdziwe stroje bramkarskie — generowany wyjazdowy/trzeci dobiera się tak, żeby bramkarz kontrastował z polem
  const brUnikaj: Kit[] = (brReal ?? []).slice(0, 3).map((r) => ({ baza: r.baza, dodatek: r.dodatek, wzor: r.wzor, nazwa: "" }));
  if (!sloty.wyj) sloty.wyj = wyjazdowyDo(klub.nazwa, sloty.dom, p, d, brUnikaj);
  if (!sloty.trzeci) sloty.trzeci = trzeciDo(klub.nazwa, sloty.dom, sloty.wyj, p, d, brUnikaj);
  const pole = (["dom", "wyj", "trzeci"] as const).map((r) => ({ ...sloty[r]!, rola: r, nazwa: PODPIS_ROLI[r], ...(sloty[r]!.prawdziwy ? {} : { bezZrodla: true as const }) }));
  const br = strojeBramkarza(klub.nazwa, pole);
  const wynik = { pole: kolnierzeKitow(klub.nazwa, pole, undefined, undefined, sol), bramkarz: kolnierzeKitow(klub.nazwa, br, undefined, pole, sol) };
  pamiecKitow.set(klub.nazwa, { real, br: brReal, barwy: kl, sol: solKl, wynik });
  if (pamiecKitow.size > 3000) pamiecKitow.delete(pamiecKitow.keys().next().value as string);
  return wynik;
}
/** Kołnierze kompletów (#1155, generatorKolnierzy): każdy komplet dostaje pełny, unikalny w świecie kołnierz („K1.…” w
 *  `kolnierz`) — krój z danych (np. "v") jest podpowiedzią rodziny kroju. Juniorzy (kategoria) — wariant kroju pierwszej drużyny. */
function kolnierzeKitow(nazwa: string, k: Kit[], kategoria?: string, pole?: Kit[], sol?: SolKolnierza): Kit[] {
  const d = druzynaKlubu(nazwa.replace(/\|.*$/, ""), kategoria);
  const we = (x: Kit) => ({ rola: x.rola === "br" || !x.rola ? ("br" as const) : x.rola, baza: x.baza, dodatek: x.dodatek, wskazowka: x.kolnierzDane ?? (jestKodemKolnierza(x.kolnierz) ? undefined : x.kolnierz) });
  const wszystkie = [...(pole ?? []), ...k].map(we), od = pole?.length ?? 0;
  const kody = kolnierzeDruzyny(d, wszystkie, sol).slice(od);
  return k.map((x, i) => (!kategoria && jestKodemKolnierza(x.kolnierz) && !x.kolnierzDane ? x : { ...x, kolnierz: kody[i], ...(x.kolnierzDane ?? (x.kolnierz && !jestKodemKolnierza(x.kolnierz)) ? { kolnierzDane: x.kolnierzDane ?? x.kolnierz } : {}) }));
  // komplet z gotowym kodem kołnierza w danych (kadry jako drużyny świata — swiat3d) zostaje bez zmian
}
/** Komplet o danej roli (domowy — kapitan i żałoba, portrety, prezentacja). */
export function kompletRoli(k: { pole: Kit[] }, rola: RolaKompletu): Kit { return k.pole.find((x) => x.rola === rola) ?? k.pole[0]; }

function kolorySpodenek(r: { spodenki?: string; getry?: string; kolnierz?: string }): Pick<Kit, "spodenki" | "getry" | "kolnierz"> {
  return { ...(r.spodenki ? { spodenki: r.spodenki } : {}), ...(r.getry ? { getry: r.getry } : {}), ...(r.kolnierz ? { kolnierz: r.kolnierz } : {}) };
}

const rgb = (hex: string) => { const h = hex.replace("#", ""); const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
/** Różnica kolorów (0–~765) ważona jak ludzkie oko. */
export function roznicaKolorow(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
/** Udział barw w koszulce (jak ją widać z trybun i w kamerze): [kolor, część powierzchni]. */
function plamy(k: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">): [string, number][] {
  const w = k.wzorSvg ?? k.wzor;
  const u = w === "pasSzeroki" ? 0.3 : w === "pasy" || w === "poziome" ? 0.45 : w === "polowki" || w === "szachownica" ? 0.5 : w === "rekaw" ? 0.28 : w === "szarfa" ? 0.2 : w === "prazki" || w === "pasPiers" || w === "pasSrodek" ? 0.15 : w === "gradient" ? 0.25 : 0.08;
  return [[k.baza, 1 - u], [k.dodatek, u]];
}
/** Podobieństwo koszulek 0…1 (część powierzchni w barwach, których oko nie odróżni — próg 120…200 w ważonej metryce RGB). */
export function podobienstwo(a: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">, b: Pick<Kit, "baza" | "dodatek" | "wzor" | "wzorSvg">): number {
  let s = 0;
  for (const [ka, wa] of plamy(a)) for (const [kb, wb] of plamy(b)) { const r = roznicaKolorow(ka, kb); s += wa * wb * (r <= 120 ? 1 : r >= 200 ? 0 : (200 - r) / 80); }
  return Math.min(1, s);
}
/** Czy dwa komplety się zlewają (dominujące barwy koszulek zbyt podobne). */
export function zlewaSie(a: Kit, b: Kit): boolean { return podobienstwo(a, b) >= 0.45; }
/** Bramkarz: ostrzejszy próg — koszulka musi się wyraźnie odróżniać od obu drużyn (PZPN IX/140 § 13 ust. 3, Prawidło 4). */
export function zlewaSieBr(br: Kit, pole: Kit): boolean { return podobienstwo(br, pole) >= 0.3 || roznicaKolorow(br.baza, pole.baza) < 110; }
// Stroje sędziowskie PZPN (dostawca ZINA, model TERRA): czarny z limonkowymi, żółty neon z czarnymi, turkusowy z czarnymi,
// pomarańczowy z turkusowymi wstawkami; spodenki czarne. Cały zespół sędziowski w tym samym kolorze (Postanowienia PZPN art. 5).
export const SEDZIA: Kit[] = [
  { baza: "#141414", dodatek: "#b5f23a", wzor: "rekaw", nazwa: "czarny" }, { baza: "#e6f52a", dodatek: "#141414", wzor: "rekaw", nazwa: "żółty neon" },
  { baza: "#16b6b0", dodatek: "#141414", wzor: "rekaw", nazwa: "turkusowy" }, { baza: "#ff7a1a", dodatek: "#16b6b0", wzor: "rekaw", nazwa: "pomarańczowy" },
];
export interface StrojeMeczu { dom: { pole: Kit; br: Kit }; gosc: { pole: Kit; br: Kit }; sedzia: Kit; wyborDom: [number, number]; wyborGosc: [number, number]; kolizja: boolean; uwagi: string[] }

/**
 * Dobór strojów wg uchwały PZPN IX/140 § 13 (i art. 6 regulaminu 1./2./3. Ligi):
 * ust. 1 — gospodarz gra w barwach klubowych i zawiadamia gościa o strojach; gość musi to uwzględnić;
 * ust. 2 — gdy mimo to stroje są podobne, na polecenie sędziego zmienia gospodarz, a karę dyscyplinarną ponosi gość;
 * ust. 3 — koszulka bramkarza musi kontrastować z koszulkami obu drużyn (inaczej zmienia bramkarz);
 * sędzia — koszulka odmienna od wszystkich (dostarcza gospodarz).
 * `moj` = wybór gracza [pole, bramkarz] dla jego drużyny.
 */
export function dobierzStroje(dom: Klub, gosc: Klub, mojaStrona: "dom" | "gosc", moj?: [number, number], /** 2.2.0: gotowe komplety stron (kadry na plaży i w hali) zamiast klubowych */ komplety?: [ReturnType<typeof kity>, ReturnType<typeof kity>]): StrojeMeczu {
  const kd = komplety?.[0] ?? kity(dom), kg = komplety?.[1] ?? kity(gosc);
  const uwagi: string[] = [];
  const wolny = (lista: Kit[], zajete: Kit[], start = 0) => {
    for (const tylkoZwykle of [true, false]) for (let i = 0; i < lista.length; i++) { const j = (start + i) % lista.length; if (!(tylkoZwykle && lista[j].okazja) && !zajete.some((z) => zlewaSie(lista[j], z))) return j; } // strój okolicznościowy dopiero, gdy nie ma innego wyjścia
    return -1;
  };
  // gospodarz ogłasza strój (gracz-gospodarz wybiera sam, AI — strój domowy)
  const naOkazje = komplety || !okazjaMeczu(dom.nazwa, gosc.nazwa) ? 0 : Math.max(0, kd.pole.findIndex((k) => k.okazja)); // mecz, na który klub przygotował strój okolicznościowy
  let d0 = mojaStrona === "dom" ? moj?.[0] ?? naOkazje : naOkazje;
  // gość dobiera strój, który się nie zlewa (gracz-gość: jego wybór, jeśli dozwolony)
  let g0 = mojaStrona === "gosc" && moj && !zlewaSie(kg.pole[moj[0]], kd.pole[d0]) ? moj[0] : wolny(kg.pole, [kd.pole[d0]], mojaStrona === "gosc" ? moj?.[0] ?? 1 : 1);
  let kolizja = false;
  if (g0 < 0) {
    // § 13 ust. 2: gość nie ma odmiennego kompletu → gospodarz zmienia na polecenie sędziego, karę płaci gość
    kolizja = true; g0 = 0;
    const nd = wolny(kd.pole, [kg.pole[0]], d0 + 1);
    d0 = nd >= 0 ? nd : d0;
    uwagi.push(`⚠ Kolizja strojów: ${gosc.nazwa} nie przywiózł kompletu w innych barwach. Na polecenie sędziego ${dom.nazwa} zmienia stroje — odpowiedzialność dyscyplinarną ponosi drużyna gości.`);
  }
  const pola = [kd.pole[d0], kg.pole[g0]];
  // § 13 ust. 3: bramkarze kontrastują z obiema drużynami (i ze sobą nawzajem); brak idealnego — najmniej podobny komplet
  const brOk = (k: Kit) => !pola.some((p) => zlewaSieBr(k, p));
  const najlepszy = (lista: Kit[], inne: Kit[]) => lista.map((k, i) => [i, Math.max(...inne.map((x) => podobienstwo(k, x)))] as const).sort((a, b) => a[1] - b[1])[0]?.[0] ?? 0;
  // wolny komplet bramkarza; spośród dobrych — taki, który zostawia sędziom kolor (4 komplety PZPN)
  const wolnyBr = (lista: Kit[], inne: Kit[], start = 0) => {
    let pierwszy = -1;
    for (let i = 0; i < lista.length; i++) {
      const j = (start + i) % lista.length; if (inne.some((z) => zlewaSieBr(lista[j], z))) continue;
      if (pierwszy < 0) pierwszy = j;
      if (SEDZIA.some((sd) => ![...inne, lista[j]].some((w) => zlewaSie(sd, w)))) return j;
    }
    return pierwszy;
  };
  let d1 = mojaStrona === "dom" && moj && brOk(kd.bramkarz[moj[1]]) ? moj[1] : wolnyBr(kd.bramkarz, pola);
  if (d1 < 0) d1 = najlepszy(kd.bramkarz, pola);
  let g1 = mojaStrona === "gosc" && moj && brOk(kg.bramkarz[moj[1]]) && !zlewaSieBr(kg.bramkarz[moj[1]], kd.bramkarz[d1]) ? moj[1] : wolnyBr(kg.bramkarz, [...pola, kd.bramkarz[d1]]);
  if (g1 < 0) g1 = najlepszy(kg.bramkarz, [...pola, kd.bramkarz[d1]]);
  // 2.1.11 (przegląd strojów): wybór obu bramkarzy RAZEM — gdy para wybrana po kolei nie zostawia sędziom żadnego z 4 kolorów PZPN
  // (np. czarno-złote pasy, ciemnobrązowi goście, turkusowy i pomarańczowy bramkarz), szukamy pary, która zostawia (bramkarz gracza,
  // jeśli wybrał dozwolony komplet, zostaje)
  const sedziaWolny = (a: Kit, b: Kit) => SEDZIA.some((sd) => ![...pola, a, b].some((w) => zlewaSie(sd, w)));
  if (!sedziaWolny(kd.bramkarz[d1], kg.bramkarz[g1])) {
    const stalyD = mojaStrona === "dom" && moj && d1 === moj[1], stalyG = mojaStrona === "gosc" && moj && g1 === moj[1];
    para: for (let i = 0; i < kd.bramkarz.length; i++) for (let j = 0; j < kg.bramkarz.length; j++) {
      if ((stalyD && i !== d1) || (stalyG && j !== g1)) continue;
      const a = kd.bramkarz[i], b = kg.bramkarz[j];
      if (!brOk(a) || !brOk(b) || zlewaSieBr(b, a) || !sedziaWolny(a, b)) continue;
      d1 = i; g1 = j; break para;
    }
  }
  if (mojaStrona === "gosc" && moj && g1 !== moj[1]) uwagi.push("🧤 Koszulka Twojego bramkarza nie kontrastowała z drużynami — bramkarz zmienił ją na polecenie sędziego.");
  // Łatka 1.3: żaden z 3 kompletów bramkarskich nie kontrastuje (np. Raków: grafitowy bramkarz przy czarnym domowym, dwa
  // niebieskie u obu bramkarzy) — bramkarz zakłada zapasową koszulkę w kolorze odmiennym od obu drużyn i drugiego bramkarza
  // (§ 13 ust. 3; kierownik drużyny wozi zapasowe koszulki bramkarskie w kilku kolorach).
  let brD = kd.bramkarz[d1], brG = kg.bramkarz[g1];
  if (pola.some((p) => zlewaSieBr(brD, p))) { brD = zapasowyBr(brD, pola, dom.nazwa); if (mojaStrona === "dom") uwagi.push(`🧤 Żaden komplet bramkarski nie kontrastował z drużynami — bramkarz gra w zapasowej ${opisKoloru(brD.baza)} koszulce.`); }
  if ([...pola, brD].some((p) => zlewaSieBr(brG, p))) { brG = zapasowyBr(brG, [...pola, brD], gosc.nazwa); if (mojaStrona === "gosc") uwagi.push(`🧤 Żaden komplet bramkarski nie kontrastował z drużynami — bramkarz gra w zapasowej ${opisKoloru(brG.baza)} koszulce.`); }
  const wszystkie = [kd.pole[d0], kg.pole[g0], brD, brG];
  // sędzia: najpierw komplet wyraźnie odmienny (ostry próg jak u bramkarza — np. czarny sędzia nie do czarno-białych pasów),
  // potem zwykły próg, na końcu najmniej podobny
  const sedzia = SEDZIA.find((k) => !wszystkie.some((w) => zlewaSieBr(k, w))) ?? SEDZIA.find((k) => !wszystkie.some((w) => zlewaSie(k, w))) ?? SEDZIA[najlepszy(SEDZIA, wszystkie)];
  // 2.1.26 [stroje] (G13, Podhale: spodenki w kolorze barw zamiast z kompletu): komplet z pola bez spodenek / getrów w danych
  // dostaje je jawnie — tak jak rysuje go podgląd 2D (StrojSvg) i generator ubioru (strojUbioru): spodenki = dodatek, getry = baza.
  // Sceny 3D brały brakujące spodenki z barw klubu (nowa scena: barwyKlubu[1]) — czerwono-biały komplet z żółtymi spodenkami.
  const jawny = (k: Kit): Kit => (k.spodenki && k.getry ? k : { ...k, spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza });
  return { dom: { pole: jawny(kd.pole[d0]), br: brD }, gosc: { pole: jawny(kg.pole[g0]), br: brG }, sedzia, wyborDom: [d0, d1], wyborGosc: [g0, g1], kolizja, uwagi };
}
/** Zapasowa koszulka bramkarza (łatka 1.3): pierwszy kolor z palety bramkarskiej (kolejność z nazwy klubu — każdy klub wozi
 *  inne zapasowe), który wyraźnie odróżnia się od `inne` (obie drużyny i drugi bramkarz) i zostawia sędziom kolor PZPN;
 *  gdy żaden — najbardziej odległy. Krój i kołnierz zostają z wybranego kompletu (zmienia się tylko koszulka). */
/** Zapasowa koszulka bramkarza — także przy wyborze kompletu sędziów (2.1.12: ui/three/strojSedziego3d.sedziowieMeczu). */
export function zapasowyBr(baza: Kit, inne: Kit[], nazwa: string): Kit {
  const paleta: [string, string][] = [...RODZINY_BR.flat(), ["#e6f52a", "#141414"], ["#ff1744", "#ffffff"], ["#00e5ff", "#111111"], ["#ec407a", "#111111"], ["#76ff03", "#111111"], ["#9e9e9e", "#111111"]];
  const h = hashNazwy(nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, ""));
  const kand: Kit[] = paleta.map((_, i) => paleta[(i + h) % paleta.length]).map(([b, d]) => ({ ...baza, baza: b, dodatek: d, wzor: "rekaw" as Wzor, wzorSvg: undefined, nazwa: "Bramkarski zapasowy", prawdziwy: false, bezZrodla: true as const }));
  const dobre = kand.filter((k) => !inne.some((x) => zlewaSieBr(k, x)));
  return dobre.find((k) => SEDZIA.some((sd) => ![...inne, k].some((w) => zlewaSie(sd, w)))) ?? dobre[0]
    ?? kand.map((k) => [k, Math.min(...inne.map((x) => roznicaKolorow(k.baza, x.baza) - 300 * podobienstwo(k, x)))] as const).sort((a, b) => b[1] - a[1])[0][0];
}
const opisKoloru = (hex: string): string => {
  const [r, g, b] = rgb(hex); const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx < 60) return "czarnej"; if (mn > 215) return "białej"; if (mx - mn < 30) return "szarej";
  if (r > 200 && g > 200 && b < 120) return "żółtej"; if (r > 200 && g > 90 && g < 180 && b < 80) return "pomarańczowej";
  if (g >= r && g >= b) return b > 150 && r < 120 ? "turkusowej" : "zielonej"; if (b >= r && b >= g) return r > 120 ? "fioletowej" : "niebieskiej";
  return b > 120 ? "różowej" : "czerwonej";
};
/** Które komplety może wybrać gracz (pole i bramkarz) — z powodem blokady. */
export function dostepneStroje(dom: Klub, gosc: Klub, mojaStrona: "dom" | "gosc", wybranePole: number): { pole: (string | null)[]; br: (string | null)[] } {
  const kd = kity(dom), kg = kity(gosc);
  const moje = mojaStrona === "dom" ? kd : kg;
  const pole = moje.pole.map((k) => {
    if (k.okazja && !(mojaStrona === "dom" && okazjaMeczu(dom.nazwa, gosc.nazwa))) return "strój okolicznościowy — tylko na jeden mecz w sezonie";
    if (mojaStrona === "gosc" && zlewaSie(k, kd.pole[0])) return "zlewa się ze strojem gospodarza (to gość musi się dostosować)";
    if (mojaStrona === "dom" && kg.pole.every((g) => zlewaSie(k, g))) return "rywal nie ma kompletu w innych barwach — sędzia kazałby zmienić";
    return null;
  });
  const st = dobierzStroje(dom, gosc, mojaStrona, [wybranePole, 0]);
  const pola = [st.dom.pole, st.gosc.pole];
  const br = moje.bramkarz.map((k) => (pola.some((p) => zlewaSieBr(k, p)) ? "nie kontrastuje z koszulkami drużyn" : null));
  return { pole, br };
}

// Strój na portrecie: zawsze aktualny klub (po transferze automatycznie nowy komplet). Pole → 1. strój, bramkarz → 1. strój
// bramkarski. Junior z akademii → komplet treningowy klubu (odwrócone barwy). Bez klubu / testowany → losowa koszulka
// treningowa z nasionka (każdy chodzi w czymś innym, jak na prawdziwych testach i obozach dla bezrobotnych).
const TRENINGOWE: [string, string][] = [["#1d2536", "#ffffff"], ["#3a3f47", "#ff7a00"], ["#0f4c81", "#ffffff"], ["#2e7d32", "#ffffff"], ["#b71c1c", "#111111"], ["#f5f5f5", "#1d2536"], ["#6a1b9a", "#ffffff"], ["#ffb300", "#111111"], ["#00838f", "#ffffff"], ["#212121", "#c6ff00"]];
export function strojPortretu(s: { kluby: Record<string, Klub>; juniorzy?: string[]; mojKlub?: string }, z: { id: string; klubId?: string | null; poz?: string; wiek?: number }): Kit {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (k) {
    const kt = kity(k);
    if (z.klubId === s.mojKlub && s.juniorzy?.includes(z.id)) { const p = kt.pole[0]; return { baza: p.dodatek, dodatek: p.baza, wzor: "jednolity", nazwa: "treningowy" }; }
    return (z.poz === "BR" ? kt.bramkarz[0] : kt.pole[0]) ?? kt.pole[0];
  }
  let h = 0; for (const c of z.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [b, d] = TRENINGOWE[h % TRENINGOWE.length];
  return { baza: b, dodatek: d, wzor: h % 3 === 0 ? "rekaw" : "jednolity", nazwa: "treningowy" };
}
