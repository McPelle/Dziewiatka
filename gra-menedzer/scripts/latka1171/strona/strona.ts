// Łatka 1.17.1 — strona testowa skanera (przeglądarka, Playwright): render NASZEJ głowy (ten sam silnik co portrety),
// detektor gry (ui/skaner/detektor.ts), promienie z kamery portretu na siatkę (kalibracja korespondencji punktów).
// Budowana esbuildem przez scripts/latka1171/przegladarka.ts — nie wchodzi do gry.
import * as THREE from "three";
import { daneGlowy, glowa3dWidok, ulozGlowe, ustawKamerePortretu } from "../../../src/ui/three/twarz3d";
import { parametryTwarzy, type OsobaTwarzy } from "../../../src/ui/three/twarzParametry";
import { ustawWygladOsoby } from "../../../src/engine/wygladOsoby";
import { przygotujDetektor, wykryjTwarz } from "../../../src/ui/skaner/detektor";
import { ustawTwarzeWzoru } from "../../../src/data/twarzeRealne";

const W = window as unknown as Record<string, unknown>;
const TLO = "#7d8590";

/** Render głowy osoby z wyglądem `v` pod kątem → PNG dataURL na jednolitym tle (zdjęcie testowe). */
async function renderuj(o: OsobaTwarzy, v: Record<string, number> | null, widok: { obrot: number; pochylenie?: number; rozmiar: number }, tlo = TLO): Promise<string | null> {
  ustawWygladOsoby(o.dna, v ? { wersja: 1, v } : null);
  const u = await glowa3dWidok({ ...o, przezroczyste: true }, { ...widok, png: true });
  if (!u) return null;
  const im = await obraz(u);
  const c = document.createElement("canvas"); c.width = c.height = widok.rozmiar;
  const g = c.getContext("2d")!; g.fillStyle = tlo; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0);
  return c.toDataURL("image/png");
}
function obraz(u: string): Promise<HTMLImageElement> { return new Promise((ok, nie) => { const im = new Image(); im.onload = () => ok(im); im.onerror = nie; im.src = u; }); }

/** Detekcja na obrazie (dataURL) → punkty (478×3 px), mimika, piksele RGBA (base64 dla Node). */
async function wykryj(u: string): Promise<{ punkty: number[]; mimika: Record<string, number>; szer: number; wys: number; rgba: string; ile: number } | null> {
  const im = await obraz(u); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0);
  const w = await wykryjTwarz(c); if (!w) return null;
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let s = ""; const CH = 0x8000; for (let i = 0; i < d.length; i += CH) s += String.fromCharCode.apply(null, Array.from(d.subarray(i, i + CH)));
  return { punkty: Array.from(w.punkty), mimika: w.mimika, szer: c.width, wys: c.height, rgba: btoa(s), ile: w.ileTwarzy };
}

/** Promienie z kamery portretu przez punkty (px) na siatkę osoby → [v0, v1, v2, b0, b1, b2] (topologia głowy) albo null. */
function promienie(o: OsobaTwarzy, v: Record<string, number> | null, widok: { obrot: number; pochylenie?: number; rozmiar: number }, punkty: number[]): (number[] | null)[] {
  ustawWygladOsoby(o.dna, v ? { wersja: 1, v } : null);
  const p = parametryTwarzy({ ...o, przezroczyste: true });
  const d = daneGlowy(); const pos = new Float32Array(d.nV * 3), nor = new Float32Array(d.nV * 3);
  ulozGlowe(p, pos, nor);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const nTr = d.grupy[0][1] + d.grupy[1][1]; // skóra + oczy (bez zębów i języka)
  geo.setIndex(new THREE.BufferAttribute(d.idx.slice(0, nTr), 1));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const kam = new THREE.PerspectiveCamera(17, 1, 0.1, 5); ustawKamerePortretu(kam, widok.obrot, true, widok.pochylenie ?? 0); kam.updateProjectionMatrix();
  const rc = new THREE.Raycaster(); const out: (number[] | null)[] = [];
  for (let i = 0; i < punkty.length / 3; i++) {
    const x = (punkty[i * 3] / widok.rozmiar) * 2 - 1, y = -((punkty[i * 3 + 1] / widok.rozmiar) * 2 - 1);
    rc.setFromCamera(new THREE.Vector2(x, y), kam);
    const h = rc.intersectObject(mesh, false)[0];
    if (!h || !h.face) { out.push(null); continue; }
    const P = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    const b = new THREE.Vector3(); THREE.Triangle.getBarycoord(h.point, P(h.face.a), P(h.face.b), P(h.face.c), b);
    out.push([h.face.a, h.face.b, h.face.c, b.x, b.y, b.z]);
  }
  return out;
}

W.renderuj = renderuj; W.wykryj = wykryj; W.promienie = promienie;
W.przygotuj = async () => { await przygotujDetektor(); return true; };
W.daneBazy = () => { const d = daneGlowy(); return { base: Array.from(d.base), idx: Array.from(d.idx.slice(0, d.grupy[0][1] + d.grupy[1][1])) }; };
W.twarzeWzoru = (w: boolean) => { ustawTwarzeWzoru(w); return true; }; // P8: porównanie z wzorem / bez wzoru (scripts/paczka-p8/porownaj.ts)
W.gotowe = true;
