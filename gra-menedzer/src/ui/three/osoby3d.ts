// OSOBY SPOZA DRUŻYN W 3D (łatka 2.1.12) — jedyne miejsce, w którym ubiór osoby (ui/ubiorOsob.ts) staje się postacią:
// model cywila ze szkieletem (stworzPostac, ten sam co sztab), komplet od butów po napis na plecach, skala dzieci-podających,
// nakrycie głowy wg roli i pogody (czapka zimowa i szalik jak u sztabu — dodajCzapkeISzalik; kask i czapka policji, kask
// budowlany, kominiarka) i rekwizyty roli (aparat, telefon, megafon, raca, piłka, radio). Mecz, konferencja, losowanie, ceremonie,
// budowa stadionu i menu wołają TO SAMO — LOD (sylwetka z daleka) jest wspólny dla wszystkich postaci w scenie.
import * as THREE from "three";
import { stworzPostac, naGlowie, wDloni, type Postac } from "./zawodnik3d";
import { dodajCzapkeISzalik } from "../ubiorSztabu3d";
import { opcjePostaciOsoby, ubiorOsoby, type RolaOsobyTla, type UbiorOsoby, type WarunkiOsoby } from "../ubiorOsob";
import type { BudowaCiala } from "../../engine/budowa";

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
  } else if (u.czapka === "czapkaPolicyjna") {
    const den = new THREE.Mesh(geo("czapkaP", () => new THREE.CylinderGeometry(0.12, 0.11, 0.08, 16)), std(u.kolorCzapki)); den.position.y = 0.03; g.add(den);
    const otok = new THREE.Mesh(geo("czapkaPO", () => new THREE.CylinderGeometry(0.112, 0.112, 0.025, 16)), std("#0d0d0d")); otok.position.y = 0.0; g.add(otok);
    const daszek = new THREE.Mesh(geo("czapkaPD", () => new THREE.BoxGeometry(0.16, 0.01, 0.08)), std("#0d0d0d", { roughness: 0.3 })); daszek.position.set(0, -0.005, 0.12); g.add(daszek);
  } else if (u.czapka === "kominiarka") {
    const k = new THREE.Mesh(geo("kaptur", () => new THREE.SphereGeometry(0.17, 12, 10).scale(1.05, 1.15, 1.1)), std(u.kolorCzapki, { roughness: 1 })); k.position.y = -0.12; g.add(k);
  } else return null;
  return g;
}

/** Rekwizyt roli (w dłoni). */
function rekwizyt(a: UbiorOsoby["akcesoria"][number], u: UbiorOsoby): THREE.Object3D | null {
  switch (a) {
    case "aparat": { const g = new THREE.Group(); g.add(new THREE.Mesh(geo("aparat", () => new THREE.BoxGeometry(0.14, 0.1, 0.08)), std("#151515", { roughness: 0.4 })));
      const ob = new THREE.Mesh(geo("obiektyw", () => new THREE.CylinderGeometry(0.035, 0.04, 0.22, 12).rotateX(Math.PI / 2)), std("#202020", { roughness: 0.3 })); ob.position.z = 0.14; g.add(ob); return g; }
    case "telefon": return new THREE.Mesh(geo("telefon", () => new THREE.BoxGeometry(0.07, 0.14, 0.012)), std("#111418", { roughness: 0.3 }));
    case "megafon": { const m = new THREE.Mesh(geo("megafon", () => new THREE.ConeGeometry(0.14, 0.32, 12, 1, true).rotateX(Math.PI / 2)), mat("megafon", () => new THREE.MeshStandardMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide, roughness: 0.5 }))); m.position.z = 0.2; return m; }
    case "raca": { const r = new THREE.Mesh(geo("raca", () => new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6)), mat("raca", () => new THREE.MeshBasicMaterial({ color: 0xff2a10 })));
      const b = new THREE.Mesh(geo("blask", () => new THREE.SphereGeometry(0.16, 8, 6)), mat("blask", () => new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.9 }))); b.name = "blask"; b.position.y = -0.2; r.add(b); return r; }
    case "pilka": return new THREE.Mesh(geo("pilkaZap", () => new THREE.SphereGeometry(0.11, 14, 10)), std("#f2f2f2", { roughness: 0.5 }));
    case "mikrofon": { const g = new THREE.Group(); g.add(new THREE.Mesh(geo("mikR", () => new THREE.CylinderGeometry(0.015, 0.012, 0.18, 8)), std("#1b1b1b"))); const k = new THREE.Mesh(geo("mikK", () => new THREE.SphereGeometry(0.03, 10, 8)), std("#555a61", { metalness: 0.5 })); k.position.y = 0.1; g.add(k); return g; }
    case "notes": return new THREE.Mesh(geo("notes", () => new THREE.BoxGeometry(0.15, 0.014, 0.21)), std("#23272f"));
    case "torba": return new THREE.Mesh(geo("torbaR", () => new THREE.BoxGeometry(0.34, 0.22, 0.16)), std(u.rola === "ratownik" ? "#f4f4f4" : "#c62828"));
    case "gasnica": { const g = new THREE.Group(); const b = new THREE.Mesh(geo("gasnicaB", () => new THREE.CylinderGeometry(0.07, 0.07, 0.42, 14)), std("#c4161c", { roughness: 0.35, metalness: 0.1 })); b.position.y = -0.22; g.add(b);
      const z = new THREE.Mesh(geo("gasnicaZ", () => new THREE.BoxGeometry(0.05, 0.06, 0.09)), std("#1b1b1b", { roughness: 0.4 })); z.position.y = 0.02; g.add(z); return g; } // 2.1.18: gaśnica (art. 6 ust. 1 pkt 7 ustawy o bezpieczeństwie imprez masowych)
    default: return null; // radio, identyfikator, tarcza — scena (Mecz3D: tarcze w szyku, akredytacje)
  }
}

export interface OpcjeOsoby3D { dna?: number; budowa?: BudowaCiala; osoba?: string; seed?: number; model?: boolean; lekka?: boolean; twarz?: boolean; siwy?: boolean; lysy?: boolean; twarzOs?: Parameters<typeof stworzPostac>[0]["twarzOs"] }

/** Postać osoby z gotowego ubioru (komplet, skala, nakrycie głowy, szalik, rekwizyty w dłoniach). */
export function postacZUbioru(u: UbiorOsoby, o: OpcjeOsoby3D = {}, rekwizyty = true): Postac {
  const p = stworzPostac({ ...o, ...opcjePostaciOsoby(u), nr: 0, seed: o.seed ?? 1, model: o.model ?? true } as Parameters<typeof stworzPostac>[0]);
  if (u.skala !== 1) p.g.scale.multiplyScalar(u.skala);
  p.g.userData.ubiorOsoby = u;
  if (u.czapka === "zimowa" || u.czapka === "z daszkiem" || u.szalik)
    dodajCzapkeISzalik(p, { czapka: u.czapka === "zimowa" || u.czapka === "z daszkiem" ? u.czapka : "brak", szalik: u.szalik, kolor: u.kolorCzapki, dodatek: u.barwyKlubu?.[1] ?? u.dodatek, barwyKlubu: u.barwyKlubu, pompon: true } as Parameters<typeof dodajCzapkeISzalik>[1]);
  const n = nakrycie(u); if (n) naGlowie(p, n);
  if (rekwizyty) { let reka: 0 | 1 = 0; for (const a of u.akcesoria) { const r = rekwizyt(a, u); if (!r) continue; r.name = `rekwizyt-${a}`; wDloni(p, reka, r, a === "pilka" ? 0.05 : 0.06); reka = reka ? 0 : 1; } }
  return p;
}

/** Postać osoby wg roli i warunków (jedno wywołanie dla scen). */
export function postacOsoby(rola: RolaOsobyTla, osobaId: string, w: WarunkiOsoby = {}, o: OpcjeOsoby3D = {}, rekwizyty = true): Postac {
  return postacZUbioru(ubiorOsoby(rola, osobaId, w), { osoba: osobaId, ...o }, rekwizyty);
}
