// Stroje 3D (studio graficzne): komplet meczowy jako zdjęcie produktowe „na niewidzialnym manekinie” — koszulka, spodenki,
// getry i korki z siatki piłkarza z Blendera (ta sama co w meczu 3D i scenach), w pozie spoczynkowej, bez ciała (widać wnętrze
// kołnierza i rękawów). Materiał PBR z tkaninami (dzianina, splot, fałdy, szwy — zasoby/tkaniny.ts), projekt graficzny
// z wzorStroju.ts rzutowany na tkaninę (wzór, herb, producent, sponsorzy w wersji jednokolorowej, naszywka ligi, nazwisko
// i numer) — nadruk ma światło, fałdy i splot materiału. Z kolorem skóry (zdjęcie drużyny) widać ręce i nogi postaci.
// Jeden współdzielony WebGLRenderer (offscreen), kolejka renderów, pamięć RAM + IndexedDB — lista wielu strojów nie
// renderuje się co klatkę, tylko raz na komplet. Bez WebGL — stroj3d() zwraca null i UI zostaje przy StrojSvg.
import * as THREE from "three";
import { zrodlo4k } from "../jakosc4k/tekstury3d"; import { profilAktywny } from "../jakosc4k/profil"; // 2.1.18: fundament 4K — atlas stroju wg profilu (4K 2048–4096)
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PILKARZ_GLB } from "./modelPilkarza";
import { przebudujButy } from "./korki3d";
import { dopasujKrojStroju, wydluzNogawki } from "./krojStroju";
import { przygotujKoszulke, przygotujKoszulkeKroki } from "./koszulkaHD";
import { poKolei } from "../mecz2/silnik/obraz/szybkieWczytanie";
void przygotujKoszulke;
import { KOLNIERZ3D_GLSL, UNIFORMY_KOLNIERZA_GLSL, parametryKolnierza3d } from "./kolnierz3d";
import { nalozTkanine } from "./zasoby/tkaniny";
import { kolorRekawaProjektu, malujProjekt, malujRekawy, projektZOpcji, RZUT, wlaczRekawy, urzadzenieMobilne, type ProjektStroju } from "./wzorStroju";
import { kolorKontrastowy } from "../../engine/generatorUbioru/rekawiczki";
export { kolnierzStroju, projektZOpcji } from "./wzorStroju";
import { kluczSponsorow } from "../sponsorzyStroju";
// obrazy 3D (src/ui/obraz3d): wspólny krótko żyjący renderer offscreen, kolejka w bezczynności, pamięć obrazów (Blob)
import { nowyTakt, obrazy3dMozliwe, otoczenieObrazow, poZwolnieniu, zRendererem } from "../obraz3d/renderer";
import { kopiaKlatki, PamiecObrazow, plotnoDoBloba } from "../obraz3d/pamiec";
import { Czekajacy, KolejkaBezczynnosci, haszKlucza } from "../obraz3d/kolejka";
import { odciskProjektu } from "../obraz3d/odcisk";

const WERSJA = 11; // 11: dłuższa nogawka, getry pod nią, nie obok (2.3.0); 10: rękawice bramkarza zawsze w kolorze innym niż rękaw (łatka 1.4); 9: 9: kołnierze z generatora kołnierzy (#1155: 12 krojów, pasy, lamówka, taśma na karku); 8: układ przodu z ukladPiersi (śliniak nad linią herbu, sponsor ≤ limit rozgrywek, numer z przodu kadr), sponsor rękawa ≤ 8 cm; 7: kołnierz przy szyi (kolnierz3d.ts: wąski ściągacz, V/polo/guzik/stójka); 6: korki (korki3d — cholewka bez palców, podeszwa z kołkami), getry bramkarza podniesione jak u pola; 5: render w pikselach urządzenia (OpcjeStroju3D.piksele), SVG rasteryzowane w docelowym rozmiarze; 2: bramkarz z rękami wzdłuż tułowia; 3: rękawy z osobnej tekstury (naszywki, sponsor, opaska); 4: nowe wzory (prążki, gradient, ton w ton), mankiety, tekstury 768/512
import type { OpcjeStroju3D } from "./wzorStroju";
import { webgl2Dostepny } from "../sondaWebgl";
export type { OpcjeStroju3D } from "./wzorStroju";

export function kluczStroju(o: OpcjeStroju3D): string {
  return [`s${WERSJA}`, o.baza, o.dodatek, o.wzor, o.spodenki ?? "", o.getry ?? "", o.bramkarz ? (o.rozlozoneRece ? 2 : 1) : 0, o.tylkoKoszulka ? 1 : 0, o.tyl ? 1 : 0, o.widok ?? "", o.numer ?? "", o.nazwisko ?? "", o.krojNapisu ?? "",
    (o.herb ?? "").slice(-48) + ":" + (o.herb ?? "").length, (o.naszywka ? `${o.naszywka.id ?? o.naszywka.uri.slice(-32)}:${o.naszywka.uri.length}` : ""), kluczSponsorow(o.sponsorzy), o.skora ?? "", kluczNaszywek(o.naszywki), o.edycja ? JSON.stringify(o.edycja) : "", o.opaski ? JSON.stringify(o.opaski) : "", o.kolnierz ?? "", o.wyglad ? JSON.stringify(o.wyglad) : "", o.teksturaR || o.rekawyR ? `t${o.teksturaR ?? ""}r${o.rekawyR ?? ""}` : "", `w${szerRenderu(o)}${profilAktywny().profil === "ultra" ? "u" : ""}`].join("|"); // 2.1.18: obraz 4K (atlas ×2) osobno w pamięci obrazów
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
let czesci: Promise<Model | null> | null = null, naChwile = 0;
((globalThis as { __naCzasMeczu?: Set<() => void> }).__naCzasMeczu ??= new Set()).add(() => { czesci = null; });
function ladujCzesci(): Promise<Model | null> {
  if ((globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa) { clearTimeout(naChwile); naChwile = setTimeout(() => { czesci = null; }, 8000) as unknown as number; }
  czesci ??= new Promise((done) => {
    try {
      const bin = atob(PILKARZ_GLB); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(buf.buffer, "", (g) => { void (async () => { try { // 2.1.23: kroki w osobnych zadaniach — ekran (Album kart) nie stoi na czas przygotowania modelu
        try { przebudujButy(g.scene); } catch { /* dawne buty */ } // korki3d: cholewka bez palców, podeszwa z kołkami (jak w meczu)
        await nowyTakt(); dopasujKrojStroju(g.scene); wydluzNogawki(g.scene); await nowyTakt(); await poKolei(() => przygotujKoszulkeKroki(g.scene)); await nowyTakt(); // 2.1.11: ten sam krój spodenek co w meczu i scenach (krojStroju); 2.1.18: barki koszulki wygładzone
        const lista: Czesc[] = []; const kosci: Record<string, THREE.Bone> = {}; g.scene.updateMatrixWorld(true);
        g.scene.traverse((x) => {
          if ((x as THREE.Bone).isBone) kosci[x.name] = x as THREE.Bone;
          const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; const mats = Array.isArray(m.material) ? m.material : [m.material];
          if (m.userData.rodzajKorkow && m.userData.rodzajKorkow !== "FG") return; // miniatura: korki lane
          lista.push({ nazwa: m.userData.rodzajKorkow ? "Korki" : mats[0]?.name ?? "", geo: m.geometry, macierz: m.matrixWorld.clone(), skora: m.isSkinnedMesh ? { szkielet: m.skeleton, bind: m.bindMatrix.clone() } : undefined });
        });
        // 2.3.0 (pamięć telefonu): manekin nie ma osoby — kształty (morfy) mają tu zawsze wagę 0, a zajmowały 80 MB pamięci JS i ok. 100 MB karty na miniaturze stroju
        for (const c of lista) { c.geo.morphAttributes = {}; const u = c.geo.userData as Record<string, unknown>; for (const k of Object.keys(u)) if ((u[k] as THREE.BufferGeometry | null)?.isBufferGeometry) (u[k] as THREE.BufferGeometry).morphAttributes = {}; }
        g.scene.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.morphAttributes = {}; m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; } }); (g as { parser?: unknown }).parser = undefined;
        done({ czesci: lista, korzen: g.scene, kosci });
      } catch { done(null); } })(); }, () => done(null));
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
// kołnierz: wspólny GLSL z modelem meczowym — kolnierz3d.ts (KOLNIERZ3D_GLSL)

/** Uniformy kołnierza z projektu (kod generatora kołnierzy albo dawny krój + kolor ściągacza) — kolnierz3d.ts. */
function uniformyKolnierza(p: ProjektStroju) {
  const nad = p.edycja?.kolorKolnierza ?? p.wyglad?.kolorKolnierza;
  const k = parametryKolnierza3d(p.kolnierzKod, p.kolnierz, nad ?? p.dodatek);
  return { uKol: { value: k.typ }, uKolP: { value: new THREE.Vector4(...k.P) }, uKolQ: { value: new THREE.Vector4(...k.Q) }, uKolC: { value: new THREE.Color(nad ?? k.c1) },
    uKolC2: { value: new THREE.Color(k.c2) }, uKolC3: { value: new THREE.Color(k.c3) }, uKolC4: { value: new THREE.Color(k.c4) } };
}

function materialProjektu(rodzaj: "koszulka" | "spodenki", tex: THREE.Texture, p: ProjektStroju): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const R = rodzaj === "koszulka" ? RZUT.koszulka : RZUT.spodenki;
  const uni = {
    uWzorTex: { value: tex }, uRzut: { value: new THREE.Vector3(R.x0, R.y1, R.s) }, uWiersz: { value: rodzaj === "koszulka" ? 0 : 1 },
    uKosz: { value: rodzaj === "koszulka" ? 1 : 0 }, ...uniformyKolnierza(p),
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSP; varying vec3 vSN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSP = position; vSN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vSP; varying vec3 vSN; uniform sampler2D uWzorTex; uniform vec3 uRzut; uniform float uWiersz; uniform float uKosz;
${UNIFORMY_KOLNIERZA_GLSL}
${KOLNIERZ3D_GLSL}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
vec4 kk = uKosz > 0.5 && abs(vSP.x) < 0.2 && vSP.y > 1.47 ? kolnierz3dP(vSP, uKol, uKolP) : vec4(1.0, 0.0, 0.0, 0.0);
if (kk.x < 0.0) discard; // otwór dekoltu (kolnierz3d.ts — wąski, przy szyi)`)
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
  if (kk.y > 0.0) diffuseColor.rgb = kolorKolnierza3dP(diffuseColor.rgb, uKolC, uKolC2, uKolC3, uKolC4, vSP, kk, uKol, uKolP, uKolQ);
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
  if (brak || !obrazy3dMozliwe()) return false;
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (silnik) return true;
  if (sonda != null) return sonda;
  sonda = webgl2Dostepny(); // wspólna próba (sondaWebgl.ts)
  if (!sonda) brak = true;
  return sonda;
}

// Renderer jest pożyczany ze wspólnego (obraz3d/renderer.ts — jeden kontekst offscreen na całą grafikę z 3D, zwalniany po
// chwili bezczynności); scena, mapa otoczenia i płótna tekstur żyją tyle co ten kontekst.
poZwolnieniu(() => zwolnij());
function zbuduj(renderer: THREE.WebGLRenderer): Silnik | null {
  if (silnik && silnik.renderer === renderer) return silnik;
  if (silnik) zwolnij();
  if (!webglDostepny() || teraz() < budowaPo) return null;
  try {
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
    const scena = new THREE.Scene();
    scena.environment = otoczenieObrazow(renderer); scena.environmentIntensity = 0.45;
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
  try { s.grupa.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; m?.dispose(); }); s.tex.dispose(); s.texR.dispose(); s.scena.environment = null; } catch { /* nic */ }
  s.plotno.width = s.plotno.height = 1; s.plotnoR.width = s.plotnoR.height = 1; // pamięć płócien tekstur (do 2048² × 4 B) od razu
}

/** Tkaniny (mapy normalnych i ORM) dekodują się asynchronicznie — pierwszy render czeka na nie (najwyżej 3 s). */
function gotoweTekstury(ms: THREE.MeshStandardMaterial[]): Promise<void> {
  const t = ms.flatMap((m) => [m.normalMap, m.roughnessMap]).filter(Boolean) as THREE.Texture[];
  const t0 = Date.now();
  return new Promise((ok) => { const k = () => { if (t.every((x) => (x.image as HTMLImageElement | undefined)?.width) || Date.now() - t0 > 3000) ok(); else setTimeout(k, 30); }; k(); });
}
const ODCIEN_SKORY = (h: string) => new THREE.Color(h);

/** Getry i buty bliżej spodenek (m). 2.3.0: 20 → 9 cm — brzeg getra (0,506 + 0,09) zostaje 4 cm pod dłuższą nogawką (0,638); wcześniej wystawał obok niej. */
export const PODNIESIENIE_GETROW = 0.09;
/** Renderuje komplet (Blob WebP/PNG z przezroczystym tłem) na pożyczonym rendererze. */
async function renderuj(o: OpcjeStroju3D, renderer: THREE.WebGLRenderer): Promise<HTMLCanvasElement | null> {
  const s = zbuduj(renderer); if (!s) return null;
  const model = await ladujCzesci(); if (!model) return null; const lista = model.czesci;
  const p = projektZOpcji(o);
  // miniatury (SZ px szerokości): tekstura 2×768 i rękawy 2×512 wystarczą na ostry herb i numery, a zużywają ~2× mniej pamięci
  // GPU niż 2×1024 (iPhone: limit pamięci kart graficznych i kontekstów WebGL)
  // duże rendery (≥640 px: okno stroju, zbliżenia na telefonie DPR 3) — atlas 2048 i rękawy 2×768
  const W0 = szerRenderu(o), duzy = W0 >= 640;
  // WebGL2 (three: texStorage2D) — pamięć tekstury ma stały rozmiar: inny rozmiar płótna niż przy poprzednim renderze = zwolnić
  // teksturę (nowa alokacja), inaczej nowy obraz wpada w stary prostokąt (ucięte plecy i spodenki)
  const rozm = (c: HTMLCanvasElement) => `${c.width}x${c.height}`, r0 = rozm(s.plotno), rR0 = rozm(s.plotnoR);
  // 2.1.22 (zgłoszenie z iPhone'a Pro Max): miniatura ma najwyżej 1024×1536 px, a atlas 4096 + rękawy 4096×2048 to ~130 MB w GPU
  // i ~95 MB w płótnach na jeden obrazek — Safari zamykało kartę. Na telefonie panel 1024 px (gęstość jak w obrazie wynikowym).
  // 2.3.0: na komputerze też według obrazka — miniatura 320×480 px dostawała atlas 4096 i rękawy 4096×2048 (128 MB na karcie), a karta i tak je pomniejszała
  const mob = urzadzenieMobilne(), bok = (r: number) => Math.min(r, mob || W0 <= 640 ? 1024 : W0 <= 1024 ? 1536 : 2048), bokR = (r: number) => Math.min(r, mob ? (o.widok ? 1024 : 512) : o.widok ? 2048 : W0 <= 640 ? 768 : 1024);
  await malujProjekt(p, bok(o.teksturaR ?? zrodlo4k() / 2), s.plotno, { rekawy: "osobno" }); if (rozm(s.plotno) !== r0) s.tex.dispose(); s.tex.needsUpdate = true;
  await malujRekawy(p, bokR(o.rekawyR ?? zrodlo4k(0.5) / 2), s.plotnoR); if (rozm(s.plotnoR) !== rR0) s.texR.dispose(); s.texR.needsUpdate = true;
  // scena: nowe materiały dla tego kompletu (stare zwalniane)
  for (const ch of [...s.grupa.children]) { s.grupa.remove(ch); const m = (ch as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const mm of Array.isArray(m) ? m : [m]) mm?.dispose?.(); }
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
  const korki = [new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: 0xe4e6e9, roughness: 0.5, side: THREE.DoubleSide })]; // podeszwa, kołki
  await gotoweTekstury([kosz, spod, getry]);
  const tylko = !!o.tylkoKoszulka;
  const rece = !!p.bramkarz && !o.rozlozoneRece;
  const przywroc = rece ? rekaWzdluzTulowia(model) : () => undefined;
  const podniesienie = tylko || o.skora ? 0 : PODNIESIENIE_GETROW; // getry i korki bliżej spodenek (kompozycja zdjęcia produktowego)
  for (const c of lista) {
    let mat: THREE.Material | THREE.Material[] | null = null, dy = 0;
    switch (c.nazwa) {
      case "Koszulka": mat = kosz; break;
      case "Przedramie": mat = p.bramkarz ? kosz : skora; break; // bramkarz: długi rękaw
      case "Spodenki": mat = tylko ? null : spod; break;
      case "Getry": mat = tylko ? null : getry; dy = podniesienie; break;
      case "Skarpety": mat = tylko ? null : getry; dy = podniesienie; break;
      case "Buty": mat = tylko ? null : buty; dy = podniesienie; break;
      case "Korki": mat = tylko ? null : korki; dy = podniesienie; break;
      case "Dlonie": mat = p.bramkarz ? new THREE.MeshStandardMaterial({ color: kolorKontrastowy([p.dodatek, p.baza], [kolorRekawaProjektu(p)]), roughness: 0.7 }) : skora; break; // rękawice ≠ rękaw
      case "Skora": mat = skora && !tylko ? skora : null; break;
      default: mat = null;
    }
    if (!mat) continue;
    // bramkarz (długie rękawy): siatka skórowana — ręce opuszczone wzdłuż tułowia (poza A wyglądała jak rozłożone ręce);
    // projekt i kołnierz liczone z pozycji spoczynkowej wierzchołka (position) — nadruk jedzie razem z rękawem
    const zeSkora = rece && !!c.skora;
    const mesh = zeSkora ? new THREE.SkinnedMesh(c.geo, mat) : new THREE.Mesh(c.geo, mat);
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(c.macierz); if (dy) mesh.matrix.premultiply(new THREE.Matrix4().makeTranslation(0, dy, 0));
    if (zeSkora) { if (dy) (mesh as THREE.SkinnedMesh).bindMode = THREE.DetachedBindMode; (mesh as THREE.SkinnedMesh).bind(c.skora!.szkielet, c.skora!.bind); } // detached: podniesienie getrów i butów działa też u bramkarza (attached liczy bindMatrixInverse z matrixWorld i zjada przesunięcie — buty wypadały poza kadr)
    mesh.frustumCulled = false; s.grupa.add(mesh);
  }
  // kadr: lekko z boku (bryła), przód albo plecy
  const W = W0, H = tylko ? Math.round(W0 * 0.8) : Math.round(W0 * 1.5);
  s.renderer.setSize(W, H, false); s.kamera.aspect = W / H;
  // postać (zdjęcie drużyny): kadr jak StrojSvg — górna krawędź barków przy 3% wysokości, szerokość ~ rękawy; komplet: od korków po kołnierz
  const wys = tylko ? (p.bramkarz && !rece ? 0.95 : 0.76) : o.skora ? 1.2 : 1.59, yC = tylko ? 1.66 - wys * 0.47 : o.skora ? 1.665 - wys * 0.47 : 0.875;
  const odl = (wys / 2) / Math.tan((s.kamera.fov / 2) * Math.PI / 180) * (o.skora ? 1 : 1.04);
  const kat = (o.tyl ? Math.PI : 0) + (o.tyl ? -0.2 : o.skora ? 0.12 : 0.2), dyK = o.skora ? 0.02 : 0.12;
  if (o.widok) { // zbliżenie rękawa (podgląd naszywek, sponsora, opaski): kamera od zewnątrz-przodu, cel na środku rękawa
    const sx = o.widok === "lewy" ? 1 : -1, cel = rece ? new THREE.Vector3(sx * 0.24, 1.36, 0.03) : new THREE.Vector3(sx * 0.31, 1.43, 0.02);
    const kier = new THREE.Vector3(sx * 0.8, 0.25, 0.75).normalize();
    s.kamera.position.copy(cel).addScaledVector(kier, 1.3); s.kamera.lookAt(cel); s.kamera.updateProjectionMatrix();
  } else { s.kamera.position.set(Math.sin(kat) * odl, yC + dyK, Math.cos(kat) * odl); s.kamera.lookAt(0, yC, 0); s.kamera.updateProjectionMatrix(); }
  s.grupa.updateMatrixWorld(true);
  // 2.1.23: wgranie tekstur, kompilacja shaderów i rysowanie w osobnych zadaniach (razem 0,5 s jednym ciągiem przy pierwszym komplecie)
  await nowyTakt(); s.renderer.initTexture(s.tex); await nowyTakt(); s.renderer.initTexture(s.texR); await nowyTakt();
  await Promise.race([s.renderer.compileAsync(s.scena, s.kamera).catch(() => undefined), new Promise((ok) => setTimeout(ok, 3000))]); await nowyTakt();
  s.renderer.setClearColor(0x000000, 0); s.renderer.clear();
  s.renderer.render(s.scena, s.kamera);
  przywroc();
  return kopiaKlatki(s.renderer.domElement, s.renderer.getContext()); // odczyt po płocie GPU (P19: bez długiego zadania na drawImage) // kodowanie poza pracą renderera (stroj3d → kolejka)
}

// ————————————————————————————— kolejka i pamięć —————————————————————————————
// Obrazy jako Blob (adresy blob:, ~4× mniej sterty JS niż dawne dataURL), RAM ograniczony bajtami, IndexedDB do 600 obrazów.
// Klucz: wersja renderera (kluczStroju) + odcisk kodu nadruków agenta strojów (obraz3d/odcisk.ts) — nowe nadruki = nowe obrazy.
// Rendery w bezczynności (requestIdleCallback; Safari — klatka + przerwa), szeregowo, jeden kontekst offscreen na wszystko.
const pamiec = new PamiecObrazow("stroje", { ramKB: 16 * 1024, idbWpisy: 600 });
const kolejka = new KolejkaBezczynnosci();
const oczekujace = new Map<string, Promise<string | null>>(), czekajacy = new Czekajacy();
const kluczObrazu = (o: OpcjeStroju3D) => `${odciskProjektu()}-${haszKlucza(kluczStroju(o))}`;
// stara pamięć (dataURL w IndexedDB „dziewiatka-stroje3d”) — usuwana raz, miejsce na dysku telefonu wraca
try { if (typeof indexedDB !== "undefined" && typeof localStorage !== "undefined" && !localStorage.getItem("dz_stroje3d_stara_usunieta")) { indexedDB.deleteDatabase("dziewiatka-stroje3d"); localStorage.setItem("dz_stroje3d_stara_usunieta", "1"); } } catch { /* */ }

/** Obraz kompletu z pamięci RAM (synchronicznie). */
export function stroj3dZPamieci(o: OpcjeStroju3D): string | null { return pamiec.zRam(kluczObrazu(o)); }
/** Obraz kompletu 3D (adres blob: z przezroczystym tłem) albo null (brak WebGL / błąd). Rendery idą po kolei, w bezczynności. `czeka` — czy ekran jeszcze na niego patrzy (2.3.0: zamknięty nie rusza pracy z kolejki). */
export function stroj3d(o: OpcjeStroju3D, czeka?: () => boolean): Promise<string | null> {
  const k = kluczObrazu(o);
  const m = pamiec.zRam(k); if (m) return Promise.resolve(m);
  const w = oczekujace.get(k); if (w) { czekajacy.dodaj(k, czeka); return w; }
  if (!webglDostepny()) return Promise.resolve(null);
  czekajacy.dodaj(k, czeka);
  const pr = pamiec.czytaj(k).then((z) => z ?? kolejka.dodaj(async () => {
    if (!czekajacy.potrzebny(k)) return null;
    const c = await zRendererem("stroj", (r) => renderuj(o, r)).catch(() => null);
    const b = c ? await plotnoDoBloba(c, true, 0.9) : null;
    return b ? pamiec.zapisz(k, b) : null;
  }, { pilne: true })).catch(() => null).finally(() => { oczekujace.delete(k); czekajacy.koniec(k); });
  oczekujace.set(k, pr);
  return pr;
}
/** Do testów: render bez pamięci (dataURL). */
export async function stroj3dTeraz(o: OpcjeStroju3D): Promise<string | null> {
  const c = await zRendererem("stroj-test", (r) => renderuj(o, r));
  const b = c ? await plotnoDoBloba(c, true, 0.9) : null;
  return b ? new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => ok(null); f.readAsDataURL(b); }) : null;
}
