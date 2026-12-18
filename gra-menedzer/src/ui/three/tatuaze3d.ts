// Tatuaże na przedramionach modelu 3D (pole ParametryTwarzy.tatuaze: 1 — jedna ręka, 2 — obie; dziś tylko z danych
// realnych osób, twarzParametry). Wzory są GENEROWANE z DNA osoby (gałązka, róża wiatrów, fale, góry, figury, delikatne
// linie) — nigdy kopie prawdziwych tatuaży; atrament stonowany (grafitowo-niebieski, mnożony przez skórę, więc na ciemnej
// karnacji widać go słabiej — jak w rzeczywistości).
// Technika zgodna z iOS (limit 16 atrybutów wierzchołka): BEZ nowych atrybutów — współrzędne na ręce liczone w shaderze
// z istniejącego `position` (poza wiązania siatki „Przedramie”): oś przedramienia z PCA wierzchołków każdej ręki, kąt wokół
// osi i odległość od łokcia → UV naklejki. Jedna mała tekstura z canvas 2D (256×512) na osobę; brak WebGL2 nie przeszkadza
// (GLSL ES 1.0: osobne uniformy na stronę zamiast indeksowania tablic). Podpięcie: twarzModelu.ustawTwarz (mecz, studio,
// szatnia, ceremonie — każda postać z modelu piłkarza).
import * as THREE from "three";
import { losDna } from "../../engine/dna";

interface OsRęki { c: THREE.Vector3; a: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3; dl: number; r: number }
const osieGeometrii = new WeakMap<THREE.BufferGeometry, [OsRęki | null, OsRęki | null]>();

/** Oś przedramienia (strona +x i −x) z PCA wierzchołków siatki w pozie wiązania — liczona raz na geometrię. */
function osieRąk(geo: THREE.BufferGeometry): [OsRęki | null, OsRęki | null] {
  const jest = osieGeometrii.get(geo); if (jest) return jest;
  const poz = geo.getAttribute("position") as THREE.BufferAttribute | undefined;
  const wynik: [OsRęki | null, OsRęki | null] = [null, null];
  if (poz) for (const [i, zn] of [[0, 1], [1, -1]] as const) {
    const pk: THREE.Vector3[] = [];
    for (let k = 0; k < poz.count; k++) { const x = poz.getX(k); if (x * zn > 0.02) pk.push(new THREE.Vector3(x, poz.getY(k), poz.getZ(k))); }
    if (pk.length < 12) continue;
    const c = pk.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pk.length);
    // macierz kowariancji + iteracja potęgowa → kierunek główny (oś przedramienia)
    const m = [0, 0, 0, 0, 0, 0]; // xx xy xz yy yz zz
    for (const p of pk) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; m[0] += dx * dx; m[1] += dx * dy; m[2] += dx * dz; m[3] += dy * dy; m[4] += dy * dz; m[5] += dz * dz; }
    let a = new THREE.Vector3(zn, -1, 0.5).normalize();
    for (let it = 0; it < 24; it++) a = new THREE.Vector3(m[0] * a.x + m[1] * a.y + m[2] * a.z, m[1] * a.x + m[3] * a.y + m[4] * a.z, m[2] * a.x + m[4] * a.y + m[5] * a.z).normalize();
    if (a.y > 0) a.negate(); // od łokcia (wyżej) do nadgarstka (niżej)
    let lo = Infinity, hi = -Infinity; for (const p of pk) { const t = p.clone().sub(c).dot(a); lo = Math.min(lo, t); hi = Math.max(hi, t); }
    c.addScaledVector(a, (lo + hi) / 2);
    const dl = hi - lo;
    // promień: średnia odległość od osi w środkowej części
    let sr = 0, n = 0; for (const p of pk) { const d = p.clone().sub(c); const t = d.dot(a); if (Math.abs(t) < dl * 0.3) { sr += d.addScaledVector(a, -t).length(); n++; } }
    const r = n ? sr / n : 0.04;
    // „u” = strona zewnętrzna-górna przedramienia (tam patrzy kamera TV i widz), „v” — prostopadle
    const u = new THREE.Vector3(zn, 0.6, 0.8); u.addScaledVector(a, -u.dot(a)).normalize();
    const v = new THREE.Vector3().crossVectors(a, u).normalize();
    wynik[i] = { c, a, u, v, dl, r: Math.max(0.02, r) };
  }
  osieGeometrii.set(geo, wynik);
  return wynik;
}

// ——— generator wzorów (canvas 2D, bez ctx.filter — nieobsługiwany w starszym Safari iOS) ———
const W = 256, H = 512, POL = W / 2;
type Ctx = CanvasRenderingContext2D;
type R = () => number;

function galazka(x: Ctx, cx: number, y0: number, y1: number, r: R) {
  const wyg = (r() - 0.5) * 30;
  x.beginPath(); x.moveTo(cx, y0); x.quadraticCurveTo(cx + wyg, (y0 + y1) / 2, cx - wyg * 0.3, y1); x.stroke();
  const n = 4 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.4), y = y0 + (y1 - y0) * t, px = cx + wyg * 2 * t * (1 - t) - wyg * 0.3 * t * t, str = i % 2 ? 1 : -1;
    x.save(); x.translate(px, y); x.rotate(str * (0.7 + r() * 0.4) - 0.2); x.beginPath(); x.ellipse(str * 9, 0, 10, 4, 0, 0, Math.PI * 2);
    if (r() < 0.5) x.fill(); else x.stroke(); x.restore();
  }
}
function rozaWiatrow(x: Ctx, cx: number, cy: number, s: number, r: R) {
  x.beginPath(); x.arc(cx, cy, s, 0, Math.PI * 2); x.stroke();
  const ram = r() < 0.5 ? 8 : 4;
  for (let i = 0; i < ram; i++) {
    const a = (i / ram) * Math.PI * 2, d = i % 2 && ram === 8 ? s * 0.55 : s * 0.92, b = a + Math.PI / ram, e = a - Math.PI / ram;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); x.lineTo(cx + Math.cos(b) * s * 0.18, cy + Math.sin(b) * s * 0.18);
    x.lineTo(cx, cy); x.lineTo(cx + Math.cos(e) * s * 0.18, cy + Math.sin(e) * s * 0.18); x.closePath();
    if (i % 2 === 0) x.fill(); else x.stroke();
  }
}
function fale(x: Ctx, cx: number, cy: number, s: number, r: R) {
  const ile = 2 + Math.floor(r() * 2), okres = 18 + r() * 10;
  for (let k = 0; k < ile; k++) {
    x.beginPath();
    for (let i = -s; i <= s; i += 2) { const y = cy + k * 11 - ile * 5 + Math.sin((i / okres) * Math.PI * 2 + k) * 5; if (i === -s) x.moveTo(cx + i, y); else x.lineTo(cx + i, y); }
    x.stroke();
  }
}
function gory(x: Ctx, cx: number, cy: number, s: number, r: R) {
  x.beginPath(); x.arc(cx, cy, s, 0, Math.PI * 2); x.stroke();
  x.save(); x.beginPath(); x.arc(cx, cy, s - 2, 0, Math.PI * 2); x.clip();
  const n = 3 + Math.floor(r() * 2);
  x.beginPath(); x.moveTo(cx - s, cy + s * 0.35);
  for (let i = 0; i < n; i++) { const xa = cx - s + ((i + 0.5) / n) * 2 * s; x.lineTo(xa, cy - s * (0.15 + r() * 0.45)); x.lineTo(cx - s + ((i + 1) / n) * 2 * s, cy + s * (0.15 + r() * 0.2)); }
  x.stroke();
  x.beginPath(); x.arc(cx + s * (r() - 0.5) * 0.8, cy - s * 0.55, s * 0.13, 0, Math.PI * 2); x.fill(); // słońce / księżyc
  x.restore();
}
function figury(x: Ctx, cx: number, cy: number, s: number, r: R) {
  x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * 0.62, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s * 0.62, cy); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(cx, cy - s * 0.55); x.lineTo(cx + s * 0.34, cy); x.lineTo(cx, cy + s * 0.55); x.lineTo(cx - s * 0.34, cy); x.closePath();
  if (r() < 0.5) x.fill(); else x.stroke();
  for (const [dx, dy] of [[0, -1.25], [0, 1.25], [0.85, 0], [-0.85, 0]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, 2.2, 0, Math.PI * 2); x.fill(); }
}
function linia(x: Ctx, cx: number, y0: number, y1: number, r: R) {
  x.beginPath(); x.moveTo(cx, y0); x.lineTo(cx, y1); x.stroke();
  const krok = 14 + r() * 10;
  for (let y = y0 + krok; y < y1 - 4; y += krok) { x.beginPath(); if (r() < 0.5) x.arc(cx, y, 2.6, 0, Math.PI * 2); else { x.moveTo(cx - 6, y); x.lineTo(cx + 6, y); } r() < 0.5 ? x.fill() : x.stroke(); }
}

// ——— 2.1.10: motywy wybierane w kreatorze (własne, proste wzory — żadnych kopii cudzych tatuaży) ———
export type MotywTat = "geometryczny" | "napis" | "gwiazda" | "roza";
const SLOWA = ["Rodzina", "Wiara", "Do końca", "Mama", "Siła", "Honor", "Zawsze razem", "Pokora"];
function gwiazda(x: Ctx, cx: number, cy: number, s: number, r: R) {
  const gw = (px: number, py: number, R0: number, wyp: boolean) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? R0 * 0.42 : R0; const qx = px + Math.cos(a) * d, qy = py + Math.sin(a) * d; if (i) x.lineTo(qx, qy); else x.moveTo(qx, qy); } x.closePath(); if (wyp) x.fill(); else x.stroke(); };
  gw(cx, cy, s, false); gw(cx, cy, s * 0.55, r() < 0.5);
  for (let i = 0; i < 3; i++) gw(cx + (r() - 0.5) * s * 1.6, cy - s * (1.05 + r() * 0.35), s * (0.14 + r() * 0.08), true);
}
function roza(x: Ctx, cx: number, cy: number, s: number, r: R) {
  // kwiat: spirala płatków + łodyga z dwoma liśćmi
  x.beginPath(); for (let a = 0; a < Math.PI * 5.2; a += 0.12) { const d = s * 0.08 + (a / (Math.PI * 5.2)) * s * 0.52; const px = cx + Math.cos(a) * d, py = cy - s * 0.25 + Math.sin(a) * d * 0.85; if (a) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke();
  for (const st of [-1, 1]) { x.beginPath(); x.ellipse(cx + st * s * 0.42, cy - s * 0.2, s * 0.22, s * 0.42, st * 0.35, 0, Math.PI * 2); x.stroke(); }
  x.beginPath(); x.moveTo(cx, cy + s * 0.3); x.quadraticCurveTo(cx + s * 0.15 * (r() - 0.5), cy + s * 0.75, cx, cy + s * 1.15); x.stroke();
  for (const st of [-1, 1]) { x.save(); x.translate(cx, cy + s * (st < 0 ? 0.62 : 0.85)); x.rotate(st * 0.8); x.beginPath(); x.ellipse(st * s * 0.18, 0, s * 0.2, s * 0.08, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
}
function geometryczny(x: Ctx, cx: number, cy: number, s: number, r: R) {
  figury(x, cx, cy, s * 0.75, r);
  x.beginPath(); x.moveTo(cx - s, cy + s * 0.95); x.lineTo(cx + s, cy + s * 0.95); x.moveTo(cx - s, cy - s * 0.95); x.lineTo(cx + s, cy - s * 0.95); x.stroke();
  for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(cx + i * s * 0.28, cy + s * 0.95); x.lineTo(cx + i * s * 0.28 + s * 0.14, cy + s * 1.15); x.lineTo(cx + i * s * 0.28 + s * 0.28, cy + s * 0.95); x.stroke(); }
}
function napis(x: Ctx, cx: number, cy: number, s: number, r: R, pion: boolean) {
  const t = SLOWA[Math.floor(r() * SLOWA.length)];
  x.save(); x.translate(cx, cy); if (pion) x.rotate(Math.PI / 2);
  let fs = s * 0.7; x.font = `italic 600 ${fs}px Georgia, "Times New Roman", serif`; const sz = x.measureText(t).width, max = pion ? s * 3.6 : s * 1.9; if (sz > max) { fs *= max / sz; x.font = `italic 600 ${fs}px Georgia, "Times New Roman", serif`; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 0, 0);
  x.beginPath(); x.moveTo(-Math.min(sz, max) * 0.45, fs * 0.62); x.lineTo(Math.min(sz, max) * 0.45, fs * 0.62); x.lineWidth = Math.max(1.4, fs * 0.05); x.stroke(); x.restore();
}
/** Jeden motyw w polu (cx, cy, s — promień); `pion` — napis wzdłuż kończyny. */
export function rysujMotyw(x: Ctx, m: MotywTat, cx: number, cy: number, s: number, r: R, pion = false) {
  if (m === "napis") napis(x, cx, cy, s, r, pion); else if (m === "gwiazda") gwiazda(x, cx, cy, s, r); else if (m === "roza") roza(x, cx, cy, s, r); else geometryczny(x, cx, cy, s, r);
}

/** Kompozycja na jednej ręce: 1–3 motywy ułożone wzdłuż przedramienia (część przy łokciu zostaje pusta — pod rękawem). */
function rysujReke(x: Ctx, x0: number, r: R, gesto: boolean, motyw?: MotywTat | null, wielkosc = 1) {
  const cx = x0 + POL / 2;
  const y0 = H * 0.34, y1 = H * 0.9; // v=0 łokieć, v=1 nadgarstek
  if (motyw) { // 2.1.10: motyw z kreatora — jeden wzór, wielkość 0–2
    const sk = [0.55, 0.78, 1][wielkosc] ?? 0.78, ys = (y0 + y1) / 2, s = POL * 0.36 * sk; x.lineWidth = 2.6 + wielkosc * 0.6;
    rysujMotyw(x, motyw, cx, ys, s, r, true); return;
  }
  const ile = gesto ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 2);
  const h = (y1 - y0) / ile;
  const motywy = [galazka, rozaWiatrow, fale, gory, figury, linia];
  for (let i = 0; i < ile; i++) {
    const ya = y0 + i * h, yb = ya + h, ys = (ya + yb) / 2, s = Math.min(POL * 0.32, h * 0.36);
    x.lineWidth = 2.4 + r() * 1.4;
    const m = motywy[Math.floor(r() * motywy.length)];
    if (m === galazka || m === linia) m(x, cx + (r() - 0.5) * 10, ya + 8, yb - 8, r);
    else (m as (x: Ctx, cx: number, cy: number, s: number, r: R) => void)(x, cx, ys, s, r);
  }
}

const tekstury = new Map<string, THREE.CanvasTexture>();
function teksturaTatuazy(dna: number, strony: [boolean, boolean], motyw?: MotywTat | null, wielkosc = 1): THREE.CanvasTexture | null {
  const k = `${dna}|${+strony[0]}${+strony[1]}|${motyw ?? ""}|${wielkosc}`;
  const jest = tekstury.get(k); if (jest) return jest;
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"); if (!x) return null;
  x.clearRect(0, 0, W, H); x.strokeStyle = "#000"; x.fillStyle = "#000"; x.lineCap = "round"; x.lineJoin = "round";
  const gesto = strony[0] && strony[1]; // dwie ręce w danych = zwykle więcej tuszu
  for (const i of [0, 1]) if (strony[i]) rysujReke(x, i * POL, losDna((dna ^ (0x9e3779b9 * (i + 1))) >>> 0), gesto, motyw, wielkosc);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  tekstury.set(k, t); if (tekstury.size > 24) { const s = tekstury.keys().next().value as string; tekstury.get(s)?.dispose(); tekstury.delete(s); }
  return t;
}

/** Strony z tatuażem: [ręka po stronie +x, ręka po stronie −x]. Jedna ręka — strona z DNA (stała dla osoby). */
export function stronyTatuazy(tatuaze: number, dna: number): [boolean, boolean] {
  if (tatuaze === 3) return [true, false]; // 2.0.0 edytor: tylko lewe przedramię (strona +x = lewa postaci)
  if (tatuaze === 4) return [false, true]; //  tylko prawe
  if (tatuaze >= 2) return [true, true];
  if (tatuaze === 1) return ((dna >>> 3) & 1) ? [true, false] : [false, true];
  return [false, false];
}

/**
 * Materiał skóry przedramion z tatuażami (klon `baza` — mapa i karnacja te same). null = brak tatuaży / brak geometrii.
 * Zwrócony materiał trzeba zwolnić razem z twarzą modelu (twarzModelu: lista „nowe”).
 */
export function materialZTatuazami(baza: THREE.Material, geo: THREE.BufferGeometry, tatuaze: number, dna: number, blakniecie = 0, motyw?: MotywTat | null, wielkosc = 1): THREE.Material | null {
  const strony = stronyTatuazy(tatuaze, dna);
  if (!strony[0] && !strony[1]) return null;
  const osie = osieRąk(geo);
  const mapa = teksturaTatuazy(dna, strony, motyw, wielkosc); if (!mapa) return null;
  const nm = baza.clone();
  const zrob = (o: OsRęki | null, wl: boolean) => {
    const os = o ?? { c: new THREE.Vector3(), a: new THREE.Vector3(0, -1, 0), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, 1), dl: 1, r: 0.04 };
    // szerokość naklejki (łuk) z proporcji tekstury: pół tekstury (128 px) ↔ łuk, wysokość (512 px) ↔ długość przedramienia
    const luk = Math.min(Math.PI * 2 * os.r * 0.98, os.dl * (POL / H));
    return { c: os.c, a: os.a, u: os.u, v: os.v, p: new THREE.Vector4(os.dl, os.r, wl && !!o ? 1 : 0, luk) };
  };
  const s0 = zrob(osie[0], strony[0]), s1 = zrob(osie[1], strony[1]);
  const un = {
    uTatMapa: { value: mapa }, uTatSila: { value: 1 - Math.max(0, Math.min(0.6, blakniecie)) }, // 2.0.0: wyblaknięcie z wiekiem (generator starzenia) uTatKolor: { value: new THREE.Color(0.2, 0.24, 0.29) }, // grafit z nutą granatu — stonowany, wyblakły tusz
    uTatC0: { value: s0.c }, uTatA0: { value: s0.a }, uTatU0: { value: s0.u }, uTatV0: { value: s0.v }, uTatP0: { value: s0.p },
    uTatC1: { value: s1.c }, uTatA1: { value: s1.a }, uTatU1: { value: s1.u }, uTatV1: { value: s1.v }, uTatP1: { value: s1.p },
  };
  nm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, un);
    sh.vertexShader = "varying vec3 vPozT;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vPozT = position;");
    sh.fragmentShader = `varying vec3 vPozT;
uniform sampler2D uTatMapa; uniform vec3 uTatKolor; uniform float uTatSila;
uniform vec3 uTatC0; uniform vec3 uTatA0; uniform vec3 uTatU0; uniform vec3 uTatV0; uniform vec4 uTatP0;
uniform vec3 uTatC1; uniform vec3 uTatA1; uniform vec3 uTatU1; uniform vec3 uTatV1; uniform vec4 uTatP1;
` + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  {
    bool sP = vPozT.x > 0.0;
    vec3 tC = sP ? uTatC0 : uTatC1; vec3 tA = sP ? uTatA0 : uTatA1; vec3 tU = sP ? uTatU0 : uTatU1; vec3 tV = sP ? uTatV0 : uTatV1; vec4 tP = sP ? uTatP0 : uTatP1;
    vec3 tD = vPozT - tC; float tT = dot(tD, tA); vec3 tR = tD - tA * tT;
    vec2 tUV = vec2(atan(dot(tR, tV), dot(tR, tU)) * tP.y / tP.w + 0.5, tT / tP.x + 0.5);
    if (tP.z > 0.5 && tUV.x > 0.01 && tUV.x < 0.99 && tUV.y > 0.0 && tUV.y < 1.0) {
      float tAtr = texture2D(uTatMapa, vec2((sP ? 0.0 : 0.5) + tUV.x * 0.5, tUV.y)).a;
      diffuseColor.rgb *= mix(vec3(1.0), uTatKolor, tAtr * 0.8 * uTatSila);
    }
  }`);
  };
  nm.customProgramCacheKey = () => "tatuaze3d|" + (baza.type);
  nm.userData = { ...baza.userData, tatuaze: tatuaze };
  return nm;
}

/** 2.1.10: tekstura naklejki tatuażu (ramię, łydka, szyja) — jeden motyw w kolorze tuszu na przezroczystym tle (256×256). */
const naklejki = new Map<string, THREE.CanvasTexture>();
export function teksturaNaklejki(motyw: MotywTat | null, dna: number, wielkosc: number, pion: boolean): THREE.CanvasTexture | null {
  const r = losDna((dna ^ 0x51ed2110) >>> 0), m: MotywTat = motyw ?? (["geometryczny", "gwiazda", "roza", "napis"] as const)[Math.floor(r() * 4)];
  const k = `${m}|${dna}|${wielkosc}|${+pion}`; const jest = naklejki.get(k); if (jest) return jest;
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; const x = cv.getContext("2d"); if (!x) return null;
  x.clearRect(0, 0, 256, 256); x.strokeStyle = "#333c48"; x.fillStyle = "#333c48"; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = 5;
  rysujMotyw(x, m, 128, 128, 74, r, pion);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  naklejki.set(k, t); if (naklejki.size > 24) { const s = naklejki.keys().next().value as string; naklejki.get(s)?.dispose(); naklejki.delete(s); }
  return t;
}
