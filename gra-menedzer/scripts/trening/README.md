# Generator treningów — próbki i laboratorium

Silnik codziennych zajęć Twojej drużyny: `src/engine/generatorTreningu/`. Ten katalog zawiera narzędzia do
czytania raportów (`probka.ts`) i laboratorium przed/po (`laboratorium.ts`).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/trening/probka.ts                          # tydzień treningów na szczeblach Ekstraklasa → B klasa (raporty dnia z gry)
npx tsx scripts/trening/probka.ts --poziom 1,8 --tygodnie 3
npx tsx scripts/trening/probka.ts --poziom 7 --kolejka 12  # późna jesień: orlik, mróz, ciemno o 18:30
npx tsx scripts/trening/probka.ts --okres --poziom 1,8     # okres przygotowawczy (opis zajęć, obozy)
npx tsx scripts/trening/probka.ts --stres 30               # 30 tygodni/szczebel: różnorodność nazw, frekwencja, przeniesienia, urazy
npx tsx scripts/trening/probka.ts --determinizm            # ten sam dzień z tego samego stanu dwa razy → identyczny raport i stan
npx tsx scripts/trening/laboratorium.ts                    # PRZED/PO: przyrost OVR wg wieku, urazy, frekwencja
npx tsx scripts/trening/laboratorium.ts --tygodnie 52 --kluby 4 --poziom 1,2,3,4,5,6,7,8
```

## Architektura (`src/engine/generatorTreningu/`)

| plik | rola |
|---|---|
| `typy.ts` | plan dnia, sesja, blok ćwiczenia, pogoda, stan boiska, miejsce, pamięć treningów |
| `los.ts` | deterministyczna losowość z ziarna (klub × data × cel × zawodnik); `zLosem` — rozliczenie dnia (rozwój, typ urazu) też z ziarna |
| `pogodaDnia.ts` | pogoda dnia z klimatu Polski (miesiąc, wybrzeże, góry, kotliny, biegun zimna) z kilkudniowymi „układami”; stan boiska z opadów 3 dni (grząskie, zalane, zaśnieżone, zmrożone, wysuszone); nazwane miejsca klubu (ośrodek, boczne boisko, orlik przy SP nr N, sala gimnastyczna, hala pneumatyczna, siłownia) |
| `cwiczenia.ts` | ~40 RODZIN ćwiczeń z parametrami (liczba zawodników, wymiary pola, ograniczenia, serie, warianty, formacja, rywal, wykonawcy SFG) → nieograniczona liczba konkretnych ćwiczeń; każda rodzina ma cel szkoleniowy i rozwijane umiejętności szczegółowe |
| `frekwencja.ts` | obecność: zawodowcy ~99%, niżej praca (zmiany, nadgodziny), studia i sesja, gospodarstwo (żniwa), małe dziecko, budowa domu, pogoda, morale, profesjonalizm; profil czytany z biografii (generatorKarier) |
| `plan.ts` | rytm tygodnia wg szczebla (Ekstraklasa: dwie sesje, siłownia, wideo, odnowa; III–IV liga: popołudnia/wieczory; B klasa: 2 treningi wieczorem), mikrocykl MD+2…MD-1, przeniesienia (zalane → sztuczne/orlik/sala, ciemno → orlik), skład bloków; okres przygotowawczy |
| `zdarzenia.ts` | wyróżnienia, słabszy dzień, konflikty (temperament, agresja, rywalizacja o miejsce, nastrój szatni i pamięć rozmów — tylko odczyt), anegdoty, GPS (zawodowcy) |
| `rozliczenie.ts` | rozwój (neutralny dla tempa wg wieku), urazy na sesję wg kalibracji, zmęczenie, raport dnia |
| `naZywo.ts` | program głównej sesji dla treningu na żywo (nazwy, cele, minuty, animacje 3D, pogoda, noc) |

## Zasady

- **Rozwój**: suma tygodnia = dotychczasowy model (`sezon.rozwojTreningowy`); generator rozkłada go na dni/sesje mikrocyklu,
  na zawodników wg obecności (znormalizowane średnią frekwencją — średnio bez zmian) i w 35% na umiejętności ćwiczone danego dnia.
  Laboratorium porównuje przyrost OVR wg wieku przed/po.
- **Urazy**: szansa na sesję = `KALIBRACJA.urazy.treningAINaSesje` (jak w klubach AI) × obciążenie dnia, intensywność, nawierzchnia,
  stan boiska, mróz, fizjoterapeuta (`modKontuzja`), podatność, wiek, nawrót, zmęczenie. Typ i długość — `urazy.losujUraz`.
- **Determinizm**: plan, frekwencja, zdarzenia i rozliczenie dnia wynikają z ziarna (klub, sezon, data) i stanu gry.
- **Stare zapisy**: jedyne nowe pole stanu `pamiecTreningu` jest opcjonalne i tworzone przy pierwszym użyciu.
