// Opady studia pogody i światła — całość liczona w shaderach (bufory statyczne, czas i kamera jako uniformy, 1 wywołanie na warstwę):
//  • deszcz: smugi (czworokąty ustawione wzdłuż prędkości kropli i prostopadle do kamery), pochylone wiatrem z planu,
//    długość z „migawki” 1/30 s, pod jupiterami jaśniejsze (krople prześwietlone od tyłu); prostopadłościan kropli jedzie
//    z kamerą, a krople są „przyklejone” do świata (zawijanie mod) — gęstość stała w każdym ujęciu;
//  • rozbryzgi: pierścienie na murawie wokół punktu, na który patrzy kamera (kółka na wodzie w kałużach i na mokrej trawie);
//  • śnieg: płatki (punkty z miękką krawędzią), opadanie ~1 m/s, dryf z wiatrem i wirowanie;
// Liczba cząsteczek z profilu jakości (telefon mniej) × natężenie opadu; ziarno z DNA dnia (bez Math.random).
import * as THREE from "three";
import { losDnia, type PlanPogodySwiatla } from "./plan";

export interface Opady { grupa: THREE.Group; aktualizuj: (czas: number, kam: THREE.Camera, cel?: THREE.Vector3) => void; ustawGestosc: (x: number) => void }

const generator = (dna: number) => { let i = 0; return () => losDnia(dna, 1000 + i++); };

function deszcz(p: PlanPogodySwiatla, n: number, U: Record<string, THREE.IUniform>): THREE.Mesh {
  const los = generator(p.dna ^ 0x51ed);
  const poz = new Float32Array(n * 4 * 3), rog = new Float32Array(n * 4 * 2), idx = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = los(), y = los(), z = los();
    for (let k = 0; k < 4; k++) { poz.set([x, y, z], (i * 4 + k) * 3); rog.set([k % 2 ? 1 : -1, k < 2 ? 0 : 1], (i * 4 + k) * 2); }
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(poz, 3)); g.setAttribute("aRog", new THREE.BufferAttribute(rog, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */ `
uniform vec3 uSrodek, uRozmiar, uPredk; uniform float uCzas, uDl, uGest;
attribute vec2 aRog; varying float vA;
void main() {
  vec3 mn = uSrodek - uRozmiar * 0.5;
  vec3 p = mn + mod(position * uRozmiar + uPredk * uCzas - mn, uRozmiar);
  vec3 kier = normalize(uPredk);
  vec3 doKam = normalize(cameraPosition - p);
  float d = distance(cameraPosition, p);
  vec3 bok = normalize(cross(kier, doKam));
  float sz = max(0.0035, d * 0.00055); // poprawka S4 w obszarze S7: cieńsze smugi (w kamerze TV 1 px, nie bloki)
  p += bok * aRog.x * sz + kier * (aRog.y - 0.5) * uDl;
  // zanik: tuż przy obiektywie, w oddali i na brzegach prostopadłościanu (bez widocznej granicy); gęstość wg jakości
  vec3 q = abs((p - uSrodek) / (uRozmiar * 0.5));
  float krawedz = 1.0 - smoothstep(0.75, 1.0, max(q.x, max(q.y, q.z)));
  vA = smoothstep(1.2, 4.0, d) * (1.0 - smoothstep(26.0, 44.0, d)) * krawedz * step(position.x * 7.31 - floor(position.x * 7.31), uGest) * (0.15 + 0.85 * aRog.y * aRog.y); // poprawka S4: smuga zanika ku ogonowi (półprzezroczysta)
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: /* glsl */ `uniform vec3 uKolor; varying float vA; void main() { if (vA <= 0.001) discard; gl_FragColor = vec4(uKolor * vA, 1.0); }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.name = "deszczStudia"; return m;
}

function rozbryzgi(p: PlanPogodySwiatla, n: number, U: Record<string, THREE.IUniform>): THREE.Mesh {
  const los = generator(p.dna ^ 0x2b7e);
  const baza = new THREE.PlaneGeometry(1, 1); baza.rotateX(-Math.PI / 2);
  const g = new THREE.InstancedBufferGeometry(); g.index = baza.index; g.setAttribute("position", baza.getAttribute("position")); g.setAttribute("uv", baza.getAttribute("uv"));
  const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([los(), los(), los()], i * 3);
  g.setAttribute("aLos", new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */ `
uniform vec3 uCel; uniform float uCzas, uGest; attribute vec3 aLos; varying vec2 vUv; varying float vT; varying float vA;
float h(float x) { return fract(sin(x * 91.7) * 43758.5453); }
void main() {
  float cykl = uCzas * (1.6 + aLos.z) + aLos.x * 10.0; float nr = floor(cykl); vT = fract(cykl);
  float kat = h(nr + aLos.y * 17.0) * 6.2832, r = sqrt(h(nr * 1.7 + aLos.x * 31.0)) * 26.0;
  vec3 p = uCel + vec3(cos(kat) * r, 0.03, sin(kat) * r);
  float s = 0.05 + vT * 0.2;
  vUv = uv; vA = (1.0 - vT) * step(aLos.y, uGest);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + position * s * 2.0, 1.0);
}`,
    fragmentShader: /* glsl */ `uniform vec3 uKolor; varying vec2 vUv; varying float vT; varying float vA;
void main() { float d = length(vUv - 0.5) * 2.0; float pier = smoothstep(0.65, 0.85, d) * (1.0 - smoothstep(0.85, 1.0, d)); float a = pier * vA * 0.55; if (a < 0.003) discard; gl_FragColor = vec4(uKolor * a * 1.6, 1.0); }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 4; m.name = "rozbryzgiStudia"; return m;
}

function snieg(p: PlanPogodySwiatla, n: number, U: Record<string, THREE.IUniform>): THREE.Points {
  const los = generator(p.dna ^ 0x7a3c);
  const poz = new Float32Array(n * 3), l = new Float32Array(n); for (let i = 0; i < n; i++) { poz.set([los(), los(), los()], i * 3); l[i] = los(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(poz, 3)); g.setAttribute("aLos", new THREE.BufferAttribute(l, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: /* glsl */ `
uniform vec3 uSrodek, uRozmiar, uPredk; uniform float uCzas, uSkala, uGest; attribute float aLos; varying float vA;
void main() {
  vec3 mn = uSrodek - uRozmiar * 0.5;
  vec3 p = mn + mod(position * uRozmiar + uPredk * uCzas * (0.75 + aLos * 0.5) - mn, uRozmiar);
  p.x += sin(uCzas * (0.7 + aLos) + aLos * 40.0) * 0.45; p.z += cos(uCzas * (0.9 + aLos * 0.6) + aLos * 23.0) * 0.45; // wirowanie
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float d = -mv.z;
  vec3 q = abs((p - uSrodek) / (uRozmiar * 0.5));
  vA = smoothstep(2.0, 6.0, d) * (1.0 - smoothstep(0.75, 1.0, max(q.x, max(q.y, q.z)))) * step(aLos, uGest);
  float px = (0.02 + aLos * 0.025) * uSkala / max(d, 0.1); // płatek ~2–4,5 cm (poprawka S4 w obszarze S7: bliskie większe)
  gl_PointSize = clamp(px, 2.2, 9.0); // 2.1.24 (koordynator 26.12): bliskie płatki mniejsze — do 9 px (było 14, poprawka S4) (kamera TV wysoko) // dalekie płatki: min. 1,6 px, za to bledsze (jasność ∝ powierzchnia) — gęsta „zasłona” jak w TV
  vA *= clamp(px * px / 2.56, 0.6, 1.0); // poprawka S4: dalekie płatki wyraźniejsze (śnieżyca widoczna w kamerze TV)
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `uniform vec3 uKolor; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.0, 1.0, d)) * vA * 0.8; /* miękka, rozmyta krawędź płatka (2.1.24: miększa) */ if (a < 0.01) discard; gl_FragColor = vec4(uKolor, a); }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; pts.name = "sniegStudia"; return pts;
}

/** Opady wg planu (null, gdy nie pada). `jasnosc` — światło sceny (słońce/jupitery) do barwy kropli. */
export function zbudujOpady(scena: THREE.Scene, p: PlanPogodySwiatla, o: { jasnosc: number; renderer?: THREE.WebGLRenderer }): Opady | null {
  if (p.opad.rodzaj === "brak" || p.opad.natezenie <= 0) return null;
  const grupa = new THREE.Group(); grupa.name = "opadyStudia";
  const nat = p.opad.natezenie, w = p.wiatr, wMs = (w.kmh / 3.6) * (p.opad.rodzaj === "snieg" ? 0.55 : 0.45);
  const sniezy = p.opad.rodzaj === "snieg";
  const spad = sniezy ? 1.1 : p.opad.mzawka ? 4.5 : 7.5 + nat * 2;
  const predk = new THREE.Vector3(w.kier[0] * wMs, -spad, w.kier[1] * wMs);
  const rozm = sniezy ? new THREE.Vector3(46, 28, 46) : new THREE.Vector3(46, 26, 46);
  const kol = sniezy ? new THREE.Color(0.94, 0.96, 1.0).multiplyScalar(Math.max(1.35, Math.min(1.6, o.jasnosc * 1.4))) /* poprawka S4: płatki jaśniejsze niż śnieg na ziemi (HDR przed ACES) — na białym tle nie szarzeją */ : new THREE.Color(0.6, 0.64, 0.7).multiplyScalar(0.21 * /* poprawka S4 w obszarze S7: delikatniej — widać, że pada, bez zasłaniania gry */ Math.max(0.5, Math.min(1.6, o.jasnosc)) * (0.6 + nat * 0.6));
  const U: Record<string, THREE.IUniform> = {
    uSrodek: { value: new THREE.Vector3() }, uRozmiar: { value: rozm }, uPredk: { value: predk }, uCzas: { value: 0 }, uKolor: { value: kol },
    uDl: { value: Math.min(1.1, spad * 0.07 + 0.2) }, uGest: { value: 1 }, uSkala: { value: 600 }, uCel: { value: new THREE.Vector3() },
  };
  // poprawka S4 w obszarze S7: śnieżyca wyraźna — płatki ×2 na profilu komputer/4K (telefon bez zmian kosztu), gęstość wg natężenia
  const n = Math.round((sniezy ? p.profil.platki * (p.profil.nazwa === "komputer" ? 2 : 1) : p.profil.krople) * (sniezy ? 0.55 + 0.45 * nat : 0.3 + 0.7 * nat));
  grupa.add(sniezy ? snieg(p, n, U) : deszcz(p, n, U));
  // poprawka S4 w obszarze S7: druga warstwa śniegu nad boiskiem (wokół punktu, na który patrzy kamera) — z kamery TV (~60 m)
  // śnieżyca widoczna w całym kadrze, nie tylko przy obiektywie; telefon 35% cząstek warstwy bliskiej, komputer 60%
  const U2: Record<string, THREE.IUniform> | null = sniezy ? { ...U, uSrodek: { value: new THREE.Vector3() }, uRozmiar: { value: new THREE.Vector3(80, 24, 60) } } : null;
  if (U2) grupa.add(snieg({ ...p, dna: p.dna ^ 0x1d2 }, Math.round(n * (p.profil.nazwa === "komputer" ? 0.6 : 0.35)), U2));
  // warstwa bliska (poprawka S4): duże, rozmyte płatki kilka metrów przed obiektywem — w kamerze TV widać, że pada (12 × 9 × 12 m, 7 m przed kamerą)
  const U3: Record<string, THREE.IUniform> | null = sniezy ? { ...U, uSrodek: { value: new THREE.Vector3() }, uRozmiar: { value: new THREE.Vector3(12, 9, 12) }, uSkala: { value: 600 } } : null;
  if (U3) grupa.add(snieg({ ...p, dna: p.dna ^ 0x3c4 }, Math.round((p.profil.nazwa === "komputer" ? 1100 : 420) * (0.55 + 0.45 * nat)), U3));
  let rb: THREE.Mesh | undefined;
  if (!sniezy && p.profil.rozbryzgi > 0) { rb = rozbryzgi(p, Math.round(p.profil.rozbryzgi * (0.4 + 0.6 * nat)), { ...U, uKolor: { value: kol.clone().multiplyScalar(1.2) } }); grupa.add(rb); }
  scena.add(grupa);
  const _f = new THREE.Vector3(), _v = new THREE.Vector2();
  return {
    grupa,
    aktualizuj: (czas, kam, cel) => {
      U.uCzas.value = czas;
      kam.getWorldDirection(_f);
      (U.uSrodek.value as THREE.Vector3).copy(kam.position).addScaledVector(_f, sniezy ? 18 : 14);
      if (cel) (U.uCel.value as THREE.Vector3).set(cel.x, 0, cel.z);
      if (U2) (U2.uSrodek.value as THREE.Vector3).set(cel?.x ?? 0, 11, cel?.z ?? 0);
      if (U3) { (U3.uSrodek.value as THREE.Vector3).copy(kam.position).addScaledVector(_f, 7); U3.uSkala.value = U.uSkala.value; }
      if (o.renderer && (kam as THREE.PerspectiveCamera).isPerspectiveCamera) { // skala punktów: wysokość widoku w pikselach / tan(fov/2)
        o.renderer.getDrawingBufferSize(_v); U.uSkala.value = _v.y / (2 * Math.tan(((kam as THREE.PerspectiveCamera).fov * Math.PI) / 360));
      }
    },
    ustawGestosc: (x) => { U.uGest.value = x; },
  };
}
