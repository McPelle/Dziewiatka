// Weryfikator spójności danych — narzędzia wspólne: typy problemów, normalizacja nazw, kolory, geometria.
import { createHash } from "crypto";
import { readFileSync } from "fs";

export type Waga = "błąd" | "ostrzeżenie" | "info";
export interface Naprawa { plik: string; opis: string; zastosuj: () => boolean }
export interface Problem {
  woj: string;        // województwo (lub „szczebel centralny”)
  kod: string;        // rodzaj kontroli, np. „stadion-przypadek”
  waga: Waga;
  klub?: string;
  opis: string;
  naprawa?: string;   // opis poprawki (tryb --napraw)
  naprawiono?: boolean;
}

/** Rodzaje kontroli — nazwa do raportu. */
export const KONTROLE: Record<string, string> = {
  "klub-dwa-stadiony": "klub z dwoma stadionami / miejscowościami",
  "stadion-dwa-kluby": "stadion przypisany kilku klubom",
  "stadion-obcy": "stadion nazwany od innego klubu",
  "zawodnik-dwa-kluby": "zawodnik w dwóch klubach",
  "klub-duplikat": "duplikat klubu (różna pisownia)",
  "klub-dwie-ligi": "klub w dwóch ligach",
  "zalozenie-nierealne": "rok założenia nierealny",
  "zalozenie-sprzeczne": "rok założenia sprzeczny (źródła / nazwa / rezerwy)",
  "zalozenie-kronika": "kronika sprzeczna z rokiem założenia",
  "herb-identyczny": "identyczny herb różnych klubów",
  "herb-obcy": "herb o nazwie innego klubu",
  "herb-brak-pliku": "herb bez pliku",
  "stroj-barwy": "barwy stroju niezgodne z barwami klubu",
  "miejscowosc-woj": "miejscowość spoza województwa",
  "miejscowosc-brak": "miejscowość bez współrzędnych",
  "odleglosc": "odległość absurdalna w grupie",
  "stadion-przypadek": "nazwa stadionu w złym przypadku",
  "pojemnosc": "pojemność nierealna dla ligi",
  "pojemnosc-zrodla": "pojemność sprzeczna między źródłami",
  "liga-liczba": "liczba drużyn w lidze niezgodna",
  "liga-sklad": "liga o tej samej nazwie z różnym składem",
  "rezerwy-liga": "rezerwy w tej samej (lub wyższej) lidze co pierwsza drużyna",
  "dna-duplikat": "duplikat DNA osób",
  "dna-brak": "osoby bez zapisanego DNA",
  "kibice-sprzecznosc": "kibice: zgoda i kosa jednocześnie",
  "kibice-asymetria": "kibice: asymetria relacji",
};

// ——— Nazwy ———
export const bezOgonkow = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
export const slug = (s: string) => bezOgonkow(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/; // jak ui/Herb.tsx
/** Nazwa pierwszej drużyny dla rezerw („X II” → „X”), inaczej null. */
export const pierwsza = (n: string): string | null => REZERWA.test(n) ? n.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim() : null;
/** Rdzeń klubu (rezerwy → pierwsza drużyna). */
export const rdzen = (n: string) => pierwsza(n) ?? n;
// AP/UKS/Akademia celowo NIE są tu: akademie bywają osobnymi klubami (AP Olimpia ≠ Olimpia Grudziądz)
const SKROTY = new Set(["ks", "lks", "gks", "mks", "luks", "gts", "lzs", "tks", "ts", "kp", "sks", "zks", "mlks", "glks", "gzs", "rks", "wks", "mgks", "mgts", "kkp", "ksp", "ss", "ogs", "gss", "fc", "sp", "ztw", "lts", "ms", "mzks", "pks", "tmp", "ksz", "aks", "bks", "cks", "oks", "zks", "skp", "klub", "sportowy", "pilkarski", "stowarzyszenie", "sa", "s-a"]);
/** Klucz duplikatów: bez ogonków, bez skrótów form prawnych, bez lat i dopisków w nawiasach. */
export function kluczDuplikatu(n: string): string {
  const t = slug(n.replace(/\(.*?\)/g, " ")).split("-").filter((w) => w && !SKROTY.has(w) && !/^(18|19|20)\d\d$/.test(w));
  return t.join(" ");
}
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let p = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; }
  }
  return d[b.length];
}

// ——— Kolory (CIE Lab, ΔE76) ———
function hexRgb(h: string): [number, number, number] | null {
  const m = (h || "").trim().replace("#", "");
  const n = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(n)) return null;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
function lab(h: string): [number, number, number] | null {
  const c = hexRgb(h); if (!c) return null;
  const [r, g, b] = c.map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function deltaE(a: string, b: string): number {
  const p = lab(a), q = lab(b);
  if (!p || !q) return 0;
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** Barwy „te same” dla kibica: blisko w Lab albo ten sam odcień (ciemniejsza/jaśniejsza zieleń, granat i błękit — nie). */
export function bliskieBarwy(a: string, b: string): boolean {
  if (deltaE(a, b) < 28) return true;
  const p = lab(a), q = lab(b);
  if (!p || !q) return false;
  const ca = Math.hypot(p[1], p[2]), cb = Math.hypot(q[1], q[2]);
  if (ca < 20 || cb < 20) return false; // achromatyczne (biel, czerń, szarość) — tylko po jasności
  let dh = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) * 180 / Math.PI;
  if (dh > 180) dh = 360 - dh;
  return dh < 22;
}

// ——— Geometria (lon,lat) ———
export function wWielokacie(lon: number, lat: number, w: [number, number][]): boolean {
  let wew = false;
  for (let i = 0, j = w.length - 1; i < w.length; j = i++) {
    const [xi, yi] = w[i], [xj, yj] = w[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) wew = !wew;
  }
  return wew;
}
export function km(a: [number, number], b: [number, number]): number { // [lat, lon]
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
/** Odległość punktu [lat,lon] od konturu (wierzchołki [lon,lat]) w km — przybliżenie po wierzchołkach. */
export function odKonturu(p: [number, number], w: [number, number][]): number {
  let m = Infinity;
  for (const [lon, lat] of w) m = Math.min(m, km(p, [lat, lon]));
  return m;
}

export const haszPliku = (p: string) => createHash("md5").update(readFileSync(p)).digest("hex");
export const mediana = (x: number[]) => { const s = [...x].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
