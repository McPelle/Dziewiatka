// Łatka 2.1.18 — MASKOTKA KLUBU W 3D: własny projekt gry (puchaty strój z dużą głową w barwach klubu; żadna prawdziwa maskotka).
// Zwierzę z tożsamości klubu (kreator klubu: Klub.tozsamosc.maskotka) albo z maskotki wprowadzonej w sklepie kibica
// (s.sklepKibica.maskotka) — kształt głowy (uszy, rogi, poroże, dziób, czułki, grzywa, kolce) i futro wg zwierzęcia,
// koszulka w barwach klubu z numerem. Ruch z charakteru osoby w stroju (rejestr stadionu — engine/ludzieMeczu: energia, humor):
// macha do trybun, tańczy, po golu gospodarzy skacze z rękami w górze i kręci się. Tylko za linią boiska (poza polem gry).
// 2.4.0 (MAS1): przeniesione z gałęzi 2.1.18; dobór zwierzęcia, barwy i ruch bez zmian, ciało nowe — jedna gładka bryła pluszu (pole odległości → siatka) na
// szkielecie zamiast osobnych kul, na niej koszulka i spodenki. Proporcje stroju (wielka głowa, rękawice, kapcie, ok. 2 m): MODEL.
import { krokTkaniny, nowyStanTkaniny, ruchTlumu, type StanTkaniny } from "./ruchTlumu";
import * as THREE from "three";

export type GlowaMaskotki = "okragle" | "spiczaste" | "rogi" | "poroze" | "dziob" | "czulki" | "grzywa" | "kly" | "kolce" | "ryba";
export interface ProjektMaskotki { zwierze: string; glowa: GlowaMaskotki; futro: string; brzuch: string; pysk: string; akcent: string; paski?: string }

/** Wygląd konkretnej maskotki: każdy klub ma inną (losowanie z ziarna), prawdziwe — z data/maskotkiKlubow. */
export interface Cechy {
  /** szerokość tułowia i brzucha */ tusza: number; /** długość nóg */ nogi: number; /** skala głowy x, y, z */ glowa: [number, number, number]; pyskSkala: number; nosSkala: number; nos: string;
  oko: "duze" | "male" | "guzik" | "senne"; /** 0 — bez brwi, 1 — cienkie, 2 — grube */ brwi: 0 | 1 | 2; usmiech: "zwykly" | "szeroki" | "bok" | "maly" | "zab"; kropki: boolean; ucho: "cale" | "nadgryzione";
  rece: "rekawice" | "lapy" | "skrzydla" | "pletwy"; buty: "lapy" | "korki" | "trampki" | "ptasie"; /** cholewka, podeszwa, wstawka */ butyKol: [string, string, string]; faktura: Faktura; spodenki: boolean; grzywa: "wieniec" | "pelna"; flaga: boolean;
}
export type Faktura = "krotkie" | "dlugie" | "piora" | "luski";
export function cechyMaskotki(p: ProjektMaskotki, ziarno: number, wzor?: Partial<Cechy>): Cechy {
  let a = (ziarno * 2654435761) >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, z = <T,>(...l: T[]): T => l[Math.floor(r() * l.length)], od = (x: number, y: number) => x + r() * (y - x);
  const ptak = p.glowa === "dziob", ryba = p.glowa === "ryba", smok = p.glowa === "kolce", ciezki = p.glowa === "rogi" || p.glowa === "kly" || (p.glowa === "okragle");
  const c: Cechy = { tusza: ciezki ? od(1, 1.2) : od(0.84, 1.08), nogi: od(0.82, 1.18), glowa: [od(0.9, 1.1), od(0.9, 1.1), od(0.94, 1.08)], pyskSkala: od(0.84, 1.18), nosSkala: od(0.8, 1.45), nos: z("#121212", "#121212", "#3a2114", "#5a2a2a"), oko: ryba ? "duze" : z("duze", "duze", "male", "guzik", "senne"), brwi: z<0 | 1 | 2>(0, 1, 1, 2), usmiech: z("zwykly", "szeroki", "bok", "maly", "zab"), kropki: p.glowa === "grzywa" || (p.glowa === "spiczaste" && r() < 0.5), ucho: "cale",
    rece: ptak ? "skrzydla" : ryba ? "pletwy" : z("rekawice", "lapy", "lapy"), buty: ptak ? "ptasie" : ryba ? "korki" : z("lapy", "lapy", "korki", "trampki"), butyKol: z<[string, string, string]>(["#16181c", "#e9e9e4", "#e9e9e4"], ["#f2f2ef", "#2b2f36", "#c8202f"], ["#d8261c", "#f2f2ef", "#f2f2ef"], ["#1d3f8f", "#f2f2ef", "#ffd400"]), faktura: ptak ? "piora" : ryba || smok ? "luski" : z("krotkie", "krotkie", "dlugie"), spodenki: ptak ? false : r() < 0.6, grzywa: z("wieniec", "pelna"), flaga: false };
  return { ...c, ...wzor };
}
/** Projekt maskotki z nazwy zwierzęcia (emoji i imię dozwolone: „🦊 Lis”, „Niedźwiadek Bolek”). */
export function projektMaskotki(nazwa: string, barwy: [string, string]): ProjektMaskotki {
  const n = nazwa.toLowerCase();
  const P = (glowa: GlowaMaskotki, futro: string, brzuch: string, pysk: string, akcent: string, paski?: string): ProjektMaskotki => ({ zwierze: nazwa, glowa, futro, brzuch, pysk, akcent, paski });
  if (/śledź|śledzik|ryb|sum\b|szczupak|foka/.test(n)) return P("ryba", "#5f86a6", "#dfe8ee", "#e4ecf0", "#3a5f80");
  if (/niedźw|miś|mis\b/.test(n)) return P("okragle", "#6b4428", "#c9a27a", "#d8b48c", "#2a1a10");
  if (/lis/.test(n)) return P("spiczaste", "#d8661e", "#f4efe6", "#f6f1e8", "#1f1712");
  if (/wilk|wilcz/.test(n)) return P("spiczaste", "#71767e", "#d9d7d2", "#e4e2dc", "#2b2e33");
  if (/ryś|kot/.test(n)) return P("spiczaste", "#b98a52", "#efe2cc", "#f3e8d6", "#3a2a1a");
  if (/lew/.test(n)) return P("grzywa", "#d1a04a", "#f1d9a6", "#f4e1b5", "#7a4a1c");
  if (/dzik|borsuk/.test(n)) return P("kly", /borsuk/.test(n) ? "#5b5b5f" : "#4a3a2c", "#bdb4a8", "#c69a8a", "#f2efe6");
  if (/byk|żubr|zubr|kozio|baca|owiecz/.test(n)) return P("rogi", /żubr|zubr/.test(n) ? "#4b3423" : /owiecz|baca/.test(n) ? "#efeae0" : "#7a5233", "#d8c4a6", "#cbb090", "#efe6d0");
  if (/jele|łoś|los\b/.test(n)) return P("poroze", "#8a5a34", "#e6d2b4", "#e9d7bc", "#d9c7a4");
  if (/orzeł|orzel|mewa|bocian|kogut|gryf/.test(n)) return P("dziob", /mewa|bocian/.test(n) ? "#f2f2ef" : /kogut/.test(n) ? "#b5321f" : "#5a3d24", "#f4f1ea", "#f4f1ea", /kogut/.test(n) ? "#d8261c" : "#f0a21a");
  if (/pszczo/.test(n)) return P("czulki", "#f2c21a", "#f6dc6a", "#f8e48a", "#1a1a1a", "#1a1a1a");
  if (/smok/.test(n)) return P("kolce", "#3c8a3a", "#cfe39a", "#b9d982", "#f2d24a");
  // inne (bóbr, jeżyk, kret, foka, sum, krasnal, syrenek, pierniczek, winogronek, kotwica, górnik…): puchaty stwór w barwie klubu
  return P("okragle", barwy[0], "#f4f1ea", "#f6f2ea", barwy[1]);
}

export interface Maskotka3D { g: THREE.Group; aktualizuj: (dt: number, radosc: boolean, smutek?: number) => void; projekt: ProjektMaskotki; trojkatow: number }

// ——— bryła z pola odległości ———
type V3 = [number, number, number];
const KOSCI: [string, number, V3][] = [["miednica", -1, [0, 0.86, 0]], ["tulow", 0, [0, 1.0, 0]], ["glowa", 1, [0, 1.44, 0]], ["ramieL", 1, [0.29, 1.32, 0]], ["ramieP", 1, [-0.29, 1.32, 0]], ["przedL", 3, [0.47, 1.1, 0.02]], ["przedP", 4, [-0.47, 1.1, 0.02]], ["udoL", 0, [0.16, 0.74, 0]], ["udoP", 0, [-0.16, 0.74, 0]], ["lydkaL", 7, [0.17, 0.42, 0]], ["lydkaP", 8, [-0.17, 0.42, 0]]];
const [MIED, TUL, GLO, RL, RP, PL, PP, UL, UP, LL, LP] = KOSCI.map((_, i) => i);
/** bryła podstawowa: elipsoida (środek, promienie, obrót x i z) albo stożek zaokrąglony (a → b, promienie) */
interface Bryla { k: number; e?: [V3, V3, number?, number?]; s?: [V3, V3, number, number]; /** wygładzenie z sąsiadami (m) */ w?: number }
const elips = (k: number, c: V3, r: V3, w = 0.05, ox = 0, oz = 0): Bryla => ({ k, e: [c, r, ox, oz], w }), stozek = (k: number, a: V3, b: V3, ra: number, rb: number, w = 0.05): Bryla => ({ k, s: [a, b, ra, rb], w });
/** ta sama bryła po obu stronach (x > 0 — lewa) */
const obie = (kl: number, kp: number, f: (z: 1 | -1, k: number) => Bryla): Bryla[] => [f(1, kl), f(-1, kp)];
function odl(b: Bryla, x: number, y: number, z: number): number {
  if (b.e) { const [c, r, ox = 0, oz = 0] = b.e; let px = x - c[0], py = y - c[1], pz = z - c[2]; if (oz) { const a = Math.cos(-oz), q = Math.sin(-oz), t = px * a - py * q; py = px * q + py * a; px = t; } if (ox) { const a = Math.cos(-ox), q = Math.sin(-ox), t = py * a - pz * q; pz = py * q + pz * a; py = t; }
    const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]), k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; }
  const [a, c, ra, rb] = b.s!, dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t;
}
/** gładka suma brył: odległość od wspólnej powierzchni (ujemna w środku) */
function suma(l: Bryla[], x: number, y: number, z: number): number { let d = 9; for (const b of l) { const q = odl(b, x, y, z), w = b.w ?? 0.05, t = Math.max(0, w - Math.abs(d - q)) / w; d = Math.min(d, q) - t * t * w * 0.25; } return d; }
/** Siatka gładkiej sumy brył (sieć powierzchniowa na kostkach `h`), normalne z pola, wagi kości z odległości. `tnij` — część poza płaszczyzną odpada (otwór koszulki, nogawki). */
function bryla(l: Bryla[], h: number, szkielet: boolean, tnij?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const pole = (x: number, y: number, z: number): number => { const d = suma(l, x, y, z); return tnij ? Math.max(d, tnij(x, y, z)) : d; };
  const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const b of l) for (const [c, r] of b.e ? [[b.e[0], Math.max(...b.e[1])]] as [V3, number][] : [[b.s![0], b.s![2]], [b.s![1], b.s![3]]] as [V3, number][]) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], c[i] - r - h * 2); mx[i] = Math.max(mx[i], c[i] + r + h * 2); }
  const N = [0, 1, 2].map((i) => Math.ceil((mx[i] - mn[i]) / h) + 1), id = (i: number, j: number, k: number) => i + N[0] * (j + N[1] * k), F = new Float32Array(N[0] * N[1] * N[2]), W = new Int32Array(F.length).fill(-1);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) { const f = (F[id(i, j, k)] = pole(mn[0] + i * h, mn[1] + j * h, mn[2] + k * h)), skok = Math.floor((Math.abs(f) - h * 1.8) * 0.55 / h); for (let q = 0; q < skok && i < N[0] - 1; q++) F[id(++i, j, k)] = f; } // daleko od powierzchni bez liczenia każdej kostki
  const poz: number[] = [], idx: number[] = [], R: [number, number, number][] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let n = 0, x = 0, y = 0, z = 0;
    for (let a = 0; a < 8; a++) { const ai = a & 1, aj = (a >> 1) & 1, ak = a >> 2, fa = F[id(i + ai, j + aj, k + ak)]; for (const [ri, rj, rk] of R) { if ((ri && ai) || (rj && aj) || (rk && ak)) continue; const fb = F[id(i + ai + ri, j + aj + rj, k + ak + rk)]; if (fa < 0 === fb < 0) continue; const t = fa / (fa - fb); x += ai + ri * t; y += aj + rj * t; z += ak + rk * t; n++; } }
    if (n) { W[id(i, j, k)] = poz.length / 3; poz.push(mn[0] + (i + x / n) * h, mn[1] + (j + y / n) * h, mn[2] + (k + z / n) * h); } }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const f0 = F[id(i, j, k)] < 0; for (let o = 0; o < 3; o++) { const [ri, rj, rk] = R[o]; if (f0 === F[id(i + ri, j + rj, k + rk)] < 0) continue; const u = R[(o + 1) % 3], v = R[(o + 2) % 3], q = (a: number, b: number) => W[id(i - u[0] * a - v[0] * b, j - u[1] * a - v[1] * b, k - u[2] * a - v[2] * b)], [a, b, c, d] = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]; if (f0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); } }
  const n = poz.length / 3, nor = new Float32Array(n * 3), e = h * 0.5, sI = new Uint16Array(n * 4), sW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [x, y, z] = [poz[i * 3], poz[i * 3 + 1], poz[i * 3 + 2]], gx = pole(x + e, y, z) - pole(x - e, y, z), gy = pole(x, y + e, z) - pole(x, y - e, z), gz = pole(x, y, z + e) - pole(x, y, z - e), d = Math.hypot(gx, gy, gz) || 1; nor.set([gx / d, gy / d, gz / d], i * 3);
    if (szkielet) { const w = new Float32Array(KOSCI.length); for (const b of l) w[b.k] = Math.max(w[b.k], Math.exp(-Math.max(0, odl(b, x, y, z)) * 52)); const o = [...w.keys()].sort((p, q) => w[q] - w[p]).slice(0, 4), su = o.reduce((p, q) => p + w[q], 0) || 1; o.forEach((q, c) => { sI[i * 4 + c] = q; sW[i * 4 + c] = w[q] / su; }); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); if (szkielet) { g.setAttribute("skinIndex", new THREE.BufferAttribute(sI, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sW, 4)); } g.setIndex(idx); return g;
}

/** Okrycie: krótki albo długi włos, pióra w rzędach, łuski. */
function plusz(k: string, f: Faktura = "krotkie"): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: k, roughness: f === "luski" ? 0.55 : 0.96, metalness: 0 }), F = { krotkie: 0, dlugie: 1, piora: 2, luski: 3 }[f];
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPl;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPl = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPl;
float hPl(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float nPl(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hPl(i), hPl(i + vec3(1,0,0)), f.x), mix(hPl(i + vec3(0,1,0)), hPl(i + vec3(1,1,0)), f.x), f.y), mix(mix(hPl(i + vec3(0,0,1)), hPl(i + vec3(1,0,1)), f.x), mix(hPl(i + vec3(0,1,1)), hPl(i + vec3(1,1,1)), f.x), f.y), f.z); }
#if ${F} > 1
// rzędy piór albo łusek zachodzące jak dachówki: x — cień pod końcem rzędu powyżej, y — stosina pióra
vec2 rzedy(vec3 p) { float g = ${F === 2 ? "12.0" : "26.0"}, r = p.y * g, w = floor(r), kat = abs(p.x) > 0.34 && p.y < 1.4 ? p.z * g * 0.9 : atan(p.x, p.z) * ${F === 2 ? "2.9" : "6.2"}; vec2 u = vec2(fract(kat + mod(w, 2.0) * 0.5) - 0.5, fract(r)); float d = ${F === 2 ? "u.y - 1.5 * (0.5 - sqrt(max(0.0, 0.25 - u.x * u.x)))" : "u.y - 1.1 * (0.5 - sqrt(max(0.0, 0.25 - u.x * u.x)))"}; return vec2(smoothstep(0.0, 0.32, d) * 0.7 + 0.3 * step(0.0, d), ${F === 2 ? "1.0 - smoothstep(0.02, 0.05, abs(u.x))" : "0.0"}); }
#endif`)
      .replace("#include <color_fragment>", F > 1 ? "#include <color_fragment>\nvec2 rz = rzedy(vPl); float bl0 = clamp(1.0 - length(fwidth(vPl)) * 26.0, 0.0, 1.0); diffuseColor.rgb *= mix(0.92, 0.58 + 0.46 * rz.x + 0.1 * rz.y + 0.08 * nPl(vPl * 40.0), bl0);"
        : `#include <color_fragment>\nfloat wl = nPl(vPl * ${F ? "vec3(90.0, 26.0, 90.0)" : "vec3(150.0, 70.0, 150.0)"}), kep = nPl(vPl * ${F ? "13.0" : "22.0"}); diffuseColor.rgb *= ${F ? "0.66 + 0.42 * wl + 0.22 * kep" : "0.80 + 0.26 * wl + 0.12 * kep"};`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{ float bl = clamp(1.0 - length(fwidth(vPl)) * 90.0, 0.0, 1.0); normal = normalize(normal + bl * ${["0.32", "0.62", "0.2", "0.05"][F]} * (vec3(nPl(vPl * 130.0), nPl(vPl * 130.0 + 7.3), nPl(vPl * 130.0 + 13.1)) - 0.5)); }`)
      .replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * ${F === 1 ? "0.34" : F === 3 ? "0.1" : "0.22"} * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), ${F === 1 ? "2.2" : "3.0"});\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `pluszMaskotki${F}`; return m;
}

/** Koszulka meczowa na maskotce: rysunek kompletu (przód | tył obok siebie, wzorStroju.malujProjekt) rzutowany z przodu i z tyłu, przeskalowany na większy tułów. */
export interface KoszulkaMaskotki { /** górna połowa płótna projektu: przód po lewej, tył po prawej */ tekstura: THREE.Texture }
const RZUT_M = { x: 0.355, y0: 0.955, y1: 1.62, x0: -0.37, yg: 1.68, s: 0.74 }; // obszar koszulki na płótnie projektu (metry kompletu)
function tkaninaKoszulki(kolor: string, k: KoszulkaMaskotki | undefined, szer: number, dol: number, gora: number, tk: StanTkaniny): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: k ? "#ffffff" : kolor, roughness: 0.78, side: THREE.DoubleSide }); if (!k) { ruchTlumu(m, "maskotka", tk); return m; }
  m.onBeforeCompile = (s) => { s.uniforms.tKm = { value: k.tekstura }; s.uniforms.uKm = { value: new THREE.Vector4(RZUT_M.x / szer, dol, gora, 0) }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vKm; varying float vKz;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKm = position; vKz = normal.z;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vKm; varying float vKz; uniform sampler2D tKm; uniform vec4 uKm;").replace("#include <color_fragment>", `#include <color_fragment>
{ float tyl = vKz < 0.0 ? 1.0 : 0.0, x = clamp(vKm.x * uKm.x, ${(-RZUT_M.x).toFixed(3)}, ${RZUT_M.x.toFixed(3)}), y = mix(${RZUT_M.y0.toFixed(3)}, ${RZUT_M.y1.toFixed(3)}, clamp((vKm.y - uKm.y) / (uKm.z - uKm.y), 0.0, 1.0)); vec2 uv = vec2(((tyl > 0.5 ? -x : x) - (${RZUT_M.x0.toFixed(3)})) / ${RZUT_M.s} * 0.5 + tyl * 0.5, 1.0 - (${RZUT_M.yg} - y) / ${RZUT_M.s}); diffuseColor.rgb *= textureGrad(tKm, uv, dFdx(vKm.xy) * 0.7, dFdy(vKm.xy) * 0.7).rgb; }`); };
  m.customProgramCacheKey = () => "koszulkaMaskotki"; ruchTlumu(m, "maskotka", tk); return m;
}

/**
 * Buduje maskotkę (ok. 2,1 m z głową). `energia`, `humor` (1–20) z charakteru osoby w stroju: tempo i rozmach ruchów. `ultra` — gęstsza siatka.
 * `cechy` — wygląd prawdziwej maskotki; reszta z ziarna klubu. `koszulka` — rysunek aktualnego kompletu z herbem i dużym numerem na plecach.
 */
export interface OpcjeMaskotki { energia?: number; humor?: number; ultra?: boolean; ziarno?: number; cechy?: Partial<Cechy>; kolory?: { futro?: string; pysk?: string; brzuch?: string; akcent?: string }; koszulka?: KoszulkaMaskotki; spodenki?: string }
export function zbudujMaskotke(nazwa: string, barwy: [string, string], o: OpcjeMaskotki = {}): Maskotka3D {
  const pr = { ...projektMaskotki(nazwa, barwy), ...Object.fromEntries(Object.entries(o.kolory ?? {}).filter(([, v]) => v)) } as ProjektMaskotki, c = cechyMaskotki(pr, o.ziarno ?? 1, o.cechy), h = o.ultra ? 0.036 : 0.052, g = new THREE.Group(); g.name = "maskotka"; g.userData.cechy = c;
  const orzel = pr.glowa === "dziob" && /orzeł|orzel/i.test(pr.zwierze), G = pr.glowa, ptak = G === "dziob", ryba = G === "ryba";
  // —— proporcje: nogi dłuższe albo krótsze, tułów szerszy albo węższy, głowa przeskalowana wokół szyi ——
  const PAS = 0.74, dy = PAS * (c.nogi - 1), bark = (c.tusza - 1) * 0.3, Y = (y: number) => (y < PAS ? y * c.nogi : y + dy), RECE = new Set([RL, RP, PL, PP]);
  const pkt = (k: number, p: V3): V3 => k === GLO ? [p[0] * c.glowa[0], 1.44 + (p[1] - 1.44) * c.glowa[1] + dy, p[2] * c.glowa[2]] : k === TUL || k === MIED ? [p[0] * c.tusza, Y(p[1]), p[2] * c.tusza] : RECE.has(k) ? [p[0] + Math.sign(p[0]) * bark, Y(p[1]), p[2]] : [p[0] * (0.6 + 0.4 * c.tusza), Y(p[1]), p[2]];
  const skR = (k: number): V3 => (k === GLO ? c.glowa : k === TUL || k === MIED ? [c.tusza, 1, c.tusza] : [1, 1, 1]), sr = (k: number) => { const q = skR(k); return (q[0] + q[1] + q[2]) / 3; };
  const M = (l: Bryla[]): Bryla[] => l.map((b) => b.e ? { ...b, e: [pkt(b.k, b.e[0]), b.e[1].map((v, i) => v * skR(b.k)[i]) as V3, b.e[2], b.e[3]] } : { ...b, s: [pkt(b.k, b.s![0]), pkt(b.k, b.s![1]), b.s![2] * sr(b.k), b.s![3] * sr(b.k)] });
  const K0 = KOSCI.map(([, , p], i) => (i === GLO ? [0, 1.44 + dy, 0] : pkt(i, p)) as V3), kosci = KOSCI.map(([n, r], i) => { const b = new THREE.Bone(), p = K0[i], q = r >= 0 ? K0[r] : [0, 0, 0]; b.name = n; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return b; });
  KOSCI.forEach(([, r], i) => { if (r >= 0) kosci[r].add(kosci[i]); }); g.add(kosci[0]); g.updateMatrixWorld(true); const szk = new THREE.Skeleton(kosci); let trojkatow = 0;
  const skora = (ge: THREE.BufferGeometry, m: THREE.Material): void => { const k = new THREE.SkinnedMesh(ge, m); k.bind(szk, new THREE.Matrix4()); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; g.add(k); trojkatow += ge.index!.count / 3; };
  // części głowy i dodatki sztywne: bryła przypięta do kości, współrzędne jak w całej postaci
  const sztywne = (l: Bryla[], m: THREE.Material, h2 = h * 0.7, tnij?: (x: number, y: number, z: number) => number): void => { const ko = l[0].k, ge = bryla(M(l), h2, false, tnij), p = K0[ko]; ge.translate(-p[0], -p[1], -p[2]); const k = new THREE.Mesh(ge, m); k.castShadow = true; kosci[ko].add(k); trojkatow += ge.index!.count / 3; };
  const gladki = (k: string, r = 0.55) => new THREE.MeshStandardMaterial({ color: k, roughness: r }), mF = plusz(pr.futro, c.faktura), mB = plusz(pr.brzuch, ptak || ryba ? c.faktura : "krotkie"), mP = plusz(pr.pysk), mA = plusz(pr.akcent, c.faktura === "dlugie" || G === "grzywa" ? "dlugie" : "krotkie"), rog = gladki(/kogut/i.test(pr.zwierze) ? "#f0a21a" : pr.akcent), czarny = gladki("#121212", 0.18), bialko = gladki("#fbfbf8", 0.22), mNos = gladki(c.nos, 0.25), szpony = gladki("#e39a1c", 0.6);

  // —— futro: tułów, nogi, ręce ——
  const cialo = [elips(TUL, [0, 1.06, 0.02], [0.33, 0.4, 0.28], 0.08), elips(MIED, [0, 0.8, 0], [0.29, 0.22, 0.25], 0.1), ...obie(RL, RP, (z, k) => stozek(k, [z * 0.27, 1.33, 0], [z * 0.46, 1.11, 0.02], 0.115, 0.095, 0.07))];
  if (c.spodenki === false && !ptak) cialo.push(elips(MIED, [0, 0.83, 0.03], [0.31, 0.24, 0.27], 0.1)); // brzuch wystaje spod koszulki
  if (ptak) cialo.push(...obie(UL, UP, (z, k) => stozek(k, [z * 0.14, 0.72, 0], [z * 0.15, 0.5, 0.01], 0.155, 0.085, 0.07)));
  else cialo.push(...obie(UL, UP, (z, k) => stozek(k, [z * 0.15, 0.72, 0], [z * 0.17, 0.44, 0], 0.145, 0.12, 0.06)), ...obie(LL, LP, (z, k) => stozek(k, [z * 0.17, 0.42, 0], [z * 0.18, 0.16, 0.01], 0.118, 0.12, 0.05)));
  if (c.buty === "lapy" && !ptak) cialo.push(...obie(LL, LP, (z, k) => elips(k, [z * 0.19, 0.095, 0.1], [0.145, 0.095, 0.22], 0.06)), ...[-0.075, 0, 0.075].flatMap((dx) => obie(LL, LP, (z, k) => elips(k, [z * 0.19 + dx, 0.085, 0.29 - Math.abs(dx) * 0.35], [0.05, 0.062, 0.062], 0.025))));
  if (c.rece !== "skrzydla") cialo.push(...obie(PL, PP, (z, k) => stozek(k, [z * 0.47, 1.1, 0.02], [z * 0.54, 0.87, 0.05], 0.092, 0.088, 0.04)));
  else cialo.push(...obie(PL, PP, (z, k) => stozek(k, [z * 0.47, 1.1, 0.02], [z * 0.56, 0.86, 0.04], 0.092, 0.05, 0.05)));
  if (c.rece === "lapy") cialo.push(...obie(PL, PP, (z, k) => elips(k, [z * 0.555, 0.765, 0.06], [0.1, 0.12, 0.112], 0.05)), ...[-0.055, 0, 0.055].flatMap((d) => obie(PL, PP, (z, k) => elips(k, [z * 0.565, 0.665, 0.065 + d], [0.05, 0.05, 0.036], 0.02))));
  // ogon wg zwierzęcia
  if (G === "spiczaste") cialo.push(stozek(MIED, [0, 0.8, -0.22], [0, 0.98, -0.58], 0.07, 0.12, 0.06)); else if (G === "kolce") cialo.push(stozek(MIED, [0, 0.78, -0.2], [0, 0.42, -0.5], 0.14, 0.085, 0.08), stozek(MIED, [0, 0.42, -0.5], [0, 0.3, -0.82], 0.085, 0.03, 0.06)); else if (G === "grzywa" || G === "rogi") cialo.push(stozek(MIED, [0, 0.82, -0.24], [0.03, 0.66, -0.44], 0.035, 0.03, 0.04), stozek(MIED, [0.03, 0.66, -0.44], [0.05, 0.42, -0.46], 0.03, 0.028, 0.03)); else if (!ptak && !ryba && G !== "czulki") cialo.push(stozek(MIED, [0, 0.8, -0.22], [0, 0.86, -0.34], 0.07, 0.09, 0.06));
  skora(bryla(M(cialo), h, true), mF);
  if (G === "spiczaste") sztywne([elips(MIED, [0, 1.03, -0.65], [0.105, 0.12, 0.13], 0.04)], mB); if (G === "grzywa" || G === "rogi") sztywne([elips(MIED, [0.055, 0.36, -0.465], [0.05, 0.09, 0.05], 0.02)], mA, 0.02);
  if (ptak) for (const x of [-0.12, -0.06, 0, 0.06, 0.12]) sztywne([elips(MIED, [x * 1.1, 0.7 - Math.abs(x) * 0.25, -0.36], [0.045, 0.2, 0.014], 0.01, 0.75, x * 1.9)], x === 0 || Math.abs(x) > 0.1 ? mF : mB, 0.016); // sterówki
  if (ryba) { sztywne([1, -1].map((z) => elips(MIED, [0, 0.72 + z * 0.13, -0.42], [0.022, 0.075, 0.19], 0.05, z * -0.75)), mF, 0.018); }

  // —— ręce: rękawice, skrzydła z lotkami, płetwy ——
  if (c.rece === "rekawice") skora(bryla(M(obie(PL, PP, (z, k) => elips(k, [z * 0.55, 0.77, 0.06], [0.085, 0.115, 0.1], 0.04)).concat(([[-0.06, 0], [0, 0.012], [0.06, 0]] as const).flatMap(([d, dx]) => obie(PL, PP, (z, k) => stozek(k, [z * (0.555 + dx), 0.71, 0.06 + d], [z * (0.56 + dx), 0.63, 0.075 + d * 1.15], 0.04, 0.036, 0.022))), obie(PL, PP, (z, k) => stozek(k, [z * 0.52, 0.79, 0.12], [z * 0.49, 0.72, 0.18], 0.042, 0.036, 0.03)))), h * 0.62, true), plusz("#f4f3ee"));
  if (c.rece === "skrzydla") { // dwa rzędy: pokrywy na ramieniu i długie lotki od łokcia do końca skrzydła, zachodzące na siebie
    const L: Bryla[] = [], Q: Bryla[] = []; for (let i = 0; i < 7; i++) { const t = i / 6, dl = 0.17 + 0.12 * Math.sin(0.4 + t * 1.9), zf = -0.06 - 0.24 * (1 - t); L.push(...obie(PL, PP, (z, k) => elips(k, [z * (0.485 + t * 0.085 + (i % 2) * 0.012), 1.04 - t * 0.2 - dl * 0.72, zf + 0.035], [0.02, dl, 0.068], 0.006, 0.7 * (1 - t) + 0.1, z * 0.12))); }
    for (let i = 0; i < 5; i++) { const t = i / 4; Q.push(...obie(PL, PP, (z, k) => elips(k, [z * (0.5 + t * 0.07), 1.03 - t * 0.17 - 0.06, -0.03 - 0.08 * (1 - t) + 0.04], [0.034, 0.13, 0.07], 0.015, 0.55 * (1 - t), z * 0.12))); }
    skora(bryla(M(L), h * 0.5, true), mF); skora(bryla(M(Q), h * 0.6, true), plusz(`#${new THREE.Color(pr.futro).lerp(new THREE.Color("#ffffff"), 0.16).getHexString()}`, "piora")); }
  if (c.rece === "pletwy") skora(bryla(M([-0.05, 0, 0.05].flatMap((d, i) => obie(PL, PP, (z, k) => elips(k, [z * 0.565, 0.75 - (i === 1 ? 0.02 : 0), 0.05 + d * 1.5], [0.026, 0.15, 0.055], 0.03, d * -5)))), h * 0.6, true), mA);

  // —— stopy: łapy (wyżej), ptasie szpony, korki, trampki ——
  if (c.buty === "ptasie") { skora(bryla(M([...obie(LL, LP, (z, k) => stozek(k, [z * 0.15, 0.5, 0.01], [z * 0.165, 0.07, 0.02], 0.05, 0.045, 0.02)), ...([[-0.1, 0.24], [0, 0.29], [0.1, 0.24], [0, -0.13]] as const).flatMap(([dx, dz]) => obie(LL, LP, (z, k) => stozek(k, [z * 0.165, 0.055, 0.03], [z * 0.165 + dx, 0.04, 0.02 + dz], 0.05, 0.036, 0.03)))]), h * 0.6, true), szpony);
    skora(bryla(M(([[-0.1, 0.24], [0, 0.29], [0.1, 0.24]] as const).flatMap(([dx, dz]) => obie(LL, LP, (z, k) => stozek(k, [z * 0.165 + dx * 1.06, 0.042, 0.03 + dz], [z * 0.165 + dx * 1.3, 0.02, 0.09 + dz], 0.026, 0.006, 0.004)))), h * 0.42, true), gladki("#2b2622", 0.4)); }
  if (c.buty === "korki" || c.buty === "trampki") { const [k1, k2, k3] = c.butyKol, but = obie(LL, LP, (z, k) => elips(k, [z * 0.19, 0.11, 0.1], [0.132, 0.1, 0.235], 0.06)).concat(obie(LL, LP, (z, k) => stozek(k, [z * 0.183, 0.15, 0], [z * 0.183, c.buty === "trampki" ? 0.24 : 0.19, -0.005], 0.13, 0.136, 0.05)));
    skora(bryla(M(but), h * 0.8, true, (_x, y) => 0.045 * c.nogi - y), gladki(k1, c.buty === "korki" ? 0.35 : 0.7)); skora(bryla(M(obie(LL, LP, (z, k) => elips(k, [z * 0.19, 0.045, 0.1], [0.142, 0.045, 0.248], 0.02))), h * 0.6, true), gladki(k2, 0.6));
    skora(bryla(M([0.06, 0.12, 0.18].flatMap((zz, i) => obie(LL, LP, (z, k) => stozek(k, [z * 0.19 - 0.05, 0.208 - i * 0.012, zz], [z * 0.19 + 0.05, 0.208 - i * 0.012, zz], 0.012, 0.012, 0.004))).concat(obie(LL, LP, (z, k) => stozek(k, [z * 0.318, 0.12, 0.02], [z * 0.312, 0.13, 0.15], 0.016, 0.016, 0.004)))), h * 0.34, true), gladki(k3, 0.6)); }

  // —— koszulka (krój i rysunek kompletu) i spodenki: ta sama bryła o 1,5–3 cm grubsza, z otworami na szyję, ręce i nogi ——
  const tkM = nowyStanTkaniny(); const dolK = c.spodenki ? 0.8 : 0.84;
  skora(bryla(M([elips(TUL, [0, 1.07, 0.02], [0.352, 0.4, 0.302], 0.08), elips(MIED, [0, 0.86, 0], [0.325, 0.2, 0.282], 0.12), ...(c.spodenki ? [] : [elips(MIED, [0, 0.84, 0.03], [0.336, 0.25, 0.298], 0.1)]), ...obie(RL, RP, (z, k) => stozek(k, [z * 0.27, 1.33, 0], [z * 0.46, 1.11, 0.02], 0.137, 0.127, 0.07))]), h, true,
    (x, y, z) => Math.max(dolK + dy - y, y - dy - 1.415 - z * 0.1, Math.min((Math.abs(x) - bark - 0.27) * 0.654 + (1.33 + dy - y) * 0.757 - 0.18, Math.abs(x) - 0.372 * Math.max(1, c.tusza)) /* koniec rękawa w poprzek ręki */)), tkaninaKoszulki(barwy[0], o.koszulka, 0.47 + bark, dolK + dy, 1.43 + dy, tkM));
  if (c.spodenki) skora(bryla(M([elips(MIED, [0, 0.79, 0], [0.315, 0.2, 0.272], 0.1), ...obie(UL, UP, (z, k) => stozek(k, [z * 0.15, 0.72, 0], [z * 0.175, 0.46, 0], 0.172, 0.168, 0.05))]), h, true, (_x, y) => Math.max(0.5 * c.nogi - y, y - 0.86 - dy)), Object.assign(gladki(o.spodenki ?? barwy[1], 0.78), { side: THREE.DoubleSide }));
  sztywne([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, q = (x: number): V3 => [Math.sin(x) * 0.186, 1.41 + Math.cos(x) * 0.014, 0.02 + Math.cos(x) * 0.158]; return stozek(TUL, q(a), q(b), 0.02, 0.02, 0.004); }), gladki(barwy[1], 0.78), 0.017);

  // —— głowa: czaszka, policzki, uszy ——
  const gl: Bryla[] = ryba ? [elips(GLO, [0, 1.74, 0], [0.25, 0.33, 0.33], 0.08), elips(GLO, [0, 1.66, 0.16], [0.19, 0.22, 0.27], 0.12), stozek(GLO, [0, 1.36, 0], [0, 1.5, 0], 0.2, 0.22, 0.06)]
    : [elips(GLO, [0, 1.74, 0.01], [0.345, 0.325, 0.31], 0.08), elips(GLO, [0, 1.62, 0.05], ptak ? [0.29, 0.19, 0.24] : [0.335, 0.215, 0.27], 0.12), stozek(GLO, [0, 1.36, 0], [0, 1.5, 0], 0.2, 0.22, 0.06)];
  if (G === "okragle" || G === "grzywa") gl.push(...obie(GLO, GLO, (z, k) => elips(k, [z * 0.27, 2.0, -0.02], [0.105, 0.11, 0.06], 0.05)));
  if (G === "spiczaste") gl.push(...obie(GLO, GLO, (z, k) => stozek(k, [z * 0.2, 1.97, -0.02], [z * 0.275, 2.25, -0.03], 0.105, 0.022, 0.06)));
  if (G === "kly") gl.push(...obie(GLO, GLO, (z, k) => stozek(k, [z * 0.23, 1.98, -0.03], [z * 0.29, 2.13, -0.03], 0.07, 0.025, 0.05)));
  if (G === "rogi" || G === "poroze") gl.push(...obie(GLO, GLO, (z, k) => elips(k, [z * 0.39, 1.84, -0.03], [0.13, 0.055, 0.05], 0.05, 0, z * -0.35)));
  if (ptak && !/kogut/i.test(pr.zwierze)) gl.push(...[-0.05, 0, 0.05].map((x, i) => stozek(GLO, [x, 2.02, -0.04], [x * 1.8, 2.12 + (i === 1 ? 0.03 : 0), -0.16], 0.04, 0.012, 0.04))); // czub piór
  const mG = orzel ? mB : mF; sztywne(gl, mG, h, c.ucho === "nadgryzione" ? (() => { const p = pkt(GLO, [0.375, 1.99, -0.02]), q = pkt(GLO, [0.352, 2.07, -0.02]); return (x: number, y: number, z: number) => Math.max(0.045 - Math.hypot(x - p[0], y - p[1], (z - p[2]) * 0.3), 0.038 - Math.hypot(x - q[0], y - q[1], (z - q[2]) * 0.3)); })() : undefined);
  const dlugi = G === "spiczaste" || G === "kly" || G === "rogi" || G === "poroze" || G === "kolce", ps = c.pyskSkala, dz = 0.26 + ((dlugi ? 0.44 : 0.36) - 0.26) * ps, dgl = (dlugi ? 0.21 : 0.13) * ps;
  const pysk: Bryla[] = [elips(GLO, [0, 1.6, 0.26], [0.17 * ps, 0.12 * ps, dgl], 0.05), ...obie(GLO, GLO, (z, k) => elips(k, [z * 0.075 * ps, 1.585, 0.27], [0.12 * ps, 0.1 * ps, dgl * 0.86], 0.05)), elips(GLO, [0, 1.515, 0.24], [0.11 * ps, 0.07 * ps, dgl * 0.8], 0.05)];
  /** punkt na powierzchni pyska (układ sprzed skalowania głowy) */ const naP = (x: number, y: number): V3 => { let z = 0.66; while (z > 0.2 && suma(pysk, x, y, z) > 0.002) z -= 0.004; return [x, y, z]; };
  if (ptak) { const dl = 0.9 + (ps - 0.84) * 0.8; sztywne([stozek(GLO, [0, 1.66, 0.22], [0, 1.61, 0.22 + 0.28 * dl], 0.1, 0.035, 0.04), stozek(GLO, [0, 1.61, 0.2 + 0.28 * dl], [0, 1.535, 0.225 + 0.28 * dl], 0.034, 0.01, 0.04)], rog, 0.018); sztywne([stozek(GLO, [0, 1.555, 0.22], [0, 1.53, 0.2 + 0.2 * dl], 0.075, 0.025, 0.04)], rog, 0.018); sztywne(obie(GLO, GLO, (z, k) => elips(k, [z * 0.04, 1.69, 0.31], [0.012, 0.01, 0.02], 0.004)), czarny, 0.008); }
  else if (ryba) { sztywne([elips(GLO, [0, 1.6, 0.405], [0.1, 0.034, 0.05], 0.03), elips(GLO, [0, 1.53, 0.385], [0.088, 0.032, 0.048], 0.03)], gladki("#d98a7a", 0.5), 0.016); sztywne([elips(GLO, [0, 1.565, 0.4], [0.07, 0.018, 0.035], 0.01)], czarny, 0.012); sztywne([elips(GLO, [0, 1.52, 0.12], [0.185, 0.14, 0.26], 0.05)], mB, 0.026); sztywne([elips(GLO, [0, 2.08, -0.06], [0.02, 0.13, 0.17], 0.02, -0.25)], mA, 0.018);
    for (const z of [1, -1]) sztywne([-2, -1, 0, 1].map((i) => { const q = (a: number): V3 => [z * (0.232 - Math.abs(a) * 0.012), 1.66 + a * 0.055, -0.02 + Math.abs(a) * 0.014]; return stozek(GLO, q(i), q(i + 1), 0.011, 0.011, 0.004); }), mA, 0.011); }
  else {
    sztywne(pysk, mP); const nr = c.nosSkala; sztywne([elips(GLO, [0, 1.665 - (nr - 1) * 0.012, dz], [0.058 * nr, 0.042 * nr, 0.045 * Math.sqrt(nr)], 0.01)], mNos, 0.013);
    const szU = { zwykly: 3, szeroki: 4, bok: 3, maly: 1.6, zab: 3.4 }[c.usmiech], wys = { zwykly: 0.0052, szeroki: 0.0046, bok: 0.0052, maly: 0.004, zab: 0.0056 }[c.usmiech], us = (a: number): V3 => { const b = c.usmiech === "bok" ? a + 1.4 : a; return naP(b * 0.027 * ps, 1.538 + Math.abs(c.usmiech === "bok" ? Math.max(0, a + 1.6) * 0.95 : a) ** 1.8 * wys); }, lin: Bryla[] = []; for (let i = 0; i < 7; i++) lin.push(stozek(GLO, us(-szU + (i * 2 * szU) / 7), us(-szU + ((i + 1) * 2 * szU) / 7), 0.009, 0.009, 0.004)); if (c.usmiech !== "bok") lin.push(stozek(GLO, naP(0, 1.632), us(0), 0.006, 0.006, 0.004)); sztywne(lin, czarny, 0.0095);
    if (c.usmiech === "zab") { const a = naP(0.02, 1.527), b = naP(-0.02, 1.527); sztywne([elips(GLO, [a[0], a[1], a[2]], [0.017, 0.021, 0.009], 0.002), elips(GLO, [b[0], b[1], b[2]], [0.017, 0.021, 0.009], 0.002)], bialko, 0.009); }
    if (c.kropki) sztywne([[0.07, 1.6], [0.105, 1.585], [0.085, 1.562]].flatMap(([x, y]) => [1, -1].map((z) => elips(GLO, naP(z * x * ps, y), [0.008, 0.008, 0.008], 0.002))), czarny, 0.0065);
    if (ryba === false && G === "spiczaste" && c.kropki) sztywne([1, -1].flatMap((z) => [0.012, -0.012].map((d) => { const a = naP(z * 0.1 * ps, 1.59 + d); return stozek(GLO, a, [z * (0.26 * ps), 1.6 + d * 2.6, a[2] - 0.03], 0.0045, 0.003, 0.001); })), czarny, 0.0065); }

  // —— oczy, powieki, brwi ——
  const O = { duze: [0.078, 0.098, 0.04, 0.054], male: [0.056, 0.064, 0.027, 0.034], guzik: [0, 0, 0.036, 0.04], senne: [0.076, 0.09, 0.037, 0.046] }[c.oko], ox = ryba ? 0.2 : 0.125, oz = ryba ? 0.18 : ptak ? 0.255 : 0.265, obr = ryba ? 1 : 0;
  for (const z of [1, -1] as const) { const cx = (d: number): V3 => (obr ? [z * (ox + d), 1.79, oz + d * 0.35] : [z * (ox - d * 0.28), 1.788, oz + d]);
    if (O[0]) sztywne([elips(GLO, cx(0), obr ? [0.05, O[1], O[0]] : [O[0], O[1], 0.055], 0.01, -0.12)], bialko, 0.016); const s0 = O[0] ? 0.047 : 0.035; sztywne([elips(GLO, cx(s0), obr ? [0.02, O[3], O[2]] : [O[2], O[3], 0.02], 0.01, -0.12)], czarny, 0.01); { const q = cx(s0 + 0.017); sztywne([elips(GLO, [q[0] - z * 0.01, q[1] + O[3] * 0.4, q[2]], [0.011, 0.013, 0.008], 0.004)], bialko, 0.005); }
    if (c.oko === "senne") sztywne([elips(GLO, [cx(0.004)[0], 1.83, cx(0.004)[2]], [O[0] * 1.07, 0.062, 0.058], 0.01, -0.12)], mG, 0.018);
    if (c.brwi && !ryba) { const gr = c.brwi === 2 ? 0.031 : 0.016, y = 1.788 + Math.max(0.07, O[1]) + gr + 0.012; sztywne([stozek(GLO, [z * 0.062, y + (c.brwi === 2 ? 0.004 : 0.01), 0.27], [z * (c.brwi === 2 ? 0.215 : 0.19), y + (c.brwi === 2 ? -0.012 : 0), 0.215], gr, gr * 0.75, 0.01)], /#1|#2|#0/.test(pr.futro.slice(0, 2)) ? mB : czarny, 0.012); } }
  // —— uszy, rogi, poroże, grzywa, kolce ——
  if (G === "okragle" || G === "grzywa") sztywne(obie(GLO, GLO, (z, k) => elips(k, [z * 0.27, 1.998, 0.035], [0.062, 0.066, 0.022], 0.02)), mB); if (G === "spiczaste") { sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.207, 1.99, 0.06], [z * 0.257, 2.16, 0.004], 0.052, 0.014, 0.02)), mB); sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.264, 2.2, -0.03], [z * 0.278, 2.262, -0.03], 0.043, 0.02, 0.01)), mA, 0.013); }
  if (G === "kly") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.115 * ps, 1.545, 0.36], [z * 0.135 * ps, 1.65, 0.4], 0.022, 0.006, 0.01)), gladki("#f6f2e4", 0.4), 0.01);
  if (G === "rogi") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.24, 1.98, 0], [z * 0.37, 2.06, 0.01], 0.05, 0.042, 0.03)).concat(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.37, 2.06, 0.01], [z * 0.4, 2.23, 0.04], 0.042, 0.01, 0.03))), rog, 0.016);
  if (/żubr|zubr/i.test(pr.zwierze)) sztywne([elips(GLO, [0, 2.03, 0.08], [0.17, 0.1, 0.15], 0.05), elips(GLO, [0, 1.42, 0.24], [0.09, 0.13, 0.07], 0.05)], plusz("#33221a", "dlugie"), 0.026);
  if (G === "poroze") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.16, 2.0, 0], [z * 0.34, 2.32, -0.02], 0.032, 0.02, 0.02)).concat(([[0.215, 2.1, 0.33, 2.14], [0.28, 2.215, 0.2, 2.34], [0.32, 2.285, 0.44, 2.32]] as const).flatMap(([a, b, e, d]) => obie(GLO, GLO, (z, k) => stozek(k, [z * a, b, 0], [z * e, d, 0.03], 0.023, 0.013, 0.02)))), rog, 0.013);
  if (G === "czulki") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.1, 2.02, 0.05], [z * 0.17, 2.24, 0.08], 0.013, 0.012, 0.01)).concat(obie(GLO, GLO, (z, k) => elips(k, [z * 0.175, 2.265, 0.085], [0.042, 0.042, 0.042], 0.01))), mA, 0.012);
  if (G === "grzywa") { const pelna = c.grzywa === "pelna", n = pelna ? 18 : 16; sztywne(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = i % 2 ? 0.025 : 0; return elips(GLO, [Math.sin(a) * (0.35 + q), 1.72 + Math.cos(a) * (0.33 + q), pelna ? -0.02 : -0.09], pelna ? [0.12, 0.12, 0.2] : [0.115, 0.115, 0.19], 0.03); }).concat(pelna ? [elips(GLO, [0, 1.76, -0.14], [0.39, 0.38, 0.26], 0.06), elips(GLO, [0, 2.07, 0.12], [0.16, 0.09, 0.12], 0.05), elips(GLO, [0.05, 2.17, 0.02], [0.05, 0.09, 0.05], 0.03)] : []), mA, h * 0.8); }
  if (G === "kolce") sztywne([0, 1, 2, 3, 4].map((i) => { const a = 0.35 - i * 0.42, y = 1.74 + Math.cos(a) * 0.31, z = Math.sin(a) * 0.3; return stozek(GLO, [0, y, z], [0, y + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12 - 0.03], 0.055, 0.012, 0.02); }), rog, 0.018);
  if (/kogut/i.test(pr.zwierze)) sztywne([0, 1, 2].map((i) => elips(GLO, [0, 2.07 + (i === 1 ? 0.035 : 0), 0.12 - i * 0.11], [0.03, 0.085, 0.07], 0.03)).concat([elips(GLO, [0, 1.47, 0.3], [0.035, 0.08, 0.035], 0.02)]), plusz("#e8483c"), 0.022);
  if (pr.paski) sztywne([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 9 - 0.5) * 2.6 + Math.PI, b = ((i + 1) / 9 - 0.5) * 2.6 + Math.PI, q = (x: number): V3 => [Math.sin(x) * 0.335, 1.86, Math.cos(x) * 0.295]; return stozek(GLO, q(a), q(b), 0.035, 0.035, 0.01); }), plusz(pr.paski));
  // flaga klubowa w prawej dłoni (Śledzik Arki macha flagą): drzewce i płótno w barwach
  if (c.flaga) { const f = new THREE.Group(), p = K0[PP], kij = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 10), gladki("#c9a46a", 0.6)), kol: number[] = []; let pl = new THREE.PlaneGeometry(0.95, 0.62, 14, 6); const A = pl.getAttribute("position"), b1 = new THREE.Color(barwy[0]), b2 = new THREE.Color(barwy[1]); for (let i = 0; i < A.count; i++) { const u = A.getX(i) / 0.95 + 0.5; A.setZ(i, Math.sin(u * 9) * 0.05 * u); } pl = pl.toNonIndexed() as THREE.PlaneGeometry; const D = pl.getAttribute("position"); for (let i = 0; i < D.count; i += 3) { const q = D.getY(i) + D.getY(i + 1) + D.getY(i + 2) > 0 ? b1 : b2; for (let t = 0; t < 3; t++) kol.push(q.r, q.g, q.b); } pl.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); pl.computeVertexNormals(); const pm = new THREE.Mesh(pl, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 })); pm.position.set(-0.48, 0.98, 0); kij.position.y = 0.55; f.add(kij, pm); f.position.set(-0.565 - bark - p[0], 0.74 + dy - p[1], 0.07 - p[2]); f.rotation.x = 1.35; f.name = "flagaMaskotki"; kosci[PP].add(f); f.traverse((q) => { q.castShadow = true; }); }

  const E = (o.energia ?? 10) / 20, H = (o.humor ?? 10) / 20, baza = kosci[MIED].position.y; let t = (o.ziarno ?? 0) % 7, radT = 0, obrot = 0;
  /** ręce: `r` — odwiedzenie barku w bok (0 — w dół, 2,4 — nad głowę), `z` — zgięcie łokcia */
  const reka = (l: boolean, r: number, z: number, wp = 0) => { const s = l ? 1 : -1; kosci[l ? RL : RP].rotation.set(wp, 0, s * (r - 0.12)); kosci[l ? PL : PP].rotation.set(-z * 0.5, 0, s * z * 0.6); };
  const noga = (l: boolean, x: number, k: number) => { kosci[l ? UL : UP].rotation.x = -x; kosci[l ? LL : LP].rotation.x = k; };
  let smT = 0, sluch = 0; const aktualizuj = (dt: number, radosc: boolean, smutek = 0) => { sluch = 0; smT += (smutek - smT) * Math.min(1, dt * 2.5);
    t += dt * (0.7 + E * 0.8); if (radosc) radT = 4; radT = Math.max(0, radT - dt); const gw = kosci[GLO].rotation, tw = kosci[TUL].rotation, m = kosci[MIED];
    if (radT > 0) { // gol gospodarzy: podskoki z rękami w górze i obrót; przed odbiciem ugięte kolana
      const f = Math.sin(t * 7), s = Math.max(0, f), u = Math.max(0, -f) * 0.35; m.position.y = baza + s * 0.3 * (0.6 + E * 0.6) - u * 0.12; obrot += dt * (2 + E * 3) * (H > 0.5 ? 1 : 0.4); reka(true, 2.35 + Math.sin(t * 9) * 0.2, 0.25); reka(false, 2.35 - Math.sin(t * 9) * 0.2, 0.25); gw.set(-0.12, 0, Math.sin(t * 7) * 0.12); tw.set(u * 0.4, 0, 0); noga(true, u, u * 1.9); noga(false, u, u * 1.9);
    } else { // macha do trybun, kołysze się; z humorem — tańczy
      obrot = Math.abs(obrot % (Math.PI * 2)) < 0.05 ? 0 : (obrot % (Math.PI * 2)) * Math.max(0, 1 - dt * 3); const tan = H > 0.55 && Math.sin(t * 0.35) > 0.6, mach = Math.max(0, Math.min(1, Math.sin(t * 0.9) * 2.2)), k = Math.sin(t * (tan ? 4 : 1.4));
      m.position.y = baza - (tan ? Math.abs(Math.sin(t * 4)) * 0.03 : 0); if (tan) { reka(true, 1.1 + Math.sin(t * 4) * 0.5, 0.9); reka(false, 1.1 - Math.sin(t * 4) * 0.5, 0.9); } else if (Math.floor(t / 5) % 4 === 1 && !c.flaga) { /* JL1: co kilka sekund inny ruch — podrywa trybunę oburącz */ const u = 0.5 + 0.5 * Math.sin(t * 3.2), w = Math.min(1, (t % 5) * 2, (5 - (t % 5)) * 2); reka(true, 0.22 + w * (0.9 + 1.1 * u), 0.3 + 0.5 * w); reka(false, 0.22 + w * (0.9 + 1.1 * u), 0.3 + 0.5 * w); }
      else if (Math.floor(t / 5) % 4 === 3) { /* łapa przy uchu: „nie słyszę was” */ const w = Math.min(1, (t % 5) * 2, (5 - (t % 5)) * 2); reka(true, 0.22 + w * 2.0, 0.25 + 0.12 * w); reka(false, 0.15, 0.3); sluch = w; }
      else { reka(true, 0.22 + mach * (1.75 + E * 0.4 + Math.sin(t * 6) * 0.1), 0.25 + mach * (0.55 + Math.sin(t * 6) * 0.45)); if (c.flaga) { kosci[RP].rotation.set(-1.25 + Math.sin(t * 2.6) * 0.1, 0, -0.25 + Math.sin(t * 2.6) * 0.42); kosci[PP].rotation.set(-0.35, 0, 0); } else reka(false, 0.24 + k * 0.03, 0.35); }
      tw.set(0, 0, k * (tan ? 0.1 : 0.03)); gw.set(0, Math.sin(t * 0.6) * 0.3 * (1 - sluch), -k * 0.04 - 0.22 * sluch); const n = tan ? Math.sin(t * 4) * 0.22 : 0; noga(true, Math.max(0, n), Math.max(0, n) * 1.6); noga(false, Math.max(0, -n), Math.max(0, -n) * 1.6); }
    if (smT > 0.02 && radT <= 0) { // strata i porażka: zwieszona głowa, opuszczone łapy, kręci głową z niedowierzaniem
      const w = smT; gw.set(0.42 * w, Math.sin(t * 2.2) * 0.28 * w, 0); tw.set(0.2 * w, 0, 0); m.position.y = baza - 0.02 * w; reka(true, 0.1, 0.2); if (!c.flaga) reka(false, 0.1, 0.2); noga(true, 0, 0); noga(false, 0, 0); }
    m.rotation.y = obrot; m.updateWorldMatrix(true, false); krokTkaniny(tkM, m.matrixWorld, dt, { wys: 0.1, rece: radT > 0 ? 1 : 0, czas: t }); /* UBR1g: koszulka maskotki zostaje w tyle za skokiem i obrotem */ };
  aktualizuj(0, false);
  return { g, aktualizuj, projekt: pr, trojkatow };
}
