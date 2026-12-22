// Łatka 2.1.18 — DNA kibica z miejsca na stadionie (karnetowicz): stałe dla stadionu (klub gospodarza), NIGDY z pary klubów.
// Gwarancja unikalności: DNA = fmix32(blok·2^20 + strefa·2^16 + nr) — fmix32 (mieszanie MurmurHash3) jest BIJEKCJĄ 32-bitową,
// więc różne miejsca dają zawsze różne DNA. Blok (12 bitów) przydziela rejestr stadionów (unikalny w zapisie), strefa (4 bity)
// to trybuna × poziom (S, N, W, E, narożniki X, ławki L — dolny/górny), nr (16 bitów) — numer miejsca w strefie.
// Osoby rejestru (stewardzi, policja…) dostają DNA spoza bloków kibiców (sprawdzane odwrotnością fmix32) — zero kolizji z tłumem.

import { przyNowejGrze } from "../resetModulow";
const imul = Math.imul;
/** Odwrotność liczby nieparzystej mod 2^32 (Newton). */
const odwrotnosc = (a: number) => { let x = a >>> 0; for (let i = 0; i < 5; i++) x = imul(x, (2 - imul(a, x)) >>> 0) >>> 0; return x >>> 0; };
const M1 = 0x85ebca6b, M2 = 0xc2b2ae35, M1i = odwrotnosc(M1), M2i = odwrotnosc(M2);

/** fmix32 (bijekcja). */
export function mieszaj(x: number): number { let h = x >>> 0; h ^= h >>> 16; h = imul(h, M1) >>> 0; h ^= h >>> 13; h = imul(h, M2) >>> 0; h ^= h >>> 16; return h >>> 0; }
/** Odwrotność fmix32. */
export function odmieszaj(y: number): number {
  let h = y >>> 0; h ^= h >>> 16; h = imul(h, M2i) >>> 0; h ^= (h >>> 13) ^ (h >>> 26); h = imul(h, M1i) >>> 0; h ^= h >>> 16; return h >>> 0;
}

export const BLOKOW = 4096;
const STREFY: Record<string, number> = { S: 0, N: 1, W: 2, E: 3, X: 4, L: 5, T: 6 /* otoczenie stadionu (kolejki, bramy) */, G: 7 /* zarezerwowane: osoby sceny (intruz, dach) */ };
/** Numer strefy (0..15): trybuna × poziom. Nieznana trybuna — jak narożniki (X). */
export function strefaMiejsca(trybuna: string, gora: 0 | 1 | number): number {
  const baza = STREFY[trybuna] ?? 4;
  return ((baza & 7) << 1) | (gora ? 1 : 0);
}

const hasz = (t: string) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = imul(h, 0x01000193); } return mieszaj(h); };
/** Blok bez rejestru (scena bez stanu gry, np. menu) — stały z id klubu. */
export const blokZId = (klubId: string) => hasz(`blokKibicow:${klubId}`) % BLOKOW;

// pamięć bloków z rejestru (ustawiana przez silnik przy obsadzaniu i wczytaniu zapisu) — sceny 3D bez stanu gry czytają stąd
const _bloki = new Map<string, number>();
export function zapamietajBlok(klubId: string, blok: number) { _bloki.set(klubId, blok); }
export function blokStadionu(klubId: string): number { return _bloki.get(klubId) ?? blokZId(klubId); }
export function wyczyscBloki() { _bloki.clear(); }
przyNowejGrze(wyczyscBloki);

/** DNA kibica na miejscu `nr` strefy (trybuna, poziom) stadionu klubu — ten sam karnetowicz co mecz, unikalny w rejestrze. */
export function dnaKibicaMiejsca(klubId: string, trybuna: string, gora: 0 | 1 | number, nr: number, blok = blokStadionu(klubId)): number {
  return mieszaj(((blok & 0xfff) << 20) | (strefaMiejsca(trybuna, gora) << 16) | (nr & 0xffff));
}
/** Blok, z którego pochodzi DNA (do wykluczania kolizji osób rejestru z tłumem). */
export const blokDna = (dna: number) => odmieszaj(dna) >>> 20;
