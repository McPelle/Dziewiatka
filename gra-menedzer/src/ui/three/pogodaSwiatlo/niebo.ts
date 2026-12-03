// Niebo studia pogody i światła: kopuła wokół kamery (1 wywołanie, rysowana na dalekiej płaszczyźnie po bryłach — piksele
// zasłonięte trybunami odrzuca test głębi), gradient z wysokości słońca (dzień, złota godzina, zmierzch cywilny, noc),
// proceduralne chmury (fbm na płaszczyźnie chmur, pokrycie z zachmurzenia generatora pogody, dryf z wiatrem, srebrzyste
// brzegi pod słońce, ciemne podstawy przy deszczu), tarcza słońca i poświata, gwiazdy przy pogodnej nocy, łuna miasta
// i jupiterów na niskich chmurach. Wszystko z planu (DNA dnia) — bez losowania.
import * as THREE from "three";
import type { PlanPogodySwiatla } from "./plan";

export interface KoloryNieba { zenit: THREE.Color; horyzont: THREE.Color; slonce: THREE.Color; chmury: THREE.Color; podstawa: THREE.Color; luna: THREE.Color }

const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

/** Barwy nieba z planu (wartości liniowe; horyzont = też kolor mgły sceny). */
export function koloryNieba(p: PlanPogodySwiatla): KoloryNieba {
  const w = p.wysSt, z = p.zachm;
  let zenit: THREE.Color, horyzont: THREE.Color;
  if (w > 14) { const t = Math.min(1, (w - 14) / 30); zenit = mix("#3566b8", "#2a62c2", t); horyzont = mix("#c9d9ea", "#b8d2ee", t); }
  else if (w > 3) { const t = (w - 3) / 11; zenit = mix("#2f4e96", "#3566b8", t); horyzont = mix("#f2a86c", "#c9d9ea", t); }
  else if (w > -6) { const t = (w + 6) / 9; zenit = mix("#0e1834", "#2f4e96", t); horyzont = mix("#3e3456", "#f2a86c", t); }
  else { const t = Math.max(0, (w + 18) / 12); zenit = mix("#010208", "#0e1834", t * 0.6); horyzont = mix("#070b18", "#3e3456", t * 0.5); }
  // zachmurzenie: szary welon (dzień jasnoszary, zmierzch sinoszary, noc grafitowa)
  const szary = w > 14 ? "#a3abb3" : w > 3 ? "#9a969c" : w > -6 ? "#4c4b59" : "#10131b";
  const szaryH = w > 14 ? "#c3c8cc" : w > 3 ? "#b4a8a2" : w > -6 ? "#5d5560" : "#151923";
  zenit.lerp(new THREE.Color(szary), z * z * 0.9); horyzont.lerp(new THREE.Color(szaryH), z * 0.8);
  if (p.pogoda === "mgla") { const m = new THREE.Color(w > 3 ? "#b9c0c5" : w > -6 ? "#6c6a72" : "#1d222c"); zenit.lerp(m, 0.75); horyzont.lerp(m, 0.9); }
  const sl = new THREE.Color(1, 0.55 + 0.4 * Math.pow(Math.max(0, Math.min(1, w / 40)), 0.6), 0.28 + 0.62 * Math.pow(Math.max(0, Math.min(1, w / 40)), 0.8));
  const chmury = w > 14 ? mix("#f4f6f8", "#9ea6ae", z * z) : w > 3 ? mix("#ffd9b0", "#8e8a8e", z) : w > -6 ? mix("#d98a6a", "#3a3946", z) : new THREE.Color("#1a1e28");
  const podstawa = chmury.clone().multiplyScalar(p.opad.rodzaj !== "brak" ? 0.42 : 0.62);
  // łuna: miasto (pomarańczowa, sód) + jupitery (biała) na niskich chmurach po zmroku
  const luna = new THREE.Color(0, 0, 0);
  if (w < 0) { luna.add(new THREE.Color("#3a2414").multiplyScalar(0.6 + z)); if (p.jupitery.wlaczone) luna.add(new THREE.Color("#5c5a52").multiplyScalar(p.jupitery.moc * (0.4 + z))); }
  return { zenit, horyzont, slonce: sl, chmury, podstawa, luna };
}

const VERT = /* glsl */ `
varying vec3 vKier;
void main() {
  vKier = normalize(position);
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 500.0, 1.0);
  gl_Position = p.xyww; // daleka płaszczyzna: rysowane tylko tam, gdzie nic nie zasłania
}`;

const FRAG = (oktawy: number) => /* glsl */ `
uniform vec3 uZenit, uHoryzont, uSlonceKol, uChmury, uPodstawa, uLuna, uSlonce;
uniform float uZachm, uCzas, uGwiazdy, uSilaSlonca, uZiarno, uMgla;
uniform vec2 uWiatr;
varying vec3 vKier;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.0, w = 0.5; for (int i = 0; i < ${oktawy}; i++) { a += sz(p) * w; p = mat2(1.6, 1.2, -1.2, 1.6) * p; w *= 0.5; } return a; }
void main() {
  vec3 d = normalize(vKier);
  float y = max(d.y, 0.0);
  // gradient: zenit → horyzont (krzywa jak rozpraszanie Rayleigha — szybkie rozjaśnienie tuż nad horyzontem)
  vec3 kol = mix(uHoryzont, uZenit, pow(y, 0.45));
  float cs = max(dot(d, uSlonce), 0.0);
  // poświata wokół słońca (Mie) — słabnie pod chmurami
  kol += uSlonceKol * (pow(cs, 8.0) * 0.35 + pow(cs, 64.0) * 0.6) * uSilaSlonca * (1.0 - uZachm * 0.85);
  // chmury: płaszczyzna na ~1,5 km, rzut z kierunku patrzenia; dryf z wiatrem
  vec2 pc = d.xz / max(d.y + 0.06, 0.06) * 0.55 + uZiarno * 37.0 + uWiatr * uCzas * 0.0022;
  float n = fbm(pc);
  float pokr = smoothstep(1.0 - uZachm - 0.12, 1.0 - uZachm + 0.32, n);
  pokr = max(pokr, smoothstep(0.82, 1.0, uZachm) * (0.75 + 0.25 * n)); // zachmurzenie całkowite: jednolity pułap z fakturą
  float gr = clamp((n - (1.0 - uZachm)) * 2.2, 0.0, 1.0); // „grubość” chmury — ciemniejsza podstawa
  vec3 kc = mix(uChmury, uPodstawa, gr * 0.8 + uZachm * 0.25);
  kc += uSlonceKol * pow(cs, 6.0) * (1.0 - gr) * 0.6 * uSilaSlonca; // srebrzyste brzegi pod słońce
  kc += uLuna * (0.5 + 0.5 * y);
  float zanik = smoothstep(0.0, 0.18, d.y); // przy horyzoncie chmury giną w zamgleniu
  kol = mix(kol, kc, pokr * zanik);
  // tarcza słońca (gdy nad horyzontem i przez luki w chmurach)
  float tarcza = smoothstep(0.99985, 0.99995, cs) * step(0.0, uSlonce.y + 0.01);
  kol += uSlonceKol * tarcza * 18.0 * (1.0 - pokr) * uSilaSlonca;
  // gwiazdy: pogodna noc, deterministyczna siatka kierunków
  if (uGwiazdy > 0.0 && d.y > 0.05) { vec2 g = d.xz / (d.y + 0.3) * 160.0; vec2 c = floor(g); float r = h2(c + 7.0);
    float st = step(0.985, r) * smoothstep(0.42, 0.0, length(fract(g) - 0.5 - (h2(c) - 0.5) * 0.4)) * (0.6 + 0.4 * sin(uCzas * (2.0 + r * 3.0) + r * 40.0));
    kol += vec3(0.9, 0.92, 1.0) * st * uGwiazdy * (1.0 - pokr) * smoothstep(0.05, 0.25, d.y); }
  // pod horyzontem: kolor mgły (ziemia za stadionem i tak zasłonięta)
  kol = mix(kol, uHoryzont, smoothstep(0.02, -0.08, d.y));
  kol = mix(kol, uHoryzont, uMgla);
  gl_FragColor = vec4(kol, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface Niebo { mesh: THREE.Mesh; kolory: KoloryNieba; aktualizuj: (czas: number) => void }

/** Kopuła nieba (zastępuje scena.background). `oktawy` — z profilu jakości (telefon 3, komputer 5). */
export function zbudujNiebo(scena: THREE.Scene, p: PlanPogodySwiatla, oktawy = p.profil.oktawy): Niebo {
  const k = koloryNieba(p);
  const wiatrMs = p.wiatr.kmh / 3.6;
  const U = {
    uZenit: { value: k.zenit }, uHoryzont: { value: k.horyzont }, uSlonceKol: { value: k.slonce }, uChmury: { value: k.chmury }, uPodstawa: { value: k.podstawa }, uLuna: { value: k.luna },
    uSlonce: { value: p.slonce.kier.clone() }, uZachm: { value: p.zachm }, uCzas: { value: 0 }, uZiarno: { value: p.chmuryZiarno },
    uGwiazdy: { value: p.wysSt < -8 && p.zachm < 0.55 && p.pogoda === "slonce" ? 1 - p.zachm : 0 },
    uSilaSlonca: { value: Math.max(0, Math.min(1, (p.wysSt + 3) / 8)) }, uMgla: { value: p.pogoda === "mgla" ? Math.min(0.85, p.mgla.gestosc) : 0 },
    uWiatr: { value: new THREE.Vector2(p.wiatr.kier[0] * wiatrMs, p.wiatr.kier[1] * wiatrMs) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG(Math.max(2, Math.min(6, oktawy))), side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.name = "nieboStudia"; mesh.frustumCulled = false; mesh.renderOrder = 900; // po bryłach nieprzezroczystych (wczesne odrzucenie)
  scena.add(mesh);
  (scena.background as THREE.Texture | null)?.dispose?.(); scena.background = null;
  if (scena.fog instanceof THREE.Fog) scena.fog.color.copy(k.horyzont);
  return { mesh, kolory: k, aktualizuj: (czas) => { U.uCzas.value = czas; } };
}
