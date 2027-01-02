// Tańsza klatka bez zmiany obrazu (pomiar: narzedzia/plynnosc.mjs i wezly.mjs). Trzy rzeczy, które scena robiła co klatkę niepotrzebnie:
//  • macierze ok. 5 tys. obiektów, które nie drgnęły (trybuny, bandy, ludzie poza boiskiem) — teraz liczą się tylko przy zmianie położenia;
//  • druga mapa cienia rysowana dwa razy z tymi samymi zawodnikami (cień bohaterów kadru i tak bierze się z mapy bliskiej), a daleka odświeżana co klatkę;
//  • pytania do karty graficznej o jej ustawienia (getParameter) przy każdym skrawku śladów na murawie — każde czeka na odpowiedź karty.
import * as THREE from "three";
import { poOstatniejScenie } from "./koniecSceny";
import { ksztaltyBezKopii } from "./szybkieWczytanie";
import { kartaSceny } from "./naKarcie";
import { sluchaczeKarty } from "./sluchaczeKarty";

// ——— macierze tylko przy zmianie ———
interface Zapamietane { px: number; py: number; pz: number; qx: number; qy: number; qz: number; qw: number; sx: number; sy: number; sz: number }
let macierze = false;
/** Object3D.updateMatrix pomija obiekt, którego położenie, obrót i skala są takie same jak przy ostatnim liczeniu. */
export function tanieMacierze(): void {
  przedKlatka.clear(); /* nowa scena */ if (macierze) return; macierze = true; const P = THREE.Object3D.prototype as THREE.Object3D & { __tr?: Zapamietane }, dodaj = P.add;
  P.updateMatrix = function (this: THREE.Object3D & { __tr?: Zapamietane }) {
    const p = this.position, q = this.quaternion, s = this.scale, t = this.__tr;
    if (t !== undefined && t.px === p.x && t.py === p.y && t.pz === p.z && t.qx === q.x && t.qy === q.y && t.qz === q.z && t.qw === q.w && t.sx === s.x && t.sy === s.y && t.sz === s.z) return;
    this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
    if (t === undefined) this.__tr = { px: p.x, py: p.y, pz: p.z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, sx: s.x, sy: s.y, sz: s.z }; else { t.px = p.x; t.py = p.y; t.pz = p.z; t.qx = q.x; t.qy = q.y; t.qz = q.z; t.qw = q.w; t.sx = s.x; t.sy = s.y; t.sz = s.z; }
  };
  P.add = function (this: THREE.Object3D, ...l: THREE.Object3D[]) { for (const x of l) if (x && x !== this) x.matrixWorldNeedsUpdate = true; /* nowy rodzic: macierz świata do policzenia, choć obiekt się nie ruszył */ return dodaj.apply(this, l); };
}

// ——— bez pytań do karty ———
/** Ustawienia wczytywania tekstur, które three przywraca zawsze na zero: odpowiedź znana z góry. */
const ZERA = new Set([0x0cf2 /* UNPACK_ROW_LENGTH */, 0x0cf3 /* SKIP_ROWS */, 0x0cf4 /* SKIP_PIXELS */, 0x806d /* SKIP_IMAGES */, 0x806e /* IMAGE_HEIGHT */]);
export function bezPytanDoKarty(r: { getContext?: () => unknown }): void {
  (globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa = true; /* od początku wczytywania; gasi ją sprzatanie.ts */
  ksztaltyBezKopii(r); try { kartaSceny(r.getContext?.()); } catch { /* bez oddawania */ } sluchaczeKarty(r);
  try { const gl = r.getContext?.() as (WebGL2RenderingContext & { __bezPytan?: boolean }) | undefined; if (!gl || gl.__bezPytan || typeof gl.getParameter !== "function") return; gl.__bezPytan = true; const stare = gl.getParameter.bind(gl); gl.getParameter = ((p: number) => (ZERA.has(p) ? 0 : stare(p))) as typeof gl.getParameter; } catch { /* zostaje jak było */ }
}

// ——— cienie ———
export interface OszczedneCienie { klatka: (kamera: THREE.Camera) => void }
/**
 * `slonce` — światło z mapą daleką; mapa bliska (three/tv/cienieMiekkie) nazywa się „cienBliski”. Kto stoi w jej środku, nie rysuje się w dalekiej (shader i tak bierze stamtąd tylko
 * rzeczy ponad 3 m wyżej: dach, trybunę). Daleka mapa odświeża się co drugą klatkę, a przy cięciu kamery od razu. Bez mapy bliskiej (słabszy telefon) nic się nie zmienia.
 */
export function oszczedneCienie(scena: THREE.Scene, slonce: THREE.DirectionalLight | null | undefined, promien: () => number, osoby: () => Iterable<{ g: THREE.Object3D }>[]): OszczedneCienie | null {
  const bl = scena.getObjectByName("cienBliski") as THREE.DirectionalLight | undefined; if (!slonce?.castShadow || !bl) return null;
  const S = slonce.shadow, B = bl.shadow, sm = S.updateMatrices.bind(S), bm = B.updateMatrices.bind(B), schowane: THREE.Object3D[] = [], K = new THREE.Vector3(1e6, 0, 0), k = new THREE.Vector3(); let nr = 0;
  const pokaz = () => { for (const x of schowane) x.visible = true; schowane.length = 0; };
  S.updateMatrices = (l: THREE.Light) => { sm(l); const C = bl.target.position, R = promien() * 0.72; for (const gr of osoby()) for (const { g } of gr) { if (!g.visible) continue; const x = g.position.x - C.x, z = g.position.z - C.z; if (x * x + z * z < R * R) { g.visible = false; schowane.push(g); } } };
  B.updateMatrices = (l: THREE.Light) => { pokaz(); bm(l); };
  const po = scena.onAfterRender; scena.onAfterRender = (...a) => { pokaz(); po.apply(scena, a); };
  S.autoUpdate = false; S.needsUpdate = true;
  /** cień kart włosów widać tylko z bliska: na planach dalszych rysuje go sama głowa */
  const wlosy = (g: THREE.Object3D) => { const l = (g.userData.lodAkt as number | undefined) ?? 0, z = l > 0; if (g.userData.cienWlosow === z) return; g.userData.cienWlosow = z; g.traverse((x) => { if (x.userData.czesc === "WlosyKarty" && (x as THREE.Mesh).isMesh && x.name !== "wlosyRdzen") x.castShadow = !z; }); };
  return { klatka(kam) { for (const gr of osoby()) for (const { g } of gr) wlosy(g); k.setFromMatrixPosition(kam.matrixWorld); if ((nr++ & 1) === 0 || k.distanceToSquared(K) > 9) S.needsUpdate = true; K.copy(k); } };
}

// ——— odbicie w parkiecie ———
/** Lustro parkietu rysowało całą halę drugi raz co klatkę (ok. 280 wywołań i 0,7 mln trójkątów). Odbicie jest słabe i rozmyte: wystarczy co druga klatka, bez widzów (zostają krzesełka, bandy,
 *  lampy, bramki i ludzie na boisku) i w połowie rozdzielczości na telefonie. Przy cięciu kamery odświeża się od razu.
 *  Odbicie należy do tej samej klatki co obraz, więc ma jej numer: kroki „raz na klatkę” (poza, twarz, gęstość włosów) liczą się tylko z kamery meczu. Kamera lustra z three.js dostaje od głównej
 *  samą macierz rzutu, a kąt ma zawsze 50°: krok twarzy brał głowę na zbliżeniu za daleką i co kilka klatek cofał plan twarzy i włosów. Stała próba: narzedzia/test-odbicia.mjs. */
export function oszczedneOdbicie(lustro: THREE.Mesh): void {
  const L = lustro as THREE.Mesh & { getRenderTarget?: () => THREE.WebGLRenderTarget }, stare = L.onBeforeRender, K = new THREE.Vector3(1e6, 0, 0), k = new THREE.Vector3(), chowane: THREE.Object3D[] = []; let nr = 0, zebrane = 0;
  try { const c = L.getRenderTarget?.(); if (c && typeof navigator !== "undefined" && /iPhone|iPad|Android/.test(navigator.userAgent) && c.width > 1024) c.setSize(Math.round(c.width / 2), Math.round(c.height / 2)); } catch { /* pełny rozmiar */ }
  L.onBeforeRender = function (this: THREE.Object3D, ...a: Parameters<typeof stare>) {
    k.setFromMatrixPosition(a[2].matrixWorld); const ciecie = k.distanceToSquared(K) > 9; K.copy(k); if ((nr++ & 1) === 1 && !ciecie) return;
    if (nr - zebrane > 600 || !zebrane) { zebrane = nr; chowane.length = 0; a[1].traverse((x) => { if (/^(kibiceFP|kibiceZBliska|ludzie-upieczeni|rezerwowi-fp|cienieLamp)$/.test(x.name) && !(x.parent && /^kibiceFP$/.test(x.parent.name))) chowane.push(x); }); }
    const G = a[2] as THREE.PerspectiveCamera, V = (L as unknown as { camera?: THREE.PerspectiveCamera }).camera, I = a[0].info.render, klatka = I.frame; if (V && G.isPerspectiveCamera) { V.fov = G.fov; V.zoom = G.zoom; }
    const w = chowane.map((x) => x.visible); for (const x of chowane) x.visible = false; I.frame = klatka - 1; /* render() doda jeden */ try { stare.apply(this, a); } finally { I.frame = klatka; chowane.forEach((x, i) => { x.visible = w[i]; }); }
  };
}

// ——— co ma się policzyć przed rysowaniem klatki ———
/** Kafle kibiców 3D (ok. 640 na stadionie) dostawały numer „ilu narysować” dopiero w trakcie rysowania, więc karta dostawała też wszystkie puste. Stadion wpisuje tu swój wybór i chowa puste. */
export const przedKlatka = new Set<(r: THREE.WebGLRenderer, kam: THREE.Camera) => void>();
poOstatniejScenie(() => przedKlatka.clear()); // trybuny zamkniętego meczu nie zostają w pamięci
export function przygotujKlatke(r: THREE.WebGLRenderer, kam: THREE.Camera): void { if (!przedKlatka.size) return; kam.updateMatrixWorld(); for (const f of przedKlatka) { try { f(r, kam); } catch { przedKlatka.delete(f); } } }
