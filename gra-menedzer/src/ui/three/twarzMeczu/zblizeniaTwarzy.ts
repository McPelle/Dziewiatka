// ZBLIŻENIA TWARZY w realizacji TV meczu: półzbliżenie „głowa i klatka piersiowa” (teleobiektyw ~28°, kamera ≥ 3 m — ODL_MIN_TWARZY)
// na zawodnika, trenera albo sędziego —
// po golu (strzelec), przy kartce (ukarany), przed karnym (wykonawca), przy kontuzji (leżący), po zmarnowanej okazji.
// Kamera przed twarzą, lekko z boku, nieco powyżej oczu; cel trochę pod oczami (barki w kadrze). Leżący — kamera z góry z boku.
// Używane przez Mecz3D (przebitka „twarz”, cieszynka, karny); wynik w camPoz/camCel, scena sama tnie ujęcie (tryb „lawkaTV”).
import * as THREE from "three";
import type { Postac } from "../zawodnik3d";

const _g = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Vector3();

export interface KadrTwarzy {
  /** odległość kamery od twarzy [m]; nie mniej niż ODL_MIN_TWARZY (3 m) — bliżej model meczowy wygląda gorzej niż portret */ odl?: number;
  /** kąt z boku od osi twarzy [rad] (TV rzadko kręci idealnie en face) */ bok?: number;
  /** obniżenie celu pod oczy [m] */ nizej?: number;
}

/** Położenie głowy postaci w świecie (kość head modelu; postać proceduralna — wysokość z tułowia). */
export function glowaPostaci(p: Postac, v = _g): THREE.Vector3 {
  const h = (p.g.userData.glowaKosc as THREE.Object3D | null | undefined) ?? (p.g.userData.glowaKosc = p.rig?.korzen.getObjectByName("head") ?? null);
  if (h) return h.getWorldPosition(v);
  return v.set(p.g.position.x, p.g.position.y + 1.7 * p.g.scale.y, p.g.position.z);
}

/**
 * Kadr TV na twarz postaci: ustawia `camPoz` i `camCel`. Zwraca false, gdy postaci nie ma w scenie (niewidoczna).
 * Kamera po tej stronie twarzy, która jest bliżej kamery głównej (`zStrony` — np. trybuna główna), żeby nie stawać w trybunach.
 */
export function kadrTwarzy(p: Postac | undefined | null, camPoz: THREE.Vector3, camCel: THREE.Vector3, o: KadrTwarzy = {}, zStrony?: THREE.Vector3): boolean {
  if (!p || !p.g.visible) return false;
  const v = glowaPostaci(p, _p);
  // nie bliżej niż ODL_MIN_TWARZY: zdziesiątkowany model meczowy z bliska (okolice oczu, wnętrze ust, styk czapki włosów) wygląda gorzej
  // niż portret — półzbliżenie (głowa i klatka piersiowa) zamiast zbliżenia „na oczy” (decyzja po arkuszu twarze-mecz, 9.12)
  const odl = Math.max(ODL_MIN_TWARZY, o.odl ?? ODL_MIN_TWARZY), bok = o.bok ?? 0.3, nizej = o.nizej ?? 0.12;
  if (p.poza === "lezy" || v.y < 0.8) { // leżący: z góry, z boku
    camPoz.set(v.x + 1.1, v.y + 1.5, v.z + 1.3); camCel.set(v.x, v.y, v.z); return true;
  }
  p.g.getWorldQuaternion(_q);
  let kat = Math.atan2(2 * (_q.w * _q.y + _q.x * _q.z), 1 - 2 * (_q.y * _q.y + _q.x * _q.x)); // kierunek twarzy (yaw postaci)
  // tył do trybuny głównej? kadr i tak od przodu twarzy, ale z boku bliżej kamery głównej
  const s = zStrony ? Math.sign(Math.sin(Math.atan2(zStrony.x - v.x, zStrony.z - v.z) - kat)) || 1 : 1;
  kat += bok * s;
  camPoz.set(v.x + Math.sin(kat) * odl, v.y + 0.05, v.z + Math.cos(kat) * odl);
  camCel.set(v.x, v.y - nizej, v.z);
  return true;
}

/** Najmniejsza odległość kamery od twarzy w realizacji meczu [m] (obiektyw 28°, ekran telefonu pionowo: głowa ≈ 15% wysokości kadru). */
export const ODL_MIN_TWARZY = 3.0;
/** Cieszynka: okno zbliżenia twarzy strzelca w czasie radości [s od gola] — po pierwszym biegu, przed przebitkami ławki. */
export const OKNO_CIESZYNKI: [number, number] = [1.5, 2.8];
/** Karny: zbliżenie wykonawcy w pierwszych sekundach przygotowania (czas pozostały stałego fragmentu > progu). */
export const PROG_KARNEGO = 1.6;
