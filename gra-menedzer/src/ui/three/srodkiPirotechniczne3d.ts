// 2.2.0 (polecenie gracza 29.12): ŚRODKI PIROTECHNICZNE W DŁONI — sam obraz: raca ręczna, świeca dymna, stroboskop. Przedmiot jest bryłą z nadrukiem, dłoń
// w rękawiczce zaciska się na tubie (kości palców modelu), światło wychodzi z WYLOTU i nie zasłania tuby ani ręki. Wymiary: MODEL. Bez marek.
// Dym barwny i błyski stroboskopów to po jednej siatce punktów na cały sektor (telefon). Kto i kiedy — silnik oprawy (render.pirotechnika).
import { PRZED_KRZESLEM } from "./zasoby/kibic3d";
import * as THREE from "three";
import { mniejBlyskow } from "./renderer/ustawienia";
import type { Postac } from "./zawodnik3d";
import { atlasDymu, teksturaKola } from "./zasoby/race";

const _g = new Map<string, THREE.BufferGeometry>(), _t = new Map<string, THREE.Texture>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = _g.get(k); if (!g) _g.set(k, (g = f())); return g; };
const los = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** Zaciska dłoń na przedmiocie (`zgiecie` w radianach na staw) — po mikserze, w każdej klatce; korzysta z osi palców modelu (rig.dlonie). */
export function zacisnijDlon(p: Postac, reka: 0 | 1, zgiecie = 1.2): void {
  const r = p.rig, d = r?.dlonie; if (!r || !d) return; const b0 = reka === 0 ? 15 : 0, prev = r.poMikserze, o = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  r.poMikserze = (x) => { prev?.(x); for (let f = 0; f <= 4; f++) for (let j = 0; j < 3; j++) { const i = b0 + f * 3 + j; if (!f && !j) { d.k[i].quaternion.copy(d.bind[i]); continue; } o.copy(d.os[b0 + f * 3 + 1]); if (j === 0) o.applyQuaternion(d.bind[b0 + f * 3 + 1]); else if (j === 2) o.applyQuaternion(q2.copy(d.bind[i]).invert());
    d.k[i].quaternion.copy(d.bind[i]).multiply(q.setFromAxisAngle(o, (f ? zgiecie : zgiecie * 0.55) * (j === 0 ? 0.95 : j === 1 ? 1.1 : 0.75))); } };
}
/** Wkłada przedmiot (oś +y = wylot) w zaciśniętą dłoń: leży w poprzek palców, wylotem od strony kciuka, odchylony ku kierunkowi ręki. */
export function wDlonZacisnieta(p: Postac, reka: 0 | 1, ob: THREE.Object3D, wysun = 0.05): void {
  const k = p.rig?.korzen, s = reka === 0 ? "r" : "l", h = k?.getObjectByName(`hand_${s}`), a = k?.getObjectByName(`index_01_${s}`), b = k?.getObjectByName(`pinky_01_${s}`), c = k?.getObjectByName(`middle_01_${s}`), t = k?.getObjectByName(`thumb_02_${s}`); if (!h || !a || !b || !c) return;
  const lok = (x: THREE.Object3D) => { const v = x.position.clone(); for (let q = x.parent; q && q !== h; q = q.parent) v.applyMatrix4(q.matrix); return v; }, A = lok(a), B = lok(b), C = lok(c), w = A.clone().sub(B).normalize(), dl = C.clone().normalize(), n = w.clone().cross(dl).normalize(); if (t && lok(t).dot(n) < 0) n.negate(); // n — strona dłoni (kciuk zgina się ku niej)
  const os = w.clone().multiplyScalar(0.8).addScaledVector(dl, 0.6).normalize(); ob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), os); ob.position.copy(A).add(B).multiplyScalar(0.5).addScaledVector(n, 0.03).addScaledVector(dl, 0.022).addScaledVector(os, wysun); h.add(ob); zacisnijDlon(p, reka);
}

/** nadruk tuby: pasy, umowne piktogramy (bez marek i napisów), ciemny brzeg wylotu */
function nadruk(k: string, tlo: string, pas: string, metal = false): THREE.Texture | null {
  if (typeof document === "undefined") return null; let t = _t.get(k); if (t) return t; const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d")!; x.fillStyle = tlo; x.fillRect(0, 0, 128, 256);
  if (metal) { const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, "#8b9198"); g.addColorStop(0.3, "#e3e7ea"); g.addColorStop(0.6, "#a5abb2"); g.addColorStop(1, "#7f858c"); x.fillStyle = g; x.fillRect(0, 0, 128, 256); }
  x.fillStyle = pas; x.fillRect(0, 60, 128, 46); x.fillRect(0, 214, 128, 12); x.fillStyle = "#17181b"; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(16 + i * 32, 68); x.lineTo(28 + i * 32, 96); x.lineTo(4 + i * 32, 96); x.fill(); } for (let i = 0; i < 6; i++) x.fillRect(10, 126 + i * 11, 40 + ((i * 29) % 60), 4);
  const g = x.createLinearGradient(0, 0, 0, 46); g.addColorStop(0, "rgba(20,14,10,1)"); g.addColorStop(1, "rgba(20,14,10,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 46); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _t.set(k, t); return t;
}
function tuba(k: string, r: number, h: number, tlo: string, pas: string, metal = false): THREE.Group {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: nadruk(k, tlo, pas, metal), roughness: metal ? 0.35 : 0.6, metalness: metal ? 0.5 : 0 }), cz = new THREE.MeshStandardMaterial({ color: "#1a1512", roughness: 0.95 }), korek = new THREE.MeshStandardMaterial({ color: pas, roughness: 0.5 });
  const d = (ge: THREE.BufferGeometry, mt: THREE.Material, y: number) => { const o = new THREE.Mesh(ge, mt); o.position.y = y; g.add(o); }; d(geo(`${k}t`, () => new THREE.CylinderGeometry(r, r, h, 18, 1, true)), m, 0); d(geo(`${k}w`, () => new THREE.CylinderGeometry(r * 0.86, r * 0.7, 0.012, 16)), cz, h / 2 - 0.007); d(geo(`${k}r`, () => new THREE.TorusGeometry(r, r * 0.09, 6, 20).rotateX(Math.PI / 2)), cz, h / 2); d(geo(`${k}k`, () => new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.022, 18)), korek, -h / 2 + 0.006); return g;
}
export type Srodek = "raca" | "dym" | "stroboskop";
export interface SrodekWDloni { rodzaj: Srodek; obj: THREE.Group; /** wylot w układzie przedmiotu (y) */ wylot: number; /** `t` — czas, `moc` 0..1; po zgaśnięciu zostaje osmolona tuba */ krok: (t: number, moc: number) => void }
const sprite = (t: THREE.Texture, o: number, kolor: THREE.ColorRepresentation = 0xffffff) => new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: kolor, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
const tex = (k: string, a: string, b: string, c: string) => { let t = _t.get(k); if (!t) _t.set(k, (t = teksturaKola(a, b, c, 128))); return t; };

/** Raca ręczna: czerwona tuba 28 cm, u wylotu biały rdzeń, wąski płomień i iskry w dół; poświata szeroka, ale słaba. */
export function raca(i: number, kolor = "#ff2a18"): SrodekWDloni {
  const obj = tuba("raca", 0.0165, 0.28, "#c3261b", "#f1c21d"); obj.name = "srodek:raca"; const w = 0.14, rdz = sprite(tex("rdzen", "rgba(255,255,255,1)", "rgba(255,255,246,0.85)", "rgba(255,240,220,0)"), 1), pl = sprite(tex("plomien", "rgba(255,255,255,0.95)", "rgba(255,255,255,0.4)", "rgba(255,255,255,0)"), 0.85, kolor), sm = tex("poswiata", "rgba(255,255,255,0.5)", "rgba(255,255,255,0.2)", "rgba(255,255,255,0)"), lu = sprite(sm, 0.3, kolor), lu2 = sprite(sm, 0.13, kolor);
  rdz.position.y = w + 0.025; pl.position.y = w + 0.06; lu.position.y = lu2.position.y = w + 0.14; const N = 34, P = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const isk = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.022, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); isk.frustumCulled = false; const og = new THREE.Group(); og.add(lu2, lu, pl, rdz, isk); obj.add(og); const q = new THREE.Quaternion(), v = new THREE.Vector3();
  obj.traverse((x) => { x.userData.wszystkieLod = true; });
  return { rodzaj: "raca", obj, wylot: w, krok(t, moc) { og.visible = moc > 0.02; if (!og.visible) return; const zap = moc < 0.5 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 61 + i)) : 1, mig = (0.88 + Math.sin(t * 43 + i * 2.1) * 0.07 + Math.sin(t * 27 + i) * 0.05) * zap; // odpalenie: iskrzy nierówno
    rdz.scale.setScalar(0.1 * mig * moc + 0.001); pl.scale.set(0.17 * mig * moc + 0.001, 0.3 * mig * moc + 0.001, 1); lu.scale.setScalar(0.95 * mig * moc + 0.001); lu2.scale.setScalar(1.2 * mig * moc + 0.001);
    obj.getWorldQuaternion(q).invert(); for (let k = 0; k < N; k++) { const u = (t * (1.3 + los(k, 1)) + los(k, 2)) % 1, a = los(k, 3) * 6.283, r = 0.012 + u * (0.05 + 0.2 * los(k, 4)); v.set(Math.cos(a) * r, 0.1 * u - u * u * 1.05, Math.sin(a) * r).applyQuaternion(q); P[k * 3] = v.x; P[k * 3 + 1] = w + 0.03 + v.y; P[k * 3 + 2] = v.z; } g.getAttribute("position").needsUpdate = true; } };
}
/** Świeca dymna: puszka bez ognia; kłąb (DymSektora) wychodzi wąsko z wylotu. */
export function swiecaDymna(kolor: string): SrodekWDloni { const obj = tuba(`dym${kolor}`, 0.026, 0.17, "#d9dcde", kolor); obj.name = "srodek:dym"; obj.traverse((x) => { x.userData.wszystkieLod = true; }); return { rodzaj: "dym", obj, wylot: 0.085, krok: () => undefined }; }
/** Stroboskop: mała metalowa tuba; błysk rysuje BlyskiSektora. */
export function stroboskop(): SrodekWDloni { const obj = tuba("strob", 0.0145, 0.11, "#b9bec4", "#2a2d33", true); obj.name = "srodek:stroboskop"; obj.traverse((x) => { x.userData.wszystkieLod = true; }); return { rodzaj: "stroboskop", obj, wylot: 0.055, krok: () => undefined }; }

/** Barwny dym świec: kłąb wąski u wylotu, szybko szeroki, ściele się po sektorze z wiatrem i zostaje po wypaleniu. Jedno rysowanie na wszystkie świece. */
export function dymSektora(maks: number, lekka: boolean, noc = false): { obj: THREE.Points; ustaw: (i: number, p: THREE.Vector3, kolor: string) => void; krok: (dt: number, pali: boolean) => void; wiatr: THREE.Vector2 } {
  const K = lekka ? 34 : 70, n = maks * K, b = new Float32Array(n * 3).fill(-999), l = new Float32Array(n * 4), c = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { l[i * 4] = (i % K + los(i, 5) * 0.8) / K; for (let q = 1; q < 4; q++) l[i * 4 + q] = los(i, q); }
  g.setAttribute("position", new THREE.BufferAttribute(b, 3)); g.setAttribute("aLos", new THREE.BufferAttribute(l, 4)); g.setAttribute("aKol", new THREE.BufferAttribute(c, 3)); const wiatr = new THREE.Vector2(-0.8, 0.3), U = { uT: { value: 0 }, uMoc: { value: 0 }, uOd: { value: 0 }, uSkala: { value: 400 }, uW: { value: wiatr }, uJas: { value: noc ? 0.42 : 1 }, uA: { value: atlasDymu() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aLos; attribute vec3 aKol; uniform float uT, uMoc, uOd, uSkala; uniform vec2 uW; varying vec3 vK; varying float vA, vR, vKs;
void main() { float w = fract(uT * 0.085 + aLos.x); vec3 p = position; float r = 0.02 + pow(w, 0.75) * 4.2; float a = aLos.y * 6.2832; // wiek kłębu 0..1 (ok. 12 s)
p += vec3(cos(a), 0.0, sin(a)) * r * sqrt(aLos.z) + vec3(uW.x, 0.0, uW.y) * w * w * 9.0; p.y += (1.0 - exp(-w * 5.0)) * 1.8 + w * 1.6 + (aLos.w - 0.5) * r * 0.7; p.xz += vec2(sin(uT * 0.6 + aLos.y * 9.0), cos(uT * 0.5 + aLos.z * 8.0)) * 0.25 * w;
vA = smoothstep(1.2, 7.0, -(modelViewMatrix * vec4(p, 1.0)).z) * smoothstep(0.0, 0.02, w) * (1.0 - smoothstep(0.55, 1.0, w)) * uMoc * step(w * 11.8, uOd); vK = aKol * (0.72 + 0.4 * aLos.z); vR = aLos.w * 6.2832 + uT * 0.12 * (aLos.y - 0.5); vKs = floor(aLos.z * 3.999); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (0.16 + pow(w, 0.6) * 5.2) * uSkala * projectionMatrix[1][1] / max(0.5, -mv.z); }`,
    fragmentShader: `uniform sampler2D uA; uniform float uJas; varying vec3 vK; varying float vA, vR, vKs; void main() { vec2 q = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); q = mat2(c, -s, s, c) * q; if (dot(q, q) > 0.25) discard; vec2 uv = (q + 0.5 + vec2(mod(vKs, 2.0), floor(vKs / 2.0))) * 0.5; float g0 = texture2D(uA, uv).a, a = min(1.0, g0 * g0 * 3.6) * smoothstep(0.25, 0.06, dot(q, q)) * vA * 1.0; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(dot(vK, vec3(0.333))), vK, 0.8) * uJas * (0.55 + 0.75 * g0) * (0.82 + 0.35 * (0.5 - gl_PointCoord.y)), a); #include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace("a); #include", "a);\n#include") });
  const obj = new THREE.Points(g, m); obj.name = "dymSektora"; obj.frustumCulled = false; obj.visible = false; const vb = new THREE.Vector2(); obj.onBeforeRender = (r) => { r.getDrawingBufferSize(vb); U.uSkala.value = vb.y / 2; }; const k = new THREE.Color();
  return { obj, wiatr, ustaw(i, p, kolor) { if (i >= maks) return; k.set(kolor); for (let q = i * K; q < (i + 1) * K; q++) { p.toArray(b, q * 3); k.toArray(c, q * 3); } g.getAttribute("position").needsUpdate = true; g.getAttribute("aKol").needsUpdate = true; },
    krok(dt, pali) { U.uT.value += dt; if (pali) { U.uOd.value += dt; U.uMoc.value = Math.min(1, U.uMoc.value + dt * 1.5); } else U.uMoc.value = Math.max(0, U.uMoc.value - dt / 9); if (U.uMoc.value <= 0) U.uOd.value = 0; obj.visible = U.uMoc.value > 0.01; } };
}

/** Błyski stroboskopów: krótkie, białe, każdy we własnym rytmie (1,2–2,4 na sekundę), między nimi ciemno. Punkty są małe, a rytmy rozsunięte — jasność całego
 *  obrazu się nie waha; ustawienie „ogranicz błyski” zamienia je w łagodne, wolne pulsowanie. */
export const BLYSK_MAX_HZ = 2.4;
export function blyskiSektora(maks: number): { obj: THREE.Points; ustaw: (i: number, p: THREE.Vector3) => void; krok: (dt: number, moc: number) => void } {
  const b = new Float32Array(maks * 3).fill(-999), l = new Float32Array(maks * 2); for (let i = 0; i < maks; i++) { l[i * 2] = los(i, 1); l[i * 2 + 1] = los(i, 2); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(b, 3)); g.setAttribute("aLos", new THREE.BufferAttribute(l, 2)); const U = { uT: { value: 0 }, uMoc: { value: 0 }, uLag: { value: 0 }, uSkala: { value: 400 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec2 aLos; uniform float uT, uMoc, uLag, uSkala; varying float vJ; void main() { float f = fract(uT * mix(1.2, ${BLYSK_MAX_HZ.toFixed(1)}, aLos.x) + aLos.y), ostry = exp(-f * 9.0), lag = 0.35 + 0.25 * sin(uT * 1.6 + aLos.y * 6.28); vJ = mix(ostry, lag, uLag) * uMoc; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz *= 1.0 - min(1.6, length(mv.xyz) * 0.3) / max(0.3, length(mv.xyz)); gl_Position = projectionMatrix * mv; gl_PointSize = max((0.5 + 1.7 * vJ) * uSkala * projectionMatrix[1][1] / max(0.5, -mv.z), 0.05 * uSkala * step(0.1, vJ)); gl_Position.z -= 0.0004 * gl_Position.w; }`,
    fragmentShader: `varying float vJ; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vJ < 0.02) discard; float a = (exp(-d * d * 60.0) + 0.32 * pow(1.0 - d, 2.5)) * vJ; gl_FragColor = vec4(vec3(1.0, 0.99, 0.97) * 1.8, a); }` });
  const obj = new THREE.Points(g, m); obj.name = "blyskiSektora"; obj.renderOrder = 10; m.toneMapped = false; obj.frustumCulled = false; obj.visible = false; const vb = new THREE.Vector2(); obj.onBeforeRender = (r) => { r.getDrawingBufferSize(vb); U.uSkala.value = vb.y / 2; };
  return { obj, ustaw(i, p) { if (i < maks) { p.toArray(b, i * 3); g.getAttribute("position").needsUpdate = true; } }, krok(dt, moc) { U.uT.value += dt; U.uMoc.value = moc; U.uLag.value = mniejBlyskow() ? 1 : 0; obj.visible = moc > 0.02; } };
}

/** Poza „trzyma coś nad głową obiema dłońmi” (kibic3d: aPG.y + 4) u osób z tłumu 3D stojących w podanych miejscach. */
export function pozaTrzymania(stadion: THREE.Object3D, miejsca: { x: number; y: number; z: number }[], wl: boolean): void {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), kl = (x: number, y: number, z: number) => `${Math.round(x * 20)}|${Math.round(y * 20)}|${Math.round(z * 20)}`, zb = new Set(miejsca.map((m) => kl(m.x, m.y, m.z)));
  stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice3d:")) return; const pg = im.geometry.getAttribute("aPG") as THREE.BufferAttribute | undefined; if (!pg) return; let zm = false;
    for (let i = 0; i < pg.count; i++) { const v = pg.getY(i); if (v >= 4 === wl) continue; im.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (zb.has(kl(P.x, P.y, P.z))) { pg.setY(i, v + (wl ? 4 : -4)); zm = true; } } if (zm) pg.needsUpdate = true; });
}
/** PK40: osoby z tłumu, które trzymają race, na ten czas w kombinezonach i kominiarkach (kibic3d: aKurtka − 2 = kombinezon w tym kolorze; sylwetka z daleka: kolor góry). Zwraca przywrócenie ubrań. */
export function ubierzWKombinezony(stadion: THREE.Object3D, miejsca: { x: number; y: number; z: number }[], kolor: string): () => void {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), K = new THREE.Color(kolor), kl = (x: number, y: number, z: number) => `${Math.round(x * 20)}|${Math.round(y * 20)}|${Math.round(z * 20)}`, zb = new Set(miejsca.map((m) => kl(m.x, m.y, m.z))), byly: (() => void)[] = [];
  stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh || !/^kibice(3d)?:/.test(im.name) || !im.instanceColor) return; const ku = im.geometry.getAttribute("aKurtka") as THREE.BufferAttribute | undefined, ko = im.instanceColor, d = im.name.startsWith("kibice3d:") ? 2 : 0; if (!ku) return; const st: number[][] = [];
    for (let i = 0; i < ku.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (ku.getX(i) < -0.5 || !zb.has(kl(P.x, P.y, P.z))) continue; st.push([i, ku.getX(i), ku.getY(i), ku.getZ(i), ko.getX(i), ko.getY(i), ko.getZ(i)]); ku.setXYZ(i, K.r - d, K.g - d, K.b - d); ko.setXYZ(i, K.r, K.g, K.b); }
    if (!st.length) return; ku.needsUpdate = true; ko.needsUpdate = true; byly.push(() => { for (const s of st) { ku.setXYZ(s[0], s[1], s[2], s[3]); ko.setXYZ(s[0], s[4], s[5], s[6]); } ku.needsUpdate = true; ko.needsUpdate = true; }); });
  return () => { for (const f of byly) f(); byly.length = 0; };
}
/** Race całego sektora: każdy punkt światła dostaje człowieka z tłumu i tubę w jego dłoniach (bez niego raca świeciła w powietrzu). Jedna siatka tub. */
export function raceWsrodKibicow(stadion: THREE.Object3D, maks: number, /** kolor kombinezonów osób z racami; brak = zwykłe ubrania */ kombinezon?: string): { obj: THREE.InstancedMesh; rozstaw: (race: THREE.BufferAttribute, zajete: Set<number>, pomin: { x: number; z: number }[], /** co która osoba trzyma świecę dymną zamiast racy */ dym?: boolean, /** zwarta grupa: tyle rac z reszty sektora przechodzi do osób stojących tuż przy pirotechnikach */ zwarta?: number) => void; zdejmij: () => void; dymiace: THREE.Vector3[]; /** miejsca stroboskopów: osoby z całego młyna */ blyskajace: THREE.Vector3[] } {
  const g = new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), obj = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xb51f1b, roughness: 0.55, emissive: 0x4a0a05 }), maks); obj.name = "tubyRac"; obj.count = 0; obj.frustumCulled = false; let maja: { x: number; y: number; z: number }[] = [];
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), p2 = new THREE.Vector3(), JEDEN = new THREE.Vector3(1, 1, 1); let przebierz: (() => void) | undefined; const zdejmij = () => { przebierz?.(); przebierz = undefined; if (maja.length) pozaTrzymania(stadion, maja, false); maja = []; obj.count = 0; };
  const dymiace: THREE.Vector3[] = [], blyskajace: THREE.Vector3[] = [], BIEL = new THREE.Color(5, 5.2, 5.4), CZ = new THREE.Color(1, 1, 1);
  return { obj, zdejmij, dymiace, blyskajace, rozstaw(race, zajete, pomin, dym, zwarta = 0) { zdejmij(); dymiace.length = 0; if (zwarta && pomin.length) { let n0 = 0; for (let j = 0; j < race.count && n0 < zwarta; j++) { if (zajete.has(j)) continue; const q = pomin[n0 % pomin.length], kat = n0 * 2.399, ro = 0.7 + 0.28 * Math.sqrt(n0); race.setXYZ(j, q.x + Math.cos(kat) * ro * 0.8, ((q as { y?: number }).y ?? race.getY(j) - 2.1) + 2.1, q.z + Math.sin(kat) * ro); n0++; } } const l: { x: number; y: number; z: number; q: THREE.Quaternion }[] = [], n = race.count, x0 = [1e9, 1e9], x1 = [-1e9, -1e9]; for (let i = 0; i < n; i++) { x0[0] = Math.min(x0[0], race.getX(i)); x1[0] = Math.max(x1[0], race.getX(i)); x0[1] = Math.min(x0[1], race.getZ(i)); x1[1] = Math.max(x1[1], race.getZ(i)); }
    stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice:")) return; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (P.x < x0[0] - 2 || P.x > x1[0] + 2 || P.z < x0[1] - 2 || P.z > x1[1] + 2) continue; M.decompose(P, Q, S); if (S.x > 0.01) l.push({ x: P.x, y: P.y, z: P.z, q: Q.clone() }); } });
    const uzyte = new Set<number>(); let k = 0; for (let j = 0; j < n; j++) { if (zajete.has(j)) continue; const rx = race.getX(j), ry = race.getY(j) - 1.6, rz = race.getZ(j); let naj = -1, d0 = 36; l.forEach((m, i) => { if (uzyte.has(i)) return; const d = (m.x - rx) ** 2 + (m.z - rz) ** 2 + (m.y - ry) ** 2 * 0.5; if (d < d0 && !pomin.some((q) => Math.abs(q.x - m.x) < 0.45 && Math.abs(q.z - m.z) < 0.45)) { d0 = d; naj = i; } });
      if (naj < 0 || k >= maks) { race.setXYZ(j, 0, -60, 0); continue; } uzyte.add(naj); const m = l[naj]; maja.push(m); p2.set(0, 1.44, 0.32 + PRZED_KRZESLEM).applyQuaternion(m.q).add(P.set(m.x, m.y, m.z)); M.compose(p2, m.q, JEDEN); const d = !!dym && j % 9 === 4 && dymiace.length < 6; obj.setColorAt(k, d ? BIEL : CZ); obj.setMatrixAt(k++, M); if (d) { dymiace.push(new THREE.Vector3(p2.x, p2.y + 0.16, p2.z)); race.setXYZ(j, p2.x, -60, p2.z); } else race.setXYZ(j, p2.x, p2.y + 0.16, p2.z); }
    blyskajace.length = 0; for (let i = 0; i < 60 && l.length; i++) { const m = l[Math.floor(los(i, 9) * l.length)]; blyskajace.push(new THREE.Vector3(0, 1.5, 0.3 + PRZED_KRZESLEM).applyQuaternion(m.q).add(P.set(m.x, m.y, m.z))); }
    obj.count = k; obj.instanceMatrix.needsUpdate = true; if (obj.instanceColor) obj.instanceColor.needsUpdate = true; pozaTrzymania(stadion, maja, true); if (kombinezon) przebierz = ubierzWKombinezony(stadion, maja, kombinezon); } };
}
