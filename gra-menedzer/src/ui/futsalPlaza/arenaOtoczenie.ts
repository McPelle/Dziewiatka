// 2.1.19 (sesja 3) — otoczenie areny plażowej na poziomie hal: morze (shader: fale Gerstnera, Fresnel, odbicie nieba, odblask słońca, piana
// przy brzegu, mgiełka), mokry pas piasku, molo, drzewa (sosny nadmorskie i liściaste: pień, gałęzie, karty igieł / liści z kanałem alfa),
// maszty oświetleniowe (rura stożkowa, drabina, pomost, rama z naświetlaczami), namioty pagody z konstrukcją. Wzory: zdjęcia publiczne jako
// referencja (Gdańsk-Brzeźno — molo i plaża, Nazaré, Poddębice — arena w parku termalnym); wymiary i kształty — MODEL (README).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const MGLA = { kolor: 0xcfe1ee, blisko: 120, daleko: 700 }; // perspektywa powietrzna (scene.fog — Obiekt3DFP)
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
const plotno = () => typeof document !== "undefined";

/** Morze od linii brzegu `zBrzeg` w stronę −z. Animacja fal przez uniform czasu (onBeforeRender). */
export function morze(g: THREE.Group, zBrzeg: number, slonce: THREE.Vector3, lekka: boolean, jezioro = false) {
  const dl = 1400, gl = 650; const geo = new THREE.PlaneGeometry(dl, gl, lekka ? 40 : 220, lekka ? 20 : 110); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, zBrzeg - gl / 2);
  const mat = new THREE.ShaderMaterial({ transparent: false, fog: false,
    uniforms: { czas: { value: 0 }, slonce: { value: slonce }, brzeg: { value: zBrzeg }, gleboka: { value: new THREE.Color(jezioro ? 0x1f4a52 : 0x0f3d5c) }, plytka: { value: new THREE.Color(jezioro ? 0x3d6b5f : 0x2a8a8c) },
      niebo: { value: new THREE.Color(0x8fbbe0) }, horyzont: { value: new THREE.Color(MGLA.kolor) }, sila: { value: jezioro ? 0.35 : 1 } },
    vertexShader: /* glsl */ `
      uniform float czas; uniform float brzeg; uniform float sila; varying vec3 vSw; varying vec3 vN; varying float vPiana;
      vec3 fala(vec2 kier, float dlugosc, float amp, float stromosc, vec3 p, inout vec3 t, inout vec3 b) { float k = 6.2832 / dlugosc; float c = sqrt(9.81 / k); vec2 d = normalize(kier);
        float f = k * (dot(d, p.xz) - c * czas); float a = amp * sila; float q = stromosc / (k * max(a, 1e-3) * 4.0);
        t += vec3(-d.x * d.x * q * a * k * sin(f), d.x * a * k * cos(f), -d.x * d.y * q * a * k * sin(f)); b += vec3(-d.x * d.y * q * a * k * sin(f), d.y * a * k * cos(f), -d.y * d.y * q * a * k * sin(f));
        return vec3(d.x * q * a * cos(f), a * sin(f), d.y * q * a * cos(f)); }
      void main() { vec3 p = position; vec3 t = vec3(1.0, 0.0, 0.0), b = vec3(0.0, 0.0, 1.0); float tlum = smoothstep(0.0, 25.0, brzeg - p.z) * 0.6 + 0.4;
        vec3 o = vec3(0.0); o += fala(vec2(0.15, 1.0), 26.0, 0.32, 0.5, p, t, b); o += fala(vec2(-0.35, 1.0), 13.0, 0.16, 0.5, p, t, b); o += fala(vec2(0.6, 1.0), 7.0, 0.07, 0.4, p, t, b); o += fala(vec2(-0.1, 1.0), 4.1, 0.035, 0.35, p, t, b);
        p += o * tlum; vN = normalize(cross(b, t)); vPiana = smoothstep(0.08, 0.3, o.y) * (1.0 - smoothstep(0.0, 60.0, brzeg - p.z)) + (1.0 - smoothstep(0.0, 4.0, brzeg - p.z));
        vec4 w = modelMatrix * vec4(p, 1.0); vSw = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 slonce; uniform vec3 gleboka; uniform vec3 plytka; uniform vec3 niebo; uniform vec3 horyzont; uniform float brzeg; uniform float czas; varying vec3 vSw; varying vec3 vN; varying float vPiana;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float sz(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec3 V = normalize(cameraPosition - vSw); float d = length(cameraPosition - vSw);
        vec2 q = vSw.xz * 0.35 + vec2(czas * 0.05, czas * 0.08); vec3 n = normalize(vN + vec3(sz(q) - 0.5, 0.0, sz(q + 7.3) - 0.5) * 0.35 * exp(-d / 180.0)); // drobna fala (detal)
        vec3 R = reflect(-V, n); float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 odb = mix(horyzont, niebo, pow(clamp(R.y, 0.0, 1.0), 0.5)); float sp = pow(max(dot(R, normalize(slonce)), 0.0), 380.0) * 7.0 + pow(max(dot(R, normalize(slonce)), 0.0), 40.0) * 0.25;
        float gl = smoothstep(0.0, 40.0, brzeg - vSw.z); vec3 woda = mix(plytka, gleboka, gl);
        vec3 c = mix(woda, odb, fres) + vec3(1.0, 0.95, 0.85) * sp;
        float piana = clamp(vPiana * (0.55 + 0.6 * sz(vSw.xz * 1.7 + czas * 0.3)), 0.0, 1.0); c = mix(c, vec3(0.94, 0.96, 0.97), smoothstep(0.45, 0.85, piana)); // piana na grzbietach i przy brzegu
        c = mix(c, horyzont, smoothstep(${MGLA.blisko.toFixed(1)}, ${MGLA.daleko.toFixed(1)}, d)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(geo, mat); m.name = jezioro ? "jezioro" : "morze"; const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  m.onBeforeRender = () => { mat.uniforms.czas.value = ((typeof performance !== "undefined" ? performance.now() : 0) - t0) / 1000; }; g.add(m);
  // mokry pas piasku przy linii wody (ciemniejszy, z połyskiem)
  const mok = new THREE.Mesh(new THREE.PlaneGeometry(dl, 9), new THREE.MeshStandardMaterial({ color: 0x9c8462, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.85 })); mok.rotation.x = -Math.PI / 2; mok.position.set(0, -0.06, zBrzeg + 2); g.add(mok);
  return m;
}

/** Molo (pomost na palach) prostopadle do brzegu, z balustradą i latarniami — referencja: molo w Gdańsku-Brzeźnie (kształt, nie wymiary). */
export function molo(g: THREE.Group, x0: number, zBrzeg: number, dl = 130) {
  const mD = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8 }), mP = new THREE.MeshStandardMaterial({ color: 0x4d3b2a, roughness: 0.9 }), mS = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.4, metalness: 0.6 });
  const szer = 6; const pom = new THREE.Mesh(new RoundedBoxGeometry(szer, 0.35, dl, 2, 0.05), mD); pom.position.set(x0, 3.2, zBrzeg - dl / 2 + 4); g.add(pom);
  const pal = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.2, 5, 10), mP, Math.ceil(dl / 4) * 2); const m = new THREE.Matrix4(); let n = 0;
  for (let z = 0; z < dl; z += 4) for (const dx of [-szer / 2 + 0.4, szer / 2 - 0.4]) { m.makeTranslation(x0 + dx, 0.8, zBrzeg + 4 - z); pal.setMatrixAt(n++, m); } pal.count = n; g.add(pal);
  const rail = (dx: number) => { for (const y of [3.75, 4.35]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, dl, 8), mS); r.rotation.x = Math.PI / 2; r.position.set(x0 + dx, y, zBrzeg - dl / 2 + 4); g.add(r); }
    const sl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 8), mS, Math.ceil(dl / 2)); for (let i = 0; i < Math.ceil(dl / 2); i++) { m.makeTranslation(x0 + dx, 3.9, zBrzeg + 4 - i * 2); sl.setMatrixAt(i, m); } g.add(sl); };
  rail(-szer / 2 + 0.1); rail(szer / 2 - 0.1);
  const mL = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.5, metalness: 0.6 }), mK = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff2d6, emissiveIntensity: 0.6 });
  for (let z = 8; z < dl; z += 16) for (const dx of [-szer / 2 + 0.3, szer / 2 - 0.3]) { const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4, 10), mL); lp.position.set(x0 + dx, 5.4, zBrzeg + 4 - z); g.add(lp);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mK); k.position.set(x0 + dx, 7.5, zBrzeg + 4 - z); g.add(k); }
}

/** Karta liści / igieł (kanał alfa) — tekstura z płótna. */
function kartaListowia(igly: boolean, r: () => number): THREE.Texture | null {
  if (!plotno()) return null; const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!;
  if (igly) { for (let i = 0; i < 1100; i++) { const a = r() * Math.PI * 2, d = r() * 110; const px = 128 + Math.cos(a) * d * 0.6, py = 128 + Math.sin(a) * d * 0.45; const l = 14 + r() * 16, an = a + (r() - 0.5) * 0.8;
      x.strokeStyle = `hsl(${105 + r() * 25},${35 + r() * 20}%,${18 + r() * 14}%)`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); } }
  else { for (let i = 0; i < 700; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 112; const px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d * 0.85; const s = 5 + r() * 5, an = r() * Math.PI;
      x.fillStyle = `hsl(${85 + r() * 30},${40 + r() * 25}%,${22 + r() * 18}%)`; x.beginPath(); x.ellipse(px, py, s, s * 0.5, an, 0, Math.PI * 2); x.fill(); } }
  x.globalCompositeOperation = "source-atop"; const gr = x.createRadialGradient(100, 90, 10, 128, 140, 150); gr.addColorStop(0, "rgba(255,255,220,0.22)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,10,0,0.45)"); // cieniowanie kępy: jaśniej od słońca, ciemniej w głębi
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Model drzewa (pień + gałęzie + karty listowia) — scalona geometria do instancjonowania. */
function modelDrzewa(sosna: boolean, r: () => number): { pien: THREE.BufferGeometry; liscie: THREE.BufferGeometry } {
  const czesci: THREE.BufferGeometry[] = []; const karty: THREE.BufferGeometry[] = []; const H = sosna ? 13 + r() * 5 : 8 + r() * 4;
  const pn = new THREE.CylinderGeometry(sosna ? 0.16 : 0.2, sosna ? 0.3 : 0.38, H, 10, 6); { const ps = pn.attributes.position; for (let i = 0; i < ps.count; i++) { const y = ps.getY(i) / H + 0.5; ps.setX(i, ps.getX(i) + Math.sin(y * 3 + 1) * 0.25 * y); } } pn.translate(0, H / 2, 0); czesci.push(pn);
  const nG = sosna ? 14 : 12; const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < nG; i++) { const y0 = sosna ? H * (0.55 + (i / nG) * 0.4) : H * (0.35 + (i / nG) * 0.45); const a = r() * Math.PI * 2; const len = sosna ? 1.8 + r() * 1.6 : 2.2 + r() * 2.2; const nach = sosna ? 0.15 + r() * 0.3 : 0.5 + r() * 0.5;
    const kier = new THREE.Vector3(Math.cos(a), nach, Math.sin(a)).normalize(); const kon = new THREE.Vector3(0, y0, 0).addScaledVector(kier, len);
    const gal = new THREE.CylinderGeometry(0.035, 0.09, len, 6); gal.translate(0, len / 2, 0); gal.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, kier)); gal.translate(0, y0, 0); czesci.push(gal);
    const nk = sosna ? 8 : 6; for (let k = 0; k < nk; k++) { const s = sosna ? 2.4 + r() * 1.2 : 1.8 + r() * 1.2; const p = new THREE.Vector3(0, y0, 0).addScaledVector(kier, len * (0.45 + r() * 0.6)).add(new THREE.Vector3((r() - 0.5) * 0.8, (r() - 0.3) * 0.7, (r() - 0.5) * 0.8));
      for (const rot of [0, Math.PI / 2]) { const kq = new THREE.PlaneGeometry(s, s * (sosna ? 0.7 : 0.9)); if (sosna) kq.rotateX(-Math.PI / 2 + 0.25); kq.rotateY(rot + r()); kq.translate(p.x, p.y, p.z); karty.push(kq); } } }
  if (sosna) for (let k = 0; k < 16; k++) { const s = 2.6 + r() * 1.2; const kq = new THREE.PlaneGeometry(s, s * 0.7); kq.rotateX(-Math.PI / 2 + 0.2); kq.rotateY(r() * 6.28); kq.translate((r() - 0.5) * 1.5, H * (0.92 + r() * 0.1), (r() - 0.5) * 1.5); karty.push(kq); } // korona szczytowa
  return { pien: mergeGeometries(czesci.map((x) => x.toNonIndexed()))!, liscie: mergeGeometries(karty)! };
}
/** Pas drzew (sosny / liściaste) w pierścieniu wokół areny; instancje 3 wariantów modelu. */
export function drzewa(g: THREE.Group, o: { sosny: number; liczba: number; rMin: number; rMax: number; zMax?: number; ziarno: number; lekka: boolean }) {
  const r = los(o.ziarno); const mP = new THREE.MeshStandardMaterial({ color: 0x6b4f37, roughness: 0.9 });
  for (const sosna of [true, false]) { const n = Math.round(o.liczba * (sosna ? o.sosny : 1 - o.sosny)); if (!n) continue; const tex = kartaListowia(sosna, r);
    const mL = new THREE.MeshStandardMaterial({ map: tex ?? undefined, color: tex ? 0xffffff : 0x3f6b2a, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
    for (let w = 0; w < 3; w++) { const md = modelDrzewa(sosna, r); const k = Math.ceil(n / 3); const imP = new THREE.InstancedMesh(md.pien, mP, k), imL = new THREE.InstancedMesh(md.liscie, mL, k); const m = new THREE.Matrix4(); let c = 0;
      for (let i = 0; i < k; i++) { const a = r() * Math.PI * 2, d = o.rMin + r() * (o.rMax - o.rMin); const x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d; if (o.zMax !== undefined && z < o.zMax) continue; const s = 0.8 + r() * 0.5;
        m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s, s)); imP.setMatrixAt(c, m); imL.setMatrixAt(c, m); imL.setColorAt(c, new THREE.Color().setHSL(0.27 + r() * 0.06, 0.3, 0.75 + r() * 0.25)); c++; }
      imP.count = imL.count = c; g.add(imP, imL); } }
}

/** Maszt oświetleniowy: rura stożkowa, stopa, drabina, pomost z barierką, rama z naświetlaczami (z daszkami) skierowana na boisko. */
export function maszt(g: THREE.Group, x: number, z: number, H = 20, cel = new THREE.Vector3(0, 0, 0)) {
  const mM = new THREE.MeshStandardMaterial({ color: 0xc3c9ce, roughness: 0.3, metalness: 0.85 }), mN = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.45, metalness: 0.5 });
  const mSw = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0xfff3dc, emissiveIntensity: 2.2, roughness: 0.1 });
  const gr = new THREE.Group(); gr.position.set(x, 0, z); g.add(gr);
  const rura = (a: THREE.Vector3, b: THREE.Vector3, rr: number, m: THREE.Material = mM) => { const L = a.distanceTo(b); const ms = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, L, 8), m); ms.position.copy(a).add(b).multiplyScalar(0.5); ms.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); gr.add(ms); };
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.36, H, 20), mM); pl.position.y = H / 2; gr.add(pl);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 20), mN); st.position.y = 0.1; gr.add(st);
  for (const dx of [-0.2, 0.2]) rura(new THREE.Vector3(dx, 2.5, 0.42), new THREE.Vector3(dx, H - 0.6, 0.3), 0.02); // drabina
  for (let y = 2.7; y < H - 0.6; y += 0.3) rura(new THREE.Vector3(-0.2, y, 0.42 - (y / H) * 0.12), new THREE.Vector3(0.2, y, 0.42 - (y / H) * 0.12), 0.012);
  const glowa = new THREE.Group(); glowa.position.set(0, H, 0); gr.add(glowa); const dk = cel.clone().sub(new THREE.Vector3(x, H, z)); glowa.rotation.y = Math.atan2(dk.x, dk.z);
  const pom = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.08, 1.2, 2, 0.02), mN); pom.position.set(0, -0.3, 0.3); glowa.add(pom);
  for (const dz of [-0.25, 0.85]) { const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.6, 8), mM); rr.rotation.z = Math.PI / 2; rr.position.set(0, 0.75, dz); glowa.add(rr); }
  const rama = new THREE.Group(); rama.position.set(0, 1.4, 0.4); rama.rotation.x = 0.55; glowa.add(rama); // pochylenie w dół na boisko
  for (const y of [-0.9, 0, 0.9]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.8, 8), mM); b.rotation.z = Math.PI / 2; b.position.y = y; rama.add(b); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const nw = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.62, 0.22, 2, 0.04), mN); nw.position.set(-1.35 + i * 0.9, -0.45 + j * 0.9, 0.12); rama.add(nw);
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.5), mSw); sw.position.set(nw.position.x, nw.position.y, 0.235); rama.add(sw);
    const dz = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.03, 0.22, 1, 0.01), mN); dz.position.set(nw.position.x, nw.position.y + 0.33, 0.3); dz.rotation.x = 0.3; rama.add(dz); } // daszek (osłona)
}

/** Namiot pagoda 5 × 5 m: dach wklęsły ze szczytem, rama (nogi, płatwie okapu, krokwie narożne), lambrekin z falbanami. */
export function namiot(g: THREE.Group, x: number, y0: number, z: number, kolor = 0xf7f7f5) {
  const mN = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.75, side: THREE.DoubleSide }), mR = new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.3, metalness: 0.85 });
  const gr = new THREE.Group(); gr.position.set(x, y0, z); g.add(gr);
  const prof = [[3.54, 0], [3.1, 0.22], [2.0, 0.75], [0.9, 1.6], [0.3, 2.3], [0.06, 2.6], [0, 2.62]].map(([a, b]) => new THREE.Vector2(a, b));
  const dach = new THREE.Mesh(new THREE.LatheGeometry(prof, 4), mN); dach.rotation.y = Math.PI / 4; dach.position.y = 2.45; gr.add(dach);
  const lam = new THREE.PlaneGeometry(5, 0.3, 40, 1); { const ps = lam.attributes.position; for (let i = 0; i < ps.count; i++) if (ps.getY(i) < 0) ps.setY(i, ps.getY(i) + 0.06 * Math.abs(Math.sin((ps.getX(i) / 5) * Math.PI * 8))); } // falbany
  for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(lam, mN); const a = (k * Math.PI) / 2; l.position.set(Math.sin(a) * 2.5, 2.3, Math.cos(a) * 2.5); l.rotation.y = a; gr.add(l); }
  const rura = (a: THREE.Vector3, b: THREE.Vector3, rr: number) => { const L = a.distanceTo(b); const ms = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, L, 10), mR); ms.position.copy(a).add(b).multiplyScalar(0.5); ms.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); gr.add(ms); };
  const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
  for (const [dx, dz] of [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]]) { rura(V(dx, 0, dz), V(dx, 2.45, dz), 0.035); rura(V(dx, 2.45, dz), V(dx * 0.1, 4.6, dz * 0.1), 0.02); // noga i krokiew narożna
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.02, 0.2, 1, 0.005), mR); st.position.set(dx, 0.01, dz); gr.add(st); }
  for (const [a, b] of [[[-2.5, -2.5], [2.5, -2.5]], [[2.5, -2.5], [2.5, 2.5]], [[2.5, 2.5], [-2.5, 2.5]], [[-2.5, 2.5], [-2.5, -2.5]]]) rura(V(a[0], 2.4, a[1]), V(b[0], 2.4, b[1]), 0.025); // płatwie okapu
  const stol = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.75, 0.75, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); stol.position.set(0, 0.375, -1.2); gr.add(stol); // stół z obrusem
}
