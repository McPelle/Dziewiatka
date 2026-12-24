# Ekwiwalent za wyszkolenie i szkoła mistrzostwa sportowego (SMS) — przepis a gra

Tester: `npx tsx scripts/audyt-szkolenia/ekwiwalentSms.ts` (11 kontroli, ok. 6 s). Kod: `engine/sezon.ts`
(`ekwiwalentPZPN` — wzór, `ekwiwalentKlubu` — jedna ścieżka dla gracza i klubów AI), `engine/transfery.ts`
(`ekwiwalentZaWyszkolenie` — wolny zawodnik), `engine/akademia/zawodnik.ts` (`szkolaJuniora`, `zdalProbySms`,
`rodzinaJuniora`), `engine/akademia/rozwoj.ts` (składnik rozwoju SMS).

## Źródła (pobrane 24.12.2026)

| skrót | dokument | URL |
|---|---|---|
| V/88 | Uchwała Zarządu PZPN nr V/88 z 23.05.2018 w sprawie zasad ustalania ekwiwalentu za wyszkolenie zawodników, tekst jednolity ze zm. VI/86, VII/109 (2019) i IV/59 z 29.04.2021 | https://futsalekstraklasa.pl/uploads/uchwala-nr-v88-z-23-05-2018-ekwiwalent%20-za-wyszkolenie-zawodnikow-tj-29-04-2021.pdf |
| 2A | Załącznik nr 2A do Regulaminu rozgrywek K-PZPN 2026/2027 — zasady ryczałtowego ekwiwalentu (ta sama treść co V/88, z tabelą kwot) | https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-2A.pdf (też 2025/26: …/2025/07/ZALACZNIK-NR-2A.pdf) |
| RMEN | Rozporządzenie MEN z 27.03.2017 w sprawie oddziałów i szkół sportowych oraz oddziałów i szkół mistrzostwa sportowego, t.j. Dz.U. 2026 poz. 1534 (obwieszczenie z 12.11.2026, zmiana z 12.08.2025) | https://api.sejm.gov.pl/eli/acts/DU/2026/1534/text.pdf |
| PO137 | Prawo oświatowe, art. 137 (przyjęcia do SMS) — tekst z serwisu prawniczego (Dz.U. 2026 poz. 820) | https://arslege.pl/prawo-oswiatowe/k1581/a102713/ |

Nowszej uchwały PZPN o ekwiwalencie niż t.j. V/88 z 2021 r. nie znaleziono; regulamin K-PZPN na sezon 2026/27 powtarza
te same stawki i wyjątki, więc gra przyjmuje je jako obowiązujące w 2026/27.

## Ekwiwalent za wyszkolenie

| przepis | gra | zgodność | źródło |
|---|---|---|---|
| E = L × W × M, W: 12–14 l. 500 zł, 15–18 l. 2000 zł, 19–21 l. 3000 zł (netto) | `ekwiwalentPZPN` — te same stawki, suma po latach | ✓ | V/88 art. 1 ust. 1–3 |
| M: Ekstraklasa 6, I i II liga 3, III liga 1, IV liga i okręgówka 0,5, klasy A–C 0 | te same mnożniki wg poziomu i nazwy ligi (V liga = okręgówka) | ✓ | V/88 art. 1 ust. 4–5; 2A pkt 4 |
| klub V kat. pozyskujący z klubu IV kat. lub wyższej — 0,5; V → V — brak ekwiwalentu | M = 0,5 albo 0 wg ligi klubu odstępującego | ✓ | V/88 art. 1 ust. 5, art. 2 ust. 2a |
| III kat. (M = 1) obejmuje też kluby grające wyłącznie w rozgrywkach juniorów | w grze nie ma klubów tylko juniorskich jako nabywców | n/d | V/88 art. 1 ust. 4 |
| amortyzacja: rok 22. urodzin 75%, 23. — 50%, 24. i starsi — 0% | ta sama redukcja; kluby dodatkowo pomijają ekwiwalent od 24 lat | ✓ | V/88 art. 1 ust. 6, art. 2 ust. 1 |
| L — tylko okres szkolenia w klubie odstępującym; niepełny rok = dni / 365 | parametr `wiekOd` (ułamek = niepełny rok). Wywołania przyjmują 12 lat, bo gra nie prowadzi rejestru przynależności juniorów sprzed akademii (`kariera.od` liczy pobyt w seniorach) | ✓ wzór / MODEL dane | V/88 art. 1 ust. 1, art. 2 ust. 1 |
| ekwiwalent tylko OSTATNIEMU klubowi (wcześniejsze kluby szkolące nic nie dostają, poza karencją) | płaci się klubowi, w którym zawodnik jest zarejestrowany (wolny: ostatni klub z kariery) | ✓ | V/88 art. 2 ust. 3 |
| po upływie 12 miesięcy od wygaśnięcia kontraktu lub deklaracji — brak ekwiwalentu | **poprawione**: `ekwiwalentZaWyszkolenie` zwraca 0, gdy wolny zawodnik odszedł ≥ 2 sezony temu (gra liczy sezonami) | ✓ | V/88 art. 2 ust. 2d |
| karencja 18 miesięcy: przy kolejnym przejściu wyżej nowy klub dopłaca różnicę pierwotnemu klubowi | nie modelowana (komentarz w `generatorRynku/amatorzy.ts` poprawiony: wcześniej mylił karencję z 12 miesiącami) | ✗ MODEL | V/88 art. 1 ust. 7 |
| klub związany z klubem wyższej kategorii (akademia, umowa o współpracy) płaci wg mnożnika tego klubu | **poprawione**: `ekwiwalentKlubu` — zespół rezerw (`rezerwaDla`) płaci wg poziomu klubu głównego | ✓ | V/88 art. 2 ust. 4 |
| rozwiązanie kontraktu z winy klubu (prawomocne) — brak ekwiwalentu | gra nie ma takiego orzeczenia przy wolnych zawodnikach | n/d | V/88 art. 2 ust. 2b–c |
| wypożyczenie odpłatne: ekwiwalent za ten okres należy się klubowi wypożyczającemu; nieodpłatne — klubowi macierzystemu | nie rozdzielane (całość dla klubu rejestracji) | ✗ MODEL | V/88 art. 2 ust. 5–6 |
| spór o kwotę: Piłkarski Sąd Polubowny (V/88) / komisje PZPN i ZPN (2A), wniosek do 24 miesięcy | brak sporów — kwota z tabeli | n/d | V/88 art. 3; 2A pkt 10 |
| kwoty netto; zaokrąglenia brak | gra zaokrągla do 100 zł (250 → 300 zł) | ≈ | 2A pkt 4 |
| kto płaci: klub pozyskujący — każdy, gracz i AI | `ekwiwalentKlubu` w transferach gracza, ofertach AI za amatorów, licytacjach, podkupieniu z akademii, kontraktach kariery zawodnika | ✓ | V/88 art. 1 ust. 1 |

Przykład: 21 lat, przejście do Ekstraklasy, całe szkolenie od 12 lat w jednym klubie — (3 × 500 + 4 × 2000 + 3 × 3000) × 6 =
111 000 zł. Ten sam zawodnik szkolony w klubie B dopiero od 16 lat (przejście w wieku 20 lat): (3 × 2000 + 2 × 3000) × 6 =
72 000 zł, a klub A (12–15 lat) nie dostaje nic.

## Szkoła mistrzostwa sportowego (SMS)

| przepis | gra | zgodność | źródło |
|---|---|---|---|
| SMS to szkoła publiczna lub niepubliczna (podstawowa albo ponadpodstawowa); prowadzi ją organ prowadzący szkołę, nie PZPN ani klub | klub nie prowadzi SMS, tylko współpracuje (`polityka.sms`); szkoła nie jest w budżecie klubu | ✓ | RMEN § 3 |
| program szkolenia opracowuje polski związek sportowy (PZPN), zatwierdza minister sportu | brak osobnego programu: szkolenie juniora jest wspólne (`generatorTreningu/szkoleniePzpn.ts`) | MODEL | RMEN § 6 |
| SMS realizuje program we współpracy z klubem na podstawie umowy z organem prowadzącym | SMS tylko przy włączonej współpracy (`polityka.sms`) i w klubach do III ligi (szczebel 1–4 — MODEL: szkoły w ośrodkach z zapleczem) | ✓ / MODEL próg | RMEN § 7 ust. 1 i 4 |
| co najmniej 16 godzin zajęć sportowych tygodniowo; plan lekcji pod treningi | składnik rozwoju +0,04 („plan lekcji pod treningi”); godzin nie liczy | MODEL | RMEN § 9 ust. 1 pkt 2, § 13 |
| nabór: orzeczenie lekarskie, zgoda rodziców, pozytywne próby sprawności fizycznej wg PZPN; przy nadmiarze chętnych decydują wyniki prób | **poprawione**: `zdalProbySms` — ranking prób (przyspieszenie, szybkość, zwinność, wytrzymałość, równowaga) wśród juniorów klubu; miejsca dla 70% (MODEL `MIEJSCA_SMS`); wcześniej przydział losowy | ✓ zasada / MODEL próg | PO137 ust. 1–2 |
| uczniowie spoza miejsca zamieszkania: internat lub bursa i całodzienne wyżywienie zapewnia szkoła | **poprawione**: uczeń SMS ≥ 35 km od domu mieszka w internacie także bez polityki internatu klubu; koszt nie obciąża klubu | ✓ | RMEN § 15 |
| uczeń, który nie może kontynuować szkolenia (opinia trenera/lekarza), przechodzi do oddziału ogólnego | spadek w rankingu prób = wyjście z SMS w kolejnym sezonie (ocena co miesiąc) | ≈ | RMEN § 12 |
| matura w liceum SMS (4 lata) | matura w 4. klasie (19 l.), oceny +0,15 za plan pod treningi (MODEL) | ✓ / MODEL | Prawo oświatowe (typy szkół) |
| wpływ SMS na licencję lub certyfikację akademii | gra: brak wpływu | luka | podręczniki licencyjne i regulamin certyfikacji na pzpn.pl (403) |

## Luki

- **Uchwała PZPN III/42 z 31.03.2025** (zmiana VIII/124, od 1.07.2025): link w MZPN Kraków
  (`mzpnkrakow.pl/wp-content/uploads/2025/04/Uchwala-nr-III_42_31_03_25.pdf`) zwraca 404. Nie wiadomo, czy zmienia
  przepisy o ekwiwalencie. Regulamin K-PZPN 2026/27 podaje wciąż stawki z V/88.
- **pzpn.pl**: 403 dla automatycznego pobierania (sprawdzone 24.12.2026 na pliku uchwały PRO Wychowanka 2025/26).
  Nie odczytano wymogów licencyjnych dotyczących współpracy klubu z SMS ani warunków prób sprawności PZPN do SMS.
- **Program szkolenia PZPN dla SMS** (§ 6 RMEN): nie odczytano, w tym od której klasy szkoły podstawowej zaczyna się
  szkolenie piłkarskie. Gra pozwala na SMS od 12 lat (szkoła podstawowa).
