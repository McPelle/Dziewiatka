// Karty włosów na modelach postaci w scenach 3D (mecz, szatnia, konferencja, rozmowa…) — ta sama fryzura co na portrecie
// (wlosy/karty.ts, styl z twarzParametry), w niższym poziomie szczegółu (LOD 0,35: ok. 1/3 kart, szersze), z alfą testowaną
// (bez sortowania przezroczystości — tanio na iPhonie). Krótkie fryzury zostają malowane na „czapce” modelu.
// Siatka w układzie głowy portretowej, przyczepiona do kości głowy (jak okulary w twarzModelu.ts).
import { pora, oddechKroku, poraP, miejsce } from "../../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce();
import * as THREE from "three";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";
import { naSrednim } from "../sredniPamiec";
import { atlasWlosow } from "./tekstura";
import { glowaKartSzybko } from "../../mecz2/silnik/obraz/szybkieWczytanie";
import { zapomnijKarty, daneGlowy, kartyOsoby, kluczKart, maskaWlosow, materialOpaskiGlowy, teksturaWlosow, ustawLogoOpaskiGlowy } from "../twarz3d";
import { kartyWlosow, kartyWlosowKroki, jestStylemKart, siatkaOpaskiGlowy, siatkaOpaskiGlowyKroki, stylObjetosciowy, wUchu, type GlowaKart } from "./karty";
import type { ParametryTwarzy } from "../twarzParametry";
import { barwaWlosow3D } from "../twarzParametry";
import { liniaCzola } from "../twarzSkora4k";
import { dlugoscKrotkiej, jestKrotka } from "./fryzKrotka";
import { profilAktywny } from "../../jakosc4k/profil";
import { masaLokowStylu, teksturaLokow, teksturaLokowKroki } from "./lokiMasa";
import { urzadzenieMobilne } from "../wzorStroju";
import { materialWlosow4k } from "./material4k"; // grafika 4K: pojedyncze pasma i światło na włóknie
/** Odległość każdego punktu karty od jej nasady w jednostkach strefy, w której zaczynają się włosy (do 3 mm, najwyżej 30% długości). Włosy na jednej karcie zaczynały się równo — linia włosów z bliska wyglądała
 *  jak ucięte klocki; materiał zaczyna każdy włos w innym miejscu tej strefy. 9 — nie karta albo daleko od nasady. */
function odNasady(w: { nV: number; base: Float32Array; t?: Float32Array }): Float32Array {
  const o = new Float32Array(w.nV).fill(9), B = w.base, T = w.t; if (!T) return o;
  for (let s = 0; s + 3 < w.nV;) { let e = s + 2; while (e + 1 < w.nV && T[e] > 0) e += 2; if (T[s] === 0 && e > s + 2) { let L = 0; const d = [0]; for (let i = s + 2; i < e; i += 2) { L += 0.5 * Math.hypot(B[i * 3] + B[i * 3 + 3] - B[i * 3 - 6] - B[i * 3 - 3], B[i * 3 + 1] + B[i * 3 + 4] - B[i * 3 - 5] - B[i * 3 - 2], B[i * 3 + 2] + B[i * 3 + 5] - B[i * 3 - 4] - B[i * 3 - 1]); d.push(L); }
      const st = Math.max(2e-4, Math.min(0.003, L * (0.08 + 0.22 * Math.min(1, Math.max(0, (L - 0.004) / 0.006))))); /* kilkumilimetrowe włosy prawie całe — z samych końcówek robiły się „ptaszki” */ for (let i = s; i < e; i++) o[i] = Math.min(9, d[(i - s) >> 1] / st); } s = e; } return o;
}

export const LOD_SCENY = 0.35;
/** Dopasowanie układu głowy portretowej do kości głowy modelu: x_model = x_portret / S + T (twarzModelu, karty włosów, opaska). */
export const DOPAS_S = 0.9, DOPAS_T = new THREE.Vector3(0, 1.7736, 0.1379); // 2.1.20: głowa postaci 4K (oczy, nasada nosa); dawniej 0,8568 / (0,0005; 1,7764; 0,1336)
const geoOpaski = new WeakMap<Float32Array, Map<string, THREE.BufferGeometry>>();
/** 2.1.13: opaska na włosy modelu — TA SAMA siatka co na portrecie (wlosy/karty.siatkaOpaskiGlowy, ten sam pas co docisk kart włosów),
 *  ten sam materiał (faktura frotte), przyczepiana do kości głowy przez przyczepDoGlowy.
 *  `g` — sesja 5 (25.12): głowa postaci 4K (glowaKart4k), na której rosną karty włosów i która dociska je pod opaskę. Pas
 *  z głowy portretu (inna czaszka: wyższa, węższa) odstawał od głowy 4K jak obręcz z logo nad czołem. */
export function siatkaOpaskiModelu(rodzaj: "frotka" | "opaska", kolor: string, lekka = false, marka: string | null = null, g?: GlowaKart | null): THREE.Mesh {
  const d = g ? null : daneGlowy(), gl: GlowaKart = g ?? { base: d!.base, nBaza: d!.nBaza, idx: d!.idx, nSk: d!.grupy[0][1] };
  let mg = geoOpaski.get(gl.base); if (!mg) { mg = new Map(); geoOpaski.set(gl.base, mg); }
  let geo = mg.get(rodzaj);
  if (!geo) {
    const so = siatkaOpaskiGlowy(gl, rodzaj, 1);
    geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(so.base, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(so.uv, 2));
    geo.setIndex(new THREE.BufferAttribute(so.idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.userData.wspolna = true; mg.set(rodzaj, geo);
  }
  const m = new THREE.Mesh(geo, materialOpaskiGlowy(rodzaj, lekka)); (m.material as THREE.MeshStandardMaterial).color.set(kolor);
  ustawLogoOpaskiGlowy(m.material as THREE.Material, marka); // 2.1.14: logo marki butów (umowa osobista) — jak na portrecie
  m.name = "opaskaGlowy"; m.userData.czesc = "OpaskaGlowy"; m.renderOrder = 2; m.castShadow = false; return m;
}
/** siatkaOpaskiModelu w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function siatkaOpaskiModeluKroki(rodzaj: "frotka" | "opaska", kolor: string, lekka = false, marka: string | null = null, g?: GlowaKart | null): Promise<THREE.Mesh> {
  const d = g ? null : daneGlowy(), gl: GlowaKart = g ?? { base: d!.base, nBaza: d!.nBaza, idx: d!.idx, nSk: d!.grupy[0][1] };
  if (pora()) await oddechKroku(); let mg = geoOpaski.get(gl.base); if (pora()) await oddechKroku(); if (!mg) { if (pora()) await oddechKroku(); mg = new Map(); if (pora()) await oddechKroku(); geoOpaski.set(gl.base, mg); }
  if (pora()) await oddechKroku(); let geo = mg.get(rodzaj);
  if (pora()) await oddechKroku(); if (!geo) {
    if (pora()) await oddechKroku(); const so = (await siatkaOpaskiGlowyKroki(gl, rodzaj, 1));
    if (pora()) await oddechKroku(); geo = new THREE.BufferGeometry(); if (pora()) await oddechKroku(); geo.setAttribute("position", new THREE.BufferAttribute(so.base, 3)); if (pora()) await oddechKroku(); geo.setAttribute("uv", new THREE.BufferAttribute(so.uv, 2));
    if (pora()) await oddechKroku(); geo.setIndex(new THREE.BufferAttribute(so.idx, 1)); if (pora()) await oddechKroku(); geo.computeVertexNormals(); if (pora()) await oddechKroku(); geo.computeBoundingSphere(); if (pora()) await oddechKroku(); geo.userData.wspolna = true; if (pora()) await oddechKroku(); mg.set(rodzaj, geo);
  }
  if (pora()) await oddechKroku(); const m = new THREE.Mesh(geo, materialOpaskiGlowy(rodzaj, lekka)); if (pora()) await oddechKroku(); (m.material as THREE.MeshStandardMaterial).color.set(kolor);
  if (pora()) await oddechKroku(); ustawLogoOpaskiGlowy(m.material as THREE.Material, marka); // 2.1.14: logo marki butów (umowa osobista) — jak na portrecie
  if (pora()) await oddechKroku(); m.name = "opaskaGlowy"; if (pora()) await oddechKroku(); m.userData.czesc = "OpaskaGlowy"; if (pora()) await oddechKroku(); m.renderOrder = 2; if (pora()) await oddechKroku(); m.castShadow = false; if (pora()) await oddechKroku(); return m;
}
const geometrie = new Map<string, THREE.BufferGeometry>();
/** osobno, żeby domknięcie trzymało sam klucz, a nie tablice robocze fryzury */ const zapomnijFryzure = (k: string) => (): void => { geometrie.delete(k); };
((globalThis as { __naCzasMeczu?: Set<() => void> }).__naCzasMeczu ??= new Set()).add(() => { geometrie.clear(); glowy4kM.clear(); });
/** 2.3.0 (pamięć): po meczu znikają fryzury i kopie głów jego uczestników — bez tego każdy mecz zostawiał ok. 50 MB. Następna scena policzy tylko swoje. */
export function zwolnijFryzury(): void { for (const g of geometrie.values()) g.dispose(); geometrie.clear(); glowy4kM.clear(); doObrazka.clear(); zapomnijKarty(); }
// 2.3.0 (pamięć telefonu): włosy rosną na czaszce konkretnej osoby, więc każda ma własną siatkę (1–8 MB) i własną głowę (0,6 MB). Limit 80 sztuk nic nie dawał — lista zawodników w menu zostawiała setki MB.
// Obrazek z menu (awatar, zdjęcie stroju) jest zapisany na stałe, a jego włosy po narysowaniu nikomu nie są potrzebne: `wlosyDoObrazka` znaczy je w chwili liczenia, `zapomnijWlosyObrazkow` oddaje.
// Włosy, po które w międzyczasie sięgnęła inna scena (mecz, okno 360°), tracą znak i zostają.
const doObrazka = new Set<string>(); let liczyObrazek = false, gestoscObrazka = 0;
/** Kod `f` (bez czekania) liczy osobę do obrazka z menu. `gestosc` — znana z góry gęstość włosów (zbliżenie: 1), żeby nie liczyć najpierw rzadkich włosów z planu ogólnego. */
export function wlosyDoObrazka<T>(f: () => T, gestosc = 0): T { const p = liczyObrazek, g = gestoscObrazka; liczyObrazek = true; gestoscObrazka = gestosc; try { return f(); } finally { liczyObrazek = p; gestoscObrazka = g; } }
/** Oddaje włosy i głowy policzone do obrazków; `zostaw` — ile ostatnich wpisów poczeka (kolejne stroje tej samej osoby). */
export function zapomnijWlosyObrazkow(zostaw = 0): void { for (const k of [...doObrazka].slice(0, Math.max(0, doObrazka.size - zostaw))) { doObrazka.delete(k); const g = geometrie.get(k); if (g) { geometrie.delete(k); g.dispose(); } glowy4kM.delete(k); } }
const oznacz = (k: string, nowy: boolean): void => { if (!liczyObrazek) doObrazka.delete(k); else if (nowy || doObrazka.has(k)) { doObrazka.delete(k); doObrazka.add(k); } };

/** Czy model dostanie karty włosów (wtedy „czapka” modelu ma zostać przy czaszce). */
export function maKartyWScenie(p: ParametryTwarzy): boolean { return stylObjetosciowy(p.fryzura3d); }

let texModelu: THREE.Texture | null = null;
/** 2.11.1: atlas pasm dla MeshStandardMaterial modeli w scenach — w przestrzeni sRGB (płótno jest sRGB). Wspólny atlas portretu
 *  (twarz3d.teksturaWlosow, NoColorSpace — dane dla własnego shadera portretu) dawał w scenach wyblakły, rozjaśniony kolor włosów. */
export function teksturaWlosowModelu(): THREE.Texture | null {
  if (texModelu) return texModelu;
  const z = teksturaWlosow(); if (!z) return null;
  const t = new THREE.CanvasTexture(z.image as HTMLCanvasElement); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texModelu = t; return t;
}
/** 2.1.20: jasność kart krótkiej fryzury 4K (kolor wierzchołków) — dobrana pomiarem do farby włosów na skórze głowy */
const KOLOR_KROTKICH = 3.4;
let texModelu4k: THREE.Texture | null = null;
/** 2.1.20 (E2): atlas pasm postaci 4K (tekstura.atlasWlosow(3): 1152×768, podkład kosmyka, węższy zakres jasności nitek). */
export function teksturaWlosowModelu4k(): THREE.Texture | null {
  if (texModelu4k) return texModelu4k;
  const c = atlasWlosow(3); if (!c) return teksturaWlosowModelu();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texModelu4k = t; return t;
}
let texRdzenia4k: THREE.Texture | null = null;
/** 2.1.20 (E2 POWRÓT 1, pkt 4): rdzeń długiej fryzury — z atlasu 4K: alfa pasm rozmyta (okno ~11 px) i progowana: wnętrze każdej
 *  karty pełne (bez prześwitów tła między nitkami), brzegi karty (zewnętrzne ~10–15 %) puste — tam miękka alfa kart zewnętrznych. */
export function teksturaRdzenia4k(): THREE.Texture | null {
  if (texRdzenia4k) return texRdzenia4k;
  const src = atlasWlosow(3); if (!src) return null;
  const W = src.width, H = src.height, g = src.getContext("2d"); if (!g) return null;
  const d = g.getImageData(0, 0, W, H), A = new Float32Array(W * H), B = new Float32Array(W * H), R = 7;
  for (let i = 0; i < W * H; i++) A[i] = d.data[i * 4 + 3] / 255;
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x <= R; x++) s += A[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) { B[y * W + x] = s / (2 * R + 1); s += A[y * W + Math.min(W - 1, x + R + 1)] - A[y * W + Math.max(0, x - R)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y <= R; y++) s += B[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) { A[y * W + x] = s / (2 * R + 1); s += B[Math.min(H - 1, y + R + 1) * W + x] - B[Math.max(0, y - R) * W + x]; } }
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g2 = c.getContext("2d"); if (!g2) return null;
  const o = g2.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const pel = A[i] > 0.3 ? 255 : 0; o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = 165 + 0.29 * d.data[i * 4]; o.data[i * 4 + 3] = pel; } // głąb włosów: o połowę ciemniejsza od pasm, z ich rysunkiem (jednolite 150 dawało czarne kreski w jasnych i rudych włosach)
  g2.putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texRdzenia4k = t; if (naSrednim()) void skompresuj(t); /* „Średni”: 1,2 zamiast 4,7 MB; rdzeń jest pełny albo pusty, bez miękkich brzegów */ return t;
}
const glowy4k = new WeakMap<THREE.BufferGeometry, GlowaKart>();
/** 2.1.20 (sesja 5, E2): głowa postaci 4K dla generatora kart (karty.ts) w układzie głowy portretu (x_p = (x − T)·S): skóra głowy
 *  i czapka włosów (korzenie, mapa promieni czaszki) + barki koszulki (mapa wysokości ramion). Karty rosną z prawdziwej czaszki
 *  4K — bez pasm wiszących w powietrzu, wchodzących w twarz i ucho (dawniej: głowa portretu dopasowana tylko oczami). */
/** Sesja 5 (agent F): wagi morfów TOŻSAMOŚCI siatki skóry (kształt głowy, twarzy, uszu, szyi z DNA) — bez mimiki (e_, c_),
 *  „lysy” i „grzywka”. Do głowy kart po morfach (glowaKart4k z `wagi`): opaska, czapka zimowa i karty pod opaską na tej samej
 *  czaszce co widoczna skóra. `baza` — wagi z ustawTwarz (przed nałożeniem na siatkę); bez niej — bieżące wpływy siatki. */
export function wagiTozsamosci(skora: THREE.Mesh, baza?: Record<string, number>): number[] | undefined {
  const d = skora.morphTargetDictionary, inf = skora.morphTargetInfluences; if (!d || !inf || !skora.geometry.morphAttributes.position?.length) return undefined;
  const w = new Array<number>(inf.length).fill(0); let ile = 0;
  for (const [n, i] of Object.entries(d)) { if (/^(e_|c_)/.test(n) || n === "lysy" || n === "grzywka") continue; const v = baza ? baza[n] ?? 0 : inf[i] ?? 0; if (Math.abs(v) > 1e-4) { w[i] = v; ile++; } }
  return ile ? w : undefined;
}
const glowy4kM = new Map<string, GlowaKart>();
export function glowaKart4k(skora: THREE.Mesh, czapka?: THREE.Mesh, kosz?: THREE.Mesh, wagi?: number[]): GlowaKart | null {
  // agent F: głowa po morfach tożsamości osoby (kopia pozycji skóry + Σ waga × przesunięcie morfa) — morfy zwężają/poszerzają czaszkę
  // nawet o 1–1,5 cm z boku i z tyłu (pomiar: opaska na głowie spoczynkowej stała 10–15 mm nad skórą po morfach)
  const MA = wagi ? skora.geometry.morphAttributes.position : undefined;
  const kM = MA ? `${skora.geometry.uuid}|${wagi!.map((x) => x.toFixed(3)).join(",")}` : "";
  if (MA) { const zm = glowy4kM.get(kM); if (zm) { oznacz(kM, false); return zm; } } else { const z = glowy4k.get(skora.geometry); if (z) return z; }
  { const gs = glowaKartSzybko(skora, kosz, MA ? wagi : undefined, DOPAS_T, DOPAS_S, wUchu); if (gs) { if (MA) { glowy4kM.set(kM, gs); oznacz(kM, true); if (glowy4kM.size > 48) glowy4kM.delete(glowy4kM.keys().next().value as string); } else glowy4k.set(skora.geometry, gs); return gs; } }
  const pos: number[] = [], nor: number[] = [], ind: number[] = [], uch: number[] = [], ob = [9, -9, 9, -9];
  // 2.1.20 (sesja 5): mapa promieni czaszki i korzenie ze SKÓRY głowy — czapka 4K jest niewidoczna, a w pozie spoczynkowej (bez
  // morfa „lysy”, który dociska ją do czaszki) leży ~2 cm nad farbą: korzenie kart wisiały nad skórą („kask”)
  for (const m of [skora, kosz]) {
    if (!m) continue; const P = m.geometry.getAttribute("position"), N = m.geometry.getAttribute("normal"), I = m.geometry.getIndex(); if (!P || !N || !I) continue;
    const baza = pos.length / 3, mapa = new Map<number, number>();
    for (let t = 0; t < I.count; t += 3) {
      const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), yc = (P.getY(a) + P.getY(b) + P.getY(c)) / 3;
      if ((yc - DOPAS_T.y) * DOPAS_S < -0.26) continue; // tylko głowa, szyja i barki
      for (const v of [a, b, c]) { let k = mapa.get(v); if (k === undefined) { k = baza + mapa.size; mapa.set(v, k);
        let x = P.getX(v), y = P.getY(v), z = P.getZ(v); const sx = (x - DOPAS_T.x) * DOPAS_S, sy = (y - DOPAS_T.y) * DOPAS_S, sz = (z - DOPAS_T.z) * DOPAS_S, malz = m === skora && sx > 0.0745 && Math.hypot((sx - 0.077) / 0.021, (sy + 0.011) / 0.042, (sz + 0.08) / 0.031) < 1.15; uch.push(wUchu(sx, sy, sz) ? 1 : 0);
        if (MA && m === skora) for (let j = 0; j < MA.length; j++) { const f = wagi![j]; if (!f) continue; x += MA[j].getX(v) * f; y += MA[j].getY(v) * f; z += MA[j].getZ(v) * f; }
        if (malz) { const ky = (y - DOPAS_T.y) * DOPAS_S, kz = (z - DOPAS_T.z) * DOPAS_S; ob[0] = Math.min(ob[0], ky); ob[1] = Math.max(ob[1], ky); ob[2] = Math.min(ob[2], kz); ob[3] = Math.max(ob[3], kz); } pos.push((x - DOPAS_T.x) * DOPAS_S, (y - DOPAS_T.y) * DOPAS_S, (z - DOPAS_T.z) * DOPAS_S); nor.push(N.getX(v), N.getY(v), N.getZ(v)); } ind.push(k); }
    }
  }
  if (!ind.length || pos.length / 3 > 65535) return null;
  const g: GlowaKart = { base: Float32Array.from(pos), nBaza: Float32Array.from(nor), idx: Uint16Array.from(ind), nSk: ind.length, ucho: Uint8Array.from(uch), ...(ob[1] > ob[0] ? { obrysUcha: [(ob[0] + ob[1]) / 2, (ob[2] + ob[3]) / 2, (ob[1] - ob[0]) / 2, (ob[3] - ob[2]) / 2] as [number, number, number, number] } : {}) };
  if (MA) { glowy4kM.set(kM, g); oznacz(kM, true); if (glowy4kM.size > (urzadzenieMobilne() ? 8 : 48)) glowy4kM.delete(glowy4kM.keys().next().value as string); } else glowy4k.set(skora.geometry, g);
  return g;
}
/** glowaKart4k w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function glowaKart4kKroki(skora: THREE.Mesh, czapka?: THREE.Mesh, kosz?: THREE.Mesh, wagi?: number[]): Promise<GlowaKart | null> {
  // agent F: głowa po morfach tożsamości osoby (kopia pozycji skóry + Σ waga × przesunięcie morfa) — morfy zwężają/poszerzają czaszkę
  // nawet o 1–1,5 cm z boku i z tyłu (pomiar: opaska na głowie spoczynkowej stała 10–15 mm nad skórą po morfach)
  const MA = wagi ? skora.geometry.morphAttributes.position : undefined;
  if (pora()) await oddechKroku(); const kM = MA ? `${skora.geometry.uuid}|${wagi!.map((x) => x.toFixed(3)).join(",")}` : "";
  if (pora()) await oddechKroku(); if (MA) { if (pora()) await oddechKroku(); const zm = glowy4kM.get(kM); if (pora()) await oddechKroku(); if (zm) { if (pora()) await oddechKroku(); oznacz(kM, false); if (pora()) await oddechKroku(); return zm; } } else { if (pora()) await oddechKroku(); const z = glowy4k.get(skora.geometry); if (pora()) await oddechKroku(); if (z) return z; }
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const gs = glowaKartSzybko(skora, kosz, MA ? wagi : undefined, DOPAS_T, DOPAS_S, wUchu); if (pora()) await oddechKroku(); if (gs) { if (pora()) await oddechKroku(); if (MA) { if (pora()) await oddechKroku(); glowy4kM.set(kM, gs); if (pora()) await oddechKroku(); oznacz(kM, true); if (pora()) await oddechKroku(); if (glowy4kM.size > 48) glowy4kM.delete(glowy4kM.keys().next().value as string); } else glowy4k.set(skora.geometry, gs); if (pora()) await oddechKroku(); return gs; } }
  if (pora()) await oddechKroku(); const pos: number[] = [], nor: number[] = [], ind: number[] = [], uch: number[] = [], ob = [9, -9, 9, -9];
  // 2.1.20 (sesja 5): mapa promieni czaszki i korzenie ze SKÓRY głowy — czapka 4K jest niewidoczna, a w pozie spoczynkowej (bez
  // morfa „lysy”, który dociska ją do czaszki) leży ~2 cm nad farbą: korzenie kart wisiały nad skórą („kask”)
  if (pora()) await oddechKroku(); for (const m of [skora, kosz]) { if (poraP(kL33_)) await oddechKroku(); 
    if (!m) continue; if (poraP(kL28_)) await oddechKroku(); const P = m.geometry.getAttribute("position"), N = m.geometry.getAttribute("normal"), I = m.geometry.getIndex(); if (!P || !N || !I) continue;
    const baza = pos.length / 3, mapa = new Map<number, number>();
    if (poraP(kL32_)) await oddechKroku(); for (let t = 0; t < I.count; t += 3) { if (poraP(kL31_)) await oddechKroku(); 
      const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), yc = (P.getY(a) + P.getY(b) + P.getY(c)) / 3;
      if ((yc - DOPAS_T.y) * DOPAS_S < -0.26) continue; // tylko głowa, szyja i barki
      if (poraP(kL30_)) await oddechKroku(); for (const v of [a, b, c]) { if (poraP(kL29_)) await oddechKroku();  let k = mapa.get(v); if (k === undefined) { k = baza + mapa.size; mapa.set(v, k);
        let x = P.getX(v), y = P.getY(v), z = P.getZ(v); const sx = (x - DOPAS_T.x) * DOPAS_S, sy = (y - DOPAS_T.y) * DOPAS_S, sz = (z - DOPAS_T.z) * DOPAS_S, malz = m === skora && sx > 0.0745 && Math.hypot((sx - 0.077) / 0.021, (sy + 0.011) / 0.042, (sz + 0.08) / 0.031) < 1.15; uch.push(wUchu(sx, sy, sz) ? 1 : 0);
        if (MA && m === skora) for (let j = 0; j < MA.length; j++) { const f = wagi![j]; if (!f) continue; x += MA[j].getX(v) * f; y += MA[j].getY(v) * f; z += MA[j].getZ(v) * f; }
        if (malz) { const ky = (y - DOPAS_T.y) * DOPAS_S, kz = (z - DOPAS_T.z) * DOPAS_S; ob[0] = Math.min(ob[0], ky); ob[1] = Math.max(ob[1], ky); ob[2] = Math.min(ob[2], kz); ob[3] = Math.max(ob[3], kz); } pos.push((x - DOPAS_T.x) * DOPAS_S, (y - DOPAS_T.y) * DOPAS_S, (z - DOPAS_T.z) * DOPAS_S); nor.push(N.getX(v), N.getY(v), N.getZ(v)); } ind.push(k); }
    }
  }
  if (pora()) await oddechKroku(); if (!ind.length || pos.length / 3 > 65535) return null;
  if (pora()) await oddechKroku(); const g: GlowaKart = { base: Float32Array.from(pos), nBaza: Float32Array.from(nor), idx: Uint16Array.from(ind), nSk: ind.length, ucho: Uint8Array.from(uch), ...(ob[1] > ob[0] ? { obrysUcha: [(ob[0] + ob[1]) / 2, (ob[2] + ob[3]) / 2, (ob[1] - ob[0]) / 2, (ob[3] - ob[2]) / 2] as [number, number, number, number] } : {}) };
  if (pora()) await oddechKroku(); if (MA) { if (pora()) await oddechKroku(); glowy4kM.set(kM, g); if (pora()) await oddechKroku(); oznacz(kM, true); if (pora()) await oddechKroku(); if (glowy4kM.size > (urzadzenieMobilne() ? 8 : 48)) glowy4kM.delete(glowy4kM.keys().next().value as string); } else glowy4k.set(skora.geometry, g);
  if (pora()) await oddechKroku(); return g;
}
/** Ile pasmo wędruje za ruchem głowy (0 przy nasadzie, 1 na końcu długiego włosa): rozpuszczone całe, związane tylko ogon poniżej wiązania. */
function gietkosc(styl: string | null, t: number, y: number): number {
  if (styl === "kucyk" || styl === "warkocz") return Math.min(1, Math.max(0, (0.03 - y) / 0.16)); return styl && /^(dlugie|fale|krecone|bob|bobPodw)$/.test(styl) ? Math.pow(t, 1.7) * (styl.startsWith("bob") ? 0.45 : 1) : 0;
}
/** sesja 5 (tura 2): gęstsze, węższe karty krótkich fryzur z dłuższą górą — tylko profil 4K (ultra); inne profile bez zmian. */
function gesteCzubki4k(p: ParametryTwarzy): boolean { const pr = profilAktywny().profil; return (pr === "ultra" || pr === "wysoki") && kosmykowa(p); }
/** Szum z shadera twarzy (twarzModelu: h13t, szumT) policzony na procesorze — ten sam wzór, więc ten sam przebieg linii włosów. */
const uł = (v: number) => v - Math.floor(v), h13 = (x: number, y: number, z: number) => { let a = uł(x * 0.1031), b = uł(y * 0.1031), c = uł(z * 0.1031); const d = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32); a += d; b += d; c += d; return uł((a + b) * c); };
function szumT(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), g = (v: number) => v * v * (3 - 2 * v), u = g(x - X), v = g(y - Y), w = g(z - Z), m = (a: number, b: number, k: number) => a + (b - a) * k;
  return m(m(m(h13(X, Y, Z), h13(X + 1, Y, Z), u), m(h13(X, Y + 1, Z), h13(X + 1, Y + 1, Z), u), v), m(m(h13(X, Y, Z + 1), h13(X + 1, Y, Z + 1), u), m(h13(X, Y + 1, Z + 1), h13(X + 1, Y + 1, Z + 1), u), v), w);
}
/** fryzura z osobnych kosmyków (bez dredów, warkoczy i związanych) — w zbliżeniu wąskie kosmyki i loki 3D także na poziomie lekkim, tylko rzadziej */
const kosmykowa = (p: ParametryTwarzy) => !["dredy", "warkoczyki", "warkocz", "kok", "kokM", "kucyk"].includes(p.fryzura3d ?? "");
function karty4k(p: ParametryTwarzy, lod: number, g: GlowaKart): ReturnType<typeof kartyWlosow> | null {
  if (!jestStylemKart(p.fryzura3d)) return null;
  const dlug = p.fryzura >= 10 ? 1 : p.fryzura === 7 || p.fryzura === 2 ? 0.75 + p.dlugosc * 0.15 : 1; // jak twarz3d.kartyOsoby
  const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // korzenie nie na małżowinie 4K (maska portretu zna ucho głowy portretu — niżej i mniejsze): ta sama elipsoida co farba włosów
  const spiete = ["warkocz", "kok", "kokM", "kucyk"].includes(p.fryzura3d ?? ""); // grafika 4K: włosy spięte zaczynają się tuż przy małżowinie (dawniej goły pas nad uchem)
  const krF = jestKrotka(p.fryzura3d), kr = krF || /^(afro|afroK|dredy|warkoczyki)$/.test(p.fryzura3d ?? ""), [uy, uz, ur, ug] = g.obrysUcha ? [g.obrysUcha[0], g.obrysUcha[1], g.obrysUcha[2] + (spiete ? 0.0045 : 0.0125), g.obrysUcha[3] + (spiete ? 0.0045 : 0.009)] : /* krótkie: przy samym uchu tylko farba — nasady przy małżowinie sterczały w bok */ [-0.011, -0.08, spiete ? 0.0365 : 0.042, spiete ? 0.029 : 0.031], /* włosy od ok. 5 mm nad uchem tej osoby — stała strefa zostawiała u małych uszu łysy trójkąt */ ucho = (x: number, y: number, z2: number) => ss(spiete ? 0.98 : 1.0, spiete ? 1.2 : 1.22, Math.hypot((Math.abs(x) - 0.077) / 0.021, (y - uy) / ur, (z2 - uz) / ug));
  // 2.1.20 (E2): długie fryzury na czaszce 4K gęściej (×1,5) — rzadkie cienkie pasma z prześwitami dawały z bliska „makaron” (vs Gra B N10)
  const dlugaF = ["dlugie", "fale", "krecone", "bob", "bobPodw"].includes(p.fryzura3d ?? "") ? 1.5 : 1, gestK = p.fryzura3d === "krotkie" ? 2.2 : 1; // 2.1.20: krótkie na 4K gęściej (bez prześwitów skóry)
  // grafika 4K: zbliżenie (lod 1) — 4,5× więcej kosmyków szerokości 2–3 mm zamiast wstążek 8 mm: fryzura z włosów, nie z „liści”
  const wsk = spiete && lod > 0.55 ? 1 : 0, u4 = gesteCzubki4k(p) ? 1 : 0, bl = kosmykowa(p) && lod > 0.9 ? 1 : 0, sr = krF && lod > 0.5 && !bl ? 1 : 0; /* krótkie fryzury na planie średnim: dwa razy więcej pasm węższych o połowę — szerokie i krótkie karty wyglądały jak liście albo łuski */ // sesja 5 (tura 2): profil 4K — pasma krótkich fryzur węższe (×0,6) i gęstsze (×1,7): bez płaskich „wstążek” na czubku
  // linia czoła ta sama co w farbie skóry (te same wzory i szum co w twarzModelu, LINIA_W): karty zaczynały się na równym łuku i na czole robiła się prosta krawędź w ząbki
  const lc = krF ? liniaCzola(p) : null, liniaF = lc ? (x: number, y: number, z2: number, az: number) => ((szumT(x * 95, y * 95, z2 * 95) - 0.5) * 3.6 + (szumT(x * 290, y * 290, z2 * 290) - 0.5) * 2.2 + lc.szczyt * Math.exp(-((az / 14) ** 2)) - lc.rogi * Math.exp(-(((az - 37) / 12) ** 2))) * (Math.PI / 180) * (1 - ss(58, 75, az)) : undefined;
  const w = kartyWlosow(g, p.fryzura3d, { pasPrzod: p.fryzura3d === "krotkie" ? ((p as { zFarby?: boolean }).zFarby ? 0.09 : 0.07) : krF && p.fryzura3d !== "kreconeM" ? 0.11 /* dłuższa góra: farba linii włosów też zaczyna się niżej niż karty */ : 0, maska: (x, y, z2) => maskaWlosow(x, y, z2, p, !!g.obrysUcha, liniaF) * ucho(x, y, z2), ziarno: p.ziarno, gestosc: (p.gestosc ?? 1) * dlugaF * (dlugaF > 1 && lod < 0.5 ? 0.45 : 1) /* plan ogólny: długie włosy z mniejszej liczby szerszych pasm (17,7 tys. trójkątów na osobę to za dużo) */ * gestK * (bl ? (gestK > 1 ? 2.6 : 4.5) * (u4 ? 1 : 0.6) : u4 ? 1.7 * (sr ? 2.1 : 1) : wsk ? 2.2 : sr ? 1.6 : 1), kosmykiWaskie: !!bl, waskieUV: !!sr, linia4k: !!wsk, dlugosc: krF ? dlugoscKrotkiej(p) : dlug * (gestK > 1 ? 0.55 : 1), lod, opaska: p.opaska > 0, kosmyki: dlugaF > 1, czaszka4k: true, szerK: dlugaF > 1 && lod < 0.5 ? 1.45 : bl ? (u4 ? 0.3 : 0.4) : u4 ? (sr ? 0.28 : 0.6) : wsk ? 0.5 : sr ? 0.6 : 1 });
  return w; // surowe pasma (styczne, odległości, jasność) są potrzebne tylko do złożenia siatki — osobna pamięć na nie dublowała każdą fryzurę
}
/** karty4k w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function karty4kKroki(p: ParametryTwarzy, lod: number, g: GlowaKart): Promise<ReturnType<typeof kartyWlosow> | null> {
  if (!jestStylemKart(p.fryzura3d)) return null;
  if (pora()) await oddechKroku(); const dlug = p.fryzura >= 10 ? 1 : p.fryzura === 7 || p.fryzura === 2 ? 0.75 + p.dlugosc * 0.15 : 1; // jak twarz3d.kartyOsoby
  if (pora()) await oddechKroku(); const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // korzenie nie na małżowinie 4K (maska portretu zna ucho głowy portretu — niżej i mniejsze): ta sama elipsoida co farba włosów
  if (pora()) await oddechKroku(); const spiete = ["warkocz", "kok", "kokM", "kucyk"].includes(p.fryzura3d ?? ""); // grafika 4K: włosy spięte zaczynają się tuż przy małżowinie (dawniej goły pas nad uchem)
  if (pora()) await oddechKroku(); const krF = jestKrotka(p.fryzura3d), kr = krF || /^(afro|afroK|dredy|warkoczyki)$/.test(p.fryzura3d ?? ""), [uy, uz, ur, ug] = g.obrysUcha ? [g.obrysUcha[0], g.obrysUcha[1], g.obrysUcha[2] + (spiete ? 0.0045 : 0.0125), g.obrysUcha[3] + (spiete ? 0.0045 : 0.009)] : /* krótkie: przy samym uchu tylko farba — nasady przy małżowinie sterczały w bok */ [-0.011, -0.08, spiete ? 0.0365 : 0.042, spiete ? 0.029 : 0.031], /* włosy od ok. 5 mm nad uchem tej osoby — stała strefa zostawiała u małych uszu łysy trójkąt */ ucho = (x: number, y: number, z2: number) => ss(spiete ? 0.98 : 1.0, spiete ? 1.2 : 1.22, Math.hypot((Math.abs(x) - 0.077) / 0.021, (y - uy) / ur, (z2 - uz) / ug));
  // 2.1.20 (E2): długie fryzury na czaszce 4K gęściej (×1,5) — rzadkie cienkie pasma z prześwitami dawały z bliska „makaron” (vs Gra B N10)
  if (pora()) await oddechKroku(); const dlugaF = ["dlugie", "fale", "krecone", "bob", "bobPodw"].includes(p.fryzura3d ?? "") ? 1.5 : 1, gestK = p.fryzura3d === "krotkie" ? 2.2 : 1; // 2.1.20: krótkie na 4K gęściej (bez prześwitów skóry)
  // grafika 4K: zbliżenie (lod 1) — 4,5× więcej kosmyków szerokości 2–3 mm zamiast wstążek 8 mm: fryzura z włosów, nie z „liści”
  if (pora()) await oddechKroku(); const wsk = spiete && lod > 0.55 ? 1 : 0, u4 = gesteCzubki4k(p) ? 1 : 0, bl = kosmykowa(p) && lod > 0.9 ? 1 : 0, sr = krF && lod > 0.5 && !bl ? 1 : 0; /* krótkie fryzury na planie średnim: dwa razy więcej pasm węższych o połowę — szerokie i krótkie karty wyglądały jak liście albo łuski */ // sesja 5 (tura 2): profil 4K — pasma krótkich fryzur węższe (×0,6) i gęstsze (×1,7): bez płaskich „wstążek” na czubku
  // linia czoła ta sama co w farbie skóry (te same wzory i szum co w twarzModelu, LINIA_W): karty zaczynały się na równym łuku i na czole robiła się prosta krawędź w ząbki
  if (pora()) await oddechKroku(); const lc = krF ? liniaCzola(p) : null, liniaF = lc ? (x: number, y: number, z2: number, az: number) => ((szumT(x * 95, y * 95, z2 * 95) - 0.5) * 3.6 + (szumT(x * 290, y * 290, z2 * 290) - 0.5) * 2.2 + lc.szczyt * Math.exp(-((az / 14) ** 2)) - lc.rogi * Math.exp(-(((az - 37) / 12) ** 2))) * (Math.PI / 180) * (1 - ss(58, 75, az)) : undefined;
  if (pora()) await oddechKroku(); const w = (await kartyWlosowKroki(g, p.fryzura3d, { pasPrzod: p.fryzura3d === "krotkie" ? ((p as { zFarby?: boolean }).zFarby ? 0.09 : 0.07) : krF && p.fryzura3d !== "kreconeM" ? 0.11 /* dłuższa góra: farba linii włosów też zaczyna się niżej niż karty */ : 0, maska: (x, y, z2) => maskaWlosow(x, y, z2, p, !!g.obrysUcha, liniaF) * ucho(x, y, z2), ziarno: p.ziarno, gestosc: (p.gestosc ?? 1) * dlugaF * (dlugaF > 1 && lod < 0.5 ? 0.45 : 1) /* plan ogólny: długie włosy z mniejszej liczby szerszych pasm (17,7 tys. trójkątów na osobę to za dużo) */ * gestK * (bl ? (gestK > 1 ? 2.6 : 4.5) * (u4 ? 1 : 0.6) : u4 ? 1.7 * (sr ? 2.1 : 1) : wsk ? 2.2 : sr ? 1.6 : 1), kosmykiWaskie: !!bl, waskieUV: !!sr, linia4k: !!wsk, dlugosc: krF ? dlugoscKrotkiej(p) : dlug * (gestK > 1 ? 0.55 : 1), lod, opaska: p.opaska > 0, kosmyki: dlugaF > 1, czaszka4k: true, szerK: dlugaF > 1 && lod < 0.5 ? 1.45 : bl ? (u4 ? 0.3 : 0.4) : u4 ? (sr ? 0.28 : 0.6) : wsk ? 0.5 : sr ? 0.6 : 1 }));
  if (pora()) await oddechKroku(); return w; // surowe pasma (styczne, odległości, jasność) są potrzebne tylko do złożenia siatki — osobna pamięć na nie dublowała każdą fryzurę
}

/** Siatka kart włosów dla modelu (null — fryzura malowana). Geometria współdzielona (pamięć), materiał własny — do zwolnienia.
 *  `g4k` — głowa postaci 4K (glowaKart4k): karty na jej czaszce. */
export function siatkaWlosowModelu(p: ParametryTwarzy, kolor: THREE.Color, g4k?: GlowaKart | null): THREE.Mesh | null {
  // 2.1.20 (E2, włosy wg N10 — bez „kasku”): krótka fryzura na czaszce 4K też z kart (krótkie pasma nad farbą w jej kolorze,
  // miękki brzeg przy czole i skroniach); dawny model — tylko farba
  const krotkie4k = !!g4k && p.fryzura3d === "krotkie";
  if (!maKartyWScenie(p) && !krotkie4k) return null;
  const tex = g4k ? teksturaWlosowModelu4k() : teksturaWlosowModelu(); if (!tex) return null;
  const geo = geometriaWlosow(p, gestoscObrazka || LOD_SCENY, g4k); if (!geo) return null;
  // grafika 4K: głowa 4K — materiał włókien (material4k: atlas pasm, dwa połyski, siwizna włos po włosie); dawny model — jak dotąd
  const w4 = !!g4k && !!geo.getAttribute("tangent");
  const wzorL = w4 ? masaLokowStylu(p.fryzura3d) : null; if (wzorL) teksturaLokow(wzorL);
  const mat = w4 ? materialWlosow4k(new THREE.Color().setRGB(...barwaWlosow3D(p.wlosy), THREE.SRGBColorSpace), p.siwizna, tex, !!geo.getAttribute("color"), masaLokowStylu(p.fryzura3d))
    : new THREE.MeshPhysicalMaterial({ color: kolor, map: tex, alphaTest: 0.3, alphaToCoverage: true /* MSAA: miękkie końcówki zamiast zębów */, side: THREE.DoubleSide, roughness: 0.7, metalness: 0,
      vertexColors: !!geo.getAttribute("color"), envMapIntensity: 0.1, specularIntensity: 0.15, sheen: 0.35, sheenRoughness: 0.5, sheenColor: kolor.clone().multiplyScalar(1.8) }); // włos: słaby połysk dielektryka (bez szarych „odłamków”)
  mat.name = "WlosyKarty";
  const m = new THREE.Mesh(geo, mat); m.name = "wlosyKarty"; m.castShadow = false; m.receiveShadow = w4; m.userData.czesc = "WlosyKarty"; m.userData.styl = p.fryzura3d;
  // 2.1.20 (E2 POWRÓT 1, pkt 4): długie fryzury 4K — nieprzezroczysty rdzeń pod kartami (ta sama geometria, pełne wnętrza kart,
  // ciemniejszy jak głąb włosów, cofnięty polygonOffset): masa włosów bez prześwitów tła, miękka alfa tylko na brzegach (Gra B N10)
  const tR = g4k && ["dlugie", "fale", "krecone", "bob", "bobPodw"].includes(p.fryzura3d ?? "") ? teksturaRdzenia4k() : null;
  if (tR) {
    const mr = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...barwaWlosow3D(p.wlosy), THREE.SRGBColorSpace).lerp(new THREE.Color(0.36, 0.35, 0.34), Math.min(1, Math.max(0, p.siwizna))).multiplyScalar(0.88) /* ta sama barwa co pasma */, map: tR, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0,
      vertexColors: !!geo.getAttribute("color"), envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    mr.onBeforeCompile = (sh) => { sh.uniforms.uRuchW = (mat.userData.uRuch as { value: THREE.Vector3 } | undefined) ?? { value: new THREE.Vector3() }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uRuchW;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_COLOR\n{ float gi = color.b > 1.5 ? color.b - 2.0 : color.b; transformed += uRuchW * gi; transformed.y += dot(uRuchW, uRuchW) * gi * 3.0; }\n#endif\ntransformed -= normalize(normal) * 0.0016;"); sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.r;").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection; nonPerturbedNormal = normal;\n#endif").replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse = diffuseColor.rgb * dot(reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)), vec3(0.3, 0.6, 0.1)) * vec3(1.04, 1.0, 0.94);") /* bez zieleni odbitej od trawy, jak w pasmach */; }; mr.customProgramCacheKey = () => "wlosyRdzen-4"; // rdzeń idzie razem z kartami, 1,5 mm głębiej i w tym samym świetle: na równi z nimi wychodził z tyłu na wierzch jako czarny prostokąt
    mr.name = "WlosyRdzen"; const r = new THREE.Mesh(geo, mr); r.name = "wlosyRdzen"; r.castShadow = false; r.receiveShadow = false; r.renderOrder = -1; r.userData.czesc = "WlosyKarty"; m.add(r);
  }
  return m;
}
/** siatkaWlosowModelu w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function siatkaWlosowModeluKroki(p: ParametryTwarzy, kolor: THREE.Color, g4k?: GlowaKart | null): Promise<THREE.Mesh | null> {
  // 2.1.20 (E2, włosy wg N10 — bez „kasku”): krótka fryzura na czaszce 4K też z kart (krótkie pasma nad farbą w jej kolorze,
  // miękki brzeg przy czole i skroniach); dawny model — tylko farba
  const krotkie4k = !!g4k && p.fryzura3d === "krotkie";
  if (pora()) await oddechKroku(); if (!maKartyWScenie(p) && !krotkie4k) return null;
  if (pora()) await oddechKroku(); const tex = g4k ? teksturaWlosowModelu4k() : teksturaWlosowModelu(); if (pora()) await oddechKroku(); if (!tex) return null;
  if (pora()) await oddechKroku(); const geo = (await geometriaWlosowKroki(p, gestoscObrazka || LOD_SCENY, g4k)); if (pora()) await oddechKroku(); if (!geo) return null;
  // grafika 4K: głowa 4K — materiał włókien (material4k: atlas pasm, dwa połyski, siwizna włos po włosie); dawny model — jak dotąd
  if (pora()) await oddechKroku(); const w4 = !!g4k && !!geo.getAttribute("tangent");
  if (pora()) await oddechKroku(); const wzorL = w4 ? masaLokowStylu(p.fryzura3d) : null; if (pora()) await oddechKroku(); if (wzorL) (await teksturaLokowKroki(wzorL));
  if (pora()) await oddechKroku(); const mat = w4 ? materialWlosow4k(new THREE.Color().setRGB(...barwaWlosow3D(p.wlosy), THREE.SRGBColorSpace), p.siwizna, tex, !!geo.getAttribute("color"), masaLokowStylu(p.fryzura3d))
    : new THREE.MeshPhysicalMaterial({ color: kolor, map: tex, alphaTest: 0.3, alphaToCoverage: true /* MSAA: miękkie końcówki zamiast zębów */, side: THREE.DoubleSide, roughness: 0.7, metalness: 0,
      vertexColors: !!geo.getAttribute("color"), envMapIntensity: 0.1, specularIntensity: 0.15, sheen: 0.35, sheenRoughness: 0.5, sheenColor: kolor.clone().multiplyScalar(1.8) }); // włos: słaby połysk dielektryka (bez szarych „odłamków”)
  if (pora()) await oddechKroku(); mat.name = "WlosyKarty";
  if (pora()) await oddechKroku(); const m = new THREE.Mesh(geo, mat); if (pora()) await oddechKroku(); m.name = "wlosyKarty"; if (pora()) await oddechKroku(); m.castShadow = false; if (pora()) await oddechKroku(); m.receiveShadow = w4; if (pora()) await oddechKroku(); m.userData.czesc = "WlosyKarty"; if (pora()) await oddechKroku(); m.userData.styl = p.fryzura3d;
  // 2.1.20 (E2 POWRÓT 1, pkt 4): długie fryzury 4K — nieprzezroczysty rdzeń pod kartami (ta sama geometria, pełne wnętrza kart,
  // ciemniejszy jak głąb włosów, cofnięty polygonOffset): masa włosów bez prześwitów tła, miękka alfa tylko na brzegach (Gra B N10)
  if (pora()) await oddechKroku(); const tR = g4k && ["dlugie", "fale", "krecone", "bob", "bobPodw"].includes(p.fryzura3d ?? "") ? teksturaRdzenia4k() : null;
  if (pora()) await oddechKroku(); if (tR) {
    if (pora()) await oddechKroku(); const mr = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...barwaWlosow3D(p.wlosy), THREE.SRGBColorSpace).lerp(new THREE.Color(0.36, 0.35, 0.34), Math.min(1, Math.max(0, p.siwizna))).multiplyScalar(0.88) /* ta sama barwa co pasma */, map: tR, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0,
      vertexColors: !!geo.getAttribute("color"), envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    if (pora()) await oddechKroku(); mr.onBeforeCompile = (sh) => { sh.uniforms.uRuchW = (mat.userData.uRuch as { value: THREE.Vector3 } | undefined) ?? { value: new THREE.Vector3() }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uRuchW;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_COLOR\n{ float gi = color.b > 1.5 ? color.b - 2.0 : color.b; transformed += uRuchW * gi; transformed.y += dot(uRuchW, uRuchW) * gi * 3.0; }\n#endif\ntransformed -= normalize(normal) * 0.0016;"); sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.r;").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection; nonPerturbedNormal = normal;\n#endif").replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse = diffuseColor.rgb * dot(reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)), vec3(0.3, 0.6, 0.1)) * vec3(1.04, 1.0, 0.94);") /* bez zieleni odbitej od trawy, jak w pasmach */; }; if (pora()) await oddechKroku(); mr.customProgramCacheKey = () => "wlosyRdzen-4"; // rdzeń idzie razem z kartami, 1,5 mm głębiej i w tym samym świetle: na równi z nimi wychodził z tyłu na wierzch jako czarny prostokąt
    if (pora()) await oddechKroku(); mr.name = "WlosyRdzen"; if (pora()) await oddechKroku(); const r = new THREE.Mesh(geo, mr); if (pora()) await oddechKroku(); r.name = "wlosyRdzen"; if (pora()) await oddechKroku(); r.castShadow = false; if (pora()) await oddechKroku(); r.receiveShadow = false; if (pora()) await oddechKroku(); r.renderOrder = -1; if (pora()) await oddechKroku(); r.userData.czesc = "WlosyKarty"; if (pora()) await oddechKroku(); m.add(r);
  }
  if (pora()) await oddechKroku(); return m;
}

/** Czy karty włosów osoby w tej gęstości są już policzone (podmiana nic nie kosztuje). */
export const geometriaGotowa = (p: ParametryTwarzy, lod: number, g4k?: GlowaKart | (() => GlowaKart | null) | null): boolean => geometrie.has(kluczKart(p, lod) + (g4k ? "|4k" + (gesteCzubki4k(p) ? "u" : "") : ""));
/** Geometria kart włosów osoby w danym poziomie szczegółu (wspólna, w pamięci podręcznej). Zbliżenie twarzy (twarzMeczu) bierze
 *  `g4k` może być funkcją: głowa liczy się dopiero, gdy kart jeszcze nie ma (0,6 MB na osobę nie czeka w pamięci cały mecz).
 *  gęstość portretu (lod 1) — rzadkie, szerokie karty planu sceny z bliska wyglądają jak kolce. */
export function geometriaWlosow(p: ParametryTwarzy, lod: number, g4k?: GlowaKart | (() => GlowaKart | null) | null): THREE.BufferGeometry | null {
  const k = kluczKart(p, lod) + (g4k ? "|4k" + (gesteCzubki4k(p) ? "u" : "") : "");
  let geo = geometrie.get(k); if (geo) oznacz(k, false);
  if (!geo) {
    const gl = typeof g4k === "function" ? g4k() : g4k; if (g4k && !gl) return null; oznacz(k, true); const w = gl ? karty4k(p, lod, gl) : kartyOsoby(p, lod); if (!w || (!w.nV && !(g4k && jestKrotka(p.fryzura3d)))) return null;
    if (!w.nV) { geo = new THREE.BufferGeometry(); for (const [n, k] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3], ["tangent", 4]] as const) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(0), k)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.2); geometrie.set(k, geo); return geo; } // najkrótsze włosy: z daleka sama farba, siatka czeka na zbliżenie
    geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(w.base, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(w.uv, 2));
    // 2.1.20 (E2): głowa postaci 4K — ucho wyżej i większe niż na głowie portretu: karty z korzeniem przy uchu wisiały w powietrzu
    // obok małżowiny; trójkąty kart w strefie ucha 4K (układ portretu: środek ±0,077 / −0,011 / −0,080) odrzucone — tylko karty z głowy portretu (karty z czaszki 4K rosną na właściwej głowie)
    const ix = Array.from(w.idx), B = w.base, wUchu = (i: number) => !g4k && Math.hypot((Math.abs(B[i * 3]) - 0.077) / 0.026, (B[i * 3 + 1] + 0.011) / 0.05, (B[i * 3 + 2] + 0.08) / 0.036) < 1;
    const zost: number[] = []; for (let t = 0; t < ix.length; t += 3) if (!wUchu(ix[t]) && !wUchu(ix[t + 1]) && !wUchu(ix[t + 2])) zost.push(ix[t], ix[t + 1], ix[t + 2]);
    geo.setIndex(new THREE.BufferAttribute(w.nV > 65535 ? Uint32Array.from(zost) : Uint16Array.from(zost), 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    if (w.nor) geo.setAttribute("normal", new THREE.BufferAttribute(w.nor, 3));
    else if (g4k) { // 2.1.20 (E2): fryzura cieniowana jak jedna objętość — normalna promieniowa od środka czaszki (×0,75) + normalna karty;
      // same normalne cienkich kart dawały przypadkowe błyski pasm („słoma”), w Grze B (N10) włosy mają miękki gradient bryły
      const N = geo.getAttribute("normal") as THREE.BufferAttribute, v = new THREE.Vector3(), q = new THREE.Vector3();
      for (let i = 0; i < w.nV; i++) { q.set(B[i * 3], B[i * 3 + 1] - 0.012, B[i * 3 + 2] + 0.072).normalize(); v.set(N.getX(i), N.getY(i), N.getZ(i)); if (v.dot(q) < 0) v.negate(); v.multiplyScalar(0.25).addScaledVector(q, 0.75).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    }
    if (g4k && w.tan) { // 2.1.20: połysk anizotropowy wzdłuż pasma
      // sesja 5 (25.12): styczna prostopadła do normalnej (Gram–Schmidt). Normalna jest promieniowa (×0,75, wyżej), a pasma
      // odstające od czaszki (dredy, loki, kosmyki) mają styczną ~równoległą do niej: cross(normal, tangent) = 0 → normalize → NaN
      // w anizotropowym GGX — piksel NaN/Inf rozlany przez bloom w czarny albo biały prostokąt (zbliżenia, noc) i białe kropki we włosach
      const N = geo.getAttribute("normal") as THREE.BufferAttribute, T = new Float32Array(w.nV * 4), t = new THREE.Vector3(), n = new THREE.Vector3(), nas = odNasady(w);
      for (let i = 0; i < w.nV; i++) {
        n.set(N.getX(i), N.getY(i), N.getZ(i)); t.set(w.tan[i * 3], w.tan[i * 3 + 1], w.tan[i * 3 + 2]); t.addScaledVector(n, -t.dot(n));
        if (!(t.lengthSq() > 1e-4)) { t.set(0, 1, 0).addScaledVector(n, -n.y); if (t.lengthSq() < 1e-4) t.set(1, 0, 0).addScaledVector(n, -n.x); }
        t.normalize(); T[i * 4] = t.x; T[i * 4 + 1] = t.y; T[i * 4 + 2] = t.z; T[i * 4 + 3] = 1 + nas[i]; /* w: odległość od nasady (materialWlosow4k) */
      }
      geo.setAttribute("tangent", new THREE.BufferAttribute(T, 4));
    }
    if (w.t) { // 2.1.20 (E2): nasady ciemniejsze (cień w gęstwinie), końcówki jaśniejsze (słońce, rozjaśnienie) — kolor wierzchołków (WebGL i WebGPU)
      const c = new Float32Array(w.nV * 3);
      const spieteK = !!g4k && /^(kucyk|warkocz|kok|kokM)$/.test(p.fryzura3d ?? ""), krotkie = p.fryzura3d === "krotkie"; // 2.1.20: krótkie pasma przy samej skórze — kolor jak farba pod spodem (bez przyciemnienia „głębi” i nasad)
      for (let i = 0; i < w.nV; i++) { const t = w.t[i], dz = Math.min(1, Math.max(0, w.dist[i] / 0.022)), glab = krotkie ? 1 : 0.5 + 0.5 * dz * dz * (3 - 2 * dz); // 2.1.20: warstwy przy czaszce ciemniejsze (głębia fryzury — bez płaskiej „słomy”)
        // sesja 5 (24.12): przód głowy 4K (zaczes, grzywka — pasma przy czole) w świetle: bez cienia „gęstwiny” i ciemnych nasad,
        // końce jaśniejsze — z bliska ciemne końce kart nad czołem wyglądały jak przypalone klocki. Środek czaszki jak normalne (wyżej)
        let przod = 0, bokS = 0 /* upięte: boki i kark są od spodu ciemniejsze niż spłowiały wierzch; sąsiednie pasma różnią się jasnością nawet dwukrotnie (zdjęcia mężczyzn z kokiem) */; if (g4k && !krotkie) { const qx = B[i * 3], qy = B[i * 3 + 1] - 0.012, qz = B[i * 3 + 2] + 0.072, ql = Math.hypot(qx, qy, qz) || 1;
          const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
          przod = sm(0.3, 0.75, qz / ql) * (1 - sm(0.6, 0.9, qy / ql)); if (spieteK) bokS = 1 - sm(0.15, 0.7, qy / ql); }
        const nas = spieteK ? 0.74 + 0.14 * przod : 0.38 + 0.47 * przod, gl = spieteK ? 0.93 : glab + (1 - glab) * przod /* włosy zaczesane do gumki leżą płasko przy głowie i są w świetle — przyciemnione jak głąb gęstwiny dawały jasny przód i ciemnobrązowy tył u blondyna */, kon = Math.min(1, Math.max(0, (t - 0.5) / 0.5));
        if (w.nor && w.jas) { c[i * 3] = 1.05; c[i * 3 + 1] = 0.45 + 0.5 * w.jas[i]; c[i * 3 + 2] = 2 + (p.fryzura3d === "dredy" ? 0.9 * Math.pow(t, 1.6) : 0); continue; } // dredy i warkoczyki: pełna bryła (b = 2: bez wycinania alfą)
        if (w.dlP && w.dlP[i] <= -2) { const pw = -w.dlP[i] - 2; const gr = Math.min(1, w.dist[i] / 0.008); c[i * 3] = (0.40 + 0.72 * pw) * (0.72 + 0.28 * gr); c[i * 3 + 1] = gr; c[i * 3 + 2] = 4 + pw; continue; } // masa loków (lokiMasa.ts): wysokość powłoki 0–1 (głąb ciemna), g — grubość masy: przy jej brzegu wzór włosów rzednie
        if (w.jas && p.fryzura3d?.startsWith("afro")) { c[i * 3] = 0.5 + 0.6 * dz; c[i * 3 + 1] = w.jas[i]; c[i * 3 + 2] = w.dlP && w.dlP[i] < 0 ? 3 : 0; continue; } // afro: głąb ciemna, zewnętrzne sprężynki w świetle
        if (w.jas && w.dlP) { const dk = Math.min(1, Math.max(0, (w.dlP[i] - 0.007) / 0.016)), f = (1 - 0.34 * dk * (1 - Math.min(1, t / 0.5))) * (1 - 0.2 * dk * (1 - dz * dz * (3 - 2 * dz)) * (1 - 0.6 * przod)); c[i * 3] = f; c[i * 3 + 1] = w.jas[i]; c[i * 3 + 2] = Math.min(1, Math.max(0, (w.dlP[i] - 0.03) / 0.12)) * t * t * (/^(zaczes|undercut|przedzialek)$/.test(p.fryzura3d ?? "") ? 0.55 : 1); /* ułożone na żelu — ledwo drgają */ continue; } // krótkie boki w barwie farby pod nimi; w masie włosów na górze ciemniejsze nasady i głąb
        const f = krotkie ? KOLOR_KROTKICH : (nas + (1 - nas) * Math.min(1, t / 0.45) + 0.1 * Math.max(0, t - 0.6)) * gl * (1 + 0.3 * przod * kon * kon * (3 - 2 * kon)); c[i * 3] = f * (spieteK ? 1 - 0.20 * bokS : 1); c[i * 3 + 1] = spieteK ? Math.min(1.9, Math.max(-0.9, 0.5 + 3.2 * ((w.jas?.[i] ?? 0.5) - 0.5))) : g4k ? w.jas?.[i] ?? 0.5 : f; c[i * 3 + 2] = g4k ? gietkosc(p.fryzura3d, t, B[i * 3 + 1]) : f; }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    }
    geometrie.set(k, geo); { const G = globalThis as { __mecz3dTrwa?: boolean; __naKarte?: (g: THREE.BufferGeometry) => void }; if (G.__mecz3dTrwa) { geo.userData.zapomnij = zapomnijFryzure(k); setTimeout(geo.userData.zapomnij as () => void, 20000); /* osoba trzyma swoją fryzurę; portrety ze składów (1,2 MB każdy) nie zostają na cały mecz */ G.__naKarte?.(geo); } }
    if (geometrie.size > 80) { const [k0, g0] = geometrie.entries().next().value as [string, THREE.BufferGeometry]; geometrie.delete(k0); g0.dispose(); }
  }
  return geo;
}
/** geometriaWlosow w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function geometriaWlosowKroki(p: ParametryTwarzy, lod: number, g4k?: GlowaKart | (() => GlowaKart | null) | null): Promise<THREE.BufferGeometry | null> {
  const k = kluczKart(p, lod) + (g4k ? "|4k" + (gesteCzubki4k(p) ? "u" : "") : "");
  if (pora()) await oddechKroku(); let geo = geometrie.get(k); if (pora()) await oddechKroku(); if (geo) oznacz(k, false);
  if (pora()) await oddechKroku(); if (!geo) {
    if (pora()) await oddechKroku(); const gl = typeof g4k === "function" ? g4k() : g4k; if (pora()) await oddechKroku(); if (g4k && !gl) return null; if (pora()) await oddechKroku(); oznacz(k, true); if (pora()) await oddechKroku(); const w = gl ? (await karty4kKroki(p, lod, gl)) : kartyOsoby(p, lod); if (pora()) await oddechKroku(); if (!w || (!w.nV && !(g4k && jestKrotka(p.fryzura3d)))) return null;
    if (pora()) await oddechKroku(); if (!w.nV) { if (pora()) await oddechKroku(); geo = new THREE.BufferGeometry(); if (pora()) await oddechKroku(); for (const [n, k] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3], ["tangent", 4]] as const) { if (poraP(kL0_)) await oddechKroku(); geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(0), k)); } if (pora()) await oddechKroku(); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.2); if (pora()) await oddechKroku(); geometrie.set(k, geo); if (pora()) await oddechKroku(); return geo; } // najkrótsze włosy: z daleka sama farba, siatka czeka na zbliżenie
    if (pora()) await oddechKroku(); geo = new THREE.BufferGeometry();
    if (pora()) await oddechKroku(); geo.setAttribute("position", new THREE.BufferAttribute(w.base, 3)); if (pora()) await oddechKroku(); geo.setAttribute("uv", new THREE.BufferAttribute(w.uv, 2));
    // 2.1.20 (E2): głowa postaci 4K — ucho wyżej i większe niż na głowie portretu: karty z korzeniem przy uchu wisiały w powietrzu
    // obok małżowiny; trójkąty kart w strefie ucha 4K (układ portretu: środek ±0,077 / −0,011 / −0,080) odrzucone — tylko karty z głowy portretu (karty z czaszki 4K rosną na właściwej głowie)
    if (pora()) await oddechKroku(); const ix = Array.from(w.idx), B = w.base, wUchu = (i: number) => !g4k && Math.hypot((Math.abs(B[i * 3]) - 0.077) / 0.026, (B[i * 3 + 1] + 0.011) / 0.05, (B[i * 3 + 2] + 0.08) / 0.036) < 1;
    if (pora()) await oddechKroku(); const zost: number[] = []; if (pora()) await oddechKroku(); for (let t = 0; t < ix.length; t += 3) { if (poraP(kL1_)) await oddechKroku(); if (!wUchu(ix[t]) && !wUchu(ix[t + 1]) && !wUchu(ix[t + 2])) zost.push(ix[t], ix[t + 1], ix[t + 2]); }
    if (pora()) await oddechKroku(); geo.setIndex(new THREE.BufferAttribute(w.nV > 65535 ? Uint32Array.from(zost) : Uint16Array.from(zost), 1)); if (pora()) await oddechKroku(); geo.computeVertexNormals(); if (pora()) await oddechKroku(); geo.computeBoundingSphere();
    if (pora()) await oddechKroku(); if (w.nor) geo.setAttribute("normal", new THREE.BufferAttribute(w.nor, 3));
    else if (g4k) { // 2.1.20 (E2): fryzura cieniowana jak jedna objętość — normalna promieniowa od środka czaszki (×0,75) + normalna karty;
      // same normalne cienkich kart dawały przypadkowe błyski pasm („słoma”), w Grze B (N10) włosy mają miękki gradient bryły
      if (pora()) await oddechKroku(); const N = geo.getAttribute("normal") as THREE.BufferAttribute, v = new THREE.Vector3(), q = new THREE.Vector3();
      if (pora()) await oddechKroku(); for (let i = 0; i < w.nV; i++) { if (poraP(kL6_)) await oddechKroku();  q.set(B[i * 3], B[i * 3 + 1] - 0.012, B[i * 3 + 2] + 0.072).normalize(); if (poraP(kL2_)) await oddechKroku(); v.set(N.getX(i), N.getY(i), N.getZ(i)); if (poraP(kL3_)) await oddechKroku(); if (v.dot(q) < 0) v.negate(); if (poraP(kL4_)) await oddechKroku(); v.multiplyScalar(0.25).addScaledVector(q, 0.75).normalize(); if (poraP(kL5_)) await oddechKroku(); N.setXYZ(i, v.x, v.y, v.z); }
    }
    if (pora()) await oddechKroku(); if (g4k && w.tan) { // 2.1.20: połysk anizotropowy wzdłuż pasma
      // sesja 5 (25.12): styczna prostopadła do normalnej (Gram–Schmidt). Normalna jest promieniowa (×0,75, wyżej), a pasma
      // odstające od czaszki (dredy, loki, kosmyki) mają styczną ~równoległą do niej: cross(normal, tangent) = 0 → normalize → NaN
      // w anizotropowym GGX — piksel NaN/Inf rozlany przez bloom w czarny albo biały prostokąt (zbliżenia, noc) i białe kropki we włosach
      if (pora()) await oddechKroku(); const N = geo.getAttribute("normal") as THREE.BufferAttribute, T = new Float32Array(w.nV * 4), t = new THREE.Vector3(), n = new THREE.Vector3(), nas = odNasady(w);
      if (pora()) await oddechKroku(); for (let i = 0; i < w.nV; i++) { if (poraP(kL12_)) await oddechKroku(); 
        n.set(N.getX(i), N.getY(i), N.getZ(i)); if (poraP(kL7_)) await oddechKroku(); t.set(w.tan[i * 3], w.tan[i * 3 + 1], w.tan[i * 3 + 2]); if (poraP(kL8_)) await oddechKroku(); t.addScaledVector(n, -t.dot(n));
        if (poraP(kL10_)) await oddechKroku(); if (!(t.lengthSq() > 1e-4)) { t.set(0, 1, 0).addScaledVector(n, -n.y); if (poraP(kL9_)) await oddechKroku(); if (t.lengthSq() < 1e-4) t.set(1, 0, 0).addScaledVector(n, -n.x); }
        if (poraP(kL11_)) await oddechKroku(); t.normalize(); T[i * 4] = t.x; T[i * 4 + 1] = t.y; T[i * 4 + 2] = t.z; T[i * 4 + 3] = 1 + nas[i]; /* w: odległość od nasady (materialWlosow4k) */
      }
      if (pora()) await oddechKroku(); geo.setAttribute("tangent", new THREE.BufferAttribute(T, 4));
    }
    if (pora()) await oddechKroku(); if (w.t) { // 2.1.20 (E2): nasady ciemniejsze (cień w gęstwinie), końcówki jaśniejsze (słońce, rozjaśnienie) — kolor wierzchołków (WebGL i WebGPU)
      if (pora()) await oddechKroku(); const c = new Float32Array(w.nV * 3);
      if (pora()) await oddechKroku(); const spieteK = !!g4k && /^(kucyk|warkocz|kok|kokM)$/.test(p.fryzura3d ?? ""), krotkie = p.fryzura3d === "krotkie"; // 2.1.20: krótkie pasma przy samej skórze — kolor jak farba pod spodem (bez przyciemnienia „głębi” i nasad)
      if (pora()) await oddechKroku(); for (let i = 0; i < w.nV; i++) { if (poraP(kL27_)) await oddechKroku();  const t = w.t[i], dz = Math.min(1, Math.max(0, w.dist[i] / 0.022)), glab = krotkie ? 1 : 0.5 + 0.5 * dz * dz * (3 - 2 * dz); // 2.1.20: warstwy przy czaszce ciemniejsze (głębia fryzury — bez płaskiej „słomy”)
        // sesja 5 (24.12): przód głowy 4K (zaczes, grzywka — pasma przy czole) w świetle: bez cienia „gęstwiny” i ciemnych nasad,
        // końce jaśniejsze — z bliska ciemne końce kart nad czołem wyglądały jak przypalone klocki. Środek czaszki jak normalne (wyżej)
        let przod = 0, bokS = 0 /* upięte: boki i kark są od spodu ciemniejsze niż spłowiały wierzch; sąsiednie pasma różnią się jasnością nawet dwukrotnie (zdjęcia mężczyzn z kokiem) */; if (poraP(kL15_)) await oddechKroku(); if (g4k && !krotkie) { const qx = B[i * 3], qy = B[i * 3 + 1] - 0.012, qz = B[i * 3 + 2] + 0.072, ql = Math.hypot(qx, qy, qz) || 1;
          const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
          if (poraP(kL13_)) await oddechKroku(); przod = sm(0.3, 0.75, qz / ql) * (1 - sm(0.6, 0.9, qy / ql)); if (poraP(kL14_)) await oddechKroku(); if (spieteK) bokS = 1 - sm(0.15, 0.7, qy / ql); }
        if (poraP(kL16_)) await oddechKroku(); const nas = spieteK ? 0.74 + 0.14 * przod : 0.38 + 0.47 * przod, gl = spieteK ? 0.93 : glab + (1 - glab) * przod /* włosy zaczesane do gumki leżą płasko przy głowie i są w świetle — przyciemnione jak głąb gęstwiny dawały jasny przód i ciemnobrązowy tył u blondyna */, kon = Math.min(1, Math.max(0, (t - 0.5) / 0.5));
        if (poraP(kL18_)) await oddechKroku(); if (w.nor && w.jas) { c[i * 3] = 1.05; c[i * 3 + 1] = 0.45 + 0.5 * w.jas[i]; if (poraP(kL17_)) await oddechKroku(); c[i * 3 + 2] = 2 + (p.fryzura3d === "dredy" ? 0.9 * Math.pow(t, 1.6) : 0); continue; } // dredy i warkoczyki: pełna bryła (b = 2: bez wycinania alfą)
        if (poraP(kL20_)) await oddechKroku(); if (w.dlP && w.dlP[i] <= -2) { const pw = -w.dlP[i] - 2; if (poraP(kL19_)) await oddechKroku(); const gr = Math.min(1, w.dist[i] / 0.008); c[i * 3] = (0.40 + 0.72 * pw) * (0.72 + 0.28 * gr); c[i * 3 + 1] = gr; c[i * 3 + 2] = 4 + pw; continue; } // masa loków (lokiMasa.ts): wysokość powłoki 0–1 (głąb ciemna), g — grubość masy: przy jej brzegu wzór włosów rzednie
        if (poraP(kL21_)) await oddechKroku(); if (w.jas && p.fryzura3d?.startsWith("afro")) { c[i * 3] = 0.5 + 0.6 * dz; c[i * 3 + 1] = w.jas[i]; c[i * 3 + 2] = w.dlP && w.dlP[i] < 0 ? 3 : 0; continue; } // afro: głąb ciemna, zewnętrzne sprężynki w świetle
        if (poraP(kL23_)) await oddechKroku(); if (w.jas && w.dlP) { const dk = Math.min(1, Math.max(0, (w.dlP[i] - 0.007) / 0.016)), f = (1 - 0.34 * dk * (1 - Math.min(1, t / 0.5))) * (1 - 0.2 * dk * (1 - dz * dz * (3 - 2 * dz)) * (1 - 0.6 * przod)); c[i * 3] = f; c[i * 3 + 1] = w.jas[i]; if (poraP(kL22_)) await oddechKroku(); c[i * 3 + 2] = Math.min(1, Math.max(0, (w.dlP[i] - 0.03) / 0.12)) * t * t * (/^(zaczes|undercut|przedzialek)$/.test(p.fryzura3d ?? "") ? 0.55 : 1); /* ułożone na żelu — ledwo drgają */ continue; } // krótkie boki w barwie farby pod nimi; w masie włosów na górze ciemniejsze nasady i głąb
        if (poraP(kL24_)) await oddechKroku(); const f = krotkie ? KOLOR_KROTKICH : (nas + (1 - nas) * Math.min(1, t / 0.45) + 0.1 * Math.max(0, t - 0.6)) * gl * (1 + 0.3 * przod * kon * kon * (3 - 2 * kon)); c[i * 3] = f * (spieteK ? 1 - 0.20 * bokS : 1); if (poraP(kL25_)) await oddechKroku(); c[i * 3 + 1] = spieteK ? Math.min(1.9, Math.max(-0.9, 0.5 + 3.2 * ((w.jas?.[i] ?? 0.5) - 0.5))) : g4k ? w.jas?.[i] ?? 0.5 : f; if (poraP(kL26_)) await oddechKroku(); c[i * 3 + 2] = g4k ? gietkosc(p.fryzura3d, t, B[i * 3 + 1]) : f; }
      if (pora()) await oddechKroku(); geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    }
    if (pora()) await oddechKroku(); geometrie.set(k, geo); if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const G = globalThis as { __mecz3dTrwa?: boolean; __naKarte?: (g: THREE.BufferGeometry) => void }; if (pora()) await oddechKroku(); if (G.__mecz3dTrwa) { if (pora()) await oddechKroku(); geo.userData.zapomnij = zapomnijFryzure(k); if (pora()) await oddechKroku(); setTimeout(geo.userData.zapomnij as () => void, 20000); /* osoba trzyma swoją fryzurę; portrety ze składów (1,2 MB każdy) nie zostają na cały mecz */ if (pora()) await oddechKroku(); G.__naKarte?.(geo); } }
    if (pora()) await oddechKroku(); if (geometrie.size > 80) { if (pora()) await oddechKroku(); const [k0, g0] = geometrie.entries().next().value as [string, THREE.BufferGeometry]; if (pora()) await oddechKroku(); geometrie.delete(k0); if (pora()) await oddechKroku(); g0.dispose(); }
  }
  if (pora()) await oddechKroku(); return geo;
}

/** Przyczepia siatkę (w układzie głowy portretowej) do kości głowy modelu: x_model = x_portret / S + T (dopasowanie z twarzModelu). */
export function przyczepDoGlowy(root: THREE.Object3D, skora: THREE.Mesh | undefined, obj: THREE.Object3D, S: number, T: THREE.Vector3): boolean {
  const glowa = root.getObjectByName("head"); if (!glowa) return false;
  obj.scale.setScalar(1 / S); obj.position.copy(T); obj.quaternion.identity();
  const sm = skora as THREE.SkinnedMesh | undefined, ik = sm?.isSkinnedMesh ? sm.skeleton.bones.indexOf(glowa as THREE.Bone) : -1;
  if (sm && ik >= 0) { obj.updateMatrix(); glowa.add(obj); sm.skeleton.boneInverses[ik].clone().multiply(sm.bindMatrix).multiply(obj.matrix).decompose(obj.position, obj.quaternion, obj.scale); }
  else { root.add(obj); root.updateMatrixWorld(true); glowa.attach(obj); }
  return true;
}

/** Długie włosy i dredy za ruchem głowy: sprężyna z tłumieniem — końce zostają w tyle przy ruszaniu, dolatują przy hamowaniu, a przy pochyleniu głowy opadają w dół świata. Jeden wektor na osobę
 *  (układ głowy), przesunięcie w shaderze wierzchołków (material4k). Bez losowości: powtórka tej samej akcji wygląda tak samo. */
export interface RuchWlosow { klatka(dt: number): void }
const RUCHOME = /^(dlugie|fale|krecone|bob|bobPodw|kucyk|warkocz|dredy|undercut|zaczes|przedzialek)$/, _p = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
export function ruchWlosow(m: THREE.Mesh, glowa: THREE.Object3D): RuchWlosow | null {
  const u = (m.material as THREE.Material).userData.uRuch as { value: THREE.Vector3 } | undefined; if (!u || !RUCHOME.test(String(m.userData.styl))) return null;
  const pop = new THREE.Vector3(), v0 = new THREE.Vector3(), x = new THREE.Vector3(), vx = new THREE.Vector3(); let start = false;
  return { klatka(dt) {
    if (!(dt > 0)) return; const h = Math.min(dt, 0.05); glowa.getWorldPosition(_p); if (!start || _p.distanceToSquared(pop) > 1) { start = true; pop.copy(_p); v0.set(0, 0, 0); x.set(0, 0, 0); vx.set(0, 0, 0); u.value.set(0, 0, 0); return; } // cięcie, przeskok kamery albo osoby
    _w.subVectors(_p, pop).divideScalar(dt); pop.copy(_p); const ax = (_w.x - v0.x) / dt, ay = (_w.y - v0.y) / dt, az = (_w.z - v0.z) / dt; v0.lerp(_w, 1 - Math.exp(-dt * 14));
    const og = (a: number) => Math.max(-26, Math.min(26, a)); // bezwładność przeciw przyspieszeniu, opór powietrza przeciw prędkości, sprężyna i tłumienie
    vx.x += (-og(ax) * 0.55 - v0.x * 0.55 - x.x * 95) * h; vx.y += (-og(ay) * 0.4 - x.y * 120) * h; vx.z += (-og(az) * 0.55 - v0.z * 0.55 - x.z * 95) * h; vx.multiplyScalar(Math.exp(-h * 7)); x.addScaledVector(vx, h); if (x.length() > 0.075) x.setLength(0.075);
    glowa.getWorldQuaternion(_q).invert(); _w.set(0, -1, 0).applyQuaternion(_q); u.value.copy(x).applyQuaternion(_q); u.value.x += _w.x * 0.05; u.value.z += _w.z * 0.05; // ciężar: przy pochylonej głowie włosy wiszą w dół świata
  } };
}
