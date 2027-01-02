// Osoba, która po zbudowaniu zostaje już tylko obrazem (człowiek z upieczoną pozą, widz z bliska), jest przez materiał stroju i skóry spięta z całym swoim modelem: funkcje materiału pamiętają zakres, w którym
// powstały, a w nim ciało z kształtami, strój, szkielet i gęstą fryzurę — 1–2 MB na osobę, razem ok. 60 MB. Materiał niczego z siatek nie czyta, więc gdy obraz jest gotowy, siatki i kości znikają.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

const PUSTA = new THREE.BufferGeometry(), NIC = (): void => undefined;
/** Siatki, tablice i funkcje zawieszone na częściach osoby (odmiany stroju, kolory sprzed kurtki, włosy policzone do planu bliskiego): przy samym spisie nazw każda nowa zostawała w pamięci — włosy planu bliskiego 20 MB na mecz. */
const ciezkie = (v: unknown, gl = 0): boolean => typeof v === "function" || ArrayBuffer.isView(v) || (!!v && typeof v === "object" && ((v as THREE.BufferGeometry).isBufferGeometry === true || (gl < 2 && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) && Object.values(v).some((x) => ciezkie(x, gl + 1)))));
/** Węzeł, którego nikt już nie ruszy: jedno wspólne położenie i macierze zamiast własnych (ok. 2 KB na kość i na część). Kości i części trzyma zakres funkcji materiału — na „Słabym” zostawały tak 43 całe szkielety. */
const W = new THREE.Object3D(), POLA = ["position", "rotation", "quaternion", "scale"] as const;
function wydraz(o: THREE.Object3D): void { for (const k of POLA) Object.defineProperty(o, k, { configurable: true, enumerable: true, value: W[k] }); o.matrix = W.matrix; o.matrixWorld = W.matrixWorld; o.children = []; o.parent = null; for (const k of Object.keys(o.userData)) if (ciezkie(o.userData[k])) delete o.userData[k];
  const sk = (o as THREE.SkinnedMesh).skeleton; if (sk?.bones?.length) { sk.dispose(); sk.bones = []; sk.boneInverses = []; (sk as { boneMatrices: Float32Array | null }).boneMatrices = null; } }
/** Wołać, gdy nikt już nie ruszy tej postaci. */
export function oddajWzorzec(p: Postac | null | undefined): void {
  if (!p?.g) return; const siatki: THREE.Mesh[] = [], wezly: THREE.Object3D[] = []; p.g.traverse((x) => { wezly.push(x); if ((x as THREE.Mesh).isMesh) siatki.push(x as THREE.Mesh); }); const r = p.rig as unknown as (Record<string, unknown> & { czesci?: unknown }) | undefined;
  for (const m of siatki) { const u = m.userData as Record<string, unknown>; (u.zapomnijWlosy as (() => void) | undefined)?.(); m.geometry = PUSTA; m.onBeforeRender = m.onAfterRender = m.onBeforeShadow = m.onAfterShadow = NIC; }
  for (const o of wezly) wydraz(o); if (r) for (const k of Object.keys(r)) if (k !== "stroj") r[k] = Array.isArray(r[k]) ? [] : r[k] && typeof r[k] === "object" ? {} : r[k];
}
