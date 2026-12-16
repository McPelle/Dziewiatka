// Kreator menedżera (łatka 1.12) — wygląd i profil trenera gracza na TYCH SAMYCH modułach co kreator zawodnika:
// DNA wyglądu (engine/dna — propozycje twarzy z engine/tworzenieZawodnika, strażnik unikalności), nadpisania wyglądu
// (engine/wygladOsoby — jeden rejestr DNA → wygląd: portrety 2D/3D, ławka w meczu 3D, konferencje, biuro, szatnia),
// starzenie (engine/generatorStarzenia — geny z wyglądu), licencje (engine/licencje — wymagania wg szczebla i ZPN).
// Działa w karierze menedżera (NowaGra → „Twój trener”, Profil trenera → „Wygląd i profil”) i w karierze zawodnika
// (po zakończeniu kariery piłkarskiej: ten sam stan gry, przeszłość „były piłkarz” uzupełniana z kariery).
//
// Licencje trenerskie (PZPN, Konwencja Trenerska UEFA): UEFA C (w części ZPN: Grassroots C) → UEFA B → UEFA A → UEFA Pro; kurs
// od 18 lat; licencja ważna 3 lata, przedłużana po doszkalaniu (engine/trenerProfil.ts). Wymagania wg szczebla — engine/licencje.ts
// (Ekstraklasa i 1. Liga: Pro; 2. i 3. Liga: A; IV liga / okręgowa: B; klasy A–C: C; wyjątki wojewódzkie z regulaminów ZPN 2026/27).
// UPROSZCZENIE GRY (README łatki): licencja startowa zależy od przeszłości — trener „od zera” zaczyna z UEFA C, były piłkarz
// amator najwyżej z UEFA B, były zawodowiec (Ekstraklasa–2. Liga) najwyżej z UEFA A. Pro zawsze tylko po kursie w grze.
import type { StanGry } from "./types";
import type { Licencja } from "./licencje";
import { wymaganaLicencja } from "./licencje";
import { ustawWygladOsoby, unikalnyWyglad, type WygladOsoby } from "./wygladOsoby";
import { walidujWyglad } from "./tworzenieZawodnika";
import { ustawPreferencjeStrojuTrenera, type PreferencjaStrojuTrenera } from "./generatorUbioru/lawka";

export type StylPracy = "taktyk" | "motywator" | "wychowawca" | "pragmatyk" | "ojciec";
export const STYLE_PRACY: Record<StylPracy, { et: string; opis: string; wplyw: string }> = {
  taktyk: { et: "Taktyk", opis: "Analiza, odprawy z tablicą, plan na każdego rywala.", wplyw: "Zgranie drużyny na treningach przygotowawczych rośnie o 10% szybciej." },
  motywator: { et: "Motywator", opis: "Emocje w szatni, mocne słowa w przerwie.", wplyw: "Morale na treningach i obozach rośnie o 15% szybciej." },
  wychowawca: { et: "Wychowawca młodzieży", opis: "Stawia na młodych, cierpliwy wobec błędów.", wplyw: "Zawodnicy do 21 lat rozwijają się na treningu o 5% szybciej." },
  pragmatyk: { et: "Pragmatyk", opis: "Wynik ponad styl, plan pod przeciwnika.", wplyw: "Kondycja w okresie przygotowawczym rośnie o 5% szybciej." },
  ojciec: { et: "Ojciec drużyny", opis: "Rozmowy indywidualne, troska o zawodników poza boiskiem.", wplyw: "Morale i zgranie na treningach rosną o 5% szybciej." },
};

export type StrojTrenera = PreferencjaStrojuTrenera["gora"];
export const STROJE_LAWKI: [StrojTrenera, string][] = [["auto", "Wg szczebla i pogody"], ["garnitur", "Garnitur"], ["dres", "Dres klubowy"], ["kurtka", "Kurtka sztabu"], ["plaszcz", "Płaszcz"]];
export const CZAPKI: [PreferencjaStrojuTrenera["czapka"], string][] = [["auto", "Wg pogody"], ["brak", "Bez czapki"], ["zimowa", "Czapka zimowa"], ["z daszkiem", "Czapka z daszkiem"]];
export const POMPONY: [NonNullable<PreferencjaStrojuTrenera["pompon"]>, string][] = [["tak", "Z pomponem"], ["nie", "Bez pompona"]];
export const SZALIKI: [PreferencjaStrojuTrenera["szalik"], string][] = [["auto", "Wg pogody"], ["tak", "Zawsze szalik"], ["nie", "Bez szalika"]];

export type Przeszlosc = { typ: "odZera" } | { typ: "pilkarz"; szczebel: "amator" | "zawodowy"; pozycja?: string; lat?: number };
export interface ProfilMenedzera {
  wersja: 1;
  strojLawka: PreferencjaStrojuTrenera;
  styl: StylPracy;
  przeszlosc: Przeszlosc;
  /** z kariery zawodnika (ten sam stan gry) */ zKarieryZawodnika?: boolean;
}
export interface DaneMenedzera {
  imie: string; nazwisko: string; dataUr: string; miasto?: string; wzrost: number;
  dna: number; wyglad?: WygladOsoby; licencja: Licencja; profil: ProfilMenedzera;
}
export const PROFIL_DOMYSLNY: ProfilMenedzera = { wersja: 1, strojLawka: { gora: "auto", czapka: "auto", szalik: "auto" }, styl: "taktyk", przeszlosc: { typ: "odZera" } };

const RANGA: Record<Licencja, number> = { C: 0, B: 1, A: 2, PRO: 3 };
export const NAZWA_LICENCJI: Record<Licencja, string> = { C: "UEFA C", B: "UEFA B", A: "UEFA A", PRO: "UEFA Pro" };
export const OPIS_LICENCJI: Record<Licencja, string> = {
  C: "Pierwszy stopień (w części związków: Grassroots C). Klasy A, B i C, drużyny młodzieżowe.",
  B: "Kurs w szkole trenerów ZPN. IV liga, klasa okręgowa (w części województw także klasa A).",
  A: "Kurs PZPN. Betclic 2. i 3. Liga, w części województw IV liga.",
  PRO: "Najwyższa — Ekstraklasa i Betclic 1. Liga. Tylko po kursie (w grze: zapis po zebraniu dorobku).",
};

/** Najwyższa licencja dostępna na start z daną przeszłością (uproszczenie gry — patrz nagłówek). */
export function licencjaMaks(p: Przeszlosc): Licencja { return p.typ === "odZera" ? "C" : p.szczebel === "zawodowy" ? "A" : "B"; }

/** Wymagania licencyjne lig świata gracza (ścieżka) — kto może prowadzić którą ligę. */
export function wymaganiaLicencji(s: Pick<StanGry, "ligi" | "sciezka">, ma?: Licencja): { liga: string; poziom: number; wymagana: Licencja; ok: boolean }[] {
  return s.ligi.map((l) => { const w = wymaganaLicencja(l.poziom, l.nazwa, s.sciezka); return { liga: l.nazwa, poziom: l.poziom, wymagana: w, ok: ma ? RANGA[ma] >= RANGA[w] : false }; });
}

const POPRAWNE = /^[\p{Lu}][\p{L}' -]{1,29}$/u;
const wiekZ = (d: string, sezon: number) => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d.trim()); return m ? sezon - +m[3] : null; };

/** Błędy kreatora menedżera (pusta lista = można zapisać). */
export function walidujMenedzera(s: StanGry, d: DaneMenedzera): string[] {
  const b: string[] = [];
  if (!POPRAWNE.test(d.imie.trim())) b.push("Imię: 2–30 liter, wielką literą.");
  if (!POPRAWNE.test(d.nazwisko.trim())) b.push("Nazwisko: 2–30 liter, wielką literą (może być dwuczłonowe).");
  const w = wiekZ(d.dataUr, s.sezon);
  if (w == null) b.push("Data urodzenia w formacie DD.MM.RRRR.");
  else if (w < 18) b.push("Trener musi być pełnoletni — kursy licencyjne PZPN są od 18 lat.");
  else if (w > 80) b.push("Sprawdź rok urodzenia (najwyżej 80 lat).");
  if (!(d.wzrost >= 150 && d.wzrost <= 210)) b.push("Wzrost od 150 do 210 cm.");
  if (RANGA[d.licencja] > RANGA[licencjaMaks(d.profil.przeszlosc)]) b.push(`Z tą przeszłością możesz zacząć najwyżej z licencją ${NAZWA_LICENCJI[licencjaMaks(d.profil.przeszlosc)]} — wyższą zdobędziesz na kursie.`);
  if (d.licencja === "PRO") b.push("Licencji UEFA Pro nie da się wybrać na start — tylko kurs w trakcie kariery.");
  if (!STYLE_PRACY[d.profil.styl]) b.push("Wybierz styl pracy.");
  b.push(...walidujWyglad(s, d.dna, d.wyglad, s.trenerDna));
  return b;
}

/** Zapis kreatora w stanie gry (oba tryby). Wygląd przechodzi przez strażnika unikalności, trafia do wspólnego rejestru
 *  (portrety i modele 3D trenera gracza) i starzeje się z sezonami wspólnym generatorem. */
export function zastosujMenedzera(s: StanGry, d: DaneMenedzera): void {
  const bl = walidujMenedzera(s, d); if (bl.length) throw new Error(bl.join(" "));
  const stareDna = s.trenerDna;
  s.trenerSeed ??= s.trener || `${d.imie} ${d.nazwisko}`;
  s.trener = `${d.imie.trim()} ${d.nazwisko.trim()}`;
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d.dataUr.trim())!;
  s.trenerDataUr = `${m[1].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[3]}`;
  if (d.miasto !== undefined) s.trenerMiasto = d.miasto.trim() || undefined;
  s.trenerWzrost = Math.round(d.wzrost);
  if (stareDna != null && stareDna !== d.dna) ustawWygladOsoby(stareDna, undefined);
  s.trenerDna = d.dna >>> 0;
  const inne = Object.values(s.zawodnicy).map((z) => z.wyglad);
  const w = d.wyglad && Object.keys(d.wyglad.v).length ? unikalnyWyglad(d.wyglad, s.trenerDna, inne) : undefined;
  if (w) s.trenerWyglad = w; else delete s.trenerWyglad;
  if (w?.v.waga != null) s.trenerWaga = Math.round(w.v.waga * 10) / 10;
  ustawWygladOsoby(s.trenerDna, w);
  if (s.trenerLicencja == null || RANGA[d.licencja] > RANGA[s.trenerLicencja] || !s.trenerProfil) { s.trenerLicencja = d.licencja; s.trenerLicencjaOd = s.sezon; }
  const p = d.profil;
  s.trenerProfil = { wersja: 1, strojLawka: { ...p.strojLawka }, styl: p.styl, przeszlosc: { ...p.przeszlosc }, ...(p.zKarieryZawodnika ? { zKarieryZawodnika: true } : {}) };
  s.trenerBylyPilkarz = p.przeszlosc.typ === "pilkarz" ? `${p.przeszlosc.szczebel === "zawodowy" ? "piłka zawodowa" : "piłka amatorska"}${p.przeszlosc.pozycja ? `, ${p.przeszlosc.pozycja}` : ""}${p.przeszlosc.lat ? `, ${p.przeszlosc.lat} lat gry` : ""}` : undefined;
  zarejestrujMenedzera(s);
}

/** Po wczytaniu gry: wygląd trenera i preferencje stroju na ławkę → rejestry (portrety, 3D, generator ubioru sztabu). */
export function zarejestrujMenedzera(s: StanGry): void {
  if (s.trenerDna != null && s.trenerWyglad) ustawWygladOsoby(s.trenerDna, s.trenerWyglad);
  ustawPreferencjeStrojuTrenera("trener-moj", s.trenerProfil?.strojLawka ?? null);
}

/** Dane startowe kreatora z obecnego stanu (edycja istniejącego trenera). Kariera zawodnika: przeszłość z jego kariery. */
export function daneZStanu(s: StanGry, dnaDomyslne: number): DaneMenedzera {
  const [imie, ...naz] = (s.trener || "").trim().split(/\s+/);
  const kz = (s as { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika;
  const zz = kz?.zawodnikId ? s.zawodnicy[kz.zawodnikId] : undefined;
  const przeszlosc: Przeszlosc = s.trenerProfil?.przeszlosc ?? (zz ? { typ: "pilkarz", szczebel: (zz.kariera ?? []).some((k) => /Ekstraklasa|1\. Liga|2\. Liga/i.test(k.klub)) || zz.kontraktTyp === "zawodowy" ? "zawodowy" : "amator", pozycja: zz.pozS, lat: Math.max(1, (zz.kariera ?? []).length) } : { typ: "odZera" });
  return {
    imie: zz?.imie ?? imie ?? "", nazwisko: zz?.nazwisko ?? naz.join(" "), dataUr: zz?.dataUr ?? s.trenerDataUr ?? `15.03.${s.sezon - 42}`, miasto: s.trenerMiasto,
    wzrost: zz?.wzrost ?? s.trenerWzrost ?? 180, dna: zz?.dna ?? s.trenerDna ?? dnaDomyslne, wyglad: zz?.wyglad ?? s.trenerWyglad,
    licencja: (s.trenerLicencja as Licencja | undefined) ?? "C",
    profil: { ...PROFIL_DOMYSLNY, ...(s.trenerProfil ?? {}), przeszlosc, ...(zz ? { zKarieryZawodnika: true } : {}) },
  };
}

/** Łagodny wpływ stylu pracy (wołany przez wspólne moduły: okres przygotowawczy — engine/okres.ts, rozwój — sezon.rozwojTreningowy).
 *  Mnożnik 1 = brak wpływu. Ten sam stan i ta sama funkcja w obu trybach. */
export function wplywStylu(s: Pick<StanGry, "trenerProfil">, co: "zgranie" | "morale" | "mlodzi" | "kondycja"): number {
  const st = s.trenerProfil?.styl; if (!st) return 1;
  const M: Record<StylPracy, Partial<Record<typeof co, number>>> = { taktyk: { zgranie: 1.1 }, motywator: { morale: 1.15 }, wychowawca: { mlodzi: 1.05 }, pragmatyk: { kondycja: 1.05 }, ojciec: { morale: 1.05, zgranie: 1.05 } };
  return M[st]?.[co] ?? 1;
}
