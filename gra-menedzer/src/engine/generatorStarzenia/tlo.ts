// Generator starzenia — osoby bez trwałego wieku: tło (kibic, steward, policjant), postacie scen bez danych (rzecznik, dziennikarze,
// działacz na ceremonii, fotoreporter, robotnik budowy) i tłum na trybunach (uproszczone warianty wiekowe w shaderze).
// Wiek z DNA, ten sam dla twarzy (twarzParametry), budowy ciała (budowaGra.osobaTla) i tłumu (kibic3d: GLSL_STARZENIE_KIBICA).
import { losDna, type RolaOsoby } from "../dna";

/** Ułamek z DNA używany też przez tłum na trybunach (aDna.x = ((dna >>> 2) % 9973) / 9973 w stadion3d). */
export const ulamekTla = (dna: number): number => ((dna >>> 2) % 9973) / 9973;

/** Wiek kibica z ułamka DNA: 11% dzieci 6–14, 9% młodzież 15–18, dorośli 19–78, w tym ok. 17% po sześćdziesiątce. Ta sama funkcja w GLSL.
 *  Podział wieku — MODEL (kluby nie publikują pełnych tabel; badania mówią tylko „głównie wiek średni, ok. 1/3 przychodzi z rodziną”). */
function wiekPoczatkowy(u: number): number {
  if (u < 0.11) return 6 + Math.floor((u / 0.11) * 9);
  if (u < 0.2) return 15 + Math.floor(((u - 0.11) / 0.09) * 4);
  return 19 + Math.floor(Math.pow((u - 0.2) / 0.8, 1.4) * 60);
}

/** ST2 (2.4.0): widownia starzeje się razem z karierą. Ile sezonów minęło od pierwszego (2026/27) — ustawia budowa stadionu; bez zapisu w karierze. */
let LATA = 0; export const PIERWSZY_SEZON_WIDOWNI = 2026;
export function ustawSezonWidowni(sezon: number | undefined): number { return (LATA = Math.max(0, Math.min(120, Math.round((sezon ?? PIERWSZY_SEZON_WIDOWNI) - PIERWSZY_SEZON_WIDOWNI)))); }
export const lataWidowni = () => LATA;
const ulam = (x: number) => x - Math.floor(x);
/** Wiek osoby z tego miejsca: co sezon o rok starsza (siwizna, zakola, zmarszczki, sylwetka liczą się z wieku). Po 8–25 sezonach, najpóźniej przed 85. rokiem życia, miejsce przejmuje ktoś nowy,
 *  więc trybuna jako całość nie starzeje się bez końca. Długość karnetu — MODEL. Ta sama funkcja w GLSL. */
export function wiekKibicaZUlamka(u: number, lata = LATA): number {
  const b = wiekPoczatkowy(u); if (lata <= 0) return b; const R = Math.min(84 - b, 8 + Math.floor(ulam(u * 97.31) * 18)); if (lata < R) return b + lata; let l = lata - R;
  for (let g = 1; g < 12; g++) { const T = 10 + Math.floor(ulam(u * 31.7 + g * 0.4142) * 18); if (l < T) return Math.max(6, Math.min(84 - T, wiekPoczatkowy(ulam(u * 53.17 + g * 0.618034)) - Math.floor(T / 2))) + l; l -= T; } return b;
}

export type RolaTla = "kibic" | "steward" | "policjant";
/** kobiety na meczach Ekstraklasy: średnio 21,8%, od 14 do 25% zależnie od klubu (badanie Selectivv, sezon 2018/2019); przyjęte 24%, bo udział rośnie (MODEL) */
const P_KOBIET: Record<RolaTla, number> = { kibic: 0.24, steward: 0.1, policjant: 0.15 };

/** Płeć osoby tła (jak engine/budowaGra.osobaTla). */
export function plecTla(dna: number, rola: RolaTla): "M" | "K" { const r = losDna(((dna >>> 0) ^ 0x2545f491) >>> 0); return r() < P_KOBIET[rola] ? "K" : "M"; }

/** Wiek osoby tła z DNA sceny (kibic — rozkład trybun; służby 21–57). */
export function wiekTla(dna: number, rola: RolaTla): number {
  const u = ulamekTla(dna);
  return rola === "kibic" ? wiekKibicaZUlamka(u) : 21 + Math.floor(u * 37);
}

/** Typowe przedziały wieku ról (gdy osoba nie ma zapisanego wieku): realne dla polskiej piłki (sędziowie centralni ok. 25–47,
 *  limit wieku sędziów 45 lat na szczeblu centralnym z możliwością przedłużenia; trenerzy 30–70; prezesi klubów amatorskich często 50+). */
const ZAKRES: Record<RolaOsoby, [number, number]> = {
  zawodnik: [18, 35], bramkarz: [18, 38], junior: [14, 18], trener: [33, 68], sztab: [24, 66], sedzia: [21, 47], prezes: [40, 75],
  kibic: [8, 75], steward: [21, 57], policjant: [21, 57], dziennikarz: [23, 66], inna: [22, 70],
};

/** Wiek domyślny osoby bez danych (z DNA, stały). Tło — jak wiekTla. */
export function wiekDomyslny(dna: number, rola: RolaOsoby = "inna"): number {
  if (rola === "kibic" || rola === "steward" || rola === "policjant") return wiekTla(dna, rola);
  const [a, b] = ZAKRES[rola] ?? ZAKRES.inna;
  const r = losDna(((dna >>> 0) ^ 0x7f4a7c15) >>> 0);
  const t = (r() + r() + r()) / 3; // większość w środku przedziału
  return Math.round(a + (b - a) * t);
}

/** GLSL dla tłumu (kibic3d): wiek z ułamka DNA (vInd) i uproszczone starzenie — siwizna i łysina rosną z wiekiem; dzieci bez zmian. */
export const GLSL_STARZENIE_KIBICA = /* glsl */ `
uniform float uLata;
float wiekPocz(float u){ return u < 0.11 ? 6.0 + floor(u / 0.11 * 9.0) : u < 0.2 ? 15.0 + floor((u - 0.11) / 0.09 * 4.0) : 19.0 + floor(pow((u - 0.2) / 0.8, 1.4) * 60.0); }
float wiekKibica(float u){ float b = wiekPocz(u); if (uLata < 0.5) return b; float R = min(84.0 - b, 8.0 + floor(fract(u * 97.31) * 18.0)); if (uLata < R) return b + uLata; float l = uLata - R;
  for (int i = 1; i < 12; i++) { float g = float(i), T = 10.0 + floor(fract(u * 31.7 + g * 0.4142) * 18.0); if (l < T) return max(6.0, min(84.0 - T, wiekPocz(fract(u * 53.17 + g * 0.618034)) - floor(T / 2.0))) + l; l -= T; } return b; }
// x = siwizna 0..1, y = łysina (1 = czubek bez włosów)
vec2 starzenieKibica(float wiek, float los){
  float siw = clamp((wiek - 33.0 - los * 18.0) / 28.0, 0.0, 1.0);
  float lys = step(fract(los * 7.31), smoothstep(30.0, 70.0, wiek) * 0.5);
  return vec2(siw, lys);
}
`;
