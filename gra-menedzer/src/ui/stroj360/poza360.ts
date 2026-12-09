// Poza spoczynkowa postaci w podglądach stroju (okno 360°, obraz postaci): luźne ręce zamiast „na baczność”.
import * as THREE from "three";
import type { Postac } from "../three/zawodnik3d";

// ————————————————————————————— poza spoczynkowa: luźne ręce —————————————————————————————
/** Klip „stoi” trzyma ręce prosto wzdłuż tułowia („na baczność”). W podglądzie 360° (postać stoi w miejscu) — lekko ugięte łokcie,
 *  ramiona odrobinę od tułowia, dłonie obrócone ku udom; drobna zmienność z ziarna osoby. Obrót w osiach modelu (przód = +Z). */
const _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _os = new THREE.Vector3();
function obrocKosc(b: THREE.Object3D | undefined, osModelu: THREE.Vector3, kat: number, gQ: THREE.Quaternion) {
  if (!b || !b.parent) return;
  b.parent.updateWorldMatrix(true, false); b.updateWorldMatrix(false, false);
  _os.copy(osModelu).applyQuaternion(gQ).normalize();
  _q.setFromAxisAngle(_os, kat);
  b.getWorldQuaternion(_qw); b.parent.getWorldQuaternion(_qp);
  b.quaternion.copy(_qp.invert().multiply(_q.multiply(_qw)));
}
export function rozluznijRece(p: Postac, seed: number) {
  const r = p.rig; if (!r) return;
  const gQ = p.g.getWorldQuaternion(new THREE.Quaternion());
  const z = (k: number) => 0.85 + (((seed * 7919 + k * 104729) % 1000) / 1000) * 0.3;
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  for (const [st, s] of [["l", 1], ["r", -1]] as const) {
    const kosc = (n: string) => r.korzen.getObjectByName(`${n}_${st}`);
    obrocKosc(kosc("upperarm"), Z, s * 0.07 * z(1), gQ); // ramię lekko od tułowia
    obrocKosc(kosc("upperarm"), X, -0.05 * z(2), gQ); // i odrobinę w przód
    obrocKosc(kosc("lowerarm"), X, -0.26 * z(3), gQ); // łokieć ugięty ~15°
    obrocKosc(kosc("hand"), Y, -s * 0.2 * z(4), gQ); // dłoń wnętrzem ku udu
    obrocKosc(kosc("hand"), X, -0.12 * z(5), gQ); // lekko zgięty nadgarstek
  }
  p.g.updateMatrixWorld(true);
}

