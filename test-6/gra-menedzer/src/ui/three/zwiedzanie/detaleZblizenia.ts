// Zwiedzanie stadionu: szczegóły dociągane dopiero przy zbliżeniu (poziom szczegółów — LOD), żeby z daleka iPhone
// rysował tylko lekki stadion:
// – źdźbła trawy 3D (jedno wywołanie rysowania, instancje) w łacie wokół miejsca, na które patrzy kamera, gdy jest nisko
//   nad murawą: pasy koszenia (wzór i liczba pasów jak w zasoby/murawa.ts), zużycie (pola bramkowe, środek) z danych
//   klubu (zuzycieMurawy), wiatr; łata przesuwa się skokami o okres kafla, więc źdźbła nie „pływają”
// – na lekkiej grafice (iPhone) przy zbliżeniu boisko dostaje murawę PBR (zasoby/murawa.ts) zamiast tekstury z canvasu,
//   po oddaleniu wraca tania (materiał zostaje w pamięci — kompiluje się raz)
import * as THREE from "three";
import { glslLinii, GLSL_POL_LINII } from "../liniiBoiska";
import { DL, SZ } from "../trybuny3d";
import { materialMurawy, parametryMurawy, wariantKoszenia, type WzorKoszenia } from "../zasoby/murawa";

const WZOR: Record<WzorKoszenia, number> = { brak: 0, pasy: 1, kratka: 2, kola: 3, ukos: 4, szachownica: 5, romby: 6, pasyWzdluz: 7 };

const VS = `
uniform vec3 uPilka;
uniform vec2 uWiatr;
uniform vec2 uPol;
float sdRamka(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
${glslLinii()}
attribute vec3 aOff;
uniform vec3 uSrodek; uniform float uR; uniform float uCzas; uniform vec2 uPole; uniform float uPasy; uniform float uWzor; uniform float uZuz; uniform float uWys;
varying float vFarba; varying float vT; varying float vJ; varying float vPas; varying float vZuz;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 wp = uSrodek.xz + aOff.xy;
  float r = h21(floor(wp * 53.0) + aOff.z);
  float dist = distance(wp, cameraPosition.xz);
  float fade = 1.0 - smoothstep(uR * 0.55, uR, dist);
  float naPolu = step(abs(wp.x), uPole.x + 2.0) * step(abs(wp.y), uPole.y + 1.5);
  // zużycie: pola bramkowe i karne (bramkarze, stałe fragmenty) oraz środek boiska
  float bramk = smoothstep(uPole.x - 9.0, uPole.x - 1.0, abs(wp.x)) * (1.0 - smoothstep(5.0, 12.0, abs(wp.y)));
  float srod = 1.0 - smoothstep(1.5, 6.0, length(wp));
  float zuz = clamp(uZuz * 1.7 * max(bramk, srod * 0.7) * (0.6 + 0.8 * h21(floor(wp * 1.7))), 0.0, 0.92);
  float nad = 1.0 - smoothstep(0.13, 0.28, uPilka.y);
  float styk = nad * (1.0 - smoothstep(0.05, 0.145, distance(uPilka.xz, wp)));
  fade *= 1.0 - smoothstep(3.0, 6.0, cameraPosition.y);
  float h = (1.0 - 0.82 * styk) * uWys * (0.65 + 0.7 * r) * fade * naPolu * (1.0 - zuz * 0.8);
  float ang = r * 6.2831;
  vec2 dirB = vec2(cos(ang), sin(ang));
  float w = 0.011 + 0.008 * h21(wp * 7.1);
  vec3 p = position;
  vec3 wpos = vec3(wp.x + dirB.x * p.x * w, 0.009 + p.y * h, wp.y + dirB.y * p.x * w);
  float wiatr = sin(uCzas * 1.6 + wp.x * 0.7 + wp.y * 0.45) * 0.5 + 0.6;
  wpos.xz += (vec2(-dirB.y, dirB.x) * (0.2 + 0.25 * r) + uWiatr * wiatr * 0.35) * p.y * p.y * h;
  // pasy koszenia: pasy wzdłuż długości boiska, kratka, ukos
  float szer = 2.0 * uPole.x / max(uPasy, 1.0);
  float sx = floor((wp.x + uPole.x) / szer), sz = floor((wp.y + uPole.y) / szer);
  float pas = mod(sx, 2.0);
  if (uWzor > 1.5 && uWzor < 2.5) pas = mod(sx + sz, 2.0);
  if (uWzor > 3.5 && uWzor < 4.5) pas = mod(floor((wp.x + wp.y) / szer), 2.0);
  if (uWzor > 4.5 && uWzor < 5.5) pas = mod(sx + sz, 2.0);
  if (uWzor > 5.5 && uWzor < 6.5) pas = mod(floor((wp.x + wp.y) / szer) + floor((wp.x - wp.y) / szer), 2.0);
  if (uWzor > 6.5) pas = mod(floor((wp.y + uPole.y) / (2.0 * uPole.y / max(2.0, floor(uPasy * 0.5)))), 2.0);
  if (uWzor > 2.5 && uWzor < 3.5) pas = mod(floor(length(wp) / szer), 2.0);
  if (uWzor < 0.5) pas = 0.5;
  vFarba = 1.0 - smoothstep(${GLSL_POL_LINII} - 0.008, ${GLSL_POL_LINII} + 0.006, sdLinie(wp));
  vT = p.y; vJ = r; vPas = pas; vZuz = zuz;
  gl_Position = projectionMatrix * viewMatrix * vec4(wpos, 1.0);
}`;
const FS = `
uniform vec3 uKol; uniform vec3 uSwiatlo;
varying float vFarba; varying float vT; varying float vJ; varying float vPas; varying float vZuz;
void main() {
  vec3 c = uKol * (0.5 + 0.75 * vT) * (0.82 + 0.36 * vJ);
  c *= mix(0.86, 1.16, vPas);
  c = mix(c, vec3(0.42, 0.36, 0.2) * (0.7 + 0.5 * vT), vZuz * 0.85);
  c = mix(c, vec3(0.7 + 0.18 * vT), vFarba);
  gl_FragColor = vec4(c * uSwiatlo, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface OpcjeDetali { nazwa: string; poziom: number; zuzycie: number; snieg: boolean; sztuczna: boolean; lekka: boolean;
  mecz?: { pilka: THREE.Vector3; wiatr: THREE.Vector2; wysokoscMm?: number; kompakt: boolean };
}
export interface DetaleZblizenia {
  /** co klatkę (kamera) */ aktualizuj: (cam: THREE.PerspectiveCamera, t: number, wl?: boolean) => void;
  /** jasność trawy wg pory (dzień / wieczór / noc pod reflektorami) */ pora: (p: "dzien" | "wieczor" | "noc") => void;
  stan: () => { trawa: boolean; murawaPBR: boolean; zdzbla: number };
  /** materiał murawy, który akurat nie wisi w scenie (scena zwalnia tylko swoje) */ zwolnij: () => void;
}

export function detaleZblizenia(grupa: THREE.Group, o: OpcjeDetali): DetaleZblizenia {
  const T = 2; // okres kafla (m)
  const R = o.mecz ? (o.mecz.kompakt ? 4 : 6) : o.lekka ? 5.5 : 8, naKafel = o.mecz ? (o.mecz.kompakt ? 580 : 920) : o.lekka ? 520 : 760; // ok. 130 / 190 źdźbeł na m² — gęsta darń tuż przed kamerą
  const kafle = Math.ceil((2 * R) / T) + (o.mecz ? 1 : 0), N = kafle * kafle * naKafel;
  const ko = wariantKoszenia(o.nazwa, o.poziom);
  // źdźbło: wąski trójkąt (podstawa x∈[-0.5,0.5], wierzchołek y=1)
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.1, 1, 0], 3));
  const off = new Float32Array(N * 3); let rs = 1234567;
  const los = () => ((rs = (rs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const wzor = Array.from({ length: naKafel }, () => [los() * T, los() * T, Math.floor(los() * 97)]);
  let i = 0;
  for (let a = 0; a < kafle; a++) for (let b = 0; b < kafle; b++) for (const w of wzor) { off[i++] = -(kafle*T/2) + a * T + w[0]; off[i++] = -(kafle*T/2) + b * T + w[1]; off[i++] = w[2]; }
  geo.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 3)); geo.instanceCount = N;
  const kol = new THREE.Color(o.sztuczna ? "#2f7a2a" : parametryMurawy(o.poziom).kol).multiplyScalar(1.15);
  const U = { uPol: { value: new THREE.Vector2(DL / 2, SZ / 2) },
    uPilka: { value: o.mecz?.pilka ?? new THREE.Vector3(0, 100, 0) },
    uWiatr: { value: o.mecz?.wiatr ?? new THREE.Vector2(0.5, 0.2) },
    uSrodek: { value: new THREE.Vector3() }, uR: { value: R }, uCzas: { value: 0 }, uPole: { value: new THREE.Vector2(DL / 2, SZ / 2) }, uPasy: { value: ko.pasy },
    uWzor: { value: WZOR[ko.wzor] }, uZuz: { value: o.sztuczna ? 0 : o.zuzycie }, uWys: { value: o.mecz?.wysokoscMm ? o.mecz.wysokoscMm / 1000 : o.sztuczna ? 0.04 : ko.wysokosc ? ko.wysokosc / 1000 : 0.022 + o.poziom * 0.0055 } /* wysokość koszenia: ze stanu murawy gracza (mm), inaczej wg ligi: Ekstraklasa ok. 2,5–3 cm, klasa B/C dłuższa */, uKol: { value: kol }, uSwiatlo: { value: new THREE.Color(1, 1, 1) } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, side: THREE.DoubleSide });
  const trawa = new THREE.Mesh(geo, mat); trawa.frustumCulled = false; trawa.visible = false; trawa.name = "trawa-zblizenia"; trawa.userData.bezKolizji = true;
  if (!o.snieg) grupa.add(trawa);

  // boisko: tańszy materiał z budowy ↔ murawa PBR przy zbliżeniu (tylko na lekkiej grafice — pełna ma PBR od początku)
  let pole: THREE.Mesh | null = null;
  grupa.traverse((x) => { const m = x as THREE.Mesh; const p = (m.geometry as THREE.PlaneGeometry | undefined)?.parameters; if (!pole && m.isMesh && p && p.width === DL && p.height === SZ) pole = m; });
  const polePole = pole as THREE.Mesh | null;
  const tani = polePole?.material as THREE.Material | undefined;
  let pbr: THREE.Material | null = null, naPbr = false;
  const ustawPbr = (wl: boolean) => {
    if (!polePole || !o.lekka || o.snieg || wl === naPbr) return;
    if (wl && !pbr) pbr = materialMurawy({ poziom: o.poziom, ...ko, zuzycie: o.zuzycie, sztuczna: o.sztuczna, linie: true, wymiary: [DL, SZ], ziarno: 77, proste: true });
    polePole.material = wl ? pbr! : tani!; naPbr = wl;
  };
  const sr = new THREE.Vector3(), kier = new THREE.Vector3();
  return {
    aktualizuj(cam, t, wl = true) {
      if (!wl) { trawa.visible = false; return; }
      const wys = cam.position.y; // nad murawą (y = 0)
      const blisko = wys < 6 && Math.abs(cam.position.x) < DL / 2 + 25 && Math.abs(cam.position.z) < SZ / 2 + 25;
      trawa.visible = blisko && !o.snieg && (!o.mecz ||
        (Math.abs(cam.position.x) < DL / 2 + R + 2 && Math.abs(cam.position.z) < SZ / 2 + R + 1.5));
      ustawPbr(wys < 28 && Math.abs(cam.position.x) < DL + 40);
      if (!trawa.visible) return;
      if (o.mecz) {
        // Najbliższy środek kafla. Pełny margines 1 m ukrywa wymianę instancji na obrzeżu.
        U.uSrodek.value.set(Math.round(cam.position.x / T)*T, 0, Math.round(cam.position.z / T)*T);
        U.uCzas.value = t;
        return;
      }
      cam.getWorldDirection(kier); kier.y = 0; if (kier.lengthSq() > 1e-6) kier.normalize();
      sr.copy(cam.position).addScaledVector(kier, R * 0.55); // łata przed kamerą — tam, gdzie patrzymy
      U.uSrodek.value.set(Math.floor(sr.x / T) * T, 0, Math.floor(sr.z / T) * T);
      U.uCzas.value = t;
    },
    pora(p) { U.uSwiatlo.value.setRGB(p === "noc" ? 0.62 : p === "wieczor" ? 0.85 : 1, p === "noc" ? 0.66 : p === "wieczor" ? 0.78 : 1, p === "noc" ? 0.7 : p === "wieczor" ? 0.66 : 1); },
    stan: () => ({ trawa: trawa.visible, murawaPBR: naPbr || (!o.lekka && !!polePole), zdzbla: N }),
    zwolnij: () => { const luzny = naPbr ? tani : pbr; try { luzny?.dispose(); } catch { /* */ } if (o.snieg) { geo.dispose(); mat.dispose(); } },
  };
}
