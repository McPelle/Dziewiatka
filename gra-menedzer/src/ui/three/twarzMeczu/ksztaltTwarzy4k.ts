// Grafika 4K — kształt twarzy modelu według miar prawdziwych ludzi i światło z kształtu osoby.
// POMIAR (400 zawodników z DNA na siatce modelu): żuchwa śr. 130 mm zamiast ok. 110, suwak „szczeka” zmieniał ją o 1,5 mm, „usta_gorna/dolna” grubość czerwieni o ok. 1 mm, skrzydełka
// nosa o 1 mm — stąd „wszyscy z tą samą szeroką szczęką i tymi samymi ustami”. MIARY: mężczyźni ok. 22 l. (PMC6714104: żuchwa 113,5 ± 6,2, nos 36,6 ± 3,3, usta 51,1 ± 4,8, n–broda 120,4 ± 8,2 mm),
// ANSUR II (policzki 141,9 ± 6,0, siodełko nosa–broda 122,3 ± 6,7, ucho 64,4 ± 4,4 mm). Sprawdzian: scripts/grafika4k/miaryTwarzy.ts.
// NORMALNE: morfy modelu mają tylko położenia, więc z bliska każda twarz miała cieniowanie twarzy bazowej — różny nos było widać tylko w obrysie. Tu normalne liczone z kształtu osoby (raz, przy
// tworzeniu twarzy) trafiają do tekstury czytanej w shaderze wierzchołków (ok. 60 KB na osobę); geometria i tekstura morfów zostają wspólne.
import * as THREE from "three";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, dz = (x: number, s: number) => Math.exp(-((x / s) ** 2));
/** Stała poprawka bryły (waga 1 u każdego): węższa żuchwa, wyższa warga skórna. */
export const KOREKTA = "korekta4k";
/** Obszar żuchwy: pełny od kącika ust w dół, zero na kościach policzkowych, karku i szyi (położenie spoczynkowe modelu, m). */
const zuchwa = (x: number, y: number, z: number) => ss(1.754, 1.71, y) * ss(0.004, 0.05, z) * ss(0.014, 0.046, Math.abs(x)) * ss(1.59, 1.64, y);
/** Dodatki do przesunięć morfów na jednostkę wagi. */
const DODATKI: Record<string, (x: number, y: number, z: number, o: [number, number, number]) => void> = {
  [KOREKTA]: (x, y, z, o) => { const w = zuchwa(x, y, z); o[0] -= x * 0.105 * w; o[1] -= 0.0022 * ss(1.7125, 1.7025, y) * ss(0.1, 0.13, z) * ss(0.062, 0.036, Math.abs(x)) * ss(1.6, 1.64, y);
    const c = 0.21 * ss(1.861, 1.888, y); o[0] -= x * c; o[2] -= (z - 0.052) * c * 0.8; /* czubek czaszki modelu był płaski (6 mm pod szczytem 91 mm szerokości, u człowieka ok. 65) — łysi wyglądali jak ścięci */ },
  // szeroka żuchwa: kąt niżej i na zewnątrz (kwadratowa); ujemna: zwężenie ku brodzie, kąt wyżej
  szczeka: (x, y, z, o) => { const w = zuchwa(x, y, z), k = dz(Math.abs(x) - 0.06, 0.018) * dz(y - 1.69, 0.024) * dz(z - 0.075, 0.035); o[0] += x * (0.075 * w + 0.045 * k); o[1] -= 0.0032 * k; },
  // czerwień górna: brzeg wyżej (łuk Kupidyna przy 6 mm od środka), zwęża się ku kącikom
  usta_gorna: (x, y, z, o) => { const a = Math.abs(x), w = dz(y - 1.7008, 0.0032) * ss(0.031, 0.013, a) * ss(0.12, 0.14, z); o[1] += 0.0018 * w * (1 + 0.35 * dz(a - 0.006, 0.004) - 0.25 * dz(a, 0.003)); },
  usta_dolna: (x, y, z, o) => { const w = dz(y - 1.683, 0.0036) * ss(0.033, 0.011, Math.abs(x)) * ss(0.12, 0.14, z); o[1] -= 0.0021 * w; o[2] += 0.0006 * w; },
  // kąt oczu: w modelu odwrotnie niż opis w edytorze (dodatni opuszczał zewnętrzny kącik) i ledwo widoczny (0,8 mm)
  oczy_kat: (_x, _y, _z, o) => { o[0] *= -2.4; o[1] *= -2.4; o[2] *= -2.4; },
  // czubek nosa: dodatni — szeroki, okrągły, ujemny — wąski, ostry
  nos_skrzydla: (x, y, z, o) => { o[0] += x * 0.22 * dz(y - 1.727, 0.0095) * ss(0.17, 0.181, z); },
};
const PORTRET = { S: 0.9, T: [0, 1.7736, 0.1379] } as const; // jak wlosyModelu.DOPAS_S / DOPAS_T (tam z three.js i całą głową)
let portretD: { base: Float32Array; d: [string, Float32Array][] } | null = null;
/** Portret z menu (AW1): te same poprawki bryły na głowie portretu. `base` — położenia spoczynkowe, `pos` — wynik po morfach. Układ: x_modelu = x_portretu / S + T (wlosyModelu.DOPAS_S, DOPAS_T). */
export function ksztaltPortretu(base: Float32Array, morfy: Record<string, number>, pos: Float32Array): void {
  const S = PORTRET.S, T = PORTRET.T; if (portretD?.base !== base) portretD = { base, d: Object.entries(DODATKI).filter(([n]) => n !== "szczeka" && n !== "oczy_kat" /* morf szczęki portretu sam ma pełną siłę */).map(([n, f]) => { const D = new Float32Array(base.length), o: [number, number, number] = [0, 0, 0]; for (let i = 0; i < base.length; i += 3) { const y = base[i + 1] / S + T[1]; if (y < 1.585) continue; o[0] = o[1] = o[2] = 0; f(base[i] / S + T[0], y, base[i + 2] / S + T[2], o); D[i] = o[0] * S; D[i + 1] = o[1] * S; D[i + 2] = o[2] * S; } return [n, D]; }) };
  for (const [n, D] of portretD.d) { const w = n === KOREKTA ? 1 : morfy[n] ?? 0; if (Math.abs(w) > 1e-3) for (let i = 0; i < D.length; i++) pos[i] += D[i] * w; }
}
/** Dodatkowy morf: skóra i rzęsy wokół oka odsunięte od gałki, waga 1 = 1 mm. U ok. 11% osób kształt oczu wpychał skórę w gałkę i pod okiem albo za kącikiem prześwitywała biała plama. */
export const OKO = "oko4k";
interface DaneOka { c: number[]; r: number; /** przesunięcie gałki na jednostkę wagi morfu */ d: [string, number[]][]; /** widoczna skóra przed gałką (lewe oko; prawe jest odbiciem) */ pier: number[]; sila: number[] }
const OKA = new WeakMap<THREE.BufferGeometry, DaneOka>();
/** Środek i promień lewej gałki, ruch jej środka w morfach kształtu. */
function zmierzGalke(m: THREE.Mesh): Omit<DaneOka, "pier" | "sila"> {
  const P = m.geometry.getAttribute("position") as Atr, M = (m.geometry.morphAttributes.position ?? []) as Atr[], L: number[] = [], a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < P.count; i++) if (P.getX(i) > 0) { L.push(i); for (let k = 0; k < 3; k++) { const v = P.getComponent(i, k); a[k] = Math.min(a[k], v); b[k] = Math.max(b[k], v); } }
  const d = Object.entries(m.morphTargetDictionary ?? {}).filter(([n]) => !n.startsWith("e_")).map(([n, j]) => [n, [0, 1, 2].map((k) => L.reduce((s, i) => s + M[j].getComponent(i, k), 0) / L.length)] as [string, number[]]).filter(([, v]) => Math.hypot(...v) > 1e-5); const r = (b[0] - a[0]) / 2; return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2] - r], r, d }; // siatka to tylko przednia część kuli — środek z promienia, nie z połowy głębokości
}
/** O ile milimetrów odsunąć skórę wokół oka u tej osoby (waga morfu OKO). */
export function zapasOka(m: THREE.Mesh, waga: (n: string) => number): number {
  const o = OKA.get(m.geometry), P = m.geometry.getAttribute("position") as Atr, M = m.geometry.morphAttributes.position as Atr[] | undefined; if (!o || !M) return 0; const c = [...o.c]; for (const [n, v] of o.d) { const w = waga(n); if (w) for (let k = 0; k < 3; k++) c[k] += v[k] * w; }
  const akt = Object.entries(m.morphTargetDictionary ?? {}).filter(([n]) => n !== OKO && !n.startsWith("e_")).map(([n, j]) => [M[j], waga(n)] as const).filter(([, w]) => Math.abs(w) > 1e-4); let z = 0;
  o.pier.forEach((i, k) => { let x = P.getX(i) - c[0], y = P.getY(i) - c[1], q = P.getZ(i) - c[2]; for (const [a, w] of akt) { x += w * a.getX(i); y += w * a.getY(i); q += w * a.getZ(i); } z = Math.max(z, (o.r + 4e-4 - Math.hypot(x, y, q)) / o.sila[k]); }); return Math.min(3, z * 1e3);
}
/** Raz po wczytaniu modelu, na wspólnych geometriach skóry (plan bliski i dalsze). */
export function poprawMorfyTwarzy(scena: THREE.Object3D): void {
  let oko: Omit<DaneOka, "pier" | "sila"> | undefined; scena.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && !oko && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Oczy") oko = zmierzGalke(m); });
  scena.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry, P = g.getAttribute("position") as Atr, d = m.morphTargetDictionary, M = g.morphAttributes.position as Atr[] | undefined; if (g.userData.twarz4k) return;
    if (n === "Zeby" || n === "Jezyk") { g.userData.twarz4k = true; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - 0.0022); P.needsUpdate = true; return; }
    // film łzowy (Rogowka) rozciągał się razem z powiekami i wystawał jako biała plama za zewnętrznym kącikiem: poza rogówką leży 0,2 mm nad gałką i jedzie z nią sztywno
    if (n === "Rogowka" && oko && d && M?.length) { g.userData.twarz4k = true; const { c, r, d: ruch } = oko, ile = P.count; for (let v = 0; v < ile; v++) { const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z) || 1, t = ss(0.86, 0.76, z / l), k = (l + (Math.min(l, r + 2e-4) - l) * t) / l; P.setXYZ(v, zn * (c[0] + x * k), c[1] + y * k, c[2] + z * k); } P.needsUpdate = true;
      const R = new Map(ruch); for (const [nazwa, j] of Object.entries(d)) { if (nazwa.startsWith("e_")) continue; const w = R.get(nazwa) ?? [0, 0, 0], T = new Float32Array(ile * 3); for (let v = 0; v < ile; v++) T.set([P.getX(v) < 0 ? -w[0] : w[0], w[1], w[2]], v * 3); const a = new THREE.BufferAttribute(T, 3); a.name = M[j].name; M[j] = a; } return; }
    if (oko && d && M?.length && d[OKO] == null && (n === "Skora" || n === "Rzesy")) { const { c, r } = oko, T = new Float32Array(P.count * 3), N = g.getAttribute("normal") as Atr | undefined, pier: number[] = [], sila: number[] = [];
      for (let v = 0; v < P.count; v++) { const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z); if (l > r + 0.011 || l < 1e-4) continue; const f = (n === "Skora" ? ss(r - 0.0015, r + 2e-4, l) : 1) * ss(r + 0.011, r + 0.0035, l) * ss(-0.002, 0.003, z); if (!f) continue; T.set([(zn * x / l) * f * 1e-3, (y / l) * f * 1e-3, (z / l) * f * 1e-3], v * 3);
        if (n === "Skora" && zn > 0 && N && f > 0.3 && l > r + 2e-4 && l < r + 0.007 && z > 0.0015 && (N.getX(v) * x + N.getY(v) * y + N.getZ(v) * z) / l > 0.45) { pier.push(v); sila.push(f); } }
      { d[OKO] = M.length; const a = new THREE.BufferAttribute(T, 3); a.name = OKO; M.push(a); m.morphTargetInfluences?.push(0); } if (n === "Skora") OKA.set(g, { ...oko, pier, sila }); else g.userData.twarz4k = true; }
    if ((n !== "Skora" && n !== "SkoraLod") || !d || !M?.length) return; g.userData.twarz4k = true; const cz = g.getAttribute("_czesc") as Atr | undefined, ile = P.count;
    for (const [nazwa, f] of Object.entries(DODATKI)) { const i = d[nazwa], z = i != null ? M[i] : undefined; if (i == null && nazwa !== KOREKTA) continue; const T = new Float32Array(ile * 3), o: [number, number, number] = [0, 0, 0];
      for (let v = 0; v < ile; v++) { o[0] = z ? z.getX(v) : 0; o[1] = z ? z.getY(v) : 0; o[2] = z ? z.getZ(v) : 0; const y = P.getY(v); if (y > 1.585 && (!cz || Math.round(cz.getX(v)) === 0)) f(P.getX(v), y, P.getZ(v), o); T.set(o, v * 3); }
      const a = new THREE.BufferAttribute(T, 3); a.name = z?.name ?? nazwa; if (i != null) M[i] = a; else { d[nazwa] = M.length; M.push(a); m.morphTargetInfluences?.push(1); } }
    if (n === "Skora") dodajDomkniecie(m, g, d, M);
  });
}

/** Normalne siatki z położeń `X`, punkty zespawane po położeniu spoczynkowym (szwy UV gładkie). */
function normalne(X: Float32Array, I: ArrayLike<number>, rep: Int32Array): Float32Array {
  const N = new Float32Array(X.length); for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const i of [a, b, c]) { const r = rep[i / 3] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; } }
  for (let i = 0; i < rep.length; i++) if (rep[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; } for (let i = 0; i < rep.length; i++) if (rep[i] !== i) { const r = rep[i] * 3; N[i * 3] = N[r]; N[i * 3 + 1] = N[r + 1]; N[i * 3 + 2] = N[r + 2]; } return N;
}
const BAZA = new WeakMap<THREE.BufferGeometry, { rep: Int32Array; n0: Float32Array; n: number }>();
/** Normalne osoby: normalna modelu + różnica wynikająca z kształtu (bez mimiki). `wagi` — wagi morfów wg numerów, `pomin` — numery mimiki. */
export function normalneOsoby(g: THREE.BufferGeometry, wagi: readonly number[], pomin?: ReadonlySet<number>): Float32Array | null {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr | undefined, M = g.morphAttributes.position as Atr[] | undefined, I = g.getIndex()?.array; if (!N || !M?.length || !I) return null; const ile = P.count, X = new Float32Array(ile * 3); for (let i = 0; i < ile; i++) { X[i * 3] = P.getX(i); X[i * 3 + 1] = P.getY(i); X[i * 3 + 2] = P.getZ(i); }
  let b = BAZA.get(g); if (!b || b.n !== ile) { const rep = new Int32Array(ile), mp = new Map<string, number>(); for (let i = 0; i < ile; i++) { const k = `${Math.round(X[i * 3] * 1e5)},${Math.round(X[i * 3 + 1] * 1e5)},${Math.round(X[i * 3 + 2] * 1e5)}`, j = mp.get(k); if (j === undefined) mp.set(k, i); rep[i] = j ?? i; } BAZA.set(g, (b = { rep, n0: normalne(X, I, rep), n: ile })); }
  let zm = false; for (let j = 0; j < M.length; j++) { const w = wagi[j] ?? 0; if (Math.abs(w) < 1e-4 || pomin?.has(j)) continue; zm = true; const a = M[j]; if (a instanceof THREE.BufferAttribute && !a.normalized && a.array instanceof Float32Array) { const A = a.array; for (let i = 0; i < X.length; i++) X[i] += w * A[i]; } else for (let i = 0; i < ile; i++) { X[i * 3] += w * a.getX(i); X[i * 3 + 1] += w * a.getY(i); X[i * 3 + 2] += w * a.getZ(i); } }
  if (!zm) return null; const n1 = normalne(X, I, b.rep), o = new Float32Array(ile * 3);
  for (let i = 0; i < ile; i++) { const k = i * 3, w = ss(1.5, 1.57, P.getY(i)) /* tylko głowa i szyja: doszyty pas skóry pod nogawką ma rzadką siatkę i dostawał pionowe pasy cieni */, x = N.getX(i) + (n1[k] - b.n0[k]) * w, y = N.getY(i) + (n1[k + 1] - b.n0[k + 1]) * w, z = N.getZ(i) + (n1[k + 2] - b.n0[k + 2]) * w, l = Math.hypot(x, y, z) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; } return o;
}
const SZER = 256;
export interface UniformyNormalnych { uNorO: { value: THREE.DataTexture | null }; uNorJ: { value: number } }
/** Uniformy materiału skóry; bez danych (`uNorJ` = 0) zostaje normalna modelu. */
export function uniformyNormalnych(): UniformyNormalnych { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return { uNorO: { value: t }, uNorJ: { value: 0 } }; }
/** Uniformy normalnych materiału skóry (nie w userData: klonowanie materiału zapisywałoby teksturę do JSON). */
export const NORMALNE_MATERIALU = new WeakMap<THREE.Material, UniformyNormalnych>();
export const GLSL_NORMALNE_DEKL = "uniform sampler2D uNorO; uniform float uNorJ;\n", GLSL_NORMALNE = "#include <beginnormal_vertex>\n  if (uNorJ > 0.5 && position.y > 1.5) /* głowa i szyja; ten sam materiał mają też osobne siatki ud i rąk z inną numeracją wierzchołków */ objectNormal = normalize(texelFetch(uNorO, ivec2(gl_VertexID % 256, gl_VertexID / 256), 0).xyz * 2.0 - 1.0); // światło z kształtu osoby (ksztaltTwarzy4k)";
/** Liczy normalne osoby i wpisuje je do uniformów materiału. Wołać po ustawieniu wag kształtu (twarz i sylwetka). */
export function wpiszNormalne(m: THREE.Mesh, U: UniformyNormalnych): void {
  const d = m.morphTargetDictionary, w = m.morphTargetInfluences; if (!d || !w) return; const mim = new Set(Object.entries(d).filter(([n]) => n.startsWith("e_") || n === "lysy" || n === "grzywka").map(([, i]) => i)), N = normalneOsoby(m.geometry, w, mim); if (!N) return;
  const ile = N.length / 3, wys = Math.ceil(ile / SZER), T = new Uint8Array(SZER * wys * 4); for (let i = 0; i < ile; i++) for (let c = 0; c < 3; c++) T[i * 4 + c] = Math.round((N[i * 3 + c] * 0.5 + 0.5) * 255); U.uNorO.value?.dispose();
  const t = new THREE.DataTexture(T, SZER, wys, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.name = "normalneOsoby"; t.needsUpdate = true; U.uNorO.value = t; U.uNorJ.value = 1;
}

/** Domknięcie ust w trzech strefach (środek, bok, kącik): waga 1 = wargi bliżej o 1 mm (pół milimetra każda). Jeden morf mimiki domykał środek, a przy kącikach zostawała szpara z jasnym paskiem wnętrza wargi. */
export const DOMKNIECIE = ["domk_s", "domk_b", "domk_k"] as const;
const DODANE = new Set<string>([KOREKTA, OKO, ...DOMKNIECIE]);
/** Morfy skóry bez dołożonych tutaj (tylko głowa): getry i skarpety budowane ze skóry nogi mają te same morfy co reszta stroju. */
export const morfyCiala = <T extends { name: string }>(M: readonly T[]): T[] => M.filter((m) => !DODANE.has(m.name));
interface Wargi { /** kosze co 3 mm od środka ust: [górna warga, dolna warga] — numery wierzchołków */ kosze: [number[], number[]][] }
const WARGI = new WeakMap<THREE.BufferGeometry, Wargi>(), strefy = (a: number): [number, number, number] => { const s = ss(0.0115, 0.0065, a), k = ss(0.0145, 0.0195, a); return [s, Math.max(0, 1 - s - k), k * ss(0.0285, 0.0255, a)]; };
/** Morfy domknięcia: wargi rozdzielone po ruchu szczęki (dolna jedzie w dół o ponad 2 cm, górna stoi). */
function dodajDomkniecie(m: THREE.Mesh, g: THREE.BufferGeometry, d: Record<string, number>, M: Atr[]): void {
  const P = g.getAttribute("position") as Atr, J = M[d.e_szczeka]; if (!J || d[DOMKNIECIE[0]] != null) return; const L: [number, number, number][] = []; for (let i = 0; i < P.count; i++) { const a = Math.abs(P.getX(i)), y = P.getY(i); if (a < 0.0285 && y > 1.686 && y < 1.7015 && P.getZ(i) > 0.146) L.push([i, a, -J.getY(i)]); }
  const gora = new Array(29).fill(9) as number[], dol = new Array(29).fill(-9) as number[]; for (const [i, a, j] of L) { const y = P.getY(i); for (let k = Math.max(0, Math.round(a * 1e3) - 2); k <= Math.min(28, Math.round(a * 1e3) + 2); k++) if (j < 0.009) gora[k] = Math.min(gora[k], y); else if (j > 0.018) dol[k] = Math.max(dol[k], y); }
  const T = DOMKNIECIE.map(() => new Float32Array(P.count * 3)), kosze: [number[], number[]][] = Array.from({ length: 9 }, () => [[], []]);
  for (const [i, a, j] of L) { const k = Math.round(a * 1e3), y = P.getY(i), t = Math.max(0, Math.min(1, (j - 0.009) / 0.009)), f = -(1 - t) * (gora[k] < 9 ? ss(0.0055, 0.001, y - gora[k]) : 0) + t * (dol[k] > -9 ? ss(0.0055, 0.001, dol[k] - y) : 0), W = strefy(a); T.forEach((B, q) => { B[i * 3 + 1] = 5e-4 * f * W[q]; });
    if (a < 0.0275 && y > 1.6885 && y < 1.6972) kosze.forEach(([G, D], q) => { const r = Math.abs(a - q * 0.003); if (j < 0.009 && r < 0.002) G.push(i); else if (j > 0.018 && r < 0.0034) D.push(i); /* dolna warga ma rzadsze punkty */ }); }
  DOMKNIECIE.forEach((n, q) => { d[n] = M.length; const a = new THREE.BufferAttribute(T[q], 3); a.name = n; M.push(a); m.morphTargetInfluences?.push(0); }); WARGI.set(g, { kosze });
}
/** Wagi domknięcia ust tej osoby w spoczynku: szpara policzona z siatki z jej kształtem, nie ze wzoru (razem z zakładką 0,3 mm). */
export function domkniecieUst(m: THREE.Mesh, wagi: readonly number[] = m.morphTargetInfluences ?? []): [number, number, number] {
  const g = m.geometry, d = m.morphTargetDictionary, M = g.morphAttributes.position as Atr[] | undefined, W = WARGI.get(g), P = g.getAttribute("position") as Atr, o: [number, number, number] = [0, 0, 0]; if (!d || !M || !W) return o;
  const akt = Object.entries(d).filter(([n]) => !n.startsWith("e_") && !n.startsWith("domk_")).map(([, j]) => [M[j], wagi[j] ?? 0] as const).filter(([, w]) => Math.abs(w) > 1e-4), Y = (i: number) => { let y = P.getY(i); for (const [a, w] of akt) y += w * a.getY(i); return y; };
  W.kosze.forEach(([G, D], k) => { if (!G.length || !D.length) return; const szpara = Math.min(...G.map(Y)) - Math.max(...D.map(Y)), st = strefy(k * 0.003); st.forEach((v, q) => { if (v > 0.45) o[q] = Math.max(o[q], Math.min(4.5, szpara * 1e3 + 0.3)); }); }); return o;
}
