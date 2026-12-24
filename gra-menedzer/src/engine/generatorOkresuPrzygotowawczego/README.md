# Generator okresu przygotowawczego (lato i zima)

Rozbudowa `engine/okres.ts` (urlop, przygotowania, obozy, sparingi) o realia polskiej piłki od Ekstraklasy do klasy C.
Deterministyczny z ziarna kariery (`los.ts`: ziarno + sezon + okres + klub + dzień), oparty na żywym stanie gry,
działa dla każdego województwa (także dodanych później — korzysta z `kalendarzSzczebla`, `zpnSciezki`, `lokalizacja`).
Stan w `s.okres.gen` (tworzony leniwie przez `genOkresu` — stare zapisy i okresy w toku działają bez migracji),
archiwum przebytych okresów w `s.okresyArchiwum` (sparingi **poza** oficjalnymi statystykami).

## Pliki

| plik | co robi |
|---|---|
| `szczeble.ts` | profile szczebli: treningi w tygodniu (zawodowcy 1–2 dziennie, amatorzy 2–4 wieczorami), szansa obozu zagranicznego/krajowego latem i zimą, długość obozu, liczba sparingów, zakres testów, widownia, transmisje; plan obciążeń (lekkie / zrównoważone / wysokie) |
| `terminy.ts` | ramy okresu klubu (urlop, przygotowania, 1. kolejka; zimą od dnia po ostatniej kolejce jesieni — jak `dzien.ts`), terminy: okna transferowe (`generatorRynku/okna.ts`), mecze UEFA klubu (`s.uefa`), Superpuchar, runda wstępna STS PP, 1. runda PP ZPN (`generatorPucharow/terminy.ts`); dni zablokowane dla sparingów (mecz ±1) |
| `osrodki.ts` | miejsca obozów: COS OPO (Wałcz, Spała, Zakopane, Szklarska Poręba, Cetniewo), bazy z Euro 2012, kurorty górskie/nadmorskie, „zgrupowanie weekendowe”; zagranica zimą (Belek, Antalya, Side, Alanya, Marbella, La Manga, Benidorm, Limassol, Ajia Napa, Algarve) i latem (Tyrol, Styria, Karyntia, Bled, Kranjska Gora, Tatry słowackie, Morawy) — koszty osobodnia, przelot/autokar, klimat, wysokość, kraje rywali w regionie |
| `rywaleZagraniczni.ts` | prawdziwe kluby zagraniczne (ok. 330) z odpowiednikiem szczebla — bez Rosji i Białorusi; pogranicze dla niższych lig (Czechy, Słowacja, Niemcy, Litwa, Ukraina) |
| `oboz.ts` | oferty obozów wg szczebla, kasy, pory roku i UEFA (kompozycja: miejsce × długość × standard × termin); od IV ligi w dół część kosztów dopłacają zawodnicy; zawsze opcja „bez obozu” |
| `sparingi.ts` | pula rywali (kluby z gry ±2 szczeble i blisko, rezerwy, juniorzy CLJ U-19, zagraniczni na obozie/przy granicy), format (2×45, 3×30, 4×30, zimą 2×40, dwa składy), zmiany wg porozumienia drużyn, widownia i transmisja w klubowych mediach, odwołania przez pogodę (`generatorPogody`: śnieżyca, pokrywa śnieżna, mróz, marznący deszcz, zamarznięta murawa), upał |
| `fazy.ts` | fazy: badania i testy → blok ogólnorozwojowy → ukierunkowany → taktyczny → mikrocykl startowy; rytm tygodnia wg szczebla; treść dnia (hala/sztuczna murawa zimą, upał latem); obciążenie dnia |
| `ai.ts` | kluby AI w tle: obóz (szansa wg szczebla i kasy), sparingi w PARACH (symetryczne), sparingi z zagranicznymi na obozach, bez kolizji z UEFA, PP ZPN i 1. kolejką; `zajetyAI` (rywal zajęty dla propozycji gracza), `efektPrzygotowanAI` (dzień po dniu planu AI: urazy treningowe, przygotowanie, kondycja z sufitu, zgranie, forma na start rundy) |
| `przygotowanie.ts` | sesja 5 (L1–L3): przygotowanie zawodnika P (udział w pracy okresu + praca na obozie), sufit kondycji z P (88 bez przygotowań / 95 pełny okres bez obozu / 100 z obozem) w okresie i w pierwszych kolejkach rundy, ochrona przed urazami mięśniowymi w meczu, wspólna szansa urazu treningowego (gracz i AI) — opis: `../obozy.README.md` |
| `gra.ts` | klub gracza: start okresu (terminy, oferty, kadrowicze z min. 21 dniami wolnego po turnieju, powroty z wypożyczeń, juniorzy na zajęciach pierwszego zespołu, rehabilitacja), urlop (skrócenie przy eliminacjach UEFA), testy (Yo-Yo IR1, beep, VO₂max wg Bangsbo, tkanka tłuszczowa, 30 m, CMJ, orzeczenia, EKG do konsultacji), dzień przygotowań (plan, obóz i skład na obóz, pogoda, zmęczenie i urazy przeciążeniowe, dzień medialny ze zdjęciem drużyny, prezentacja z karnetami, wieści o rywalach), decyzje gracza, podsumowanie i archiwum |
| `zrodla.ts` | źródła (tylko komentarze/raporty — nigdy w UI) |

## Integracja

* `engine/okres.ts`: `wybierzOboz` (oferty `gen:*`), `rywaleSparingowi` (propozycje generatora), `zaplanujSparing`
  (kolizje, rywal zajęty, format, miejsce, widownia), `akceptujPropozycjeSparingu`, `odwolajSparing`, `rozegrajSparing`
  (siła z poziomu rywala, rotacja/dwa składy, odwołanie przez pogodę), `dzienOkresu` (urlop/przygotowania przez generator,
  wolne dni amatorów, skład na obóz, nieobecni kadrowicze), koniec okresu → `zakonczOkresGen`.
* UI: `src/ui/SekcjeOkresu.tsx` w `PanelOkresu.tsx` (terminy, plan obciążeń, obozy i skład, sparingi i propozycje, kadra,
  testy, media, najbliższe dni, rywale z ligi, dziennik).
* Typ `StanGry.okresyArchiwum` (types.ts).

## Tester

```bash
npx tsx scripts/okres-przygotowawczy/tester.ts                     # 5 województw × 3 sezony, lato+zima, kariery 1,2,4,6,8
npx tsx scripts/okres-przygotowawczy/tester.ts --sciezki 12 --sezony 4 --gracz 1,3,5,7,9 --dziennik
bash scripts/okres-przygotowawczy/zrzuty.sh [katalog]               # build przez kolejkę build.lock + zrzuty Playwright
```

## P65 (2.1.20) — historia testów i porównanie z poprzednim okresem (`historiaTestow.ts`)

KROK 0 — źródła: wyniki testów liczy istniejący model (`gra.ts: testyStartowe` — źródła wyżej, m.in. Bangsbo dla VO2max
z Yo-Yo IR1); nowych liczb brak. `zapiszTestyZawodnika` dopisuje wynik do `Zawodnik.testyHist` (max 8, idzie za zawodnikiem
przy transferze; stare zapisy bez pola), `porownanieTestow` — ostatni vs poprzedni (sprint i tkanka tłuszczowa: mniej =
lepiej). UI: `ui/zawodnik/TestyPrzygotowan.tsx` w profilu zawodnika (menedżer) i profilu kariery zawodnika. Parytet 122.

## P103 (2.1.20) — turniej halowy w przerwie zimowej niższych lig (`turniejHalowy.ts`)

KROK 0 — źródła: obozy zimowe za granicą i ich koszty — `osrodki.ts`/`oboz.ts` (źródła w `zrodla.ts`). Turnieje halowe w styczniu
organizują lokalnie gminy i ośrodki sportu; format i regulamin należą do organizatora, więc gra ich nie określa (tylko „każdy
z każdym” i tabela 3/1/0 do podsumowania). Siła i wyniki — istniejący model sparingów (`wynikSparingu`), rywale — `pulaRywali`.
Bez wpływu na kondycję/formę i bez wpisowego (brak źródła na wielkość). Kariera zawodnika: ten sam turniej, skład ustala trener.
Parytet 134.
