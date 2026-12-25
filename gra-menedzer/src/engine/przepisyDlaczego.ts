// P18 (audyt listy 150): asystent przepisów „Dlaczego?” — JEDEN słownik wyjaśnień do blokad i ostrzeżeń przepisowych
// (skład, kadra, rynek, sztab). Każdy wpis: nazwa przepisu (dla gracza, bez numerów artykułów — strażnik „bez-zrodel”),
// 1–2 proste zdania „dlaczego”, jedno zdanie „co zrobić” i `zrodlo` — podstawa, już cytowana w kodzie (tylko dla
// programistów, w UI niewidoczna). Logika blokad się nie zmienia: kodPrzepisow rozpoznaje kod po treści istniejącego
// komunikatu (mecz.ts brakPolakow / blokadaOdejsciaPolaka, kadryLimity/zgloszenie.ts blokadaZgloszenia,
// rynekTransferowy/przepisy.ts limitWypozyczenPro, generatorTaktyki/przepisy.ts bledySkladu / przepisyMeczu, okna
// transferowe, licencje.ts, nadzorFinansowy zakazRejestracji). Moduł bez importów (wołany z ui/okna.tsx — bez ryzyka
// cyklu); liczby w tekstach pilnuje tester scripts/przepisy-dlaczego/tester.ts (porównanie ze stałymi silnika).
// Ten sam słownik w 4 karierach (menedżer, zawodnik, własny klub, hala/plaża) — teksty nie zależą od stanu gry.

export type KodPrzepisu = "mlodziezowiec" | "spozaUe" | "polacy" | "kartki" | "zgloszenie" | "zakazRejestracji"
  | "wypozyczenia" | "okno" | "licencja" | "zmiany" | "protokol";

export interface WyjasnieniePrzepisu {
  kod: KodPrzepisu;
  /** nazwa przepisu dla gracza (bez numerów uchwał i artykułów) */
  przepis: string;
  /** 1–2 zdania: dlaczego tak jest */
  dlaczego: string;
  /** 1 zdanie: co gracz może zrobić */
  coZrobic: string;
  /** podstawa (tylko w kodzie — UI tego nie pokazuje) */
  zrodlo: string;
}

export const DLACZEGO_PRZEPISY: Record<KodPrzepisu, WyjasnieniePrzepisu> = {
  mlodziezowiec: {
    kod: "mlodziezowiec", przepis: "Przepis o młodzieżowcu",
    dlaczego: "W 1. Lidze przez cały mecz na boisku musi być co najmniej jeden młodzieżowiec, a w 2. i 3. Lidze dwóch. W Ekstraklasie nie ma obowiązku, a niżej decyduje regulamin związku wojewódzkiego.",
    coZrobic: "Wstaw młodzieżowca do jedenastki, a przy zmianie wpuść za niego innego młodzieżowca.",
    zrodlo: "uchwała PZPN VI/78 (1.–3. Liga); Ekstraklasa — program „Młodzieżowiec 2.0” bez obowiązku; IV liga i niżej — regulaminy ZPN (swiat.ts wymogMlodziezowca)",
  },
  spozaUe: {
    kod: "spozaUe", przepis: "Limit zawodników spoza Unii Europejskiej",
    dlaczego: "W 1., 2. i 3. Lidze na boisku może być jednocześnie najwyżej dwóch zawodników spoza Unii Europejskiej. W Ekstraklasie limitu nie ma, a niżej ustala go związek wojewódzki.",
    coZrobic: "Zamień jednego z nich na zawodnika z Unii — obywatele Ukrainy nie liczą się do limitu.",
    zrodlo: "uchwała PZPN VI/77 art. 9.3 (Ekstraklasa bez limitu), VI/78 art. 6 (1.–3. Liga: 2), XI/200 (obywatele Ukrainy poza limitem) — mecz.ts limitSpozaUE",
  },
  polacy: {
    kod: "polacy", przepis: "Co najmniej 8 Polaków w zespole",
    dlaczego: "W każdym zespole musi być co najmniej 8 uprawnionych zawodników z polskim obywatelstwem. Dlatego Polak nie odejdzie, a cudzoziemiec nie dołączy, jeśli zabrakłoby miejsca dla ośmiu Polaków.",
    coZrobic: "Najpierw pozyskaj zawodnika z polskim obywatelstwem albo przesuń wychowanka do kadry, a potem wróć do tego ruchu.",
    zrodlo: "uchwała PZPN VIII/124 § 35 ust. 8 (mecz.ts MIN_POLAKOW, brakPolakow, blokadaOdejsciaPolaka; kadryLimity/zgloszenie.ts brakMiejscaDlaPolakow)",
  },
  kartki: {
    kod: "kartki", przepis: "Pauza za kartki",
    dlaczego: "Po 4. i 8. żółtej kartce zawodnik pauzuje jeden mecz, a po 12. i 16. dwa mecze. Czerwona kartka to osobna kara, a kartki z pucharu liczą się osobno.",
    coZrobic: "Ustaw zastępcę, a zawodnika zagrożonego pauzą oszczędzaj przed ważnym meczem.",
    zrodlo: "Regulamin Dyscyplinarny PZPN (styczeń 2026) art. 58 § 1 i art. 60 § 1 (generatorDyscypliny/przepisy.ts PAUZA_ZA_NAPOMNIENIA, PAUZA_PUCHAR)",
  },
  zgloszenie: {
    kod: "zgloszenie", przepis: "Zgłoszenie do rozgrywek i limit kadry",
    dlaczego: "Do rozgrywek zgłaszasz ograniczoną liczbę zawodników, a kto się nie zmieści, nie zagra w lidze. W Ekstraklasie lista A ma najwyżej 25 miejsc, a część z nich czeka tylko na zawodników szkolonych w Polsce i w klubie.",
    coZrobic: "Zrób miejsce: sprzedaj, wypożycz, rozwiąż umowę albo przesuń kogoś do rezerw.",
    zrodlo: "regulamin rozgrywek Ekstraklasy, art. 9 „Zasady uprawnień” (lista A i B) oraz limity kadr szczebla (kadryLimity/przepisy.ts przepisyKadry)",
  },
  zakazRejestracji: {
    kod: "zakazRejestracji", przepis: "Zakaz rejestracji zawodników",
    dlaczego: "Klub ma nieuregulowane zaległości albo jest pod nadzorem finansowym, więc nie może rejestrować nowych zawodników.",
    coZrobic: "Spłać całą zaległą kwotę — zawodnicy już związani z klubem grają dalej.",
    zrodlo: "RSTP FIFA art. 25 ust. 2 a i ust. 3; środek Komisji ds. Licencji Klubowych PZPN (nadzorFinansowy/index.ts zakazRejestracji)",
  },
  wypozyczenia: {
    kod: "wypozyczenia", przepis: "Limit wypożyczeń",
    dlaczego: "Klub może mieć najwyżej 8 wypożyczonych zawodowców u siebie i 8 wypożyczonych do innych, a z jednym klubem najwyżej 4 w jedną stronę. W kraju poza limitem są zawodnicy do 21 lat, a przy wypożyczeniach z zagranicą obowiązuje niższy limit FIFA.",
    coZrobic: "Zakończ któreś wypożyczenie albo wybierz zawodnika, który nie liczy się do limitu.",
    zrodlo: "uchwała PZPN VIII/124 § 26 (krajowo 8 i 8, para klubów 4); FIFA RSTP art. 10 (limit FIFA, z jednym klubem 3) — rynekTransferowy/przepisy.ts limitWypozyczenPro",
  },
  okno: {
    kod: "okno", przepis: "Okno transferowe",
    dlaczego: "Zawodnika z innego klubu zarejestrujesz tylko w oknie transferowym: latem od 1 lipca, zimą od 1 lutego. Wolnego zawodnika bez umowy podpiszesz także poza oknem.",
    coZrobic: "Poczekaj na otwarcie okna albo poszukaj wolnych zawodników.",
    zrodlo: "uchwała PZPN o statusie zawodników + komunikaty ZPN (generatorRynku/okna.ts oknoWDniu, rynekTransferowy/przepisy.ts stanOkna)",
  },
  licencja: {
    kod: "licencja", przepis: "Licencja trenera",
    dlaczego: "Każdy szczebel wymaga od pierwszego trenera licencji UEFA odpowiedniego stopnia, a w 1. Lidze jest to UEFA Pro. Gdy jej brakuje, klub ma 10 dni, by powierzyć zespół osobie z uprawnieniami.",
    coZrobic: "Zapisz się na kurs licencyjny albo powierz zespół asystentowi z wymaganą licencją.",
    zrodlo: "PZPN, „System licencyjny dla klubów I ligi” (Podręcznik licencyjny) P.08, P.09, P.21 — uprawnieniaTrenera.ts TERMIN_ZASTEPSTWA_DNI, licencje.ts wymaganaLicencja",
  },
  zmiany: {
    kod: "zmiany", przepis: "Liczba zmian",
    dlaczego: "W Ekstraklasie i 1.–3. Lidze drużyna ma 5 zmian w najwyżej 3 przerwach w grze, a przerwa między połowami się nie liczy. Niżej liczbę zmian ustala regulamin związku wojewódzkiego.",
    coZrobic: "Planuj zmiany po kilka naraz, żeby nie zużyć przerw na pojedyncze wejścia.",
    zrodlo: "zmiany.ts (R123 2026/27 art. 7, Puchar Polski RPP pkt 12.2, regulaminy ZPN); sparing — IFAB Przepisy Gry, Przepis 3.2",
  },
  protokol: {
    kod: "protokol", przepis: "Rezerwowi w protokole meczu",
    dlaczego: "W rozgrywkach PZPN do protokołu wpisujesz 9 rezerwowych, a w pucharach UEFA 12. Niższe ligi mają limity z regulaminów wojewódzkich.",
    coZrobic: "Skreśl nadmiarowych rezerwowych z ławki.",
    zrodlo: "RESA 2026/27 art. 26.1 (9 rezerwowych); regulamin UEFA (12) — generatorTaktyki/przepisy.ts rezerwowiWProtokole, meczNaZywo.ts zasadyZmian",
  },
};

/** Rozpoznanie przepisu po treści istniejącego komunikatu (kolejność: od najbardziej szczegółowych). */
const WZORCE: [KodPrzepisu, RegExp][] = [
  ["zakazRejestracji", /zakaz (?:rejestracji|transferów)/i],
  ["okno", /okn\w* transferow\w*\s+(?:jest\s+)?zamknięt|w oknie transferowym/i],
  ["wypozyczenia", /limit wypożyczeń|limit FIFA|wypożyczeni\w* w jedną stronę/i],
  ["mlodziezowiec", /młodzieżow/i],
  ["polacy", /\d+ (?:uprawnionych )?zawodników z polskim obywatelstwem/i],
  ["zgloszenie", /list[aąy] [AB]\b|kadra pełna|limit kadry|lista zgłoszeń|zgłosisz go do rozgrywek|poza listą/i],
  ["spozaUe", /spoza UE|spoza Unii/i],
  ["kartki", /żółt\w* kartk|kolejna żółta|czerwon\w* kartk|pauz\w* za kartk|kumulacj\w* żółtych/i],
  ["licencja", /licencj\w* (?:trenersk\w*|UEFA)|licencji UEFA|od pierwszego trenera licencji/i],
  ["protokol", /rezerwowych w protokole|^ławka \d+ > \d+/i],
  ["zmiany", /^zmiany:|\bzmian\w* w (?:maks\.|najwyżej) \d+ przerw/i],
];

/** Kody przepisów, których dotyczy komunikat (pusta lista = to nie jest blokada przepisowa). */
export function kodyPrzepisow(tekst: string | null | undefined): KodPrzepisu[] {
  if (!tekst) return [];
  return WZORCE.filter(([, r]) => r.test(tekst)).map(([k]) => k);
}

/** Wyjaśnienia „Dlaczego?” do komunikatu — te same w każdej karierze. */
export function dlaczegoPrzepis(tekst: string | null | undefined): WyjasnieniePrzepisu[] {
  return kodyPrzepisow(tekst).map((k) => DLACZEGO_PRZEPISY[k]);
}
