// SYGNAŁ MOWY — lekka szyna zdarzeń między głosem gry (ui/three/glos.ts: mow) a scenami 3D (konferencja, rozmowa, szatnia).
// Scena dostaje: kto mówi (rola + klucz osoby), co mówi (tekst) i w jakim tempie — oraz, gdy przeglądarka to podaje,
// granice słów i koniec wypowiedzi. Usta postaci (mowa3d.ts) są wtedy zsynchronizowane z prawdziwym głosem;
// przy wyłączonym głosie (lub bez syntezy mowy) postać i tak „mówi” w tempie tekstu, który gracz czyta na ekranie.
// Bez importów — moduł może importować i glos.ts, i każda scena (bez cykli).

export type TypMowy = "start" | "slowo" | "koniec";
export interface ZdarzenieMowy {
  typ: TypMowy;
  /** rola głosu z mow(): dziennikarz, trener, zawodnik, prezes, sztab… */
  rola: string;
  /** klucz osoby z mow() (imię i nazwisko, id) — scena może rozróżnić mówiącego w tej samej roli */
  kto?: string;
  tekst: string;
  /** mnożnik tempa (1 = zwykłe) */
  tempo: number;
  /** indeks znaku bieżącego słowa (typ „slowo”) */
  znak?: number;
  /** czy słychać prawdziwy głos (false — tylko tempo tekstu) */
  dzwiek: boolean;
  /** performance.now() zdarzenia */
  t: number;
}
type Sluchacz = (z: ZdarzenieMowy) => void;
const sluchacze = new Set<Sluchacz>();

/** Zapis na zdarzenia mowy; zwraca funkcję wypisania (wołać przy sprzątaniu sceny). */
export function naMowe(cb: Sluchacz): () => void { sluchacze.add(cb); return () => { sluchacze.delete(cb); }; }

/** Nadanie zdarzenia (glos.ts). Błąd jednej sceny nie psuje mowy ani innych scen. */
export function nadajMowe(z: Omit<ZdarzenieMowy, "t"> & { t?: number }): void {
  const pelne: ZdarzenieMowy = { ...z, t: z.t ?? (typeof performance !== "undefined" ? performance.now() : Date.now()) };
  for (const s of sluchacze) { try { s(pelne); } catch { /* scena 3D — bez wpływu na głos */ } }
}
