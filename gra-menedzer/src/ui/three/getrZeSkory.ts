// 2.1.27 [postac] (G135 cz. 5, wymóg gracza): getr postaci 4K to JEDEN jednolity kawałek materiału od kostki do górnego brzegu,
// wszędzie tej samej grubości. Dotąd: siatka modelu „Getry” (637 wierzchołków, szeroka tuba 6 mm nad skórą, mankiet) + dzianina
// malowana na skórze nad kolanem — wyglądało jak dwa elementy (gruby na łydce, cienki na kolanie), stopień w połowie kolana.
// Teraz getr budujemy z powierzchni nogi: trójkąty skóry LOD 0 (kolano zagęszczone — skoraKolana.ts) od dołu siatki getra modelu
// do GORA_SIATKI, każdy wierzchołek odsunięty o ODSTEP wzdłuż zespawanej normalnej skóry. Wagi kości i wszystkie delty morfów
// (budowa z DNA) — dokładnie jak skóra pod spodem: materiał naciąga się na rzepce razem ze skórą i nic nie przebija. UV (splot
// dzianiny) ciągłe: kąt wokół osi nogi i wysokość — splot ten sam od kostki do brzegu. Widoczna wysokość (do kolana / nad kolano / opuszczony) to próg
// shadera getra (uProg, odrzucenie nad nim), a skóra pod getrem jest ukryta (bielizna3d, uGetUkryj) — jedna warstwa, równy brzeg.
import * as THREE from "three";

/** Odstęp dzianiny od skóry (m) — ta sama grubość na całej długości (poza wypukłością płytki ochraniacza z shadera getra). */
export const ODSTEP_GETRA = 0.0025;
/** Najwyższy możliwy brzeg getra (nad kolano 0,62–0,64 m) + zapas. */
export const GORA_SIATKI = 0.66;
const X_NOGI = 0.3;
const GOTOWE = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry | null>();

type A = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const kop = (a: A, n: number) => { const o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = a.getComponent(i, k); return o; };

/** Geometria getra z powierzchni nogi (wspólna dla wszystkich postaci z tą samą skórą). null — brak danych (zostaje getr modelu). */
export function getrZeSkory(skora: THREE.SkinnedMesh, getr: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const sg = skora.geometry, gg = getr.geometry;
  if (GOTOWE.has(sg)) return GOTOWE.get(sg)!;
  const wynik = zbuduj(sg, gg); GOTOWE.set(sg, wynik); return wynik;
}

function zbuduj(sg: THREE.BufferGeometry, gg: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const SPa = sg.getAttribute("position"), SNa = sg.getAttribute("normal"), SUa = sg.getAttribute("skinIndex"), SWa = sg.getAttribute("skinWeight"), SI = sg.getIndex();
  const GPa = gg.getAttribute("position");
  if (!SPa || !SNa || !SUa || !SWa || !SI || !GPa) return null;
  const SP = kop(SPa, 3), SN = kop(SNa, 3);
  let yMin = 9; for (let i = 0; i < GPa.count; i++) yMin = Math.min(yMin, GPa.getY(i)); // dół = dół siatki getra modelu (pod butem / skarpetą)
  // trójkąty skóry nóg w pasie getra
  const wPasie = (i: number) => Math.abs(SP[i * 3]) < X_NOGI && Math.abs(SP[i * 3]) > 0.01;
  const tri: number[] = [];
  for (let t = 0; t < SI.count; t += 3) { const a = SI.getX(t), b = SI.getX(t + 1), c = SI.getX(t + 2); if (!wPasie(a) || !wPasie(b) || !wPasie(c)) continue;
    const ya = SP[a * 3 + 1], yb = SP[b * 3 + 1], yc = SP[c * 3 + 1]; if (Math.max(ya, yb, yc) < yMin || Math.min(ya, yb, yc) > GORA_SIATKI) continue;
    if (Math.sign(SP[a * 3]) !== Math.sign(SP[b * 3]) || Math.sign(SP[a * 3]) !== Math.sign(SP[c * 3])) continue; tri.push(a, b, c); }
  if (tri.length < 300) return null;
  const mapa = new Map<number, number>(), stare: number[] = []; for (const v of tri) if (!mapa.has(v)) { mapa.set(v, stare.length); stare.push(v); }
  const n = stare.length;
  // normalne zespawane po położeniu (szwy UV skóry) — odsunięcie bez szczelin
  const klucz = (i: number) => `${Math.round(SP[i * 3] * 1e5)},${Math.round(SP[i * 3 + 1] * 1e5)},${Math.round(SP[i * 3 + 2] * 1e5)}`;
  const sumN = new Map<string, THREE.Vector3>(); for (const i of stare) { const k = klucz(i); (sumN.get(k) ?? sumN.set(k, new THREE.Vector3()).get(k)!).add(new THREE.Vector3(SN[i * 3], SN[i * 3 + 1], SN[i * 3 + 2])); }
  const oP = new Float32Array(n * 3), oN = new Float32Array(n * 3), oUV = new Float32Array(n * 2);
  const oSI = new (SUa.array.constructor as { new (n: number): Uint16Array })(n * 4), oSW = new Float32Array(n * 4);
  const nn = new THREE.Vector3();
  stare.forEach((i, k) => { nn.copy(sumN.get(klucz(i))!).normalize();
    oP[k * 3] = SP[i * 3] + nn.x * ODSTEP_GETRA; oP[k * 3 + 1] = SP[i * 3 + 1] + nn.y * ODSTEP_GETRA; oP[k * 3 + 2] = SP[i * 3 + 2] + nn.z * ODSTEP_GETRA; oN.set([nn.x, nn.y, nn.z], k * 3);
    for (let j = 0; j < 4; j++) { oSI[k * 4 + j] = SUa.getComponent(i, j); oSW[k * 4 + j] = SWa.getComponent(i, j); } });
  // UV: splot dzianiny (mapy normalna / AO / szorstkość getra powtarzane ×34, bez nadruków) — ciągły na całej długości:
  // U = kąt wokół osi nogi (7 powtórzeń splotu na obwód, szew po wewnętrznej stronie nogi), V = wysokość (gęstość jak siatka
  // modelu: ~1 jednostka V na metr). Wierzchołki trójkątów na szwie zdublowane (U + pełny obwód) — bez ściśniętego splotu.
  const KY = 0.002, srS = new Map<number, [number, number, number]>();
  for (const i of stare) { const kk = Math.round(SP[i * 3 + 1] / KY) * (SP[i * 3] > 0 ? 1 : -1); const c = srS.get(kk) ?? [0, 0, 0]; c[0] += SP[i * 3]; c[1] += SP[i * 3 + 2]; c[2]++; srS.set(kk, c); }
  const srodek = (y: number, zn: number): [number, number] => { let x = 0, z = 0, m = 0; const k0 = Math.round(y / KY); for (let d = -8; d <= 8; d++) { const c = srS.get((k0 + d) * zn); if (c) { x += c[0]; z += c[1]; m += c[2]; } } return m ? [x / m, z / m] : [0.17 * zn, 0]; };
  const U_OBWOD = 7 / 34, V_NA_M = 1.0;
  stare.forEach((i, k) => { const zn = SP[i * 3] > 0 ? 1 : -1, y = SP[i * 3 + 1], [cx, cz] = srodek(y, zn);
    const kat = Math.atan2(SP[i * 3 + 2] - cz, (SP[i * 3] - cx) * zn); // 0 = zewnętrzna strona nogi, ±π = wewnętrzna (szew)
    oUV[k * 2] = ((kat + Math.PI) / (2 * Math.PI)) * U_OBWOD; oUV[k * 2 + 1] = y * V_NA_M; });
  const dodatkowe: number[] = []; // [indeks lokalny źródła] dla duplikatów
  const idx = tri.map((v) => mapa.get(v)!);
  for (let t = 0; t < idx.length; t += 3) { const u = [0, 1, 2].map((j) => oUV[idx[t + j] * 2]); if (Math.max(...u) - Math.min(...u) < U_OBWOD / 2) continue;
    for (let j = 0; j < 3; j++) if (u[j] < U_OBWOD / 2) { dodatkowe.push(idx[t + j]); idx[t + j] = n + dodatkowe.length - 1; } }
  const n2 = n + dodatkowe.length, src = [...stare, ...dodatkowe.map((k) => stare[k])];
  const ext = <T extends Float32Array | Uint16Array>(a: T, c: number, Typ: { new (n: number): T }) => { const o = new Typ(n2 * c); o.set(a); dodatkowe.forEach((k, j) => { for (let q = 0; q < c; q++) o[(n + j) * c + q] = a[k * c + q]; }); return o; };
  const fP = ext(oP, 3, Float32Array), fN = ext(oN, 3, Float32Array), fUV = ext(oUV, 2, Float32Array), fSW = ext(oSW, 4, Float32Array);
  const fSI = ext(oSI, 4, oSI.constructor as { new (n: number): Uint16Array });
  dodatkowe.forEach((_, j) => { fUV[(n + j) * 2] += U_OBWOD; });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(fP, 3)); g.setAttribute("normal", new THREE.BufferAttribute(fN, 3)); g.setAttribute("uv", new THREE.BufferAttribute(fUV, 2));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(fSI, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(fSW, 4));
  const mp = (sg.morphAttributes.position ?? []) as A[];
  if (mp.length) { g.morphAttributes.position = mp.map((m) => { const o = new Float32Array(n2 * 3); src.forEach((i, k) => { o[k * 3] = m.getX(i); o[k * 3 + 1] = m.getY(i); o[k * 3 + 2] = m.getZ(i); }); const b = new THREE.BufferAttribute(o, 3); b.name = m.name; return b; }); g.morphTargetsRelative = sg.morphTargetsRelative; }
  const mn = (sg.morphAttributes.normal ?? []) as A[];
  if (mn.length) g.morphAttributes.normal = mn.map((m) => { const o = new Float32Array(n2 * 3); src.forEach((i, k) => { o[k * 3] = m.getX(i); o[k * 3 + 1] = m.getY(i); o[k * 3 + 2] = m.getZ(i); }); const b = new THREE.BufferAttribute(o, 3); b.name = m.name; return b; });
  g.setIndex(idx);
  // normalne z powierzchni getra (pole trójkątów, spawane po położeniu): zagęszczone kolano skóry ma punkty PN z uśrednionymi
  // normalnymi — na gładkiej dzianinie widać by było grudki
  { const sumG = new Map<string, THREE.Vector3>(), kl = (i: number) => `${Math.round(fP[i * 3] * 1e5)},${Math.round(fP[i * 3 + 1] * 1e5)},${Math.round(fP[i * 3 + 2] * 1e5)}`;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3();
    for (let t = 0; t < idx.length; t += 3) { a.fromArray(fP, idx[t] * 3); b.fromArray(fP, idx[t + 1] * 3); c.fromArray(fP, idx[t + 2] * 3); fn.subVectors(c, b).cross(a.clone().sub(b));
      for (let j = 0; j < 3; j++) { const k = kl(idx[t + j]); (sumG.get(k) ?? sumG.set(k, new THREE.Vector3()).get(k)!).add(fn); } }
    for (let i = 0; i < n2; i++) { const v = sumG.get(kl(i)); if (!v || v.lengthSq() < 1e-14) continue; v.normalize(); fN[i * 3] = v.x; fN[i * 3 + 1] = v.y; fN[i * 3 + 2] = v.z; } }
  g.userData = { ...gg.userData, skoraPod: true, zeSkory: true, krzywiznaDo: 9 };
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
