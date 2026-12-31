// OTOCZENIE MECZU 3D — SEKTORÓWKA jako tkanina (2.2.0): płótno oprawy z generatora (zasoby/oprawaRender — projekt, hasło i strażnik powtórek po stronie
// engine/generatorKibicow i trybunyKibicow) leży na uniesionych dłoniach kibiców wzdłuż nachylenia trybuny (dolny poziom). Rozwijane z dołu do góry albo z góry na dół:
// nierozwinięta część to wałek przesuwający się po głowach; tkanina faluje, zapada się między rzędami i unosi tam, gdzie ktoś pcha ją od spodu, a po pokazie
// zwija się tą samą drogą. Ludzie pod płótnem i na brzegach trzymają ręce w górze. Czasy i wymiary fal — MODEL (nie znalazłem pomiarów w źródłach; definicja:
// „płachta rozciągana na trybunie nad głowami kibiców” — prace o kibicach, AGH „Studia Humanistyczne” 13/1, 2014).
import * as THREE from "three";
import type { Obrys } from "../zasoby/naTrybunie";
import { pozaTrzymania } from "../srodkiPirotechniczne3d";

export const ROZWIJANIE_S = 12, ZWIJANIE_S = 9;
/** postęp rozwinięcia 0…1 po `t` s od startu; `koniec` — ile s od początku zwijania (brak = wciąż wisi) */
export function rozwiniecie(t: number, koniec?: number): number { const g = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); }; return Math.min(g(t / ROZWIJANIE_S), koniec === undefined ? 1 : 1 - g(koniec / ZWIJANIE_S)); }

export interface Sektorowka3D { mesh: THREE.Mesh; /** co klatkę; `pokaz` — oprawa trwa. Zwraca true, dopóki płótno widać. */ krok: (dt: number, pokaz: boolean) => boolean; rozmiar: [number, number]; normalna: THREE.Vector3; stan: () => number }

/** `plaska` — siatka z meshOprawy (materiał z teksturą); zostaje podmieniona geometria. `o` — obrys trybuny (punkty miejsc). */
export function sektorowka(plaska: THREE.Mesh, stadion: THREE.Object3D, o: Obrys, w: number, h: number, DL: number, SZ: number, uCzas: { value: number }, zGory: boolean, noc: boolean): Sektorowka3D {
  const osX = Math.abs(o.srX) - DL / 2 > Math.abs(o.srZ) - SZ / 2, zn = Math.sign(osX ? o.srX : o.srZ) || -1, doB = osX ? new THREE.Vector3(-zn, 0, 0) : new THREE.Vector3(0, 0, -zn);
  // dolny poziom trybuny z prawdziwych miejsc: pierwszy rząd → ostatni rząd przed przerwą (obrys obejmuje też górny poziom — płótno wisiałoby wysoko nad głowami)
  const rz = new Map<number, number>(), M0 = new THREE.Matrix4(), p0 = new THREE.Vector3(); stadion.traverse((x) => { const im = x as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice:")) return; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M0); p0.setFromMatrixPosition(M0); const a = osX ? p0.x : p0.z, b = osX ? p0.z : p0.x; if (a * zn < 0 || p0.x < o.min.x - 0.1 || p0.x > o.max.x + 0.1 || p0.z < o.min.z - 0.1 || p0.z > o.max.z + 0.1 || Math.abs(b - (osX ? o.srZ : o.srX)) > 30) continue; const k = Math.round(Math.abs(a) * 5); rz.set(k, Math.min(rz.get(k) ?? 1e9, p0.y)); } });
  const rzedy = [...rz].sort((q, r) => q[0] - r[0]); let kr = 0; while (kr + 1 < rzedy.length && rzedy[kr + 1][0] - rzedy[kr][0] < 9 && Math.abs(rzedy[kr + 1][1] - rzedy[kr][1]) < 1.3) kr++; const niz = kr >= 4;
  const a0 = niz ? zn * rzedy[0][0] / 5 : osX ? (zn < 0 ? o.max.x : o.min.x) : zn < 0 ? o.max.z : o.min.z, a1 = niz ? zn * rzedy[kr][0] / 5 : osX ? (zn < 0 ? o.min.x : o.max.x) : zn < 0 ? o.min.z : o.max.z, s0 = osX ? (o.min.z + o.max.z) / 2 : (o.min.x + o.max.x) / 2, P = (a: number, y: number) => (osX ? new THREE.Vector3(a, y, s0) : new THREE.Vector3(s0, y, a));
  const przod = P(a0, niz ? rzedy[0][1] : o.min.y), U = P(a1, niz ? rzedy[kr][1] : o.max.y).sub(przod), stok = U.length(); U.normalize(); const R = doB.clone().negate().cross(new THREE.Vector3(0, 1, 0)).normalize(), N = R.clone().cross(U).normalize(); if (N.y < 0) N.negate();
  const szT = osX ? o.max.z - o.min.z : o.max.x - o.min.x, W = Math.min(w, szT * 0.94), H = Math.min(h, stok * 0.86), od = Math.min(1.6, (stok - H) * 0.4), pocz = przod.clone().addScaledVector(U, od).addScaledVector(N, 0).add(new THREE.Vector3(0, 2.0, 0)); // dłonie nad głową: ok. 2,3 m od stopnia, z zapasem na podskoki
  const NX = 64, NY = 44, g = new THREE.PlaneGeometry(1, 1, NX, NY); plaska.geometry.dispose(); plaska.geometry = g; plaska.scale.set(1, 1, 1); plaska.position.set(0, 0, 0); plaska.quaternion.identity(); plaska.frustumCulled = false; plaska.name = "sektorowka";
  const uR = { value: 0 }, tex = (plaska.material as THREE.MeshBasicMaterial).map, m = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: noc ? 0.42 : 0.5, side: THREE.DoubleSide }); if (tex) tex.anisotropy = 8; // własna jasność: rysunek czytelny z kamery TV także w cieniu dachu
  const rzadM = 0.92 * stok / Math.max(1, Math.hypot(a1 - a0, 0)); // głębokość stopnia wzdłuż stoku
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uRoz: uR, uCzasS: uCzas, uP0: { value: pocz }, uR3: { value: R }, uU3: { value: U }, uN3: { value: N }, uWym: { value: new THREE.Vector4(W, H, rzadM, zGory ? 1 : 0) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
uniform float uRoz, uCzasS; uniform vec3 uP0, uR3, uU3, uN3; uniform vec4 uWym; varying float vWal;
float szumS(vec2 p) { return sin(p.x * 0.55 + uCzasS * 1.3) * sin(p.y * 0.8 - uCzasS * 1.7) + 0.55 * sin(p.x * 1.4 - uCzasS * 2.3 + p.y * 0.6) + 0.3 * sin(p.x * 3.1 + p.y * 2.3 + uCzasS * 3.4); }
vec3 naStoku(vec2 q) { // q: 0…1 w poprzek i w górę stoku
  float v = uWym.w > 0.5 ? 1.0 - q.y : q.y, gr = uRoz * 1.02, wal = max(0.0, v - gr), sv = min(v, gr); // dalej niż granica: nawinięte na wałek
  float x = (q.x - 0.5) * uWym.x, y = (uWym.w > 0.5 ? 1.0 - sv : sv) * uWym.y; float brz = min(min(q.x, 1.0 - q.x) * uWym.x, min(q.y, 1.0 - q.y) * uWym.y);
  float dz = -0.09 * pow(abs(sin(3.14159 * y / uWym.z)), 1.5) + 0.075 * szumS(vec2(x, y)) + 0.09 * pow(max(0.0, sin(x * 2.1 + sin(y * 3.7) * 2.0 + uCzasS * 1.9)), 6.0) - 0.16 * smoothstep(1.2, 0.0, brz) * (0.6 + 0.4 * sin((x + y) * 2.6 + uCzasS)); // zapada się między rzędami, dłonie wypychają, brzeg opada
  float swieze = smoothstep(0.12, 0.0, gr - v) * step(v, gr); dz += swieze * 0.35 * sin(v * 60.0 - uCzasS * 6.0) * step(uRoz, 0.985); // świeżo rozwinięty pas jeszcze trzepocze
  if (wal > 0.0) { float ka = wal * uWym.y / 0.3, pr = 0.16 + 0.12 * (1.0 - gr); y += (uWym.w > 0.5 ? -1.0 : 1.0) * sin(ka) * pr; dz += pr * (1.0 - cos(ka)) * 0.9 + 0.05; }
  return uP0 + uR3 * x + uU3 * y + uN3 * dz; }`).replace("#include <beginnormal_vertex>", `vec2 qS = position.xy + 0.5; vec3 pS = naStoku(qS), dxS = naStoku(qS + vec2(0.012, 0.0)) - naStoku(qS - vec2(0.012, 0.0)), dyS = naStoku(qS + vec2(0.0, 0.012)) - naStoku(qS - vec2(0.0, 0.012)); vec3 objectNormal = normalize(cross(dxS, dyS) + uN3 * 1e-5); if (dot(objectNormal, uN3) < 0.0) objectNormal = -objectNormal;`).replace("#include <begin_vertex>", "vec3 transformed = pS; vWal = clamp(0.5 + 0.5 * dot(objectNormal, normalize(uN3 + vec3(0.25, 0.35, 0.1))), 0.0, 1.0);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWal;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= 0.5 + 0.55 * smoothstep(0.55, 0.98, vWal);").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.45 + 0.6 * smoothstep(0.6, 0.98, vWal); if (!gl_FrontFacing) totalEmissiveRadiance *= 0.5;"); }; m.customProgramCacheKey = () => "sektorowka"; plaska.material = m;
  // ludzie pod płótnem i tuż przy brzegach — dłonie w górze (tylko ci, których płótno już minęło)
  const ludzie: { x: number; y: number; z: number; v: number }[] = [], M = new THREE.Matrix4(), q = new THREE.Vector3(), d = new THREE.Vector3(); let zebrane = false; const zbierz = () => { zebrane = true; stadion.traverse((x) => { const im = x as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice3d:")) return; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); q.setFromMatrixPosition(M); d.copy(q).sub(pocz); const u = d.dot(R), v = d.dot(U); if (Math.abs(u) < W / 2 + 0.5 && v > -0.9 && v < H + 0.5 && Math.abs(q.y - pocz.y - v * U.y) < 4) ludzie.push({ x: q.x, y: q.y, z: q.z, v: v / H }); } }); };
  let t = 0, kon: number | undefined, etap = -1, zyje = false;
  const pozy = (r: number) => { const e = Math.round(r * 6); if (e === etap) return; const nizej = e < etap; etap = e; const pod = ludzie.filter((l) => (zGory ? 1 - l.v : l.v) <= e / 6 + 0.03); if (nizej) { pozaTrzymania(stadion, ludzie.filter((l) => !pod.includes(l)), false); } else pozaTrzymania(stadion, pod, true); };
  return { mesh: plaska, rozmiar: [W, H], normalna: N, stan: () => uR.value, krok(dt, pokaz) {
    if (pokaz && !zyje) { zyje = true; t = 0; kon = undefined; if (!zebrane) zbierz(); } if (!zyje) return (plaska.visible = false); t += dt; if (pokaz) kon = undefined; else kon = (kon ?? 0) + dt;
    uR.value = rozwiniecie(t, kon); pozy(uR.value); if (kon !== undefined && uR.value <= 0.001) { zyje = false; pozy(0); } return (plaska.visible = zyje); } };
}
