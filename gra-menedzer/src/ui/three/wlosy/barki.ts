// Długie włosy leżą na barkach i plecach tej osoby. Z ubrania w pozie (koszulka, kołnierz, kaptur) powstaje mapa „promień tkaniny wokół szyi w zależności od kierunku i wysokości”,
// a shader włosów wypycha pasma przed tę powierzchnię — przy skręcie i pochyleniu głowy włosy przesuwają się po barku, zamiast wchodzić w koszulkę.
// Mapa 36 × 26 (kierunek co 10°, wysokość co 1 cm), ok. 4 KB na osobę, liczona raz ze zbliżenia; w klatce — dwie macierze.
import * as THREE from "three";

const AZ = 36, H = 26, Y0 = 1.4, DY = 0.01, ZC = 0.03, R0 = 0.03, DR = 0.008; // układ spoczynkowy modelu [m]; ZC — oś szyi
/** Uniformy barków (wspólne dla pasm i ich cienia). */
export interface Barki { /** pion świata w układzie głowy minus pion głowy: o tyle na metr odchyla się zwisająca część włosów */ uGraw: { value: THREE.Vector3 }; uKark: { value: THREE.Matrix4 }; uKarkI: { value: THREE.Matrix4 }; uBarkT: { value: THREE.DataTexture | null }; uBark: { value: number } }
export const nowaBarki = (): Barki => ({ uGraw: { value: new THREE.Vector3() }, uKark: { value: new THREE.Matrix4() }, uKarkI: { value: new THREE.Matrix4() }, uBarkT: { value: null }, uBark: { value: 0 } });
/** Fryzury, które sięgają barków. */
export const DO_BARKOW = /^(dlugie|fale|krecone|bob|bobPodw|kucyk|warkocz|dredy)$/;
/** `naBarki(t, m)`: punkt włosów (układ siatki) przed tkaniną, `m` — odstęp [m]. Kibic zapisany w tłumie (instancje) ma włosy już ułożone — bez tego kroku. */
export const GLSL_BARKI = /* glsl */ `
uniform mat4 uKark, uKarkI; uniform sampler2D uBarkT; uniform float uBark; uniform vec3 uGraw;
// zwis: od ucha w dół włosy wiszą pionowo w świecie, także przy przechylonej i pochylonej głowie (g — giętkość: 0 przy nasadzie, 1 na końcu)
void zwis(inout vec3 t, float g) { t += uGraw * max(0.0, 0.03 - t.y) * smoothstep(0.05, 0.3, g); }
void naBarki(inout vec3 t, float m) {
#ifndef USE_INSTANCING
  if (uBark < 0.5) return; vec3 q = (uKark * vec4(t, 1.0)).xyz; q.z -= ${ZC.toFixed(3)}; float v = (q.y - ${Y0.toFixed(3)}) / ${(H * DY).toFixed(3)}; if (v > 1.0) return;
  float a = atan(q.x, q.z) * 0.15915494 + 0.5, r = length(q.xz), mm = m * smoothstep(1.0, 0.85, v), d = textureLod(uBarkT, vec2(a, clamp(v, 0.02, 0.98)), 0.0).r + mm - r; if (d <= 0.0) return;
  // dwie drogi na wierzch tkaniny: w bok od szyi i w górę. Na plecach i piersi krótsza jest pierwsza (pasmo leży i opada dalej), na szczycie barku druga (pasmo się na nim opiera)
  float g = max(0.0, textureLod(uBarkT, vec2(a, clamp((r - ${R0.toFixed(3)}) / ${(H * DR).toFixed(3)}, 0.02, 0.98)), 0.0).g + mm - q.y), w = d * d / (d * d + g * g + 1e-8);
  q.xz *= 1.0 + d * (1.0 - w) / max(r, 0.01); q.y += g * w; q.z += ${ZC.toFixed(3)}; t = (uKarkI * vec4(q, 1.0)).xyz;
#endif
}
`;
/** Kark: skóra poniżej potylicy rusza się z szyją, nie z głową (wagi siatki skóry: na linii włosów karku głowa 0,3, szyja 0,7). Włosy przypięte sztywno do głowy odstawały tam od skóry o ok. 1 cm,
 *  gdy głowa była pochylona — krótko mówiąc: ten sam rozkład wag w shaderze włosów. `uSzyja` — ruch szyi w układzie głowy (wlosyModelu.przyczepDoGlowy), `g` — giętkość (kitka i końce nie leżą na karku). */
export const GLSL_KARK = /* glsl */ `
uniform mat4 uSzyja;
void naKarku(inout vec3 t, float g) { vec2 q = position.xz + vec2(0.0, 0.072); float w = smoothstep(0.005, -0.105, position.y) * smoothstep(-0.15, -0.95, q.y / max(0.0001, length(q))) * (1.0 - min(1.0, g * 20.0)); if (w > 0.0) t = mix(t, (uSzyja * vec4(t, 1.0)).xyz, w); }
`;
const UBRANIE = new Set(["Koszulka", "KolnierzSzyi", "KolnierzOdziezy", "Odziez"]), _v = new THREE.Vector3(), _s = new THREE.Matrix4();

/** Mapa promienia ubrania w bieżącej pozie (`kl` — świat → układ spoczynkowy klatki piersiowej). */
function mapaBarkow(root: THREE.Object3D, kl: THREE.Matrix4): THREE.DataTexture | null {
  const T = new Float32Array(AZ * H).fill(0.06) /* szyja: włosy nie przechodzą przez nią przy odchyleniu głowy */; let ile = 0;
  root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod || !UBRANIE.has(m.userData.czesc as string) || m.name === "odziez-szalik") return; const P = m.geometry.getAttribute("position");
    for (let i = 0; i < P.count; i++) { if (P.getY(i) < 1.36 || Math.abs(P.getX(i)) > 0.26) continue; m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld).applyMatrix4(kl); const z = _v.z - ZC, w = Math.min(H - 1, Math.floor((_v.y - Y0) / DY)); if (w < 0) continue;
      const k = w * AZ + Math.min(AZ - 1, Math.floor((Math.atan2(_v.x, z) / (2 * Math.PI) + 0.5) * AZ)), r = Math.hypot(_v.x, z); if (r > T[k]) T[k] = r; ile++; } });
  if (ile < 200) return null;
  for (let w = H - 2; w >= 0; w--) for (let a = 0; a < AZ; a++) T[w * AZ + a] = Math.max(T[w * AZ + a], T[(w + 1) * AZ + a]); // pod daną wysokością tkanina sięga co najmniej tak daleko jak wyżej
  // wysokość wierzchu tkaniny w danej odległości od szyi (druga składowa): największa wysokość, na której tkanina sięga dalej
  const W = new Float32Array(AZ * H); for (let a = 0; a < AZ; a++) for (let k = 0; k < H; k++) { const r = R0 + (k + 0.5) * DR; let w = H - 1; while (w >= 0 && T[w * AZ + a] < r) w--; const g = w < 0 ? 0 : w < H - 1 ? (T[w * AZ + a] - r) / Math.max(1e-4, T[w * AZ + a] - T[(w + 1) * AZ + a]) : 1; W[k * AZ + a] = w < 0 ? Y0 - 0.05 : Y0 + (w + Math.min(1, g)) * DY + 0.5 * DY; }
  const D = new Uint16Array(AZ * H * 2), gl = (X: Float32Array, a: number, w: number) => { const s = (x: number) => X[w * AZ + ((x + AZ) % AZ)]; return Math.max(s(a), (s(a - 1) + 2 * s(a) + s(a + 1)) / 4); }; for (let w = 0; w < H; w++) for (let a = 0; a < AZ; a++) { D[(w * AZ + a) * 2] = THREE.DataUtils.toHalfFloat(gl(T, a, w)); D[(w * AZ + a) * 2 + 1] = THREE.DataUtils.toHalfFloat(gl(W, a, w)); }
  const t = new THREE.DataTexture(D, AZ, H, THREE.RGFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Układanie włosów osoby na barkach. `krok(blisko)` co klatkę przed rysowaniem; mapa powstaje ze zbliżenia i odświeża się, gdy poza się ustali. */
export function ukladajNaBarkach(wlosy: THREE.Mesh, root: THREE.Object3D): { krok(blisko: boolean): void; zwolnij(): void } | null {
  const u = (wlosy.material as THREE.Material).userData.barki as Barki | undefined; let sk: THREE.Skeleton | undefined; root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sk && m.isSkinnedMesh && m.userData.czesc === "Koszulka" && !m.userData.lod) sk = m.skeleton; });
  const i = sk ? sk.bones.findIndex((b) => b.name === "spine_03") : -1; if (!u || !sk || i < 0) return null; const kosc = sk.bones[i], inv = sk.boneInverses[i]; let n = 0;
  return { krok(blisko) {
    _s.multiplyMatrices(kosc.matrixWorld, inv).invert(); if (blisko && (n === 0 || n === 5 || n === 60)) { const t = mapaBarkow(root, _s); if (t) { u.uBarkT.value?.dispose(); u.uBarkT.value = t; u.uBark.value = 1; } } if (blisko) n++;
    if (u.uBark.value) { u.uKark.value.multiplyMatrices(_s, wlosy.matrixWorld); u.uKarkI.value.copy(u.uKark.value).invert(); }
  }, zwolnij() { u.uBarkT.value?.dispose(); u.uBarkT.value = null; u.uBark.value = 0; } };
}
