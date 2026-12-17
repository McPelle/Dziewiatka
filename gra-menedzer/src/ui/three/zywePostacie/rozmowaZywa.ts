// ROZMOWA ŻYWA (P9, pkt 61) — JEDEN moduł dla konferencji przed i po meczu (Konferencja3D: menedżer, kariera zawodnika, wywiad
// po meczu, kadry) i rozmów (Rozmowa3D: gabinet trenera, prośba do menedżera, szatnia zawodnika). Obie sceny biorą stąd:
//   • GŁOS → USTA: podpięcie sygnału mowy (sygnalMowy) do mówców — kto mówi (rola + klucz osoby), start / granice słów / koniec,
//     mówiący przerywa pozostałych (jak w żywej rozmowie, nikt nie „mówi” równo z drugim),
//   • MIMIKA wg odpowiedzi: jedna tabela emocji (nastrój rozmowy, skutek odpowiedzi, unik, porażka, etykieta z generatora rozmów),
//   • ŻYCIE: krokZycia (zycie3d) — kontakt wzrokowy, sakkady, kiwanie na akcentach, mrugnięcie i oddech na granicy frazy,
//   • RENDERER i PRERENDER: uruchomScene (renderer/scenaZywa) — fabryka WebGPU/WebGL, kadr sceny, auto-jakość i bateria.
// Głos (ui/three/glos.ts: mow) ma osobę na stałe: płeć, wiek, DNA, region → własna barwa, wysokość i tempo (generator głosów);
// polskie głosy systemowe przydzielane osobom na stałe, a z pobranymi „Głosami gry” — neuronowe polskie głosy z DNA.
// Czysty moduł (bez THREE w czasie wykonania) — tester: npx tsx scripts/paczka-p9/tester.ts.
import { naMowe, type ZdarzenieMowy } from "./sygnalMowy";
import type { ZyciePostaci } from "./zycie3d";

/**
 * Podpina mówców sceny pod sygnał mowy. `wybierz` — postać, która mówi w danym zdarzeniu (rola z mow(): trener, zawodnik,
 * dziennikarz…; `kto` — klucz osoby), null — mówi ktoś spoza sceny. `wszyscy` — postacie, które milkną, gdy ktoś zaczyna.
 * Zwraca funkcję wypisania (sprzątanie sceny).
 */
export function podepnijMowcow(wybierz: (e: ZdarzenieMowy) => ZyciePostaci | null | undefined, wszyscy: () => (ZyciePostaci | null | undefined)[]): () => void {
  return naMowe((e) => {
    const z = wybierz(e); if (!z) return;
    if (e.typ === "start") { z.mowca.start(e.tekst, e.tempo, e.t); for (const x of wszyscy()) if (x && x !== z) x.mowca.przerwij(); }
    else if (e.typ === "slowo" && e.znak != null) z.mowca.slowo(e.znak, e.t);
    else if (e.typ === "koniec") z.mowca.koniec(e.t);
  });
}

/** Wejście mimiki: wszystko, co scena wie o rozmowie w tej chwili. */
export interface StanRozmowy {
  /** nastrój osoby −1..1 (rozmowa: emocja zawodnika; konferencja: skutek ostatniej odpowiedzi przez kilka sekund) */
  emo?: number;
  /** czy ta osoba właśnie mówi */
  mowi?: boolean;
  /** uniknęła odpowiedzi / odwraca wzrok */
  unik?: boolean;
  /** konferencja po porażce — przygaszony */
  porazka?: boolean;
  /** etykieta mimiki z generatora rozmów (EMOCJE w twarzModelu) — ma pierwszeństwo */
  mina?: string;
  /** rola: słuchacz reaguje słabiej (zdziwienie zamiast złości) */
  sluchacz?: boolean;
}

/**
 * Emocja twarzy z odpowiedzi — JEDNA tabela dla konferencji i rozmów (nazwy z twarzModelu.EMOCJE).
 * Złość przy stole to „kartka” (zaciśnięte usta i brwi), nie „krzyk” (otwarta szczęka — wyglądałoby jak wrzask).
 */
export function emocjaRozmowy(s: StanRozmowy): string {
  if (s.mina) return s.mina;
  const e = s.emo ?? 0;
  if (s.unik) return "skupienie";
  if (e > 0.35) return "radosc";
  if (e < -0.45) return s.sluchacz ? "zdziwienie" : "kartka";
  if (e < -0.2) return s.sluchacz ? "zdziwienie" : "porazka";
  if (s.porazka && !s.mowi) return "porazka";
  if (s.mowi) return "skupienie";
  return "neutralna";
}

/** Skutek odpowiedzi (znak sumy morale + kibice + zarząd z generatora konferencji: −1, 0, 1) → nastrój −1..1 do emocjaRozmowy. */
export const nastrojZReakcji = (reakcja: number) => Math.max(-1, Math.min(1, reakcja * 0.6));

/** Siła gestów i ust z temperamentu (DNA): 0,8 … 1,2 — ta sama dla osoby w każdej scenie. */
export const temperament = (dna: number | undefined, baza = 0.85) => baza + (((dna ?? 7) >>> 0) % 35) / 100;
