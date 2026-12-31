// Miękkie tło w zbliżeniach na telefonie (jak z teleobiektywu): trybuny, bandy i dalsza murawa rysują się osobno w ćwiartce rozdzielczości i są rozmywane krążkiem, a to, co bliżej — ostro na wierzchu.
// Głębia ostrości z łańcucha obrazu gry (three/tv/kompozytorTV) potrzebuje tekstury głębi z wygładzaniem, na iPhonie ok. 60 MB, i dlatego jest tam wyłączona; tu wystarcza ok. 5 MB, a kadr jest tańszy, bo trybuna ma 16 razy mniej pikseli.
// Podział jest po odległości od kamery (płaszczyzna odcięcia), w luce między ludźmi — nikt nie jest w połowie ostry, w połowie rozmyty.
import * as THREE from "three";

const WIERZ = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
const KRAZEK = `precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec2 uR;
void main() { vec3 s = vec3(0.0); float w = 0.0, r = 0.5; for (int i = 0; i < 28; i++) { r += 1.0 / r; float a = float(i) * 2.39996323; vec3 c = texture2D(tMapa, vUv + vec2(cos(a), sin(a)) * (r / 7.6) * uR).rgb; if (any(isnan(c)) || any(isinf(c))) continue; c = clamp(c, 0.0, 14.0); float v = 1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722)) * 0.35; s += c * v; w += v; } gl_FragColor = vec4(s / max(w, 1e-3), 1.0); }`; // jaśniejsze punkty ważą więcej: jupitery i lampy robią się krążkami
const NA_SCENE = `varying vec2 vUv; uniform sampler2D tMapa; void main() { gl_FragColor = vec4(texture2D(tMapa, vUv).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
// Murawa przechodzi w rozmycie stopniowo: ostra część sięga o pas dalej niż podział, a zasłona z rozmytym obrazem (na głębokości podziału, więc nigdy na ludziach z przodu) gęstnieje z odległością trawy widzianej w danym pikselu.
const WIERZ_ZASLONY = `varying vec2 vUv; uniform float uZ; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, uZ, 1.0); }`;
const ZASLONA = `precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec4 uPas; uniform vec3 uGora; void main() { vec2 q = (vUv * 2.0 - 1.0) * uPas.zw; float y = dot(uGora, vec3(q, -1.0)), t = y < -1e-4 ? uPas.y / -y : 1e6, a = smoothstep(uPas.x, uPas.x * 1.5, t); if (a < 0.02) discard; gl_FragColor = vec4(texture2D(tMapa, vUv).rgb, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;

export class RozmyteTlo {
  private cele: THREE.WebGLRenderTarget[] = []; private ekran: THREE.Mesh | null = null; private krazek: THREE.Mesh | null = null; private zaslona: THREE.Mesh | null = null; private scK = new THREE.Scene(); private kamK = new THREE.Camera(); private zapas: { near: number; far: number; tlo: THREE.Scene["background"]; cienie: boolean } | null = null; private v = new THREE.Vector3();
  /** pomiar i próby */ readonly stan = { klatki: 0, podzial: 0 };
  constructor(private r: THREE.WebGLRenderer, private scena: THREE.Scene, private kam: THREE.PerspectiveCamera) {}
  private trojkat(m: THREE.Material) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; return q; }
  private przygotuj() {
    const b = this.r.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(2, Math.round(b.x / 4)), H = Math.max(2, Math.round(b.y / 4)); if (!this.cele.length) { this.cele = [0, 1].map((i) => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: !i, generateMipmaps: false }));
      this.krazek = this.trojkat(new THREE.ShaderMaterial({ vertexShader: WIERZ, fragmentShader: KRAZEK, uniforms: { tMapa: { value: this.cele[0].texture }, uR: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false })); this.scK.add(this.krazek);
      this.ekran = this.trojkat(new THREE.ShaderMaterial({ vertexShader: WIERZ, fragmentShader: NA_SCENE, uniforms: { tMapa: { value: this.cele[1].texture } }, depthTest: false, depthWrite: false })); this.ekran.renderOrder = -1e6; this.ekran.name = "rozmyteTlo";
      this.zaslona = this.trojkat(new THREE.ShaderMaterial({ vertexShader: WIERZ_ZASLONY, fragmentShader: ZASLONA, uniforms: { tMapa: { value: this.cele[1].texture }, uZ: { value: 0 }, /** odległość podziału, wysokość kamery, tangensy pół kadru */ uPas: { value: new THREE.Vector4() }, /** składowa pionowa osi kamery */ uGora: { value: new THREE.Vector3() } }, transparent: true, depthTest: true, depthWrite: true })); this.zaslona.renderOrder = -1e5; this.zaslona.name = "rozmyteTlo"; }
    for (const c of this.cele) if (c.width !== W || c.height !== H) c.setSize(W, H); ((this.krazek!.material as THREE.ShaderMaterial).uniforms.uR.value as THREE.Vector2).set(0.0105 * (H / W), 0.0105); // promień ok. 1% wysokości kadru
  }
  /** Gdzie przeciąć: za bohaterem, w największej luce między ludźmi. */
  private podzial(d: number, ludzie: Iterable<THREE.Object3D>): number {
    const e = this.kam.matrixWorld.elements, L: number[] = []; for (const o of ludzie) { if (!o.visible) continue; this.v.setFromMatrixPosition(o.matrixWorld); L.push(-((this.v.x - e[12]) * e[8] + (this.v.z - e[14]) * e[10]) / Math.max(0.2, Math.hypot(e[8], e[10]))); } let naj = 1e9, w = d + 2.5; for (let s = d + 1.3; s < d + 8; s += 0.25) { let q = (s - d) * 0.05; for (const x of L) { const b = Math.abs(x - s); if (b < 0.9) q += (0.9 - b) * 2; } if (q < naj) { naj = q; w = s; } } return w;
  }
  /** Przed rysowaniem kadru: rysuje i rozmywa dal, a w scenie zostawia tylko to, co bliżej. `d` — odległość bohatera od kamery. */
  przed(d: number, ludzie: Iterable<THREE.Object3D>): void {
    const { r, kam, scena } = this; if (this.zapas || !(d > 0.5)) return; this.przygotuj(); kam.updateMatrixWorld(); const S = Math.min(kam.far * 0.5, this.podzial(d, ludzie)), pop = r.getRenderTarget(), auto = r.autoClear; this.stan.klatki++; this.stan.podzial = S; this.zapas = { near: kam.near, far: kam.far, tlo: scena.background, cienie: r.shadowMap.autoUpdate };
    kam.near = S; kam.updateProjectionMatrix(); try { r.autoClear = true; r.setRenderTarget(this.cele[0]); r.render(scena, kam); /* cienie liczą się tu, dla całej sceny */ r.shadowMap.autoUpdate = false; r.setRenderTarget(this.cele[1]); r.render(this.scK, this.kamK); } finally { r.setRenderTarget(pop); r.autoClear = auto; }
    kam.near = this.zapas.near; const F = (kam.far = S * 1.5), N = kam.near; kam.updateProjectionMatrix(); scena.background = null; const u = (this.zaslona!.material as THREE.ShaderMaterial).uniforms, e = kam.matrixWorld.elements, ty = Math.tan((kam.fov * Math.PI) / 360) / kam.zoom; u.uZ.value = (F + N) / (F - N) - (2 * F * N) / ((F - N) * S); (u.uPas.value as THREE.Vector4).set(S, e[13], ty * kam.aspect, ty); (u.uGora.value as THREE.Vector3).set(e[1], e[5], e[9]); scena.add(this.ekran!, this.zaslona!);
  }
  po(): void { const z = this.zapas; if (!z) return; this.zapas = null; this.ekran!.removeFromParent(); this.zaslona!.removeFromParent(); this.scena.background = z.tlo; this.r.shadowMap.autoUpdate = z.cienie; this.kam.near = z.near; this.kam.far = z.far; this.kam.updateProjectionMatrix(); }
  zwolnij(): void { for (const c of this.cele) c.dispose(); this.cele = []; for (const m of [this.ekran, this.krazek, this.zaslona]) if (m) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.ekran = this.krazek = this.zaslona = null; }
}
