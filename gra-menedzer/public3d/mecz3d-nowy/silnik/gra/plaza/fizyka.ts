// FIZYKA PLAŻY: piłka na sypkim piasku — odbija się słabo i za każdym razem inaczej, toczy się krótko i podskakuje na nierównościach — i ciało, które
// się zapada: wolniejszy start i bieg, krótszy krok, niższy wyskok, za to ostre hamowanie; po upadku długo się wstaje. Liczby tylko tej dyscypliny.
// Źródła: Beach Soccer Laws of the Game 2024/25, Przepis 2 (piłka 68–70 cm, 400–440 g, ciśnienie 0,375–0,6 atm); Castellano i Casamichana 2010 (J. Sports
// Sci. Med. 9: 98 — najszybszy bieg 21,7 km/h, 97,7 m na minutę); Gaudino i in. 2013 (J. Sci. Med. Sport — na piasku mniejsza prędkość, przyspieszenie
// i długość kroku, większe opóźnienie przy zmianie kierunku). Reszta — MODEL strojony tabelą fizyki (--fizyka).
import { BOISKO, BRAMKA, PILKA, zmianaBoiska } from "../../../../../src/ui/mecz3d/rdzen/stale";
import { R, type Kontakt, type StanPilki, type V3 } from "../../../../../src/ui/mecz3d/rdzen/pilka";
import { H, lin, rampa, type P2 } from "../model";
import { bramkaPilka, kPowietrza, oporToczenia, rotacjaToczenia, wLocie, type Bramka, type Powietrze, type Ruch, type Slizg } from "../pomoc";

export const PIASEK: { pilka: { odbicie: P2; zostaje: P2; toczenie: P2; krzywo: number; podskok: number; prog: number }; powietrze: Powietrze; ruch: Ruch; krok: number; slizg: Slizg; wstaje: { upadek: number; przewrotka: number; szczupak: number; bramkarz: P2 } } = {
  /** rozkopany → ubity: odbicie, ile prędkości poziomej zostaje po uderzeniu, opór toczenia (× g); o ile zbacza [rad] i jak podskakuje na grzbietach */
  pilka: { odbicie: [0.14, 0.42], zostaje: [0.4, 0.78], toczenie: [0.4, 0.23], krzywo: 0.3, podskok: 0.16, prog: 0.55 },
  powietrze: { cdWolna: 0.48, cdSzybka: 0.29, vKryzys: 11.5, szerKryzys: 2.6, clNach: 1.05, clMax: 0.34, wygRot: 0.05, g: 9.80665 },
  ruch: { v: [5.2, 7], a: [3.3, 5.1], bok: [3.6, 5.9], ham: [3.6, 9.8], spRozped: 1.8, spSkret: 2.4, goni: [2.8, 11], szarp: [11, 115], rozpedSzybko: 0.4, skretWolno: 0.8, palec: 1.12, obrot: [2.2, 1.2], zmecz: [0.0018, 0.0008, 0.00018, 0.0002], zmV: 0.26, zmA: 0.65, promien: 0.38, skok: [2.1, 2.85] },
  /** krok na piasku krótszy niż na trawie */ krok: 0.83,
  /** ślizg w piasku: ciało ryje, więc staje po metrze–dwóch (tarcie z oporem piasku — MODEL 0,9), i długo wstaje */
  slizg: { mi: 0.9, klad: 0.22, wstaje: 0.9, prog: 1.2, maks: 0.7 },
  /** sekundy od upadku do biegu: po faulu, po przewrotce, po szczupaku, bramkarz po rzucie */
  wstaje: { upadek: 2.8, przewrotka: 2.7, szczupak: 2.2, bramkarz: [2.1, 3.4] },
};

/** Jak ubity jest piasek w tym miejscu (0 rozkopany … 1 ubity) — stałe dla meczu, inne co ok. pół metra. */
export function piasek(ziarno: number, x: number, z: number): number { const X = x / 0.55, Z = z / 0.55, i = Math.floor(X), j = Math.floor(Z), u = X - i, w = Z - j, h = (a: number, b: number) => { let q = Math.imul((a * 374761393 + b * 668265263 + ziarno * 1274126177) | 0, 1103515245); q ^= q >>> 13; q = Math.imul(q, 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; }, a = lin(h(i, j), h(i + 1, j), u), b = lin(h(i, j + 1), h(i + 1, j + 1), u); return lin(a, b, w); }
const SREDNI = 0.45;
/** Rozdeptany piasek: 0 — świeżo wyrównany, 1 — rozkopany, w polach 0,55 m. Rośnie od kroków i upadków, w przerwie między tercjami wyrównują go grabiami. W dołkach piłka słabiej się odbija, mocniej hamuje i bardziej zbacza (MODEL). */
const SX = 78, SZ = 58; let pole: Float32Array | null = null; export const nowePole = (): Float32Array => new Float32Array(SX * SZ); export const wybierzPole = (p: Float32Array | null): void => { pole = p; };
const nrPola = (x: number, z: number): number => { const i = Math.floor(x / 0.55) + SX / 2, j = Math.floor(z / 0.55) + SZ / 2; return i < 0 || j < 0 || i >= SX || j >= SZ ? -1 : j * SX + i; };
const zryty = (x: number, z: number): number => { if (!pole) return 0; const k = nrPola(x, z); return k < 0 ? 0 : pole[k]; };
/** Ktoś tu stanął, zahamował albo upadł: `ile` 0..1. */ export function depcze(p: Float32Array, x: number, z: number, ile: number): void { const k = nrPola(x, z); if (k >= 0) p[k] += (1 - p[k]) * ile; }
let k = 0; const B: Bramka = { x: 18, z: 2.75, rs: 0.055, wys: 2.2, glab: 1.5, e: 0.45, siatka: { om: 13, zeta: 0.9, maks: 1.05, tarcie: 2.6, brzeg: 0.8 } }, A: V3 = [0, 0, 0];
zmianaBoiska(() => { k = kPowietrza(PILKA.obwod, PILKA.masa); B.x = BOISKO.dl / 2; B.z = BRAMKA.szer / 2; B.rs = BRAMKA.slupek / 2; B.wys = BRAMKA.wys; B.glab = BRAMKA.glebokosc; });

/** Jeden krok piłki nad piaskiem. `mapa` — ziarno nierówności; null — jak spodziewa się zawodnik (średni piasek, bez niespodzianek). */
export function krokPilki(s: StanPilki, dt: number, wiatr: P2, mapa: number | null, ramy = true): Kontakt | null {
  const P = PIASEK.pilka, F = PIASEK.powietrze, x0 = s.p[0], z0 = s.p[2]; if (s.p[1] > R + 0.002 || s.v[1] > 0.05) { wLocie(s, F, k, wiatr, A); const q = 1 - F.wygRot * dt; s.w[0] *= q; s.w[1] *= q; s.w[2] *= q; s.ziemia = false; }
  else { const v = H(s.v[0], s.v[2]); A[0] = A[1] = A[2] = 0; if (v > 1e-4) { const op = Math.min(v / dt, lin(P.toczenie[0], P.toczenie[1], mapa === null ? SREDNI : piasek(mapa, x0, z0) * (1 - 0.45 * zryty(x0, z0))) * F.g + oporToczenia(F, k, v)); A[0] = (-s.v[0] / v) * op; A[2] = (-s.v[2] / v) * op; } s.ziemia = true; }
  s.v[0] += A[0] * dt; s.v[1] += A[1] * dt; s.v[2] += A[2] * dt; s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt; let c: Kontakt | null = null;
  const zboczy = (kt: number) => { const ca = Math.cos(kt), sa = Math.sin(kt), vx = s.v[0]; s.v[0] = vx * ca - s.v[2] * sa; s.v[2] = vx * sa + s.v[2] * ca; };
  if (s.p[1] < R) { s.p[1] = R; const vn = -s.v[1]; if (vn > P.prog) { const zr = mapa === null ? 0 : zryty(s.p[0], s.p[2]), q = mapa === null ? SREDNI : piasek(mapa, s.p[0], s.p[2]) * (1 - 0.45 * zr), zo = lin(P.zostaje[0], P.zostaje[1], q); s.v[1] = vn * lin(P.odbicie[0], P.odbicie[1], q) * (1 - 0.22 * rampa(vn, 6, 14)); s.v[0] *= zo; s.v[2] *= zo; if (mapa !== null) zboczy((piasek(mapa + 7, s.p[0], s.p[2]) - 0.5) * 2 * P.krzywo * (0.75 + 0.7 * zr) * rampa(vn, 0.8, 5)); s.w[0] = s.w[0] * 0.4 + (s.v[2] / R) * 0.6; s.w[2] = s.w[2] * 0.4 - (s.v[0] / R) * 0.6; s.w[1] *= 0.5; c = "murawa"; } else { s.v[1] = 0; rotacjaToczenia(s, 0.9); } }
  else if (s.ziemia) { rotacjaToczenia(s, 0.9); if (mapa !== null && (Math.floor(x0 / 0.55) !== Math.floor(s.p[0] / 0.55) || Math.floor(z0 / 0.55) !== Math.floor(s.p[2] / 0.55))) { const v = H(s.v[0], s.v[2]), q = piasek(mapa + 3, s.p[0], s.p[2]); if (v > 1.8) { const zr = zryty(s.p[0], s.p[2]); s.v[1] = v * P.podskok * (0.75 + 0.7 * zr) * Math.max(0, q - 0.35); zboczy((piasek(mapa + 11, s.p[0], s.p[2]) - 0.5) * P.krzywo * 0.5 * (0.7 + 0.8 * zr)); } } } // grzbiet piasku: podskok i zmiana kierunku
  return (ramy ? bramkaPilka(s, dt, B) : null) ?? c;
}
/** Zwalnianie toczącej się piłki [m/s²]. */
export const hamuje = (v: number) => lin(PIASEK.pilka.toczenie[0], PIASEK.pilka.toczenie[1], SREDNI) * PIASEK.powietrze.g + oporToczenia(PIASEK.powietrze, k, v);
/** Podanie dołem na L metrów: tylko krótkie, bo piasek szybko je gasi. */
export function poPiasku(L: number, moc = 1): { v: number; T: number } { const a = hamuje(6), v = Math.min(13, Math.sqrt(2 * a * L + 6) * moc), v1 = Math.sqrt(Math.max(1, v * v - 2 * a * L)); return { v, T: L / ((v + v1) / 2) }; }
/** Czas lotu zagrania górą. */
export const czasLotu = (L: number, ostro = false) => Math.max(0.45, (ostro ? 0.3 : 0.42) + L * (ostro ? 0.036 : 0.042));
