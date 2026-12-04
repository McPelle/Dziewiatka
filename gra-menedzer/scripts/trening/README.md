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
# rozbudowany trening klubowy (periodyzacja, obciążenia, indywidualizacja, realia szczebli):
npx tsx scripts/trening/balans.ts --pokrycie               # każda umiejętność ma ćwiczenia (rodziny × wagi `um`)
npx tsx scripts/trening/balans.ts --poziom 1,4,8 --sezony 2 --kluby 3     # PRZED/PO: ΔOVR wg wieku, urazy/1000 h vs epidemiologia, ACWR, wellness
npx tsx scripts/trening/balans.ts --poziom 1 --szablon klasyczny --indyw --autoplan --wariant po
npx tsx scripts/trening/blizniak.ts                         # AUDYT: każda umiejętność z karty ↔ ćwiczenia/fokus/plan + test w grze
npx tsx scripts/trening/balans.ts --poziom 1,4 --wariant po --fokus-um wyk   # balans z fokusem drużyny na jedną umiejętność
npx tsx scripts/trening/przygotujZapis.ts --poziom 8 --szablon amatorski --kolejka 6 --wyjscie zapis_b.json  # zapis do zrzutów
bash scripts/trening/zrzuty.sh KATALOG zapis_e.json zapis_b.json   # build przez build.lock + Playwright 390×844 (zakładki Centrum treningowego)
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
| `stan.ts` | `s.planTreningu` (opcjonalne): szablon, jednostki dni, mezocykl 3:1, monitoring (sRPE, ACWR, wellness, sen, DOMS, mikrourazy), licznik tygodnia, historia, OVR co tydzień, plany indywidualne, mentorzy, raporty; `migrujTrening` (zapis.ts) |
| `metodyka.ts` | jednostki (odnowa, siła, wytrzymałość, szybkość, aktywacja, taktyka, pod rywala, SFG, technika, finalizacja, małe gry, mentalny, prewencja, wolne) i szablony (klasyczny, dwa mecze, tapering, rozwojowy, taktyczny, przerwa reprezentacyjna, amatorski, własny), MD±, auto-plan |
| `obciazenia.ts` | dzień obciążeń (mecz, trening, okres, RTP po urazie), ACWR sprzężony 7/28, ryzyko z ACWR/wellness (znormalizowane), monitoring wg szczebla (GPS tylko wyżej), jakość treningu (warunki, trenerzy) |
| `indywidualne.ts` | plany indywidualne (słaba noga, główki, wolne, bramkarskie, pozycja…), mentorzy, psycholog / trening mentalny |
| `przygotowanie.ts` | CZYSTY: przygotowanie pod rywala + SFG z tygodnia → mnożniki meczu (`przygotowanieMeczu`, `skutecznoscSfg` — hak dla silnika na żywo / 3D) |
| `realia.ts` | koszty obiektów (hala, orlik, światło), kary za spóźnienia (skarbonka w amatorach), testowani zawodnicy, otwarty trening dla kibiców |
| `tydzien.ts` | `dzienTreningu` (wołane z dzien.ts): zamknięcie dnia obciążeń, raport asystenta w poniedziałek |
| `szkoleniePzpn.ts` | etapy szkolenia PZPN (formy gry, licencje trenerów), certyfikaty szkółek |
| `katalogUm.ts` | CZYSTY: katalog ćwiczeń KAŻDEJ umiejętności z karty (też osobowość, słabsza noga, podatność na kontuzje), grupy jak na karcie, tempo zmian, `rozwinCel` |
| `blizniak.ts` | fokus drużyny na jedną umiejętność, „trenowane teraz”, migawki tygodniowe → strzałki zmian na karcie zawodnika |
| `naZywo.ts` | program głównej sesji dla treningu na żywo (nazwy, cele, minuty, animacje 3D, pogoda, noc) |

## Zasady

- **Rozwój**: suma tygodnia = dotychczasowy model (`sezon.rozwojTreningowy`); generator rozkłada go na dni/sesje mikrocyklu,
  na zawodników wg obecności (znormalizowane średnią frekwencją — średnio bez zmian) i w 35% na umiejętności ćwiczone danego dnia.
  Laboratorium porównuje przyrost OVR wg wieku przed/po.
- **Urazy**: szansa na sesję = `KALIBRACJA.urazy.treningAINaSesje` (jak w klubach AI) × obciążenie dnia, intensywność, nawierzchnia,
  stan boiska, mróz, fizjoterapeuta (`modKontuzja`), podatność, wiek, nawrót, zmęczenie. Typ i długość — `urazy.losujUraz`.
- **Determinizm**: plan, frekwencja, zdarzenia i rozliczenie dnia wynikają z ziarna (klub, sezon, data) i stanu gry.
- **Stare zapisy**: jedyne nowe pole stanu `pamiecTreningu` jest opcjonalne i tworzone przy pierwszym użyciu.
- **Rozbudowany trening** (`s.planTreningu`): bez stanu albo z szablonem „auto” plan dnia = dotychczasowy mikrocykl. Jakość treningu
  jest normalizowana do średniej drużyny (bez inflacji rozwoju); ryzyko z obciążeń dzielone przez `KAL_OBC.normRyzyka` (średnio ×1).
