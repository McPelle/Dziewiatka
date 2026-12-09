// Limity etatów sztabu i budżet płacowy (rozbudowa #1153). Realia: sztab sportowy pierwszej drużyny w Ekstraklasie to
// zwykle 25–40 osób (trenerzy, medycy, odnowa, analitycy, logistyka, skauting), w I lidze kilkanaście–dwadzieścia kilka,
// w II lidze kilkanaście, w III lidze kilka–kilkanaście (część na zleceniu), a od IV ligi w dół — trener, czasem asystent,
// kierownik i „pan z gąbką”, wielu społecznie. Widełki to wartości przyjęte w grze (orientacyjne, bez źródła liczbowego);
// limity osób w roli rosną ze szczeblem, pułap płac zatwierdza zarząd (zależy od szczebla i stanu kasy).
import type { StanGry } from "../types";
import { obsadaSzczebla } from "./obsada";
import { pensjaRoli } from "./osoby";
import { DEF, ROLE } from "./role";
import type { CzlonekSztabu, GrupaPersonelu, RolaPersonelu, StanPersonelu } from "./typy";

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Grupy liczone jako sztab sportowy (bez działu „Klub i obiekt”). */
export const GRUPY_SPORTOWE: GrupaPersonelu[] = ["trenerzy", "medyczni", "organizacja", "skauting"];
export const sportowy = (c: Pick<CzlonekSztabu, "rola">) => GRUPY_SPORTOWE.includes(DEF[c.rola].grupa);

/** Widełki liczebności sztabu sportowego (bez pierwszego trenera) wg szczebla 1–9. */
export const WIDELKI: Record<number, [number, number]> = { 1: [25, 40], 2: [14, 26], 3: [9, 18], 4: [5, 12], 5: [3, 8], 6: [2, 6], 7: [1, 4], 8: [0, 3], 9: [0, 3] };
export const widelki = (poziom: number): [number, number] => WIDELKI[cl(poziom, 1, 9)];

/** Maksymalna liczba osób w roli (hierarchia: I, II, III…). */
const LIMITY: Record<number, Partial<Record<RolaPersonelu, number>>> = {
  1: { asystent2: 3, fizjo2: 3, masazysta: 3, kitman: 3, skaut: 6, kondycja2: 3, analitykDanych: 3, analitykRynku: 2 },
  2: { asystent2: 2, fizjo2: 2, masazysta: 2, kitman: 2, skaut: 4, kondycja2: 2, analitykDanych: 2 },
  3: { asystent2: 1, fizjo2: 1, masazysta: 2, kitman: 2, skaut: 3, kondycja2: 1 },
  4: { masazysta: 2, skaut: 2 },
};
export function limitRoli(poziom: number, rola: RolaPersonelu): number {
  return LIMITY[cl(poziom, 1, 9)]?.[rola] ?? 1;
}
/** Zgodność wstecz (UI i testery): limit roli na szczeblu Ekstraklasy. */
export const LIMIT_ROLI: Partial<Record<RolaPersonelu, number>> = LIMITY[1];

/** Typowy tygodniowy koszt personelu spoza etatów Klub.sztab na danym szczeblu (z obsady, średnia jakość). */
export function typowyKoszt(poziom: number): number {
  let suma = 0;
  for (const m of obsadaSzczebla(poziom)) {
    if (DEF[m.rola].rdzen || m.rola === "psycholog" || m.rola === "greenkeeper") continue;
    suma += m.szansa * (m.ile ?? 1) * pensjaRoli(m.rola, 3, poziom, m.forma);
  }
  return Math.round(suma);
}
/** Pułap płac personelu (zł/tydz.), który zatwierdza zarząd: typowy koszt szczebla × 1,3, korekta wg kasy klubu. */
export function pulapPlac(s: StanGry): number {
  const k = s.kluby[s.mojKlub]; if (!k) return 0;
  const baza = Math.max(400, typowyKoszt(k.poziom) * 1.3);
  const kasaF = k.kasa < 0 ? 0.85 : 1 + Math.min(0.5, k.kasa / (baza * 80));
  return Math.round((baza * kasaF) / 10) * 10;
}
/** Bieżące płace personelu objęte pułapem (bez etatów Klub.sztab, psychologa z planu treningu i greenkeepera z murawy). */
export const placePersonelu = (st: StanPersonelu) => st.osoby.filter((c) => !c.rdzen && c.rola !== "psycholog" && c.zrodlo !== "murawa").reduce((a, c) => a + c.pensja, 0);

/** Czy zarząd zgodzi się na nowy etat (limit roli, widełki szczebla, pułap płac). Zwraca powód odmowy albo null. */
export function zgodaNaEtat(s: StanGry, st: StanPersonelu, rola: RolaPersonelu, pensja: number, zastepuje?: CzlonekSztabu): string | null {
  const k = s.kluby[s.mojKlub];
  const [, maks] = widelki(k.poziom);
  const ileSport = st.osoby.filter(sportowy).length - (zastepuje && sportowy(zastepuje) ? 1 : 0);
  if (GRUPY_SPORTOWE.includes(DEF[rola].grupa) && ileSport + 1 > maks + 2) return `Zarząd: sztab sportowy ma już ${ileSport} osób — na tym szczeblu to więcej niż w każdym klubie ligi. Najpierw kogoś zwolnij.`;
  if (pensja > 0) {
    const po = placePersonelu(st) - (zastepuje && !zastepuje.rdzen ? zastepuje.pensja : 0) + (DEF[rola].rdzen ? 0 : pensja);
    const pulap = pulapPlac(s);
    if (!DEF[rola].rdzen && po > pulap) return `Zarząd nie zatwierdza etatu: płace personelu wyniosłyby ${po.toLocaleString("pl")} zł/tydz. przy pułapie ${pulap.toLocaleString("pl")} zł. Zwolnij kogoś albo szukaj kogoś działającego społecznie.`;
  }
  return null;
}

/** Wszystkie role do obsadzenia z limitem wg szczebla. */
export function roleZLimitem(st: StanPersonelu, poziom: number): { rola: RolaPersonelu; jest: number; limit: number }[] {
  return ROLE.map((d) => ({ rola: d.rola, jest: st.osoby.filter((o) => o.rola === d.rola).length, limit: limitRoli(poziom, d.rola) }));
}
