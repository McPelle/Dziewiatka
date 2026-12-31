// Zawodnik w kamerze TV ma na telefonie ok. 130 pikseli wysokości, a rysował się z pełnej siatki: ok. 110 tys. trójkątów na osobę (same getry 21 tys. przy 40 pikselach). Tu dostaje drugą, krótszą listę
// trójkątów z tych samych wierzchołków: punkty bliżej siebie niż ok. 9 mm (mniej niż piksel) zastępuje jeden. Kształt, kości, wzór stroju i mapy zostają te same, więc w kadrze TV nie widać różnicy,
// a w zbliżeniu wraca pełna siatka. Cień zawsze bierze krótszą.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { lzejszaPostac } from "./atrybuty";
import { przygotujStopy } from "./stopyNaPodlozu";

/** części, które się skracają, i oczko siatki [m] */
const CZESCI: Record<string, number> = { Skora: 0.009, Getry: 0.009, Koszulka: 0.01, Spodenki: 0.01, Dlonie: 0.006, Buty: 0.007, Stopy: 0.007, KolnierzSzyi: 0.005, Oczy: 0.004 };
/** porównania w narzędziach: ten sam kadr z pełnych siatek */ const PROBA = globalThis as { __pelneListy?: boolean };
interface Para { i: THREE.BufferAttribute; pelna: number; krotka: number }
const gotowe = new WeakMap<THREE.BufferAttribute, Para | null>();

/** Łączy wierzchołki w oczkach: ta sama strona normalnej i ten sam kawałek obrazu (uv); w oczku zostaje punkt najbliższy środka, a punkty na szwie nie ruszają się wcale. */
function skroc(g: THREE.BufferGeometry, oczko: number): Uint32Array | null {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv"), I = g.index!, n = P.count, K = new Float64Array(n), kom = new Map<number, number>(), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  // szew obrazu (np. linia między twarzą a szyją): to samo miejsce ma po obu stronach osobne punkty. Zostają, gdzie były — zastąpione każdy innym sąsiadem rozcinały skórę i przez szyję było widać tło
  const M = new Float64Array(n), razy = new Map<number, number>(); for (let i = 0; i < n; i++) { x[i] = P.getX(i); y[i] = P.getY(i); z[i] = P.getZ(i); M[i] = ((Math.round(x[i] * 1e5) + 262144) * 524288 + Math.round(y[i] * 1e5) + 262144) * 32768 + (Math.round(z[i] * 1e5) & 32767); razy.set(M[i], (razy.get(M[i]) ?? 0) + 1); }
  for (let i = 0; i < n; i++) { if (razy.get(M[i])! > 1) { K[i] = -1 - i; continue; } const o = N ? (N.getX(i) > 0 ? 1 : 0) + (N.getY(i) > 0 ? 2 : 0) + (N.getZ(i) > 0 ? 4 : 0) : 0, u = U ? Math.floor(U.getX(i) * 24) & 31 : 0, v = U ? Math.floor(U.getY(i) * 24) & 31 : 0; K[i] = ((((Math.round(x[i] / oczko) + 512) * 1024 + Math.round(y[i] / oczko) + 512) * 1024 + Math.round(z[i] / oczko) + 512) * 8 + o) * 1024 + u * 32 + v; }
  const nr = new Int32Array(n); let ile = 0; for (let i = 0; i < n; i++) { let q = kom.get(K[i]); if (q === undefined) kom.set(K[i], (q = ile++)); nr[i] = q; } const S = new Float64Array(ile * 4), naj = new Float64Array(ile).fill(1e9), rep = new Int32Array(ile);
  for (let i = 0; i < n; i++) { const q = nr[i] * 4; S[q] += x[i]; S[q + 1] += y[i]; S[q + 2] += z[i]; S[q + 3]++; } for (let i = 0; i < n; i++) { const q = nr[i], c = S[q * 4 + 3], d = (x[i] - S[q * 4] / c) ** 2 + (y[i] - S[q * 4 + 1] / c) ** 2 + (z[i] - S[q * 4 + 2] / c) ** 2; if (d < naj[q]) { naj[q] = d; rep[q] = i; } }
  const w: number[] = [], byl = new Set<number>(); for (let t = 0; t + 2 < I.count; t += 3) { const a = rep[nr[I.getX(t)]], b = rep[nr[I.getX(t + 1)]], c = rep[nr[I.getX(t + 2)]]; if (a === b || b === c || a === c) continue; const mi = Math.min(a, b, c), ma = Math.max(a, b, c), k = (mi * n + (a + b + c - mi - ma)) * n + ma; if (byl.has(k)) continue; byl.add(k); w.push(a, b, c); }
  return w.length && w.length < I.count * 0.72 ? Uint32Array.from(w) : null;
}
function para(g: THREE.BufferGeometry, oczko: number): Para | null {
  const I = g.index!; let q = gotowe.get(I); if (q !== undefined) return q; const k = skroc(g, oczko); if (!k) q = null; else { const T = g.getAttribute("position").count > 65535 ? Uint32Array : Uint16Array, w = new T(I.count + k.length); w.set(I.array as ArrayLike<number>); w.set(k, I.count); q = { i: new THREE.BufferAttribute(w, 1), pelna: I.count, krotka: k.length }; } gotowe.set(I, q); if (q) gotowe.set(q.i, q); return q;
}
/** Zakłada krótsze listy na siatki postaci (raz). Zwraca, ile siatek je dostało. */
export function krotszeListy(p: Postac): number {
  const ud = p.g.userData as { krotsze?: number; malyWKadrze?: boolean }; if (ud.krotsze !== undefined) return ud.krotsze; let ile = 0;
  p.g.traverse((o) => { const m = o as THREE.SkinnedMesh, oczko = CZESCI[String(m.userData.czesc ?? "")], g = m.geometry; if (!oczko || !m.isMesh || m.userData.lod !== undefined || Array.isArray(m.material) || !g?.index) return;
    // skóra to jedna siatka wspólna dla wszystkich ludzi na scenie: druga i następne osoby zastają ją już z obiema listami i też muszą mieć własny wybór. Bez niego w zbliżeniu rysowała się lista
    // zostawiona przez kogoś dalekiego albo przez cień: kanciaste kąciki ust i dziurka przy skrzydełku nosa
    let q = gotowe.get(g.index) ?? null; if (!q) { if (g.groups.length > 1 || g.index.count < 2400 || g.drawRange.start !== 0 || (g.drawRange.count !== Infinity && g.drawRange.count < g.index.count)) return; q = para(g, oczko); if (!q) return; }
    const { i, pelna, krotka } = q; if (g.index !== i) { g.setIndex(i); g.setDrawRange(0, pelna); } ile++; const br = m.onBeforeRender, ar = m.onAfterRender, bs = m.onBeforeShadow, as = m.onAfterShadow;
    /* po narysowaniu zawsze wraca pełna lista: ta sama siatka należy też do osób bez skrótu */ const lista = (k: boolean) => { const s = m.geometry; if (s.index === i) k ? s.setDrawRange(pelna, krotka) : s.setDrawRange(0, pelna); };
    m.onBeforeRender = function (...a) { lista(!!ud.malyWKadrze && !PROBA.__pelneListy); br.apply(this, a); }; m.onAfterRender = function (...a) { lista(false); ar.apply(this, a); };
    m.onBeforeShadow = function (...a) { lista(true); bs.apply(this, a); }; m.onAfterShadow = function (...a) { lista(false); as.apply(this, a); }; });
  ud.krotsze = ile; lzejszaPostac(p); przygotujStopy(p); /* punkty podeszwy: przed meczem, nie w pierwszej klatce */ return ile;
}
/** Kroki do wykonania przed meczem: po jednej osobie (pierwsza liczy listy, następne biorą gotowe). */
export const krokiList = (ludzie: () => Iterable<Postac>): (() => void)[] => [() => { let i = 0; for (const p of ludzie()) if (i++ < 1) krotszeListy(p); }, () => { let i = 0; for (const p of ludzie()) if (i++ < 12) krotszeListy(p); }, () => { for (const p of ludzie()) krotszeListy(p); }];
