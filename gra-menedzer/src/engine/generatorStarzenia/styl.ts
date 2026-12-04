// Generator starzenia — styl w czasie: fryzura i zarost osoby zmieniają się z etapami życia (deterministycznie z DNA i wieku).
// Etapy życia mają różną długość (młodzi zmieniają fryzurę częściej, starsi rzadziej); w każdym etapie osoba z pewnym
// prawdopodobieństwem zostaje przy dotychczasowym stylu, a jeśli zmienia — wybiera z rozkładu typowego dla wieku, z premią
// dla „ulubionego” stylu z profilu DNA (ta sama osoba wraca do swoich upodobań). Łysiejący mężczyźni zwykle skracają włosy
// albo golą głowę, część zapuszcza brodę; starsi panowie częściej noszą wąsy (polskie realia pokolenia 50+).
// Czysty TypeScript, bez stanu gry — wynik zależy tylko od (DNA, wiek, płeć, pochodzenie).
//
// Realia (tylko komentarz): łysiejący mężczyźni często wybierają krótką fryzurę lub golenie głowy (Muscarella i Cunningham 1996 —
// postrzeganie ogolonej głowy); broda jako moda od ok. 2010 r. dotyczy głównie 20–40-latków; wąsy — typowe dla starszego
// pokolenia polskich mężczyzn (obserwacja obyczajowa, m.in. ankiety CBOS o wyglądzie i reklamy z lat 80.–90.); kobiety po 50 r.ż.
// częściej skracają włosy (zalecenia fryzjerskie przy przerzedzeniu, skala Ludwiga).
import { losDna } from "../dna";
import { genyStarzenia, type KontekstGenow } from "./geny";
import { norwoodWWieku, wlosyZNorwooda } from "./twarz";

/** Kody fryzur jak w ParametryTwarzy.fryzura (mężczyźni 0–7, kobiety 10–16). */
export const FRYZURY_M = ["krótko", "maszynka", "krótkie boki, dłuższa góra", "ogolona głowa", "loki/afro", "dredy", "dłuższe związane (kok)", "średnie zaczesane"] as const;
export const FRYZURY_K: Record<number, string> = { 10: "długie rozpuszczone", 11: "kucyk", 12: "bob", 13: "krótkie", 14: "loki/afro", 15: "kok", 16: "bob podwinięty" };
/** Kody zarostu jak w ParametryTwarzy.zarost. */
export const ZAROSTY = ["gładko ogolony", "kilkudniowy zarost", "krótka broda", "pełna broda", "kozia bródka", "wąsy + zarost", "wąsy"] as const;

export interface KontekstStylu extends KontekstGenow {
  /** ciemna karnacja (afro, dredy, maszynka) 0..1 */ ciemna?: number;
  /** pochodzenie wschodnioazjatyckie — rzadziej broda */ azja?: boolean;
  /** ulubiona fryzura z profilu DNA (profilWygladu().detale.fryzura, 0..11) */ ulubionaFryzura?: number;
  /** ulubiony zarost z profilu DNA (profilWygladu().detale.zarost, 0..5) */ ulubionyZarost?: number;
}

export interface StylWCzasie {
  /** kod fryzury (mężczyźni 0–7, kobiety 10–16) */ fryzura: number;
  /** kod zarostu 0–6 (kobiety 0) */ zarost: number;
  /** długość/gęstość brody w tym etapie 0.35..1 */ dlugoscZarostu: number;
  /** numer etapu życia (0 = od 14 r.ż.) — ziarno drobnych zmian (boki, długość) */ etap: number;
  /** wiek, w którym zaczął się obecny etap */ odWieku: number;
}

type Wagi = [number, number][]; // [kod, waga]

function wybierz(w: Wagi, r: number, ulubiony: number | null): number {
  const ww = w.map(([k, x]) => [k, x * (k === ulubiony ? 3 : 1)] as [number, number]);
  const s = ww.reduce((a, [, x]) => a + x, 0); let t = r * s;
  for (const [k, x] of ww) { t -= x; if (t <= 0) return k; }
  return ww[ww.length - 1][0];
}

function wagiFryzuryM(wiek: number, ciemna: boolean, lysy: boolean, zakola: boolean): Wagi {
  if (lysy) return ciemna ? [[3, 60], [1, 40]] : [[3, 42], [1, 36], [0, 22]];
  if (ciemna) {
    if (wiek < 30) return [[1, 30], [4, 20], [5, 14], [2, 18], [3, 10], [0, 8]];
    if (wiek < 45) return [[1, 38], [3, 22], [4, 12], [5, 8], [2, 10], [0, 10]];
    return [[1, 45], [3, 30], [0, 20], [4, 5]];
  }
  const z = zakola ? 0.5 : 1; // przy zakolach rzadziej dłuższa góra i grzywka
  if (wiek < 18) return [[0, 26], [1, 16], [2, 40 * z], [7, 14 * z], [4, 4]]; // nastolatki: bez ogolonej głowy i koka
  if (wiek < 23) return [[0, 20], [1, 14], [2, 36 * z], [7, 14 * z], [4, 5], [6, 4], [3, 4]];
  if (wiek < 35) return [[0, 30], [2, 25 * z], [1, 15], [7, 15 * z], [3, 9], [6, 3], [4, 3]];
  if (wiek < 50) return [[0, 44], [1, 20], [7, 15 * z], [2, 9 * z], [3, 12]];
  return [[0, 55], [7, 18 * z], [1, 15], [3, 12]];
}

function wagiFryzuryK(wiek: number, ciemna: boolean): Wagi {
  const a: Wagi = ciemna && wiek < 55 ? [[14, 30]] : [];
  if (wiek < 25) return [...a, [10, 34], [11, 34], [12, 11], [15, 11], [16, 7], [13, 3]];
  if (wiek < 40) return [...a, [10, 26], [11, 24], [12, 20], [16, 14], [15, 11], [13, 2]];
  if (wiek < 55) return [...a, [12, 30], [16, 26], [13, 10], [10, 11], [11, 11], [15, 12]];
  return [[12, 32], [16, 30], [13, 20], [15, 18]];
}

function wagiZarostu(wiek: number, lysy: boolean, azja: boolean): Wagi {
  const b = lysy ? 1.5 : 1, a = azja ? 0.35 : 1; // łysiejący częściej z brodą, Azjaci rzadziej
  if (wiek < 23) return [[0, 40], [1, 35], [2, 14 * a], [4, 5 * a], [5, 4], [3, 2 * a]];
  if (wiek < 40) return [[0, 25], [1, 30], [2, 22 * a * b], [3, 13 * a * b], [4, 5 * a], [5, 3], [6, 2]];
  if (wiek < 60) return [[0, 35], [1, 18], [2, 15 * a * b], [3, 12 * a * b], [4, 5 * a], [5, 6], [6, 9]];
  return [[0, 45], [1, 8], [2, 10 * a], [3, 12 * a * b], [5, 6], [6, 19]];
}

const pamiec = new Map<string, StylWCzasie>();

/** Fryzura i zarost osoby w danym wieku (etapy życia z DNA). Ciągłość: w obrębie etapu styl się nie zmienia. */
export function stylWCzasie(dna: number, wiek: number, k: KontekstStylu = {}): StylWCzasie {
  const K = k.plec === "K", ciemna = (k.ciemna ?? 0) > 0.5;
  const klucz = `${dna >>> 0}|${Math.floor(wiek)}|${K ? "K" : "M"}|${k.pochodzenie ?? ""}|${ciemna ? 1 : 0}|${k.azja ? 1 : 0}|${k.ulubionaFryzura ?? ""}|${k.ulubionyZarost ?? ""}`;
  const z = pamiec.get(klucz); if (z) return z;
  const g = genyStarzenia(dna, k);
  const r = losDna(((dna >>> 0) ^ 0x2f1e9a37) >>> 0); // osobny strumień — granice etapów życia
  const ulF = k.ulubionaFryzura != null ? (K ? [10, 11, 12, 13, 15, 16][k.ulubionaFryzura % 6] : [0, 0, 2, 2, 1, 7, 0, 2, 1, 7, 3, 6][k.ulubionaFryzura % 12]) : null;
  const ulZ = k.ulubionyZarost != null ? [0, 1, 1, 2, 3, 6][k.ulubionyZarost % 6] : null;
  let fryzura = -1, zarost = -1, dl = 0.6, etap = 0, start = 14;
  for (let t = 14; t <= Math.max(14, wiek); etap++) {
    const re = losDna(((dna >>> 0) ^ Math.imul(etap + 1, 0x9e3779b1)) >>> 0);
    const norwood = norwoodWWieku(g, t, K ? "K" : "M");
    const w = wlosyZNorwooda(norwood, g.odCzubka);
    const lysy = !K && (norwood >= 4.2 || w.lysina > 0.35);
    // czy w tym etapie zmienia styl (młodzi częściej); łysienie wymusza decyzję o krótkich włosach
    const zostaje = 0.3 + 0.45 * Math.min(1, Math.max(0, (t - 18) / 40));
    // łysienie wymusza krótkie włosy; kobiety po ok. 58 r.ż. zwykle skracają długie, rozpuszczone włosy (przerzedzenie, wygoda)
    const wymus = (lysy && fryzura !== 3 && fryzura !== 1 && fryzura !== 0) || (K && t >= 58 && (fryzura === 10 || fryzura === 11) && re() < 0.75);
    if (fryzura < 0 || wymus || re() > zostaje) fryzura = K ? wybierz(wagiFryzuryK(t, ciemna), re(), ulF) : wybierz(wagiFryzuryM(t, ciemna, lysy, w.zakola > 0.5), re(), ulF);
    else re();
    if (!K && t >= 17) { // zarost od dojrzewania; pierwszy etap dorosły — zwykle gładko albo kilkudniowy
      if (zarost < 0 || re() > zostaje) { zarost = wybierz(wagiZarostu(t, lysy, !!k.azja), re(), ulZ); dl = 0.35 + re() * 0.65; }
      else { re(); re(); dl = Math.min(1, dl + 0.05); }
    }
    start = t;
    // długość etapu: 2,5–6,5 roku do 25 r.ż., 4–10 lat do 45, 6–16 lat później
    t += t < 25 ? 2.5 + r() * 4 : t < 45 ? 4 + r() * 6 : 6 + r() * 10;
    if (t > wiek) break;
  }
  if (!K && zarost < 0 && wiek >= 17) { // etap zaczął się przed dojrzewaniem — wybór zarostu od 17 r.ż. (stały do końca etapu)
    const rz = losDna(((dna >>> 0) ^ Math.imul(etap + 1, 0x85ebca6b)) >>> 0);
    zarost = wybierz(wagiZarostu(17, false, !!k.azja), rz(), ulZ); dl = 0.35 + rz() * 0.65;
  }
  const wynik: StylWCzasie = { fryzura, zarost: K ? 0 : Math.max(0, zarost), dlugoscZarostu: dl, etap, odWieku: start };
  if (pamiec.size > 4000) pamiec.clear();
  pamiec.set(klucz, wynik);
  return wynik;
}

/** Historia stylu osoby (do testera i opisów): kolejne ZMIANY wyglądu (etapy bez zmiany pomijane) z wiekiem początku. */
export function historiaStylu(dna: number, doWieku: number, k: KontekstStylu = {}): StylWCzasie[] {
  const out: StylWCzasie[] = [];
  for (let w = 14; w <= doWieku; w++) { const s = stylWCzasie(dna, w, k); const o = out[out.length - 1]; if (!o || (o.etap !== s.etap && (o.fryzura !== s.fryzura || o.zarost !== s.zarost))) out.push(s); }
  return out;
}
