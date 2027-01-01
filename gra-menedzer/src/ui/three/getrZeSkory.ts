// 2.1.27 [postac] (G135 cz. 5, wymóg gracza): getr postaci 4K to JEDEN jednolity kawałek materiału od kostki do górnego brzegu,
// wszędzie tej samej grubości. Dotąd: siatka modelu „Getry” (637 wierzchołków, szeroka tuba 6 mm nad skórą, mankiet) + dzianina
// malowana na skórze nad kolanem — wyglądało jak dwa elementy (gruby na łydce, cienki na kolanie), stopień w połowie kolana.
// Teraz getr budujemy z powierzchni nogi: trójkąty skóry LOD 0 (kolano zagęszczone — skoraKolana.ts) od dołu siatki getra modelu
// do GORA_SIATKI, każdy wierzchołek odsunięty o ODSTEP wzdłuż zespawanej normalnej skóry. Wagi kości i wszystkie delty morfów
// (budowa z DNA) — dokładnie jak skóra pod spodem: materiał naciąga się na rzepce razem ze skórą i nic nie przebija. UV (splot
// dzianiny) ciągłe: kąt wokół osi nogi i wysokość — splot ten sam od kostki do brzegu. Widoczna wysokość (do kolana / nad kolano / opuszczony) to próg
// shadera getra (uProg, odrzucenie nad nim), a skóra pod getrem jest ukryta (bielizna3d, uGetUkryj) — jedna warstwa, równy brzeg.
import { pora, oddechKroku, poraP, miejsce, petlaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce();
import * as THREE from "three";
import { morfyCiala } from "./twarzMeczu/ksztaltTwarzy4k";

/** Odstęp dzianiny od skóry (m) — ta sama grubość na całej długości (poza wypukłością płytki ochraniacza z shadera getra). */
export const ODSTEP_GETRA = 0.0025;
/** Najwyższy możliwy brzeg getra (nad kolano 0,62–0,64 m) + zapas. */
export const GORA_SIATKI = 0.66;
const X_NOGI = 0.3;
const GOTOWE = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry | null>();

type A = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const kop = (a: A, n: number) => { const o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = a.getComponent(i, k); return o; };

/** Geometria getra z powierzchni nogi (wspólna dla wszystkich postaci z tą samą skórą). null — brak danych (zostaje getr modelu). */
export function getrZeSkory(skora: THREE.SkinnedMesh, getr: THREE.SkinnedMesh, udo?: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const sg = skora.geometry, gg = getr.geometry;
  if (GOTOWE.has(sg)) return GOTOWE.get(sg)!;
  const wynik = zbuduj(udo ? zUdem(sg, udo.geometry) : sg, gg); GOTOWE.set(sg, wynik); return wynik;
}
/** getrZeSkory w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function getrZeSkoryKroki(skora: THREE.SkinnedMesh, getr: THREE.SkinnedMesh, udo?: THREE.SkinnedMesh): Promise<THREE.BufferGeometry | null> {
  const sg = skora.geometry, gg = getr.geometry;
  if (pora()) await oddechKroku(); if (GOTOWE.has(sg)) return GOTOWE.get(sg)!;
  if (pora()) await oddechKroku(); const wynik = (await zbudujKroki(udo ? zUdem(sg, udo.geometry) : sg, gg)); if (pora()) await oddechKroku(); GOTOWE.set(sg, wynik); if (pora()) await oddechKroku(); return wynik;
}
/** 2.2.0 UBIÓR: siatka „Skora” kończy się na 0,62 m (wyżej udo rysuje osobna część „Lajkry” — bez lajkr jest skórą), a getr „nad
 *  kolano” sięga 0,62–0,64 m: getr urywał się na granicy siatek i nad brzegiem zostawał czarny pas (skóra ukryta, getra brak).
 *  Źródłem getra są więc obie części razem (te same kości i morfy; wierzchołki granicy leżą w tych samych punktach). */
function zUdem(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const NAZWY = ["position", "normal", "skinIndex", "skinWeight"], ma = morfyCiala(a.morphAttributes.position ?? []), mb = b.morphAttributes.position ?? [];
  if (!a.index || !b.index || NAZWY.some((n) => !b.getAttribute(n)) || ma.length !== mb.length || ma.some((m, i) => m.name !== mb[i].name)) return a;
  const zl = (x: A, y: A): THREE.BufferAttribute => { const c = x.itemSize, o = new (x.normalized ? Float32Array : (x.array.constructor as { new (n: number): Float32Array }))((x.count + y.count) * c); for (let i = 0; i < x.count; i++) for (let k = 0; k < c; k++) o[i * c + k] = x.getComponent(i, k); for (let i = 0; i < y.count; i++) for (let k = 0; k < c; k++) o[(x.count + i) * c + k] = y.getComponent(i, k); const w = new THREE.BufferAttribute(o, c); w.name = x.name; return w; };
  const g = new THREE.BufferGeometry(), n = a.getAttribute("position").count; for (const nz of NAZWY) g.setAttribute(nz, zl(a.getAttribute(nz) as A, b.getAttribute(nz) as A));
  g.morphAttributes.position = ma.map((m, i) => zl(m as A, mb[i] as A)); g.morphTargetsRelative = a.morphTargetsRelative;
  const na = a.morphAttributes.normal ?? [], nb = b.morphAttributes.normal ?? []; if (na.length && na.length === nb.length) g.morphAttributes.normal = na.map((m, i) => zl(m as A, nb[i] as A));
  g.setIndex([...Array.from(a.index.array as ArrayLike<number>), ...Array.from(b.index.array as ArrayLike<number>, (i) => i + n)]); return g;
}

/** Ile skarpety wchodzi pod getr cięty (m) i odstęp tej części od skóry (getr leży 2,5 mm nad skórą, przy brzegu szerzej). */
const POD_GETREM = [0.003, 0.014, 0.024, 0.034], ODSTEP_SKARPETY = 0.0002; // rzędy: od razu przy skórze, potem w górę — brzeg getra zawsze na wierzchu
const SKARPETY = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** 2.2.0 UBIÓR: skarpeta kończyła się dokładnie na linii cięcia getra (obie siatki stykały się postrzępionym brzegiem) — przy zgiętej
 *  kostce i na innej budowie robiła się szpara ze skórą albo czarny pas. Górny brzeg skarpety przedłużony o 3,4 cm pod getr (14 mm bywało na styk przy zgiętej kostce): pas od
 *  otwartych krawędzi do powierzchni łydki, wagi i morfy z najbliższego trójkąta skóry (idzie za łydką razem z getrem). */
export function skarpetaPodGetrem(sk: THREE.BufferGeometry, skora: THREE.BufferGeometry): THREE.BufferGeometry {
  const got = SKARPETY.get(sk); if (got) return got; SKARPETY.set(sk, sk);
  const P = sk.getAttribute("position") as A, I = sk.index, SP = skora.getAttribute("position") as A, SI = skora.index, SN = skora.getAttribute("normal") as A, SU = skora.getAttribute("skinIndex") as A, SW = skora.getAttribute("skinWeight") as A;
  if (!I || !SI || !SN || !SU || !SW) return sk;
  const kl = (i: number) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`;
  const kr = new Map<string, [number, number, number]>(); // krawędź → [a, b, ile trójkątów]
  for (let t = 0; t < I.count; t += 3) for (let j = 0; j < 3; j++) { const a = I.getX(t + j), b = I.getX(t + (j + 1) % 3), ka = kl(a), kb = kl(b); if (ka === kb) continue; const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; const w = kr.get(k); if (w) w[2]++; else kr.set(k, [a, b, 1]); }
  const brzeg = [...kr.values()].filter(([a, b, n]) => n === 1 && P.getY(a) > 0.17 && P.getY(b) > 0.17); if (brzeg.length < 8) return sk;
  const tr: { v: number[]; t: THREE.Triangle; zn: number }[] = [], w3 = (i: number) => new THREE.Vector3(SP.getX(i), SP.getY(i), SP.getZ(i));
  for (let t = 0; t < SI.count; t += 3) { const v = [SI.getX(t), SI.getX(t + 1), SI.getX(t + 2)], y = v.map((i) => SP.getY(i)); if (Math.min(...y) > 0.26 || Math.abs(SP.getX(v[0])) > X_NOGI) continue; const T = new THREE.Triangle(w3(v[0]), w3(v[1]), w3(v[2])); if (T.getArea() > 1e-10) tr.push({ v, t: T, zn: Math.sign(T.a.x) }); }
  if (tr.length < 8) return sk;
  const n = P.count, nowe = new Map<string, number>(), zr: { od: number; v: number[]; b: THREE.Vector3; p: THREE.Vector3; n: THREE.Vector3 }[] = [], p = new THREE.Vector3(), q = new THREE.Vector3();
  const gora = (i: number, rz: number): number => { const k = `${kl(i)}|${rz}`, j = nowe.get(k); if (j !== undefined) return j; p.set(P.getX(i), P.getY(i) + POD_GETREM[rz], P.getZ(i)); let best = 9, naj = tr[0], qn = new THREE.Vector3();
    for (const x of tr) { if (x.zn !== Math.sign(p.x)) continue; x.t.closestPointToPoint(p, q); const d = q.distanceToSquared(p); if (d < best) { best = d; naj = x; qn = q.clone(); } }
    const b = naj.t.getBarycoord(qn, new THREE.Vector3()) ?? new THREE.Vector3(1, 0, 0), bw = [b.x, b.y, b.z], nn = new THREE.Vector3(); naj.v.forEach((v, r) => nn.add(new THREE.Vector3(SN.getX(v), SN.getY(v), SN.getZ(v)).multiplyScalar(bw[r]))); nn.normalize();
    zr.push({ od: i, v: naj.v, b, p: qn.addScaledVector(nn, ODSTEP_SKARPETY), n: nn }); nowe.set(k, n + zr.length - 1); return n + zr.length - 1; };
  const idx = Array.from(I.array as ArrayLike<number>); for (const [a, b] of brzeg) { let pa = a, pb = b; for (let rz = 0; rz < POD_GETREM.length; rz++) { const ga = gora(a, rz), gb = gora(b, rz); idx.push(pb, pa, ga, pb, ga, gb); pa = ga; pb = gb; } }
  const g = new THREE.BufferGeometry(); g.name = sk.name; g.userData = { ...sk.userData, podGetrem: true };
  const bw = (z: (typeof zr)[number], r: number) => (r === 0 ? z.b.x : r === 1 ? z.b.y : z.b.z);
  for (const [nz, a0] of Object.entries(sk.attributes)) { const a = a0 as A, c = a.itemSize, o = new (a.normalized ? Float32Array /* getComponent zwraca wartości po normalizacji */ : (a.array.constructor as { new (n: number): Float32Array }))((n + zr.length) * c); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) o[i * c + k] = a.getComponent(i, k);
    zr.forEach((z, j) => { for (let k = 0; k < c; k++) o[(n + j) * c + k] = nz === "position" ? z.p.getComponent(k) : nz === "normal" ? z.n.getComponent(k) : a.getComponent(z.od, k); });
    g.setAttribute(nz, new THREE.BufferAttribute(o, c)); }
  // wagi kości: mieszanka trójkąta skóry pod brzegiem
  { const U = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); zr.forEach((z, j) => { const m = new Map<number, number>(); z.v.forEach((v, r) => { for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k) * bw(z, r); if (w > 0) m.set(SU.getComponent(v, k), (m.get(SU.getComponent(v, k)) ?? 0) + w); } });
    const top = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = top.reduce((x, y) => x + y[1], 0) || 1; for (let k = 0; k < 4; k++) { U.setComponent(n + j, k, top[k]?.[0] ?? 0); W.setComponent(n + j, k, (top[k]?.[1] ?? 0) / s); } }); }
  const mor = (kt: "position" | "normal") => { const M = (sk.morphAttributes[kt] ?? []) as A[], S = morfyCiala((skora.morphAttributes[kt] ?? []) as A[]); if (!M.length || S.length !== M.length) return M.length ? false : true;
    g.morphAttributes[kt] = M.map((m, i) => { const o = new Float32Array((n + zr.length) * 3); for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) o[v * 3 + k] = m.getComponent(v, k); zr.forEach((z, j) => { for (let k = 0; k < 3; k++) { let x = 0; z.v.forEach((v, r) => { x += S[i].getComponent(v, k) * bw(z, r); }); o[(n + j) * 3 + k] = x; } }); const b = new THREE.BufferAttribute(o, 3); b.name = m.name; return b; }); return true; };
  if (!mor("position") || !mor("normal")) return sk;
  g.morphTargetsRelative = sk.morphTargetsRelative; g.setIndex(idx); g.computeBoundingBox(); g.computeBoundingSphere(); SKARPETY.set(sk, g); return g;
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
  const mp = morfyCiala((sg.morphAttributes.position ?? []) as A[]);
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
/** zbuduj w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zbudujKroki(sg: THREE.BufferGeometry, gg: THREE.BufferGeometry): Promise<THREE.BufferGeometry | null> {
  const SPa = sg.getAttribute("position"), SNa = sg.getAttribute("normal"), SUa = sg.getAttribute("skinIndex"), SWa = sg.getAttribute("skinWeight"), SI = sg.getIndex();
  if (pora()) await oddechKroku(); const GPa = gg.getAttribute("position");
  if (pora()) await oddechKroku(); if (!SPa || !SNa || !SUa || !SWa || !SI || !GPa) return null;
  if (pora()) await oddechKroku(); const SP = kop(SPa, 3), SN = kop(SNa, 3);
  if (pora()) await oddechKroku(); let yMin = 9; if (pora()) await oddechKroku(); for (let i = 0; i < GPa.count; i++) { if (poraP(kL0_)) await oddechKroku(); yMin = Math.min(yMin, GPa.getY(i)); } // dół = dół siatki getra modelu (pod butem / skarpetą)
  // trójkąty skóry nóg w pasie getra
  if (pora()) await oddechKroku(); const wPasie = (i: number) => Math.abs(SP[i * 3]) < X_NOGI && Math.abs(SP[i * 3]) > 0.01;
  if (pora()) await oddechKroku(); const tri: number[] = [];
  if (pora()) await oddechKroku(); for (let t = 0; t < SI.count; t += 3) { if (poraP(kL5_)) await oddechKroku();  const a = SI.getX(t), b = SI.getX(t + 1), c = SI.getX(t + 2); if (poraP(kL1_)) await oddechKroku(); if (!wPasie(a) || !wPasie(b) || !wPasie(c)) continue;
    const ya = SP[a * 3 + 1], yb = SP[b * 3 + 1], yc = SP[c * 3 + 1]; if (poraP(kL2_)) await oddechKroku(); if (Math.max(ya, yb, yc) < yMin || Math.min(ya, yb, yc) > GORA_SIATKI) continue;
    if (poraP(kL3_)) await oddechKroku(); if (Math.sign(SP[a * 3]) !== Math.sign(SP[b * 3]) || Math.sign(SP[a * 3]) !== Math.sign(SP[c * 3])) continue; if (poraP(kL4_)) await oddechKroku(); tri.push(a, b, c); }
  if (pora()) await oddechKroku(); if (tri.length < 300) return null;
  if (pora()) await oddechKroku(); const mapa = new Map<number, number>(), stare: number[] = []; if (pora()) await oddechKroku(); for (const v of tri) { if (poraP(kL7_)) await oddechKroku(); if (!mapa.has(v)) { mapa.set(v, stare.length); if (poraP(kL6_)) await oddechKroku(); stare.push(v); } }
  if (pora()) await oddechKroku(); const n = stare.length;
  // normalne zespawane po położeniu (szwy UV skóry) — odsunięcie bez szczelin
  if (pora()) await oddechKroku(); const klucz = (i: number) => `${Math.round(SP[i * 3] * 1e5)},${Math.round(SP[i * 3 + 1] * 1e5)},${Math.round(SP[i * 3 + 2] * 1e5)}`;
  if (pora()) await oddechKroku(); const sumN = new Map<string, THREE.Vector3>(); if (pora()) await oddechKroku(); for (const i of stare) { if (poraP(kL9_)) await oddechKroku();  const k = klucz(i); if (poraP(kL8_)) await oddechKroku(); (sumN.get(k) ?? sumN.set(k, new THREE.Vector3()).get(k)!).add(new THREE.Vector3(SN[i * 3], SN[i * 3 + 1], SN[i * 3 + 2])); }
  if (pora()) await oddechKroku(); const oP = new Float32Array(n * 3), oN = new Float32Array(n * 3), oUV = new Float32Array(n * 2);
  if (pora()) await oddechKroku(); const oSI = new (SUa.array.constructor as { new (n: number): Uint16Array })(n * 4), oSW = new Float32Array(n * 4);
  if (pora()) await oddechKroku(); const nn = new THREE.Vector3();
  if (pora()) await oddechKroku(); (await petlaPo(stare, (i, k) => { nn.copy(sumN.get(klucz(i))!).normalize();
    oP[k * 3] = SP[i * 3] + nn.x * ODSTEP_GETRA; oP[k * 3 + 1] = SP[i * 3 + 1] + nn.y * ODSTEP_GETRA; oP[k * 3 + 2] = SP[i * 3 + 2] + nn.z * ODSTEP_GETRA; oN.set([nn.x, nn.y, nn.z], k * 3);
    for (let j = 0; j < 4; j++) { oSI[k * 4 + j] = SUa.getComponent(i, j); oSW[k * 4 + j] = SWa.getComponent(i, j); } }, kL10_));
  // UV: splot dzianiny (mapy normalna / AO / szorstkość getra powtarzane ×34, bez nadruków) — ciągły na całej długości:
  // U = kąt wokół osi nogi (7 powtórzeń splotu na obwód, szew po wewnętrznej stronie nogi), V = wysokość (gęstość jak siatka
  // modelu: ~1 jednostka V na metr). Wierzchołki trójkątów na szwie zdublowane (U + pełny obwód) — bez ściśniętego splotu.
  if (pora()) await oddechKroku(); const KY = 0.002, srS = new Map<number, [number, number, number]>();
  if (pora()) await oddechKroku(); for (const i of stare) { if (poraP(kL13_)) await oddechKroku();  const kk = Math.round(SP[i * 3 + 1] / KY) * (SP[i * 3] > 0 ? 1 : -1); if (poraP(kL11_)) await oddechKroku(); const c = srS.get(kk) ?? [0, 0, 0]; c[0] += SP[i * 3]; c[1] += SP[i * 3 + 2]; c[2]++; if (poraP(kL12_)) await oddechKroku(); srS.set(kk, c); }
  if (pora()) await oddechKroku(); const srodek = (y: number, zn: number): [number, number] => { let x = 0, z = 0, m = 0; const k0 = Math.round(y / KY); for (let d = -8; d <= 8; d++) { const c = srS.get((k0 + d) * zn); if (c) { x += c[0]; z += c[1]; m += c[2]; } } return m ? [x / m, z / m] : [0.17 * zn, 0]; };
  if (pora()) await oddechKroku(); const U_OBWOD = 7 / 34, V_NA_M = 1.0;
  if (pora()) await oddechKroku(); (await petlaPo(stare, (i, k) => { const zn = SP[i * 3] > 0 ? 1 : -1, y = SP[i * 3 + 1], [cx, cz] = srodek(y, zn);
    const kat = Math.atan2(SP[i * 3 + 2] - cz, (SP[i * 3] - cx) * zn); // 0 = zewnętrzna strona nogi, ±π = wewnętrzna (szew)
    oUV[k * 2] = ((kat + Math.PI) / (2 * Math.PI)) * U_OBWOD; oUV[k * 2 + 1] = y * V_NA_M; }, kL14_));
  if (pora()) await oddechKroku(); const dodatkowe: number[] = []; // [indeks lokalny źródła] dla duplikatów
  if (pora()) await oddechKroku(); const idx = tri.map((v) => mapa.get(v)!);
  if (pora()) await oddechKroku(); for (let t = 0; t < idx.length; t += 3) { if (poraP(kL17_)) await oddechKroku();  const u = [0, 1, 2].map((j) => oUV[idx[t + j] * 2]); if (poraP(kL15_)) await oddechKroku(); if (Math.max(...u) - Math.min(...u) < U_OBWOD / 2) continue;
    if (poraP(kL16_)) await oddechKroku(); for (let j = 0; j < 3; j++) if (u[j] < U_OBWOD / 2) { dodatkowe.push(idx[t + j]); idx[t + j] = n + dodatkowe.length - 1; } }
  if (pora()) await oddechKroku(); const n2 = n + dodatkowe.length, src = [...stare, ...dodatkowe.map((k) => stare[k])];
  if (pora()) await oddechKroku(); const ext = <T extends Float32Array | Uint16Array>(a: T, c: number, Typ: { new (n: number): T }) => { const o = new Typ(n2 * c); o.set(a); dodatkowe.forEach((k, j) => { for (let q = 0; q < c; q++) o[(n + j) * c + q] = a[k * c + q]; }); return o; };
  if (pora()) await oddechKroku(); const fP = ext(oP, 3, Float32Array), fN = ext(oN, 3, Float32Array), fUV = ext(oUV, 2, Float32Array), fSW = ext(oSW, 4, Float32Array);
  if (pora()) await oddechKroku(); const fSI = ext(oSI, 4, oSI.constructor as { new (n: number): Uint16Array });
  if (pora()) await oddechKroku(); (await petlaPo(dodatkowe, (_, j) => { fUV[(n + j) * 2] += U_OBWOD; }, kL18_));
  if (pora()) await oddechKroku(); const g = new THREE.BufferGeometry();
  if (pora()) await oddechKroku(); g.setAttribute("position", new THREE.BufferAttribute(fP, 3)); if (pora()) await oddechKroku(); g.setAttribute("normal", new THREE.BufferAttribute(fN, 3)); if (pora()) await oddechKroku(); g.setAttribute("uv", new THREE.BufferAttribute(fUV, 2));
  if (pora()) await oddechKroku(); g.setAttribute("skinIndex", new THREE.BufferAttribute(fSI, 4)); if (pora()) await oddechKroku(); g.setAttribute("skinWeight", new THREE.BufferAttribute(fSW, 4));
  if (pora()) await oddechKroku(); const mp = morfyCiala((sg.morphAttributes.position ?? []) as A[]);
  if (pora()) await oddechKroku(); if (mp.length) { if (pora()) await oddechKroku(); g.morphAttributes.position = mp.map((m) => { const o = new Float32Array(n2 * 3); src.forEach((i, k) => { o[k * 3] = m.getX(i); o[k * 3 + 1] = m.getY(i); o[k * 3 + 2] = m.getZ(i); }); const b = new THREE.BufferAttribute(o, 3); b.name = m.name; return b; }); if (pora()) await oddechKroku(); g.morphTargetsRelative = sg.morphTargetsRelative; }
  if (pora()) await oddechKroku(); const mn = (sg.morphAttributes.normal ?? []) as A[];
  if (pora()) await oddechKroku(); if (mn.length) g.morphAttributes.normal = mn.map((m) => { const o = new Float32Array(n2 * 3); src.forEach((i, k) => { o[k * 3] = m.getX(i); o[k * 3 + 1] = m.getY(i); o[k * 3 + 2] = m.getZ(i); }); const b = new THREE.BufferAttribute(o, 3); b.name = m.name; return b; });
  if (pora()) await oddechKroku(); g.setIndex(idx);
  // normalne z powierzchni getra (pole trójkątów, spawane po położeniu): zagęszczone kolano skóry ma punkty PN z uśrednionymi
  // normalnymi — na gładkiej dzianinie widać by było grudki
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const sumG = new Map<string, THREE.Vector3>(), kl = (i: number) => `${Math.round(fP[i * 3] * 1e5)},${Math.round(fP[i * 3 + 1] * 1e5)},${Math.round(fP[i * 3 + 2] * 1e5)}`;
    if (pora()) await oddechKroku(); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3();
    if (pora()) await oddechKroku(); for (let t = 0; t < idx.length; t += 3) { if (poraP(kL24_)) await oddechKroku();  a.fromArray(fP, idx[t] * 3); if (poraP(kL19_)) await oddechKroku(); b.fromArray(fP, idx[t + 1] * 3); if (poraP(kL20_)) await oddechKroku(); c.fromArray(fP, idx[t + 2] * 3); if (poraP(kL21_)) await oddechKroku(); fn.subVectors(c, b).cross(a.clone().sub(b));
      if (poraP(kL23_)) await oddechKroku(); for (let j = 0; j < 3; j++) { const k = kl(idx[t + j]); if (poraP(kL22_)) await oddechKroku(); (sumG.get(k) ?? sumG.set(k, new THREE.Vector3()).get(k)!).add(fn); } }
    if (pora()) await oddechKroku(); for (let i = 0; i < n2; i++) { if (poraP(kL27_)) await oddechKroku();  const v = sumG.get(kl(i)); if (poraP(kL25_)) await oddechKroku(); if (!v || v.lengthSq() < 1e-14) continue; if (poraP(kL26_)) await oddechKroku(); v.normalize(); fN[i * 3] = v.x; fN[i * 3 + 1] = v.y; fN[i * 3 + 2] = v.z; } }
  if (pora()) await oddechKroku(); g.userData = { ...gg.userData, skoraPod: true, zeSkory: true, krzywiznaDo: 9 };
  if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere();
  if (pora()) await oddechKroku(); return g;
}
