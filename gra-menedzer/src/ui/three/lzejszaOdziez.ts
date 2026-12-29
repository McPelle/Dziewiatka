// 2.2.0: krótsze listy trójkątów odzieży (odziez3d) dla służb i zamaskowanych — w kordonie i awanturze stoi ich naraz ok. 20. Te same wierzchołki,
// kolory i kości; dane: scripts/kibice3d/indeksy.ts. Inna siatka niż przy liczeniu danych — zostaje pełna.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import { KIBIC_MODEL_INDEKSY } from "./zasoby/kibicModelDane";

const pamiec = new Map<string, THREE.BufferAttribute>();
export function lzejszaOdziez(p: Postac): void {
  if ((globalThis as { __pelnaOdziez?: boolean }).__pelnaOdziez) return; // liczenie danych (indeksy.ts)
  p.rig?.korzen.traverse((o) => { if (o.userData.czesc !== "Odziez") return; const g = (o as THREE.Mesh).geometry, k = `${o.name}|${g.getAttribute("position").count}`; let i = pamiec.get(k); const d = KIBIC_MODEL_INDEKSY[k];
    if (!i && d) { const s = atob(d), u = new Uint8Array(s.length); for (let q = 0; q < u.length; q++) u[q] = s.charCodeAt(q); pamiec.set(k, (i = new THREE.BufferAttribute(new Uint16Array(u.buffer), 1))); } if (i) g.setIndex(i); });
}
