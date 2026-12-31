// Oświetlenie fizyczne meczu jak w transmisji: słońce z daty gry i godziny meczu (azymut, wysokość, barwa, zachmurzenie wg pogody),
// niebo i mgła horyzontu z położenia słońca, jupitery w miejscu prawdziwych masztów stadionu (nie w umownych narożnikach),
// poświata naświetlaczy (jedna chmura punktów → bloom), wiązki światła w wilgotnym powietrzu (deszcz, mgła, śnieg, chłodny wieczór),
// „kaskada” cieni: ortograficzna kamera cienia ciasno wokół kadru (TV ~38 m, zbliżenie ~14 m) z przyciąganiem do teksla —
// gęstość cienia 2–5× większa niż przy jednej mapie na cały stadion, a cień trybuny i tak pada poprawnie (trybuna leży na promieniu
// do słońca, więc mieści się w tej samej kolumnie kamery cienia). Do tego tania mgła warstwowa (3 płaty z szumem w shaderze).
import * as THREE from "three";
import { cechyUrzadzenia, mapaCieni, parametryAktywne } from "../../jakosc4k/profil";
import { swiatloOpadu } from "../pokrywaSniegu";
import type { SwiatlaSceny } from "../stadion3d";
import { barwaSlonca, orientacjaBoiska, polozenieSlonca, poraZeSlonca, temperaturaMeczu, type PolozenieSlonca, type Pora } from "./slonce";

export type PogodaTV = "slonce" | "deszcz" | "snieg" | "mgla";
export interface OpcjeOswietlenia {
  data: Date; godz: number; klucz: string; noc: boolean; wieczor: boolean; pogoda: PogodaTV; lekka: boolean;
  /** głowice masztów / reflektory dachu ze stadionu (stad.reflektory) */ reflektory: THREE.Object3D[]; poziom: number;
  /** studio pogody i światła (pogodaSwiatlo/): położenie miasta klubu, zachmurzenie z generatora pogody, limit mapy cieni (telefon 1024) */
  lat?: number; lon?: number; zachm?: number; cienMaks?: number;
}
export interface OswietlenieTV {
  slonce: PolozenieSlonca; pora: Pora; temp: number; pochmurno: number; wilgoc: number;
  /** środki grup masztów (ćwiartki boiska) w świecie — do cieni od jupiterów */ maszty: [number, number][];
  /** co klatkę: środek kadru, półszerokość kaskady [m], czas sceny, poziom jakości 0–3 */
  aktualizuj: (cel: THREE.Vector3, polSzer: number, czas: number, jakosc: number, kamera: THREE.Camera) => void;
  ustawJakosc: (j: number) => void;
}

const RAD = Math.PI / 180;
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };

/** Niebo: gradient z wysokości słońca i zachmurzenia + tarcza słońca nad horyzontem (gdy nisko i bez chmur). */
function teksturaNiebaTV(wys: number, pochmurno: number, pora: Pora): { tex: THREE.CanvasTexture; horyzont: THREE.Color } {
  const c = document.createElement("canvas"); c.width = 16; c.height = 512; const g = c.getContext("2d")!;
  const w = wys / RAD, mix = (a: string, b: string, t: number) => { const A = new THREE.Color(a), B = new THREE.Color(b); return "#" + A.lerp(B, Math.max(0, Math.min(1, t))).getHexString(); };
  let st: [number, string][];
  if (pora === "dzien") st = [[0, "#2f77cf"], [0.55, "#7fb5ea"], [0.88, "#c3def6"], [1, "#e4f0fb"]];
  else if (pora === "zlota") { const t = (w - 4) / 10; st = [[0, mix("#2c4c94", "#3a76c8", t)], [0.5, mix("#9a86b8", "#8db7e6", t)], [0.82, mix("#f2a36a", "#d6e2ee", t)], [1, mix("#ffd29a", "#f3eadc", t)]]; }
  else if (pora === "zmierzch") { const t = (w + 6) / 10; st = [[0, mix("#0d1a3a", "#25407e", t)], [0.5, mix("#3c3a72", "#866aa6", t)], [0.82, mix("#b0605a", "#ee8f5e", t)], [1, mix("#e69a6a", "#ffcf8c", t)]]; }
  else st = [[0, "#01030a"], [0.55, "#0a1530"], [0.85, "#1b2a4d"], [1, "#2a3556"]];
  // zachmurzenie: szary welon (jaśniejszy w dzień, sinoszary o zmierzchu)
  const szary = pora === "dzien" ? "#a9b2ba" : pora === "zlota" ? "#9a9aa4" : pora === "zmierzch" ? "#4a4c5c" : "#151a26";
  st = st.map(([o, k]) => [o, mix(k, szary, pochmurno * (0.55 + o * 0.35))]);
  const gr = g.createLinearGradient(0, 0, 0, 512); for (const [o, k] of st) gr.addColorStop(o, k);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, horyzont: new THREE.Color(st[st.length - 1][1]) };
}

/** Miękki krążek (poświata jupitera, kropla) — kanwa 64×64. */
export function teksturaKrazka(twardosc = 0.25): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(twardosc, "rgba(255,255,255,0.55)"); gr.addColorStop(0.6, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Wiązki światła jupiterów: stożki instancjonowane (1 wywołanie), jasność maleje wzdłuż wiązki i ku krawędziom (fresnel). */
function wiazki(punkty: THREE.Vector3[], sila: number): THREE.InstancedMesh {
  const geo = new THREE.ConeGeometry(1, 1, 18, 1, true); geo.translate(0, -0.5, 0); // wierzchołek w (0,0,0), podstawa w y = −1
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSila: { value: sila }, uKolor: { value: new THREE.Color(1, 0.96, 0.86) } },
    vertexShader: `varying float vL; varying vec3 vN; varying vec3 vV;
      void main(){ vL = -position.y; vec4 wp = modelMatrix * instanceMatrix * vec4(position,1.0); vec4 mv = viewMatrix * wp;
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uSila; uniform vec3 uKolor; varying float vL; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = uSila * pow(f, 1.6) * (1.0 - vL) * (1.0 - vL) * smoothstep(0.0, 0.08, vL);
        gl_FragColor = vec4(uKolor * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const im = new THREE.InstancedMesh(geo, mat, punkty.length); im.frustumCulled = false; im.renderOrder = 2; im.name = "wiazkiJupiterow";
  const q = new THREE.Quaternion(), s = new THREE.Vector3(), d = new THREE.Vector3(), m = new THREE.Matrix4(), dol = new THREE.Vector3(0, -1, 0);
  punkty.forEach((p, i) => {
    const cel = new THREE.Vector3(-p.x * 0.25, 0, -p.z * 0.25); d.subVectors(cel, p); const L = d.length() * 1.05; d.normalize();
    q.setFromUnitVectors(dol, d); s.set(L * 0.26, L, L * 0.26); im.setMatrixAt(i, m.compose(p, q, s));
  });
  return im;
}

/** Tania mgła warstwowa: 3 poziome płaty z szumem fbm liczonym w shaderze (dryf z wiatrem), zanik przy kamerze i w oddali. */
export function mglaWarstwy(scena: THREE.Scene, gestosc: number, kolor: THREE.Color) {
  const u = { uCzas: { value: 0 }, uGest: { value: gestosc }, uKolor: { value: kolor.clone() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uCzas; uniform float uGest; uniform vec3 uKolor; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float sz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 4; i++){ a += sz(p) * w; p *= 2.03; w *= 0.5; } return a; }
      void main(){ vec2 p = vW.xz * 0.035 + vec2(uCzas * 0.018, uCzas * 0.007) + vW.y * 0.37;
        float n = fbm(p); float d = distance(cameraPosition, vW);
        float a = uGest * smoothstep(0.35, 0.85, n) * smoothstep(6.0, 30.0, d) * (1.0 - smoothstep(170.0, 260.0, d));
        gl_FragColor = vec4(uKolor, a); }`,
  });
  const g = new THREE.Group(); g.name = "mglaWarstwy";
  for (const [y, s] of [[0.7, 1], [2.6, 0.75], [6, 0.5]] as const) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(320, 240), mat); pl.rotation.x = -Math.PI / 2; pl.position.y = y; pl.scale.setScalar(1 + s * 0.1); pl.renderOrder = 3; g.add(pl); }
  scena.add(g);
  return { grupa: g, aktualizuj: (czas: number) => { u.uCzas.value = czas; } };
}

const glowiceIle = (o: OpcjeOswietlenia) => o.reflektory.length;
export function oswietlenieTV(scena: THREE.Scene, sw: SwiatlaSceny, o: OpcjeOswietlenia): OswietlenieTV {
  const slonce = polozenieSlonca(o.data, o.godz, orientacjaBoiska(o.klucz), o.lat, o.lon);
  let pora = poraZeSlonca(slonce.wys);
  if (pora === "noc" && !o.noc) pora = "zmierzch"; // bez jupiterów gra nie planuje meczu po zmroku — najwyżej szarówka
  const temp = temperaturaMeczu(o.data, o.godz, o.pogoda);
  const losChmur = (hasz(`${o.klucz}:${o.data.toDateString()}`) % 1000) / 1000;
  const pochmurno = o.zachm != null ? Math.max(0, Math.min(1, o.zachm)) : o.pogoda === "deszcz" ? 0.92 : o.pogoda === "snieg" ? 0.88 : o.pogoda === "mgla" ? 0.8 : losChmur * losChmur * 0.45;
  // wilgotność powietrza widoczna w wiązkach jupiterów: opady i mgła mocno, chłodny wieczór lekko, ciepła pogodna noc prawie wcale
  const wilgoc = o.pogoda === "mgla" ? 1 : o.pogoda === "deszcz" ? 0.8 : o.pogoda === "snieg" ? 0.7 : temp < 8 ? 0.35 : 0.15;
  const wys = slonce.wys, ponad = Math.max(0, Math.sin(wys));

  // ——— niebo i mgła horyzontu (noc z gwiazdami zostaje ze stadionu; mgła — swój kolor) ———
  if (o.pogoda !== "mgla" && pora !== "noc") {
    const n = teksturaNiebaTV(wys, pochmurno, pora); (scena.background as THREE.Texture | null)?.dispose?.(); scena.background = n.tex;
    if (scena.fog instanceof THREE.Fog) scena.fog.color.copy(n.horyzont).multiplyScalar(pora === "zmierzch" ? 0.8 : 1);
    if (sw.gwiazdy) sw.gwiazdy.visible = false;
  }
  if (scena.fog instanceof THREE.Fog && (o.pogoda === "deszcz" || o.pogoda === "snieg")) { scena.fog.near = 90; scena.fog.far = o.pogoda === "snieg" ? 300 : 360; } // opady: dalsze trybuny giną w szarości

  // ——— słońce ———
  const s = sw.slonce;
  if (pora !== "noc") {
    const sila = (0.25 + 2.55 * Math.min(1, ponad * 2.6)) * (1 - pochmurno * 0.78);
    s.intensity = Math.max(0.12, wys > -2 * RAD ? sila : 0.15);
    barwaSlonca(wys, s.color); if (pochmurno > 0.6) s.color.lerp(new THREE.Color(0xdfe6ee), 0.6);
    // kierunek: przy słońcu pod horyzontem (zmierzch) światło rozproszone z nieba — kierunek „z nieba nad zachodem”
    const k = wys > 3 * RAD ? slonce.kier : slonce.kier.clone().setY(Math.max(0.35, slonce.kier.y)).normalize();
    s.position.copy(k).multiplyScalar(200); s.target.position.set(0, 0, 0); if (!s.target.parent) scena.add(s.target);
    s.shadow.intensity = Math.max(0.15, 1 - pochmurno * 0.85) * (wys > 2 * RAD ? 1 : 0.35); // pochmurnie: cienie słabe i rozmyte
    s.shadow.radius = pochmurno > 0.6 ? 4 : 1.5;
    if (o.pogoda === "snieg" || o.pogoda === "deszcz") { const so = swiatloOpadu(o.pogoda); s.shadow.intensity = Math.min(s.shadow.intensity, so.cienMaks); s.shadow.radius = Math.max(s.shadow.radius, so.promienCienia); } // opad: bez ostrego cienia trybuny na płycie
    // niebo oświetla: w pochmurny dzień rozproszone światło przejmuje rolę słońca
    const h = sw.hemi; h.intensity = (pora === "dzien" ? 0.85 : pora === "zlota" ? 0.68 : 0.45) * (1 + pochmurno * 0.55);
    h.color.set(pora === "dzien" ? 0xdcecff : pora === "zlota" ? 0xffd2a8 : 0x8a90c0).lerp(new THREE.Color(0xd8dde2), pochmurno * 0.7);
    h.groundColor.set(o.pogoda === "snieg" ? 0x9aa0a8 : 0x3e4a2e);
    if (sw.kontra) sw.kontra.intensity = pora === "zmierzch" ? 0.5 : 0.3;
  } else {
    s.shadow.intensity = 0.55; // noc: „słońce” = suma jupiterów z góry, cień miękki (cztery maszty rozmywają go)
    // noc w TV: otoczenie (trybuny, dach, dal) wyraźnie ciemniejsze od murawy w snopach jupiterów — mniej światła z „nieba”
    if (glowiceIle(o) > 0) { sw.hemi.intensity *= 0.6; s.intensity *= 0.85; }
  }
  s.shadow.camera.near = 1; s.shadow.camera.far = 420; s.shadow.bias = -0.00025; s.shadow.normalBias = 0.02;

  // ——— jupitery w miejscu masztów stadionu ———
  const glowice = o.reflektory.map((r) => r.getWorldPosition(new THREE.Vector3())).filter((p) => p.y > 6);
  const swieca = (o.noc || o.wieczor || pora === "zmierzch") && glowice.length > 0;
  // grupowanie głowic w ćwiartki (≤ 4 światła stożkowe w shaderze — tyle samo co dotąd), każda ćwiartka świeci na przeciwną połowę
  const cw: THREE.Vector3[][] = [[], [], [], []];
  for (const p of glowice) cw[(p.x < 0 ? 0 : 1) + (p.z < 0 ? 0 : 2)].push(p);
  const maszty: [number, number][] = cw.filter((g) => g.length).map((g) => [g.reduce((a, p) => a + p.x, 0) / g.length, g.reduce((a, p) => a + p.z, 0) / g.length]);
  if (swieca && sw.spoty.length) {
    const lux = o.poziom <= 1 ? 1 : o.poziom <= 3 ? 0.85 : o.poziom <= 5 ? 0.65 : 0.5; // Ekstraklasa ~1500–2000 lx, niższe ligi słabiej
    sw.spoty.forEach((sp, i) => {
      const g = cw[i]; if (!g.length) { sp.intensity *= 0.6 * lux; return; }
      const c = g.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(g.length);
      sp.position.copy(c); sp.target.position.set(-c.x * 0.3, 0, -c.z * 0.3); sp.distance = 260; sp.angle = 0.82;
      sp.intensity = (o.noc ? 850 : 380) * lux * Math.min(1.2, 0.8 + g.length * 0.1) * (o.pogoda === "snieg" ? 0.6 : 1); // śnieg odbija ~3× więcej niż murawa — bez prześwietlenia
    });
  }
  // poświata naświetlaczy: chmura punktów (1 wywołanie), barwa HDR > 1 — łapie ją bloom; w dzień tylko przy zmierzchu
  let poswiata: THREE.Points | undefined, wiazkiM: THREE.InstancedMesh | undefined;
  if (swieca) {
    const poz = new Float32Array(glowice.length * 3); glowice.forEach((p, i) => p.toArray(poz, i * 3));
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(poz, 3));
    const mat = new THREE.PointsMaterial({ map: teksturaKrazka(0.12), color: new THREE.Color(1, 0.96, 0.85).multiplyScalar(o.noc ? 2.6 : 1.6), size: o.noc ? 16 : 11, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    poswiata = new THREE.Points(geo, mat); poswiata.name = "poswiataJupiterow"; poswiata.frustumCulled = false; poswiata.renderOrder = 4; scena.add(poswiata);
    // w czystym powietrzu snopu z boku nie widać, rozprasza go dopiero mgła i opad (en.wikipedia.org/wiki/Tyndall_effect); siła — MODEL
    if (!o.lekka && wilgoc > 0.5) { wiazkiM = wiazki(glowice, (o.noc ? 0.022 : 0.014) * wilgoc); scena.add(wiazkiM); }
  }
  // ——— mgła warstwowa ———
  // mgła tylko z pogody (studio pogody: mgła, deszcz) — nigdy z samej temperatury nocą (Gra B N4, listopad: bez mgły)
  const mgla = !o.lekka && (o.pogoda === "mgla" || o.pogoda === "deszcz")
    ? mglaWarstwy(scena, o.pogoda === "mgla" ? 0.32 : o.pogoda === "deszcz" ? 0.12 : 0.1, (scena.fog as THREE.Fog | null)?.color ?? new THREE.Color(0xb9c2c8)) : undefined;

  // ——— kaskada cieni ———
  const cien4k = (b: number) => mapaCieni(parametryAktywne(), b, cechyUrzadzenia().maxTekstura); // 2.1.18: 4K — mapa cieni ×2 (do 4096)
  let polAkt = 0, mapa = cien4k(Math.min(o.cienMaks ?? 2048, o.lekka ? 1024 : 2048)), klatka = 0;
  const _c = new THREE.Vector3(), _kier = new THREE.Vector3();
  const ustawMape = (n: number) => { if (s.shadow.mapSize.x === n) return; s.shadow.mapSize.set(n, n); s.shadow.map?.dispose(); s.shadow.map = null as unknown as THREE.WebGLRenderTarget; };
  ustawMape(mapa);
  const ustawJakosc = (j: number) => {
    mapa = cien4k(Math.min(o.cienMaks ?? 2048, o.lekka ? 1024 : j >= 2 ? 2048 : 1024)); ustawMape(mapa);
    if (wiazkiM) wiazkiM.visible = j >= 2;
    if (mgla) mgla.grupa.visible = j >= 1;
  };
  const aktualizuj = (cel: THREE.Vector3, polSzer: number, czas: number, jakosc: number, kamera: THREE.Camera) => {
    klatka++;
    mgla?.aktualizuj(czas);
    if (poswiata) { // poświata słabnie, gdy kamera patrzy pod światło z bliska (żeby nie zalewała kadru)
      const m = poswiata.material as THREE.PointsMaterial; kamera.getWorldDirection(_kier); m.opacity = 0.75 + 0.25 * Math.max(0, _kier.y + 0.3);
    }
    // półszerokość z histerezą (zmiana projekcji tylko przy wyraźnej różnicy — bez „pływania” cienia)
    if (Math.abs(polSzer - polAkt) > polAkt * 0.25) { polAkt = polSzer; const c = s.shadow.camera as THREE.OrthographicCamera; c.left = -polAkt; c.right = polAkt; c.top = polAkt; c.bottom = -polAkt; c.updateProjectionMatrix(); }
    // środek przyciągnięty do siatki teksli w płaszczyźnie boiska — cienie nie migoczą przy panoramie
    const tx = (2 * polAkt) / mapa * 2; _c.set(Math.round(cel.x / tx) * tx, 0, Math.round(cel.z / tx) * tx);
    _kier.copy(s.position).sub(s.target.position).normalize();
    s.target.position.copy(_c); s.position.copy(_c).addScaledVector(_kier, 200);
    s.target.updateMatrixWorld();
    // przy niższej jakości mapa cieni co drugą klatkę (postacie i tak mają cienie kontaktowe co klatkę)
    s.shadow.autoUpdate = jakosc >= 2 || klatka % 2 === 0;
  };
  return { slonce, pora, temp, pochmurno, wilgoc, maszty, aktualizuj, ustawJakosc };
}
