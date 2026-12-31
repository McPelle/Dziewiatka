// 2.1.19 (sesja 3) — kibice na trybunach hali i areny: wspólny tłum 3D gry (zasoby/kibic3d.ts — bryła, ruch w shaderze, ubiór z DNA;
// engine/dna — dnaTla/profilWygladu; engine/budowaGra — osobaTla: wzrost i tusza; zasoby/ubiorKibicow — koszulka/kurtka w barwach klubu).
// Ten sam mechanizm co na stadionie 11-osobowym (bez własnej kopii): tu tylko rozstawienie po krzesełkach hali / areny i zapełnienie.
// Lekka grafika: mniej kibiców (limit), reszta jak na stadionie.
import * as THREE from "three";
import { geometriaKibica3D, kibicElity, indeksKibicaLod, wybierzListe, U_CIEN, materialKibica3D } from "../three/zasoby/kibic3d";
import { U_UBIOR, rozroznijSasiadow, ubiorKibica, uniformyBarw, type BarwyKadryKibicow } from "../three/zasoby/ubiorKibicow";
import { dnaTla, profilWygladu } from "../../engine/dna";
import { nrKibicaMlyna, osobaTla } from "../../engine/budowaGra";

export interface MiejsceKibica { p: THREE.Vector3; yaw: number }
/** od tej odległości (m, przy kącie widzenia ok. 41°; zoom liczony z rzutu) kibic rysuje się z krótszej listy trójkątów; 2.2.0: 3,2 — zapas w limicie trójkątów plaży także przy najwyższym szczeblu jakości */ const DALEKO = 3.2;
const OS_Y = new THREE.Vector3(0, 1, 0);

/** Kto gdzie siada: grupa dopingująca zwarta na środku krótszego boku, reszta od środka długich boków i niższych rzędów, grupkami po kilka osób; końce i góra na końcu.
 *  Zwraca numery miejsc (rosnąco) i dopingujących. Wagi — MODEL (ten sam porządek co na stadionie: three/rozlozWidownie). */
export function rozsadzWidzow(miejsca: MiejsceKibica[], ilu: number, klucz: string): { wybrane: number[]; doping: Set<number> } {
  if (ilu <= 0 || !miejsca.length) return { wybrane: [], doping: new Set() };
  let mx = 1, my0 = Infinity, my1 = -Infinity, naj = 0, w0 = -Infinity; miejsca.forEach(({ p }, i) => { mx = Math.max(mx, Math.abs(p.x)); my0 = Math.min(my0, p.y); my1 = Math.max(my1, p.y); const w = Math.abs(p.x) - Math.abs(p.z) * 0.8 - p.y * 0.3; if (w > w0) { w0 = w; naj = i; } });
  const c = miejsca[naj].p, doping = new Set(ilu >= 60 ? miejsca.map((m, i) => [m.p.distanceToSquared(c), i] as const).sort((a, b) => a[0] - b[0]).slice(0, Math.min(70, Math.round(ilu * 0.09))).map((x) => x[1]) : []);
  const szum = (x: number, y: number, s: number, k: number) => { const h = Math.sin(Math.floor(x / s) * 12.9898 + Math.floor(y / s) * 78.233 + k) * 43758.5453; return h - Math.floor(h) - 0.5; };
  const oc = miejsca.map(({ p }, i) => { const d = dnaTla("kibic", `${klucz}:fp`, i); return [(doping.has(i) ? 9 : 0) - (Math.abs(p.x) / mx) * 0.5 - ((p.y - my0) / Math.max(0.5, my1 - my0)) * 0.2 + szum(p.x + p.y * 3, p.z, 1.6, 0) * 0.4 + szum(p.x, p.z + p.y * 2, 4.5, 3) * 0.5 + (((d >>> 5) % 1000) / 1000) * 0.12, i] as const; });
  return { wybrane: oc.sort((a, b) => b[0] - a[0]).slice(0, ilu).map((x) => x[1]).sort((a, b) => a - b), doping };
}

/** Tłum na miejscach (`zapelnienie` 0..1 — frekwencja; deterministycznie z `klucz`). Zwraca siatkę i funkcję emocji (0..1). */
export function tlumFP(miejsca: MiejsceKibica[], klucz: string, kol1: string, kol2: string, zapelnienie: number, lekka: boolean, /** światło rozproszone na widowni (kibic3d.U_CIEN): hala 0,32 — twarze widać mimo jasnego parkietu; plaża 0,12 */ swiatlo = 0.12, /** mecz kadr: kibice w koszulkach swoich reprezentacji (kibice/ubiorKadry) */ kadry?: [BarwyKadryKibicow | undefined, BarwyKadryKibicow | undefined]): { siatka: (THREE.Group & { material: THREE.MeshLambertMaterial }) | null; emocje: (e: number) => void } {
  if (!miejsca.length || zapelnienie <= 0) return { siatka: null, emocje: () => undefined };
  const U = { uCzas: { value: 0 }, uEmocje: { value: 0.1 }, uFala: { value: 0 }, uLatarki: { value: 0 }, uEmocjeG: { value: 0 }, uDoping: { value: 0.3 }, uDopingG: { value: 0 }, uTakt: { value: 2 }, uOch: { value: 0 }, uGwizdy: { value: 0 }, uGolD: { value: 0 }, uGolG: { value: 0 } };
  U_UBIOR.uSiatka.value = 0; /* hala i plaża: trybuna bez siatki nad poręczą */ if (kadry?.[0]) [kol1, kol2] = kadry[0].k; const barG: [string, string] | undefined = kadry?.[1]?.k;
  const { mat, lod } = materialKibica3D(U, uniformyBarw(kol1, kol2, barG, kadry), { uNocWys: { value: 0 }, uRozbl: { value: 0 }, realny: true }); // 2.2.0: prawdziwy wzrost jak na stadionie (dotąd 1,5 m, tonęli w krzesełkach)
  lod.value = 0; // 0 = wszyscy jako bryła 3D (bez impostorów — trybuny hali są blisko)
  // 2.2.0: liczba widzów = frekwencja (dawniej słabszy telefon rysował najwyżej 320 osób, a ludzie siedzieli losowo po całej hali)
  const limit = lekka ? 2000 : 4000, ilu = Math.min(limit, Math.round(miejsca.length * Math.min(1, zapelnienie)));
  const { wybrane, doping: dop } = rozsadzWidzow(miejsca, ilu, klucz);
  // mecz kadr: goście zwartą grupą na końcu trybun przeciwnym do grupy dopingującej gospodarzy, ok. 1/8 widowni (MODEL)
  const goscie = new Set<number>(); if (barG) { let sx = 0; for (const i of dop) sx += miejsca[i].p.x; const zn = sx > 0 ? -1 : 1; for (const i of [...wybrane].filter((j) => !dop.has(j)).sort((a, b) => zn * (miejsca[b].p.x - miejsca[a].p.x)).slice(0, Math.round(ilu / 8))) goscie.add(i); }
  const ub = (dna: number, i: number) => (goscie.has(i) ? ubiorKibica(dna, barG![0], barG![1], { gosc: true, kadra: true }) : ubiorKibica(dna, kol1, kol2, { mlyn: dop.has(i), kadra: !!kadry?.[0] })); // na meczu kadry większość widowni w barwach kraju
  const elita = new Set<number>(kadry?.[0] ? [] : [...dop].filter((i) => osobaTla("kibic", `${klucz}:fp`, nrKibicaMlyna(`${klucz}:fp`, i)).plec !== "k").filter((_, j) => j % 5 === 2).slice(0, 10)); // SW1: jak na stadionie, w mniejszej liczbie: co piąty mężczyzna grupy dopingującej, najwyżej dziesięciu (MODEL)
  const n = wybrane.length; const macierze = new Float32Array(n * 16), kolory = new Float32Array(n * 3);
  const pg = new Float32Array(n * 2), aDna = new Float32Array(n * 4), aKurtka = new Float32Array(n * 3); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), v = new THREE.Vector3();
  wybrane.forEach((i, k) => { const m = miejsca[i]; const nrO = dop.has(i) ? nrKibicaMlyna(`${klucz}:fp`, i) : i, dna = dnaTla("kibic", `${klucz}:fp`, nrO), pw = profilWygladu(dna, "kibic"), rD = (dna >>> 8) / 16777216;
    const bd = osobaTla("kibic", `${klucz}:fp`, nrO).budowa, wz = bd.wzrost / 179, sz = Math.sqrt((bd.bmi / 26) * wz) * (0.94 + (pw.postura.barki - 0.94) * 0.5);
    v.copy(m.p); v.y -= 0.05 + (1 - wz) * 0.6; q.setFromAxisAngle(OS_Y, m.yaw + (pw.postura.glowa + pw.postura.pochylenie) * 0.6); sc.set(sz, wz, 0.85 + sz * 0.15);
    mtx.compose(v, q, sc).toArray(macierze, k * 16);
    const u = ub(dna, i); col.set(u.koszulka).toArray(kolory, k * 3); col.set(u.kurtka).toArray(aKurtka, k * 3);
    aDna[k * 4] = ((dna >>> 2) % 9973) / 9973; aDna[k * 4 + 1] = 0.8 * pw.ruch.tempo * pw.ruch.kadencja; aDna[k * 4 + 2] = pw.ruch.nerwowosc; aDna[k * 4 + 3] = (pw.zwyczaje.reakcja + pw.zwyczaje.cieszynka / 8) / 4;
    pg[k * 2] = Math.min(0.99, Math.max(0.01, 0.15 + pw.ruch.nerwowosc * 0.6 + (pw.mimika.neutralna + 0.6) * 0.2 * (rD - 0.5) * 2)); if (dop.has(i)) pg[k * 2] = -(0.01 + pg[k * 2] * 0.98) - (elita.has(i) ? 1 : 0); pg[k * 2 + 1] = osobaTla("kibic", `${klucz}:fp`, nrO).plec === "k" ? 2 : 0; if (goscie.has(i)) pg[k * 2 + 1] += 1; });
  { const poz = new Float32Array(n * 3); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) poz[k * 3 + c] = macierze[k * 16 + 12 + c]; rozroznijSasiadow({ n, poz, dna: aDna, koszulka: kolory, kurtka: aKurtka, kadra: (k) => kadry?.[goscie.has(wybrane[k]) ? 1 : 0]?.wzor ?? 0, barwy: (k) => (goscie.has(wybrane[k]) ? barG! : [kol1, kol2]), nowy: (k, los) => ub(dnaTla("kibic", `${klucz}:fp:${los}`, wybrane[k]), wybrane[k]) }); }
  // 2.2.0 (odchudzenie): kafle ok. 6 × 6 m — kafel poza kadrem się nie rysuje, a dalszy niż DALEKO bierze krótszą listę trójkątów (te same wierzchołki, ok. 1/3)
  const geoE = elita.size ? kibicElity() : null, wzor = geometriaKibica3D(), lodK = indeksKibicaLod(), { indeks, blisko, daleko } = lodK;
  const grupa = Object.assign(new THREE.Group(), { material: mat }); grupa.name = "kibiceFP"; const kafle = new Map<string, number[]>(); for (let k = 0; k < n; k++) { const kl = `${geoE && elita.has(wybrane[k]) ? "E" : ""}${Math.floor(macierze[k * 16 + 12] / 6)}|${Math.floor(macierze[k * 16 + 14] / 6)}`; let l = kafle.get(kl); if (!l) kafle.set(kl, (l = [])); l.push(k); }
  const wybierz = (a: Float32Array, l: number[], r: number) => { const w = new Float32Array(l.length * r); l.forEach((k, i) => { for (let c = 0; c < r; c++) w[i * r + c] = a[k * r + c]; }); return w; }, kamP = new THREE.Vector3(), srP = new THREE.Vector3(); const ims: THREE.InstancedMesh[] = [];
  for (const l of kafle.values()) { const eK = !!geoE && elita.has(wybrane[l[0]]), geo = new THREE.BufferGeometry(); for (const [k, a] of Object.entries((eK ? geoE!.geo : wzor).attributes)) geo.setAttribute(k, a); geo.setIndex(eK ? geoE!.indeks.indeks : indeks); geo.userData.lodK = eK ? geoE!.indeks : lodK; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.6);
    geo.setAttribute("aPG", new THREE.InstancedBufferAttribute(wybierz(pg, l, 2), 2)); geo.setAttribute("aDna", new THREE.InstancedBufferAttribute(wybierz(aDna, l, 4), 4)); geo.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(wybierz(aKurtka, l, 3), 3));
    const im = new THREE.InstancedMesh(geo, mat, l.length); im.name = "kibiceFP"; im.instanceMatrix.array.set(wybierz(macierze, l, 16)); im.instanceColor = new THREE.InstancedBufferAttribute(wybierz(kolory, l, 3), 3); im.computeBoundingSphere(); geo.setDrawRange(0, eK ? geoE!.indeks.blisko : blisko); ims.push(im); grupa.add(im); }
  // 2.1.26: emocje jako impuls wygasający (~4 s) nad spokojnym tłem 0,1 — reakcja trybun na gol / okazję (stadionFP: szyna zdarzeń 3D)
  const teraz = () => (typeof performance !== "undefined" ? performance.now() : 0); const t0 = teraz(); let szczyt = 0, tSz = 0;
  for (const im of ims) im.onBeforeRender = (_r, _s, kam) => { U_CIEN.value = swiatlo; if (daleko) { const p5 = (kam as THREE.PerspectiveCamera).projectionMatrix.elements[5], d = srP.copy(im.boundingSphere!.center).applyMatrix4(im.matrixWorld).distanceTo(kamP.setFromMatrixPosition(kam.matrixWorld)) - im.boundingSphere!.radius * 0.6; wybierzListe(im.geometry, im.geometry.userData.lodK, d * 2.7 / p5, lekka ? 2.5 : DALEKO); } const t = (teraz() - t0) / 1000; U.uCzas.value = t; U.uEmocje.value = Math.max(0.1, szczyt * Math.exp(-Math.max(0, t - tSz) / 4)); U.uEmocjeG.value = U.uEmocje.value; grupa.userData.ostRender = teraz(); };
  { const sr = new THREE.Vector3(); for (const i of dop) sr.addScaledVector(miejsca[i].p, 1 / Math.max(1, dop.size)); grupa.userData.sektorDopingu = dop.size ? { srodek: sr, osob: dop.size } : null; }
  return { siatka: grupa, emocje: (e: number) => { grupa.userData.ostRender = teraz(); /* scena żyje, nawet gdy żaden kafel nie jest w kadrze */ const t = (teraz() - t0) / 1000, akt = szczyt * Math.exp(-Math.max(0, t - tSz) / 4); if (e >= akt) { szczyt = e; tSz = t; if (e > 0.92) U.uGolD.value = U.uGolG.value = t; /* SW1: po golu część zdejmuje koszulki */ } } };
}

/** Miejsca kibiców z trybuny wspólnego modułu (sesja 7: MiejscaKibicow — płaskie xyz, dolny i górny poziom) → miejsca tłumu. */
export function miejscaZModulu(m: { dolne: number[]; gorne: number[] }): MiejsceKibica[] {
  const w: MiejsceKibica[] = [];
  for (const a of [m.dolne, m.gorne]) for (let i = 0; i + 2 < a.length; i += 3) { const p = new THREE.Vector3(a[i], a[i + 1], a[i + 2]); w.push({ p, yaw: Math.atan2(-p.x, -p.z) }); }
  return w;
}
