// Ruch stroju: materiał ma bezwładność (dół koszulki i nogawki zostają w tyle przy starcie, dolatują przy hamowaniu i chwilę się bujają), marszczy się przy skręcie
// i zgięciu, a uniesione ręce podciągają koszulkę. Ślady: trawa, błoto albo piasek tam, gdzie ciało naprawdę dotknęło murawy (wślizg, upadek, parada), pot z wysiłku.
// Tanio dla telefonu: trzy wektory na postać i kilka działań na wierzchołek, bez symulacji tkaniny. Wpięcie: łatki do pilkarzModel.ts i zasoby/tkaniny.ts.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { ustawStanStroju } from "../../../../src/ui/three/zasoby/tkaniny";

export interface UniformyStroju { a: { value: THREE.Vector4 }; n: { value: THREE.Vector4 }; r: { value: THREE.Vector4 } }
/** a — odchylenie materiału [m] (lewo, góra, przód) i skręt tułowia; n — nogawki: lewa (x, z), prawa (x, z) [m]; r — ręce w górze, zgięcie w pasie, faza i siła łopotu. */
export const nowyRuchStroju = (): UniformyStroju => ({ a: { value: new THREE.Vector4() }, n: { value: new THREE.Vector4() }, r: { value: new THREE.Vector4() } });

const WSPOLNE = "uniform vec4 uStrA; uniform vec4 uStrN; uniform vec4 uStrR;\n";
// pozycja spoczynkowa modelu 4K: koszulka 0,96–1,64 m, rękawy |x| 0,2–0,37, spodenki 0,67–1,05
const GORA = `{ float sD = smoothstep(1.32, 0.98, position.y) * step(0.955, position.y) * (1.0 - smoothstep(0.21, 0.28, abs(position.x))), sR = smoothstep(0.26, 0.36, abs(position.x)) * (1.0 - smoothstep(0.375, 0.42, abs(position.x))) * step(1.12, position.y);
  vec3 dS = uStrA.xyz * (sD * sD + 0.5 * sR); transformed += dS - objectNormal * min(0.0, dot(dS, objectNormal)) + vec3(0.0, uStrR.x * 0.05 * sD * sD, 0.0) + objectNormal * 0.004 * sD * sD; // materiał nie wchodzi w ciało, dół lekko odstaje
  transformed += objectNormal * (sin(position.y * 27.0 - uStrR.z * 11.0 + position.x * 8.0) * 0.6 + sin(position.x * 22.0 + uStrR.z * 8.0 + position.z * 15.0) * 0.4) * uStrR.w * 0.007 * (sD + 0.8 * sR); }`;
const DOL = `{ float sN = smoothstep(0.92, 0.69, position.y) * step(0.655, position.y); vec2 q = position.x > 0.0 ? uStrN.xy : uStrN.zw; vec3 dN = vec3(q.x, 0.0, q.y) * sN; transformed += dN - objectNormal * min(0.0, dot(dN, objectNormal)); }`;
const FALDY = `{ float fT = smoothstep(1.0, 1.12, position.y) * smoothstep(1.52, 1.36, position.y) * (1.0 - smoothstep(0.17, 0.23, abs(position.x))), sk = sign(uStrA.w + 1e-5), fP = exp(-pow((position.y - 1.09) / 0.075, 2.0));
  float f1 = cos((position.y * 0.75 + position.x * 0.66 * sk) * 58.0 + sin(position.x * 19.0 + position.z * 11.0) * 1.4), f2 = cos(position.y * 84.0 + sin(position.x * 15.0 + position.z * 10.0) * 1.3);
  objectNormal = normalize(objectNormal + vec3(0.66 * sk, 0.75, 0.0) * f1 * fT * abs(uStrA.w) * 0.55 + vec3(0.0, 1.0, 0.0) * f2 * fP * uStrR.y * 0.5); }`;
/** Dokłada ruch materiału do istniejącego materiału stroju (koszulka, spodenki albo scalony strój planu dalekiego). */
export function ruchStroju(m: THREE.Material | null | undefined, co: "koszulka" | "spodenki" | "lod", u: UniformyStroju) {
  if (!m || m.userData.ruchStroju) return; m.userData.ruchStroju = true; const przed = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { przed(sh, r); sh.uniforms.uStrA = u.a; sh.uniforms.uStrN = u.n; sh.uniforms.uStrR = u.r; sh.vertexShader = WSPOLNE + sh.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>\n${co !== "spodenki" ? GORA : ""}\n${co !== "koszulka" ? DOL : ""}`).replace("#include <skinnormal_vertex>", `#include <skinnormal_vertex>\n${co !== "spodenki" ? FALDY : ""}`); };
  m.customProgramCacheKey = () => `${klucz()}|ruch-${co}`;
}

interface Stan { t: number; x: number; z: number; vx: number; vz: number; sx: number; sz: number; dx: number; dz: number; lx: number; lz: number; px: number; pz: number; tw: number; fala: number }
const STAN = new WeakMap<THREE.Object3D, Stan>(), kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const wsp = (k: THREE.Object3D | undefined, o: number) => (k ? k.matrixWorld.elements[12 + o] : 0);
/** Raz na klatkę dla postaci w kadrze, przed policzeniem pozy (kości mają położenia z poprzedniej klatki). */
export function krokStroju(p: Postac) {
  const g = p.g, u = g.userData.ruchStroju as UniformyStroju | undefined, k = p.rig?.kosci; if (!u || !k) return; const t = performance.now() / 1000; let s = STAN.get(g); const nowy = () => ({ t, x: g.position.x, z: g.position.z, vx: 0, vz: 0, sx: 0, sz: 0, dx: 0, dz: 0, lx: 0, lz: 0, px: 0, pz: 0, tw: 0, fala: s?.fala ?? g.id % 7 });
  if (!s) { STAN.set(g, (s = nowy())); return; } const dt = t - s.t; if (dt < 0.004) return; if (dt > 0.25) { Object.assign(s, nowy()); return; }
  const vx = (g.position.x - s.x) / dt, vz = (g.position.z - s.z) / dt, v = Math.hypot(vx, vz); if (v > 13) { Object.assign(s, nowy()); u.a.value.set(0, 0, 0, 0); u.n.value.set(0, 0, 0, 0); return; } // przestawiony (cięcie obrazu)
  const kat = g.rotation.y, sn = Math.sin(kat), cs = Math.cos(kat), ax = kl((vx - s.vx) / dt, -14, 14), az = kl((vz - s.vz) / dt, -14, 14), przod = ax * sn + az * cs, bok = ax * cs - az * sn, vp = vx * sn + vz * cs, vb = vx * cs - vz * sn, mokro = 1 - 0.45 * ((p.rig?.stroj?.kosz.userData.tkanina as { mokro?: { value: number } } | undefined)?.mokro?.value ?? 0);
  const cx = kl(-bok * 0.0042 - vb * 0.0016, -0.04, 0.04) * mokro, cz = kl(-przod * 0.0042 - vp * 0.0019, -0.045, 0.045) * mokro, n = Math.ceil(dt / 0.02), h = dt / n; for (let i = 0; i < n; i++) { s.dx += ((cx - s.sx) * 150 - s.dx * 7.5) * h; s.dz += ((cz - s.sz) * 150 - s.dz * 7.5) * h; s.sx += s.dx * h; s.sz += s.dz * h; }
  s.t = t; s.x = g.position.x; s.z = g.position.z; const w = 1 - Math.exp(-dt * 12); s.vx += (vx - s.vx) * w; s.vz += (vz - s.vz) * w; s.fala += dt * (0.5 + v * 0.16);
  // tułów: linia barków względem linii bioder, ręce, pochylenie
  const bx = wsp(k.upperarm_l, 0) - wsp(k.upperarm_r, 0), bz = wsp(k.upperarm_l, 2) - wsp(k.upperarm_r, 2), ux = wsp(k.thigh_l, 0) - wsp(k.thigh_r, 0), uz = wsp(k.thigh_l, 2) - wsp(k.thigh_r, 2), tw = Math.atan2(ux * bz - uz * bx, ux * bx + uz * bz); s.tw += (kl(tw / 0.6, -1, 1) - s.tw) * w;
  const sk = g.scale.y || 1, reka = Math.max(wsp(k.hand_l, 1) - wsp(k.upperarm_l, 1), wsp(k.hand_r, 1) - wsp(k.upperarm_r, 1)) / (0.45 * sk), pochyl = Math.hypot(wsp(k.neck_01, 0) - wsp(k.pelvis, 0), wsp(k.neck_01, 2) - wsp(k.pelvis, 2)) / (0.4 * sk), kolano = (Math.max(wsp(k.calf_l, 1), wsp(k.calf_r, 1)) - wsp(k.pelvis, 1) + 0.42 * sk) / (0.36 * sk);
  u.a.value.set(kl(s.sx, -0.045, 0.045), 0.004 * Math.sin(s.fala * 9) * kl(v / 5, 0, 1), kl(s.sz, -0.05, 0.05), s.tw); u.r.value.set(kl(reka, 0, 1), kl(Math.max(pochyl - 0.15, kolano) * 0.9, 0, 1), s.fala, kl(0.12 + v / 7, 0, 1) * mokro);
  // nogawki: brzeg goni kolano z opóźnieniem
  const nogi = (kn: THREE.Object3D | undefined, ud: THREE.Object3D | undefined): [number, number] => { const x = wsp(kn, 0) - wsp(ud, 0), z = wsp(kn, 2) - wsp(ud, 2); return [x * cs - z * sn, x * sn + z * cs]; }, L = nogi(k.calf_l, k.thigh_l), P = nogi(k.calf_r, k.thigh_r), q = 1 - Math.exp(-dt * 13); s.lx += (L[0] - s.lx) * q; s.lz += (L[1] - s.lz) * q; s.px += (P[0] - s.px) * q; s.pz += (P[1] - s.pz) * q; const o = 0.3 * mokro, m = 0.035;
  u.n.value.set(kl((s.lx - L[0]) * o, -m, m), kl((s.lz - L[1]) * o, -m, m), kl((s.px - P[0]) * o, -m, m), kl((s.pz - P[1]) * o, -m, m));
}

/** Ślad na stroju w układzie postaci spoczynkowej: x > 0 — lewa strona ciała; w — siła 0..1. */
export interface Slad { x: number; y: number; z: number; w: number }
/** Stan stroju jednej osoby z silnika: pot z wysiłku, brud ogólny i ślady po kontakcie z podłożem. */
export interface StrojOsoby { pot: number; brud: number; slady: readonly Slad[]; rodzaj: "trawa" | "bloto" | "piasek" }
const RODZAJ = { trawa: 0, bloto: 1, piasek: 2 } as const;
/** Uniformy śladów dla materiału tkaniny (tworzy je łatka w tkaniny.ts). */
export const nowySlady = () => ({ value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)), rodzaj: { value: 0 } });
export function ustawStroj(p: Postac, s: StrojOsoby) {
  const st = p.rig?.stroj; if (!st) return; for (const m of [st.kosz, st.spod, st.getry]) { if (!m) continue; const t = m.userData.tkanina as { slady?: ReturnType<typeof nowySlady> } | undefined; if (!t) continue; ustawStanStroju(m, { pot: s.pot, brud: s.brud }); if (t.slady) { t.slady.value.forEach((v, i) => { const q = s.slady[i]; if (q) v.set(q.x, q.y, q.z, q.w); else v.set(0, -9, 0, 0); }); t.slady.rodzaj.value = RODZAJ[s.rodzaj]; } }
}
/** GLSL: ślady (wołane w bloku zabrudzeń tkaniny; `bm` — tekstura smug, `vTkPoz` — miejsce na modelu). */
export const GLSL_SLADY = `{ float sl = 0.0; for (int i = 0; i < 6; i++) { vec3 qs = (vTkPoz - uTkSlady[i].xyz) * vec3(1.0, 0.72, 1.0); sl = max(sl, uTkSlady[i].w * smoothstep(1.0, 0.15, dot(qs, qs) * 34.0)); }
  if (sl > 0.01) { float sm = sl * smoothstep(0.18, 0.62, bm.r * 0.75 + sl * 0.42), bl = sl * smoothstep(0.1, 0.5, bm.g * 0.7 + sl * 0.4);
    if (uTkRodz < 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.34, 0.44, 0.17) + vec3(0.025, 0.036, 0.008), sm * 0.85);
    else if (uTkRodz < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.22, 0.17, 0.12) + vec3(0.075, 0.052, 0.03) * (0.7 + 0.6 * bm.b), bl * 0.92);
    else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.5, 0.34) * (0.75 + 0.4 * bm.b), bl * 0.7); } }`;
