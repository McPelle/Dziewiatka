// ŻYCIE POSTACI 3D (sceny rozmów i konferencji): kontakt wzrokowy, kiwanie głową w rytm mowy, odwracanie wzroku,
// mikroruchy głowy (nikt nie stoi jak manekin) i usta z mowa3d. Działa na modelach z Blendera (rig) przez korekty kości
// `rig.postawa` (neck_01, head, spine_03 — mnożone po mikserze w pilkarzModel), postać proceduralna — przez obrót tułowia.
// Każda postać ma własny rytm z ziarna (faza), więc sala nie rusza się „chórem”.
import * as THREE from "three";
import type { Postac } from "../zawodnik3d";
import { morfyMowy, Mowca } from "./mowa3d";

export interface ZyciePostaci {
  p: Postac;
  mowca: Mowca;
  /** bieżący skręt i pochylenie głowy [rad] (wygładzone) */ yaw: number; pitch: number;
  /** cel spojrzenia (świat) albo null — przed siebie */ cel: THREE.Vector3 | null;
  /** odwrócenie wzroku (zakłopotanie, złość): 0..1 */ unik: number;
  /** temperament: siła gestów i ust (0,7 … 1,2) */ sila: number;
  /** licznik mikroskoków wzroku */ sakT: number; sakY: number; sakP: number;
  faza: number;
  /** P9: ostatnio obsłużona granica frazy (mrugnięcie + oddech) i uniesienie brwi na akcencie */ frazy: number; oddech: number;
}

export function zycie(p: Postac, sila = 1): ZyciePostaci {
  return { p, mowca: new Mowca(), yaw: 0, pitch: 0, cel: null, unik: 0, sila, sakT: 0.5 + (p.faza % 1), sakY: 0, sakP: 0, faza: p.faza, frazy: 0, oddech: 0 };
}

const _v = new THREE.Vector3(), _g = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ");
const kosci = (p: Postac) => {
  const r = p.rig; if (!r) return null;
  const u = p.g.userData as { zycieKosci?: { k: THREE.Object3D; q: THREE.Quaternion; baza: THREE.Quaternion; udzial: number; pion: number }[] };
  if (!u.zycieKosci) {
    u.zycieKosci = [];
    for (const [k, q] of r.postawa) {
      const udzial = k.name === "neck_01" ? 0.45 : k.name === "head" ? 0.4 : k.name === "spine_03" ? 0.15 : 0;
      const pion = k.name === "head" ? 0.65 : k.name === "neck_01" ? 0.35 : 0;
      if (udzial) u.zycieKosci.push({ k, q, baza: q.clone(), udzial, pion });
    }
  }
  return u.zycieKosci;
};

/**
 * Klatka życia postaci: spojrzenie na `cel`, mikroruchy, kiwanie w rytm mowy (mówiący) lub co jakiś czas (słuchający),
 * usta z mowcy. `t` — czas sceny [s], `teraz` — performance.now().
 */
export function krokZycia(z: ZyciePostaci, dt: number, t: number, teraz: number) {
  const p = z.p;
  // cel spojrzenia w układzie postaci (przód = +Z)
  let yawC = Math.sin(t * 0.23 + z.faza) * 0.08, pitchC = 0.04;
  if (z.cel) {
    // kierunek od GŁOWY (kość head — siedzący, stojący, różny wzrost) do celu, w układzie postaci bez skali
    const g0 = (p.g.userData as { glowaKosc?: THREE.Object3D | null }).glowaKosc ?? ((p.g.userData as { glowaKosc?: THREE.Object3D | null }).glowaKosc = p.rig?.korzen.getObjectByName("head") ?? null);
    if (g0) g0.getWorldPosition(_g); else _g.set(p.g.position.x, p.g.position.y + 1.2, p.g.position.z);
    _v.copy(z.cel).sub(_g); p.g.getWorldQuaternion(_q).invert(); _v.applyQuaternion(_q);
    yawC = Math.atan2(_v.x, Math.max(0.05, _v.z)); pitchC = -Math.atan2(_v.y, Math.max(0.3, Math.hypot(_v.x, _v.z))) * 0.8 - 0.1; // −0,1: klipy siedzenia mają głowę lekko w dół — wzrok na wysokość oczu rozmówcy
  }
  // odwrócenie wzroku: spojrzenie w dół i w bok (zakłopotanie / złość)
  yawC += z.unik * (z.faza % 2 > 1 ? 0.5 : -0.5); pitchC += z.unik * 0.25;
  // mikroskoki wzroku (sakkady) co 0,4–2 s — drobne, szybkie
  z.sakT -= dt; if (z.sakT <= 0) { const h = Math.sin(t * 12.9898 + z.faza * 78.233) * 43758.5453; const r = h - Math.floor(h); z.sakT = 0.4 + r * 1.6; z.sakY = (r - 0.5) * 0.09; z.sakP = (((r * 7) % 1) - 0.5) * 0.05; }
  yawC += z.sakY; pitchC += z.sakP;
  // mowa: kiwanie głową na akcentach (sylaby otwarte), słuchający — potakuje od czasu do czasu
  const w = z.mowca.klatka(teraz);
  // P9: granica frazy — mrugnięcie (ludzie mrugają na przecinku i kropce, nie w środku słowa) i krótki oddech (głowa lekko w górę)
  if (z.mowca.frazy !== z.frazy) { z.frazy = z.mowca.frazy; try { p.twarzM?.mrugnij(); } catch { /* */ } z.oddech = 0.35; }
  z.oddech = Math.max(0, z.oddech - dt); pitchC -= z.oddech * 0.12;
  if (z.mowca.mowi) pitchC += z.mowca.glosnosc * 0.06 * z.sila + Math.sin(t * 5.3 + z.faza) * 0.015;
  else pitchC += Math.max(0, Math.sin(t * 0.9 + z.faza * 3) - 0.92) * 1.2; // rzadkie potakiwanie
  yawC = Math.max(-1.1, Math.min(1.1, yawC)); pitchC = Math.max(-0.45, Math.min(0.5, pitchC));
  // wygładzenie: szybko przy dużej zmianie (zwrot głowy), łagodnie przy małej
  const a = 1 - Math.exp(-dt * (Math.abs(yawC - z.yaw) > 0.3 ? 7 : 4));
  z.yaw += (yawC - z.yaw) * a; z.pitch += (pitchC - z.pitch) * a;
  const ks = kosci(p);
  if (ks) for (const k of ks) { _e.set(z.pitch * k.pion, z.yaw * k.udzial, 0); k.q.copy(k.baza).multiply(_q.setFromEuler(_e)); }
  else { p.tulow.rotation.y = z.yaw * 0.4; }
  // usta
  if (p.twarzM?.ustawMowe) p.twarzM.ustawMowe(z.mowca.mowi ? morfyMowy(w, z.sila) : null);
  else if (p.twarz) { // P16: postać proceduralna (zapas, gdy model się nie wczyta) — usta w rytm głosu w minka()
    p.mowaW = z.mowca.mowi ? { szczeka: w.szczeka * Math.min(1.2, z.sila), rozciag: w.rozciag, zacisk: w.zacisk, t: teraz } : null;
  }
  return w;
}
