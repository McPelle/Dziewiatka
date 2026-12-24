// Bandy reklamowe z atlasu wygenerowanego skryptem scripts/generatory/reklamy.py: każda fikcyjna marka (SPONSORZY_NAZWY)
// ma własny projekt — paletę, znak graficzny branży, krój i układ. Pozostałe nazwy (lokalne firmy, partnerzy branżowi)
// dostają tablicę rysowaną W LOCIE w canvasie tą samą stylistyką (ten sam hasz nazwy → paleta, układ, znak, hasło).
import * as THREE from "three";
import { rysujPlanszeBandy } from "./planszeBand";
import { REKLAMY_ATLAS, REKLAMY_H, REKLAMY_INDEKS, REKLAMY_KOL, REKLAMY_W, REKLAMY_WIER } from "./reklamyDane";
import { nazwaMarkiSportowej } from "../../../engine/poprawkiGracza/nazwySponsorow";
import { MARKI, MARKI_REKAWIC } from "../../../engine/generatorKorkow/marki";

let _atlas: THREE.Texture | null = null;
function atlas(): THREE.Texture {
  if (!_atlas) { _atlas = new THREE.TextureLoader().load(REKLAMY_ATLAS); _atlas.colorSpace = THREE.SRGBColorSpace; _atlas.anisotropy = 8; _atlas.generateMipmaps = true; }
  return _atlas;
}
const slot = (nazwa: string): number | undefined => REKLAMY_INDEKS[nazwa] ?? REKLAMY_INDEKS[Object.keys(REKLAMY_INDEKS).find((k) => k.toLowerCase() === nazwa.toLowerCase()) ?? ""];

/** Czy marka ma zaprojektowaną tablicę. */
export const maReklame = (nazwa: string) => slot(nazwa) != null;

/** Tekstura jednej tablicy: wycinek atlasu (wspólny obraz w GPU) albo — dla nazw spoza atlasu — tablica rysowana w locie. */
export function teksturaReklamy(nazwa: string): THREE.Texture | null {
  const i = slot(nazwa);
  if (i == null) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas"); c.width = REKLAMY_W; c.height = REKLAMY_H;
    rysujTabliceWLocie(c.getContext("2d")!, nazwa, 0, 0, REKLAMY_W, REKLAMY_H);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const t = atlas().clone(); // clone dzieli źródło obrazu (jedno wysłanie do GPU)
  t.repeat.set(1 / REKLAMY_KOL, 1 / REKLAMY_WIER);
  t.offset.set((i % REKLAMY_KOL) / REKLAMY_KOL, 1 - (Math.floor(i / REKLAMY_KOL) + 1) / REKLAMY_WIER);
  // margines pół teksela przeciw przeciekaniu sąsiednich tablic przy mipmapach
  t.offset.x += 0.5 / (REKLAMY_W * REKLAMY_KOL); t.repeat.x -= 1 / (REKLAMY_W * REKLAMY_KOL);
  t.offset.y += 0.5 / (REKLAMY_H * REKLAMY_WIER); t.repeat.y -= 1 / (REKLAMY_H * REKLAMY_WIER);
  t.needsUpdate = true;
  return t;
}

/** Materiał bandy: drukowany baner (lekko satynowy) albo ekran LED (świeci, siatka diod liczona w shaderze). */
export function materialBandy(nazwa: string, led = false): THREE.MeshStandardMaterial | null {
  const wAtlasie = slot(nazwa) != null;
  const t = teksturaReklamy(nazwa); if (!t) return null;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: led ? 0.35 : 0.55, metalness: 0 });
  if (led) {
    m.emissive.set(0xffffff); m.emissiveMap = t; m.emissiveIntensity = 0.6;
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
#ifdef USE_EMISSIVEMAP
{ vec2 px = fract(vEmissiveMapUv * vec2(${wAtlasie ? REKLAMY_W * REKLAMY_KOL : REKLAMY_W}.0, ${wAtlasie ? REKLAMY_H * REKLAMY_WIER : REKLAMY_H}.0) * 0.5);
  float dioda = smoothstep(0.5, 0.3, length(px - 0.5)); totalEmissiveRadiance *= 0.45 + 0.75 * dioda; diffuseColor.rgb *= 0.6 + 0.4 * dioda; }
#endif`);
    };
    m.customProgramCacheKey = () => "banda-led" + (wAtlasie ? "a" : "c");
  }
  return m;
}

let _obraz: HTMLImageElement | null = null; let _gotowy = false;
/** Wczytuje atlas jako obraz (do rysowania w canvasie, np. przewijany pas LED). Wołać wcześnie, np. przy wejściu na mecz. */
export function zaladujReklamy(): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  if (!_obraz) { _obraz = new Image(); _obraz.src = REKLAMY_ATLAS; }
  return _gotowy ? Promise.resolve() : new Promise((ok) => { _obraz!.onload = () => { _gotowy = true; ok(); }; _obraz!.onerror = () => ok(); if (_obraz!.complete && _obraz!.naturalWidth) { _gotowy = true; ok(); } });
}
/** Rysuje tablicę w canvasie (prostokąt x,y,w,h): z atlasu, a dla nazw spoza atlasu — w locie. Zwraca false tylko wtedy,
 *  gdy marka jest w atlasie, a atlas jeszcze się nie wczytał (wtedy rysowana jest wersja w locie; po zaladujReklamy() można odświeżyć). */
export function rysujReklame(g: CanvasRenderingContext2D, nazwa: string, x: number, y: number, w: number, h: number): boolean {
  const i = slot(nazwa);
  if (i == null) { rysujTabliceWLocie(g, nazwa, x, y, w, h); return true; }
  if (!_gotowy) { void zaladujReklamy(); rysujTabliceWLocie(g, nazwa, x, y, w, h); return false; }
  g.drawImage(_obraz!, (i % REKLAMY_KOL) * REKLAMY_W, Math.floor(i / REKLAMY_KOL) * REKLAMY_H, REKLAMY_W, REKLAMY_H, x, y, w, h);
  return true;
}

// ——— tablice w locie (ta sama stylistyka co generator reklamy.py) ———
type Znak = "lisc" | "plomien" | "tryb" | "dach" | "blysk" | "gory" | "klos" | "kropla" | "fala" | "sygnal" | "pilka" | "moneta" | "strzalka" | "krzyz" | "kolo";
const BRANZE_W_LOCIE: [string[], Znak, string][] = [
  [["agro", "eko", "zielon", "rol", "farm", "owoc", "drew", "kwiaci", "ogrodn", "szkółk", "las"], "lisc", "z natury lokalnie"],
  [["tatr", "beskid", "karpat", "gór", "turyst", "hotel"], "gory", "bliżej gór"],
  [["apteka", "weteryn", "med", "zdrow", "rehab", "fizjo", "przychodn", "klinik"], "krzyz", "zdrowie na co dzień"],
  [["tel", "media", "radio", "gazet", "portal", "korona"], "sygnal", "zawsze na bieżąco"],
  [["gaz", "oil", "paliw", "nafto", "term", "stacja"], "plomien", "energia w ruchu"],
  [["stal", "metal", "most", "sprzęt", "techno", "złom", "kamien"], "tryb", "solidna robota"],
  [["bud", "dom", "cegł", "cement", "mur", "szkło", "plast", "remont", "dach", "okna", "stolar", "brukar", "kopark", "tartak"], "dach", "budujemy region"],
  [["energ", "prąd", "elektro", "węgiel"], "blysk", "prąd dla regionu"],
  [["hydraul", "myjnia", "woda", "zdroj", "potok", "chem"], "kropla", "czysto i sprawnie"],
  [["kłos", "piekar", "mlecz", "mięs", "masarn", "spożyw", "chłodn", "rybk", "fish", "pizzer", "bar", "pub", "delikates", "market", "ubojn", "drob"], "klos", "smak regionu"],
  [["bałtyk", "wiśl", "vistul", "odra", "arka"], "fala", "od morza do gór"],
  [["typy", "zakład", "kupon", "bet", "typ", "gol"], "pilka", "graj z głową 18+"],
  [["bank", "kasa", "skarb", "invest", "ubezp", "biuro", "leasing", "rachunk", "finans", "faktoring"], "moneta", "bezpieczne finanse"],
  [["napoj", "sok", "tłoczn", "woda"], "kropla", "orzeźwienie na każdą połowę"],
  [["trans", "logist", "moto", "auto", "star", "zbyt", "wulkaniz", "car", "opony", "warsztat", "sped"], "strzalka", "dowieziemy na czas"],
];
const BARWY_MAREK = [0.0, 0.02, 0.07, 0.12, 0.3, 0.37, 0.47, 0.55, 0.6, 0.64, 0.72, 0.97];
function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
const hsl = (h: number, s: number, l: number) => `hsl(${(((h % 1) + 1) % 1) * 360},${s * 100}%,${l * 100}%)`;

function rysujZnak(g: CanvasRenderingContext2D, z: Znak, cx: number, cy: number, r: number, kol: string, tlo: string) {
  g.save(); g.fillStyle = kol; g.strokeStyle = kol; g.lineCap = "round"; g.lineJoin = "round";
  const P = (pts: [number, number][], c = kol) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * r, cy + y * r) : g.moveTo(cx + x * r, cy + y * r))); g.closePath(); g.fill(); };
  const O = (x: number, y: number, rr: number, c = kol) => { g.fillStyle = c; g.beginPath(); g.arc(cx + x * r, cy + y * r, rr * r, 0, Math.PI * 2); g.fill(); };
  switch (z) {
    case "lisc": g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx + r * 0.95, cy, cx, cy + r); g.quadraticCurveTo(cx - r * 0.95, cy, cx, cy - r); g.fill();
      g.strokeStyle = tlo; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(cx, cy + r * 0.95); g.lineTo(cx, cy - r * 0.5); g.stroke(); break;
    case "plomien": g.beginPath(); g.moveTo(cx, cy - r); g.bezierCurveTo(cx + r * 0.9, cy - r * 0.1, cx + r * 0.7, cy + r, cx, cy + r); g.bezierCurveTo(cx - r * 0.75, cy + r, cx - r * 0.75, cy - r * 0.1, cx, cy - r); g.fill(); O(0, 0.45, 0.25, tlo); break;
    case "tryb": { const pts: [number, number][] = []; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? 0.78 : 1; pts.push([rr * Math.cos(a - 0.17), rr * Math.sin(a - 0.17)], [rr * Math.cos(a + 0.17), rr * Math.sin(a + 0.17)]); } P(pts); O(0, 0, 0.35, tlo); break; }
    case "dach": P([[-1, 0], [0, -1], [1, 0], [0.75, 0], [0, -0.62], [-0.75, 0]]); P([[-0.6, 0.1], [0.6, 0.1], [0.6, 0.85], [-0.6, 0.85]]); P([[-0.18, 0.35], [0.18, 0.35], [0.18, 0.85], [-0.18, 0.85]], tlo); break;
    case "blysk": P([[0.2, -1], [-0.55, 0.12], [-0.02, 0.12], [-0.25, 1], [0.6, -0.18], [0.05, -0.18]]); break;
    case "gory": P([[-1.2, 0.7], [-0.35, -0.6], [0.05, 0], [0.45, -1], [1.2, 0.7]]); P([[0.45, -1], [0.25, -0.65], [0.45, -0.72], [0.62, -0.62]], tlo); break;
    case "klos": g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(cx, cy + r); g.lineTo(cx, cy - r); g.stroke();
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * r * 0.32, cy - r * 0.75 + i * r * 0.42, r * 0.22, r * 0.13, 0, 0, Math.PI * 2); g.fill(); } break;
    case "kropla": g.beginPath(); g.moveTo(cx, cy - r); g.bezierCurveTo(cx + r * 0.2, cy - r * 0.5, cx + r * 0.75, cy, cx + r * 0.7, cy + r * 0.35); g.arc(cx, cy + r * 0.35, r * 0.7, 0, Math.PI); g.bezierCurveTo(cx - r * 0.75, cy, cx - r * 0.2, cy - r * 0.5, cx, cy - r); g.fill(); break;
    case "fala": g.lineWidth = r * 0.22; for (let k = 0; k < 3; k++) { g.beginPath(); for (let t = 0; t <= 1.0001; t += 0.05) { const x = cx - r + 2 * r * t, y = cy - r * 0.5 + k * r * 0.5 + r * 0.22 * Math.sin(t * Math.PI * 3); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } break;
    case "sygnal": O(-0.7, 0.65, 0.2); g.lineWidth = r * 0.18; for (const k of [1, 2, 3]) { g.beginPath(); g.arc(cx - r * 0.7, cy + r * 0.65, k * r * 0.5, -Math.PI / 2, 0); g.stroke(); } break;
    case "pilka": { O(0, 0, 1); const pts: [number, number][] = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; pts.push([0.38 * Math.cos(a), 0.38 * Math.sin(a)]); } P(pts, tlo);
      g.strokeStyle = tlo; g.lineWidth = r * 0.1; for (const [x, y] of pts) { g.beginPath(); g.moveTo(cx + x * r, cy + y * r); g.lineTo(cx + x * r * 2.5, cy + y * r * 2.5); g.stroke(); } break; }
    case "moneta": O(0, 0, 1); g.strokeStyle = tlo; g.lineWidth = r * 0.1; g.beginPath(); g.arc(cx, cy, r * 0.72, 0, Math.PI * 2); g.stroke(); P([[-0.12, -0.45], [0.12, -0.45], [0.12, 0.45], [-0.12, 0.45]], tlo); break;
    case "strzalka": P([[-1, -0.3], [0.2, -0.3], [0.2, -0.8], [1, 0], [0.2, 0.8], [0.2, 0.3], [-1, 0.3]]); P([[-1.3, -0.3], [-1.1, -0.3], [-0.9, 0.3], [-1.1, 0.3]]); break;
    case "krzyz": P([[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]]); break;
    default: O(0, 0, 1);
  }
  g.restore();
}

/** Tablica reklamowa dla dowolnej nazwy — w stylistyce atlasu (paleta, układ, znak branży, hasło), deterministycznie z nazwy. */
export function rysujTabliceWLocie(g: CanvasRenderingContext2D, nazwa: string, x: number, y: number, w: number, h: number): void {
  if (rysujPlanszeBandy(g, nazwa, x, y, w, h)) return; // plansze rozgrywek / klubu / ligi (bandyTV) — bez logo marki
  const hs = hasz(nazwa); let z = hs || 1; const los = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
  const low = nazwa.toLowerCase();
  let zn: Znak = "kolo", haslo = "partner klubu";
  for (const [sl, zz, hh] of BRANZE_W_LOCIE) if (sl.some((k) => low.includes(k))) { zn = zz; haslo = hh; break; }
  let odc = BARWY_MAREK[Math.floor(los() * BARWY_MAREK.length)];
  if (zn === "lisc") odc = 0.25 + los() * 0.15; else if (zn === "plomien") odc = los() * 0.09; else if (zn === "kropla" || zn === "fala") odc = 0.52 + los() * 0.1; else if (zn === "krzyz") odc = los() < 0.5 ? 0.36 : 0.98;
  const glowny = hsl(odc, 0.55 + los() * 0.3, 0.3 + los() * 0.15), glownyCiem = hsl(odc, 0.6, 0.22);
  const akcent = hsl(odc + [0.08, 0.5, -0.12, 0.15][Math.floor(los() * 4)], 0.7 + los() * 0.25, 0.5 + los() * 0.1);
  const styl = Math.floor(los() * 5), bialy = "#f6f6f2", ciemny = "#10141c";
  const kroj = low.includes("piekar") || low.includes("kasa") || low.includes("pogrzeb") ? "bold {px}px Georgia, 'DejaVu Serif', serif" : ["900 {px}px 'Arial Black', 'Inter', Arial, sans-serif", "bold {px}px 'Arial Narrow', Arial, sans-serif", "italic 900 {px}px 'Arial Black', Arial, sans-serif", "bold {px}px Arial, Helvetica, sans-serif", "900 {px}px 'Arial Black', Arial, sans-serif"][Math.floor(los() * 5)];
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  let kolT = bialy, kolZ = bialy, tloZ = glowny;
  if (styl === 0) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, glowny); gr.addColorStop(1, glownyCiem); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else if (styl === 1) { g.fillStyle = bialy; g.fillRect(0, 0, w, h); g.fillStyle = glowny; g.fillRect(0, h * 0.86, w, h); kolT = glowny; kolZ = akcent; tloZ = bialy; }
  else if (styl === 2) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#22262e"); gr.addColorStop(1, ciemny); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = akcent; g.fillRect(0, 0, w, h * 0.07); kolZ = akcent; tloZ = ciemny; }
  else if (styl === 3) { const jasne = los() < 0.5; g.fillStyle = jasne ? bialy : ciemny; g.fillRect(0, 0, w, h); g.fillStyle = glowny; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.24, 0); g.lineTo(w * 0.2, h); g.lineTo(0, h); g.fill(); kolT = jasne ? glowny : bialy; }
  else { g.fillStyle = glowny; g.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { const x0 = w * 0.78 + k * h * 0.45; g.fillStyle = k % 2 ? glownyCiem : akcent; g.beginPath(); g.moveTo(x0, h); g.lineTo(x0 + h * 0.25, h); g.lineTo(x0 + h * 0.85, 0); g.lineTo(x0 + h * 0.6, 0); g.fill(); } }
  // paczka P2 (punkt 41): branże w stylu i klimacie prawdziwych kampanii (WŁASNE nazwy i znaki): bukmacher — ciemne tło,
  // neonowy akcent i obowiązkowe „18+”; bank — granat/morska zieleń ze złotą linią; napoje — świeży gradient z bąbelkami;
  // sprzęt sportowy — czarno-biała tablica, jeden szewron w kolorze marki (bez pasków i „haczyków” kojarzonych z prawdziwymi markami)
  const rodzBr = sprzetSportowy(nazwa) ? "sprzet" : zn === "pilka" ? "bukmacher" : zn === "moneta" ? "bank" : zn === "kropla" && /napoj|sok|tłoczn|woda/.test(low) ? "napoje" : null;
  if (rodzBr) { rysujBranze(g, rodzBr, nazwa, w, h, los, hs); g.restore(); return; }
  rysujZnak(g, zn, styl === 3 ? w * 0.1 : h * 0.62, h * 0.47, h * 0.3, kolZ, tloZ);
  const tekst = (hs >>> 3) % 3 ? nazwa.toUpperCase() : nazwa;
  const x0 = styl === 3 ? w * 0.26 : h * 1.25, x1 = w * (styl === 4 ? 0.76 : 0.96);
  let px = Math.round(h * 0.6); g.font = kroj.replace("{px}", String(px));
  const szer = (x1 - x0) * (styl === 1 || styl === 3 ? 0.97 : 1);
  while (g.measureText(tekst).width > szer && px > h * 0.25) { px -= 1; g.font = kroj.replace("{px}", String(px)); }
  const tw = g.measureText(tekst).width, jestHaslo = (styl === 1 || styl === 2 || styl === 3) && px > h * 0.42 && tw < (x1 - x0) * 0.75;
  g.fillStyle = kolT; g.textBaseline = "middle"; g.textAlign = "left";
  const tx = jestHaslo ? x0 + h * 0.08 : x0 + Math.max(0, (x1 - x0 - tw) / 2);
  g.fillText(tekst, tx, h * (jestHaslo ? 0.38 : 0.5), szer); // 2.1.24: bardzo długa nazwa — zwężenie zamiast ucięcia na krawędzi tablicy
  if (jestHaslo) { g.font = `600 ${Math.round(h * 0.15)}px Arial, sans-serif`; g.fillStyle = styl === 2 ? akcent : kolT; g.globalAlpha = styl === 2 ? 1 : 0.8; g.fillText(haslo.toUpperCase(), tx + 2, h * 0.74); }
  g.restore();
}

// ——— paczka P2 (punkt 41): tablice branżowe ———
const SPORTOWE = new Set([...MARKI.map((m) => m.nazwa), ...MARKI_REKAWIC.map((m) => m.nazwa)]);
const sprzetSportowy = (n: string) => SPORTOWE.has(n) || nazwaMarkiSportowej(n);
const HASLA_BRANZ: Record<"sprzet" | "bukmacher" | "bank" | "napoje", string[]> = {
  sprzet: ["nowa kolekcja meczowa", "stworzone do gry", "sprzęt zawodowców", "zagraj na swoich warunkach"],
  bukmacher: ["kursy na każdy mecz · 18+", "typuj z głową · 18+", "graj odpowiedzialnie · 18+"],
  bank: ["konto dla kibica", "bank blisko Ciebie", "bezpieczne finanse", "Twoje plany, nasze wsparcie"],
  napoje: ["orzeźwienie na każdą połowę", "pij wodę, graj dalej", "naturalnie z regionu", "na rozgrzewkę i po meczu"],
};
function rysujBranze(g: CanvasRenderingContext2D, r: keyof typeof HASLA_BRANZ, nazwa: string, w: number, h: number, los: () => number, hs: number): void {
  const haslo = HASLA_BRANZ[r][hs % HASLA_BRANZ[r].length];
  const kolMarki = hsl(los(), 0.85, 0.5), tekst = nazwa.toUpperCase();
  let kolT = "#ffffff", kolH = "rgba(255,255,255,0.85)", x0 = h * 0.35;
  if (r === "sprzet") {
    const jasne = (hs >>> 5) % 2 === 0; g.fillStyle = jasne ? "#f4f4f2" : "#0d0d0f"; g.fillRect(0, 0, w, h);
    g.fillStyle = kolMarki; g.beginPath(); g.moveTo(h * 0.25, h * 0.72); g.lineTo(h * 0.62, h * 0.3); g.lineTo(h * 0.99, h * 0.72); g.lineTo(h * 0.84, h * 0.72); g.lineTo(h * 0.62, h * 0.48); g.lineTo(h * 0.4, h * 0.72); g.closePath(); g.fill(); // jeden szewron
    kolT = jasne ? "#0d0d0f" : "#ffffff"; kolH = kolMarki; x0 = h * 1.2;
    g.fillStyle = kolMarki; g.fillRect(w - h * 0.18, 0, h * 0.18, h);
  } else if (r === "bukmacher") {
    const neon = ["#b6ff2e", "#ff7a00", "#00e5ff", "#ffd400"][hs % 4];
    g.fillStyle = "#0e1116"; g.fillRect(0, 0, w, h); g.fillStyle = neon; g.fillRect(0, h * 0.88, w, h * 0.12);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(h * 0.9, 0); g.lineTo(h * 0.5, h * 0.88); g.lineTo(0, h * 0.88); g.fill();
    g.fillStyle = "#0e1116"; g.font = `900 ${Math.round(h * 0.34)}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("%", h * 0.34, h * 0.44);
    // obowiązkowe oznaczenie 18+ (koło przy prawej krawędzi)
    g.strokeStyle = "#ffffff"; g.lineWidth = h * 0.05; g.beginPath(); g.arc(w - h * 0.5, h * 0.44, h * 0.28, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#ffffff"; g.font = `900 ${Math.round(h * 0.22)}px Arial, sans-serif`; g.fillText("18+", w - h * 0.5, h * 0.45);
    kolH = neon; x0 = h * 1.05;
  } else if (r === "bank") {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, ["#0b2a5b", "#063f45", "#1d1f4f"][hs % 3]); gr.addColorStop(1, "#071425"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d4af37"; g.fillRect(0, h * 0.9, w, h * 0.04);
    g.strokeStyle = "#d4af37"; g.lineWidth = h * 0.06; g.beginPath(); g.arc(h * 0.58, h * 0.45, h * 0.27, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#d4af37"; g.fillRect(h * 0.52, h * 0.27, h * 0.12, h * 0.36);
    kolH = "#e8d9a8"; x0 = h * 1.05;
  } else {
    const gr = g.createLinearGradient(0, 0, 0, h); const b = ["#29b6f6", "#00acc1", "#ff9800", "#7cb342"][hs % 4]; gr.addColorStop(0, b); gr.addColorStop(1, "#0b3c5d"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.22)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(los() * w, los() * h, 1.5 + los() * h * 0.06, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(h * 0.6, h * 0.14); g.bezierCurveTo(h * 0.68, h * 0.34, h * 0.86, h * 0.48, h * 0.82, h * 0.62); g.arc(h * 0.6, h * 0.62, h * 0.22, 0, Math.PI); g.bezierCurveTo(h * 0.34, h * 0.48, h * 0.52, h * 0.34, h * 0.6, h * 0.14); g.fill();
    x0 = h * 1.1;
  }
  const x1 = w - (r === "bukmacher" ? h * 0.95 : r === "sprzet" ? h * 0.35 : h * 0.3);
  const kroj = r === "sprzet" ? "italic 900 {px}px 'Arial Black', Arial, sans-serif" : r === "bank" ? "bold {px}px Georgia, 'DejaVu Serif', serif" : "900 {px}px 'Arial Black', Arial, sans-serif";
  let px = Math.round(h * 0.5); g.font = kroj.replace("{px}", String(px));
  while (g.measureText(tekst).width > (x1 - x0) && px > h * 0.22) { px -= 1; g.font = kroj.replace("{px}", String(px)); }
  g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = kolT; g.fillText(tekst, x0, h * 0.4, x1 - x0);
  g.font = `700 ${Math.round(h * 0.15)}px Arial, sans-serif`; g.fillStyle = kolH; g.fillText(haslo.toUpperCase(), x0 + 2, h * 0.76, x1 - x0);
}
