// Silnik ruchu 1.7 — dopasowanie ruchu (lekki „motion matching”): przy wejściu w akcję i przy powrocie do biegu wybieramy chwilę
// klipu, w której ułożenie nóg najbardziej przypomina obecną pozę postaci. Cechy: położenie obu stóp względem miednicy
// (w układzie modelu, w jednostkach długości nogi — niezależne od wzrostu). Dzięki temu:
//   • akcja w biegu (podanie, strzał, przyjęcie) startuje z fazy zgodnej z nogą w podporze — przenikanie nie „przestawia” nóg;
//   • po akcji lokomocja wraca w fazie kroku zgodnej z ostatnią pozą akcji (bez „nożyc” przy wyjściu z klipu).
// Tablice cech liczone raz na klip (próbki co 1/30 s), wybór to przegląd kilkudziesięciu wektorów 6-wymiarowych.
import * as THREE from "three";
import { pozycjeKlipu } from "./lustroKlipow";

const KOSCI = ["pelvis", "foot_l", "foot_r", "thigh_l", "calf_l"];
const KROK = 1 / 30;
const pamiec = new WeakMap<THREE.AnimationClip, { t: number[]; f: Float32Array[] }>();

function cechy(p: THREE.Vector3[], out: Float32Array) {
  const [pel, fl, fr, th, ca] = p, noga = Math.max(0.3, th.distanceTo(ca) + ca.distanceTo(fl));
  out[0] = (fl.x - pel.x) / noga; out[1] = (fl.y - pel.y) / noga; out[2] = (fl.z - pel.z) / noga;
  out[3] = (fr.x - pel.x) / noga; out[4] = (fr.y - pel.y) / noga; out[5] = (fr.z - pel.z) / noga;
  return out;
}

function tablica(clip: THREE.AnimationClip) {
  let tb = pamiec.get(clip); if (tb) return tb;
  tb = { t: [], f: [] };
  for (let t = 0; t <= clip.duration + 1e-6; t += KROK) { const p = pozycjeKlipu(clip, t, KOSCI); if (!p) return null; tb.t.push(t); tb.f.push(cechy(p, new Float32Array(6))); }
  pamiec.set(clip, tb); return tb;
}

const _inv = new THREE.Matrix4(), _p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _f = new Float32Array(6);
/** Cechy obecnej pozy rigu (kości po ostatniej aktualizacji miksera i korekt). null — brak kości. */
export function cechyRigu(korzen: THREE.Object3D, out = _f): Float32Array | null {
  korzen.updateMatrixWorld(true); _inv.copy(korzen.matrixWorld).invert();
  for (let i = 0; i < KOSCI.length; i++) { const k = korzen.getObjectByName(KOSCI[i]); if (!k) return null; _p[i].setFromMatrixPosition(k.matrixWorld).applyMatrix4(_inv); }
  return cechy(_p, out);
}

/** Chwila klipu w [t0, t1] najbliższa pozie `f` (kara za późny start: `kara` na sekundę). Zwraca [czas, odległość]. */
export function najlepszaChwila(clip: THREE.AnimationClip, f: Float32Array, t0 = 0, t1 = clip.duration, kara = 0): [number, number] | null {
  const tb = tablica(clip); if (!tb) return null;
  let best = t0, bd = Infinity;
  for (let i = 0; i < tb.t.length; i++) {
    const t = tb.t[i]; if (t < t0 - 1e-6 || t > t1 + 1e-6) continue;
    const g = tb.f[i]; let d = 0; for (let k = 0; k < 6; k++) { const x = g[k] - f[k]; d += k === 1 || k === 4 ? x * x * 2 : x * x; } // wysokość stopy ważniejsza (podpór / wymach)
    d = Math.sqrt(d) + kara * (t - t0);
    if (d < bd) { bd = d; best = t; }
  }
  return [best, bd];
}

/** Wybór wariantu akcji (np. podanie prawą / lewą nogą = klip i jego lustro): najlepsza chwila startu w każdym wariancie,
 *  wariant preferowany (noga wiodąca) wygrywa, chyba że inny pasuje do pozy wyraźnie lepiej (o `margines`). */
export function wybierzWariant(klipy: THREE.AnimationClip[], f: Float32Array, pref: number, tMax: number, kara: number, margines = 0.15): { i: number; t: number; d: number } | null {
  let naj: { i: number; t: number; d: number } | null = null, p: { i: number; t: number; d: number } | null = null;
  for (let i = 0; i < klipy.length; i++) { const w = najlepszaChwila(klipy[i], f, 0, tMax, kara); if (!w) return null; const x = { i, t: w[0], d: w[1] }; if (i === pref) p = x; if (!naj || x.d < naj.d) naj = x; }
  return p && naj && naj.i !== p.i && naj.d < p.d - margines ? naj : p;
}
