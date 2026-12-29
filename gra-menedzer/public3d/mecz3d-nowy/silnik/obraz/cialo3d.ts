// Obraz ciała zawodnika w nowym silniku: stopa naprawdę trafia w piłkę (przyjęcie, prowadzenie, kopnięcie), krok zgadza się z dotknięciami,
// a ciało pochyla się przy ruszaniu, hamowaniu i w zakręcie. Klipy zostają bez zmian — to tylko poprawka po mikserze (IK nogi) i obrót postaci.
// Pozę liczymy przed rysowaniem klatki (klatkaRig w haczyku siatki działał już po policzeniu szkieletu: obraz ciała był o klatkę spóźniony, a włosy — nie).
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { klatkaRig, type Rig } from "../../../../src/ui/three/pilkarzModel";

/** Kontakt stopy z piłką: chwila `t` (czas gry), punkt kostki względem ciała [m, układ boiska], wysokość kostki; noga null — ta, która w tej fazie kroku jest z przodu. */
export interface Kontakt { n: "l" | "r" | null; t: number; x: number; z: number; y: number }
export interface ObrazCiala { /** faza kroku z silnika 0..1 */ faza: number; /** o ile fazy przesunie się krok do kontaktu */ doKontaktu: number; kontakty: Kontakt[]; /** przyspieszenie ciała [m/s²] w układzie boiska */ a: [number, number]; /** kierunek ciała */ h: [number, number]; v: number; /** trwa akcja z klipu (bez pochylania i zgrywania kroku) */ akcja: boolean; /** zmęczenie 0..1 */ zmecz: number; /** czas gry */ t: number }

/** Chwila, w której kostka nogi kopiącej jest ~25 cm przed miednicą i najniżej [s] — zmierzone w klipach (dotąd kontakt zakładano ~0,07 s za wcześnie: piłka ruszała, zanim noga do niej doszła). */
export const KONTAKT_STOPY: Record<string, number> = { strzal: 0.5, strzalPodbicie: 0.5, strzalPodbicieB: 0.51, strzalPodbicieC: 0.505, strzalWewnetrzna: 0.53, strzalWolej: 0.435, podanie: 0.47, podanieKrotkie: 0.49, podanieGorne: 0.495, podanieDlugie: 0.46, bramkarzWykop: 0.465 };

interface StanNogi { w: number; x: number; z: number; y: number }
interface Stan { l: StanNogi; r: StanNogi; af: number; ab: number; f: number }
const stany = new WeakMap<Rig, Stan>();
/** Numer klatki sceny i klatka, w której poza postaci jest już policzona — wtedy haczyk rysowania jej nie powtarza. */
let nrKlatki = 0; const policzone = new WeakMap<Rig, number>();
export const nowaKlatka = () => { nrKlatki++; };
/** Liczy pozę postaci teraz (przed rysowaniem). */
export function policzPoze(p: Postac, kam: THREE.Camera) {
  const r = p.rig; if (!r || !p.g.visible) return;
  if (!policzone.has(r)) r.korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const hak = m.onBeforeRender; m.onBeforeRender = function (this: THREE.Object3D, ...a) { if (policzone.get(r) !== nrKlatki) hak.apply(this, a); }; });
  policzone.set(r, nrKlatki); klatkaRig(r, kam);
}
const DOJSCIE = 0.2, POWROT = 0.14, gladko = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Przed animacją: noga kopiąca z silnika (klip lustrzany, gdy kopie druga noga); głowa patrzy na piłkę. */
export function przedAnimacja(p: Postac, noga: "l" | "r" | undefined, pilka: THREE.Vector3) { const r = p.rig; if (!r) return; r.patrz = pilka; const st = r.styl as (Rig["styl"] & { lewa0?: boolean }) | undefined; if (!st) return; st.lewa0 ??= st.lewonozny; st.lewonozny = noga ? noga === "l" : st.lewa0; }

/** Co klatkę, po ustawieniu pozycji i animacji postaci. `f` — odbicie układu boiska w obrazie (±1). */
export function obrazCiala(p: Postac, o: ObrazCiala, f: number, dt: number) {
  const r = p.rig; if (!r || dt <= 0) return; let s = stany.get(r);
  if (!s) { stany.set(r, (s = { l: { w: 0, x: 0, z: 0, y: 0 }, r: { w: 0, x: 0, z: 0, y: 0 }, af: 0, ab: 0, f })); p.g.rotation.order = "YXZ"; const prev = r.poMikserze, st = s; r.poMikserze = (q) => { prev?.(q); nogi(q, st); }; }
  s.f = f; r.stopyIK = true; r.zmeczenie = o.zmecz;
  // krok w rytmie dotknięć piłki: faza z silnika, dosuwana powoli (najwyżej ćwierć tempa kroku — bez ślizgania stóp)
  if (!o.akcja && r.gen && o.v > 0.8 && r.faza !== undefined) { const e = ((((o.faza - r.faza + 0.25) % 0.5) + 0.5) % 0.5) - 0.25, m = 0.25 * (o.v * dt) / Math.max(1, r.Lkroku ?? 2.2); r.faza = (r.faza + kl(e, -m, m) + 1) % 1; }
  // stopy: dojście do piłki i powrót do animacji
  const cel: Record<"l" | "r", { w: number; k: Kontakt } | null> = { l: null, r: null };
  for (const k of o.kontakty) { const za = k.t - o.t, w = za > 0 ? gladko(1 - za / DOJSCIE) : gladko(1 + za / POWROT); if (w <= 0) continue; if (!k.n) { const fz = ((r.faza ?? 0) + o.doKontaktu) % 1; k.n = fz > 0.2 && fz < 0.7 ? "r" : "l"; } const q = cel[k.n]; if (!q || q.w < w) cel[k.n] = { w, k }; }
  for (const n of ["l", "r"] as const) { const c = cel[n], q = s[n], w = c?.w ?? 0; if (c) { const g = q.w < 0.05 ? 1 : 1 - Math.exp(-dt * 40); q.x += (c.k.x - q.x) * g; q.z += (c.k.z - q.z) * g; q.y += (c.k.y - q.y) * g; } q.w += kl(w - q.w, -16 * dt, 16 * dt); }
  r.priorytet = s.l.w > 0 || s.r.w > 0 || o.kontakty.length > 0 || undefined;
  // pochylenie: w przód przy ruszaniu, w tył przy hamowaniu, do środka zakrętu — jak odwrócone wahadło (część całym ciałem, część tułowiem)
  const af = o.akcja ? 0 : o.a[0] * o.h[0] + o.a[1] * o.h[1], ab = o.akcja ? 0 : o.a[0] * o.h[1] - o.a[1] * o.h[0], k = 1 - Math.exp(-dt / 0.11); s.af += (af - s.af) * k; s.ab += (ab - s.ab) * k;
  const luk = Math.abs(r.wLuk ?? 0), przod = kl(Math.atan(s.af / 9.81) * 0.7, -0.17, 0.26), bok = kl(Math.atan(s.ab / 9.81) * 0.8 * (1 - 0.6 * luk), -0.3, 0.3);
  p.g.rotation.x = przod * 0.35; p.g.rotation.z = -bok; r.pochylenie = (r.pochylenie ?? 0) + przod * 0.65;
}
/** Postać bez silnika (powtórka, cieszynka z zapisu): prosto. */
export function wyprostuj(p: Postac) { if (p.g.rotation.x || p.g.rotation.z) p.g.rotation.x = p.g.rotation.z = 0; if (p.rig) { const s = stany.get(p.rig); if (s) { s.l.w = s.r.w = 0; s.af = s.ab = 0; } } }

const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), K2 = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), G = new THREE.Vector3();
/** Obraca kość tak, żeby jej dziecko leżało w kierunku `kier` (świat). */
function celuj(k: THREE.Object3D, dz: THREE.Object3D, kier: THREE.Vector3) { k.getWorldPosition(u); dz.getWorldPosition(w); w.sub(u); if (w.lengthSq() < 1e-8 || !k.parent) return; w.normalize(); qa.setFromUnitVectors(w, kier); k.parent.getWorldQuaternion(qb); k.getWorldQuaternion(qc); k.quaternion.copy(qb.invert().multiply(qa).multiply(qc)); k.updateMatrixWorld(true); }
/** IK dwóch kości: biodro–kolano–kostka; kolano zostaje po tej stronie, na którą zgina je animacja. */
function nogi(r: Rig, s: Stan) {
  if ((s.l.w < 0.01 && s.r.w < 0.01) || !r.g) return; r.g.updateMatrixWorld(true); r.g.getWorldPosition(G); const sk = r.g.scale.y || 1;
  for (const n of ["l", "r"] as const) {
    const q = s[n], th = r.kosci["thigh_" + n], ca = r.kosci["calf_" + n], fo = r.kosci["foot_" + n]; if (q.w < 0.01 || !th || !ca || !fo) continue;
    th.getWorldPosition(H); ca.getWorldPosition(K); fo.getWorldPosition(A); T.set(G.x + q.x * s.f, G.y + Math.max(q.y, 0.08 * sk), G.z + q.z * s.f); T.lerp(A, 1 - q.w);
    const a = K.distanceTo(H), b = A.distanceTo(K); D.subVectors(T, H); const dl = kl(D.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.995); D.normalize();
    const c = (a * a + dl * dl - b * b) / (2 * a * dl), si = Math.sqrt(Math.max(0, 1 - c * c)); P.subVectors(K, H); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) { P.set(0, 0, 1).applyQuaternion(r.g.quaternion); P.addScaledVector(D, -P.dot(D)); } P.normalize();
    K2.copy(H).addScaledVector(D, a * c).addScaledVector(P, a * si); celuj(th, ca, K2.sub(H).normalize()); ca.getWorldPosition(K); T.copy(H).addScaledVector(D, dl); celuj(ca, fo, T.sub(K).normalize());
  }
}
