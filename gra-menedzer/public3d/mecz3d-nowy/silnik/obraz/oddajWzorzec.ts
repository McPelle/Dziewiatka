// Osoba, która po zbudowaniu zostaje już tylko obrazem (człowiek z upieczoną pozą, widz z bliska), jest przez materiał stroju i skóry spięta z całym swoim modelem: funkcje materiału pamiętają zakres, w którym
// powstały, a w nim ciało z kształtami, strój, szkielet i gęstą fryzurę — 1–2 MB na osobę, razem ok. 60 MB. Materiał niczego z siatek nie czyta, więc gdy obraz jest gotowy, siatki i kości znikają.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

const PUSTA = new THREE.BufferGeometry(), NIC = (): void => undefined;
/** Wołać, gdy nikt już nie ruszy tej postaci. */
export function oddajWzorzec(p: Postac | null | undefined): void {
  if (!p?.g) return; const siatki: THREE.Mesh[] = [], wezly: THREE.Object3D[] = []; p.g.traverse((x) => { wezly.push(x); if ((x as THREE.Mesh).isMesh) siatki.push(x as THREE.Mesh); }); const r = p.rig as unknown as (Record<string, unknown> & { czesci?: unknown }) | undefined;
  for (const m of siatki) { const u = m.userData as Record<string, unknown>; (u.zapomnijWlosy as (() => void) | undefined)?.(); m.geometry = PUSTA; for (const k of ["geoHD", "geoBaza", "przygotujGestosc", "podCzapke", "geoPrzedCzapka", "zapomnijWlosy"]) delete u[k]; m.onBeforeRender = m.onAfterRender = m.onBeforeShadow = m.onAfterShadow = NIC; }
  for (const o of wezly) { o.children.length = 0; o.parent = null; } if (r) for (const k of Object.keys(r)) if (k !== "stroj") r[k] = Array.isArray(r[k]) ? [] : r[k] && typeof r[k] === "object" ? {} : r[k];
}
