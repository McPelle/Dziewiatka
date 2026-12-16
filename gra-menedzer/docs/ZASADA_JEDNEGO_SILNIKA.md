# Zasada jednego silnika

**Kariera menedżera i kariera zawodnika to jedna gra z jednym silnikiem.** Każdy element zrobiony w jednym trybie działa
w drugim, jeśli dotyczy obu. Nowy kod powstaje we wspólnym module i jest wołany z obu trybów, nigdy jako kopia.
Zmiana we wspólnym module (np. w starzeniu) działa od razu w obu trybach.

Zasada obowiązuje na stałe (od łatki 2.0.0). Pełna inwentaryzacja elementów gry i ich stan w karierze zawodnika:
[`PARYTET_TRYBOW.md`](PARYTET_TRYBOW.md). Tester: `npx tsx scripts/parytet-trybow/tester.ts`.

## Wspólne moduły

| obszar | moduł | jak korzysta kariera zawodnika |
|---|---|---|
| świat, ligi, kluby, kadry | `engine/swiat.ts`, `engine/sezon.ts`, `engine/dzien.ts`, `data/sciezki` | `swiatDlaKreatora` = `nowaGra` tej samej ścieżki; `dalejDzienZawodnika` woła pełne `dalejDzien` |
| DNA i twarze | `engine/dna.ts` (`profilWygladu`, `zapewnijDna`, `zajeteDna`), `ui/three/twarzParametry.ts` | propozycje twarzy z wolnych DNA, ten sam strażnik unikalności |
| wygląd z edytora | `engine/wygladOsoby.ts` (nadpisania na DNA) | kreator zapisuje `Zawodnik.wyglad`; czytają go `profilWygladu`, `parametryTwarzy`, `genyStarzenia`, `generatorUbioru`, `generatorKorkow` — dla każdej postaci z wyglądem, w każdym trybie |
| starzenie | `engine/generatorStarzenia` (`genyStarzenia`, `starzenieTwarzy`, `starzenieCiala`, `stylWCzasie`, `historia.ts`) | wiek zawodnika → `parametryTwarzy` → `starzenieTwarzy`; geny z kreatora w formacie `GenyStarzenia` (`genyZWygladu`); brak własnej logiki starzenia w `karieraZawodnika/` |
| historia życia | `engine/historiaOsob.ts` + `generatorStarzenia/historia.ts` | stres trenera (seria porażek, zwolnienie — `sezon.ts`), ślady urazów (`urazy.nadajUraz`) — te same dla zawodnika gracza i AI |
| budowa ciała | `engine/budowa.ts`, `engine/budowaGra.ts` | wzrost/waga z kreatora, `czynnikiFizyczne` w meczu |
| stroje i naszywki | `ui/strojeDane.ts`, `ui/strojOsoby.ts`, `ui/stroj360`, `engine/generatorNaszywek` | portret i podgląd 3D w stroju klubu zawodnika |
| pogoda, ubiór, sprzęt | `engine/generatorPogody`, `engine/generatorUbioru`, `engine/generatorKorkow` | zwyczaje (rękaw, getry, marka korków) z edytora wyglądu |
| przepisy | `engine/przepisyPzpn`, `engine/asystentPrzepisow.ts`, `engine/akademia/umowy.ts` | (część w `karieraZawodnika/przepisy.ts` — do scalenia, patrz PARYTET) |
| mecz i 3D | `engine/mecz.ts`, `engine/silnikSymulacja`, `ui/three` | mecze zawodnika rozgrywa ten sam silnik meczu (`dalejDzien`) |
| kalendarz | `engine/kalendarz.ts`, `engine/dzien.ts` (`planTygodnia`) | kalendarz tygodnia zawodnika z `planTygodnia` |
| statystyki | `engine/statystykiLigowe` | oceny i forma (`opisFormy`); rejestr KZ — do scalenia |
| szatnia (2.0.1) | `engine/szatnia/` (`widokSzatni`, `decyzjaSkladu`, `rozpatrzProsbe`, `wyboryKapitana`, `daneGps`) i `ui/szatnia/PanelSzatni` | „Szatnia” i decyzja trenera (`trener.ts` deleguje do `decyzjaSkladu`) |
| kontrakty i transfery (2.0.2) | `engine/kontrakty/` (`walidujWarunki`, `ocenaWarunkow`, `zlozOferteZawodnikowi`, `dzienOfert`, `zlozSpor`, `rozliczenieSzkoleniowe`, `ocenaRozmowyKontraktowej`) — u menedżera: negocjacje (`transfery.ts`), izba w wydziale gier, wyjazd FIFA, prośby zawodników | zakładka „Kontrakt” (`ui/zawodnik/KontraktZawodnika.tsx`), świat za zawodnikiem (`karieraZawodnika/rynek.ts`); `GieldaPlotek` i `Prezentacja` jak u menedżera |
| kadra, media, kibice, sponsor (2.0.4) | `engine/rozglos/` (`rozglosDnia` w `dalejDzien`, `kadraDnia`, `poMeczuMedia`, `odpowiedzNaWywiad`, `sponsorDnia`, `transferKibice`, `rynkoskop`), `generatorReprezentacji/zwolnienia.ts`, `generatorRozmow/rozglos.ts` i `ui/rozglos/PanelRozglosu` — u menedżera: sekcja Kadra/Media/Sponsor w profilu zawodnika (decyduje AI zawodnika i agent; menedżer może zatrzymać zawodnika poza oknem FIFA) | zakładki „Kadra”, „Media”, „Sponsor” (decyduje gracz); wpisy rozgłosu w raporcie dnia (`odbierzNoweRozglosu`) |
| zapis | `ui/zapis.ts` (`przygotuj` — wspólne migracje, `zapewnijDna`, rejestry wyglądu/historii) | osobne klucze i sloty, wspólna ścieżka wczytania |

## Gdzie tryby się różnią (i dlaczego)

| różnica | menedżer | zawodnik | dlaczego |
|---|---|---|---|
| kto decyduje o składzie i taktyce | gracz | trener AI klubu (`asystentTaktyki`, `autoSklad`) | gracz jest zawodnikiem, nie trenerem |
| decyzje klubu (transfery, sponsorzy, budowy, sztab) | gracz | AI klubu, gracz tylko je widzi | j.w.; ekrany menedżera w KZ są tylko do odczytu |
| kariera osoby gracza | trener: zwolnienia, oferty pracy, licencje | zawodnik: umowa amatora/szkoleniowa, trening 1:1, decyzja trenera, koniec kariery z wyboru | inna rola osoby gracza w tym samym świecie |
| ekran dnia | Pulpit, PanelDnia | „Mój zawodnik”, Tydzień, raport meczu z notą | inny punkt widzenia na ten sam dzień |
| zapis | `menedzer-*` | `zawodnik-*` | dwie kariery obok siebie, bez nadpisywania |

## Jak dodawać nowe rzeczy

1. Najpierw szukaj istniejącego modułu (grep po nazwie zjawiska). Jeśli jest — wołaj go z drugiego trybu.
2. Jeśli trzeba coś zmienić dla jednego trybu — dodaj parametr albo rejestr we wspólnym module (jak `wygladOsoby` albo `historia.ts`),
   nie kopiuj funkcji do `karieraZawodnika/` ani `ui/zawodnik/`.
3. Dopisz wiersz do `PARYTET_TRYBOW.md` i, gdy element „działa” w obu trybach, kontrolę w `scripts/parytet-trybow/tester.ts`.
