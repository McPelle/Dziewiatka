// Gdzie naprawdę leży arena plażowa: morze widać tylko nad morzem, molo tylko tam, gdzie stoi (z jego długością i kształtem), a w głębi kraju — park, zabudowa miasta albo
// jezioro, jeśli jest w tej miejscowości. Wcześniej tło było losowane z nazwy drużyny i Chojnice czy Łyszkowice miały morze za trybuną.
// Źródła przy wpisach (Wikipedia, strony miast). Ustawienie areny względem mola i domów, wysokości domów i gatunki drzew — MODEL.
import * as THREE from "three";
import { kolor } from "../../../../src/ui/three/trybuny3d";
import { drzewa } from "../../../../src/ui/futsalPlaza/arenaOtoczenie";
import { zbudujOtoczenieOsm } from "../../../../src/ui/three/otoczenieOsm3d";
import type { OtoczenieOsm } from "../../../../src/ui/three/otoczenieDane";
import { Bryly, ciemniej, los, type V3 } from "./bryly";

/** Molo: długość i szerokość w metrach, pomost drewniany albo z betonu, biała balustrada (Sopot), szersza głowica na końcu. */
export interface OpisMola { dl: number; szer: number; pomost: "drewno" | "beton"; biale?: boolean; glowica?: { szer: number; dl: number }; /** szersza część przy brzegu, z dwiema wieżami wejścia (Międzyzdroje) */ nasada?: { szer: number; dl: number; wieze?: boolean } }
export interface Miejsce { tlo: "morze" | "jezioro" | "park"; /** domy za drzewami */ zabudowa?: "miasto" | "miasteczko" | "termy"; molo?: OpisMola; moloP?: number; /** jezioro: odległość drugiego brzegu [m] */ brzeg?: number }

const SOPOT: OpisMola = { dl: 511.5, szer: 10, pomost: "drewno", biale: true, glowica: { szer: 36, dl: 42 } }, BRZEZNO: OpisMola = { dl: 136, szer: 7.2, pomost: "drewno" }, ORLOWO: OpisMola = { dl: 180, szer: 6, pomost: "drewno" }, KOLOBRZEG: OpisMola = { dl: 220, szer: 9, pomost: "beton", glowica: { szer: 18, dl: 26 } }, MIEDZYZDROJE: OpisMola = { dl: 395, szer: 9, pomost: "beton", nasada: { szer: 17.5, dl: 120, wieze: true } };
/** Wybrzeże: długości i szerokości mol — pl.wikipedia (Molo w Sopocie, w Międzyzdrojach, w Kołobrzegu, w Gdyni Orłowie), Brzeźno — rmf24.pl (136 × 7,2 m). `moloP` — w ilu arenach miejscowości molo jest w pobliżu (Gdańsk i Gdynia mają też plaże bez mola).
 *  Bez mola spacerowego: Łeba, Ustka (molo nieukończone), Władysławowo (rolę mola pełni falochron portu), Hel, Darłowo i Sztutowo (brak źródła, więc bez mola). W głębi kraju: kąpielisko w miejscowości mają Chodecz (Jezioro Chodeckie), Pabianice (Lewityn),
 *  Zgierz (Malinka), Poznań (Malta) i Szczecin (Dąbie) — pl.wikipedia; pozostałe bez jeziora. */
export const MIEJSCA: Record<string, Miejsce> = {
  "Gdańsk": { tlo: "morze", molo: BRZEZNO, moloP: 0.6 }, "Sopot": { tlo: "morze", molo: SOPOT, moloP: 0.85 }, "Gdynia": { tlo: "morze", molo: ORLOWO, moloP: 0.45 }, "Międzyzdroje": { tlo: "morze", molo: MIEDZYZDROJE, moloP: 0.8 }, "Kołobrzeg": { tlo: "morze", molo: KOLOBRZEG, moloP: 0.75 },
  "Łeba": { tlo: "morze" }, "Ustka": { tlo: "morze" }, "Władysławowo": { tlo: "morze" }, "Hel": { tlo: "morze" }, "Darłowo": { tlo: "morze" }, "Sztutowo": { tlo: "morze" }, "Nazaré": { tlo: "morze" }, "Viareggio": { tlo: "morze" },
  "Chodecz": { tlo: "jezioro", brzeg: 230 }, "Pabianice": { tlo: "jezioro", zabudowa: "miasto", brzeg: 95 }, "Zgierz": { tlo: "jezioro", brzeg: 80 }, "Poznań": { tlo: "jezioro", zabudowa: "miasto", brzeg: 200 }, "Szczecin": { tlo: "jezioro", brzeg: 560 },
  "Białystok": { tlo: "park", zabudowa: "miasto" }, "Łódź": { tlo: "park", zabudowa: "miasto" }, "Warszawa": { tlo: "park", zabudowa: "miasto" }, "Wrocław": { tlo: "park", zabudowa: "miasto" }, "Chojnice": { tlo: "park", zabudowa: "miasteczko" }, "Kostrzyn nad Odrą": { tlo: "park", zabudowa: "miasteczko" }, "Łyszkowice": { tlo: "park", zabudowa: "miasteczko" }, "Poddębice": { tlo: "park", zabudowa: "termy" },
};

/** Państwa z dostępem do morza (turnieje i mecze reprezentacji: gospodarzem jest kraj, a nie miasto). */
const NAD_MORZEM = new Set("Portugalia|Hiszpania|Włochy|Francja|Anglia|Walia|Szkocja|Irlandia|Irlandia Północna|Niemcy|Holandia|Belgia|Dania|Szwecja|Norwegia|Finlandia|Islandia|Estonia|Łotwa|Litwa|Polska|Ukraina|Rosja|Rumunia|Bułgaria|Turcja|Grecja|Cypr|Malta|Chorwacja|Słowenia|Czarnogóra|Albania|Bośnia i Hercegowina|Gruzja|Izrael|Azerbejdżan|Brazylia|Argentyna|Urugwaj|Chile|Peru|Ekwador|Kolumbia|Wenezuela|Meksyk|Stany Zjednoczone|USA|Kanada|Kostaryka|Salwador|Panama|Gwatemala|Honduras|Jamajka|Trynidad i Tobago|Bahamy|Kuba|Senegal|Nigeria|Egipt|Maroko|Tunezja|Algieria|Libia|Mozambik|Madagaskar|Seszele|Mauretania|Tanzania|Kenia|Wybrzeże Kości Słoniowej|Ghana|Republika Południowej Afryki|RPA|Japonia|Chiny|Korea Południowa|Iran|Irak|Oman|Zjednoczone Emiraty Arabskie|ZEA|Bahrajn|Kuwejt|Katar|Arabia Saudyjska|Liban|Palestyna|Indie|Tajlandia|Wietnam|Indonezja|Malezja|Filipiny|Australia|Nowa Zelandia|Tahiti|Nowa Kaledonia|Wyspy Salomona|Vanuatu|Fidżi|Tonga|Samoa".split("|"));

/** Miejscowość areny z jej ziarna („drużyna|miejscowość|plaza”; w turniejach drużyna ma w środku własne kreski, więc liczy się przedostatni człon). */
export const miejscowoscAreny = (ziarno: string, nazwa = ""): string => { const p = ziarno.split("|"); return (p.length > 2 ? p[p.length - 2] : "") || nazwa.replace(/^.* (w|we|—) /, ""); };
/** Co widać dookoła areny w tej miejscowości. Nieznana miejscowość: park i domy, nigdy morze. */
export const miejsceAreny = (miasto: string): Miejsce => MIEJSCA[miasto] ?? (NAD_MORZEM.has(miasto) ? { tlo: "morze" } : { tlo: "park", zabudowa: "miasteczko" });

/** Czy z tej areny widać molo: tylko w miejscowości, która je ma. */
export const maMolo = (miasto: string, ziarno: string): boolean => { const M = miejsceAreny(miasto); return M.tlo === "morze" && !!M.molo && los(ziarno + "|molo")() < (M.moloP ?? 1); };

/** Molo prostopadle do brzegu: pomost z poprzecznych desek albo płyt, pale z poprzeczkami, balustrada, latarnie i głowica o prawdziwej szerokości. Jedna siatka. */
export function moloMiejsca(g: THREE.Group, m: OpisMola, x0: number, zBrzeg: number, lekka: boolean): void {
  const q = new Bryly(), dr = m.pomost === "drewno", desk = m.biale ? 0xd9d4c8 : dr ? 0x8f7352 : 0xb3b1aa, kP = kolor(desk), kP2 = ciemniej(desk, 0.1), kB = kolor(m.biale ? 0xf6f6f2 : dr ? 0x6d5339 : 0xd5d9dc), kPal = kolor(m.biale ? 0xe9e6dc : dr ? 0x4d3b2a : 0x8d8f8c), Y = 3.2, dl = Math.min(m.dl, 420), W = m.szer / 2, k = lekka ? 8 : 4, z = (s: number) => zBrzeg + 6 - s;
  const pokl = (a: number, b: number, w: number) => { for (let s = a; s < b; s += k) { const e = Math.min(b, s + k); q.t.quad([x0 - w, Y, z(s)], [x0 + w, Y, z(s)], [x0 + w, Y, z(e)], [x0 - w, Y, z(e)], Math.round(s / k) % 2 ? kP : kP2); } for (const e of [-w, w]) q.t.quad([x0 + e, Y - 0.45, z(a)], [x0 + e, Y - 0.45, z(b)], [x0 + e, Y, z(b)], [x0 + e, Y, z(a)], kB); };
  const barier = (A: V3, B: V3) => { const d = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(1, Math.round(d / (lekka ? 6 : 2.4))), p = (i: number, h: number): V3 => [A[0] + ((B[0] - A[0]) * i) / n, Y + h, A[2] + ((B[2] - A[2]) * i) / n]; for (const h of lekka ? [1.05] : [0.4, 0.72, 1.05]) q.rura(p(0, h), p(n, h), 0.045, kB); for (let i = 0; i <= n; i++) q.rura(p(i, 0), p(i, 1.08), 0.05, kB); };
  const gl = m.glowica, kon = dl - (gl ? gl.dl : 0), ns = m.nasada; pokl(0, kon, W); if (ns) { const N = ns.szer / 2; pokl(0, ns.dl, N); for (const e of [-1, 1]) { barier([x0 + e * N, 0, z(0)], [x0 + e * N, 0, z(ns.dl)]); barier([x0 + e * W, 0, z(ns.dl)], [x0 + e * N, 0, z(ns.dl)]); if (ns.wieze) { const wx = x0 + e * (N - 1.6), wz = z(3); q.b.box(wx, Y + 5, wz, 3.4, 10, 3.4, kolor(0xf4f3ee)); q.b.box(wx, Y + 10.2, wz, 4.2, 0.5, 4.2, kolor(0xd8d6ce)); for (const [i, u] of [2.6, 5.4, 8].entries()) q.b.box(wx, Y + u, wz + 1.72, 1.3, 1.5, 0.08, kolor(i % 2 ? 0x3c5566 : 0x4a6678)); { const v: V3[] = [[-2.1, -2.1], [2.1, -2.1], [2.1, 2.1], [-2.1, 2.1]].map(([a, b]) => [wx + a, Y + 10.45, wz + b]); for (let i = 0; i < 4; i++) q.t.tri(v[i], v[(i + 1) % 4], [wx, Y + 12.6, wz], kolor(0x5a6b74)); } } } } if (gl) pokl(kon, dl, gl.szer / 2);
  for (const e of [-W, W]) barier([x0 + e, 0, z(ns ? ns.dl : 0)], [x0 + e, 0, z(kon)]); if (gl) { const G = gl.szer / 2; for (const e of [-1, 1]) { barier([x0 + e * W, 0, z(kon)], [x0 + e * G, 0, z(kon)]); barier([x0 + e * G, 0, z(kon)], [x0 + e * G, 0, z(dl)]); } barier([x0 - G, 0, z(dl)], [x0 + G, 0, z(dl)]); } else barier([x0 - W, 0, z(dl)], [x0 + W, 0, z(dl)]);
  for (let s = 4; s < dl; s += lekka ? 12 : 6) { const w = (gl && s > kon ? gl.szer / 2 : W) - 0.5; for (const e of [-w, w]) q.rura([x0 + e, -3, z(s)], [x0 + e, Y - 0.4, z(s)], dr ? 0.3 : 0.55, kPal); q.rura([x0 - w, Y - 0.6, z(s)], [x0 + w, Y - 0.6, z(s)], 0.25, kPal); }
  const sw = kolor(0xfff6dc), sl = kolor(m.biale ? 0xf2f2ee : 0x2f3438); for (let s = 14; s < dl; s += lekka ? 48 : 24) for (const e of [-1, 1]) { const x = x0 + e * (W - 0.35); q.rura([x, Y, z(s)], [x, Y + 3.6, z(s)], 0.09, sl); q.b.box(x, Y + 3.75, z(s), 0.36, 0.4, 0.36, sw); q.b.box(x, Y + 4.02, z(s), 0.5, 0.1, 0.5, sl); }
  q.wstaw(g, "molo", true);
}

type P2 = [number, number]; const prostokat = (x: number, z: number, a: number, b: number, kat: number): P2[] => { const c = Math.cos(kat), s = Math.sin(kat); return ([[-a, -b], [a, -b], [a, b], [-a, b]] as P2[]).map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
/** Domy za drzewami: ten sam generator budynków co otoczenie stadionów (bryły z okien z atlasu elewacji, dachy, wieża kościoła). Miasto: bloki i kamienice; miasteczko: domy z dachami i kościół. */
function zabudowa(g: THREE.Group, rodzaj: "miasto" | "miasteczko", ziarno: string, lekka: boolean, tylkoLad: boolean): void {
  const r = los(ziarno + "|zabudowa"), bud: { typ: number; h: number; p: P2[] }[] = [], miasto = rodzaj === "miasto", n = lekka ? 14 : miasto ? 26 : 34;
  for (let i = 0; i < n; i++) { const a = Math.PI * (0.06 + 0.88 * ((i + 0.2 + r() * 0.6) / n)), R = (miasto ? 185 : 150) + r() * 75, x = Math.cos(a) * R * 1.2, z = -Math.sin(a) * R; if (tylkoLad && z < -60) continue; const kat = r() < 0.7 ? Math.round(r() * 3) * (Math.PI / 2) + 0.2 * (r() - 0.5) : r() * Math.PI;
    if (miasto) { const blok = r() < 0.6; bud.push({ typ: blok ? 1 : 7, h: blok ? 3 * (4 + Math.floor(r() * 8)) + 1.5 : 11 + r() * 7, p: prostokat(x, z, blok ? 18 + r() * 16 : 9 + r() * 6, blok ? 5.5 : 6 + r() * 2, kat) }); } else bud.push({ typ: 0, h: 3.6 + r() * 3.2, p: prostokat(x, z, 5 + r() * 3, 4 + r() * 1.6, kat) }); }
  { const a = Math.PI * (0.3 + 0.4 * r()), R = miasto ? 240 : 205; if (!tylkoLad) bud.push({ typ: 2, h: 13, p: prostokat(Math.cos(a) * R * 1.2, -Math.sin(a) * R, 15, 7, r() * Math.PI) }); }
  const d = { polnoc: [0, -1], budynki: bud, drzewa: [], lasy: [], uzytki: [], drogi: [], tory: [], parkingi: [], boiska: [], ogrodzenia: [], wody: [], cieki: [], poi: [] } as unknown as OtoczenieOsm;
  const G = zbudujOtoczenieOsm(d, { hx: 45, hz: 40 }, { noc: false, snieg: false, lekka, wies: !miasto }, 7); for (const m of G.children.slice()) if ((m as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) { G.remove(m); (m as THREE.Mesh).geometry.dispose(); } /* grunt ma już arena */ G.name = "zabudowa"; G.traverse((m) => { m.castShadow = false; }); g.add(G);
}
/** Budynek term w parku: niska bryła z drewna i szkła, płaski dach z okapem i wieża zjeżdżalni z rurą. Kształt — MODEL. */
function termy(g: THREE.Group, zz: number): void {
  const q = new Bryly(), sz = kolor(0x7fa3b5), dr = kolor(0xa97c50), bi = kolor(0xf1efe9), dach = kolor(0x585c60); const W = 38, H = 7.5, z0 = zz - 14; q.b.box(0, H / 2, z0, 2 * W, H, 16, bi); for (let i = 0; i < 15; i++) { const x = -W + 3 + i * ((2 * W - 6) / 14); if (i < 14) q.b.box(x + (2 * W - 6) / 28, 3.4, z0 + 8.05, (2 * W - 6) / 14 - 0.5, 5.4, 0.12, sz); q.b.box(x, 3.6, z0 + 8.3, 0.34, 7, 0.34, dr); } q.b.box(0, H + 0.25, z0 + 1, 2 * W + 3, 0.5, 21, dach);
  const X = W + 9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.rura([X + a * 2, 0, z0 + b * 2], [X + a * 2, 12, z0 + b * 2], 0.3, bi); q.b.box(X, 12.2, z0, 5, 0.4, 5, dach); q.b.box(X, 9, z0, 4.4, 0.3, 4.4, bi); let p: V3 = [X, 9.6, z0 + 2.4]; for (let i = 1; i <= 46; i++) { const a = i * 0.29, R = 5.2, n: V3 = [X + Math.sin(a) * R + i * 0.16, 9.6 - i * 0.19, z0 + 6 + (1 - Math.cos(a)) * R * 0.5]; q.rura(p, n, 1.15, kolor(i % 8 < 4 ? 0x2b9ac6 : 0xf2b63c)); p = n; }
  q.wstaw(g, "termy", true);
}
/** Drugi brzeg jeziora: pas lądu i ściana drzew — woda nie ciągnie się aż po horyzont jak morze. */
function drugiBrzeg(g: THREE.Group, zBrzeg: number, daleko: number, ziarno: number, lekka: boolean): void {
  const z = zBrzeg - daleko, geo = new THREE.PlaneGeometry(1500, 420, 60, 8); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, K = new Float32Array(P.count * 3), a = kolor(0x4f6b36), b = kolor(0x6d8246), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), s = 0.5 + 0.5 * Math.sin(x * 0.021 + Math.sin(x * 0.007) * 3); if (P.getZ(i) > 205) P.setZ(i, P.getZ(i) + 26 * s - 13); P.setY(i, P.getZ(i) > 190 ? -0.6 : 0.9 + 1.6 * s); c.copy(a).lerp(b, s).toArray(K, i * 3); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(0, 0, z - 210); m.name = "drugiBrzeg"; g.add(m);
  const L = new THREE.Group(); L.position.set(0, 0.8, z - 8); drzewa(L, { sosny: 0.45, liczba: lekka ? 60 : 210, rMin: 12, rMax: 190, ziarno, lekka }); L.scale.set(1.5, 1, 0.22); L.name = "lasZaJeziorem"; g.add(L);
}
/** Wszystko, co za plażą ma stać w tej miejscowości (woda i drzewa blisko areny są już w arena3d). */
export function tloMiejsca(g: THREE.Group, miasto: string, o: { L: number; S: number; zBrzeg: number; lekka: boolean; ziarno: string }): void {
  const M = miejsceAreny(miasto), r = los(o.ziarno + "|tlo"); if (typeof document === "undefined") return;
  if (maMolo(miasto, o.ziarno)) moloMiejsca(g, M.molo!, (r() < 0.5 ? -1 : 1) * (o.L / 2 + (M.molo!.nasada ? 22 + r() * 6 : 30 + r() * 22)), o.zBrzeg, o.lekka);
  if (M.tlo === "jezioro") drugiBrzeg(g, o.zBrzeg - 8, M.brzeg ?? 175, 77, o.lekka); if (M.zabudowa === "termy") termy(g, -(o.S / 2 + 42)); else if (M.zabudowa) zabudowa(g, M.zabudowa, o.ziarno, o.lekka, M.tlo !== "park");
}
