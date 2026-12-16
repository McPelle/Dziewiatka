// Regulaminy awansów, spadków i baraży 2026/27 — każdy wojewódzki ZPN i podokręg, granice od IV ligi w dół.
// Źródła: regulaminy rozgrywek ZPN 2026/27 (POM — reg. 2026/27 + uchw. 145/Z/2025; ZZPN — RRM v1.2 §19, zał. 3;
// K-PZPN — zał. 7 (2026/27), §31; MZPN — reg. 27.07.2026 §14, §20–22; WMZPN — zał. 7, §50; Podlaski ZPN — zał. 3, §24;
// LZPN — art. 17 §20–22; Śl. ZPN — reg. IV i V ligi 2026/27 § 12 (OCR skanu, audyt 15.12.2026); OZPN — §21, §57–58; DZPN — reg. v1.3 §29 + regulamin baraży; Śl. ZPN — regulaminy IV/V ligi,
// okręgowej i podokręgów, Przepisy §14 ust. 8). Liczby dotyczą JEDNEJ grupy (Twojej ścieżki).
import type { StanGry } from "./types";
import { zpnSciezki } from "./zpn";

import { REGULY_GEN } from "../data/wojewodztwaGen";
import { bezZrodel } from "./bezZrodel";
import { REGULY_REFORMY_PKR } from "./przepisyPzpn/reformaPkr";
export type TypLigi = "IV" | "V" | "OKR" | "A" | "B" | "C";
export interface BarazRegionalny {
  od: number; do: number;          // miejsca w grupie niższej ligi uprawnione do baraży
  format: "mecz" | "dwumecz" | "turniej";
  dogrywka: boolean;               // remis: dogrywka (2×15) i karne, albo od razu karne
  uczestnikow: number;             // łącznie drużyn w barażach (z wszystkich grup)
  awansuje: number;                // ile drużyn awansuje z baraży (łącznie)
  vsWyzsza?: "przedostatni" | "pierwszySpadkowy" | "ostatniUtrzymany" | [number, number]; // baraż z drużyną ligi wyższej
}
/** Baraż o utrzymanie drużyn z tego samego miejsca RÓWNOLEGŁYCH grup (np. OZPN: 13. drużyny obu grup okręgówki) — rozgrywany
 *  tylko, gdy łączna liczba spadkowiczów z tych grup jest nieparzysta: (spadło z ligi wyżej) + `korektaSumy` (awanse z klas niżej
 *  minus awanse do ligi wyżej, łącznie dla wszystkich grup). Przegrany spada. */
export interface BarazUtrzymaniaGrup { miejsce: number; format: "mecz" | "dwumecz"; dogrywka: boolean; korektaSumy: number }
/** `uzupelnienie: "utrzymanie"` — gdy z ligi wyżej spadnie mniej drużyn z okręgu (albo awansuje więcej), wolne miejsca zajmują
 *  najwyżej sklasyfikowani spadkowicze (np. aneks Podokręgu Dębica 2026/27 § 2 pkt 11–12), a nie dodatkowe drużyny z ligi niżej
 *  (domyślnie — PZPN XII/183, większość ZPN); `spadekMin` jest wtedy liczbą bazową, nie twardym minimum. */
/** `zmniejszaAwansWyzej` — „liczba drużyn spadających może ulec zmniejszeniu w przypadku awansu kolejnej drużyny” do ligi wyżej
 *  (np. Pomorski ZPN, uchw. 145/Z/2025 art. 6–8): każda drużyna tej ligi awansująca ponad regulaminowy awans bezpośredni (baraż,
 *  uzupełnienie) obniża bazowe `spadekMin` o 1 — zamiast dodatkowego awansu z ligi niżej. */
export interface RegulaGranicy { awans: number; baraz?: BarazRegionalny; spadekMin: number; opis: string; barazUtrzymania?: BarazUtrzymaniaGrup; uzupelnienie?: "utrzymanie"; zmniejszaAwansWyzej?: boolean }

const R = (awans: number, spadekMin: number, opis: string, baraz?: BarazRegionalny): RegulaGranicy => ({ awans, spadekMin, opis, baraz });
const B = (od: number, d: number, format: BarazRegionalny["format"], dogrywka: boolean, uczestnikow: number, awansuje: number, vsWyzsza?: BarazRegionalny["vsWyzsza"]): BarazRegionalny => ({ od, do: d, format, dogrywka, uczestnikow, awansuje, vsWyzsza });

/** Reguły: klucz `KOD:górna>dolna`, opcjonalnie lista nadpisań dla podokręgów (wzorzec na nazwie ścieżki). */
const REGULY: Record<string, { domyslna: RegulaGranicy; podokregi?: [RegExp, RegulaGranicy][] }> = {
  // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen; opisy bez przypisów regulaminowych (dane mają „§ 3 ust. 6”)
  ...Object.fromEntries(Object.entries(REGULY_GEN).map(([k, w]) => [k, { ...w, domyslna: { ...w.domyslna, opis: bezZrodel(w.domyslna.opis) },
    podokregi: w.podokregi?.map(([re, r]): [RegExp, typeof r] => [re, { ...r, opis: bezZrodel(r.opis) }]) }])),
  // ——— Pomorski ZPN (uchwała Zarządu 145/Z/2025 „Awanse i spadki w rozgrywkach seniorów … na sezon 2025/2026 i następne”, art. 2–8;
  // regulamin rozgrywek 2026/27 (15.07.2026) art. 35.7 jej nie zmienia). Spadki „bazowo” rosną o spadkowiczów z ligi wyżej z okręgu,
  // a maleją, gdy z ligi awansuje kolejna drużyna (baraż) — `zmniejszaAwansWyzej`. ———
  "POM:IV>OKR": { domyslna: { ...R(1, 3, "Mistrzowie 3 grup okręgówki (V ligi) awansują; 3 wicemistrzów i najlepsza 3. drużyna grają półfinały i finał (1 mecz, remis → od razu karne) o 1 miejsce. Z IV ligi spadają 16.–18. — więcej o każdą drużynę z województwa spadającą z III ligi, mniej, gdy wicemistrz awansuje przez baraże.", B(2, 2, "turniej", false, 4, 1)), zmniejszaAwansWyzej: true } },
  "POM:OKR>A": { domyslna: { ...R(1, 2, "Mistrz klasy A awansuje; wicemistrzowie dwóch grup grają dwumecz o 1 miejsce (remis → karne). Z okręgówki spadają 15.–16. — więcej o spadkowiczów z IV ligi, mniej, gdy drużyna grupy wygra baraż o IV ligę.", B(2, 2, "dwumecz", false, 2, 1)), zmniejszaAwansWyzej: true } },
  "POM:A>B": { domyslna: { ...R(1, 2, "Mistrz klasy B awansuje; wicemistrzowie par grup grają dwumecz o awans. Z klasy A spadają 13.–14. — mniej, gdy wicemistrz wygra baraż o okręgówkę.", B(2, 2, "dwumecz", false, 2, 1)), zmniejszaAwansWyzej: true },
    podokregi: [[/Słupsk/, { ...R(1, 1, "Słupsk: mistrz klasy B awansuje + dwumecz wicemistrzów; spada ostatni.", B(2, 2, "dwumecz", false, 2, 1)), zmniejszaAwansWyzej: true }]] },
  // ——— Zachodniopomorski ZPN ———
  "ZZPN:IV>OKR": { domyslna: R(1, 3, "Mistrz okręgówki awansuje; 4 wicemistrzów gra baraż (mecze), zwycięzcy grają z 12. i 13. drużyną IV ligi (gospodarz niższy, remis → karne). Spadają 14.–16.", B(2, 2, "mecz", false, 4, 2, [12, 13])) },
  "ZZPN:OKR>A": { domyslna: R(1, 2, "Mistrz klasy A awansuje; 8 wicemistrzów gra dwie rundy pojedynczych meczów o 2 miejsca. Spadają 2 ostatnie.", B(2, 2, "mecz", false, 8, 2)) },
  "ZZPN:A>B": { domyslna: R(1, 1, "Mistrz klasy B awansuje (gr. 1–5 także wicemistrz); pozostali wicemistrzowie grają z przedostatnimi klasy A. Spada ostatni.", B(2, 2, "mecz", false, 2, 1, "przedostatni")),
    podokregi: [[/zachodniopomorska (I|II|III|IV|V)$/, R(2, 1, "Klasa B gr. 1–5: mistrz i wicemistrz awansują bezpośrednio do klasy A; 3. drużyna gra u siebie mecz barażowy (remis → karne) z przedostatnią drużyną klasy A. Spada ostatni.", B(3, 3, "mecz", false, 2, 1, "przedostatni"))]] },
  // ——— Kujawsko-Pomorski ZPN ———
  "KP:IV>OKR": { domyslna: R(2, 1, "Miejsca 1–2 okręgówki awansują bez baraży; spadek zmienny (IV liga 18 drużyn).") },
  "KP:OKR>A": { domyslna: R(1, 1, "Mistrz klasy A awansuje; wicemistrzowie grają baraż (A I–A III, A II–A IV) — dogrywka i karne.", B(2, 2, "dwumecz", true, 2, 1)) },
  "KP:A>B": { domyslna: R(1, 1, "Toruń: mistrzowie obu grup klasy B awansują; wicemistrzowie grają dwumecz (dogrywka i karne).", B(2, 2, "dwumecz", true, 2, 1)),
    podokregi: [[/Włocławek/, R(2, 1, "Włocławek: miejsca 1–2 klasy B awansują bezpośrednio.")],
      [/Bydgoszcz/, R(1, 1, "Bydgoszcz: mistrzowie grup klasy B awansują bezpośrednio (bez baraży); z klasy A spada co najmniej ostatni.")]] },
  // ——— Małopolski ZPN ———
  "MZPN:IV>V": { domyslna: R(2, 1, "Miejsca 1–2 każdej grupy V ligi awansują; z IV ligi spada zmienna liczba, zawsze ostatni.") },
  "MZPN:V>OKR": { domyslna: R(1, 3, "Mistrz okręgówki awansuje; 4 wicemistrzów regionu gra półfinały i finał (pojedyncze mecze u wyżej sklasyfikowanego, remis → karne) o 1 miejsce.", B(2, 2, "turniej", false, 4, 1)) },
  "MZPN:OKR>A": { domyslna: R(1, 1, "Mistrz klasy A awansuje; wicemistrzowie par grup grają dwumecz (remis → karne). Z okręgówki zawsze spada ostatni.", B(2, 2, "dwumecz", false, 2, 1)),
    // § 20 ust. 6–7: Małopolska Zachodnia (Chrzanów, Oświęcim, Wadowice) — jeden wicemistrz z czterech klas A po dwustopniowych barażach
    podokregi: [[/Chrzanów|Oświęcim|Wadowice/, R(1, 1, "Małopolska Zachodnia: mistrzowie 4 klas A awansują; 4 wicemistrzów gra dwustopniowe baraże (remis → karne) o 1 miejsce. Z okręgówki zawsze spada ostatni.", B(2, 2, "turniej", false, 4, 1))]] },
  "MZPN:A>B": { domyslna: R(1, 1, "Mistrz klasy B awansuje; z klasy A spada co najmniej ostatni (aneks podokręgu)."),
    podokregi: [
      [/Wadowice/, R(2, 1, "Wadowice: miejsca 1–2 klasy B + baraż 3.–6. (3–6, 4–5, finał) o 1 miejsce.", B(3, 6, "turniej", false, 4, 1))],
      [/Tarnów/, R(3, 1, "Tarnów: 3 najlepsze drużyny grupy mistrzowskiej klasy B awansują.")],
      [/Limanow|Podhal/, R(2, 1, "Limanowa: miejsca 1–2 klasy B awansują.")],
    ] },
  // ——— Warmińsko-Mazurski ZPN ———
  // WMZPN zał. 7 pkt 6 (2026/27): w barażach 2 wicemistrzowie okręgówek i 2 najwyżej sklasyfikowani spadkowicze IV ligi, pary losowane,
  // mecz i rewanż (pierwszy u drużyny IV ligi) — audyt 4.12.2026: wcześniej opis mówił tylko o „najwyżej sklasyfikowanym spadkowiczu”.
  "WM:IV>OKR": { domyslna: R(1, 1, "Mistrz okręgówki awansuje; wicemistrz gra dwumecz z jednym z dwóch najwyżej sklasyfikowanych spadkowiczów IV ligi (pary losowane, pierwszy mecz u drużyny IV ligi; dogrywka i karne).", B(2, 2, "dwumecz", true, 2, 1, "pierwszySpadkowy")) },
  "WM:OKR>A": { domyslna: R(1, 1, "Mistrz klasy A awansuje; wicemistrz gra dwumecz z jednym z dwóch najwyżej sklasyfikowanych spadkowiczów okręgówki (losowanie wg podziału terytorialnego, pierwszy mecz u drużyny okręgówki; dogrywka i karne).", B(2, 2, "dwumecz", true, 2, 1, "pierwszySpadkowy")) },
  "WM:A>B": { domyslna: R(2, 1, "Miejsca 1–2 klasy B awansują (w grupach do 7 drużyn — tylko mistrz).") },
  // ——— Podlaski ZPN ———
  "POD:IV>OKR": { domyslna: R(2, 1, "Miejsca 1–2 okręgówki awansują; 3. drużyna gra dwumecz z najniżej sklasyfikowanym utrzymanym zespołem IV ligi.", B(3, 3, "dwumecz", true, 2, 1, "ostatniUtrzymany")) },
  "POD:OKR>A": { domyslna: R(1, 1, "Mistrzowie grup klasy A awansują; spadek z okręgówki zmienny.") },
  // ——— Lubuski ZPN ———
  "LUB:IV>OKR": { domyslna: R(2, 3, "Miejsca 1–2 obu grup okręgówki awansują bez baraży; z IV ligi spadają 3 ostatnie (2026/27: Pogoń Skwierzyna wycofana po 14. kolejce — w tabeli 17 drużyn, wycofana liczy się jako spadkowicz).") },
  "LUB:OKR>A": { domyslna: R(1, 2, "Zielona Góra: mistrzowie 3 grup A + najlepszy wicemistrz; spadają 2 ostatnie (grupa Zielona Góra 2026/27: 15 drużyn)."),
    podokregi: [[/Gorzów/, R(1, 1, "Gorzów: mistrzowie 2 grup A + lepszy wicemistrz; spada ostatni.")]] },
  "LUB:A>B": { domyslna: R(1, 2, "Zielona Góra: mistrzowie grup B + 2 najlepszych wicemistrzów; z A spadają 2 ostatnie (grupy 13–14 drużyn)."),
    podokregi: [[/Gorzów/, R(1, 1, "Gorzów: mistrzowie 3 grup B + 1 wicemistrz; z A spada ostatni.")]] },
  // ——— Opolski ZPN ———
  "OPO:IV>OKR": { domyslna: R(2, 2, "Mistrzowie i wicemistrzowie obu grup okręgówki awansują; z IV ligi spadają 15. i 16. drużyna, gdy wicemistrz wywalczy w barażach III ligę, a 14.–16., gdy nie — i kolejne, jeśli z III ligi spadnie więcej drużyn z województwa.") },
  // Regulamin Rozgrywek OZPN 2026/27 (uchwała 14/2026 z 25.06.2026), § 21 ust. 1–8, § 57–58 — tekst przeczytany (https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714);
  // komunikat WG OZPN z 21.05.2025 (losowanie par 13. drużyn grup I i II, mecz i rewanż). § 21 ust. 6: przy większej liczbie spadków
  // spadają obie 13. drużyny, a baraż grają 12. drużyny (silnik: najniższa drużyna nad strefą spadku). § 58: bramki w dwumeczu → dogrywka 2×15 → karne.
  // Łącznie spadkowiczów z 2 grup okręgówki = spadli z IV ligi + 8 awansujących z 4 grup klasy A
  // − 4 awansujących do IV ligi; przy nieparzystej sumie 13. drużyny obu grup grają dwumecz o utrzymanie (przegrany spada).
  "OPO:OKR>A": { domyslna: { ...R(2, 3, "Miejsca 1–2 każdej z 4 grup klasy A awansują; z okręgówki spadają 14.–16.; gdy łączna liczba spadkowiczów z obu grup jest nieparzysta, 13. drużyny grają dwumecz o utrzymanie (przy równym bilansie dogrywka i karne) — przegrany spada; gdy spadków jest więcej, spadają obie 13. drużyny, a dwumecz grają 12."),
    barazUtrzymania: { miejsce: 13, format: "dwumecz", dogrywka: true, korektaSumy: 4 } } },
  "OPO:A>B": { domyslna: R(1, 3, "Mistrzowie grup klasy B awansują; z klasy A spadają 14.–16. + najsłabsza 13. drużyna.") },
  // ——— Dolnośląski ZPN ———
  "DOL:IV>OKR": { domyslna: R(1, 3, "Mistrzowie 4 okręgówek awansują; 4 wicemistrzów gra turniej (losowane pary, remis → od razu karne) o 5. miejsce. Spadają bazowo 14.–18., zależnie od spadków z III ligi i awansu wicemistrza — co najmniej 16.–18.", B(2, 2, "turniej", false, 4, 1)) },
  // DZPN reg. 2026/27 v1.3 § 29 ust. 2 lit. i i ust. 3 lit. j: awans wicemistrza okręgówki (klasy A) przez baraże — utrzymuje się
  // najwyżej sklasyfikowany spadkowicz (audyt 15.12.2026; wcześniej silnik dawał dodatkowy awans z ligi niżej).
  "DOL:OKR>A": { domyslna: { ...R(1, 4, "Mistrzowie grup A awansują; 3 wicemistrzów + najlepsza 3. drużyna grają turniej o 1 miejsce; spadają 13.–16. — gdy wicemistrz okręgówki wygra baraże o IV ligę, utrzymuje się najwyżej sklasyfikowany spadkowicz.", B(2, 2, "turniej", false, 4, 1)), zmniejszaAwansWyzej: true },
    podokregi: [[/Wrocław/, { ...R(1, 5, "Wrocław: mistrzowie 4 grup A + turniej 4 wicemistrzów o 1 miejsce; spadają 12.–16. — mniej, gdy wicemistrz okręgówki wygra baraże o IV ligę.", B(2, 2, "turniej", false, 4, 1)), zmniejszaAwansWyzej: true }]] },
  "DOL:A>B": { domyslna: { ...R(1, 2, "Mistrzowie grup B + najlepszy wicemistrz (współczynnik punktowy); z A spadają 15. i dalsze — mniej, gdy drużyna klasy A wygra baraże o okręgówkę."), zmniejszaAwansWyzej: true },
    podokregi: [[/Wrocław/, { ...R(1, 3, "Wrocław: mistrzowie 9 grup B + 3 najlepszych wicemistrzów; z A spadają 14. i dalsze — mniej, gdy wicemistrz A wygra baraże."), zmniejszaAwansWyzej: true }], [/Jelenia/, { ...R(1, 2, "Jelenia Góra: z A (14 drużyn) spadają 13. i dalsze — mniej, gdy drużyna klasy A wygra baraże."), zmniejszaAwansWyzej: true }]] },
  // ——— Śląski ZPN (Przepisy §14 ust. 8: w barażach brak dogrywki — od razu karne) ———
  // Regulamin IV ligi Śl. ZPN 2026/27 § 12: „W przypadku awansu 2. zespołu do III ligi, z IV ligi spadnie o jeden zespół mniej” (audyt 15.12.2026).
  "SLA:IV>V": { domyslna: { ...R(1, 2, "Mistrzowie obu grup V ligi awansują; wicemistrzowie grają dwumecz (remis → karne). Z IV ligi spadają 17.–18. — o jeden mniej, gdy wicemistrz awansuje do III ligi, więcej przy spadkach śląskich klubów z III ligi.", B(2, 2, "dwumecz", false, 2, 1)), zmniejszaAwansWyzej: true } },
  "SLA:V>OKR": { domyslna: R(1, 2, "Tylko mistrzowie 6 grup okręgówki awansują; z V ligi spadają 15.–16.") },
  "SLA:OKR>A": { domyslna: R(1, 3, "Mistrz klasy A awansuje; spadają 14.–16."),
    podokregi: [
      [/Bytom|Zabrze/, R(2, 4, "Bytom/Zabrze: miejsca 1–2 klasy A awansują; z okręgówki gr. I spadają 14.–17.")],
      [/Lubliniec|Katowice|Sosnowiec/, R(2, 3, "Miejsca 1–2 klasy A awansują; z okręgówki spadają 14.–16.")],
      [/Racibórz|Bielsko|Tychy/, R(1, 3, "Mistrz klasy A + mini-baraż 2.–5. (pojedyncze mecze, remis → karne) o drugie miejsce.", B(2, 5, "turniej", false, 4, 1))],
      [/Rybnik/, R(0, 3, "Rybnik: grupa finałowa 1.–2. obu grup A (3 kolejki) — awansują 1. i 2.", B(1, 2, "turniej", false, 4, 2))],
      [/Skoczów|Żywiec/, R(1, 1, "Skoczów/Żywiec: mistrz klasy A; z okręgówki gr. VI spada 14.")],
    ] },
  "SLA:A>B": { domyslna: R(1, 1, "Mistrz klasy B awansuje; z klasy A spada co najmniej ostatni (regulamin podokręgu)."),
    podokregi: [
      [/Katowice/, R(2, 2, "Katowice: miejsca 1–2 klasy B awansują; z A spadają 11.–12.")],
      [/Sosnowiec/, R(2, 1, "Sosnowiec: miejsca 1–2 klasy B awansują; spada ostatni.")],
      [/Racibórz|Bielsko|Tychy/, R(1, 1, "Mistrz klasy B + mini-baraż 2.–5. o drugie miejsce (remis → karne).", B(2, 5, "turniej", false, 4, 1))],
      [/Częstochowa|Rybnik/, R(1, 1, "Mistrzowie obu grup B + pojedynczy mecz wicemistrzów (remis → karne).", B(2, 2, "mecz", false, 2, 1))],
    ] },
  "SLA:B>C": { domyslna: R(1, 1, "Racibórz: mistrzowie grup C + dwumecz wicemistrzów (remis → karne); z B spada ostatni.", B(2, 2, "dwumecz", false, 2, 1)) },
};

/** Typ ligi z nazwy (IV liga, V liga, okręgowa, klasa A/B/C). */
export function typLigi(nazwa: string): TypLigi | null {
  if (/klasa c\b/i.test(nazwa)) return "C";
  if (/klasa b\b/i.test(nazwa)) return "B";
  if (/klasa a\b/i.test(nazwa)) return "A";
  if (/okręgow/i.test(nazwa)) return "OKR";
  if (/^V liga/i.test(nazwa)) return /pomorsk/i.test(nazwa) ? "OKR" : "V"; // „V liga pomorska" = klasa okręgowa Pomorskiego ZPN
  if (/IV liga|4\.? ?liga/i.test(nazwa)) return "IV";
  return null;
}

/** Reguła granicy między ligą `i` (wyższa) a `i+1` (niższa) na ścieżce gracza — null dla lig centralnych. */
/** Regulaminowe minimum spadków z ligi `i` po uwzględnieniu `zmniejszaAwansWyzej`: `wGore` — ilu z tej ligi awansowało wyżej. */
export function spadekMinEfekt(s: StanGry, i: number, reg: RegulaGranicy, wGore: number): number {
  if (!reg.zmniejszaAwansWyzej) return reg.spadekMin;
  const bazowyAwans = i === 4 ? 1 : (regulaGranicy(s, i - 1)?.awans ?? wGore); // IV liga → III liga: mistrz (VI/85); niżej: awans bezpośredni ZPN
  return Math.max(0, reg.spadekMin - Math.max(0, wGore - bazowyAwans));
}

export function regulaGranicy(s: StanGry, i: number): RegulaGranicy | null {
  if (i < 4 || !s.ligi[i + 1]) return null;
  const g = typLigi(s.ligi[i].nazwa), d = typLigi(s.ligi[i + 1].nazwa);
  if (!g || !d) return null;
  const z = zpnSciezki(s.sciezka).kod;
  // Podkarpacki ZPN od 2027/28 (zał. 15 regulaminu 2026/27): V liga w dwóch grupach, okręgówki bez Dębicy
  if (z === "PKR" && s.ligi.some((l) => typLigi(l.nazwa) === "V")) {
    const rr = REGULY_REFORMY_PKR[`${g}>${d}` as keyof typeof REGULY_REFORMY_PKR];
    if (rr && "awans" in rr) return { awans: rr.awans, spadekMin: rr.spadekMin, opis: rr.opis };
    if (rr) { const baza = REGULY[`${z}:${g}>${d}`]; const w = baza?.podokregi?.find(([re]) => re.test(s.sciezka ?? ""))?.[1] ?? baza?.domyslna; if (w) return { awans: w.awans, spadekMin: rr.spadekMin, opis: rr.opis }; }
  }
  const wpis = REGULY[`${z}:${g}>${d}`];
  if (!wpis) return null;
  const sc = s.sciezka ?? "";
  return wpis.podokregi?.find(([re]) => re.test(sc))?.[1] ?? wpis.domyslna;
}
