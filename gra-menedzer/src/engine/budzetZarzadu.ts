// Budżet sezonu z zarządem (#84): na start sezonu ustalacie wariant budżetu (limit tygodniowych płac + budżet
// transferowy), a co kwartał (¼ sezonu) zarząd rozlicza wydatki i wyniki względem celu — zaufanie rośnie albo spada.
import { progCeluMiejsca, tabelaLigi } from "./swiat";
import { strefyTabeli } from "./sezon";
import type { StanGry } from "./types";
import { rozmowaZarzadu } from "./generatorRozmow/sceny"; // łatka 2.0.1: spotkania z prezesem z generatora rozmów

export type Wariant = "oszczedny" | "zrownowazony" | "ambitny";
export const WARIANTY: Record<Wariant, { nazwa: string; opis: string; place: number; transfery: number; zarzad: number }> = {
  oszczedny: { nazwa: "Oszczędny", opis: "Płace bez podwyżek, mały budżet transferowy. Zarząd docenia rozsądek (+zaufanie na start).", place: 1.0, transfery: 0.15, zarzad: 4 },
  zrownowazony: { nazwa: "Zrównoważony", opis: "Lekki zapas na płace i rozsądne wzmocnienia.", place: 1.1, transfery: 0.3, zarzad: 0 },
  ambitny: { nazwa: "Ambitny", opis: "Duży zapas na płace i transfery — ale zarząd będzie rozliczał surowiej.", place: 1.25, transfery: 0.5, zarzad: -3 },
};
export interface Kwartal { nr: number; place: number; limit: number; kasa: number; miejsce: number; ocena: string; zmiana: number }
export interface BudzetSezonu { sezon: number; wariant?: Wariant; limitPlac: number; transfery: number; kasaStart: number; kwartaly: Kwartal[] }

/** Limit płac zaokrąglany w górę (10 zł przy małych kwotach, 100 zł wyżej) — nigdy poniżej obecnych płac. */
const zaokrGora = (x: number) => { const k = x < 2000 ? 10 : 100; return Math.ceil(x / k) * k; };
/** Kwota budżetu: drobne kwoty co 100 zł, większe co 1000 zł. */
const zaokrKwote = (x: number) => { const k = x < 20000 ? 100 : 1000; return Math.round(x / k) * k; };
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
export const placeTygodnia = (s: StanGry) => s.kluby[s.mojKlub].zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);

/** Budżet bieżącego sezonu (tworzony leniwie: przed wyborem wariantu — propozycja zarządu „zrównoważona”). */
export function budzetSezonu(s: StanGry): BudzetSezonu {
  const b = s.budzetSezonu;
  if (b && b.sezon === s.sezon) return b;
  const w = WARIANTY.zrownowazony, kasa = s.kluby[s.mojKlub].kasa;
  const nb: BudzetSezonu = { sezon: s.sezon, limitPlac: zaokrGora(placeTygodnia(s) * w.place), transfery: Math.max(0, zaokrKwote(kasa * w.transfery)), kasaStart: kasa, kwartaly: [] };
  s.budzetSezonu = nb; return nb;
}

/** Wybór wariantu (możliwy przed pierwszym rozliczeniem kwartału). */
export function wybierzWariant(s: StanGry, w: Wariant): string {
  const b = budzetSezonu(s); if (b.wariant) return "Budżet na ten sezon jest już zatwierdzony.";
  const d = WARIANTY[w], kasa = s.kluby[s.mojKlub].kasa;
  b.wariant = w; b.limitPlac = zaokrGora(placeTygodnia(s) * d.place); b.transfery = Math.max(0, zaokrKwote(kasa * d.transfery));
  s.zarzad = Math.max(0, Math.min(100, s.zarzad + d.zarzad));
  const naglowek = `📑 Zarząd zatwierdził budżet „${d.nazwa}”: płace do ${zl(b.limitPlac)}/tydz., transfery ${zl(b.transfery)}.`;
  try { return `${naglowek}\n${rozmowaZarzadu(s, { rodzaj: "budzet", wariant: w, nazwa: d.nazwa, limit: zl(b.limitPlac), transfery: zl(b.transfery), cel: s.cel }).tekst}`; } catch { return naglowek; }
}

/** Co kolejkę: na koniec każdego kwartału zarząd rozlicza wydatki i wyniki. Zwraca komunikat albo null. */
export function kwartalZarzadu(s: StanGry, kolejek: number): string | null {
  const b = budzetSezonu(s); const r = s.kolejka + 1;
  if (b.kwartaly.length >= 4 || r < Math.round((kolejek * (b.kwartaly.length + 1)) / 4)) return null;
  if (!b.wariant) b.wariant = "zrownowazony";
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1];
  const t = liga ? tabelaLigi(s, liga) : []; const miejsce = t.findIndex((w) => w.klubId === s.mojKlub) + 1; const n = t.length || 16;
  const place = placeTygodnia(s); const przekr = place / Math.max(1, b.limitPlac);
  const cel = s.cel ?? ""; const oczek = /Awans|puchary/i.test(cel) ? 3 : /Górna/i.test(cel) ? Math.ceil(n / 2) : progCeluMiejsca(cel) ?? n - strefyTabeli(s, k.poziom, n).spadek; // SIL-076: faktyczna strefa spadku
  let zmiana = 0; const uw: string[] = [];
  if (przekr > 1.1) { zmiana -= b.wariant === "ambitny" ? 8 : 5; uw.push(`płace ${zl(place)} przekraczają limit ${zl(b.limitPlac)}`); }
  else if (przekr <= 1) { zmiana += 2; uw.push("płace w budżecie"); }
  if (k.kasa < 0) { zmiana -= 4; uw.push("kasa pod kreską"); }
  if (miejsce && miejsce <= oczek) { zmiana += 3; uw.push(`${miejsce}. miejsce — zgodnie z celem „${cel}”`); }
  else if (miejsce) { zmiana -= b.wariant === "ambitny" ? 5 : 3; uw.push(`${miejsce}. miejsce — poniżej celu „${cel}”`); }
  s.zarzad = Math.max(0, Math.min(100, s.zarzad + zmiana));
  const ocena = zmiana >= 3 ? "zadowolony" : zmiana >= 0 ? "neutralny" : "niezadowolony";
  b.kwartaly.push({ nr: b.kwartaly.length + 1, place, limit: b.limitPlac, kasa: k.kasa, miejsce, ocena, zmiana });
  const obciete = przekr > 1.1 && b.transfery > 0;
  if (obciete) { b.transfery = zaokrKwote(b.transfery * 0.5); uw.push(`budżet transferowy obcięty do ${zl(b.transfery)}`); }
  const naglowek = `🏛 Rozliczenie ${b.kwartaly.length}. kwartału — zarząd ${ocena} (${zmiana >= 0 ? "+" : ""}${zmiana} zaufania): ${uw.join(", ")}.`;
  try {
    return `${naglowek}\n${rozmowaZarzadu(s, { rodzaj: "kwartal", nr: b.kwartaly.length, ocena: ocena as "zadowolony" | "neutralny" | "niezadowolony", zmiana, place: zl(place), limit: zl(b.limitPlac), placeZle: przekr > 1.1, placeOk: przekr <= 1, kasaMinus: k.kasa < 0, miejsce, cel, celOk: !!miejsce && miejsce <= oczek, obciete: obciete ? zl(b.transfery) : undefined }).tekst}`;
  } catch { return naglowek; }
}
