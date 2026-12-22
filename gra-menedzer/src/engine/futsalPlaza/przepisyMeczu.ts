// Sesja 3 (2.1.19) — przepisy meczowe hali i plaży (lista P122–P150): czyste funkcje + teksty do zakładki „Zasady” (bez źródeł w UI —
// organ, uchwała i artykuł w README). Ten sam kod w 4 karierach.
import type { Dyscyplina } from "./typy";

export interface ZawodnikProtokolu { id: string; wiek: number; rokUr?: number; polak: boolean; ue: boolean; bramkarz?: boolean }
export interface PozycjaPrzepisu { kod: string; dysc: Dyscyplina | "obie"; tresc: string }
export const PRZEPISY_MECZU: PozycjaPrzepisu[] = [];
const dodaj = (p: PozycjaPrzepisu) => { if (!PRZEPISY_MECZU.some((x) => x.kod === p.kod)) PRZEPISY_MECZU.push(p); };

// ——— P122: protokół meczu futsalu — do 14 zawodników (5 + 9 rezerwowych), zmiany lotne bez limitu ———
// Przepisy Gry w Futsal FIFA 2025/26: Przepis 3.1 (najwyżej 5 zawodników na boisku, w tym bramkarz; mecz nie rozpoczyna się / nie jest
// wznawiany, gdy drużyna ma mniej niż 3), 3.2 (zmiany bez limitu, w rozgrywkach oficjalnych najwyżej 9 rezerwowych), 3.4 (zmiany „lotne”
// w strefie zmian, także w czasie gry, bez zgody sędziego; zmieniony zawodnik może wrócić). Regulamin Futsal Ekstraklasy art. 32.4
// (protokół 14 zawodników, pierwszych pięciu rozpoczyna mecz), art. 26.5 (dziewięciu rezerwowych).
export const PROTOKOL = { futsal: { naBoisku: 5, rezerwowiMax: 9, max: 14, min: 3 }, plaza: { naBoisku: 5, rezerwowiMax: 7, max: 12, min: 3 } };
dodaj({ kod: "P122", dysc: "futsal", tresc: "Protokół meczu futsalu: do 14 zawodników — pięciu rozpoczyna mecz, dziewięciu rezerwowych; zmiany lotne bez limitu, w strefie zmian, także w trakcie gry; zmieniony zawodnik może wrócić. Mecz nie rusza, gdy drużyna ma mniej niż trzech zawodników." });

export interface WynikProtokolu { ok: boolean; sklad: string[]; rezerwowi: string[]; bledy: string[] }
/** Sprawdzenie protokołu (liczba zawodników; kolejne przepisy dopisują swoje warunki — P124, P140). */
export function sprawdzProtokol(d: Dyscyplina, lista: ZawodnikProtokolu[]): WynikProtokolu {
  const P = PROTOKOL[d]; const bledy: string[] = [];
  if (lista.length > P.max) bledy.push(`za dużo zawodników w protokole (${lista.length} > ${P.max})`);
  if (lista.length < P.min) bledy.push(`za mało zawodników — mecz nie może się rozpocząć (${lista.length} < ${P.min})`);
  for (const w of WARUNKI_PROTOKOLU) { const b = w(d, lista); if (b) bledy.push(b); }
  return { ok: !bledy.length, sklad: lista.slice(0, P.naBoisku).map((z) => z.id), rezerwowi: lista.slice(P.naBoisku, P.max).map((z) => z.id), bledy };
}
/** Warunki dodatkowe (P124 — obcokrajowcy i młodzieżowcy). */
export const WARUNKI_PROTOKOLU: ((d: Dyscyplina, l: ZawodnikProtokolu[]) => string | undefined)[] = [];
/** Zmiany lotne: liczba zmian w meczu nie jest ograniczona (Przepis 3.2) — zmiana dozwolona zawsze, gdy zawodnik jest w protokole. */
export const zmianaDozwolona = (d: Dyscyplina, rezerwowi: string[], kto: string) => rezerwowi.includes(kto) && (d === "futsal" || d === "plaza");

// ——— P123: walkower i wycofanie drużyny (futsal) ———
// Regulamin Futsal Ekstraklasy art. 5.6.1 — walkower 0:5 (m.in. niestawienie się lub spóźnienie ponad 15 min, nieuprawniony zawodnik, zejście
// z boiska / mniej niż 3 zawodników, wykluczony nie opuszcza boiska w 2 min, więcej niż 2 zawodników spoza UE w protokole); art. 5.7 — walkower
// obustronny; art. 5.8 — gdy rzeczywisty wynik był korzystniejszy dla drużyny poszkodowanej, wynik zostaje; art. 8 — wycofanie: spadek o dwie
// klasy, nierozegranie 3 meczów z winy klubu — ostatnie miejsce, wykluczenie, spadek o dwie klasy. Uchwała PZPN II/25 z 11.08.2025 (I i II liga):
// art. 19 — walkower 0:5 (wg uchwały IX/140), art. 9 ust. 4 — kara za niestawienie: I liga 5000 zł, II liga 2000 zł, art. 9 ust. 1–3 — wycofanie:
// spadek o jedną klasę, 3 nierozegrane mecze — wykluczenie; mniej niż 50% rozegranych meczów — wyniki anulowane, co najmniej 50% — pozostałe mecze
// walkowerem dla rywali.
export type PowodWalkowera = "niestawienie" | "spoznienie15" | "nieuprawniony" | "mniejNiz3" | "wykluczonyNieZszedl" | "obcokrajowcy";
export const WALKOWER = { wynik: [0, 5] as [number, number], karyNiestawienie: { fI: 5000, fII: 2000 } as Record<string, number> };
dodaj({ kod: "P123", dysc: "futsal", tresc: "Walkower w futsalu: 0:5 — za niestawienie się lub spóźnienie ponad 15 minut, nieuprawnionego zawodnika, mniej niż trzech zawodników, wykluczonego, który nie zszedł w 2 minuty, albo zbyt wielu zawodników spoza UE; gdy wynik na boisku był korzystniejszy dla poszkodowanych — zostaje. Wycofanie z Futsal Ekstraklasy: spadek o dwie klasy; z I i II ligi: o jedną; trzy nierozegrane mecze — wykluczenie. Przy mniej niż połowie rozegranych meczów wyniki drużyny są anulowane, przy co najmniej połowie — pozostałe mecze kończą się walkowerami." });
/** Wynik po walkowerze dla drużyny `winna` (0 = gospodarz, 1 = gość, 2 = obie); `boisko` — wynik rzeczywisty (art. 5.8). */
export function walkowerFutsal(winna: 0 | 1 | 2, boisko?: [number, number]): { ga: number; gb: number; obustronny: boolean } {
  if (winna === 2) return { ga: 0, gb: 0, obustronny: true };
  const w: [number, number] = winna === 0 ? [0, 5] : [5, 0];
  if (boisko) { const poszk = winna === 0 ? 1 : 0; const roz = (x: [number, number]) => (poszk === 0 ? x[0] - x[1] : x[1] - x[0]); if (roz(boisko) > roz(w)) return { ga: boisko[0], gb: boisko[1], obustronny: false }; }
  return { ga: w[0], gb: w[1], obustronny: false };
}
/** Skutki wycofania drużyny z ligi. */
export function wycofanieFutsal(kod: string, rozegrane: number, wszystkie: number, nierozegraneZWiny = 0) {
  const spadek = kod === "fEkstra" ? 2 : 1; const wykluczenie = nierozegraneZWiny >= 3;
  return { spadekKlas: spadek, wykluczenie, wyniki: kod === "fEkstra" ? "ostatnie miejsce" : rozegrane < wszystkie / 2 ? "anulowane" : "pozostałe mecze walkowerem", kara: WALKOWER.karyNiestawienie[kod] ?? 0 };
}
