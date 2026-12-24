// G4.25 — płynne przejścia ruchu: inercyjne wygładzanie pozy po mikserze (inertialization, D. Holden / Bollo, GDC 2016–2018).
// Gdy kość w jednej aktualizacji obraca się o więcej niż próg (zmiana klipu bez przenikania, wejście w akcję, cięcie fazy),
// zapamiętujemy różnicę między poprzednią a nową pozą i wygaszamy ją sprężyną krytycznie tłumioną (półokres ~60 ms).
// Animacja dochodzi do docelowej pozy płynnie, bez szarpnięcia; zwykły ruch (poniżej progu) przechodzi bez zmian.
// Licznik szarpnięć (przed wygładzeniem) — miara do zrzutów (G4.25: przed / po).
import * as THREE from "three";

/** MODEL: próg skoku kąta kości na aktualizację [rad] (~0,35 rad ≈ 20° — szybkie kopnięcie ma ~10–12° na klatkę 60 Hz). */
export const PROG_SKOKU = 0.35;
/** MODEL: półokres wygaszania różnicy [s]. */
export const POLOKRES = 0.06;

/** skokow — skoki celu miksera (zmiany klipu); skokiWyjscia — szarpnięcia widoczne na postaci (po wygładzeniu; bez — = skokow). */
export const statInercji = { skokow: 0, skokiWyjscia: 0, aktualizacji: 0, wylaczona: false };

interface StanKosci { prev: THREE.Quaternion; cel: THREE.Quaternion; off: THREE.Quaternion }
const _q = new THREE.Quaternion(), _inv = new THREE.Quaternion(), ID = new THREE.Quaternion();

export class InercjaPozy {
  private stan = new Map<THREE.Bone, StanKosci>();
  private t = -1;
  /** Po mikserze: kości `kosci` (lokalne kwaterniony) wygładzone; `teraz` — czas [s]. */
  krok(kosci: Record<string, THREE.Bone | undefined>, teraz: number) {
    const dt = this.t < 0 ? 0 : Math.min(0.2, Math.max(0, teraz - this.t)); this.t = teraz;
    const zanik = dt > 0 ? Math.pow(0.5, dt / POLOKRES) : 1; statInercji.aktualizacji++;
    for (const k in kosci) {
      const b = kosci[k]; if (!b) continue;
      let s = this.stan.get(b);
      if (!s) { this.stan.set(b, { prev: b.quaternion.clone(), cel: b.quaternion.clone(), off: new THREE.Quaternion() }); continue; }
      // różnica wygasa: off → tożsamość
      s.off.slerp(ID, 1 - zanik);
      // skok CELU miksera między aktualizacjami (zmiana klipu / fazy) — nie ruch wygładzanego wyjścia
      const kat = 2 * Math.acos(Math.min(1, Math.abs(s.cel.dot(b.quaternion))));
      if (dt > 0 && kat > PROG_SKOKU) {
        statInercji.skokow++;
        // wyjście zostaje tam, gdzie było (prev); różnica do nowego celu wygasa od teraz
        _inv.copy(b.quaternion).invert(); s.off.copy(s.prev).multiply(_inv);
      }
      s.cel.copy(b.quaternion);
      if (statInercji.wylaczona) s.off.identity();
      _q.copy(s.off).multiply(b.quaternion);
      if (dt > 0 && 2 * Math.acos(Math.min(1, Math.abs(s.prev.dot(_q)))) > PROG_SKOKU) statInercji.skokiWyjscia++;
      b.quaternion.copy(_q); s.prev.copy(_q);
    }
  }
}
