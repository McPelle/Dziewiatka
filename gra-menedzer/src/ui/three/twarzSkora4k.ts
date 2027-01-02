// Skóra twarzy postaci 4K z map (grafika 4K, etap 3) — zamiast plam malowanych wzorami: rozkład barwników skóry młodej, starszej i ciemnej
// (scripts/postac4k/skora_twarzy.py ze skór MakeHuman CC0, średnia kilku skór — nie twarz konkretnej osoby), normalne por, ust i zmarszczek,
// okluzja z geometrii głowy, brwi i zarost z pojedynczych włosków (wloski_twarzy.py). Osobę tworzą parametry z DNA jak dotąd (twarzParametry):
// karnacja, wiek i mapa zmarszczek, rumieniec, piegi, pieprzyki, blizna, brwi, zarost, mimika (zmarszczki pojawiają się razem z miną).
// Układ map: azymut i elewacja od środka czaszki w pozycji spoczynkowej, zagęszczony z przodu — morfy tożsamości i mimika niosą skórę ze sobą.
// Podpięcie: twarzModelu.przygotujMaterial (define SKORA_4K, tylko skóra 4K w pełnej grafice WebGL). Do wczytania map: dawna skóra.
import * as THREE from "three";
import { naSrednim } from "./sredniPamiec";
import { anizotropia4k, zarejestrujTeksture } from "../jakosc4k/tekstury3d";
import { ladujTeksture } from "../jakosc4k/ktx2";
import { naTelefonie } from "../jakosc4k/pamiecKarty";
import { profilAktywny } from "../jakosc4k/profil";
import { GLSL_BREW } from "./twarzMeczu/ksztaltBrwi";
import type { ParametryTwarzy } from "./twarzParametry";
import { barwaWlosow3D } from "./twarzParametry";

type Nazwa = "tTwM" | "tTwS" | "tTwC" | "tTwN" | "tTwZ" | "tTwW";
const PLIKI: Record<Nazwa, string> = { tTwM: "twarz-m", tTwS: "twarz-s", tTwC: "twarz-c", tTwN: "twarz-n", tTwZ: "twarz-z", tTwW: "wloski" };
const pusta = (() => { let t: THREE.DataTexture | null = null; return () => { if (!t) { t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; } return t; }; })();
const T = Object.fromEntries(Object.keys(PLIKI).map((k) => [k, { value: null as THREE.Texture | null }])) as Record<Nazwa, { value: THREE.Texture | null }>;
/** 0 — mapy jeszcze nie wczytane (dawna skóra), 1 — gotowe */ const uTwG = { value: 0 };
let start = false, ulepszone = false, /** czeka na mapy z paczki */ karta: THREE.WebGLRenderer | null = null;

/** Wczytanie map: najpierw wersja z paczki (1024 px), zaraz potem ostre mapy z plików KTX2 (`ulepsz`). */
function wczytaj(): void {
  if (start) return; start = true;
  void import("./zasoby/twarzSkora4kDane").then(async (m) => {
    const d = m.TWARZ_4K as Record<string, string>;
    const slaby = profilAktywny().profil === "slaby"; await Promise.all((Object.keys(PLIKI) as Nazwa[]).map(async (k) => { const t = await new THREE.TextureLoader().loadAsync(d[PLIKI[k]]); ustaw(k, slaby ? mniejsza(t, k === "tTwW" ? 4 : 2) : t, true); }));
    uTwG.value = 1; if (karta) { const r = karta; karta = null; ulepsz(r); }
  }).catch((e) => { console.warn("[twarz4k] mapy skóry nie wczytały się — dawna skóra", e); start = false; karta = null; });
}
/** „Słaby” (JL1: ta sama skóra co w 4K, a pamięci tyle co dotąd): przy obrazie do 1,3 mln pikseli twarz na cały ekran ma ok. 0,35 mm na piksel, więc barwniki i pory w połowie boku (0,5 mm) i kafel włosków w jednej czwartej (0,2 mm)
 *  wyglądają tak samo, a komplet zajmuje 3,8 MB zamiast 21. Mniejsze mapy schodzą też z karty, gdy nikogo nie widać z bliska (porzadki.ts). */
function mniejsza(t: THREE.Texture, ile: number): THREE.Texture {
  const i = t.image as HTMLImageElement, c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.width / ile)); c.height = Math.max(1, Math.round(i.height / ile)); const g = c.getContext("2d"); if (!g) return t;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); return new THREE.CanvasTexture(c);
}
function ustaw(k: Nazwa, t: THREE.Texture, zPaczki: boolean): void {
  t.colorSpace = THREE.NoColorSpace; if (zPaczki) t.flipY = false; t.wrapS = k === "tTwW" ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, anizotropia4k()); t.userData.wspolna = true; t.needsUpdate = true;
  zarejestrujTeksture(t, { nazwa: PLIKI[k], scena: "wspolne" }); const s = T[k].value; T[k].value = t; if (s && s !== pusta()) s.dispose();
}
/** Diagnostyka (arkusz twarzy `--mapy 1`): wymiary map skóry używanych teraz przez wszystkie twarze. */
export const mapyTwarzy = (): string[] => (Object.keys(PLIKI) as Nazwa[]).map((k) => { const t = T[k].value, i = t?.image as { width?: number; height?: number } | undefined; return `${PLIKI[k]} ${i?.width ?? 0}×${i?.height ?? 0}${(t as THREE.CompressedTexture | null)?.isCompressedTexture ? " (skompresowana)" : ""}`; });
/** Ostre mapy z plików (2.3.0, T1/E2): barwniki 2048 px, wypukłość skóry (pory, bruzdki, usta) 4096 px — ok. 0,1 mm na piksel z przodu twarzy, tyle ile widać w zbliżeniu na cały ekran 4K.
 *  Na karcie są skompresowane (ASTC / BC7 / ETC2, 1 bajt na piksel): komplet zajmuje ok. 24 MB, a dotychczasowy 1024 px bez kompresji 21 MB, więc telefon dostaje je prawie za darmo. Bez kompresji (starsza karta)
 *  telefon zostaje przy mapach z paczki. Wczytywane po jednej — kilka transkodowań naraz zatrzymywało obraz. */
const OSTRE: Nazwa[] = ["tTwN", "tTwM", "tTwC", "tTwS", "tTwZ", "tTwW"], KOMPRESJE = ["WEBGL_compressed_texture_astc", "EXT_texture_compression_bptc", "WEBGL_compressed_texture_etc"];
function ulepsz(renderer: THREE.WebGLRenderer): void {
  const p = profilAktywny().profil; if (ulepszone || !uTwG.value || p === "slaby" || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return;
  const zKompresja = KOMPRESJE.some((e) => { try { return renderer.extensions.has(e); } catch { return false; } }), n4k = zKompresja && renderer.capabilities.maxTextureSize >= 4096 && !naSrednim() /* „Średni”: wypukłość skóry twarzy z mapy 2048 px, 2,7 zamiast 10,7 MB */; if (!zKompresja && p !== "wysoki" && p !== "ultra") return; ulepszone = true;
  void (async () => { await new Promise((ok) => setTimeout(ok, naTelefonie(0, 4000))); // telefon: najpierw scena
    for (const k of OSTRE) { const plik = k === "tTwN" && n4k ? "twarz-n-4k" : PLIKI[k]; try { const t = await ladujTeksture({ ktx2: `3d/tekstury/twarz/${plik}.ktx2`, zapas: `3d/tekstury/twarz/${PLIKI[k]}.webp` }, renderer, { srgb: false, scena: "wspolne", nazwa: plik }), c = !!(t as THREE.CompressedTexture).isCompressedTexture; if (!c && naTelefonie(false, true)) { t.dispose(); return; /* plik KTX2 się nie wczytał: zwykły obraz 2048 px zająłby pięć razy więcej pamięci */ } ustaw(k, t, !c); } catch { /* zostaje wersja z paczki */ } } })();
}

/** Barwa odniesienia tekstury skóry modelu (liniowo): czoło i nasada nosa — mapy są względem niej. */
export const ODNIESIENIE_SKORY: [number, number, number] = [0.687, 0.337, 0.202];

const hasz = (p: ParametryTwarzy, s: number) => { const x = Math.sin((p.ziarno + s * 0.137) * 12989.8) * 43758.5453; return x - Math.floor(x); };
/** Osobnicza linia włosów na czole w farbie (twarzModelu, LINIA_W): szczyt pośrodku i cofnięte rogi [stopnie elewacji]. Karty włosów (wlosyModelu.karty4k) idą za tą samą linią. */
export const liniaCzola = (p: ParametryTwarzy): { szczyt: number; rogi: number } => ({ szczyt: hasz(p, 7) * 5 - 1.5, rogi: 1 + 3.2 * hasz(p, 2) });
/** 0–1: jak jasny jest zarost osoby (blond, rudy) — te same progi co `jasP` w shaderze zarostu. */
const jasnyZarost = (p: ParametryTwarzy): number => { const w = barwaWlosow3D(p.wlosy); const t = Math.max(0, Math.min(1, (0.3 * w[0] * w[0] + 0.55 * w[1] * w[1] + 0.15 * w[2] * w[2] - 0.035) / 0.115)); return t * t * (3 - 2 * t) * (1 - p.siwizna); };
/** Lekki makijaż kobiet z DNA: pomadka w jednym z czterech odcieni (barwa skóry warg, liniowo) u nieco ponad połowy dorosłych, zwykle delikatna, i ciemniejsza linia rzęs. Mężczyźni i dzieci: brak. */
const POMADKI = [[0.46, 0.165, 0.165], [0.40, 0.070, 0.070], [0.43, 0.205, 0.160], [0.33, 0.085, 0.110]] as const;
function makijaz(p: ParametryTwarzy, ciemna: number): { usta: THREE.Vector4; rzesy: number } {
  if (p.plec !== "K" || p.dziecko) return { usta: new THREE.Vector4(0, 0, 0, 0), rzesy: 0 };
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mk = hasz(p, 11), w = p.wiek ?? 30, doros = sm(15, 19, w), [r, g, b] = POMADKI[Math.floor(hasz(p, 12) * 3.999)], k = 1 - 0.5 * ciemna;
  return { usta: new THREE.Vector4(r * k, g * k, b * k, sm(0.42, 1, mk) * doros * 0.62 * (1 - 0.35 * sm(62, 78, w))), rzesy: (0.45 + 0.55 * mk) * (0.55 + 0.45 * doros) };
}
/** Uniformy skóry osoby. */
export function uniformySkory4k(p: ParametryTwarzy, karnacja: THREE.Color): Record<string, THREE.IUniform> {
  wczytaj(); for (const k of Object.keys(T) as Nazwa[]) T[k].value ??= pusta();
  const lum = karnacja.r * 0.2126 + karnacja.g * 0.7152 + karnacja.b * 0.0722, ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wiek = Math.min(1, Math.max(0, ((p.wiek ?? 26) - 25) / 40)), typ = p.brwiGrub > 0.72 ? 1 : p.brwiGrub < 0.26 ? 2 : hasz(p, 3) < 0.28 ? 3 : 0;
  const mk = makijaz(p, 1 - ss(0.05, 0.24, lum));
  return { ...T, uTwG, uTwO: { value: new THREE.Vector4(Math.min(1, wiek * 0.85 + p.zmarszczki * 0.2), 1 - ss(0.05, 0.24, lum), typ, hasz(p, 7)) }, uTwP: { value: new THREE.Vector4(hasz(p, 1), hasz(p, 2), 0.85 + 0.3 * hasz(p, 4), (0.8 + 0.4 * hasz(p, 5)) * (p.dziecko && p.dziecko < 13 ? 0.45 : p.plec === "K" ? 0.72 : 1) * (0.72 + 0.28 * ss(20, 38, p.wiek ?? 26)) /* młoda skóra gładsza */) }, uTwK: { value: p.plec === "K" || p.dziecko ? 1 : Math.max(0.8 * (1 - ss(12, 16, p.wiek ?? 26)), 0.8 * jasnyZarost(p)) }, uTwM: { value: mk.usta }, uTwL: { value: mk.rzesy } }; // blondyni: bez cienia po goleniu z mapy skór (oliwkowy dół twarzy)
}

export const GLSL_SKORA_4K = /* glsl */ `
#ifdef SKORA_4K
uniform sampler2D tTwM; uniform sampler2D tTwS; uniform sampler2D tTwC; uniform sampler2D tTwN; uniform sampler2D tTwZ; uniform sampler2D tTwW; uniform float uTwG;
uniform vec4 uTwO; // wiek skóry, ciemność karnacji, wzór brwi 0–3, los osoby
uniform vec4 uTwP; // los 1, los 2, siła ukrwienia, siła faktury
uniform float uTwK; // twarz bez zarostu (kobiety, dzieci): dół twarzy w barwie policzków
uniform vec4 uTwM; uniform float uTwL; // kobiety: pomadka (barwa, siła), linia rzęs
vec2 gTwUv = vec2(0.5), gTwX = vec2(0.0), gTwY = vec2(0.0); float gTwPx = 0.0005 /* wielkość piksela na skórze [m] */, gTwW = 0.0, gTwF = 0.0, gTwAO = 1.0, gTwWl = 0.0, gTwJas = 0.0 /* jasne włosy malowane na skórze */, gTwGl = 0.0 /* skóra głowy zasłonięta dłuższymi włosami: bez własnego połysku */, gTwSt = 0.0 /* cień styku warg i kącików ust */, gTwPom = 0.0; vec3 gTwNG = vec3(0.0, 0.0, 1.0); vec3 gTwN = vec3(0.5, 0.5, 1.0), gTwZ = vec3(0.5, 0.5, 0.0);
const vec3 TW_MEL = vec3(0.4143, 0.3570, 0.8372), TW_KREW = vec3(0.2988, 0.6838, 0.6657);
/** układ kątowy głowy — te same wzory co skora_twarzy.py */
vec2 twNaMape(float az, float el) { float a = abs(az), e = abs(el); return vec2(0.5 + 0.5 * sign(az) * (0.75 * (1.0 - (1.0 - a) * (1.0 - a)) + 0.25 * a), 0.5 - 0.5 * sign(el) * (0.55 * (1.0 - (1.0 - e) * (1.0 - e)) + 0.45 * e)); }
void twUklad(vec3 p) { gTwPx = max(length(dFdx(p)), length(dFdy(p)));
  vec3 r = p - vec3(0.0, -0.005, -0.072); float el = atan(r.y, length(r.xz)) * 0.63661977;
  gTwUv = twNaMape(atan(r.x, r.z) * 0.31830989, el);
  gTwX = dFdx(gTwUv); gTwY = dFdy(gTwUv); if (abs(gTwX.x) > 0.4) gTwX.x = 0.0; if (abs(gTwY.x) > 0.4) gTwY.x = 0.0; // szew z tyłu głowy
  { float wS = 0.023 * smoothstep(0.0, -0.02, r.z); if (r.x < 0.0 && r.x > -wS) gTwUv = twNaMape(atan(szumT(p * 420.0) * 0.9 + 0.05 < smoothstep(-wS, 0.0, r.x) ? -r.x : -2.0 * wS - r.x, r.z) * 0.31830989, el); } // pas 2 cm na prawo od środka potylicy: w mapach są tam poziome smugi (trójkąty przecięte szwem) — bierze odbicie skóry z obu swoich stron, wymieszane drobnym szumem
  gTwW = uTwG * smoothstep(-0.70, -0.58, el) * step(1.58, p.y / 0.9 + 1.7736); }
/** ile skóry starszej: wiek osoby + mapa zmarszczek z DNA + mina (czoło, lwia zmarszczka, kurze łapki, bruzdy) */
float twFaldy(vec3 p, float ax) { float tw = smoothstep(-0.05, 0.0, p.z);
  float cz = smoothstep(0.02, 0.036, p.y), ku = exp(-pow((ax - 0.057) / 0.015, 2.0) - pow((p.y + 0.004) / 0.022, 2.0)), br = exp(-pow((ax - 0.03) / 0.015, 2.0) - pow((p.y + 0.058) / 0.026, 2.0)), lw = exp(-pow(ax / 0.013, 2.0) - pow((p.y - 0.016) / 0.016, 2.0));
  return clamp(uTwO.x * 0.8 + tw * (cz * (uZStarz.x * 0.6 + uZMim.x * 0.95) + ku * (uZStarz.y * 0.7 + uZMim.z * 0.95) + br * (uZStarz.z * 0.55 + uZMim.w * 0.8) + lw * (uZStarz.w * 0.6 + uZMim.y * 0.95)), 0.0, 1.25); }
/** brzegi czerwieni warg (te same co w bryle: ksztaltTwarzy4k brzegGornej, brzegDolnej); zarost kończy się na nich. Górny: od szczytów łuku Kupidyna prosto ku kącikom (portrety); wysoki aż do boków robił z ust kopułę, „smutną podkówkę” */
float twGornaW(float ax) { return -0.0663 + 0.0011 * exp(-pow((ax - 0.0057) / 0.0033, 2.0)) - 0.0006 * exp(-pow(ax / 0.0022, 2.0)) - 0.0066 * pow(clamp((ax - 0.0055) / 0.0197, 0.0, 1.0), 0.95); }
/** dolny. POMIAR barwy na 10 portretach bez zarostu: czerwień dolnej wargi ma 10–12% szerokości ust pośrodku, 15% w jednej trzeciej i jeszcze 8% tuż przed kącikiem; u nas było 20–22% i urywała się wcześniej — romb zamiast ust */
float twDolnaW(float ax) { return -0.0823 - 0.0006 * exp(-pow((ax - 0.009) / 0.005, 2.0)) + 0.0082 * pow(smoothstep(0.008, 0.0258, ax), 1.9); }
/** skóra osoby: barwa bazowa × barwniki i szczegół z map */
vec3 twSkora(vec3 baza, vec3 p, float ax) {
  gTwF = twFaldy(p, ax); gTwN = textureGrad(tTwN, gTwUv, gTwX, gTwY).rgb; gTwZ = textureGrad(tTwZ, gTwUv, gTwX, gTwY).rgb;
  vec3 m = textureGrad(tTwM, gTwUv, gTwX, gTwY).rgb, s = textureGrad(tTwS, gTwUv, gTwX, gTwY).rgb, c = textureGrad(tTwC, gTwUv, gTwX, gTwY).rgb, o = mix(m, s, uTwO.x * 0.9);
  o.b = m.b + (s.b - 0.5) * min(gTwF, 1.0); o = (o - 0.5) * vec3(1.8, 1.8, 1.6); c = (c - 0.5) * vec3(1.1, 1.3, 1.2); o = mix(o, c, uTwO.y * vec3(0.75, 0.8, 0.6));
  { float dT = max(uTwK, 0.6 * (1.0 - uTwO.y)) * 0.95 * smoothstep(-0.046, -0.064, p.y) * smoothstep(-0.05, 0.01, p.z) * smoothstep(0.85, 1.2, length(vec2(ax / 0.0265, (p.y + 0.0722) / 0.0132))); /* bez warg */ o.xy = mix(o.xy, vec2(-0.03, 0.02) + (o.xy - 0.08) * 0.12, dT); o.z *= 1.0 - 0.4 * dT; } // cień po goleniu ze skór męskich w mapie: u kobiet żółtawe plamy na brodzie, u ogolonych mężczyzn brudne smugi na policzku i żuchwie (zarost osoby rysuje twarzModelu)
  { float nM = exp(-pow(ax / 0.021, 4.0) - pow((p.y + 0.029) / 0.027, 4.0)) * smoothstep(-0.005, 0.02, p.z) * smoothstep(-0.0615, -0.0560, p.y) /* nad wargami; dawny warunek na czerwień omijał najczerwieńsze miejsca i zostawała na nosie postrzępiona, brązowa łatka */; o.xy -= max(o.xy - vec2(0.0, 0.03), 0.0) * 0.72 * nM; } // nos jak policzki: w mapie był czerwony na czubku i brązowy po bokach
  if (uTwK > 0.95) { float nK = exp(-pow(ax / 0.029, 4.0) - pow((p.y + 0.022) / 0.034, 4.0)) * smoothstep(-0.005, 0.02, p.z) * smoothstep(-0.0615, -0.0560, p.y); o.xy -= max(o.xy - vec2(-0.02, 0.0), 0.0) * 0.55 * nK; o.z *= 1.0 - 0.45 * nK; o.xy *= 0.80; } // kobiety i dzieci: równiejsza barwa skóry, nos bez brązowych pasów po bokach (uśredniona skóra mężczyzn ze skanów)
  { float wK = smoothstep(0.345, 0.395, abs(gTwUv.x - 0.5)) * smoothstep(0.50, 0.67, gTwUv.y); o *= 1.0 - wK; gTwN.xy = mix(gTwN.xy, vec2(0.5), 0.9 * wK); gTwZ.xy = mix(gTwZ.xy, vec2(0.5), wK); } // kark za uszami: w mapie były tam brązowe plamy (cień włosów ze skanów), rozciągnięte smugi i ostra granica w kształcie litery V z gładką skórą głowy; pory daje drobny kafel
  o.y *= uTwP.z; o.y = o.y > 0.3 ? 0.3 + (o.y - 0.3) * (mix(0.6, 0.42, uTwO.y) + 0.12 * uTwK) : o.y; // czerwień warg bez „szminki”
  vec3 kolW = vec3(1.0); { // czerwień warg: maska po brzegach czerwieni siatki (łuk Kupidyna u góry, łagodny łuk u dołu), barwa względem skóry osoby. POMIAR na zdjęciach i w pracach: jasna skóra — wargi o 11–14 L* ciemniejsze, a* +10, b* −4; było a* +3 i w słońcu meczu wargi zlewały się ze skórą w beżowy wałek
    float ga = twGornaW(ax), da = twDolnaW(ax), kbW = step(0.95, uTwK); /* kobiety i dzieci */
    float szB = (szumT(p * 520.0) - 0.5) * 0.0011, wU = smoothstep(ga + 0.0011, ga - 0.0011, p.y + szB) * smoothstep(da - 0.0022, da + 0.0030, p.y + szB) * (1.0 - mix(0.75, 0.60, kbW) * smoothstep(mix(0.28, 0.42, kbW), mix(0.86, 1.0, kbW), (-0.0729 - p.y) / max(-0.0729 - da, 0.001))) /* dolna warga jaśnieje ku dołowi i miękko przechodzi w skórę — z ostrym brzegiem wyglądała na wydętą */ * (1.0 - 0.6 * smoothstep(0.0212, 0.0252, ax)) * smoothstep(0.0262, 0.0240, ax) /* czerwień blednie ku kącikowi i na nim się kończy */ * smoothstep(0.0, 0.02, p.z), sw = (0.80 + 1.35 * (uTwP.z - 0.85)) * (1.0 - 0.22 * uTwO.x) * mix(0.84, 0.80, uTwK) /* siła osoby 0,8–1,2; z wiekiem wargi bledną; na gładkiej, jasnej twarzy (kobiety, dzieci, blondyni) ta sama siła wyglądała jak szminka */ * (1.0 + 0.16 * step(0.01, uTwL)), dolW = smoothstep(-0.0722, -0.0748, p.y);
    float tW1 = smoothstep(0.05, 0.45, uTwO.y), tW2 = smoothstep(0.5, 1.0, uTwO.y);
    vec3 gorW = mix(mix(vec3(0.586, 0.510, 0.634), vec3(0.346, 0.345, 0.465), tW1), vec3(0.471, 0.567, 0.728), tW2), dlW = mix(mix(vec3(0.650, 0.507, 0.613), vec3(0.648, 0.529, 0.678), tW1), vec3(0.960, 0.930, 1.149), tW2); /* 1.01.2027: wartości wprost z pomiaru (niżej) dawały w grze chłodny róż jak pomadka — na gotowym obrazie nasycenie mniejsze o ok. 18%, odcień o 12° bliżej skóry tej osoby (ciemna skóra: o połowę mniejsza zmiana) */
    kolW = mix(vec3(1.0), pow(mix(gorW, dlW, dolW), vec3(sw)), wU); /* POMIAR na 28 oficjalnych portretach w tym samym świetle, względem czoła i policzków: jasna skóra — górna −21 L*, +13 a*, −3 b*, dolna −11, +14, −6; ciemna — górna −12, −5, −10, dolna o tej samej jasności, +3, −4; śniada pośrodku ma górną wyraźnie ciemniejszą. Z różową wargą na ciemnej skórze i przy czarnej brodzie usta wyglądały jak doklejone */
    gTwPom = wU * uTwM.w;
    o = mix(o, vec3(0.25 * o.x, 0.3 * (o.y - 0.36), 0.4 * o.z), wU); gTwGl = max(gTwGl, 0.55 * wU); /* suche wargi: bez białego odblasku, który robił z nich silikon */
    gTwSt = smoothstep(0.0, 0.02, p.z) * max(0.8 * exp(-pow((p.y + 0.0729 + 0.0003 * smoothstep(0.018, 0.0238, ax)) / 0.0018, 2.0)) * smoothstep(0.0262, 0.0215, ax), 0.62 * exp(-pow((ax - 0.0249) / 0.0021, 2.0) - pow((p.y + 0.0731) / 0.0019, 2.0))); } // styk warg i kąciki: miękki cień zamiast ostrej, jasnej krawędzi dolnej wargi
  { float dO = length(vec3(ax, p.y, p.z) - vec3(0.02844, -0.00315, 0.00207)) - 0.01503; gTwSt = max(gTwSt, 0.9 * smoothstep(0.0021, 0.0008, dO) * smoothstep(-0.0036, -0.0058, p.y) * step(0.0, p.z)); } // brzeg dolnej powieki: wilgotny, różowy i osłonięty rzęsami — słońce robiło z niego białą kreskę pod tęczówką
  { float mlT = 1.0 - smoothstep(0.08, 0.36, uTwO.x), prz = smoothstep(-0.005, 0.02, p.z), wM = mlT * prz * max(smoothstep(0.018, 0.034, p.y) * smoothstep(0.105, 0.085, p.y), max(exp(-pow((ax - 0.031) / 0.012, 2.0) - pow((p.y + 0.060) / 0.021, 2.0)), exp(-pow((ax - 0.031) / 0.018, 2.0) - pow((p.y + 0.0215) / 0.0085, 2.0)))); // młodzi (do ok. 32 lat): mapy skóry to średnia z dorosłych — linie na czole, bruzda od nosa i cień pod oczami dodawały 10 lat; zostają same pory
    if (wM > 0.01) { vec2 nb = textureLod(tTwN, gTwUv, log2(float(textureSize(tTwN, 0).x) / 143.0)).xy; gTwN.xy -= (nb - 0.5) * wM; gTwN.b = mix(gTwN.b, max(gTwN.b, 0.95), wM * 0.8); o.z = mix(o.z, min(o.z, 0.0), wM * 0.6); } }
  baza = mix(vec3(dot(baza, vec3(0.3, 0.55, 0.15))), baza, mix(1.0, 0.8, uTwO.y)); // ciemna karnacja: mniej pomarańczowa (melanina gasi czerwień)
  vec3 kolS = baza * kolW * exp(-(o.x * TW_MEL + o.y * mix(1.0, 0.62, uTwO.y) * TW_KREW + o.z * 0.62 * uTwP.w)); kolS = mix(kolS, uTwM.rgb * (0.72 + 0.28 * clamp(dot(kolS, vec3(0.6, 0.3, 0.1)) * 2.4, 0.0, 1.3)), gTwPom); // pomadka zachowuje rysunek warg
  if (uTwL > 0.01 && p.y > -0.012 && p.y < 0.006 && ax > 0.014 && ax < 0.046) { float a4 = ax / 0.9, y4 = p.y / 0.9 + 1.7736, t4 = (a4 - 0.0325) / 0.0157, l4 = 1.0 - t4 * t4; if (l4 > 0.0) { float yp = 1.7652 + 0.0022 * smoothstep(0.018, 0.031, a4) - 0.001 * smoothstep(0.040, 0.048, a4) + 0.0041 * pow(l4, 0.75), gr = 0.0013 + 0.0009 * smoothstep(0.028, 0.045, a4);
    kolS *= mix(vec3(1.0), vec3(0.20, 0.155, 0.14), uTwL * 0.72 * smoothstep(yp - 0.0009, yp - 0.0002, y4) * smoothstep(yp + gr, yp + gr * 0.25, y4) * smoothstep(0.0, 0.25, l4)); } } // linia rzęs: gęste nasady rzęs na brzegu górnej powieki
  return kolS * mix(vec3(1.0), vec3(0.50, 0.40, 0.40), gTwSt); }
${GLSL_BREW}
/** brwi z włosków: x pokrycie, y jasność włoska, z cień nasad; długość po łuku głowy (nie w rzucie z przodu — na skroni rzut rozciągał ogon brwi w kreskę) */
vec3 twBrwi(vec3 p, float ax) {
  float los = uTwO.w, u = (0.102 * atan(ax, p.z + 0.072) - 0.0050 - 0.8 * uBrwiT.w) / (0.0402 + 0.0086 * fract(los * 7.13)); // długość 47 ± 5 mm, odstęp 21–37 mm — osoba (28 portretów: w połowie krycia 35 ± 6)
  vec2 kB = brewKsztalt(u, los, uBrwiT.xyz); // męska brew: płaska i nisko nad okiem; łuk, szczyt, początek, ogon i zwężenie — osoba
  float vB = (p.y - kB.x) / (kB.y * 1.7); vec2 q = vec2((u + 0.06) / 1.12, (uTwO.z + 0.5 - 0.5 * clamp(vB, -0.98, 0.98)) / 6.0), dx = dFdx(q), dy = dFdy(q);
  if (u < -0.06 || u > 1.06 || abs(vB) > 1.0 || p.z < -0.03) return vec3(0.0); return textureGrad(tTwW, q, dx, dy).rgb * smoothstep(1.0, 0.86, abs(vB)) * vec3(1.0, 1.0, smoothstep(-0.03, 0.16, u) /* przy nosie same włoski, bez podkładu */); }
/** kafel zarostu: broda 0 — kilka dni, 1 — długi włos; dwie warstwy o różnej skali, bez widocznego powtórzenia */
vec3 twZarost(vec3 p, float broda) {
  vec2 q = vec2(atan(p.x, p.z + 0.072) * 0.1, -p.y) / 0.0162 + uTwP.xy * 7.0; vec2 dx = dFdx(q), dy = dFdy(q); vec2 sk = vec2(0.5, 1.0 / 3.0), pm = vec2(0.5 * broda, 2.0 / 3.0), br = vec2(0.004, 0.002);
  vec3 a = textureGrad(tTwW, pm + clamp(fract(q) * sk, br, sk - br), dx * sk, dy * sk).rgb; vec2 q2 = q * 1.31 + 0.43; vec3 b = textureGrad(tTwW, pm + clamp(fract(q2) * sk, br, sk - br), dx * 1.31 * sk, dy * 1.31 * sk).rgb;
  return vec3(max(a.r, b.r * 0.85), a.r > b.r ? a.g : b.g, max(a.b, b.b)); }
/** krótkie włosy na skórze głowy: x pokrycie, y jasność, z podkład; boki — kafel po obwodzie głowy, czubek — z góry (włosy ku czołu), bez bieguna; dl 0 ogolona … 1 kilka milimetrów */
vec3 twSkalp(vec3 p, vec3 n, float dl) {
  vec2 a = vec2(atan(p.x, p.z + 0.072) * 0.095, -p.y) / 0.0162 + uTwP.xy * 7.0, b = vec2(p.x, p.z) / 0.0162 + uTwP.yx * 5.0; float wt = smoothstep(0.56, 0.74, n.y); vec2 ax = dFdx(a), ay = dFdy(a), bx = dFdx(b), by = dFdy(b); if (abs(ax.x) > 4.0) ax.x = 0.0; if (abs(ay.x) > 4.0) ay.x = 0.0;
  vec2 sk = vec2(0.5, 1.0 / 3.0), br = vec2(0.004, 0.002), pm = vec2(0.0, 2.0 / 3.0), pd = vec2(0.5, 2.0 / 3.0); vec3 w = vec3(0.0);
  if (wt < 1.0) { vec2 f = clamp(fract(a) * sk, br, sk - br); w += (1.0 - wt) * mix(textureGrad(tTwW, pm + f, ax * sk, ay * sk).rgb, textureGrad(tTwW, pd + f, ax * sk, ay * sk).rgb, dl); }
  if (wt > 0.0) { vec2 f = clamp(fract(b) * sk, br, sk - br); w += wt * mix(textureGrad(tTwW, pm + f, bx * sk, by * sk).rgb, textureGrad(tTwW, pd + f, bx * sk, by * sk).rgb, dl); }
  return w; }
/** krople deszczu i potu (zbliżenie): komórki 6 mm w układzie głowy, losowy środek i promień 0,6–1,7 mm, większe spływają; gKrW krycie, gKrD pochylenie powierzchni kropli (osie głowy), gKrC przyciemnienie brzegu */
float gKrW = 0.0, gKrC = 0.0; vec3 gKrD = vec3(0.0);
void twKrople(vec3 p, float ile) { vec3 q = p / 0.006, i0 = floor(q - 0.5);
  for (int k = 0; k < 8; k++) { vec3 c = i0 + vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)), h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453); if (h.z > ile) continue;
    float r = 0.1 + 0.18 * h.x * h.x; vec3 d = q - c - 0.5 - (h - 0.5) * 0.45; if (d.y > 0.0 && h.x > 0.7) d.y *= 0.4; float l = dot(d, d) / (r * r);
    if (l < 1.0) { float kr = smoothstep(1.0, 0.75, l); if (kr >= gKrW) { gKrW = kr; gKrD = d / r * 1.5; gKrC = 0.11 * smoothstep(0.35, 0.95, l) * kr; } } } }
/** strużki potu: od linii włosów po skroniach, bokach czoła i policzkach — kręta ścieżka 1–1,6 mm zakończona kroplą; co 8 mm w poziomie, część wolna */
void twStruzki(vec3 p, float ile) { float luk = atan(p.x, p.z + 0.075) * 0.085, k = floor(luk / 0.008); vec3 h = fract(sin(vec3(k * 127.1 + 3.7, k * 269.5 + 1.3, k * 113.5 + 9.1)) * 43758.5453); if (h.x > ile) return;
  float y0 = 0.075 - 0.03 * h.y, y1 = y0 - 0.02 - 0.085 * h.z, w = 0.0005 + 0.00035 * h.y; if (p.y > y0 || p.y < y1 - 0.0018) return;
  float x = (fract(luk / 0.008) - 0.5) * 0.008 - sin(p.y * 95.0 + h.y * 6.28) * 0.0009 - sin(p.y * 37.0 + h.z * 6.28) * 0.0012, zw = w * (0.35 + 0.65 * smoothstep(y0, y1, p.y)) * (0.75 + 0.25 * sin(p.y * 410.0 + h.x * 40.0));
  float l = min(x * x / (zw * zw), (x * x + (p.y - y1) * (p.y - y1) * 0.7) / 0.0000017); if (l < 1.0) { float kr = smoothstep(1.0, 0.7, l) * 0.85; if (kr >= gKrW) { float gl = (p.y - y1) / 0.0013; gKrW = kr; gKrD = vec3(x / zw * 1.2 * sign(max(0.0, p.z + 0.075) + 1e-4), abs(gl) < 1.0 ? gl * 1.1 : 0.0, 0.0); gKrC = 0.05 * kr; } } }
/** normalna skóry: pory, usta, fałdy powiek + zmarszczki starszej skóry i miny; układ styczny z pochodnych (jak getTangentFrame w three) */
vec3 twNormalna(vec3 N, vec3 vp) {
  vec2 n = (gTwN.xy * 2.0 - 1.0) * (mix(1.55, 1.15, step(1500.0, float(textureSize(tTwN, 0).x))) /* ostra mapa ma nachylenia 1,8 raza większe niż rozmyta 1024 px (0,073 wobec 0,040): z tą samą siłą policzek dwudziestolatka był jak skórzana torba */ * uTwP.w) + (gTwZ.xy * 2.0 - 1.0) * gTwF * 1.7; vec3 q0 = dFdx(vp), q1 = dFdy(vp), a = cross(q1, N), b = cross(N, q0), tx = a * gTwX.x + b * gTwY.x, ty = a * gTwX.y + b * gTwY.y;
  float d = max(dot(tx, tx), dot(ty, ty)), sk = d <= 0.0 ? 0.0 : inversesqrt(d); return normalize(N + (tx * n.x + ty * n.y) * sk * gTwW * (1.0 - gTwWl * 0.8)); }
#endif
`;

/** Światło kierunkowe na skórze: rozproszenie pod naskórkiem (czerwień owija się dalej za granicę cienia niż zieleń i błękit), faktura słabiej
 *  w świetle rozproszonym niż w połysku. Podmiana wiersza RE_Direct_Physical w lights_physical_pars_fragment. */
export const GLSL_SWIATLO_SKORY = /* glsl */ `
#ifdef SKORA_4K
  { vec3 nR = normalize(mix(gTwNG, geometryNormal, 0.45)); float nl = dot(nR, directLight.direction); vec3 w = vec3(0.125, 0.095, 0.082) * mix(1.0, 0.6, uTwO.y), d = clamp((nl + w) / (1.0 + w), 0.0, 1.0); d *= d * 0.35 + 0.65;
    reflectedLight.directDiffuse += directLight.color * twZaslona(directLight.direction) * d * BRDF_Lambert(material.diffuseColor) * mix(1.0, gTwAO, 0.45); }
#else
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
#endif
`;

/** Światło zza głowy (jupitery po drugiej stronie boiska, lampy konturowe portretu) nie rzuca w grze cienia, więc padało na boki nosa przez policzek i oczodół i robiło po obu stronach grzbietu szare, błyszczące plamy.
 *  `vTwF` — przód głowy w układzie kamery (po kościach). */
export const GLSL_ZASLONA_NOSA = /* glsl */ `
varying vec3 vTwF;
float twZaslona(vec3 L) { float a = abs(vTw.x), m = smoothstep(0.0040, 0.0078, a) * smoothstep(0.0240, 0.0165, a) * smoothstep(-0.0530, -0.0410, vTw.y) * smoothstep(0.0060, -0.0070, vTw.y) * smoothstep(0.0, 0.012, vTw.z); return 1.0 - m * smoothstep(0.15, -0.20, dot(L, normalize(vTwF))); }
`;
export const GLSL_ZASLONA_WIERZCH = "#include <defaultnormal_vertex>\n#ifdef USE_SKINNING\n  vTwF = normalize((modelViewMatrix * vec4(mat3(skinMatrix) * vec3(0.0, 0.0, 1.0), 0.0)).xyz);\n#else\n  vTwF = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);\n#endif";

/** Haczyk materiału głowy (kompilacja shadera): renderer znany jest dopiero tutaj. Gdy mapy z paczki jeszcze się wczytują, ostre ruszą zaraz po nich (`wczytaj`) — dotąd przy jednej, dwóch osobach w scenie nie wczytywały się wcale. */
export function klatkaSkory4k(renderer: THREE.WebGLRenderer): void { if (ulepszone) return; if (uTwG.value) ulepsz(renderer); else karta = renderer; }
/* po ostatniej scenie meczu nikt nie trzyma jego renderera (jak w kon3d.ts) */ ((globalThis as { __poMeczu?: Set<() => void> }).__poMeczu ??= new Set()).add(() => { karta = null; });
/** Nowy kontekst grafiki: tekstury skompresowane trzeba wczytać ponownie. */
export function odnowSkore4k(): void { ulepszone = false; }
export const maSkore4k = (oczy3d: boolean, m: THREE.Material): boolean => oczy3d && !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial;
