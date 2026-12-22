// P13–P14 i P8 — przepisy IFAB 2026/27 powiązane z SYTUACJĄ meczu, jeden model dla meczu symulowanego (mecz.ts) i meczu
// na żywo / tła (meczNaZywo.ts). Hasz z klucza (bez Math.random, bez trybu kariery).
//  • Law 5.3 — opieka medyczna na boisku po faulu: zawodnik schodzi na minutę (wyjątki: bramkarz, faul ukarany kartką);
//  • Law 15.2 / 16.2 — odliczanie 5 s przy wrzucie / rzucie od bramki (drużyna prowadząca albo końcówka) → wrzut / rzut rożny dla rywala;
//  • Law 12 — bramkarz trzyma piłkę w rękach ponad 8 s (po obronie / złapaniu) → rzut rożny dla rywala;
//  • Law 12 (sankcje dyscyplinarne) — pełna lista powodów napomnień i wykluczeń.
import { h32, u01 } from "../generatorKorkow/kolory";

export type Silnik = "zywo" | "sym";
export type Sytuacja = "faul" | "wrzut" | "odBramki" | "bramkarzZPilka";
/** Ile takich sytuacji ma przeciętny mecz w danym silniku (pomiar: 150 meczów Ekstraklasy, scripts/parytet-trybow sekcja 74).
 *  Mecz na żywo liczy każde zakończenie akcji (aut, strzał obok, obrona bramkarza, faul), symulowany — statystyki meczu
 *  (faule, strzały niecelne, obrony; wrzuty — z hasza minuty). Prawdopodobieństwo na sytuację = cel na mecz / liczba sytuacji,
 *  więc częstość zdarzeń jest w obu silnikach ta sama, a każde zdarzenie wynika z prawdziwej sytuacji tego meczu. */
export const SYTUACJE_NA_MECZ: Record<Silnik, Record<Sytuacja, number>> = {
  zywo: { faul: 25, wrzut: 9.9, odBramki: 14.9, bramkarzZPilka: 7.75 },
  // mecz symulowany: wrzut i bramkarz z piłką — mianownik skalibrowany pomiarem (warunek prowadzenia częstszy przy tych
  // sytuacjach niż w meczu na żywo), żeby częstość zdarzeń na mecz była ta sama (sekcja parytetu 74)
  sym: { faul: 22.5, wrzut: 12.5, odBramki: 5.0, bramkarzZPilka: 2.8 },
};
/** Wrzutów na mecz w meczu symulowanym (tyle, ile zakończeń akcji autem w meczu na żywo). */
export const WRZUTY_SYM = 9.9;
/** Model gry (brak oficjalnych statystyk) — zdarzeń na mecz PRZED warunkami (prowadzenie, końcówka, wyjątki). */
export const CEL_NA_MECZ = { law53: 0.55, wrzut5s: 0.22, odBramki5s: 0.14, bramkarz8s: 0.11 };

const p = (cel: number, sil: Silnik, syt: Sytuacja) => Math.min(0.5, cel / SYTUACJE_NA_MECZ[sil][syt]);

/** Law 5.3 — po faulu: czy faulowany był opatrywany na boisku i czy musi zejść na minutę. */
export function opiekaPoFaulu(klucz: string, sil: Silnik, o: { kartka: boolean; bramkarz: boolean }): null | { schodzi: boolean } {
  if (u01(`${klucz}|l53`) >= p(CEL_NA_MECZ.law53, sil, "faul")) return null;
  return { schodzi: !o.bramkarz && !o.kartka };
}
/** Law 15.2 / 16.2 — gra na czas przy wznowieniu: drużyna wznawiająca prowadzi albo trwa końcówka (od 80. min). */
export function odliczanie5s(klucz: string, sil: Silnik, w: "wrzut" | "odBramki", o: { prowadzi: boolean; min: number }): boolean {
  if (!o.prowadzi && o.min < 80) return false;
  return u01(`${klucz}|5s`) < p(w === "wrzut" ? CEL_NA_MECZ.wrzut5s : CEL_NA_MECZ.odBramki5s, sil, w);
}
/** Law 12 — bramkarz z piłką w rękach ponad 8 s: częściej przy prowadzeniu, rzadziej u bramkarza o dobrych decyzjach. */
export function bramkarz8s(klucz: string, sil: Silnik, o: { prowadzi: boolean; decyzje: number }): boolean {
  const war = (o.prowadzi ? 1 : 0.3) * Math.max(0, Math.min(1, 1.2 - o.decyzje / 100));
  return u01(`${klucz}|8s`) < p(CEL_NA_MECZ.bramkarz8s, sil, "bramkarzZPilka") * war;
}
/** Minuta i strona sytuacji w meczu symulowanym (rozkład równomierny w czasie gry). */
export const minutaSytuacji = (klucz: string, dolicz: [number, number]): number => { const n = 90 + dolicz[0] + dolicz[1], k = 1 + (h32(`${klucz}|min`) % n); return k <= 45 + dolicz[0] ? Math.min(45, k) : k - dolicz[0]; };
/** Wrzut w danej minucie meczu symulowanego (ta sama liczba wrzutów na mecz, co końców akcji „aut” w meczu na żywo). */
export const wrzutWMinucie = (klucz: string): boolean => u01(`${klucz}|wrz`) < WRZUTY_SYM / 90;

// ——— P8: powody kartek (Przepis 12 — sankcje dyscyplinarne) ———
export interface PowodKartki { tekst: string; faul: boolean; waga: number; /** waga ×3 przy prowadzeniu w końcówce */ naCzas?: boolean }
/** Napomnienia (żółta). Wagi — model gry (brak oficjalnych statystyk przyczyn): przewaga fauli nierozważnych i taktycznych. */
export const POWODY_ZOLTEJ: PowodKartki[] = [
  { tekst: "nierozważny atak na rywala", faul: true, waga: 32 },
  { tekst: "faul taktyczny — zatrzymanie obiecującej akcji", faul: true, waga: 18 },
  { tekst: "faul od tyłu", faul: true, waga: 6 },
  { tekst: "uporczywe przewinienia", faul: true, waga: 7 },
  { tekst: "dyskusje z sędzią", faul: false, waga: 12 },
  { tekst: "gra na czas", faul: false, waga: 6, naCzas: true },
  { tekst: "niezachowanie odległości przy stałym fragmencie", faul: false, waga: 4 },
  { tekst: "symulowanie", faul: false, waga: 4 },
  { tekst: "zagranie ręką przerywające obiecującą akcję", faul: false, waga: 4 },
  { tekst: "wejście na boisko bez zgody sędziego", faul: false, waga: 1 },
  { tekst: "rozpraszanie rywala okrzykiem", faul: false, waga: 1 },
];
/** Wykluczenia (czerwona bezpośrednio) z kategorią kary jak w rozliczeniu meczu (szansy → 1 mecz, brutaln → 3–4, uderzenie → 3–5,
 *  pozostałe → 2). Wagi zgodne z rozkładem kar meczu symulowanego (1 mecz 24,5%, 2 mecze 45,5%, rażące 30%). */
export const POWODY_CZERWONEJ: (PowodKartki & { kara: 1 | 2 | 3 })[] = [
  { tekst: "pozbawienie rywala realnej szansy na bramkę", faul: true, waga: 20.5, kara: 1 },
  { tekst: "zagranie ręką pozbawiające realnej szansy na bramkę", faul: false, waga: 4, kara: 1 },
  { tekst: "ostre wejście zagrażające zdrowiu rywala", faul: true, waga: 32, kara: 2 },
  { tekst: "obraźliwe słowa lub gesty", faul: false, waga: 10.5, kara: 2 },
  { tekst: "plucie na rywala", faul: false, waga: 3, kara: 2 },
  { tekst: "brutalny faul", faul: true, waga: 13, kara: 3 },
  { tekst: "uderzenie rywala", faul: false, waga: 17, kara: 3 },
];
const wazony = <T extends PowodKartki>(l: T[], r: number, w: (x: T) => number): T => { const s = l.reduce((a, x) => a + w(x), 0); let acc = 0; for (const x of l) { acc += w(x) / s; if (r < acc) return x; } return l[l.length - 1]; };
/** Napomnienie za zdjęcie koszulki / zakrycie głowy przy celebracji gola (Przepis 12, niesportowe zachowanie) — po golu,
 *  model gry: 2% goli z akcji i stałych fragmentów (bez samobójów). */
export const POWOD_KOSZULKA = "zdjęcie koszulki przy celebracji gola";
export const zdjecieKoszulki = (klucz: string) => u01(`${klucz}|kosz`) < 0.02;
/** Powód żółtej kartki (kontekst: czy drużyna broni prowadzenia w końcówce — więcej gry na czas). */
export function powodZoltej(klucz: string, o: { prowadziKoncowka: boolean }): PowodKartki {
  return wazony(POWODY_ZOLTEJ, u01(`${klucz}|pz`), (x) => x.waga * (x.naCzas && o.prowadziKoncowka ? 3 : 1));
}
/** Powód czerwonej; `kara` — gdy wymiar jest już ustalony (mecz symulowany), powód z tej kategorii. */
export function powodCzerwonej(klucz: string, kara?: 1 | 2 | 3): PowodKartki & { kara: 1 | 2 | 3 } {
  return wazony(POWODY_CZERWONEJ, u01(`${klucz}|pc`), (x) => (kara && x.kara !== kara ? 0 : x.waga));
}

// ——— krótkie wpisy do przebiegu meczu (te same w obu silnikach) ———
export const tekstOdliczania = (w: "wrzut" | "rzutOdBramki", dlaD: string) => w === "wrzut" ? `gra na czas przy wrzucie — po 5 s odliczania wrzut dla ${dlaD}` : `gra na czas przy rzucie od bramki — po 5 s odliczania rzut rożny dla ${dlaD}`;
export const tekst8s = (dlaD: string) => `bramkarz trzymał piłkę w rękach ponad 8 s — rzut rożny dla ${dlaD}`;
export const tekstOpieki = (schodzi: boolean) => schodzi ? "opatrywany na boisku po faulu — zszedł na minutę" : "opatrywany na boisku — został (bramkarz albo faul ukarany kartką)";
/** Czy kartka (opis „… — powód”) była za faul — wtedy przy opiece nad faulowanym obowiązuje wyjątek Law 5.3. */
export const czyFaulKartki = (opis: string) => [...POWODY_ZOLTEJ, ...POWODY_CZERWONEJ].some((x) => x.faul && opis.endsWith(` — ${x.tekst}`));

/** P6 (Przepis 5.3): sędzia puścił korzyść, a kartkę za przewinienie pokazał przy najbliższej przerwie w grze.
 *  Model gry: 12% żółtych za faul przy przeciętnej skłonności sędziego do korzyści (profil obsady, P21). */
export const kartkaPoKorzysci = (klucz: string, korzysc = 1) => u01(`${klucz}|kpk`) < 0.12 * Math.max(0.3, Math.min(2, korzysc));
export const tekstKartkiPoKorzysci = (faulowaniD: string) => `korzyść dla ${faulowaniD} — kartka za faul pokazana przy najbliższej przerwie w grze`;

/** P9 (Przepis 12.3): kartka przy rzucie karnym. Zagranie ręką — żółta, gdy przerwało obiecującą akcję (SPA), czerwona przy
 *  pozbawieniu bramki (DOGSO; ręką bez złagodzenia). Faul z próbą gry piłką w polu karnym przy DOGSO — tylko żółta; czerwona
 *  przy DOGSO bez próby gry piłką (trzymanie, pchnięcie). */
/** Rodzaj karnego bez próby gry piłką (ręka, trzymanie, pchnięcie) — przy DOGSO czerwona. Model gry: częstość DOGSO tych
 *  rodzajów (31% wobec dawnych 12% dla każdego) dobrana tak, by średnia czerwonych przy karnych została jak przed 2.1.20. */
export const bezProbyGry = (rodzaj: string) => rodzaj === "reka" || rodzaj === "trzymanie" || rodzaj === "pchniecie";
export function kartkaPrzyKarnym(rodzaj: string, dogso: boolean): { typ: "zolta" | "czerwona"; powod: string } {
  if (rodzaj === "reka") return dogso ? { typ: "czerwona", powod: "pozbawienie bramki zagraniem ręką" } : { typ: "zolta", powod: "zagranie ręką przerywające obiecującą akcję" };
  const proba = !bezProbyGry(rodzaj);
  if (dogso) return proba ? { typ: "zolta", powod: "pozbawienie szansy na bramkę przy próbie gry piłką (w polu karnym — żółta)" } : { typ: "czerwona", powod: "pozbawienie bramki bez próby gry piłką" };
  // obiecująca akcja przerwana próbą gry piłką w polu karnym — bez kartki; napomnienie tylko za faul nierozważny
  return { typ: "zolta", powod: proba ? "faul nierozważny" : rodzaj === "trzymanie" ? "przytrzymywanie przerywające obiecującą akcję" : "faul przerywający obiecującą akcję" };
}

/** 2.1.23 (Przepis 12.3): żółta drużyny aktywnie grającej na czas (gracz: okrzyk „Gramy na czas”; trener AI: aiKlubu/graNaCzas)
 *  ma powód „gra na czas” z prawdopodobieństwem 40% (model gry, jak dotąd dla gracza) — ta sama reguła dla gracza i AI. */
export const kartkaZaGreNaCzas = (klucz: string) => u01(`${klucz}|gnc`) < 0.4;
