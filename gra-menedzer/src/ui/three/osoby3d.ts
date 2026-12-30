// OSOBY SPOZA DRUŻYN W 3D (łatka 2.1.12) — jedyne miejsce, w którym ubiór osoby (ui/ubiorOsob.ts) staje się postacią:
// model cywila ze szkieletem (stworzPostac, ten sam co sztab), komplet od butów po napis na plecach, skala dzieci-podających,
// nakrycie głowy wg roli i pogody (czapka zimowa i szalik jak u sztabu — dodajCzapkeISzalik; kask i czapka policji, kask
// budowlany, kominiarka) i rekwizyty roli (aparat, telefon, megafon, raca, piłka, radio). Mecz, konferencja, losowanie, ceremonie,
// budowa stadionu i menu wołają TO SAMO — LOD (sylwetka z daleka) jest wspólny dla wszystkich postaci w scenie.
import { ubranieOsoby } from "../ubranieOsob"; // plan 9.6: kurtki, bluzy, kamizelki, mundury, marynarki, spodnie
import * as THREE from "three";
import { stworzPostac, naGlowie, wDloni, type Postac } from "./zawodnik3d";
import { dodajCzapkeISzalik } from "../ubiorSztabu3d";
import { opcjePostaciOsoby, ubiorOsoby, SKALA_DZIECKA, type RolaOsobyTla, type UbiorOsoby, type WarunkiOsoby } from "../ubiorOsob";
import { czapkaZimowa3d, nalozWierzch, znakiOdziezyKlubu } from "../ubior3d";
import { czapkaDaszek4k } from "./odziez4k";
import type { BudowaCiala } from "../../engine/budowa";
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
    const k = new THREE.Mesh(geo("kaptur", () => new THREE.SphereGeometry(0.17, 12, 10).scale(1.05, 1.15, 1.1)), std(u.kolorCzapki, { roughness: 1 })); k.position.y = -0.12; g.add(k);
  } else return null;
  return g;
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
    case "torba": return new THREE.Mesh(geo("torbaR", () => new THREE.BoxGeometry(0.34, 0.22, 0.16)), std(u.rola === "ratownik" ? "#f4f4f4" : "#c62828"));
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

/** Postać osoby z gotowego ubioru (komplet, skala, nakrycie głowy, szalik, rekwizyty w dłoniach). */
export function postacZUbioru(u: UbiorOsoby, o: OpcjeOsoby3D = {}, rekwizyty = true): Postac {
  if (u.rola === "eskorta") return postacDziecka(u, o);
  const p = stworzPostac({ ...o, ...opcjePostaciOsoby(u), ubranie: ubranieOsoby(u), nr: 0, seed: o.seed ?? 1, model: o.model ?? true } as Parameters<typeof stworzPostac>[0]);
  if (u.skala !== 1) p.g.scale.multiplyScalar(u.skala);
  p.g.userData.ubiorOsoby = u;
  if (u.czapka === "zimowa" || u.czapka === "z daszkiem")
    dodajCzapkeISzalik(p, { czapka: u.czapka === "zimowa" || u.czapka === "z daszkiem" ? u.czapka : "brak", szalik: false, /* szalik z szafy (odziez4k) */ kolor: u.kolorCzapki, dodatek: u.barwyKlubu?.[1] ?? u.dodatek, barwyKlubu: u.barwyKlubu, pompon: true } as Parameters<typeof dodajCzapkeISzalik>[1]);
  if (u.czapka === "czapkaPolicyjna" && p.rig) czapkaDaszek4k(p.rig, u.kolorCzapki); // służbowa czapka z daszkiem w kolorze munduru (dawniej walec)
  const n = nakrycie(u); if (n) naGlowie(p, n);
  if (u.marka) znakiOdziezyKlubu(p.rig, { marka: u.marka, kolor: u.koszulka }); // 2.1.26 (G10): komplet treningowy klubu z logo producenta
  if (rekwizyty) { let reka: 0 | 1 = 0; for (const a of u.akcesoria) { const r = rekwizyt(a, u); if (!r) continue; r.name = `rekwizyt-${a}`; if (a === "aparat" && aparatWRekach(p, r)) { reka = reka ? 0 : 1; continue; } wDloni(p, reka, r, a === "pilka" ? 0.05 : 0.06); reka = reka ? 0 : 1; } }
  return p;
}

/** 2.1.24 [postac]: wariant DZIECKA (eskorta przedmeczowa, ubiorOsoby("eskorta", id, { barwy, temp, opad })) na tej samej ścieżce
 *  postaci co dorośli (stworzPostac → model 4K): ciało ×0,7, głowa ×0,86 (kość głowy powiększona względem ciała, także po
 *  mikserze animacji), twarz młoda z generatora twarzy (rola „junior”, najmłodszy wiek generatora, gładko, krótkie włosy z kart —
 *  zamiast twarzy bazowej dorosłego modelu i łysej czaszki „czepka” przy bezTwarzy). Zimą kurtka w barwach akademii z długim
 *  rękawem (nalozWierzch) i czapka zimowa (czapkaZimowa3d). `bezTwarzy` z opcji jest pomijane. Koszt: twarz jak u zawodnika. */
function postacDziecka(u: UbiorOsoby, o: OpcjeOsoby3D): Postac {
  const id = o.osoba ?? `eskorta-${o.seed ?? 1}`;
  const op = { ...o, bezTwarzy: false } as OpcjeOsoby3D & { bezTwarzy?: boolean };
  const p = stworzPostac({ ...op, ...opcjePostaciOsoby(u), nr: 0, seed: o.seed ?? 1, model: o.model ?? true,
    twarzOs: { seed: `eskorta:${id}`, dna: o.dna, rola: "junior", wiek: 14, cechy: { stylWlosow: 0, zarost: 0 } } } as Parameters<typeof stworzPostac>[0]);
  const s = SKALA_DZIECKA.cialo; p.g.scale.multiplyScalar(s); // proporcje dziecka zawsze z SKALA_DZIECKA (u.skala nadpisane przez scenę — bez znaczenia)
  p.g.userData.ubiorOsoby = u; p.g.userData.dziecko = true;
  const r = p.rig, glowa = r?.kosci.head;
  if (r && glowa) { const k = SKALA_DZIECKA.glowa / s, prev = r.poMikserze; glowa.scale.setScalar(k); r.poMikserze = (x) => { prev?.(x); glowa.scale.setScalar(k); }; }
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
