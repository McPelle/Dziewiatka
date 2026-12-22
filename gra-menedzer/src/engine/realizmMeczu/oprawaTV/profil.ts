// Profil oprawy TV (które grafiki i w jakim stylu) dla KAŻDYCH rozgrywek — z tożsamości i realizacji (../oprawaRozgrywek)
// oraz z badania realiów transmisji (scratchpad oprawa_tv/spec.md, sekcje 3–9). Reguły w JEDNYM miejscu.
//
// Realia (pewność i źródła — w specyfikacji; w UI nic z tego nie przechodzi):
// • pakiet ORGANIZATORA (UEFA LM/LE/LK od fazy ligowej, kadry): grafika rozgrywek w sygnale producenta; plansza składu „pełny
//   ekran” (boisko, nazwiska pod koszulkami, „C” kapitana, bez (M)); nadawca tylko znaczkiem w prawym górnym rogu; zegar MM:SS;
//   stinger z logo rozgrywek; statystyki z xG i zawodnik meczu;
// • eliminacje UEFA: realizuje nadawca gospodarza — pakiet nadawcy z logo rozgrywek (skład pół ekranu, (BR)/(K)/(M)? — bez (M),
//   bo w UEFA nie ma wymogu), uboższe statystyki;
// • Ekstraklasa: grafika spółki ligowej — wariant „pełny ekran”, „C” w kółku, xG, stinger z logo (2026/27 — jubileusz 100. sezonu);
// • Betclic 1./2. Liga, STS PP, STS Superpuchar: pakiet nadawcy publicznego — plansza „pół ekranu” (wzorzec gracza): nagłówek
//   w barwach klubu z herbem, lista nr–imię i nazwisko z (BR)/(K)/(M), boisko z koszulkami, „TRENER”, logo ligi w rogu;
// • stream związku (mecz kolejki IV ligi, finały PP ZPN, runda wstępna STS PP): statyczna plansza składów (dwie kolumny),
//   belka z minutą, proste pasy gola/kartki/zmiany, napis „POWTÓRKA”, bez VAR i xG;
// • stream klubu: 3. Liga — belka MM:SS bez „+N”, plansza „SKŁADY” statyczna; V liga/okręgówka — belka minimalna, brak plansz;
// • telefon (klasy A/B/C): brak grafiki (konwencja REC).
import type { OprawaRozgrywek } from "../oprawaRozgrywek/typy";
import type { KrojTV, OznaczeniaTV, ProfilOprawyTV } from "./typy";

/** Oznaczenia wariantu „pół ekranu” (nadawca publiczny, zrzut gracza). */
const OZN_PL: OznaczeniaTV = { br: "BR", k: "K", m: "M", kolkoKapitana: false };
/** Oznaczenia pakietów organizatora i Ekstraklasy: „C” w kółku, bramkarz innym kolorem koszulki, bez młodzieżowca. */
const OZN_INTL: OznaczeniaTV = { br: "", k: "C", m: "", kolkoKapitana: true };

/** Krój wg rozgrywek (spec. sekcja 8): Ekstraklasa i nadawca publiczny — zwężony grotesk; LM/LE/LK i UEFA kadr — geometryczny;
 *  MŚ/turnieje innych konfederacji — zwężony display; streamy — systemowy. */
function krojRozgrywek(o: OprawaRozgrywek): KrojTV {
  if (o.realizacja === "stream_klub" || o.realizacja === "telefon") return "systemowy";
  if (o.rodzaj === "uefa") return "geometryczny";
  if (o.rodzaj === "reprezentacja") return o.organizator === "UEFA" ? "geometryczny" : "kondensowany";
  return "kondensowany";
}

/** Profil oprawy TV meczu (deterministyczny: zależy tylko od oprawy rozgrywek meczu). */
export function profilOprawyTV(o: OprawaRozgrywek, sezon?: number): ProfilOprawyTV {
  const r = o.realizacja, z = o.zasady;
  const kadra = o.rodzaj === "reprezentacja";
  // eliminacje UEFA (rundy 1–3) — prawa i realizacja gospodarza (Regulamin LM 2026/27 art. 71); LM od play-off — host broadcaster
  // UEFA i grafika dostawcy UEFA (art. 86.01, 86.16). LE/LK play-off — do potwierdzenia w ich regulaminach (raport sesji 7)
  const uefaElim = o.rodzaj === "uefa" && (/:eliminacje$/.test(o.klucz) || (/:playoff$/.test(o.klucz) && !o.klucz.startsWith("LM:")));
  const organizator = (o.rodzaj === "uefa" && !uefaElim) || kadra;
  const ekstraklasa = o.rodzaj === "liga" && o.poziom === 1;
  // 2026/27 — 100. sezon ligi (jubileuszowe logo, trofeum i piłka): znak na belce, stingerze i planszach
  const jubileusz = ekstraklasa && (sezon ?? 2026) === 2026 ? "100. SEZON LIGI" : undefined;
  const wspolne = { krój: krojRozgrywek(o), trener: kadra ? "SELEKCJONER" as const : "TRENER" as const, tablicaSedziego: z.tablicaZmian };
  if (r === "tv" || r === "tv_lekka") {
    const pelny = organizator || ekstraklasa;
    const lekka = r === "tv_lekka";
    return {
      ...wspolne, opis: organizator ? "pakiet organizatora" : ekstraklasa ? "pakiet ligi" : lekka ? "transmisja nadawcy" : "pełna TV nadawcy",
      pakiet: organizator ? "organizator" : ekstraklasa ? "liga" : "nadawca", napisPowtorki: false, jubileusz,
      zegar: "mmss", belka: "lewyGora", otwarcie: "pelne",
      planszaSkladu: pelny ? "pelnyEkran" : "polEkranu", planszaRezerwowych: true, planszaSedziow: true,
      oznaczenia: pelny ? OZN_INTL : { ...OZN_PL, m: z.mlodziezowcy > 0 ? "M" : "" },
      gol: "pelna", golSezon: o.rodzaj === "liga" || o.rodzaj === "pucharPolski", kartka: "pelna", zmiana: "pelna", var: z.var, doliczony: "belka",
      statystyki: lekka && !organizator ? "podstawowe" : "pelne", zawodnikMeczu: pelny || o.uroczystosc >= 2, przejscie: lekka ? "wipe" : "logo",
      znakRealizatora: "nadawca",
    };
  }
  if (r === "stream_zpn") return {
    ...wspolne, opis: "stream związku", pakiet: "zwiazek", napisPowtorki: true, oznaczenia: { ...OZN_PL, m: z.mlodziezowcy > 0 ? "M" : "" },
    zegar: "mmss", belka: "lewyGora", otwarcie: "proste",
    planszaSkladu: "lista", planszaRezerwowych: false, planszaSedziow: false,
    gol: "prosta", golSezon: false, kartka: "prosta", zmiana: "prosta", var: false, doliczony: "tekst",
    statystyki: "brak", zawodnikMeczu: false, przejscie: "ciecie", znakRealizatora: "stream",
  };
  if (r === "stream_klub") {
    const trzecia = o.rodzaj === "liga" && o.poziom <= 4 || o.rodzaj === "sparing";
    return {
      ...wspolne, opis: "stream klubu", pakiet: "klub", napisPowtorki: true, oznaczenia: { ...OZN_PL, m: z.mlodziezowcy > 0 ? "M" : "" },
      zegar: trzecia ? "mmss" : "minuta", belka: "lewyGora", otwarcie: trzecia ? "proste" : "brak",
      planszaSkladu: trzecia ? "lista" : "brak", planszaRezerwowych: false, planszaSedziow: false,
      gol: "brak", golSezon: false, kartka: "brak", zmiana: trzecia ? "prosta" : "brak", var: false, doliczony: "brak",
      statystyki: "brak", zawodnikMeczu: false, przejscie: "ciecie", znakRealizatora: "stream",
    };
  }
  return { // telefon
    ...wspolne, opis: "nagranie telefonem", pakiet: "brak", napisPowtorki: false, oznaczenia: OZN_PL, zegar: "brak", belka: "lewyGora", otwarcie: "brak",
    planszaSkladu: "brak", planszaRezerwowych: false, planszaSedziow: false,
    gol: "brak", golSezon: false, kartka: "brak", zmiana: "brak", var: false, doliczony: "brak",
    statystyki: "brak", zawodnikMeczu: false, przejscie: "ciecie", znakRealizatora: "rec",
  };
}
