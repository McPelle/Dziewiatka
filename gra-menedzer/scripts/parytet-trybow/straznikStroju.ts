// Strażnik dopasowania stroju do ciała (WSPOLNE_ZASADY — mechanizm wspólny, właściciel: sesja 5, postać 4K).
// Bez renderera: GLB postaci (src/ui/three/modelPilkarza.ts) czytany bezpośrednio, morfy ciała → skórowanie liniowe (jak three.js)
// w pozach z klipów gry. Mierzy w każdej pozie × typie ciała:
//  • przenikanie skóry przez strój: skóra, która zostaje pod warstwą (pas zakładki przy brzegach, łydka pod getrem), wychodzi
//    na zewnątrz materiału (para skóra–tkanina ustalona w pozie spoczynkowej; odległość wzdłuż normalnej skóry w pozie);
//  • ręce w stroju: skóra przedramienia/dłoni wewnątrz bryły tułowia koszulki albo spodenek (najbliższy wierzchołek, strona normalnej);
//  • szpary przy brzegach: brzeg rękawa, nogawki, getra odstaje od skóry bardziej niż w spoczynku (+2,5 cm).
import * as THREE from "three";

type Acc = { bufferView?: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string; sparse?: { count: number; indices: { bufferView: number; byteOffset?: number; componentType: number }; values: { bufferView: number; byteOffset?: number } } };
type Gltf = { accessors: Acc[]; bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[]; nodes: { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; material: number; targets?: Record<string, number>[]; extras?: { lod?: number } }[]; extras?: { targetNames?: string[] } }[];
  skins: { joints: number[]; inverseBindMatrices: number }[]; materials: { name: string }[];
  animations: { name: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[] };

const NKOMP: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function czytajAkcesor(J: Gltf, bin: Buffer, i: number): Float32Array {
  const a = J.accessors[i], n = NKOMP[a.type], out = new Float32Array(a.count * n);
  const rd = (ct: number, norm: boolean, off: number): number => {
    switch (ct) {
      case 5126: return bin.readFloatLE(off);
      case 5120: { const v = bin.readInt8(off); return norm ? Math.max(v / 127, -1) : v; }
      case 5121: { const v = bin.readUInt8(off); return norm ? v / 255 : v; }
      case 5122: { const v = bin.readInt16LE(off); return norm ? Math.max(v / 32767, -1) : v; }
      case 5123: { const v = bin.readUInt16LE(off); return norm ? v / 65535 : v; }
      default: return bin.readUInt32LE(off);
    }
  };
  const roz: Record<number, number> = { 5126: 4, 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4 };
  if (a.bufferView != null) {
    const bv = J.bufferViews[a.bufferView], es = roz[a.componentType], st = bv.byteStride ?? es * n, o0 = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = rd(a.componentType, !!a.normalized, o0 + k * st + c * es);
  }
  if (a.sparse) {
    const s = a.sparse, ib = J.bufferViews[s.indices.bufferView], vb = J.bufferViews[s.values.bufferView];
    const io = (ib.byteOffset ?? 0) + (s.indices.byteOffset ?? 0), vo = (vb.byteOffset ?? 0) + (s.values.byteOffset ?? 0), ies = roz[s.indices.componentType], ves = roz[a.componentType];
    for (let k = 0; k < s.count; k++) { const idx = rd(s.indices.componentType, false, io + k * ies); for (let c = 0; c < n; c++) out[idx * n + c] = rd(a.componentType, !!a.normalized, vo + (k * n + c) * ves); }
  }
  return out;
}

interface Czesc { nazwa: string; P: Float32Array; N: Float32Array; J: Float32Array; W: Float32Array; T: Uint32Array; morfy: Map<string, Float32Array> }
export interface Model { czesci: Map<string, Czesc>; J: Gltf; bin: Buffer; ibm: THREE.Matrix4[]; rodzic: Int32Array }

/** Wczytanie GLB postaci (base64 z paczki gry). */
export function wczytajModel(b64: string): Model {
  const b = Buffer.from(b64, "base64"), jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl).toString("utf8")) as Gltf, bin = b.subarray(20 + jl + 8);
  const mesh = J.meshes[0], nazwy = mesh.extras?.targetNames ?? [], czesci = new Map<string, Czesc>();
  for (const pr of mesh.primitives) {
    if (pr.extras?.lod) continue; // 2.1.20: poziomy LOD (te same wierzchołki) — strażnik mierzy pełną siatkę
    const nm = J.materials[pr.material].name, morfy = new Map<string, Float32Array>();
    (pr.targets ?? []).forEach((t, i) => { if (t.POSITION != null) morfy.set(nazwy[i], czytajAkcesor(J, bin, t.POSITION)); });
    const c: Czesc = { nazwa: nm, P: czytajAkcesor(J, bin, pr.attributes.POSITION), N: czytajAkcesor(J, bin, pr.attributes.NORMAL), J: czytajAkcesor(J, bin, pr.attributes.JOINTS_0), W: czytajAkcesor(J, bin, pr.attributes.WEIGHTS_0), T: Uint32Array.from(czytajAkcesor(J, bin, pr.indices)), morfy };
    const stara = czesci.get(nm);
    if (!stara) czesci.set(nm, c); else czesci.set(nm, { ...stara, P: lacz(stara.P, c.P), N: lacz(stara.N, c.N), J: lacz(stara.J, c.J), W: lacz(stara.W, c.W), T: Uint32Array.from([...stara.T, ...Array.from(c.T, (v) => v + stara.P.length / 3)]), morfy: new Map([...stara.morfy].map(([k, v]) => [k, lacz(v, c.morfy.get(k) ?? new Float32Array(c.P.length))])) });
  }
  const sk = J.skins[0], ibmA = czytajAkcesor(J, bin, sk.inverseBindMatrices), ibm = sk.joints.map((_, i) => new THREE.Matrix4().fromArray(ibmA, i * 16));
  const rodzic = new Int32Array(J.nodes.length).fill(-1); J.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => { rodzic[c] = i; }));
  return { czesci, J, bin, ibm, rodzic };
}
function lacz(a: Float32Array, b: Float32Array) { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }

/** Macierze kości (świat × odwrotne wiązania) w pozie klipu `klip` w chwili `t` (s); null — poza spoczynkowa. */
export function macierzeKosci(m: Model, klip: string | null, t: number, abdukcja = 0): THREE.Matrix4[] {
  const J = m.J, lok = J.nodes.map((n) => ({ t: new THREE.Vector3(...(n.translation ?? [0, 0, 0])), r: new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), s: new THREE.Vector3(...(n.scale ?? [1, 1, 1])) }));
  const an = klip ? J.animations.find((a) => a.name === klip) : undefined;
  if (an) for (const ch of an.channels) {
    if (ch.target.path === "scale") continue; // jak w grze: klipy bez skali
    if (ch.target.path === "translation" && !/^(Root|pelvis)$/.test(J.nodes[ch.target.node].name ?? "")) continue;
    const s = an.samplers[ch.sampler], wej = czytajAkcesor(J, m.bin, s.input), wyj = czytajAkcesor(J, m.bin, s.output), n = ch.target.path === "rotation" ? 4 : 3;
    let k = 0; while (k < wej.length - 1 && wej[k + 1] <= t) k++;
    const u = s.interpolation === "STEP" || k >= wej.length - 1 ? 0 : Math.min(1, Math.max(0, (t - wej[k]) / (wej[k + 1] - wej[k])));
    const v0 = Array.from(wyj.subarray(k * n, k * n + n)), v1 = k + 1 < wej.length ? Array.from(wyj.subarray((k + 1) * n, (k + 1) * n + n)) : v0;
    if (n === 4) lok[ch.target.node].r.set(v0[0], v0[1], v0[2], v0[3]).slerp(new THREE.Quaternion(v1[0], v1[1], v1[2], v1[3]), u).normalize();
    else lok[ch.target.node].t.set(v0[0] + (v1[0] - v0[0]) * u, v0[1] + (v1[1] - v0[1]) * u, v0[2] + (v1[2] - v0[2]) * u);
  }
  if (abdukcja > 0) { // korekta gry po mikserze (sylwetka3d.postawaSylwetki): ramię odwiedzone wokół osi „przód” z pozy spoczynkowej
    const rq = (i: number): THREE.Quaternion => { const q = new THREE.Quaternion(...(J.nodes[i].rotation ?? [0, 0, 0, 1])); return m.rodzic[i] >= 0 ? rq(m.rodzic[i]).multiply(q) : q; };
    for (const [nz, zn] of [["upperarm_l", 1], ["upperarm_r", -1]] as const) { const i = J.nodes.findIndex((n) => n.name === nz); if (i < 0) continue;
      const os = new THREE.Vector3(0, 0, 1).applyQuaternion(rq(i).invert()).normalize(); lok[i].r.multiply(new THREE.Quaternion().setFromAxisAngle(os, abdukcja * zn)); }
  }
  const swiat: (THREE.Matrix4 | null)[] = J.nodes.map(() => null);
  const sw = (i: number): THREE.Matrix4 => { if (swiat[i]) return swiat[i]!; const L = new THREE.Matrix4().compose(lok[i].t, lok[i].r, lok[i].s); const w = m.rodzic[i] >= 0 ? sw(m.rodzic[i]).clone().multiply(L) : L; swiat[i] = w; return w; };
  // hak sesji 4 (Mecz3D, ruch/korektaRak.ts): korekta dłoni po mikserze — strażnik mierzy to, co gra naprawdę pokazuje.
  // globalThis.__korektaRak(poz: nazwa → położenie stawu w świecie) → {strona, bark, q} (albo ich lista): obrót całego ramienia
  // (upperarm_<strona> i potomków) wokół barku o q. Bez haka (przed scaleniem gałęzi sesji 4) — bez zmian.
  const hak = (globalThis as { __korektaRak?: (poz: Record<string, THREE.Vector3>) => unknown }).__korektaRak;
  if (hak) {
    J.nodes.forEach((_, i) => sw(i));
    const poz: Record<string, THREE.Vector3> = {}; J.nodes.forEach((n, i) => { if (n.name) poz[n.name] = new THREE.Vector3().setFromMatrixPosition(swiat[i]!); });
    const w = hak(poz) as { strona: "l" | "r"; bark: THREE.Vector3 | [number, number, number]; q: THREE.Quaternion | [number, number, number, number] } | { strona: "l" | "r"; bark: THREE.Vector3 | [number, number, number]; q: THREE.Quaternion | [number, number, number, number] }[] | null | undefined;
    for (const k of w ? (Array.isArray(w) ? w : [w]) : []) {
      const r = J.nodes.findIndex((n) => n.name === `upperarm_${k.strona}`); if (r < 0) continue;
      const b = Array.isArray(k.bark) ? new THREE.Vector3(...k.bark) : k.bark, q = Array.isArray(k.q) ? new THREE.Quaternion(...k.q) : k.q;
      const R = new THREE.Matrix4().makeTranslation(b.x, b.y, b.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-b.x, -b.y, -b.z));
      const potomek = (i: number): boolean => i === r || (m.rodzic[i] >= 0 && potomek(m.rodzic[i]));
      J.nodes.forEach((_, i) => { if (potomek(i)) swiat[i] = R.clone().multiply(swiat[i]!); });
    }
  }
  return J.skins[0].joints.map((j, i) => sw(j).clone().multiply(m.ibm[i]));
}

/** Pozycje i normalne części po morfach i skórowaniu. */
export function pozujCzesc(c: Czesc, M: THREE.Matrix4[], morfy: Record<string, number>): { P: Float32Array; N: Float32Array } {
  const n = c.P.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), B = Float32Array.from(c.P);
  for (const [k, w] of Object.entries(morfy)) { const d = c.morfy.get(k); if (!d || !w) continue; for (let i = 0; i < B.length; i++) B[i] += d[i] * w; }
  const e = new Float32Array(16), mm = new Float32Array(16);
  for (let i = 0; i < n; i++) {
    mm.fill(0); let sw = 0;
    for (let k = 0; k < 4; k++) { const w = c.W[i * 4 + k]; if (w <= 0) continue; M[c.J[i * 4 + k]].toArray(e); for (let q = 0; q < 16; q++) mm[q] += e[q] * w; sw += w; }
    if (sw > 0) for (let q = 0; q < 16; q++) mm[q] /= sw;
    const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
    P[i * 3] = mm[0] * x + mm[4] * y + mm[8] * z + mm[12]; P[i * 3 + 1] = mm[1] * x + mm[5] * y + mm[9] * z + mm[13]; P[i * 3 + 2] = mm[2] * x + mm[6] * y + mm[10] * z + mm[14];
    const a = c.N[i * 3], b = c.N[i * 3 + 1], d = c.N[i * 3 + 2];
    let nx = mm[0] * a + mm[4] * b + mm[8] * d, ny = mm[1] * a + mm[5] * b + mm[9] * d, nz = mm[2] * a + mm[6] * b + mm[10] * d; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz;
  }
  return { P, N };
}

function najblizszy(P: Float32Array, Q: Float32Array, maks: number, filtr?: (j: number) => boolean): Int32Array {
  // siatka przestrzenna 2 cm
  const kom = 0.02, mapa = new Map<string, number[]>(), klucz = (x: number, y: number, z: number) => `${Math.floor(x / kom)},${Math.floor(y / kom)},${Math.floor(z / kom)}`;
  for (let j = 0; j < Q.length / 3; j++) { if (filtr && !filtr(j)) continue; const k = klucz(Q[j * 3], Q[j * 3 + 1], Q[j * 3 + 2]); (mapa.get(k) ?? mapa.set(k, []).get(k)!).push(j); }
  const r = Math.ceil(maks / kom), out = new Int32Array(P.length / 3).fill(-1);
  for (let i = 0; i < P.length / 3; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], cx = Math.floor(x / kom), cy = Math.floor(y / kom), cz = Math.floor(z / kom); let best = maks * maks, bj = -1;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const L = mapa.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
      for (const j of L) { const d = (Q[j * 3] - x) ** 2 + (Q[j * 3 + 1] - y) ** 2 + (Q[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bj = j; } } }
    out[i] = bj;
  }
  return out;
}

export interface WynikPozy { poza: string; cialo: string; przenik: Record<string, { n: number; maksMm: number; udzial: number }>; receWStroju: { n: number; maksMm: number }; szpary: Record<string, { n: number; maksMm: number }> }

const KOSCI_REKI = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;
/** Pomiar jednej pozy i jednego typu ciała. */
export function zmierz(m: Model, klip: string | null, t: number, morfy: Record<string, number>, etykieta: string, abdukcja = 0): WynikPozy {
  const M = macierzeKosci(m, klip, t, abdukcja), czesc = (n: string) => m.czesci.get(n);
  const skoraN = ["Skora", "Lajkry", "Przedramie"].filter((n) => czesc(n));
  const poz = new Map<string, { P: Float32Array; N: Float32Array }>();
  const pz = (n: string) => poz.get(n) ?? poz.set(n, pozujCzesc(czesc(n)!, M, morfy)).get(n)!;
  const skoraR = { P: lacz3(skoraN.map((n) => czesc(n)!.P)), N: lacz3(skoraN.map((n) => czesc(n)!.N)) }, skoraP = { P: lacz3(skoraN.map((n) => pz(n).P)), N: lacz3(skoraN.map((n) => pz(n).N)) };
  const przenik: WynikPozy["przenik"] = {}, szpary: WynikPozy["szpary"] = {};
  for (const tk of ["Koszulka", "Spodenki", "Getry", "Skarpety", "Spodnie"]) { // 2.1.20 G5.19: długie spodnie osób spoza drużyn
    const c = czesc(tk); if (!c) continue; const g = pz(tk);
    // pary w spoczynku: wierzchołek tkaniny → najbliższa skóra (≤ 3 cm) po stronie normalnej skóry
    const para = najblizszy(c.P, skoraR.P, 0.03); let n = 0, maks = 0, ile = 0;
    const brzeg = brzegi(c.T, c.P.length / 3, c.P);
    let nb = 0, mb = 0;
    for (let i = 0; i < para.length; i++) { const j = para[i]; if (j < 0) continue; ile++;
      const d0 = (c.P[i * 3] - skoraR.P[j * 3]) * skoraR.N[j * 3] + (c.P[i * 3 + 1] - skoraR.P[j * 3 + 1]) * skoraR.N[j * 3 + 1] + (c.P[i * 3 + 2] - skoraR.P[j * 3 + 2]) * skoraR.N[j * 3 + 2];
      if (d0 < 0) continue; // para nie z tej strony
      const d = (g.P[i * 3] - skoraP.P[j * 3]) * skoraP.N[j * 3] + (g.P[i * 3 + 1] - skoraP.P[j * 3 + 1]) * skoraP.N[j * 3 + 1] + (g.P[i * 3 + 2] - skoraP.P[j * 3 + 2]) * skoraP.N[j * 3 + 2];
      if (d < -0.001) { n++; maks = Math.max(maks, -d); }
      if (brzeg[i] && d - d0 > 0.025) { nb++; mb = Math.max(mb, d - d0); }
    }
    przenik[tk] = { n, maksMm: +(maks * 1000).toFixed(1), udzial: ile ? n / ile : 0 }; szpary[tk] = { n: nb, maksMm: +(mb * 1000).toFixed(1) };
  }
  // ręce w koszulce: skóra ramion/dłoni (kość dominująca ręki) w bryle tułowia koszulki (wierzchołki koszulki z dominującą kością tułowia)
  const kn = m.J.skins[0].joints.map((j) => m.J.nodes[j].name ?? "");
  const dom = (c: Czesc, i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (c.W[i * 4 + k] > w) { w = c.W[i * 4 + k]; b = c.J[i * 4 + k]; } return kn[b]; };
  let rn = 0, rm = 0;
  for (const [tk, kosci] of [["Koszulka", /^(spine|pelvis|neck)/], ["Spodenki", /^(pelvis|thigh|spine_01)/]] as const) {
    const kosz = czesc(tk); if (!kosz) continue;
    const g = pz(tk), brz = brzegi(kosz.T, kosz.P.length / 3, kosz.P), tulow = (j: number) => !brz[j] && kosci.test(dom(kosz, j)); // bez wierzchołków brzegu (dłoń pod dołem koszulki to nie przenikanie)
    for (const nm of ["Przedramie", "Dlonie"]) { const c = czesc(nm); if (!c) continue; const p = pz(nm); // widoczna skóra ręki (pod rękawem ramię i tak przykryte)
      const reka = new Uint8Array(c.P.length / 3).map((_, i) => (KOSCI_REKI.test(dom(c, i)) ? 1 : 0));
      const Pr = p.P; const nn = najblizszy(Pr, g.P, 0.04, tulow);
      for (let i = 0; i < nn.length; i++) { if (!reka[i] || nn[i] < 0) continue; const j = nn[i];
        const d = (Pr[i * 3] - g.P[j * 3]) * g.N[j * 3] + (Pr[i * 3 + 1] - g.P[j * 3 + 1]) * g.N[j * 3 + 1] + (Pr[i * 3 + 2] - g.P[j * 3 + 2]) * g.N[j * 3 + 2];
        if (d < -0.003 && (tk !== "Koszulka" || Pr[i * 3 + 1] > g.P[j * 3 + 1] - 0.01)) { rn++; rm = Math.max(rm, -d); } }
    }
  }
  return { poza: klip ? `${klip}@${t}` : "spoczynek", cialo: etykieta, przenik, receWStroju: { n: rn, maksMm: +(rm * 1000).toFixed(1) }, szpary };
}
/** 2.1.20 (E2): szew kołnierz–szyja. Kołnierz 3D (kolnierzSzyja3d) łączy brzeg dekoltu koszulki ze skórą szyi — jest
 *  skórowany do obu, więc gdy brzeg i szyja rozchodzą się w ruchu, ściągacz się rozciąga (szpara / „piła”). Mierzy:
 *  promień brzegu dekoltu od osi szyi (spoczynek; > 8,5 cm = kołnierz wchodzi na barki), skok wysokości brzegu między sąsiednimi
 *  kierunkami (co 7,5°; schodki = poszarpany dół ściągacza) i przyrost odległości brzeg → najbliższa skóra szyi w pozie. */
export function szewKolnierza(m: Model, klip: string | null, t: number, morfy: Record<string, number>, abdukcja = 0): { rMaksMm: number; skokMm: number; rozejscieMm: number } {
  const ko = m.czesci.get("Koszulka")!, sk = m.czesci.get("Skora")!, M = macierzeKosci(m, klip, t, abdukcja);
  const brz = brzegi(ko.T, ko.P.length / 3, ko.P), cx = 0, cz = 0.02;
  const kn = m.J.skins[0].joints.map((j) => m.J.nodes[j].name ?? "");
  const dom = (c: Czesc, i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (c.W[i * 4 + k] > w) { w = c.W[i * 4 + k]; b = c.J[i * 4 + k]; } return kn[b]; };
  const ib: number[] = []; for (let i = 0; i < brz.length; i++) { const y = ko.P[i * 3 + 1], r = Math.hypot(ko.P[i * 3] - cx, ko.P[i * 3 + 2] - cz); if (brz[i] && y > 1.5 && r < 0.15) ib.push(i); }
  const NA = 48, yK = new Array<number>(NA).fill(NaN); let rMaks = 0;
  for (const i of ib) { const x = ko.P[i * 3], y = ko.P[i * 3 + 1], z = ko.P[i * 3 + 2], r = Math.hypot(x - cx, z - cz); rMaks = Math.max(rMaks, r);
    const k = Math.floor(((Math.atan2(x - cx, z - cz) + Math.PI) / (2 * Math.PI)) * NA) % NA; yK[k] = Number.isNaN(yK[k]) ? y : Math.max(yK[k], y); }
  let skok = 0; for (let k = 0; k < NA; k++) { const a = yK[k], b = yK[(k + 1) % NA]; if (!Number.isNaN(a) && !Number.isNaN(b)) skok = Math.max(skok, Math.abs(a - b)); }
  const szyja: number[] = []; for (let j = 0; j < sk.P.length / 3; j++) { const y = sk.P[j * 3 + 1]; if (y > 1.58 && y < 1.68 && Math.hypot(sk.P[j * 3] - cx, sk.P[j * 3 + 2] - cz) < 0.09 && /^(neck|head|spine_03)/.test(dom(sk, j))) szyja.push(j); }
  const Ko = pozujCzesc(ko, M, morfy).P, Sk = pozujCzesc(sk, M, morfy).P, Ko0 = pozujCzesc(ko, macierzeKosci(m, null, 0, abdukcja), morfy).P, Sk0 = pozujCzesc(sk, macierzeKosci(m, null, 0, abdukcja), morfy).P;
  const najS = (P: Float32Array, S: Float32Array, i: number) => { let d = 1e9; for (const j of szyja) d = Math.min(d, (P[i * 3] - S[j * 3]) ** 2 + (P[i * 3 + 1] - S[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - S[j * 3 + 2]) ** 2); return Math.sqrt(d); };
  let roz = 0; for (const i of ib) roz = Math.max(roz, najS(Ko, Sk, i) - najS(Ko0, Sk0, i));
  return { rMaksMm: +(rMaks * 1000).toFixed(1), skokMm: +(skok * 1000).toFixed(1), rozejscieMm: +(roz * 1000).toFixed(1) };
}
function lacz3(a: Float32Array[]) { const n = a.reduce((s, x) => s + x.length, 0), o = new Float32Array(n); let k = 0; for (const x of a) { o.set(x, k); k += x.length; } return o; }
function brzegi(T: Uint32Array, n: number, P: Float32Array): Uint8Array {
  // brzeg = krawędź z jednym trójkątem (po spawaniu pozycji)
  const id = new Int32Array(n), mapa = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${P[i * 3].toFixed(5)},${P[i * 3 + 1].toFixed(5)},${P[i * 3 + 2].toFixed(5)}`; id[i] = mapa.get(k) ?? (mapa.set(k, i), i); }
  const E = new Map<string, number>();
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[T[t + e]], b = id[T[t + (e + 1) % 3]]; const k = a < b ? `${a}_${b}` : `${b}_${a}`; E.set(k, (E.get(k) ?? 0) + 1); }
  const kraw = new Uint8Array(n); for (const [k, c] of E) if (c === 1) { const [a, b] = k.split("_").map(Number); kraw[a] = 1; kraw[b] = 1; }
  return Uint8Array.from({ length: n }, (_, i) => kraw[id[i]]);
}

/** 12 póz ruchu (klipy gry, chwila w s) i typy ciała (morfy budowy) — zestaw strażnika. */
export const POZY: [string | null, number][] = [[null, 0], ["stoi", 0.5], ["trucht", 0.25], ["sprint", 0.15], ["sprint", 0.4], ["strzal", 0.35], ["wslizg", 0.5], ["radoscSkok", 0.4], ["radoscPiesc", 0.6], ["paradaWysokaL", 0.4], ["glowka", 0.3], ["hamowanie", 0.3], ["lezy", 0.5]];
export const CIALA: [string, Record<string, number>][] = [["przeciętny", {}], ["masywny", { c_waga: 1, c_brzuch: 0.6 }], ["szczupły", { c_chudy: 1 }], ["umięśniony", { c_miesnie: 1, c_barki: 0.6 }], ["starszy", { stary: 0.6, c_waga: 0.3 }]];
