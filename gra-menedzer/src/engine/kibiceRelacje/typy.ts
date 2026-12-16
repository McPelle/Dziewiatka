// Łatka 1.9 — relacje kibiców pierwszych drużyn: typy (bez importów silnika).
export type TypRelacji = "zgoda" | "uklad" | "kosa";
export interface RelacjaPary { typ: TypRelacji; /** sojusz trójstronny i dalszy (klika ≥3 klubów w zgodzie/układzie) */ sojusz?: string[]; dynamiczna: boolean }

/** Kategoria meczu (ustawa o bezpieczeństwie imprez masowych + praktyka PZPN/policji): 1 — mecz przyjaźni (niskie ryzyko),
 *  2 — zwykła impreza masowa, 3 — mecz podwyższonego ryzyka (kosa). */
export type KategoriaMeczu = 1 | 2 | 3;
export const NAZWA_KATEGORII: Record<KategoriaMeczu, string> = { 1: "mecz przyjaźni — niskie ryzyko", 2: "zwykła impreza masowa", 3: "mecz podwyższonego ryzyka" };

export interface ProfilKibicowMeczu {
  relacja: RelacjaPary | null;
  kategoria: KategoriaMeczu;
  /** mnożnik ryzyka incydentów (1 = zwykły mecz) */
  ryzyko: number;
  /** mnożnik liczby policjantów (przy imprezie masowej) */
  policja: number;
  /** mnożnik obsady stewardów ponad minimum ustawowe (nigdy poniżej minimum) */
  stewardzi: number;
  /** mnożnik frekwencji (mobilizacja kibiców) */
  frekwencja: number;
  /** mnożnik kibiców gości (zgoda: mieszane sektory, kosa: mobilizacja na wyjazd) */
  goscie: number;
  /** atmosfera trybun 0–100 */
  atmosfera: number;
  wspolnyDoping: boolean;
  mieszaneSektory: boolean;
  /** treść transparentu przyjaźni (prawdziwe, neutralne nazwy grup albo nazwy klubów) */
  transparent?: string;
  /** ludzie świata na tym meczu (engine/ludzieSwiata): kierownik ochrony gospodarza, steward, policjant i rzecznik policji z miasta */
  ludzie: { kierownikOchrony?: string; steward?: string; policjant?: string; rzecznik?: string };
}

/** Stan zapisu (s.kibiceRelacje). */
export interface StanKibiceRelacji {
  wersja: 1;
  /** sezon, którego dotyczą liczniki kar (recydywa liczona w sezonie, jak w praktyce Komisji Ligi) */
  sezon: number;
  /** klubId → liczba ukaranych zdarzeń kibiców w sezonie i suma kar (zł) */
  kary: Record<string, { n: number; suma: number }>;
  /** transfery do klubu z kosą (zawodnikId, klub odchodzący, klub przyjmujący — id, sezon) */
  transfery: { z: string; od: string; do: string; sezon: number }[];
  /** liczniki meczów w sezonie (kosa / zgoda) — do podsumowań i wiadomości */
  mecze: { kosy: number; zgody: number };
}
