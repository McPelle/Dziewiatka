// Torba medyczna lekarza i fizjoterapeuty. Wzorzec: torby boiskowe w sklepach sportowych — miękka, ok. 42 × 28 × 25 cm, dwa pasy z parcianym uchwytem,
// pas na ramię, kieszenie na bokach i z przodu, zamek dookoła klapy. Znak: biały krzyż na zielonym polu (ISO 7010, pierwsza pomoc) — czerwony krzyż
// jest chroniony. Niesiona za uchwyt w opuszczonej ręce wisi pionowo i lekko się kołysze, a przy opatrywaniu stoi na ziemi.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Wymiary torby [m] i wysokość uchwytu nad dnem. */
export const TORBA = { dl: 0.42, wys: 0.25, szer: 0.26, uchwyt: 0.37 } as const;
type Czesc = [THREE.BufferGeometry, string];
let siatka: THREE.Mesh | null = null;
const szum = (x: number, y: number, z: number) => Math.sin(x * 31 + y * 17) * Math.sin(y * 23 + z * 29) * Math.sin(z * 37 + x * 13);
const kolor = (g0: THREE.BufferGeometry, hex: string) => { const g = g0.index ? g0.toNonIndexed() : g0; const n = g.getAttribute("position").count, c = new THREE.Color(hex), t = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(t, i * 3); g.setAttribute("color", new THREE.BufferAttribute(t, 3)); for (const a of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(a)) g.deleteAttribute(a); return g; };
/** Miękka bryła: boki wypchane, góra węższa, tkanina lekko nierówna, dno płaskie. */
function bryla(dx: number, dy: number, dz: number, r: number, miekko = 1) {
  const g = new RoundedBoxGeometry(dx, dy, dz, 5, r), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = y / dy + 0.5, u = x / (dx / 2), w = z / (dz / 2); const wyp = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * miekko; z *= 1 + 0.07 * wyp * (1 - u * u * 0.6) - 0.16 * t * t * miekko; x *= 1 + 0.03 * wyp * (1 - w * w) - 0.05 * t * t * miekko; y += t > 0.6 ? -0.012 * (1 - u * u) * miekko + 0.004 * szum(x, 0, z) * miekko : 0; const s = 0.0035 * szum(x, y, z) * miekko * Math.min(1, t * 3); p.setXYZ(i, x * (1 + s * 2), y, z * (1 + s * 4)); }
  g.computeVertexNormals(); return g;
}
/** Pas parciany: wstęga wzdłuż krzywej, szeroka na `szer`, gruba na 4 mm. */
function pas(pkt: [number, number, number][], szer: number, os: THREE.Vector3) {
  const k = new THREE.CatmullRomCurve3(pkt.map((q) => new THREE.Vector3(...q))), n = 26, v: number[] = [], id: number[] = []; for (let i = 0; i <= n; i++) { const q = k.getPoint(i / n), t = k.getTangent(i / n), g = new THREE.Vector3().crossVectors(t, os).normalize().multiplyScalar(0.002); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(q.x + os.x * a * szer / 2 + g.x * b, q.y + os.y * a * szer / 2 + g.y * b, q.z + os.z * a * szer / 2 + g.z * b); if (i) { const o = (i - 1) * 4, m = i * 4; for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; id.push(o + j, o + j2, m + j, o + j2, m + j2, m + j); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
/** Nowa torba: początek układu na środku dna, długość wzdłuż osi z (kierunek marszu). */
export function torbaMedyka(): THREE.Object3D {
  if (!siatka) {
    const { dl, wys, szer, uchwyt } = TORBA, czerw = "#a81f27", ciem = "#17191d", szary = "#6f747c", C: Czesc[] = [], prz = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
    C.push([prz(bryla(dl, wys, szer, 0.05), 0, wys / 2, 0), czerw], [prz(bryla(dl * 1.012, 0.05, szer * 1.02, 0.022, 0.2), 0, 0.026, 0), ciem]); // korpus i wzmocnione dno
    for (const s of [-1, 1]) C.push([prz(bryla(0.05, wys * 0.68, szer * 0.74, 0.02, 0.6), s * (dl / 2 + 0.012), wys * 0.41, 0), ciem]); // kieszenie na końcach
    for (const s of [-1, 1]) { const zP = s * (szer / 2 + 0.012); C.push([prz(bryla(dl * 0.62, wys * 0.52, 0.042, 0.018, 0.6), 0, wys * 0.36, zP), czerw], [prz(new RoundedBoxGeometry(dl * 0.56, 0.007, 0.006, 1, 0.002), 0, wys * 0.585, zP + s * 0.017), szary]); // kieszenie z przodu i z tyłu, zamek
      const x0 = dl * 0.27; C.push([pas([[-x0, 0.02, s * (szer / 2 + 0.006)], [-x0, wys * 0.6, s * (szer / 2 + 0.012)], [-x0 * 0.94, wys * 0.96, s * (szer / 2 - 0.012)], [-x0 * 0.6, uchwyt - 0.045, s * 0.03], [-0.06, uchwyt, s * 0.006], [0.06, uchwyt, s * 0.006], [x0 * 0.6, uchwyt - 0.045, s * 0.03], [x0 * 0.94, wys * 0.96, s * (szer / 2 - 0.012)], [x0, wys * 0.6, s * (szer / 2 + 0.012)], [x0, 0.02, s * (szer / 2 + 0.006)]], 0.03, new THREE.Vector3(1, 0, 0)), ciem]); }
    { const ow = new THREE.CapsuleGeometry(0.0165, 0.1, 4, 10); ow.rotateZ(Math.PI / 2); C.push([prz(ow, 0, uchwyt, 0), ciem]); } // owijka uchwytu
    for (const s of [-1, 1]) C.push([prz(new RoundedBoxGeometry(dl * 0.86, 0.006, 0.008, 1, 0.002), 0, wys * 0.955, s * szer * 0.17), szary]); // zamek klapy
    C.push([pas([[-dl / 2 - 0.02, wys * 0.72, 0], [-dl * 0.42, wys * 0.5, szer * 0.62], [-dl * 0.1, wys * 0.12, szer * 0.68], [dl * 0.2, wys * 0.2, szer * 0.68], [dl * 0.44, wys * 0.52, szer * 0.6], [dl / 2 + 0.02, wys * 0.72, 0]], 0.036, new THREE.Vector3(0, 1, 0)), ciem]); // pas na ramię zwisa z boku
    for (const s of [-1, 1]) { const z = s * (szer / 2 + 0.0375), y = wys * 0.33; C.push([prz(new RoundedBoxGeometry(0.092, 0.092, 0.003, 1, 0.0012), 0, y, z), "#0c8a4b"], [prz(new THREE.BoxGeometry(0.06, 0.019, 0.004), 0, y, z + s * 0.001), "#f2f4f3"], [prz(new THREE.BoxGeometry(0.019, 0.06, 0.004), 0, y, z + s * 0.001), "#f2f4f3"]); }
    const g = mergeGeometries(C.map(([x, k]) => kolor(x, k)))!; g.rotateY(Math.PI / 2); siatka = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })); siatka.castShadow = true; siatka.receiveShadow = true;
  }
  const o = new THREE.Group(); o.name = "torbaMedyka"; const m = new THREE.Mesh(siatka.geometry, siatka.material); m.castShadow = true; m.receiveShadow = true; o.add(m); return o;
}
