// System atrybutów i OVERALL zawodnika (własny, oryginalny).
// Overall (umiej) = ważone złożenie atrybutów piłkarskich wg pozycji. „prz" (przywództwo) jest poza overall.
import { los, losInt } from "./losuj";
import type { Atrybuty, Pozycja, Zawodnik } from "./types";
import { rozwinDetale, rozwinGrupe, wagiKompozytow } from "./umiejetnosci";

/** Atrybuty piłkarskie wchodzące do overall (bez przywództwa). */
export const SKILL = ["br", "obr", "czy", "pod", "dry", "str", "szy", "fiz"] as const;
export type SkillKey = (typeof SKILL)[number];

/** Wagi atrybutów-podsumowań w overall wg kategorii (suma = 1) — agregat wag umiejętności szczegółowych typowej
 *  pozycji kategorii (ŚO / ŚP / NAP / BR). Dokładny OVR liczy `umiejetnosci.ovrDetali` z umiejętności i pozycji szczegółowej. */
export const WAGI: Record<Pozycja, Partial<Record<SkillKey, number>>> = {
  BR: wagiKompozytow("BR") as Partial<Record<SkillKey, number>>,
  OBR: wagiKompozytow("OBR") as Partial<Record<SkillKey, number>>,
  POM: wagiKompozytow("POM") as Partial<Record<SkillKey, number>>,
  NAP: wagiKompozytow("NAP") as Partial<Record<SkillKey, number>>,
};

/** 3–4 kluczowe atrybuty pozycji (do podświetlenia w UI). */
export function kluczoweAtryby(poz: Pozycja): SkillKey[] {
  return (Object.entries(WAGI[poz]) as [SkillKey, number][]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
}

/** Overall z atrybutów wg pozycji (zaokrąglony). */
export function overall(poz: Pozycja, a: Atrybuty): number {
  let s = 0;
  for (const [k, w] of Object.entries(WAGI[poz]) as [SkillKey, number][]) s += (a[k] ?? 0) * w;
  return Math.round(s * 10) / 10;
}

// Profil pozycji: przesunięcia atrybutów względem poziomu bazowego (kluczowe wyżej, nieistotne niżej).
const PROFIL: Record<Pozycja, Partial<Record<SkillKey, number>>> = {
  BR:  { br: 18, czy: 6, fiz: 2, pod: -2, obr: -6, dry: -10, str: -18, szy: -10 },
  OBR: { obr: 12, czy: 6, fiz: 6, szy: 0, pod: -2, dry: -6, str: -12, br: -34 },
  POM: { pod: 8, dry: 6, czy: 4, obr: -2, szy: 0, fiz: -2, str: -4, br: -34 },
  NAP: { str: 12, dry: 6, szy: 6, fiz: 0, pod: -4, obr: -12, czy: -4, br: -36 },
};

const klamp = (x: number, lo = 1, hi = 99) => Math.max(lo, Math.min(hi, x));

/** Generuje atrybuty tak, by OVERALL ≈ poziom L (balans zachowany). Przywództwo osobno. */
export function generujAtrybuty(poz: Pozycja, L: number, wiek: number): Atrybuty {
  const prof = PROFIL[poz];
  const a: Atrybuty = { br: 0, obr: 0, czy: 0, pod: 0, dry: 0, str: 0, szy: 0, fiz: 0, prz: 0 };
  for (const k of SKILL) a[k] = L + (prof[k] ?? 0) + los(-5, 5);
  // korekta: przesuń wszystkie o tyle, by overall = L
  const shift = L - overall(poz, a);
  for (const k of SKILL) a[k] = Math.round(klamp(a[k] + shift));
  // przywództwo: rośnie z wiekiem i częściej u BR/OBR (realni kapitanowie)
  a.prz = Math.round(klamp(los(22, 62) + (wiek >= 29 ? 12 : wiek >= 25 ? 5 : 0) + (poz === "BR" || poz === "OBR" ? 8 : 0), 5, 99));
  return a;
}

/** Rozwija (lub obniża) zawodnika o delta OVR — przez umiejętności szczegółowe (engine/umiejetnosci.ts):
 *  rozkład zależy od wieku (młodzi: fizyka i technika, dojrzali: mentalność; po 30. r.ż. spada szybkość, rośnie doświadczenie).
 *  Wzrost nie przekracza potencjału. */
export function rozwinAtrybuty(z: Zawodnik, delta: number) {
  rozwinDetale(z, delta);
}

/** Rozwija JEDNĄ grupę umiejętności (dawny atrybut — trening indywidualny/fokus). Grupa liczona do OVR rośnie do potencjału;
 *  „prz" (przywództwo) i grupy spoza wag pozycji rosną swobodnie, nie zmieniając overall. */
export function rozwinAtrybut(z: Zawodnik, key: keyof Atrybuty, delta: number) {
  rozwinGrupe(z, key, delta);
}

/** Pełne nazwy atrybutów (UI). */
export const ETYKIETA_ATRYB: Record<keyof Atrybuty, string> = {
  br: "Bramkarstwo", obr: "Obrona", czy: "Czytanie gry", pod: "Podanie",
  dry: "Drybling", str: "Wykończenie", szy: "Szybkość", fiz: "Fizyczność", prz: "Przywództwo",
};
