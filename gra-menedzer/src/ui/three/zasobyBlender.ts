// Zasoby 3D z Blendera wspólne dla całej gry (mecz, rozgrzewka, baza treningowa, widok stadionu w menu, prezentacje):
// domy (glb z wypalonymi teksturami) i drzewa (impostory z atlasu). Ładowane w tle zaraz po starcie gry.
import * as THREE from "three";
import { trofeumProceduralne } from "./trofeumProceduralne";
import { modelTrofeumP3 } from "../../engine/projektyTrofeow";
import { ZPN } from "../../engine/zpn";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DOMY_GLB, DRZEWA_ATLAS, DRZEWA_GATUNKI } from "./zasoby/otoczenie";
import { OBIEKTY_GLB } from "./zasoby/obiekty";
import { TROFEA_GLB } from "./zasoby/trofea";
import { MEDALE_GLB } from "./zasoby/medale";
import { DETALE_GLB } from "./zasoby/detale";

export type TypDomu = "kostka" | "dwuspad" | "blok" | "stodola" | "pawilon" | "kamienica";
let domy: Partial<Record<TypDomu, { geo: THREE.BufferGeometry; mat: THREE.Material; rozm: THREE.Vector3 }>> | null = null;
let ladowanie: Promise<void> | null = null;

export function ladujZasobyOtoczenia(): Promise<void> {
  if (domy) return Promise.resolve();
  if (ladowanie || typeof atob === "undefined") return ladowanie ?? Promise.resolve();
  ladowanie = new Promise<void>((ok) => {
    try {
      const bin = atob(DOMY_GLB); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(buf.buffer, "", (g) => {
        const wynik: NonNullable<typeof domy> = {}; g.scene.updateMatrixWorld(true);
        g.scene.traverse((o) => {
          const m = o as THREE.Mesh; if (!m.isMesh) return;
          const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); geo.computeBoundingBox();
          const bb = geo.boundingBox!; const rozm = new THREE.Vector3(); bb.getSize(rozm);
          geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
          const nazwa = (m.name || o.parent?.name || "").toLowerCase().replace(/[^a-z]/g, "") as TypDomu;
          const mat = m.material as THREE.MeshStandardMaterial; mat.roughness = 0.9; mat.metalness = 0;
          wynik[nazwa] = { geo, mat, rozm };
        });
        domy = wynik; ok();
        try { // obiekty stadionowe
          const b2 = atob(OBIEKTY_GLB); const u2 = new Uint8Array(b2.length); for (let i = 0; i < b2.length; i++) u2[i] = b2.charCodeAt(i);
          new GLTFLoader().parse(u2.buffer, "", (o2) => { o2.scene.updateMatrixWorld(true); for (const ch of [...o2.scene.children]) { const n = ch.name.toLowerCase(); const g = new THREE.Group(); g.name = n; g.add(naZiemi(ch)); obiekty[n] = g; } }, () => undefined);
        } catch { /* zostają proste bryły */ }
        try { // trofea
          const b3 = atob(TROFEA_GLB); const u3 = new Uint8Array(b3.length); for (let i = 0; i < b3.length; i++) u3[i] = b3.charCodeAt(i);
          new GLTFLoader().parse(u3.buffer, "", (o3) => { for (const ch of [...o3.scene.children]) { ch.position.set(0, 0, 0); trofea[ch.name.toLowerCase()] = ch; } }, () => undefined);
        } catch { /* zostają proste puchary */ }
        try { // detale stadionów i otoczenia (kontener, wiata, budka spikera, bufet, tablice, zegar, wieże, auto, latarnia…)
          const b5 = atob(DETALE_GLB); const u5 = new Uint8Array(b5.length); for (let i = 0; i < b5.length; i++) u5[i] = b5.charCodeAt(i);
          new GLTFLoader().parse(u5.buffer, "", (o5) => { o5.scene.updateMatrixWorld(true); for (const ch of [...o5.scene.children]) { detale[ch.name.toLowerCase()] = naZiemi(ch); } }, () => undefined);
        } catch { /* bez detali */ }
        try { // medale
          const b4 = atob(MEDALE_GLB); const u4 = new Uint8Array(b4.length); for (let i = 0; i < b4.length; i++) u4[i] = b4.charCodeAt(i);
          new GLTFLoader().parse(u4.buffer, "", (o4) => { for (const ch of [...o4.scene.children]) { ch.position.set(0, 0, 0); trofea[ch.name.toLowerCase()] = ch; } }, () => undefined);
        } catch { /* proste medale */ }
      }, () => ok());
    } catch { ok(); }
  });
  return ladowanie;
}
if (typeof window !== "undefined") setTimeout(() => { void ladujZasobyOtoczenia(); }, 1500);

export const dom = (t: TypDomu) => domy?.[t] ?? null;
const obiekty: Record<string, THREE.Object3D> = {};
const trofea: Record<string, THREE.Object3D> = {};
const detale: Record<string, THREE.Object3D> = {};
export type Detal = "kontener" | "wiata" | "budka" | "bufet" | "grill" | "tablica_reczna" | "tablica_led" | "zegar" | "wieza_kosciola" | "wieza_remizy" | "auto" | "latarnia" | "kapliczka" | "wieza_cisnien" | "lawka_park";
/** Części detalu z Blendera (geometria + materiał na każdą część) — do instancjonowania; null, gdy jeszcze niewczytany. */
/** Obiekt z Blendera w środku układu, podstawą NA ziemi (y = 0). Węzły z pliku mają początek w środku bryły (Blender), a ich
 *  przesunięcie zerujemy — bez podniesienia o −min.y maszt stał w połowie pod ziemią (naświetlacze na pół wysokości), zegar,
 *  latarnia i wieża ciśnień w ziemi, wiata ławki rezerwowych (niższe ligi) zakopana na 1 m (audyt 3D, łatka 2.1.11). */
function naZiemi(ch: THREE.Object3D): THREE.Object3D {
  ch.position.set(0, 0, 0); ch.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(ch); if (!b.isEmpty()) ch.position.y = -b.min.y;
  ch.updateMatrixWorld(true); return ch;
}
export function czesciDetalu(n: Detal): { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null {
  const o = detale[n]; if (!o) return null;
  const wynik: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); wynik.push({ geo: g, mat: m.material as THREE.Material }); } });
  return wynik;
}
/** Wszystkie instancje detalu jedną grupą InstancedMesh (po jednej na materiał). Materiały „kolor”/„lakier” barwione kolorem instancji. */
export function instancjeDetalu(n: Detal, macierze: THREE.Matrix4[], kolory?: THREE.Color[], cien = true): THREE.Group | null {
  const cz = czesciDetalu(n); if (!cz || !macierze.length) return null;
  const g = new THREE.Group(); g.name = "detal_" + n;
  for (const { geo, mat } of cz) {
    const barw = !!kolory && (mat.name === "kolor" || mat.name === "lakier");
    const im = new THREE.InstancedMesh(geo, barw ? (mat as THREE.MeshStandardMaterial).clone() : mat, macierze.length);
    macierze.forEach((m, i) => { im.setMatrixAt(i, m); if (barw) im.setColorAt(i, kolory![i % kolory!.length]); });
    if (barw) ((im.material as THREE.MeshStandardMaterial).color.set(0xffffff));
    im.castShadow = cien; im.receiveShadow = cien; im.computeBoundingSphere(); g.add(im);
  }
  return g;
}
export type Trofeum = string; // ekstraklasa, liga1, liga1_awans, liga2, liga3, pp, superpuchar, zpn, wegiel, pp_<województwo>, statuetka, liga_lubuska, superpuchar_dol (katalog: data/nagrodyCentralne.ts, data/nagrodyZpn.ts)
/** Trofeum z Blendera (wysokość ok. 0,55–0,7 m, podstawa w y=0) albo null, gdy jeszcze niewczytane. */
/** Medal z Blendera; wstążka barwiona kolorem (np. barwy rozgrywek). */
export function medal(rodzaj: "zloty" | "srebrny" | "brazowy", wstazka = "#c8102e"): THREE.Object3D | null {
  const o = trofea["medal_" + rodzaj]; if (!o) return null; const k = o.clone(true);
  k.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === "wstazka") m.material = new THREE.MeshStandardMaterial({ color: wstazka, roughness: 0.7, side: THREE.DoubleSide }); });
  return k;
}
export function trofeum(t: Trofeum): THREE.Object3D | null {
  if (t.startsWith("proj:")) return trofeumProceduralne(t); // P3: projekt trofeum ZPN / Superpucharu UEFA (engine/projektyTrofeow)
  const o = trofea[t]; return o ? o.clone() : null;
}
/** Jakie trofeum za dany sukces (nazwa ligi z historii, rodzaj). */
export function rodzajTrofeum(liga: string, typ: "mistrz" | "awans" | "glowny" | "region" | "superpuchar", woj?: string): Trofeum {
  if (typ === "glowny") return "pp"; if (typ === "superpuchar") return "superpuchar";
  const w = (woj ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").toLowerCase();
  const z = woj ? Object.values(ZPN).find((x) => x.woj === woj) : undefined; // P3: zamiast wspólnego „zpn” — projekt związku
  if (typ === "region") { if (/rybnik/i.test(liga)) return "wegiel"; return w && trofea["pp_" + w] ? "pp_" + w : modelTrofeumP3("zpn", "pp-woj", liga, z) ?? "zpn"; }
  const l = liga.toLowerCase();
  if (/ekstraklasa/.test(l)) return "ekstraklasa";
  if (/(^|\s)1\.? ?liga|(^|\s)i liga/.test(l)) return typ === "awans" ? "liga1_awans" : "liga1";
  if (/(^|\s)2\.? ?liga|(^|\s)ii liga/.test(l)) return "liga2";
  if (/(^|\s)3\.? ?liga|(^|\s)iii liga/.test(l)) return "liga3";
  return modelTrofeumP3("zpn", typ === "awans" ? "zpn-awans" : "zpn-liga", liga, z) ?? "zpn";
}
/** Kopia obiektu z Blendera (maszt, lawka) albo null, gdy jeszcze niewczytany. */
export function obiekt(n: "maszt" | "lawka"): THREE.Object3D | null { const o = obiekty[n]; if (!o) return null; const k = o.clone(); k.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); return k; }

// drzewa: atlas N kafli 256×256 (gatunki × 2 warianty); wysokości realne w metrach
const _matDrz: Record<string, THREE.MeshBasicMaterial> = {};
let _texDrz: THREE.Texture | null = null;
export const DRZEWA_N = DRZEWA_GATUNKI.length;
export const WYS_DRZEWA: Record<string, number> = { brzoza: 15, klon: 11, wierzba: 13, sosna: 16, swierk: 19 };
export function kafleGatunku(g: string): number[] { return DRZEWA_GATUNKI.map((n, i) => (n.startsWith(g) ? i : -1)).filter((i) => i >= 0); }
/** Oświetlenie jest już wypalone w teksturze (render z Blendera), więc materiał bez cieniowania; nocą przyciemniony. */
export function materialDrzewa(noc = false, snieg = false): THREE.MeshBasicMaterial {
  const klucz = `${noc}${snieg}`; if (_matDrz[klucz]) return _matDrz[klucz];
  if (!_texDrz) { _texDrz = new THREE.TextureLoader().load(DRZEWA_ATLAS); _texDrz.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.MeshBasicMaterial({ map: _texDrz, alphaTest: 0.42, side: THREE.DoubleSide, color: noc ? 0x3a4250 : snieg ? 0xd8dde2 : 0xf2f2f2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aKafel;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aKafel) / ${DRZEWA_N}.0;`);
  };
  m.customProgramCacheKey = () => "drzewa-atlas";
  _matDrz[klucz] = m; return m;
}
/** Dwie skrzyżowane płaszczyzny 1×1 (podstawa w 0) — impostor drzewa. */
export function geoImpostora(): THREE.BufferGeometry {
  const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2);
  const g = new THREE.BufferGeometry();
  const pos = [...(a.getAttribute("position").array as Float32Array), ...(b.getAttribute("position").array as Float32Array)];
  const uv = [...(a.getAttribute("uv").array as Float32Array), ...(b.getAttribute("uv").array as Float32Array)];
  const nr = [...(a.getAttribute("normal").array as Float32Array), ...(b.getAttribute("normal").array as Float32Array)];
  const idx = [...(a.getIndex()!.array as Uint16Array), ...Array.from(b.getIndex()!.array as Uint16Array, (i) => i + 4)];
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nr.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // normalna w górę — równe oświetlenie korony
  g.setIndex(idx); return g;
}
