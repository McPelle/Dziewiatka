// ZMIANY W LOCIE w obrazie (silnik: emocje/lotne.ts). Jedna osoba = jedna postać przez cały mecz: na ławce hali i plaży siedzi ta sama pełna postać meczowa, która potem gra, i ten, kto zszedł, siada
// na ławce sobą. Na ławce ma na koszulce znacznik i spodenki ułożone w siadzie, na boisku ani jednego, ani drugiego. W trakcie gry nic tu nie powstaje: znacznik zakładany jest raz, potem tylko dopinany i odpinany.
import * as THREE from "three";
import type { Wierzch } from "../../../../src/engine/generatorUbioru";
import { receRezerwowego } from "../../../../src/ui/three/receNaLawce";
import { koszulkaPodWierzchem } from "../../../../src/ui/three/sprzet3d";
import { spodenkiWPozie } from "../../../../src/ui/three/strojGladki4k";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { nadrukPlecowPodWierzchem, nalozWierzch } from "../../../../src/ui/ubior3d";

/** Zmiennicy gotowi pod ekranem składów (scena meczu): ławka hali i plaży bierze tę postać, zamiast budować drugą taką samą osobę. */
export const gotowiZmiennicy: { daj: ((id: string) => Postac | undefined) | null } = { daj: null };

type Uklad = ReturnType<typeof receRezerwowego> | undefined;
interface Odpiety { co: [THREE.Object3D, THREE.Object3D][]; jest: boolean }
/** Znacznik na koszulce albo bez (null). Odpięty czeka przy osobie, więc ponowne założenie nic nie kosztuje. */
export function znacznikFP3d(p: Postac, w: Wierzch | null, lekka: boolean): void {
  const r = p.rig; if (!r) return; const u = p.g.userData as { znacznik3d?: Odpiety }; let Z = u.znacznik3d;
  if (!Z) { if (!w) return; nalozWierzch(r, w, lekka); Z = u.znacznik3d = { co: [], jest: true }; r.korzen.traverse((o) => { if (o.parent && (o.name === "odziez-znacznik" || o.userData.znakWierzchu)) Z!.co.push([o, o.parent]); }); return; }
  if (Z.jest === !!w) return; Z.jest = !!w; for (const [o, rodzic] of Z.co) { if (w) rodzic.add(o); else o.removeFromParent(); } nadrukPlecowPodWierzchem(r, !!w); koszulkaPodWierzchem(r, !!w);
  const gps = r.korzen.getObjectByName("modulGps"); if (gps) gps.visible = !w;
}
/** Siada na ławce: spodenki w siadzie i swój układ dłoni (stały dla osoby). */
export function siadaFP(p: Postac, nr: number, lekka: boolean): void { spodenkiWPozie(p.g, true); if (p.rig) p.rig.receLawki ??= (p.g.userData.receFP as Uklad) ?? receRezerwowego(nr, nr >> 3, lekka); }
/** Wstaje z ławki na dłużej: rozgrzewka, wyjście z drużyną, wejście na boisko. */
export function wstajeFP(p: Postac): void { spodenkiWPozie(p.g, false); if (p.rig?.receLawki) { p.g.userData.receFP = p.rig.receLawki; p.rig.receLawki = undefined; } }
/** Liczba stała dla osoby. */
export const nrOsoby = (id: string): number => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000003; return h; };
