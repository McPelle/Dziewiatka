// Uczciwość rozgrywek: przepisy (audyt r9, pkt 23). Liczby i podstawy w JEDNYM miejscu; w grze bez numerów artykułów.
//
// Źródła (sprawdzone 12.2026):
//  [RD]  Regulamin Dyscyplinarny PZPN (tekst z 2021, kopia MZPN; w nowszych tekstach numeracja przesunięta — zakłady jako art. 80¹):
//        art. 79 — korupcja czynna i bierna: kara pieniężna ≥ 10 000 zł, dyskwalifikacja ≥ 6 mies., wykluczenie z PZPN;
//                  klub: kara pieniężna, walkower, anulowanie wyniku, licencja, degradacja, odebranie tytułu, wykluczenie;
//        art. 80 — zaniechanie zawiadomienia o korupcji lub match-fixingu: kara pieniężna i dyskwalifikacja ≥ 3 mies.;
//        art. 107 § 1 — match-fixing (także zdarzenia będące przedmiotem zakładów): ≥ 10 000 zł, zakaz ≥ 6 mies.;
//        art. 107 § 3 — udział w zakładach na WSZYSTKIE mecze piłkarskie z udziałem drużyn krajowych, w kraju i za granicą:
//                  kara pieniężna od 1 000 zł, zawieszenie/pozbawienie licencji, zakaz działalności, wykluczenie;
//        art. 51 § 2 — korupcja w piłce nożnej nie ulega przedawnieniu;
//        sprawy korupcji i zakładów prowadzi wyłącznie Rzecznik Dyscyplinarny PZPN, orzeka Komisja Dyscyplinarna PZPN
//        (na wszystkich poziomach rozgrywek).
//  [US]  Ustawa z 25.06.2010 o sporcie (t.j. Dz.U. 2023 poz. 2048, tekst z api.sejm.gov.pl):
//        art. 46 — przekupstwo/sprzedajność w związku z zawodami: 6 mies.–8 lat (mniejszej wagi — grzywna…do 2 lat;
//                  korzyść znacznej wartości — 1–10 lat);
//        art. 47 — udział w zakładach z wiedzą o ustawionym meczu albo ujawnienie tej wiedzy: 3 mies.–5 lat;
//        art. 48 — płatna protekcja (powoływanie się na wpływy w związku): 6 mies.–8 lat;
//        art. 49 — nie podlega karze ten, kto dał korzyść (lub obiecał) i zawiadomił organ ścigania, zanim ten się dowiedział;
//        art. 49a — sąd orzeka zakaz działalności związanej ze sportem (przy ponownym skazaniu — dożywotnio).
//  [AF]  Afery z prasy (2025–26, bez nazwisk w grze): postępowania PZPN wobec zawodników szczebla centralnego za nielegalne
//        zakłady — m.in. 5 lat zakazu dla zawodnika II ligi; tysiące kuponów, także na mecze spoza piłki.

/** Zakres meczów w miesiącach → mecze ligowe (ok. 1 mecz na tydzień w sezonie, przerwa zimowa się nie liczy). */
export const meczeZaMiesiace = (mies: number, poziom: number) => Math.max(1, Math.round(mies * (poziom >= 5 ? 3.2 : 3.8)));

export const KARA = {
  /** Zawodnik obstawiał mecze (bez związku z własną drużyną): kara pieniężna od 1 000 zł, zakaz kilka miesięcy. */
  obstawianie: { kwotaMin: 1000, miesiace: [1, 6] as [number, number] },
  /** Obstawianie meczów własnej drużyny — sprawa bliska match-fixingowi: zakaz od 12 miesięcy. */
  obstawianieWlasnych: { kwotaMin: 5000, miesiace: [12, 36] as [number, number] },
  /** Zaniechanie zawiadomienia: kara pieniężna i dyskwalifikacja co najmniej 3 miesiące. */
  zaniechanie: { kwotaMin: 2000, miesiace: [3, 6] as [number, number] },
  /** Przyjęcie korzyści / ustawienie zdarzenia: ≥ 10 000 zł i ≥ 6 miesięcy (w grze — długi zakaz i kara dla klubu). */
  matchFixing: { kwotaMin: 10000, miesiace: [12, 48] as [number, number], klub: [5000, 50000] as [number, number] },
};

export const PODSTAWA = {
  zaklady: "Regulamin Dyscyplinarny PZPN — zakaz udziału w zakładach na mecze piłkarskie",
  zaniechanie: "Regulamin Dyscyplinarny PZPN — zaniechanie zawiadomienia o korupcji lub ustawianiu meczu",
  korupcja: "Regulamin Dyscyplinarny PZPN — korupcja i match-fixing",
};

/** Rodzaje „zamówień” (spot-fixing) — kompozycyjnie z kwotą i pośrednikiem. */
export const ZAMOWIENIA = [
  "żółta kartka w pierwszej połowie", "rzut karny dla rywali przed przerwą", "porażka do przerwy",
  "przegrana różnicą co najmniej dwóch bramek", "„powyżej 3,5 gola” w meczu", "pierwszy rzut rożny dla rywala",
  "czerwona kartka w drugiej połowie", "rzut wolny sprokurowany w pierwszych dziesięciu minutach",
];
export const POSREDNICY = [
  "znajomy z siłowni", "mężczyzna przedstawiający się jako „agent z zagranicy”", "były zawodnik z ligi okręgowej",
  "nieznany numer z zagranicznym kierunkowym", "kolega kolegi z pracy", "„kibic”, który od tygodnia kręcił się pod szatnią",
  "ktoś z konta bez zdjęcia na komunikatorze", "właściciel nowego baru, który „chce wspierać sport”",
];
export const KANAL = [
  "wiadomość głosowa w komunikatorze", "rozmowa na parkingu po treningu", "list w skrzynce z kopertą „na zaliczkę”",
  "telefon dzień po meczu", "rozmowa przy stoliku w barze po kolejce",
];
