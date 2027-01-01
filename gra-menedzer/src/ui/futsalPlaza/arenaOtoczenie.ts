// 2.1.19 (sesja 3) — otoczenie areny plażowej na poziomie hal: morze (shader: fale Gerstnera, Fresnel, odbicie nieba, odblask słońca, piana
// przy brzegu, mgiełka), mokry pas piasku, molo, drzewa (impostory z atlasu otoczenia stadionu — sesja 7),
// maszty oświetleniowe (rura stożkowa, drabina, pomost, rama z naświetlaczami), namioty pagody z konstrukcją. Wzory: zdjęcia publiczne jako
// referencja (Gdańsk-Brzeźno — molo i plaża, Nazaré, Poddębice — arena w parku termalnym); wymiary i kształty — MODEL (README).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { zbudujDrzewa } from "../three/otoczenie/roslinnosc";
import { warunki } from "../three/otoczenie/pora";
import { noweUniformy } from "../three/otoczenie/materialy";
import type { Drzewo, Gatunek } from "../three/otoczenie/plan";

export const MGLA = { kolor: 0xcfe1ee, blisko: 120, daleko: 700 }; // perspektywa powietrzna (scene.fog — Obiekt3DFP)
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
const plotno = () => typeof document !== "undefined";

/** Morze od linii brzegu `zBrzeg` w stronę −z. Animacja fal przez uniform czasu (onBeforeRender). */
/** `niebo` — barwy wspólnego nieba (pogodaSwiatlo.koloryNieba: zenit, horyzont): odbicie w wodzie i styk z horyzontem nieba. */
export function morze(g: THREE.Group, zBrzeg: number, slonce: THREE.Vector3, lekka: boolean, jezioro = false, niebo?: { zenit: THREE.Color; horyzont: THREE.Color }) {
  const dl = 1400, gl = 650; const geo = new THREE.PlaneGeometry(dl, gl, lekka ? 90 : 220, lekka ? 45 : 110); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, zBrzeg - gl / 2);
  const mat = new THREE.ShaderMaterial({ transparent: false, fog: false,
    uniforms: { czas: { value: 0 }, slonce: { value: slonce }, brzeg: { value: zBrzeg }, gleboka: { value: new THREE.Color(jezioro ? 0x1f4a52 : 0x0f3d5c) }, plytka: { value: new THREE.Color(jezioro ? 0x3d6b5f : 0x2a8a8c) },
      niebo: { value: niebo?.zenit.clone() ?? new THREE.Color(0x8fbbe0) }, horyzont: { value: niebo?.horyzont.clone() ?? new THREE.Color(MGLA.kolor) }, sila: { value: jezioro ? 0.12 : 0.85 }, blisko: { value: jezioro ? MGLA.blisko : 160 }, daleko: { value: jezioro ? MGLA.daleko : 860 } },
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
      uniform vec3 slonce; uniform vec3 gleboka; uniform vec3 plytka; uniform vec3 niebo; uniform vec3 horyzont; uniform float brzeg; uniform float czas; uniform float blisko; uniform float daleko; uniform float sila; varying vec3 vSw; varying vec3 vN; varying float vPiana;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float sz(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec3 V = normalize(cameraPosition - vSw); float d = length(cameraPosition - vSw);
        vec2 q = vSw.xz * 0.35 + vec2(czas * 0.05, czas * 0.08); vec3 n = normalize(vN + vec3(sz(q) - 0.5, 0.0, sz(q + 7.3) - 0.5) * (0.07 + 0.17 * sila) * exp(-d / 180.0)); // drobna fala (detal)
        vec3 R = reflect(-V, n); float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 odb = mix(horyzont, niebo, pow(clamp(R.y, 0.0, 1.0), 0.5)); float sp = pow(max(dot(R, normalize(slonce)), 0.0), 380.0) * 7.0 + pow(max(dot(R, normalize(slonce)), 0.0), 40.0) * 0.25;
        float gl = smoothstep(0.0, 40.0, brzeg - vSw.z); vec3 woda = mix(plytka, gleboka, gl);
        vec3 c = mix(woda, odb, fres) + vec3(1.0, 0.95, 0.85) * sp;
        float piana = clamp(vPiana * (0.55 + 0.6 * sz(vSw.xz * 1.7 + czas * 0.3)), 0.0, 1.0); c = mix(c, vec3(0.94, 0.96, 0.97), smoothstep(0.45, 0.85, piana)); // piana na grzbietach i przy brzegu
        c = mix(c, horyzont, smoothstep(blisko, daleko, d)); gl_FragColor = vec4(c, 1.0); // perspektywa powietrzna aż do horyzontu nieba (bez jasnego pasa)
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(geo, mat); m.name = jezioro ? "jezioro" : "morze"; const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  m.onBeforeRender = () => { mat.uniforms.czas.value = ((typeof performance !== "undefined" ? performance.now() : 0) - t0) / 1000; }; g.add(m);
  if (!jezioro) { // otwarte morze aż do zasięgu kamery meczu (Mecz3D: 900 m): płaska woda bez fal, ten sam shader; przy 860 m pełny kolor horyzontu nieba — gładki styk z niebem
    const mD = mat.clone(); mD.uniforms = { ...mat.uniforms, sila: { value: 0 } }; const gD = new THREE.PlaneGeometry(2600, 260, 4, 2); gD.rotateX(-Math.PI / 2); gD.translate(0, -0.02, zBrzeg - gl - 130 + 2);
    const md = new THREE.Mesh(gD, mD); md.name = "morzeDalej"; g.add(md); }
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

/** Drzewa wokół areny — wspólne impostory otoczenia stadionu (sesja 7: otoczenie/roslinnosc.zbudujDrzewa, atlas z Blendera, jedna siatka
 *  instancji, pora roku w shaderze). Tu tylko rozstawienie i gatunki: wybrzeże — sosna zwyczajna (bory nadmorskie), park — klon, lipa,
 *  brzoza, dąb, sosna. Sezon beach soccera — lato (warunki: lipiec). */
export function drzewa(g: THREE.Group, o: { sosny: number; liczba: number; rMin: number; rMax: number; zMax?: number; ziarno: number; lekka: boolean }) {
  const r = los(o.ziarno); const lisc: Gatunek[] = ["klon", "lipa", "brzoza", "dab", "klon", "lipa"]; const lista: Drzewo[] = [];
  for (let i = 0; i < o.liczba; i++) { const a = r() * Math.PI * 2, d = o.rMin + r() * (o.rMax - o.rMin); const x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d; const sos = r() < o.sosny; const gat = sos ? "sosna" : lisc[Math.floor(r() * lisc.length)]; const s = 0.75 + r() * 0.45;
    if (o.zMax !== undefined && z < o.zMax) continue; lista.push({ x, z, g: gat, s }); }
  if (!plotno()) return; // atlas drzew to obraz — bez DOM (testy w Node) drzew nie ma
  for (const ob of zbudujDrzewa(lista, warunki({ miesiac: 7 }, "plaza"), noweUniformy())) { ob.name = "drzewa"; g.add(ob); }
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
