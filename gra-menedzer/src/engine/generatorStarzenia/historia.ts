// Generator starzenia — historia życia osoby (2.0.0): stres w pracy i ślady kariery. Wspólne dla WSZYSTKICH trybów i postaci:
// kariera menedżera (trener gracza po zwolnieniach i seriach porażek), kariera zawodnika (złamany nos, blizny po urazach) i świat AI.
// Dane trwałe leżą w stanie gry (Zawodnik.slady, StanGry.trenerStres); tu — rejestr DNA → historia dla rendererów, które znają
// tylko DNA (portrety, modele 3D), i deterministyczne reguły (bez losowania z globalnego strumienia — nie zmienia przebiegu gry).
import { losDna } from "../dna";
import { przyNowejGrze } from "../resetModulow";

/** Trwałe ślady kariery na twarzy/ciele (zostają do końca życia). */
export interface SladyKariery {
  /** sezon, w którym złamano nos (krzywy grzbiet nosa) */ nos?: number;
  /** blizna: 1 łuk brwiowy, 2 policzek, 4 broda (kody jak ParametryTwarzy.blizna) */ blizna?: 1 | 2 | 4;
  /** sezon blizny */ bliznaSezon?: number;
}
export interface HistoriaOsoby {
  /** skumulowany stres zawodowy 0..1 (zwolnienia, serie porażek, presja) — przyspiesza siwienie i zmarszczki */ stres?: number;
  slady?: SladyKariery;
}

const rejestr = new Map<number, HistoriaOsoby>();
let wersja = 0;
przyNowejGrze(() => { rejestr.clear(); wersja++; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (ślady urazów i stres — odtwarzane ze stanu przy wczytaniu)
/** Wersja rejestru (do kluczy pamięci portretów). */
export function wersjaHistorii(): number { return wersja; }
export function historiaOsoby(dna: number | undefined): HistoriaOsoby | undefined { return dna == null ? undefined : rejestr.get(dna >>> 0); }
/** Zapisuje historię osoby (scala z poprzednią). Puste = usunięcie. */
export function ustawHistorieOsoby(dna: number | undefined, h: HistoriaOsoby | undefined): void {
  if (dna == null) return;
  const k = dna >>> 0, st = rejestr.get(k);
  const nowa: HistoriaOsoby = { ...(st ?? {}), ...(h ?? {}) };
  if (h?.slady) nowa.slady = { ...(st?.slady ?? {}), ...h.slady };
  if (nowa.stres == null || !(nowa.stres > 0)) delete nowa.stres;
  if (!nowa.slady || !Object.keys(nowa.slady).length) delete nowa.slady;
  if (JSON.stringify(st ?? {}) === JSON.stringify(nowa)) return;
  if (Object.keys(nowa).length) rejestr.set(k, nowa); else rejestr.delete(k);
  wersja++;
  if (rejestr.size > 20000) rejestr.delete(rejestr.keys().next().value as number);
}

/** Klucz historii osoby (do klucza portretu) — pusty, gdy brak. */
export function kluczHistorii(dna: number | undefined): string {
  const h = historiaOsoby(dna); if (!h) return "";
  return `h${h.stres != null ? Math.round(h.stres * 20) : ""}${h.slady?.nos != null ? "n" : ""}${h.slady?.blizna ?? ""}`;
}

/** Ślad po urazie (deterministycznie z DNA i dnia urazu — bez globalnego losowania): urazy głowy i stłuczenia czasem
 *  kończą się złamanym nosem albo rozcięciem łuku brwiowego (szwy → blizna). Zwraca nowy ślad albo undefined. */
export function sladPoUrazie(dna: number, typ: string, dzien: number, sezon: number, obecne?: SladyKariery): SladyKariery | undefined {
  if (!/stłuczenie|wstrząśnienie|złamanie kości/.test(typ)) return undefined;
  const r = losDna(((dna >>> 0) ^ Math.imul(dzien | 0, 0x9e3779b1)) >>> 0);
  const u = r();
  const glowa = /wstrząśnienie/.test(typ) ? 3 : 1; // uraz głowy — znacznie częściej
  if (obecne?.nos == null && u < 0.035 * glowa) return { nos: sezon };
  if (obecne?.blizna == null && u > 1 - 0.03 * glowa) { const b = r(); return { blizna: b < 0.6 ? 1 : b < 0.85 ? 2 : 4, bliznaSezon: sezon }; }
  return undefined;
}

/** Stres trenera z jego historii: zwolnienia (zakończone etaty), seria porażek, lata pod presją. 0..1, rośnie i zostaje. */
export function stresZHistorii(o: { zwolnienia?: number; seriaPorazek?: number; lataPracy?: number }): number {
  const z = Math.max(0, o.zwolnienia ?? 0), s = Math.max(0, o.seriaPorazek ?? 0), l = Math.max(0, o.lataPracy ?? 0);
  return Math.max(0, Math.min(1, z * 0.14 + Math.min(0.3, Math.max(0, s - 2) * 0.05) + Math.min(0.25, l * 0.012)));
}

/** Wyblakniecie tatuażu z wiekiem (słońce, lata od wykonania): 0 świeży … ~0.55 mocno wyblakły (50+ lat). */
export function wyblakniecieTatuazu(wiek: number, wiekTatuazu = 20): number {
  const lata = Math.max(0, wiek - wiekTatuazu);
  return Math.min(0.55, lata * 0.011);
}
