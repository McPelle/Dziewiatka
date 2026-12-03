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
- UI: `ui/ZycieKlubu.tsx` (Więcej → Klub → „Życie klubu”): Dziś / Ludzie / Relacje / Terminy / Pamięć.
- Wiadomości: maks. `LIMIT_TYG = 3` na tydzień (ogłoszenie decyzji i jej wynik zawsze przechodzą).
- **Brak dryfu**: wariant domyślny (gdy gracz nie odpowie) zmienia tylko relacje i pamięć klubu, nie kasę / zarząd / kibiców /
  morale — symulacja bota daje te same wyniki z włączonym i wyłączonym studiem (`ustawZycieKlubu(false)`).

## Testy

`npx tsx scripts/zycie-klubu/tester.ts` — patrz `scripts/zycie-klubu/README.md`.
