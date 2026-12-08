// Stroje 3D (studio graficzne): komplet meczowy jako zdjęcie produktowe „na niewidzialnym manekinie” — koszulka, spodenki,
// getry i korki z siatki piłkarza z Blendera (ta sama co w meczu 3D i scenach), w pozie spoczynkowej, bez ciała (widać wnętrze
// kołnierza i rękawów). Materiał PBR z tkaninami (dzianina, splot, fałdy, szwy — zasoby/tkaniny.ts), projekt graficzny
// z wzorStroju.ts rzutowany na tkaninę (wzór, herb, producent, sponsorzy w wersji jednokolorowej, naszywka ligi, nazwisko
// i numer) — nadruk ma światło, fałdy i splot materiału. Z kolorem skóry (zdjęcie drużyny) widać ręce i nogi postaci.
// Jeden współdzielony WebGLRenderer (offscreen), kolejka renderów, pamięć RAM + IndexedDB — lista wielu strojów nie
// renderuje się co klatkę, tylko raz na komplet. Bez WebGL — stroj3d() zwraca null i UI zostaje przy StrojSvg.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PILKARZ_GLB } from "./modelPilkarza";
import { nalozTkanine } from "./zasoby/tkaniny";
import { malujProjekt, malujRekawy, projektZOpcji, RZUT, wlaczRekawy, type ProjektStroju } from "./wzorStroju";
export { kolnierzStroju, projektZOpcji } from "./wzorStroju";
import { kluczSponsorow } from "../sponsorzyStroju";

const WERSJA = 5; // 5: render w pikselach urządzenia (OpcjeStroju3D.piksele), SVG rasteryzowane w docelowym rozmiarze; 2: bramkarz z rękami wzdłuż tułowia; 3: rękawy z osobnej tekstury (naszywki, sponsor, opaska); 4: nowe wzory (prążki, gradient, ton w ton), mankiety, tekstury 768/512
import type { OpcjeStroju3D } from "./wzorStroju";
export type { OpcjeStroju3D } from "./wzorStroju";

export function kluczStroju(o: OpcjeStroju3D): string {
  return [`s${WERSJA}`, o.baza, o.dodatek, o.wzor, o.spodenki ?? "", o.getry ?? "", o.bramkarz ? (o.rozlozoneRece ? 2 : 1) : 0, o.tylkoKoszulka ? 1 : 0, o.tyl ? 1 : 0, o.widok ?? "", o.numer ?? "", o.nazwisko ?? "",
    (o.herb ?? "").slice(-48) + ":" + (o.herb ?? "").length, (o.naszywka ? `${o.naszywka.id ?? o.naszywka.uri.slice(-32)}:${o.naszywka.uri.length}` : ""), kluczSponsorow(o.sponsorzy), o.skora ?? "", kluczNaszywek(o.naszywki), o.edycja ? JSON.stringify(o.edycja) : "", o.opaski ? JSON.stringify(o.opaski) : "", o.kolnierz ?? "", o.wyglad ? JSON.stringify(o.wyglad) : "", o.teksturaR || o.rekawyR ? `t${o.teksturaR ?? ""}r${o.rekawyR ?? ""}` : "", `w${szerRenderu(o)}`].join("|");
}
/** Szerokość renderu: docelowe piksele urządzenia (szerokość CSS × DPR) zaokrąglone w górę do progu — obraz nigdy nie jest
 *  powiększany przez przeglądarkę (dawniej stałe 320 px: miniatura 320 pt na iPhonie DPR 3 = 3× rozmycie). */
const PROGI_RENDERU = [320, 480, 640, 800, 1024] as const;
export function szerRenderu(o: Pick<OpcjeStroju3D, "piksele">): number {
  const p = Math.max(1, o.piksele ?? SZ_MIN); return PROGI_RENDERU.find((x) => x >= p) ?? PROGI_RENDERU[PROGI_RENDERU.length - 1];
}

/** Klucz układu naszywek (zmiana rozgrywek/sponsora ligi = nowy obraz). */
function kluczNaszywek(n: OpcjeStroju3D["naszywki"]): string {
  if (!n) return "";
  // id naszywki z generatora (końcówka URI bywa wspólna dla różnych naszywek — np. ten sam zamykający fragment SVG — i tekstura
  // stroju z pamięci podręcznej trafiała do innego meczu); bez id (stare dane, naszywki spoza generatora) — długość i końcówka URI
  const k = (x?: { uri: string; tlo?: string; id?: string; obwodka?: string }) => (x ? `${x.id ?? x.uri.slice(-24)}:${x.uri.length}:${x.tlo ?? ""}:${x.obwodka ?? ""}` : "");
  return [n.prawy.map(k).join(","), n.lewy.map(k).join(","), k(n.sliniak), k(n.plecy), n.nadHerbem.map(k).join(",")].join("/");
}

// ————————————————————————————— model —————————————————————————————
interface Czesc { nazwa: string; geo: THREE.BufferGeometry; macierz: THREE.Matrix4; skora?: { szkielet: THREE.Skeleton; bind: THREE.Matrix4 } }
interface Model { czesci: Czesc[]; korzen: THREE.Object3D; kosci: Record<string, THREE.Bone> }
let czesci: Promise<Model | null> | null = null;
function ladujCzesci(): Promise<Model | null> {
  czesci ??= new Promise((done) => {
    try {
      const bin = atob(PILKARZ_GLB); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(buf.buffer, "", (g) => {
        const lista: Czesc[] = []; const kosci: Record<string, THREE.Bone> = {}; g.scene.updateMatrixWorld(true);
        g.scene.traverse((x) => {
          if ((x as THREE.Bone).isBone) kosci[x.name] = x as THREE.Bone;
          const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; const mats = Array.isArray(m.material) ? m.material : [m.material];
          lista.push({ nazwa: mats[0]?.name ?? "", geo: m.geometry, macierz: m.matrixWorld.clone(), skora: m.isSkinnedMesh ? { szkielet: m.skeleton, bind: m.bindMatrix.clone() } : undefined });
        });
        done({ czesci: lista, korzen: g.scene, kosci });
      }, () => done(null));
    } catch { done(null); }
  });
  return czesci;
}

/** Ręce wzdłuż tułowia (zamiast pozy A siatki): ramię obrócone w płaszczyźnie czołowej tak, by odchylało się od pionu o
 *  `odch` rad; przedramię lekko ugięte. Zwraca funkcję przywracającą pozę (szkielet jest wspólny). Bez kości — nic. */
function rekaWzdluzTulowia(m: Model, odch = 0.16): () => void {
  const zapis: [THREE.Bone, THREE.Quaternion][] = [];
  m.korzen.updateMatrixWorld(true);
  const wp = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
  const obrocSwiat = (b: THREE.Bone, os: THREE.Vector3, kat: number) => {
    zapis.push([b, b.quaternion.clone()]);
    const qp = new THREE.Quaternion(); b.parent?.getWorldQuaternion(qp);
    const qd = new THREE.Quaternion().setFromAxisAngle(os, kat);
    b.quaternion.copy(qp.clone().invert().multiply(qd).multiply(qp).multiply(b.quaternion));
    b.updateMatrixWorld(true);
  };
  for (const st of ["l", "r"]) {
    const ram = m.kosci["upperarm_" + st], przed = m.kosci["lowerarm_" + st];
    if (!ram || !przed) continue;
    const a = wp(ram), b = wp(przed); const d = b.clone().sub(a);
    const kat = Math.atan2(Math.abs(d.x), -d.y); // odchylenie ramienia od pionu (poza A ≈ 45–60°)
    if (kat > odch) obrocSwiat(ram, new THREE.Vector3(0, 0, 1), -(kat - odch) * Math.sign(d.x));
    // przedramię: dociągnięte do osi ramienia i lekko do przodu (naturalny zwis)
    const dl = m.kosci["hand_" + st];
    if (dl) { const p2 = wp(przed), h = wp(dl); const d2 = h.clone().sub(p2); const k2 = Math.atan2(Math.abs(d2.x), -d2.y); if (k2 > odch * 0.6) obrocSwiat(przed, new THREE.Vector3(0, 0, 1), -(k2 - odch * 0.6) * Math.sign(d2.x)); }
  }
  m.korzen.updateMatrixWorld(true);
  return () => { for (const [b, q] of zapis.reverse()) b.quaternion.copy(q); m.korzen.updateMatrixWorld(true); };
}

// ————————————————————————————— materiał tkaniny z projektem —————————————————————————————
const KOLNIERZ_GLSL = /* glsl */ `
// gładki dekolt (z przodu niżej, z tyłu wyżej); V — wcięcie z przodu; ściągacz w kolorze dodatku; powyżej — brak materiału
float kolnierzD(vec3 p, float typ){
  float kat = atan(p.x, p.z - 0.005);
  float yd = 1.566 + 0.042 * (1.0 - cos(kat)) * 0.5 - 0.012 * exp(-kat * kat * 9.0);
  if (typ > 0.5 && typ < 1.5) yd -= 0.05 * exp(-kat * kat * 14.0);
  if (typ > 1.5) yd += 0.008;
  return p.y - yd;
}`;

function materialProjektu(rodzaj: "koszulka" | "spodenki", tex: THREE.Texture, p: ProjektStroju): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const R = rodzaj === "koszulka" ? RZUT.koszulka : RZUT.spodenki;
  const uni = {
    uWzorTex: { value: tex }, uRzut: { value: new THREE.Vector3(R.x0, R.y1, R.s) }, uWiersz: { value: rodzaj === "koszulka" ? 0 : 1 },
    uDod: { value: new THREE.Color(p.edycja?.kolorKolnierza ?? p.wyglad?.kolorKolnierza ?? p.dodatek) }, uKol: { value: p.kolnierz === "V" ? 1 : p.kolnierz === "polo" ? 2 : 0 }, uKosz: { value: rodzaj === "koszulka" ? 1 : 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSP; varying vec3 vSN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSP = position; vSN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vSP; varying vec3 vSN; uniform sampler2D uWzorTex; uniform vec3 uRzut; uniform float uWiersz; uniform vec3 uDod; uniform float uKol; uniform float uKosz;
${KOLNIERZ_GLSL}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
float kD = uKosz > 0.5 && abs(vSP.x) < 0.17 && vSP.y > 1.44 ? kolnierzD(vSP, uKol) : -1.0;
if (kD > 0.0) discard;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  vec3 nS = normalize(vSN);
  float przod = smoothstep(-0.3, 0.3, nS.z * 1.4 + (vSP.z - 0.02) * 3.0);
  vec2 uP = vec2((vSP.x - uRzut.x) / uRzut.z, (uRzut.y - vSP.y) / uRzut.z);
  vec2 uT = vec2((-vSP.x - uRzut.x) / uRzut.z, uP.y);
  uP = clamp(uP, 0.002, 0.998); uT = clamp(uT, 0.002, 0.998);
  vec3 cP = texture2D(uWzorTex, vec2(uP.x * 0.5, 1.0 - (uWiersz + uP.y) * 0.5)).rgb;
  vec3 cT = texture2D(uWzorTex, vec2(0.5 + uT.x * 0.5, 1.0 - (uWiersz + uT.y) * 0.5)).rgb;
  diffuseColor.rgb = mix(cT, cP, przod);
  if (kD > -0.02) { float sc = smoothstep(-0.021, -0.017, kD); diffuseColor.rgb = mix(diffuseColor.rgb, uDod * 0.92, sc); }
  if (!gl_FrontFacing) diffuseColor.rgb *= 0.38; // wnętrze (lewa strona dzianiny w cieniu)
}`);
  };
  m.customProgramCacheKey = () => "stroj3d-" + rodzaj;
  nalozTkanine(m, rodzaj, { faldy: 1 });
  return m;
}

function materialGetrow(kolor: string, trim: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const uT = { value: new THREE.Color(trim) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTrim = uT;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYG = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYG; uniform vec3 uTrim;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nif (vYG > 0.472 || (vYG > 0.43 && vYG < 0.445)) diffuseColor.rgb = uTrim;\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.35;");
  };
  m.customProgramCacheKey = () => "stroj3d-getry";
  nalozTkanine(m, "getry", { faldy: 0.6 });
  return m;
}

// ————————————————————————————— silnik —————————————————————————————
const SZ = 320, SZ_MIN = SZ;
interface Silnik { renderer: THREE.WebGLRenderer; scena: THREE.Scene; kamera: THREE.PerspectiveCamera; grupa: THREE.Group; plotno: HTMLCanvasElement; tex: THREE.CanvasTexture; plotnoR: HTMLCanvasElement; texR: THREE.CanvasTexture }
let silnik: Silnik | null = null, brak = false;
// Próba WebGL2 raz na sesję (każda próba to nowy kontekst, a na iOS limit kontekstów jest mały — portrety i mecz 3D tracą swój).
// Nieudana budowa renderera nie wyłącza strojów 3D od razu: ponawiamy z rosnącą przerwą, seria porażek wyłącza je do restartu.
let sonda: boolean | null = null, bledyBudowy = 0, budowaPo = 0;
const BLEDY_MAX = 6;
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function webglDostepny(): boolean {
  if (brak) return false;
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (silnik) return true;
  if (sonda != null) return sonda;
  try { const c = document.createElement("canvas"); const g = c.getContext("webgl2"); sonda = !!g; (g?.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.(); } catch { sonda = false; }
  if (!sonda) brak = true;
  return sonda;
}

function zbuduj(): Silnik | null {
  if (silnik) return silnik; if (!webglDostepny() || teraz() < budowaPo) return null;
  try {
    const canvas = document.createElement("canvas"); canvas.width = SZ; canvas.height = SZ * 1.5;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: "low-power" });
    renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); zwolnij(); });
    const scena = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer); scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scena.environmentIntensity = 0.45; pm.dispose();
    // światło studyjne: miękki klucz z lewej-góry, wypełnienie z prawej, kontra od tyłu (obrys materiału)
    const sw = (x: number, y: number, z: number, c: number, i: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scena.add(l); };
    sw(-1.2, 2.2, 2.0, 0xfff4e6, 2.1); sw(1.6, 1.0, 1.4, 0xdfe8ff, 0.7); sw(0.3, 1.8, -2.2, 0xffffff, 1.3); scena.add(new THREE.HemisphereLight(0xdfe7f2, 0x30343c, 0.55));
    const kamera = new THREE.PerspectiveCamera(16, 1, 0.5, 20);
    const grupa = new THREE.Group(); scena.add(grupa);
    const plotno = document.createElement("canvas");
    const tex = new THREE.CanvasTexture(plotno); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true;
    const plotnoR = document.createElement("canvas"); // rękawy: osobna tekstura (rozwinięcie wokół ramienia) — ostre naszywki, napisy, opaska
    const texR = new THREE.CanvasTexture(plotnoR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = 8; texR.generateMipmaps = true;
    silnik = { renderer, scena, kamera, grupa, plotno, tex, plotnoR, texR }; bledyBudowy = 0;
    return silnik;
  } catch { bledyBudowy++; budowaPo = teraz() + Math.min(60000, 1500 * 2 ** bledyBudowy); if (bledyBudowy >= BLEDY_MAX) brak = true; return null; }
}
function zwolnij() {
  const s = silnik; silnik = null; if (!s) return;
  try { s.grupa.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; m?.dispose(); }); s.tex.dispose(); s.texR.dispose(); s.renderer.dispose(); s.renderer.forceContextLoss(); } catch { /* nic */ }
}

/** Tkaniny (mapy normalnych i ORM) dekodują się asynchronicznie — pierwszy render czeka na nie (najwyżej 3 s). */
function gotoweTekstury(ms: THREE.MeshStandardMaterial[]): Promise<void> {
  const t = ms.flatMap((m) => [m.normalMap, m.roughnessMap]).filter(Boolean) as THREE.Texture[];
  const t0 = Date.now();
  return new Promise((ok) => { const k = () => { if (t.every((x) => (x.image as HTMLImageElement | undefined)?.width) || Date.now() - t0 > 3000) ok(); else setTimeout(k, 30); }; k(); });
}
const ODCIEN_SKORY = (h: string) => new THREE.Color(h);

/** Renderuje komplet (dataURL WebP/PNG z przezroczystym tłem). */
async function renderuj(o: OpcjeStroju3D): Promise<string | null> {
  const s = zbuduj(); if (!s) return null;
  const model = await ladujCzesci(); if (!model) return null; const lista = model.czesci;
  const p = projektZOpcji(o);
  // miniatury (SZ px szerokości): tekstura 2×768 i rękawy 2×512 wystarczą na ostry herb i numery, a zużywają ~2× mniej pamięci
  // GPU niż 2×1024 (iPhone: limit pamięci kart graficznych i kontekstów WebGL)
  // duże rendery (≥640 px: okno stroju, zbliżenia na telefonie DPR 3) — atlas 2048 i rękawy 2×768
  const W0 = szerRenderu(o), duzy = W0 >= 640;
  await malujProjekt(p, o.teksturaR ?? (duzy ? 1024 : 768), s.plotno, { rekawy: "osobno" }); s.tex.needsUpdate = true;
  await malujRekawy(p, o.rekawyR ?? (duzy ? 768 : 512), s.plotnoR); s.texR.needsUpdate = true;
  // scena: nowe materiały dla tego kompletu (stare zwalniane)
  for (const ch of [...s.grupa.children]) { s.grupa.remove(ch); const m = (ch as THREE.Mesh).material as THREE.Material | undefined; m?.dispose?.(); }
  const kosz = materialProjektu("koszulka", s.tex, p), spod = materialProjektu("spodenki", s.tex, p);
  wlaczRekawy(kosz, s.texR, { value: 1 }, { poz: "vSP", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
  const trimG = p.getry.toLowerCase() === p.dodatek.toLowerCase() ? p.baza : p.dodatek;
  const getry = materialGetrow(p.getry, trimG);
  const skora = o.skora ? new THREE.MeshStandardMaterial({ color: ODCIEN_SKORY(o.skora), roughness: 0.6 }) : null;
  if (skora) skora.onBeforeCompile = (sh) => { // skóra tylko poniżej dekoltu (głowę dokłada portret)
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYS = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYS;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vYS > 1.56) discard;");
  };
  const buty = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.32, metalness: 0.05 });
  await gotoweTekstury([kosz, spod, getry]);
  const tylko = !!o.tylkoKoszulka;
  const rece = !!p.bramkarz && !o.rozlozoneRece;
  const przywroc = rece ? rekaWzdluzTulowia(model) : () => undefined;
  const podniesienie = tylko || o.skora ? 0 : 0.2; // getry i korki bliżej spodenek (kompozycja zdjęcia produktowego)
  for (const c of lista) {
    let mat: THREE.Material | null = null, dy = 0;
    switch (c.nazwa) {
      case "Koszulka": mat = kosz; break;
      case "Przedramie": mat = p.bramkarz ? kosz : skora; break; // bramkarz: długi rękaw
      case "Spodenki": mat = tylko ? null : spod; break;
      case "Getry": mat = tylko ? null : getry; dy = podniesienie; break;
      case "Skarpety": mat = tylko ? null : getry; dy = podniesienie; break;
      case "Buty": mat = tylko ? null : buty; dy = podniesienie; break;
      case "Dlonie": mat = p.bramkarz ? new THREE.MeshStandardMaterial({ color: p.dodatek, roughness: 0.7 }) : skora; break;
      case "Skora": mat = skora && !tylko ? skora : null; break;
      default: mat = null;
    }
    if (!mat) continue;
    // bramkarz (długie rękawy): siatka skórowana — ręce opuszczone wzdłuż tułowia (poza A wyglądała jak rozłożone ręce);
    // projekt i kołnierz liczone z pozycji spoczynkowej wierzchołka (position) — nadruk jedzie razem z rękawem
    const zeSkora = rece && !!c.skora;
    const mesh = zeSkora ? new THREE.SkinnedMesh(c.geo, mat) : new THREE.Mesh(c.geo, mat);
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(c.macierz); if (dy) mesh.matrix.premultiply(new THREE.Matrix4().makeTranslation(0, dy, 0));
    if (zeSkora) (mesh as THREE.SkinnedMesh).bind(c.skora!.szkielet, c.skora!.bind);
    mesh.frustumCulled = false; s.grupa.add(mesh);
  }
  // kadr: lekko z boku (bryła), przód albo plecy
  const W = W0, H = tylko ? Math.round(W0 * 0.8) : Math.round(W0 * 1.5);
  s.renderer.setSize(W, H, false); s.kamera.aspect = W / H;
  // postać (zdjęcie drużyny): kadr jak StrojSvg — górna krawędź barków przy 3% wysokości, szerokość ~ rękawy; komplet: od korków po kołnierz
  const wys = tylko ? (p.bramkarz && !rece ? 0.95 : 0.76) : o.skora ? 1.2 : 1.5, yC = tylko ? 1.66 - wys * 0.47 : o.skora ? 1.665 - wys * 0.47 : 0.925;
  const odl = (wys / 2) / Math.tan((s.kamera.fov / 2) * Math.PI / 180) * (o.skora ? 1 : 1.04);
  const kat = (o.tyl ? Math.PI : 0) + (o.tyl ? -0.2 : o.skora ? 0.12 : 0.2), dyK = o.skora ? 0.02 : 0.12;
  if (o.widok) { // zbliżenie rękawa (podgląd naszywek, sponsora, opaski): kamera od zewnątrz-przodu, cel na środku rękawa
    const sx = o.widok === "lewy" ? 1 : -1, cel = rece ? new THREE.Vector3(sx * 0.24, 1.36, 0.03) : new THREE.Vector3(sx * 0.31, 1.43, 0.02);
    const kier = new THREE.Vector3(sx * 0.8, 0.25, 0.75).normalize();
    s.kamera.position.copy(cel).addScaledVector(kier, 1.3); s.kamera.lookAt(cel); s.kamera.updateProjectionMatrix();
  } else { s.kamera.position.set(Math.sin(kat) * odl, yC + dyK, Math.cos(kat) * odl); s.kamera.lookAt(0, yC, 0); s.kamera.updateProjectionMatrix(); }
  s.renderer.setClearColor(0x000000, 0); s.renderer.clear();
  s.grupa.updateMatrixWorld(true);
  s.renderer.render(s.scena, s.kamera);
  przywroc();
  try { const c = s.renderer.domElement; const w = c.toDataURL("image/webp", 0.9); return w.startsWith("data:image/webp") ? w : c.toDataURL("image/png"); } catch { return null; }
}

// ————————————————————————————— kolejka i pamięć —————————————————————————————
const PAMIEC_MAX = 160, IDB_MAX = 600;
const pamiec = new Map<string, string>();
const oczekujace = new Map<string, Promise<string | null>>();
let lancuch: Promise<unknown> = Promise.resolve();
function zapamietaj(k: string, v: string) { if (pamiec.has(k)) pamiec.delete(k); pamiec.set(k, v); if (pamiec.size > PAMIEC_MAX) pamiec.delete(pamiec.keys().next().value as string); }
let baza: Promise<IDBDatabase | null> | null = null;
function idb(): Promise<IDBDatabase | null> {
  baza ??= new Promise((ok) => {
    try {
      if (typeof indexedDB === "undefined") return ok(null);
      const r = indexedDB.open("dziewiatka-stroje3d", 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore("s"); s.createIndex("t", "t"); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return baza;
}
function idbCzytaj(k: string): Promise<string | null> {
  return idb().then((db) => new Promise((ok) => { if (!db) return ok(null); try { const r = db.transaction("s", "readonly").objectStore("s").get(k); r.onsuccess = () => ok((r.result as { d?: string } | undefined)?.d ?? null); r.onerror = () => ok(null); } catch { ok(null); } }));
}
let zapisy = 0;
function idbZapisz(k: string, d: string) {
  void idb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction("s", "readwrite"); const s = tx.objectStore("s"); s.put({ d, t: Date.now() }, k);
      if (++zapisy % 40 === 0) { const c = s.count(); c.onsuccess = () => { let n = c.result - IDB_MAX; if (n <= 0) return; n += 60; const kur = s.index("t").openCursor(); kur.onsuccess = () => { const cur = kur.result; if (!cur || n-- <= 0) return; cur.delete(); cur.continue(); }; }; }
    } catch { /* pełna pamięć */ }
  });
}

/** Obraz kompletu z pamięci RAM (synchronicznie). */
export function stroj3dZPamieci(o: OpcjeStroju3D): string | null { return pamiec.get(kluczStroju(o)) ?? null; }
/** Obraz kompletu 3D (dataURL z przezroczystym tłem) albo null (brak WebGL / błąd). Rendery idą po kolei, jeden na klatkę. */
export function stroj3d(o: OpcjeStroju3D): Promise<string | null> {
  const k = kluczStroju(o);
  const m = pamiec.get(k); if (m) return Promise.resolve(m);
  const w = oczekujace.get(k); if (w) return w;
  if (!webglDostepny()) return Promise.resolve(null);
  const pr = idbCzytaj(k).then((z) => {
    if (z) { zapamietaj(k, z); return z; }
    const zad = lancuch.then(() => new Promise<void>((r) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => r()) : setTimeout(r, 16))))
      .then(() => renderuj(o)).catch(() => null)
      .then((u) => { if (u) { zapamietaj(k, u); idbZapisz(k, u); } return u; });
    lancuch = zad; return zad;
  }).finally(() => oczekujace.delete(k));
  oczekujace.set(k, pr);
  return pr;
}
/** Do testów: render bez pamięci. */
export function stroj3dTeraz(o: OpcjeStroju3D): Promise<string | null> { return renderuj(o); }
