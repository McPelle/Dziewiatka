# Źródła danych generatora reprezentacji (stan: 3.12.2026)

Klucze w `dane.ts` (`zrodlo`) i w komentarzach wskazują na poniższe pozycje.

## Struktura kadr, sztaby, ścieżka szkolenia
- **pzpn-u21 … pzpn-u15** — oficjalne strony PZPN, „Sztab szkoleniowy” kadr młodzieżowych: `https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-XX/sztab-szkoleniowy` (XX = 21, 20, 19, 17, 16, 15).
- **wiki-a** — sztab kadry A: pl/en.wikipedia „Reprezentacja Polski w piłce nożnej” / „Poland national football team” (lipiec 2026) oraz `https://www.pzpn.pl/reprezentacje/reprezentacja-a/kadra`. Jan Urban pozostaje selekcjonerem (komunikat PZPN, listopad 2026).
- **pzpn-u18** — https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-18/sztab-szkoleniowy (pobrane 3.12.2026: Surma, Kaim, Popielarz, Sikorski, Grzyb, Kozioł, Kuligowski, Czapla, Gołas).
- **etoto-sztaby** — U-18: Łukasz Surma (artykuł z 26.06.2026 o sztabach kadr młodzieżowych).
- Puchar Deyny (U-15), Puchar Górskiego (U-14), Unifikacja, Akademia Młodych Orłów: regulaminy i opisy programów na pzpn.pl i stronach WZPN.
- Roczniki: rocznik U-X w sezonie Y/Y+1 = Y+1−X (praktyka UEFA/PZPN). U-21: urodzeni od 1.01. roku (start eliminacji − 21).

## Kadra A
- MŚ 2026, baraże: Polska–Albania 2:1 (26.03.2026), Szwecja–Polska 3:2 (31.03.2026, Solna). Źródło: en.wikipedia „2026 FIFA World Cup qualification (UEFA)”, prasa sportowa (relacje z 26 i 31.03.2026).
- Liga Narodów 2026/27, Dywizja B, grupa 4: en.wikipedia „2026–27 UEFA Nations League B”. Wszystkie wyniki i strzelcy 25.09–17.11.2026; tabela końcowa: Szwecja 14, Bośnia i Hercegowina 11, Polska 5, Rumunia 3.
- Eliminacje EURO 2028:
  - en.wikipedia „UEFA Euro 2028 qualifying” — koszyki, losowanie 6.12.2026 w Belfaście, format 12 grup (6×4, 6×5), awans 12 zwycięzców i 8 najlepszych drugich drużyn, baraże w marcu 2028, terminy kolejek;
  - zasady dla gospodarzy: Anglia, Szkocja, Walia i Irlandia.
- Ranking FIFA: 38. miejsce, 1506,49 pkt (18.11.2026) — inside.fifa.com, ranking mężczyzn. Punkty pozostałych drużyn w `kraje.ts` pochodzą z tej samej publikacji.
- Formuła rankingu SUM (wagi meczów, karne 0,75/0,5, brak ujemnych punktów w fazie pucharowej turnieju): dokument FIFA „Revision of the FIFA/Coca-Cola World Ranking” (2018).
- Program świadczeń dla klubów (MŚ 2026: min. 5000 USD za dzień zawodnika, łącznie 355 mln USD): inside.fifa.com, „Club Benefits Programme”.

## Kadry młodzieżowe
- **U-21**
  - en.wikipedia „2027 UEFA European Under-21 Championship qualification”: grupa E, wyniki Polski 30.09.2026 (3:0 ze Szwecją, Katowice) i 5.10.2026 (2:6 z Włochami, Pescara); awans jako najlepsza drużyna z drugich miejsc.
  - en.wikipedia „2027 UEFA European Under-21 Championship”: Serbia i Albania, 16.06–3.07.2027; losowanie 26.11.2026, grupa A (Serbia, Polska, Anglia, Francja) z terminami.
  - Sparingi 13 i 17.11.2026: 2:0 z Norwegią, 1:0 z Serbią (Pinatar Arena).
- **U-20** — Elite League 2026/27, en.wikipedia „Poland national under-20 football team” i komunikaty PZPN: wyniki z Portugalią 3:1, Czechami 2:0, Niemcami 1:2 (Bzdyl) i Rumunią 1:0. Mecze wiosenne z Anglią (26.03.2027) i Włochami (30.03.2027). Wyniki meczów bez udziału Polski nie są znane, więc gra je symuluje.
- **U-19** — en.wikipedia „2027 UEFA European Under-19 Championship qualification”: runda 2, liga B, grupa B7 (Przeworsk, Leżajsk). Wyniki: 5:0 z Andorą (11.11.2026), 2:1 z Luksemburgiem (17.11.2026) → runda 3 (liga A) wiosną 2027. Turniej finałowy w Czechach.
- **U-17**
  - Turniej Syrenki 2026 (Grodzisk Mazowiecki, Ząbki): 4:1 z Czechami, 2:1 z Irlandią, 3:1 z Gruzją.
  - en.wikipedia „2027 UEFA European Under-17 Championship qualification”, runda 1, grupa 9 (St George's Park): Ukraina–Polska 3:2, Polska–Anglia 0:2, Polska–Czarnogóra 6:3; Polska awansuje do rundy 2 (liga A).
  - **Wyniki meczów bez udziału Polski (Anglia–Czarnogóra, Ukraina–Czarnogóra, Anglia–Ukraina) nie są znane** — w grze dobrano je tak, by kolejność końcowa była zgodna z rzeczywistością. Oznaczone jako orientacyjne, nie „rzeczywiste”.
  - Turniej finałowy ME U-17 2027 na Łotwie; MŚ U-17 w Katarze (coroczne 2025–2029, 48 drużyn) — en.wikipedia „2026 FIFA U-17 World Cup”.
- **U-18, U-16, U-15** — w grze terminy i rywale dwumeczów są orientacyjne, bo PZPN ogłasza je na bieżąco. W UI oznaczone jako „termin orientacyjny”.

## Przepisy
- Zał. 1 RSTP FIFA (Regulations on the Status and Transfer of Players), art. 1: obowiązek zwalniania zawodników w oknach międzynarodowych i na turnieje finałowe.
- P106 (rozmowa z selekcjonerem, `rozglos/selekcjoner.ts`): zał. 1 RSTP — art. 1 ust. 3 (poza kalendarzem zwolnienie nieobowiązkowe), art. 1 (powrót do klubu 24 h, 48 h przy innej konfederacji), art. 2 (bez rekompensaty, ubezpieczenie po stronie federacji), art. 3 (powołanie zawodnika grającego za granicą na piśmie co najmniej 15 dni przed oknem), art. 4 (badanie przez lekarza federacji przy urazie), art. 5 (zakaz gry w klubie przez czas zwolnienia + 5 dni po niestawieniu się); FIFA Regulations Governing the Application of the Statutes, art. 5–9 (kwalifikacja do reprezentacji) — inside.fifa.com (Legal documents).
- Weryfikacja P106 (29.12.2026): układ zał. 1 RSTP (art. 1 zasady zwalniania, art. 2 finanse i ubezpieczenie, art. 3 powołanie, art. 4 kontuzja, art. 5 ograniczenia gry) zgodny z wydaniem czerwiec 2024 i z FIFA Commentary on the RSTP (2023) — https://uaf.ua/files/FIFA-Statusand-Transfer-of-Players-JUNE-%202024.pdf, https://uaf.ua/files/FIFA-Commentary-on-the-FIFA-Regulations-for-the-Status-and-Transfer-of-Players-2023-edition.pdf. UWAGA: FIFA ogłosiła nowe RSTP obowiązujące od 1.01.2027 (https://inside.fifa.com/news/comprehensive-explanatory-notes-2027-amendments-rstp) — w środku sezonu gry 2026/27; numeracja i treść zał. 1 do ponownego sprawdzenia po publikacji pełnego tekstu.
- Kartki: UEFA, regulamin eliminacji / Ligi Narodów, art. 54 (zawieszenie po 3. żółtej i każdej kolejnej nieparzystej; wygasanie po fazie grupowej) — documents.uefa.com.
- Kryteria przy równej liczbie punktów (UEFA): mecze bezpośrednie (punkty, bilans, bramki) → bilans ogólny → bramki → zwycięstwa.
- Okna FIFA 2026–2030: kalendarz międzynarodowy FIFA (wrzesień/październik 16 dni, listopad 9 dni, marzec 9 dni) — `engine/kalendarz.ts`; czerwiec — okno po sezonie.

## Uwaga o nazwach
Nazwy stadionów z nazwą sponsora zastąpiono nazwami neutralnymi (np. „Nationalarenan, Solna”, „Stadion Wrocław”, „Stadion Miejski, Katowice”) — zasada gry: bez prawdziwych marek.
