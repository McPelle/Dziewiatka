// OBRÓT PIŁKI W OBRAZIE (zgłoszenie gracza 30.12: „piłka się ślizga”). Rdzeń liczy rotację (StanPilki.w), ale scena rysowała samo
// położenie. Tu z ruchu narysowanej piłki powstaje jej obrót — jedna zasada dla trawy, hali i plaży, na żywo i w powtórce:
//  • przy ziemi: toczenie bez poślizgu — kąt = droga / promień NARYSOWANEJ piłki (punkt styku stoi względem podłoża),
//    oś pozioma, prostopadła do ruchu; po zmianie kierunku oś zmienia się razem z nim;
//  • w locie: rotacja z rdzenia (podkręcenie, wsteczna po podcince); bez danych (powtórka, główka) — ostatnia, powoli gasnąca;
//  • w rękach (bramkarz, aut) — bez własnego obrotu; cięcie kamery albo przestawienie piłki — bez skoku obrotu.
// Bardzo szybki strzał: kąt na klatkę najwyżej MAKS_KAT, inaczej wzór „stoi” albo kręci się wstecz (złudzenie koła od wozu).
import * as THREE from "three";

export const MAKS_KAT = 1.25;
const OS = new THREE.Vector3(), Q = new THREE.Quaternion();

export class ObrotPilki {
  private px = 0; private py = 0; private pz = 0; private t = NaN;
  /** prędkość kątowa w układzie obrazu [rad/s] */ readonly w = new THREE.Vector3();
  /** kąt obrotu w ostatniej klatce [rad] (pomiary) */ kat = 0;

  /** Jedna klatka. `t` — zegar obrazu (gra albo powtórka), `r` — promień narysowanej piłki, `ziemia` — wysokość środka piłki leżącej,
   *  `wRdzen` — rotacja z rdzenia, `f` — odbicie stron boiska (±1), `trzymana` — w rękach. */
  klatka(pilka: THREE.Object3D, t: number, r: number, ziemia: number, wRdzen?: readonly number[] | null, f = 1, trzymana = false): void {
    const p = pilka.position, dt = t - this.t, dx = p.x - this.px, dy = p.y - this.py, dz = p.z - this.pz;
    this.px = p.x; this.py = p.y; this.pz = p.z; this.t = t; this.kat = 0;
    if (!(dt > 0)) return; // pauza, cofnięcie do powtórki
    if (dt > 0.6 || Math.hypot(dx, dy, dz) > Math.max(1.2, 60 * dt)) { this.w.set(0, 0, 0); return; } // cięcie albo przestawienie
    if (trzymana) { this.w.multiplyScalar(Math.exp(-dt * 12)); return; }
    if (p.y < ziemia + 0.04) this.w.set(dz / r / dt, this.w.y * Math.exp(-dt * 2), -dx / r / dt); // toczenie: ω = n × v / r
    else if (wRdzen && Math.hypot(wRdzen[0], wRdzen[1], wRdzen[2]) > 0.5) this.w.set(wRdzen[0] * f, wRdzen[1], wRdzen[2] * f);
    else this.w.multiplyScalar(Math.exp(-dt * 0.25));
    const om = this.w.length(); if (om < 1e-4) return;
    this.kat = Math.min(MAKS_KAT, om * dt); OS.copy(this.w).divideScalar(om);
    pilka.quaternion.premultiply(Q.setFromAxisAngle(OS, this.kat)).normalize();
  }
}
