// Smugi światła jupiterów (pkt 18, sesja 7): rozproszenie światła reflektorów w zawieszonych kroplach — widoczne TYLKO nocą
// przy mgle albo deszczu (przy czystym powietrzu snopów nie widać; wzorzec Gra B N4: lekka poświata, bez „promieni z kreskówki”).
// Stożek od głowicy ku murawie (w stronę środka boiska), shader: grubość ośrodka wzdłuż linii widzenia ~ |n·v| (środek sylwetki
// stożka jaśniejszy niż brzegi), zanik wzdłuż osi (najjaśniej przy lampie), mieszanie addytywne, bez zapisu głębi. Jedna siatka
// na wszystkie stożki (1 wywołanie rysowania), liczba stożków ograniczona (dachy mają dziesiątki głowic — co n-ta).
import * as THREE from "three";

export interface SmugiJupiterow { obiekt: THREE.Mesh; ustawSile: (x: number) => void }

/** Siła smug 0..1 z warunków: noc i włączone jupitery; mgła (gęstość 0..1) albo deszcz (natężenie 0..1). */
export function silaSmug(noc: boolean, jupitery: boolean, mgla: number, deszcz: number): number {
  if (!noc || !jupitery) return 0;
  const x = Math.max(mgla * 1.1, deszcz * 0.6);
  return x < 0.35 ? 0 : Math.min(1, x) * 0.5; // lekkie zamglenie zwykłej nocy: bez snopów (wyglądały jak szare trójkąty na niebie); mgła i ulewa — ledwie widoczne
}

export function zbudujSmugiJupiterow(glowice: THREE.Vector3[], sila: number, o: { maks?: number; lekka?: boolean } = {}): SmugiJupiterow | null {
  if (sila <= 0.02 || !glowice.length) return null;
  const maks = o.maks ?? (o.lekka ? 8 : 20), krok = Math.max(1, Math.ceil(glowice.length / maks));
  const geos: THREE.BufferGeometry[] = [];
  const Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  for (let i = 0; i < glowice.length; i += krok) {
    const g0 = glowice[i];
    const cel = new THREE.Vector3(g0.x * 0.3, 0, g0.z * 0.3); // snop pada na boisko, w stronę środka
    const os = cel.clone().sub(g0), L = os.length(); if (L < 5) continue;
    const g = new THREE.CylinderGeometry(0.6, Math.max(6, L * 0.22), L, 18, 1, true);
    g.translate(0, -L / 2, 0); // wierzchołek stożka w głowicy (y = 0), podstawa przy murawie (y = −L)
    // atrybut „s”: 0 przy lampie, 1 przy murawie (zanik wzdłuż osi)
    const P = g.getAttribute("position"), s = new Float32Array(P.count); for (let k = 0; k < P.count; k++) s[k] = -P.getY(k) / L;
    g.setAttribute("aS", new THREE.BufferAttribute(s, 1));
    q.setFromUnitVectors(Y.clone().negate(), os.normalize()); g.applyQuaternion(q); g.translate(g0.x, g0.y, g0.z);
    geos.push(g.index ? g.toNonIndexed() : g);
  }
  if (!geos.length) return null;
  // scalenie bez dodatkowych zależności: pozycje, normalne, aS
  const n = geos.reduce((a, g) => a + g.getAttribute("position").count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), as = new Float32Array(n); let o2 = 0;
  for (const g of geos) { const c = g.getAttribute("position").count; pos.set(g.getAttribute("position").array as Float32Array, o2 * 3); nor.set(g.getAttribute("normal").array as Float32Array, o2 * 3); as.set(g.getAttribute("aS").array as Float32Array, o2); o2 += c; g.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("aS", new THREE.BufferAttribute(as, 1));
  const U = { uSila: { value: sila }, uKolor: { value: new THREE.Color(1.0, 0.95, 0.88) } }; // ~5800 K jak SpotLight jupiterów (stadion3d)
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */ `attribute float aS; varying float vS; varying float vNV;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 nV = normalize(normalMatrix * normal); vNV = abs(dot(nV, normalize(-mv.xyz))); vS = aS; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uSila; uniform vec3 uKolor; varying float vS; varying float vNV;
void main() { float wzdluz = pow(1.0 - vS, 1.6) * smoothstep(0.0, 0.04, vS); float a = wzdluz * pow(vNV, 1.8) * 0.036 * uSila; if (a < 0.0015) discard; gl_FragColor = vec4(uKolor * a, 1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.name = "smugiJupiterowStudia"; m.frustumCulled = false; m.renderOrder = 4;
  return { obiekt: m, ustawSile: (x) => { U.uSila.value = x; } };
}
