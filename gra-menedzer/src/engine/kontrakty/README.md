# engine/kontrakty — kontrakty i transfery zawodnika (łatka 2.0.2)

Wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Nie zna trybu gry: kariera zawodnika podpina się hakiem
(`haki.ts: ustawHakZmianyKlubu`, rejestruje go `karieraZawodnika/rynek.ts`), kariera menedżera woła te same funkcje
z `transfery.ts`, `wydzialGier.ts`, `rynekTransferowy/sezonowe.ts` i `szatnia/prosby.ts`.

| plik | co robi |
|---|---|
| `przepisy.ts` | rodzaje umów (amator / kontraktowy / zawodowy), `walidujWarunki` (od 16 lat, maks. 5 lat, niepełnoletni 3, amator bez pensji i odstępnego, udział w transferze 0–20%), okna (`oknoKlubu`, `moznaZarejestrowac`), ekwiwalent (`ekwiwalentDla` → `sezon.ts: ekwiwalentPZPN`), rozliczenie FIFA (`rozliczenieSzkoleniowe`: rekompensata + 5% solidarności), art. 19, młodzieżowiec; `ZASADY_KONTRAKTOW` (UI, bez źródeł) i `PRZEPISY_KONTRAKTOW` (źródła i stan weryfikacji — tylko kod) |
| `warunki.ts` | `ocenaWarunkow` (ta sama ocena co w negocjacjach menedżera), `warunkiKlubu` (start i ukryty limit klubu), `ocenaZadanKlubu` |
| `agent.ts` | agent z licencją FIFA albo bez, prowizja, skuteczność; umowa o reprezentację najwyżej 2 lata (`podpiszMandat`, `wygasanieMandatow`) |
| `oferty.ts` | oferty dla zawodnika: rynek (`chetniNaZawodnika`, `s.oferty`), wypożyczenia (`klubyDoWypozyczenia`), testy, nowa umowa w obecnym klubie, wolny zawodnik; etapy: negocjacje (3 rundy) → zgoda klubu (`kwotaAI`, `zgodaNaZmiane` + ekwiwalent, odstępne) → badania → rejestracja w oknie (`czekaNaOkno`); przejście `wykonajTransferAI` / `wypozyczDoKlubu`; plotki (`generatorRynku/plotki`), prezentacja; `brakOfert` (2.0.5) — czy rynek jeszcze chce weterana, bez zmiany stanu (czynnik końca kariery, `koniecKariery/rynek.ts`) |
| `portfel.ts` | pensja za kolejkę, premie za gole i mecze, premia za podpis, zaległości (klub w kłopotach — próg jak w `wydzialGier.ts`) |
| `spory.ts` | wniosek do izby (zaległości, premie, rozwiązanie z winy klubu po 8 kolejkach zaległości), decyzja w 14–28 dni; u menedżera: wnioski zawodników klubu i zakaz transferów po przegranej |
| `rozmowy.ts` | prośba o zgodę na transfer / nowy kontrakt — przez rozmowę z trenerem i zarządem (`szatnia/prosby.ts`) |
| (teksty) | wszystkie wiadomości i dzienniki rozmów składa `generatorRozmow/kontrakty.ts` (`rozmowaKontraktowa`, przez rejestr rozmów) |
| `zapisy.ts` | (2.1.9) zapisy umowy wspólne dla obu trybów — patrz „Zapisy umowy” niżej |
| `stan.ts` | `s.kontrakty` (leniwie), los deterministyczny z (sezon, dzień, kontekst), wiadomości dla zawodnika |

Przepisy i stan weryfikacji: `PRZEPISY_KONTRAKTOW` w `przepisy.ts`. Niezweryfikowane (reguły gry): kontrakt od 16 lat
(przepisy PZPN o statusie dopuszczają kontrakt małoletniego od 15 lat), aktualne stawki ekwiwalentu (podstawa: uchwała
PZPN V/88 z 23.05.2018, tekst jednolity — istnienie potwierdzone, stawki nie), limity udziału zawodnika w transferze,
terminy decyzji izby. Umowa z agentem najwyżej 2 lata — przepisy FIFA o agentach (FFAR) potwierdzone.

Nie w 2.0.2: transfer zagraniczny zawodnika kariery (jest plotka, ocena art. 19 i rozliczenie FIFA przy wyjazdach AI).

## Zapisy umowy (łatka 2.1.9) — `zapisy.ts`

Pola opcjonalne `WarunkiKontraktu` (negocjacje menedżera w `transfery.ts` i oferty dla zawodnika w `oferty.ts`), po podpisie
w `Zawodnik.zapisy` (z klubem, z którym je podpisano; zmiana klubu = zapisy nie wiążą). Jedna ocena (`ocenaZapisow`, część
`ocenaWarunkow`), jedno zapisanie (`ustawZapisy`), jedno rozliczenie (`rozliczZapisySezonu` w `sezon.ts: nowySezon`,
`kosztZapisowKolejki` w tygodniu klubu), jeden komponent UI (`ui/umowa/ZapisyUmowy`: edytor w negocjacjach i karta umowy).

| zapis | działanie w silniku |
|---|---|
| hala i plaża (`dozwolone` / `zaZgoda` / `zakaz`) | `futsalPlaza/zgoda.ts: klauzula()` czyta zapis z umowy; zgoda menedżera / odmowa zmienia morale i relację wg tego, jak bardzo zawodnikowi zależy (`prefHalaPlaza`: DNA, historia w futsalu/plaży, wiek); przy zakazie prośba o aneks (raz na sezon; menedżer albo AI klubu); menedżer może zaproponować aneks (zaostrzenie wymaga zgody zawodnika) |
| premia za awans / za utrzymanie | po sezonie z kasy klubu (portfel zawodnika w karierze zawodnika); umowy z zapisami nie dostają ogólnej premii za awans z `realia5` (#126) |
| premia za występy | próg meczów w sezonie (połowa kolejek ligi) |
| premia lojalnościowa | za każdy pełny sezon w klubie, gdy zawodnik nie prosił o odejście |
| obniżka pensji po spadku | pensja (i stawka „za mecz”) niższa o zapisany procent |
| odejście po spadku | w letnim oknie po spadku zawodnik odchodzi bez odstępnego (gracz: przycisk w karcie umowy; AI: gdy wyraźnie lepszy od ligi) |
| mieszkanie, samochód, praca u sponsora | od II ligi w dół; wartość dla zawodnika w ocenie oferty, koszt klubu co kolejkę |
| umowa szkoleniowa | zawodnicy poniżej 19 lat: szkoła, internat — wartość i koszt jak wyżej |

**Model (nie dane):** kwoty zapisów to wielokrotności pensji z umowy za kolejkę — awans 3 (jak #126), utrzymanie 2, występy 2,
lojalność 1; obniżka po spadku 30% (Ekstraklasa, I liga), 25% (II–III liga), 20% (niżej); świadczenia jako ułamek pensji
(mieszkanie 0,15, samochód 0,06, praca 0,12 dla zawodnika / 0,02 dla klubu — płaci sponsor; szkoła 0,06 / 0,05), przy braku
pensji — średnia pensja kadry klubu. Zapis o hali i plaży na start oferty klubu — ten sam rozkład wg szczebla co dawny
zapis z haszu (wyżej częściej zakaz); ustępstwo o jeden stopień (Ekstraklasa i I liga: nie dla kluczowych). Umowy sprzed
2.1.9 (brak `Zawodnik.zapisy`) zachowują dotychczasowy zapis z haszu. Luki: AI–AI transfery nie negocjują zapisów;
świadczenia klubów AI (poza klubem gracza) nie obciążają ich kasy.
