// OSOBY SPOZA DRUŻYN W 3D (łatka 2.1.12) — jedyne miejsce, w którym ubiór osoby (ui/ubiorOsob.ts) staje się postacią:
// model cywila ze szkieletem (stworzPostac, ten sam co sztab), komplet od butów po napis na plecach, skala dzieci-podających,
// nakrycie głowy wg roli i pogody (czapka zimowa i szalik jak u sztabu — dodajCzapkeISzalik; kask i czapka policji, kask
// budowlany, kominiarka) i rekwizyty roli (aparat, telefon, megafon, raca, piłka, radio). Mecz, konferencja, losowanie, ceremonie,
// budowa stadionu i menu wołają TO SAMO — LOD (sylwetka z daleka) jest wspólny dla wszystkich postaci w scenie.
import { pora, oddechKroku, poraP, miejsce, KROKOWE } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce();
import { ubranieOsoby } from "../ubranieOsob"; // plan 9.6: kurtki, bluzy, kamizelki, mundury, marynarki, spodnie
import * as THREE from "three";
import { luzneCzesci } from "./luzneUbranie";
import { koloryOdziezy, odcienSpodni, zalozOdziez, zalozOdziezKroki } from "./odziez3d";
import { rynsztunek, rynsztunekKroki } from "./rynsztunek3d";
import { lzejszaOdziez } from "./lzejszaOdziez";
import { kolorWierzchuLod } from "./wierzchLod";
import { stworzPostac, stworzPostacKroki, naGlowie, wDloni, type Postac } from "./zawodnik3d";
import { dodajCzapkeISzalik } from "../ubiorSztabu3d";
import { opcjePostaciOsoby, ubiorOsoby, SKALA_DZIECKA, type RolaOsobyTla, type UbiorOsoby, type WarunkiOsoby } from "../ubiorOsob";
import { czapkaZimowa3d, nalozWierzch, znakiOdziezyKlubu } from "../ubior3d";
import { czapkaDaszek4k, materialLodOdziezy } from "./odziez4k";
import { budowaOsoby, type BudowaCiala } from "../../engine/budowa";
import { haszDna } from "../../engine/dna";
import { lodDziecka } from "./dzieckoLod";

const MAT = new Map<string, THREE.Material>();
const mat = (k: string, f: () => THREE.Material) => { let m = MAT.get(k); if (!m) { m = f(); m.userData.wspolny = true; MAT.set(k, m); } return m; };
const GEO = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = f(); g.userData.wspolny = true; GEO.set(k, g); } return g; };
const std = (kolor: string, o: THREE.MeshStandardMaterialParameters = {}) => mat(`s${kolor}${JSON.stringify(o)}`, () => new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.8, ...o }));

/** Nakrycie głowy, które nie jest czapką sztabu (kask, czapka policyjna, kask budowlany, kominiarka). */
function nakrycie(u: UbiorOsoby): THREE.Object3D | null {
  const g = new THREE.Group(); g.name = `nakrycie-${u.czapka}`;
  if (u.czapka === "kask" || u.czapka === "kaskBudowlany") {
    const kop = new THREE.Mesh(geo("kask", () => new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)), std(u.kolorCzapki, { roughness: 0.35 }));
    g.add(kop);
    if (u.czapka === "kaskBudowlany") { const daszek = new THREE.Mesh(geo("kaskD", () => new THREE.CylinderGeometry(0.19, 0.19, 0.012, 18)), std(u.kolorCzapki, { roughness: 0.35 })); g.add(daszek); }
    else { const szyba = new THREE.Mesh(geo("przylbica", () => new THREE.SphereGeometry(0.165, 14, 8, -0.9, 1.8, Math.PI * 0.42, Math.PI * 0.22)), mat("przylbica", () => new THREE.MeshStandardMaterial({ color: 0xbfd4ff, transparent: true, opacity: 0.45, roughness: 0.1 }))); g.add(szyba); }
  } else if (u.czapka === "kominiarka") {
    // 2.2.0: dzianina przylega do głowy i szyi, z otworem na oczy (dotąd gładka kula zakrywająca całą głowę)
    const k = new THREE.Mesh(geo("kaptur", () => { const b = new THREE.SphereGeometry(1, 28, 26).scale(0.1, 0.157, 0.137), P = b.getAttribute("position"), I = b.index!, w: number[] = [];
      for (let t = 0; t < I.count; t += 3) { const s = [0, 1, 2].map((q) => { const i = I.getX(t + q); return [P.getX(i), P.getY(i), P.getZ(i)]; }), y = (s[0][1] + s[1][1] + s[2][1]) / 3, x = Math.abs(s[0][0] + s[1][0] + s[2][0]) / 3, z = (s[0][2] + s[1][2] + s[2][2]) / 3; if (!(z > 0.05 && x < 0.062 && y > -0.026 && y < 0.02)) w.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); }
      b.setIndex(w); return b; }), mat(`kominiarka${u.kolorCzapki}`, () => new THREE.MeshStandardMaterial({ color: u.kolorCzapki, roughness: 1, side: THREE.DoubleSide }))); k.position.set(0, -0.053, 0.024); g.add(k);
    const sz = new THREE.Mesh(geo("kominiarkaSz", () => new THREE.CylinderGeometry(0.08, 0.092, 0.17, 20, 1, true)), k.material); sz.position.set(0, -0.175, -0.012); g.add(sz);
  } else return null;
  return g;
}

/** 2.2.0: dół kamizelki (steward, ochrona, porządkowy, media) — gładki pas na biodrach w kolorze kamizelki. Kamizelka to tułów koszulki
 *  w innym kolorze i jej dół kończył się poszarpaną linią, a na pośladkach przebijały spodnie (plan bliski i średni). Pas mierzy obwód
 *  TEJ osoby (koszulka i spodnie z morfami budowy) i leży 8 mm nad nim; przypięty do miednicy, widoczny na każdym planie. */
const PAS_KAMIZELKI = { gora: 1.12, dol: 0.9, seg: 28, odstep: 0.008 } as const;
/** Materiał pasa: dolna część rysowana o 4,5 cm bliżej kamery (sama głębia) — udo w kroku nie przebija kamizelki; druga strona bioder ją zasłania. */
const matPasa = (kolor: string) => mat(`pas${kolor}`, () => { const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.85, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 blizej = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, 0.045 * smoothstep( 1.06, 0.99, position.y ), 0.0 ) ); gl_Position.z = blizej.z / blizej.w * gl_Position.w; }"); }; m.customProgramCacheKey = () => "pasKamizelki"; return m; });
/** Luźny dół bluzy albo peleryny (ta sama metoda co dół kamizelki): `dol` — wysokość brzegu, `luz` — odstęp od ciała. */
export function dolLuzny(p: Postac, kolor: string, o: { dol: number; luz: number; rough: number }): void { dolKamizelki(p, kolor, o); }
function dolKamizelki(p: Postac, kolor: string, luzny?: { dol: number; luz: number; rough: number }): void {
  const r = p.rig; if (!r) return; let wz: THREE.SkinnedMesh | undefined; const C = luzny ? { ...PAS_KAMIZELKI, gora: 1.37, seg: 36, dol: luzny.dol, odstep: luzny.luz } : PAS_KAMIZELKI, ys = luzny ? [C.gora, 1.29, 1.19, 1.09, (1.09 + C.dol) / 2, C.dol] : [C.gora, 1.05, 0.98, C.dol], OKNO = luzny ? [0.03, 0.04, 0.05, 0.05, 0.07, 0.07] : [0.022, 0.05, 0.06, 0.075], R = ys.map(() => new Float32Array(C.seg)), ost = ys.length - 1;
  const pkt: [number, number, number][] = [], v = new THREE.Vector3();
  r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || (m.userData.czesc !== "Koszulka" && m.userData.czesc !== "Spodenki")) return; if (m.userData.czesc === "Koszulka") wz ??= m;
    const P = m.geometry.getAttribute("position"), M = m.geometry.morphAttributes.position, w = m.morphTargetInfluences;
    for (let i = 0; i < P.count; i++) { const y0 = P.getY(i); if (y0 < C.dol - 0.05 || y0 > C.gora + 0.05 || Math.abs(P.getX(i)) > (luzny ? 0.2 : 0.26)) continue; v.fromBufferAttribute(P, i);
      if (M && w) for (let j = 0; j < M.length; j++) { const x = w[j]; if (x) { v.x += x * M[j].getX(i); v.y += x * M[j].getY(i); v.z += x * M[j].getZ(i); } } pkt.push([v.x, v.y, v.z]); } });
  const kosc = wz?.skeleton.bones.findIndex((b) => b.name === "pelvis") ?? -1; if (!wz || kosc < 0 || pkt.length < 40) return;
  let z0 = 0; { let a = 9, b = -9; for (const q of pkt) { a = Math.min(a, q[2]); b = Math.max(b, q[2]); } z0 = (a + b) / 2; }
  for (const [x, y, z] of pkt) { const k = ((Math.round((Math.atan2(z - z0, x) / (2 * Math.PI)) * C.seg) % C.seg) + C.seg) % C.seg, d = Math.hypot(x, z - z0); ys.forEach((h, l) => { if (Math.abs(y - h) < OKNO[l]) R[l][k] = Math.max(R[l][k], d); }); }
  for (const t of R) { const s = [...t].filter((x) => x > 0), sr = s.reduce((a, b) => a + b, 0) / Math.max(1, s.length) || 0.17; for (let k = 0; k < C.seg; k++) if (!t[k]) t[k] = sr;
    for (let i = 0; i < 2; i++) { const k0 = t.slice(); for (let k = 0; k < C.seg; k++) t[k] = Math.max(k0[k], (k0[(k + 1) % C.seg] + k0[(k + C.seg - 1) % C.seg]) / 2); } }
  if (luzny) for (let l = 1; l < R.length; l++) for (let k = 0; k < C.seg; k++) R[l][k] = Math.max(R[l][k], R[l - 1][k] * 0.985); // materiał zwisa z klatki piersiowej, nie wcina się w talię
  const kp = luzny ? Math.max(kosc, wz.skeleton.bones.findIndex((b) => b.name === "spine_02")) : kosc;
  const pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  ys.forEach((h, l) => { for (let k = 0; k < C.seg; k++) { const a = (k / C.seg) * 2 * Math.PI, d = R[l][k] + (luzny ? (Math.sin(k * 2.4 + l * 0.7) * 0.009 + Math.sin(k * 1.1 - l * 1.9) * 0.007) * (l / ost) : 0) + C.odstep * (luzny ? l / ost : 1) + (l === ost ? 0.012 : l > 1 ? 0.005 : 0) - (l === 0 ? 0.012 : 0) /* górny brzeg schowany pod materiałem — bez widocznego progu */; pos.push(Math.cos(a) * d, h, z0 + Math.sin(a) * d); const wk = luzny ? Math.max(0, Math.min(1, (h - 1.05) / 0.2)) : 0; si.push(kosc, kp, 0, 0); sw.push(1 - wk, wk, 0, 0); } });
  for (let l = 0; l < ost; l++) for (let k = 0; k < C.seg; k++) { const a = l * C.seg + k, b = l * C.seg + ((k + 1) % C.seg), c = a + C.seg, d = b + C.seg; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.SkinnedMesh(g, luzny ? mat(`dolLuzny${kolor}${luzny.rough}`, () => new THREE.MeshStandardMaterial({ color: kolor, roughness: luzny.rough, side: THREE.DoubleSide })) : matPasa(kolor)); m.name = "dolKamizelki"; m.position.copy(wz.position); m.quaternion.copy(wz.quaternion); m.scale.copy(wz.scale); m.bind(wz.skeleton, wz.bindMatrix); m.bindMode = wz.bindMode;
  m.userData.czesc = "DolKamizelki"; m.userData.wszystkieLod = true; m.frustumCulled = wz.frustumCulled; m.boundingSphere = wz.boundingSphere?.clone() ?? null; wz.parent!.add(m);
}
/** 2.2.0: napis kamizelki zawsze NA materiale — płaszczyzna liczona z modelu bez budowy osoby u tęższych zapadała się w plecy (połowa liter
 *  znikała). Przesunięta jest sama głębia (10 cm ku kamerze); druga strona tułowia (≥ 20 cm) nadal ją zasłania. */
function napisNaMateriale(p: Postac): void {
  p.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !/^napisRoli/.test(m.name)) return; const mt = m.material as THREE.Material; m.renderOrder = 3; /* po kamizelce (siatka półprzezroczysta) */
    mt.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 blizej = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, 0.1, 0.0 ) ); gl_Position.z = blizej.z / blizej.w * gl_Position.w; }"); };
    mt.customProgramCacheKey = () => "napisRoliBlizej"; mt.needsUpdate = true; });
}

/** Rekwizyt roli (w dłoni). */
/** Aparat reportera: korpus z uchwytem i pryzmatem, jasny teleobiektyw z pierścieniami i osłoną, pasek — jedna siatka w kolorach wierzchołków. */
function aparatFoto(): THREE.Object3D {
  const g = geo("aparat4k", () => { const poz: number[] = [], nor: number[] = [], kol: number[] = [], ind: number[] = []; const dod = (x: THREE.BufferGeometry, c: string) => { const o = poz.length / 3, P = x.getAttribute("position"), N = x.getAttribute("normal"), k = new THREE.Color(c); for (let i = 0; i < P.count; i++) { poz.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); kol.push(k.r, k.g, k.b); } const ix = x.index; if (ix) for (let i = 0; i < ix.count; i++) ind.push(ix.getX(i) + o); };
    const wal = (r1: number, r2: number, z0: number, z1: number, c: string) => dod(new THREE.CylinderGeometry(r2, r1, z1 - z0, 28, 1).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), c), C = "#141416", J = "#d9d8d2";
    dod(new THREE.BoxGeometry(0.128, 0.088, 0.052, 4, 4, 2), C); dod(new THREE.CylinderGeometry(0.016, 0.018, 0.092, 14).translate(-0.058, -0.002, 0.030), "#1c1c1f"); dod(new THREE.CylinderGeometry(0.018, 0.034, 0.030, 4).rotateY(Math.PI / 4).translate(0, 0.057, 0.004), C); dod(new THREE.BoxGeometry(0.120, 0.050, 0.046).translate(0, -0.066, 0), C); dod(new THREE.CylinderGeometry(0.010, 0.010, 0.008, 14).translate(-0.044, 0.048, 0.012), "#3a3a3e"); // korpus, uchwyt, pryzmat, uchwyt pionowy, spust
    wal(0.036, 0.037, 0.026, 0.050, C); wal(0.039, 0.039, 0.050, 0.108, J); wal(0.041, 0.041, 0.108, 0.140, "#1a1a1c"); wal(0.043, 0.050, 0.140, 0.205, J); wal(0.052, 0.052, 0.205, 0.262, J); wal(0.053, 0.053, 0.262, 0.270, "#b3261e"); wal(0.055, 0.061, 0.270, 0.345, C); dod(new THREE.CircleGeometry(0.052, 28).translate(0, 0, 0.300), "#16202c"); dod(new THREE.BoxGeometry(0.024, 0.030, 0.050).translate(0, -0.056, 0.112), J); // teleobiektyw: tubus, pierścień ostrości, przedni człon, osłona, stopka
    const x = new THREE.BufferGeometry(); x.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); x.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); x.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); x.setIndex(ind); return x; });
  return new THREE.Mesh(g, mat("aparat4k", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })));
}
import { TORBA, torbaMedyka } from "../mecz2/silnik/obraz/torbaMedyka";
function rekwizyt(a: UbiorOsoby["akcesoria"][number], u: UbiorOsoby): THREE.Object3D | null {
  switch (a) {
    case "aparat": return aparatFoto();
    case "telefon": return new THREE.Mesh(geo("telefon", () => new THREE.BoxGeometry(0.07, 0.14, 0.012)), std("#111418", { roughness: 0.3 }));
    case "megafon": { const m = new THREE.Mesh(geo("megafon", () => new THREE.ConeGeometry(0.14, 0.32, 12, 1, true).rotateX(Math.PI / 2)), mat("megafon", () => new THREE.MeshStandardMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide, roughness: 0.5 }))); m.position.z = 0.2; return m; }
    case "raca": { const r = new THREE.Mesh(geo("raca", () => new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6)), mat("raca", () => new THREE.MeshBasicMaterial({ color: 0xff2a10 })));
      const b = new THREE.Mesh(geo("blask", () => new THREE.SphereGeometry(0.16, 8, 6)), mat("blask", () => new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.9 }))); b.name = "blask"; b.position.y = -0.2; r.add(b); return r; }
    case "pilka": return new THREE.Mesh(geo("pilkaZap", () => new THREE.SphereGeometry(0.11, 14, 10)), std("#f2f2f2", { roughness: 0.5 }));
    case "mikrofon": { const g = new THREE.Group(); g.add(new THREE.Mesh(geo("mikR", () => new THREE.CylinderGeometry(0.015, 0.012, 0.18, 8)), std("#1b1b1b"))); const k = new THREE.Mesh(geo("mikK", () => new THREE.SphereGeometry(0.03, 10, 8)), std("#555a61", { metalness: 0.5 })); k.position.y = 0.1; g.add(k); return g; }
    case "notes": return new THREE.Mesh(geo("notes", () => new THREE.BoxGeometry(0.15, 0.014, 0.21)), std("#23272f"));
    case "torba": if ((u.rola as string) === "ratownik") { const g = new THREE.Group(), t = torbaMedyka(); t.rotation.x = Math.PI; t.position.y = TORBA.uchwyt; g.add(t); return g; } return new THREE.Mesh(geo("torbaR", () => new THREE.BoxGeometry(0.34, 0.22, 0.16)), std(u.rola === "ratownik" ? "#f4f4f4" : "#c62828"));
    default: return null; // radio, identyfikator, tarcza — scena (Mecz3D: tarcze w szyku, akredytacje)
  }
}

/** Aparat przed klatką piersiową: prawa dłoń na uchwycie, lewa pod obiektywem. */
function aparatWRekach(p: Postac, ap: THREE.Object3D): boolean {
  const r = p.rig, k = r?.kosci.spine_03; if (!r || !k) return false; let sk: THREE.SkinnedMesh | undefined; r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sk && m.isSkinnedMesh && m.userData.czesc === "Skora") sk = m; }); const i = sk ? sk.skeleton.bones.indexOf(k as THREE.Bone) : -1; if (!sk || i < 0) return false;
  ap.position.set(0, 1.285, 0.315); ap.rotation.set(0.16, 0, 0); ap.updateMatrix(); k.add(ap); sk.skeleton.boneInverses[i].clone().multiply(sk.bindMatrix).multiply(ap.matrix).decompose(ap.position, ap.quaternion, ap.scale);
r.trzyma = { ob: ap, r: new THREE.Vector3(-0.074, -0.012, 0.020), l: new THREE.Vector3(0.012, -0.062, 0.150), lokR: new THREE.Vector3(-0.75, -1, -0.2), lokL: new THREE.Vector3(0.7, -1, -0.15) }; return true;
}

export interface OpcjeOsoby3D { dna?: number; budowa?: BudowaCiala; osoba?: string; seed?: number; model?: boolean; lekka?: boolean; twarz?: boolean; siwy?: boolean; lysy?: boolean; twarzOs?: Parameters<typeof stworzPostac>[0]["twarzOs"] }

/** X66: kamizelka z szafy na planach 1–2 — osoby spoza drużyn nie miały na scalonej siatce cechy aWzorL, więc maska z taśmami odblaskowymi nie działała i ze średniej odległości kamizelka była gładka. */
function maskaKamizelkiLod(p: Postac, szafa: NonNullable<ReturnType<typeof ubranieOsoby>>, lekka: boolean): void {
  p.rig?.korzen.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "StrojLod" || m.geometry.getAttribute("aWzorL")) return;
    const g = m.geometry, N = g.getAttribute("_czesc"), K = g.getAttribute("color") as THREE.BufferAttribute | undefined; if (!N || !K) return; const w = new Float32Array(N.count);
    for (let i = 0; i < N.count; i++) if (Math.round(N.getX(i)) === 4) { w[i] = 2; K.setXYZ(i, 1, 1, 1); }
    g.setAttribute("aWzorL", new THREE.BufferAttribute(w, 1)); K.needsUpdate = true; m.userData.wlasnyWzor = true; const mt = m.material as THREE.Material; materialLodOdziezy(mt, szafa, lekka);
    // pas i biodra spodni 1,5 cm do środka pod kamizelką: przy rękach na biodrach czarna tkanina wychodziła przez jej dół
    const pop = mt.onBeforeCompile, kl = mt.customProgramCacheKey(); mt.onBeforeCompile = (h, r) => { pop.call(mt, h, r); h.vertexShader = h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed -= normalize(vec3(normal.x, 0.0, normal.z) + 1e-4) * 0.015 * smoothstep(0.90, 0.96, position.y) * step(aWzorL, 1.7) * step(abs(position.x), 0.21) * step(position.y, 1.25);"); };
    mt.customProgramCacheKey = () => kl + "|pasPod"; mt.needsUpdate = true; });
}

/** Postać osoby z gotowego ubioru (komplet, skala, nakrycie głowy, szalik, rekwizyty w dłoniach). */
export function postacZUbioru(u: UbiorOsoby, o: OpcjeOsoby3D = {}, rekwizyty = true): Postac {
  if (u.rola === "eskorta") return postacDziecka(u, o);
  const foto = u.rola === "fotoreporter" && !!u.napis /* 2.2.0: plastron FOTO jako kamizelka na ubraniu, jak u służb */, szafa = foto ? undefined : ubranieOsoby(u), sluzby = !szafa && (u.rola === "steward" || u.rola === "ochrona" || u.rola === "porzadkowy" || foto) && !!u.napis, podKam = u.dlugiRekaw || foto ? u.dodatek : "#20252e";
  const latem = u.rola === "podajacy" && !u.kurtka && !u.dlugiRekaw; // 2.2.0: podający piłki w cieple — koszulka, spodenki i getry (jak w opisie roli), nie długie spodnie
  const maly = u.rola === "podajacy" && u.skala < 0.95 ? opisDziecka(o.osoba ?? `podajacy-${o.seed ?? 1}`, u.skala, o.dna, 22) : null; // 2.2.0: podający piłki to dzieci i młodzież, nie pomniejszeni dorośli
  const p = stworzPostac({ ...o, ...opcjePostaciOsoby(u), ...(maly ? { budowa: o.budowa ?? maly.budowa, twarzOs: o.twarzOs ?? maly.twarzOs } : {}), ubranie: latem ? undefined : szafa, ...(latem ? { dziecko: true, cywil: false, spodenki: u.spodnie, getry: u.skarpety } : {}), ...(sluzby ? { koszulka: podKam, dodatek: podKam, wzor: "jednolity" } : {}), nr: 0, seed: o.seed ?? 1, model: o.model ?? true } as Parameters<typeof stworzPostac>[0]);
  if (u.skala !== 1) p.g.scale.multiplyScalar(u.skala);
  if (maly) powiekszGlowe(p, (0.86 + (maly.lat - 7.5) * 0.0125) / u.skala); // głowa rośnie wolniej niż ciało
  p.g.userData.ubiorOsoby = u;
  if (u.czapka === "zimowa" || u.czapka === "z daszkiem")
    dodajCzapkeISzalik(p, { czapka: u.czapka === "zimowa" || u.czapka === "z daszkiem" ? u.czapka : "brak", szalik: false, /* szalik z szafy (odziez4k) */ kolor: u.kolorCzapki, dodatek: u.barwyKlubu?.[1] ?? u.dodatek, barwyKlubu: u.barwyKlubu, pompon: true } as Parameters<typeof dodajCzapkeISzalik>[1]);
  if (u.czapka === "czapkaPolicyjna" && p.rig) czapkaDaszek4k(p.rig, u.kolorCzapki); // służbowa czapka z daszkiem w kolorze munduru (dawniej walec)
  const prew = u.rola === "policjant" && u.czapka === "kask"; if (prew) rynsztunek(p, u.kolorCzapki, u.akcesoria.includes("tarcza"), !!o.lekka, !szafa); // oddział prewencji
  const n = prew ? null : nakrycie(u); if (n) naGlowie(p, n); if (u.czapka === "kominiarka" || prew) { const w: THREE.Object3D[] = []; p.g.traverse((o) => { if (o.userData.czesc === "WlosyKarty") w.push(o); }); for (const o of w) o.removeFromParent(); } // włosy pod dzianiną
  // 2.2.0: czapka, kask i szalik na każdym planie (jak czapka zawodnika) — na planie średnim osoba nagle była bez czapki
  if (n && !n.name) n.name = "nakrycieGlowy";
  for (const nz of ["czapkaZimowa", "szalikSztabu", n?.name ?? ""]) if (nz) p.rig?.korzen.getObjectByName(nz)?.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.userData.wszystkieLod = true; });
  if (!szafa) { luzneCzesci(p, "spodnie"); if (u.kurtka) luzneCzesci(p, "bluza"); } // 2.2.0: luźne spodnie zamiast obcisłych, kurtka odstaje od ciała
  if (u.napis) napisNaMateriale(p);
  // 2.2.0: służby — kamizelka jako osobna warstwa NA bluzie, kurtce albo ciemnej koszulce, luźne spodnie (odziez3d); dotąd obcisła żółta koszulka
  const bryly = sluzby && zalozOdziez(p.rig, "znacznik", koloryOdziezy(u.koszulka, "#dfe3e6"), !!o.lekka); if (bryly) { if (u.dlugiRekaw) zalozOdziez(p.rig, "bluza", koloryOdziezy(u.dodatek, u.dodatek), !!o.lekka) /* także pod kurtkę: grubszy krój „kurtka” przebijał kamizelkę w pasie */; if (!foto) zalozOdziez(p.rig, "spodnie", koloryOdziezy(u.spodnie, odcienSpodni(u.spodnie)), !!o.lekka); /* fotoreporter: zwykłe dżinsy i spodnie robocze (luzneCzesci), nie dres z lampasem */ }
  if (bryly) p.rig?.korzen.traverse((o) => { const cz = o.name === "odziez-bluza" ? 0 : o.name === "odziez-spodnie" ? 1 : o.name === "odziez-znacznik" ? 2 : -1; if (cz < 0) return; const m = o as THREE.Mesh, z = m.material as THREE.Material; if (Array.isArray(z)) return;
    // kamizelka leży na ciele: dół przylega (3 cm do środka), a to, co pod nią (bluza, pas spodni), ma samą głębię cofniętą — nie przebija jej w pasie
    m.material = mat(`podKam${cz}${foto ? "f" : ""}|${z.uuid}`, () => { const k = z.clone(), pop = z.onBeforeCompile, kl = z.customProgramCacheKey(); k.onBeforeCompile = (h, r) => { pop.call(z, h, r); if (cz === 2 && !foto /* siedzący fotoreporter: dół kamizelki dociśnięty do ciała przepuszczał koszulkę */) h.vertexShader = h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed -= normalize(vec3(normal.x, 0.0, normal.z) + 1e-4) * 0.03 * smoothstep(1.3, 1.08, position.y);");
      h.vertexShader = h.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\n{ vec4 dalej = projectionMatrix * ( mvPosition - vec4( 0.0, 0.0, ${cz === 2 ? (foto ? "-0.045" : "-0.03") : cz === 0 ? "0.06" : "0.06 * smoothstep( 0.78, 0.88, position.y )"}, 0.0 ) ); gl_Position.z = dalej.z / dalej.w * gl_Position.w; }`); }; k.customProgramCacheKey = () => kl + "podKamizelka" + cz + (foto ? "f" : ""); return k; }); });
  if (bryly || prew) { lzejszaOdziez(p); p.g.userData.progBliski = prew ? 420 : 300; p.g.userData.scalonaZDaleka = true; if (bryly && p.rig) kolorWierzchuLod(p.rig.korzen, { tulow: u.koszulka, rekaw: podKam, dlugi: u.dlugiRekaw, pasSpodni: true }); } // pełny model (90 tys. trójkątów) dopiero w dużym zbliżeniu
  if (szafa?.gora === "kamizelka" && p.rig) { maskaKamizelkiLod(p, szafa, !!o.lekka); kolorWierzchuLod(p.rig.korzen, { tulow: szafa.c1, rekaw: szafa.c2 ?? podKam, dlugi: !szafa.krotki, pasSpodni: true, maska: true }); } // plan średni i daleki: ciemne rękawy pod kamizelką i taśmy odblaskowe jak z bliska
  if (u.warstwy.includes("kamizelka") && !bryly && !szafa) dolKamizelki(p, u.koszulka); // kamizelka z szafy odziez4k ma własny dół
  if (u.marka) znakiOdziezyKlubu(p.rig, { marka: u.marka, kolor: u.koszulka }); // 2.1.26 (G10): komplet treningowy klubu z logo producenta
  if (rekwizyty) { let reka: 0 | 1 = 0; for (const a of u.akcesoria) { const r = rekwizyt(a, u); if (!r) continue; r.name = `rekwizyt-${a}`; if (a === "aparat" && aparatWRekach(p, r)) { reka = reka ? 0 : 1; continue; } wDloni(p, reka, r, a === "pilka" ? 0.05 : 0.06); reka = reka ? 0 : 1; } }
  return p;
}
/** postacZUbioru w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function postacZUbioruKroki(u: UbiorOsoby, o: OpcjeOsoby3D = {}, rekwizyty = true): Promise<Postac> {
  if (u.rola === "eskorta") return postacDziecka(u, o);
  if (pora()) await oddechKroku(); const foto = u.rola === "fotoreporter" && !!u.napis /* 2.2.0: plastron FOTO jako kamizelka na ubraniu, jak u służb */, szafa = foto ? undefined : ubranieOsoby(u), sluzby = !szafa && (u.rola === "steward" || u.rola === "ochrona" || u.rola === "porzadkowy" || foto) && !!u.napis, podKam = u.dlugiRekaw || foto ? u.dodatek : "#20252e";
  if (pora()) await oddechKroku(); const latem = u.rola === "podajacy" && !u.kurtka && !u.dlugiRekaw; // 2.2.0: podający piłki w cieple — koszulka, spodenki i getry (jak w opisie roli), nie długie spodnie
  if (pora()) await oddechKroku(); const maly = u.rola === "podajacy" && u.skala < 0.95 ? opisDziecka(o.osoba ?? `podajacy-${o.seed ?? 1}`, u.skala, o.dna, 22) : null; // 2.2.0: podający piłki to dzieci i młodzież, nie pomniejszeni dorośli
  if (pora()) await oddechKroku(); const p = (await stworzPostacKroki({ ...o, ...opcjePostaciOsoby(u), ...(maly ? { budowa: o.budowa ?? maly.budowa, twarzOs: o.twarzOs ?? maly.twarzOs } : {}), ubranie: latem ? undefined : szafa, ...(latem ? { dziecko: true, cywil: false, spodenki: u.spodnie, getry: u.skarpety } : {}), ...(sluzby ? { koszulka: podKam, dodatek: podKam, wzor: "jednolity" } : {}), nr: 0, seed: o.seed ?? 1, model: o.model ?? true } as Parameters<typeof stworzPostac>[0]));
  if (pora()) await oddechKroku(); if (u.skala !== 1) p.g.scale.multiplyScalar(u.skala);
  if (pora()) await oddechKroku(); if (maly) powiekszGlowe(p, (0.86 + (maly.lat - 7.5) * 0.0125) / u.skala); // głowa rośnie wolniej niż ciało
  if (pora()) await oddechKroku(); p.g.userData.ubiorOsoby = u;
  if (pora()) await oddechKroku(); if (u.czapka === "zimowa" || u.czapka === "z daszkiem")
    dodajCzapkeISzalik(p, { czapka: u.czapka === "zimowa" || u.czapka === "z daszkiem" ? u.czapka : "brak", szalik: false, /* szalik z szafy (odziez4k) */ kolor: u.kolorCzapki, dodatek: u.barwyKlubu?.[1] ?? u.dodatek, barwyKlubu: u.barwyKlubu, pompon: true } as Parameters<typeof dodajCzapkeISzalik>[1]);
  if (pora()) await oddechKroku(); if (u.czapka === "czapkaPolicyjna" && p.rig) czapkaDaszek4k(p.rig, u.kolorCzapki); // służbowa czapka z daszkiem w kolorze munduru (dawniej walec)
  if (pora()) await oddechKroku(); const prew = u.rola === "policjant" && u.czapka === "kask"; if (pora()) await oddechKroku(); if (prew) (await rynsztunekKroki(p, u.kolorCzapki, u.akcesoria.includes("tarcza"), !!o.lekka, !szafa)); // oddział prewencji
  if (pora()) await oddechKroku(); const n = prew ? null : nakrycie(u); if (pora()) await oddechKroku(); if (n) naGlowie(p, n); if (pora()) await oddechKroku(); if (u.czapka === "kominiarka" || prew) { if (pora()) await oddechKroku(); const w: THREE.Object3D[] = []; if (pora()) await oddechKroku(); p.g.traverse((o) => { if (o.userData.czesc === "WlosyKarty") w.push(o); }); if (pora()) await oddechKroku(); for (const o of w) { if (poraP(kL0_)) await oddechKroku(); o.removeFromParent(); } } // włosy pod dzianiną
  // 2.2.0: czapka, kask i szalik na każdym planie (jak czapka zawodnika) — na planie średnim osoba nagle była bez czapki
  if (pora()) await oddechKroku(); if (n && !n.name) n.name = "nakrycieGlowy";
  if (pora()) await oddechKroku(); for (const nz of ["czapkaZimowa", "szalikSztabu", n?.name ?? ""]) { if (poraP(kL1_)) await oddechKroku(); if (nz) p.rig?.korzen.getObjectByName(nz)?.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.userData.wszystkieLod = true; }); }
  if (pora()) await oddechKroku(); if (!szafa) { if (pora()) await oddechKroku(); luzneCzesci(p, "spodnie"); if (pora()) await oddechKroku(); if (u.kurtka) luzneCzesci(p, "bluza"); } // 2.2.0: luźne spodnie zamiast obcisłych, kurtka odstaje od ciała
  if (pora()) await oddechKroku(); if (u.napis) napisNaMateriale(p);
  // 2.2.0: służby — kamizelka jako osobna warstwa NA bluzie, kurtce albo ciemnej koszulce, luźne spodnie (odziez3d); dotąd obcisła żółta koszulka
  if (pora()) await oddechKroku(); const bryly = sluzby && (await zalozOdziezKroki(p.rig, "znacznik", koloryOdziezy(u.koszulka, "#dfe3e6"), !!o.lekka)); if (pora()) await oddechKroku(); if (bryly) { if (pora()) await oddechKroku(); if (u.dlugiRekaw) (await zalozOdziezKroki(p.rig, "bluza", koloryOdziezy(u.dodatek, u.dodatek), !!o.lekka)) /* także pod kurtkę: grubszy krój „kurtka” przebijał kamizelkę w pasie */; if (pora()) await oddechKroku(); if (!foto) (await zalozOdziezKroki(p.rig, "spodnie", koloryOdziezy(u.spodnie, odcienSpodni(u.spodnie)), !!o.lekka)); /* fotoreporter: zwykłe dżinsy i spodnie robocze (luzneCzesci), nie dres z lampasem */ }
  if (pora()) await oddechKroku(); if (bryly) p.rig?.korzen.traverse((o) => { const cz = o.name === "odziez-bluza" ? 0 : o.name === "odziez-spodnie" ? 1 : o.name === "odziez-znacznik" ? 2 : -1; if (cz < 0) return; const m = o as THREE.Mesh, z = m.material as THREE.Material; if (Array.isArray(z)) return;
    // kamizelka leży na ciele: dół przylega (3 cm do środka), a to, co pod nią (bluza, pas spodni), ma samą głębię cofniętą — nie przebija jej w pasie
    m.material = mat(`podKam${cz}${foto ? "f" : ""}|${z.uuid}`, () => { const k = z.clone(), pop = z.onBeforeCompile, kl = z.customProgramCacheKey(); k.onBeforeCompile = (h, r) => { pop.call(z, h, r); if (cz === 2 && !foto /* siedzący fotoreporter: dół kamizelki dociśnięty do ciała przepuszczał koszulkę */) h.vertexShader = h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed -= normalize(vec3(normal.x, 0.0, normal.z) + 1e-4) * 0.03 * smoothstep(1.3, 1.08, position.y);");
      h.vertexShader = h.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\n{ vec4 dalej = projectionMatrix * ( mvPosition - vec4( 0.0, 0.0, ${cz === 2 ? (foto ? "-0.045" : "-0.03") : cz === 0 ? "0.06" : "0.06 * smoothstep( 0.78, 0.88, position.y )"}, 0.0 ) ); gl_Position.z = dalej.z / dalej.w * gl_Position.w; }`); }; k.customProgramCacheKey = () => kl + "podKamizelka" + cz + (foto ? "f" : ""); return k; }); });
  if (pora()) await oddechKroku(); if (bryly || prew) { if (pora()) await oddechKroku(); lzejszaOdziez(p); if (pora()) await oddechKroku(); p.g.userData.progBliski = prew ? 420 : 300; if (pora()) await oddechKroku(); p.g.userData.scalonaZDaleka = true; if (pora()) await oddechKroku(); if (bryly && p.rig) kolorWierzchuLod(p.rig.korzen, { tulow: u.koszulka, rekaw: podKam, dlugi: u.dlugiRekaw, pasSpodni: true }); } // pełny model (90 tys. trójkątów) dopiero w dużym zbliżeniu
  if (pora()) await oddechKroku(); if (szafa?.gora === "kamizelka" && p.rig) { if (pora()) await oddechKroku(); maskaKamizelkiLod(p, szafa, !!o.lekka); if (pora()) await oddechKroku(); kolorWierzchuLod(p.rig.korzen, { tulow: szafa.c1, rekaw: szafa.c2 ?? podKam, dlugi: !szafa.krotki, pasSpodni: true, maska: true }); } // plan średni i daleki: ciemne rękawy pod kamizelką i taśmy odblaskowe jak z bliska
  if (pora()) await oddechKroku(); if (u.warstwy.includes("kamizelka") && !bryly && !szafa) dolKamizelki(p, u.koszulka); // kamizelka z szafy odziez4k ma własny dół
  if (pora()) await oddechKroku(); if (u.marka) znakiOdziezyKlubu(p.rig, { marka: u.marka, kolor: u.koszulka }); // 2.1.26 (G10): komplet treningowy klubu z logo producenta
  if (pora()) await oddechKroku(); if (rekwizyty) { if (pora()) await oddechKroku(); let reka: 0 | 1 = 0; if (pora()) await oddechKroku(); for (const a of u.akcesoria) { if (poraP(kL4_)) await oddechKroku();  const r = rekwizyt(a, u); if (!r) continue; r.name = `rekwizyt-${a}`; if (poraP(kL2_)) await oddechKroku(); if (a === "aparat" && aparatWRekach(p, r)) { reka = reka ? 0 : 1; continue; } if (poraP(kL3_)) await oddechKroku(); wDloni(p, reka, r, a === "pilka" ? 0.05 : 0.06); reka = reka ? 0 : 1; } }
  if (pora()) await oddechKroku(); return p;
}

/** 2.2.0: jak wygląda dziecko o tej skali postaci (0,70 — ok. 7,5 roku, 0,78 — 10, 0,88 — niecałe 14 lat): twarz z dziecięcymi proporcjami dla wieku, szczupłe ramiona bez mięśni dorosłego (co ósme krąglejsze),
 *  zwykłe dziecięce fryzury, co trzecie to dziewczynka. Wszystko z id osoby — to samo dziecko w każdym ujęciu. */
function opisDziecka(id: string, skala: number, dna: number | undefined, dziewczynek: number) {
  const h = haszDna(`dziecko:${id}`), lat = Math.max(6, Math.min(16, 7.5 + (skala - 0.7) * 35 + ((h >>> 5) % 100) / 100 - 0.5)), wzrost = 171 + (h % 15), bmi = (h >>> 11) % 8 === 0 ? 25.5 : 19.6 + ((h >>> 14) % 20) / 10, dz = (h >>> 19) % 100 < dziewczynek;
  return { lat, budowa: budowaOsoby({ id, dna: h, wzrost, waga: (bmi * wzrost * wzrost) / 1e4 }, "zawodnik"), twarzOs: { seed: `dziecko:${id}`, dna, rola: "junior", wiek: 14, dziecko: lat, plec: dz ? "K" : "M", cechy: { zarost: 0, ...(dz ? {} : { stylWlosow: [0, 2, 5, 0, 2, 5, 4, 0, 5, 2][(h >>> 23) % 10] }) } } as OpcjeOsoby3D["twarzOs"] };
}
/** Głowa dziecka względem ciała: kość głowy powiększona `k` razy, także po mikserze animacji. */
function powiekszGlowe(p: Postac, k: number, odZera = false): void {
  const r = p.rig, glowa = r?.kosci.head; if (!r || !glowa) return; const baza = odZera ? new THREE.Vector3(1, 1, 1) : glowa.scale.clone(), prev = r.poMikserze, ust = () => glowa.scale.copy(baza).multiplyScalar(k); ust(); r.poMikserze = (x) => { prev?.(x); ust(); };
}

/** 2.1.24 [postac]: wariant DZIECKA (eskorta przedmeczowa, ubiorOsoby("eskorta", id, { barwy, temp, opad })) na tej samej ścieżce
 *  postaci co dorośli (stworzPostac → model 4K): ciało ×0,7, głowa ×0,86 (kość głowy powiększona względem ciała, także po
 *  mikserze animacji), twarz młoda z generatora twarzy (rola „junior”, najmłodszy wiek generatora, gładko, krótkie włosy z kart —
 *  zamiast twarzy bazowej dorosłego modelu i łysej czaszki „czepka” przy bezTwarzy). Zimą kurtka w barwach akademii z długim
 *  rękawem (nalozWierzch) i czapka zimowa (czapkaZimowa3d). `bezTwarzy` z opcji jest pomijane. Koszt: twarz jak u zawodnika. */
function postacDziecka(u: UbiorOsoby, o: OpcjeOsoby3D): Postac {
  const id = o.osoba ?? `eskorta-${o.seed ?? 1}`;
  const op = { ...o, bezTwarzy: false } as OpcjeOsoby3D & { bezTwarzy?: boolean }; const opis = opisDziecka(id, SKALA_DZIECKA.cialo, o.dna, 34);
  // 2.2.0: gdy jest ciepło — pełny komplet drużyny jak u zawodników: koszulka, spodenki i getry (dotąd długie spodnie, przebijały z tyłu koszulkę). WZÓR: eskorta przed meczem Austria – Grecja 2013
  // (Wikimedia Commons, „Player escort”). W chłodzie dres i kurtka bez zmian.
  const komplet = !u.kurtka && !u.dlugiRekaw ? { dziecko: true, cywil: false, ubranie: undefined, spodenki: u.spodnie, getry: u.skarpety } : {};
  const p = stworzPostac({ ...op, ...opcjePostaciOsoby(u), ...komplet, nr: 0, seed: o.seed ?? 1, model: o.model ?? true,
    budowa: opis.budowa, twarzOs: opis.twarzOs } as Parameters<typeof stworzPostac>[0]);
  const s = SKALA_DZIECKA.cialo; p.g.scale.multiplyScalar(s); // proporcje dziecka zawsze z SKALA_DZIECKA (u.skala nadpisane przez scenę — bez znaczenia)
  p.g.userData.ubiorOsoby = u; p.g.userData.dziecko = true;
  const r = p.rig; powiekszGlowe(p, SKALA_DZIECKA.glowa / s, true);
  if (r && u.kurtka) nalozWierzch(r, { rodzaj: "kurtka", kolor: u.koszulka, dodatek: u.dodatek, herb: false, dlugi: false, rekaw: "dlugi", ...(u.marka ? { marka: u.marka } : {}) }, !!o.lekka);
  else if (u.marka) znakiOdziezyKlubu(r, { marka: u.marka, kolor: u.koszulka }); // 2.1.26 (G10): strój akademii z logo producenta klubu
  if (r && u.czapka === "zimowa") czapkaZimowa3d(r, u.kolorCzapki);
  // 2.1.26 [postac]: poziomy LOD dziecka (dzieckoLod) — plan średni z głową planu bliskiego, ciało i plan daleki w jednej siatce
  lodDziecka(p, { kurtka: u.kurtka ? u.koszulka : undefined, czapka: u.czapka === "zimowa" ? u.kolorCzapki : null });
  return p;
}

/** Postać osoby wg roli i warunków (jedno wywołanie dla scen). */
export function postacOsoby(rola: RolaOsobyTla, osobaId: string, w: WarunkiOsoby = {}, o: OpcjeOsoby3D = {}, rekwizyty = true): Postac {
  return postacZUbioru(ubiorOsoby(rola, osobaId, w), { osoba: osobaId, ...o }, rekwizyty);
}
/** postacOsoby w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function postacOsobyKroki(rola: RolaOsobyTla, osobaId: string, w: WarunkiOsoby = {}, o: OpcjeOsoby3D = {}, rekwizyty = true): Promise<Postac> {
  return (await postacZUbioruKroki(ubiorOsoby(rola, osobaId, w), { osoba: osobaId, ...o }, rekwizyty));
}

KROKOWE.postacZUbioru = postacZUbioruKroki as never;
KROKOWE.postacOsoby = postacOsobyKroki as never;
