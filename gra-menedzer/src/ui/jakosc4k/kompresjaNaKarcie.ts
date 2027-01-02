// Kompresja obrazów malowanych w trakcie wczytywania (stroje, nadruki, skóra) do ASTC 4×4 — liczy ją sama karta graficzna, raz, zanim obraz pierwszy raz trafi na ekran.
// Komplet 3072 × 3072 px bez kompresji to 48 MB na karcie i 36 MB płótna w pamięci strony, po kompresji 12 MB i zero płótna. ASTC mają wszystkie iPhone'y i nowsze Androidy;
// gdzie go nie ma (komputer), obraz zostaje taki jak był. Układ bloku wg specyfikacji Khronos Data Format, rozdz. „ASTC Compressed Texture Image Formats”:
// siatka wag 4 × 4, jedna partycja; blok nieprzezroczysty — końce RGB po 8 bitów i wagi 3-bitowe (tryb 0x53), z przezroczystością — końce RGBA po 8 bitów i wagi 2-bitowe (0x42).
// Bezpieczniki: (1) pierwsze użycie na danej karcie to próba na małym wzorcu — karta koduje, sama rozkodowuje i porównuje z oryginałem; za duża różnica, błąd WebGL albo brak odpowiedzi = zwykłe obrazy do końca gry;
// (2) każdy blok po odczycie musi mieć jeden z dwóch trybów (utrata karty w trakcie daje zera) — inaczej zostaje oryginał; płótno znika dopiero po udanej zamianie;
// (3) skompresowane dane zostają w pamięci strony, więc po utracie i odzyskaniu karty (albo w następnej scenie) three.js wysyła je drugi raz. Test bloków bez przeglądarki: test-astc (dekoder wg specyfikacji).
import * as THREE from "three";
import { urzadzenieMobilne } from "../three/wzorStroju";

const WIERZ = `in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BLOK = `precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tZr; uniform int uPoziom; uniform ivec2 uRozm; uniform bool uSRGB; layout(location = 0) out highp uvec4 wy;
vec3 doSRGB(vec3 c) { c = max(c, vec3(0.0)); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
uvec4 W; void wpisz(uint v, int od, int ile) { int s = od >> 5, r = od & 31; uint m = v << uint(r); if (s == 0) W.x |= m; else if (s == 1) W.y |= m; else if (s == 2) W.z |= m; else W.w |= m; if (r + ile > 32) { uint n = v >> uint(32 - r); if (s == 0) W.y |= n; else if (s == 1) W.z |= n; else if (s == 2) W.w |= n; } }
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 p[16]; vec4 sr = vec4(0.0), mi = vec4(9.0), ma = vec4(-9.0);
  for (int i = 0; i < 16; i++) { vec4 c = texelFetch(tZr, min(b + ivec2(i & 3, i >> 2), uRozm - 1), uPoziom); if (uSRGB) c.rgb = doSRGB(c.rgb); p[i] = c; sr += c; mi = min(mi, c); ma = max(ma, c); }
  sr /= 16.0; bool alfa = mi.a < 0.998; if (!alfa) { sr.a = 1.0; }
  // główna oś barw bloku: macierz kowariancji i kilka kroków potęgowania od przekątnej
  mat4 K = mat4(0.0); for (int i = 0; i < 16; i++) { vec4 d = p[i] - sr; if (!alfa) d.a = 0.0; K += outerProduct(d, d); }
  vec4 os = ma - mi; if (!alfa) os.a = 0.0; for (int i = 0; i < 5; i++) { vec4 n = K * os; float l = dot(n, n); if (l < 1e-14) break; os = n / sqrt(l); } float dl = length(os); os = dl > 1e-6 ? os / dl : vec4(0.0);
  float t0 = 9.0, t1 = -9.0; for (int i = 0; i < 16; i++) { float t = dot(p[i] - sr, os); t0 = min(t0, t); t1 = max(t1, t); }
  vec4 e0 = clamp(sr + os * t0, 0.0, 1.0), e1 = clamp(sr + os * t1, 0.0, 1.0); float N = alfa ? 3.0 : 7.0; float w[16];
  for (int k = 0; k < 2; k++) { // wagi, a po nich końce z najmniejszych kwadratów
    vec4 d = e1 - e0; float dd = dot(d, d); float a = 0.0, bb = 0.0, c = 0.0; vec4 x = vec4(0.0), y = vec4(0.0);
    for (int i = 0; i < 16; i++) { w[i] = dd > 1e-10 ? floor(clamp(dot(p[i] - e0, d) / dd, 0.0, 1.0) * N + 0.5) : 0.0; float u = w[i] / N; a += (1.0 - u) * (1.0 - u); bb += u * (1.0 - u); c += u * u; x += (1.0 - u) * p[i]; y += u * p[i]; }
    float det = a * c - bb * bb; if (det > 1e-4) { e0 = clamp((c * x - bb * y) / det, 0.0, 1.0); e1 = clamp((a * y - bb * x) / det, 0.0, 1.0); } }
  uvec4 q0 = uvec4(e0 * 255.0 + 0.5), q1 = uvec4(e1 * 255.0 + 0.5); if (q1.r + q1.g + q1.b < q0.r + q0.g + q0.b) { uvec4 z = q0; q0 = q1; q1 = z; } // kolejność końców wybiera zapis bez „niebieskiego skrótu”
  { vec4 f0 = vec4(q0) / 255.0, d = vec4(q1) / 255.0 - f0; if (!alfa) d.a = 0.0; float dd = dot(d, d); for (int i = 0; i < 16; i++) w[i] = dd > 1e-10 ? floor(clamp(dot(p[i] - f0, d) / dd, 0.0, 1.0) * N + 0.5) : 0.0; }
  W = uvec4(0u); wpisz(alfa ? 0x42u : 0x53u, 0, 11); wpisz(alfa ? 12u : 8u, 13, 4); int o = 17;
  for (int k = 0; k < (alfa ? 4 : 3); k++) { wpisz(q0[k], o, 8); wpisz(q1[k], o + 8, 8); o += 16; }
  int bw = alfa ? 2 : 3; for (int i = 0; i < 16; i++) { uint v = uint(w[i]); for (int j = 0; j < bw; j++) if (((v >> uint(j)) & 1u) == 1u) wpisz(1u, 127 - (bw * i + j), 1); } // wagi od końca bloku, bity od najmłodszego
  wy = W;
}`;

/** Suma kontrolna kodera: test bez przeglądarki sprawdza nią, czy zapisana próbka bloków pochodzi z tego samego programu. */
export const skrotKodera = (): string => { let h = 2166136261; for (let i = 0; i < BLOK.length; i++) h = Math.imul(h ^ BLOK.charCodeAt(i), 16777619); return (h >>> 0).toString(16); };
const NAGLOWKI = [0x53 | (8 << 13), 0x42 | (12 << 13)]; // pierwsze 17 bitów bloku: tryb, jedna partycja, rodzaj końców (RGB albo RGBA)
/** Czy wszystkie bloki to nasze dwa tryby (pusty albo urwany odczyt ma zera). */
export const poprawneBloki = (d: Uint32Array): boolean => { for (let i = 0; i < d.length; i += 4) { const n = d[i] & 0x1ffff; if (n !== NAGLOWKI[0] && n !== NAGLOWKI[1]) return false; } return d.length > 0; };

/** Wzorzec próby 64 × 64 px, niesymetryczny (obrót i odbicie też wyjdą), w pasach po 16 px, żeby także na zmniejszonych poziomach jeden blok miał jeden rodzaj treści: łagodne przejście barw, ostre krawędzie dwóch kolorów, ukośne kreski jak w napisie, przezroczystość ciągła i ostra. */
export const PROBA = { W: 64, H: 64 };
export function wzorzecProby(): Uint8ClampedArray { const { W, H } = PROBA, d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y < 16 ? [40 + 2 * x, 90 + x + y, 200 - 2 * x, 255] : y < 32 ? (x % 10 < 5 ? [250, 20, 30, 255] : [15, 40, 160, 255]) : y < 48 ? ((x + 2 * y) % 13 < 4 ? [255, 255, 255, 255] : [18, 20, 26, 255]) : x < 32 ? [30, 160, 80, 135 + 3 * x] : x % 7 < 3 ? [240, 200, 40, 255] : [0, 0, 0, 0]; d.set(c, (y * W + x) * 4); } return d; }
/** Dopuszczalna różnica próby (0–255): koder zostawia średnio 0,1 i najwyżej 1–2 stopnie; źle odczytany blok daje średnio kilkanaście i więcej. Na zmniejszonych poziomach krawędzie się mieszają, więc liczy się tam tylko średnia. */
export const PROG_PROBY = { srednia: 2.5, najwieksza: 16, sredniaMniejszych: 8 };

const karty: WeakRef<THREE.WebGLRenderer>[] = []; let odlozone: WeakRef<THREE.Texture>[] = [], wylaczona = false, potkniecia = 0;
/** Żywy renderer (nad meczem bywa druga scena: powtórka akcji — bierze się ostatnią, która jeszcze działa; utracona karta może wrócić, więc zostaje na liście). */
const zywa = (): THREE.WebGLRenderer | null => { for (let i = karty.length - 1; i >= 0; i--) { const r = karty[i].deref(); if (!r) karty.splice(i, 1); else if (!r.getContext().isContextLost()) return r; } return null; };
/** Scena zgłasza swój renderer — od tej chwili można kompresować; obrazy namalowane wcześniej (stroje maluje już ekran przed meczem) idą teraz. */
export function kartaKompresji(r: THREE.WebGLRenderer): void {
  if (!(r as { isWebGLRenderer?: boolean }).isWebGLRenderer) return; if (!karty.some((q) => q.deref() === r)) karty.push(new WeakRef(r)); const o = odlozone; odlozone = []; for (const w of o) { const t = w.deref(); if (t) void skompresuj(t); }
}
const umie = (r: THREE.WebGLRenderer): boolean => !wylaczona && !(globalThis as { __bezKompresji?: boolean }).__bezKompresji && urzadzenieMobilne() && !!r.getContext().getExtension("WEBGL_compressed_texture_astc");
/** Podgląd dla narzędzi: ile obrazów, MB przed i po, wynik próby na tej karcie (różnica średnia i największa, bloki wzorca). */
export const statKompresji = { skrot: skrotKodera(), obrazy: 0, przed: 0, po: 0, ms: 0, proba: null as null | { ok: boolean; srednia: number; najwieksza: number; /** średnia na poziomach: sRGB 0–2, liniowa 0–2 */ poziomy: number[]; ms: number; blad?: string; bloki?: Record<"srgb" | "liniowa", number[]> }, bledy: [] as string[], pominiete: [] as string[], /** zdjęcie przed/po na tej samej klatce (narzedzia/kompresja-awarie.mjs) */ zrob: null as null | ((t: THREE.Texture) => Promise<boolean>) }; if (typeof window !== "undefined") (window as unknown as { __kompresja: unknown }).__kompresja = statKompresji;
/** Karta zajęta (wczytywanie meczu na słabszym telefonie) to nie wada kodera: obraz idzie jeszcze raz po chwili, najwyżej trzy razy. Wcześniej jedno przekroczenie limitu wyłączało kompresję do końca gry (stroje i skóra o ok. 60 MB większe). */
const ZAJETA = "karta nie odpowiada", PROB_ZAJETEJ = 3, PRZERWA_MS = 5000, ponowienia = new WeakMap<THREE.Texture, number>(), zajeta = (e: unknown): boolean => String((e as Error)?.message ?? e).includes(ZAJETA);
function ponow(t: THREE.Texture): void { const n = (ponowienia.get(t) ?? 0) + 1; ponowienia.set(t, n); if (n > PROB_ZAJETEJ) return; const w = new WeakRef(t); setTimeout(() => { const q = w.deref(); if (q) void skompresuj(q); }, PRZERWA_MS * n); }
const zLimitem = <T,>(p: Promise<T>, ms: number): Promise<T> => new Promise((ok, zle) => { const z = setTimeout(() => zle(new Error(ZAJETA)), ms); p.then((v) => { clearTimeout(z); ok(v); }, (e) => { clearTimeout(z); zle(e ?? new Error("odczyt z karty przerwany")); }); });

type Plansza = { sc: THREE.Scene; kam: THREE.Camera; mat: THREE.RawShaderMaterial }; let koder: Plansza | null = null, roznica: Plansza | null = null;
const plansza = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): Plansza => { const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WIERZ, fragmentShader, depthTest: false, depthWrite: false, uniforms }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); return { sc, kam: new THREE.Camera(), mat }; };
/** Rysuje planszę do celu i zamawia odczyt, dopóki cel jest podpięty (karta podaje format odczytu podpiętego celu); scena gry nie zauważa zmiany ustawień. */
function odczyt(r: THREE.WebGLRenderer, p: Plansza, cel: THREE.WebGLRenderTarget, w: number, h: number, d: Uint32Array | Uint8Array): Promise<unknown> { const popC = r.getRenderTarget(), auto = r.autoClear, cien = r.shadowMap.autoUpdate; cel.viewport.set(0, 0, w, h); cel.scissor.set(0, 0, w, h); cel.scissorTest = true; try { r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(cel); r.render(p.sc, p.kam); return zLimitem(r.readRenderTargetPixelsAsync(cel, 0, 0, w, h, d), LIMIT_MS); } finally { r.setRenderTarget(popC); r.autoClear = auto; r.shadowMap.autoUpdate = cien; } }
const LIMIT_MS = (globalThis as { __limitKompresji?: number }).__limitKompresji ?? 8000; // pomiary na komputerze bez karty graficznej podają własny limit

interface Poziom { data: Uint8Array; width: number; height: number }
/** Bloki ASTC wszystkich poziomów obrazu (od największego). */
async function bloki(r: THREE.WebGLRenderer, zr: THREE.Texture, W: number, H: number, srgb: boolean): Promise<Poziom[]> {
  const p = (koder ??= plansza(BLOK, { tZr: { value: null }, uPoziom: { value: 0 }, uRozm: { value: new THREE.Vector2() }, uSRGB: { value: false } })), u = p.mat.uniforms, wy: Poziom[] = [];
  const cel = new THREE.WebGLRenderTarget(Math.ceil(W / 4), Math.ceil(H / 4), { format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType, internalFormat: "RGBA32UI", minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  try {
    for (let l = 0, w = W, h = H; ; l++, w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)) {
      const x = Math.ceil(w / 4), y = Math.ceil(h / 4), d = new Uint32Array(x * y * 4); u.tZr.value = zr; u.uPoziom.value = l; (u.uRozm.value as THREE.Vector2).set(w, h); u.uSRGB.value = srgb; await odczyt(r, p, cel, x, y, d);
      if (r.getContext().isContextLost() || !poprawneBloki(d)) throw new Error(`odczyt bloków ${w}×${h} pusty albo urwany`); wy.push({ data: new Uint8Array(d.buffer), width: w, height: h }); if (w === 1 && h === 1) return wy; }
  } finally { cel.dispose(); u.tZr.value = null; }
}
/** Tekstura dostaje skompresowaną treść; obiekt zostaje ten sam, więc materiały nic nie zauważają. */
function wstaw(t: THREE.Texture, mips: Poziom[], W: number, H: number, dane?: object): void { const C = t as unknown as THREE.CompressedTexture & { isCompressedTexture: boolean; isDataTexture?: boolean }; if (C.isDataTexture) C.isDataTexture = false; C.isCompressedTexture = true; C.mipmaps = mips; C.format = THREE.RGBA_ASTC_4x4_Format; C.flipY = false; C.generateMipmaps = false; (C as { image: unknown }).image = { width: W, height: H, dataset: dane }; C.needsUpdate = true; }

const POROWNAJ = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tA, tB; uniform int uPoziom; uniform bool uSRGB; layout(location = 0) out vec4 wy;
vec3 doSRGB(vec3 c) { c = max(c, vec3(0.0)); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(tA, p, uPoziom), b = texelFetch(tB, p, uPoziom); if (uSRGB) { a.rgb = doSRGB(a.rgb); b.rgb = doSRGB(b.rgb); } wy = abs(a - b); }`;
const proby = new WeakMap<THREE.WebGLRenderer, Promise<boolean>>();
/** Próba na karcie gracza: wzorzec zakodowany i rozkodowany przez tę samą kartę obok oryginału, barwy sRGB i liniowe, trzy poziomy zmniejszenia. */
function proba(r: THREE.WebGLRenderer): Promise<boolean> { let p = proby.get(r); if (!p) proby.set(r, (p = zrobProbe(r))); return p; }
async function zrobProbe(r: THREE.WebGLRenderer): Promise<boolean> {
  const t0 = performance.now(), { W, H } = PROBA, gl = r.getContext(), st = { ok: false, srednia: 0, najwieksza: 0, poziomy: [] as number[], ms: 0, bloki: {} as Record<"srgb" | "liniowa", number[]> } as NonNullable<typeof statKompresji.proba>; const smieci: { dispose(): void }[] = [];
  try {
    for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++); /* cudze błędy sprzed próby */ const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!, im = x.createImageData(W, H); im.data.set(wzorzecProby()); x.putImageData(im, 0, 0);
    const p = (roznica ??= plansza(POROWNAJ, { tA: { value: null }, tB: { value: null }, uPoziom: { value: 0 }, uSRGB: { value: false } })), cel = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }); smieci.push(cel);
    for (const srgb of [true, false]) { const cs = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, a = new THREE.CanvasTexture(c); a.colorSpace = cs; a.minFilter = THREE.LinearMipmapLinearFilter; a.generateMipmaps = true; smieci.push(a); const mips = await bloki(r, a, W, H, srgb), b = new THREE.Texture(); b.colorSpace = cs; b.minFilter = THREE.LinearMipmapLinearFilter; wstaw(b, mips, W, H); smieci.push(b); st.bloki![srgb ? "srgb" : "liniowa"] = [...mips[0].data];
      for (const l of [0, 1, 2]) { const w = W >> l, h = H >> l, d = new Uint8Array(w * h * 4); p.mat.uniforms.tA.value = a; p.mat.uniforms.tB.value = b; p.mat.uniforms.uPoziom.value = l; p.mat.uniforms.uSRGB.value = srgb; await odczyt(r, p, cel, w, h, d); let s = 0, m = 0; for (const v of d) { s += v; if (v > m) m = v; } st.poziomy.push(Math.round((s / d.length) * 100) / 100); if (!l) { st.srednia = Math.max(st.srednia, s / d.length); st.najwieksza = Math.max(st.najwieksza, m); } } }
    p.mat.uniforms.tA.value = p.mat.uniforms.tB.value = null; const blad = gl.getError(); if (blad !== gl.NO_ERROR) throw new Error(`błąd WebGL ${blad}`); if (gl.isContextLost()) throw new Error("karta utracona w trakcie próby"); st.ok = st.srednia <= PROG_PROBY.srednia && st.najwieksza <= PROG_PROBY.najwieksza && st.poziomy.every((q) => q <= PROG_PROBY.sredniaMniejszych); if (!st.ok) st.blad = "za duża różnica";
  } catch (e) { st.blad = String((e as Error)?.message ?? e).slice(0, 200); }
  for (const q of smieci) q.dispose(); st.ms = performance.now() - t0; statKompresji.proba = st; if (!st.ok) { if (gl.isContextLost() || (zajeta(st.blad) && ++probyZajetej < PROB_ZAJETEJ)) proby.delete(r); /* utrata karty i karta zajęta to nie wina kodera: jeszcze raz później */ else wylaczona = true; } return st.ok;
}

let probyZajetej = 0;
const czekaja: { t: THREE.Texture; ok: (v: boolean) => void }[] = []; let idzie = false;
const wielkosc = (t: THREE.Texture): number => { const i = t.image as { width?: number; height?: number } | undefined; return (i?.width ?? 0) * (i?.height ?? 0); };
/** Największy obraz pierwszy: na początku meczu na karcie leżało naraz 40 MB nieskompresowanej skóry i strojów, bo czekały za drobnymi napisami. */
async function kolejne(): Promise<void> { if (idzie) return; idzie = true; try { await Promise.resolve(); while (czekaja.length) { let n = 0; for (let i = 1; i < czekaja.length; i++) if (wielkosc(czekaja[i].t) > wielkosc(czekaja[n].t)) n = i; const z = czekaja.splice(n, 1)[0]; z.ok(await jeden(z.t).catch(() => false)); } } finally { idzie = false; } }
/** Zamienia zawartość tekstury na ASTC (ten sam obiekt, więc materiały zostają). `false` — karta tego nie umie albo coś poszło źle: obraz zostaje bez kompresji i trzeba go wysłać zwyczajnie (`needsUpdate`).
 *  Gdy nie ma jeszcze sceny, też `false`, a kompresja ruszy razem z nią. Wołać, gdy obraz już się nie zmieni (płótno po zamianie znika). Obrazy idą po kolei: na raz na karcie jest najwyżej jeden pełny. */
export function skompresuj(t: THREE.Texture): Promise<boolean> { return new Promise((ok) => { czekaja.push({ t, ok }); void kolejne(); }); }
statKompresji.zrob = skompresuj;
async function jeden(t: THREE.Texture): Promise<boolean> {
  const r = zywa(), im = t.image as (CanvasImageSource & { width: number; height: number; dataset?: DOMStringMap }) | undefined, W = im?.width ?? 0, H = im?.height ?? 0, srgb = t.colorSpace === THREE.SRGBColorSpace;
  if (!r) { if (!wylaczona && urzadzenieMobilne()) odlozone.push(new WeakRef(t)); return false; }
  if (!im || !W || !H || !umie(r) || (t as { isCompressedTexture?: boolean }).isCompressedTexture || (t.format !== THREE.RGBAFormat && t.format !== undefined) || t.type !== THREE.UnsignedByteType || !(await proba(r))) { if (!wylaczona && umie(r) && zajeta(statKompresji.proba?.blad)) ponow(t); if (statKompresji.pominiete.length < 12) statKompresji.pominiete.push(`${W}×${H} umie ${umie(r)} format ${t.format} typ ${t.type}`); return false; }
  const t0 = performance.now(), wersja = t.version, dane = (t as THREE.DataTexture).isDataTexture ? (im as unknown as { data: Uint8Array<ArrayBuffer> | null }).data : null, zr = dane ? new THREE.DataTexture(dane, W, H) /* obraz policzony w tablicy */ : new THREE.Texture(im as unknown as HTMLCanvasElement); zr.colorSpace = t.colorSpace; zr.flipY = t.flipY; zr.premultiplyAlpha = t.premultiplyAlpha; zr.generateMipmaps = true; zr.minFilter = THREE.LinearMipmapLinearFilter; zr.needsUpdate = true;
  try {
    const mips = await bloki(r, zr, W, H, srgb); if (t.image !== im || t.version !== wersja) return false; /* ktoś przemalował obraz w trakcie */ if (t.version > 0) t.dispose(); // pełny obraz schodzi z karty
    const p = im instanceof HTMLCanvasElement ? im : null; wstaw(t, mips, W, H, p ? { ...p.dataset } : undefined); if (p) { p.width = 1; p.height = 1; }
    statKompresji.obrazy++; statKompresji.przed += (W * H * 4 * 4) / 3 / 1048576; statKompresji.po += mips.reduce((a, q) => a + q.data.byteLength, 0) / 1048576; statKompresji.ms += performance.now() - t0; return true;
  } catch (e) { if (statKompresji.bledy.length < 5) statKompresji.bledy.push(String((e as Error)?.message ?? e).slice(0, 300)); if (zajeta(e)) ponow(t); else if (!r.getContext().isContextLost() && ++potkniecia >= 2) wylaczona = true; return false; } finally { zr.dispose(); }
}
/** Zdjęcia wbudowane w model (skóra 2048 × 2048: 21 MB) i inne duże obrazy z plików, które leżą na karcie bez kompresji. Bez obrazów z przezroczystością: włosy i siatki potrzebują dokładnych krawędzi. */
export function skompresujZdjecia(scena: THREE.Object3D): void {
  const byly = new Set<THREE.Texture>(); scena.traverse((o) => { const m = (o as THREE.Mesh).material; for (const x of !m ? [] : Array.isArray(m) ? m : [m]) { const t = (x as THREE.MeshStandardMaterial).map, im = t?.image as { width?: number; height?: number } | undefined; if (!t || t.name === "oko" /* kanał A to maska tęczówki, nie przezroczystość */ || byly.has(t) || !im || x.transparent || x.alphaTest > 0 || (x as { alphaToCoverage?: boolean }).alphaToCoverage || (im.width ?? 0) * (im.height ?? 0) < 1e6) continue; if (!(typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) && !(im instanceof HTMLImageElement)) continue; byly.add(t); void skompresuj(t); } });
}
