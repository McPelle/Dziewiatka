// RYSUNEK STEROWANIA („Szkło”): tarcze przycisków, drążek i znaki akcji jako grafika wektorowa (ostra na każdym ekranie, bez obrazków do pobrania).
// Wspólne cechy dużych gier piłkarskich na telefonie (FC Mobile, eFootball, UFL Mobile, zrzuty ze sklepu i poradników, XII 2026): ciemne, półprzezroczyste tarcze z cienkim obrysem bez poświaty,
// jeden biały znak, kolor tylko w obrysie strzału, jeden przycisk większy, drążek jako przezroczysty krążek ze zwykłą matową gałką. Rysunki, znaki i liczby są własne.
import type { Akcja } from "../../../../src/ui/mecz3d/hud/Sterowanie";

export type ZnakEkranu = "kamera" | "pauza" | "zamknij";
export type Znak = Akcja | "glowka" | "przewrotka" | "podrzut" | ZnakEkranu;
export const AKCENT = "#ffc53d", ZA_MOCNO = "#ff4b4b";

/** jak rysować znak: kolor, łaty piłki, grubość linii */
interface Pioro { k: string; t: string; g: number }
const n2 = (x: number) => x.toFixed(2), RAD = Math.PI / 180;
const linia = (d: string, o: Pioro, s: { a?: number; g?: number; kr?: string } = {}) => `<path d="${d}" fill="none" stroke="${o.k}" stroke-opacity="${s.a ?? 1}" stroke-width="${s.g ?? o.g}" stroke-linecap="round" stroke-linejoin="round"${s.kr ? ` stroke-dasharray="${s.kr}"` : ""}/>`;
function pilka(x: number, y: number, r: number, o: Pioro): string {
  const p = (k: number, q: number) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; return `${n2(x + q * Math.cos(a))} ${n2(y + q * Math.sin(a))}`; }, P = [0, 1, 2, 3, 4], pieciokat = `M${P.map((k) => p(k, r * 0.4)).join("L")}Z`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.k}"/><path d="${pieciokat}" fill="${o.t}"/><path d="${P.map((k) => `M${p(k, r * 0.4)}L${p(k, r * 0.94)}`).join("")}" stroke="${o.t}" stroke-width="${n2(r * 0.17)}"/>`;
}
/** grot w punkcie (x, y), skierowany pod kątem a [°] */
function grot(x: number, y: number, a: number, r: number, o: Pioro): string {
  const q = (b: number) => `${n2(x - r * Math.cos((a + b) * RAD))} ${n2(y - r * Math.sin((a + b) * RAD))}`;
  return `<path d="M${n2(x + r * 0.28 * Math.cos(a * RAD))} ${n2(y + r * 0.28 * Math.sin(a * RAD))}L${q(38)}L${q(-38)}Z" fill="${o.k}" stroke="${o.k}" stroke-width="${n2(o.g * 0.45)}" stroke-linejoin="round"/>`;
}
const kropka = (x: number, y: number, r: number, o: Pioro) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.k}"/>`;
/** znaki 64 × 64: zawsze piłka i kierunek */
const ZNAKI: Record<Znak, (o: Pioro) => string> = {
  strzal: (o) => linia("M27 11H54V38", o) + linia("M24 41L42 23", o) + grot(44, 21, -45, 12.5, o) + pilka(15.5, 49.5, 9, o),
  podanieZiemia: (o) => pilka(13, 32, 9, o) + linia("M27 32H40", o) + grot(43.5, 32, 0, 11.5, o) + kropka(55, 32, 5, o),
  prostopadle: (o) => pilka(11.5, 32, 9, o) + linia("M25 32H50", o) + grot(55, 32, 0, 12.5, o) + linia("M37 9V22M37 42V55", o),
  podanieGora: (o) => pilka(12.5, 49, 9, o) + linia("M19 36C25 13 45 11 52 36", o) + grot(53, 42, 78, 12.5, o),
  zwod: (o) => pilka(13, 51, 9, o) + linia("M24 45L31 29L39 41L49 19", o) + grot(51, 13.5, -66, 12.5, o),
  oslona: (o) => linia("M32 7L53 14.5V31C53 44.5 44 53 32 58C20 53 11 44.5 11 31V14.5Z", o) + pilka(32, 31.5, 9, o),
  pressing: (o) => linia("M9 17L23 32L9 47M23 17L37 32L23 47", o) + pilka(50.5, 32, 9, o),
  wslizg: (o) => linia("M9 14C12 33 21 43 34 44.5", o) + grot(38, 45, 6, 12, o) + pilka(51, 44, 9, o) + linia("M8 58H56", o, { a: 0.75, kr: "11 7" }),
  podwojenie: (o) => kropka(6.5, 32, 5, o) + kropka(57.5, 32, 5, o) + pilka(32, 32, 9, o) + linia("M14 32H16", o) + grot(20.5, 32, 0, 10, o) + linia("M50 32H48", o) + grot(43.5, 32, 180, 10, o) + linia("M22 11C28 7.5 36 7.5 42 11M42 53C36 56.5 28 56.5 22 53", o, { a: 0.5 }),
  zmiana: (o) => linia("M12 27A21 21 0 0 1 47.5 18", o) + grot(50.5, 21.5, 52, 12, o) + linia("M52 37A21 21 0 0 1 16.5 46", o) + grot(13.5, 42.5, 232, 12, o) + `<path d="M24.5 26.5H39.5L32 38.5Z" fill="${o.k}" stroke="${o.k}" stroke-width="2" stroke-linejoin="round"/>`,
  odbior: (o) => pilka(41, 19, 9.5, o) + linia("M56 27C60 47 36 58 17.5 45.5", o) + grot(12, 40.5, 219, 13, o) + linia("M7 19H23", o, { a: 0.5 }),
  wyjscieBr: (o) => linia("M8 33V9H56V33", o) + linia("M20 11V24M32 11V20M44 11V24M10 21H54", o, { a: 0.42, g: o.g * 0.5 }) + linia("M32 29V46", o) + grot(32, 54, 90, 13, o),
  glowka: (o) => kropka(17, 47, 9.5, o) + pilka(29, 23, 9, o) + linia("M41 19L49 15", o) + grot(55, 12, -26, 12, o),
  przewrotka: (o) => pilka(15, 19, 9, o) + linia("M54 53C60 27 47 11 34 12.5", o) + grot(29, 14, 170, 12.5, o) + linia("M9 57H40", o, { a: 0.6, kr: "11 7" }),
  podrzut: (o) => pilka(32, 48, 9.5, o) + linia("M32 33V17", o) + grot(32, 10, -90, 12.5, o) + linia("M16 34V26M48 34V26", o, { a: 0.5 }),
  kamera: (o) => linia("M8 19H40V45H8Z", o) + linia("M40 28L55 20V44L40 36", o), pauza: (o) => linia("M23.5 18V46M40.5 18V46", o, { g: o.g * 1.5 }), zamknij: (o) => linia("M20 20L44 44M44 20L20 44", o, { g: o.g * 1.15 }),
};
export const znakSvg = (z: Znak, o: Pioro, x: number, y: number, w: number) => `<svg x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(w)}" viewBox="0 0 64 64">${ZNAKI[z](o)}</svg>`;
/** znak wynika z napisu, gdy przycisk robi w tej chwili coś innego niż zwykle */
export const ZNAK_NAPISU: Record<string, Znak> = { WRZUTKA: "podanieGora", WYKOP: "podanieGora", DALEKO: "podanieGora", KRÓTKO: "podanieZiemia", WRZUT: "podanieZiemia", WYRZUT: "podanieZiemia", WKOP: "podanieZiemia", GŁÓWKA: "glowka", PRZEWROTKA: "przewrotka", PODRZUT: "podrzut" };

const krag = (c: number, r: number) => `M${c} ${n2(c - r)}A${n2(r)} ${n2(r)} 0 1 1 ${n2(c - 0.01)} ${n2(c - r)}Z`;
/** promień widocznej tarczy w polu dotyku o średnicy D */
export const promien = (D: number, glowny: boolean) => (D / 2) * (glowny ? 0.93 : 0.88);
/** kontur pierścienia siły wokół tarczy (pathLength 100, od góry) i jego grubość */
export const pierscienSily = (D: number, glowny: boolean) => ({ d: krag(D / 2, promien(D, glowny) * 0.95 + D * 0.095), g: D * 0.045 });

/** Tarcza ze znakiem w polu D × D. `strzal` — obrys w kolorze akcentu; `jasne` — parkiet i piasek: mocniejszy obrys i ciemniejsze szkło. */
export function tarcza(id: string, z: Znak, D: number, o: { glowny: boolean; strzal: boolean; wcisniety: boolean; jasne: boolean }): string {
  const c = D / 2, r = promien(D, o.glowny), wc = o.wcisniety, j = o.jasne, ID = `st-${id}-${wc ? 1 : 0}`, g = Math.max(1, D * (j ? 0.025 : 0.021)), w = r * (o.glowny ? 1.34 : 1.4);
  return `<svg width="${D}" height="${D}" viewBox="0 0 ${D} ${D}" style="display:block;overflow:visible"><defs><linearGradient id="${ID}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wc ? "#4a5567" : "#1b2432"}" stop-opacity="${wc ? 0.82 : j ? 0.76 : 0.64}"/><stop offset="1" stop-color="${wc ? "#1c2431" : "#060a10"}" stop-opacity="${wc ? 0.88 : j ? 0.86 : 0.78}"/></linearGradient></defs><circle cx="${c}" cy="${c}" r="${n2(r)}" fill="url(#${ID})"/><circle cx="${c}" cy="${c}" r="${n2(r + g * (j ? 0.9 : 0.5))}" fill="none" stroke="#04070b" stroke-opacity="${j ? 0.62 : 0.35}" stroke-width="${n2(g * (j ? 2.8 : 2.1))}"/><circle cx="${c}" cy="${c}" r="${n2(r)}" fill="none" stroke="${o.strzal ? AKCENT : "#fff"}" stroke-opacity="${wc || o.glowny || j ? 1 : 0.7}" stroke-width="${n2(g * (o.strzal ? 1.75 : o.glowny ? 1.35 : wc ? 1.5 : 1))}"/><path d="M${n2(c - r * 0.62)} ${n2(c - r * 0.62)}A${n2(r * 0.877)} ${n2(r * 0.877)} 0 0 1 ${n2(c + r * 0.62)} ${n2(c - r * 0.62)}" fill="none" stroke="#fff" stroke-opacity="${wc ? 0.4 : 0.2}" stroke-width="${n2(g * 1.1)}" stroke-linecap="round"/>${znakSvg(z, { k: "#fff", t: "#141b26", g: 4.6 }, c - w / 2, c - w / 2, w)}</svg>`;
}

/** Drążek w polu S × S (środek w środku): obręcz, łuk kierunku (na wprost w prawo, obraca go ekran), pierścień sprintu i gałka. */
export function drazek(S: number, H: number, jasne: boolean): { baza: string; kierunek: string; sprint: string; galka: string; K: number } {
  const c = S / 2, R = H * 0.142, K = H * 0.058, k2 = K * 1.3, luk = (r: number, w: number) => `M${n2(c + r * Math.cos(w))} ${n2(c - r * Math.sin(w))}A${n2(r)} ${n2(r)} 0 0 1 ${n2(c + r * Math.cos(w))} ${n2(c + r * Math.sin(w))}`, svg = (t: string, w = S) => `<svg width="${n2(w)}" height="${n2(w)}" viewBox="0 0 ${n2(w)} ${n2(w)}" style="display:block;overflow:visible">${t}</svg>`, ob = (r: number, k: string, a: number, g: number) => `<circle cx="${c}" cy="${c}" r="${n2(r)}" fill="none" stroke="${k}" stroke-opacity="${a}" stroke-width="${n2(H * g)}"/>`;
  return { K: k2,
    baza: svg(`<circle cx="${c}" cy="${c}" r="${n2(R)}" fill="#070b11" fill-opacity="${jasne ? 0.4 : 0.26}"/>${ob(R + H * 0.003, "#04070b", jasne ? 0.62 : 0.4, jasne ? 0.0085 : 0.006)}${ob(R, "#fff", jasne ? 0.95 : 0.75, jasne ? 0.0038 : 0.0032)}`),
    kierunek: svg(`<path d="${luk(R, 0.5)}" fill="none" stroke="#fff" stroke-width="${n2(H * 0.0075)}" stroke-linecap="round"/>`),
    sprint: svg(`${ob(R * 1.2, "#04070b", jasne ? 0.4 : 0.2, 0.006)}${ob(R * 1.2, "#fff", 0.3, 0.0026)}<path d="${luk(R * 1.2, 0.62)}" fill="none" stroke="#04070b" stroke-opacity="0.4" stroke-width="${n2(H * 0.0135)}" stroke-linecap="round"/><path d="${luk(R * 1.2, 0.62)}" fill="none" stroke="${AKCENT}" stroke-width="${n2(H * 0.0095)}" stroke-linecap="round"/>`),
    galka: svg(`<defs><radialGradient id="st-galka" cx="0.42" cy="0.34" r="0.8"><stop offset="0" stop-color="#f6f8fb"/><stop offset="1" stop-color="#c3cad4"/></radialGradient></defs><circle cx="${n2(k2)}" cy="${n2(k2 + H * 0.004)}" r="${n2(K * (jasne ? 1.09 : 1.05))}" fill="#04070b" fill-opacity="${jasne ? 0.55 : 0.35}"/><circle cx="${n2(k2)}" cy="${n2(k2)}" r="${n2(K)}" fill="url(#st-galka)" fill-opacity="0.96"/>`, k2 * 2) };
}
/** Przyciski ekranu (kamera, pauza, zamknięcie): ta sama tarcza w małym rozmiarze. */
export const tarczaEkranu = (znak: ZnakEkranu, D: number, wlaczony: boolean) => { const c = D / 2, r = c * 0.92, w = r * 1.12; return `<svg width="${D}" height="${D}" viewBox="0 0 ${D} ${D}" style="display:block;overflow:visible"><circle cx="${c}" cy="${c}" r="${n2(r)}" fill="#0a0f17" fill-opacity="0.6"/><circle cx="${c}" cy="${c}" r="${n2(r + D * 0.02)}" fill="none" stroke="#04070b" stroke-opacity="0.4" stroke-width="${n2(D * 0.06)}"/><circle cx="${c}" cy="${c}" r="${n2(r)}" fill="none" stroke="${wlaczony ? AKCENT : "#fff"}" stroke-opacity="${wlaczony ? 1 : 0.7}" stroke-width="${n2(D * 0.032)}"/>${znakSvg(znak, { k: "#fff", t: "#000", g: 5 }, c - w / 2, c - w / 2, w)}</svg>`; };
