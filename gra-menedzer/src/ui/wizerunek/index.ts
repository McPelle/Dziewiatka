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

import { cechyRekordu, czyDataUri, czyKluczWizerunku, dnaKlucz, kluczeStanu, osobaDna, osobaKlucz, OSOBA_TRENERA, osobaZawodnika, pamiec, rekordWizerunku, ustawLadowarke, wczytywane, zmiana } from "./rejestr";
export { czyKluczWizerunku, kluczOsoby, obrazPortretu, OSOBA_TRENERA, osobaZawodnika, rekordWizerunku, sluchajWizerunkow, TEKST_PRYWATNOSCI, wersjaWizerunkow, wizerunekOsoby, wizerunekPoDna, type Wizerunek } from "./rejestr";
ustawLadowarke(wczytajRekord, () => odswiezRejestr3d());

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

let ostatniStan: StanGry | null = null;
/** Cechy kolorów ze zdjęcia w wyglądzie zawodnika (model 3D w każdej scenie bierze z.twarz). */
function wpiszKolory(z: Zawodnik, r: RekordWizerunku) {
  const t = { ...(z.twarz ?? {}) } as Partial<TwarzCechy>;
  Object.assign(t, cechyRekordu(r)); // karnacja, włosy, fryzura i zarost ze zdjęcia
  z.twarz = t as TwarzCechy;
}
/** Rejestr osób 3D (twarzParametry): DNA → karnacja i włosy ze zdjęcia (konferencja i rozmowa znają tylko DNA trenera). */
function odswiezRejestr3d() {
  const s = ostatniStan; if (!s) return;
  for (const [osobaId, klucz] of osobaKlucz) {
    const r = pamiec.get(klucz), dna = osobaDna.get(osobaId); if (!r || dna == null) continue;
    if (osobaId === OSOBA_TRENERA) zapamietajOsobe({ dna, seed: s.trenerSeed ?? s.trener ?? "Trener", rola: "trener", kraj: s.trenerNarodowosc, cechy: cechyRekordu(r) });
    else { const z = s.zawodnicy?.[osobaId.slice(9)]; if (z) { if (z.twarz?.skora !== r.skoraIdx || z.twarz?.wlosy !== r.wlosyIdx || (r.stylIdx != null && z.twarz?.stylWlosow !== r.stylIdx) || (r.zarostIdx != null && z.twarz?.zarost !== r.zarostIdx)) wpiszKolory(z, r); zapamietajOsobe({ dna, seed: z.imie + z.nazwisko, rola: z.poz === "BR" ? "bramkarz" : "zawodnik", wiek: z.wiek, kraj: z.kraj, cechy: z.twarz }); } }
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
