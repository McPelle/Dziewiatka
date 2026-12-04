// Fazy i mikrocykle okresu przygotowawczego: badania i testy → blok ogólnorozwojowy (wytrzymałość tlenowa, siła ogólna) →
// blok ukierunkowany (siła specjalna, moc, wytrzymałość szybkościowa, szybkość) → blok taktyczny → mikrocykl startowy.
// Rytm tygodnia wg szczebla: zawodowcy 1–2 treningi dziennie (na obozie zwykle 2), amatorzy 2–4 treningi w tygodniu
// wieczorami (praca, szkoła), sparing w weekend. Zimą w kraju hala / sztuczna murawa, latem przy upale trening rano i wieczorem.
import { profil, type Rodzaj } from "./szczeble";

export type TypDnia = "urlop" | "badania" | "trening" | "dwaTreningi" | "sparing" | "regeneracja" | "wolne" | "podroz" | "mecz";
export interface DzienPlanu { typ: TypDnia; faza: string; tresc: string; obciazenie: number }

export const NAZWY_FAZ = ["Badania i testy", "Blok ogólnorozwojowy", "Blok ukierunkowany", "Blok taktyczny", "Mikrocykl startowy"] as const;
const TRESCI: string[][] = [
  ["badania lekarskie, EKG i krew", "testy wydolnościowe i ważenie"],
  ["wytrzymałość tlenowa — biegi ciągłe i interwały ekstensywne", "siła ogólna — obwody stacyjne i siłownia", "stabilizacja i prewencja urazów (core, mięśnie dwugłowe)", "gry na dużej przestrzeni, posiadanie piłki"],
  ["siła specjalna i moc — plyometria, skoki", "wytrzymałość szybkościowa — gry 4×4 i 5×5 na małych polach", "szybkość i zwinność — starty, zmiany kierunku", "pressing i odbiór w grach zadaniowych"],
  ["gra pozycyjna i budowanie akcji", "pressing wysoki i przejścia", "stałe fragmenty gry", "warianty taktyczne pod pierwszego rywala"],
  ["szybkość i świeżość — mniejsza objętość", "stałe fragmenty i odprawa", "gierka kontrolna, generalna próba ustawienia"],
];

/** Indeks fazy wg dnia przygotowań (od 0) i ich długości. */
export function faza(dzienPrzyg: number, dniPrzyg: number): number {
  if (dzienPrzyg < Math.min(2, Math.max(1, Math.floor(dniPrzyg / 10)))) return 0;
  const f = dzienPrzyg / Math.max(1, dniPrzyg);
  return f < 0.35 ? 1 : f < 0.68 ? 2 : f < 0.88 ? 3 : 4;
}

/** Dzień tygodnia (0 = pon) → typ dnia w rytmie szczebla. Sparingi i obóz nakładane w gra.ts. */
export function dzienTygodnia(poziom: number, dt: number, naObozie: boolean, f: number): TypDnia {
  const p = profil(poziom);
  if (f === 0) return "badania";
  if (naObozie) return dt === 6 && poziom >= 3 ? "wolne" : p.dwaTreningi && dt !== 2 && dt !== 6 ? "dwaTreningi" : dt === 6 ? "regeneracja" : "trening";
  if (p.zawodowy || poziom === 4) {
    if (dt === 6) return "wolne";
    if (dt === 2 && poziom <= 3) return "regeneracja";
    return p.dwaTreningi && (dt === 0 || dt === 1 || dt === 3) && f <= 2 ? "dwaTreningi" : "trening";
  }
  const n = p.treningiTydz; // amatorzy: wtorek, czwartek, piątek (+ środa przy 4)
  const dni = n >= 4 ? [0, 1, 3, 4] : n === 3 ? [1, 3, 4] : [2, 4];
  return dni.includes(dt) ? "trening" : "wolne";
}

export function trescDnia(f: number, typ: TypDnia, r: () => number, rodzaj: Rodzaj, poziom: number, upal: number | null, snieg: boolean): string {
  if (typ === "wolne") return "dzień wolny";
  if (typ === "regeneracja") return "regeneracja: basen, rozciąganie, krioterapia" + (poziom >= 4 ? "" : ", odprawa wideo");
  const t = TRESCI[f]; const a = t[Math.floor(r() * t.length)];
  let b = typ === "dwaTreningi" ? t[(t.indexOf(a) + 1 + Math.floor(r() * (t.length - 1))) % t.length] : "";
  if (b === a) b = "";
  let gdzie = "";
  if (rodzaj === "zima" && snieg) gdzie = poziom <= 2 ? " (podgrzewane boisko / hala)" : " (hala i boisko ze sztuczną murawą — główne pod śniegiem)";
  else if (rodzaj === "zima" && poziom >= 4) gdzie = " (sztuczna murawa)";
  if (upal) gdzie += ` — upał ${upal}°C: zajęcia o 9:00${typ === "dwaTreningi" ? " i 19:00" : ""}, przerwy na nawodnienie`;
  return typ === "dwaTreningi" && b ? `rano: ${a}; po południu: ${b}${gdzie}` : `${a}${gdzie}`;
}

/** Obciążenie dnia (jednostki umowne) — do licznika zmęczenia i ryzyka urazów. */
export const OBC: Record<TypDnia, number> = { urlop: 0, badania: 0.4, trening: 1, dwaTreningi: 1.75, sparing: 1.35, regeneracja: 0.3, wolne: 0, podroz: 0.2, mecz: 1.6 };
