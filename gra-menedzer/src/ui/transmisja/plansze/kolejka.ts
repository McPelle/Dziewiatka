// API plansz transmisji dla sceny meczu (sesja 4 — reżyser/kamera decyduje KIEDY, sesja 7 — CO i JAK wygląda).
// Czysty TypeScript (bez Reacta): Mecz3D / reżyser woła `pokazPlansze(typ, dane)`, warstwa WarstwaPlanszTV (MeczNaZywo)
// rysuje planszę w stylu rozgrywek meczu. Opis w README.md obok.
import type { Sytuacja, TypPlanszy, ZdarzeniePlanszy } from "../../../engine/realizmMeczu/planszeTV";

/** Dane plansz wywoływanych przez reżysera. Plansze z silnika (gol, kartka, zmiana, VAR, doliczony, kontuzja, ostrzeżenie
 *  kartki) warstwy pokazują SAME z danych meczu — wywołanie ich tutaj tylko przypomina („pokaż jeszcze raz”). */
export interface DanePlansz {
  napisSytuacji: { sytuacja: Sytuacja } | { tekst: string };
  /** pełnoekranowy pas zdarzenia (Gra B): gol / faul / rzut rożny / karny / spalony / rzut wolny */
  planszaZdarzenia: { zdarzenie: ZdarzeniePlanszy; podpis?: string; /** karta zawodnika (gol, kartka, karny) */ zawodnikId?: string };
  kontuzja: { zawodnikId: string; min?: number };
  strzal: { zawodnikId: string; strzaly: number; celne: number };
  ostrzezenieKartki: { zawodnikId: string; min?: number };
  zawodnikMeczu: { zawodnikId?: string };
  wipePowtorki: { napis?: string };
  statystyki: { etap: "przerwa" | "koniec" };
  przerwa: Record<string, never>;
  koniec: Record<string, never>;
}
export type TypPlanszyApi = keyof DanePlansz & TypPlanszy;
export interface WpisPlanszy<T extends TypPlanszyApi = TypPlanszyApi> { id: number; typ: T; dane: DanePlansz[T]; /** ms; brak — domyślny czas planszy */ czas?: number }

type Sluchacz = (w: WpisPlanszy | { id: number; schowaj: true }) => void;
const sluchacze = new Set<Sluchacz>();
let licznik = 0;

/** Pokaż planszę (kolejka — plansze w tym samym miejscu ekranu nie nachodzą na siebie). Zwraca id do `schowajPlansze`. */
export function pokazPlansze<T extends TypPlanszyApi>(typ: T, dane: DanePlansz[T], opcje?: { czas?: number }): number {
  const w: WpisPlanszy<T> = { id: ++licznik, typ, dane, czas: opcje?.czas };
  for (const f of sluchacze) { try { f(w as WpisPlanszy); } catch { /* plansza nie zatrzymuje meczu */ } }
  return w.id;
}
/** Schowaj planszę o danym id (np. „Dotknij, aby pominąć”) albo wszystkie (bez id). */
export function schowajPlansze(id = 0): void { for (const f of sluchacze) { try { f({ id, schowaj: true }); } catch { /* — */ } } }
/** Subskrypcja (WarstwaPlanszTV); zwraca funkcję odpinającą. */
export function subskrybujPlansze(f: Sluchacz): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
/** Czy jakaś warstwa plansz jest zamontowana (reżyser może pominąć wołanie, gdy obraz jest bez oprawy). */
export const warstwaPlanszAktywna = (): boolean => sluchacze.size > 0;
