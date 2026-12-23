// Obrazy 3D — PRZEDMIOTY jako jednorazowe obrazy (kawałek leniwy: tylko przez import() z obrazPrzedmiotu.ts):
//  • trofea i medale z Blendera (zasobyBlender: trofea.glb / medale.glb — te same modele co w gablocie 3D i fecie),
//  • herb klubu jako emaliowana odznaka 3D (obraz herbu → przód z wytłoczeniem z mapy normalnych + krawędź z warstw
//    sylwetki herbu, metaliczny połysk ze studyjnej mapy otoczenia).
// „Wygląd 3D, koszt 2D” (wytyczna hybrydy: rzeczy statyczne = prerender): render raz na wspólnym rendererze offscreen
// (renderer.ts, jeden kontekst na całą grę, zwalniany po 2,5 s), wynik WebP/PNG w RAM + IndexedDB. Ekrany pokazują zwykły obraz.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ladujZasobyOtoczenia, medal, trofeum } from "../three/zasobyBlender";
import { zwolnijScene } from "../three/sprzatanie";
import { poZwolnieniu, ustawRozmiar, zRendererem } from "./renderer";
import { kopiaKlatki, plotnoDoBloba, pokrycie, PROG_PUSTEGO } from "./pamiec";
import type { OpcjePrzedmiotu } from "./typyPrzedmiotu";

const klatka = () => new Promise<void>((ok) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => ok()) : setTimeout(ok, 16)));

// mapa otoczenia (połysk metalu i emalii) — związana z kontekstem: raz na kontekst, sprzątana przy jego zwolnieniu
let env: { r: THREE.WebGLRenderer; t: THREE.Texture } | null = null;
poZwolnieniu(() => { try { env?.t.dispose(); } catch { /* */ } env = null; });
function otoczenie(r: THREE.WebGLRenderer): THREE.Texture {
  if (env?.r === r) return env.t;
  try { env?.t.dispose(); } catch { /* */ }
  const pm = new THREE.PMREMGenerator(r); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  env = { r, t }; return t;
}

// Materiały i siatka odznaki herbu — STAŁE na czas życia kontekstu (2.1.8). Wcześniej każdy herb dostawał nowe materiały,
// sprzątane po renderze, a z nimi three.js zwalniał skompilowany program: każdy z ~20 herbów na ekranie kompilował shader od
// nowa (sekundy pracy GPU, na które czekały inne sceny — bramka: zacięcia przy Klub/Skład). Teraz program powstaje raz.
let matyHerbu: { przod: THREE.MeshStandardMaterial; brzeg: THREE.MeshStandardMaterial; geo: THREE.PlaneGeometry } | null = null;
poZwolnieniu(() => { try { matyHerbu?.przod.dispose(); matyHerbu?.brzeg.dispose(); matyHerbu?.geo.dispose(); } catch { /* */ } matyHerbu = null; });
const materialyHerbu = () => (matyHerbu ??= {
  przod: new THREE.MeshStandardMaterial({ normalScale: new THREE.Vector2(0.9, 0.9), alphaTest: 0.5, transparent: false, metalness: 0.18, roughness: 0.32, envMapIntensity: 0.9 }),
  brzeg: new THREE.MeshStandardMaterial({ alphaTest: 0.5, metalness: 0.85, roughness: 0.35 }),
  geo: new THREE.PlaneGeometry(1, 1),
});
interface DaneHerbu { map: THREE.Texture; nmap: THREE.Texture; tsil: THREE.Texture; brzeg: THREE.Color }
/** Odznaka z danych herbu na stałych materiałach — wołać w pracy renderera (materiały są wspólne). */
function zlozHerb(d: DaneHerbu): THREE.Group {
  const M = materialyHerbu();
  M.przod.map = d.map; M.przod.normalMap = d.nmap; M.brzeg.color.copy(d.brzeg); M.brzeg.alphaMap = d.tsil;
  const grupa = new THREE.Group();
  grupa.add(new THREE.Mesh(M.geo, M.przod));
  // krawędź (grubość odznaki): warstwy sylwetki herbu za przodem — metal w ciemniejszym odcieniu barwy klubu
  const N = 8, gr = 0.075;
  for (let i = 1; i <= N; i++) { const m = new THREE.Mesh(M.geo, M.brzeg); m.position.z = -(gr * i) / N; m.scale.setScalar(1 + 0.006 * Math.sin((i / N) * Math.PI)); grupa.add(m); }
  const tyl = new THREE.Mesh(M.geo, M.brzeg); tyl.position.z = -gr - 0.002; tyl.rotation.y = Math.PI; grupa.add(tyl); // tył zamknięty
  grupa.rotation.set(-0.12, -0.4, 0);
  return grupa;
}

/** Modele trofeów wczytują się w tle (GLTFLoader.parse jest asynchroniczny) — czekamy do ~5 s. */
async function czekajNaModele(): Promise<boolean> {
  await ladujZasobyOtoczenia();
  for (let i = 0; i < 80; i++) { if (trofeum("pp") && medal("zloty")) return true; await new Promise((ok) => setTimeout(ok, 60)); }
  return !!trofeum("pp");
}

/** Prosty puchar toczony (gdy rozgrywki nie mają modelu z Blendera). */
function pucharProsty(kolor: number): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: kolor, metalness: 0.95, roughness: 0.2 });
  const czasza = new THREE.Mesh(new THREE.LatheGeometry([0, 0.02, 0.1, 0.16, 0.19, 0.2, 0.2].map((x, i) => new THREE.Vector2(x, i * 0.06)), 24), m); czasza.position.y = 0.32;
  const noga = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.24, 16), m); noga.position.y = 0.18;
  const podst = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.5 })); podst.position.y = 0.04;
  for (const sx of [-1, 1]) { const ucho = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 20, Math.PI), m); ucho.position.set(sx * 0.2, 0.5, 0); ucho.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(ucho); }
  g.add(czasza, noga, podst); return g;
}

function obiektTrofeum(o: Extract<OpcjePrzedmiotu, { rodzaj: "trofeum" | "medal" }>): THREE.Object3D | null {
  if (o.rodzaj === "medal") return medal(o.medal, o.wstazka ?? "#c8102e");
  if (o.model) { const t = trofeum(o.model); if (t) return t; }
  if (o.forma === "statuetka") return trofeum("statuetka");
  if (o.forma === "puchar" || o.forma === "patera") return pucharProsty(o.forma === "patera" ? 0xc0c0c8 : 0xd4af37);
  return null;
}

// ——— herb: emaliowana odznaka ———
function wczytajObraz(uri: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = uri; setTimeout(() => ok(null), 8000); });
}
/** Mapa normalnych z jasności obrazu (Sobel) — delikatne wytłoczenie rysunku herbu; krawędzie sylwetki mocniej (fazka). */
function mapaNormalnych(c: HTMLCanvasElement): HTMLCanvasElement {
  const w = c.width, h = c.height, src = c.getContext("2d")!.getImageData(0, 0, w, h).data;
  const wys = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = src[i * 4 + 3] / 255; const l = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255; wys[i] = a * (0.65 + 0.35 * l); }
  const out = document.createElement("canvas"); out.width = w; out.height = h; const g = out.getContext("2d")!; const d = g.createImageData(w, h);
  const H = (x: number, y: number) => wys[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const sila = 2.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
    const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
    let nx = -dx * sila, ny = dy * sila, nz = 1; const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
    const i = (y * w + x) * 4; d.data[i] = (nx * 0.5 + 0.5) * 255; d.data[i + 1] = (ny * 0.5 + 0.5) * 255; d.data[i + 2] = (nz * 0.5 + 0.5) * 255; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return out;
}
async function obiektHerbu(o: Extract<OpcjePrzedmiotu, { rodzaj: "herb" }>, tekstury: THREE.Texture[], plotna: HTMLCanvasElement[]): Promise<DaneHerbu | null> {
  const im = await wczytajObraz(o.uri); if (!im || !im.naturalWidth) return null;
  const R = o.szer > 200 ? 512 : 256;
  const c = document.createElement("canvas"); c.width = c.height = R; plotna.push(c);
  const g2 = c.getContext("2d")!; const sk = Math.min(R / im.naturalWidth, R / im.naturalHeight) * 0.98;
  const w = im.naturalWidth * sk, h = im.naturalHeight * sk; g2.drawImage(im, (R - w) / 2, (R - h) / 2, w, h);
  let n: HTMLCanvasElement; try { n = mapaNormalnych(c); plotna.push(n); } catch { return null; } // obraz z innej domeny bez CORS — zostaje 2D
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const nmap = new THREE.CanvasTexture(n); tekstury.push(map, nmap);
  const brzeg = new THREE.Color(o.kolor ?? "#8a7440").lerp(new THREE.Color(0xb8a060), 0.45).multiplyScalar(0.55);
  // alphaMap czyta kanał zielony — osobne płótno sylwetki (biała na czarnym)
  const sil = document.createElement("canvas"); sil.width = sil.height = R; plotna.push(sil);
  const gs = sil.getContext("2d")!; gs.fillStyle = "#000"; gs.fillRect(0, 0, R, R);
  const kopia = document.createElement("canvas"); kopia.width = kopia.height = R; plotna.push(kopia);
  const gk = kopia.getContext("2d")!; gk.drawImage(c, 0, 0); gk.globalCompositeOperation = "source-in"; gk.fillStyle = "#fff"; gk.fillRect(0, 0, R, R);
  gs.drawImage(kopia, 0, 0);
  const tsil = new THREE.CanvasTexture(sil); tekstury.push(tsil);
  return { map, nmap, tsil, brzeg };
}

/** Renderuje przedmiot → Blob (WebP, w Safari PNG) z przezroczystym tłem. null — brak WebGL / modelu / obrazu. */
export async function renderujPrzedmiot(o: OpcjePrzedmiotu): Promise<{ blob: Blob; ms: number } | null> {
  const t0 = performance.now();
  if (o.rodzaj !== "herb" && !(await czekajNaModele())) return null;
  const tekstury: THREE.Texture[] = [], plotna: HTMLCanvasElement[] = [];
  const daneHerbu = o.rodzaj === "herb" ? await obiektHerbu(o, tekstury, plotna) : null; // obraz herbu i mapy — przed zajęciem renderera
  if (o.rodzaj === "herb" && !daneHerbu) return null;
  const klatkaObrazu = await zRendererem("przedmiot", async (r) => {
    const scena = new THREE.Scene();
    const herb = daneHerbu ? zlozHerb(daneHerbu) : null;
    try {
      const obj = herb ?? obiektTrofeum(o as Extract<OpcjePrzedmiotu, { rodzaj: "trofeum" | "medal" }>);
      if (!obj) return null;
      scena.environment = otoczenie(r); scena.environmentIntensity = o.rodzaj === "herb" ? 0.8 : 1.0;
      const kl = new THREE.DirectionalLight(0xfff2dc, 2.4); kl.position.set(-1.2, 2.2, 2.4); scena.add(kl);
      const wyp = new THREE.DirectionalLight(0xdfe8ff, 0.8); wyp.position.set(2, 0.6, 1.5); scena.add(wyp);
      const kontra = new THREE.DirectionalLight(0xffffff, 1.4); kontra.position.set(0.5, 1.5, -2.5); scena.add(kontra);
      scena.add(new THREE.HemisphereLight(0xe8eef8, 0x30343c, 0.5));
      scena.add(obj); obj.updateMatrixWorld(true);
      if (!herb) { // płaskie przedmioty (medal, patera) zwrócone do kamery szerszą stroną, potem lekki skos — widać bryłę
        const b0 = new THREE.Box3().setFromObject(obj), r0 = new THREE.Vector3(); b0.getSize(r0);
        const piv = new THREE.Group(); scena.add(piv); piv.add(obj);
        piv.rotation.y = (r0.x < r0.z * 0.8 ? Math.PI / 2 : 0) - 0.38; piv.updateMatrixWorld(true);
      }
      const box = new THREE.Box3().setFromObject(obj.parent ?? obj); const sr = new THREE.Vector3(); box.getCenter(sr); const rozm = new THREE.Vector3(); box.getSize(rozm);
      const W = o.szer, H = o.wys, aspekt = W / H;
      const kam = new THREE.PerspectiveCamera(18, aspekt, 0.01, 100);
      const polT = Math.tan(THREE.MathUtils.degToRad(kam.fov / 2));
      const zapas = o.rodzaj === "herb" ? 1.06 : 1.12;
      const polWys = Math.max(rozm.y / 2, rozm.x / 2 / aspekt) * zapas;
      const d = polWys / polT + Math.max(rozm.z, 0.05);
      const nach = o.rodzaj === "herb" ? 0 : 0.12; // trofea lekko z góry (czasza, cokół)
      kam.position.set(sr.x, sr.y + d * nach, sr.z + d); kam.lookAt(sr); kam.updateProjectionMatrix();
      ustawRozmiar(r, W, H);
      try { if (r.compileAsync) await r.compileAsync(scena, kam); else r.compile(scena, kam); } catch { /* */ }
      await klatka();
      r.render(scena, kam);
      return await kopiaKlatki(r.domElement, r.getContext()); // odczyt po płocie GPU (P19)
    } finally {
      scena.environment = null;
      if (herb) scena.remove(herb); // stałe materiały i siatka herbu zostają (program shadera w pamięci kontekstu)
      try { zwolnijScene(scena); } catch { /* */ }
      for (const t of tekstury) t.dispose();
      for (const c of plotna) c.width = c.height = 1;
    }
  });
  if (!klatkaObrazu) return null;
  // 2.1.17: pusta klatka (iOS zabrał kontekst WebGL w trakcie renderu, płot GPU bez treści) NIE trafia do pamięci — wcześniej
  // zapisywała się na stałe i herb-odznaka znikał z listy klubów (zgłoszenie: Arka II Gdynia w „Nowa kariera”); jak u postaci.
  const pk = pokrycie(klatkaObrazu);
  if (pk >= 0 && pk < PROG_PUSTEGO) { klatkaObrazu.width = klatkaObrazu.height = 1; return null; }
  const blob = await plotnoDoBloba(klatkaObrazu, true, 0.92);
  klatkaObrazu.width = klatkaObrazu.height = 1;
  return blob ? { blob, ms: Math.round(performance.now() - t0) } : null;
}
