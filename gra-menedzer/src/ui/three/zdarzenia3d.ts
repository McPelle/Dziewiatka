// ZDARZENIA MECZU 3D (łatka 1.8) — jedna szyna zdarzeń widoku meczu 3D: kopnięcia w chwili kontaktu stopy z piłką, kontakty
// wolnej piłki (słupek, poprzeczka, siatka, murawa), koniec odcinka akcji (strzał, obrona, faul, róg…), gol, kartka, zmiana,
// gwizdki okresów gry. Nadaje WYŁĄCZNIE silnik 3D (Mecz3D), słuchają: dźwięk meczu (ui/dzwiek/most3d), komentarz
// (ui/komentarz3d) i — w przyszłości — kariera zawodnika. JEDEN SILNIK: menedżer i zawodnik słyszą i czytają to samo,
// bo wszystko wynika z tego, co naprawdę dzieje się na boisku 3D (a nie z tekstu minuty).
// Moduł czysty (bez DOM, bez three) — działa w testerach CLI.

export type Strona = "dom" | "gosc";
/** Odcinek akcji z silnika meczu (PunktAkcji.zdarzenie) — koniec odcinka w 3D. */
export type ZdarzenieOdcinka = "strzal" | "gol" | "obrona" | "slupek" | "rozny" | "wolny" | "karny" | "faul" | "aut" | "spalony";
export type RodzajKopniecia3D = "strzal" | "podanie" | "dlugie" | "prowadzenie" | "glowka" | "wybicie";
export type Powierzchnia3D = "slupek" | "poprzeczka" | "siatka" | "murawa";

export type Zdarzenie3D =
  /** początek nowej minuty meczu w 3D (sekwencja z silnika) */
  | { typ: "minuta"; min: number; polowa: number; gd: number; gg: number; dom: string; gosc: string; /** ważna chwila minuty (gwizdek okresu gry) */ wazne?: "przerwa" | "koniec" }
  /** kontakt stopy z piłką — pozycja w metrach (x wzdłuż boiska, z w poprzek), `kto` = id zawodnika */
  | { typ: "kopniecie"; rodzaj: RodzajKopniecia3D; kto?: string; strona?: Strona; x: number; z: number; sila: number; dlugosc?: number; doKogo?: string }
  /** kontakt wolnej piłki (fizyka cannon-es): v = prędkość uderzenia [m/s] */
  | { typ: "kontakt"; powierzchnia: Powierzchnia3D; x: number; y: number; z: number; v: number }
  /** piłka leci na bramkę z bliska — chwila przed strzałem/obroną (okazja) */
  | { typ: "okazja"; kto?: string; strona: Strona; x: number; z: number; dystans: number }
  /** koniec odcinka akcji: co się stało i z czyjej inicjatywy (`kto` = nośnik po zdarzeniu, `poprzedni` = zagrywający) */
  | { typ: "odcinek"; zd: ZdarzenieOdcinka; kto?: string; poprzedni?: string; strona?: Strona; x: number; z: number; dystans?: number }
  | { typ: "gol"; strona: Strona; kto?: string; asysta?: string; karny: boolean; glowka: boolean; dystans: number; gd: number; gg: number; min: number }
  | { typ: "kartka"; kolor: "zolta" | "czerwona"; kto: string; strona?: Strona; sztab?: boolean }
  | { typ: "zmiana"; wchodzi: string; schodzi: string; strona: Strona; kontuzja: boolean }
  | { typ: "gwizdek"; rodzaj: "start" | "przerwa" | "koniec" | "wznowienie" };

type Sluchacz = (z: Zdarzenie3D, t: number) => void;
const sluchacze = new Set<Sluchacz>();
let ostatnieT = -1e9, licznik = 0;
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** Nadaje zdarzenie (tylko silnik 3D). Błąd słuchacza nie przerywa klatki. */
export function nadajZdarzenie3D(z: Zdarzenie3D) {
  const t = teraz(); ostatnieT = t; licznik++;
  for (const f of sluchacze) { try { f(z, t); } catch { /* słuchacz nie może zatrzymać meczu */ } }
}
/** Subskrypcja — zwraca funkcję odpinającą. */
export function sluchajZdarzen3D(f: Sluchacz): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
/** Czy widok 3D nadawał w ostatnich `ms` (relacja minutowa nie dubluje wtedy reakcji, które gra już 3D). */
/** 2.1.24: scena 3D, która nadaje zdarzenia przez cały mecz (MeczGrany3D przez hak otoczenia) — relacja minutowa nie gra wtedy
 *  reakcji także w przestojach gry dłuższych niż okno czasu (inaczej reakcja trybun grała dwa razy: z relacji i z mostu dźwięku). */
let scen3D = 0;
export function scena3DNadaje(wl: boolean): void { scen3D = Math.max(0, scen3D + (wl ? 1 : -1)); }
export const zdarzenia3DZywe = (ms = 8000) => scen3D > 0 || teraz() - ostatnieT < ms;
export const liczbaZdarzen3D = () => licznik;
/** Tylko testy: czyści stan szyny. */
export function wyczyscZdarzenia3D() { sluchacze.clear(); ostatnieT = -1e9; licznik = 0; }
