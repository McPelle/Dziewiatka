// Lekka część zapisu kariery — wszystko, czego potrzebuje menu główne przed pierwszym obrazem (start gry).
// Wizytówki autozapisów (klub, liga, sezon) czytane z localStorage (dz_meta / dz_meta_kz) i sprawdzenie, czy jest zapis.
// Ciężka część (ui/zapis.ts: IndexedDB, rozpakowanie, `przygotuj` z migracjami, `zapisZTekstu`, `wczytaj`) razem z silnikiem gry
// (src/ui/silnikGry.ts) wczytuje się leniwie — import() dopiero po pokazaniu menu, po kliknięciu „Kontynuuj” albo przy wznowieniu.
// ZASADA: ten plik NIE importuje statycznie ./zapis ani src/engine (poza typami) — jeden import wciąga silnik z powrotem
// do paczki startowej i jego uruchomienie (ok. 0,7 s na słabym Androidzie) wraca przed menu. Test: parytet-trybow sekcja 265.
import type { StanGry } from "../engine/types";
import type * as SilnikGryT from "./silnikGry";

/** Krótka wizytówka zapisu (klub, liga, sezon) — menu pokazuje ją od razu, zanim wczyta się cała kariera. */
export type MetaMenu = { nazwa: string; herb?: string; liga: string; sezon: number };
export function metaMenu(): MetaMenu | null { try { return JSON.parse(window.localStorage.getItem("dz_meta") ?? "null"); } catch { return null; } }
export function metaMenuZawodnika(): MetaMenu | null { try { return JSON.parse(window.localStorage.getItem("dz_meta_kz") ?? "null"); } catch { return null; } }
/** Czy jest autozapis kariery (menedżera albo — `kz` — zawodnika): wizytówkę zapisuje każdy autozapis (ui/zapis.ts → zapisz). */
export const jestZapis = (kz = false): boolean => (kz ? metaMenuZawodnika() : metaMenu()) != null;

// ——— silnik gry: jedno leniwe wczytanie, potem wywołania synchroniczne jak przy imporcie statycznym ———
export type SilnikGry = typeof SilnikGryT;
let _silnik: SilnikGry | null = null;
let _laduje: Promise<SilnikGry> | null = null;
/** Wczytuje (raz) silnik gry z ciężką częścią zapisu. Po wczytaniu `silnikGry()` zwraca go synchronicznie. */
export function zaladujSilnik(): Promise<SilnikGry> {
  if (_silnik) return Promise.resolve(_silnik);
  if (!_laduje) {
    _laduje = import("./silnikGry").then((m) => (_silnik = m));
    _laduje.catch(() => { _laduje = null; }); // brak kawałka (offline, nowa wersja) — następne wywołanie spróbuje jeszcze raz
  }
  return _laduje;
}
/** Silnik, jeśli już wczytany (inaczej null) — dla kodu, który rysuje się także przed wczytaniem (menu). */
export const silnikGry = (): SilnikGry | null => _silnik;
// Brama startu: App.tsx otwiera ją po pierwszym obrazie menu (gdy „Kontynuuj karierę” jest już widoczne i przyjmuje dotyk),
// od razu przy wznowieniu kariery i przy każdym kliknięciu w menu. Do tego czasu dane gry i autozapis czekają (tło 3D menu też —
// leniwe/trojwymiar.tsx czeka na te same dane), żeby uruchomienie silnika nie zajęło wątku w chwili pierwszego dotyku.
let _otworz: () => void = () => {};
const _brama = new Promise<void>((ok) => { _otworz = ok; });
/** App.tsx: silnik może się wczytywać (wywołanie wielokrotne — bez skutku). */
export function startujSilnik(): void { if (!_otwarta) odczytZapisuWTle(); _otworz(); zaladujSilnik().catch(() => { /* offline: następna próba przy wywołaniu */ }); }
let _otwarta = false;
/** 2.1.23: przy otwarciu bramy odczyt i rozpakowanie autozapisu menedżera (IndexedDB) ruszają od razu — równolegle z wczytywaniem
 *  silnika, a nie po nim. Lekki moduł magazynu (ui/zapisMagazyn.ts, bez silnika); ui/zapis.ts → wczytaj bierze ten odczyt. */
function odczytZapisuWTle(): void {
  _otwarta = true; if (!jestZapis()) return;
  import("./zapisMagazyn").then((m) => { const a = m.AUTOZAPIS_MENEDZERA; m.odczytajWTle(a.klucz, a.pierscien, [...a.zapasowe]); }, () => { /* offline: wczytaj przeczyta sam */ });
}
/** Silnik po otwarciu bramy startu (prace w tle po menu — nie wcześniej). */
export const poStarcieSilnika = (): Promise<SilnikGry> => _brama.then(zaladujSilnik);
/** Po wczytaniu silnika — od razu (synchronicznie, jak dawny import statyczny), wcześniej — po wczytaniu. */
const zSilnikiem = <T>(f: (s: SilnikGry) => T | Promise<T>): Promise<T> => (_silnik ? Promise.resolve(f(_silnik)) : zaladujSilnik().then(f));

// ——— to samo API co ui/zapis.ts (App.tsx, tło 3D menu) — ciężka część wczytuje się przy pierwszym wywołaniu ———
// (dane gry i autozapis menedżera — po otwarciu bramy startu; pozostałe wywołuje kliknięcie albo gra, więc od razu)
export const wczytajDaneGry = (): Promise<void> => _brama.then(() => zSilnikiem((s) => s.zapis.wczytajDaneGry()));
export const wczytaj = (): Promise<StanGry | null> => _brama.then(() => zSilnikiem((s) => s.zapis.wczytaj()));
export const wczytajKarieraZawodnika = (): Promise<StanGry | null> => zSilnikiem((s) => s.zapis.wczytajKarieraZawodnika());
export const zapisz = (st: StanGry): Promise<void> => zSilnikiem((s) => s.zapis.zapisz(st));
/** B5: nowa kariera przechodzi przez kroki wczytania zaraz po pierwszym obrazie (najpóźniej przed pierwszym dniem i zapisem). */
export const przygotujNowaGrePozniej = (st: StanGry): void => { void zSilnikiem((s) => s.zapis.przygotujNowaGrePozniej(st)); };
export const usunZapis = (): Promise<void> => zSilnikiem((s) => s.zapis.usunZapis());
