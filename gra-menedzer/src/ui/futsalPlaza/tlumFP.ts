// 2.1.19 (sesja 3) — kibice na trybunach hali i areny: wspólny tłum 3D gry (zasoby/kibic3d.ts — bryła, ruch w shaderze, ubiór z DNA;
// engine/dna — dnaTla/profilWygladu; engine/budowaGra — osobaTla: wzrost i tusza; zasoby/ubiorKibicow — koszulka/kurtka w barwach klubu).
// Ten sam mechanizm co na stadionie 11-osobowym (bez własnej kopii): tu tylko rozstawienie po krzesełkach hali / areny i zapełnienie.
// Lekka grafika: mniej kibiców (limit), reszta jak na stadionie.
import * as THREE from "three";
import { geometriaKibica3D, indeksKibicaLod, wybierzListe, U_CIEN, materialKibica3D } from "../three/zasoby/kibic3d";
import { rozroznijSasiadow, ubiorKibica, uniformyBarw } from "../three/zasoby/ubiorKibicow";
import { dnaTla, profilWygladu } from "../../engine/dna";
import { nrKibicaMlyna, osobaTla } from "../../engine/budowaGra";

export interface MiejsceKibica { p: THREE.Vector3; yaw: number }
/** od tej odległości (m, przy kącie widzenia ok. 41°; zoom liczony z rzutu) kibic rysuje się z krótszej listy trójkątów */ const DALEKO = 8.5;
const OS_Y = new THREE.Vector3(0, 1, 0);

/** Tłum na miejscach (`zapelnienie` 0..1 — frekwencja; deterministycznie z `klucz`). Zwraca siatkę i funkcję emocji (0..1). */
export function tlumFP(miejsca: MiejsceKibica[], klucz: string, kol1: string, kol2: string, zapelnienie: number, lekka: boolean, /** światło rozproszone na widowni (kibic3d.U_CIEN): hala 0,32 — twarze widać mimo jasnego parkietu; plaża 0,12 */ swiatlo = 0.12): { siatka: (THREE.Group & { material: THREE.MeshLambertMaterial }) | null; emocje: (e: number) => void } {
  if (!miejsca.length || zapelnienie <= 0) return { siatka: null, emocje: () => undefined };
  const U = { uCzas: { value: 0 }, uEmocje: { value: 0.1 }, uFala: { value: 0 }, uLatarki: { value: 0 }, uEmocjeG: { value: 0 }, uDoping: { value: 0.3 }, uDopingG: { value: 0 }, uTakt: { value: 2 }, uOch: { value: 0 }, uGwizdy: { value: 0 } };
  const { mat, lod } = materialKibica3D(U, uniformyBarw(kol1, kol2), { uNocWys: { value: 0 }, uRozbl: { value: 0 }, realny: true }); // 2.2.0: prawdziwy wzrost jak na stadionie (dotąd 1,5 m, tonęli w krzesełkach)
  lod.value = 0; // 0 = wszyscy jako bryła 3D (bez impostorów — trybuny hali są blisko)
  const wybrane: number[] = []; const limit = lekka ? 320 : 4000;
  const p = Math.min(zapelnienie, limit / miejsca.length); // limit lekkiej grafiki rozłożony po wszystkich trybunach (nie tylko pierwsze rzędy)
  for (let i = 0; i < miejsca.length && wybrane.length < limit; i++) { const d = dnaTla("kibic", `${klucz}:fp`, i); if (((d >>> 5) % 1000) / 1000 < p) wybrane.push(i); }
  // grupa dopingująca (gracz 29.12): zwarty sektor stojących w barwach w jednym miejscu — na środku krótszego boku trybun; reszta siedzi
  const dop = new Set<number>(); { let naj = -1, w0 = 0; for (const i of wybrane) { const q = miejsca[i].p, w = Math.abs(q.x) - Math.abs(q.z) * 0.8 - q.y * 0.3; if (naj < 0 || w > w0) { naj = i; w0 = w; } }
    if (naj >= 0 && wybrane.length >= 60) { const c = miejsca[naj].p; const ilu = Math.min(70, Math.round(wybrane.length * 0.09)); [...wybrane].sort((a, b) => miejsca[a].p.distanceToSquared(c) - miejsca[b].p.distanceToSquared(c)).slice(0, ilu).forEach((i) => dop.add(i)); } }
  const n = wybrane.length; const macierze = new Float32Array(n * 16), kolory = new Float32Array(n * 3);
  const pg = new Float32Array(n * 2), aDna = new Float32Array(n * 4), aKurtka = new Float32Array(n * 3); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), v = new THREE.Vector3();
  wybrane.forEach((i, k) => { const m = miejsca[i]; const nrO = dop.has(i) ? nrKibicaMlyna(`${klucz}:fp`, i) : i, dna = dnaTla("kibic", `${klucz}:fp`, nrO), pw = profilWygladu(dna, "kibic"), rD = (dna >>> 8) / 16777216;
    const bd = osobaTla("kibic", `${klucz}:fp`, nrO).budowa, wz = bd.wzrost / 179, sz = Math.sqrt((bd.bmi / 26) * wz) * (0.94 + (pw.postura.barki - 0.94) * 0.5);
    v.copy(m.p); v.y -= 0.05 + (1 - wz) * 0.6; q.setFromAxisAngle(OS_Y, m.yaw + (pw.postura.glowa + pw.postura.pochylenie) * 1.5); sc.set(sz, wz, 0.85 + sz * 0.15);
    mtx.compose(v, q, sc).toArray(macierze, k * 16);
    const u = ubiorKibica(dna, kol1, kol2, { mlyn: dop.has(i) }); col.set(u.koszulka).toArray(kolory, k * 3); col.set(u.kurtka).toArray(aKurtka, k * 3);
    aDna[k * 4] = ((dna >>> 2) % 9973) / 9973; aDna[k * 4 + 1] = 0.8 * pw.ruch.tempo * pw.ruch.kadencja; aDna[k * 4 + 2] = pw.ruch.nerwowosc; aDna[k * 4 + 3] = (pw.zwyczaje.reakcja + pw.zwyczaje.cieszynka / 8) / 4;
    pg[k * 2] = Math.min(0.99, Math.max(0.01, 0.15 + pw.ruch.nerwowosc * 0.6 + (pw.mimika.neutralna + 0.6) * 0.2 * (rD - 0.5) * 2)); if (dop.has(i)) pg[k * 2] = -(0.01 + pg[k * 2] * 0.98); pg[k * 2 + 1] = osobaTla("kibic", `${klucz}:fp`, nrO).plec === "k" ? 2 : 0; });
  { const poz = new Float32Array(n * 3); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) poz[k * 3 + c] = macierze[k * 16 + 12 + c]; rozroznijSasiadow({ n, poz, dna: aDna, koszulka: kolory, kurtka: aKurtka, barwy: () => [kol1, kol2], nowy: (k, los) => ubiorKibica(dnaTla("kibic", `${klucz}:fp:${los}`, wybrane[k]), kol1, kol2, { mlyn: dop.has(wybrane[k]) }) }); }
  // 2.2.0 (odchudzenie): kafle ok. 6 × 6 m — kafel poza kadrem się nie rysuje, a dalszy niż DALEKO bierze krótszą listę trójkątów (te same wierzchołki, ok. 1/3)
  const wzor = geometriaKibica3D(), lodK = indeksKibicaLod(), { indeks, blisko, daleko } = lodK;
  const grupa = Object.assign(new THREE.Group(), { material: mat }); grupa.name = "kibiceFP"; const kafle = new Map<string, number[]>(); for (let k = 0; k < n; k++) { const kl = `${Math.floor(macierze[k * 16 + 12] / 6)}|${Math.floor(macierze[k * 16 + 14] / 6)}`; let l = kafle.get(kl); if (!l) kafle.set(kl, (l = [])); l.push(k); }
  const wybierz = (a: Float32Array, l: number[], r: number) => { const w = new Float32Array(l.length * r); l.forEach((k, i) => { for (let c = 0; c < r; c++) w[i * r + c] = a[k * r + c]; }); return w; }, kamP = new THREE.Vector3(), srP = new THREE.Vector3(); const ims: THREE.InstancedMesh[] = [];
  for (const l of kafle.values()) { const geo = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(wzor.attributes)) geo.setAttribute(k, a); geo.setIndex(indeks); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.6);
    geo.setAttribute("aPG", new THREE.InstancedBufferAttribute(wybierz(pg, l, 2), 2)); geo.setAttribute("aDna", new THREE.InstancedBufferAttribute(wybierz(aDna, l, 4), 4)); geo.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(wybierz(aKurtka, l, 3), 3));
    const im = new THREE.InstancedMesh(geo, mat, l.length); im.name = "kibiceFP"; im.instanceMatrix.array.set(wybierz(macierze, l, 16)); im.instanceColor = new THREE.InstancedBufferAttribute(wybierz(kolory, l, 3), 3); im.computeBoundingSphere(); geo.setDrawRange(0, blisko); ims.push(im); grupa.add(im); }
  // 2.1.26: emocje jako impuls wygasający (~4 s) nad spokojnym tłem 0,1 — reakcja trybun na gol / okazję (stadionFP: szyna zdarzeń 3D)
  const teraz = () => (typeof performance !== "undefined" ? performance.now() : 0); const t0 = teraz(); let szczyt = 0, tSz = 0;
  for (const im of ims) im.onBeforeRender = (_r, _s, kam) => { U_CIEN.value = swiatlo; if (daleko) { const p5 = (kam as THREE.PerspectiveCamera).projectionMatrix.elements[5], d = srP.copy(im.boundingSphere!.center).applyMatrix4(im.matrixWorld).distanceTo(kamP.setFromMatrixPosition(kam.matrixWorld)) - im.boundingSphere!.radius * 0.6; wybierzListe(im.geometry, lodK, d * 2.7 / p5, DALEKO); } const t = (teraz() - t0) / 1000; U.uCzas.value = t; U.uEmocje.value = Math.max(0.1, szczyt * Math.exp(-Math.max(0, t - tSz) / 4)); grupa.userData.ostRender = teraz(); };
  { const sr = new THREE.Vector3(); for (const i of dop) sr.addScaledVector(miejsca[i].p, 1 / Math.max(1, dop.size)); grupa.userData.sektorDopingu = dop.size ? { srodek: sr, osob: dop.size } : null; }
  return { siatka: grupa, emocje: (e: number) => { grupa.userData.ostRender = teraz(); /* scena żyje, nawet gdy żaden kafel nie jest w kadrze */ const t = (teraz() - t0) / 1000, akt = szczyt * Math.exp(-Math.max(0, t - tSz) / 4); if (e >= akt) { szczyt = e; tSz = t; } } };
}

/** Miejsca kibiców z trybuny wspólnego modułu (sesja 7: MiejscaKibicow — płaskie xyz, dolny i górny poziom) → miejsca tłumu. */
export function miejscaZModulu(m: { dolne: number[]; gorne: number[] }): MiejsceKibica[] {
  const w: MiejsceKibica[] = [];
  for (const a of [m.dolne, m.gorne]) for (let i = 0; i + 2 < a.length; i += 3) { const p = new THREE.Vector3(a[i], a[i + 1], a[i + 2]); w.push({ p, yaw: Math.atan2(-p.x, -p.z) }); }
  return w;
}
