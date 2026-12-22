# Realizm meczu i transmisji (`src/engine/realizmMeczu/`)

Moduł dokłada do meczu na żywo realia polskiej piłki zależne od szczebla — **korzysta z istniejących generatorów**
(sędziowie: `generatorSedziow`, media: `generatorTransmisji`, pogoda: `pogoda.ts`/`generatorPogody`, ławka:
`generatorUbioru/lawka.ts`, piłki: `pilki.ts`, dyscyplina: `generatorDyscypliny`), nie powiela ich reguł.

| plik | co robi |
|---|---|
| `szczebel.ts` | `oprawaSzczebla(s, {domId, goscId, poziom, puchar, widzowie, medium})` — boisko (wymiary w granicach Przepisu 1; E/I liga 105×68), trybuny, widownia, medium i poziom grafiki TV, liczba kamer, VAR/AVAR/techniczny (`skladObsady`), asystenci związkowi/klubowi, delegat, obserwator, tablica wyników, tablica zmian, spiker, podający piłki, fotoreporterzy, ławki, szatnie, protokół; `linie` do relacji; `opisOprawy` |
| `pogodaLive.ts` | pogoda w symulacji na żywo: mnożniki `Pogoda.gole`/`atut` (jak w `zagrajMecz`), wiatr wg połowy (strona z losowania kapitanów), piłka zimowa, wpisy: deszcz, śnieg (odśnieżanie), mgła (test widoczności, przerwa z doliczeniem), mróz, upał |
| `lawkaLive.ts` | kartki dla sztabu (Przepis 12 — `zdarzenieStrefy`), druga żółta → czerwona, reakcje ławek na gole i VAR, trener gracza na trybunach (czerwona albo kara zakazu ławki z generatora dyscypliny) |
| `sedziowieLive.ts` | asystenci związkowi (chorągiewka) vs klubowi (tylko auty — spalone ocenia sam główny), tablica sędziego technicznego / ręczna tabliczka kierownika / zmiany powrotne, cichy „check complete” VAR |
| `analiza.ts` | heatmapy zawodników (hak `ruchZawodnikow`), minuta i wykonawca każdego strzału, `skrotyMeczu`, `analizaMeczu`, `zapiszAnalize` (ostatnie 12 w `s.analizyMeczow`), `analizaDlaWyniku`, `kartkiSztabuZMeczu` (dla dyscypliny), `przebiegXg` |
| `grafikaTV.ts` | `profilGrafikiTV(poziom)` (pełna / regionalna / stream / amatorska / brak), `planszaSkladu`, `planszaStatystyk`, `zegarBelki` |
| `oprawaTV/` | oprawa TV transmisji KAŻDYCH rozgrywek (#74): `profilOprawyTV(o, sezon)` (pakiet ligi / organizatora UEFA i FIFA / nadawcy / stream / telefon: plansza składu pół/pełny ekran/lista, MM:SS, VAR, tablica sędziego, stinger, jubileusz), `planszaSkladuTV`, `planszaSedziowTV` (UEFA i kadry — neutralne zespoły), `sedziaGlownyTV`, `zdarzeniaTV`, `statystykiTV`, `zestawGrafikTV`; UI `src/ui/realizm/oprawaTV/`, kadry `src/ui/transmisja/kadry/`; testery `scripts/oprawa-tv/`, `scripts/oprawa-kadr/` |
| `silnik.ts` | JEDYNY import silnika (bez cykli): `mnoznikRealizmu`, `ruchZawodnikow`, `realizmMinuty`, `trenerPozaLawka`, `ustawRealizmMeczu` (laboratorium), dla 3D: `wiatrNaBoisku`, `kartkiSztabuTeraz`, `oprawaMeczuLive` |

Haki: `meczNaZywo.ts` (tempoGoli, po heatmapie drużyn, przed wpisami kibiców, `okrzyk`), `generatorDyscypliny/index.ts`
(kartki trenera z obejrzanego meczu zamiast losu), UI: `MeczNaZywo.tsx` (belka TV, karta oprawy, plansza składów,
analiza w Statystykach, zapis analizy przy „Zakończ”), `Terminarz.tsx` (analiza zapisanego meczu).
UI: `src/ui/realizm/GrafikaTV.tsx` (`BelkaTV`, `PlanszaSkladow`, `KartaOprawy`), `src/ui/realizm/AnalizaMeczu.tsx`
(`AnalizaMeczu`, `AnalizaPoMeczu`).

Zapis gry: wszystkie pola opcjonalne (`MeczLive.realizm`, `MeczLive.cieploZaw`, `StanGry.analizyMeczow`) — stare zapisy
działają bez migracji; wznowiony mecz sprzed modułu dostaje stan leniwie.

Tester: `npx tsx scripts/realizm-meczu/tester.ts [oprawa|relacja|pogoda|analiza|determinizm|wszystko] [--mecze N]`.
Zrzuty (przez kolejkę build.lock): `bash scripts/realizm-meczu/zrzuty.sh [katalog]`.

## KROK 0: źródła realiów oprawy TV (audyt sesji 7, punkt nadrzędny gracza „1:1 i nic zmyślonego”)
| reguła w `oprawaTV/profil.ts` | stan | organ i źródło |
|---|---|---|
| LM, rundy eliminacyjne 1–3: realizuje gospodarz (pakiet nadawcy, nie UEFA) | potwierdzone | UEFA, *Regulations of the UEFA Champions League 2026/27*, art. 71.01 (prawa meczów eliminacyjnych ma związek lub klub gospodarza); PDF: https://rfef.es/sites/default/files/uefa_ucl_2627.pdf |
| LM od rundy play-off: host broadcaster UEFA, grafika dostawcy UEFA (pakiet organizatora) | potwierdzone, **poprawione w sesji 7** (było: play-off jak eliminacje) | tamże, art. 86.01 („UEFA Champions League and/or the play-offs”), art. 86.16 („UEFA's graphics supplier”), aneks G.2.6 (grafika w surowym sygnale) |
| LE i LK, runda play-off | do potwierdzenia | regulaminy LE i LK 2026/27; documents.uefa.com zwróciło 404 dla stron artykułów (raport sesji 7) |
| pozostałe reguły (Ekstraklasa, 1–3 liga, IV liga i niżej, STS PP, puchary ZPN, kadry) | audyt w toku | badanie realiów wcześniejszej łatki (`oprawa_tv/spec.md`) było w scratchpadzie, nie w repo; źródła są uzupełniane w tej tabeli |
