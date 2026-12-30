// Stan modułu przepisyKadrowe (pole `s.przepisyKadrowe`, opcjonalne — stare zapisy działają bez migracji).
// Moduł LEKKI: importuje tylko typy (używany w gorących ścieżkach: mecz.dostepny).
import type { StanGry } from "../types";

/** Zgoda na grę 14/15-latka w seniorach (organ prowadzący rozgrywki, na wniosek klubu). */
export interface ZgodaSeniorska {
  etap: "rodzice" | "lekarz" | "komisja" | "zwiazek" | "przyznana" | "odmowa" | "wygasla";
  wiek: number;            // wiek przy wniosku (14 albo 15)
  od: number;              // dzień wniosku (nr dnia)
  termin: number;          // dzień rozstrzygnięcia bieżącego etapu
  tryb: "nfz" | "prywatnie";
  koszt: number;           // zapłacono (zł)
  waznaDo?: number;        // ważność opinii lekarskiej (nr dnia)
  limitMin?: number;       // zalecenie lekarza: najwyżej tyle minut w meczu seniorów
  jedenTydz?: boolean;     // zalecenie: najwyżej jeden mecz seniorów w tygodniu
  powod?: string;          // przy odmowie
  mecze?: number;          // z.mecze przy ostatnim sprawdzeniu (przeciążenia)
  dniMeczow?: number[];    // dni meczów seniorów (ostatnie 5) — kontrola obciążeń
  ostrzezony?: number;     // dzień ostatniego ostrzeżenia lekarza
}
/** Przyjęcie juniora do akademii: zgoda rodziców, badania, karta w Extranecie. */
export interface PrzyjecieAkademii {
  etap: "rodzice" | "badania" | "dodatkowe" | "extranet" | "przyjety" | "odmowa";
  kanal: string;           // skąd się wziął (szkoła, nabór, skaut…)
  od: number; termin: number;
  koszt: number;
  powod?: string;
}
/** Wypożyczenie z gwarancją minut i raportami (umowa uzupełniająca klauzule rynkuTransferowego). */
export interface UmowaWypozyczenia {
  z: string;               // zawodnik
  wl: string;              // klub właściciel (id w grze albo „zagr:<nazwa>”)
  pl: string;              // klub wypożyczający (id w grze)
  sezon: number;
  start: number;           // dzień rozpoczęcia
  minMinut?: number;       // gwarantowane minuty w lidze (sezon)
  karaMin?: number;        // opłata za każde brakujące 90 minut (zł)
  premiaGra?: number;      // premia od wypożyczającego za każdy mecz w podstawie (zł)
  odwolanieZima?: boolean; // klauzula odwołania w zimowym oknie
  bezMacierz?: boolean;    // P79: klauzula zakazu gry przeciw klubowi macierzystemu (brak pola — MODEL częstości, maKlauzuleMacierzystego)
  minuty: number;          // szacowane minuty ligowe od startu
  mecze0: number;          // z.mecze w chwili startu
  meczeOst: number;        // z.mecze przy ostatnim liczeniu
  ovr0: number;            // OVR na starcie
  raporty: number;         // ile raportów wysłano
  ostRaport?: number;      // dzień ostatniego raportu (miesięczne)
  zagr?: { klub: string; kraj: string }; // wypożyczenie międzynarodowe (klub zagraniczny)
  wykup?: number;          // opcja wykupu (wypożyczenie z zagranicy)
  koniec?: string;         // rozliczona: koniec | odwolanie | oddanie | wykup | inne
}
/** Oferta wypożyczenia z klubu zagranicznego (FIFA RSTP art. 10). */
export interface OfertaZagr {
  id: string; z: string; klub: string; kraj: string; dzien: number; waznaDo: number;
  proc: number;            // % pensji płacony przez Ciebie
  oplata: number;
  minMinut: number;        // żądana przez klub-właściciela gwarancja minut
  karaMin: number;
  wykup?: number;
  real?: string;           // id prawdziwej osoby (kadry klubów UEFA)
  st: "czeka" | "przyjeta" | "odrzucona" | "wygasla";
}
/** Degradacja za wycofanie z rozgrywek (wykonywana w nowym sezonie). */
export interface Degradacja { klubId: string; sezon: number; poziom: number; oIle: number; powod: string; wykonana?: boolean }

export interface StanPK {
  zgody: Record<string, ZgodaSeniorska>;
  przyjecia: Record<string, PrzyjecieAkademii>;
  umowy: UmowaWypozyczenia[];
  oferty: OfertaZagr[];
  degradacje: Degradacja[];
  ryzykoUE?: { kolejka: number; sezon: number; ile: number; limit: number; rywal: string; dom: boolean }[];
  pamiec?: string[];       // ostatnio użyte warianty tekstów (bez powtórek)
  n?: number;              // licznik id
  szukZagr?: number;       // dzień ostatniego zapytania gracza o wypożyczenie z zagranicy (szukajWypozyczeniaZagr)
  dzienRap?: number;       // ostatni dzień przetworzenia
}
type SP = StanGry & { przepisyKadrowe?: StanPK };
export function stanPK(s: StanGry): StanPK {
  const sp = s as SP;
  const st = (sp.przepisyKadrowe ??= { zgody: {}, przyjecia: {}, umowy: [], oferty: [], degradacje: [] });
  st.zgody ??= {}; st.przyjecia ??= {}; st.umowy ??= []; st.oferty ??= []; st.degradacje ??= [];
  return st;
}
/** Odczyt bez tworzenia (gorące ścieżki). */
export const stanPKJesli = (s: StanGry): StanPK | undefined => (s as SP).przepisyKadrowe;
/** Zawodnicy wypożyczeni Z ZAGRANICY (aktywne umowy, dowolny klub gry). Ich właścicielem jest klub zagraniczny — klub
 *  wypożyczający nie może ich sprzedać, zwolnić ani wypożyczyć dalej (FIFA RSTP art. 10: zakaz podwypożyczenia).
 *  Filtry rynku AI (sezon.ts, generatorRynku) i rynku gracza używają tej samej listy. */
export function wypozyczeniZZagr(s: StanGry): Set<string> {
  const out = new Set<string>();
  for (const u of stanPKJesli(s)?.umowy ?? []) if (u.zagr && !u.koniec && s.zawodnicy[u.z]?.klubId === u.pl) out.add(u.z);
  return out;
}

/** Dzień gry (nr) bez importu kalendarza: Extranet trzyma „dziś” w stanie (aktualizowany codziennie). */
export const dzisSzybko = (s: StanGry): number => ((s as unknown as { extranet?: { dzis?: number } }).extranet?.dzis ?? 0);

/** Deterministyczny hasz tekstu (FNV-1a) → [0,1). */
export function h01(t: string): number {
  let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** Generator deterministyczny z ziarna (kolejne wywołania — kolejne liczby). */
export function rng(ziarno: string): () => number {
  let i = 0; return () => h01(`${ziarno}#${i++}`);
}
/** Wybór wariantu tekstu z puli, z pamięcią ostatnio użytych (bez powtórek w krótkim okresie). */
export function wariant<T>(s: StanGry, klucz: string, pula: T[], r: () => number): T {
  const st = stanPK(s); const pam = (st.pamiec ??= []);
  const wolne = pula.map((_, i) => i).filter((i) => !pam.includes(`${klucz}:${i}`));
  const idx = (wolne.length ? wolne : pula.map((_, i) => i))[Math.floor(r() * (wolne.length || pula.length))];
  pam.push(`${klucz}:${idx}`); if (pam.length > 80) pam.splice(0, pam.length - 80);
  return pula[idx];
}
