// Poziom szczegółu osób poza boiskiem — osobny lekki plik: używa go też ławka hali i plaży (bez wciągania całego otoczenia stadionu i interfejsu).
import * as THREE from "three";
import { profilAktywny } from "../jakosc4k/profil";
import { ksztaltOdRazu, ustawLodSceny } from "./lodKsztalt";
import type { Postac } from "./zawodnik3d";

const PROG_LOD = [160, 55] as const, _lp = new THREE.Vector3();
/** Wysokość obrazu meczu w prawdziwych pikselach; wpisuje ją co klatkę silnik/obraz/ludzie3d.ts. Dotąd liczyły się piksele CSS, więc na telefonie z DPR 3 ktoś przy linii miał plan trzy razy rzadszy niż zawodnik obok (JL1). */
export const obrazSceny = { wys: 0 };
/** Osób tła stoi obok siebie kilkanaście (loża, brama, rozgrzewka), a z bliska każda ma 60–190 tys. trójkątów: plan bliski dostają od ok. 290 px wzrostu, na „Słabym” od ok. 350 (zawodnicy od 160). */
const rzadziej = (): number => (profilAktywny().profil === "slaby" ? 2.2 : 1.8);
/** poziom szczegółu osoby poza boiskiem z wysokości w pikselach — ta sama reguła co zawodnicy (używa też otoczenieMeczu/akcjeKibicow) */
export function lodPostaci(p: Postac, kam: THREE.Vector3, kamera?: THREE.Camera, wierzch = false): void {
  const tg = Math.tan((((kamera as THREE.PerspectiveCamera | undefined)?.fov ?? 31) * Math.PI) / 360), hb = Math.max(typeof innerHeight === "number" ? innerHeight : 900, obrazSceny.wys / rzadziej());
  const d = Math.max(0.5, p.g.getWorldPosition(_lp).distanceTo(kam)), px = ((p.g.scale.y || 1) * 1.8 / (2 * d * tg)) * hb;
  const akt = (p.g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0, h = (n: 0 | 1 | 2) => (n === akt ? 1 : n < akt ? 1.15 : 1 / 1.15);
  // 2.2.0: wierzch rezerwowego (bluza, kurtka, znacznik) ma kolory także na planach 1/2 (wierzchLod.kolorWierzchuLod) — plan średni jak u innych
  const n: 0 | 1 | 2 = px >= ((p.g.userData.progBliski as number | undefined) ?? PROG_LOD[0]) * h(0) ? 0 : px >= PROG_LOD[1] * h(1) ? 1 : 2; void wierzch;
  if (n === 0) ksztaltOdRazu(p.g); /* świeżo złożona osoba jest od razu na planie bliskim */ if (n === akt) return; ustawLodSceny(p.g, n);
  // 2.2.0: plan daleki służb i zamaskowanych — bez osobnych brył ubrania (5–8 tys. trójkątów każda); scalona postać ma te same kolory
  if (p.g.userData.scalonaZDaleka) p.g.traverse((o) => { if (o.userData.czesc === "Odziez") o.visible = n < 2; });
}
