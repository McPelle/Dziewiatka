// Realia szkolenia młodzieży w Polsce — dane do akademii (bez źródeł w UI; źródła tylko tutaj, w komentarzach).
//
// • Centralna Liga Juniorów (PZPN, od 2013, następczyni Młodej Ekstraklasy): CLJ U-19 — 16 drużyn (spadek do lig
//   makroregionalnych), CLJ U-17 — 32 drużyny, CLJ U-15 — 56 drużyn (spadek do lig wojewódzkich); zwycięzca każdej
//   kategorii zostaje mistrzem Polski juniorów, mistrz U-19 gra w UEFA Youth League (ścieżka mistrzów krajowych).
//   [en.wikipedia.org/wiki/Central_Junior_League_(Poland); regulaminy CLJ na pzpn.pl; awans do CLJ U-15 przez ligi
//   wojewódzkie C1/C2 — np. podkarpackizpn.pl „Rozgrywki młodzieżowe na szczeblu wojewódzkim” 2025]
// • Puchar im. Kazimierza Deyny (U-14, kat. C2) i im. Kazimierza Górskiego (U-13, kat. D1) — reprezentacje 16 ZPN w 4
//   grupach makroregionalnych; u Deyny mecz i rewanż wrzesień–listopad i kwiecień–czerwiec, do finału 1. i 2. miejsca
//   (8 drużyn, dwie grupy, 6-dniowy turniej); u Górskiego zgrupowania makroregionalne jesienią i wiosną. Czas gry 2×40,
//   Deyna — piłka nr 5, 7 zmian; Górski — piłka nr 4, zmiany powrotne. [Uchwała Zarządu PZPN VIII/143 z 29.08.2023 —
//   Regulamin rozgrywek o Puchar im. K. Deyny i K. Górskiego na sezon 2023/24 i następne]
// • Program Certyfikacji PZPN dla Szkółek Piłkarskich (kategorie U6–U13): od 2025 r. Certyfikacja Grassroots (poziom
//   zielony — min. 1 drużyna) i Certyfikacja Elite (brązowy, srebrny, złoty). Srebrny: min. 5 drużyn w co najmniej 3
//   kategoriach G/F/E/D, I trener skrzatów i żaków — min. UEFA C, orlików i młodzików — min. UEFA B, zaświadczenia
//   z Krajowego Rejestru Karnego i Rejestru Sprawców na Tle Seksualnym (ważne 12 mies.), umowa z każdym trenerem,
//   boisko (lato 50×26 m dla E/D), toalety i szatnie, wizyty monitorujące i ocena roczna. Dotacja: kwota na drużynę ×
//   liczba drużyn, środki z Funduszu Rozwoju Kultury Fizycznej (Ministerstwo Sportu i Turystyki, operator — PZPN),
//   wkład własny min. 10%, dofinansowanie trenera do 80 zł/h. [laczynaspilka.pl: „2025 zasady i wytyczne certyfikat
//   brązowy/srebrny/złoty”, „Instruktaż Elite — poziom srebrny” i „Grassroots — poziom zielony” (X 2025); gov.pl —
//   rozstrzygnięcie naboru 3.06.2025]. Kwoty „na drużynę” nie są publikowane — w grze przybliżone (KWOTA_NA_DRUZYNE).
// • Ekwiwalent za wyszkolenie (uchwała PZPN V/88) — jeden wzór: ekwiwalentPZPN w engine/sezon.ts (przekazywany tu
//   jako argument, żeby nie tworzyć cyklu importów). Mechanizm solidarności FIFA (RSTP zał. 5: 5% kwoty transferu
//   międzynarodowego; 0,25% za każdy sezon w wieku 12–15 lat i 0,5% za sezon w wieku 16–23) — liczony w realia5.ts
//   i generatorRynku/zagranica.ts; tutaj tylko księga akademii z rejestru transferów.
// • Umowy małoletnich: RSTP FIFA art. 18 ust. 2 — kontrakt zawodnika poniżej 18 lat najwyżej na 3 lata; podpis za zgodą
//   rodziców (przedstawicieli ustawowych). W grze: pierwsza umowa zawodowa od 16 lat, umowa szkoleniowa (z rodzicami,
//   bez wynagrodzenia) od 12 lat.
// • Kategorie wiekowe i formy gry: generatorTalentow/kategorie.ts (G skrzat … A1 junior starszy) i
//   generatorTreningu/szkoleniePzpn.ts (etapy szkolenia, akcenty, licencje).
// • Efekt daty urodzenia (RAE): w akademiach i kadrach młodzieżowych nadreprezentacja urodzonych w I kwartale roku —
//   dobrze opisany w literaturze (np. Helsen i in. 2005, „The relative age effect in youth soccer across Europe”).
// • Wiek biologiczny: szczyt tempa wzrastania (PHV) chłopców średnio ok. 13,5–14 lat (rozrzut ±1–2 lata); w okresie
//   skoku wzrostowego typowe są przeciążeniowe zapalenia przyczepów (Osgood-Schlatter — guzowatość piszczeli,
//   choroba Severa — guz piętowy, apofizy miednicy u 14–17-latków).

import type { PoziomCertyfikatu } from "./typy";

export const NAZWA_CERT: Record<PoziomCertyfikatu, string> = {
  brak: "bez certyfikatu", zielony: "Grassroots — poziom zielony", brazowy: "Elite — brązowy", srebrny: "Elite — srebrny", zloty: "Elite — złoty",
};
export const GWIAZDKI_CERT: Record<PoziomCertyfikatu, number> = { brak: 0, zielony: 0, brazowy: 1, srebrny: 2, zloty: 3 };
export const KOLEJNOSC_CERT: PoziomCertyfikatu[] = ["brak", "zielony", "brazowy", "srebrny", "zloty"];
/** Przybliżona dotacja na drużynę dziecięcą na sezon (zł) — gra; prawdziwe kwoty wylicza algorytm operatora co roku. */
export const KWOTA_NA_DRUZYNE: Record<PoziomCertyfikatu, number> = { brak: 0, zielony: 900, brazowy: 2200, srebrny: 3200, zloty: 4300 };

/** Wymagania poziomów (do UI). Srebrny — wg instruktażu PZPN; pozostałe opisowo. */
export const WYMAGANIA_CERT: Record<Exclude<PoziomCertyfikatu, "brak">, string[]> = {
  zielony: ["co najmniej 1 drużyna dziecięca (U6–U13)", "trener z zaświadczeniem o niekaralności", "bezpieczne miejsce zajęć"],
  brazowy: ["kilka drużyn dziecięcych prowadzonych przez cały rok", "trenerzy z licencją co najmniej UEFA C", "program zajęć i konspekty w systemie", "umowy z trenerami i badania lekarskie dzieci"],
  srebrny: ["min. 5 drużyn w co najmniej 3 kategoriach (skrzat, żak, orlik, młodzik)", "I trener skrzatów i żaków — min. UEFA C, orlików i młodzików — min. UEFA B", "zaświadczenia z Krajowego Rejestru Karnego i Rejestru Sprawców na Tle Seksualnym (ważne 12 miesięcy)", "boisko min. 50×26 m dla orlików i młodzików, toalety i szatnie na każdym obiekcie", "wizyty monitorujące i ocena roczna"],
  zloty: ["drużyny we wszystkich kategoriach od skrzata do młodzika", "koordynator szkolenia i trener bramkarzy", "trenerzy z wyższymi licencjami i stała praca z rodzicami", "najwyższa ocena roczna z wizyt monitorujących"],
};

/** Grupy makroregionalne Pucharu im. K. Deyny / K. Górskiego (województwa). */
export const GRUPY_KADR: { nr: string; woj: string[] }[] = [
  { nr: "I", woj: ["kujawsko-pomorskie", "pomorskie", "warmińsko-mazurskie", "podlaskie"] },
  { nr: "II", woj: ["łódzkie", "mazowieckie", "świętokrzyskie", "lubelskie"] },
  { nr: "III", woj: ["podkarpackie", "małopolskie", "śląskie", "opolskie"] },
  { nr: "IV", woj: ["dolnośląskie", "wielkopolskie", "lubuskie", "zachodniopomorskie"] },
];
export const NAZWA_ZPN_WOJ: Record<string, string> = {
  "kujawsko-pomorskie": "Kujawsko-Pomorski ZPN", pomorskie: "Pomorski ZPN", "warmińsko-mazurskie": "Warmińsko-Mazurski ZPN", podlaskie: "Podlaski ZPN",
  łódzkie: "Łódzki ZPN", mazowieckie: "Mazowiecki ZPN", świętokrzyskie: "Świętokrzyski ZPN", lubelskie: "Lubelski ZPN",
  podkarpackie: "Podkarpacki ZPN", małopolskie: "Małopolski ZPN", śląskie: "Śląski ZPN", opolskie: "Opolski ZPN",
  dolnośląskie: "Dolnośląski ZPN", wielkopolskie: "Wielkopolski ZPN", lubuskie: "Lubuski ZPN", zachodniopomorskie: "Zachodniopomorski ZPN",
};
const bezOgonkow = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");
/** Województwo w zapisie gry (z ogonkami albo bez) → klucz GRUPY_KADR. */
export function wojKanon(woj: string | undefined): string | undefined {
  if (!woj) return undefined;
  const b = bezOgonkow(woj);
  return Object.keys(NAZWA_ZPN_WOJ).find((k) => bezOgonkow(k) === b);
}

/** Profil akademii wg szczebla klubu (jak nazywa się „akademia” w realu). */
export function profilSzczebla(poziom: number): { nazwa: string; opis: string; druzynyMlodziezowe: string } {
  if (poziom <= 2) return { nazwa: "Akademia", opis: "pełna akademia z internatem, drużynami w Centralnej Lidze Juniorów i ścieżką do pierwszej drużyny", druzynyMlodziezowe: "CLJ U-19, U-17 i U-15, ligi wojewódzkie młodszych roczników" };
  if (poziom <= 4) return { nazwa: "Akademia", opis: "akademia z rocznikami od skrzatów do juniorów starszych; najlepsi grają w ligach makroregionalnych lub wojewódzkich", druzynyMlodziezowe: "ligi makroregionalne i wojewódzkie" };
  if (poziom <= 6) return { nazwa: "Szkółka i grupy młodzieżowe", opis: "grupy młodzieżowe przy klubie, część roczników prowadzona razem z UKS-em", druzynyMlodziezowe: "ligi wojewódzkie i okręgowe" };
  return { nazwa: "Drużyny dziecięce", opis: "orliki i trampkarze przy klubie, juniorzy grają w lidze okręgowej, często wspólnie z sąsiednim klubem", druzynyMlodziezowe: "ligi okręgowe juniorów" };
}

/** Typowa miesięczna składka rodziców w szkółce/akademii wg szczebla i wielkości miasta (zł) — realia 2025/26. */
export function typowaSkladka(poziom: number, duzeMiasto: boolean): number {
  const baza = poziom <= 2 ? 250 : poziom <= 4 ? 180 : poziom <= 6 ? 120 : 80;
  return Math.round((baza * (duzeMiasto ? 1.25 : 1)) / 10) * 10;
}

/** Miesięczne stypendium z pierwszej umowy zawodowej wychowanka (zł) wg szczebla. */
export function stypendiumSzczebla(poziom: number): number {
  return poziom <= 1 ? 3500 : poziom <= 2 ? 2000 : poziom <= 3 ? 1000 : poziom <= 4 ? 500 : 0;
}

/** Urazy przeciążeniowe okresu wzrostu (apofizy) — [nazwa, wiek od, wiek do, tygodnie przerwy min, max]. */
export const URAZY_WZROSTOWE: [string, number, number, number, number][] = [
  ["choroba Severa (zapalenie przyczepu ścięgna Achillesa do pięty)", 12, 14, 2, 5],
  ["choroba Osgooda-Schlattera (bolesna guzowatość piszczeli pod kolanem)", 13, 16, 3, 8],
  ["zapalenie przyczepu mięśnia na kolcu biodrowym (apofiza miednicy)", 14, 17, 3, 7],
  ["przeciążenie kręgosłupa w okresie skoku wzrostowego", 14, 17, 2, 6],
];

/** Typy szkół juniorów (polski system: 8-letnia podstawówka, 4-letnie liceum, 5-letnie technikum, SMS). */
export const SZKOLY = {
  sp: "szkoła podstawowa", lo: "liceum ogólnokształcące", tech: "technikum", branz: "szkoła branżowa", sms: "szkoła mistrzostwa sportowego",
} as const;
export type TypSzkoly = keyof typeof SZKOLY;
