// Ruch stroju: materiał ma bezwładność — dół koszulki i nogawki zostają w tyle przy starcie, dolatują przy hamowaniu i chwilę się bujają, uniesione ręce
// podciągają koszulkę. Fałdy, pot i brud rysuje gra (strojFaldy4k, zasoby/tkaniny, ui/zabrudzenia3d) — tu tylko przesunięcie wierzchołków.
// Skręt tułowia: fałdy po skosie od biodra do wysuniętego barku, odwracają się z każdym krokiem; zgięcie: poprzeczne fałdy na brzuchu, tył podjeżdża; wyskok, lot i leżenie: tkanina
// ciąży w dół świata, nie w dół ciała; pęd powietrza dociska przód, mokra przylega. Te same fałdy liczy światło, więc ruch widać też na gładkiej koszulce i na słabym telefonie.
// Wzorzec kierunku, odstępu (4–5 cm) i tempa fałd: nagranie meczu 4K z domeny publicznej oglądane klatka po klatce (dvidshub.net/video/962113); wielkości w metrach — MODEL.
// Tanio dla telefonu: pięć wektorów na postać i kilka działań na wierzchołek, bez symulacji tkaniny. Wpięcie: łatki do pilkarzModel.ts i zasoby/tkaniny.ts.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

export interface UniformyStroju { a: { value: THREE.Vector4 }; n: { value: THREE.Vector4 }; r: { value: THREE.Vector4 }; c: { value: THREE.Vector4 }; w: { value: THREE.Vector4 }; p: { value: number } }
/** a — odchylenie materiału [m] (lewo, góra, przód) i skręt tułowia; n — nogawki: lewa (x, z), prawa (x, z) [m]; r — ręce w górze (wyższa), zgięcie w pasie, faza i siła łopotu;
 *  c — zwis w dół świata i podlot w pionie [m], opóźnienie obrotu dołu koszulki [m po obwodzie]; w — pęd powietrza w układzie ciała (x, z) 0–1, mokro 0–1, ręka lewa − prawa; p — koszulka włożona w spodenki (1) albo wypuszczona (0). */
export const nowyRuchStroju = (): UniformyStroju => ({ a: { value: new THREE.Vector4(0, 0, 0, 0) }, n: { value: new THREE.Vector4(0, 0, 0, 0) }, r: { value: new THREE.Vector4(0, 0, 0, 0) }, c: { value: new THREE.Vector4(0, 0, 0, 0) }, w: { value: new THREE.Vector4(0, 0, 0, 0) }, p: { value: 0 } }); // zera wprost: domyślny Vector4 ma w = 1, a to przesuwało nogawkę o metr, zanim ruszył pierwszy krok

const WSPOLNE = "uniform vec4 uStrA; uniform vec4 uStrN; uniform vec4 uStrR; uniform vec4 uStrC; uniform vec4 uStrW; uniform float uStrP; varying vec3 vStr;\n";
// pozycja spoczynkowa modelu 4K: koszulka 0,96–1,64 m, rękawy |x| 0,2–0,37, spodenki 0,67–1,05; lewa strona ciała to x > 0
/** Wysokość fałd z ruchu [m] w punkcie tkaniny. Liczby przy kącie są całkowite, więc fałda zamyka się na plecach bez szwu. */
export const FALDY_RUCHU = `float strH(vec3 p) {
  float ax = abs(p.x), tul = 1.0 - smoothstep(0.205, 0.235, ax), k = atan(p.x, p.z - 0.035), s = uStrA.w, suche = 1.0 - 0.5 * uStrW.z;
  float sD = smoothstep(1.32, 0.98, p.y) * step(0.955, p.y) * (1.0 - smoothstep(0.21, 0.28, ax)), sR = smoothstep(0.26, 0.36, ax) * (1.0 - smoothstep(0.375, 0.42, ax)) * step(1.12, p.y);
  float h = (sin(p.y * 27.0 - uStrR.z * 11.0 + p.x * 8.0) * 0.6 + sin(p.x * 22.0 + uStrR.z * 8.0 + p.z * 15.0) * 0.4) * uStrR.w * 0.007 * (sD * (1.0 - 0.75 * clamp(-uStrW.y * 1.2, 0.0, 1.0) * smoothstep(0.1, 0.8, cos(k))) + 0.8 * sR); // przód dociśnięty pędem nie łopocze
  float fk = 7.0 * k - (s > 0.0 ? -44.0 : 44.0) * p.y + 0.9 * sin(2.0 * k + 9.0 * p.y) + 0.5 * sin(3.0 * k - 21.0 * p.y); // skos 45°: od biodra do barku wysuniętego w przód
  h += tul * smoothstep(0.12, 0.85, abs(s)) * smoothstep(0.99, 1.1, p.y) * (1.0 - smoothstep(1.34, 1.46, p.y)) * 0.0075 * suche * pow(0.5 + 0.5 * cos(2.0 * fk), 1.5) * (0.65 + 0.35 * sin(3.0 * k + 13.0 * p.y + 1.0));
  h += tul * smoothstep(0.3, 1.0, uStrR.y) * smoothstep(0.1, 0.8, cos(k)) * smoothstep(1.04, 1.1, p.y) * (1.0 - smoothstep(1.19, 1.31, p.y)) * 0.0085 * suche * pow(0.5 + 0.5 * cos(2.0 * (p.y * 58.0 + 1.3 * sin(2.0 * k + 0.7) + 0.9 * sin(5.0 * k + 23.0 * p.y))), 1.5) * (0.55 + 0.45 * sin(3.0 * k + 31.0 * p.y + 2.0)); // nierówne: załamują się i gasną
  return h * (1.0 - uStrP * smoothstep(1.13, 1.07, p.y)); }\n`;
// osS — „w górę po ciele” w tym miejscu (po kościach), nS — na zewnątrz. Rąbek jest podwinięty i jego spodnia warstwa ma normalną do środka: przy brzegu „na zewnątrz” liczy się więc
// od osi tułowia albo nogawki, żeby obie warstwy szły razem — inaczej brzeg był ząbkowany, a podwinięcie się otwierało.
const KIERUNKI = (od: number, do_: number, os: string) => `vec3 osS = vec3(0.0, 1.0, 0.0), zew = normalize(${os} + vec3(1e-5));
  #ifdef USE_SKINNING
  mat4 kosS = bindMatrixInverse * skinMatrix * bindMatrix; osS = normalize((kosS * vec4(osS, 0.0)).xyz); zew = normalize((kosS * vec4(zew, 0.0)).xyz);
  #endif
  vec3 nS = normalize(mix(normalize(objectNormal), zew, smoothstep(${od.toFixed(3)}, ${do_.toFixed(3)}, position.y)) + vec3(1e-5));`;
const PRZESUN = (d: string) => `{ float wz = dot(${d}, osS); vec3 bok = ${d} - osS * wz; transformed += ${d} - nS * min(0.0, dot(bok, nS)); }`; // materiał nie wchodzi w ciało, wzdłuż ciała się ślizga
const GORA = `{ ${KIERUNKI(1.08, 1.0, "vec3(position.x, 0.0, position.z - 0.035)")}
  float axS = abs(position.x), sD = smoothstep(1.32, 0.98, position.y) * step(0.955, position.y) * (1.0 - smoothstep(0.21, 0.28, axS)), sR = smoothstep(0.26, 0.36, axS) * (1.0 - smoothstep(0.375, 0.42, axS)) * step(1.12, position.y), pasS = 1.0 - uStrP * smoothstep(1.13, 1.07, position.y), d2 = sD * sD * pasS, tylS = smoothstep(0.05, -0.06, position.z - 0.035);
  vec3 dS = uStrA.xyz * (d2 + 0.5 * sR) + uStrC.xyz * (d2 + 0.6 * sR) + cross(osS, nS) * uStrC.w * d2; ${PRZESUN("dS")}
  float rS = uStrR.x - mix(max(uStrW.w, 0.0), max(-uStrW.w, 0.0), smoothstep(-0.12, 0.12, position.x)); // bok po stronie uniesionej ręki idzie wyżej
  transformed += osS * (rS * 0.05 + uStrR.y * 0.025 * tylS) * d2; float ped = dot(uStrW.xy, nS.xz);
  transformed += nS * (0.004 * d2 * (1.0 - max(clamp(-ped * 1.2, 0.0, 1.0), uStrW.z)) + 0.35 * max(0.0, uStrC.y) * d2 + max(0.0, ped) * 0.014 * d2 * (1.0 - uStrW.z) + uStrR.y * 0.01 * pasS * smoothstep(1.06, 1.14, position.y) * (1.0 - smoothstep(1.18, 1.3, position.y)) * (1.0 - tylS) * (1.0 - smoothstep(0.17, 0.22, axS))); // dół lekko odstaje, w locie się rozchyla, plecy nadyma pęd, a przód (i całą mokrą) dociska do ciała, brzuch przy zgięciu się wybrzusza
  { float przS = uStrR.y * (1.0 - tylS) * sD; transformed += nS * 0.022 * przS * (1.0 - uStrP) - osS * 0.09 * przS * sD + osS * 0.07 * uStrP * uStrR.y * tylS * sD * sD; } // (włożona: tył wyżej, nie wychodzi dołem spodenek) // uniesione uda (siad, wślizg, pad): przód wypuszczonej koszulki sięga na spodenki, a włożonej głębiej pod nie; bez tego między nim a udami widać było ciemne wnętrze koszulki
  transformed += nS * (strH(position) - 0.012 * uStrP * smoothstep(1.08, 1.066, position.y)); }`; // włożona: poniżej gumki schowana pod spodenkami, równa linia pasa
const DOL = (lod: boolean) => `{ ${KIERUNKI(0.82, 0.74, "vec3(position.x - sign(position.x) * 0.125, 0.0, position.z - 0.035)")}
  float sN = smoothstep(0.92, 0.69, position.y)${lod ? " * step(0.655, position.y)" : ""}; vec2 q = position.x > 0.0 ? uStrN.xy : uStrN.zw; vec3 dN = (vec3(q.x, 0.0, q.y) + uStrC.xyz * 0.8) * sN; ${PRZESUN("dN")} transformed += nS * 0.3 * max(0.0, uStrC.y) * sN; }`;
/** Światło z tych samych fałd; z daleka (fałda cieńsza niż kilka pikseli) gaśnie, żeby nie migotało. */
const SWIATLO = `{ float pS = length(fwidth(vStr)), wS = 1.0 - smoothstep(0.006, 0.016, pS); if (wS > 0.0) { float hS = strH(vStr) * wS; vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt = dot(sX, r1); normal = normalize(max(abs(dt), 1e-12) * normal - sign(dt) * (dFdx(hS) * r1 + dFdy(hS) * r2)); } }\n`;
/** Dokłada ruch materiału do istniejącego materiału stroju (koszulka, spodenki albo scalony strój planu dalekiego). */
export function ruchStroju(m: THREE.Material | null | undefined, co: "koszulka" | "spodenki" | "lod", u: UniformyStroju) {
  if (!m || m.userData.ruchStroju) return; m.userData.ruchStroju = true; const przed = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { przed(sh, r); sh.uniforms.uStrA = u.a; sh.uniforms.uStrN = u.n; sh.uniforms.uStrR = u.r; sh.uniforms.uStrC = u.c; sh.uniforms.uStrW = u.w; sh.uniforms.uStrP = u.p;
    if (co !== "spodenki") { const przy = ["#include <clearcoat_normal_fragment_begin>", "#include <emissivemap_fragment>", "#include <lights_lambert_fragment>"].find((x) => sh.fragmentShader.includes(x)); if (przy) sh.fragmentShader = WSPOLNE + FALDY_RUCHU + sh.fragmentShader.replace(przy, SWIATLO + przy); }
    sh.vertexShader = WSPOLNE + FALDY_RUCHU + sh.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>\nvStr = position;\n${co !== "spodenki" ? GORA : ""}\n${co !== "koszulka" ? DOL(co === "lod") : ""}`); };
  m.customProgramCacheKey = () => `${klucz()}|ruch2-${co}`;
}

interface Stan { t: number; x: number; z: number; vx: number; vz: number; sx: number; sz: number; dx: number; dz: number; lx: number; lz: number; px: number; pz: number; tw: number; fala: number; y: number; vy: number; sy: number; dy: number; psi: number; om: number; so: number; do: number; ex: number; ey: number; ez: number }
const STAN = new WeakMap<THREE.Object3D, Stan>(), kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const wsp = (k: THREE.Object3D | undefined, o: number) => (k ? k.matrixWorld.elements[12 + o] : 0);
/** Podglądy poza meczem (360°, szatnia, prezentacje, ceremonie, treningi): woła je zawodnik3d.animuj. W meczu krok robi cialo3d po ustawieniu miejsca postaci, więc tu nic się nie dubluje. */
export function krokStrojuPodglad(p: Postac) { if (!p.g.userData.ruchWMeczu) ruszStroj(p); }
/** Wiatr chwilowy na murawie i piasku [m/s, osie świata], z porywami; podaje go scena raz na klatkę (`pogodaSwiatlo/wiatr.ts`), w hali i poza meczem 0. Ta sama prędkość powietrza liczy odchylenie, docisk i łopot, więc bieg pod wiatr dociska mocniej, a z wiatrem koszulka zwisa. */
const WIATR = { x: 0, z: 0 };
export function ustawWiatrStroju(x: number, z: number): void { const v = Math.hypot(x, z), k = v > 16 ? 16 / v : 1; WIATR.x = Number.isFinite(v) ? x * k : 0; WIATR.z = Number.isFinite(v) ? z * k : 0; }
/** Raz na klatkę dla postaci w kadrze, przed policzeniem pozy (kości mają położenia z poprzedniej klatki). */
export function krokStroju(p: Postac) { p.g.userData.ruchWMeczu = true; ruszStroj(p); }
function ruszStroj(p: Postac) {
  const g = p.g, u = g.userData.ruchStroju as UniformyStroju | undefined, k = p.rig?.kosci; if (!u || !k) return; const t = performance.now() / 1000; let s = STAN.get(g); const nowy = () => ({ t, x: g.position.x, z: g.position.z, vx: 0, vz: 0, sx: 0, sz: 0, dx: 0, dz: 0, lx: 0, lz: 0, px: 0, pz: 0, tw: 0, fala: s?.fala ?? g.id % 7, y: wsp(k.pelvis, 1), vy: 0, sy: 0, dy: 0, psi: NaN, om: 0, so: 0, do: 0, ex: 0, ey: 0, ez: 0 });
  if (!s) { STAN.set(g, (s = nowy())); return; } const dt = t - s.t; if (dt < 0.004) return; if (dt > 0.25) { Object.assign(s, nowy()); return; }
  const vx = (g.position.x - s.x) / dt, vz = (g.position.z - s.z) / dt, v = Math.hypot(vx, vz); if (v > 13) { Object.assign(s, nowy()); u.a.value.set(0, 0, 0, 0); u.n.value.set(0, 0, 0, 0); u.c.value.set(0, 0, 0, 0); return; } // przestawiony (cięcie obrazu)
  const e = g.matrixWorld.elements, kat = Math.atan2(e[8], e[10]) /* razem z obrotem podstawy (okno 360°) */, sn = Math.sin(kat), cs = Math.cos(kat), ax = kl((vx - s.vx) / dt, -14, 14), az = kl((vz - s.vz) / dt, -14, 14), przod = ax * sn + az * cs, bok = ax * cs - az * sn, vp = vx * sn + vz * cs, vb = vx * cs - vz * sn, tk = p.rig?.stroj?.kosz.userData.tkanina as { mokro?: { value: number }; pot?: { value: number } } | undefined, woda = kl(Math.max(tk?.mokro?.value ?? 0, 0.45 * (tk?.pot?.value ?? 0)) /* spocona klei się mniej niż przemoczona deszczem; udział — MODEL */, 0, 1), mokro = 1 - 0.45 * woda, wm = g.userData.ruchWMeczu ? 1 : 0, pp = vp - (WIATR.x * sn + WIATR.z * cs) * wm, pb = vb - (WIATR.x * cs - WIATR.z * sn) * wm, pow = Math.hypot(pp, pb); // p… — prędkość względem powietrza
  const cx = kl(-bok * 0.0042 - pb * 0.0016, -0.04, 0.04) * mokro, cz = kl(-przod * 0.0042 - pp * 0.0019, -0.045, 0.045) * mokro, n = Math.ceil(dt / 0.02), h = dt / n; for (let i = 0; i < n; i++) { s.dx += ((cx - s.sx) * 150 - s.dx * 7.5) * h; s.dz += ((cz - s.sz) * 150 - s.dz * 7.5) * h; s.sx += s.dx * h; s.sz += s.dz * h; }
  // pion: w locie tkanina podlatuje, przy lądowaniu opada i się buja; rozciągnąć w dół się nie da
  const y = wsp(k.pelvis, 1), vy = kl((y - s.y) / dt, -8, 8), ay = kl((vy - s.vy) / dt, -25, 25), cy = kl(-ay * 0.0016 - vy * 0.0035, -0.01, 0.024 * (1 - 0.75 * u.r.value.y)) * mokro; // zgięty w pasie (siad, wślizg): biodra trzymają dół koszulki, inaczej w pasie robiła się szpara
  s.t = t; s.x = g.position.x; s.z = g.position.z; const w = 1 - Math.exp(-dt * 12); s.y = y; s.vy += (vy - s.vy) * w; s.vx += (vx - s.vx) * w; s.vz += (vz - s.vz) * w; s.fala += dt * (0.5 + pow * 0.16);
  // tułów: linia barków względem linii bioder, ręce, pochylenie
  const bx = wsp(k.upperarm_l, 0) - wsp(k.upperarm_r, 0), bz = wsp(k.upperarm_l, 2) - wsp(k.upperarm_r, 2), ux = wsp(k.thigh_l, 0) - wsp(k.thigh_r, 0), uz = wsp(k.thigh_l, 2) - wsp(k.thigh_r, 2), tw = Math.atan2(ux * bz - uz * bx, ux * bx + uz * bz); s.tw += (kl(tw / 0.36, -1, 1) - s.tw) * w;
  // obrót bioder: dół koszulki dochodzi z opóźnieniem i przelatuje; ciężar: dokąd tkanina zwisa, gdy tułów nie stoi pionowo
  const psi = Math.atan2(uz, ux), dpsi = Number.isNaN(s.psi) ? 0 : Math.atan2(Math.sin(psi - s.psi), Math.cos(psi - s.psi)) / dt; s.psi = psi; s.om += (kl(dpsi, -9, 9) - s.om) * w; const co = kl(s.om * 0.0045, -0.025, 0.025) * mokro;
  for (let i = 0; i < n; i++) { s.do += ((co - s.so) * 150 - s.do * 8) * h; s.so += s.do * h; s.dy += ((cy - s.sy) * 190 - s.dy * 9) * h; s.sy += s.dy * h; }
  const E = Math.hypot(e[4], e[5], e[6]) || 1, Tx = wsp(k.neck_01, 0) - wsp(k.pelvis, 0), Ty = wsp(k.neck_01, 1) - y, Tz = wsp(k.neck_01, 2) - wsp(k.pelvis, 2), T = Math.hypot(Tx, Ty, Tz) || 1, c0 = -Ty / T; // c0 = −1: stoi, 0: leży, 1: głową w dół
  const ile = 0.028 * kl((y - g.position.y) / 0.5, 0.35, 1) * mokro, gl = Math.max(0, c0) * 0.05, zw = [Tx / T * (gl - c0 * ile), -ile + Ty / T * (gl - c0 * ile), Tz / T * (gl - c0 * ile)], doG = (o: number) => (zw[0] * e[o] + zw[1] * e[o + 1] + zw[2] * e[o + 2]) / E; s.ex += (doG(0) - s.ex) * w; s.ey += (doG(4) - s.ey) * w; s.ez += (doG(8) - s.ez) * w;
  u.c.value.set(s.ex, kl(s.ey + s.sy, -0.05, 0.045), s.ez, kl(s.so, -0.03, 0.03));
  const sk = g.scale.y || 1, rL = kl((wsp(k.hand_l, 1) - wsp(k.upperarm_l, 1)) / (0.45 * sk), 0, 1), rP = kl((wsp(k.hand_r, 1) - wsp(k.upperarm_r, 1)) / (0.45 * sk), 0, 1), reka = Math.max(rL, rP), pochyl = Math.hypot(wsp(k.neck_01, 0) - wsp(k.pelvis, 0), wsp(k.neck_01, 2) - wsp(k.pelvis, 2)) / (0.4 * sk), kolano = (Math.max(wsp(k.calf_l, 1), wsp(k.calf_r, 1)) - wsp(k.pelvis, 1) + 0.42 * sk) / (0.36 * sk);
  u.a.value.set(kl(s.sx, -0.045, 0.045), 0.004 * Math.sin(s.fala * 9) * kl(pow / 5, 0, 1), kl(s.sz, -0.05, 0.05), s.tw); u.r.value.set(kl(reka, 0, 1), kl(Math.max(pochyl - 0.15, kolano) * 0.9, 0, 1), s.fala, kl(0.12 + pow / 7, 0, 1) * mokro); u.p.value = p.rig?.korzen?.userData.koszulkaWpuszczona ? 1 : 0; u.w.value.set(kl(-pb / 8, -1, 1), kl(-pp / 8, -1, 1), woda, rL - rP);
  // nogawki: brzeg goni kolano z opóźnieniem
  const nogi = (kn: THREE.Object3D | undefined, ud: THREE.Object3D | undefined): [number, number] => { const x = wsp(kn, 0) - wsp(ud, 0), z = wsp(kn, 2) - wsp(ud, 2); return [x * cs - z * sn, x * sn + z * cs]; }, L = nogi(k.calf_l, k.thigh_l), P = nogi(k.calf_r, k.thigh_r), q = 1 - Math.exp(-dt * 13); s.lx += (L[0] - s.lx) * q; s.lz += (L[1] - s.lz) * q; s.px += (P[0] - s.px) * q; s.pz += (P[1] - s.pz) * q; const o = 0.3 * mokro, m = 0.035;
  u.n.value.set(kl((s.lx - L[0]) * o, -m, m), kl((s.lz - L[1]) * o, -m, m), kl((s.px - P[0]) * o, -m, m), kl((s.pz - P[1]) * o, -m, m));
}
