// Hak P51 („wyniki z innych boisk”) — moduł BEZ importów silnika: sezon.ts woła go bez cyklu importów, implementację
// rejestruje relacjaMeczu/inneBoiska.ts (ładowany przez statystykiMeczu/zapis.ts).
// 2.1.23 („jeden organizm”): sezon.ts rejestruje tu swoje funkcje wejścia meczu (skład, widownia → atut boiska), więc podgląd
// innych boisk liczy mecz z tymi samymi danymi, co zwykła kolejka.
import type { Klub, Liga, Nastawienie, StanGry, Wynik } from "../types";

export interface DruzynaMeczuKolejki { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie }
export type DruzynaKolejki = (s: StanGry, id: string, rywal: string) => DruzynaMeczuKolejki;
/** Wejście meczu kolejki z sezon.ts: skład drużyny i widownia (frekwencja, sektor gości → atut boiska). */
export interface WejscieKolejki {
  druz: DruzynaKolejki;
  widownia: (s: StanGry, liga: Liga, r: number, dom: string, gosc: string, moj: boolean) => { widzowie: number; atutGosci: number; derbyNazwa: string | null | undefined | false; kd: Klub };
  atut: (widzowie: number, pojemnosc: number, derby: boolean) => number;
  /** przygotowanie kolejki (raz na kolejkę): rezerwy, powołania, urazy — przed wyborem składów */
  przedKolejka: (s: StanGry) => void;
}
/** Dane, z którymi kolejka gra mecz tła (porównywane z podglądem). */
export interface WejscieMeczuTla { dom: DruzynaMeczuKolejki; gosc: DruzynaMeczuKolejki; domAtut: number; derby: boolean }
interface Impl { przygotuj: (s: StanGry) => void; wynik: (s: StanGry, dom: string, gosc: string, wej: WejscieMeczuTla) => Wynik | null }
let IMPL: Impl | null = null;
let WEJ: WejscieKolejki | null = null;
export function ustawHakInnychBoisk(i: Impl) { IMPL = i; }
export function ustawWejscieKolejki(w: WejscieKolejki) { WEJ = w; }
export const wejscieKolejki = () => WEJ;
/** Przed meczem gracza oglądanym na żywo: mecze innych boisk tej kolejki liczone raz, z wejściem zwykłej kolejki. */
export function przygotujInneBoiska(s: StanGry) { IMPL?.przygotuj(s); }
/** Wynik meczu innego boiska policzonego przed kolejką — tylko gdy kolejka ma dla niego dokładnie to samo wejście
 *  (skład, atut boiska, derby, stan zawodników); inaczej null i mecz liczy zwykły tryb kolejki. */
export function wynikInnegoBoiska(s: StanGry, dom: string, gosc: string, wej: WejscieMeczuTla): Wynik | null { return IMPL ? IMPL.wynik(s, dom, gosc, wej) : null; }

/** 2.1.23 („jeden organizm”): losowanie wejścia meczu bez klubu gracza z ziarna pary (P43), a nie z kolejności meczów w pętli
 *  kolejki — ten sam skład i ta sama widownia w podglądzie innych boisk i w zwykłej kolejce. Implementację (mulberry32 z
 *  ziarna meczu) rejestruje relacjaMeczu/losPary.ts; bez niej — zwykłe losowanie. */
type LosPary = <T>(s: StanGry, dom: string, gosc: string, rodzaj: string, f: () => T) => T;
let LOS: LosPary | null = null;
export function ustawLosPary(f: LosPary) { LOS = f; }
export function losPary<T>(s: StanGry, dom: string, gosc: string, wlacz: boolean, rodzaj: string, f: () => T): T {
  return wlacz && LOS ? LOS(s, dom, gosc, rodzaj, f) : f();
}
