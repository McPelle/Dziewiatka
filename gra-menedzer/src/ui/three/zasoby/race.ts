// Race kibiców (pirotechnika): miękki, migoczący blask płomienia (tekstura z alfą, mieszanie addytywne, mały rozmiar),
// dym unoszący się z każdej racy (kłęby z atlasu kształtów, rosną, rzedną, wydłużają się i dryfują z wiatrem — shader) i — tylko w pełnej grafice — jedno światło
// punktowe migoczące na czerwono nad grupą rac. Pozycje rac: wspólny bufor `punkty.geometry.position` (zgodny z Mecz3D).
import * as THREE from "three";

export function teksturaKola(wew: string, sr: string, zew: string, rozm = 64): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const c = document.createElement("canvas"); c.width = c.height = rozm; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(rozm / 2, rozm / 2, 0, rozm / 2, rozm / 2, rozm / 2);
  gr.addColorStop(0, wew); gr.addColorStop(0.25, sr); gr.addColorStop(1, zew);
  g.fillStyle = gr; g.fillRect(0, 0, rozm, rozm);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _dym: THREE.Texture | null = null;
/** skrót z indeksu (0..1) — race i dym bez Math.random: ten sam mecz / powtórka wygląda tak samo */
const hs = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Atlas 2 × 2 kształtów kłębów (kanał alfa): każdy kłąb z kilkunastu miękkich plam o różnej gęstości, brzeg wygaszony
 *  obwiednią — postrzępiony, nieregularny obrys zamiast okrągłej „waty”; wnętrze nierówne (gęstsze rdzenie, prześwity). */
const dymT = () => {
  if (_dym || typeof document === "undefined") return _dym ?? new THREE.Texture();
  const R = 128, c = document.createElement("canvas"); c.width = c.height = R * 2; const g = c.getContext("2d")!;
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * R, oy = Math.floor(k / 2) * R;
    g.save(); g.beginPath(); g.rect(ox, oy, R, R); g.clip();
    const ile = 10 + k * 3;
    for (let i = 0; i < ile; i++) { // plamy: rozrzut z indeksu, większe bliżej środka, mniejsze „strzępy” na brzegu
      const a = hs(i, k * 7 + 1) * Math.PI * 2, d = Math.pow(hs(i, k * 7 + 2), 0.8) * R * 0.27, r = R * (0.1 + 0.16 * hs(i, k * 7 + 3)) * (1 - d / (R * 0.5));
      const x = ox + R / 2 + Math.cos(a) * d * (k === 3 ? 1.25 : 1), y = oy + R / 2 + Math.sin(a) * d * (k === 2 ? 1.2 : 0.9);
      const gr = g.createRadialGradient(x, y, 0, x, y, r), al = 0.22 + 0.3 * hs(i, k * 7 + 4);
      gr.addColorStop(0, `rgba(255,255,255,${al.toFixed(3)})`); gr.addColorStop(0.55, `rgba(255,255,255,${(al * 0.45).toFixed(3)})`); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(ox, oy, R, R);
    }
    // obwiednia: miękki zanik do zera przed brzegiem komórki (bez przeciekania sąsiednich kształtów w mipmapach)
    g.globalCompositeOperation = "destination-in";
    const ob = g.createRadialGradient(ox + R / 2, oy + R / 2, 0, ox + R / 2, oy + R / 2, R * 0.48);
    ob.addColorStop(0, "rgba(255,255,255,1)"); ob.addColorStop(0.55, "rgba(255,255,255,0.85)"); ob.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = ob; g.fillRect(ox, oy, R, R); g.restore();
  }
  _dym = new THREE.CanvasTexture(c); _dym.colorSpace = THREE.NoColorSpace; return _dym;
};

// Dym: jedno wywołanie (punkty), ruch cząstek liczy shader z czasu (bez pętli CPU co klatkę i bez wysyłania bufora):
// wiek = fract(t / 7 + faza), unoszenie 7 m, dryf z wiatrem (od boiska) i rozrzut w poprzek. Kłąb wydłużony w kierunku ruchu
// na ekranie (rzut prędkości), kształt z atlasu i obrót z indeksu. Barwa: przy racach ciemniejszy, szarawy dym podświetlony
// od dołu czerwienią płomienia; wyżej jaśnieje i rzednie. Krycie mniejsze niż dawniej (miękki brzeg i prześwity kształtu: średnio mniej niż dawne 0,26 na pełnym kole).
const DYM_VS = /* glsl */ `
attribute vec2 aLos;
uniform float uT, uSkala, uRozm; uniform vec2 uWiatr, uEkran;
varying float vW, vE, vRot; varying vec2 vDir; varying float vKsz;
void main() {
  float w = fract(uT / 7.0 + aLos.x);
  float dryf = w * w * 6.0, bok = sin(aLos.y * 40.0 + uT * 0.4) * w * 1.6 + cos(aLos.y * 63.0) * w * 2.4;
  vec3 p = position + vec3(uWiatr.x * dryf - uWiatr.y * bok, 0.3 + w * 7.0, uWiatr.y * dryf + uWiatr.x * bok);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // kierunek ruchu na ekranie: pochodna toru po wieku (dryf 12·w, unoszenie 7)
  vec3 v = vec3(uWiatr.x * 12.0 * w, 7.0, uWiatr.y * 12.0 * w);
  vec4 c2 = projectionMatrix * (mv + modelViewMatrix * vec4(v * 0.05, 0.0));
  vec2 d = (c2.xy / c2.w - gl_Position.xy / gl_Position.w) * uEkran;
  vDir = dot(d, d) > 1e-6 ? normalize(d) : vec2(0.0, 1.0);
  vW = w; vE = 1.0 + 0.5 * w * (0.6 + 0.4 * aLos.y); // wydłużenie rośnie z wiekiem (kłąb rozciąga wiatr)
  vRot = aLos.y * 6.2832; vKsz = floor(fract(aLos.y * 7.13) * 3.999);
  gl_PointSize = min(uEkran.y * 0.6, uRozm * (0.7 + 2.1 * w * sqrt(w)) * vE * uSkala / max(0.5, -mv.z));
}`;
const DYM_FS = /* glsl */ `
uniform sampler2D uAtlas; uniform float uKrycie, uPlomien, uNoc;
varying float vW, vE, vRot; varying vec2 vDir; varying float vKsz;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y;
  vec2 l = vec2(dot(q, vDir), dot(q, vec2(-vDir.y, vDir.x)) * vE); // oś długa wzdłuż ruchu, w poprzek ściśnięty
  if (dot(l, l) > 1.0) discard;
  float c = cos(vRot), s = sin(vRot); vec2 r = mat2(c, s, -s, c) * l;
  vec2 uv = (r * 0.5 + 0.5 + vec2(mod(vKsz, 2.0), floor(vKsz / 2.0))) * 0.5;
  float mg = 1.0 - smoothstep(0.0, 1.0, dot(l, l)), wys = smoothstep(0.25, 0.85, vW); // wyżej kłęby rosną, rzedną i zlewają się w mgiełkę — bez osobnych kulek
  float a = mix(min(0.88, pow(texture2D(uAtlas, uv).a, 0.62) * 1.75), mg * mg * (0.3 + 0.35 * texture2D(uAtlas, uv).a), wys) * smoothstep(0.0, 0.1, vW) * (1.0 - smoothstep(0.35, 1.0, vW)) * uKrycie; // gęsty kłąb: na tle pełnej trybuny rzadki dym znikał
  if (a < 0.004) discard;
  // przy racach różowawy, wyżej jasnoszary (wg zdjęć; wcześniej ciemny dym ginął na tle trybuny); od dołu łuna płomienia
  vec3 kol = mix(vec3(0.5, 0.42, 0.42), vec3(0.74, 0.71, 0.73), smoothstep(0.05, 0.6, vW)) * mix(1.0, 0.5, uNoc);
  float luna = pow(1.0 - vW, 3.0) * smoothstep(0.3, -0.9, q.y) * uPlomien;
  kol = mix(kol, vec3(1.0, 0.07, 0.03) * (0.75 + 0.5 * a), uPlomien * pow(1.0 - vW, 2.4) * mix(0.62, 0.85, uNoc)); kol += vec3(1.0, 0.1, 0.03) * luna * 0.7; // dym przy racach świeci na czerwono, wyżej szarzeje
  gl_FragColor = vec4(kol, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Płomień racy ręcznej z bliska (2.2.0). WZÓR (ogląd zdjęć z polskich trybun, kibice.net, galerie 1186, 1180, 1257, 1286): z końca rurki wychodzi podłużny,
 *  oślepiająco biały płomień (15–30 cm) z żółto-czerwonym brzegiem, od razu przechodzi w gęsty, strzępiasty dym rozświetlony na różowo i skręcający w bok; dookoła iskry.
 *  Punkt ma 1,5 m, środek = koniec rurki. Z daleka (kilka pikseli) zostaje jasny punkt z czerwoną obwódką — widoczny z kamery TV. Wymiary dymu i iskier — MODEL. */
const PLOMIEN_SZUM = /* glsl */ `
float hR(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sR(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hR(i), hR(i + vec2(1.0, 0.0)), f.x), mix(hR(i + vec2(0.0, 1.0)), hR(i + 1.0), f.x), f.y); }
float fR(vec2 p) { return sR(p) * 0.55 + sR(p * 2.1 + 7.3) * 0.29 + sR(p * 4.3 + 3.1) * 0.16; }`;
const PLOMIEN_FS = /* glsl */ `
vec2 p = (gl_PointCoord - 0.5) * 2.0; p.y = -p.y; float t = uT, s = vF * 50.0, bok = (vF < 0.5 ? -1.0 : 1.0) * (0.45 + 0.5 * fract(vF * 7.3));
float gy = p.y - 0.07, pw = p.x - gy * gy * sign(bok) * 0.5 - 0.04 * sin(t * 13.0 + s) * max(gy, 0.0), da = length(vec2(pw * (gy > 0.0 ? 3.1 + 2.2 * gy : 3.1), gy > 0.0 ? gy * (1.75 + 0.3 * sin(t * 17.0 + s)) : gy * 4.2)), rA = smoothstep(0.75, 0.35, da), hd = exp(-dot(p, p) * 7.0) * smoothstep(1.0, 0.75, d); // daleko: jasny, strzelający w górę płomyk (nie koło) z czerwoną łuną
vec4 dal = vec4(mix(vec3(1.4, 0.07, 0.02), vec3(1.9, 1.75, 1.5), rA), max(hd * 0.8, smoothstep(1.05, 0.55, da)));
float h = p.y, xc = bok * (max(h, 0.0) * 0.3 + h * h * 0.65) + 0.05 * sin(h * 7.0 - t * 5.0 + s) * max(h, 0.0), w = 0.07 + 0.3 * max(h, 0.0);
float n1 = fR(vec2((p.x - xc) * 4.5 + s, h * 3.6 - t * 1.9)), aD = smoothstep(1.0, 0.15, abs(p.x - xc) / w + (n1 - 0.45) * 1.7) * smoothstep(0.05, 0.22, h) * smoothstep(0.98, 0.5, h);
vec3 kD = mix(vec3(1.6, 1.2, 0.95), vec3(1.05, 0.3, 0.27), smoothstep(0.12, 0.62, h + (0.5 - n1) * 0.35)) * (0.6 + 0.75 * n1); // dym rozświetlony ogniem
float hf = h / 0.4, n2 = sR(vec2(s, h * 9.0 - t * 11.0)) - 0.5, n3 = fR(vec2(p.x * 9.0 + s, h * 7.0 - t * 8.0)), xf = p.x - xc * 0.55 - n2 * 0.09 * hf, wf = 0.045 + 0.095 * sin(3.1416 * clamp(hf * 0.72 + 0.12, 0.0, 1.0));
float zP = smoothstep(-0.05, 0.02, hf) * smoothstep(1.05, 0.45, hf + (n3 - 0.5) * 0.9), pl = smoothstep(1.35, 0.6, abs(xf) / wf + (n3 - 0.5) * 0.5) * zP, rdz = smoothstep(0.95, 0.35, abs(xf) / wf) * smoothstep(0.95, 0.35, hf + (n3 - 0.5) * 0.5) * zP;
float ds = length(p - vec2(0.0, 0.13)), hal = exp(-ds * ds * 11.0) * 0.6 * smoothstep(1.0, 0.7, d);
vec4 c = vec4(1.35, 0.06, 0.02, hal); c = vec4(mix(c.rgb, kD, aD), max(c.a, aD * 0.94)); c = vec4(mix(c.rgb, mix(vec3(1.7, 0.34, 0.08), vec3(2.1, 1.95, 1.6), rdz), pl), max(c.a, pl));
float is = 0.0; for (int k = 0; k < 14; k++) { float q = float(k), u = fract(t * (0.9 + hR(vec2(q, s)) * 1.3) + hR(vec2(s, q))), a = hR(vec2(q, s + 3.0 + floor(t * 0.7 + q))) * 6.2832; vec2 pi = vec2(cos(a), 0.55 + 0.7 * sin(a)) * u * (0.25 + 0.55 * hR(vec2(q + 9.0, s))) + vec2(0.0, 0.05 - u * u * 0.75), v = normalize(vec2(cos(a), 0.5 + sin(a) - u * 2.0) + 0.001), e = p - pi; is += smoothstep(0.014, 0.003, abs(dot(e, vec2(-v.y, v.x)))) * smoothstep(0.045, 0.01, abs(dot(e, v))) * (1.0 - u * 0.7); } // iskry: krótkie kreski lecące w bok i opadające
is = min(1.0, is); c = vec4(mix(c.rgb, vec3(2.0, 1.35, 0.6), is), max(c.a, is * smoothstep(1.0, 0.8, d))); float bl = smoothstep(38.0, 72.0, vPx); c = mix(dal, c, bl); gl_FragColor = vec4(c.rgb, c.a * min(1.0, vM * 1.2));`;

/** atlas kłębów dymu (kanał alfa 2 × 2) — także barwne świece (srodkiPirotechniczne3d) */
export const atlasDymu = (): THREE.Texture => dymT();

export interface Race {
  /** płomienie (pozycje rac w atrybucie position — Mecz3D przestawia je przy incydentach) */ punkty: THREE.Points;
  grupa: THREE.Group;
  /** co klatkę: `aktywne` = race płoną; dym wygasa sam po zgaszeniu */ aktualizuj: (dt: number, aktywne: boolean) => void; ustawIle: (n: number) => void;
}

/** n rac w prostopadłościanie [min, max] (y = wysokość dłoni kibiców); lekka = mniej cząstek dymu (i mniejsze) i bez światła.
 *  `o.swiatlo: false` — bez światła punktowego także w pełnej grafice (nowa scena: stała liczba świateł), `o.noc` — dym ciemniejszy. */
export function stworzRace(pozycje: Float32Array, lekka: boolean, o: { swiatlo?: boolean; noc?: boolean; /** race leżą na murawie: głębia poświaty bliżej kamery, żeby trawa nie ucinała jej poziomą kreską */ ziemia?: boolean } = {}): Race {
  const n = pozycje.length / 3, grupa = new THREE.Group();
  const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pozycje, 3));
  /** 2.4.0: w zwartej grupie poświaty sumowały się w jedną białą plamę i zasłaniały ludzi — każda raca świeci tym słabiej, im więcej ma sąsiadek (rdzeń płomienia bez zmian) */ const aTlok = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1); gm.setAttribute("aTlok", aTlok);
  // światło racy (2.2.0, wymóg gracza: „bardzo dobrze widoczne, race są bardzo czerwone” — także z kamery TV i na telefonie). Trzy przebiegi tych samych punktów:
  // 1) czerwone oświetlenie najbliższych ludzi — MNOŻY obraz (niebieska koszulka w czerwonym świetle ciemnieje i czerwienieje, nie robi się różowa),
  // 2) łuna — dodaje czerwień, 3) rdzeń: oślepiająca biel z czerwoną obwódką, nigdy mniejszy niż ok. 1% wysokości obrazu. MODEL (z oglądu transmisji).
  const US = { uMoc: { value: 0 }, uT: { value: 0 }, uSkala: { value: 400 } };
  const swiatloMat = (rozm: number, min: number, blizej: number, mnozy: boolean, fs: string, wstep = "") => new THREE.ShaderMaterial({ uniforms: US, transparent: true, depthWrite: false, toneMapped: false, ...(mnozy ? { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blending: wstep ? THREE.NormalBlending : THREE.AdditiveBlending }),
    vertexShader: `uniform float uMoc, uT, uSkala; attribute float aTlok; varying float vM, vF, vPx; void main() { float f = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 4375.5); vM = uMoc * (0.86 + 0.1 * sin(uT * (31.0 + 9.0 * f) + f * 40.0) + 0.06 * sin(uT * 53.0 + f * 90.0))${wstep ? "" : " * aTlok"}; vec4 mv = modelViewMatrix * vec4(position, 1.0); float L = max(0.3, length(mv.xyz)); float kx = projectionMatrix[1][1] * uSkala / max(0.3, -mv.z);
mv.xyz *= 1.0 - min(${blizej.toFixed(2)}, L * 0.3) / L; gl_Position = projectionMatrix * mv; gl_PointSize = min(900.0, max(${rozm.toFixed(2)} * kx, ${min.toFixed(4)} * uSkala)) * step(-40.0, position.y) * step(0.01, uMoc);${o.ziemia ? " { float Lz = length(mv.xyz); vec4 bz = projectionMatrix * vec4(mv.xyz * (1.0 - min(11.0, Lz * 0.55) / Lz), 1.0); gl_Position.z = bz.z / bz.w * gl_Position.w; }" : ""} vF = f; vPx = gl_PointSize; }`, fragmentShader: `varying float vM; varying float vF, vPx; uniform float uT; ${wstep} void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float o = 1.0 - d; ${fs} }` });
  const punkty = new THREE.Points(gm, swiatloMat(1.5, 0.088, 0.35 /* tylko przed własną dłoń: flaga na kiju stojąca bliżej ma go zasłonić */, false, PLOMIEN_FS, PLOMIEN_SZUM)); punkty.frustumCulled = false; punkty.renderOrder = 9;
  const oswietl = new THREE.Points(gm, swiatloMat(4.2, 0.085, 2.2, true, "float a = o * o * (1.6 - 0.6 * o) * 0.85 * vM; gl_FragColor = vec4(1.0, 1.0 - a, 1.0 - a * 1.02, 1.0);")), luna = new THREE.Points(gm, swiatloMat(4.6, 0.11, 2.4, false, "gl_FragColor = vec4(1.0, 0.035, 0.012, (o * o * 0.5 + pow(o, 5.0) * 0.6) * vM);")); oswietl.renderOrder = 7; luna.renderOrder = 8; for (const x of [oswietl, luna, punkty]) { x.frustumCulled = false; grupa.add(x); }
  // łuna całego racowiska: dach, sąsiednie sektory, murawa
  const duza = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturaKola("rgba(255,30,12,0.55)", "rgba(255,26,10,0.3)", "rgba(255,20,8,0)", 128), blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false })); duza.renderOrder = 6; grupa.add(duza); let ileRac = n;
  // dym: po K cząstek na racę (faza wieku przesunięta), położenie = raca (kopiowane przy przestawieniu rac) + tor w shaderze
  const K = lekka ? 5 : 9, nd = n * K, pd = new Float32Array(nd * 3), los = new Float32Array(nd * 2);
  for (let i = 0; i < nd; i++) { los[i * 2] = ((i % K) + 0.35 * hs(i, 5)) / K; los[i * 2 + 1] = hs(i, 9); }
  const gd = new THREE.BufferGeometry(); gd.setAttribute("position", new THREE.BufferAttribute(pd, 3)); gd.setAttribute("aLos", new THREE.BufferAttribute(los, 2));
  const U = { uT: { value: 0 }, uSkala: { value: 400 }, uRozm: { value: 6 }, uWiatr: { value: new THREE.Vector2(1, 0) }, uEkran: { value: new THREE.Vector2(800, 400) },
    uAtlas: { value: dymT() }, uKrycie: { value: 0 }, uPlomien: { value: 0 }, uNoc: { value: o.noc ? 1 : 0 } };
  const mD = new THREE.ShaderMaterial({ uniforms: U, vertexShader: DYM_VS, fragmentShader: DYM_FS, transparent: true, depthWrite: false });
  const dym = new THREE.Points(gd, mD); dym.frustumCulled = false; grupa.add(dym);
  const vb = new THREE.Vector2();
  dym.renderOrder = 5; dym.onBeforeRender = (r) => { r.getDrawingBufferSize(vb); US.uSkala.value = vb.y / 2; U.uSkala.value = vb.y / 2; U.uEkran.value.copy(vb); };
  let swiatlo: THREE.PointLight | undefined;
  if (!lekka && o.swiatlo !== false) { swiatlo = new THREE.PointLight(0xff4a1a, 0, 28, 2); grupa.add(swiatlo); }
  let gestosc = 0, t = 0, wersja = -1; const sr = new THREE.Vector3();
  const aktualizuj = (dt: number, aktywne: boolean) => {
    t += dt; gestosc = Math.max(0, Math.min(1, gestosc + (aktywne ? dt * 0.8 : -dt * 0.12)));
    // migotanie płomienia: rozmiar i jasność (wspólnie — tani efekt), kolor od czerwieni do pomarańczu; drganie z czasu, nie losowe
    const mig = 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 23 + 1.3) + (hs(Math.floor(t * 30)) - 0.5) * 0.15;
    US.uT.value = t; US.uMoc.value = Math.max(0, Math.min(1, US.uMoc.value + (aktywne ? dt * 2.5 : -dt * 1.2))); const widac = US.uMoc.value > 0.01; for (const x of [oswietl, luna, punkty, duza]) x.visible = widac;
    duza.material.opacity = US.uMoc.value * (o.noc ? 0.42 : 0.15) * Math.min(1, Math.max(0, ileRac - 4) / 40) * (0.94 + 0.06 * mig);
    const pp = gm.getAttribute("position") as THREE.BufferAttribute;
    if (pp.version !== wersja) { // race przestawione (start, incydent): baza cząstek i kierunek dryfu — tylko wtedy, nie co klatkę
      wersja = pp.version; sr.set(0, 0, 0);
      let k = 0; const mi = new THREE.Vector3(1e9, 0, 1e9), ma = new THREE.Vector3(-1e9, 0, -1e9); for (let r = 0; r < Math.min(n, ileRac); r++) { if (pp.getY(r) < -40) continue; k++; const x = pp.getX(r), y = pp.getY(r), q = pp.getZ(r); sr.x += x; sr.y += y; sr.z += q; mi.x = Math.min(mi.x, x); mi.z = Math.min(mi.z, q); ma.x = Math.max(ma.x, x); ma.z = Math.max(ma.z, q); }
      if (k) sr.multiplyScalar(n / k); duza.position.copy(sr).divideScalar(Math.max(1, n)); duza.position.y += 3; const R = Math.max(14, Math.hypot(ma.x - mi.x, ma.z - mi.z) * 1.15); duza.scale.set(R, R * 0.62, 1);
      for (let i = 0; i < nd; i++) { const r = Math.floor(i / K); pd[i * 3] = pp.getX(r); pd[i * 3 + 1] = pp.getY(r); pd[i * 3 + 2] = pp.getZ(r); }
      (gd.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
      for (let i = 0; i < n; i++) { let s = 0; if (pp.getY(i) > -40) for (let j = 0; j < n; j++) if (j !== i && pp.getY(j) > -40) { const d = Math.hypot(pp.getX(i) - pp.getX(j), pp.getY(i) - pp.getY(j), pp.getZ(i) - pp.getZ(j)); if (d < 3.2) s += 1 - d / 3.2; } aTlok.setX(i, 1 / (1 + 0.55 * s)); } aTlok.needsUpdate = true;
      // dym znosi od boiska — w górę trybuny (od środka boiska ku sektorowi rac). Dawniej zawsze w +x: z młyna za bramką (x < 0)
      // kłęby płynęły nad pole karne i w ujęciu „szeroko” zasłaniały boisko
      const dl = Math.hypot(sr.x, sr.z); U.uWiatr.value.set(dl > 1 ? sr.x / dl : 1, dl > 1 ? sr.z / dl : 0);
    }
    U.uT.value = t; U.uPlomien.value = aktywne ? 0.6 + 0.4 * mig : Math.max(0, U.uPlomien.value - dt * 2);
    U.uKrycie.value = (lekka ? 0.92 : 0.9) * gestosc; U.uRozm.value = (lekka ? 7 : 6.5) + gestosc * 2.5; // mniej cząstek w lekkiej — każda nieco gęstsza
    if (swiatlo) { swiatlo.position.set(sr.x / Math.max(1, n), sr.y / Math.max(1, n) + 1, sr.z / Math.max(1, n)); swiatlo.intensity = aktywne ? 60 * mig : 0; }
  };
  /** ile rac pali się naraz (siła grupy; reszta punktów wygaszona) */ const ustawIle = (i: number) => { ileRac = Math.max(1, Math.min(n, i)); gm.setDrawRange(0, ileRac); gd.setDrawRange(0, ileRac * K); wersja = -1; };
  return { punkty, grupa, aktualizuj, ustawIle };
}

/** Pozycje rac w sektorze (obrys trybuny): kilka grup w dolnej części, na wysokości uniesionych rąk. */
export function pozycjeRac(n: number, obrys: { min: THREE.Vector3; max: THREE.Vector3; srX: number; srZ: number } | undefined, DL: number, SZ: number): Float32Array {
  const p = new Float32Array(n * 3);
  if (!obrys) { for (let i = 0; i < n; i++) { p[i * 3] = -20 + hs(i, 1) * 40; p[i * 3 + 1] = 4 + hs(i, 2) * 3; p[i * 3 + 2] = -SZ / 2 - 10 - hs(i, 3) * 6; } return p; }
  const { min, max } = obrys, osX = Math.abs(obrys.srX) - DL / 2 > Math.abs(obrys.srZ) - SZ / 2;
  const grupy = Math.max(1, Math.round(n / 8));
  for (let i = 0; i < n; i++) {
    const g = i % grupy, sG = (g + 0.5) / grupy; // środek grupy wzdłuż trybuny
    const wzdl = Math.min(1, Math.max(0, sG + (hs(i, 4) - 0.5) * 0.12)), glab = hs(i, 5) * 0.4; // dolne 40% trybuny
    let x: number, z: number;
    if (osX) { z = min.z + (max.z - min.z) * (0.2 + 0.6 * wzdl); x = obrys.srX < 0 ? max.x - (max.x - min.x) * glab : min.x + (max.x - min.x) * glab; }
    else { x = min.x + (max.x - min.x) * (0.2 + 0.6 * wzdl); z = obrys.srZ < 0 ? max.z - (max.z - min.z) * glab : min.z + (max.z - min.z) * glab; }
    p[i * 3] = x; p[i * 3 + 1] = min.y + (max.y - min.y) * glab + 2.1; p[i * 3 + 2] = z;
  }
  return p;
}
