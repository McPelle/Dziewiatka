// P118 (2.1.18): kolory dla daltonistów — czysta matematyka (bez UI), testowana w parytecie 95.
// Źródła (README): symulacja widzenia — G. M. Machado, M. M. Oliveira, L. A. F. Fernandes, „A Physiologically-based Model for
// Simulation of Color Vision Deficiency”, IEEE TVCG 15(6), 2009 (macierze dla nasilenia 1,0, na liniowym RGB); paleta
// bezpieczna — M. Okabe, K. Ito, „Color Universal Design (CUD)”, 2008; różnica barw — CIE 1976 ΔE*ab (sRGB → XYZ D65 → Lab).
export type TrybDaltonizmu = "brak" | "protanopia" | "deuteranopia" | "tritanopia";
export const TRYBY_DALTONIZMU: TrybDaltonizmu[] = ["brak", "deuteranopia", "protanopia", "tritanopia"];

const MACIERZE: Record<Exclude<TrybDaltonizmu, "brak">, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
/** Paleta Okabe–Ito (CUD). */
export const OKABE_ITO = { pomaranczowy: "#E69F00", niebo: "#56B4E9", zielony: "#009E73", zolty: "#F0E442", niebieski: "#0072B2", cynober: "#D55E00", purpura: "#CC79A7", czarny: "#000000" } as const;

const doLin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const zLin = (x: number) => Math.round(255 * Math.max(0, Math.min(1, x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)));
export function hexNaRgb(h: string): [number, number, number] {
  let t = h.replace("#", "").trim(); if (t.length === 3) t = t.split("").map((c) => c + c).join("");
  const n = parseInt(t.slice(0, 6), 16); return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [128, 128, 128];
}
const rgbNaHex = (r: number, g: number, b: number) => `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;

/** Jak kolor widzi osoba z danym typem daltonizmu (Machado 2009, nasilenie 1,0). */
export function symuluj(hex: string, tryb: TrybDaltonizmu): string {
  if (tryb === "brak") return hex.toLowerCase();
  const [r, g, b] = hexNaRgb(hex).map(doLin); const M = MACIERZE[tryb];
  return rgbNaHex(zLin(M[0] * r + M[1] * g + M[2] * b), zLin(M[3] * r + M[4] * g + M[5] * b), zLin(M[6] * r + M[7] * g + M[8] * b));
}
function lab(hex: string): [number, number, number] {
  const [r, g, b] = hexNaRgb(hex).map(doLin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
/** Różnica barw ΔE*ab (CIE 1976). */
export function deltaE(a: string, b: string): number { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
/** Różnica barw widziana przez osobę z danym daltonizmem. */
export const deltaEWidziana = (a: string, b: string, tryb: TrybDaltonizmu) => deltaE(symuluj(a, tryb), symuluj(b, tryb));

/** Próg rozróżnialności dwóch drużyn na małych znacznikach (kropki boiska, paski) — ΔE*ab. */
export const PROG_ROZROZNIENIA = 25;
/** Para kolorów drużyn: gdy w danym trybie są za podobne, druga drużyna dostaje najdalszy kolor z palety Okabe–Ito. */
export function paraDruzyn(a: string, b: string, tryb: TrybDaltonizmu): [string, string] {
  if (tryb === "brak" || deltaEWidziana(a, b, tryb) >= PROG_ROZROZNIENIA) return [a, b];
  const kand = Object.values(OKABE_ITO).filter((x) => x !== "#000000");
  const naj = kand.map((x) => ({ x, d: deltaEWidziana(a, x, tryb) })).sort((p, q) => q.d - p.d)[0];
  return [a, naj.x];
}
