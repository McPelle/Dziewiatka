# Poziomy trudności (#1159)

Łatwy · Średni · Trudny · Bardzo trudny · Legendarny. Trudność zmienia **środowisko pracy trenera**, nie wynik meczu:
silnik meczu jest uczciwy (dawny `bonusTrudnosci` ±3 do siły drużyny gracza — wyłączony, zwraca 0). Przepisy PZPN/ZPN/UEFA
działają tak samo na każdym poziomie.

Historia: system wszedł w commicie e7fa197 (4 poziomy, wybór schowany w panelu „Osiągnięcia”, pola `budzet`/`cierpliwosc`
nigdy niepodpięte). Dawny klucz `normalny` = `sredni` (migracja w `src/ui/zapis.ts`, krok „poziom trudności”).

| plik | co |
|---|---|
| `poziomy.ts` | poziomy, `PARAMETRY`, `OPISY`, `tabelaRoznic()`, `poziomTrudnosci(s)`, `parametryTrudnosci(s)` (bez importów silnika) |
| `stan.ts` | `s.trudnoscKariery`: start, najłatwiejszy poziom, historia obniżeń, jeden zapis, pamięć; `ustawPoziomStart`, `obnizPoziom` (tylko w dół), `migrujTrudnosc`, `calaKarieraNa` |
| `haki.ts` | jednolinijkowe haki w modułach silnika (lista niżej) |
| `taktykaRywala.ts` | trener AI wybiera ze swojego repertuaru ustawienie pod formację gracza (`starcieKsztaltow`), deterministycznie | — **po 15.12** (wymaga karuzeli trenerskiej; nie ma w 1.2)
| `dzien.ts` | `trudnoscDzien(s)`: skalowanie zmian zaufania zarządu, cel sezonu wg poziomu, licencja, smaczki po kolejce, asystent |
| `smaczki.ts` | generator: presja mediów, pamięć kibiców (rewanż), ultimatum, sponsor wstrzymuje premię, mecenas z gminy, wyrozumiałość |

Haki: `dzien.ts` (trudnoscDzien), `sezon.ts` (formacjaAI, oczekiwania zarządu, progi zwolnienia, regeneracja, przeciążenie,
oferty AI za zawodników gracza), `transfery.ts` (cena klubu AI, konkurencja, kontroferta, rundy, cierpliwość i żądania
zawodnika), `ksiegaFinansow/ksiega.ts` (`wplac`: sponsorzy i dotacje klubu gracza), `zaufanieKibicow/model.ts`
(`zmienZaufanie`), `urazy.ts` (długość, ciężkie urazy), `skauting.ts` (`sporzadzRaport`: widełki), `ofertyPracy.ts`,
`silnikSymulacja/trenerMeczu.ts` (bystrość), `hotseat` (PROFIL_KLUCZE + poziom gościa), `osiagniecia.ts` (osiągnięcia za
poziomy bez obniżania). UI: `src/ui/trudnosc/WyborTrudnosci.tsx` (NowaGra, Więcej, gra wieloosobowa), `src/ui/trudnosc/jedenZapis.ts`
(Legendarny: tryb „jeden zapis” — `zapis.ts` odrzuca wczytanie wcześniejszego stanu tej kariery).

Testy: `scripts/poziomy-trudnosci/` (tester karier botem, zrzuty) — README tam.
