// Łatka 2.1.19 — POSADZENIE POSTACI NIEZALEŻNE OD KLIPU (loża VIP, jeździec w siodle): uda i łydki ustawiane na kierunki docelowe
// (obrót kości z bieżącego kierunku na zadany w układzie kontenera), miednica na wysokości siedziska (kontener przesuwany w pionie).
// Działa po animacji klipu (stoi / siedzi — wynik ten sam), bez kumulacji: mikser co klatkę nadpisuje kości, korekta liczona od nowa.
import * as THREE from "three";

const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vD = new THREE.Vector3(), qP = new THREE.Quaternion(), qK = new THREE.Quaternion(), qR = new THREE.Quaternion();

/** Obraca kość `k` tak, by odcinek k → `dziecko` wskazywał kierunek `cel` (w układzie świata). */
function wyceluj(k: THREE.Object3D, dziecko: THREE.Object3D, cel: THREE.Vector3) {
  k.getWorldPosition(vA); dziecko.getWorldPosition(vB); vD.subVectors(vB, vA); if (vD.lengthSq() < 1e-8) return; vD.normalize();
  qR.setFromUnitVectors(vD, cel); k.parent!.getWorldQuaternion(qP); qK.copy(qP).invert().multiply(qR).multiply(qP); k.quaternion.premultiply(qK); k.updateMatrixWorld(true);
}

export interface Siad {
  /** kierunek uda w układzie kontenera (x — na zewnątrz po stronie nogi, y — w górę, z — przód postaci) */ udo: [number, number, number];
  /** kierunek łydki jw. */ lydka: [number, number, number];
  /** docelowa wysokość miednicy w układzie RODZICA kontenera (siedzisko + ok. 0,1 m) */ miednicaY: number;
}
/** Sadza postać (korzeń szkieletu `korzen`, kontener `kontener` — grupa, w której stoi postać). Brak kości — bez zmian. */
export function posadzOsobe(korzen: THREE.Object3D | undefined, kontener: THREE.Object3D, s: Siad): boolean {
  if (!korzen || !kontener.parent) return false;
  const mied = korzen.getObjectByName("pelvis"), uda = [korzen.getObjectByName("thigh_l"), korzen.getObjectByName("thigh_r")], lydki = [korzen.getObjectByName("calf_l"), korzen.getObjectByName("calf_r")], stopy = [korzen.getObjectByName("foot_l"), korzen.getObjectByName("foot_r")];
  if (!mied || !uda[0] || !uda[1] || !lydki[0] || !lydki[1]) return false;
  korzen.updateMatrixWorld(true);
  const kq = kontener.getWorldQuaternion(new THREE.Quaternion()), mW = mied.getWorldPosition(new THREE.Vector3()), mL = kontener.worldToLocal(mW.clone());
  for (let k = 0; k < 2; k++) {
    const pU = kontener.worldToLocal(uda[k]!.getWorldPosition(new THREE.Vector3())), strona = Math.sign(pU.x - mL.x) || (k ? -1 : 1);
    const cU = new THREE.Vector3(s.udo[0] * strona, s.udo[1], s.udo[2]).normalize().applyQuaternion(kq), cL = new THREE.Vector3(s.lydka[0] * strona, s.lydka[1], s.lydka[2]).normalize().applyQuaternion(kq);
    wyceluj(uda[k]!, lydki[k]!, cU); if (stopy[k]) wyceluj(lydki[k]!, stopy[k]!, cL);
  }
  // miednica na siedzisku: przesunięcie kontenera w pionie (w układzie rodzica)
  const p = kontener.parent; mied.getWorldPosition(mW); p.worldToLocal(mW); kontener.position.y += s.miednicaY - mW.y; kontener.updateMatrixWorld(true);
  return true;
}
/** Siad w loży / na krzesełku: uda poziomo do przodu, łydki pionowo. */
export const SIAD_KRZESLO = (miednicaY: number): Siad => ({ udo: [0.12, -0.08, 1], lydka: [0.03, -1, 0.06], miednicaY });
/** Dosiad jeźdźca: uda w dół i do przodu (ok. 45°), rozchylone na kłodzie; łydki pionowo, lekko do tyłu (przy popręgu). */
export const SIAD_KON = (miednicaY: number): Siad => ({ udo: [0.36, -0.74, 0.58], lydka: [0.1, -1, -0.16], miednicaY });
