// Skóra 4K postaci (sesja 5, E2): mikrostruktura skóry — pory, drobne bruzdy i nierówności naskórka — jako kafelkowana mapa
// normalnych i szorstkości, generowana deterministycznie w grze (bez pobierania plików, offline, identyczna na każdym urządzeniu).
// Kafel 1024² powtarzany REPEAT× na atlasie UV MakeHuman (2048²) daje gęstość szczegółu ok. 16 tys. px na szerokość ciała —
// więcej niż 4K; pory ~0,15–0,5 mm na twarzy. Albedo (kolor) zostaje z atlasu skóry i shadera twarzy (karnacja z DNA).
// Wzór: dermatologia (pory 0,05–0,5 mm, gęstość na twarzy ~ kilkaset/cm²; mikrorelief naskórka w siatce bruzd ~0,1–1 mm) —
// odwzorowanie proporcji, bez cudzych zdjęć i skanów.
import * as THREE from "three";
import { profilAktywny } from "../../jakosc4k/profil";
import { zglosObraz } from "../../jakosc4k/obrazyNaKarcie";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";
import { naSrednim } from "../sredniPamiec";

/** Powtórzenie kafla mikrostruktury na atlasie UV skóry. */
export const REPEAT_SKORY = 16;
/** Siła mapy normalnych (0–1): wyraźne pory z bliska, bez „pomarańczowej skórki”. */
export const SILA_POROW = 0.26; // grafika 4K: na rękach i nogach pory czytały się jak dziurki po igle (twarz ma własny relief)
const N = 1024;

let pamiec: { normalne: THREE.DataTexture; szorstkosc: THREE.DataTexture } | null = null;

/** Deterministyczny generator (mulberry32). */
function los(z: number) { return () => { z |= 0; z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Pole wysokości kafla (zawijane na brzegach): pory (dołki), bruzdy naskórka (siatka komórek), szum drobny. */
export function poleWysokosci(n = N, ziarno = 20120): Float32Array { return doKonca(poleWysokosciKroki(n, ziarno)); }
/** Wykonanie generatora kroków od razu (ten sam wynik co w kawałkach — kroki nie zmieniają kolejności obliczeń ani losowań). */
function doKonca<T>(g: Generator<void, T, undefined>): T { for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** 2.1.23: pole wysokości w krokach (yield co 4–16 wierszy / 512 porów) — do rozgrzania w kawałkach ≤ ~50 ms (rozgrzejMapySkory). */
function* poleWysokosciKroki(n: number, ziarno: number): Generator<void, Float32Array, undefined> {
  const H = new Float32Array(n * n), r = los(ziarno), wrap = (i: number) => ((i % n) + n) % n;
  // bruzdy: komórki Woronoja (odległość do 2. najbliższego punktu − 1.) → linie siatki naskórka
  const K = Math.round(520 * (n / N) ** 2), pts: [number, number][] = Array.from({ length: K }, () => [r() * n, r() * n]);
  const siatka = Math.max(4, Math.round((16 * n) / N)), kom = n / siatka, kosze: number[][] = Array.from({ length: siatka * siatka }, () => []);
  pts.forEach(([x, y], i) => kosze[Math.floor(y / kom) * siatka + Math.floor(x / kom)].push(i));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x === 0 && (y & 3) === 3) yield;
    let d1 = 1e9, d2 = 1e9; const kx = Math.floor(x / kom), ky = Math.floor(y / kom);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const cx = (kx + a + siatka) % siatka, cy = (ky + b + siatka) % siatka;
      for (const i of kosze[cy * siatka + cx]) { let dx = Math.abs(pts[i][0] - x), dy = Math.abs(pts[i][1] - y); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    }
    const bruzda = Math.sqrt(d2) - Math.sqrt(d1); H[y * n + x] = -0.11 * Math.exp(-bruzda * bruzda / 6);
  }
  // pory: małe dołki (Gauss), gęsto, losowa głębokość i promień
  const pory = Math.round(n * n / 170);
  for (let k = 0; k < pory; k++) {
    if ((k & 511) === 511) yield;
    const px = r() * n, py = r() * n, rad = 0.9 + r() * 1.1, gl = 0.35 + r() * 0.35, R = Math.ceil(rad * 2.5);
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d2 = a * a + b * b; if (d2 > R * R) continue; const i = wrap(Math.round(py) + b) * n + wrap(Math.round(px) + a); H[i] -= gl * Math.exp(-d2 / (rad * rad)); }
  }
  // drobny szum naskórka (2 oktawy wartości, zawijany)
  for (const [skala, amp] of [[16, 0.18], [4, 0.08]] as const) {
    const g = n / skala, w = new Float32Array(g * g).map(() => r() * 2 - 1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (x === 0 && (y & 7) === 7) yield;
      const fx = x / skala, fy = y / skala, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, s = (t: number) => t * t * (3 - 2 * t);
      const v = (i: number, j: number) => w[((j % g) + g) % g * g + ((i % g) + g) % g];
      const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * s(tx), b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * s(tx);
      H[y * n + x] += amp * (a + (b - a) * s(ty));
    }
  }
  return H;
}

/** Mapy mikrostruktury skóry (współdzielone przez wszystkie postacie): normalne (tangent space) i szorstkość (kanał G). */
export function mapySkory(): { normalne: THREE.DataTexture; szorstkosc: THREE.DataTexture } {
  if (pamiec) return pamiec;
  return doKonca(mapySkoryKroki());
}
/** 2.1.23 (pomiar S2: ~1,9 s jednym zadaniem na słabym telefonie): rozgrzanie mapy skóry w kawałkach ≤ `budzetMs` (domyślnie 40 ms)
 *  w bezczynności — wynik bit w bit ten sam co mapySkory() (ten sam generator kroków). Wołane z ekranu zawodnika (pilkarzModel). */
export function rozgrzejMapySkory(budzetMs = 40, gotowe?: () => void): void {
  if (pamiec) { gotowe?.(); return; }
  const g = mapySkoryKroki();
  const ric = (globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  let krok = 0; // czas ostatniego kroku — następny krok zaczynamy tylko, gdy zmieści się w budżecie kawałka
  const dalej = () => { const t0 = Date.now(); for (;;) { if (pamiec) { gotowe?.(); return; } const k0 = Date.now(); const r = g.next(); krok = Date.now() - k0; if (r.done) { gotowe?.(); return; } if (Date.now() - t0 + krok >= budzetMs) break; }
    if (ric) ric(dalej, { timeout: 1000 }); else setTimeout(dalej, 0); };
  if (ric) ric(dalej, { timeout: 1000 }); else setTimeout(dalej, 0);
}
let genKrokow: ReturnType<typeof mapySkoryKroki> | null = null;
/** 2.1.25 (start sceny porcjami, S7/S4): ten sam generator kroków co rozgrzejMapySkory, ale synchronicznie w budżecie `budzetMs`
 *  (krok budowy sceny między await porcja()); true — mapy gotowe (wynik bit w bit jak mapySkory()). */
export function krokMapySkory(budzetMs = 180): boolean {
  if (pamiec) return true;
  genKrokow ??= mapySkoryKroki();
  const t0 = Date.now();
  do { if (genKrokow.next().done) { genKrokow = null; return true; } } while (Date.now() - t0 < budzetMs);
  return !!pamiec;
}
function* mapySkoryKroki(): Generator<void, { normalne: THREE.DataTexture; szorstkosc: THREE.DataTexture }, undefined> {
  /* „Słaby” (2.4.0): kafel o połowę mniejszy i powtórzony dwa razy gęściej — te same pory na skórze, a cztery razy mniej pamięci i liczenia przy starcie */ const n = profilAktywny().profil === "slaby" ? N / 2 : N, powt = (REPEAT_SKORY * N) / n, H = yield* poleWysokosciKroki(n, 20120), nor = new Uint8Array(new ArrayBuffer(n * n * 4)), sz = new Uint8Array(new ArrayBuffer(n * n * 4)), wrap = (i: number) => ((i % n) + n) % n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x === 0 && (y & 15) === 15) yield;
    const dx = H[y * n + wrap(x + 1)] - H[y * n + wrap(x - 1)], dy = H[wrap(y + 1) * n + x] - H[wrap(y - 1) * n + x];
    let nx = -dx * 1.6, ny = -dy * 1.6, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * n + x) * 4; nor[i] = Math.round((nx * 0.5 + 0.5) * 255); nor[i + 1] = Math.round((ny * 0.5 + 0.5) * 255); nor[i + 2] = Math.round((nz * 0.5 + 0.5) * 255); nor[i + 3] = 255;
    // szorstkość: w porach i bruzdach matowo (×1,15), na grzbietach naskórka gładziej (×0,9) — mnożnik szorstkości materiału
    const h = H[y * n + x], g = Math.max(0, Math.min(1, 0.78 - h * 0.25)); sz[i] = sz[i + 1] = sz[i + 2] = Math.round(g * 255); sz[i + 3] = 255;
  }
  const tex = (d: Uint8Array<ArrayBuffer>, kolor: boolean) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(powt, powt); t.name = "porySkory"; zglosObraz(t); /* bajty zostają tylko na karcie */
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = kolor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
  if (pamiec) return pamiec; // policzone w międzyczasie synchronicznie (pierwsza postać) — ten sam wynik, bez drugiej kopii
  pamiec = { normalne: tex(nor, false), szorstkosc: tex(sz, false) }; if (naSrednim()) { void skompresuj(pamiec.normalne); void skompresuj(pamiec.szorstkosc); } /* „Średni”: pory i szorstkość skóry 2,7 zamiast 10,7 MB na karcie przez cały mecz */
  return pamiec;
}

/** Nałożenie mikrostruktury na materiał skóry (pełny profil; profil słaby — bez map, Lambert). */
export function nalozMikrostruktureSkory(m: THREE.Material): void {
  const s = m as THREE.MeshStandardMaterial; if (!("roughness" in s)) return;
  const { normalne, szorstkosc } = mapySkory();
  s.normalMap = normalne; s.normalScale = new THREE.Vector2(SILA_POROW, SILA_POROW); s.roughnessMap = szorstkosc;
  s.roughness = Math.min(1, s.roughness / 0.78); // średni mnożnik mapy ≈ 0,78 — średnia szorstkość bez zmian (SZORSTKOSC_SKORY)
  s.needsUpdate = true;
  s.userData.skora4k = true;
}
