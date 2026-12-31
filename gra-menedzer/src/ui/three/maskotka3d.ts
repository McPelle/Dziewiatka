// Łatka 2.1.18 — MASKOTKA KLUBU W 3D: własny projekt gry (puchaty strój z dużą głową w barwach klubu; żadna prawdziwa maskotka).
// Zwierzę z tożsamości klubu (kreator klubu: Klub.tozsamosc.maskotka) albo z maskotki wprowadzonej w sklepie kibica
// (s.sklepKibica.maskotka) — kształt głowy (uszy, rogi, poroże, dziób, czułki, grzywa, kolce) i futro wg zwierzęcia,
// koszulka w barwach klubu z numerem. Ruch z charakteru osoby w stroju (rejestr stadionu — engine/ludzieMeczu: energia, humor):
// macha do trybun, tańczy, po golu gospodarzy skacze z rękami w górze i kręci się. Tylko za linią boiska (poza polem gry).
// 2.4.0 (MAS1): przeniesione z gałęzi 2.1.18; dobór zwierzęcia, barwy i ruch bez zmian, ciało nowe — jedna gładka bryła pluszu (pole odległości → siatka) na
// szkielecie zamiast osobnych kul, na niej koszulka i spodenki. Proporcje stroju (wielka głowa, rękawice, kapcie, ok. 2 m): MODEL.
import * as THREE from "three";

export type GlowaMaskotki = "okragle" | "spiczaste" | "rogi" | "poroze" | "dziob" | "czulki" | "grzywa" | "kly" | "kolce";
export interface ProjektMaskotki { zwierze: string; glowa: GlowaMaskotki; futro: string; brzuch: string; pysk: string; akcent: string; paski?: string }

/** Projekt maskotki z nazwy zwierzęcia (emoji i imię dozwolone: „🦊 Lis”, „Niedźwiadek Bolek”). */
export function projektMaskotki(nazwa: string, barwy: [string, string]): ProjektMaskotki {
  const n = nazwa.toLowerCase();
  const P = (glowa: GlowaMaskotki, futro: string, brzuch: string, pysk: string, akcent: string, paski?: string): ProjektMaskotki => ({ zwierze: nazwa, glowa, futro, brzuch, pysk, akcent, paski });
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

export interface Maskotka3D { g: THREE.Group; aktualizuj: (dt: number, radosc: boolean) => void; projekt: ProjektMaskotki; trojkatow: number }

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

/** Plusz: krótki włos — drobne nierówności i jaśniejsza krawędź pod światło. */
function plusz(k: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: k, roughness: 0.96, metalness: 0 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPl;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPl = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPl;
float hPl(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float nPl(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hPl(i), hPl(i + vec3(1,0,0)), f.x), mix(hPl(i + vec3(0,1,0)), hPl(i + vec3(1,1,0)), f.x), f.y), mix(mix(hPl(i + vec3(0,0,1)), hPl(i + vec3(1,0,1)), f.x), mix(hPl(i + vec3(0,1,1)), hPl(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat wl = nPl(vPl * vec3(150.0, 70.0, 150.0)), kep = nPl(vPl * 22.0); diffuseColor.rgb *= 0.80 + 0.26 * wl + 0.12 * kep;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ float bl = clamp(1.0 - length(fwidth(vPl)) * 90.0, 0.0, 1.0); normal = normalize(normal + bl * 0.32 * (vec3(nPl(vPl * 130.0), nPl(vPl * 130.0 + 7.3), nPl(vPl * 130.0 + 13.1)) - 0.5)); }")
      .replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb * 0.22 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);\n#include <opaque_fragment>"); };
  m.customProgramCacheKey = () => "pluszMaskotki"; return m;
}
function tekstNumeru(nr: string, kolor: string): THREE.Texture | null {
  if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); if (!g) return null; g.clearRect(0, 0, 256, 256); g.fillStyle = kolor; g.font = `900 ${nr.length > 1 ? 190 : 220}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(nr, 128, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Nadruk: wycinek siatki koszulki z przodu albo z tyłu, 2 mm nad tkaniną — układa się na brzuchu i rusza z nim. */
function nadruk(z: THREE.BufferGeometry, tyl: boolean, y: number, b: number, a = 0): THREE.BufferGeometry {
  const P = z.getAttribute("position"), N = z.getAttribute("normal"), I = z.index!, p = new Float32Array(P.count * 3), uv = new Float32Array(P.count * 2), s = tyl ? -1 : 1, idx: number[] = []; for (let i = 0; i < P.count; i++) { p.set([P.getX(i) + N.getX(i) * 0.002, P.getY(i) + N.getY(i) * 0.002, P.getZ(i) + N.getZ(i) * 0.002], i * 3); uv.set([((P.getX(i) - a) * s) / b + 0.5, (P.getY(i) - y) / b + 0.5], i * 2); }
  const ok = (i: number) => N.getZ(i) * s > 0.1 && Math.abs(P.getX(i) - a) < b * 0.62 && Math.abs(P.getY(i) - y) < b * 0.62; for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (q.every(ok)) idx.push(...q); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", N); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("skinIndex", z.getAttribute("skinIndex")); g.setAttribute("skinWeight", z.getAttribute("skinWeight")); g.setIndex(idx); return g;
}

/**
 * Buduje maskotkę (ok. 2,1 m z głową). `energia`, `humor` (1–20) z charakteru osoby w stroju: tempo i rozmach ruchów. `ultra` — gęstsza siatka.
 */
export function zbudujMaskotke(nazwa: string, barwy: [string, string], o: { energia?: number; humor?: number; numer?: string; ultra?: boolean; ziarno?: number } = {}): Maskotka3D {
  const pr = projektMaskotki(nazwa, barwy), h = o.ultra ? 0.036 : 0.052, g = new THREE.Group(); g.name = "maskotka";
  const kosci = KOSCI.map(([n, r, p]) => { const b = new THREE.Bone(); b.name = n; const q = r >= 0 ? KOSCI[r][2] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return b; }); KOSCI.forEach(([, r], i) => { if (r >= 0) kosci[r].add(kosci[i]); }); g.add(kosci[0]); g.updateMatrixWorld(true); const szk = new THREE.Skeleton(kosci); let trojkatow = 0;
  const skora = (ge: THREE.BufferGeometry, m: THREE.Material): THREE.SkinnedMesh => { const k = new THREE.SkinnedMesh(ge, m); k.bind(szk, new THREE.Matrix4()); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; g.add(k); trojkatow += ge.index!.count / 3; return k; };
  // części głowy i dodatki sztywne: bryła przypięta do kości, współrzędne jak w całej postaci
  const sztywne = (l: Bryla[], m: THREE.Material, h2 = h * 0.7): void => { const ko = l[0].k, ge = bryla(l, h2, false), p = KOSCI[ko][2]; ge.translate(-p[0], -p[1], -p[2]); const k = new THREE.Mesh(ge, m); k.castShadow = true; kosci[ko].add(k); trojkatow += ge.index!.count / 3; };
  const mF = plusz(pr.futro), mB = plusz(pr.brzuch), mP = plusz(pr.pysk), mA = plusz(pr.akcent), rog = new THREE.MeshStandardMaterial({ color: /kogut/i.test(pr.zwierze) ? "#f0a21a" : pr.akcent, roughness: 0.55 }), czarny = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.18 }), bialko = new THREE.MeshStandardMaterial({ color: "#fbfbf8", roughness: 0.22 }), tkanina = (k: string) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.78 });
  const orzel = pr.glowa === "dziob" && /orzeł|orzel/i.test(pr.zwierze), G = pr.glowa;
  // —— futro: nogi z kapciami, tułów, ręce z rękawicami, głowa osobno (inny kolor u orła) ——
  const cialo = [elips(TUL, [0, 1.06, 0.02], [0.33, 0.4, 0.28], 0.08), elips(MIED, [0, 0.8, 0], [0.29, 0.22, 0.25], 0.1), ...obie(UL, UP, (z, k) => stozek(k, [z * 0.15, 0.72, 0], [z * 0.17, 0.44, 0], 0.145, 0.12, 0.06)), ...obie(LL, LP, (z, k) => stozek(k, [z * 0.17, 0.42, 0], [z * 0.18, 0.14, 0.01], 0.118, 0.125, 0.05)), ...obie(LL, LP, (z, k) => elips(k, [z * 0.19, 0.095, 0.1], [0.145, 0.1, 0.24], 0.07)),
    ...obie(RL, RP, (z, k) => stozek(k, [z * 0.27, 1.33, 0], [z * 0.46, 1.11, 0.02], 0.115, 0.095, 0.07)), ...obie(PL, PP, (z, k) => stozek(k, [z * 0.47, 1.1, 0.02], [z * 0.54, 0.87, 0.05], 0.092, 0.088, 0.04))];
  if (G !== "dziob" && G !== "czulki") cialo.push(stozek(MIED, [0, 0.8, -0.22], [0, G === "spiczaste" ? 0.98 : 0.86, G === "spiczaste" ? -0.58 : -0.34], 0.07, G === "spiczaste" ? 0.12 : 0.09, 0.06)); else if (G === "dziob") cialo.push(elips(MIED, [0, 0.84, -0.34], [0.16, 0.06, 0.2], 0.06, 0.5));
  skora(bryla(cialo, h, true), mF); if (G === "spiczaste") sztywne([elips(MIED, [0, 1.03, -0.65], [0.105, 0.12, 0.13], 0.04)], mB);
  // rękawice: cztery grube palce
  skora(bryla(obie(PL, PP, (z, k) => elips(k, [z * 0.55, 0.77, 0.06], [0.085, 0.115, 0.1], 0.04)).concat(([[-0.06, 0], [0, 0.012], [0.06, 0]] as const).flatMap(([dz, dx]) => obie(PL, PP, (z, k) => stozek(k, [z * (0.555 + dx), 0.71, 0.06 + dz], [z * (0.56 + dx), 0.63, 0.075 + dz * 1.15], 0.04, 0.036, 0.022))), obie(PL, PP, (z, k) => stozek(k, [z * 0.52, 0.79, 0.12], [z * 0.49, 0.72, 0.18], 0.042, 0.036, 0.03))), h * 0.62, true), orzel || G === "dziob" ? mF : plusz("#f4f3ee"));
  // —— koszulka i spodenki: ta sama bryła o 1,5–3 cm grubsza, z otworami na szyję, ręce i nogi ——
  const kosz = bryla([elips(TUL, [0, 1.07, 0.02], [0.352, 0.4, 0.302], 0.08), elips(MIED, [0, 0.86, 0], [0.325, 0.2, 0.282], 0.12), ...obie(RL, RP, (z, k) => stozek(k, [z * 0.27, 1.33, 0], [z * 0.46, 1.11, 0.02], 0.137, 0.127, 0.07))], h, true, (x, y, z) => Math.max(0.8 - y, y - 1.415 - z * 0.1, Math.min((Math.abs(x) - 0.27) * 0.654 + (1.33 - y) * 0.757 - 0.18, Math.abs(x) - 0.372) /* koniec rękawa w poprzek ręki */)); skora(kosz, Object.assign(tkanina(barwy[0]), { side: THREE.DoubleSide }));
  skora(bryla([elips(MIED, [0, 0.79, 0], [0.315, 0.2, 0.272], 0.1), ...obie(UL, UP, (z, k) => stozek(k, [z * 0.15, 0.72, 0], [z * 0.175, 0.46, 0], 0.172, 0.168, 0.05))], h, true, (_x, y) => Math.max(0.5 - y, y - 0.86)), Object.assign(tkanina(barwy[1]), { side: THREE.DoubleSide }));
  sztywne([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, q = (x: number): V3 => [Math.sin(x) * 0.186, 1.41 + Math.cos(x) * 0.014, 0.02 + Math.cos(x) * 0.158]; return stozek(TUL, q(a), q(b), 0.02, 0.02, 0.004); }), tkanina(barwy[1]), 0.017);
  const tN = tekstNumeru(o.numer ?? "12", barwy[1]); if (tN) { const m = new THREE.MeshStandardMaterial({ map: tN, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }); skora(nadruk(kosz, true, 1.12, 0.32), m).castShadow = false; skora(nadruk(kosz, false, 1.2, 0.13, -0.12), m).castShadow = false; }
  // —— głowa: czaszka, policzki, uszy ——
  const gl: Bryla[] = [elips(GLO, [0, 1.74, 0.01], [0.345, 0.325, 0.31], 0.08), elips(GLO, [0, 1.62, 0.05], [0.335, 0.215, 0.27], 0.12), stozek(GLO, [0, 1.36, 0], [0, 1.5, 0], 0.2, 0.22, 0.06)];
  if (G === "okragle" || G === "grzywa") gl.push(...obie(GLO, GLO, (z, k) => elips(k, [z * 0.27, 2.0, -0.02], [0.105, 0.11, 0.06], 0.05)));
  if (G === "spiczaste") gl.push(...obie(GLO, GLO, (z, k) => stozek(k, [z * 0.2, 1.97, -0.02], [z * 0.275, 2.25, -0.03], 0.105, 0.022, 0.06)));
  if (G === "kly") gl.push(...obie(GLO, GLO, (z, k) => stozek(k, [z * 0.23, 1.98, -0.03], [z * 0.29, 2.13, -0.03], 0.07, 0.025, 0.05)));
  if (G === "rogi" || G === "poroze") gl.push(...obie(GLO, GLO, (z, k) => elips(k, [z * 0.39, 1.84, -0.03], [0.13, 0.055, 0.05], 0.05, 0, z * -0.35)));
  sztywne(gl, orzel ? mB : mF, h);
  const dlugi = G === "spiczaste" || G === "kly" || G === "rogi" || G === "poroze" || G === "kolce", dz = dlugi ? 0.44 : 0.36;
  const pysk: Bryla[] = [elips(GLO, [0, 1.6, 0.26], [0.17, 0.12, dlugi ? 0.21 : 0.13], 0.05), ...obie(GLO, GLO, (z, k) => elips(k, [z * 0.075, 1.585, 0.27], [0.12, 0.1, dlugi ? 0.16 : 0.12], 0.05)), elips(GLO, [0, 1.515, 0.24], [0.11, 0.07, dlugi ? 0.14 : 0.12], 0.05)];
  if (G !== "dziob") { sztywne(pysk, mP); sztywne([elips(GLO, [0, 1.665, dz], [0.058, 0.042, 0.045], 0.01)], czarny, 0.013); }
  else { sztywne([stozek(GLO, [0, 1.66, 0.24], [0, 1.6, 0.52], 0.1, 0.02, 0.04), stozek(GLO, [0, 1.6, 0.5], [0, 1.545, 0.52], 0.028, 0.012, 0.04)], rog, 0.016); sztywne([stozek(GLO, [0, 1.555, 0.24], [0, 1.53, 0.42], 0.075, 0.025, 0.04)], rog, 0.016); }
  if (G !== "dziob") { const naP = (x: number, y: number): V3 => { let z = 0.6; while (z > 0.2 && suma(pysk, x, y, z) > 0.002) z -= 0.004; return [x, y, z]; };
    const us = (a: number): V3 => naP(a * 0.027, 1.538 + Math.abs(a) ** 1.8 * 0.0052); sztywne([...[-3, -2, -1, 0, 1, 2].map((i) => stozek(GLO, us(i), us(i + 1), 0.009, 0.009, 0.004)), stozek(GLO, naP(0, 1.632), us(0), 0.006, 0.006, 0.004)], czarny, 0.0095); } // uśmiech i bruzda pod nosem leżą na pysku
  // oczy: gałka w oczodole, źrenica, błysk, brew
  for (const z of [1, -1] as const) { sztywne([elips(GLO, [z * 0.125, 1.79, 0.265], [0.078, 0.098, 0.055], 0.01, -0.12)], bialko, 0.016); sztywne([elips(GLO, [z * 0.112, 1.785, 0.312], [0.04, 0.054, 0.02], 0.01, -0.12)], czarny, 0.01); sztywne([elips(GLO, [z * 0.1, 1.808, 0.33], [0.012, 0.014, 0.008], 0.004)], bialko, 0.005); sztywne([stozek(GLO, [z * 0.07, 1.93, 0.265], [z * 0.195, 1.924, 0.225], 0.017, 0.012, 0.01)], /#1|#2|#0/.test(pr.futro.slice(0, 2)) ? mB : czarny, 0.011); }
  if (G === "okragle" || G === "grzywa") sztywne(obie(GLO, GLO, (z, k) => elips(k, [z * 0.27, 1.998, 0.035], [0.062, 0.066, 0.022], 0.02)), mB); if (G === "spiczaste") { sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.207, 1.99, 0.06], [z * 0.257, 2.16, 0.004], 0.052, 0.014, 0.02)), mB); sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.264, 2.2, -0.03], [z * 0.278, 2.262, -0.03], 0.043, 0.02, 0.01)), mA, 0.013); }
  if (G === "kly") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.115, 1.545, 0.36], [z * 0.135, 1.65, 0.4], 0.022, 0.006, 0.01)), new THREE.MeshStandardMaterial({ color: "#f6f2e4", roughness: 0.4 }), 0.01);
  if (G === "rogi") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.24, 1.98, 0], [z * 0.37, 2.06, 0.01], 0.05, 0.042, 0.03)).concat(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.37, 2.06, 0.01], [z * 0.4, 2.23, 0.04], 0.042, 0.01, 0.03))), rog, 0.016);
  if (G === "poroze") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.16, 2.0, 0], [z * 0.34, 2.32, -0.02], 0.032, 0.02, 0.02)).concat(([[0.215, 2.1, 0.33, 2.14], [0.28, 2.215, 0.2, 2.34], [0.32, 2.285, 0.44, 2.32]] as const).flatMap(([a, b, c, d]) => obie(GLO, GLO, (z, k) => stozek(k, [z * a, b, 0], [z * c, d, 0.03], 0.023, 0.013, 0.02)))), rog, 0.013);
  if (G === "czulki") sztywne(obie(GLO, GLO, (z, k) => stozek(k, [z * 0.1, 2.02, 0.05], [z * 0.17, 2.24, 0.08], 0.013, 0.012, 0.01)).concat(obie(GLO, GLO, (z, k) => elips(k, [z * 0.175, 2.265, 0.085], [0.042, 0.042, 0.042], 0.01))), mA, 0.012);
  if (G === "grzywa") sztywne(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, q = i % 2 ? 0.02 : 0; return elips(GLO, [Math.sin(a) * (0.35 + q), 1.72 + Math.cos(a) * (0.33 + q), -0.09], [0.115, 0.115, 0.19], 0.03); }), mA);
  if (G === "kolce") sztywne([0, 1, 2, 3, 4].map((i) => { const a = 0.35 - i * 0.42, y = 1.74 + Math.cos(a) * 0.31, z = Math.sin(a) * 0.3; return stozek(GLO, [0, y, z], [0, y + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12 - 0.03], 0.055, 0.012, 0.02); }), rog, 0.018);
  if (/kogut/i.test(pr.zwierze)) sztywne([0, 1, 2].map((i) => elips(GLO, [0, 2.07 + (i === 1 ? 0.035 : 0), 0.12 - i * 0.11], [0.03, 0.085, 0.07], 0.03)).concat([elips(GLO, [0, 1.49, 0.32], [0.035, 0.07, 0.035], 0.02)]), plusz("#d8261c"));
  if (pr.paski) sztywne([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = (i / 9 - 0.5) * 2.6 + Math.PI, b = ((i + 1) / 9 - 0.5) * 2.6 + Math.PI, q = (x: number): V3 => [Math.sin(x) * 0.335, 1.86, Math.cos(x) * 0.295]; return stozek(GLO, q(a), q(Math.min(b, 1.3 + Math.PI)), 0.035, 0.035, 0.01); }).slice(0, 9), plusz(pr.paski));

  const E = (o.energia ?? 10) / 20, H = (o.humor ?? 10) / 20, baza = kosci[MIED].position.y; let t = (o.ziarno ?? 0) % 7, radT = 0, obrot = 0;
  /** ręce: `r` — odwiedzenie barku w bok (0 — w dół, 2,4 — nad głowę), `z` — zgięcie łokcia */
  const reka = (l: boolean, r: number, z: number, wp = 0) => { const s = l ? 1 : -1; kosci[l ? RL : RP].rotation.set(wp, 0, s * (r - 0.12)); kosci[l ? PL : PP].rotation.set(-z * 0.5, 0, s * z * 0.6); };
  const noga = (l: boolean, x: number, k: number) => { kosci[l ? UL : UP].rotation.x = -x; kosci[l ? LL : LP].rotation.x = k; };
  const aktualizuj = (dt: number, radosc: boolean) => {
    t += dt * (0.7 + E * 0.8); if (radosc) radT = 4; radT = Math.max(0, radT - dt); const gw = kosci[GLO].rotation, tw = kosci[TUL].rotation, m = kosci[MIED];
    if (radT > 0) { // gol gospodarzy: podskoki z rękami w górze i obrót; przed odbiciem ugięte kolana
      const f = Math.sin(t * 7), s = Math.max(0, f), u = Math.max(0, -f) * 0.35; m.position.y = baza + s * 0.3 * (0.6 + E * 0.6) - u * 0.12; obrot += dt * (2 + E * 3) * (H > 0.5 ? 1 : 0.4); reka(true, 2.35 + Math.sin(t * 9) * 0.2, 0.25); reka(false, 2.35 - Math.sin(t * 9) * 0.2, 0.25); gw.set(-0.12, 0, Math.sin(t * 7) * 0.12); tw.set(u * 0.4, 0, 0); noga(true, u, u * 1.9); noga(false, u, u * 1.9);
    } else { // macha do trybun, kołysze się; z humorem — tańczy
      obrot = Math.abs(obrot % (Math.PI * 2)) < 0.05 ? 0 : (obrot % (Math.PI * 2)) * Math.max(0, 1 - dt * 3); const tan = H > 0.55 && Math.sin(t * 0.35) > 0.6, mach = Math.max(0, Math.min(1, Math.sin(t * 0.9) * 2.2)), k = Math.sin(t * (tan ? 4 : 1.4));
      m.position.y = baza - (tan ? Math.abs(Math.sin(t * 4)) * 0.03 : 0); if (tan) { reka(true, 1.1 + Math.sin(t * 4) * 0.5, 0.9); reka(false, 1.1 - Math.sin(t * 4) * 0.5, 0.9); } else { reka(true, 0.22 + mach * (1.75 + E * 0.4 + Math.sin(t * 6) * 0.1), 0.25 + mach * (0.55 + Math.sin(t * 6) * 0.45)); reka(false, 0.24 + k * 0.03, 0.35); }
      tw.set(0, 0, k * (tan ? 0.1 : 0.03)); gw.set(0, Math.sin(t * 0.6) * 0.3, -k * 0.04); const n = tan ? Math.sin(t * 4) * 0.22 : 0; noga(true, Math.max(0, n), Math.max(0, n) * 1.6); noga(false, Math.max(0, -n), Math.max(0, -n) * 1.6); }
    m.rotation.y = obrot; };
  aktualizuj(0, false);
  return { g, aktualizuj, projekt: pr, trojkatow };
}
