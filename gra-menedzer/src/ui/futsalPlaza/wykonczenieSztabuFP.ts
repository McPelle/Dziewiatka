// 2.3.0 UBIÓR: wykończenie ubrania sztabu hali i plaży (lawkaFP) — osobno, żeby test mógł je sprawdzić bez ekranów gry. Wzory: opis przy zestawSztabuFP.
import * as THREE from "three";
import { koduj } from "../../engine/generatorKolnierzy/kod";
import { roznicaKolorow } from "../strojeDane";
import { krojKolnierza3d } from "../three/krojKolnierza3d";
import { medalNaSzyi } from "../three/pucharWDloniach";
import type { Postac } from "../three/zawodnik3d";
import { znakiOdziezyKlubu } from "../ubior3d";

const KARTA = { mat: undefined as THREE.MeshStandardMaterial | undefined };
/** Karta akredytacji na smyczy: biała z ramką w barwie smyczy i zdjęciem jako szarym polem (bez napisów i logotypów — MODEL). */
function kartaNaSmyczy(p: Postac, barwa: string): void {
  if (!KARTA.mat) { KARTA.mat = new THREE.MeshStandardMaterial({ color: "#f4f5f7", roughness: 0.45 }); KARTA.mat.name = "karta"; }
  const k = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.092, 0.002), KARTA.mat), czesc = (w: number, h: number, y: number, kol: string) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: kol, roughness: 0.6 })); (q.material as THREE.Material).name = "karta"; q.position.set(0, y, 0.0016); k.add(q); };
  k.add(m); czesc(0.064, 0.02, 0.036, barwa); czesc(0.028, 0.034, 0.004, "#9aa3ae"); czesc(0.046, 0.006, -0.024, "#2a2f38"); czesc(0.036, 0.005, -0.034, "#8a929c"); medalNaSzyi(p, k, barwa); const md = p.rig?.korzen.userData.medal as { g: THREE.Object3D } | undefined; if (!md) return; md.g.traverse((o) => { o.userData.wszystkieLod = true; }); // smycz jest cienka — 9 mm przed ubraniem, żeby nie tonęła w fałdach
  const w = new THREE.Vector3(0, 0, 0.009).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion())), ro = md.g.parent; if (ro) { const a = md.g.getWorldPosition(new THREE.Vector3()).add(w); md.g.position.copy(ro.worldToLocal(a)); }
}
/** 2.3.0: wykończenie sztabu — kołnierzyk i guziki polo, herb i producent na piersi, smycz z kartą na najwyższym szczeblu; słaby telefon: bez zmian. */
export function wykonczSztab(p: Postac, polo: boolean, o: { kolor: string; dodatek: string; marka?: string; herb?: string; karta: boolean }): void {
  if (polo) krojKolnierza3d(p.g, koduj({ typ: "polo", szer: 24, glab: 90, guziki: 3, pasy: roznicaKolorow(o.kolor, o.dodatek) > 60 ? 1 : 0, uklad: 0, lam: false, wst: 0, gladki: true, gs: 0, c1: o.kolor /* kołnierzyk i plisa jak koszulka, sam pasek w barwie klubu — kontrastowe rogi i plisa wyglądały z daleka jak trzy krople */, c2: o.dodatek, c3: o.dodatek, c4: o.dodatek }));
  if (o.marka) znakiOdziezyKlubu(p.rig ?? undefined, { marka: o.marka, kolor: o.kolor }, o.herb);
  if (o.karta) kartaNaSmyczy(p, roznicaKolorow(o.kolor, "#1f4fa8") > 90 ? "#1f4fa8" : "#e8b21e");
}
