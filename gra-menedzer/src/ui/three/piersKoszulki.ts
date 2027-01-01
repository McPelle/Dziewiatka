// Nadruk na piersi koszulki dla słabszego telefonu (scena lekka): herb, znak producenta, sponsor i znak partnera ligi z TEGO SAMEGO malarza co pełny projekt (wzorStroju.malujProjekt), ale tylko
// wycinek przodu — jedna mała tekstura na komplet zamiast atlasu. Wzór koszulki liczy shader (wzorWShaderze), numer z przodu i plecy nadruk osoby (nadrukKoszulki).
import * as THREE from "three";
import { napisyProjektu } from "./nadrukKoszulki";
import { malujProjekt, RZUT, type ProjektStroju } from "./wzorStroju";

/** Wycinek przodu [m, poza spoczynkowa]: lewy brzeg, góra, szerokość, wysokość; 1 piksel = 1 mm. MODEL (mieści ukladPiersi: herb, producent, sponsor). */
export const WYCINEK_PIERSI = { x0: -0.16, y1: 1.5, szer: 0.32, wys: 0.296 } as const;
export interface PiersKoszulki { tex: THREE.Texture; gotowe: { value: number }; napisy: ReturnType<typeof napisyProjektu> }

/** Piksele ze znakami (a) i bez nich (b) → kolor znaku z kryciem 0–255 z różnicy barw. */
export function kryciePiersi(a: ArrayLike<number>, b: ArrayLike<number>, wy: Uint8ClampedArray): void {
  for (let i = 0; i < a.length; i += 4) { const r = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); wy[i] = a[i]; wy[i + 1] = a[i + 1]; wy[i + 2] = a[i + 2]; wy[i + 3] = r < 6 ? 0 : Math.min(255, r * 5); }
}
/** Tekstura piersi kompletu — wspólna dla drużyny (osobna dla bramkarza). */
export function piersKompletu(pr: ProjektStroju): PiersKoszulki {
  const W = WYCINEK_PIERSI, pm = 1000, c = document.createElement("canvas"), tex = new THREE.CanvasTexture(c); c.width = Math.round(W.szer * pm); c.height = Math.round(W.wys * pm);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.premultiplyAlpha = true; tex.name = "piers-koszulki"; const w: PiersKoszulki = { tex, gotowe: { value: 0 }, napisy: napisyProjektu(pr) }, K = RZUT.koszulka, R = Math.round(K.s * pm);
  // dwa malowania: ze znakami i sama koszulka — krycie tam, gdzie się różnią (znak albo jego pole), reszta przezroczysta: bez prostokąta na tkaninie i bez zmiany wzoru
  const wycinek = async (p: ProjektStroju): Promise<Uint8ClampedArray | null> => { const d = await malujProjekt({ ...p, nazwisko: undefined, numer: undefined }, R, undefined, { rekawy: "osobno", staly: true }), x = d.getContext("2d")?.getImageData(Math.round(((W.x0 - K.x0) / K.s) * R), Math.round(((K.y1 - W.y1) / K.s) * R), c.width, c.height).data ?? null; d.width = d.height = 0; return x; };
  void (async () => { const g = c.getContext("2d"), a = await wycinek(pr), b = await wycinek({ ...pr, herb: null, naszywka: null, sponsorzy: undefined, naszywki: undefined, edycja: undefined }); if (!g || !a || !b) return;
    const I = g.createImageData(c.width, c.height); kryciePiersi(a, b, I.data); g.putImageData(I, 0, 0); tex.needsUpdate = true; w.gotowe.value = 1; })().catch(() => undefined);
  return w;
}
export const uniformyPiersi = (p: PiersKoszulki) => ({ uPiersT: { value: p.tex }, uPiersG: p.gotowe });
/** vec3 piersKoszulki(kolor, p, x): nadruk tylko na przodzie, miękki brzeg wycinka. */
export const PIERS_GLSL = `
uniform sampler2D uPiersT; uniform float uPiersG;
vec3 piersKoszulki(vec3 c, vec3 p, float x) {
  vec2 q = vec2((x - (${WYCINEK_PIERSI.x0.toFixed(3)})) / ${WYCINEK_PIERSI.szer.toFixed(3)}, (p.y - ${(WYCINEK_PIERSI.y1 - WYCINEK_PIERSI.wys).toFixed(3)}) / ${WYCINEK_PIERSI.wys.toFixed(3)}), b = smoothstep(vec2(0.0), vec2(0.02), q) * (1.0 - smoothstep(vec2(0.98), vec2(1.0), q));
  vec4 t = texture2D(uPiersT, clamp(q, 0.0, 1.0)); return mix(c, t.rgb / max(t.a, 0.004), t.a * b.x * b.y * smoothstep(0.02, 0.045, p.z) * uPiersG); // barwa wstępnie mnożona przez krycie — bez ciemnej obwódki na mipmapach
}
`;
