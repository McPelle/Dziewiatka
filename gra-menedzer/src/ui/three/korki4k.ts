// Korki postaci 4K (grafika 4K, etap 5): pięć brył buta wg kategorii linii z generatora korków (szybkość, kontrola, siła, komfort, klasyka) × wiązanie wg kroju
// (z przodu / bez sznurówek / z boku), kołnierz-skarpeta, podeszwy FG/SG/AG/MG/TF/IC, mapy cholewek (panele, szwy, okluzja) i mikrofaktura materiału z danych pary — własny projekt (scripts/postac4k/korki_model.py), bez skanów i bez wzorów prawdziwych marek. Zastępuje siatki
// butów z modelu bazowego RAZ po wczytaniu (korki3d.przebudujButy), kolory i wzór dalej daje generator korków z danych gry (KolorButow).
import { pora, oddechKroku, poraP, miejsce, petlaPo, mapaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce();
import * as THREE from "three";
import { polowaNaSlabym } from "../jakosc4k/pamiecKarty";
import type { ModelPodeszwy } from "../../engine/generatorKorkow/podeszwaModelu";
import type { Podeszwa } from "../../engine/generatorKorkow/typy";
import { zwezNosek, geometriaPodeszwy, podeszwaDomyslna } from "./podeszwy4k";
import { anizotropia4k, zarejestrujTeksture } from "../jakosc4k/tekstury3d";
import { ladujTeksture } from "../jakosc4k/ktx2";
import { profilAktywny } from "../jakosc4k/profil";
import { teksturaLogo } from "./teksturaLogo";
import { KORKI_4K, type CzescKorka, type KsztaltKorka } from "./zasoby/korkiDane";
import type { KolorButow } from "./korki3d";

const DL = 0.302, Z0 = -0.057, X0 = 0.2165; // długość kopyta, tył pięty i oś stopy w układzie modelu (jak w korki_pakuj.py)
/** z w układzie kopyta sprzed skrócenia noska (korki_model.skroc) — wzory i znaki leżą tam, gdzie w projekcie. */
const zKopyta = (z: number) => { const v = z - Z0; return v < 0.2 ? v : 0.2 + (v - 0.2) / 0.9; };
const bin = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Zrodlo { geo: THREE.BufferGeometry; lustro: Int32Array }
/** Najbliższy wierzchołek po drugiej stronie dawnej siatki (prawy but bierze morfy i wagi z prawej stopy). */
function lustroSiatki(g: THREE.BufferGeometry): Int32Array {
  const P = g.getAttribute("position"), n = P.count, mapa = new Map<string, number[]>(), kl = (x: number, y: number, z: number) => `${Math.round(x / 0.012)},${Math.round(y / 0.012)},${Math.round(z / 0.012)}`, w = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const k = kl(P.getX(i), P.getY(i), P.getZ(i)), l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); }
  for (let i = 0; i < n; i++) { const x = -P.getX(i), y = P.getY(i), z = P.getZ(i); let b = 9, j = i;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (const q of mapa.get(kl(x + a * 0.012, y + c * 0.012, z + d * 0.012)) ?? []) { const r = (P.getX(q) - x) ** 2 + (P.getY(q) - y) ** 2 + (P.getZ(q) - z) ** 2; if (r < b) { b = r; j = q; } }
    w[i] = j; }
  return w;
}
/** lustroSiatki w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function lustroSiatkiKroki(g: THREE.BufferGeometry): Promise<Int32Array> {
  const P = g.getAttribute("position"), n = P.count, mapa = new Map<string, number[]>(), kl = (x: number, y: number, z: number) => `${Math.round(x / 0.012)},${Math.round(y / 0.012)},${Math.round(z / 0.012)}`, w = new Int32Array(n).fill(-1);
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL35_)) await oddechKroku();  const k = kl(P.getX(i), P.getY(i), P.getZ(i)), l = mapa.get(k); if (poraP(kL34_)) await oddechKroku(); if (l) l.push(i); else mapa.set(k, [i]); }
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL37_)) await oddechKroku();  const x = -P.getX(i), y = P.getY(i), z = P.getZ(i); let b = 9, j = i;
    if (poraP(kL36_)) await oddechKroku(); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (const q of mapa.get(kl(x + a * 0.012, y + c * 0.012, z + d * 0.012)) ?? []) { const r = (P.getX(q) - x) ** 2 + (P.getY(q) - y) ** 2 + (P.getZ(q) - z) ** 2; if (r < b) { b = r; j = q; } }
    w[i] = j; }
  if (pora()) await oddechKroku(); return w;
}
/** Oba buty z danych lewego: odbicie, wagi (stopa → palce albo z dawnej siatki), morfy sylwetki z najbliższych wierzchołków dawnej siatki. */
function para(d: CzescKorka, zr: Zrodlo, kosci: Record<string, number>, zBall: number, wagiZeZrodla: boolean): THREE.BufferGeometry {
  const n = d.n, p = new Int16Array(bin(d.p)), o = new Int8Array(bin(d.o)), i0 = new Uint16Array(bin(d.i)), nb = new Uint16Array(bin(d.b)), uv = d.u ? new Uint16Array(bin(d.u)) : null, N2 = n * 2;
  const P = new Float32Array(N2 * 3), N = new Float32Array(N2 * 3), U = uv ? new Float32Array(N2 * 2) : null, B = new Float32Array(N2 * 4), J = new Uint16Array(N2 * 4), W = new Float32Array(N2 * 4), skad = new Int32Array(N2), g = new THREE.BufferGeometry();
  const sj = zr.geo.getAttribute("skinIndex"), sw = zr.geo.getAttribute("skinWeight");
  for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const k = s * n + i, m = s ? -1 : 1, x = p[i * 3] * 1e-5, y = p[i * 3 + 1] * 1e-5, z = p[i * 3 + 2] * 1e-5;
    P[k * 3] = x * m; P[k * 3 + 1] = y; P[k * 3 + 2] = z; N[k * 3] = (o[i * 3] / 127) * m; N[k * 3 + 1] = o[i * 3 + 1] / 127; N[k * 3 + 2] = o[i * 3 + 2] / 127; if (U && uv) { U[k * 2] = uv[i * 2] / 65535; U[k * 2 + 1] = uv[i * 2 + 1] / 65535; }
    B[k * 4] = zKopyta(z) / DL; B[k * 4 + 1] = (y - 0.0045) / 0.109; B[k * 4 + 2] = (x - X0) / 0.046; B[k * 4 + 3] = m; P[k * 3] = zwezNosek(x, z) * m; // t od pięty do noska, h od podeszwy, bok (+ zewnętrzny), stopa
    const q = s ? zr.lustro[nb[i]] : nb[i]; skad[k] = q;
    if (wagiZeZrodla) for (let c = 0; c < 4; c++) { J[k * 4 + c] = sj.getComponent(q, c); W[k * 4 + c] = sw.getComponent(q, c); }
    else { const w = sst(zBall - 0.036, zBall + 0.012, z), st = s ? "r" : "l"; J[k * 4] = kosci["foot_" + st] ?? 0; J[k * 4 + 1] = kosci["ball_" + st] ?? 0; W[k * 4] = 1 - w; W[k * 4 + 1] = w; } }
  const nt = i0.length, I = new Uint16Array(nt * 2), kol = d.kolki ?? 0; // odbicie: odwrócona kolejność; podeszwa: najpierw płyty obu butów, potem kołki
  const wpisz = (od: number, dl: number, gdzie: number, s: number) => { for (let t = 0; t < dl; t += 3) { const a = i0[od + t], b = i0[od + t + 1], c = i0[od + t + 2], v = s ? n : 0; I[gdzie + t] = a + v; I[gdzie + t + 1] = (s ? c : b) + v; I[gdzie + t + 2] = (s ? b : c) + v; } };
  if (kol) { wpisz(0, kol, 0, 0); wpisz(0, kol, kol, 1); wpisz(kol, nt - kol, kol * 2, 0); wpisz(kol, nt - kol, kol + nt, 1); g.addGroup(0, kol * 2, 0); g.addGroup(kol * 2, (nt - kol) * 2, 1); } else { wpisz(0, nt, 0, 0); wpisz(0, nt, nt, 1); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); if (U) g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aBut4", new THREE.BufferAttribute(B, 4));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const mp = zr.geo.morphAttributes.position; if (mp?.length) { let zero: THREE.BufferAttribute | null = null;
    g.morphAttributes.position = mp.map((a) => { let m = 0; const w = new Float32Array(N2 * 3); for (let k = 0; k < N2; k++) for (let c = 0; c < 3; c++) { const v = a.getComponent(skad[k], c); w[k * 3 + c] = v; m = Math.max(m, Math.abs(v)); } if (m > 1e-5) return new THREE.BufferAttribute(w, 3); return zero ??= new THREE.BufferAttribute(new Float32Array(N2 * 3), 3); }); g.morphTargetsRelative = zr.geo.morphTargetsRelative; }
  g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
/** para w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function paraKroki(d: CzescKorka, zr: Zrodlo, kosci: Record<string, number>, zBall: number, wagiZeZrodla: boolean): Promise<THREE.BufferGeometry> {
  const n = d.n, p = new Int16Array(bin(d.p)), o = new Int8Array(bin(d.o)), i0 = new Uint16Array(bin(d.i)), nb = new Uint16Array(bin(d.b)), uv = d.u ? new Uint16Array(bin(d.u)) : null, N2 = n * 2;
  if (pora()) await oddechKroku(); const P = new Float32Array(N2 * 3), N = new Float32Array(N2 * 3), U = uv ? new Float32Array(N2 * 2) : null, B = new Float32Array(N2 * 4), J = new Uint16Array(N2 * 4), W = new Float32Array(N2 * 4), skad = new Int32Array(N2), g = new THREE.BufferGeometry();
  if (pora()) await oddechKroku(); const sj = zr.geo.getAttribute("skinIndex"), sw = zr.geo.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { if (poraP(kL33_)) await oddechKroku();  const k = s * n + i, m = s ? -1 : 1, x = p[i * 3] * 1e-5, y = p[i * 3 + 1] * 1e-5, z = p[i * 3 + 2] * 1e-5;
    P[k * 3] = x * m; P[k * 3 + 1] = y; P[k * 3 + 2] = z; N[k * 3] = (o[i * 3] / 127) * m; N[k * 3 + 1] = o[i * 3 + 1] / 127; N[k * 3 + 2] = o[i * 3 + 2] / 127; if (U && uv) { U[k * 2] = uv[i * 2] / 65535; U[k * 2 + 1] = uv[i * 2 + 1] / 65535; }
    if (poraP(kL30_)) await oddechKroku(); B[k * 4] = zKopyta(z) / DL; B[k * 4 + 1] = (y - 0.0045) / 0.109; B[k * 4 + 2] = (x - X0) / 0.046; B[k * 4 + 3] = m; if (poraP(kL31_)) await oddechKroku(); P[k * 3] = zwezNosek(x, z) * m; // t od pięty do noska, h od podeszwy, bok (+ zewnętrzny), stopa
    const q = s ? zr.lustro[nb[i]] : nb[i]; skad[k] = q;
    if (poraP(kL32_)) await oddechKroku(); if (wagiZeZrodla) for (let c = 0; c < 4; c++) { J[k * 4 + c] = sj.getComponent(q, c); W[k * 4 + c] = sw.getComponent(q, c); }
    else { const w = sst(zBall - 0.036, zBall + 0.012, z), st = s ? "r" : "l"; J[k * 4] = kosci["foot_" + st] ?? 0; J[k * 4 + 1] = kosci["ball_" + st] ?? 0; W[k * 4] = 1 - w; W[k * 4 + 1] = w; } }
  if (pora()) await oddechKroku(); const nt = i0.length, I = new Uint16Array(nt * 2), kol = d.kolki ?? 0; // odbicie: odwrócona kolejność; podeszwa: najpierw płyty obu butów, potem kołki
  if (pora()) await oddechKroku(); const wpisz = (od: number, dl: number, gdzie: number, s: number) => { for (let t = 0; t < dl; t += 3) { const a = i0[od + t], b = i0[od + t + 1], c = i0[od + t + 2], v = s ? n : 0; I[gdzie + t] = a + v; I[gdzie + t + 1] = (s ? c : b) + v; I[gdzie + t + 2] = (s ? b : c) + v; } };
  if (pora()) await oddechKroku(); if (kol) { if (pora()) await oddechKroku(); wpisz(0, kol, 0, 0); if (pora()) await oddechKroku(); wpisz(0, kol, kol, 1); if (pora()) await oddechKroku(); wpisz(kol, nt - kol, kol * 2, 0); if (pora()) await oddechKroku(); wpisz(kol, nt - kol, kol + nt, 1); if (pora()) await oddechKroku(); g.addGroup(0, kol * 2, 0); if (pora()) await oddechKroku(); g.addGroup(kol * 2, (nt - kol) * 2, 1); } else { if (pora()) await oddechKroku(); wpisz(0, nt, 0, 0); if (pora()) await oddechKroku(); wpisz(0, nt, nt, 1); }
  if (pora()) await oddechKroku(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); if (pora()) await oddechKroku(); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); if (pora()) await oddechKroku(); if (U) g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); if (pora()) await oddechKroku(); g.setAttribute("aBut4", new THREE.BufferAttribute(B, 4));
  if (pora()) await oddechKroku(); g.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); if (pora()) await oddechKroku(); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); if (pora()) await oddechKroku(); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (pora()) await oddechKroku(); const mp = zr.geo.morphAttributes.position; if (pora()) await oddechKroku(); if (mp?.length) { if (pora()) await oddechKroku(); let zero: THREE.BufferAttribute | null = null;
    if (pora()) await oddechKroku(); g.morphAttributes.position = (await mapaPo(mp, (a) => { let m = 0; const w = new Float32Array(N2 * 3); for (let k = 0; k < N2; k++) for (let c = 0; c < 3; c++) { const v = a.getComponent(skad[k], c); w[k * 3 + c] = v; m = Math.max(m, Math.abs(v)); } if (m > 1e-5) return new THREE.BufferAttribute(w, 3); return zero ??= new THREE.BufferAttribute(new Float32Array(N2 * 3), 3); })); if (pora()) await oddechKroku(); g.morphTargetsRelative = zr.geo.morphTargetsRelative; }
  if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere(); if (pora()) await oddechKroku(); return g;
}

// ——— model buta z danych pary i jego kształty ———
const BRYLY = ["szybkosc", "kontrola", "sila", "komfort", "klasyka"] as const, LINIA_BRYLA = [0, 1, 2, 3, 4, 3, 3]; // kategorie linii: szybkosc, kontrola, sila, komfort, klasyka, budzet, dziecieca
export interface ModelButa { /** but ze skarpetą: brzeg cholewki i czubek języka ucięte pod dzianiną */ skarpeta?: boolean; bryla: number; nazwa: string; /** 0 syntetyk, 1 dzianina, 2 skóra, 3 skóra kangurza */ material: number; bezSznurowek: boolean }
/** Model 3D wprost z danych pary (kategoria linii, krój, materiał) — ten sam, co na karcie sprzętu; bez wzoru z generatora: stały wybór z kolorów pary. */
export function modelButa(k: Pick<KolorButow, "gorna" | "akcent" | "wzor" | "cywil">, cywil = !!k.cywil): ModelButa {
  const w = k.wzor, kroj = w?.kroj ?? 0; let h = 7; for (const z of `${k.gorna}|${k.akcent}|${w?.znak ?? ""}`) h = Math.imul(h ^ z.charCodeAt(0), 16777619) >>> 0;
  const material = cywil && !w ? 2 : w?.material != null && w.material >= 0 ? w.material : w?.wzor === 6 || kroj === 1 ? 1 : h % 3;
  let bryla = cywil && !w ? 3 + ((h >>> 3) & 1) : w?.linia != null && w.linia >= 0 ? LINIA_BRYLA[w.linia] ?? 3 : material >= 2 ? 4 : material === 1 ? 1 : [0, 2, 3][(h >>> 4) % 3];
  let nazwa: string = BRYLY[bryla] + (kroj === 2 ? "-bez" : kroj === 3 ? "-bok" : ""); if (!KORKI_4K.modele[nazwa]) { nazwa = kroj === 2 ? "kontrola-bez" : "szybkosc-bok"; bryla = kroj === 2 ? 1 : 0; } // zestaw spoza dziesięciu wzorów — najbliższy o tym samym kroju
  return { bryla, nazwa, material, bezSznurowek: kroj === 2, skarpeta: !!k.wzor?.skarpeta };
}
/** 2.2.0 UBIÓR (KB3): but niski przylega do skarpety — kopyto jest szersze od kostki, więc zapiętek odstawał o 5–8 mm od ścięgna, a język o 1 cm od podbicia. Obszycie, zapiętek i język (z węzłem
 *  sznurówek) idą ku osi kostki, najmocniej przy górnym brzegu, płynnie do zera niżej. Pomiar: scripts/ubior/test_przodStroju.ts; wielkości dobrane do skarpety modelu — MODEL.
 *  Wzór: but niski kończy się pod kostką albo na niej, kołnierz ze skarpetą tuż nad kością kostki, pięta w bucie się nie rusza (nike.com „How Should Nike Football Boots Fit?”, dickssportinggoods.com „Dynamic Fit Collar”). */
export function doSkarpety(x: number, y: number, z: number): [number, number] {
  const a = x - X0, b = z + 0.005, l = Math.hypot(a, b); if (l < 1e-4 || y < 0.045) return [0, 0]; const c = b / l, przod = sst(0.45, 0.88, c), tyl = sst(0.2, 0.9, -c);
  const ile = 0.0107 * przod * sst(0.084, 0.112, y) + (1 - przod) * (0.003 * sst(0.045, 0.074, y) + 0.0075 * tyl * sst(0.05, 0.086, y)); return [(-a / l) * ile, (-b / l) * ile];
}
type CzescButa = "cholewka" | "sznurowki" | "kolnierz" | "podeszwa";
const KSZTALTY = new WeakMap<THREE.BufferGeometry, { cz: CzescButa; wzor: THREE.BufferGeometry; pamiec: Map<string, THREE.BufferGeometry> }>();
const jakoWzor = (g: THREE.BufferGeometry, cz: CzescButa) => { KSZTALTY.set(g, { cz, wzor: g, pamiec: new Map() }); return g; };
/** Geometria części buta dla modelu pary: indeks, UV, wagi i morfy wspólne ze wzorcem, własne tylko położenia i normalne (raz na model, wspólne dla wszystkich osób). */
export function ksztaltButa(g: THREE.BufferGeometry, m: ModelButa, spod?: ModelPodeszwy): THREE.BufferGeometry {
  const q = KSZTALTY.get(g); if (!q) return g; if (q.cz === "podeszwa") return geometriaPodeszwy(q.wzor, spod ?? podeszwaDomyslna((g.userData.rodzajKorkow as Podeszwa | undefined) ?? "FG"), BRYLY[m.bryla], KORKI_4K.szer, zKopyta); const b = BRYLY[m.bryla], kl = m.nazwa, tnij = q.cz === "cholewka" && !!m.skarpeta && !!KORKI_4K.kolnierze[kl], kp = tnij ? kl + "|s" : kl; let w = q.pamiec.get(kp); if (w) return w;
  const wz = q.wzor, P0 = wz.getAttribute("position"), N2 = P0.count, n = N2 / 2, P = new Float32Array(N2 * 3), N = new Float32Array(N2 * 3), B = new Float32Array(N2 * 4);
  { const d: KsztaltKorka | undefined = q.cz === "cholewka" ? KORKI_4K.modele[kl] : q.cz === "sznurowki" ? KORKI_4K.sznurowki[kl] : KORKI_4K.kolnierze[kl] ?? KORKI_4K.kolnierze[b]; if (!d) return g; const p = new Int16Array(bin(d.p)), o = new Int8Array(bin(d.o));
    for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const k = s * n + i, z = s ? -1 : 1; P[k * 3] = p[i * 3] * 1e-5 * z; P[k * 3 + 1] = p[i * 3 + 1] * 1e-5; P[k * 3 + 2] = p[i * 3 + 2] * 1e-5; N[k * 3] = (o[i * 3] / 127) * z; N[k * 3 + 1] = o[i * 3 + 1] / 127; N[k * 3 + 2] = o[i * 3 + 2] / 127; } }
  if (tnij) { // skarpeta: wszystko nad linią cięcia (obszycie, podszewka, czubek języka) schodzi tuż pod powierzchnię — dzianina zaczyna się niżej i przechodzi nad nią bez rantu
    const C = KORKI_4K.skarpeta, uv = wz.getAttribute("uv"), f = m.bezSznurowek ? C.fb : C.f, gl = (x: number) => { const t = Math.max(0, Math.min(1, (x - C.w0) / (C.w1 - C.w0))); return t * t * (3 - 2 * t); };
    for (let c = 0; c < C.kol; c++) { const D = C.d + f * (1 - gl(Math.abs(uv.getX(c) - 0.5))), I = (r: number) => (r * C.kol + c) * 3; let r = C.rz - 1, s = 0, dl = 0; for (; r > 1; r--) { dl = Math.hypot(P[I(r)] - P[I(r - 1)], P[I(r) + 1] - P[I(r - 1) + 1], P[I(r) + 2] - P[I(r - 1) + 2]); if (s + dl >= D) break; s += dl; }
      const t = (D - s) / Math.max(1e-9, dl), X = [0, 1, 2].map((q) => P[I(r) + q] * (1 - t) + P[I(r - 1) + q] * t), Y = [0, 1, 2].map((q) => N[I(r - 1) + q]); for (let g = r; g < C.rz + 4; g++) for (let q = 0; q < 3; q++) for (let e = 0; e < 2; e++) { const k = I(g) + q + e * n * 3, z = e && q === 0 ? -1 : 1; P[k] = (X[q] - Y[q] * 0.0011 * Math.min(1, g - r + 0.4)) * z; N[k] = Y[q] * z; } } }
  if (!m.skarpeta && (q.cz === "cholewka" || q.cz === "sznurowki")) for (let i = 0; i < N2; i++) { const s = P[i * 3] < 0 ? -1 : 1, d = doSkarpety(P[i * 3] * s, P[i * 3 + 1], P[i * 3 + 2]); P[i * 3] += d[0] * s; P[i * 3 + 2] += d[1]; }
  for (let i = 0; i < N2; i++) { const s = P[i * 3] < 0 ? -1 : 1; B[i * 4] = zKopyta(P[i * 3 + 2]) / DL; B[i * 4 + 1] = (P[i * 3 + 1] - 0.0045) / 0.109; B[i * 4 + 2] = (P[i * 3] * s - X0) / 0.046; B[i * 4 + 3] = s; P[i * 3] = zwezNosek(P[i * 3] * s, P[i * 3 + 2]) * s; } // nosek zwężony po zapisaniu współrzędnych wzoru — barwy i znaki zostają na miejscu
  w = new THREE.BufferGeometry(); for (const a of ["uv", "skinIndex", "skinWeight"]) { const v = wz.getAttribute(a); if (v) w.setAttribute(a, v); } w.setAttribute("position", new THREE.BufferAttribute(P, 3)); w.setAttribute("normal", new THREE.BufferAttribute(N, 3)); w.setAttribute("aBut4", new THREE.BufferAttribute(B, 4));
  w.setIndex(wz.getIndex()); for (const gr of wz.groups) w.addGroup(gr.start, gr.count, gr.materialIndex); if (wz.morphAttributes.position) { w.morphAttributes.position = wz.morphAttributes.position; w.morphTargetsRelative = wz.morphTargetsRelative; } w.userData = { ...wz.userData, bryla: b }; w.computeBoundingBox(); w.computeBoundingSphere(); q.pamiec.set(kp, w); return w;
}

/** Wysokość brzegu cholewki nad podłożem w funkcji z (układ modelu); za językiem — nieskończoność (skarpeta z przodu w bucie). */
function brzeg(z: number): number { const f = ((z - Z0) / 0.142) * (KORKI_4K.brzeg.length - 1); if (f < 0) return KORKI_4K.brzeg[0]; const i = Math.floor(f), b = KORKI_4K.brzeg; return i >= b.length - 1 ? 0.1125 : b[i] + (b[i + 1] - b[i]) * (f - i); }

/** Podmiana butów w świeżo wczytanym modelu postaci 4K: cholewka, sznurówki, dzianinowy kołnierz, podeszwy; skarpeta ucięta wewnątrz buta;
 *  buty dalszych planów (StrojLod) — przerzedzona siatka tego samego buta. Zwraca false, gdy model ma inne siatki (zostają dawne buty). */
export function podmienButy(scena: THREE.Object3D, buty: THREE.SkinnedMesh, kosci: Record<string, number>, zBall: number, rodzaje: readonly string[]): boolean {
  const cz: Record<string, THREE.SkinnedMesh> = {}, lody: THREE.SkinnedMesh[] = [];
  scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; if (m.geometry.userData.scalone === "StrojLod") lody.push(m); else if ((m.geometry.userData.lod ?? 0) === 0) cz[(m.material as THREE.Material).name] = m; });
  const g0 = buty.geometry, sk = cz.Skarpety; if (g0.getAttribute("position").count !== 10184 || !sk) return false; // indeksy najbliższych wierzchołków są dla tej siatki
  const zb: Zrodlo = { geo: g0, lustro: lustroSiatki(g0) }, zs: Zrodlo = { geo: sk.geometry, lustro: lustroSiatki(sk.geometry) }, ud = g0.userData;
  const nowa = jakoWzor(para(KORKI_4K.wzor.cholewka, zb, kosci, zBall, false), "cholewka"); nowa.userData = { ...ud, korki3d: true, but4k: true }; buty.geometry = nowa;
  if (cz.Sznurowki) { const g = jakoWzor(para(KORKI_4K.wzor.sznurowki, zb, kosci, zBall, false), "sznurowki"); g.userData = { ...cz.Sznurowki.geometry.userData, but4k: true }; cz.Sznurowki.geometry = g; }
  if (cz.KolnierzButa) { const g = jakoWzor(para(KORKI_4K.wzor.kolnierz, zs, kosci, zBall, true), "kolnierz"); g.userData = { ...cz.KolnierzButa.geometry.userData, but4k: true }; cz.KolnierzButa.geometry = g; }
  const wzP = para(KORKI_4K.podeszwy.FG, zb, kosci, zBall, false); // jedna podeszwa wzorcowa (wagi, morfy); prawdziwą składa ksztaltButa z danych modelu
  for (const r of rodzaje) { const gr = jakoWzor(r === "FG" ? wzP : wzP.clone(), "podeszwa"); gr.userData = { ...gr.userData, rodzajKorkow: r }; const m = new THREE.SkinnedMesh(gr, [new THREE.MeshStandardMaterial({ name: "Podeszwa" }), new THREE.MeshStandardMaterial({ name: "Kolki" })]);
    m.name = "Korki" + r; m.userData.rodzajKorkow = r; m.castShadow = false; buty.parent!.add(m); m.bind(buty.skeleton, buty.bindMatrix); if (buty.morphTargetDictionary) { m.morphTargetDictionary = { ...buty.morphTargetDictionary }; m.morphTargetInfluences = [...(buty.morphTargetInfluences ?? [])]; } }
  { // skarpeta: bez części schowanej w bucie; reszta przy brzegu zwężona do wnętrza (rzadka siatka przebijała cholewkę przy kostce)
    const g = sk.geometry, P = g.getAttribute("position"), ind = g.index; if (ind) { const o: number[] = [], w = (i: number) => P.getY(i) < brzeg(P.getZ(i)) - 0.006; for (let t = 0; t < ind.count; t += 3) { const a = ind.getX(t), b = ind.getX(t + 1), c = ind.getX(t + 2); if (!(w(a) && w(b) && w(c))) o.push(a, b, c); } g.setIndex(o);
      const W = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const y = P.getY(i), p = wBucie(P.getX(i), y, P.getZ(i)); W[i * 3] = p[0]; W[i * 3 + 1] = y; W[i * 3 + 2] = p[1]; }
      g.setAttribute("position", new THREE.BufferAttribute(W, 3)); } }
  const fg = buty.parent!.children.find((x) => x.userData.rodzajKorkow === "FG") as THREE.SkinnedMesh | undefined; if (fg) { const pd = geometriaPodeszwy(wzP, podeszwaDomyslna("FG"), "kontrola", KORKI_4K.szer, zKopyta); for (const m of lody) butyLod(m, buty.geometry, pd, buty.skeleton); }
  return true;
}
/** podmienButy w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function podmienButyKroki(scena: THREE.Object3D, buty: THREE.SkinnedMesh, kosci: Record<string, number>, zBall: number, rodzaje: readonly string[]): Promise<boolean> {
  const cz: Record<string, THREE.SkinnedMesh> = {}, lody: THREE.SkinnedMesh[] = [];
  if (pora()) await oddechKroku(); scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; if (m.geometry.userData.scalone === "StrojLod") lody.push(m); else if ((m.geometry.userData.lod ?? 0) === 0) cz[(m.material as THREE.Material).name] = m; });
  if (pora()) await oddechKroku(); const g0 = buty.geometry, sk = cz.Skarpety; if (pora()) await oddechKroku(); if (g0.getAttribute("position").count !== 10184 || !sk) return false; // indeksy najbliższych wierzchołków są dla tej siatki
  if (pora()) await oddechKroku(); const zb: Zrodlo = { geo: g0, lustro: (await lustroSiatkiKroki(g0)) }, zs: Zrodlo = { geo: sk.geometry, lustro: (await lustroSiatkiKroki(sk.geometry)) }, ud = g0.userData;
  if (pora()) await oddechKroku(); const nowa = jakoWzor((await paraKroki(KORKI_4K.wzor.cholewka, zb, kosci, zBall, false)), "cholewka"); if (pora()) await oddechKroku(); nowa.userData = { ...ud, korki3d: true, but4k: true }; if (pora()) await oddechKroku(); buty.geometry = nowa;
  if (pora()) await oddechKroku(); if (cz.Sznurowki) { if (pora()) await oddechKroku(); const g = jakoWzor((await paraKroki(KORKI_4K.wzor.sznurowki, zb, kosci, zBall, false)), "sznurowki"); if (pora()) await oddechKroku(); g.userData = { ...cz.Sznurowki.geometry.userData, but4k: true }; if (pora()) await oddechKroku(); cz.Sznurowki.geometry = g; }
  if (pora()) await oddechKroku(); if (cz.KolnierzButa) { if (pora()) await oddechKroku(); const g = jakoWzor((await paraKroki(KORKI_4K.wzor.kolnierz, zs, kosci, zBall, true)), "kolnierz"); if (pora()) await oddechKroku(); g.userData = { ...cz.KolnierzButa.geometry.userData, but4k: true }; if (pora()) await oddechKroku(); cz.KolnierzButa.geometry = g; }
  if (pora()) await oddechKroku(); const wzP = (await paraKroki(KORKI_4K.podeszwy.FG, zb, kosci, zBall, false)); // jedna podeszwa wzorcowa (wagi, morfy); prawdziwą składa ksztaltButa z danych modelu
  if (pora()) await oddechKroku(); for (const r of rodzaje) { if (poraP(kL2_)) await oddechKroku();  const gr = jakoWzor(r === "FG" ? wzP : wzP.clone(), "podeszwa"); gr.userData = { ...gr.userData, rodzajKorkow: r }; const m = new THREE.SkinnedMesh(gr, [new THREE.MeshStandardMaterial({ name: "Podeszwa" }), new THREE.MeshStandardMaterial({ name: "Kolki" })]);
    m.name = "Korki" + r; m.userData.rodzajKorkow = r; m.castShadow = false; if (poraP(kL0_)) await oddechKroku(); buty.parent!.add(m); if (poraP(kL1_)) await oddechKroku(); m.bind(buty.skeleton, buty.bindMatrix); if (buty.morphTargetDictionary) { m.morphTargetDictionary = { ...buty.morphTargetDictionary }; m.morphTargetInfluences = [...(buty.morphTargetInfluences ?? [])]; } }
  if (pora()) await oddechKroku(); { // skarpeta: bez części schowanej w bucie; reszta przy brzegu zwężona do wnętrza (rzadka siatka przebijała cholewkę przy kostce)
    if (pora()) await oddechKroku(); const g = sk.geometry, P = g.getAttribute("position"), ind = g.index; if (pora()) await oddechKroku(); if (ind) { if (pora()) await oddechKroku(); const o: number[] = [], w = (i: number) => P.getY(i) < brzeg(P.getZ(i)) - 0.006; if (pora()) await oddechKroku(); for (let t = 0; t < ind.count; t += 3) { if (poraP(kL4_)) await oddechKroku();  const a = ind.getX(t), b = ind.getX(t + 1), c = ind.getX(t + 2); if (poraP(kL3_)) await oddechKroku(); if (!(w(a) && w(b) && w(c))) o.push(a, b, c); } if (pora()) await oddechKroku(); g.setIndex(o);
      if (pora()) await oddechKroku(); const W = new Float32Array(P.count * 3); if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL5_)) await oddechKroku();  const y = P.getY(i), p = wBucie(P.getX(i), y, P.getZ(i)); W[i * 3] = p[0]; W[i * 3 + 1] = y; W[i * 3 + 2] = p[1]; }
      if (pora()) await oddechKroku(); g.setAttribute("position", new THREE.BufferAttribute(W, 3)); } }
  if (pora()) await oddechKroku(); const fg = buty.parent!.children.find((x) => x.userData.rodzajKorkow === "FG") as THREE.SkinnedMesh | undefined; if (pora()) await oddechKroku(); if (fg) { if (pora()) await oddechKroku(); const pd = geometriaPodeszwy(wzP, podeszwaDomyslna("FG"), "kontrola", KORKI_4K.szer, zKopyta); if (pora()) await oddechKroku(); for (const m of lody) { if (poraP(kL6_)) await oddechKroku(); (await butyLodKroki(m, buty.geometry, pd, buty.skeleton)); } }
  if (pora()) await oddechKroku(); return true;
}
/** Buty planu średniego i ogólnego (scalony strój, _czesc 8 — cholewka, 12 — podeszwa): przerzedzona siatka nowego buta zamiast dawnej bryły; skarpeta (7)
 *  przy brzegu zwężona jak w pełnym modelu. Wierzchołki dopisane na końcu atrybutów, dawne trójkąty buta wyjęte z indeksu. */
function butyLod(m: THREE.SkinnedMesh, but: THREE.BufferGeometry, pod: THREE.BufferGeometry, szk: THREE.Skeleton): void {
  const g = m.geometry, c = g.getAttribute("_czesc"), P0 = g.getAttribute("position"), ix = g.getIndex(); if (!c || !ix || g.userData.but4k) return; const l2 = g.userData.lod === 2, nk = szk.bones.map((b) => Math.max(0, m.skeleton.bones.findIndex((x) => x.name === b.name)));
  const RZ = 29, KO = 41, w: { g: THREE.BufferGeometry; i: number; cz: number }[] = [], tr: number[] = [], b0 = P0.count, n1 = but.getAttribute("position").count / 2;
  const rz = l2 ? [0, 3, 8, 13, 19, 24] : [0, 2, 4, 7, 10, 13, 16, 19, 22, 24, 25], kl = l2 ? [0, 6, 13, 20, 27, 34, 40] : [0, 4, 7, 11, 15, 18, 20, 22, 25, 29, 33, 36, 40]; // rzędy od noska do kołnierza, kolumny dookoła (20 — grzbiet)
  for (let s = 0; s < 2; s++) { const o = b0 + w.length, q = s * n1; for (const r of rz) for (const k of kl) w.push({ g: but, i: q + r * KO + k, cz: 8 }); w.push({ g: but, i: q + RZ * KO, cz: 8 }); const K = kl.length, czub = o + rz.length * K;
    const t = (a: number, d: number, e: number) => { const A = s ? [a, e, d] : [a, d, e]; tr.push(...A); };
    for (let r = 0; r < rz.length - 1; r++) for (let k = 0; k < K - 1; k++) { const a = o + r * K + k, d = a + 1, e = a + K + 1, f = a + K; t(a, d, e); t(a, e, f); } for (let k = 0; k < K - 1; k++) t(czub, o + k + 1, o + k); }
  const M = 66, np = pod.getAttribute("position").count / 2, co = l2 ? 11 : 6, L = M / co, pr = l2 ? [1, 5, 8] : [1, 3, 5, 6, 8]; // rant, bok, krawędź, oś spodu
  for (let s = 0; s < 2; s++) { const o = b0 + w.length; for (const r of pr) for (let k = 0; k < L; k++) w.push({ g: pod, i: s * np + r * M + k * co, cz: 12 }); for (let r = 0; r < pr.length - 1; r++) for (let k = 0; k < L; k++) { const a = o + r * L + k, d = o + r * L + ((k + 1) % L), e = o + (r + 1) * L + ((k + 1) % L), f = o + (r + 1) * L + k; if (s) tr.push(a, e, d, a, f, e); else tr.push(a, d, e, a, e, f); } }
  const N = b0 + w.length, rozszerz = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, f: (x: (typeof w)[number], k: number) => number) => { const T = a.array.constructor as new (n: number) => THREE.TypedArray, v = new T(N * a.itemSize); for (let i = 0; i < b0; i++) for (let k = 0; k < a.itemSize; k++) v[i * a.itemSize + k] = (a as THREE.BufferAttribute).array[("data" in a ? (a.offset + i * a.data.stride) : i * a.itemSize) + k]; for (let j = 0; j < w.length; j++) for (let k = 0; k < a.itemSize; k++) v[(b0 + j) * a.itemSize + k] = f(w[j], k); return new THREE.BufferAttribute(v, a.itemSize, a.normalized); };
  for (const n of Object.keys(g.attributes)) { const a = g.attributes[n] as THREE.BufferAttribute, sk = a.normalized ? (a.array instanceof Uint8Array ? 255 : a.array instanceof Uint16Array ? 65535 : a.array instanceof Int8Array ? 127 : a.array instanceof Int16Array ? 32767 : 1) : 1;
    g.setAttribute(n, rozszerz(a, (x, k) => (n === "_czesc" ? x.cz : n === "skinIndex" ? nk[x.g.getAttribute("skinIndex").getComponent(x.i, k)] : n === "position" || n === "normal" || n === "skinWeight" ? x.g.getAttribute(n).getComponent(x.i, k) * sk : 0))); }
  for (const n of Object.keys(g.morphAttributes) as (keyof THREE.BufferGeometry["morphAttributes"])[]) g.morphAttributes[n] = g.morphAttributes[n]!.map((a) => rozszerz(a, () => 0)); // but nie zmienia się z budową ciała
  { const A = but.getAttribute("aBut4"), B = new Float32Array(N * 4); if (A) { w.forEach((x, j) => { if (x.cz === 8) for (let k = 0; k < 4; k++) B[(b0 + j) * 4 + k] = A.getComponent(x.i, k); }); g.userData.but4Lod = B; } } // położenie na bucie — kolor cholewki dalszych planów (kolorButaLod)
  const P = g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < b0; i++) if (Math.round(c.getX(i)) === 7) { const x = P.getX(i), y = P.getY(i), p = wBucie(x, y, P.getZ(i)), w = 1 - 0.12 * sst(-0.012, 0.004, brzeg(P.getZ(i)) - y), sr = (x < 0 ? -1 : 1) * (X0 + 0.0015), zr = Z0 + 0.0745 - 0.1 * (y - 0.09); P.setXYZ(i, sr + (p[0] - sr) * w, y, zr + (p[1] - zr) * w); }
  { const Nn = g.getAttribute("normal"), p = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), q = new THREE.Vector3(); // kierunek trójkątów z normalnych (lewy i prawy but)
    for (let t = 0; t < tr.length; t += 3) { n.set(0, 0, 0); for (let k = 0; k < 3; k++) { p[k].fromBufferAttribute(P, tr[t + k]); n.add(q.fromBufferAttribute(Nn as THREE.BufferAttribute, tr[t + k])); } if (p[1].sub(p[0]).cross(p[2].sub(p[0])).dot(n) < 0) { const v = tr[t + 1]; tr[t + 1] = tr[t + 2]; tr[t + 2] = v; } } }
  const id: number[] = []; for (let t = 0; t < ix.count; t += 3) { const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (v.every((i) => Math.round(c.getX(i)) === 8) || v.every((i) => Math.round(c.getX(i)) === 7 && P.getY(i) < brzeg(P.getZ(i)) - 0.006)) continue; id.push(...v); } id.push(...tr); g.setIndex(N > 65535 ? new THREE.BufferAttribute(Uint32Array.from(id), 1) : new THREE.BufferAttribute(Uint16Array.from(id), 1)); g.userData.but4k = true;
}
/** butyLod w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function butyLodKroki(m: THREE.SkinnedMesh, but: THREE.BufferGeometry, pod: THREE.BufferGeometry, szk: THREE.Skeleton): Promise<void> {
  const g = m.geometry, c = g.getAttribute("_czesc"), P0 = g.getAttribute("position"), ix = g.getIndex(); if (pora()) await oddechKroku(); if (!c || !ix || g.userData.but4k) return; if (pora()) await oddechKroku(); const l2 = g.userData.lod === 2, nk = szk.bones.map((b) => Math.max(0, m.skeleton.bones.findIndex((x) => x.name === b.name)));
  if (pora()) await oddechKroku(); const RZ = 29, KO = 41, w: { g: THREE.BufferGeometry; i: number; cz: number }[] = [], tr: number[] = [], b0 = P0.count, n1 = but.getAttribute("position").count / 2;
  if (pora()) await oddechKroku(); const rz = l2 ? [0, 3, 8, 13, 19, 24] : [0, 2, 4, 7, 10, 13, 16, 19, 22, 24, 25], kl = l2 ? [0, 6, 13, 20, 27, 34, 40] : [0, 4, 7, 11, 15, 18, 20, 22, 25, 29, 33, 36, 40]; // rzędy od noska do kołnierza, kolumny dookoła (20 — grzbiet)
  if (pora()) await oddechKroku(); for (let s = 0; s < 2; s++) { const o = b0 + w.length, q = s * n1; if (poraP(kL8_)) await oddechKroku(); for (const r of rz) { if (poraP(kL7_)) await oddechKroku(); for (const k of kl) w.push({ g: but, i: q + r * KO + k, cz: 8 }); } if (poraP(kL9_)) await oddechKroku(); w.push({ g: but, i: q + RZ * KO, cz: 8 }); const K = kl.length, czub = o + rz.length * K;
    const t = (a: number, d: number, e: number) => { const A = s ? [a, e, d] : [a, d, e]; tr.push(...A); };
    if (poraP(kL11_)) await oddechKroku(); for (let r = 0; r < rz.length - 1; r++) { if (poraP(kL10_)) await oddechKroku(); for (let k = 0; k < K - 1; k++) { const a = o + r * K + k, d = a + 1, e = a + K + 1, f = a + K; t(a, d, e); t(a, e, f); } } if (poraP(kL12_)) await oddechKroku(); for (let k = 0; k < K - 1; k++) t(czub, o + k + 1, o + k); }
  if (pora()) await oddechKroku(); const M = 66, np = pod.getAttribute("position").count / 2, co = l2 ? 11 : 6, L = M / co, pr = l2 ? [1, 5, 8] : [1, 3, 5, 6, 8]; // rant, bok, krawędź, oś spodu
  if (pora()) await oddechKroku(); for (let s = 0; s < 2; s++) { const o = b0 + w.length; if (poraP(kL14_)) await oddechKroku(); for (const r of pr) { if (poraP(kL13_)) await oddechKroku(); for (let k = 0; k < L; k++) w.push({ g: pod, i: s * np + r * M + k * co, cz: 12 }); } if (poraP(kL16_)) await oddechKroku(); for (let r = 0; r < pr.length - 1; r++) { if (poraP(kL15_)) await oddechKroku(); for (let k = 0; k < L; k++) { const a = o + r * L + k, d = o + r * L + ((k + 1) % L), e = o + (r + 1) * L + ((k + 1) % L), f = o + (r + 1) * L + k; if (s) tr.push(a, e, d, a, f, e); else tr.push(a, d, e, a, e, f); } } }
  if (pora()) await oddechKroku(); const N = b0 + w.length, rozszerz = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, f: (x: (typeof w)[number], k: number) => number) => { const T = a.array.constructor as new (n: number) => THREE.TypedArray, v = new T(N * a.itemSize); for (let i = 0; i < b0; i++) for (let k = 0; k < a.itemSize; k++) v[i * a.itemSize + k] = (a as THREE.BufferAttribute).array[("data" in a ? (a.offset + i * a.data.stride) : i * a.itemSize) + k]; for (let j = 0; j < w.length; j++) for (let k = 0; k < a.itemSize; k++) v[(b0 + j) * a.itemSize + k] = f(w[j], k); return new THREE.BufferAttribute(v, a.itemSize, a.normalized); };
  if (pora()) await oddechKroku(); for (const n of Object.keys(g.attributes)) { if (poraP(kL18_)) await oddechKroku();  const a = g.attributes[n] as THREE.BufferAttribute, sk = a.normalized ? (a.array instanceof Uint8Array ? 255 : a.array instanceof Uint16Array ? 65535 : a.array instanceof Int8Array ? 127 : a.array instanceof Int16Array ? 32767 : 1) : 1;
    if (poraP(kL17_)) await oddechKroku(); g.setAttribute(n, rozszerz(a, (x, k) => (n === "_czesc" ? x.cz : n === "skinIndex" ? nk[x.g.getAttribute("skinIndex").getComponent(x.i, k)] : n === "position" || n === "normal" || n === "skinWeight" ? x.g.getAttribute(n).getComponent(x.i, k) * sk : 0))); }
  if (pora()) await oddechKroku(); for (const n of Object.keys(g.morphAttributes) as (keyof THREE.BufferGeometry["morphAttributes"])[]) { if (poraP(kL19_)) await oddechKroku(); g.morphAttributes[n] = g.morphAttributes[n]!.map((a) => rozszerz(a, () => 0)); } // but nie zmienia się z budową ciała
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const A = but.getAttribute("aBut4"), B = new Float32Array(N * 4); if (pora()) await oddechKroku(); if (A) { if (pora()) await oddechKroku(); (await petlaPo(w, (x, j) => { if (x.cz === 8) for (let k = 0; k < 4; k++) B[(b0 + j) * 4 + k] = A.getComponent(x.i, k); }, kL20_)); if (pora()) await oddechKroku(); g.userData.but4Lod = B; } } // położenie na bucie — kolor cholewki dalszych planów (kolorButaLod)
  if (pora()) await oddechKroku(); const P = g.getAttribute("position") as THREE.BufferAttribute; if (pora()) await oddechKroku(); for (let i = 0; i < b0; i++) { if (poraP(kL22_)) await oddechKroku(); if (Math.round(c.getX(i)) === 7) { const x = P.getX(i), y = P.getY(i), p = wBucie(x, y, P.getZ(i)), w = 1 - 0.12 * sst(-0.012, 0.004, brzeg(P.getZ(i)) - y), sr = (x < 0 ? -1 : 1) * (X0 + 0.0015), zr = Z0 + 0.0745 - 0.1 * (y - 0.09); if (poraP(kL21_)) await oddechKroku(); P.setXYZ(i, sr + (p[0] - sr) * w, y, zr + (p[1] - zr) * w); } }
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const Nn = g.getAttribute("normal"), p = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), q = new THREE.Vector3(); // kierunek trójkątów z normalnych (lewy i prawy but)
    if (pora()) await oddechKroku(); for (let t = 0; t < tr.length; t += 3) { if (poraP(kL26_)) await oddechKroku();  n.set(0, 0, 0); if (poraP(kL24_)) await oddechKroku(); for (let k = 0; k < 3; k++) { p[k].fromBufferAttribute(P, tr[t + k]); if (poraP(kL23_)) await oddechKroku(); n.add(q.fromBufferAttribute(Nn as THREE.BufferAttribute, tr[t + k])); } if (poraP(kL25_)) await oddechKroku(); if (p[1].sub(p[0]).cross(p[2].sub(p[0])).dot(n) < 0) { const v = tr[t + 1]; tr[t + 1] = tr[t + 2]; tr[t + 2] = v; } } }
  if (pora()) await oddechKroku(); const id: number[] = []; if (pora()) await oddechKroku(); for (let t = 0; t < ix.count; t += 3) { if (poraP(kL29_)) await oddechKroku();  const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (poraP(kL27_)) await oddechKroku(); if (v.every((i) => Math.round(c.getX(i)) === 8) || v.every((i) => Math.round(c.getX(i)) === 7 && P.getY(i) < brzeg(P.getZ(i)) - 0.006)) continue; if (poraP(kL28_)) await oddechKroku(); id.push(...v); } if (pora()) await oddechKroku(); id.push(...tr); if (pora()) await oddechKroku(); g.setIndex(N > 65535 ? new THREE.BufferAttribute(Uint32Array.from(id), 1) : new THREE.BufferAttribute(Uint16Array.from(id), 1)); if (pora()) await oddechKroku(); g.userData.but4k = true;
}
/** Skarpeta przy brzegu buta i niżej: zwężona do wnętrza cholewki (z przodu mocniej — język). Zwraca [x, z]. */
function wBucie(x: number, y: number, z: number): [number, number] {
  const s = x < 0 ? -1 : 1, d = brzeg(z) - y, f = 1 - 0.07 * sst(-0.030, -0.004, d) - 0.2 * sst(0.003, 0.026, d) - 0.07 * sst(-0.014, 0.0, d) * sst(0.085, 0.125, z - Z0), cx = X0 + 0.0015, cz = Z0 + 0.0745 - 0.1 * (y - 0.09); return [s * (cx + (x * s - cx) * f), cz + (z - cz) * f];
}

// ——— mapy cholewek ———
interface Mapy { n: { value: THREE.Texture }; m: { value: THREE.Texture }; gotowe: { value: number }; stan: number }
const mapy = new Map<string, Mapy>(); let dane: Promise<Record<string, string>> | null = null;
const pusta = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
function ustaw(t: THREE.Texture, nazwa: string): THREE.Texture { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, anizotropia4k()); t.userData.wspolna = true; t.needsUpdate = true; zarejestrujTeksture(t, { nazwa, scena: "wspolne" }); return t; }
function mapyCholewki(r: string): Mapy {
  let m = mapy.get(r); if (m) return m; const w: Mapy = { n: { value: pusta(128, 128, 255) }, m: { value: pusta(0, 0, 0) }, gotowe: { value: 0 }, stan: 0 }; mapy.set(r, w); m = w;
  dane ??= import("./zasoby/korkiMapyDane").then((x) => x.KORKI_MAPY);
  void dane.then(async (d) => { const l = async (k: string) => { const t0 = await new THREE.TextureLoader().loadAsync(d[`${r}-${k}`]), t = k === "n" ? polowaNaSlabym(t0) : t0; t.flipY = false; return ustaw(t, `but-${r}-${k}`); }; const [a, b] = await Promise.all([l("n"), l("m")]); if (w.stan < 1) { w.n.value = a; w.m.value = b; w.stan = 1; } w.gotowe.value = 1; }).catch(() => { dane = null; });
  return m;
}
/** Mapy 1024 px z pliku (KTX2 / WebP) na wysokim poziomie — przy pierwszej kompilacji materiału. */
function ulepsz(r: string, renderer: THREE.WebGLRenderer | undefined): void {
  const w = mapy.get(r), p = profilAktywny().profil; if (!w || w.stan >= 2 || !renderer || (p !== "wysoki" && p !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return; w.stan = 2;
  for (const k of ["n", "m"] as const) void ladujTeksture({ ktx2: `3d/tekstury/korki/but-${r}-${k}.ktx2`, zapas: `3d/tekstury/korki/but-${r}-${k}.webp` }, renderer, { srgb: false, scena: "wspolne", nazwa: `but-${r}-${k}-1k` }).then((t) => { if (!(t as THREE.CompressedTexture).isCompressedTexture) t.flipY = false; w[k].value = ustaw(t, `but-${r}-${k}-1k`); w.gotowe.value = 1; }).catch(() => { /* zostaje wersja z paczki */ });
}
// ——— mikrofaktura materiału (jedna mała tekstura na materiał, układ w milimetrach na bucie): RG — nachylenia materiału, BA — zamszu ———
const MIKRO = new Map<number, THREE.DataTexture>(), MM = 16.8; // bok kafla (mm)
function mikrofaktura(mat: number): THREE.DataTexture {
  let t = MIKRO.get(mat); if (t) return t; const R = 128, px = MM / R, h1 = new Float32Array(R * R), h2 = new Float32Array(R * R), los = (a: number, b: number, c: number) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const szum = (u: number, v: number, n: number, z: number) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), L = (p: number, r: number) => los((p + n) % n, (r + n) % n, z); return (L(i, j) * (1 - s) + L(i + 1, j) * s) * (1 - q) + (L(i, j + 1) * (1 - s) + L(i + 1, j + 1) * s) * q; };
  const kom = (u: number, v: number, n: number) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const ii = (i + p + n) % n, jj = (j + q + n) % n, d = Math.hypot(i + p + los(ii, jj, 5) - x, j + q + los(ii, jj, 6) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.min(1, (b - a) * 2.4); };
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const u = x / R, v = y / R, i = y * R + x;
    if (mat === 1) { const w = Math.abs(((u * 8) % 1) - 0.5) * 2, o = Math.cos(2 * Math.PI * (v * 11 + w * 0.5)); h1[i] = 0.17 * (1 - w * w) + 0.13 * o * (1 - w ** 4); } // dzianina: oczka „V” 2,1 × 1,5 mm
    else if (mat >= 2) h1[i] = (mat === 3 ? 0.05 : 0.085) * kom(u, v, mat === 3 ? 26 : 18) + 0.03 * szum(u, v, 42, 3); // licówka: groszek skóry
    else h1[i] = 0.022 * Math.sin(u * 32 * Math.PI) * Math.sin(v * 32 * Math.PI) + 0.012 * szum(u, v, 24, 4); // folia na splocie
    h2[i] = 0.10 * szum(u, v, 56, 1) + 0.09 * szum(u + 0.31 * szum(u, v, 8, 7), v, 34, 2) + 0.05 * szum(u, v, 12, 8); } // zamsz: krótki meszek
  const d = new Uint8Array(R * R * 4), k = (v: number) => Math.max(0, Math.min(255, Math.round(127.5 + (v / 1.2) * 127.5)));
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, a = y * R + ((x + 1) % R), b = y * R + ((x + R - 1) % R), c = ((y + 1) % R) * R + x, e = ((y + R - 1) % R) * R + x; d[i * 4] = k((h1[a] - h1[b]) / (2 * px)); d[i * 4 + 1] = k((h1[c] - h1[e]) / (2 * px)); d[i * 4 + 2] = k((h2[a] - h2[b]) / (2 * px)); d[i * 4 + 3] = k((h2[c] - h2[e]) / (2 * px)); }
  t = new THREE.DataTexture(d, R, R, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.userData.wspolna = true; t.needsUpdate = true; zarejestrujTeksture(t, { nazwa: `but-mikro-${mat}`, scena: "wspolne" }); MIKRO.set(mat, t); return t;
}
/** Wypukłość z nachylenia w układzie buta (m/m) — wprost na normalnej widoku, bez stycznych. */
const GLSL_WYPUKLOSC = "vec3 kWypukla(vec3 n, vec3 g, float dx, float dy) { float hx = dot(g, dFdx(vKP)) + dx, hy = dot(g, dFdy(vKP)) + dy; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); return normalize(abs(det) * n - sign(det) * (hx * r1 + hy * r2)); }";

const jasn = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, cache = new Map<string, THREE.Material>();
function barwyCholewki(k: KolorButow) {
  const baza = new THREE.Color(k.gorna), drugi = new THREE.Color(k.wzor?.drugi ?? k.akcent), J = jasn(baza);
  const nakl = k.cywil ? drugi.clone() : Math.abs(jasn(drugi) - J) + Math.abs(drugi.r - baza.r) * 0.4 > 0.06 ? drugi.clone() : baza.clone().lerp(new THREE.Color(J > 0.35 ? 0x101012 : 0xf0f0f2), 0.55); // nakładki zawsze czytelne na cholewce
  return { baza, drugi, J, nakl };
}
/** Kolor cholewki na planie średnim i dalekim: w każdym miejscu buta wygrywa jedna barwa pary (cholewka, wzór, sznurówki, znak, podeszwa). Mieszane po równo barwy gasiły się nawzajem
 *  i wielobarwny but robił się z daleka szary. Szary, biały albo czarny but z żywym dodatkiem dostaje jego odcień. */
export function kolorButaLod(k: KolorButow, sznurowki: string): (t: number, h: number, bok: number, c: THREE.Color) => void {
  const { baza, drugi, nakl, J } = barwyCholewki(k), w = k.wzor?.wzor ?? 0, sila = k.wzor?.sila ?? 0, szn = new THREE.Color(sznurowki), pod = new THREE.Color(k.podeszwa), znak = new THREE.Color(k.wzor?.znakKolor ?? k.akcent), jas = modelButa(k).material === 1 ? 0.6 : 0.78; // dzianina: cień oczek
  const zyw = (q: THREE.Color) => Math.max(q.r, q.g, q.b) - Math.min(q.r, q.g, q.b), dod = [drugi, znak, szn].reduce((a, b) => (zyw(b) > zyw(a) ? b : a)), odcien = zyw(baza) < 0.1 && zyw(dod) > 0.22 ? dod : null, ileO = 0.13 * Math.max(0.3, Math.min(1, J / 0.25)), ileN = 0.11 * Math.max(0.15, 1 - zyw(baza) * 3); /* żywa barwa nie blednie od nakładek */ // ciemny but: odcień słabszy (mała domieszka czerwieni robiła z czarnego buta czerwony)
  return (t, h, bok, c) => { const la = Math.abs(bok), wm = (w === 1 ? sst(0.2, 0.95, t) : w === 2 ? 0.12 + 0.26 * t : [0, 0, 0, 0.3, 0.17, 0.25, 0.11, 0.45][w] ?? 0.2) * sila;
    c.copy(baza).lerp(drugi, wm > 0.4 ? sst(0.4, 0.65, wm) : wm * 0.45); c.lerp(nakl, ileN); if (odcien) c.lerp(odcien, ileO);
    if (k.wzor && k.wzor.znak >= 0) c.lerp(znak, 0.8 * sst(0.4, 0.6, la) * (1 - sst(0.05, 0.12, Math.abs(t - 0.335))) * (1 - sst(0.1, 0.22, Math.abs(h - 0.385))));
    c.lerp(szn, 0.75 * (1 - sst(0.18, 0.34, la)) * sst(0.4, 0.5, t) * (1 - sst(0.72, 0.8, t))).lerp(pod, 0.85 * (1 - sst(0.03, 0.07, h))).multiplyScalar(jas); };
}
/** Materiał cholewki 4K: kolory i wzór pary z generatora, kształt (szwy, żeberka, dzianina, pikowanie) z map. */
export function materialButa4k(k: KolorButow, glslZnak: string, lekka = false): THREE.Material {
  const w = k.wzor, mb = modelButa(k), r = mb.nazwa, hala = k.rodzaj === "IC", klucz = `b4${lekka ? "L" : ""}|${r}|${mb.material}|${hala ? 1 : 0}${k.cywil ? "c" : ""}|${k.gorna}|${k.akcent}|${k.podeszwa}|${w ? `${w.znak}${w.pelny ? 1 : 0}|${w.wzor}|${w.sila.toFixed(2)}|${w.kroj}|${w.kolnierz}|${w.znakKolor}|${w.drugi}|${w.zuzycie.toFixed(1)}|${w.logo ?? ""}|${w.wykonczenie ?? 0}${w.skarpeta ? "s" : ""}` : "-"}`;
  const z = cache.get(klucz); if (z) return z;
  const wk = w?.wykonczenie ?? 0, mat: THREE.Material = lekka ? new THREE.MeshLambertMaterial({ color: k.gorna }) : new THREE.MeshStandardMaterial({ color: k.gorna, roughness: [[0.44, 0.24, 0.3, 0.32], [0.84, 0.7, 0.62, 0.7], [0.52, 0.34, 0.36, 0.38], [0.45, 0.3, 0.32, 0.34]][mb.material]?.[wk] ?? 0.45, metalness: wk === 2 ? 0.3 : 0 }), M = mapyCholewki(r), { baza, drugi, J, nakl } = barwyCholewki(k); // nakładki zawsze czytelne na cholewce
  const wnetrze = new THREE.Color(w?.skarpeta ? k.gorna : w?.kolnierz ?? k.gorna).multiplyScalar(w?.skarpeta ? 0.92 : 0.8), /* but ze skarpetą: język to ta sama dzianina */ szew = k.cywil ? baza.clone().lerp(new THREE.Color(J > 0.3 ? 0x2a2a2a : 0xb8b8b8), 0.2) : J > 0.4 ? baza.clone().multiplyScalar(0.55) : baza.clone().lerp(new THREE.Color(0.9, 0.9, 0.9), 0.62);
  const zamsz = nakl.clone().lerp(baza, 0.3); { const j = jasn(zamsz); zamsz.lerp(new THREE.Color(j, j, j), 0.25).multiplyScalar(0.92); if (j < 0.03) zamsz.addScalar(0.02); } // zamsz wzmocnienia halówek: barwa nakładki, przygaszona
  const U = { tKBn: M.n, tKBm: M.m, uKBg: M.gotowe, uKNakl: { value: nakl }, uKWn: { value: wnetrze }, uKSz: { value: szew }, uKPod: { value: new THREE.Color(k.podeszwa) }, uKDr: { value: drugi }, uKZn: { value: new THREE.Color(w?.znakKolor ?? k.akcent) }, uKP: { value: new THREE.Vector4(w ? w.znak : -1, w?.pelny ? 1 : 0, w ? w.wzor : 0, w?.sila ?? 0) }, uKZ: { value: new THREE.Vector4(w?.zuzycie ?? 0, w?.logo ? 1 : 0, mb.material >= 2 ? 1 : 0, mb.material === 1 ? 1 : 0) }, uKMi: { value: mikrofaktura(mb.material) }, uKHa: { value: new THREE.Vector2(hala ? 1 : 0, mb.bryla) }, uKZa: { value: zamsz }, uKLogo: { value: teksturaLogo(w?.logo) } };
  mat.onBeforeCompile = (sh, renderer) => {
    if (!lekka) ulepsz(r, renderer); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBut4; varying vec4 vKB; varying vec2 vKUv; varying vec3 vKP; varying vec3 vKN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKB = aBut4; vKUv = uv; vKP = position; vKN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vKB; varying vec2 vKUv; varying vec3 vKP; varying vec3 vKN; uniform sampler2D uKMi; uniform vec2 uKHa; uniform vec3 uKZa; float gKZam = 0.0, gKSk = 0.0; vec3 gKMg = vec3(0.0); uniform sampler2D tKBn; uniform sampler2D tKBm; uniform sampler2D uKLogo; uniform float uKBg; uniform vec3 uKNakl; uniform vec3 uKWn; uniform vec3 uKSz; uniform vec3 uKPod; uniform vec3 uKDr; uniform vec3 uKZn; uniform vec4 uKP; uniform vec4 uKZ; vec3 gKN = vec3(0.5, 0.5, 1.0), gKM = vec3(0.0); ${lekka ? "" : GLSL_WYPUKLOSC} ${glslZnak}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
{ gKN = mix(vec3(0.5, 0.5, 1.0), texture2D(tKBn, vKUv).rgb, uKBg); gKM = texture2D(tKBm, vKUv).rgb * uKBg; float t = vKB.x, h = vKB.y, la = abs(vKB.z), wz = uKP.z, zu = uKZ.x; vec3 c = diffuseColor.rgb; float wm = 0.0, jez = smoothstep(0.55, 0.9, gKM.g);
  if (wz > 0.5 && wz < 1.5) wm = smoothstep(0.2, 0.95, t);
  else if (wz < 2.5 && wz > 1.5) { vec2 f = fract(vec2(t * 52.0, h * 17.0)) - 0.5; wm = 1.0 - smoothstep(0.16 + 0.22 * t, 0.24 + 0.22 * t, length(f)); }
  else if (wz < 3.5 && wz > 2.5) { vec2 q = vec2(t * 30.0, h * 11.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = abs(fract(q) - 0.5); wm = smoothstep(0.38, 0.46, max(f.x * 1.15, f.y)); }
  else if (wz < 4.5 && wz > 3.5) { float n = k3Szum(vec2(t * 7.0, h * 4.0 + la * 2.0)) * 6.0; wm = 1.0 - smoothstep(0.06, 0.14, abs(fract(n) - 0.5)); }
  else if (wz < 5.5 && wz > 4.5) { float n = k3Szum(vec2(t * 5.0 + k3Szum(vec2(h * 6.0, t * 3.0)) * 2.0, h * 3.0)); wm = smoothstep(0.55, 0.7, n) * (1.0 - smoothstep(0.7, 0.85, n)) * 2.0; }
  else if (wz < 6.5 && wz > 5.5) wm = 0.25 * step(0.5, fract(h * 40.0));
  else if (wz > 6.5) wm = step(0.5, fract(t * 34.0)) == step(0.5, fract(h * 12.0)) ? 1.0 : 0.0;
  c = mix(c, uKDr, clamp(wm, 0.0, 1.0) * uKP.w * (1.0 - jez)); c = mix(c, uKNakl, gKM.r * 0.94); c = mix(c, uKWn, jez * (1.0 - gKM.r)); c = mix(c, uKSz, gKM.b * 0.9);
  if (uKHa.x > 0.5) { // halówka: zamsz na nosku (krój wg bryły), podwójny szew; pod nim gładko
    float zS = t * 0.302, yS = h * 0.109, xS = la * 0.046, d;
    if (uKHa.y < 0.5) d = min(0.0150 + 0.0200 * smoothstep(0.185, 0.285, zS) - yS, zS - 0.150 - 0.5 * yS);
    else if (uKHa.y < 1.5) d = zS - (0.2660 - 25.0 * xS * xS);
    else if (uKHa.y < 2.5) d = max(zS - (0.2720 - 20.0 * xS * xS), min(0.0290 + 0.0050 * sin(zS * 46.0) - yS, zS - 0.1280 - 0.6 * yS));
    else if (uKHa.y < 3.5) d = max(zS - (0.2560 - 27.0 * xS * xS), min(0.0062 - abs(vKP.x * vKB.w - 0.2165), zS - 0.2000));
    else d = zS - (0.2480 - 19.0 * xS * xS);
    d = jez > 0.5 ? -1.0 : d; gKZam = smoothstep(-0.0003, 0.0004, d); float sz = max(1.0 - smoothstep(0.00025, 0.0006, abs(d - 0.0021)), 1.0 - smoothstep(0.00025, 0.0006, abs(d - 0.0046))) * step(fract((zS + yS + xS * 0.8) * 300.0), 0.66) * gKZam; gKN = mix(gKN, vec3(0.5, 0.5, mix(gKN.b, 1.0, 0.5)), gKZam); gKM = mix(gKM, vec3(0.0, 0.0, sz), gKZam); c = mix(c, mix(uKZa, uKSz, sz * 0.8), gKZam); gKSk = d; }
  { vec3 wK = pow(abs(normalize(vKN)), vec3(5.0)); wK /= dot(wK, vec3(1.0)); vec3 q = vKP / 0.0168; vec4 a = texture2D(uKMi, q.zy), b = texture2D(uKMi, q.xz), e = texture2D(uKMi, q.xy); vec2 sa = (mix(a.rg, a.ba, gKZam) * 2.0 - 1.0) * 1.2, sb = (mix(b.rg, b.ba, gKZam) * 2.0 - 1.0) * 1.2, se = (mix(e.rg, e.ba, gKZam) * 2.0 - 1.0) * 1.2;
    gKMg = (wK.x * vec3(0.0, sa.y, sa.x) + wK.y * vec3(sb.x, 0.0, sb.y) + wK.z * vec3(se.x, se.y, 0.0)) * mix(1.0 - 0.75 * gKM.r - 0.5 * gKM.b, 1.0, gKZam); c *= 1.0 - (0.30 * uKZ.w + 0.14 + 0.2 * gKZam) * min(1.0, length(gKMg) * 1.3); } // mikrofaktura materiału
  // znak marki: bok zewnętrzny i wewnętrzny między zapiętkiem a śródstopiem (czytelny z obu stron), mały na pięcie
  if (uKP.x > -0.5 && jez < 0.5 && gKZam < 0.5) { float zew = step(0.0, vKB.z), kier = (zew > 0.5 ? -1.0 : 1.0) * vKB.w; vec2 q = vec2((t - 0.335) * kier, (h - 0.385) * 0.361) / vec2(0.078, 0.062); float zn = 0.0;
    if (uKZ.y > 0.5) { vec2 u = q * 0.5 + 0.5; zn = texture2D(uKLogo, u).a * step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); } else zn = 1.0 - smoothstep(0.0, 0.08, k3Znak(q * 1.25, uKP.x, uKP.y));
    c = mix(c, uKZn, zn * smoothstep(0.35, 0.55, la)); }
  float rant = 1.0 - smoothstep(0.012, 0.022, h); c = mix(c, uKPod, rant * step(0.1, t));
  float brud = max(zu * smoothstep(0.72, 0.98, t), 0.35 * zu) * (0.35 + 0.65 * k3Szum(vec2(t * 40.0, h * 20.0 + la * 9.0))) * (1.0 - smoothstep(0.25, 0.6, h)); c = mix(c, c * 0.5 + vec3(0.07, 0.065, 0.045), brud * 0.8);
  if (zu > 0.85) c = mix(c, vec3(0.72, 0.73, 0.75), (1.0 - smoothstep(0.012, 0.02, abs(t - 0.88))) * (1.0 - smoothstep(0.42, 0.5, h)));
  c *= 0.42 + 0.58 * gKN.b; diffuseColor.rgb = c; }`);
    if (lekka) return; // tryb lekki: kolory, szwy i okluzja z map, bez normalnych i połysku
    sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, clamp(gKM.g * 1.15, 0.0, 1.0)); roughnessFactor = mix(roughnessFactor, 0.36, gKM.r * 0.8); roughnessFactor = mix(roughnessFactor, 0.96, gKZam);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec2 fN = (gKN.xy * 2.0 - 1.0) * 1.15; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a = cross(q1, normal), b = cross(normal, q0); vec2 s0 = dFdx(vKUv), s1 = dFdy(vKUv); if (abs(s0.x) > 0.4) s0.x = 0.0; if (abs(s1.x) > 0.4) s1.x = 0.0;
  vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float lx = dot(tx, tx), ly = dot(ty, ty); if (lx > 0.0) normal += normalize(tx) * fN.x; if (ly > 0.0) normal += normalize(ty) * fN.y; normal = normalize(normal); float kZ = 0.0007 * gKZam; normal = kWypukla(normal, gKMg * 0.85, dFdx(kZ), dFdy(kZ)); }`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.35 + 0.65 * gKN.b; reflectedLight.indirectSpecular *= gKN.b * gKN.b; reflectedLight.directSpecular *= 0.3 + 0.7 * gKN.b;");
  };
  mat.customProgramCacheKey = () => "korki4k-cholewka-3" + (lekka ? "L" : ""); mat.name = "Buty"; mat.userData.wspolny = true; mat.userData.but4k = true; cache.set(klucz, mat); return mat;
}
/** Sznurówki 4K: płaska plecionka (jodełka), ciemniejsza przy brzegach. Nakładane na materiał z buty4k.materialSznurowek. */
export function plecionkaSznurowek(m: THREE.Material): void {
  const mm = m as THREE.MeshStandardMaterial; if (!mm.isMeshStandardMaterial) return;
  mm.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vSzUv;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSzUv = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vSzUv;").replace("#include <map_fragment>", `#include <map_fragment>
{ float u = vSzUv.x, f = fract(vSzUv.y * 620.0 + abs(u - 0.5) * 2.4), w = smoothstep(0.0, 0.35, f) * (1.0 - smoothstep(0.65, 1.0, f)), z = max(fwidth(vSzUv.y) * 620.0, 0.0); diffuseColor.rgb *= mix(0.72 + 0.32 * w, 0.88, smoothstep(0.35, 0.9, z)) * (0.55 + 0.45 * smoothstep(0.0, 0.14, min(u, 1.0 - u))); }`);
  };
  mm.customProgramCacheKey = () => "korki4k-sznur-1";
}
/** Podeszwa 4K: bok w kolorze płyty, spód wg rodzaju — guma hali w jodełkę z kręgami obrotu, turf z wyraźną wyściółką, płyty trawiaste z żeberkami śródstopia. */
export function spodButa4k(m: THREE.Material, rodzaj: string, spod: string): void {
  const mm = m as THREE.MeshStandardMaterial; if (!mm.isMeshStandardMaterial) return; const tryb = rodzaj === "IC" ? 2 : rodzaj === "TF" ? 1 : 0, uSp = { value: new THREE.Color(spod) };
  mm.onBeforeCompile = (sh) => { sh.uniforms.uSpod = uSp;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPP; varying vec3 vPN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPP = position; vPN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPP; varying vec3 vPN; uniform vec3 uSpod;").replace("#include <map_fragment>", `#include <map_fragment>
{ vec2 q = vec2(abs(vPP.x) - 0.2165, vPP.z + 0.057); float dol = smoothstep(0.5, 0.85, -normalize(vPN).y), px = max(length(fwidth(q)), 1e-6), r = 1.0;
  ${tryb === 2 ? `float k = floor(q.x / 0.0115), f = fract((q.y + (mod(k, 2.0) * 2.0 - 1.0) * (q.x - k * 0.0115)) / 0.0054); r = smoothstep(0.0, 0.10, f) * (1.0 - smoothstep(0.56, 0.66, f));
  float a = length(q - vec2(0.002, 0.222)), b = length(q - vec2(0.0, 0.036)); if (a < 0.026) r = smoothstep(0.0, 0.12, fract(a / 0.0050)) * (1.0 - smoothstep(0.60, 0.72, fract(a / 0.0050))); if (b < 0.016) r = smoothstep(0.0, 0.12, fract(b / 0.0046)) * (1.0 - smoothstep(0.60, 0.72, fract(b / 0.0046)));
  float bok = (1.0 - dol) * (1.0 - smoothstep(0.00025, 0.0006, abs(vPP.y - 0.0108))) * step(fract((q.y + q.x) * 260.0), 0.62); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + 0.2, bok * (1.0 - smoothstep(0.0004, 0.0012, px)));`
      : tryb === 1 ? "diffuseColor.rgb = mix(uSpod, diffuseColor.rgb, smoothstep(0.0034, 0.0042, vPP.y) * (1.0 - dol)); r = 0.6 + 0.4 * step(0.3, fract(q.y * 170.0));"
        : "float sr = smoothstep(0.086, 0.098, q.y) * (1.0 - smoothstep(0.160, 0.174, q.y)); r = mix(1.0, 0.45 + 0.55 * smoothstep(0.2, 0.5, abs(fract(q.x / 0.0072) - 0.5) * 2.0), sr); diffuseColor.rgb = mix(diffuseColor.rgb, uSpod, dol * sr * 0.6);"}
  diffuseColor.rgb *= mix(1.0, 0.58 + 0.42 * mix(r, 0.6, smoothstep(0.0006, 0.0024, px)), dol); }`);
  };
  mm.customProgramCacheKey = () => `korki4k-spod-${tryb}`;
}
