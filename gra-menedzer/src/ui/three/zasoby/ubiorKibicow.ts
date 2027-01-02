// UBIÓR KIBICÓW NA TRYBUNACH (sylwetki z atlasu + kibice 3D z bliska — ten sam człowiek, ten sam strój w obu LOD):
//  • każdy kibic ma z DNA miejsca DWIE warstwy: koszulkę (kolor instancji: koszulka meczowa klubu w barwie 1 albo 2,
//    biała, czarna, szara, granatowa, zwykły t-shirt) i kurtkę (atrybut aKurtka: czarna, granatowa, grafitowa, oliwkowa,
//    bordowa, beżowa, klubowa bluza/kurtka, kolorowy puchowy bezrękawnik…) — shader wybiera warstwę wg uZima
//    (ten sam kibic zawsze tak samo: próg z DNA), więc lato = koszulki, zima = kurtki, wiosna/jesień = mieszanka;
//  • szalik na szyi w barwach klubu (sektor gości — barwy gości), zimą częściej, w młynie prawie każdy;
//  • czapki zimowe (uCzapki z mechanizmu pogody — pogodaSwiatlo/sezon3d.ts) w barwach klubu, ciemne albo jasne, z pomponem.
// Barwy klubu i gości są uniformami materiału (per stadion), pora roku i czapki — wspólne (ustawia ostatnia scena:
// stadion3d z daty gry, potem studio pogody z temperatury dnia meczu).
import { fontyFlagGotowe, wczytajFontyFlag } from "../../flagaRysunek"; import { rysujMotywy } from "./motywyTatuazy";
import * as THREE from "three";

/** Wspólne uniformy ubioru tłumu: uZima 0 (upał: koszulki) … 1 (mróz: kurtki), uCzapki — udział czapek zimowych 0..1. */
/** 2.1.27 (G58, sesja 3): uLato 0/1 — letni ubiór tłumu plaży (szorty: gołe łydki u części kibiców, więcej czapek z daszkiem).
 *  Ustawia tylko scena dyscypliny z temperaturą dnia (MeczGrany3D, plaża ≥ LATO_TLUMU) i zeruje przy zwolnieniu — 11 × 11 i hala bez zmian. */
export const U_UBIOR = { uZima: { value: 0.5 }, uCzapki: { value: 0 }, uLato: { value: 0 }, /** SW1: 1 = sektor gości ma siatkę nad poręczą (plotnaMlyna) — część opartych o płot trzyma dłonie na oczkach */ uSiatka: { value: 0 } };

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
/** Odcień z ciągłej palety: kolor podstawowy przesunięty o DNA (barwa ±0,035, jasność ±22%) i stonowany (`nas` — ile nasycenia zostaje). */
function odcien(hex: string, dna: number, nas: number): string { const h = { h: 0, s: 0, l: 0 }, c = new THREE.Color(hex); c.getHSL(h); const a = ((dna >>> 4) % 1021) / 1021 - 0.5, b = ((dna >>> 13) % 1013) / 1013 - 0.5; return "#" + c.setHSL((h.h + a * 0.07 + 1) % 1, Math.min(1, h.s * nas), Math.min(0.92, Math.max(0.03, h.l * (1 + b * 0.44)))).getHexString(); }
const fr1 = (x: number) => x - Math.floor(x);
/** Los osoby na miejscu (vDna). Bez sinusa × 43758: karta graficzna liczy w pojedynczej precyzji i ta sama osoba miała z bliska (CPU) inne włosy i ubranie niż w bryle tłumu. */
export const losMiejsca = (x: number, z: number, ind: number, w: number): number => { const m = (a: number, b: number) => a - b * Math.floor(a / b); return fr1(ind * 157.31 + w * 61.77 + m(Math.floor(x * 2 + 0.013), 17) * 0.618034 + m(Math.floor(z * 2 + 0.013), 13) * 0.414214); };
export const GLSL_LOS_MIEJSCA = "float losMiejsca(vec2 p, float ind, float w) { vec2 k = floor(p * 2.0 + 0.013); return fract(ind * 157.31 + w * 61.77 + mod(k.x, 17.0) * 0.618034 + mod(k.y, 13.0) * 0.414214); }";
/** Dół i buty osoby — wspólny wzór bryły tłumu (GLSL: spodnieKibica, butyKibica) i kibica z bliska (CPU). `d4`, `d2` — liczby z DNA osoby (kibic3d), kolory liniowe. */
export function dolKibica(ind: number, vD: number, d4: number, d2: number): { spodnie: [number, number, number]; buty: [number, number, number] } {
  const j = fr1(ind * 83.1 + vD * 17.7), t = fr1(ind * 57.3 + vD * 29.9), L = (c: number[]) => c.map((x) => x ** 2.2) as [number, number, number];
  const s = d4 < 0.45 ? [0.13 + 0.26 * j, 0.19 + 0.29 * j, 0.32 + 0.3 * j] : d4 < 0.7 ? [0.07 + 0.09 * j + 0.03 * t, 0.07 + 0.09 * j, 0.08 + 0.1 * j] : d4 < 0.85 ? [0.25 + 0.2 * j, 0.26 + 0.2 * j, 0.28 + 0.2 * j - 0.05 * t] : [0.42 + 0.25 * j, 0.36 + 0.24 * j, 0.26 + 0.22 * j - 0.08 * t]; // dżins, czerń, dres, bojówki / chino
  if (U_UBIOR.uLato.value > 0.5) { const B = (m: number[], g: number) => m.map((x) => x * g); const q = d4 < 0.3 ? B([0.78, 0.72, 0.6], 0.85 + 0.25 * j) : d4 < 0.5 ? [0.35 + 0.2 * j, 0.5 + 0.15 * j, 0.66 + 0.12 * j] : d4 < 0.7 ? [0.9, 0.88, 0.84] : d4 < 0.8 ? [0.78, 0.36 + 0.3 * j, 0.3] : [0.5, 0.62 + 0.1 * j, 0.5]; s.splice(0, 3, ...q); } /* EM1: jasne i kolorowe szorty, 1:1 z GLSL (kibic3d) */
  const k = fr1(d2 * 31.7), b = d2 > 0.6 ? [0.78 + 0.16 * k, 0.78 + 0.15 * k, 0.76 + 0.14 * k] : d2 > 0.42 ? [0.2 + 0.25 * k, 0.12 + 0.16 * k, 0.07 + 0.1 * k] : d2 > 0.3 ? [0.12 + 0.5 * k, 0.16 + 0.2 * t, 0.25 + 0.4 * (1 - k)] : [0.05 + 0.08 * k, 0.05 + 0.08 * k, 0.06 + 0.08 * k]; return { spodnie: L(s), buty: L(b) }; // białe, brązowe, kolorowe, czarne
}
export const GLSL_DOL_KIBICA = /* glsl */ `
vec3 spodnieKibica(float ind, float vD, float d4) { float j = fract(ind * 83.1 + vD * 17.7), t = fract(ind * 57.3 + vD * 29.9);
  return pow(d4 < 0.45 ? vec3(0.13 + 0.26 * j, 0.19 + 0.29 * j, 0.32 + 0.3 * j) : d4 < 0.7 ? vec3(0.07 + 0.09 * j + 0.03 * t, 0.07 + 0.09 * j, 0.08 + 0.1 * j) : d4 < 0.85 ? vec3(0.25 + 0.2 * j, 0.26 + 0.2 * j, 0.28 + 0.2 * j - 0.05 * t) : vec3(0.42 + 0.25 * j, 0.36 + 0.24 * j, 0.26 + 0.22 * j - 0.08 * t), vec3(2.2)); }
vec3 butyKibica(float ind, float vD, float d2) { float t = fract(ind * 57.3 + vD * 29.9), k = fract(d2 * 31.7);
  return pow(d2 > 0.6 ? vec3(0.78 + 0.16 * k, 0.78 + 0.15 * k, 0.76 + 0.14 * k) : d2 > 0.42 ? vec3(0.2 + 0.25 * k, 0.12 + 0.16 * k, 0.07 + 0.1 * k) : d2 > 0.3 ? vec3(0.12 + 0.5 * k, 0.16 + 0.2 * t, 0.25 + 0.4 * (1.0 - k)) : vec3(0.05 + 0.08 * k, 0.05 + 0.08 * k, 0.06 + 0.08 * k), vec3(2.2)); }
`;
/** Kurtka w barwie klubu — przyciemniona jak kolor tkaniny w cieniu (kurtka, nie koszulka meczowa). */
export const ciemniej = (hex: string, f: number) => "#" + new THREE.Color(hex).multiplyScalar(f).getHexString();

/** Rodzaj kibica na trybunie (życzenie gracza 29.12): młyn stoi cały mecz, bojówka obok niego bez barw, wzdłuż boiska zwykli, dalej rodziny, w środku
 *  trybuny głównej goście honorowi. */
export type TypKibica = "mlyn" | "bojowka" | "zwykly" | "rodzina" | "vip";
const CIEMNE = ["#131417", "#17181b", "#1b1f27", "#22252b", "#101215", "#20242e", "#2a2c30"];
/** ubrania bez barw w młynie i w sektorze gości */ export const NEUTRALNE = ["#131417", "#17181a", "#1d1e20", "#101113", "#3a3b3d", "#5d5f61", "#8a8c8e", "#d9d8d4"];
/** ilu widzów stoi w młynie (generatorKibicow/plan: 15–30% widowni wg siły sceny; bez gniazdowego — klub młyna nie ma) i ilu z nich to bojówka */
export function wielkoscMlyna(widzowie: number, k: { gniazdowy: boolean; pirotechnika: number }): { mlyn: number; bojowka: number } {
  if (!k.gniazdowy || widzowie < 60) return { mlyn: 0, bojowka: 0 }; const mlyn = Math.round(widzowie * (k.pirotechnika > 0.55 ? 0.3 : k.pirotechnika > 0.2 ? 0.22 : 0.15)); return { mlyn, bojowka: Math.min(70, Math.round(mlyn * 0.05)) };
}

/** Biel albo szarość w barwach klubu: na trybunach jest dodatkiem do właściwego koloru. WZÓR (galerie kibice.net, 2026: GKS Katowice – Lech, Górnik – Śląsk): z daleka widać kolor klubu i czerń, białych ubrań jest wyraźnie mniej. MODEL udziałów. */
const blada = (h: string): boolean => { if (!/^#[0-9a-f]{6}$/i.test(h)) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), M = Math.max(r, g, b); return M > 150 && M - Math.min(r, g, b) < 40; };
/** jaka część strojów klubowych jest w barwie pierwszej (reszta w drugiej) */
const udzialPierwszej = (k1: string, k2: string): number => (blada(k1) === blada(k2) ? 0.72 : blada(k2) ? 0.88 : 0.3);
/**
 * Strój kibica z DNA miejsca. `k1`, `k2` — barwy jego drużyny (gospodarzy albo gości), `mlyn` — sektor najzagorzalszych
 * (więcej koszulek meczowych i klubowych bluz). Zwraca kolory CSS: koszulka (kolor instancji) i kurtka (atrybut aKurtka).
 */
export function ubiorKibica(dna: number, k1: string, k2: string, o: { gosc?: boolean; mlyn?: boolean; typ?: TypKibica; /** mecz reprezentacji: na trybunach kadry w barwach kraju jest większość ludzi, nie tylko młyn (MODEL udziału) */ kadra?: boolean } = {}): { koszulka: string; kurtka: string } {
  if (o.typ === "bojowka") { const x = CIEMNE[dna % CIEMNE.length]; return { koszulka: x, kurtka: x }; } // zwarta grupa bez barw
  if (o.typ === "vip") { const x = (dna >>> 7) % 5; return { koszulka: ["#e9ebee", "#dfe6ef", "#1f2632", "#f1efe9", "#2b2f36"][x], kurtka: ["#1c2230", "#23262b", "#3a3128", "#2a3142", "#4a4d52"][(dna >>> 11) % 5] }; } // trybuna honorowa: koszule, marynarki, płaszcze
  const a = ((dna >>> 5) % 1000) / 1000, b = ((dna >>> 15) % 997) / 997, c = ((dna >>> 23) % 101) / 101;
  const klubowo = o.kadra ? (o.mlyn || o.gosc ? 0.8 : 0.68) : o.typ === "rodzina" ? 0.2 : o.mlyn ? 0.72 : o.gosc ? 0.72 : 0.56; // udział koszulek meczowych (w młynie i na wyjeździe prawie wszyscy w barwach)
  let koszulka: string;
  if (a < klubowo * udzialPierwszej(k1, k2)) koszulka = k1;
  else if (a < klubowo) koszulka = k2;
  else if (a < klubowo + 0.03) koszulka = "#e8e6e1";
  else if (a < klubowo + 0.18) koszulka = "#16171a";
  else if (a < klubowo + 0.24) koszulka = "#8a8d91";
  else if (o.mlyn || o.gosc) koszulka = NEUTRALNE[dna % NEUTRALNE.length]; // młyn i sektor gości: barwy swojego klubu, biel, czerń i szarość — bez przypadkowych kolorów (błękit w pasy wyglądał jak kibic rywala)
  else if (a < klubowo + 0.31) koszulka = "#24324f";
  else koszulka = odcien(KASUAL[Math.floor(c * KASUAL.length) % KASUAL.length], dna, 0.62);
  let kurtka: string;
  const klubKurtki = o.kadra ? 0.42 : o.mlyn ? 0.34 : o.gosc ? 0.3 : 0.13; // klubowe bluzy, kurtki i softshelle (sklep kibica)
  if (b < klubKurtki * Math.max(0.5, udzialPierwszej(k1, k2))) kurtka = ciemniej(k1, 0.72);
  else if (b < klubKurtki) kurtka = ciemniej(k2, 0.72);
  else if (o.mlyn || o.gosc) kurtka = NEUTRALNE[(dna >>> 9) % NEUTRALNE.length];
  else if (b < klubKurtki + 0.07) kurtka = PUCHOWE[Math.floor(c * PUCHOWE.length) % PUCHOWE.length];
  else kurtka = odcien(KURTKI[Math.floor(((dna >>> 9) % 1009) / 1009 * KURTKI.length) % KURTKI.length], dna >>> 3, 0.9);
  return { koszulka, kurtka };
}

/** Nadruk koszulek klubu: górny pas — gospodarze, dolny — goście; po lewej nazwa klubu (maska), po prawej herb. Bez danych — pusty (koszulka gładka). */
let _pusty: THREE.Texture | null = null;
const pustyNadruk = (): THREE.Texture => (_pusty ??= (() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })());
export function teksturaNadrukow(o: { dom: { tekst: string; herb?: string; barwy: [string, string] }; gosc: { tekst: string; herb?: string; barwy: [string, string] } }): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d")!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  [o.dom, o.gosc].forEach((q, w) => { const Y = w * 256, n = q.tekst.toUpperCase(); x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle"; let px = 190; x.font = `900 ${px}px "Arial Black", Arial, sans-serif`; const m = x.measureText(n).width; if (m > 730) { px = Math.max(90, (px * 730) / m); x.font = `900 ${px}px "Arial Black", Arial, sans-serif`; } x.fillText(n, 384, Y + 134, 740);
    // zanim wczyta się herb (albo gdy nie ma go w danych): neutralne pole ze skrótem nazwy, jak w tabelach (HerbFP) — niczego nie zmyślamy
    x.save(); x.translate(896, Y + 128); x.beginPath(); x.moveTo(-84, -104); x.lineTo(84, -104); x.lineTo(84, 20); x.quadraticCurveTo(74, 88, 0, 116); x.quadraticCurveTo(-74, 88, -84, 20); x.closePath(); x.fillStyle = "#2b3140"; x.fill(); x.lineWidth = 12; x.strokeStyle = "#d7dbe2"; x.stroke(); x.fillStyle = "#d7dbe2"; x.font = '900 74px "Arial Black", Arial, sans-serif'; x.fillText(n.replace(/[^\p{L}\d]/gu, "").slice(0, 3), 0, -8, 140); x.restore();
    if (q.herb) { const im = new Image(); im.onload = () => { const s = 236 / Math.max(im.width, im.height, 1); x.clearRect(772, Y + 4, 252, 248); x.drawImage(im, 896 - (im.width * s) / 2, Y + 128 - (im.height * s) / 2, im.width * s, im.height * s); t.needsUpdate = true; }; im.src = q.herb; } });
  return t;
}

/** SW1: atlas tatuaży 2048 × 1024: po lewej na klub (górna połowa gospodarze, dolna goście) herb, rok założenia w dwóch krojach i nazwa klubu albo miasto w ośmiu krojach,
 *  część po łuku; po prawej 16 motywów (motywyTatuazy). Pola czyta kibic3d: pHerb, pRok, pNaz, pMot. Bez herbu albo roku w danych pole zostaje puste. */
export function teksturaTatuazy(o: Record<"dom" | "gosc", { nazwa: string; miasto?: string; rok?: number; herb?: string }>, /** słaby telefon: atlas o połowę mniejszy w obu wymiarach */ lekki = false): THREE.Texture {
  const c = document.createElement("canvas"), sk = lekki ? 0.5 : 1; c.width = 2048 * sk; c.height = 1024 * sk; const x = c.getContext("2d")!; x.scale(sk, sk); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; rysujMotywy(x, 1024, 0, 256);
  /** krój: [czcionka, wielkie litery, łuk (rad), rodzaj: 0 pełne, 1 sam kontur, 2 cień z boku, 3 zawijasy pod spodem, 4 wstęga, 5 linie z góry i z dołu] */
  const KROJE: [string, boolean, number, number][] = [['400 {}px "FlagaGotyk", "Old English Text MT", Georgia, serif', false, 0, 3], ['italic 700 {}px Georgia, "Times New Roman", serif', false, 0.5, 0], ['400 {}px "FlagaSkrypt", "Snell Roundhand", Georgia, cursive', false, 0, 3], ['900 {}px "Arial Black", Impact, Arial, sans-serif', true, 0.42, 1], ['400 {}px "FlagaPedzel", Impact, sans-serif', true, 0, 0], ['700 {}px "Courier New", Courier, monospace', false, 0, 5], ['700 {}px "Times New Roman", Georgia, serif', true, 0.6, 2], ['700 {}px Impact, "Arial Narrow", Arial, sans-serif', true, 0, 4]];
  const napis = (s0: string, cx: number, cy: number, szer: number, wys: number, [font, duze, luk, rodz]: (typeof KROJE)[number]) => { const s = duze ? s0.toUpperCase() : s0; x.save(); x.translate(cx, cy); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; let px = wys; const f = () => { x.font = font.replace("{}", String(Math.round(px))); }; f(); const m = x.measureText(s).width; if (m > szer) { px = Math.max(26, (px * szer) / m); f(); }
    const W = Math.min(szer, x.measureText(s).width), R = luk ? W / luk : 0, g = x.createLinearGradient(0, -px * 0.5, 0, px * 0.5); g.addColorStop(0, "#0b0c0f"); g.addColorStop(1, "#3a3d42");
    if (rodz === 4) { x.fillStyle = "#16181c"; x.beginPath(); const h = px * 0.62, k = W / 2 + 14; x.moveTo(-k, -h); x.lineTo(k, -h); x.lineTo(k - 10, 0); x.lineTo(k, h); x.lineTo(-k, h); x.lineTo(-k + 10, 0); x.closePath(); x.fill(); }
    const lit = (q: string) => { if (rodz === 1) { x.strokeStyle = "#0b0c0f"; x.lineWidth = Math.max(3, px * 0.07); x.strokeText(q, 0, 0); x.fillStyle = "#c9cacc"; x.fillText(q, 0, 0); return; } if (rodz === 2) { x.fillStyle = "#6b6e73"; x.fillText(q, px * 0.06, px * 0.06); } if (rodz === 4) { x.save(); x.globalCompositeOperation = "destination-out"; x.fillText(q, 0, 2); x.restore(); return; } x.strokeStyle = "#0b0c0f"; x.lineWidth = Math.max(1.5, px * 0.025); x.strokeText(q, 0, 0); x.fillStyle = g; x.fillText(q, 0, 0); };
    if (!R) lit(s); else { let a = -W / 2; for (const q of s) { const w = x.measureText(q).width * (W / Math.max(W, x.measureText(s).width)), sr = (a + w / 2) / R; x.save(); x.translate(Math.sin(sr) * R, (1 - Math.cos(sr)) * R - W * luk * 0.05); x.rotate(sr); lit(q); x.restore(); a += w; } }
    x.strokeStyle = "#14161a"; x.lineWidth = 3; if (rodz === 3) for (const k of [-1, 1]) { x.beginPath(); x.moveTo(0, px * 0.6); x.bezierCurveTo(k * W * 0.2, px * 0.5, k * W * 0.32, px * 0.74, k * W * 0.46, px * 0.56); x.stroke(); } if (rodz === 5) { x.beginPath(); for (const k of [-0.62, 0.6]) { x.moveTo(-W / 2, px * k); x.lineTo(W / 2, px * k); } x.stroke(); } x.restore(); };
  const rysuj = () => { x.clearRect(0, 0, 1024, 1024); ([o.dom, o.gosc] as const).forEach((q, w) => { const Y = w * 512; if (q.rok) { napis(String(q.rok), 128, Y + 320, 232, 104, KROJE[0]); napis(String(q.rok), 128, Y + 448, 232, 96, KROJE[6]); } const n = q.nazwa.length <= 16 || !q.miasto ? q.nazwa : q.miasto; if (n) KROJE.forEach((k, i) => napis(n, 448 + (i % 2) * 384, Y + 64 + Math.floor(i / 2) * 128, 356, k[2] ? 78 : 92, k));
    const im = herby[w]; if (im) { const s = 244 / Math.max(im.width, im.height, 1); x.drawImage(im, 128 - (im.width * s) / 2, Y + 128 - (im.height * s) / 2, im.width * s, im.height * s); } }); t.needsUpdate = true; }, herby: (HTMLImageElement | undefined)[] = [];
  [o.dom, o.gosc].forEach((q, w) => { if (!q.herb) return; const im = new Image(); im.onload = () => { herby[w] = im; rysuj(); }; im.src = q.herb; }); rysuj(); if (!fontyFlagGotowe()) void wczytajFontyFlag().then(rysuj); return t;
}

/** Kibice reprezentacji (ui/kibice/ubiorKadry): dwie barwy kompletu, trzecia na szaliki i czapki; wzór koszulki: 1 gładka, 2 pasy, 3 szachownica. */
export interface BarwyKadryKibicow { k: [string, string]; trzecia?: string; wzor: 1 | 2 | 3 }
/** Uniformy barw materiału kibiców (per stadion): uKlub1/2 — gospodarze, uGosc1/2 — sektor gości; `kadry` — mecz reprezentacji (bez wzorów koszulek klubowych). */
export function uniformyBarw(k1: string, k2: string, g?: [string, string], kadry?: [BarwyKadryKibicow | undefined, BarwyKadryKibicow | undefined], /** barwy przyjaciół: gospodarzy i gości (szaliki pół na pół) */ zgody?: [[string, string] | undefined, [string, string] | undefined]): Record<string, THREE.IUniform> {
  const trz = (b?: BarwyKadryKibicow) => { const c = new THREE.Color(); return b ? c.set(b.trzecia ?? b.k[1]) : c.setRGB(-1, 0, 0); }; // −1: klub, bez trzeciej barwy
  const zg = (b: [string, string] | undefined, swoj: string) => { if (!b) return new THREE.Vector4(0, 0, 0, 0); const c = new THREE.Color(b[0].toLowerCase() === swoj.toLowerCase() ? b[1] : b[0]); return new THREE.Vector4(c.r, c.g, c.b, 1); };
  return { uWzorK: { value: new THREE.Vector2(kadry?.[0]?.wzor ?? 0, kadry?.[1]?.wzor ?? 0) }, uTrz1: { value: trz(kadry?.[0]) }, uTrz2: { value: trz(kadry?.[1]) }, /* 2.4.0, KZG: barwa zaprzyjaźnionego klubu na szalikach pół na pół (gospodarze, goście); w = włączone */ uZgD: { value: zg(zgody?.[0], k1) }, uZgG: { value: zg(zgody?.[1], g?.[0] ?? k2) }, uKlub1: { value: new THREE.Color(k1) }, uKlub2: { value: new THREE.Color(k2) }, uGosc1: { value: new THREE.Color(g?.[0] ?? k2) }, uGosc2: { value: new THREE.Color(g?.[1] ?? k1) }, uNadr: { value: pustyNadruk() }, /** SW1: herb, rok i nazwa do tatuaży */ uTatu: { value: pustyNadruk() } };
}

/** Deklaracje GLSL fragmentu (uniformy ubioru i barw). */
export const GLSL_UBIOR_DEKL = "uniform float uZima; uniform float uCzapki; uniform vec3 uKlub1; uniform vec3 uKlub2; uniform vec3 uGosc1; uniform vec3 uGosc2; uniform vec3 uTrz1; uniform vec3 uTrz2; uniform vec4 uZgD; uniform vec4 uZgG; float gSwoiC = 0.0;";

export const GLSL_KROJ_CZAPKI = "float krojCzapki(float ind) { float h = fract(ind * 97.1 + 0.29); return h < 0.24 ? 0.0 : h < 0.58 ? 1.0 : h < 0.72 ? 2.0 : h < 0.82 ? 3.0 : 4.0; }";
/**
 * Wspólne funkcje GLSL (fragment): `ind` = ułamek DNA kibica (vInd), `gosc` 0/1, `mlyn` 0/1.
 *  kurtkaKibica — czy ma na sobie kurtkę / bluzę z długim rękawem (próg z DNA vs uZima; w młynie przy łagodnej pogodzie
 *    częściej koszulki, ale w zimie — uZima ≈ 1, grudzień–luty — WSZYSCY, także młyn: zero krótkich rękawów);
 *  szalikKibica — czy ma szalik na szyi; czapkaKibica — czy ma czapkę zimową; kolorCzapki — barwa czapki (pas/pompon osobno).
 */
export const GLSL_UBIOR = /* glsl */ `
float progKurtki(float z) { return min(1.0, z * 1.06); }
float kurtkaKibica(float ind, float mlyn) { float h = fract(ind * 11.17 + 0.37); return step(h, progKurtki(uZima) - 0.12 * mlyn * (1.0 - uZima)); }
float szalikKibica(float ind, float mlyn) { return step(fract(ind * 5.71 + 0.11), mix(0.12, 0.42, uZima) + mlyn * 0.3); }
float czapkaKibica(float ind) { return step(fract(ind * 7.31 + 0.13), uCzapki); }
vec3 barwa1(float gosc) { return mix(uKlub1, uGosc1, gosc); }
vec3 barwa2(float gosc) { return mix(uKlub2, uGosc2, gosc); }
vec3 barwa3(float gosc) { return gosc > 0.5 ? uTrz2 : uTrz1; } // kadra: trzecia barwa; r < 0 — klub
vec3 kolorCzapki(float ind, float gosc) { float w = fract(ind * 3.7), o = 0.7 + 0.6 * fract(ind * 57.1); return w < 0.2 ? barwa1(gosc) : w < 0.3 ? barwa2(gosc) : w < 0.45 && barwa3(gosc).r >= 0.0 ? barwa3(gosc) : w < 0.5 ? vec3(0.03, 0.035, 0.045) * o : w < 0.6 ? vec3(0.2, 0.21, 0.23) * o : w < 0.67 ? vec3(0.7, 0.68, 0.64) : gSwoiC > 0.5 ? (w < 0.85 ? vec3(0.03, 0.035, 0.045) * o : vec3(0.2, 0.21, 0.23) * o) : w < 0.76 ? vec3(0.03, 0.05, 0.13) * o : w < 0.83 ? vec3(0.22, 0.03, 0.04) * o : w < 0.89 ? vec3(0.45, 0.24, 0.05) * o : w < 0.95 ? vec3(0.05, 0.1, 0.05) * o : vec3(0.35, 0.27, 0.18) * o; }
// krój nakrycia zimowego: 0 z pomponem, 1 gładka, 2 z daszkiem, 3 z nausznikami, 4 kaptur (CPU: krojCzapki)
${GLSL_KROJ_CZAPKI}
vec3 szalikOsoby(float t, float gosc, float ind) { float w = fract(ind * 19.3 + 0.47); vec3 z = w < 0.8 || (gSwoiC > 0.5 && w >= 0.88) ? vec3(0.05) : w < 0.88 ? vec3(0.3, 0.28, 0.25) : w < 0.94 ? vec3(0.22, 0.03, 0.05) : vec3(0.04, 0.07, 0.16), t3 = barwa3(gosc); vec4 zg = gosc > 0.5 ? uZgG : uZgD; if (zg.w > 0.5 && w < 0.34) return fract(t * 0.5) < 0.5 ? barwa1(gosc) : zg.rgb; /* szalik zgodowy: połowa w barwie przyjaciół */ if (t3.r >= 0.0 && w < 0.7) { float f = fract(t); return f < 0.334 ? barwa1(gosc) : f < 0.667 ? barwa2(gosc) : t3; } return w < 0.3 ? mix(barwa1(gosc), barwa2(gosc), step(0.5, fract(t))) : w < 0.48 ? barwa1(gosc) : w < 0.6 ? barwa2(gosc) : w < 0.7 ? mix(barwa2(gosc), barwa1(gosc), step(0.75, fract(t))) : z; } // klubowy w pasy, jednobarwny, z wąskim pasem albo zwykły
vec3 kolorSzalika(float t, float gosc) { return mix(barwa1(gosc), barwa2(gosc), step(0.5, fract(t))); }
`;

/**
 * 2.2.0: WARSTWY UBIORU z DNA osoby — krój i wzór góry, plecak / torba, numer na plecach. Ten sam wzór dla bryły tłumu (kibic3d) i kibica z bliska
 * (kibiceZBliska), więc osoba ma to samo na sobie z każdej odległości. `ind`, `vD` — ułamki DNA osoby i miejsca. Kształty i udziały — MODEL; WZÓR proporcji: na zdjęciach trybun (kibice.net, galerie 1451 i 1474) poza barwami klubu prawie wszyscy są w gładkich rzeczach, zimą ciemnych, a paski to wyjątek.
 * Lista (CPU: `warstwyKibica`): koszulka klubu gładka / w pasy / obręcze / pół na pół / z szarfą / z karczkiem (na plecach numer i nazwisko), t-shirt z jednym
 * z czterech nadruków, polo, koszula w kratę, koszulka w paski; kurtka zapinana, puchowa, dwukolorowa, bezrękawnik, bluza z kieszenią; plecak albo torba na skos.
 */
export interface WarstwyKibica { koszulka: "gladka" | "pasy" | "obrecze" | "polowki" | "szarfa" | "karczek"; numer: number; zwykla: "tshirt" | "polo" | "krata" | "paski"; nadruk: number; kurtka: "zamek" | "puchowa" | "dwukolorowa" | "bezrekawnik" | "bluza"; bagaz: "plecak" | "torba" | null; szer: number; odcien: number }
/** los wzoru koszulki na meczu kadry (GLSL: goraKibica, uWzorK): gładka albo z karczkiem, pasy tylko u kadr grających w pasach */
export const losWzoruKadry = (a: number, wzor: number) => (wzor === 2 && a < 0.7 ? a * 0.28 : wzor === 3 && a < 0.7 ? 1 : 0.6 + a * 0.4);
export function warstwyKibica(ind: number, vD: number, kadra = 0): WarstwyKibica {
  const a0 = fr1(ind * 67.3 + vD * 5.3), a = kadra ? losWzoruKadry(a0, kadra) : a0, g = fr1(ind * 131.7 + vD * 19.3), k = fr1(ind * 171.1 + vD * 3.7), b = fr1(ind * 211.3 + vD * 7.1);
  return { koszulka: a < 0.2 ? "pasy" : a < 0.26 ? "obrecze" : a < 0.38 ? "polowki" : a < 0.5 ? "szarfa" : a < 0.66 ? "karczek" : "gladka", numer: 1 + Math.floor(fr1(ind * 37.9 + vD * 11.3) * 98.99), zwykla: g < 0.68 ? "tshirt" : g < 0.82 ? "polo" : g < 0.96 ? "krata" : "paski", nadruk: Math.floor(fr1(ind * 47.1) * 4),
    kurtka: k < 0.3 ? "zamek" : k < 0.5 ? "puchowa" : k < 0.66 ? "dwukolorowa" : k < 0.8 ? "bezrekawnik" : "bluza", bagaz: b < 0.045 ? "plecak" : b < 0.09 ? "torba" : null, szer: fr1(ind * 23.7 + vD * 2.9), odcien: fr1(ind * 83.9 + vD * 13.1) };
}
/** Krój nakrycia zimowego (GLSL: krojCzapki): 0 z pomponem, 1 gładka, 2 z daszkiem, 3 z nausznikami, 4 kaptur. */
export const krojCzapki = (ind: number): 0 | 1 | 2 | 3 | 4 => { const h = fr1(ind * 97.1 + 0.29); return h < 0.24 ? 0 : h < 0.58 ? 1 : h < 0.72 ? 2 : h < 0.82 ? 3 : 4; };

/** Osoby na miejscach do rozróżnienia: tablice instancji (xyz co 3, `dna` = aDna co 4, kolory liniowe co 3). */
export interface TlumUbiory { n: number; poz: ArrayLike<number>; dna: Float32Array; koszulka: Float32Array; kurtka: Float32Array; /** barwy osoby (gospodarze / goście), CSS */ barwy: (i: number) => [string, string]; /** mecz kadry: wzór koszulki (BarwyKadryKibicow.wzor), 0 — klub */ kadra?: (i: number) => number; /** ubiór zastępczy (inny los) */ nowy: (i: number, los: number) => { koszulka: string; kurtka: string }; /** bojówka: celowo jednakowo ciemna */ pomin?: (i: number) => boolean }
/** promień sąsiedztwa: osiem miejsc wokół (rozstaw ok. 0,5 m, rząd ok. 0,8 m w głąb i 0,4 m w górę) */
export const SASIEDZI_M = 1.2;
const odl = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number) => { let s = 0; for (let c = 0; c < 3; c++) { const x = Math.pow(Math.max(0, a[i * 3 + c]), 1 / 2.2) - Math.pow(Math.max(0, b[j * 3 + c]), 1 / 2.2); s += x * x; } return Math.sqrt(s); };
/** Wzór góry osoby bez koloru: koszulka (klubowa albo zwykła) i kurtka. */
function wzoryGory(t: TlumUbiory, i: number, klub: THREE.Color[]): [string, string] {
  const ind = t.dna[i * 4], vD = losMiejsca(t.poz[i * 3], t.poz[i * 3 + 2], ind, t.dna[i * 4 + 3]), w = warstwyKibica(ind, vD, t.kadra?.(i) ?? 0), kl = klub.some((k) => Math.hypot(k.r - t.koszulka[i * 3], k.g - t.koszulka[i * 3 + 1], k.b - t.koszulka[i * 3 + 2]) < 0.12);
  return [kl ? `k:${w.koszulka}` : w.zwykla, w.kurtka];
}
/** Nikt nie ma tej samej koszulki ani kurtki co ktoś z ośmiu miejsc wokół: przy zgodnym wzorze i podobnym kolorze zmienia się los wzoru (aDna.w o ułamek —
 *  wiek, płeć i ruch zostają), a gdy to nie wystarcza — ubranie. Deterministycznie. Zwraca liczbę par, których nie dało się rozdzielić. */
export function rozroznijSasiadow(t: TlumUbiory): number {
  const kr = SASIEDZI_M, siatka = new Map<string, number[]>(), wz: [string, string][] = new Array(t.n), klC = new Map<string, THREE.Color[]>(), c = new THREE.Color(); let zostalo = 0;
  for (let i = 0; i < t.n; i++) { const x = t.poz[i * 3], y = t.poz[i * 3 + 1], z = t.poz[i * 3 + 2], kx = Math.floor(x / kr), kz = Math.floor(z / kr), obok: number[] = [], b = t.barwy(i), kb = b.join("|"); let kl = klC.get(kb); if (!kl) klC.set(kb, (kl = b.map((h) => new THREE.Color(h))));
    for (let a = -1; a < 2; a++) for (let d = -1; d < 2; d++) for (const j of siatka.get(`${kx + a}|${kz + d}`) ?? []) if (Math.hypot(t.poz[j * 3] - x, t.poz[j * 3 + 1] - y, t.poz[j * 3 + 2] - z) < SASIEDZI_M) obok.push(j);
    wz[i] = wzoryGory(t, i, kl); if (!t.pomin?.(i)) { const w0 = t.dna[i * 4 + 3], kolizja = (scisle: boolean) => obok.some((j) => !t.pomin?.(j) && (!(t.kadra?.(i) && wz[i][0].startsWith("k:") && wz[j][0].startsWith("k:")) /* kadra: obok siebie takie same koszulki reprezentacji to codzienność */ && odl(t.koszulka, i, t.koszulka, j) < (wz[j][0] === wz[i][0] ? 0.16 : !scisle || wz[i][0].startsWith("k:") ? 0 : 0.1) || odl(t.kurtka, i, t.kurtka, j) < (wz[j][1] === wz[i][1] ? 0.12 : scisle ? 0.04 : 0)));
      let p = 0; while (p < 240 && kolizja(p < 40) /* najpierw także podobny kolor w innym kroju, potem sam ten sam ubiór */) { p++; t.dna[i * 4 + 3] = w0 + (p % 16) * 0.0037; if (p % 4 === 0) { const u = t.nowy(i, p); c.set(u.koszulka).toArray(t.koszulka, i * 3); c.set(u.kurtka).toArray(t.kurtka, i * 3); } wz[i] = wzoryGory(t, i, kl); } if (kolizja(false)) zostalo++; }
    const k = `${kx}|${kz}`, l = siatka.get(k); if (l) l.push(i); else siatka.set(k, [i]); }
  return zostalo;
}
/** GLSL: `l` — miejsce na tułowiu (x: −0,5…0,5 w poprzek, y: −0,5 biodra … 0,5 szyja), `nz` — przód (+) / tył (−), `rek` 1 = rękaw. */
export const GLSL_WARSTWY = /* glsl */ `
uniform vec2 uWzorK; uniform sampler2D uNadr; float gNadr = 0.0, gSwoi = 0.0, gBezKol = 0.0; /* JL1: 1 — widz z bliska ma prawdziwy kołnierz i plisę, malowane z tłumu się nie rysują */ /* gSwoi 1 — młyn i sektor gości: poza barwami swojej drużyny tylko biel, czerń i szarość (ustawia wywołujący) */ // gNadr: 0 gospodarze, 1 goście (ustawia wywołujący)
float pasK(float x) { return clamp(0.5 - sin(6.28318 * x) / (6.28318 * max(fwidth(x), 0.0001)), 0.0, 1.0); } // step(0.5, fract(x)) bez ząbków na brzegach
float progK(float e, float x) { return clamp((x - e) / max(fwidth(x - e), 0.0001) + 0.5, 0.0, 1.0); } // step(e, x) z gładkim brzegiem
vec4 nadrukK(vec2 q, float herb) { q = clamp(q, 0.004, 0.996); return texture2D(uNadr, vec2(herb > 0.5 ? 0.75 + q.x * 0.25 : q.x * 0.75, (1.0 - gNadr + q.y) * 0.5)); }
float cyfraK(int c, vec2 p) { if (p.x < 0.0 || p.x >= 1.0 || p.y < 0.0 || p.y >= 1.0) return 0.0; int m = c == 0 ? 31599 : c == 1 ? 9362 : c == 2 ? 29671 : c == 3 ? 31207 : c == 4 ? 18925 : c == 5 ? 31183 : c == 6 ? 31689 : c == 7 ? 18727 : c == 8 ? 31727 : 18927; return float((m >> (int(p.y * 5.0) * 3 + int(p.x * 3.0))) & 1); }
vec3 goraKibica(vec3 c, vec3 k1, vec3 k2, float kurtka, vec2 l, float nz, float rek, float ind, float vD) {
  float ax = abs(l.x), przod = progK(0.12, nz), tyl = progK(0.12, -nz), sz = fract(ind * 23.7 + vD * 2.9), od = fract(ind * 83.9 + vD * 13.1); vec3 z = c; float jas = dot(c, vec3(0.3, 0.6, 0.1));
  vec3 kontr = jas > 0.25 ? vec3(0.02, 0.022, 0.03) : vec3(0.8);
  if (kurtka < 0.5) {
    float d1 = distance(c, k1), d2 = distance(c, k2);
    if (min(d1, d2) < 0.12) { vec3 dr = d1 < d2 ? k2 : k1; float a = fract(ind * 67.3 + vD * 5.3), w = 0.0, wk = gNadr > 0.5 ? uWzorK.y : uWzorK.x; // koszulka klubu: domowa, wyjazdowa i dawne wzory
      bool szach = wk > 2.5 && a < 0.7; if (wk > 0.5) a = wk > 1.5 && wk < 2.5 && a < 0.7 ? a * 0.28 : szach ? 1.0 : 0.6 + a * 0.4; // mecz kadry: koszulka reprezentacji (CPU: losWzoruKadry)
      if (szach) { float sx = pasK(l.x * 3.5 + 0.25), sy = pasK(l.y * 4.5); w = sx + sy - 2.0 * sx * sy; }
      else if (a < 0.2) w = pasK(l.x * (3.0 + floor(sz * 4.0)) + 0.25) * (1.0 - rek); else if (a < 0.26) w = pasK(l.y * (2.5 + floor(sz * 4.0))); else if (a < 0.38) w = progK(0.0, l.x); else if (a < 0.5) w = (1.0 - progK(0.07 + 0.05 * sz, abs(l.y - l.x * 0.9))) * przod * (1.0 - rek); else if (a < 0.66) w = max(max(progK(0.24 + 0.1 * sz, l.y), rek), progK(0.33 + 0.05 * smoothstep(-0.1, 0.25, l.y), ax)); /* panel boczny w kolorze rękawa: brzeg pola nie biegnie po styku ręki z tułowiem (był postrzępiony) */
      c = mix(c, mix(dr, dr * 0.6, progK(0.75, od) * 0.5), w); float jd = dot(c, vec3(0.3, 0.6, 0.1)); vec3 kn = a < 0.38 ? (dot(k1 + k2, vec3(0.3, 0.6, 0.1)) > 0.7 ? vec3(0.02) : vec3(0.9)) : jd > 0.25 ? vec3(0.02) : vec3(0.85);
      if (tyl > 0.5 && rek < 0.5) { int n = 1 + int(fract(ind * 37.9 + vD * 11.3) * 98.99); vec2 q = vec2(-l.x, 0.2 - l.y) / vec2(0.15, 0.36); // plecy: numer, nad nim nazwisko
        float cy = n < 10 ? cyfraK(n, q + vec2(0.5, 0.0)) : max(cyfraK(n / 10, q + vec2(1.1, 0.0)), cyfraK(n - n / 10 * 10, q - vec2(0.1, 0.0))); { vec2 qn = vec2(-l.x / 0.5 + 0.5, (l.y - 0.285) / 0.085 + 0.5); if (abs(qn.x - 0.5) < 0.5 && abs(qn.y - 0.5) < 0.5) cy = max(cy, nadrukK(qn, 0.0).a); } c = mix(c, kn, cy); }
      if (przod > 0.5 && rek < 0.5) { vec2 qn = vec2(l.x / 0.66 + 0.5, (l.y - 0.07) / 0.14 + 0.5), qh = vec2((l.x - 0.2) / 0.19 + 0.5, (l.y - 0.265) / 0.125 + 0.5); // nazwa klubu na piersi i herb na sercu
        if (abs(qn.x - 0.5) < 0.5 && abs(qn.y - 0.5) < 0.5) { float tn = nadrukK(qn, 0.0).a; vec3 obw = dot(kn, vec3(0.33)) > 0.4 ? vec3(0.02) : vec3(0.85); if (a < 0.38) c = mix(c, obw, smoothstep(0.02, 0.35, tn)); c = mix(c, kn, smoothstep(0.45, 0.6, tn)); }
        if (abs(qh.x - 0.5) < 0.5 && abs(qh.y - 0.5) < 0.5) { vec4 th = nadrukK(qh, 1.0); c = mix(c, th.rgb, th.a); } }
    } else { float g = fract(ind * 131.7 + vD * 19.3);
      if (g < 0.68) { float n = floor(fract(ind * 47.1) * 4.0); vec3 kd = mix(kontr, vec3(0.6 * od, 0.12 + 0.3 * sz, 0.7 * (1.0 - od)), progK(0.5, sz) * (1.0 - gSwoi)); if (przod * (1.0 - rek) > 0.5) { float w = /* n < 1: bez nadruku (dawny pierścień wyglądał jak cyfra 0) */ n >= 1.0 && n < 2.0 ? progK(abs(l.y - 0.14), 0.035) * progK(ax, 0.16) * progK(0.3, fract(l.x * 13.0)) /* jeden wiersz napisu; cztery belki wyglądały jak kolejne paski */ : 0.0; c = mix(c, kd, w); vec2 qh = vec2((l.x - 0.2) / 0.19 + 0.5, (l.y - 0.265) / 0.125 + 0.5); if (n > 1.5 && n < 2.5 && abs(qh.x - 0.5) < 0.5 && abs(qh.y - 0.5) < 0.5) { vec4 th = nadrukK(qh, 1.0); c = mix(c, th.rgb, th.a); } /* zwykła koszulka z herbem klubu */ } }
      else if (g < 0.82) { c = mix(c, kontr, progK(0.435, l.y) * (1.0 - rek) * 0.85 * (1.0 - gBezKol)); { // plisa: osobna warstwa tkaniny — cień po bokach, przeszycie, zaokrąglony brzeg i trzy guziki
        float pw = przod * (1.0 - rek) * progK(0.21, l.y) * (1.0 - gBezKol), cp = pw * progK(ax, 0.03) * (1.0 - progK(ax, 0.02)), wn = pw * progK(ax, 0.021); c *= 1.0 - 0.38 * cp * (1.0 - smoothstep(0.02, 0.03, ax)); c = mix(c, mix(z, kontr, 0.22) * (0.8 + 0.28 * sqrt(max(0.0, 1.0 - ax * ax / 0.00046))), wn); c *= 1.0 - 0.3 * wn * progK(0.0155, ax) * progK(ax, 0.0172);
        for (int k = 0; k < 3; k++) { float dg = length(vec2(ax, (l.y - 0.255 - float(k) * 0.065) * 1.5)); c = mix(c, vec3(0.03), wn * progK(dg, 0.0095) * 0.6); c = mix(c, mix(vec3(0.82), z, 0.25), wn * progK(dg, 0.0078)); } } if (sz > 0.5) c = mix(c, mix(kontr, z, 0.35), progK(abs(l.y - 0.05), 0.05 + 0.06 * od)); } // polo: kołnierz, plisa, czasem pas
      else if (g < 0.96) { float f = 6.0 + 7.0 * sz; vec2 q = fract(l * vec2(f, f * 0.8) + od); c = c * (1.0 - 0.42 * progK(0.55, q.x)) * (1.0 - 0.42 * progK(0.55, q.y)) + 0.1 * mix(vec3(od, 0.3, 1.0 - od), vec3(0.4), gSwoi) * progK(0.9, q.x); c = mix(c, vec3(0.75), przod * progK(ax, 0.008) * progK(0.6, fract(l.y * 9.0))); } // koszula w kratę z guzikami
      else c = mix(c, mix(vec3(0.75), kontr, progK(0.5, od)), pasK(l.y * (7.0 + 8.0 * sz))); }
  } else { float k = fract(ind * 171.1 + vD * 3.7);
    if (k < 0.3) { float zs = przod * (1.0 - rek); c *= 1.0 - 0.3 * zs * (1.0 - smoothstep(0.014, 0.034, ax)); c = mix(c, vec3(0.34) * (0.55 + 0.6 * progK(0.5, fract(l.y * 90.0 + (l.x > 0.0 ? 0.5 : 0.0)))), zs * progK(ax, 0.0075)); c = mix(c, vec3(0.6), zs * progK(ax, 0.009) * progK(abs(l.y - 0.3), 0.022)); c = mix(c, c * 0.4 + 0.06, przod * progK(abs(ax - 0.25), 0.01) * progK(abs(l.y + 0.22), 0.1)); } // suwak: ząbki, zamek i cień po bokach
    else if (k < 0.5) c *= 1.0 - 0.34 * smoothstep(0.75, 1.0, abs(fract(l.y * (5.0 + 3.0 * sz)) * 2.0 - 1.0)) - 0.3 * przod * progK(ax, 0.01); // puchowa: poziome komory
    else if (k < 0.66) { c = mix(c, mix(mix(vec3(0.16 + 0.5 * od, 0.17 + 0.35 * sz, 0.2 + 0.4 * (1.0 - od)), vec3(0.08 + 0.4 * od), gSwoi), vec3(0.03), progK(0.55, sz)), progK(0.12 + 0.12 * od, l.y)); c *= 1.0 - 0.4 * przod * progK(ax, 0.01); } // dwukolorowa: karczek
    else if (k < 0.8) { if (rek > 0.5) c = mix(c, mix(vec3(0.25 + 0.3 * od), mix(vec3(0.03 + 0.1 * sz, 0.04, 0.08 + 0.12 * od), vec3(0.04), gSwoi), progK(0.4, sz)), clamp(rek * 2.0 - 1.0, 0.0, 1.0)); else c *= (1.0 - 0.3 * smoothstep(0.7, 1.0, abs(fract(l.y * 6.0) * 2.0 - 1.0))) * (1.0 - 0.5 * przod * progK(ax, 0.012)); } // bezrękawnik na bluzie
    else { c = mix(c, c * 0.72, przod * (1.0 - rek) * progK(ax, 0.26 - 0.25 * max(0.0, l.y + 0.33)) * progK(abs(l.y + 0.27), 0.1)); c = mix(c, kontr, przod * (1.0 - rek) * progK(0.5, od) * progK(abs(l.y - 0.14), 0.04) * progK(ax, 0.16) * progK(0.3, fract(l.x * 13.0))); } } // bluza z kieszenią i napisem
  float b = fract(ind * 211.3 + vD * 7.1); if (rek < 0.5 && b < 0.09) { vec3 kb = mix(vec3(0.03), vec3(0.35 * od, 0.1 + 0.12 * sz, 0.4 * (1.0 - od)), progK(0.4, sz) * (1.0 - gSwoi));
    // grubość: walcowate cieniowanie taśmy, przeszycia przy brzegach i cień rzucony na ubranie tuż obok (płaski pas wyglądał jak naklejony)
    if (b < 0.045) { float du = abs(ax - 0.21), sz2 = (1.0 - tyl) * progK(-0.12, l.y); c *= 1.0 - 0.42 * sz2 * (1.0 - smoothstep(0.035, 0.06, abs(ax - 0.222))); c = mix(c, kb * (0.65 + 0.6 * sqrt(max(0.0, 1.0 - du * du / 0.0013))) + 0.05 * progK(abs(du - 0.028), 0.002), sz2 * progK(du, 0.035)); c = mix(c, kb, tyl * progK(ax, 0.3) * progK(abs(l.y + 0.06), 0.34)); }
    else { float sk = l.y - 0.05 - l.x * 1.15 * (nz > 0.0 ? 1.0 : -1.0), du = abs(sk); c *= 1.0 - 0.45 * (1.0 - smoothstep(0.04, 0.07, abs(sk + 0.012))); vec3 ks = kb * (0.6 + 0.65 * sqrt(max(0.0, 1.0 - du * du / 0.0017))) + 0.05 * progK(abs(du - 0.031), 0.0022) * progK(0.35, fract(l.x * 60.0)); float wz = (l.x + 1.15 * l.y * (nz > 0.0 ? 1.0 : -1.0)) - 0.24, kl = progK(abs(wz), 0.03); ks = mix(ks, vec3(0.2 + 0.3 * progK(0.018, abs(wz)) + 0.2 * progK(0.028, du)), kl); /* klamra w poprzek taśmy */ c = mix(c, ks, progK(du, 0.04)); } } // szelki i plecak / torba na skos
  return c; }
`;
