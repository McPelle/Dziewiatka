// Dopasowanie ruchu (lekki „motion matching”) dla klipów z generatora ruchu (scripts/silnik → ruch_cechy.json).
// Zamiast startować nowy klip od klatki 0 i przenikać (stopy przeskakują, krok „gubi fazę”), wybiera klatkę wejścia, której cechy
// — pozycje i prędkości kostek względem postaci, wysokość i prędkość miednicy, kontakt stóp z murawą — są najbliższe bieżącej pozie.
// Koszt: kilkadziesiąt klatek × 18 liczb na wybór (mikrosekundy) — liczone tylko przy zmianie klipu, nie co klatkę.
// Nowy plik — gra go jeszcze nie używa (podpięcie: patrz scripts/silnik/README.md, sekcja „Podpięcie”).
import * as THREE from "three";

/** Format ruch_cechy.json: na klatkę 18 liczb (opis w polu `opis`). */
export interface CechyKlipow { fps: number; opis?: string; klipy: Record<string, number[][]> }
export const LICZBA_CECH = 18;
/** Wagi cech: stopy (pozycja/prędkość) najważniejsze, kontakt mocno (stopa w podporze nie może „przeskoczyć” w powietrze). */
const WAGI = [1.5, 1, 1.5, 1.5, 1, 1.5, 0.6, 0.4, 0.6, 0.6, 0.4, 0.6, 1, 0.3, 0.3, 0.6, 2, 2];

let dane: CechyKlipow | null = null;
let skala: number[] = new Array(LICZBA_CECH).fill(1);

/** Wczytuje cechy (np. z importu JSON) i liczy normalizację (odchylenie standardowe każdej cechy po wszystkich klatkach). */
export function zaladujCechy(c: CechyKlipow) {
  dane = c;
  const suma = new Array(LICZBA_CECH).fill(0), kw = new Array(LICZBA_CECH).fill(0); let n = 0;
  for (const kl of Object.values(c.klipy)) for (const f of kl) { for (let i = 0; i < LICZBA_CECH; i++) { suma[i] += f[i]; kw[i] += f[i] * f[i]; } n++; }
  skala = suma.map((s, i) => { const sr = s / Math.max(1, n); const sd = Math.sqrt(Math.max(1e-6, kw[i] / Math.max(1, n) - sr * sr)); return WAGI[i] / sd; });
}
export const cechyGotowe = () => !!dane;

function koszt(a: ArrayLike<number>, b: ArrayLike<number>) {
  let s = 0; for (let i = 0; i < LICZBA_CECH; i++) { const d = (a[i] - b[i]) * skala[i]; s += d * d; } return s;
}

/** Najlepsza klatka wejścia do klipu dla bieżących cech postaci. `okno` — ogranicz wyszukiwanie do części klipu (np. [0, 0.3] dla akcji jednorazowych). */
export function najlepszaKlatka(klip: string, biezace: ArrayLike<number>, okno: [number, number] = [0, 1]) {
  const kl = dane?.klipy[klip]; if (!kl || kl.length === 0) return null;
  const a = Math.floor(okno[0] * (kl.length - 1)), b = Math.ceil(okno[1] * (kl.length - 1));
  let best = a, bk = Infinity;
  for (let i = a; i <= b; i++) { const k = koszt(kl[i], biezace); if (k < bk) { bk = k; best = i; } }
  return { klatka: best, czas: best / (dane!.fps || 30), koszt: bk };
}

/** Tablica przejść faz między dwoma zapętlonymi klipami (np. trucht → sprint): dla każdej klatki źródła — najbliższa klatka celu.
 *  Użycie przy mieszaniu wag: cel.time = mapa[klatkaŹródła] / fps — obie nogi w tej samej fazie, bez „nożyc” przy przenikaniu. */
export function mapaFaz(zrodlo: string, cel: string): number[] {
  const z = dane?.klipy[zrodlo], c = dane?.klipy[cel]; if (!z || !c) return [];
  return z.map((f) => { let best = 0, bk = Infinity; for (let i = 0; i < c.length; i++) { const k = koszt(c[i], f); if (k < bk) { bk = k; best = i; } } return best; });
}

/** Stan do liczenia prędkości cech z kolejnych klatek (jeden na postać). */
export interface StanCech { l?: THREE.Vector3; r?: THREE.Vector3; m?: THREE.Vector3; t?: number }
const _l = new THREE.Vector3(), _r = new THREE.Vector3(), _m = new THREE.Vector3(), _q = new THREE.Quaternion();

/** Cechy bieżącej pozy postaci (układ postaci jak w ruch_cechy.json: x w lewo, y w górę, z do przodu).
 *  `korzen` — obiekt postaci (g), kości: foot_l, foot_r, pelvis. `wynik` — tablica 18 liczb (bez alokacji). */
export function cechyZRigu(korzen: THREE.Object3D, kosci: Record<string, THREE.Object3D | undefined>, stan: StanCech, czas: number, wynik: number[]) {
  const fl = kosci.foot_l, fr = kosci.foot_r, pe = kosci.pelvis; if (!fl || !fr || !pe) return wynik;
  korzen.updateMatrixWorld(true);
  fl.getWorldPosition(_l); fr.getWorldPosition(_r); pe.getWorldPosition(_m);
  const dt = stan.t != null ? Math.max(1e-3, czas - stan.t) : 0;
  korzen.getWorldQuaternion(_q).invert();
  const sk = korzen.getWorldScale(new THREE.Vector3()).y || 1;
  const lok = (v: THREE.Vector3, o: number) => { const p = korzen.worldToLocal(v.clone()); wynik[o] = p.x; wynik[o + 1] = p.y; wynik[o + 2] = p.z; };
  const pred = (v: THREE.Vector3, prev: THREE.Vector3 | undefined, o: number) => {
    if (!prev || !dt) { wynik[o] = wynik[o + 1] = wynik[o + 2] = 0; return; }
    const d = v.clone().sub(prev).divideScalar(dt * sk).applyQuaternion(_q); wynik[o] = d.x; wynik[o + 1] = d.y; wynik[o + 2] = d.z;
  };
  lok(_l, 0); lok(_r, 3); pred(_l, stan.l, 6); pred(_r, stan.r, 9);
  wynik[12] = korzen.worldToLocal(_m.clone()).y; pred(_m, stan.m, 13);
  wynik[16] = wynik[1] < 0.1 ? 1 : 0; wynik[17] = wynik[4] < 0.1 ? 1 : 0; // kostka nisko = kontakt
  stan.l = (stan.l ?? new THREE.Vector3()).copy(_l); stan.r = (stan.r ?? new THREE.Vector3()).copy(_r); stan.m = (stan.m ?? new THREE.Vector3()).copy(_m); stan.t = czas;
  return wynik;
}

/** Start akcji od najlepiej dopasowanej klatki (zamiast reset() od 0). Zwraca wybrany czas albo null (brak cech — zwykły start). */
export function wejdzDopasowanie(akcja: THREE.AnimationAction, biezace: ArrayLike<number>, okno: [number, number] = [0, 0.35]) {
  const w = najlepszaKlatka(akcja.getClip().name, biezace, okno); if (!w) return null;
  akcja.time = Math.min(w.czas, akcja.getClip().duration - 1e-3); return w.czas;
}
