// Źdźbła trawy 3D w zbliżeniach (grafika 4K, etap 2): przy niskiej, bliskiej kamerze z murawy wyrastają prawdziwe kępki trawy — pierścienie
// siatek o coraz rzadszym kroku (każdy 2× większy od poprzedniego), ułożone przed kamerą wzdłuż jej kierunku. Kępka = 3 liście po 3 trójkąty.
// Położenie, wzrost i odcień kępki wynikają z komórki boiska (nie z numeru instancji), więc trawa stoi w miejscu, gdy kamera jedzie.
// Barwa, pasy koszenia, zużycie, ślady meczu, linie, szron, śnieg i deszcz z uniformów murawy (zasoby/murawa4k.ts); światło i cienie ze
// sceny (MeshStandardMaterial: cień zawodnika i trybuny leży też na źdźbłach). Wysoko lub daleko od murawy: niewidoczne (0 wywołań).
import * as THREE from "three";
import { GLSL_POL_LINII, glslLinii } from "./liniiBoiska";
import { GLSL_CIEN_STOP, GLSL_STOPY_ZDZBLO, uStopy } from "./tv/cienStop";
import { GLSL_NACISK, uZywa } from "./zywaNawierzchnia/glslNacisk";

export interface Zdzbla4k { obiekt: THREE.Object3D; klatka: (czas: number, kam: THREE.Camera, cel: THREE.Vector3) => void; /** gęstość 0..1 (szczebel jakości) */ ustawGestosc: (g: number) => void }

/** Siatki: krok najdrobniejszej [m], liczba pierścieni. */
const KROK = 0.021, PIERSCIENIE = 4;

export function zbudujZdzbla4k(murawa: THREE.Material, o: { naBok?: number; wymiary?: [number, number] } = {}): Zdzbla4k | null {
  const UM = murawa.userData.murawa as Record<string, THREE.IUniform> | undefined; if (!UM || (UM.uSztuczna?.value ?? 0) > 0.5) return null; // sztuczna: włókna krótkie i równe — tekstura wystarcza
  const N = o.naBok ?? 128, g = new THREE.InstancedBufferGeometry(), P: number[] = [], L: number[] = [], I: number[] = [];
  for (let l = 0; l < 3; l++) { const b = P.length / 3; for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.4, 0.5], [0.4, 0.5], [0, 1]]) { P.push(x, y, 0); L.push(l); } I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(P.length / 3).fill([0, 1, 0]).flat(), 3)); g.setAttribute("aLisc", new THREE.Float32BufferAttribute(L, 1)); g.setIndex(I);
  // komórki (i, j) i pierścień; kolejność wymieszana — mniejsza gęstość to po prostu mniej instancji. 2.2.0: każdy pierścień w 3 × 3 płatach (te same
  // kępki): płat poza kadrem, poza boiskiem albo w całości w dziurze po drobniejszym pierścieniu się nie rysuje
  const PLATY = 3, platy: { g: THREE.InstancedBufferGeometry; n: number; p: number; x0: number; x1: number; z0: number; z1: number }[] = []; let s0 = 12345;
  for (let p = 0; p < PIERSCIENIE; p++) for (let b = 0; b < PLATY; b++) for (let a = 0; a < PLATY; a++) {
    const gr = (k: number) => Math.round((N * k) / PLATY), i0 = gr(a), i1 = gr(a + 1), j0 = gr(b), j1 = gr(b + 1), n = (i1 - i0) * (j1 - j0), kom = new Float32Array(n * 3); { let k = 0; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { kom[k++] = i - N / 2; kom[k++] = j - N / 2; kom[k++] = p; } }
    for (let i = n - 1; i > 0; i--) { s0 = (Math.imul(s0, 1103515245) + 12345) & 0x7fffffff; const j = s0 % (i + 1); for (let c = 0; c < 3; c++) { const t = kom[i * 3 + c]; kom[i * 3 + c] = kom[j * 3 + c]; kom[j * 3 + c] = t; } }
    const gp = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) gp.setAttribute(k, g.attributes[k]); gp.setIndex(g.index); gp.setAttribute("aKom", new THREE.InstancedBufferAttribute(kom, 3)); gp.instanceCount = n;
    platy.push({ g: gp, n, p, x0: i0 - N / 2, x1: i1 - N / 2, z0: j0 - N / 2, z1: j1 - N / 2 }); }
  const [DLb, SZb] = o.wymiary ?? [105, 68], sr = { value: Array.from({ length: PIERSCIENIE }, () => new THREE.Vector2()) };
  const U = { uSr: sr, uPolN: { value: N / 2 }, uKrok: { value: KROK }, uCzas: { value: 0 }, uSila: { value: 0 }, uZas: { value: new THREE.Vector2(DLb / 2 + 2.6, SZb / 2 + 2.6) }, uGrunt: { value: 0.008 } /* płyta boiska leży 1 cm nad ziemią (stadion3d) */ };
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.78, metalness: 0 }); m.name = "zdzbla4k"; // to samo światło otoczenia co murawa pod spodem
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, uStopy, uZywa, { uKol: UM.uKol, uSzron: UM.uSzron, uSnieg: UM.uSnieg, uWys: UM.uWys, uPasy: UM.uPasy, uWzor: UM.uWzor, uPol: UM.uPol, uMapa: UM.uMapa, uZasieg: UM.uZasieg, uZuz: UM.uZuz, uLys: UM.uLys, uMokro: UM.uMokro, uSucho: UM.uSucho });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", /* glsl */ `#include <common>
attribute vec3 aKom; attribute float aLisc; uniform vec2 uSr[${PIERSCIENIE}]; uniform float uPolN, uKrok, uCzas, uSila, uWys, uPasy, uWzor, uZuz, uLys, uSnieg, uSucho, uGrunt; uniform vec2 uZas, uPol, uZasieg; uniform sampler2D uMapa; uniform vec2 uWiatrN;
varying float vY; varying vec3 vOdc; varying float vBiel; varying float vKont;${GLSL_CIEN_STOP}
${GLSL_STOPY_ZDZBLO}
${GLSL_NACISK}
float zHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sdRamka(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
${glslLinii()}`)
      .replace("#include <beginnormal_vertex>", "") // normalne liczone razem z położeniem (niżej)
      .replace("#include <defaultnormal_vertex>", /* glsl */ `
vec3 zPoz; vec3 zNor;
{ int pi = int(aKom.z + 0.5); float kr = uKrok * exp2(aKom.z); vec2 kom = floor(uSr[pi] / kr + 0.5) + aKom.xy; vec2 h2 = vec2(zHash(kom + aKom.z * 71.0), zHash(kom.yx + 19.7 + aKom.z * 37.0));
  vec2 baza = (kom + h2) * kr; float h3 = zHash(kom + aLisc * 7.31 + 3.3), h4 = zHash(kom.yx * 1.31 + aLisc * 11.7), h5 = zHash(kom * 0.77 + aLisc * 5.1 + 8.8);
  // brzeg pierścienia i dziura po drobniejszym: kępki rosną i maleją płynnie
  vec2 dz = abs(baza - uSr[pi]) / (uPolN * kr); float brz = max(dz.x, dz.y), skala = (1.0 - smoothstep(0.86, 0.98, brz)) * uSila;
  if (pi > 0) { vec2 dw = abs(baza - uSr[pi - 1]) / (uPolN * kr * 0.5); skala *= smoothstep(0.84, 0.95, max(dw.x, dw.y)); }
  skala *= step(abs(baza.x), uZas.x) * step(abs(baza.y), uZas.y);
  vec2 pm = vec2(baza.x, -baza.y), mu = pm / uZasieg * 0.5 + 0.5; vec4 zm = texture2D(uMapa, mu); vec4 nac = nacisk(baza), stz = stopyZdzblo(baza); float zuz = zm.r * uZuz * uLys * 1.25 + nac.z * 0.95 + (h5 - 0.5) * 0.3; skala *= 1.0 - smoothstep(0.3, 0.6, zuz) * 0.95; // wydeptane miejsca i łysiny
  float wys = (0.026 + clamp(uWys - 10.0, 0.0, 40.0) * 0.00045) * (0.6 + 0.8 * h3) * skala * mix(1.0, 0.4, uSnieg);
  // położenie liści za wałem kosiarki — ten sam kierunek co kafel darni w murawa4k
  float zn = uWzor < 0.5 ? 1.0 : (uWzor < 2.5 ? sign(sin(3.14159 * pm.x / (105.0 / max(2.0, uPasy))) + 1e-4) : 1.0); vec2 Lk = vec2(0.0, -zn);
  if (uWzor > 1.5 && uWzor < 2.5) { float z2 = sign(sin(3.14159 * pm.y / (68.0 / max(2.0, floor(uPasy * 0.6)))) + 1e-4); Lk = normalize(vec2(0.8 * z2, -zn)); }
  float fi = (h4 - 0.5) * 6.2832; vec2 kier = normalize(Lk * 0.95 + vec2(cos(fi), sin(fi))); float pod = 0.5 * sin(uCzas * 1.7 + baza.x * 0.6 + baza.y * 0.3) + 0.5 * sin(uCzas * 0.73 + dot(baza, uWiatrN) * 0.9); vec2 wiatr = uWiatrN * (0.09 + 0.13 * pod) + vec2(sin(uCzas * 2.9 + baza.y * 3.1), cos(uCzas * 2.3 + baza.x * 2.7)) * 0.018; // lekki podmuch i drganie
  vec2 ug = nac.xy + stz.xy; float ugl = length(ug), uw = min(1.0, max(ugl, stz.z)); if (ugl > 1e-3) kier = normalize(mix(kier, ug / ugl, min(1.0, uw * 1.3)));
  wys *= 1.0 - 0.52 * uw; float y = position.y, poch = mix(0.55 + 0.75 * h5, 1.5, uw), /* pod butem i piłką źdźbło kładzie się w stronę nacisku (koniec przesuwa się najwyżej o ok. 3 cm) */ sz = 0.0031 * exp2(aKom.z * 0.62) * (0.75 + 0.5 * h4) * step(0.001, skala); vec2 poz = kier * poch * y * y + wiatr * y;
  vec2 bok = vec2(-kier.y, kier.x); baza += (vec2(h4, h3) - 0.5) * kr * 1.4;
  zPoz = vec3(baza.x, uGrunt, baza.y) + vec3(bok.x, 0.0, bok.y) * position.x * sz + vec3(poz.x, 0.0, poz.y) * wys + vec3(0.0, y * wys * (1.0 - 0.22 * poch * y), 0.0);
  zNor = normalize(vec3(-kier.x, 0.0, -kier.y) * (0.22 + 0.24 * poch * y) + vec3(bok.x, 0.0, bok.y) * position.x * 0.4 + vec3(0.0, 1.0, 0.0)); // normalna bliżej pionu: liść przepuszcza światło, więc jasność jak darń pod spodem
  vBiel = uPol.x > 0.0 ? 1.0 - smoothstep(${GLSL_POL_LINII} - 0.008, ${GLSL_POL_LINII} + 0.008, sdLinie(vec2(baza.x, -baza.y))) : 0.0;
  float ton = 0.72 + 0.5 * h3 + 0.12 * (h2.x - 0.5); vOdc = vec3(ton) * mix(vec3(1.0), vec3(1.12, 1.02, 0.8), h5 * 0.7); vOdc = mix(vOdc, vec3(3.1, 1.25, 1.9), step(0.965 - uSucho * 0.25, h4) * 0.8); vY = y; vKont = mix(1.0, stz.w, 1.0 - 0.35 * y); }
vec3 transformedNormal = normalMatrix * zNor;`)
      .replace("#include <begin_vertex>", "vec3 transformed = zPoz; vec3 objectNormal = zNor;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uKol, uOdcienMur; uniform float uSzron, uSnieg, uMokro; varying float vY; varying vec3 vOdc; varying float vBiel; varying float vKont;")
      .replace("#include <map_fragment>", /* glsl */ `
vec3 kol = uKol * uOdcienMur * vOdc * (0.7 + 1.28 * vY); kol = mix(kol, vec3(0.84, 0.85, 0.83) * (0.55 + 0.5 * vY), vBiel); // u nasady cień darni; jasność z zapasem na okluzję z głębi (kompozytorTV widzi szczeliny między źdźbłami)
kol = mix(kol, vec3(0.62, 0.68, 0.7), clamp(uSzron, 0.0, 1.0) * (0.25 + 0.55 * vY)); kol = mix(kol, vec3(0.86, 0.88, 0.92), clamp(uSnieg, 0.0, 1.0) * 0.92); kol *= mix(1.0, 0.78, uMokro);
diffuseColor.rgb = kol * vKont;`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;") // ta sama strona świeci z obu stron (liść przepuszcza światło)
      // liść odbija i przepuszcza światło: jupiter nisko nad horyzontem oświetla źdźbło z obu stron mocniej niż płaską murawę; bez odblasku
      // zwierciadlanego (źdźbła zasłaniają się nawzajem, a przy normalnej odwróconej od kamery i światła wzór GGX dzieli przez zero)
      .replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment
        .replace("float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float dotNL = 0.52 + 0.66 * abs( dot( geometryNormal, directLight.direction ) );")
        .replace("reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );", ""))
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor *= 0.3 + 0.5 * uMokro; material.specularF90 = 0.05;");
  };
  m.customProgramCacheKey = () => "zdzbla4k-6";
  const siatka = new THREE.Group(); siatka.name = "zdzbla4k"; siatka.visible = false; siatka.userData.niescalaj = true;
  const siatki = platy.map((q) => { const x = new THREE.Mesh(q.g, m); x.name = "zdzbla4k"; x.frustumCulled = false; x.receiveShadow = true; x.castShadow = false; x.userData.niescalaj = true; siatka.add(x); return x; });
  const k = new THREE.Vector3(), fru = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3();
  const przytnij = (kam: THREE.Camera) => { kam.updateMatrixWorld(); pm.multiplyMatrices(kam.projectionMatrix, pm.copy(kam.matrixWorld).invert()); fru.setFromProjectionMatrix(pm); siatka.updateWorldMatrix(true, false);
    platy.forEach((q, i) => { const kr = KROK * 2 ** q.p, c = sr.value[q.p], cx = Math.floor(c.x / kr + 0.5), cz = Math.floor(c.y / kr + 0.5), zap = kr * 1.8 + 0.06; box.min.set((cx + q.x0) * kr - zap, -0.05, (cz + q.z0) * kr - zap); box.max.set((cx + q.x1) * kr + zap, 0.12, (cz + q.z1) * kr + zap);
      let wid = box.max.x > -U.uZas.value.x && box.min.x < U.uZas.value.x && box.max.z > -U.uZas.value.y && box.min.z < U.uZas.value.y;
      if (wid && q.p > 0) { const w = sr.value[q.p - 1], h = (N / 2) * kr * 0.5 * 0.84; if (box.min.x > w.x - h && box.max.x < w.x + h && box.min.z > w.y - h && box.max.z < w.y + h) wid = false; }
      siatki[i].visible = wid && fru.intersectsBox(box.applyMatrix4(siatka.matrixWorld).expandByScalar(0.25)); }); };
  return {
    obiekt: siatka, ustawGestosc: (x) => { for (const q of platy) q.g.instanceCount = Math.round(q.n * Math.max(0, Math.min(1, x))); },
    klatka: (czas, kam, cel) => {
      const h = kam.position.y, d = kam.position.distanceTo(cel), pk = kam as THREE.PerspectiveCamera, ob = Math.tan((pk.fov * Math.PI) / 360); // długi obiektyw zbliża: liczy się wielkość źdźbła na ekranie
      const sila = Math.min(1, Math.max(0, (1.25 - (Math.min(h * 0.8, d) * ob) / 1.15) * 3)); U.uSila.value = sila; siatka.visible = sila > 0.01; if (!siatka.visible) return; U.uCzas.value = czas;
      kam.getWorldDirection(k); const po = Math.hypot(k.x, k.z) || 1e-3, dx = k.x / po, dz = k.z / po, kat = Math.atan2(-k.y, po) + Math.atan(ob); // dolna krawędź kadru
      const od = kat > 0.02 ? Math.min(9, h / Math.tan(Math.min(1.5, kat))) : 9; for (let p = 0; p < PIERSCIENIE; p++) { const z = N * KROK * 2 ** p, a = od * 0.92 + z * 0.4; sr.value[p].set(kam.position.x + dx * a, kam.position.z + dz * a); }
      przytnij(kam);
    },
  };
}
