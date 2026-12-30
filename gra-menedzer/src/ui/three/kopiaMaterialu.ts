// Kopia materiału bez kodowania tekstur. Material.clone() przepisuje userData przez JSON, a tekstura w userData zamienia się przy tym na obraz PNG — ok. 0,3 s na każdą tworzoną
// osobę (pomiar: 4,7 s z 6 postaci, z tego 1,9 s na PNG, których nikt nie czyta). Tu reszta userData kopiuje się tak samo jak dotąd, tekstury są pomijane.
import type * as THREE from "three";

const bezTekstur = (v: unknown, g = 0): unknown => {
  if (v === null || typeof v !== "object") return typeof v === "function" ? undefined : v; const o = v as { isTexture?: boolean; toJSON?: () => unknown };
  if (o.isTexture || g > 6) return undefined; if (typeof o.toJSON === "function") return o.toJSON(); if (Array.isArray(v)) return v.map((x) => bezTekstur(x, g + 1) ?? null);
  const w: Record<string, unknown> = {}; for (const [k, x] of Object.entries(v)) { const y = bezTekstur(x, g + 1); if (y !== undefined) w[k] = y; } return w;
};
export function kopiaMaterialu<T extends THREE.Material>(m: T): T {
  const u = m.userData; m.userData = {}; try { const c = m.clone() as T; c.userData = bezTekstur(u) as Record<string, unknown>; return c; } finally { m.userData = u; }
}
