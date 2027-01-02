// Fałdy i luźniejsza sylwetka stroju postaci 4K wg linii napięcia tkaniny (grafika 4K, etap 5) — zamiast gładkiej powłoki na ciele. Mapa fałd w rzucie
// z przodu i z tyłu (nachylenie + cień w bruzdach) i przesunięcie wierzchołków siatki wzdłuż normalnej: koszulka odstaje w pasie i na plecach, spodenki opadają.
// Podpięcie: pilkarzModel (luznyStroj — raz po wczytaniu modelu, przed gęstą siatką koszulki), zasoby/tkaniny.nalozTkanine (shader).
import * as THREE from "three";
import { FALDY_STROJU } from "./zasoby/strojFaldyDane";
import { skompresuj } from "../jakosc4k/kompresjaNaKarcie";
import { naSrednim } from "./sredniPamiec";

/** okno rzutu map (x0, x1, y0, y1 modelu) — jak w faldy_rzut.py: lewa połowa mapy — przód, prawa — tył */
export const OKNO_FALD: Record<"koszulka" | "spodenki", [number, number, number, number]> = { koszulka: FALDY_STROJU.koszulka.okno, spodenki: FALDY_STROJU.spodenki.okno };
const mapy: Partial<Record<"koszulka" | "spodenki", THREE.Texture>> = {};
export function mapaFald(r: "koszulka" | "spodenki"): THREE.Texture {
  let t = mapy[r]; if (!t) { t = new THREE.TextureLoader().load(FALDY_STROJU[r].mapa, naSrednim() ? (q) => void skompresuj(q) : undefined); /* „Średni”: łagodne nachylenia fałd skompresowane, 1,9 zamiast 7,4 MB (koszulka i spodenki) */ t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.userData.wspolna = true; mapy[r] = t; } return t;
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
    g.userData.przedLuzem = P; /* ciało bez luzu — bryły odzieży wierzchniej (odziez3d) */ g.setAttribute("position", new THREE.BufferAttribute(W, 3)); if (r === "spodenki") { g.setAttribute("normal", (g.getAttribute("normal") as THREE.BufferAttribute).clone()); rownyBrzeg(g, (i) => W[i * 3 + 1] < 0.72, NOGI); } g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.luzny = true; });
  if (!zr.length) return;
  for (const g of lody) { const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); let b = 0.015 ** 2, k: (typeof zr)[0] | null = null;
      if (y > 0.66 && y < 1.64) for (const q of zr) { const ax = q.x - x, ay = q.y - y, az = q.z - z, r = ax * ax + ay * ay + az * az; if (r < b && q.nx * nx + q.ny * ny + q.nz * nz > 0.4) { b = r; k = q; } }
      W[i * 3] = x + (k?.dx ?? 0); W[i * 3 + 1] = y + (k?.dy ?? 0); W[i * 3 + 2] = z + (k?.dz ?? 0); }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); const c = g.getAttribute("_czesc"); if (c) { g.setAttribute("normal", (N as THREE.BufferAttribute).clone()); rownyBrzeg(g, (i) => Math.round(c.getX(i)) === 5 && W[i * 3 + 1] < 0.74, NOGI, true); rownyBrzeg(g, (i) => Math.round(c.getX(i)) === 4 && Math.abs(W[i * 3]) > 0.26 && W[i * 3 + 1] > 1.2, REKAWY, true); }
    g.computeBoundingSphere(); g.userData.luzny = true; }
}
type Os = { o: THREE.Vector3; d: THREE.Vector3; od: number };
const NOGI: Os[] = [1, -1].map((z) => ({ o: new THREE.Vector3(0.135 * z, 0.75, 0.035), d: new THREE.Vector3(0, -1, 0), od: 0.045 })), REKAWY: Os[] = [1, -1].map((z) => ({ o: new THREE.Vector3(0.236 * z, 1.511, 0.024), d: new THREE.Vector3(0.653 * z, -0.757, -0.011).normalize(), od: 0.112 }));
/** Równy brzeg nogawki i rękawa: podwinięta podszewka wycięta (świeciła spod lamówki poszarpaną białą krawędzią), a brzeg siatki ułożony na gładkiej krzywej
 *  dookoła osi nogi / ramienia — bez ząbków po trójkątach. `czesc` — wierzchołki danego elementu, `osie` — środek, kierunek ku brzegowi i odległość, od której szukać.
 *  `daleki` — rzadka siatka dalszych planów: nic nie wycina, ostatnie 14 mm (z podszewką) dociąga do krawędzi. */
function rownyBrzeg(g: THREE.BufferGeometry, czesc: (i: number) => boolean, osie: Os[], daleki = false): void {
  const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute, ind = g.index; if (!ind) return; const v = new THREE.Vector3(), n = new THREE.Vector3(), K = 24;
  const lok = (i: number, t: Os) => { v.fromBufferAttribute(P, i).sub(t.o); const s = v.dot(t.d); v.addScaledVector(t.d, -s); return { s, r: v.length(), x: v.x, y: v.y, z: v.z }; }, osW = (i: number) => osie[P.getX(i) >= 0 ? 0 : 1];
  const wew = (i: number) => { if (!czesc(i)) return false; const t = osW(i), q = lok(i, t); return q.s > t.od && (N.getX(i) * q.x + N.getY(i) * q.y + N.getZ(i) * q.z) / (q.r || 1) < 0.25; };
  const o: number[] = []; for (let t = 0; t < ind.count; t += 3) { const a = ind.getX(t), b = ind.getX(t + 1), c = ind.getX(t + 2); if (daleki || +wew(a) + +wew(b) + +wew(c) < 2) o.push(a, b, c); } if (!daleki) g.setIndex(o);
  const id = new Map<string, number[]>(), kl = (i: number) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`, kr = new Map<string, [number, number, number]>();
  for (let t = 0; t < o.length; t += 3) for (let k = 0; k < 3; k++) { const a = o[t + k], b = o[t + ((k + 1) % 3)]; if (!czesc(a) || !czesc(b)) continue; const A = kl(a), B = kl(b), e = A < B ? `${A}|${B}` : `${B}|${A}`, w = kr.get(e); if (w) w[2]++; else kr.set(e, [a, b, 1]); }
  for (let i = 0; i < P.count; i++) if (czesc(i)) { const k = kl(i), l = id.get(k); if (l) l.push(i); else id.set(k, [i]); }
  const brzeg = new Set<string>(); for (const [a, b, ile] of kr.values()) if (ile === 1 || daleki) { brzeg.add(kl(a)); brzeg.add(kl(b)); }
  for (const t of osie) { const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(t.d, -t.d.z).normalize(), e2 = new THREE.Vector3().crossVectors(t.d, e1), p: { l: number[]; s: number; r: number; k: number }[] = [];
    for (const k of brzeg) { const l = id.get(k)!; if (osW(l[0]) !== t) continue; const q = lok(l[0], t); if (q.s < t.od) continue; p.push({ l, s: q.s, r: q.r, k: Math.atan2(q.x * e2.x + q.y * e2.y + q.z * e2.z, q.x * e1.x + q.y * e1.y + q.z * e1.z) }); } if (p.length < 8) continue;
    const smax = new Array<number>(K).fill(NaN), rr = new Array<number>(K).fill(NaN); for (let b = 0; b < K; b++) { const w = p.filter((x) => Math.abs(Math.atan2(Math.sin(x.k - (b / K) * 6.2832), Math.cos(x.k - (b / K) * 6.2832))) < 0.3); if (w.length) { smax[b] = Math.max(...w.map((x) => x.s)); rr[b] = Math.max(...w.map((x) => x.r)); } }
    for (const T of [smax, rr]) for (let b = 0; b < K; b++) if (Number.isNaN(T[b])) for (let j = 1; j < K; j++) { const q = T[(b + j) % K], w = T[(b + K - j) % K]; if (!Number.isNaN(q) || !Number.isNaN(w)) { T[b] = Number.isNaN(q) ? w : q; break; } }
    const four = (T: number[], rz: number) => { const A = Array.from({ length: rz + 1 }, (_, h) => { let a = 0, b = 0; for (let j = 0; j < K; j++) { a += T[j] * Math.cos((6.2832 * h * j) / K); b += T[j] * Math.sin((6.2832 * h * j) / K); } return [(a * (h ? 2 : 1)) / K, (b * 2) / K]; }); return (k: number) => A.reduce((q, [a, b], h) => q + a * Math.cos(h * k) + (h ? b * Math.sin(h * k) : 0), 0); }, fs = four(smax, 2), fr = four(rr, 4);
    for (const q of p) { const s = fs(q.k), r = fr(q.k); if (daleki && q.s < s - 0.014) continue; const c = Math.cos(q.k), z = Math.sin(q.k); n.copy(e1).multiplyScalar(c).addScaledVector(e2, z); v.copy(t.o).addScaledVector(t.d, s).addScaledVector(n, r); n.addScaledVector(t.d, 0.15).normalize(); for (const i of q.l) { P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, n.x, n.y, n.z); } } }
}

/** 2.3.0: osie x i y modelu w układzie widoku, razem z pozą kości, płynnie między wierzchołkami. Dawniej kierunek fałdy liczył się z pochodnych ekranu osobno w każdym trójkącie, a na
 *  boku nogi (oś x prawie prostopadła do tkaniny) skakał między sąsiadami — jasne spodenki miały z bliska trójkątne załamania. */
export const OSIE_TKANINY_DEKL = "varying vec3 vTkOx; varying vec3 vTkOy;";
export const OSIE_TKANINY_VERT = `
{ mat3 tkM = normalMatrix;
#ifdef USE_SKINNING
  tkM = tkM * mat3(skinMatrix);
#endif
  vTkOx = normalize(tkM[0]); vTkOy = normalize(tkM[1]); }`;
/** Fałdy w shaderze tkaniny (po splocie): rzut z przodu i z tyłu modelu; na bokach (normalna w bok) mapa gaśnie. Cień bruzdy w `tkBruzda`. */
export const GLSL_FALDY_4K = /* glsl */ `
{ float fZ = normalize(vTkNrm).z, fW = smoothstep(0.06, 0.34, abs(fZ)); vec2 fU = vec2((vTkPoz.x - uTkOkno.x) / (uTkOkno.y - uTkOkno.x) * 0.5 + (fZ > 0.0 ? 0.0 : 0.5), (uTkOkno.w - vTkPoz.y) / (uTkOkno.w - uTkOkno.z));
  vec3 fM = (texture2D(uTkFaldy4, fU + vec2(0.0022, 0.0011), 1.6).rgb + texture2D(uTkFaldy4, fU + vec2(-0.0022, -0.0011), 1.6).rgb + texture2D(uTkFaldy4, fU + vec2(-0.0011, 0.0044), 1.6).rgb + texture2D(uTkFaldy4, fU + vec2(0.0011, -0.0044), 1.6).rgb) * 0.25; /* fałda ma > 16 mm, więc średnia z 4 mm zdejmuje tylko kwadraty kompresji */ vec2 fN = (fM.xy * 2.0 - 1.0) * uTkSila * (1.5 + 1.5 * uTkRuch) * fW * (0.35 + 0.65 * abs(fZ)); tkBruzda = mix(0.5, fM.b, fW);
  vec3 tx = vTkOx - normal * dot(normal, vTkOx), ty = vTkOy - normal * dot(normal, vTkOy); normal = normalize(normal + tx * fN.x + ty * fN.y); }`;
