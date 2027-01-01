// Tkaniny strojów: nakłada na materiał koszulki / spodenek / getrów wygenerowane mapy (scripts/generatory/tkaniny.py):
// mikrostrukturę dzianiny (mapa normalnych + ORM: okluzja w splocie, szorstkość), miękkie fałdy rzutowane w przestrzeni modelu,
// szwy boczne i rękawów, nadruk sponsora na piersi (folia — gładsza, ze spękaniami, przykrywa splot) oraz stan w trakcie meczu:
// smugi trawy, błoto, przemoczenie w deszczu (ustawStanStroju — same uniformy, bez rekompilacji).
// Działa jako dodatek do istniejącego onBeforeCompile materiału (wzory pasy/rękawy i dekolt z pilkarzModel.ts zostają).
// Tylko MeshStandardMaterial (pełna grafika) — w trybie „lekkim” (Lambert) funkcja nic nie robi.
import * as THREE from "three";
import { dodatekTSL } from "../renderer/zgodnosc"; // P16
import { profilAktywny } from "../../jakosc4k/profil";
import { WILGOC_SKORY } from "../skoraJednolita"; // 2.1.20: deszcz moczy też skórę (wspólny stan pogody)
import { ladujTeksture } from "../../jakosc4k/ktx2"; // 2.1.18: tkaniny wysoki/4K z pliku (KTX2 lub WebP)
import { GLSL_FALDY_4K, mapaFald, OKNO_FALD, OSIE_TKANINY_DEKL, OSIE_TKANINY_VERT } from "../strojFaldy4k"; // grafika 4K: fałdy z symulacji tkaniny (koszulka, spodenki)
import { GLSL_BRZEG_4K, GLSL_SPLOT_4K, GLSL_SPLOT_NORMALNA_4K } from "../strojGladki4k"; // grafika 4K: splot w układzie modelu i podwinięty brzeg
import { TK_BRUD, TK_FALDY_N, TK_GETRY_N, TK_GETRY_ORM, TK_KOSZULKA_N, TK_KOSZULKA_ORM, TK_SPODENKI_N, TK_SPODENKI_ORM } from "./tkaninyDane";
/** Plamy w miejscu kontaktu (wspólne dla tkanin i ciała): rodzaj 0 trawa, 1 błoto, 2 piasek, 3 krew. Wymaga `ax` (udział boku); `bl` — ile błota, `kr` — ile świeżej krwi (połysk).
 *  Krew: R.z — ziarno (każdy uraz inny), R.w — 1 strużka na skórze (od rany w dół, wąska, kręta, z kroplą na końcu i rozmazem po otarciu), 2 krople i rozmaz wsiąknięte w materiał (miękki brzeg:
 *  krew rozchodzi się w tkaninie włoskowato — pubmed.ncbi.nlm.nih.gov/27475631; NIST, „Interaction of Blood and Fabrics”). Kształt, liczba kropel i barwa: MODEL. */
export const GLSL_PLAMA = (poz: string, tex: string, P: string, R: string, bl: string, kr: string) => `{ vec2 bq = vec2(mix(${poz}.x, ${poz}.z, ax), ${poz}.y); vec3 b1 = texture2D(${tex}, bq * vec2(5.1, 2.6) + 0.21).rgb, b2 = texture2D(${tex}, bq * vec2(17.0, 6.0)).rgb;
    for (int i = 0; i < 8; i++) { vec4 P = ${P}[i], R = ${R}[i]; if (R.y < 0.01) continue;
      if (R.x > 2.5) { vec2 q = vec2(${poz}.x - P.x, P.y - ${poz}.y) / P.w; if (abs(${poz}.z - P.z) > 0.06 || abs(q.x) > 12.0 || q.y < -4.0 || q.y > 36.0) continue;
        float s = R.z * 6.283, st = R.z > 0.5 ? 1.0 : -1.0, dr = texture2D(${tex}, bq * vec2(61.0, 37.0) + R.z).g, k = 0.0, roz = 0.0;
        if (R.w < 1.5) { float L = 14.0 + 16.0 * fract(R.z * 7.3), t = clamp(q.y / L, 0.0, 1.0), cx = (sin(q.y * 0.42 + s) - sin(s)) * 0.6 + st * t * 1.3, hw = mix(0.95, 0.42, t) * (0.3 + 1.35 * dr) * (0.75 + 0.4 * sin(q.y * 0.9 + s * 3.0)) + 0.35 * smoothstep(0.88, 0.97, t);
          k = smoothstep(hw, hw * 0.55, abs(q.x - cx)) * smoothstep(-0.5, 0.0, q.y) * smoothstep(L + 0.5, L - 0.2, q.y); k = max(k, smoothstep(1.3, 0.6, length(vec2(q.x * 0.55 + q.y * 0.5 * st, q.y * 1.5 - q.x * 0.35 * st)) + (dr - 0.5) * 1.5) * step(R.w, 1.1)); /* ukośne, poszarpane rozcięcie, nie kropka */
          roz = smoothstep(1.0, 0.1, length((q - vec2(st * 3.4, L * 0.35)) / vec2(4.2, 1.9))) * smoothstep(0.3, 0.75, dr) * 0.75;
          vec3 sw = vec3(0.27, 0.008, 0.006), sch = vec3(0.085, 0.004, 0.004); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.85, 0.3, 0.26) + vec3(0.04, 0.0, 0.0), roz * R.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(sch, sw, smoothstep(0.45, 0.95, k)), smoothstep(0.05, 0.5, k) * 0.93 * R.y); ${kr} = max(${kr}, k * R.y);
        } else { for (int j = 0; j < 6; j++) { float fj = float(j), h1 = fract(sin(fj * 12.99 + s * 7.7) * 437.58), h2 = fract(sin(fj * 78.23 + s * 3.1) * 915.71), h3 = fract(sin(fj * 39.35 + s * 5.3) * 271.13); vec2 d = q - vec2((h1 - 0.5) * 1.7, h2 * 2.4 - 0.6); float r = 0.07 + 0.17 * h3 * h3; d.y *= 0.8;
            k = max(k, smoothstep(r * 1.5, r * 0.45, length(d) + (dr - 0.5) * r * 0.7) * (0.65 + 0.35 * h1)); }
          roz = smoothstep(1.0, 0.0, length((q - vec2(st * 0.3, 0.3)) / vec2(0.8, 0.34))) * smoothstep(0.35, 0.8, dr * 0.6 + b2.r * 0.4) * 0.5; float kk = max(k, roz);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.07, 0.06) + vec3(0.075, 0.004, 0.003), kk * 0.88 * R.y); }
        continue; }
      vec3 dq = (${poz} - P.xyz) / vec3(P.w, P.w * 1.55, P.w); float dd = length(dq); if (dd > 1.6) continue;
      float szum = (b1.r - 0.5) * 0.9 + (b2.g - 0.5) * 0.45, m = smoothstep(1.0, 0.3, dd + szum) * R.y, jad = smoothstep(0.6, 0.1, dd + szum * 1.3) * R.y; // smuga i ciemniejszy środek
      vec3 tr = diffuseColor.rgb * vec3(0.3, 0.44, 0.13) + vec3(0.016, 0.034, 0.004), bl = diffuseColor.rgb * vec3(0.22, 0.18, 0.13) + vec3(0.085, 0.056, 0.032) * (0.7 + 0.6 * b2.b), pi = diffuseColor.rgb * 0.3 + vec3(0.46, 0.35, 0.21) * (0.75 + 0.35 * b2.b);
      vec3 kp = R.x < 0.5 ? mix(tr, tr * 0.62, jad * 0.7) : R.x < 1.5 ? bl : pi; diffuseColor.rgb = mix(diffuseColor.rgb, kp, m * (R.x < 0.5 ? 0.82 : 0.92)); if (R.x > 0.5) ${bl} = max(${bl}, m); } }`;

export type RodzajTkaniny = "koszulka" | "spodenki" | "getry";

/** Powtórzenia kafla na UV modelu (UV MakeHuman: cały człowiek w kwadracie 0..1, tułów ≈ 0,5 UV ≈ 1 m obwodu). */
const POWTORZENIA: Record<RodzajTkaniny, number> = { koszulka: 32, spodenki: 30, getry: 34 };
/** Siła mapy normalnych (dzianina wyraźniejsza niż gładki poliester spodenek). */
/** 2.1.18: koszulka = gładki poliester sublimowany (FILMY_ANALIZA §10.5: faktura niewidoczna; gracz: „nie sweter”) — 0,3. */
const SILA: Record<RodzajTkaniny, number> = { koszulka: 0.3, spodenki: 0.4, getry: 0.7 };
const ZRODLA: Record<RodzajTkaniny, [string, string]> = {
  koszulka: [TK_KOSZULKA_N, TK_KOSZULKA_ORM], spodenki: [TK_SPODENKI_N, TK_SPODENKI_ORM], getry: [TK_GETRY_N, TK_GETRY_ORM],
};

const _tex = new Map<string, THREE.Texture>();
/** 2.1.18: tkaniny z Blendera wg tieru — średni: 512 px wbudowane (tkaninyDane.ts); wysoki i 4K: 1024 px z pliku (public3d → 3d/):
 *  KTX2 (ASTC/BC7/ETC w GPU, ui/jakosc4k/ktx2.ts) albo WebP, wczytane leniwie przy pierwszej kompilacji materiału (renderer z onBeforeCompile)
 *  w miejsce wbudowanych; brak pliku (aplikacja bez serwera) → zostaje 512 px. Getry bez zmian (256 px). */
const PLIK_TIERU: Partial<Record<string, string>> = { "koszulka:n": "koszulka-n", "koszulka:orm": "koszulka-orm", "spodenki:n": "spodenki-n", "spodenki:orm": "spodenki-orm" };
/** materiały czekające na teksturę 1024 — słabo (WeakRef): zwykły zbiór trzymał każdy niezwolniony materiał stroju, a z nim całą postać (ok. 100 MB po każdym meczu) */
const _uzycia = new Map<string, WeakRef<THREE.MeshStandardMaterial>[]>();
const podmienione = new Set<string>(); let _ulepszone = false;
function ulepszTier(r: THREE.WebGLRenderer): void {
  const prof = profilAktywny().profil;
  if (_ulepszone || !r || (prof !== "wysoki" && prof !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return;
  _ulepszone = true;
  for (const [klucz, pl] of Object.entries(PLIK_TIERU)) {
    const stara = _tex.get(klucz); if (!stara || !pl) continue;
    void ladujTeksture({ ktx2: `3d/tekstury/tkaniny/${pl}-1024.ktx2`, zapas: `3d/tekstury/tkaniny/${pl}-1024.webp` }, r, { srgb: false, scena: "stroj", nazwa: pl }).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(stara.repeat); t.needsUpdate = true; _tex.set(klucz, t);
      for (const w of _uzycia.get(klucz) ?? []) { const m = w.deref(); if (!m) continue; if (m.normalMap === stara) m.normalMap = t; if (m.roughnessMap === stara) m.roughnessMap = t; if (m.aoMap === stara) m.aoMap = t; }
      _uzycia.delete(klucz); podmienione.add(klucz);
    }).catch(() => { /* zostaje 512 px */ });
  }
}
function tekstura(klucz: string, url: string, powt: number, m?: THREE.MeshStandardMaterial): THREE.Texture {
  let t = _tex.get(klucz);
  if (!t) {
    t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(powt, powt); t.anisotropy = 8;
    t.colorSpace = THREE.NoColorSpace; _tex.set(klucz, t);
  }
  if (m && PLIK_TIERU[klucz] && !podmienione.has(klucz) && typeof WeakRef !== "undefined") { let z = _uzycia.get(klucz); if (!z) _uzycia.set(klucz, (z = [])); z.push(new WeakRef(m)); if (z.length % 200 === 0) _uzycia.set(klucz, z.filter((w) => w.deref())); }
  return t;
}

const _napisy = new Map<string, THREE.CanvasTexture>();
/** Maska nadruku sponsora (biały napis na przezroczystym tle; kolor dobiera shader — kontrast do koszulki). */
function teksturaNapisu(napis: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const k = napis.toUpperCase().slice(0, 18);
  let t = _napisy.get(k);
  if (t) return t;
  if (_napisy.size > 48) { for (const x of _napisy.values()) x.dispose(); _napisy.clear(); }
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 128); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 84px Arial, Helvetica, sans-serif";
  const w = g.measureText(k).width, sk = Math.min(1, 480 / Math.max(1, w));
  g.save(); g.translate(256, 66); g.scale(sk, 1); g.fillText(k, 0, 0); g.restore();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; _napisy.set(k, t);
  return t;
}

export interface OpcjeTkaniny extends StanStroju { /** nazwa sponsora na piersi (tylko koszulka) */ sponsor?: string; /** siła fałd 0..1.5 (domyślnie 1) */ faldy?: number }

/** Nakłada tkaninę na materiał stroju. Bezpieczne do wielokrotnego wywołania (drugi raz tylko podmienia sponsora). */
export function nalozTkanine(m: THREE.Material, rodzaj: RodzajTkaniny, o: OpcjeTkaniny = {}): void {
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  const ud = m.userData as { tkanina?: StanTkaniny };
  if (ud.tkanina) { ustawSponsora(m, o.sponsor); return; }
  const [srcN, srcO] = ZRODLA[rodzaj], powt = POWTORZENIA[rodzaj];
  m.userData.rodzajTkaniny = rodzaj; // 2.1.20: port WebGPU (portyPostaci.tkaninaZOdlegloscia) — próg szorstkości koszulki i spodenek jak w GLSL
  m.normalMap = tekstura(rodzaj + ":n", srcN, powt, m);
  m.normalScale = new THREE.Vector2(SILA[rodzaj], SILA[rodzaj]);
  const orm = tekstura(rodzaj + ":orm", srcO, powt, m);
  m.roughnessMap = orm; m.roughness = 1; m.metalness = 0;
  m.aoMap = orm; m.aoMapIntensity = rodzaj === "koszulka" ? 0.35 : 0.8;
  const faldy = tekstura("faldy", TK_FALDY_N, 1);
  const napis = { value: null as THREE.Texture | null }, napisOn = { value: 0 };
  const stan: StanTkaniny = { napis, napisOn, brud: { value: 0 }, bloto: { value: 0 }, mokro: { value: 0 }, pot: { value: 0 }, piasek: { value: 0 }, plamy: { value: Array.from({ length: PLAM }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, plamyR: { value: Array.from({ length: PLAM }, () => new THREE.Vector4()) } };
  ud.tkanina = stan;
  const brudTex = tekstura("brud", TK_BRUD, 1); stan.brudTex = brudTex; // też dla portu TSL (WebGPU)
  const sila = { value: (o.faldy ?? 1) * (rodzaj === "getry" ? 0.35 : rodzaj === "spodenki" ? 0.9 : 1) }; // 2.1.11: spodenki gładsze (nie „pomięta satyna”)
  const kosz = rodzaj === "koszulka" ? 1 : 0, spod = rodzaj === "spodenki" ? 1 : 0, f4 = rodzaj === "getry" ? null : rodzaj;
  dodatekTSL(m); // P16: w WebGPU bez fałd, szwów i nadruku tkaniny
  const poprz = m.onBeforeCompile.bind(m), poprzKlucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r); ulepszTier(r);
    sh.uniforms.uTkRuch = (m.userData.uTkRuch as { value: number } | undefined) ?? { value: 0.35 }; // ruch postaci 0–1: w staniu materiał prawie gładki, w biegu fałdy pełne
    if (f4) { sh.uniforms.uTkFaldy4 = { value: mapaFald(f4) }; sh.uniforms.uTkOkno = { value: new THREE.Vector4(...OKNO_FALD[f4]) }; }
    sh.uniforms.uTkFaldy = { value: faldy }; sh.uniforms.uTkNapis = napis; sh.uniforms.uTkNapisOn = napisOn; sh.uniforms.uTkSila = sila;
    sh.uniforms.uTkBrudTex = { value: brudTex }; sh.uniforms.uTkBrud = stan.brud; sh.uniforms.uTkBloto = stan.bloto; sh.uniforms.uTkMokro = stan.mokro; sh.uniforms.uTkPot = stan.pot; sh.uniforms.uTkPiasek = stan.piasek; sh.uniforms.uTkPlamy = stan.plamy; sh.uniforms.uTkPlamyR = stan.plamyR;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm; varying vec2 vTkUv;" + (f4 ? "\nattribute float aBrzeg; varying float vTkBrz; " + OSIE_TKANINY_DEKL : ""))
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTkPoz = position; vTkNrm = normal; vTkUv = uv;" + (f4 ? " vTkBrz = aBrzeg;" + OSIE_TKANINY_VERT : ""));
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm; varying vec2 vTkUv; varying float vTkBrz; " + (f4 ? OSIE_TKANINY_DEKL : "") + " float tkBruzda = 0.5;\nuniform sampler2D uTkFaldy4; uniform vec4 uTkOkno; uniform vec4 uTkPlamy[8]; uniform vec4 uTkPlamyR[8]; uniform float uTkRuch; uniform sampler2D uTkFaldy; uniform sampler2D uTkNapis; uniform float uTkNapisOn; uniform float uTkSila;\nuniform sampler2D uTkBrudTex; uniform float uTkBrud; uniform float uTkBloto; uniform float uTkMokro; uniform float uTkPot; uniform float uTkPiasek;")
      // kolor: szwy (lekkie zagłębienie — ciemniejsza linia) i nadruk sponsora — PO wzorze stroju (pasy/rękawy)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
// 2.1.20 (E2, mora): dzianina (oczko ~2 mm) wygaszana z odległością — gdy na piksel przypada ≥ ~1 teksel mapy (256 px na kafel),
// splot aliasował w „mapę poziomicową” na całej koszulce i spodenkach; z daleka materiał gładki (średnia ORM), z bliska oczka
float tkBlisko = 1.0;
${f4 ? GLSL_SPLOT_4K : `#ifdef USE_NORMALMAP
{ vec2 tkG = max(abs(dFdx(vNormalMapUv)), abs(dFdy(vNormalMapUv))) * 256.0; tkBlisko = 1.0 - smoothstep(1.5, 3.0, max(tkG.x, tkG.y)); }
#endif`}
float tkSzew = 0.0, tkNadr = 0.0, tkTors = step(abs(vTkPoz.x), 0.24) * step(vTkPoz.y, 1.47);
if (${kosz + spod}.0 > 0.5) {
  vec3 nm = normalize(vTkNrm);
  tkSzew = (1.0 - smoothstep(0.02, 0.09, abs(nm.z))) * smoothstep(0.55, 0.8, abs(nm.x)) * (${spod}.0 > 0.5 ? 1.0 : tkTors); // szew boczny
  if (${kosz}.0 > 0.5) tkSzew = max(tkSzew, (1.0 - smoothstep(0.0015, 0.005, abs(abs(vTkPoz.x) - 0.215))) * step(1.2, vTkPoz.y)); // wszycie rękawa
}
if (${kosz}.0 > 0.5 && uTkNapisOn > 0.5 && vTkPoz.z > 0.02 && vTkNrm.z > 0.3) {
  vec2 pu = vec2(vTkPoz.x / 0.27 + 0.5, (vTkPoz.y - 1.33) / 0.075 + 0.5);
  if (pu.x > 0.0 && pu.x < 1.0 && pu.y > 0.0 && pu.y < 1.0) tkNadr = texture2D(uTkNapis, pu).a * 0.96;
  float lum = dot(diffuse, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, lum > 0.3 ? vec3(0.025) : vec3(0.9), tkNadr);
}
diffuseColor.rgb *= 1.0 - 0.22 * tkSzew;
${f4 ? GLSL_BRZEG_4K(rodzaj === "koszulka") : ""}
// zabrudzenia (rzut w przestrzeni modelu, ciągły): smugi trawy po wślizgach, błoto (bryzgi od dołu), kurz; więcej nisko i z przodu
float tkBl = 0.0, tkPot = 0.0;
{
  float ax = smoothstep(0.35, 0.85, abs(normalize(vTkNrm).x));
  vec3 bm = texture2D(uTkBrudTex, vec2(mix(vTkPoz.x, vTkPoz.z, ax), vTkPoz.y) * 1.7).rgb;
  float nisko = smoothstep(1.45, 0.35, vTkPoz.y);
  float trawa = smoothstep(1.0 - uTkBrud * (0.35 + 0.65 * nisko), 1.08 - uTkBrud * (0.35 + 0.65 * nisko), bm.r) * uTkBrud;
  float prog = 1.0 - uTkBloto * (0.3 + 0.9 * nisko);
  tkBl = smoothstep(prog - 0.05, prog + 0.25, bm.g) * min(1.0, uTkBloto * 1.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.32, 0.45, 0.16) + vec3(0.02, 0.035, 0.008), trawa * 0.75 * (1.0 - uTkPiasek));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(0.3, 0.24, 0.17) + vec3(0.07, 0.05, 0.03) * (0.7 + 0.6 * bm.b), diffuseColor.rgb * 0.25 + vec3(0.46, 0.35, 0.21) * (0.75 + 0.35 * bm.b), uTkPiasek), tkBl * mix(0.85, 0.7, uTkPiasek)); // 2.2.0: na plaży zamiast błota jasny, suchy piasek
  // błoto: brąz, przebija kolor stroju na brzegach
  diffuseColor.rgb *= 1.0 - uTkBrud * 0.18 * bm.b * nisko; // szarzenie od kurzu
  // 2.2.0: zabrudzenia w miejscu kontaktu z podłożem (ui/zabrudzenia3d): środek i promień w spoczynku modelu; rodzaj 0 trawa, 1 błoto, 2 piasek; smuga dłuższa wzdłuż ciała
  float tkKr = 0.0; ${GLSL_PLAMA("vTkPoz", "uTkBrudTex", "uTkPlamy", "uTkPlamyR", "tkBl", "tkKr")}
  // mokry materiał: ciemniejszy i bardziej nasycony (woda wypełnia splot)
  // 2.2.0 (X88): nierówno — deszcz moczy najpierw barki, górę piersi i pleców oraz przód ud, boki i dół schną; plamy z tej samej tekstury brudu, a jasny materiał przylega
  // i lekko prześwituje skórą. MODEL (brak zdjęcia wzorcowego z ulewy w dostępnych galeriach klubów); równe 0,78 na całości wyglądało jak suchy strój w cieniu
  { float gora = max(max(smoothstep(1.18, 1.5, vTkPoz.y), 0.85 * smoothstep(0.21, 0.25, abs(vTkPoz.x)) * step(1.0, vTkPoz.y)), smoothstep(0.7, 0.95, vTkPoz.y) * (1.0 - smoothstep(0.95, 1.02, vTkPoz.y)) * smoothstep(0.0, 0.08, vTkPoz.z)), wz = texture2D(uTkBrudTex, vTkPoz.xy * 2.3 + 0.61).b * 0.6 + bm.b * 0.4;
    float wM = uTkMokro * clamp(0.5 + 0.45 * gora + 0.7 * (wz - 0.5), 0.35, 1.0), jas = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
    diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.3)) * 0.62 * mix(vec3(1.0), vec3(1.0, 0.92, 0.85), smoothstep(0.45, 0.85, jas)), wM); }
  // 2.1.20 (sesja 5, pkt 31): pot koszulki — ciemniejsze, wilgotne plamy na mostku, wzdłuż kręgosłupa i pod pachami; rośnie z minutą
  // (uTkPot), w deszczu znika w ogólnym przemoczeniu. Brzeg plamy nieregularny z tej samej tekstury brudu
  if (${kosz}.0 > 0.5) {
    float pAx = abs(vTkPoz.x);
    float most = exp(-pow(vTkPoz.x / (0.038 + 0.085 * smoothstep(1.22, 1.52, vTkPoz.y)), 2.0) - pow((vTkPoz.y - 1.42) / 0.15, 2.0)) * smoothstep(0.0, 0.06, vTkPoz.z);
    float kreg = exp(-pow(vTkPoz.x / 0.05, 2.0) - pow((vTkPoz.y - 1.3) / 0.18, 2.0)) * smoothstep(0.0, -0.06, vTkPoz.z);
    float pacha = exp(-pow((pAx - 0.17) / 0.04, 2.0) - pow((vTkPoz.y - 1.38) / 0.06, 2.0)) * ax; // pod pachą (bok), nie na plecach
    float sz = texture2D(uTkBrudTex, vTkPoz.xy * 5.3 + 0.37).b;
    float kolp = smoothstep(1.5, 1.6, vTkPoz.y) * 0.75, lopat = exp(-pow((pAx - 0.09) / 0.07, 2.0) - pow((vTkPoz.y - 1.36) / 0.12, 2.0)) * smoothstep(0.0, -0.05, vTkPoz.z) * 0.8, brz = exp(-pow(vTkPoz.x / 0.09, 2.0) - pow((vTkPoz.y - 1.14) / 0.09, 2.0)) * 0.55; // 2.2.0: kołnierz, łopatki, brzuch i krzyż
    float mP = (max(max(most, kreg), max(lopat, max(brz, kolp))) + 0.35 * min(most + kreg, 1.0) + 0.9 * pacha) * (0.6 + 0.4 * bm.b + 0.35 * sz);
    tkPot = smoothstep(0.8 - uTkPot, 1.75 - uTkPot, mP) * min(1.0, uTkPot * 2.0) * (1.0 - uTkMokro);
    float pL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); // jasny materiał: mokry prześwituje skórą
    diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.3)) * 0.66 * mix(vec3(1.0), vec3(1.0, 0.9, 0.8), smoothstep(0.45, 0.85, pL)), tkPot * 0.8);
  }
}`)
      // szorstkość: nadruk sponsora MATOWY (FILMY_ANALIZA_zblizenia: „płaski, matowy, ostre krawędzie”, 2.1.18) — bez połysku folii,
      // lekka zmienność z kanału B mapy ORM (spękania druku widoczne tylko z bliska)
      // dzianina odbija kierunkowo słabiej niż tkanina i gładki plastik (Irawan i Marschner 2012; Zeltner i in. 2025 — z opisów): bez tego czarna koszulka pod słońcem
      // z boku miała prawie białe ramię (Fresnel do 1 przy kącie ślizgowym) i morę z cienia. Mokra lśni jak dotąd. Wartości — MODEL
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
{ float tkP = mix(0.38, 1.0, uTkMokro); material.specularColor *= tkP; material.specularF90 = mix(0.1, 0.9, uTkMokro); }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
#ifdef USE_ROUGHNESSMAP
${f4 ? "roughnessFactor = roughness * tkOrm.g;" : ""}
roughnessFactor = mix(textureLod(roughnessMap, vRoughnessMapUv, 9.0).g, roughnessFactor, tkBlisko); // z daleka średnia szorstkość splotu
roughnessFactor = mix(roughnessFactor, 0.8 + 0.12 * (1.0 - texture2D(roughnessMap, vRoughnessMapUv).b), tkNadr);
#endif
roughnessFactor = min(1.0, roughnessFactor + tkSzew * 0.08);
if (${spod}.0 > 0.5) roughnessFactor = max(roughnessFactor, 0.72); // 2.1.11: matowy poliester meczowy spodenek (bez satynowego połysku)
if (${kosz}.0 > 0.5) roughnessFactor = max(roughnessFactor, 0.68); // 2.1.20 (sesja 5, wg N10): dżersej matowy — ciemny komplet nie świeci jak plastik (połysk miękki, szeroki)
roughnessFactor *= mix(1.0, 0.78, uTkMokro) * (1.0 + 0.12 * tkPot); // mokry poliester (i pot) lśni — miękko, nie folia (2.1.20: było 0,58)
roughnessFactor = mix(roughnessFactor, mix(0.9, 0.35, uTkMokro), tkBl); // błoto: matowe suche, lśniące mokre`)
      // normalne: nadruk przykrywa splot; fałdy rzutowane z przodu/boku modelu (ciągłe UV — bez szwu rzutu)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
${f4 ? "normal = nonPerturbedNormal; /* przód stroju nie ma rozwinięcia UV — splot niżej, w układzie modelu */" : "normal = normalize(mix(nonPerturbedNormal, normal, tkBlisko));"} // mora: splot tylko z bliska
normal = normalize(mix(normal, nonPerturbedNormal, max(tkNadr * 0.85, tkBl * 0.7)));
${f4 ? "vec3 tkN0 = normal;" + GLSL_FALDY_4K + "\nif (vTkBrz > 0.5) normal = normalize(mix(tkN0, normal, smoothstep(0.012, 0.055, vTkBrz - 1.0))); /* pas podwinięcia jest sztywniejszy — bez drobnych fałd */" + GLSL_SPLOT_NORMALNA_4K : `{
  float ax = smoothstep(0.35, 0.85, abs(normalize(vTkNrm).x));
  vec2 fUv = vec2(mix(vTkPoz.x, vTkPoz.z, ax) * 2.6, vTkPoz.y * 2.1);
  // 2.1.18 (sesja 5: „bąble” na całym torsie ciała 4K): na koszulce fałdy TYLKO tam, gdzie robi je ciało (N1/N5/N9) —
  // pacha i boki (|x| 0,12–0,2, y 1,2–1,44), pas/dół wyłożony na spodenki (y < 1,16), wszycie rękawa i rękaw; płaski tors = gładki
  float ftAx = abs(vTkPoz.x);
  float ftPacha = smoothstep(0.12, 0.17, ftAx) * smoothstep(1.18, 1.26, vTkPoz.y) * (1.0 - smoothstep(1.40, 1.46, vTkPoz.y));
  float ftPas = smoothstep(1.16, 1.04, vTkPoz.y) * 0.35; // POWRÓT 1: dół koszulki gładszy (N3: bez marszczenia przy pasie)
  float ftRek = smoothstep(0.2, 0.235, ftAx) * smoothstep(1.2, 1.3, vTkPoz.y) * 0.6;
  float ftMaska = max(max(ftPacha * 0.75, ftPas), ftRek);
  float w = uTkSila * (${kosz}.0 > 0.5 ? ftMaska : 0.8);
  { vec2 fG = max(abs(dFdx(fUv)), abs(dFdy(fUv))) * vec2(textureSize(uTkFaldy, 0)); w *= 1.0 - smoothstep(1.5, 3.0, max(fG.x, fG.y)); } // POWRÓT 1: drobne fałdy (bark, wszycie rękawa) też wygaszane z odległością — resztki mory
  mat3 tbnF = getTangentFrame(-vViewPosition, normal, fUv);
  vec3 fN = texture2D(uTkFaldy, fUv).xyz * 2.0 - 1.0; fN.xy *= w;
  normal = normalize(tbnF * fN);
}`}`);
    // mora: okluzja splotu (ORM.r) też wygaszana z odległością
    sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", (f4 ? THREE.ShaderChunk.aomap_fragment.replace(/texture2D\(\s*aoMap,\s*vAoMapUv\s*\)/, "tkOrm") : THREE.ShaderChunk.aomap_fragment).replace(/aoMapIntensity/g, "(aoMapIntensity * tkBlisko)") + (f4 ? "\n{ float tkC = mix(1.0, smoothstep(-0.05, 0.62, tkBruzda), 0.75); reflectedLight.indirectDiffuse *= tkC; reflectedLight.directDiffuse *= mix(1.0, tkC, 0.55); }" : ""));
  };
  m.customProgramCacheKey = () => poprzKlucz() + "|tk18-" + rodzaj;
  m.needsUpdate = true;
  ustawSponsora(m, o.sponsor); ustawStanStroju(m, o);
}

/** Najwięcej miejsc kontaktu z podłożem na osobę (nowe zastępuje najsłabsze). */
export const PLAM = 8;
/** 2.2.0: plama w miejscu kontaktu na jednym materiale stroju — ponowny kontakt w tym samym miejscu ją wzmacnia. */
/** Wspólna tekstura brudu — stroje i ciało (brudCiala3d). */
export const teksturaBrudu = (): THREE.Texture => tekstura("brud", TK_BRUD, 1);
export interface Plama { x: number; y: number; z: number; r: number; rodzaj: 0 | 1 | 2 | 3; sila: number; /** krew: ziarno kształtu 0..1 i 1 — strużka na skórze (1,25 — bez rozcięcia: nos, warga), 2 — krople na stroju */ ziarno?: number; ksztalt?: 1 | 1.25 | 2 }
export const nowePlamy = () => ({ plamy: { value: Array.from({ length: PLAM }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, plamyR: { value: Array.from({ length: PLAM }, () => new THREE.Vector4()) } });
export function wstawPlame(P: THREE.Vector4[], R: THREE.Vector4[], p: Plama): void {
  let i = P.findIndex((q, j) => R[j].y > 0 && R[j].x < 2.5 && p.rodzaj !== 3 && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) + Math.abs(q.z - p.z) < 0.06);
  if (i < 0) { i = 0; const w = (r: THREE.Vector4) => r.y + (r.x > 2.5 ? 1 : 0); /* krwi nie wypiera zwykły brud */ for (let j = 1; j < PLAM; j++) if (w(R[j]) < w(R[i])) i = j; if (w(R[i]) > p.sila + (p.rodzaj === 3 ? 1 : 0)) return; P[i].set(p.x, p.y, p.z, p.r); R[i].set(p.rodzaj, 0, p.ziarno ?? 0, p.ksztalt ?? 0); }
  R[i].x = Math.max(R[i].x, p.rodzaj); R[i].y = Math.min(1, R[i].y + p.sila * (1 - R[i].y * 0.6)); P[i].w = Math.min(p.r * 1.35, P[i].w + p.r * 0.03);
}
export function dodajPlame(m: THREE.Material | undefined, p: Plama): void { const t = (m?.userData as { tkanina?: StanTkaniny } | undefined)?.tkanina; if (t) wstawPlame(t.plamy.value, t.plamyR.value, p); }
/** Czysty komplet (zmiana stroju). */
export function wyczyscPlamy(m: THREE.Material | undefined): void { const t = (m?.userData as { tkanina?: StanTkaniny } | undefined)?.tkanina; if (t) for (const r of t.plamyR.value) r.set(0, 0, 0, 0); }
interface StanTkaniny { plamy: { value: THREE.Vector4[] }; plamyR: { value: THREE.Vector4[] }; napis: { value: THREE.Texture | null }; napisOn: { value: number }; brud: { value: number }; bloto: { value: number }; mokro: { value: number }; pot: { value: number }; /** 2.2.0: 1 — „błoto” to piasek plaży (kolor) */ piasek: { value: number }; brudTex?: THREE.Texture }
export interface StanStroju { /** smugi trawy i kurz 0..1 (rośnie w trakcie meczu, zwłaszcza po wślizgach) */ brud?: number; /** błoto 0..1 (deszcz, niższe ligi, łysiny) */ bloto?: number; /** przemoczenie 0..1 (deszcz) */ mokro?: number;
  /** pot koszulki 0..1; bez podania — z minuty, którą niesie brud (0,06 + t·0,45…0,6) */ pot?: number; /** 2.2.0: plaża — zabrudzenie w kolorze piasku (ilość niesie `bloto`) */ piasek?: boolean }
/** Stan stroju w trakcie meczu — tylko uniformy, bez rekompilacji (np. co minutę: brud += …, w deszczu mokro → 1). */
export function ustawStanStroju(m: THREE.Material, s: StanStroju): void {
  const t = (m.userData as { tkanina?: StanTkaniny }).tkanina; if (!t) return;
  if (s.brud != null) t.brud.value = Math.max(0, Math.min(1, s.brud));
  if (s.bloto != null) t.bloto.value = Math.max(0, Math.min(1, s.bloto));
  if (s.mokro != null) WILGOC_SKORY.value = t.mokro.value = Math.max(0, Math.min(1, s.mokro));
  if (s.piasek != null) t.piasek.value = s.piasek ? 1 : 0;
  const pot = s.pot ?? (s.brud != null ? (s.brud - 0.06) / 0.5 : null); if (pot != null) t.pot.value = Math.max(0, Math.min(1, pot));
}

/** Zmienia (lub usuwa) nadruk sponsora na koszulce z nałożoną tkaniną — bez rekompilacji shadera. */
export function ustawSponsora(m: THREE.Material, sponsor: string | undefined): void {
  const t = (m.userData as { tkanina?: StanTkaniny }).tkanina;
  if (!t) return;
  const tex = sponsor ? teksturaNapisu(sponsor) : null;
  t.napis.value = tex; t.napisOn.value = tex ? 1 : 0;
}
