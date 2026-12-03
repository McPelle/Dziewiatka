// Generator wizerunku — rejestr w pamięci (RAM): klucze zdjęć, DNA → klucz, osoba → klucz, subskrypcje.
// CZYSTY TypeScript bez react-native — importuje go kod 3D (wizerunek3d.ts → twarzModelu.ts) i strony testowe 3D.
// Wczytywanie z pamięci urządzenia (IndexedDB/AsyncStorage) wstrzykuje index.ts przez `ustawLadowarke`.
import type { StanGry } from "../../engine/types";

/** Rekord wizerunku: duża wersja (512 px, do 3D i dużych portretów), miniatura (128 px, listy), kolory i kadr. */
export interface RekordWizerunku {
  klucz: string;
  /** data URI JPEG 512×512 (kadr na twarz) */ duze: string;
  /** data URI JPEG 128×128 */ mini: string;
  /** średnia karnacja i kolor włosów (#rrggbb) oraz indeksy palet modelu 3D */
  skora: string; wlosy: string; skoraIdx: number; wlosyIdx: number;
  /** fryzura i zarost z obrysu zdjęcia (TwarzCechy.stylWlosow / zarost); brak w starych rekordach */ stylIdx?: number; zarostIdx?: number;
  /** kadr wybrany w edytorze (do ponownej edycji) */ kadr?: { x: number; y: number; zoom: number; obrot: number; auto?: boolean };
  utworzono: number;
}

/** Cechy wyglądu ze zdjęcia: karnacja, kolor włosów, fryzura i zarost (model 3D, rejestr osób, z.twarz). */
export interface CechyWizerunku { skora: number; wlosy: number; stylWlosow?: number; zarost?: number }
export function cechyRekordu(r: RekordWizerunku): CechyWizerunku {
  return { skora: r.skoraIdx, wlosy: r.wlosyIdx, ...(r.stylIdx != null ? { stylWlosow: r.stylIdx } : {}), ...(r.zarostIdx != null ? { zarost: r.zarostIdx } : {}) };
}
let ladowarka: ((klucz: string) => Promise<RekordWizerunku | null>) | null = null;
let poWczytaniu: () => void = () => undefined;
/** Wstrzyknięcie odczytu z pamięci urządzenia (index.ts) i reakcji na wczytanie (rejestr osób 3D). */
export function ustawLadowarke(f: (klucz: string) => Promise<RekordWizerunku | null>, po: () => void) { ladowarka = f; poWczytaniu = po; }

export const OSOBA_TRENERA = "trener";
export const osobaZawodnika = (id: string) => `zawodnik:${id}`;
export const TEKST_PRYWATNOSCI = "🔒 Zdjęcie zostaje wyłącznie na tym urządzeniu (pamięć przeglądarki/telefonu). Gra nigdzie go nie wysyła — żadnych serwerów, zewnętrznych usług ani analityki. Trafi do pliku tylko wtedy, gdy sam wyeksportujesz zapis.";

export type Wizerunek =
  | { rodzaj: "zdjecie"; osobaId: string; klucz: string; duze: string; mini: string; skora: string; wlosy: string; cechy: CechyWizerunku; dna?: number }
  | { rodzaj: "generowany"; osobaId: string; dna?: number; /** klucz zdjęcia, które jeszcze się wczytuje z pamięci urządzenia */ oczekuje?: string };

// ——— pamięć (RAM) ———
export const pamiec = new Map<string, RekordWizerunku>();
export const wczytywane = new Set<string>();
export const dnaKlucz = new Map<number, string>();
export const osobaKlucz = new Map<string, string>();
export const osobaDna = new Map<string, number>();
let wersja = 0;
const sluchacze = new Set<() => void>();
export function zmiana() { wersja++; for (const f of [...sluchacze]) { try { f(); } catch { /* */ } } }
/** Subskrypcja zmian (wczytanie zdjęcia z IndexedDB, nowe zdjęcie) — zwraca funkcję wypisania. */
export function sluchajWizerunkow(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
export const wersjaWizerunkow = () => wersja;

export const czyKluczWizerunku = (t?: string | null): t is string => typeof t === "string" && t.startsWith("wiz:");
export const czyDataUri = (t?: string | null): t is string => typeof t === "string" && /^(data:image\/|blob:|file:|content:|https?:)/.test(t);

/** Rekord z pamięci; gdy go nie ma — dociąga z IndexedDB w tle (i powiadamia słuchaczy). */
export function rekordWizerunku(klucz: string): RekordWizerunku | null {
  const r = pamiec.get(klucz);
  if (!r) dociagnij(klucz);
  return r ?? null;
}
function dociagnij(klucz: string) {
  if (wczytywane.has(klucz)) return;
  wczytywane.add(klucz);
  if (!ladowarka) { wczytywane.delete(klucz); return; }
  ladowarka(klucz).then((r) => { if (r) { pamiec.set(klucz, r); poWczytaniu(); zmiana(); } }).catch(() => undefined);
}

// ——— osoby w stanie gry ———
export function kluczeStanu(s: StanGry): string[] {
  const out = new Set<string>();
  if (czyKluczWizerunku(s.trenerZdjecie)) out.add(s.trenerZdjecie);
  for (const z of Object.values(s.zawodnicy ?? {})) if (z && czyKluczWizerunku(z.zdjecie)) out.add(z.zdjecie);
  return [...out];
}
/** Klucz zdjęcia osoby w stanie: „trener” → s.trenerZdjecie, „zawodnik:ID” → zawodnik.zdjecie. */
export function kluczOsoby(s: StanGry, osobaId: string): string | undefined {
  if (osobaId === OSOBA_TRENERA) return s.trenerZdjecie;
  if (osobaId.startsWith("zawodnik:")) return s.zawodnicy?.[osobaId.slice(9)]?.zdjecie;
  return undefined;
}
function zRekordu(osobaId: string, r: RekordWizerunku, dna?: number): Wizerunek {
  return { rodzaj: "zdjecie", osobaId, klucz: r.klucz, duze: r.duze, mini: r.mini, skora: r.skora, wlosy: r.wlosy, cechy: cechyRekordu(r), dna };
}

/**
 * GŁÓWNE API: wizerunek osoby. `osobaId`: „trener” (trener gracza), „zawodnik:<id>”, „dna:<liczba>”.
 * Ze stanem (`s`) — klucz wprost z pola zapisu; bez stanu — z rejestru zbudowanego przy wczytaniu kariery.
 */
export function wizerunekOsoby(osobaId: string, s?: StanGry): Wizerunek {
  let klucz: string | undefined, dna: number | undefined;
  if (osobaId.startsWith("dna:")) { dna = Number(osobaId.slice(4)) >>> 0; klucz = dnaKlucz.get(dna); }
  else {
    dna = s ? (osobaId === OSOBA_TRENERA ? s.trenerDna : s.zawodnicy?.[osobaId.slice(9)]?.dna) : osobaDna.get(osobaId);
    klucz = s ? kluczOsoby(s, osobaId) : osobaKlucz.get(osobaId);
  }
  if (czyKluczWizerunku(klucz)) { const r = rekordWizerunku(klucz); return r ? zRekordu(osobaId, r, dna) : { rodzaj: "generowany", osobaId, dna, oczekuje: klucz }; }
  return { rodzaj: "generowany", osobaId, dna };
}
/** Wizerunek po DNA (sceny 3D i portrety znające tylko DNA). null = osoba bez zdjęcia. */
export function wizerunekPoDna(dna?: number | null): Extract<Wizerunek, { rodzaj: "zdjecie" }> | null {
  if (dna == null) return null;
  const w = wizerunekOsoby("dna:" + (dna >>> 0));
  return w.rodzaj === "zdjecie" ? w : null;
}
/**
 * Obraz do portretu 2D (Twarz.tsx): pole `zdjecie` (klucz albo stare data URI) albo DNA osoby.
 * Zwraca uri w rozmiarze dopasowanym do portretu (miniatura do list, 512 px do dużych) i cechy kolorów; null = generowany.
 */
export function obrazPortretu(zdjecie: string | undefined, dna: number | undefined, rozmiar: number): { uri: string; cechy?: CechyWizerunku; klucz?: string } | null {
  let klucz: string | undefined;
  if (czyKluczWizerunku(zdjecie)) klucz = zdjecie;
  else if (czyDataUri(zdjecie)) return { uri: zdjecie };
  else if (dna != null) klucz = dnaKlucz.get(dna >>> 0);
  if (!klucz) return null;
  const r = rekordWizerunku(klucz);
  if (!r) return null;
  return { uri: rozmiar > 72 ? r.duze : r.mini, cechy: cechyRekordu(r), klucz };
}
