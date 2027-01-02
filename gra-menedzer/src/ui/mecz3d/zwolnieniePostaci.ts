// Zawodnik po zmianie albo czerwonej kartce już nie wraca (Przepis 3), a jego siatki i obrazy zostawały na karcie do końca meczu: po komplecie zmian i dogrywce ok. 150 MB.
// Tu znikają kilkanaście sekund po zejściu z boiska. Zwalniane jest tylko to, czego nie używa nikt inny w scenie (stroje, włosy i kości są w większości wspólne).
import * as THREE from "three";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { Postac } from "../three/zawodnik3d";
import { zapomnijOsobe } from "../mecz2/silnik/obraz/koniecSceny";
/** Siatka części i jej odmiany odłożone na inną odległość albo pozę. */
const siatkiOsoby = (o: THREE.Object3D): THREE.BufferGeometry[] => { const L: THREE.BufferGeometry[] = [], w = (x: unknown, n: number): void => { const g = x as THREE.BufferGeometry | null | undefined; if (!g?.isBufferGeometry || L.includes(g)) return; L.push(g); if (n < 3) for (const y of Object.values(g.userData)) w(y, n + 1); }; w((o as THREE.Mesh).geometry, 0); for (const y of Object.values(o.userData)) w(y, 1); for (const y of (o.userData.siatkiWlosow as (() => unknown[]) | undefined)?.() ?? []) w(y, 1); return L; };

const materialy = (o: THREE.Object3D): THREE.Material[] => { const m = (o as THREE.Mesh).material; return !m ? [] : Array.isArray(m) ? m : [m]; };
/** Obrazy materiału: zwykłe pola i to, co dokłada shader (nadruki, twarz, brud). */
function obrazy(r: THREE.WebGLRenderer, m: THREE.Material, dod: (t: THREE.Texture) => void) {
  for (const v of Object.values(m)) if ((v as THREE.Texture | null)?.isTexture) dod(v as THREE.Texture); const u = ((r.properties.get(m) as { uniforms?: Record<string, { value?: unknown }> }).uniforms ?? {}); for (const q of Object.values(u)) { const v = q?.value; for (const x of Array.isArray(v) ? v : [v]) if ((x as THREE.Texture | null)?.isTexture) dod(x as THREE.Texture); }
}
const atrybuty = (g: THREE.BufferGeometry, dod: (a: object) => void) => { for (const a of Object.values(g.attributes)) dod((a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as unknown as THREE.InterleavedBufferAttribute).data : a); if (g.index) dod(g.index); for (const l of Object.values(g.morphAttributes)) for (const a of l ?? []) dod(a); };

/** Usuwa postać ze sceny i z karty. `inni` — postacie, które istnieją poza sceną (gotowi zmiennicy). Zwraca liczbę zwolnionych siatek i obrazów. */
export function zwolnijPostac(r: THREE.WebGLRenderer, scena: THREE.Object3D, p: Postac, inni: Iterable<Postac>): { siatki: number; obrazy: number } {
  p.g.removeFromParent(); const G = new Set<THREE.BufferGeometry>(), M = new Set<THREE.Material>(), T = new Set<THREE.Texture>(), A = new Set<object>(), SK = new Set<THREE.Skeleton>();
  const licz = (o: THREE.Object3D) => { for (const g of siatkiOsoby(o)) if (!G.has(g)) { G.add(g); atrybuty(g, (a) => A.add(a)); } for (const m of materialy(o)) if (!M.has(m)) { M.add(m); obrazy(r, m, (t) => T.add(t)); } const s = (o as THREE.SkinnedMesh).skeleton; if (s) SK.add(s); };
  scena.traverse(licz); for (const q of inni) q.g.traverse(licz); if ((scena as THREE.Scene).environment) T.add((scena as THREE.Scene).environment!);
  let siatki = 0, ob = 0; const g0 = new Set<THREE.BufferGeometry>(), m0 = new Set<THREE.Material>(), t0 = new Set<THREE.Texture>(), s0 = new Set<THREE.Skeleton>();
  p.g.traverse((o) => { for (const g of siatkiOsoby(o)) if (!G.has(g)) g0.add(g); for (const m of materialy(o)) if (!M.has(m)) { m0.add(m); obrazy(r, m, (t) => { if (!T.has(t)) t0.add(t); }); } const s = (o as THREE.SkinnedMesh).skeleton; if (s && !SK.has(s)) s0.add(s); });
  for (const g of g0) { const komplet = { ...g.attributes }, lista = g.index, ksztalty = { ...g.morphAttributes }; // wspólne atrybuty zostają na karcie: przed zwolnieniem schodzą z tej geometrii
    for (const [n, a] of Object.entries(g.attributes)) if (A.has((a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as unknown as THREE.InterleavedBufferAttribute).data : a)) g.deleteAttribute(n); if (g.index && A.has(g.index)) g.index = null; for (const [n, l] of Object.entries(g.morphAttributes)) if (l?.some((a) => A.has(a))) delete g.morphAttributes[n as "position"]; try { g.dispose(); } finally { Object.assign(g.attributes, komplet); g.index = lista; Object.assign(g.morphAttributes, ksztalty); } siatki++; }
  for (const t of t0) { t.dispose(); ob++; } for (const m of m0) m.dispose(); for (const s of s0) s.dispose(); p.g.traverse((o) => { (o.userData.zapomnijWlosy as (() => void) | undefined)?.(); }); /* funkcje na włosach trzymałyby całą osobę */ return { siatki, obrazy: ob };
}

/** Pilnuje, kto zszedł na dobre (tylko 11 na 11: w hali i na plaży zawodnik może wrócić). */
export class Zwalnianie {
  private od = new Map<string, number>(); private nast = 0; readonly stat = { osoby: 0, siatki: 0, obrazy: 0, ms: 0 };
  /** `spokoj` — nie leci powtórka i nikt nie patrzy z bliska; po jednej osobie na wywołanie, żeby nie zatrzymać obrazu */
  krok(t: number, spokoj: boolean, k: { r: THREE.WebGLRenderer; scena: THREE.Object3D; postacie: Map<string, Postac>; ciala: ReadonlyMap<string, unknown>; m: MeczLive; inni: () => Iterable<Postac>; zapomnij?: (id: string) => void }): void {
    if (t < this.nast) return; this.nast = t + 1.5; const { m } = k, moze = (id: string) => m.dom.naBoisku.includes(id) || m.gosc.naBoisku.includes(id) || (m.pozaBoiskiem ?? []).some((q) => q.id === id);
    for (const [id, p] of k.postacie) { if (k.ciala.has(id) || moze(id)) { this.od.delete(id); continue; } const o = this.od.get(id); if (o === undefined) { this.od.set(id, t); continue; } if (!spokoj || t - o < 14) continue; // powtórki sięgają 9 s wstecz
      const t0 = performance.now(); k.postacie.delete(id); this.od.delete(id); try { const w = zwolnijPostac(k.r, k.scena, p, k.inni()); zapomnijOsobe(p); this.stat.osoby++; this.stat.siatki += w.siatki; this.stat.obrazy += w.obrazy; } catch { /* postać i tak zniknęła ze sceny */ } this.stat.ms = Math.max(this.stat.ms, performance.now() - t0); k.zapomnij?.(id); return; }
  }
}
