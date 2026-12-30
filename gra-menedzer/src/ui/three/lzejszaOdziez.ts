// 2.2.0: krótsze listy trójkątów odzieży (odziez3d) dla służb i zamaskowanych — w kordonie i awanturze stoi ich naraz ok. 20. Te same wierzchołki,
// kolory i kości; dane: scripts/kibice3d/indeksy.ts. Inna siatka niż przy liczeniu danych — zostaje pełna.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import { KIBIC_MODEL_INDEKSY } from "./zasoby/kibicModelDane";

/** Odzież i bose stopy osób, które nie mają krótszej listy (ławki, media, zawodnicy plaży): pełna siatka tylko z bliska, dalej krótsza lista, z kamery TV i w cieniu —
 *  najkrótsza. Wspólne wierzchołki, jeden indeks z trzema listami; wybór tuż przed rysowaniem. Wołać co ok. 2 s (nowe osoby dochodzą w trakcie meczu). */
const zlozone = new Map<string, { i: THREE.BufferAttribute; l: [number, number][] } | null>(), _p = new THREE.Vector3(), _k = new THREE.Vector3();
/** Krótsza lista trójkątów z oczek siatki `oczko` (m, poza spoczynkowa): wierzchołki jednego oczka, o tym samym kolorze i stronie, zastępuje najbliższy środkowi. Dla
 *  każdego kroju, bez danych z pliku; te same wierzchołki, więc kości, kolory i mapy bez zmian. Pasy odblaskowe i lamówki (kolor) zostają osobno. */
export function listaZOczek(g: THREE.BufferGeometry, oczko: number): Uint16Array {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), C = g.getAttribute("color"), I = g.index!, n = P.count, kom = new Map<string, number[]>(), rep = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) / oczko)}|${Math.round(P.getY(i) / oczko)}|${Math.round(P.getZ(i) / oczko)}|${N ? (N.getZ(i) > 0 ? 1 : 0) + (N.getX(i) > 0 ? 2 : 0) : 0}|${C ? Math.round(C.getX(i) * 3) * 16 + Math.round(C.getY(i) * 3) * 4 + Math.round(C.getZ(i) * 3) : 0}`, l = kom.get(k); if (l) l.push(i); else kom.set(k, [i]); }
  for (const l of kom.values()) { let x = 0, y = 0, z = 0; for (const i of l) { x += P.getX(i) / l.length; y += P.getY(i) / l.length; z += P.getZ(i) / l.length; } let b = 9, r = l[0]; for (const i of l) { const d = Math.hypot(P.getX(i) - x, P.getY(i) - y, P.getZ(i) - z); if (d < b) { b = d; r = i; } } for (const i of l) rep[i] = r; }
  const w: number[] = [], byl = new Set<string>(); for (let t = 0; t < I.count; t += 3) { const a = rep[I.getX(t)], b = rep[I.getX(t + 1)], c = rep[I.getX(t + 2)]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (byl.has(k)) continue; byl.add(k); w.push(a, b, c); }
  return Uint16Array.from(w);
}
const lista = (k: string): Uint16Array | null => { const d = KIBIC_MODEL_INDEKSY[k]; if (!d) return null; const s = atob(d), u = new Uint8Array(s.length); for (let q = 0; q < u.length; q++) u[q] = s.charCodeAt(q); return new Uint16Array(u.buffer); };
export function listyZOdleglosci(scena: THREE.Object3D, o: { blisko?: number; tv?: number } = {}): number {
  let ile = 0; const b = o.blisko ?? 7, tv = o.tv ?? 18;
  scena.traverse((x) => { const m = x as THREE.SkinnedMesh, cz = m.userData.czesc as string | undefined; if ((cz !== "Odziez" && cz !== "Stopy") || !m.isMesh || m.userData.listyOdl || Array.isArray(m.material)) return; m.userData.listyOdl = true;
    const g = m.geometry, n = g.getAttribute("position").count, k0 = `${cz === "Stopy" ? "Stopy" : m.name}|${n}`, pel = g.index; if (!pel || g.groups.length > 1 || n > 65535 || (m as { isInstancedMesh?: boolean }).isInstancedMesh) return; const kl = `${k0}|${pel.count}|${g.userData.topo ?? ""}`; /* numer siatki odzieży: ta sama liczba punktów nie znaczy tych samych trójkątów */ let z = zlozone.get(kl);
    if (z === undefined) { const sr = lista(k0) ?? (pel.count > 9000 ? listaZOczek(g, 0.03) : null), da = listaZOczek(g, 0.055); if (!da.length || da.length > pel.count * 0.7) z = null; else { const a = sr && sr.length < pel.count ? sr : null, w = new Uint16Array(pel.count + (a?.length ?? 0) + da.length); w.set(pel.array as ArrayLike<number>); if (a) w.set(a, pel.count); w.set(da, pel.count + (a?.length ?? 0));
      z = { i: new THREE.BufferAttribute(w, 1), l: [[0, pel.count], a ? [pel.count, a.length] : [0, pel.count], [pel.count + (a?.length ?? 0), da.length]] }; } zlozone.set(kl, z); }
    if (!z) return; const { l } = z; g.userData.pelna = pel.count; g.setIndex(z.i); g.setDrawRange(...l[0]); ile++; const br = m.onBeforeRender, bs = m.onBeforeShadow;
    m.onBeforeRender = function (r, s, c, gg, mt, gr) { const f = (c as THREE.PerspectiveCamera).projectionMatrix.elements[5] || 2.7, e = m.matrixWorld.elements, d = (_p.set(e[12], e[13], e[14]).distanceTo(_k.setFromMatrixPosition(c.matrixWorld)) * 2.7) / f; g.setDrawRange(...l[d < b ? 0 : d < tv ? 1 : 2]); br.call(this, r, s, c, gg, mt, gr); };
    m.onBeforeShadow = function (...a) { g.setDrawRange(...l[2]); bs.apply(this, a); }; });
  return ile;
}

const pamiec = new Map<string, THREE.BufferAttribute>();
export function lzejszaOdziez(p: Postac): void {
  if ((globalThis as { __pelnaOdziez?: boolean }).__pelnaOdziez) return; // liczenie danych (indeksy.ts)
  p.rig?.korzen.traverse((o) => { if (o.userData.czesc !== "Odziez") return; const g = (o as THREE.Mesh).geometry, k = `${o.name}|${g.getAttribute("position").count}`; let i = pamiec.get(k); const d = KIBIC_MODEL_INDEKSY[k];
    if (!i && d) { const s = atob(d), u = new Uint8Array(s.length); for (let q = 0; q < u.length; q++) u[q] = s.charCodeAt(q); pamiec.set(k, (i = new THREE.BufferAttribute(new Uint16Array(u.buffer), 1))); } if (i) g.setIndex(i); });
}
