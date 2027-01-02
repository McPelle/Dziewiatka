// Uproszczone siatki postaci (plan średni i daleki — to widać z kamery TV). W pełnej postaci warstwy leżą dokładnie jedna na drugiej, a w uproszczonej
// każda warstwa ma inne, rzadkie wierzchołki, więc skóra przebijała przez getry, spodenki i włosy, a rękaw robił bufkę. Tu: nie rysujemy skóry, której
// i tak nie widać, i zwężamy koniec krótkiego rękawa u osób z długim. Wpięcie: łatki do three/pilkarzModel.ts w podlaczenie/laty.mjs.
import * as THREE from "three";

const NORM = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>(), REKAW = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>();
const s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Indeks skóry, który umie dać swoją wersję dla innej wysokości getra (ubior3d woła to po dobraniu getrów osoby). */
export type IndeksSkory = THREE.BufferAttribute & { doGetra?: (gora: number) => THREE.BufferAttribute };
const GETR = 0.48, POD_GETREM = 0.025, WERSJE = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferAttribute>>();
/** Indeks trójkątów skóry bez części schowanych pod strojem i włosami (pozycja spoczynkowa modelu 4K: getr do `gora`, spodenki 0,67–1,05, koszulka 0,97–1,63). Skóra znika dopiero 2,5 cm pod górnym brzegiem
 *  getra TEJ osoby: stała wysokość 0,515 m wypadała nad getrem i na ławce było widać jej poszarpany koniec. Jedna lista na wysokość getra, wspólna dla wszystkich. */
export function skoraBezUkrytej(src: THREE.BufferGeometry, ix: THREE.BufferAttribute | null, cywil: boolean, boso: boolean, wszystkie: readonly THREE.Mesh[], gora = GETR): THREE.BufferAttribute | null {
  if (!ix || src.userData.scalone !== "SkoraLod") return ix; const wersja = Math.round(Math.min(0.56, gora) * 100), gotowe = !cywil && !boso ? WERSJE.get(src)?.get(wersja) : undefined; if (gotowe) return gotowe;
  const P = src.getAttribute("position"), nr = src.getAttribute("_czesc"), stroj = wszystkie.find((m) => m.geometry.userData.scalone === "StrojLod" && m.geometry.userData.lod === src.userData.lod)?.geometry, cz: number[] = []; if (!nr) return ix;
  if (stroj) { const Q = stroj.getAttribute("position"), k = stroj.getAttribute("_czesc"); for (let i = 0; i < Q.count; i++) if (Math.round(k.getX(i)) === 9) cz.push(Q.getX(i), Q.getY(i), Q.getZ(i)); }
  const pod = new Uint8Array(P.count); for (let v = 0; v < P.count; v++) {
    const n = Math.round(nr.getX(v)), x = P.getX(v), y = P.getY(v), z = P.getZ(v); if (n === 3) { pod[v] = !boso && y > 0.69 ? 1 : 0; continue; } if (n !== 0) continue;
    if (y > 1.73 && z < 0.135) { let d = 1; for (let i = 0; i < cz.length; i += 3) d = Math.min(d, (cz[i] - x) ** 2 + (cz[i + 1] - y) ** 2 + (cz[i + 2] - z) ** 2); if (d < 0.024 ** 2) pod[v] = 1; } // pod czapką włosów
    else if ((y > 0.7 && y < 1.52) || (y < wersja / 100 - POD_GETREM && !boso)) pod[v] = 1;
  }
  // u piłkarza od pełnej listy: pilkarzModel.indeksLod wycina łydkę do 0,445 m, a opuszczony getr kończy się na 0,34–0,42 m (szpary między kolanem a getrem)
  const pilkarz = !cywil && !boso, lista = (pilkarz && src.getIndex()) || ix, wGetrze = (v: number) => Math.round(nr.getX(v)) === 11 || P.getY(v) < 0.33;
  const prog = src.userData.lod === 2 ? 2 : 3, wy: number[] = []; for (let t = 0; t < lista.count; t += 3) { const a = lista.getX(t), b = lista.getX(t + 1), c = lista.getX(t + 2); if (pilkarz && wGetrze(a) && wGetrze(b) && wGetrze(c)) continue; if (pod[a] + pod[b] + pod[c] < prog) wy.push(a, b, c); } // plan daleki ma długie trójkąty — wystarczą dwa schowane rogi
  const at = new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(wy) : Uint16Array.from(wy), 1); if (!cywil && !boso) { let w = WERSJE.get(src); if (!w) WERSJE.set(src, (w = new Map())); w.set(wersja, at); (at as IndeksSkory).doGetra = (g) => skoraBezUkrytej(src, ix, cywil, boso, wszystkie, g) ?? at; } return at;
}
// oś ramienia w pozycji spoczynkowej (kości upperarm / lowerarm modelu 4K)
const BARK = [0.229, 1.463, 0.023], LOKIEC = [0.399, 1.265, 0.02], DL = Math.hypot(LOKIEC[0] - BARK[0], LOKIEC[1] - BARK[1], LOKIEC[2] - BARK[2]), OS = LOKIEC.map((q, i) => (q - BARK[i]) / DL);
/** Długi rękaw: koniec krótkiego rękawa przylega do ramienia, a przedramię ma grubość tkaniny — jedna gładka linia zamiast bufki. */
export function rekawLod(src: THREE.BufferGeometry): THREE.BufferAttribute {
  const P = src.getAttribute("position") as THREE.BufferAttribute; let w = REKAW.get(src); if (w) return w; const nr = src.getAttribute("_czesc"), N = src.getAttribute("normal"), d = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = nr ? Math.round(nr.getX(i)) : -1, m = x < 0 ? -1 : 1;
    if (n === 4 && Math.abs(x) > 0.2 && y > 1.12) { /* tylko rękaw: dół luźnej bluzy też bywa szerszy niż 20 cm i ciągnęło go do osi ramienia — trener miał przy biodrach kolce */ const ax = x * m - BARK[0], ay = y - BARK[1], az = z - BARK[2], t = ax * OS[0] + ay * OS[1] + az * OS[2], cx = BARK[0] + OS[0] * t, cy = BARK[1] + OS[1] * t, cz = BARK[2] + OS[2] * t, r = Math.hypot(x * m - cx, y - cy, z - cz), maks = 0.1 - 0.04 * s(0.03, 0.17, t); if (t > 0.02 && r > maks) { const k = maks / r; x = m * (cx + (x * m - cx) * k); y = cy + (y - cy) * k; z = cz + (z - cz) * k; } }
    else if (n === 1 && N) { x += N.getX(i) * 0.009; y += N.getY(i) * 0.009; z += N.getZ(i) * 0.009; }
    d[i * 3] = x; d[i * 3 + 1] = y; d[i * 3 + 2] = z;
  }
  w = new THREE.BufferAttribute(d, 3); REKAW.set(src, w); return w;
}
/** Kierunki powierzchni od nowa: średnia ze ścian stykających się w punkcie (w obrębie jednej części stroju). Po uproszczeniu siatki były rozbite
 *  na szwach i na nogach oraz koszulce robiły się ostre jasne i ciemne kliny. */
export function normalneLod(src: THREE.BufferGeometry): THREE.BufferAttribute {
  const N = src.getAttribute("normal") as THREE.BufferAttribute; let w = NORM.get(src); if (w) return w; const P = src.getAttribute("position"), nr = src.getAttribute("_czesc"), I = src.getIndex(); if (!I || !N) return N;
  // 1. kierunek w wierzchołku z jego własnych ścian, zawsze po stronie, którą widać (nawinięcie trójkąta); 2. średnia z wierzchołkami w tym samym punkcie, o ile patrzą podobnie (spód tkaniny ma zostać spodem)
  const n = P.count, S = new Float32Array(n * 3), G = new Map<string, number[]>(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b).sub(A); C.fromBufferAttribute(P, c).sub(A); B.cross(C); for (const v of [a, b, c]) { S[v * 3] += B.x; S[v * 3 + 1] += B.y; S[v * 3 + 2] += B.z; } }
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 1500)}|${Math.round(P.getY(i) * 1500)}|${Math.round(P.getZ(i) * 1500)}|${nr ? Math.round(nr.getX(i)) : 0}`, l = G.get(k); if (l) l.push(i); else G.set(k, [i]); }
  const d = new Float32Array(n * 3), dl = (v: number) => Math.hypot(S[v * 3], S[v * 3 + 1], S[v * 3 + 2]); for (const l of G.values()) for (const v of l) {
    const lv = dl(v); if (lv < 1e-9) { d[v * 3] = N.getX(v); d[v * 3 + 1] = N.getY(v); d[v * 3 + 2] = N.getZ(v); continue; } let x = 0, y = 0, z = 0;
    for (const u of l) if (S[u * 3] * S[v * 3] + S[u * 3 + 1] * S[v * 3 + 1] + S[u * 3 + 2] * S[v * 3 + 2] > 0.25 * lv * dl(u)) { x += S[u * 3]; y += S[u * 3 + 1]; z += S[u * 3 + 2]; } const q = Math.hypot(x, y, z) || 1; d[v * 3] = x / q; d[v * 3 + 1] = y / q; d[v * 3 + 2] = z / q;
  }
  w = new THREE.BufferAttribute(d, 3); NORM.set(src, w); return w;
}
/** Naszyte na koszulkę paski (lamówka w V, taśma na szwie kołnierza) leżą 1,5 mm nad siatką podstawową, a z bliska rysuje się gęsta, wygładzona siatka z fałdami — miejscami wyższa, więc pasek
 *  wychodził jako przerywana kreska. Wierzchołki przesunięte ku kamerze o `m` metrów: pasek jest ciągły z każdej odległości, a niczego poza koszulką nie zasłania. */
export function blizejKamery(mat: THREE.Material, m = 0.0035): void {
  const b = mat.onBeforeCompile, k = mat.customProgramCacheKey; mat.onBeforeCompile = (sh, r) => { b.call(mat, sh, r); sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\n  { vec4 ku = mvPosition; ku.xyz -= normalize(ku.xyz) * ${m.toFixed(4)}; gl_Position = projectionMatrix * ku; }`); };
  mat.customProgramCacheKey = () => { const t = mat.onBeforeCompile; mat.onBeforeCompile = b; const q = k.call(mat); mat.onBeforeCompile = t; return `${q}|ku${m}`; }; mat.needsUpdate = true;
}
