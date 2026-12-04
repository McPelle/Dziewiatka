# Studio życia klubu (`src/engine/generatorZyciaKlubu/`)

Generator codziennego życia klubu — od Ekstraklasy po klasę B. Każdy klub ma **swoich ludzi** (zarząd, sztab, obsługa,
działacze, wolontariusze), **swoje sprawy dnia**, **swój kalendarz** (walne, wybory, jubileusz, remont, kontrola licencyjna,
dotacje) i — w klubie gracza — **decyzje z pamięcią**. Wszystko powstaje deterministycznie z DNA / trwałych kluczy,
więc ten sam klub w tym samym dniu wygląda zawsze tak samo, a każdy klub żyje inaczej.

## Pliki

| plik | co robi |
|---|---|
| `typy.ts` | typy: `OsobaKlubu`, `CharakterZycia`, `RelacjaOsob`, `SprawaDnia`, `WydarzenieKlubu`, `DecyzjaZycia`, `StanZyciaKlubu` |
| `ludzie.ts` | ludzie klubu wg szczebla (`elita`, `centralny`, `trzecia`, `regionalny`, `gminny`) z DNA i charakterem |
| `relacje.ts` | relacje i konflikty między ludźmi (z charakterów + wydarzeń), sympatia do trenera, atmosfera |
| `kontekst.ts` | kontekst dnia (pogoda, mecz, kasa, gmina, murawa…) i skala kwot dla szczebla |
| `sprawy.ts` | ~30 składanych szablonów spraw dnia (koszenie, pranie strojów, zbiórki, praca zawodników na zmiany, dojazdy, dotacje, media, akademia, licencje…) |
| `kalendarz.ts` | kalendarz sezonu: walne / wybory (kadencja 4 lata), zgromadzenie wspólników, jubileusz z prawdziwego roku założenia, kontrola licencyjna, audyt, dotacje, remont, czyn społeczny, zakończenie sezonu |
| `decyzje.ts` | 15 szablonów decyzji (konflikt, sprzęt, trening a praca, festyn, zbiórka, media, akademia, syn sponsora, walne, wybory, jubileusz, remont, kontrola, dotacja, kryzys) |
| `studio.ts` | hak dzienny `zycieKlubuDnia`, wiadomości z limitem tygodniowym, decyzje, pamięć, migracja, migawka dowolnego klubu |

## Skąd biorą się ludzie (spójność z resztą gry)

- **prezes, kierownik drużyny, lekarz** — te same osoby, z którymi trener rozmawia (`generatorRozmow/osobaZKlucza`);
- **gospodarz, kreślący linie, bufet, stroje, spiker, kronikarz, masażysta, kitman** — postacie z kroniki świata (`generatorSwiata/postacieKlubu`);
- **właściciel / inwestor** — `generatorFinansow/osobaWlasciciela`;
- **sztab** — prawdziwy sztab klubu gracza (`k.sztab`), w klubach AI wirtualny wg `roleDlaPoziomu`;
- **trener** — trener gracza / trener klubu AI (`trenerDna`);
- pozostali (wiceprezes, skarbnik, sekretarz, rzecznik, działacze, wolontariusze…) — `generatorSwiata/nowaOsoba` z imionami
  i nazwiskami regionu oraz DNA z trwałego klucza `swiat:<klub>:zycie:<rola>:<nr>`.

Charakter = osie osobowości z `generatorRozmow/osobowoscOsoby` + własne (oszczędność, gadatliwość…), cechy, „konik” i słabostka.
Ludzie klubu gracza są w `s.zycieKlubu.osoby` (id, imię, nazwisko, rola, DNA) — pilnuje ich `zapewnijDna` (unikalność DNA).

## Stan gry i integracja

- `s.zycieKlubu?: StanZyciaKlubu` — **opcjonalne**, tylko klub gracza (decyzje, pamięć, przesunięcia relacji i sympatii,
  dziennik 21 dni, zarząd po wyborach). Migracja: `ui/zapis.ts` → `krok("zycie klubu")`.
- `engine/dzien.ts` → `zycieKlubuDnia(s)` po `rezyserDnia(s)`; `przewin()` zatrzymuje się na nowej decyzji.
- UI: `ui/ZycieKlubu.tsx` (Więcej → Klub → „Życie klubu”): Dziś (decyzje, „Dziś w klubie”, sprawy dnia, ostatnie dni) /
  Kronika (kronika sezonu z filtrem kategorii, Twoje decyzje) / Klub (ustrój, gmina, mierniki, sezon w liczbach) /
  Ludzie (+ relacje) / Terminy (kalendarz klubu + stałe daty i łańcuchy w toku).
- Kalendarz miesiąca (`ui/KalendarzMiesiac.tsx`): `kalendarzKlubu` + `terminyZdarzen` (stałe daty, łańcuchy „planowo”).
- Wiadomości: maks. `LIMIT_TYG = 3` na tydzień (ogłoszenie decyzji i jej wynik zawsze przechodzą).
- **Brak dryfu**: wariant domyślny (gdy gracz nie odpowie) zmienia tylko relacje i pamięć klubu, nie kasę / zarząd / kibiców /
  morale — symulacja bota daje te same wyniki z włączonym i wyłączonym studiem (`ustawZycieKlubu(false)`).

## Ustrój klubu (`ustroj.ts`)

`ustrojKlubu(s, klubId)` — forma prawna spójna z kalendarzem i ludźmi: Ekstraklasa/I liga → SA albo spółka miejska
(art. 15 ustawy o sporcie — liga zawodowa tylko dla spółek kapitałowych), niżej — sp. z o.o. / SA / spółka miejska lub
stowarzyszenie (KRS albo ewidencja starosty), w klasie B/A także UKS. Organ właścicielski (walne zebranie członków /
zgromadzenie wspólników / walne zgromadzenie akcjonariuszy), rada nadzorcza (SA zawsze — KSH), komisja rewizyjna
(stowarzyszenie), status OPP (1,5%), gmina (wójt / burmistrz / prezydent miasta, rada gminy/miasta, urząd).

## Zdarzenia klubowe (`zdarzenia/`)

Katalog ok. 240 zdarzeń (`DefZd`) w 7 plikach: `wladze` (walne, KRS, US, ZUS, Extranet, budżet gminy, sesje rady,
fundusz sołecki, programy rządowe), `kibice` (stowarzyszenie, oprawy, karnety, frekwencja, wyjazdy, sektor gości,
zakazy stadionowe — tylko ogólnie, ustawa o imprezach masowych), `spolecznosc` (klubowa Galeria Sław, jubileusze,
mural, mecze charytatywne i pożegnalne, festyny, OSP, KGW, szkoły), `sponsorzyMedia` (gala, kolacja, klub biznesu,
barter, media lokalne, klubowa TV, „afery”, kary wewnętrzne), `szatnia` (rytuały, muzyka, urodziny, ślub, narodziny,
praca na zmiany), `nizsze` (bus, kanapki, prezes kosi, zbiórki na stroje, boisko gminne), `rok` (obóz, przerwa
zimowa, święta i stałe daty). Wszystkie nazwy i osoby generowane (goście z DNA w `st.goscie` → `st.osoby`).

- Filtry: szczebel (`sz`), forma prawna (`forma`), miesiące, stałe daty, `kiedy`, waga; cooldown per kod (domyślnie
  150 dni), per zawodnik (365 dni) i per tekst (200 dni).
- Łańcuchy wielodniowe (`dalej` → `st.lancuchy`), decyzje (`dec` → `DecyzjaZycia` z kodem `zd:<kod>`; maks. 1
  naraz, odstęp 9 dni; wariant domyślny bez wpływu na wspólny stan).
- Skutki zdarzeń bez decyzji: tylko mierniki wewnętrzne `st.mier` (wizerunek, samorząd, trybuny — wracają do 50),
  nastrój, sympatia i relacje — brak dryfu symulacji.
- Kronika sezonu `st.kronika` (sezon bieżący do 320 wpisów + 50 najważniejszych z poprzedniego).

## Testy

`npx tsx scripts/zycie-klubu/tester.ts` i `npx tsx scripts/zycie-klubu/zdarzenia.ts` — patrz `scripts/zycie-klubu/README.md`.
