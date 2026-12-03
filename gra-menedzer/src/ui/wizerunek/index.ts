// ———————————————————————— GENERATOR WIZERUNKU ————————————————————————
// Jedno źródło obrazu osoby w całej grze: `wizerunekOsoby(osobaId)` mówi, czy osoba ma ZDJĘCIE wgrane przez gracza
// (trener gracza, własny zawodnik — edytor/kreator), czy wygląd GENEROWANY (DNA → portret 3D / model 3D).
//  • 2D: Twarz.tsx (każdy portret, awatar, karta, lista składu, rozmowa, zdjęcie drużyny, ekran trenera) pyta to API
//    po kluczu w polu `zdjecie` albo po DNA osoby — ekrany nie muszą niczego przekazywać.
//  • 3D: wizerunek3d.ts (hak w twarzModelu.ustawTwarz) nakłada zdjęcie na przód głowy modelu w każdej scenie
//    (Mecz3D: boisko, ławka, strefa techniczna; konferencja, rozmowa, szatnia, prezentacja); karnacja i włosy modelu
//    z kolorów zdjęcia (z.twarz / rejestr osób twarzParametry).
//  • Zapis gry trzyma tylko klucz „wiz:…”; zdjęcia (512 px + 128 px) są w IndexedDB (magazyn.ts); eksport zapisu je zawiera.
// PRYWATNOŚĆ: zdjęcie nigdy nie opuszcza urządzenia — brak wysyłek, zewnętrznych API i analityki.
import type { StanGry, TwarzCechy, Zawodnik } from "../../engine/types";
import { zapamietajOsobe } from "../three/twarzParametry";
import { wczytajRekord, zapiszRekord, type RekordWizerunku } from "./magazyn";
import { haszTekstu } from "./obraz";
export type { RekordWizerunku } from "./magazyn";

export const OSOBA_TRENERA = "trener";
export const osobaZawodnika = (id: string) => `zawodnik:${id}`;
export const TEKST_PRYWATNOSCI = "🔒 Zdjęcie zostaje wyłącznie na tym urządzeniu (pamięć przeglądarki/telefonu). Gra nigdzie go nie wysyła — żadnych serwerów, zewnętrznych usług ani analityki. Trafi do pliku tylko wtedy, gdy sam wyeksportujesz zapis.";

export type Wizerunek =
  | { rodzaj: "zdjecie"; osobaId: string; klucz: string; duze: string; mini: string; skora: string; wlosy: string; cechy: { skora: number; wlosy: number }; dna?: number }
  | { rodzaj: "generowany"; osobaId: string; dna?: number; /** klucz zdjęcia, które jeszcze się wczytuje z pamięci urządzenia */ oczekuje?: string };

// ——— pamięć (RAM) ———
const pamiec = new Map<string, RekordWizerunku>();
const wczytywane = new Set<string>();
const dnaKlucz = new Map<number, string>();
const osobaKlucz = new Map<string, string>();
const osobaDna = new Map<string, number>();
let wersja = 0;
const sluchacze = new Set<() => void>();
function zmiana() { wersja++; for (const f of [...sluchacze]) { try { f(); } catch { /* */ } } }
/** Subskrypcja zmian (wczytanie zdjęcia z IndexedDB, nowe zdjęcie) — zwraca funkcję wypisania. */
export function sluchajWizerunkow(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
export const wersjaWizerunkow = () => wersja;

export const czyKluczWizerunku = (t?: string | null): t is string => typeof t === "string" && t.startsWith("wiz:");
const czyDataUri = (t?: string | null): t is string => typeof t === "string" && /^(data:image\/|blob:|file:|content:|https?:)/.test(t);

/** Rekord z pamięci; gdy go nie ma — dociąga z IndexedDB w tle (i powiadamia słuchaczy). */
export function rekordWizerunku(klucz: string): RekordWizerunku | null {
  const r = pamiec.get(klucz);
  if (!r) dociagnij(klucz);
  return r ?? null;
}
function dociagnij(klucz: string) {
  if (wczytywane.has(klucz)) return;
  wczytywane.add(klucz);
  wczytajRekord(klucz).then((r) => { if (r) { pamiec.set(klucz, r); odswiezRejestr3d(); zmiana(); } }).catch(() => undefined);
}
/** Wczytuje do RAM wszystkie zdjęcia użyte w stanie (start kariery) — portrety i 3D mają je od razu. */
export async function wczytajWizerunkiStanu(s: StanGry): Promise<void> {
  const klucze = kluczeStanu(s).filter((k) => !pamiec.has(k));
  await Promise.all(klucze.map(async (k) => { wczytywane.add(k); const r = await wczytajRekord(k); if (r) pamiec.set(k, r); }));
  if (klucze.length) { odswiezRejestr3d(); zmiana(); }
}
/** Dodaje nowy rekord (edytor kadru): RAM + IndexedDB. */
export async function dodajRekordWizerunku(r: RekordWizerunku): Promise<string> {
  pamiec.set(r.klucz, r); zmiana();
  await zapiszRekord(r);
  return r.klucz;
}

// ——— osoby w stanie gry ———
function kluczeStanu(s: StanGry): string[] {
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
  return { rodzaj: "zdjecie", osobaId, klucz: r.klucz, duze: r.duze, mini: r.mini, skora: r.skora, wlosy: r.wlosy, cechy: { skora: r.skoraIdx, wlosy: r.wlosyIdx }, dna };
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
export function obrazPortretu(zdjecie: string | undefined, dna: number | undefined, rozmiar: number): { uri: string; cechy?: { skora: number; wlosy: number }; klucz?: string } | null {
  let klucz: string | undefined;
  if (czyKluczWizerunku(zdjecie)) klucz = zdjecie;
  else if (czyDataUri(zdjecie)) return { uri: zdjecie };
  else if (dna != null) klucz = dnaKlucz.get(dna >>> 0);
  if (!klucz) return null;
  const r = rekordWizerunku(klucz);
  if (!r) return null;
  return { uri: rozmiar > 72 ? r.duze : r.mini, cechy: { skora: r.skoraIdx, wlosy: r.wlosyIdx }, klucz };
}

let ostatniStan: StanGry | null = null;
/** Cechy kolorów ze zdjęcia w wyglądzie zawodnika (model 3D w każdej scenie bierze z.twarz). */
function wpiszKolory(z: Zawodnik, r: RekordWizerunku) {
  const t = { ...(z.twarz ?? {}) } as Partial<TwarzCechy>;
  t.skora = r.skoraIdx; t.wlosy = r.wlosyIdx;
  z.twarz = t as TwarzCechy;
}
/** Rejestr osób 3D (twarzParametry): DNA → karnacja i włosy ze zdjęcia (konferencja i rozmowa znają tylko DNA trenera). */
function odswiezRejestr3d() {
  const s = ostatniStan; if (!s) return;
  for (const [osobaId, klucz] of osobaKlucz) {
    const r = pamiec.get(klucz), dna = osobaDna.get(osobaId); if (!r || dna == null) continue;
    if (osobaId === OSOBA_TRENERA) zapamietajOsobe({ dna, seed: s.trenerSeed ?? s.trener ?? "Trener", rola: "trener", kraj: s.trenerNarodowosc, cechy: { skora: r.skoraIdx, wlosy: r.wlosyIdx } });
    else { const z = s.zawodnicy?.[osobaId.slice(9)]; if (z) { if (z.twarz?.skora !== r.skoraIdx || z.twarz?.wlosy !== r.wlosyIdx) wpiszKolory(z, r); zapamietajOsobe({ dna, seed: z.imie + z.nazwisko, rola: z.poz === "BR" ? "bramkarz" : "zawodnik", wiek: z.wiek, kraj: z.kraj, cechy: z.twarz }); } }
  }
}

/**
 * Rejestr wizerunków stanu: DNA/osoba → klucz. Woła go migracja zapisu (przygotuj) i każda zmiana zdjęcia.
 * Stare zapisy: data URI w polu zdjęcia → rekord w IndexedDB i klucz w zapisie (zapis chudnie).
 */
export function zarejestrujWizerunkiStanu(s: StanGry): void {
  ostatniStan = s;
  dnaKlucz.clear(); osobaKlucz.clear(); osobaDna.clear();
  const dodaj = (osobaId: string, pole: string | undefined, dna: number | undefined, ustaw: (k: string | undefined) => void) => {
    if (!pole) return;
    let klucz = pole;
    if (!czyKluczWizerunku(pole)) {
      if (!czyDataUri(pole)) { ustaw(undefined); return; }
      klucz = "wiz:" + haszTekstu(pole);
      if (!pamiec.has(klucz)) {
        const tymczasowy: RekordWizerunku = { klucz, duze: pole, mini: pole, skora: "#e3b08b", wlosy: "#3d2b1c", skoraIdx: 2, wlosyIdx: 2, utworzono: Date.now() };
        pamiec.set(klucz, tymczasowy); wczytywane.add(klucz);
        ulepszStareZdjecie(pole, klucz);
      }
      ustaw(klucz);
    }
    osobaKlucz.set(osobaId, klucz);
    if (dna != null) { dnaKlucz.set(dna >>> 0, klucz); osobaDna.set(osobaId, dna >>> 0); }
  };
  dodaj(OSOBA_TRENERA, s.trenerZdjecie, s.trenerDna, (k) => { s.trenerZdjecie = k; });
  for (const z of Object.values(s.zawodnicy ?? {})) if (z?.zdjecie) dodaj(osobaZawodnika(z.id), z.zdjecie, z.dna, (k) => { z.zdjecie = k; });
  for (const k of osobaKlucz.values()) rekordWizerunku(k); // dociągnij z IndexedDB
  odswiezRejestr3d();
  zmiana();
}
function ulepszStareZdjecie(uri: string, klucz: string) {
  if (typeof document === "undefined") { zapiszRekord(pamiec.get(klucz)!).catch(() => undefined); return; }
  import("./obraz").then((o) => o.rekordZeStaregoZdjecia(uri, klucz)).then((r) => {
    if (!r) { const t = pamiec.get(klucz); if (t) zapiszRekord(t); return; }
    pamiec.set(klucz, r); zapiszRekord(r); odswiezRejestr3d(); zmiana();
  }).catch(() => undefined);
}

/** Ustawia (albo usuwa — `klucz` undefined) zdjęcie osoby w stanie gry i odświeża rejestr (2D i 3D). */
export function ustawWizerunek(s: StanGry, osobaId: string, klucz: string | undefined): void {
  if (osobaId === OSOBA_TRENERA) s.trenerZdjecie = klucz;
  else if (osobaId.startsWith("zawodnik:")) {
    const z = s.zawodnicy?.[osobaId.slice(9)];
    if (z) { z.zdjecie = klucz; const r = klucz ? pamiec.get(klucz) : undefined; if (r) wpiszKolory(z, r); }
  }
  zarejestrujWizerunkiStanu(s);
}

// ——— eksport / import zapisu ———
type ZEksportem = StanGry & { wizerunkiEksport?: Record<string, RekordWizerunku> };
/** Zdjęcia użyte w stanie (do pliku eksportu / schowka). Zapis w pamięci urządzenia ich nie zawiera. */
export function paczkaWizerunkow(s: StanGry): Record<string, RekordWizerunku> {
  const out: Record<string, RekordWizerunku> = {};
  for (const k of kluczeStanu(s)) { const r = pamiec.get(k); if (r) out[k] = r; }
  return out;
}
/** Kopia stanu do eksportu: ze zdjęciami (plik przenosi karierę razem z wizerunkiem trenera i własnych zawodników). */
export function zEksportemWizerunkow(s: StanGry): ZEksportem {
  const p = paczkaWizerunkow(s);
  return Object.keys(p).length ? { ...s, wizerunkiEksport: p } : s;
}
/** Migracja zapisu (przygotuj): zdjęcia z pliku eksportu → IndexedDB, stare data URI → klucze, rejestr osób. */
export function migrujWizerunki(s: StanGry): void {
  const e = s as ZEksportem;
  if (e.wizerunkiEksport && typeof e.wizerunkiEksport === "object") {
    for (const [k, r] of Object.entries(e.wizerunkiEksport)) if (r && czyKluczWizerunku(k) && typeof r.duze === "string") { pamiec.set(k, { ...r, klucz: k }); zapiszRekord({ ...r, klucz: k }); }
    delete e.wizerunkiEksport;
  }
  zarejestrujWizerunkiStanu(s);
}
