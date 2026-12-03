// „Obiektyw TV” — jeden przebieg końcowy po mapowaniu tonów (OutputPass), w przestrzeni ekranu (sRGB):
//  • grading wg pory i pogody (lift/gamma/gain, nasycenie, kontrast, temperatura barwowa) — słońce cieplej, deszcz chłodniej
//    i bardziej płasko, noc pod jupiterami z lekko zimnymi cieniami, śnieg jaśniej;
//  • winieta i bardzo lekka aberracja chromatyczna na brzegach (szkło obiektywu), drobne ziarno (przy niskim świetle);
//  • rozmycie ruchu kamery: kierunek i długość z prędkości panoramy w pikselach (szybkie przerzuty, cięcia w biegu) — 8 próbek
//    wzdłuż wektora, tylko gdy kamera naprawdę szybko się obraca;
//  • krople na obiektywie (deszcz) / płatki na szkle (śnieg): mapa kropel z kanwy (kierunek załamania + maska), krople spływają,
//    zbierają się z czasem, „przetarcie” przy każdym cięciu kamery (inna kamera = czyste szkło);
//  • grafika TV: plansza powtórki (przejście „wipe” w barwach gospodarzy) i znaczek „POWTÓRKA · KAMERA n” w rogu.
// Koszt: 1 pełnoekranowy przebieg (przy rozmyciu ruchu 8 odczytów tekstury, bez — 1–3).
import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

export interface GradingTV { lift: [number, number, number]; gamma: [number, number, number]; gain: [number, number, number]; nasycenie: number; kontrast: number; winieta: number; ziarno: number }

/** Grading wg pory dnia i pogody (stałe dobrane na zrzutach studia — scripts/studio-meczu). */
export function gradingTV(pora: "dzien" | "zlota" | "zmierzch" | "noc", pogoda: string): GradingTV {
  const g: GradingTV = { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], nasycenie: 1.06, kontrast: 1.05, winieta: 0.22, ziarno: 0.012 };
  if (pora === "dzien") { g.gain = [1.02, 1.0, 0.97]; g.nasycenie = 1.1; }
  if (pora === "zlota") { g.gain = [1.05, 0.99, 0.92]; g.lift = [0.012, 0.004, -0.004]; g.nasycenie = 1.1; g.kontrast = 1.07; }
  if (pora === "zmierzch") { g.gain = [1.02, 0.97, 0.95]; g.lift = [0.0, 0.0, 0.016]; g.kontrast = 1.06; g.ziarno = 0.02; }
  if (pora === "noc") { g.lift = [-0.004, 0.002, 0.018]; g.gain = [1.01, 1.0, 0.98]; g.nasycenie = 1.04; g.kontrast = 1.1; g.winieta = 0.3; g.ziarno = 0.022; }
  if (pogoda === "deszcz") { g.nasycenie *= 0.86; g.kontrast *= 0.97; g.gain = [g.gain[0] * 0.97, g.gain[1] * 0.99, g.gain[2] * 1.03]; g.lift = [g.lift[0] + 0.01, g.lift[1] + 0.012, g.lift[2] + 0.02]; }
  if (pogoda === "mgla") { g.nasycenie *= 0.8; g.kontrast *= 0.92; g.lift = [g.lift[0] + 0.03, g.lift[1] + 0.032, g.lift[2] + 0.036]; }
  if (pogoda === "snieg") { g.nasycenie *= 0.9; g.gain = [g.gain[0] * 1.0, g.gain[1] * 1.01, g.gain[2] * 1.05]; g.kontrast *= 0.98; }
  return g;
}

/** Mapa kropel: R,G — przesunięcie załamania (0,5 = brak), B — maska kropli, A — „wiek” (do pojawiania się po kolei). */
function mapaKropel(snieg: boolean, ziarno = 7): THREE.CanvasTexture {
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!;
  const img = g.createImageData(N, N), d = img.data;
  for (let i = 0; i < N * N; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; }
  let los = ziarno >>> 0; const r = () => ((los = (Math.imul(los ^ (los >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296);
  const ile = snieg ? 28 : 140; // śnieg na szkle: pojedyncze płatki (gęsty „biały szum” psuł czytelność)
  for (let k = 0; k < ile; k++) {
    const cx = r() * N, cy = r() * N, R = snieg ? 2 + r() * 3.5 : 2.5 + Math.pow(r(), 2.2) * 16, el = snieg ? 1 : 1 + r() * 0.35, wiek = Math.floor(r() * 250) + 5;
    for (let y = Math.floor(cy - R * el - 1); y <= cy + R * el + 1; y++) for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) {
      const dx = (x - cx) / R, dy = (y - cy) / (R * el), q = dx * dx + dy * dy; if (q > 1) continue;
      const X = ((x % N) + N) % N, Y = ((y % N) + N) % N, o = (Y * N + X) * 4;
      const h = Math.sqrt(1 - q); // półkula — soczewka
      d[o] = 128 + dx * 110 * (snieg ? 0.3 : 1); d[o + 1] = 128 + dy * 110 * (snieg ? 0.3 : 1); d[o + 2] = Math.max(d[o + 2], 255 * Math.min(1, h * 1.6)); d[o + 3] = wiek;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}

/** Plansza grafiki TV (kanwa 512×128): znaczek powtórki. */
function rysujGrafike(c: HTMLCanvasElement, tekst: string, kol1: string, kol2: string) {
  const g = c.getContext("2d")!; g.clearRect(0, 0, c.width, c.height); if (!tekst) return;
  g.save(); g.translate(14, 14);
  g.fillStyle = "rgba(10,14,24,0.82)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(360, 0); g.lineTo(338, 52); g.lineTo(0, 52); g.closePath(); g.fill();
  g.fillStyle = kol1; g.fillRect(0, 0, 10, 52); g.fillStyle = kol2; g.fillRect(10, 0, 5, 52);
  g.fillStyle = "#ffffff"; g.font = "bold 28px Arial"; g.textBaseline = "middle"; g.fillText(tekst, 30, 27);
  g.restore();
}

const SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null }, tKrople: { value: null as THREE.Texture | null }, tGrafika: { value: null as THREE.Texture | null },
    uRozdz: { value: new THREE.Vector2(1, 1) }, uCzas: { value: 0 },
    uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uNas: { value: 1 }, uKontr: { value: 1 }, uWinieta: { value: 0.2 }, uZiarno: { value: 0.01 }, uAberr: { value: 0.0008 },
    uRuch: { value: new THREE.Vector2() }, uKrople: { value: 0 }, uSnieg: { value: 0 }, uSplyw: { value: 0 },
    uWipe: { value: -1 }, uWipeK1: { value: new THREE.Color() }, uWipeK2: { value: new THREE.Color() }, uGrafA: { value: 0 }, uGrafRozm: { value: new THREE.Vector2(512, 128) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tKrople; uniform sampler2D tGrafika;
    uniform vec2 uRozdz; uniform float uCzas; uniform vec3 uLift; uniform vec3 uGamma; uniform vec3 uGain;
    uniform float uNas; uniform float uKontr; uniform float uWinieta; uniform float uZiarno; uniform float uAberr;
    uniform vec2 uRuch; uniform float uKrople; uniform float uSnieg; uniform float uSplyw;
    uniform float uWipe; uniform vec3 uWipeK1; uniform vec3 uWipeK2; uniform float uGrafA; uniform vec2 uGrafRozm;
    varying vec2 vUv;
    float los(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      // krople na szkle: załamanie obrazu przez kroplę (soczewka), krople spływają wolno w dół
      float maska = 0.0; vec2 zal = vec2(0.0);
      if (uKrople > 0.001) {
        float asp = uRozdz.x / uRozdz.y; vec2 ku = vec2(uv.x * asp, uv.y) * 1.35;
        vec4 k = texture2D(tKrople, ku + vec2(0.0, uSplyw * (1.0 - uSnieg)));
        float pojaw = step(k.a, uKrople); // krople pojawiają się po kolei (wiek w kanale A)
        maska = k.b * pojaw; zal = (k.rg - 0.5) * 0.07 * maska;
        vec4 k2 = texture2D(tKrople, ku * 0.6 + vec2(0.37, 0.11 + uSplyw * 0.6 * (1.0 - uSnieg)));
        float m2 = k2.b * step(k2.a, uKrople) * 0.7; zal += (k2.rg - 0.5) * 0.05 * m2; maska = max(maska, m2);
      }
      vec2 st = uv + zal;
      // rozmycie ruchu kamery (8 próbek wzdłuż wektora) albo zwykły odczyt z lekką aberracją na brzegach
      vec3 c;
      float dl = length(uRuch);
      vec2 odS = st - 0.5; float r2 = dot(odS, odS);
      if (dl > 0.0015) {
        c = vec3(0.0);
        for (int i = 0; i < 8; i++) { float t = (float(i) / 7.0 - 0.5); c += texture2D(tDiffuse, st + uRuch * t).rgb; }
        c /= 8.0;
      } else {
        vec2 ab = odS * uAberr * r2 * 4.0;
        c = vec3(texture2D(tDiffuse, st + ab).r, texture2D(tDiffuse, st).g, texture2D(tDiffuse, st - ab).b);
      }
      // krople: rozproszenie i odblask (jaśniejsza krawędź), płatki śniegu — mleczna biel
      if (maska > 0.0) { c = mix(c, c * 1.06 + 0.035, maska * 0.55); c = mix(c, vec3(0.93, 0.95, 0.98), maska * uSnieg * 0.4); }
      // grading: lift/gamma/gain → kontrast → nasycenie
      c = max(vec3(0.0), c * uGain + uLift * (1.0 - c));
      c = pow(c, 1.0 / uGamma);
      c = (c - 0.5) * uKontr + 0.5;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uNas);
      // winieta + ziarno
      c *= 1.0 - uWinieta * smoothstep(0.12, 0.75, r2 * 1.6);
      c += (los(uv * uRozdz + fract(uCzas) * 91.7) - 0.5) * uZiarno;
      // przejście „wipe” (plansza powtórki): dwa ukośne pasy w barwach gospodarzy przelatują przez ekran
      if (uWipe >= 0.0) {
        float x = uv.x + (uv.y - 0.5) * 0.35; float p = uWipe * 2.6 - 0.8;
        float pas1 = smoothstep(p - 0.32, p - 0.3, x) * (1.0 - smoothstep(p - 0.02, p, x));
        float pas2 = smoothstep(p - 0.02, p, x) * (1.0 - smoothstep(p + 0.08, p + 0.1, x));
        c = mix(c, uWipeK1, pas1); c = mix(c, uWipeK2, pas2);
      }
      // grafika TV w lewym górnym rogu (wysokość 12% ekranu)
      if (uGrafA > 0.0) {
        float h = 0.12; vec2 gu = vec2(uv.x * uRozdz.x / (uRozdz.y * h) * (uGrafRozm.y / uGrafRozm.x), (uv.y - (1.0 - h)) / h);
        if (gu.x <= 1.0 && gu.y >= 0.0) { vec4 g = texture2D(tGrafika, gu); c = mix(c, g.rgb, g.a * uGrafA); }
      }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export interface ObiektywTV {
  pass: ShaderPass;
  /** co klatkę: czas, ruch kamery [ułamek ekranu na klatkę] (x, y), dt */
  klatka: (czas: number, ruch: THREE.Vector2, dt: number) => void;
  /** cięcie kamery: przetarcie szkła (krople od nowa, część zostaje) */
  ciecie: () => void;
  /** przejście planszą (0→1 w ~0,6 s) */ plansza: () => void;
  grafika: (tekst: string) => void;
  ustaw: (g: GradingTV) => void;
  /** poziom jakości: ≤0 przebieg wyłączony, 1 bez rozmycia i kropel, ≥2 wszystko */
  jakosc: (j: number) => void;
  wlacz: (w: boolean) => void;
  rozmiar: (w: number, h: number) => void;
}

export function obiektywTV(o: { pogoda: string; pora: "dzien" | "zlota" | "zmierzch" | "noc"; kol1: string; kol2: string; lekka: boolean }): ObiektywTV {
  const pass = new ShaderPass(SHADER); const u = pass.uniforms as typeof SHADER.uniforms;
  const opad = o.pogoda === "deszcz" || o.pogoda === "snieg";
  if (opad) u.tKrople.value = mapaKropel(o.pogoda === "snieg");
  u.uSnieg.value = o.pogoda === "snieg" ? 1 : 0;
  const cg = document.createElement("canvas"); cg.width = 512; cg.height = 128; const tg = new THREE.CanvasTexture(cg); tg.colorSpace = THREE.SRGBColorSpace; u.tGrafika.value = tg;
  u.uWipeK1.value.set(o.kol1); u.uWipeK2.value.set(o.kol2);
  let krople = 0.25, wipe = -1, grafA = 0, grafCel = 0, poziom = 3, wlaczony = true, splyw = 0;
  const ustaw = (g: GradingTV) => {
    u.uLift.value.set(...g.lift); u.uGamma.value.set(...g.gamma); u.uGain.value.set(...g.gain);
    u.uNas.value = g.nasycenie; u.uKontr.value = g.kontrast; u.uWinieta.value = g.winieta; u.uZiarno.value = g.ziarno;
  };
  ustaw(gradingTV(o.pora, o.pogoda));
  const ob: ObiektywTV = {
    pass,
    klatka: (czas, ruch, dt) => {
      u.uCzas.value = czas;
      // krople (najwyżej połowa mapy — szkło mokre, kadr czytelny) przybywają w deszczu (pełne szkło po ~40 s), w śniegu wolniej; spływ — kumulowany, nie liniowy z czasu
      if (opad && poziom >= 2) { krople = Math.min(0.5, krople + dt * (o.pogoda === "deszcz" ? 0.025 : 0.012)); splyw += dt * 0.004; }
      u.uKrople.value = opad && poziom >= 2 ? krople : 0; u.uSplyw.value = splyw;
      const dl = ruch.length();
      if (poziom >= 3 && dl > 0.006) u.uRuch.value.copy(ruch).multiplyScalar(Math.min(1, (dl - 0.006) / dl) * 0.8).clampLength(0, 0.022); // migawka ~180°: smuga tylko przy szybkiej panoramie (mocniej rozmywało cały kadr) else u.uRuch.value.set(0, 0);
      if (wipe >= 0) { wipe += dt / 0.6; if (wipe > 1) wipe = -1; } u.uWipe.value = wipe;
      grafA += (grafCel - grafA) * Math.min(1, dt * 6); u.uGrafA.value = grafA < 0.01 ? 0 : grafA;
    },
    ciecie: () => { krople = Math.min(krople, 0.06 + krople * 0.25); },
    plansza: () => { wipe = 0; },
    grafika: (tekst) => { rysujGrafike(cg, tekst, "#" + u.uWipeK1.value.getHexString(), "#" + u.uWipeK2.value.getHexString()); tg.needsUpdate = true; grafCel = tekst ? 1 : 0; },
    ustaw,
    jakosc: (j) => { poziom = j; pass.enabled = wlaczony && j >= 1; },
    wlacz: (w) => { wlaczony = w; pass.enabled = w && poziom >= 1; },
    rozmiar: (w, h) => { u.uRozdz.value.set(w, h); },
  };
  return ob;
}
