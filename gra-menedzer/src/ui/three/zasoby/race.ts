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
  gl_PointSize = uRozm * (0.7 + 0.6 * w) * vE * uSkala / max(0.5, -mv.z);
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
  float a = texture2D(uAtlas, uv).a * smoothstep(0.0, 0.1, vW) * (1.0 - smoothstep(0.35, 1.0, vW)) * uKrycie;
  if (a < 0.004) discard;
  // przy racach ciemniejszy (gęsty, szarawy), wyżej jaśniejszy i chłodniejszy; od dołu łuna płomienia
  vec3 kol = mix(vec3(0.26, 0.245, 0.24), vec3(0.6, 0.6, 0.62), smoothstep(0.05, 0.6, vW)) * mix(1.0, 0.75, uNoc);
  float luna = pow(1.0 - vW, 3.0) * smoothstep(0.3, -0.9, q.y) * uPlomien;
  kol = mix(kol, vec3(1.0, 0.07, 0.03) * (0.75 + 0.5 * a), uPlomien * pow(1.0 - vW, 1.4) * mix(0.72, 0.9, uNoc)); kol += vec3(1.0, 0.1, 0.03) * luna * 0.7; // dym przy racach świeci na czerwono, wyżej szarzeje
  gl_FragColor = vec4(kol, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** atlas kłębów dymu (kanał alfa 2 × 2) — także barwne świece (srodkiPirotechniczne3d) */
export const atlasDymu = (): THREE.Texture => dymT();

export interface Race {
  /** płomienie (pozycje rac w atrybucie position — Mecz3D przestawia je przy incydentach) */ punkty: THREE.Points;
  grupa: THREE.Group;
  /** co klatkę: `aktywne` = race płoną; dym wygasa sam po zgaszeniu */ aktualizuj: (dt: number, aktywne: boolean) => void; ustawIle: (n: number) => void;
}

/** n rac w prostopadłościanie [min, max] (y = wysokość dłoni kibiców); lekka = mniej cząstek dymu (i mniejsze) i bez światła.
 *  `o.swiatlo: false` — bez światła punktowego także w pełnej grafice (nowa scena: stała liczba świateł), `o.noc` — dym ciemniejszy. */
export function stworzRace(pozycje: Float32Array, lekka: boolean, o: { swiatlo?: boolean; noc?: boolean } = {}): Race {
  const n = pozycje.length / 3, grupa = new THREE.Group();
  const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pozycje, 3));
  // światło racy (2.2.0, wymóg gracza: „bardzo dobrze widoczne, race są bardzo czerwone” — także z kamery TV i na telefonie). Trzy przebiegi tych samych punktów:
  // 1) czerwone oświetlenie najbliższych ludzi — MNOŻY obraz (niebieska koszulka w czerwonym świetle ciemnieje i czerwienieje, nie robi się różowa),
  // 2) łuna — dodaje czerwień, 3) rdzeń: oślepiająca biel z czerwoną obwódką, nigdy mniejszy niż ok. 1% wysokości obrazu. MODEL (z oglądu transmisji).
  const US = { uMoc: { value: 0 }, uT: { value: 0 }, uSkala: { value: 400 } };
  const swiatloMat = (rozm: number, min: number, blizej: number, mnozy: boolean, fs: string) => new THREE.ShaderMaterial({ uniforms: US, transparent: true, depthWrite: false, toneMapped: false, ...(mnozy ? { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blending: rozm < 1 ? THREE.NormalBlending : THREE.AdditiveBlending }),
    vertexShader: `uniform float uMoc, uT, uSkala; varying float vM; void main() { float f = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 4375.5); vM = uMoc * (0.86 + 0.1 * sin(uT * (31.0 + 9.0 * f) + f * 40.0) + 0.06 * sin(uT * 53.0 + f * 90.0)); vec4 mv = modelViewMatrix * vec4(position, 1.0); float L = max(0.3, length(mv.xyz)); float kx = projectionMatrix[1][1] * uSkala / max(0.3, -mv.z);
mv.xyz *= 1.0 - min(${blizej.toFixed(2)}, L * 0.3) / L; gl_Position = projectionMatrix * mv; gl_PointSize = min(900.0, max(${rozm.toFixed(2)} * kx, ${min.toFixed(4)} * uSkala)) * step(-40.0, position.y) * step(0.01, uMoc); }`, fragmentShader: `varying float vM; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float o = 1.0 - d; ${fs} }` });
  const punkty = new THREE.Points(gm, swiatloMat(0.62, 0.026, 1.4, false, "float r = smoothstep(0.62, 0.38, d); gl_FragColor = vec4(mix(vec3(1.0, 0.03, 0.01) * 1.35, vec3(1.7, 1.55, 1.4), r), smoothstep(0.0, 0.45, o) * min(1.0, vM * 1.2));")); punkty.frustumCulled = false; punkty.renderOrder = 9;
  const oswietl = new THREE.Points(gm, swiatloMat(4.2, 0.06, 2.2, true, "float a = o * o * (1.6 - 0.6 * o) * 0.85 * vM; gl_FragColor = vec4(1.0, 1.0 - a, 1.0 - a * 1.02, 1.0);")), luna = new THREE.Points(gm, swiatloMat(4.6, 0.075, 2.4, false, "gl_FragColor = vec4(1.0, 0.035, 0.012, (o * o * 0.5 + pow(o, 5.0) * 0.6) * vM);")); oswietl.renderOrder = 7; luna.renderOrder = 8; for (const x of [oswietl, luna, punkty]) { x.frustumCulled = false; grupa.add(x); }
  // łuna całego racowiska: dach, sąsiednie sektory, murawa
  const duza = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturaKola("rgba(255,30,12,0.55)", "rgba(255,26,10,0.3)", "rgba(255,20,8,0)", 128), blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false })); duza.renderOrder = 6; grupa.add(duza); let ileRac = n;
  // dym: po K cząstek na racę (faza wieku przesunięta), położenie = raca (kopiowane przy przestawieniu rac) + tor w shaderze
  const K = lekka ? 3 : 5, nd = n * K, pd = new Float32Array(nd * 3), los = new Float32Array(nd * 2);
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
      // dym znosi od boiska — w górę trybuny (od środka boiska ku sektorowi rac). Dawniej zawsze w +x: z młyna za bramką (x < 0)
      // kłęby płynęły nad pole karne i w ujęciu „szeroko” zasłaniały boisko
      const dl = Math.hypot(sr.x, sr.z); U.uWiatr.value.set(dl > 1 ? sr.x / dl : 1, dl > 1 ? sr.z / dl : 0);
    }
    U.uT.value = t; U.uPlomien.value = aktywne ? 0.6 + 0.4 * mig : Math.max(0, U.uPlomien.value - dt * 2);
    U.uKrycie.value = (lekka ? 0.72 : 0.6) * gestosc; U.uRozm.value = (lekka ? 7 : 6.5) + gestosc * 2.5; // mniej cząstek w lekkiej — każda nieco gęstsza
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
