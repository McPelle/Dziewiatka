// Silnik ruchu 1.7 — lustrzane KLIPY zamiast lustra całej postaci (korzen.scale.x = −1).
// Dawniej lewonożny strzelał/podawał klipem prawonożnym odbitym razem z siatką: odbijał się też numer i nazwisko na plecach,
// przedziałek włosów, herb i znak producenta, a przy zdejmowaniu lustra faza kroku przeskakiwała o pół cyklu.
// Teraz klip jest przeliczany raz (leniwie, wspólny dla wszystkich postaci): ruch kości lewej strony przechodzi na prawą i odwrotnie,
// odbity względem płaszczyzny strzałkowej ciała. Wzór (z dokładnością do symetrii szkieletu spoczynkowego):
//   W'_x = M · W_m(x) · R_m(x)⁻¹ · M · R_x,  L'_x = W'_rodzic(x)⁻¹ · W'_x
// gdzie W — macierz kości w układzie modelu w danej chwili, R — w pozie spoczynkowej, m(x) — kość z drugiej strony, M = diag(−1,1,1).
// Działa dla każdego klipu na tym szkielecie (generator, studio ruchu, mocap), bez założeń o osiach kości.
import * as THREE from "three";

const M = new THREE.Matrix4().makeScale(-1, 1, 1);
export const lustrzanaNazwa = (n: string) => (/_l$/.test(n) ? n.slice(0, -2) + "_r" : /_r$/.test(n) ? n.slice(0, -2) + "_l" : n);

interface Wezel { nazwa: string; rodzic: number; pos: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; restW: THREE.Matrix4; restWInv: THREE.Matrix4 }
let wzor: { wezly: Wezel[]; indeks: Map<string, number> } | null = null;
const pamiec = new WeakMap<THREE.AnimationClip, THREE.AnimationClip>();

/** Szkielet wzorcowy (scena modelu przed jakąkolwiek animacją) — poza spoczynkowa do lustra. Wołane raz po wczytaniu modelu. */
export function ustawSzkieletWzorcowy(scena: THREE.Object3D) {
  if (wzor) return;
  const wezly: Wezel[] = [], indeks = new Map<string, number>();
  const dodaj = (o: THREE.Object3D, rodzic: number, Wr: THREE.Matrix4) => {
    const lok = new THREE.Matrix4().compose(o.position, o.quaternion, o.scale), W = Wr.clone().multiply(lok);
    const i = wezly.length; wezly.push({ nazwa: o.name, rodzic, pos: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), restW: W, restWInv: W.clone().invert() });
    if (o.name && !indeks.has(o.name)) indeks.set(o.name, i);
    for (const c of o.children) if (!(c as THREE.Mesh).isMesh) dodaj(c, i, W);
  };
  for (const c of scena.children) if (!(c as THREE.Mesh).isMesh) dodaj(c, -1, new THREE.Matrix4());
  wzor = { wezly, indeks };
}
export const szkieletWzorcowyGotowy = () => !!wzor;

/** Lustrzana wersja klipu (nazwa + "@lustro"); null — brak szkieletu wzorcowego. Wynik zapamiętany (jeden na klip). */
export function lustrzanyKlip(clip: THREE.AnimationClip): THREE.AnimationClip | null {
  const jest = pamiec.get(clip); if (jest) return jest;
  if (!wzor) return null;
  const { wezly, indeks } = wzor, n = wezly.length;
  // ścieżki klipu wg węzła
  const sciezki = new Map<number, { q?: THREE.Interpolant; p?: THREE.Interpolant }>();
  const czasy = new Set<number>();
  for (const t of clip.tracks) {
    const kropka = t.name.lastIndexOf("."), nazwa = t.name.slice(0, kropka), wl = t.name.slice(kropka + 1), i = indeks.get(nazwa);
    if (i == null || (wl !== "quaternion" && wl !== "position")) continue;
    const e = sciezki.get(i) ?? {}; if (wl === "quaternion") e.q = t.createInterpolant(); else e.p = t.createInterpolant(); sciezki.set(i, e);
    for (const x of t.times) czasy.add(Math.round(x * 1e5) / 1e5);
  }
  const T = [...czasy].sort((a, b) => a - b);
  const W = wezly.map(() => new THREE.Matrix4()), Wp = wezly.map(() => new THREE.Matrix4());
  const mapa = wezly.map((w) => indeks.get(lustrzanaNazwa(w.nazwa)) ?? -1);
  // wyjście: ścieżki dla kości lustrzanych do tych, które klip animuje
  const wyj = new Map<number, { q: number[]; p?: number[] }>();
  for (const [i, e] of sciezki) { const j = mapa[i]; if (j < 0) continue; wyj.set(j, { q: [], p: e.p ? [] : undefined }); }
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), lok = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  for (const t of T) {
    for (let i = 0; i < n; i++) {
      const w = wezly[i], e = sciezki.get(i);
      if (e?.q) { const v = e.q.evaluate(t); q.set(v[0], v[1], v[2], v[3]).normalize(); } else q.copy(w.q);
      if (e?.p) { const v = e.p.evaluate(t); pos.set(v[0], v[1], v[2]); } else pos.copy(w.pos);
      lok.compose(pos, q, w.s);
      if (w.rodzic >= 0) W[i].multiplyMatrices(W[w.rodzic], lok); else W[i].copy(lok);
    }
    for (let i = 0; i < n; i++) { const j = mapa[i] < 0 ? i : mapa[i]; Wp[i].copy(M).multiply(W[j]).multiply(wezly[j].restWInv).multiply(M).multiply(wezly[i].restW); }
    for (const [i, o] of wyj) {
      const r = wezly[i].rodzic; tmp.copy(r >= 0 ? Wp[r] : new THREE.Matrix4()).invert().multiply(Wp[i]);
      tmp.decompose(pos, q, s); o.q.push(q.x, q.y, q.z, q.w); o.p?.push(pos.x, pos.y, pos.z);
    }
  }
  const tracks: THREE.KeyframeTrack[] = [];
  for (const [i, o] of wyj) {
    // ciągłość kwaternionów (bez przeskoku na drugą półsferę — interpolacja nie obraca kości „dookoła”)
    for (let k = 4; k < o.q.length; k += 4) if (o.q[k] * o.q[k - 4] + o.q[k + 1] * o.q[k - 3] + o.q[k + 2] * o.q[k - 2] + o.q[k + 3] * o.q[k - 1] < 0) for (let c = 0; c < 4; c++) o.q[k + c] = -o.q[k + c];
    tracks.push(new THREE.QuaternionKeyframeTrack(wezly[i].nazwa + ".quaternion", T, o.q));
    if (o.p) tracks.push(new THREE.VectorKeyframeTrack(wezly[i].nazwa + ".position", T, o.p));
  }
  const wynik = new THREE.AnimationClip(clip.name + "@lustro", clip.duration, tracks);
  pamiec.set(clip, wynik);
  return wynik;
}

/** Pozycje wskazanych kości w układzie modelu w chwili `t` klipu (na szkielecie wzorcowym) — dla dopasowania ruchu. */
export function pozycjeKlipu(clip: THREE.AnimationClip, t: number, nazwy: string[]): THREE.Vector3[] | null {
  if (!wzor) return null;
  const { wezly, indeks } = wzor;
  let sc = sciezkiKlipu.get(clip);
  if (!sc) {
    sc = new Map();
    for (const tr of clip.tracks) { const k = tr.name.lastIndexOf("."), i = indeks.get(tr.name.slice(0, k)), wl = tr.name.slice(k + 1); if (i == null) continue; const e = sc.get(i) ?? {}; if (wl === "quaternion") e.q = tr.createInterpolant(); else if (wl === "position") e.p = tr.createInterpolant(); sc.set(i, e); }
    sciezkiKlipu.set(clip, sc);
  }
  const W: THREE.Matrix4[] = [], pos = new THREE.Vector3(), q = new THREE.Quaternion(), lok = new THREE.Matrix4();
  for (let i = 0; i < wezly.length; i++) {
    const w = wezly[i], e = sc.get(i);
    if (e?.q) { const v = e.q.evaluate(t); q.set(v[0], v[1], v[2], v[3]).normalize(); } else q.copy(w.q);
    if (e?.p) { const v = e.p.evaluate(t); pos.set(v[0], v[1], v[2]); } else pos.copy(w.pos);
    lok.compose(pos, q, w.s); W.push(w.rodzic >= 0 ? new THREE.Matrix4().multiplyMatrices(W[w.rodzic], lok) : lok.clone());
  }
  return nazwy.map((n) => { const i = indeks.get(n); return i == null ? new THREE.Vector3() : new THREE.Vector3().setFromMatrixPosition(W[i]); });
}
const sciezkiKlipu = new WeakMap<THREE.AnimationClip, Map<number, { q?: THREE.Interpolant; p?: THREE.Interpolant }>>();
