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
| LE i LK: eliminacje i runda play-off realizuje gospodarz; od fazy ligowej host broadcaster UEFA i grafika dostawcy UEFA | potwierdzone | UEFA, Regulamin LE 2026/27 art. 69.02(1) (prawa centralne „excluding any qualifying phase and play-off matches”), art. 70.01 (prawa gospodarza w eliminacjach i play-off), art. 85.14 („UEFA's graphics supplier”): https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-70-Commercial-rights-qualifying-phase-and-play-offs-Online ; Regulamin LK 2026/27, te same artykuły: https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-70-Commercial-rights-qualifying-phase-and-play-offs-Online |
| Kadry w Europie (eliminacje MŚ i EURO z barażami, Liga Narodów, mecze towarzyskie 06.2022–06.2028): pakiet organizatora | potwierdzone | UEFA, *Commercial Regulations 2022–28* (Komitet Wykonawczy, 22.05.2024), art. 5.01 (wyłączne prawa medialne UEFA), art. 4(d) (host broadcaster wyznaczony przez UEFA, produkcja wielostronna), aneks D (bez ingerencji w grafikę sygnału); Regulamin Ligi Narodów 2026/27 art. 65: https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27/Article-65-Commercial-rights-general-Online |
| MŚ FIFA 2026: host broadcaster FIFA (HBS) | potwierdzone | FIFA 05.03.2025: https://inside.fifa.com/organisation/news/world-cup-26-international-broadcast-centre-dallas |
| Copa América: HBS z nominacji CONMEBOL (edycja 2024) | potwierdzone | https://www.hbs.tv/newsroom/hbs-appointed-host-broadcaster-of-copa-america-usa-2024 |
| Puchar Narodów Afryki: producent sygnału | NIE ZNALEZIONO w źródłach oficjalnych CAF | — |
| „Clean stadium” LE i LK w rundzie play-off | niejasne: art. 72 bez faz, art. 70 oddaje prawa komercyjne play-off klubom. W grze bez „czystego stadionu” w play-off LE i LK | jw. |
| PKO BP Ekstraklasa: każdy mecz w pełnej realizacji TV (CANAL+, 1 mecz kolejki także TVP), VAR w każdym meczu | potwierdzone (nadawcy); VAR: centralny VOR PZPN, podłączone wszystkie 18 stadionów | Sportcal (umowa CANAL+ 2023/24–2026/27): https://www.sportcal.com/media/ekstraklasa-renews-with-canal-plus-in-pln1-3bn-deal/ ; PZPN 23.07.2026: https://pzpn.pl/en/association/news/2026-07-23/the-pzpn-var-centre-unveiled |
| Ekstraklasa 2026/27: 100. sezon (jubileuszowe logo, trofeum, piłka) | częściowo (media, PKO BP) | Eska, VII 2026; PKO BP: https://www.pkobp.pl/media/aktualnosci/promocja-i-csr/pko-bank-polski-z-nowymi-kartami-ekstraklasy-wyjatkowy-wizerunek-karty-na-100-lecie-rozgrywek |
| Betclic 1. Liga: każdy mecz na żywo (TVP Sport, sport.tvp.pl), wybrane w TV | potwierdzone (media) | HDTVPolska 24.07.2026: https://hdtvpolska.com/setki-meczow-polskich-lig-za-darmo-tvp-rozpoczyna-wielkie-transmisje/ |
| Betclic 2. Liga: 5 wybranych meczów kolejki u nadawcy (TVP), **poprawione w sesji 7** (było: każdy mecz) | potwierdzone (media); reszta jako stream klubu: niepotwierdzone | tamże |
| STS Puchar Polski i STS Superpuchar: TVP | potwierdzone (media) | Flashscore/Meczyki VIII–IX 2026; HDTVPolska 16.07.2026 (Superpuchar) |
| IV liga: „mecz kolejki” na kanale związku | częściowo: potwierdzone dla Małopolskiego ZPN (2025/26), inne ZPN niepotwierdzone | https://malopolskizpn.pl/wp-content/uploads/2025/11/Sponsor-Transmisji.pdf |
| 3. Liga, klasa okręgowa i niżej, finały PP na szczeblu ZPN, VAR w 1. Lidze i od której rundy STS PP, zegar MM:SS na ekranie | NIE ZNALEZIONO (luka; reguły bez zmian do czasu źródła) | — |
| PZPN+ (pzpnplus.pl): darmowa platforma PZPN, docelowo „od szczebla centralnego po ligi regionalne” | częściowo (media, 28.07.2026) | Eska 28.07.2026 | badanie realiów wcześniejszej łatki (`oprawa_tv/spec.md`) było w scratchpadzie, nie w repo; źródła są uzupełniane w tej tabeli |
