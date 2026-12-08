// PORY ROKU W 3D — warstwa studia pogody i światła (mechanizm pogody: engine/pogoda → sezonSceny):
//  • jesień: spadające liście (1 wywołanie, punkty z kształtem liścia w shaderze, dryf z wiatrem z planu, wirowanie)
//    i liście leżące przy liniach / za bramkami (1 wywołanie, instancje);
//  • zima: szron albo śnieg na trybunach, dachach, barierkach i terenie — „biel na powierzchniach zwróconych ku górze”
//    (doklejka do shaderów materiałów stadionu: bez nowych siatek i wywołań), kibice w czapkach zimowych w barwach klubu
//    (doklejka do shadera sylwetek z atlasu: część kibiców, wg temperatury — ten sam kibic zawsze w tej samej czapce);
//  • lato/burza: grad (1 wywołanie, szybkie białe kulki, tylko w burzy z gradem z generatora).
// Limity cząsteczek z profilu jakości (telefon / lekki mniej). Wszystko deterministyczne z DNA dnia meczu.
// Para z ust jest w tv/paraZUst.ts, pomarańczowa piłka zimowa w Mecz3D (pilki.ts) — tu ich nie dublujemy.
import * as THREE from "three";
import { DL, SZ } from "../trybuny3d";
import { losDnia, type PlanPogodySwiatla } from "./plan";

export interface Sezon3D { grupa: THREE.Group; aktualizuj: (czas: number, kam: THREE.Camera) => void; ustawGestosc: (x: number) => void; wlacz: (b: boolean) => void }

/** Wspólne uniformy doklejek (materiały stadionu bywają współdzielone między scenami — wartość ustawia ostatnia scena). */
const U_SZRON = { value: 0 }, U_SNIEG = { value: 0 }, U_CZAPKI = { value: 0 }, U_CZAPKA_Y = { value: 0.8 };

const LIMIT = { komputer: { liscie: 1600, naZiemi: 420, grad: 900 }, telefon: { liscie: 650, naZiemi: 180, grad: 420 }, lekki: { liscie: 240, naZiemi: 80, grad: 200 } } as const;
const KOLORY_LISCI = [0xc8641e, 0xe0a030, 0xa83a1c, 0x8a5a24, 0xd4b24a, 0x9c6b2e, 0xb8471f];

// ——————— doklejki do shaderów materiałów stadionu (szron / śnieg na powierzchniach poziomych) ———————
function doklejSzron(m: THREE.Material): void {
  const ud = m.userData as Record<string, unknown>;
  if (ud.sezonSzron) return;
  if (!(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshPhongMaterial)) return;
  if (m.transparent || ud.murawa) return;
  ud.sezonSzron = true;
  const prev = m.onBeforeCompile, prevKlucz = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r);
    sh.uniforms.uSezSzron = U_SZRON; sh.uniforms.uSezSnieg = U_SNIEG;
    if (!sh.fragmentShader.includes("#include <emissivemap_fragment>")) return;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSezSzron; uniform float uSezSnieg;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ // pora roku: szron (rano, mróz) i śnieg na powierzchniach zwróconych ku niebu
  vec3 nW = inverseTransformDirection(normal, viewMatrix);
  float gora = smoothstep(0.45, 0.85, nW.y);
  float ziarnko = fract(sin(dot(floor(gl_FragCoord.xy * 0.5), vec2(12.9898, 78.233))) * 43758.5453);
  float sz = uSezSzron * gora * (0.55 + 0.25 * ziarnko);
  float sn = uSezSnieg * smoothstep(0.3, 0.75, nW.y) * (0.82 + 0.18 * ziarnko);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), clamp(sz, 0.0, 0.7));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.96, 0.99), clamp(sn, 0.0, 0.95));
}`);
  };
  m.customProgramCacheKey = function () { return prevKlucz.call(this) + "|sezonSzron"; };
  m.needsUpdate = true;
}

/** Czapki kibiców: doklejka do shadera sylwetek z atlasu (stadion3d: materialKibica) — górna część głowy w barwie czapki. */
function doklejCzapki(m: THREE.Material): void {
  const ud = m.userData as Record<string, unknown>;
  if (ud.sezonCzapki) return;
  ud.sezonCzapki = true;
  const prev = m.onBeforeCompile, prevKlucz = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r);
    sh.uniforms.uSezCzapki = U_CZAPKI; sh.uniforms.uSezCzapkaY = U_CZAPKA_Y;
    const w = /fract\(vMapUv\.y \* (\d+)\.0\)/.exec(sh.fragmentShader)?.[1];
    const kotw = "diffuseColor.rgb *= mix(0.82 + vInd * 0.36, 1.0, mk);";
    if (!w || !sh.fragmentShader.includes(kotw)) return; // inny shader kibiców — bez czapek (bezpiecznie)
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSezCzapki; uniform float uSezCzapkaY;")
      .replace(kotw, `${kotw}
#ifdef USE_INSTANCING_COLOR
{ // czapka zimowa: część kibiców (ten sam zawsze — z vInd), barwy klubu albo ciemna, czasem pasek
  float yT = fract(vMapUv.y * ${w}.0), hc = fract(vInd * 7.31 + 0.13);
  if (hc < uSezCzapki && yT > uSezCzapkaY + (fract(vInd * 2.9) - 0.5) * 0.03) {
    // z daleka czapka musi odcinać się od kurtki: jasne (białe, kremowe), rozjaśnione barwy klubu albo ciemne
    float wyb = fract(vInd * 3.7);
    vec3 kc = wyb < 0.34 ? vec3(0.9, 0.88, 0.84) : wyb < 0.7 ? min(vColor * 1.35 + 0.12, vec3(1.0)) : vec3(0.07, 0.08, 0.11);
    float pas = step(0.6, fract(vInd * 5.1)) * step(0.5, fract((yT - uSezCzapkaY) * 12.0));
    float pompon = step(0.965, yT) * step(0.4, fract(vInd * 9.3));
    diffuseColor.rgb = mix(kc, wyb < 0.34 ? vColor : vec3(0.95), max(pas * 0.75, pompon));
  }
}
#endif`);
  };
  m.customProgramCacheKey = function () { return prevKlucz.call(this) + "|sezonCzapki"; };
  m.needsUpdate = true;
}

/** Kibice 3D z bliska (zasoby/kibic3d.ts): mają własne czapki u ~27% — zimą udział rośnie wg temperatury (ten sam kibic). */
function doklejCzapki3D(m: THREE.Material): void {
  const ud = m.userData as Record<string, unknown>;
  if (ud.sezonCzapki3d) return;
  ud.sezonCzapki3d = true;
  const prev = m.onBeforeCompile, prevKlucz = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r);
    const kotw = "bool czapka = d3 < 0.27;";
    if (!sh.fragmentShader.includes(kotw)) return;
    sh.uniforms.uSezCzapki = U_CZAPKI;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSezCzapki;").replace(kotw, "bool czapka = d3 < max(0.27, uSezCzapki); // zimą więcej czapek (mechanizm pogody)");
  };
  m.customProgramCacheKey = function () { return prevKlucz.call(this) + "|sezonCzapki3d"; };
  m.needsUpdate = true;
}

/** Doklejki do materiałów w grupie (stadion / scena). Kibice z atlasu: geometria z atrybutem aKafel. */
export function doklejSezon(korzen: THREE.Object3D, p: PlanPogodySwiatla): void {
  const s = p.sezon; if (!s) return;
  U_SZRON.value = s.szronTrybun; U_SNIEG.value = s.sniegTrybun; U_CZAPKI.value = s.czapki;
  if (s.szronTrybun <= 0 && s.sniegTrybun <= 0 && s.czapki <= 0) return; // nic do doklejenia (lato) — bez rekompilacji shaderów
  korzen.traverse((o) => {
    const mesh = o as THREE.Mesh; const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!m || Array.isArray(m) || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) return;
    const kibic = !!(mesh.geometry as THREE.BufferGeometry | undefined)?.getAttribute?.("aKafel");
    if (kibic) { if (s.czapki > 0) doklejCzapki(m); return; }
    if ((mesh.geometry as THREE.BufferGeometry | undefined)?.getAttribute?.("aCz")) { if (s.czapki > 0) doklejCzapki3D(m); return; }
    // krzesełka bywają instancjami — też bieleją (puste sektory pod śniegiem); własne siatki studia pomijamy
    if ((s.szronTrybun > 0 || s.sniegTrybun > 0) && !/Studia$/.test(o.name)) doklejSzron(m);
  });
}

// ——————— cząsteczki: liście i grad ———————
function liscieSpadajace(p: PlanPogodySwiatla, n: number, U: Record<string, THREE.IUniform>): THREE.Points {
  const L = (k: number) => losDnia(p.dna ^ 0x1eaf, k);
  const poz = new Float32Array(n * 3), kol = new Float32Array(n * 3), los = new Float32Array(n);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    poz.set([L(i * 5), L(i * 5 + 1), L(i * 5 + 2)], i * 3);
    c.setHex(KOLORY_LISCI[Math.floor(L(i * 5 + 3) * KOLORY_LISCI.length)]).multiplyScalar(0.8 + L(i * 5 + 4) * 0.35);
    kol.set([c.r, c.g, c.b], i * 3); los[i] = L(i * 7 + 99);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(poz, 3)); g.setAttribute("aKol", new THREE.BufferAttribute(kol, 3)); g.setAttribute("aLos", new THREE.BufferAttribute(los, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: true,
    vertexShader: /* glsl */ `
#include <fog_pars_vertex>
uniform vec3 uSrodek, uRozmiar, uWiatr; uniform float uCzas, uGest, uSkala;
attribute vec3 aKol; attribute float aLos; varying vec3 vKol; varying float vRot, vA;
void main() {
  vec3 mn = uSrodek - uRozmiar * 0.5;
  float t = uCzas * (0.7 + aLos * 0.6);
  vec3 ruch = vec3(uWiatr.x * t + sin(t * 1.3 + aLos * 30.0) * 1.2, -t * (0.9 + aLos * 0.5), uWiatr.z * t + cos(t * 1.1 + aLos * 17.0) * 1.2);
  vec3 p = mn + mod(position * uRozmiar + ruch - mn, uRozmiar);
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float d = -mvPosition.z;
  gl_PointSize = clamp(uSkala * (0.16 + aLos * 0.08) / max(1.0, d), 1.5, 22.0);
  vKol = aKol; vRot = uCzas * (2.0 + aLos * 4.0) + aLos * 6.28;
  vec3 q = abs((p - uSrodek) / (uRozmiar * 0.5));
  vA = (1.0 - smoothstep(0.8, 1.0, max(q.x, max(q.y, q.z)))) * step(aLos, uGest) * smoothstep(0.6, 3.0, d);
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
#include <common>
#include <fog_pars_fragment>
varying vec3 vKol; varying float vRot, vA;
void main() {
  if (vA < 0.01) discard;
  vec2 c = gl_PointCoord - 0.5;
  float cs = cos(vRot), sn = sin(vRot);
  c = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  c.y *= 1.0 + 0.6 * abs(sin(vRot * 0.7)); // przewracanie się liścia (skrót perspektywiczny)
  float r = length(c * vec2(1.0, 1.7));
  float ksz = 1.0 - smoothstep(0.36, 0.42, r + 0.06 * abs(sin(atan(c.y, c.x) * 3.0)));
  if (ksz < 0.05) discard;
  float zylka = 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.025, abs(c.x)));
  gl_FragColor = vec4(vKol * zylka, ksz * vA);
  #include <fog_fragment>
}`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = "liscieStudia"; pts.renderOrder = 2;
  return pts;
}

/** Tekstura „kobierca” liści (canvas, deterministyczna): kilkadziesiąt liści w barwach jesieni na przezroczystym tle. */
let _texLisci: THREE.CanvasTexture | null = null;
function teksturaLisci(): THREE.Texture | null {
  if (_texLisci) return _texLisci;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); if (!g) return null;
  let z = 0x1eaf5; const r = () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; };
  for (let i = 0; i < 70; i++) {
    const x = 10 + r() * 108, y = 10 + r() * 108, d = Math.hypot(x - 64, y - 64);
    if (d > 58 && r() < 0.7) continue; // gęściej w środku płatu, rzadziej na brzegach
    const k = new THREE.Color(KOLORY_LISCI[Math.floor(r() * KOLORY_LISCI.length)]).multiplyScalar(0.8 + r() * 0.4);
    g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
    g.fillStyle = `rgb(${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)})`;
    g.beginPath(); g.ellipse(0, 0, 5 + r() * 4, 3 + r() * 2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(60,30,10,0.45)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke();
    g.restore();
  }
  _texLisci = new THREE.CanvasTexture(c); _texLisci.colorSpace = THREE.SRGBColorSpace; return _texLisci;
}

function liscieNaZiemi(p: PlanPogodySwiatla, n: number): THREE.InstancedMesh {
  const L = (k: number) => losDnia(p.dna ^ 0x5eed, k);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mokre = p.murawa.mokro > 0.3;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: teksturaLisci(), alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0x2a1406 }); // lekka poświata: liście jaśnieją na tle ciemnej murawy
  const im = new THREE.InstancedMesh(geo, mat, n); im.name = "liscieNaZiemiStudia"; im.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const r = (k: number) => L(i * 9 + k);
    // najwięcej przy liniach bocznych (zwiewane pod bandy), za bramkami i w narożnikach; trochę na murawie przy linii
    const strefa = r(0);
    if (strefa < 0.62) { const sz = r(1) < 0.5 ? -1 : 1; v.set((r(2) - 0.5) * (DL + 6), 0.015 + r(3) * 0.01, sz * (SZ / 2 + 0.3 + Math.pow(r(4), 1.6) * 4.5)); }
    else if (strefa < 0.94) { const sd = r(1) < 0.5 ? -1 : 1; v.set(sd * (DL / 2 + 0.4 + Math.pow(r(4), 1.6) * 4), 0.015 + r(3) * 0.01, (r(2) - 0.5) * (SZ + 6)); }
    else { v.set((r(2) - 0.5) * DL * 0.95, 0.012, (r(1) < 0.5 ? -1 : 1) * (SZ / 2 - Math.pow(r(4), 2) * 6)); }
    e.set((r(5) - 0.5) * 0.5, r(6) * Math.PI * 2, (r(7) - 0.5) * 0.5); q.setFromEuler(e);
    const sk = 0.8 + r(8) * 1.6; s.set(sk, 1, sk * (0.7 + r(1) * 0.6)); // płaty liści 0,8–2,4 m
    im.setMatrixAt(i, m.compose(v, q, s));
    c.setRGB(1, 1, 1).multiplyScalar((mokre ? 0.85 : 1.15) + r(2) * 0.25); // mokre liście ciemniejsze
    im.setColorAt(i, c);
  }
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  return im;
}

function gradCzastki(p: PlanPogodySwiatla, n: number, U: Record<string, THREE.IUniform>): THREE.Points {
  const L = (k: number) => losDnia(p.dna ^ 0x9a4d, k);
  const poz = new Float32Array(n * 3), los = new Float32Array(n);
  for (let i = 0; i < n; i++) { poz.set([L(i * 3), L(i * 3 + 1), L(i * 3 + 2)], i * 3); los[i] = L(i + 5000); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(poz, 3)); g.setAttribute("aLos", new THREE.BufferAttribute(los, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
uniform vec3 uSrodek, uRozmiar, uWiatr; uniform float uCzas, uGest, uSkala; attribute float aLos; varying float vA;
void main() {
  vec3 mn = uSrodek - uRozmiar * 0.5;
  vec3 ruch = vec3(uWiatr.x * 0.6, -16.0 - aLos * 6.0, uWiatr.z * 0.6) * uCzas;
  vec3 p = mn + mod(position * uRozmiar + ruch - mn, uRozmiar);
  // odbicie od murawy: tuż nad ziemią kulka podskakuje
  float nad = p.y - mn.y; if (nad < 0.6) p.y = mn.y + abs(sin(nad * 6.0)) * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSkala * 0.03 / max(1.0, -mv.z), 1.2, 6.0);
  vec3 q = abs((p - uSrodek) / (uRozmiar * 0.5));
  vA = (1.0 - smoothstep(0.8, 1.0, max(q.x, max(q.y, q.z)))) * step(aLos, uGest);
}`,
    fragmentShader: /* glsl */ `
varying float vA;
void main() { vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5 || vA < 0.01) discard; gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * (1.0 - r * 0.6), vA * 0.9); }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = "gradStudia";
  return pts;
}

/** Pory roku w scenie: liście, grad, doklejki szronu/śniegu i czapek. `korzen` = stadion (mecz) albo cała scena (menu). */
export function zbudujSezon(scena: THREE.Scene, p: PlanPogodySwiatla, korzen: THREE.Object3D, o: { renderer?: THREE.WebGLRenderer; menu?: boolean } = {}): Sezon3D | null {
  const s = p.sezon; if (!s) return null;
  doklejSezon(korzen, p);
  const lim = LIMIT[p.profil.nazwa];
  const grupa = new THREE.Group(); grupa.name = "sezonStudia";
  const pr = o.renderer ? o.renderer.getPixelRatio() : 1, wys = o.renderer ? o.renderer.domElement.height / pr : 800;
  const kier = p.wiatr.kier, sila = Math.min(6, p.wiatr.kmh / 7);
  const U: Record<string, THREE.IUniform> = {
    uSrodek: { value: new THREE.Vector3() }, uRozmiar: { value: new THREE.Vector3(56, 22, 56) }, uWiatr: { value: new THREE.Vector3(kier[0] * sila, 0, kier[1] * sila) },
    uCzas: { value: 0 }, uGest: { value: 1 }, uSkala: { value: wys * pr * 1.2 },
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  };
  const liscieN = Math.round(lim.liscie * s.liscie * (o.menu ? 0.6 : 1));
  if (liscieN >= 20) grupa.add(liscieSpadajace(p, liscieN, U));
  const ziemiaN = Math.round(lim.naZiemi * s.liscieNaZiemi);
  if (ziemiaN >= 12 && !o.menu) grupa.add(liscieNaZiemi(p, ziemiaN));
  const Ug: Record<string, THREE.IUniform> = { ...U, uRozmiar: { value: new THREE.Vector3(60, 30, 60) } };
  if (s.grad) grupa.add(gradCzastki(p, lim.grad, Ug));
  if (!grupa.children.length) return { grupa, aktualizuj: () => {}, ustawGestosc: () => {}, wlacz: () => {} };
  scena.add(grupa);
  // mgła sceny do liści (fog: true w ShaderMaterial wymaga uniformów mgły z three)
  const mgla = scena.fog as THREE.Fog | null;
  const cel = new THREE.Vector3();
  return {
    grupa,
    aktualizuj: (czas, kam) => {
      U.uCzas.value = czas; Ug.uCzas.value = czas;
      // prostopadłościan cząsteczek przed kamerą (gęstość stała w każdym ujęciu)
      kam.getWorldDirection(cel); (U.uSrodek.value as THREE.Vector3).copy(kam.position).addScaledVector(cel, 22); (Ug.uSrodek.value as THREE.Vector3).copy(U.uSrodek.value as THREE.Vector3);
      (U.uSrodek.value as THREE.Vector3).y = Math.max(10, (U.uSrodek.value as THREE.Vector3).y);
      (Ug.uSrodek.value as THREE.Vector3).y = Math.max(12, (Ug.uSrodek.value as THREE.Vector3).y);
      if (mgla && U.fogColor) { (U.fogColor.value as THREE.Color).copy(mgla.color); U.fogNear.value = mgla.near; U.fogFar.value = mgla.far; }
    },
    ustawGestosc: (x) => { U.uGest.value = x; Ug.uGest.value = x; },
    wlacz: (b) => { grupa.visible = b; U_SZRON.value = b ? s.szronTrybun : 0; U_SNIEG.value = b ? s.sniegTrybun : 0; U_CZAPKI.value = b ? s.czapki : 0; },
  };
}
