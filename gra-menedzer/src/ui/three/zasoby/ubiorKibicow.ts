// UBIÓR KIBICÓW NA TRYBUNACH (sylwetki z atlasu + kibice 3D z bliska — ten sam człowiek, ten sam strój w obu LOD):
//  • każdy kibic ma z DNA miejsca DWIE warstwy: koszulkę (kolor instancji: koszulka meczowa klubu w barwie 1 albo 2,
//    biała, czarna, szara, granatowa, zwykły t-shirt) i kurtkę (atrybut aKurtka: czarna, granatowa, grafitowa, oliwkowa,
//    bordowa, beżowa, klubowa bluza/kurtka, kolorowy puchowy bezrękawnik…) — shader wybiera warstwę wg uZima
//    (ten sam kibic zawsze tak samo: próg z DNA), więc lato = koszulki, zima = kurtki, wiosna/jesień = mieszanka;
//  • szalik na szyi w barwach klubu (sektor gości — barwy gości), zimą częściej, w młynie prawie każdy;
//  • czapki zimowe (uCzapki z mechanizmu pogody — pogodaSwiatlo/sezon3d.ts) w barwach klubu, ciemne albo jasne, z pomponem.
// Barwy klubu i gości są uniformami materiału (per stadion), pora roku i czapki — wspólne (ustawia ostatnia scena:
// stadion3d z daty gry, potem studio pogody z temperatury dnia meczu).
import * as THREE from "three";

/** Wspólne uniformy ubioru tłumu: uZima 0 (upał: koszulki) … 1 (mróz: kurtki), uCzapki — udział czapek zimowych 0..1. */
/** 2.1.27 (G58, sesja 3): uLato 0/1 — letni ubiór tłumu plaży (szorty: gołe łydki u części kibiców, więcej czapek z daszkiem).
 *  Ustawia tylko scena dyscypliny z temperaturą dnia (MeczGrany3D, plaża ≥ LATO_TLUMU) i zeruje przy zwolnieniu — 11 × 11 i hala bez zmian. */
export const U_UBIOR = { uZima: { value: 0.5 }, uCzapki: { value: 0 }, uLato: { value: 0 } };

/** Średnia temperatura miesiąca w Polsce (°C, dzień meczowy) — gdy brak planu pogody (podgląd stadionu, menu). */
const SREDNIA_MIESIACA = [-1, 0, 4, 9, 14, 17, 19, 19, 14, 9, 4, 0];

/** Ile kibiców w kurtkach przy danej temperaturze: ≥ 22°C nikt, ≤ 3°C wszyscy (próg w shaderze: progKurtki — od ok. 4°C komplet). */
export const progKurtki = (z: number) => Math.min(1, z * 1.06);
export function zimaZTemperatury(t: number): number { return Math.max(0, Math.min(1, (22 - t) / 19)); }
/** Ubiór tłumu w dniu meczu: z temperatury, ale nie lżej niż pora roku — w grudniu–lutym cały stadion (też młyn) w kurtkach
 *  / bluzach z długim rękawem nawet w odwilż (+8°C), w listopadzie i marcu prawie cały (kibic ubiera się na 2 h w bezruchu). */
export function zimaUbioru(temp: number, data?: Date): number {
  const m = data ? data.getMonth() : -1, min = m === 11 || (m >= 0 && m <= 1) ? 1 : m === 10 || m === 2 ? 0.9 : 0;
  return Math.max(min, zimaZTemperatury(temp));
}
/** Ubiór tłumu z samej daty (średnia miesiąca). */
export function zimaZDaty(d: Date): number { return zimaZTemperatury(SREDNIA_MIESIACA[d.getMonth()] ?? 12); }
/** Udział czapek zimowych z samej daty (jak engine/pogoda sezonSceny: ≤ 0°C 78%, ≤ 4°C 55%, ≤ 8°C 28%). */
export function czapkiZDaty(d: Date): number { const t = SREDNIA_MIESIACA[d.getMonth()] ?? 12; return t <= 0 ? 0.78 : t <= 4 ? 0.55 : t <= 8 ? 0.28 : 0; }

const KASUAL = ["#b33a3a", "#2f6db5", "#3c8a4e", "#e2c044", "#d9d4c7", "#6d4c8c", "#e07b39", "#5fa3c7", "#c56a8f", "#7d8f3a"];
const KURTKI = ["#17181b", "#17181b", "#1e2a44", "#3b3e44", "#4a5236", "#5b1e27", "#8b7a5c", "#2d3a2e", "#454a55", "#1d2333"];
const PUCHOWE = ["#b0282e", "#2649a8", "#d0632a", "#d8d8d8", "#2e7d5b"];
/** Kurtka w barwie klubu — przyciemniona jak kolor tkaniny w cieniu (kurtka, nie koszulka meczowa). */
const ciemniej = (hex: string, f: number) => "#" + new THREE.Color(hex).multiplyScalar(f).getHexString();

/** Rodzaj kibica na trybunie (życzenie gracza 29.12): młyn stoi cały mecz, bojówka obok niego bez barw, wzdłuż boiska zwykli, dalej rodziny, w środku
 *  trybuny głównej goście honorowi. */
export type TypKibica = "mlyn" | "bojowka" | "zwykly" | "rodzina" | "vip";
const CIEMNE = ["#131417", "#17181b", "#1b1f27", "#22252b", "#101215", "#20242e", "#2a2c30"];
/** ilu widzów stoi w młynie (generatorKibicow/plan: 15–30% widowni wg siły sceny; bez gniazdowego — klub młyna nie ma) i ilu z nich to bojówka */
export function wielkoscMlyna(widzowie: number, k: { gniazdowy: boolean; pirotechnika: number }): { mlyn: number; bojowka: number } {
  if (!k.gniazdowy || widzowie < 60) return { mlyn: 0, bojowka: 0 }; const mlyn = Math.round(widzowie * (k.pirotechnika > 0.55 ? 0.3 : k.pirotechnika > 0.2 ? 0.22 : 0.15)); return { mlyn, bojowka: Math.min(70, Math.round(mlyn * 0.05)) };
}

/**
 * Strój kibica z DNA miejsca. `k1`, `k2` — barwy jego drużyny (gospodarzy albo gości), `mlyn` — sektor najzagorzalszych
 * (więcej koszulek meczowych i klubowych bluz). Zwraca kolory CSS: koszulka (kolor instancji) i kurtka (atrybut aKurtka).
 */
export function ubiorKibica(dna: number, k1: string, k2: string, o: { gosc?: boolean; mlyn?: boolean; typ?: TypKibica } = {}): { koszulka: string; kurtka: string } {
  if (o.typ === "bojowka") { const x = CIEMNE[dna % CIEMNE.length]; return { koszulka: x, kurtka: x }; } // zwarta grupa bez barw
  if (o.typ === "vip") { const x = (dna >>> 7) % 5; return { koszulka: ["#e9ebee", "#dfe6ef", "#1f2632", "#f1efe9", "#2b2f36"][x], kurtka: ["#1c2230", "#23262b", "#3a3128", "#2a3142", "#4a4d52"][(dna >>> 11) % 5] }; } // trybuna honorowa: koszule, marynarki, płaszcze
  const a = ((dna >>> 5) % 1000) / 1000, b = ((dna >>> 15) % 997) / 997, c = ((dna >>> 23) % 101) / 101;
  const klubowo = o.typ === "rodzina" ? 0.2 : o.mlyn ? 0.72 : o.gosc ? 0.66 : 0.46; // udział koszulek meczowych (w młynie i na wyjeździe prawie wszyscy w barwach)
  let koszulka: string;
  if (a < klubowo * 0.72) koszulka = k1;
  else if (a < klubowo) koszulka = k2;
  else if (a < klubowo + 0.08) koszulka = "#e8e6e1";
  else if (a < klubowo + 0.18) koszulka = "#16171a";
  else if (a < klubowo + 0.24) koszulka = "#8a8d91";
  else if (a < klubowo + 0.31) koszulka = "#24324f";
  else koszulka = KASUAL[Math.floor(c * KASUAL.length) % KASUAL.length];
  let kurtka: string;
  const klubKurtki = o.mlyn ? 0.34 : o.gosc ? 0.3 : 0.13; // klubowe bluzy, kurtki i softshelle (sklep kibica)
  if (b < klubKurtki * 0.75) kurtka = ciemniej(k1, 0.72);
  else if (b < klubKurtki) kurtka = ciemniej(k2, 0.72);
  else if (b < klubKurtki + 0.07) kurtka = PUCHOWE[Math.floor(c * PUCHOWE.length) % PUCHOWE.length];
  else kurtka = KURTKI[Math.floor(((dna >>> 9) % 1009) / 1009 * KURTKI.length) % KURTKI.length];
  return { koszulka, kurtka };
}

/** Uniformy barw materiału kibiców (per stadion): uKlub1/2 — gospodarze, uGosc1/2 — sektor gości. */
export function uniformyBarw(k1: string, k2: string, g?: [string, string]): Record<string, THREE.IUniform> {
  return { uKlub1: { value: new THREE.Color(k1) }, uKlub2: { value: new THREE.Color(k2) }, uGosc1: { value: new THREE.Color(g?.[0] ?? k2) }, uGosc2: { value: new THREE.Color(g?.[1] ?? k1) } };
}

/** Deklaracje GLSL fragmentu (uniformy ubioru i barw). */
export const GLSL_UBIOR_DEKL = "uniform float uZima; uniform float uCzapki; uniform vec3 uKlub1; uniform vec3 uKlub2; uniform vec3 uGosc1; uniform vec3 uGosc2;";

/**
 * Wspólne funkcje GLSL (fragment): `ind` = ułamek DNA kibica (vInd), `gosc` 0/1, `mlyn` 0/1.
 *  kurtkaKibica — czy ma na sobie kurtkę / bluzę z długim rękawem (próg z DNA vs uZima; w młynie przy łagodnej pogodzie
 *    częściej koszulki, ale w zimie — uZima ≈ 1, grudzień–luty — WSZYSCY, także młyn: zero krótkich rękawów);
 *  szalikKibica — czy ma szalik na szyi; czapkaKibica — czy ma czapkę zimową; kolorCzapki — barwa czapki (pas/pompon osobno).
 */
export const GLSL_UBIOR = /* glsl */ `
float progKurtki(float z) { return min(1.0, z * 1.06); }
float kurtkaKibica(float ind, float mlyn) { float h = fract(ind * 11.17 + 0.37); return step(h, progKurtki(uZima) - 0.12 * mlyn * (1.0 - uZima)); }
float szalikKibica(float ind, float mlyn) { return step(fract(ind * 5.71 + 0.11), mix(0.07, 0.36, uZima) + mlyn * 0.3); }
float czapkaKibica(float ind) { return step(fract(ind * 7.31 + 0.13), uCzapki); }
vec3 barwa1(float gosc) { return mix(uKlub1, uGosc1, gosc); }
vec3 barwa2(float gosc) { return mix(uKlub2, uGosc2, gosc); }
vec3 kolorCzapki(float ind, float gosc) { float w = fract(ind * 3.7); return w < 0.34 ? barwa1(gosc) : w < 0.48 ? barwa2(gosc) : w < 0.8 ? vec3(0.03, 0.035, 0.045) : w < 0.9 ? vec3(0.2, 0.21, 0.23) : vec3(0.75, 0.74, 0.72); }
vec3 kolorSzalika(float t, float gosc) { return mix(barwa1(gosc), barwa2(gosc), step(0.5, fract(t))); }
`;
