// Łańcuch obrazu meczu 3D (grafika 4K, etap 1) — jeden przebieg sceny i kilka tanich przebiegów ekranowych zamiast EffectComposera:
//  1. scena → cel HDR (HalfFloat, MSAA) z teksturą głębi;
//  2. okluzja otoczenia z samej głębi (½ rozdzielczości, bez drugiego rysowania sceny — siatki bramek i inne przezroczyste
//     materiały nie piszą głębi, więc nie robią „czarnych płyt” jak w GTAO three.js): cień pod butami, w zgięciach stroju, między
//     rzędami trybun;
//  3. blask źródeł światła (filtr dwustronny: 5 poziomów w dół i w górę) — szeroki i miękki, bez „halo” na koszulkach;
//  4. głębia ostrości w zbliżeniach (½ rozdzielczości, spirala o złotym kącie, wygładzenie krążka; granica ostrości liczona w pełnej
//     rozdzielczości) — ostry bohater, miękka trybuna jak z teleobiektywu;
//  5. złożenie: ekspozycja → krzywa filmowa → korekta barw pory i pogody (tv/obiektywTV.gradingTV) → winieta → sRGB;
//  6. wygładzenie krawędzi obrazu (włosy, siatki, trawa — to, czego MSAA nie łapie) i wyostrzenie poza krawędziami, na końcu ziarno.
// Wszystko w WebGL2. Poziom lekki (iPhone w przeglądarce): bez kroków 2 i 4, blask o 4 poziomach — patrz `OpcjeKompozytora`.
// Zgodność ze sceną: pola renderTarget1/2, setSize, setPixelRatio, render, dispose jak w EffectComposer; `blask` i `korekta.uniforms`
// (nas, win, gora, ton) jak dawne przebiegi — reszta sceny (ekspozycja zbliżeń, narzędzia) działa bez zmian.
import * as THREE from "three";
import { gradingTV, type GradingTV } from "./obiektywTV";

export interface OpcjeKompozytora {
  /** okluzja otoczenia z głębi */ ao: boolean;
  /** głębia ostrości w zbliżeniach */ dof: boolean;
  /** poziomy blasku (3–6) */ blask?: number;
  /** końcowe wygładzenie krawędzi i wyostrzenie (osobny przebieg) */ wygladz?: boolean;
  /** próbki okluzji: 1 — 8, 2 — 16 (ujęcia bliskie, komputer) */ jakoscAo?: 1 | 2;
  pora: "dzien" | "zlota" | "zmierzch" | "noc"; pogoda: string;
}

const WIERZ = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** Jak WIERZ + ekspozycja klatki: stała sceny × przysłona automatyczna (jasność kadru z FRAG_JAS). */
const WIERZ_EKSP = /* glsl */ `varying vec2 vUv; varying float vEksp; uniform float uEksp; uniform sampler2D tJas; uniform vec4 uAuto; uniform float uAutoG; // x — jasność odniesienia (ln), y — siła, z/w — granice; uAutoG — największa jasność całego kadru (ln)
void main(){ vUv = uv; vEksp = uEksp * (uAuto.y > 0.0 ? clamp(exp((uAuto.x - texture2D(tJas, vec2(0.5)).r) * uAuto.y), uAuto.z, max(uAuto.z, min(uAuto.w, exp(uAutoG - texture2D(tJas, vec2(0.5)).g)))) : 1.0); gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** Przysłona automatyczna jak w kamerze transmisji: średnia logarytmiczna jasności kadru z naciskiem na środek, wygładzona w czasie (cel 1 × 1). */
const FRAG_JAS = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform sampler2D tPop; uniform float uTempo; uniform highp sampler2D tGlebia; uniform vec2 uBliskoDaleko; uniform vec2 uBoh; // odległość bohatera ujęcia [m], waga pomiaru na nim (zbliżenia)
void main() { float s = 0.0, w = 0.0, sg = 0.0, wg = 0.0;
  for (int j = 0; j < 9; j++) for (int i = 0; i < 16; i++) { vec2 uv = (vec2(float(i), float(j)) + 0.5) / vec2(16.0, 9.0), d = (uv - 0.5) * vec2(1.8, 1.5); vec3 c = texture2D(tMapa, uv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); if (!(l >= 0.0 && l < 1.0e4)) continue; float v = exp(-3.0 * dot(d, d)), lg = log(min(l, 8.0) + 0.004); sg += lg * v; wg += v;
    if (uBoh.y > 0.0) { float z = uBliskoDaleko.x * uBliskoDaleko.y / (uBliskoDaleko.y - texture2D(tGlebia, uv).r * (uBliskoDaleko.y - uBliskoDaleko.x)), b = (z - uBoh.x) / (0.3 + 0.07 * uBoh.x), sk = smoothstep(1.12, 1.35, c.r / max(c.g, 1e-4)) * smoothstep(1.08, 1.3, c.g / max(c.b, 1e-4)); // operator mierzy światło na twarzy (barwa skóry), nie na trybunie w tle
      v *= mix(1.0, (0.02 + exp(-b * b)) * (0.25 + 4.0 * sk), uBoh.y); } s += lg * v; w += v; }
  vec2 a = vec2(s / max(w, 1e-3), sg / max(wg, 1e-3)), p = texture2D(tPop, vec2(0.5)).rg; gl_FragColor = vec4(uTempo >= 1.0 ? a : mix(p, a, uTempo), 0.0, 1.0); }`;

/** Okluzja otoczenia (horyzont w przekrojach, całka kosinusowa — Jimenez i in. 2016), normalna z głębi. R — okluzja, G — głębia. */
const FRAG_AO = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform highp sampler2D tGlebia; uniform vec2 uPx; uniform vec4 uRzut; uniform vec2 uBliskoDaleko; uniform float uPromien; uniform float uSkalaPx; uniform float uMaksPx;
const float PI = 3.14159265;
float glebia(vec2 uv) { float d = texture2D(tGlebia, uv).x; return uBliskoDaleko.x * uBliskoDaleko.y / (uBliskoDaleko.y - d * (uBliskoDaleko.y - uBliskoDaleko.x)); } // odległość wzdłuż osi kamery [m]
vec3 poz(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uRzut.xy * z, -z); }
void main() {
  float z = glebia(vUv); if (z > 420.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
  vec3 P = poz(vUv, z);
  // normalna z głębi: z każdej strony mniejsza różnica (bez fałszywych krawędzi na obrysach)
  vec2 dx = vec2(uPx.x, 0.0), dy = vec2(0.0, uPx.y);
  float zl = glebia(vUv - dx), zp = glebia(vUv + dx), zd = glebia(vUv - dy), zg = glebia(vUv + dy);
  vec3 ax = abs(zl - z) < abs(zp - z) ? P - poz(vUv - dx, zl) : poz(vUv + dx, zp) - P;
  vec3 ay = abs(zd - z) < abs(zg - z) ? P - poz(vUv - dy, zd) : poz(vUv + dy, zg) - P;
  vec3 V = normalize(-P); float niep = max(min(abs(zl - z), abs(zp - z)), min(abs(zd - z), abs(zg - z))) / (0.02 + z * uPx.y * uRzut.y * 8.0); // cienkie kosmyki, siatka: obaj sąsiedzi daleko — normalna niepewna
  vec3 N = normalize(mix(normalize(cross(ax, ay)), V, smoothstep(1.0, 3.0, niep)));
  float rPx = min(uPromien * uSkalaPx / z, uMaksPx); if (rPx < 1.2) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
  float szum = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), szum2 = fract(szum * 7.13 + 0.37);
  float suma = 0.0; const float KIER = float(KIERUNKI);
  for (int s = 0; s < KIERUNKI; s++) {
    float fi = (float(s) + szum) * PI / KIER; vec2 om = vec2(cos(fi), sin(fi));
    vec3 D = vec3(om, 0.0), O = D - V * dot(D, V), A = normalize(cross(D, V)), pN = N - A * dot(N, A);
    float lN = length(pN), cN = clamp(dot(pN, V) / max(lN, 1e-4), 0.0, 1.0), n = sign(dot(O, pN)) * acos(cN);
    float h[2];
    for (int k = 0; k < 2; k++) {
      float zn = k == 0 ? 1.0 : -1.0, niski = cos(n + (k == 0 ? 0.5 : -0.5) * PI), hc = niski;
      for (int j = 0; j < KROKI; j++) {
        float t = (float(j) + szum2) / float(KROKI); t = t * t; vec2 uv = vUv + om * zn * max(1.0 + float(j), t * rPx) * uPx;
        vec3 q = poz(uv, glebia(uv)) - P; float d = length(q), w = clamp(1.0 - (d - 0.3 * uPromien) / (0.7 * uPromien), 0.0, 1.0);
        hc = max(hc, mix(niski, dot(q / max(d, 1e-4), V), w));
      }
      h[k] = acos(clamp(hc, -1.0, 1.0));
    }
    float h0 = n + clamp(-h[1] - n, -PI * 0.5, PI * 0.5), h1 = n + clamp(h[0] - n, -PI * 0.5, PI * 0.5);
    suma += lN * ((cN + 2.0 * h0 * sin(n) - cos(2.0 * h0 - n)) + (cN + 2.0 * h1 * sin(n) - cos(2.0 * h1 - n))) * 0.25;
  }
  gl_FragColor = vec4(clamp(suma / KIER, 0.12, 1.0), z, 0.0, 1.0);
}`;

/** Wygładzenie okluzji w jednym kierunku z zachowaniem krawędzi głębi. */
const FRAG_AO_ROZ = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tAo; uniform vec2 uKrok;
void main() { vec2 c = texture2D(tAo, vUv).rg; float s = c.r * 2.0, w = 2.0;
  for (int i = 1; i <= 3; i++) for (int k = -1; k <= 1; k += 2) { vec2 q = texture2D(tAo, vUv + uKrok * float(i * k)).rg; float v = max(0.0, 1.0 - abs(q.g - c.g) / (0.012 * c.g + 0.02)) * (1.0 - float(i) * 0.2); s += q.r * v; w += v; }
  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`;

const FRAG_PROG = /* glsl */ `
precision highp float; varying vec2 vUv; varying float vEksp; uniform sampler2D tMapa; uniform vec2 uPx; uniform float uProg;
vec3 pr(vec2 o) { vec3 c = texture2D(tMapa, vUv + o * uPx).rgb; if (any(isnan(c)) || any(isinf(c))) return vec3(0.0); c = clamp(c, 0.0, 60.0); float l = max(c.r, max(c.g, c.b)) * vEksp, k = max(0.0, l - uProg); return c * (k * k / (k + 0.6)) / max(l, 1e-4) / (1.0 + dot(c, vec3(0.3333)) * vEksp * 0.12); } // miękki próg; waga jasności gasi migotanie pojedynczych pikseli
void main() { gl_FragColor = vec4((pr(vec2(-1.0, -1.0)) + pr(vec2(1.0, -1.0)) + pr(vec2(-1.0, 1.0)) + pr(vec2(1.0, 1.0))) * 0.25, 1.0); }`;
const FRAG_DOL = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec2 uPx;
void main() { vec3 s = texture2D(tMapa, vUv).rgb * 4.0; s += texture2D(tMapa, vUv + uPx).rgb + texture2D(tMapa, vUv - uPx).rgb + texture2D(tMapa, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tMapa, vUv + vec2(-uPx.x, uPx.y)).rgb; gl_FragColor = vec4(s / 8.0, 1.0); }`;
const FRAG_GORA = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform sampler2D tBaza; uniform vec2 uPx; uniform float uSila;
void main() { vec3 s = (texture2D(tMapa, vUv + vec2(-uPx.x, 0.0)).rgb + texture2D(tMapa, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tMapa, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tMapa, vUv + vec2(0.0, -uPx.y)).rgb) * 2.0
  + texture2D(tMapa, vUv + uPx * 0.5).rgb + texture2D(tMapa, vUv - uPx * 0.5).rgb + texture2D(tMapa, vUv + vec2(uPx.x, -uPx.y) * 0.5).rgb + texture2D(tMapa, vUv + vec2(-uPx.x, uPx.y) * 0.5).rgb;
  gl_FragColor = vec4(texture2D(tBaza, vUv).rgb + s / 12.0 * uSila, 1.0); }`;

/** Rozmiar krążka rozmycia [px w ½ rozdzielczości], dodatni — za płaszczyzną ostrości. uOstrosc: x — odległość ostrości, y — siła [px·m], z — maks. krążek, w — strefa ostra [m]. */
const KRAZEK = /* glsl */ `
uniform vec2 uBliskoDaleko; uniform vec4 uOstrosc;
float glebia(vec2 uv) { float d = texture2D(tGlebia, uv).x; return uBliskoDaleko.x * uBliskoDaleko.y / (uBliskoDaleko.y - d * (uBliskoDaleko.y - uBliskoDaleko.x)); }
float krazek(float z) { float o = z - uOstrosc.x, k = sign(o) * max(0.0, abs(o) - uOstrosc.w); return clamp(k / z * uOstrosc.y, -uOstrosc.z * 0.6, uOstrosc.z); }`;
/** Głębia ostrości, wejście: ½ rozdzielczości, kolor + krążek; z czterech pikseli wygrywa tło (barwa ostrego bohatera nie zabrudza rozmycia przy obrysie). */
const FRAG_DOF_WE = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform highp sampler2D tGlebia; uniform vec2 uPx; ${KRAZEK}
void main() { vec3 s = vec3(0.0); float w = 0.0, a = 0.0;
  for (int i = 0; i < 4; i++) { vec2 uv = vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * uPx; float k = krazek(glebia(uv)), v = 0.05 + abs(k); vec3 c = texture2D(tMapa, uv).rgb; if (any(isnan(c)) || any(isinf(c))) continue; c = clamp(c, 0.0, 24.0); v /= 1.0 + max(c.r, max(c.g, c.b)) * 0.15; s += c * v; w += v; a = abs(k) > abs(a) ? k : a; }
  gl_FragColor = vec4(s / max(w, 1e-4), a); }`;
/** Krążek: rozmycie tła i osobno pokrycie pierwszym planem (alfa — ile rozmytego pierwszego planu zachodzi na piksel). */
const FRAG_DOF = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec2 uPx; uniform float uMaks;
void main() { vec4 c = texture2D(tMapa, vUv); vec3 s = c.rgb; float w = 1.0, r = 0.6, przod = 0.0;
  for (int i = 0; i < 30; i++) { r += 1.0 / r; float a = float(i) * 2.39996323, R = r / 7.85 * uMaks; vec4 q = texture2D(tMapa, vUv + vec2(cos(a), sin(a)) * R * uPx);
    float kr = abs(q.a); if (q.a > c.a + 0.5) kr = min(kr, abs(c.a) * 2.0); // tło nie wlewa się na ostrego bohatera
    float m = smoothstep(R - 0.9, R + 0.9, kr); s += mix(s / w, q.rgb, m); w += 1.0; przod += m * step(q.a, -0.5); }
  gl_FragColor = vec4(s / w, clamp(przod / 30.0 * 2.2, 0.0, 1.0)); }`;
/** Wygładzenie krążka (4 próbki namiotu) — bez „kropek” na kontrastowej trybunie. */
const FRAG_DOF_NAM = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec2 uPx;
void main() { gl_FragColor = (texture2D(tMapa, vUv + vec2(-1.0, -1.0) * uPx) + texture2D(tMapa, vUv + vec2(1.0, -1.0) * uPx) + texture2D(tMapa, vUv + vec2(-1.0, 1.0) * uPx) + texture2D(tMapa, vUv + vec2(1.0, 1.0) * uPx)) * 0.25; }`;

const FRAG_KONIEC = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D tScena; uniform sampler2D tAo; uniform sampler2D tBlask; uniform sampler2D tDof; uniform highp sampler2D tGlebia;
uniform vec2 uPx; uniform vec2 uPxAo; uniform float uAo; uniform float uBlask; uniform float uDof; uniform float uOstr; varying float vEksp; uniform float uZiarno; uniform float uCzas;
uniform vec3 uLift; uniform vec3 uGamma; uniform vec3 uGain; uniform float uKontr; uniform float nas; uniform float win; uniform float gora; uniform vec3 ton; ${KRAZEK}
float los(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// krzywa filmowa: liniowy środek (barwy strojów i trawy bez „neonu” ACES), miękka stopa, długie ramię (biel koszulek z fakturą); jasność wspólna
// dla kanałów + domieszka krzywej na kanał (jak kamera: jaskrawe barwy bieleją dopiero blisko prześwietlenia)
float kr(float x) { const float A = 0.24, B = 0.30, C = 0.10, D = 0.22, E = 0.012, F = 0.30; return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F; }
vec3 film(vec3 c) { const float BIEL = 7.5; float l = max(1e-4, dot(c, vec3(0.2126, 0.7152, 0.0722))), m = max(c.r, max(c.g, c.b)), b = kr(BIEL);
  float lp = mix(l, m, 0.35), t = kr(lp * 2.0) / b; vec3 wsp = c * (t / lp); vec3 kan = vec3(kr(c.r * 2.0), kr(c.g * 2.0), kr(c.b * 2.0)) / b;
  vec3 w = mix(wsp, kan, 0.45); float n = max(w.r, max(w.g, w.b)); if (n > 1.0) { vec3 bi = vec3(1.0); float k = 1.0 - 1.0 / n; w = mix(w / n, bi, clamp(k * 1.4, 0.0, 1.0)); } return w; }
uniform float uWyg; /* wygładzanie krawędzi w tym przebiegu: 0–1 */ vec3 sciskaj(vec2 uv) { vec3 c = max(vec3(0.0), texture2D(tScena, uv).rgb * vEksp); if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); return c / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); } // barwa ściśnięta jak jasność niżej: jasne tło nie przebija ciemnych włosów w średniej
float jas(vec2 o) { vec3 c = texture2D(tScena, vUv + o * uPx).rgb * vEksp; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return l / (1.0 + l); }
vec3 sRGB(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main() {
  vec3 c = texture2D(tScena, vUv).rgb; float ostrosc = 1.0; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); // zepsuty piksel materiału nie rozlewa się po kadrze
#ifdef GLEBIA_OSTROSCI
  vec3 cS = c;
#endif
#ifdef OKLUZJA
  { // okluzja w ½ rozdzielczości: waga głębi z 4 sąsiadów (bez jasnych obwódek wokół zawodników)
    float z = glebia(vUv), s = 0.0, w = 0.0; vec2 b = (floor(vUv / uPxAo - 0.5) + 0.5) * uPxAo;
    for (int i = 0; i < 4; i++) { vec2 q = texture2D(tAo, b + vec2(float(i & 1), float(i >> 1)) * uPxAo).rg; float v = 1.0 / (0.002 * z + abs(q.g - z)); s += q.r * v; w += v; }
    float ao = s / w; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)) * vEksp;
    ao = mix(1.0, ao, uAo * (1.0 - 0.55 * smoothstep(0.35, 1.6, l)) * (1.0 - smoothstep(180.0, 400.0, z))); // pełne słońce i światła — słabiej (okluzja dotyczy światła rozproszonego)
    vec3 al = clamp(c / max(1e-4, max(c.r, max(c.g, c.b))), 0.0, 1.0); c *= mix(vec3(ao), pow(vec3(ao), vec3(1.0) - 0.35 * al), 0.8); } // odbicie barwy podłoża w cieniu
#endif
#ifdef GLEBIA_OSTROSCI
  if (uDof > 0.001) { // granica ostrości w pełnej rozdzielczości, rozłożona na sąsiednie piksele (bez ząbków na obrysie bohatera)
    vec2 px = vec2(uPx.x, 0.0), py = vec2(0.0, uPx.y); vec4 d = texture2D(tDof, vUv);
    #define TLO(o) smoothstep(0.35, 1.7, krazek(glebia(vUv + (o))))
    float t0 = TLO(vec2(0.0)), t1 = TLO(px), t2 = TLO(-px), t3 = TLO(py), t4 = TLO(-py), k = (t0 * 3.0 + t1 + t2 + t3 + t4) / 7.0;
    if (max(t0, max(max(t1, t2), max(t3, t4))) - min(t0, min(min(t1, t2), min(t3, t4))) > 0.25) { // kontur osoby na rozmytym tle (JL1): krycie i barwa osoby z 9 pikseli. Sama głębia ma tylko „jest – nie ma”, więc włosy i policzek kończyły się ząbkami i kropkami, a wyostrzanie rysowało wokół ciemną kreskę
      float w0 = (1.0 - t0) * 4.0, s = w0; vec3 o = cS * w0, q; float w;
      #define KONTUR(p, t, g) { w = (1.0 - (t)) * g; if (w > 0.01) { q = texture2D(tScena, vUv + (p)).rgb; if (!(any(isnan(q)) || any(isinf(q)))) { o += q * w; s += w; } } }
      KONTUR(px, t1, 2.0) KONTUR(-px, t2, 2.0) KONTUR(py, t3, 2.0) KONTUR(-py, t4, 2.0) KONTUR(px + py, TLO(px + py), 1.0) KONTUR(px - py, TLO(px - py), 1.0) KONTUR(py - px, TLO(py - px), 1.0) KONTUR(-px - py, TLO(-px - py), 1.0)
      k = 1.0 - clamp((s / 16.0 - 0.5) * 1.2 + 0.5, 0.0, 1.0); c = mix(o / max(s, 1e-3), d.rgb, k * uDof); /* bez okluzji: na samym brzegu liczyła się z głębi tła i rysowała ciemną kreskę */ k = max(k, d.a) * uDof; c = mix(c, d.rgb, d.a * uDof); ostrosc = 0.0; }
    else { k = max(k, d.a) * uDof; c = mix(c, d.rgb, k); ostrosc = 1.0 - k; } }
#endif
#ifndef WYGLADZANIE
  { float s = jas(vec2(0.0)), jp = jas(vec2(1.0, 0.0)), jl = jas(vec2(-1.0, 0.0)), jg = jas(vec2(0.0, 1.0)), jd = jas(vec2(0.0, -1.0)), r = (jp + jl + jg + jd) * 0.25, hi = max(s, max(max(jp, jl), max(jg, jd))), kt = hi - min(s, min(min(jp, jl), min(jg, jd)));
    if (uWyg > 0.01 && kt > max(0.035, hi * 0.16)) { // zbliżenie na telefonie (JL1): tam nie ma próbek wygładzania ani osobnego przebiegu (pamięć), więc włosy i policzek kończyły się ząbkami, a wyostrzanie obrysowywało je ciemną kreską. Krawędź dostaje średnią barw wzdłuż swojego kierunku (jak w FXAA)
      float ne = jas(vec2(1.0, 1.0)), nw = jas(vec2(-1.0, 1.0)), se = jas(vec2(1.0, -1.0)), sw = jas(vec2(-1.0, -1.0)); vec2 k = vec2((sw + se + 2.0 * jd) - (nw + ne + 2.0 * jg), (nw + sw + 2.0 * jl) - (ne + se + 2.0 * jp));
      k = clamp(k / (min(abs(k.x), abs(k.y)) + 0.02 + 0.03 * hi), -5.0, 5.0) * uPx; vec3 a = (sciskaj(vUv - k * 0.167) + sciskaj(vUv + k * 0.167)) * 0.5, b = a * 0.5 + (sciskaj(vUv - k * 0.5) + sciskaj(vUv + k * 0.5)) * 0.25; float lb = dot(b, vec3(0.2126, 0.7152, 0.0722)); if (lb > hi || lb < hi - kt) b = a;
      b /= max(1e-3, 1.0 - dot(b, vec3(0.2126, 0.7152, 0.0722))); c = mix(c, b / max(1e-4, vEksp), uWyg); }
    else c *= clamp(1.0 + uOstr * ostrosc * (s - r) / max(s, 0.05), 0.72, 1.35); }
#endif
  c += texture2D(tBlask, vUv).rgb * uBlask;
  c = film(max(vec3(0.0), c * vEksp * ton));
  c = sRGB(clamp(c, 0.0, 1.0));
  c = max(vec3(0.0), c * uGain + uLift * (1.0 - c)); c = pow(c, 1.0 / uGamma);
  c = mix(c, c * c * (3.0 - 2.0 * c), uKontr); // kontrast: łagodne S, bez przycięcia czerni i bieli
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, nas);
  vec2 o = (vUv - 0.5) * vec2(1.0, 1.25); c *= 1.0 - win * smoothstep(0.3, 0.85, length(o)); c *= 1.0 - gora * smoothstep(0.6, 1.0, vUv.y);
  float g = los(gl_FragCoord.xy + fract(uCzas) * 61.0) - 0.5;
#ifdef WYGLADZANIE
  c = clamp(c + g / 255.0, 0.0, 1.0); gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); // alfa — jasność dla wygładzania krawędzi
#else
  c += g * (uZiarno * (1.0 - 0.6 * l) + 1.0 / 255.0); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
#endif
}`;

/** Wygładzenie krawędzi z samego obrazu (kierunek krawędzi z jasności, szukanie jej końców, przesunięcie próbki — metoda FXAA, zapis własny),
 *  wyostrzenie zależne od kontrastu poza krawędziami i ziarno. */
const FRAG_WYGLADZ = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D tMapa; uniform vec2 uPx; uniform float uOstr; uniform float uZiarno; uniform float uCzas;
float J(vec2 uv) { return texture2D(tMapa, uv).a; }
float los(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec4 M = texture2D(tMapa, vUv); vec3 c = M.rgb; float m = M.a; vec2 X = vec2(uPx.x, 0.0), Y = vec2(0.0, uPx.y);
  float n = J(vUv + Y), s = J(vUv - Y), e = J(vUv + X), w = J(vUv - X), hi = max(m, max(max(n, s), max(e, w))), lo = min(m, min(min(n, s), min(e, w))), k = hi - lo;
  float kraw = smoothstep(0.06, 0.16, k / max(0.25, hi));
  if (k > max(0.03, hi * 0.11)) {
    float ne = J(vUv + X + Y), nw = J(vUv - X + Y), se = J(vUv + X - Y), sw = J(vUv - X - Y);
    float pod = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m) / k, 0.0, 1.0); pod = pod * pod * (3.0 - 2.0 * pod); pod = pod * pod * 0.7;
    float poz = abs(n + s - 2.0 * m) * 2.0 + abs(ne + se - 2.0 * e) + abs(nw + sw - 2.0 * w), pio = abs(e + w - 2.0 * m) * 2.0 + abs(ne + nw - 2.0 * n) + abs(se + sw - 2.0 * s);
    bool H = poz >= pio; float a1 = H ? n : e, a2 = H ? s : w, g1 = abs(a1 - m), g2 = abs(a2 - m), kr = H ? uPx.y : uPx.x; if (g1 < g2) kr = -kr;
    float sr = (m + (g1 < g2 ? a2 : a1)) * 0.5, prog = max(g1, g2) * 0.25; vec2 uvK = vUv + (H ? vec2(0.0, kr) : vec2(kr, 0.0)) * 0.5, d = H ? X : Y, p = uvK + d, q = uvK - d;
    float dp = J(p) - sr, dq = J(q) - sr; bool kp = abs(dp) >= prog, kq = abs(dq) >= prog; float sk = 1.0;
    for (int i = 0; i < 8; i++) { sk = i < 4 ? 1.0 : (i < 6 ? 2.0 : 4.0); if (!kp) { p += d * sk; dp = J(p) - sr; kp = abs(dp) >= prog; } if (!kq) { q -= d * sk; dq = J(q) - sr; kq = abs(dq) >= prog; } if (kp && kq) break; }
    float lp = H ? p.x - vUv.x : p.y - vUv.y, lq = H ? vUv.x - q.x : vUv.y - q.y, dl = min(lp, lq); bool zn = (lp < lq ? dp : dq) >= 0.0;
    float prz = zn == (m - sr >= 0.0) ? 0.0 : 0.5 - dl / (lp + lq); prz = max(prz, pod); c = texture2D(tMapa, vUv + (H ? vec2(0.0, kr * prz) : vec2(kr * prz, 0.0))).rgb;
  }
  float r = (n + s + e + w) * 0.25, o = clamp((m - r) * uOstr * (1.0 - kraw * 0.85), -0.09, 0.09); c += o;
  c += (los(gl_FragCoord.xy + fract(uCzas) * 61.0) - 0.5) * (uZiarno * (1.0 - 0.6 * m) + 1.0 / 255.0);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type U = Record<string, THREE.IUniform>;
const cel = (w: number, h: number, o: Partial<THREE.RenderTargetOptions> = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

export class KompozytorTV {
  /** cel sceny (HDR, MSAA, głębia); oba pola to ten sam cel — zgodność z EffectComposer (kompilacja shaderów, kontrola MSAA) */
  readonly renderTarget1: THREE.WebGLRenderTarget; readonly renderTarget2: THREE.WebGLRenderTarget;
  /** próg i siła blasku (próg w jednostkach po ekspozycji) */ readonly blask = { threshold: 1.2, strength: 0.12 };
  readonly korekta: { uniforms: U };
  /** głębia ostrości: odległość ostrości [m] i siła 0..1 (scena ustawia w zbliżeniach) */ readonly ostrosc = { odleglosc: 10, sila: 0, /** promień rozmycia tła w nieskończoności [1/500 wysokości kadru] — tło miękkie, ale sylwetki kibiców czytelne (jak długi obiektyw transmisji) */ krazek: 2.4, strefa: 0.35 };
  /** przysłona automatyczna: jasność odniesienia kadru (ln, bufor przed ekspozycją), siła 0..1 i granice poprawki */ readonly przyslona = { klucz: -1.2, sila: 0, od: 0.8, do: 1.7, /** zbliżenie (siła ostrości > 0): pomiar na twarzy bohatera — jasność odniesienia skóry, siła i granice */ twarz: { klucz: -0.65, sila: 0.4, od: 0.72, do: 3.2, /** największa jasność całego kadru ponad plan ogólny (ln) */ kadr: 1.3 } };
  /** siła okluzji i promień [m] */ readonly okluzja = { sila: 0.95, promien: 0.75 };
  private r: number; private w = 1; private h = 1; private pr = 1;
  private readonly quad: THREE.Mesh; private readonly kamQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private readonly scQ = new THREE.Scene();
  private readonly m: Record<string, THREE.ShaderMaterial> = {}; private readonly ao: THREE.WebGLRenderTarget[] = []; private readonly dol: THREE.WebGLRenderTarget[] = []; private readonly gor: THREE.WebGLRenderTarget[] = []; private readonly dof: THREE.WebGLRenderTarget[] = []; private readonly obraz: THREE.WebGLRenderTarget | null = null;
  private readonly jas: THREE.WebGLRenderTarget[] = []; private jasT = -1; private readonly jasPoz = new THREE.Vector3(1e9, 0, 0); private readonly jasKier = new THREE.Vector3();
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly scena: THREE.Scene, private readonly kamera: THREE.PerspectiveCamera, readonly o: OpcjeKompozytora) {
    this.r = Math.max(3, Math.min(6, o.blask ?? 5));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); // jeden trójkąt na cały ekran
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scQ.add(this.quad);
    const glebia = o.ao || o.dof; let dt: THREE.DepthTexture | null = null;
    if (glebia) { dt = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); dt.format = THREE.DepthFormat; dt.minFilter = dt.magFilter = THREE.NearestFilter; }
    this.renderTarget1 = this.renderTarget2 = cel(1, 1, { depthBuffer: true, ...(dt ? { depthTexture: dt } : { resolveDepthBuffer: false }) }); this.renderTarget1.texture.name = "scenaHDR";
    const mat = (frag: string, uniforms: U, defines: Record<string, number | string> = {}, wierz = WIERZ) => new THREE.ShaderMaterial({ vertexShader: wierz, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
    const v2 = () => ({ value: new THREE.Vector2() }), t = () => ({ value: null as THREE.Texture | null }), f = (x = 0) => ({ value: x });
    if (o.ao) { this.m.ao = mat(FRAG_AO, { tGlebia: { value: dt }, uPx: v2(), uRzut: { value: new THREE.Vector4() }, uBliskoDaleko: v2(), uPromien: f(), uSkalaPx: f(), uMaksPx: f(48) }, { KIERUNKI: o.jakoscAo === 2 ? 3 : 2, KROKI: o.jakoscAo === 2 ? 4 : 3 });
      this.m.aoRoz = mat(FRAG_AO_ROZ, { tAo: t(), uKrok: v2() }); for (let i = 0; i < 2; i++) this.ao.push(cel(1, 1, { format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); }
    for (let i = 0; i < 2; i++) this.jas.push(cel(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.m.jas = mat(FRAG_JAS, { tMapa: { value: this.renderTarget1.texture }, tPop: t(), uTempo: f(1), tGlebia: { value: dt }, uBliskoDaleko: v2(), uBoh: v2() });
    const eksp: U = { uEksp: f(1), tJas: t(), uAuto: { value: new THREE.Vector4(0, 0, 1, 1) }, uAutoG: f(9) }; // wspólne dla progu blasku i złożenia
    this.m.prog = mat(FRAG_PROG, { tMapa: t(), uPx: v2(), uProg: f(), ...eksp }, {}, WIERZ_EKSP); this.m.dol = mat(FRAG_DOL, { tMapa: t(), uPx: v2() }); this.m.gora = mat(FRAG_GORA, { tMapa: t(), tBaza: t(), uPx: v2(), uSila: f() });
    for (let i = 0; i < this.r; i++) { this.dol.push(cel(1, 1)); if (i < this.r - 1) this.gor.push(cel(1, 1)); }
    if (o.dof) { this.m.dofWe = mat(FRAG_DOF_WE, { tMapa: t(), tGlebia: { value: dt }, uPx: v2(), uBliskoDaleko: v2(), uOstrosc: { value: new THREE.Vector4() } }); this.m.dof = mat(FRAG_DOF, { tMapa: t(), uPx: v2(), uMaks: f() }); this.m.dofNam = mat(FRAG_DOF_NAM, { tMapa: t(), uPx: v2() }); this.dof.push(cel(1, 1), cel(1, 1)); }
    if (o.wygladz) { this.obraz = cel(1, 1, { type: THREE.UnsignedByteType }); this.m.wygladz = mat(FRAG_WYGLADZ, { tMapa: { value: this.obraz.texture }, uPx: v2(), uOstr: f(0.5), uZiarno: f(), uCzas: f() }); }
    const gr = gradingTV(o.pora, o.pogoda);
    const uk: U = { tScena: { value: this.renderTarget1.texture }, tAo: { value: this.ao[0]?.texture ?? null }, tBlask: { value: this.gor[0]?.texture ?? null }, tDof: { value: this.dof[0]?.texture ?? null }, tGlebia: { value: dt }, uPx: v2(), uPxAo: v2(), uBliskoDaleko: v2(), uOstrosc: { value: new THREE.Vector4() },
      uAo: f(1), uBlask: f(), uDof: f(), uWyg: f(), ...eksp, uOstr: f(0.55), uZiarno: f(gr.ziarno), uCzas: f(), uLift: { value: new THREE.Vector3(...gr.lift) }, uGamma: { value: new THREE.Vector3(...gr.gamma) }, uGain: { value: new THREE.Vector3(...gr.gain) }, uKontr: f(Math.max(0, gr.kontrast - 1) * 3), nas: f(gr.nasycenie), win: f(0.12), gora: f(), ton: { value: new THREE.Vector3(1, 1, 1) } };
    this.m.koniec = mat(FRAG_KONIEC, uk, { ...(o.ao ? { OKLUZJA: 1 } : {}), ...(o.dof ? { GLEBIA_OSTROSCI: 1 } : {}), ...(o.wygladz ? { WYGLADZANIE: 1 } : {}) }, WIERZ_EKSP); this.korekta = { uniforms: uk };
  }
  /** korekta barw pory i pogody (domyślnie z konstruktora) */
  grading(g: GradingTV): void { const u = this.korekta.uniforms; (u.uLift.value as THREE.Vector3).set(...g.lift); (u.uGamma.value as THREE.Vector3).set(...g.gamma); (u.uGain.value as THREE.Vector3).set(...g.gain); u.uKontr.value = Math.max(0, g.kontrast - 1) * 3; u.uZiarno.value = g.ziarno; }
  setPixelRatio(p: number): void { if (p !== this.pr) { this.pr = p; this.rozmiary(); } }
  setSize(w: number, h: number): void { if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.rozmiary(); } }
  private rozmiary(): void {
    const W = Math.max(2, Math.round(this.w * this.pr)), H = Math.max(2, Math.round(this.h * this.pr)), p = (n: number, d: number) => Math.max(1, Math.round(n / d));
    this.renderTarget1.setSize(W, H); for (const x of this.ao) x.setSize(p(W, 2), p(H, 2)); for (const x of this.dof) x.setSize(p(W, 2), p(H, 2)); this.obraz?.setSize(W, H);
    this.dol.forEach((x, i) => x.setSize(p(W, 2 << i), p(H, 2 << i))); this.gor.forEach((x, i) => x.setSize(p(W, 2 << i), p(H, 2 << i)));
  }
  private przebieg(m: THREE.ShaderMaterial, na: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.renderer.setRenderTarget(na); this.renderer.render(this.scQ, this.kamQ); }
  render(): void {
    const r = this.renderer, k = this.kamera, W = this.renderTarget1.width, H = this.renderTarget1.height, pop = r.getRenderTarget(), auto = r.autoClear, cienie = r.shadowMap.autoUpdate, eksp = r.toneMappingExposure; r.autoClear = true;
    r.setRenderTarget(this.renderTarget1); r.render(this.scena, k); r.autoClear = false; r.shadowMap.autoUpdate = false; // cienie policzone raz, w przebiegu sceny
    const tgy = Math.tan((k.fov * Math.PI) / 360) / k.zoom, bd = [k.near, k.far] as const, u = this.korekta.uniforms;
    u.uEksp.value = eksp; { const P = this.przyslona, A = u.uAuto.value as THREE.Vector4; const zb = this.renderTarget1.depthTexture && P.sila > 0 ? Math.min(1, this.ostrosc.sila * 1.6) : 0, T = P.twarz, mi = (x: number, y: number) => x + (y - x) * zb; A.set(mi(P.klucz, T.klucz), mi(P.sila, T.sila), mi(P.od, T.od), mi(P.do, T.do)); u.uAutoG.value = zb > 0 ? P.klucz + T.kadr : 9;
      if (P.sila > 0) { const t = performance.now(), e = k.matrixWorld.elements, ciecie = this.jasT < 0 || Math.hypot(e[12] - this.jasPoz.x, e[13] - this.jasPoz.y, e[14] - this.jasPoz.z) > 5 || e[8] * this.jasKier.x + e[9] * this.jasKier.y + e[10] * this.jasKier.z < 0.94; // cięcie kamery: od razu
        this.jasPoz.set(e[12], e[13], e[14]); this.jasKier.set(e[8], e[9], e[10]); const q = this.m.jas.uniforms; q.uBliskoDaleko.value.set(...bd); q.uBoh.value.set(this.ostrosc.odleglosc, zb); q.uTempo.value = ciecie ? 1 : 1 - Math.exp(-(t - this.jasT) / 700); this.jasT = t; q.tPop.value = this.jas[0].texture; this.przebieg(this.m.jas, this.jas[1]); this.jas.reverse(); u.tJas.value = this.jas[0].texture; } }
    if (this.o.ao) { const a = this.m.ao.uniforms, w2 = this.ao[0].width, h2 = this.ao[0].height; a.uPx.value.set(1 / w2, 1 / h2); a.uRzut.value.set(tgy * k.aspect, tgy, 0, 0); a.uBliskoDaleko.value.set(...bd); a.uPromien.value = this.okluzja.promien; a.uSkalaPx.value = h2 / (2 * tgy); a.uMaksPx.value = h2 * 0.09;
      this.przebieg(this.m.ao, this.ao[0]); const b = this.m.aoRoz.uniforms; b.tAo.value = this.ao[0].texture; b.uKrok.value.set(1 / w2, 0); this.przebieg(this.m.aoRoz, this.ao[1]); b.tAo.value = this.ao[1].texture; b.uKrok.value.set(0, 1 / h2); this.przebieg(this.m.aoRoz, this.ao[0]); u.uPxAo.value.set(1 / w2, 1 / h2); }
    { const p = this.m.prog.uniforms; p.tMapa.value = this.renderTarget1.texture; p.uPx.value.set(1 / W, 1 / H); p.uProg.value = this.blask.threshold; this.przebieg(this.m.prog, this.dol[0]);
      for (let i = 1; i < this.r; i++) { const d = this.m.dol.uniforms, z = this.dol[i - 1]; d.tMapa.value = z.texture; d.uPx.value.set(1 / z.width, 1 / z.height); this.przebieg(this.m.dol, this.dol[i]); }
      for (let i = this.r - 2; i >= 0; i--) { const d = this.m.gora.uniforms, z = i === this.r - 2 ? this.dol[i + 1] : this.gor[i + 1]; d.tMapa.value = z.texture; d.tBaza.value = this.dol[i].texture; d.uPx.value.set(1 / z.width, 1 / z.height); d.uSila.value = 0.9; this.przebieg(this.m.gora, this.gor[i]); } }
    const D = this.ostrosc; u.uDof.value = 0;
    if (this.o.dof && D.sila > 0.01) { const a = this.m.dofWe.uniforms, w2 = this.dof[0].width, h2 = this.dof[0].height, maks = Math.max(2, (D.krazek * D.sila * h2) / 500); a.tMapa.value = this.renderTarget1.texture; a.uPx.value.set(1 / W, 1 / H); a.uBliskoDaleko.value.set(...bd); a.uOstrosc.value.set(D.odleglosc, maks * 1.6, maks, D.strefa); this.przebieg(this.m.dofWe, this.dof[0]);
      const b = this.m.dof.uniforms; b.tMapa.value = this.dof[0].texture; b.uPx.value.set(1 / w2, 1 / h2); b.uMaks.value = maks; this.przebieg(this.m.dof, this.dof[1]);
      const n = this.m.dofNam.uniforms; n.tMapa.value = this.dof[1].texture; n.uPx.value.set(1 / w2, 1 / h2); this.przebieg(this.m.dofNam, this.dof[0]); u.uOstrosc.value.copy(a.uOstrosc.value); u.uDof.value = 1; }
    u.uPx.value.set(1 / W, 1 / H); u.uBliskoDaleko.value.set(...bd); u.uAo.value = this.okluzja.sila; u.uBlask.value = this.blask.strength; u.uCzas.value = (performance.now() / 1000) % 64; u.uWyg.value = this.obraz ? 0 : Math.min(1, D.sila * 2);
    this.przebieg(this.m.koniec, this.obraz);
    if (this.obraz) { const g = this.m.wygladz.uniforms; g.uPx.value.set(1 / W, 1 / H); g.uOstr.value = u.uOstr.value; g.uZiarno.value = u.uZiarno.value; g.uCzas.value = u.uCzas.value; this.przebieg(this.m.wygladz, null); }
    r.setRenderTarget(pop); r.autoClear = auto; r.shadowMap.autoUpdate = cienie;
  }
  /** narzędzia kalibracji: bufor HDR ostatniej klatki (RGBA, Uint16 — half float) */
  odczytHDR(): { w: number; h: number; d: Uint16Array } { const { width: w, height: h } = this.renderTarget1, d = new Uint16Array(w * h * 4); this.renderer.readRenderTargetPixels(this.renderTarget1, 0, 0, w, h, d); return { w, h, d }; }
  /** narzędzia kalibracji: jasność kadru (ln) z przysłony automatycznej */
  jasnoscKadru(): number { const d = new Uint16Array(4); this.renderer.readRenderTargetPixels(this.jas[0], 0, 0, 1, 1, d); return THREE.DataUtils.fromHalfFloat(d[0]); }
  /** pamięć celów [MB] (budżet poziomu lekkiego) */
  get pamiecMB(): number { let b = 0; const d = (x: THREE.WebGLRenderTarget, bpp: number) => { b += x.width * x.height * bpp; }; const s = Math.max(1, this.renderTarget1.samples); d(this.renderTarget1, 8 + (this.renderTarget1.depthTexture ? 4 : 0) + (s > 1 ? s * 12 : 4)); for (const x of this.ao) d(x, 4); for (const x of [...this.dol, ...this.gor, ...this.dof]) d(x, 8); if (this.obraz) d(this.obraz, 4); return b / 1048576; }
  dispose(): void { for (const x of [this.renderTarget1, ...this.ao, ...this.dol, ...this.gor, ...this.dof, ...this.jas]) x.dispose(); this.obraz?.dispose(); this.renderTarget1.depthTexture?.dispose(); for (const x of Object.values(this.m)) x.dispose(); this.quad.geometry.dispose(); }
}
