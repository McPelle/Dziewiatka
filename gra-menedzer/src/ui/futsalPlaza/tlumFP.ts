// 2.1.19 (sesja 3) — kibice na trybunach hali i areny: wspólny tłum 3D gry (zasoby/kibic3d.ts — bryła, ruch w shaderze, ubiór z DNA;
// engine/dna — dnaTla/profilWygladu; engine/budowaGra — osobaTla: wzrost i tusza; zasoby/ubiorKibicow — koszulka/kurtka w barwach klubu).
// Ten sam mechanizm co na stadionie 11-osobowym (bez własnej kopii): tu tylko rozstawienie po krzesełkach hali / areny i zapełnienie.
// Lekka grafika: mniej kibiców (limit), reszta jak na stadionie.
import * as THREE from "three";
import { geometriaKibica3D, materialKibica3D } from "../three/zasoby/kibic3d";
import { ubiorKibica, uniformyBarw } from "../three/zasoby/ubiorKibicow";
import { dnaTla, profilWygladu } from "../../engine/dna";
import { osobaTla } from "../../engine/budowaGra";

export interface MiejsceKibica { p: THREE.Vector3; yaw: number }
const OS_Y = new THREE.Vector3(0, 1, 0);

/** Tłum na miejscach (`zapelnienie` 0..1 — frekwencja; deterministycznie z `klucz`). Zwraca siatkę i funkcję emocji (0..1). */
export function tlumFP(miejsca: MiejsceKibica[], klucz: string, kol1: string, kol2: string, zapelnienie: number, lekka: boolean): { siatka: THREE.InstancedMesh | null; emocje: (e: number) => void } {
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
  const n = wybrane.length; const geo = geometriaKibica3D().clone(); const im = new THREE.InstancedMesh(geo, mat, n); im.name = "kibiceFP"; im.frustumCulled = false;
  const pg = new Float32Array(n * 2), aDna = new Float32Array(n * 4), aKurtka = new Float32Array(n * 3); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), v = new THREE.Vector3();
  wybrane.forEach((i, k) => { const m = miejsca[i]; const dna = dnaTla("kibic", `${klucz}:fp`, i), pw = profilWygladu(dna, "kibic"), rD = (dna >>> 8) / 16777216;
    const bd = osobaTla("kibic", `${klucz}:fp`, i).budowa, wz = bd.wzrost / 179, sz = Math.sqrt(bd.bmi / (26 * wz)) * (0.94 + (pw.postura.barki - 0.94) * 0.5);
    v.copy(m.p); v.y -= 0.05 + (1 - wz) * 0.6; q.setFromAxisAngle(OS_Y, m.yaw + (pw.postura.glowa + pw.postura.pochylenie) * 1.5); sc.set(sz, wz, 0.85 + sz * 0.15);
    mtx.compose(v, q, sc); im.setMatrixAt(k, mtx);
    const u = ubiorKibica(dna, kol1, kol2, { mlyn: dop.has(i) }); im.setColorAt(k, col.set(u.koszulka)); col.set(u.kurtka).toArray(aKurtka, k * 3);
    aDna[k * 4] = ((dna >>> 2) % 9973) / 9973; aDna[k * 4 + 1] = 0.8 * pw.ruch.tempo * pw.ruch.kadencja; aDna[k * 4 + 2] = pw.ruch.nerwowosc; aDna[k * 4 + 3] = (pw.zwyczaje.reakcja + pw.zwyczaje.cieszynka / 8) / 4;
    pg[k * 2] = Math.min(0.99, Math.max(0.01, 0.15 + pw.ruch.nerwowosc * 0.6 + (pw.mimika.neutralna + 0.6) * 0.2 * (rD - 0.5) * 2)); if (dop.has(i)) pg[k * 2] = -(0.01 + pg[k * 2] * 0.98); pg[k * 2 + 1] = osobaTla("kibic", `${klucz}:fp`, i).plec === "k" ? 2 : 0; });
  geo.setAttribute("aPG", new THREE.InstancedBufferAttribute(pg, 2)); geo.setAttribute("aDna", new THREE.InstancedBufferAttribute(aDna, 4)); geo.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(aKurtka, 3));
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  // 2.1.26: emocje jako impuls wygasający (~4 s) nad spokojnym tłem 0,1 — reakcja trybun na gol / okazję (stadionFP: szyna zdarzeń 3D)
  const teraz = () => (typeof performance !== "undefined" ? performance.now() : 0); const t0 = teraz(); let szczyt = 0, tSz = 0;
  im.onBeforeRender = () => { const t = (teraz() - t0) / 1000; U.uCzas.value = t; U.uEmocje.value = Math.max(0.1, szczyt * Math.exp(-Math.max(0, t - tSz) / 4)); im.userData.ostRender = teraz(); };
  { const sr = new THREE.Vector3(); for (const i of dop) sr.addScaledVector(miejsca[i].p, 1 / Math.max(1, dop.size)); im.userData.sektorDopingu = dop.size ? { srodek: sr, osob: dop.size } : null; }
  return { siatka: im, emocje: (e: number) => { const t = (teraz() - t0) / 1000, akt = szczyt * Math.exp(-Math.max(0, t - tSz) / 4); if (e >= akt) { szczyt = e; tSz = t; } } };
}

/** Miejsca kibiców z trybuny wspólnego modułu (sesja 7: MiejscaKibicow — płaskie xyz, dolny i górny poziom) → miejsca tłumu. */
export function miejscaZModulu(m: { dolne: number[]; gorne: number[] }): MiejsceKibica[] {
  const w: MiejsceKibica[] = [];
  for (const a of [m.dolne, m.gorne]) for (let i = 0; i + 2 < a.length; i += 3) { const p = new THREE.Vector3(a[i], a[i + 1], a[i + 2]); w.push({ p, yaw: Math.atan2(-p.x, -p.z) }); }
  return w;
}
