// Fałdy i luźniejsza sylwetka stroju postaci 4K wg linii napięcia tkaniny (grafika 4K, etap 5) — zamiast gładkiej powłoki na ciele. Mapa fałd w rzucie
// z przodu i z tyłu (nachylenie + cień w bruzdach) i przesunięcie wierzchołków siatki wzdłuż normalnej: koszulka odstaje w pasie i na plecach, spodenki opadają.
// Podpięcie: pilkarzModel (luznyStroj — raz po wczytaniu modelu, przed gęstą siatką koszulki), zasoby/tkaniny.nalozTkanine (shader).
import * as THREE from "three";
import { FALDY_STROJU } from "./zasoby/strojFaldyDane";

/** okno rzutu map (x0, x1, y0, y1 modelu) — jak w faldy_rzut.py: lewa połowa mapy — przód, prawa — tył */
export const OKNO_FALD: Record<"koszulka" | "spodenki", [number, number, number, number]> = { koszulka: FALDY_STROJU.koszulka.okno, spodenki: FALDY_STROJU.spodenki.okno };
const mapy: Partial<Record<"koszulka" | "spodenki", THREE.Texture>> = {};
export function mapaFald(r: "koszulka" | "spodenki"): THREE.Texture {
  let t = mapy[r]; if (!t) { t = new THREE.TextureLoader().load(FALDY_STROJU[r].mapa); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.userData.wspolna = true; mapy[r] = t; } return t;
}
const bajty = (s: string) => { const b = atob(s), w = new Int8Array(b.length); for (let i = 0; i < b.length; i++) w[i] = b.charCodeAt(i); return w; };

/** Sylwetka stroju: przesuwa wierzchołki koszulki i spodenek (oraz scalonego stroju dalszych planów) o wektor z generatora — koszulka opada prosto z klatki
 *  do brzegu, niższa linia barków, smuklejszy rękaw. Raz na model. */
export function luznyStroj(scena: THREE.Object3D): void {
  const zr: { x: number; y: number; z: number; nx: number; ny: number; nz: number; dx: number; dy: number; dz: number }[] = [], lody: THREE.BufferGeometry[] = [];
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry; if (g.userData.luzny) return;
    if (n === "StrojLod") { lody.push(g); return; } const r = n === "Koszulka" ? "koszulka" : n === "Spodenki" ? "spodenki" : null; if (!r) return;
    const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), d = bajty(FALDY_STROJU[r].przes); if (d.length !== P.count * 3) return; // inny model niż w generatorze — bez zmian
    const W = new Float32Array(P.count * 3), K = 0.00045;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), dx = d[i * 3] * K, dy = d[i * 3 + 1] * K, dz = d[i * 3 + 2] * K; zr.push({ x, y, z, nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), dx, dy, dz }); W[i * 3] = x + dx; W[i * 3 + 1] = y + dy; W[i * 3 + 2] = z + dz; }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); if (r === "spodenki") bezPodwiniecia(g); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.luzny = true; });
  if (!zr.length) return;
  for (const g of lody) { const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); let b = 0.015 ** 2, k: (typeof zr)[0] | null = null;
      if (y > 0.66 && y < 1.64) for (const q of zr) { const ax = q.x - x, ay = q.y - y, az = q.z - z, r = ax * ax + ay * ay + az * az; if (r < b && q.nx * nx + q.ny * ny + q.nz * nz > 0.4) { b = r; k = q; } }
      W[i * 3] = x + (k?.dx ?? 0); W[i * 3 + 1] = y + (k?.dy ?? 0); W[i * 3 + 2] = z + (k?.dz ?? 0); }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); g.computeBoundingSphere(); g.userData.luzny = true; }
}
/** Nogawka bez podwiniętego brzegu: jego trójkąty (zwrócone do uda) świeciły spod lamówki poszarpaną białą krawędzią; bez nich widać ciemne wnętrze nogawki. */
function bezPodwiniecia(g: THREE.BufferGeometry): void {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), ind = g.index; if (!ind) return; const o: number[] = [];
  const wew = (i: number) => { const x = P.getX(i), rx = x - Math.sign(x) * 0.135, rz = P.getZ(i) - 0.035; return P.getY(i) < 0.69 && (N.getX(i) * rx + N.getZ(i) * rz) / (Math.hypot(rx, rz) || 1) < 0.25; };
  for (let t = 0; t < ind.count; t += 3) { const a = ind.getX(t), b = ind.getX(t + 1), c = ind.getX(t + 2); if (+wew(a) + +wew(b) + +wew(c) < 2) o.push(a, b, c); } g.setIndex(o);
}

/** Fałdy w shaderze tkaniny (po splocie): rzut z przodu i z tyłu modelu; na bokach (normalna w bok) mapa gaśnie. Cień bruzdy w `tkBruzda`. */
export const GLSL_FALDY_4K = /* glsl */ `
{ float fZ = normalize(vTkNrm).z, fW = smoothstep(0.06, 0.34, abs(fZ)); vec2 fU = vec2((vTkPoz.x - uTkOkno.x) / (uTkOkno.y - uTkOkno.x) * 0.5 + (fZ > 0.0 ? 0.0 : 0.5), (uTkOkno.w - vTkPoz.y) / (uTkOkno.w - uTkOkno.z));
  vec3 fM = texture2D(uTkFaldy4, fU).rgb; vec2 fN = (fM.xy * 2.0 - 1.0) * uTkSila * 2.6 * fW * (0.35 + 0.65 * abs(fZ)); tkBruzda = mix(0.5, fM.b, fW);
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a = cross(q1, normal), b = cross(normal, q0); vec2 s0 = dFdx(vTkPoz.xy), s1 = dFdy(vTkPoz.xy); vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float lx = dot(tx, tx), ly = dot(ty, ty);
  if (lx > 0.0 && ly > 0.0) normal = normalize(normal + tx * inversesqrt(lx) * fN.x + ty * inversesqrt(ly) * fN.y); }`;
