# Parytet trybów: kariera menedżera ↔ kariera zawodnika (inwentaryzacja)

Kod: `wt_200s/gra-menedzer`, gałąź `claude/latka200-silnik`, HEAD `5be6b41` (łatka 2.0.0, ekrany).
W drzewie są niezacommitowane zmiany innej pracy: `src/engine/wygladOsoby.ts` (nowy), `generatorStarzenia/*` (w tym nowy `historia.ts`), `ui/three/twarz3d.ts`.
Inwentaryzacja tylko do odczytu, nic nie było edytowane ani uruchamiane.

## Jak czytać tabelę

* **Stan w karierze zawodnika (KZ):**
  * **działa**: moduł jest wywoływany i jego wynik dociera do zawodnika (do rejestru, profilu albo ekranu KZ);
  * **częściowo**: moduł jest wywoływany (zwykle w tle przez `dalejDzien` z `engine/dzien.ts`), ale wynik nie dociera do gracza albo nie trafia do rejestru zawodnika, albo działa tylko połowa;
  * **brak**: w KZ nie ma tego modułu, nic go nie wywołuje.
* Tło techniczne. `dalejDzienZawodnika` (`karieraZawodnika/dzien.ts`) woła pełne `dalejDzien`, więc **cały świat menedżera liczy się w KZ**. Trener AI to `s.trener`, a `s.mojKlub` to klub zawodnika. Natomiast UI KZ (`ui/zawodnik/KarieraZawodnika.tsx`) miało przed 2.0.0 tylko 5 zakładek: Profil, Tydzień, Mecze, Tabela, Dziennik (od 2.0.0 także „Świat” — patrz „Stan podpięć 2.0.0”). Ze wspólnego UI używa tylko `Tabela`, `Herb`, `Twarz` (2D) i komponentów `ds/`. Dlatego większość modułów ma stan „częściowo”: liczą się, ale gracz ich nie widzi.
* **Łatka:** 2.0.0 to proste podpięcie bez nowych ekranów (reuse istniejącego ekranu lub komponentu, selektor, refaktor). 2.0.1 to szatnia i trener. 2.0.2 to kontrakty i transfery. 2.0.3 to mecz z oczu zawodnika. 2.0.4 to kadra, media i sponsorzy. 2.0.5 to koniec kariery. 2.0.6 to smaczki. „—” oznacza, że nic nie trzeba robić (działa) albo że element nie dotyczy zawodnika.

---

## 1. Świat i ligi

| Element (plik / moduł) | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Generacja świata i ścieżki (`swiat.ts: nowaGra`, `generatorSwiata/`, `data/sciezki`) | tak: ten sam świat | działa (`swiatDlaKreatora` → `nowaGra`) | nic | — |
| Ligi, terminarz, tabela (`sezon.ts`, `ui/Tabela.tsx`) | tak | działa (zakładka „Tabela”) | nic | — |
| Awanse, spadki, baraże (`generatorAwansowSpadkow/`, `regulyZpn.ts`, `sezon.ts: przygotujBarazeGracza`) | tak: klub zawodnika awansuje lub spada | częściowo: liczone w tle; mecz barażowy nie trafia do rejestru zawodnika (`meczeSeniorow` zna tylko dzień „mecz” i `relacjaPuchar`); brak wpisu w dzienniku o awansie lub spadku | zaliczać baraże do rejestru, dopisywać wpis dziennika na przełomie sezonu | 2.0.0 |
| Przegląd wszystkich lig (`ui/PrzegladLig.tsx`) | tak (podgląd świata) | brak | podpiąć ekran w trybie tylko do odczytu | 2.0.0 |
| Żywy świat, kadry AI, nowe kluby, reorganizacje (`aktualizacjaSwiata/`, `generatorZywegoSwiata/`, `generatorNowychKlubow/`, `reorganizacja.ts`) | częściowo (tło) | działa (w tle; strażnik `straznik.ts` cofa ingerencje w „Mojego zawodnika”) | nic, poza punktem o strażniku w sekcji ryzyk | — |
| Serwis „Wiadomości z kraju” (`serwisKraj.ts`, `ui/SerwisKraj.tsx`) | tak | częściowo: generowany, niewidoczny w KZ | podpiąć ekran | 2.0.0 |
| Encyklopedia (`ui/Encyklopedia.tsx`) | tak | brak | podpiąć ekran | 2.0.0 |
| Historia alternatywna (`generatorEpoki/`) | tło | działa | nic | — |
| Przynależność terytorialna, regiony (`generatorPrzynaleznosci/`, `regiony.ts`, `zpn.ts`) | tak (kreator: województwo) | działa | nic | — |
| Siła klubów, kalibracja, model wyniku (`silaKlubow.ts`, `kalibracja.ts`, `modelWyniku/`) | tło | działa | nic | — |
| Branding lig, logo ligi (`generatorBrandinguLig/`, `ui/LogoLigi.tsx`) | częściowo | brak (KZ pokazuje samą nazwę ligi) | logo ligi w profilu i tabeli | 2.0.0 |
| Mapa województwa (`ui/MapaWojewodztwa.tsx`, `ui/WyborRegionu.tsx`, `menu/Mapa3D.tsx`) | tak (wybór ścieżki startu) | brak (kreator ma własną listę `sciezkiStartowe`) | użyć wspólnego wyboru regionu w kreatorze | 2.0.0 |
| Własny klub (`wlasnyKlub.ts`, `tworzenieKlubu.ts`, `ui/KreatorKlubu.tsx`) | tak: „Zacznij w swoim klubie” | działa (ten sam kreator klubu, lustro kreatora zawodnika — patrz „Kreator klubu = lustro kreatora zawodnika”) | nic | 2.0.0 |

## 2. Puchary i UEFA

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Puchar Polski i puchary ZPN (`puchar.ts`, `ppZpn.ts`, `generatorPucharow/`) | tak | częściowo: mecz trafia do rejestru (`relacjaPuchar`, osobny hak `sezon.ts:1443` tylko dla KZ), brak drabinki | podpiąć `ui/PucharEkran.tsx` i `ui/PucharyKraju.tsx` (odczyt) | 2.0.0 |
| Puchary europejskie (`generatorPucharowEuropejskich/`, `europa.ts`, `ui/EuropejskiePuchary.tsx`) | tak | częściowo: dzień „europa” zaliczany przez `relacjaPuchar`; brak tabel i drabinek | podpiąć ekran (odczyt) | 2.0.0 |
| Losowanie UEFA 3D (`three/LosowanieUefa3D.tsx`) | częściowo | brak | widowisko z perspektywy zawodnika | 2.0.6 |
| Superpuchar (`superpucharNaZywo.ts`) | tak | brak: w KZ mecz rozstrzyga `zalegtySuperpuchar` bez składów; nie ma go w rejestrze ani w statystykach | rozegrać jako mecz silnika ze składem (asystent AUTO) i zaliczyć do rejestru | 2.0.0 |
| Puchar juniorów (`ligaJuniorow.ts`, puchar U-19/U-17) | tak (akademia) | brak: `meczJuniorow` czyta tylko ligę juniorów w dniu „mecz” | zaliczać mecze pucharu juniorów | 2.0.0 |
| Sparingi lato, zima i w sezonie (`sparingRelacja.ts`, `okres.ts`, `generatorOkresuPrzygotowawczego/`, `ui/ZaproszeniaSparingu.tsx`) | tak | brak: dni okresu nie są „meczowe” w `dalejDzienZawodnika`, relacja sparingu jest pomijana | zaliczać sparingi (rozgrywki „Sparing”, bez wliczania do ligi) | 2.0.0 |
| Ceremonie mistrza i pucharu (`ui/CeremoniaMistrza.tsx`, `CeremoniaPucharu3D.tsx`, `three/Trofea3D.tsx`) | tak: zawodnik podnosi puchar | brak | ceremonia z perspektywy zawodnika | 2.0.6 |
| Propozycje klubów UEFA dla klubu (`klubyUefa/`) | nie (sprawa klubu) | działa (w tle) | nie dotyczy | — |

## 3. Kadry (reprezentacje)

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Powołania do kadr PZPN U-15 do A (`generatorReprezentacji/` w tym `pula.ts: kandydaci`, `zwolnienia.ts`, `rozglos/kadra.ts`) | tak | działa (2.0.4): ten sam wybór kadry (forma, OVR, minuty, wiek, szczebel) w obu trybach; powołanie, lista rezerwowa, odmowa klubu poza oknem FIFA, debiut i gole w kadrze jako wydarzenia (`rozglos/kadra.ts: kadraDnia`), zakładka „Kadra” (`ui/rozglos/PanelRozglosu.tsx: PanelKadry`) — ta sama sekcja w profilu menedżera, gdzie menedżer może zatrzymać zawodnika poza oknem; mecze kadry liczy `rozegrajMeczPolski` (symulacja, bez meczu z oczu) | — | 2.0.4 |
| Ekran reprezentacji (`ui/reprezentacje/EkranReprezentacji`, `ui/Reprezentacja.tsx`) | tak | brak | podpiąć w trybie odczytu (terminarze, powołani) | 2.0.0 |
| Świat reprezentacji FIFA (`generatorSwiataReprezentacji/`) | tło | działa | nic | — |
| Kadra wojewódzka, Puchar Kadr (`generatorTalentow/` z `z.tal` „kw”, `akademia/tydzien.ts: pucharKadr`) | tak (junior) | częściowo (w tle, niewidoczne) | powołanie i mecze w dzienniku i rejestrze | 2.0.4 |
| Naszywki reprezentacji (`naszywkiReprezentacji/`) | tak (gdy gra w kadrze) | brak | razem z kadrą | 2.0.4 |
| Szybki mecz reprezentacji (`ui/SzybkiMeczReprezentacji.tsx`) | nie (tryb poza karierą) | brak | nie dotyczy | — |

## 4. Juniorzy i rezerwy

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Skład akademii, liga juniorów U-17/U-19 (`juniorzy.ts`, `ligaJuniorow.ts`) | tak | działa (XI, mecze, nota z `z.jun`, `najblizszeMeczeJun`) | usunąć kopię `xiJun` (patrz sekcja „Zdublowana logika”) | 2.0.0 |
| Powołanie z akademii (`juniorzy.ts: promujJuniora`, `karieraZawodnika/trener.ts: powolanieZAkademii`) | tak | działa | usunąć awaryjne dopisanie do kadry ponad limit (omija `kadryLimity`) | 2.0.0 |
| Rezerwy (`rezerwy.ts`, `rezerwyKlubu/`, `ui/rezerwy/EkranRezerw`) | tak (senior może zejść do II zespołu) | brak: typ `Druzyna` nie zna „rezerw”, trener AI nie przesuwa zawodnika, mecze rezerw nie trafiają do rejestru | dodać drużynę „rezerwy”, decyzję trenera AI (450 min / 48 h), rejestr | 2.0.1 |
| Młodzieżowiec (`mlodziezowiec20/`, `swiat.jestMlodziezowcem`) | tak (bardzo częste w niższych ligach) | częściowo: asystent AUTO uwzględnia przepis, a `decyzjaTrenera` nie podaje go jako powodu | dopisać powód („grasz jako młodzieżowiec”) | 2.0.0 |
| Generator talentów (`generatorTalentow/`) | tak (tło) | działa | nic | — |

## 5. Przepisy

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Przepisy kariery zawodnika (`karieraZawodnika/przepisy.ts`) | tak | działa (zakładka „Dziennik”) | scalić z `przepisyPzpn/` (duplikat); usunąć źródła i paragrafy z tekstów dla gracza (zasada `bezZrodel.ts`, `uczciwoscRozgrywek`) | 2.0.0 |
| Moduł i ekran „Przepisy PZPN” (`przepisyPzpn/`, `ui/przepisy/PrzepisyPzpn`) | tak | brak | podpiąć ekran i dodać rozdział „status zawodnika” | 2.0.0 |
| Asystent przepisów „dlaczego nie gra” (`asystentPrzepisow.ts: dlaczegoNieGra`) | tak | brak (`decyzjaTrenera` ma własne powody) | użyć w `decyzjaTrenera` | 2.0.0 |
| Limity kadr i zgłoszenie (`kadryLimity/`, `zgloszenie.ts`) | tak | częściowo: działa, poza awaryjnym dopisaniem w `powolanieZAkademii` | dopisywanie tylko przez `synchronizujZgloszenie` | 2.0.0 |
| Extranet, karta zawodnika, badania, ITC (`extranet.ts`, `pzpnCykl.ts`, `ui/Extranet.tsx`) | tak | częściowo: badania działają (nieobecność „bada/kart” zostaje), brak widoku karty | pokazać kartę zawodnika z Extranetu | 2.0.0 |
| Wydział Gier i dyscyplina (`wydzialGier.ts`, `generatorDyscypliny/`, `ui/WydzialDyscypliny.tsx`, `ui/WydzialGier.tsx`) | tak (kartki, pauzy, kary) | częściowo: pauza działa i widać ją w statusie, sprawy są niewidoczne | filtrowany widok spraw zawodnika i drużyny | 2.0.0 |
| Fair play (`fairPlay/`, `ui/TabelaFairPlay.tsx`) | częściowo | działa (w tle) | opcjonalnie tabela w zakładce „Tabela” | 2.0.0 |
| Zasady zmian (`zmiany.ts`) | tak (w meczu) | działa (silnik) | nic | — |
| Realia i urealnienia (`realia.ts`, `realia5.ts`, `lista2Reszta/`, `uczciwoscRozgrywek/`) | tło | działa | nic | — |
| Sprawy związkowe (`ui/SprawyZwiazkowe.tsx`) | częściowo | brak | odczyt (młodzieżowiec, uprawnienia) | 2.0.0 |
| Licencja klubu (`licencjaKlubu.ts`) | nie (klub) | działa (w tle) | nie dotyczy | — |

## 6. Kalendarz

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Dzień po dniu, plan tygodnia (`dzien.ts: dalejDzien, planTygodnia`) | tak | działa | nic | — |
| Przerwy FIFA (`dzien.ts: tygodniePrzerwyPrzedKolejka`, `kalendarz.ts`) | tak | działa | nic | — |
| Okres przygotowawczy: urlop, obóz, testy, sparingi (`okres.ts`, `generatorOkresuPrzygotowawczego/`, `ui/PanelOkresu.tsx`, `ui/SekcjeOkresu.tsx`) | tak | częściowo: dni płyną, ale `kalendarzTygodnia` zwraca pustą listę, obóz i sparingi są niewidoczne | pokazać plan okresu (odczyt `SekcjeOkresu`) | 2.0.0 |
| Kalendarz miesiąca (`ui/KalendarzMiesiac.tsx`) | tak | brak | podpiąć w trybie odczytu (bez `planDnia` menedżera) | 2.0.0 |
| Plan dnia drużyny (`planDnia.ts`) | częściowo (ustala trener) | działa (domyślnie; zajęcia zawodnika są osobno w `kz.planDni`) | w „Tydzień” pokazać, co zaplanował trener | 2.0.0 |
| Przewijanie (`dzien.ts: przewin, doMeczu`, `ui/Przewijanie.tsx`) | tak | częściowo: własna pętla `doNastepnegoMeczu`, nie ma przewijania „do daty” ani „do końca okresu” | użyć `przewin` | 2.0.0 |
| Godzina meczu (`zywySwiat.godzinaMeczu`) | tak | brak w UI | dodać do „Najbliższe mecze” | 2.0.0 |
| Urodziny i wiek z daty (`urodziny/`, `dodatkiDnia.ts`) | tak | działa (wiek) | wpis i życzenia w dzienniku | 2.0.6 |

## 7. Pogoda

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Pogoda dnia (`pogoda/`, `generatorPogody/`) | tak | częściowo: wpływa na mecz i trening, wiadomości trafiają do niewidocznej skrzynki, „Tydzień” nie ma pogody | pogoda w „Tydzień” i w raporcie meczu | 2.0.0 |
| Pogoda w meczu na żywo, światło 3D (`realizmMeczu/pogodaLive.ts`, `three/pogodaSwiatlo`) | tak | brak | razem z meczem z oczu zawodnika | 2.0.3 |
| Murawa (`murawa/`) | częściowo (stan boiska w meczu) | działa (w tle) | opis boiska w meczu; zarządzanie murawą nie dotyczy | 2.0.3 |

## 8. Twarze, DNA i starzenie

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Portret 2D w stroju klubu (`ui/Twarz.tsx: TwarzZawodnika`) | tak | działa | nic | — |
| Propozycje twarzy z unikalnym DNA (`dna.ts`, `kreator.ts: propozycjeTwarzy`) | tak | działa | nic | — |
| Edytor wyglądu (`wygladOsoby.ts`, niezacommitowany, „wspólny dla obu trybów”) | tak | częściowo (praca w toku w drzewie) | dokończyć i podpiąć w kreatorze i w profilu | 2.0.0 |
| Twarz i portret 3D (`three/twarz3d.ts`, `leniwe/twarz3d.ts`, `three/twarzModelu.ts`) | tak | brak | portret 3D w profilu (leniwe ładowanie) | 2.0.0 |
| Starzenie twarzy i ciała (`generatorStarzenia/`) | tak | częściowo: selektor `wygladZawodnika` liczy starzenie, ale żaden ekran go nie używa (martwy kod) | podpiąć do portretu (2D i 3D) | 2.0.0 |
| Budowa ciała (`budowa.ts`, `budowaGra.ts`) | tak | działa (waga uzupełniana, wzrost juniora rośnie) | nic | — |
| Karnacja (`karnacja.ts`) | tak | częściowo: wynika z DNA, kreator kasuje `z.kraj`, brak wyboru | w edytorze wyglądu | 2.0.0 |
| Włosy i tatuaże 3D (`three/wlosy`, `three/tatuaze3d.ts`) | tak | brak | fryzura i tatuaże jako wybór, z czasem zmiana | 2.0.6 |
| Cechy charakteru (`z.cechy`, ukryte umiejętności, `charakter.ts`) | tak | częściowo: kreator zeruje `z.cechy`, więc zawodnik nie ma cech | cechy wynikające z decyzji (lider, profesjonalista) | 2.0.1 |

## 9. Stroje, naszywki i sprzęt

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Strój w portrecie (`strojOsoby.ts`, `strojZawodnikaTeraz`) | tak | działa | nic | — |
| Komplety, kołnierze, ubiór wg pogody (`ui/Stroje.tsx`, `strojeDane.ts`, `generatorKolnierzy/`, `kompletMeczowy/`, `generatorUbioru/`) | tak | częściowo (tylko portret 2D) | podgląd koszulki z nazwiskiem i numerem (`ui/stroj360`, `StrojSvg`) | 2.0.0 |
| Naszywki rozgrywek (`generatorNaszywek/`, `ui/naszywki*`) | tak | brak | w podglądzie stroju | 2.0.0 |
| Reklamy na stroju (`generatorReklamStroju/`, `ui/sponsorzyStroju.ts`) | tak (nosi je) | częściowo (portret) | w podglądzie stroju | 2.0.0 |
| Korki i sprzęt osobisty (`generatorKorkow/`, `ui/SprzetZawodnika.tsx`) | tak | częściowo: `dzienSprzetu` działa w tle (pęcherze, „szczęśliwe buty”), brak widoku | podpiąć `SprzetZawodnika` w profilu | 2.0.0 |
| Kontrakt butowy i wybór butów (`generatorKorkow/`, `rozglos/sponsor.ts`) | tak | działa (2.0.4): osobista umowa sprzętowa z rozgłosu steruje butami (`generatorKorkow/buty.ts: ustawUmoweSprzetowa`), umowa z nazwiskiem daje edycję sygnowaną | — | 2.0.4 |
| Piłka meczowa (`pilki.ts`) | tak | działa (silnik) | pokazać w meczu | 2.0.3 |
| Ubiór 3D: koszulka, skarpety, korki, bielizna (`ui/ubior3d.ts`, `three/stroj3d.ts`, `skarpety3d.ts`, `korki3d.ts`, `bielizna3d.ts`) | tak | brak | razem z meczem i szatnią 3D | 2.0.3 |
| Replika koszulki z nazwiskiem (`sklep.ts`, `sklepKibica/`) | tak (popularność) | częściowo (w tle) | sprzedaż koszulek zawodnika jako miernik popularności | 2.0.6 |

## 10. Kontuzje i zdrowie

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Urazy w dniach i etapy powrotu (`urazy.ts: synchronizujUrazy`) | tak | działa (`z.kontuzja`, status w profilu) | pokazać typ urazu i etap powrotu (dziś tylko „ok. X tyg.”) | 2.0.0 |
| Raport medyczny, fizjoterapeuta (`dzien.ts: raportMedyczny`, `generatorSztabu/`) | tak | brak (skrzynka niewidoczna) | rozmowa z fizjo i plan rehabilitacji | 2.0.1 |
| Obciążenia ACWR i wellness (`generatorTreningu/tydzien.ts`) | tak | częściowo: liczone dla drużyny, ale trening 1:1 ich nie aktualizuje (omija monitoring) i nie niesie ryzyka urazu (`trening.ts: kontuzjaTreningowa`) | wliczyć 1:1 do obciążeń, dodać ryzyko urazu | 2.0.0 |
| Kondycja, zmęczenie, odnowa przed meczem (`rownowaga/`) | tak | działa | nic | — |
| Badania lekarskie (`pzpnCykl.ts`) | tak | działa | nic | — |
| Urazy wzrostowe juniora (`akademia/tydzien.ts: urazyWzrostowe`) | tak (akademia) | częściowo (w tle, niewidoczne) | pokazać na karcie wychowanka (patrz Akademia) | 2.0.0 |

## 11. Statystyki

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Rejestr meczów zawodnika (`karieraZawodnika/statystyki.ts`, `dzien.ts: meczeSeniorow/meczJuniorow`) | tak | działa | scalić ze `statystykiLigowe` (podwójne źródło prawdy) | 2.0.0 |
| Statystyki ligowe: minuty wg rozgrywek, oceny, forma, kartki (`statystykiLigowe/` w tym `odczyt.ts: segmentySezonu, wierszeKariery, statyKariery`) | tak | częściowo: służą tylko do liczenia różnic; widoki kariery wg rozgrywek nie są używane | wyświetlać z jednego źródła | 2.0.0 |
| Plany rozwoju (`statystykiLigowe/plan.ts`) | tak | brak (KZ ma kopię: `cele.ts`) | cele zawodnika na planach rozwoju | 2.0.0 |
| Liga w liczbach, raport dyrektora sportowego (`statystykiLigowe/ligaWLiczbach.ts`, `raportDS.ts`) | częściowo | działa (w tle) | „liga w liczbach” w zakładce „Tabela”; raport DS nie dotyczy | 2.0.0 |
| Wykresy zawodnika (`ui/WykresyZawodnika.tsx`: PierscienOVR itd.) | tak | brak | podpiąć w profilu | 2.0.0 |
| Statystyki w barwach klubu (`statyKlubowe.ts`) | tak | brak | podpiąć | 2.0.0 |
| Relacja i karta meczu (`kartaMeczu.ts`, `ui/mecz/Relacja.tsx`, `ui/mecz/KartaMeczu.tsx`) | tak | brak (KZ ma własny `RaportMeczuZawodnika`) | `Relacja` dla wyniku `w` (zdarzenia, oceny, sędzia), karta zapowiedzi przed meczem | 2.0.0 |
| Krótki zapis meczów tła (`zdarzeniaKompakt.ts`) | tło | działa | nic | — |
| Porównanie z rówieśnikami (`selektory.ts`) | tak | działa (nowe) | wydajność: skanuje cały świat przy każdym renderze | — |
| Cele sezonu (`karieraZawodnika/cele.ts`) | tak | działa (nowe) | patrz plany rozwoju (duplikat) | 2.0.0 |
| Nagrody indywidualne, galeria sław, medale (`nagrody.ts: przyznajNagrode → z.nagrody`, `medaleDlaKadry`, `nagrodyMiesieczne`, `plebiscytPilkiNoznej`) | tak | częściowo: przyznawane w tle (zawodnik może zostać np. królem strzelców), niewidoczne | gablota w profilu, wpis w dzienniku | 2.0.0 |
| Historia kariery (`z.kariera`, `ui/HistoriaKariery.tsx`) | tak | częściowo: `z.kariera` aktualizowane, KZ używa własnych tabel | jedna historia | 2.0.0 |
| Muzeum klubu i legendy (`muzeum.ts`, `ui/Muzeum.tsx`) | tak (zawodnik może zostać legendą) | częściowo (w tle) | wpis „legenda klubu” | 2.0.6 |

## 12. Media i konferencje

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Skrzynka wiadomości (`skrzynka.ts`, `s.wiadomosci`) | tak | brak: KZ nie pokazuje skrzynki, giną setki wiadomości o klubie (urazy, pogoda, sprzęt, nagrody) | filtrowany feed „o mnie i drużynie” w Dzienniku | 2.0.0 |
| Prasa lokalna po meczu (`zywySwiat.ts: poMeczu`, `ui/ZywySwiat.tsx: PrasaKibice`) | tak | częściowo (artykuły powstają, niewidoczne) | podpiąć w odczycie | 2.0.0 |
| Artykuły i wywiady o zawodniku (`rozglos/media.ts`, `generatorRozmow/rozglos.ts`) | tak | działa (2.0.4): wywiad po meczu z wyborem tonu (skromnie, pewnie, krytycznie, dyplomatycznie) — skutki dla morale, zaufania trenera i popularności; u menedżera odpowiada AI zawodnika; wycena i rankingi w serwisie Rynkoskop | — | 2.0.4 |
| Konferencje prasowe (`konferencje.ts`, `sezon.ts: generujKonferencje`, `ui/Konferencja.tsx`, `three/Konferencja3D.tsx`) | częściowo (zawodnik: wywiad pomeczowy, flash) | częściowo: konferencja trenera zostaje u trenera AI; zawodnik ma własny wywiad pomeczowy (2.0.4, `rozglos/media.ts`) | ekran konferencji 3D z perspektywy zawodnika | 2.0.6 |
| Media społecznościowe „Kibicownik” (`generatorSpolecznosci/`, `rozglos/media.ts`) | tak | działa (2.0.4): profil zawodnika w serwisie (obserwujący z `generatorSpolecznosci/kanal.ts: obserwujacyZawodnika`), wpisy kibiców po meczach, powołaniach i plotkach, komentarze, własne wpisy gracza — zakładka „Media” (`ui/rozglos/PanelRozglosu.tsx: PanelMediow`) | — | 2.0.4 |
| Giełda plotek (`ui/GieldaPlotek.tsx`, `generatorRynku/` plotki) | tak | działa (2.0.2): ten sam komponent `ui/GieldaPlotek.tsx` w zakładce „Kontrakt”; plotki o zawodniku z `generatorRynku/plotki` (zainteresowanie, przecieki agenta, potwierdzenia) | — | 2.0.2 |
| Media regionu (`region.ts`) | częściowo | działa (w tle) | wzmianki o zawodniku | 2.0.4 |
| Presja mediów (`trudnosc/smaczki.ts: presjaMediow`) | nie (trener) | działa (na trenera AI) | nie dotyczy (wersja „presja na zawodnika”: 2.0.4) | — |
| Prezentacja nowego zawodnika (`prezentacja.ts`, `three/Prezentacja3D.tsx`) | tak (przy transferze) | działa (2.0.2): ten sam komponent `ui/Prezentacja.tsx` po transferze (kolejka `kontrakty.prezentacje`) | — | 2.0.2 |

## 13. Szatnia 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Szatnia 3D (`three/Szatnia3D.tsx`) | tak | brak | szatnia z miejscem zawodnika | 2.0.1 |
| Przed meczem: rozmowy w szatni, mowa trenera, rozgrzewka (`przedmecz.ts`, `ui/PrzedMeczem.tsx`) | tak (słucha trenera AI) | brak | odprawa z perspektywy zawodnika | 2.0.1 |
| Rozmowy trener ↔ zawodnik (`rozmowy.ts`, `generatorRozmow/`, `ui/Rozmowa.tsx`, `three/Rozmowa3D.tsx`) | tak (odwrócone role) | działa (2.0.1): `engine/szatnia/prosby.ts` — zawodnik prosi trenera AI o minuty, pozycję lub rolę; menedżer rozpatruje tę samą prośbę w profilu zawodnika (`ui/szatnia/ProsbaDoMenedzera`) | — | 2.0.1 |
| Języki w szatni (`jezyki.ts`) | częściowo (koledzy obcokrajowcy) | brak | w szatni | 2.0.1 |
| Kapitanowie (`kapitanowie/`, `ui/KapitanowieWybor.tsx`) | tak | działa (2.0.1): `engine/szatnia/kapitan.ts` — głosowanie w szatni (wspólne dla obu trybów), status kapitański w zakładce „Szatnia” i w profilu | — | 2.0.1 |
| Życie klubu (`generatorZyciaKlubu/`, `ui/ZycieKlubu.tsx`) | częściowo | częściowo: działa w tle, decyzje dla menedżera zostają bez odpowiedzi | ludzie klubu z perspektywy zawodnika | 2.0.1 |
| Wydarzenia klubu: opłatek, plebiscyty (`wydarzeniaKlubu.ts`) | tak | częściowo (w tle) | wpisy w dzienniku | 2.0.6 |

## 14. Stadion 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Widok stadionu i zwiedzanie (`three/Stadion3DWidok.tsx`, `ui/WidokStadionu.tsx`, `three/zwiedzanie`, `ui/stadion2d`) | częściowo | brak | zwiedzanie i „mój stadion” | 2.0.6 |
| Stadion w meczu (`three/stadion3d.ts`, `trybuny3d.ts`, `otoczenieMeczu`, `sponsorzyStadionu3d.ts`) | tak | brak | razem z meczem | 2.0.3 |
| Budowy, projekt trybuny, układ trybun (`budowy.ts`, `budowaGra.ts`, `projektTrybuny.ts`, `ukladTrybun.ts`, `ui/Budowy.tsx`) | nie (decyzje klubu) | działa (w tle) | nie dotyczy | — |
| Reklamy stadionu (`reklamyStadionu/`) | nie (decyzje) | działa (w tle) | widoczne w meczu 3D | 2.0.3 |
| Ośrodek treningowy 3D (`osrodek/`, `three/BazaTreningowa3D.tsx`, `three/osrodek`) | tak (tu trenuje) | brak | baza treningowa z perspektywy zawodnika | 2.0.1 |
| Bezpieczeństwo imprez (`bezpieczenstwo.ts`) | nie | działa (w tle) | nie dotyczy | — |

## 15. Mecz na żywo i 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Mecz na żywo (`meczNaZywo.ts`, `ui/MeczNaZywo.tsx`, `karieraZawodnika/mecz.ts`) | tak | działa (2.0.3: „👁 Zagraj mecz” w dniu meczu — ten sam `MeczNaZywo` z `zawodnikId`; decyzje w kluczowych momentach rozlicza `meczNaZywo` regułami `silnikSymulacja/decyzje.ts`; wynik przez `s.meczLive` / `s.meczLivePuchar` → protokół → `statystykiLigowe`; ławka: „ostatnie 15 min”; karne pod presją) | — (menedżer: „👁 Śledź zawodnika” — te same funkcje) | 2.0.3 ✓ |
| Mecz 3D (`three/Mecz3D.tsx`, `three/ruch3d/sledzenie.ts`, `silnikSymulacja3d.ts`, `zawodnik3d.ts`, `modelPilkarza.ts`, `fizykaPilki.ts`, `zywePostacie`) | tak | działa (2.0.3: kamera zza pleców i z góry nad zawodnikiem, pierścień i znacznik nad śledzonym; ruch przez silnik ruchu 1.7) | — (te same kamery u menedżera) | 2.0.3 ✓ |
| Generator akcji: SFG, VAR, błędy (`generatorAkcji/`) | tak | działa (silnik w tle) | wykonawca SFG widoczny | 2.0.3 |
| Silnik symulacji i mecze tła (`silnikSymulacja/`, `mecz.ts`) | tak | działa | nic | — |
| Realizm meczu: ławka live, sędziowie live, analiza (`realizmMeczu/`) | tak | brak | razem z meczem | 2.0.3 |
| Taktyka, role i instrukcje (`taktyka.ts`, `generatorTaktyki/` w tym `role.ts`, `sfg.ts`, `odprawa.ts`) | tak | częściowo: asystent AUTO ustala skład; rola, instrukcje indywidualne i wykonawcy SFG są niewidoczne | pokazać rolę i SFG w „Decyzji trenera” (2.0.0); pełna odprawa w 2.0.1 | 2.0.0 |
| Sędziowie (`generatorSedziow/`, `obsadaSedziowska.ts`, `three/sedziowie3d.ts`) | tak | częściowo (obsada w tle, brak w raporcie) | sędzia w raporcie meczu | 2.0.0 |
| Derby (`derby.ts`) | tak | częściowo (wpływ w tle, raport bez oznaczenia) | oznaczenie derbów w meczach | 2.0.0 |
| Szybki mecz z menu (`ui/SzybkiMecz.tsx`) | nie (tryb poza karierą) | brak | nie dotyczy | — |
| Profil trenera rywala (`menu/ProfilTreneraRywala.tsx`) | nie | brak | nie dotyczy | — |

## 16. Transmisja i oprawa

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Transmisja i komentarz (`generatorTransmisji/`, `ui/transmisja/kadry`, `three/tv`) | tak (komentator mówi o zawodniku) | brak | razem z meczem | 2.0.3 |
| Oprawa TV i rozgrywek, grafika TV (`realizmMeczu/oprawaTV`, `oprawaRozgrywek`, `grafikaTV.ts`) | tak | brak | razem z meczem | 2.0.3 |
| Spiker zawodów (`spiker/`) | tak (zapowiedź nazwiska) | brak | razem z meczem | 2.0.3 |
| Hymn UEFA (`ui/hymnUefa.ts`) | tak | brak | razem z meczem UEFA | 2.0.3 |

## 17. Kibice

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Kibice, oprawy, flagi, przyśpiewki, zadyma (`kibice.ts`, `oprawy.ts`, `flagi.ts`, `flagiRealne.ts`, `przyspiewki.ts`, `zadyma.ts`, `generatorKibicow/`, `akcjeKatalog.ts`) | tak (przyśpiewka o zawodniku) | częściowo (w tle, niewidoczne) | widoczne z boiska | 2.0.3 |
| Popularność zawodnika wśród kibiców (`rozglos/kibice.ts`) | tak | działa (2.0.4): popularność 0–100 (mecze, gole, kadra, wywiady, sponsor), fan-klub zawodnika, przyśpiewki z nazwiskiem, reakcja kibiców na transfer do rywala (`derby.ts: jestDerby`) | — | 2.0.4 |
| Pamięć kibiców (`trudnosc/smaczki.ts: pamiecKibicow`) | częściowo | działa (na trenera AI) | wersja dla zawodnika | 2.0.4 |
| Ludzie świata: kibice (gniazdowy, ultrasi, stali), stewardzi i kierownik ochrony, policja, dziennikarze, fotoreporter, prezes, działacze, spiker (`ludzieSwiata/`, łatka 1.6.7) | tak: te same osoby w meczu, rozmowach i 3D, starzeją się co sezon | działa (`dalejDzien`, `nowySezon: ludzieNowySezon`, `ui/zapis`; parytet: `scripts/parytet-trybow` sekcja 17) | nic | — |
| Relacje kibiców pierwszych drużyn: zgody, układy, kosy (`kibiceRelacje/`, łatka 1.9) | tak: kategoria meczu, służby, reakcja trybun na transfer | działa (`sezon.ts: profilKibicowMeczu`, `rejestrTransferow.ts: reakcjaNaTransfer`, `ui/zapis`; sekcja 18) | nic | — |
| Trybuny: rozróby i kary, oprawy bez powtórzeń, wędrująca oprawa, sankcje UEFA (`trybunyKibicow/`, `ui/TrybunyKibicow.tsx`, łatka 1.10) | tak | działa (w tle przez `dalejDzien` i `nowySezon`; widok w karcie klubu w zakładce „Świat”; sekcja 19) | nic | — |

## 18. Sponsorzy i finanse

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Sponsorzy klubu (`generatorSponsorow/`, `ui/Sponsorzy.tsx`) | nie (decyzje klubu) | działa (w tle) | nie dotyczy | — |
| Sponsor osobisty zawodnika (`rozglos/sponsor.ts`) | tak | działa (2.0.4): oferty fikcyjnych marek z generatora korków i lokalnych sklepów, umowa z ratą, premiami (gol, powołanie), obowiązkami (sesje, wpisy), upomnieniami, karą i zerwaniem; pieniądze w portfelu `kontrakty/portfel.ts`; u menedżera decyduje agent zawodnika | — | 2.0.4 |
| Finanse klubu, księga, budżet zarządu (`generatorFinansow/`, `ksiegaFinansow/`, `budzetZarzadu.ts`, `ui/Finanse.tsx`, `RachunekSezonu`, `StrukturaBudzetu`) | nie | działa (w tle) | nie dotyczy | — |
| Finanse osobiste: pensja, premie, zwrot kosztów amatora (`kontrakty/portfel.ts`) | tak | działa (2.0.2): portfel zawodnika `engine/kontrakty/portfel.ts` — pensja za kolejkę, premie za gole i mecze, premia za podpis, zaległości gdy klub nie płaci; amator bez pensji | — | 2.0.2 |
| Sklep kibica: zarządzanie (`sklepKibica/`, `ui/sklepKibica`) | nie | działa (w tle) | nie dotyczy | — |
| Dotacja gminy (`zywySwiat.dotacjaGminy`) | nie | działa (w tle) | nie dotyczy | — |

## 19. Trening

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Trening klubowy: fokus, intensywność, mikrocykl (`trening.ts`, `generatorTreningu/`) | tak | działa (zajęcia drużyny naliczane, auto-fokus) | pokazać fokus trenera w „Tydzień” | 2.0.0 |
| Trening indywidualny 1:1 (`trening.ts: ustawTreningIndywidualny` oraz kopia `karieraZawodnika/trening.ts`) | tak | częściowo (własna kopia, bez limitu, z `Math.random`) | przepiąć na wspólny mechanizm z limitem | 2.0.0 |
| Nauka nowej pozycji (`trening.ts: ustawNaukePozycji`) | tak | brak | akcja w „Tydzień” | 2.0.0 |
| Trening na żywo 3D (`treningLive.ts`, `ui/TreningNaZywo.tsx`, `three/Cwiczenia3D.tsx`, `ui/trening/ZakladkiTreningu.tsx`) | tak | brak | trening z perspektywy zawodnika | 2.0.1 |
| Etapy szkolenia PZPN (`generatorTreningu/szkoleniePzpn`) | tak (akademia) | działa (w tle) | nic | — |

## 20. Akademia

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Akademia rozszerzona: szkoła, rodzina, testy motoryczne, wiek biologiczny, ścieżka rozwoju (`akademia/zawodnik.ts`, `akademia/tydzien.ts`) | tak | częściowo: `tydzienAkademii` działa na zawodniku w tle, nic nie jest widoczne | karta wychowanka (`ui/akademia/KartaWychowanka.tsx`) w profilu | 2.0.0 |
| Agenci podbierający juniorów (`akademia/umowy.ts: tydzienAgentow`) | tak | częściowo: działa, strażnik cofa skutki | agent jako wydarzenie i decyzja | 2.0.2 |
| Umowy akademii: umowa szkoleniowa, pierwszy kontrakt z ceremonią, rozmowa z rodzicami (`akademia/umowy.ts`) | tak | brak (KZ ma równoległe `kz.umowa`) | przepiąć `kz.umowa` na `akademia/umowy` | 2.0.2 |
| Certyfikacja i finanse akademii (`akademia/certyfikacja.ts`, `akademia/finanse.ts`) | nie (klub) | działa (w tle) | nie dotyczy (gwiazdki akademii w kreatorze: patrz duplikaty) | — |
| Ekran akademii (`ui/Akademia.tsx`, `ui/akademia/Widoki.tsx`) | częściowo (koledzy z rocznika) | brak | odczyt składu U-17 i U-19 | 2.0.0 |

## 21. Transfery i kontrakty

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Rynek transferowy (`transfery.ts`, `generatorRynku/`, `rynekGracza.ts`, `rynekTransferowy/`, `rynekRealia.ts`) | tak | działa (2.0.2): `engine/kontrakty/oferty.ts` — oferty z licytacji rynku (`chetniNaZawodnika`, `s.oferty`) trafiają do zawodnika; zgoda klubu (`kwotaAI`, `zgodaNaZmiane`), przejście `wykonajTransferAI`, świat idzie za zawodnikiem (`karieraZawodnika/rynek.ts`) | — | 2.0.2 |
| Kontrakt zawodowy (`swiat.ts: kontraktTyp, pensjaDla`) | tak | działa (2.0.2): `engine/kontrakty/przepisy.ts` + `warunki.ts` — amator / kontraktowy / zawodowy (od 16 lat, maks. 5 lat, niepełnoletni 3), te same reguły w negocjacjach menedżera | — | 2.0.2 |
| Wypożyczenia (`kontrakty/oferty.ts`) | tak | działa (2.0.2): `sezon.ts: wypozyczDoKlubu` przez `engine/kontrakty/oferty.ts`; powrót po sezonie `zakonczWypozyczenia` (strażnik przepuszcza) | — | 2.0.2 |
| Agent zawodnika (`z.agent`, `kontrakty/agent.ts`) | tak | działa (2.0.2): `engine/kontrakty/agent.ts` — wybór agenta (licencja FIFA albo bez), prowizja, skuteczność, umowa najwyżej 2 lata | — | 2.0.2 |
| Testy w innych klubach (`testy.ts`) | tak (amator) | działa (2.0.2): zaproszenia na testy w `engine/kontrakty/oferty.ts` (amator z niższej ligi; werdykt trenera → oferta) | — | 2.0.2 |
| Rejestr i historia transferów (`rejestrTransferow.ts`, `ui/HistoriaTransferow.tsx`) | tak | działa (2.0.2): przejścia przez `wykonajTransferAI` / `wypozyczDoKlubu` zapisują `rejestrTransferow.ts: zapiszTransfer` | — | 2.0.2 |
| Numer po transferze (`koszulkaTransferu.ts`) | tak | działa (2.0.2): `swiat.ts: nadajNumerNowemu` przy przejściu (ten sam mechanizm co u AI) | — | 2.0.2 |
| Klauzula odstępnego (`z.klauzula`, `kontrakty/oferty.ts`) | tak | działa (2.0.2): odstępne w kontrakcie zawodowym — `engine/kontrakty/oferty.ts` (klub płacący odstępne nie potrzebuje zgody) | — | 2.0.2 |
| Negocjacje (`ui/NegocjacjePanel.tsx`) | tak | działa (2.0.2): negocjacje w zakładce „Kontrakt” (`ui/zawodnik/KontraktZawodnika.tsx`) — pensja, długość, premie, odstępne, udział w transferze; ocena `kontrakty/warunki.ts` wspólna z `transfery.ts` | — | 2.0.2 |
| Wartość rynkowa (`swiat.wartosc`) | tak | działa | nic | — |
| Skauting (`skauting.ts`, `skautingZlecenia/`, `ui/SiecSkautow.tsx`, `ui/Scouting.tsx`) | częściowo (skauci obserwują zawodnika) | brak | „obserwują Cię skauci klubu X” | 2.0.2 |
| ITC (`extranet.ts`) | tak (przy wyjeździe za granicę) | brak | przy transferze zagranicznym | 2.0.2 |

## 22. Sztab

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Sztab i personel (`sztab.ts`, `generatorSztabu/`, `ui/Sztab.tsx`, `ui/sztab/PersonelKlubu.tsx`) | tak (fizjo, trener przygotowania, analityk) | częściowo (wpływa na rozwój i urazy w tle, niewidoczny) | ludzie sztabu z perspektywy zawodnika | 2.0.1 |
| Trener AI i decyzja o składzie (`karieraZawodnika/trener.ts`, `s.trener`) | tak | działa (2.0.1: seniorzy przez wspólne `engine/szatnia/decyzja.ts: decyzjaSkladu` — ten sam tekst co u menedżera; minuty, rola w sezonie, rotacja, obietnica) | realne zmiany trenera (dziś zablokowane, patrz ryzyka) | później |
| Profil trenera i charakter (`ui/ProfilTrenera.tsx`, `trenerProfil.ts`, `charakter.ts`) | tak (styl trenera AI) | brak | profil trenera w KZ | 2.0.1 |
| Kontrakt trenera, zarząd, cele zarządu (`ui/KontraktTrenera.tsx`, `celeZarzadu.ts`) | nie | działa, ale wymuszane przez `pilnujSwiata` | rozluźnić wymuszanie | 2.0.1 |
| Licencje trenerskie, oferty pracy (`licencje.ts`, `koniecKariery/poKarierze.ts`, `ofertyPracy.ts`, `ui/OfertyPracy.tsx`) | tak (po karierze) | działa (2.0.5: kursy PZPN UEFA C → B → A → Pro i B+A dla byłych zawodników, licencja, oferty pracy trenera — wspólne `koniecKariery/zasady.ts` z `licencje.ts: KURSY`) | — | 2.0.5 |

## 23. Zapis i ustawienia

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Autozapis, sloty, wczytanie (`ui/zapis.ts`, `ui/WczytajGre.tsx`) | tak | działa (osobne klucze `zawodnik-*`) | nic | — |
| Migracja zapisu (`karieraZawodnika/migracja.ts`) | tak | działa | nic | — |
| Eksport do pliku (`ui/ZapiszGre.tsx`) | tak | częściowo (import działa, eksportu z KZ brak) | podpiąć `ZapiszGre` | 2.0.0 |
| Ustawienia grafiki i motywu (`ui/Grafika.tsx`, `ds/autoJakosc.ts`, `leniwe/grafika.ts`, `motyw.ts` ze znakiem wodnym) | tak | brak (dostęp jest tylko w „Więcej” menedżera) | panel ustawień w KZ | 2.0.0 |
| Raport integralności (`ui/RaportIntegralnosci.tsx`) | nie (narzędzie diagnostyczne; tester KZ liczy `kz.odtworzenia`) | brak | nie dotyczy | — |

## 24. Poziomy trudności

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Poziom trudności (`trudnosc/`, `ui/trudnosc/WyborTrudnosci`) | tak | brak: kreator nie pyta, `trudnoscDzien` działa na trenera AI | trudność zawodnika: cierpliwość trenera, konkurencja, tempo rozwoju | 2.0.1 |
| Osiągnięcia (`osiagniecia.ts`, `ui/Osiagniecia.tsx`) | tak | brak dla zawodnika; osiągnięcia trenera naliczają się w zapisie KZ (`sezon.ts:1448`) | osobny zestaw osiągnięć zawodnika | 2.0.6 |
| Wyzwania i tryby (`wyzwania.ts`, `tryby.ts`, `ui/Wyzwania.tsx`) | częściowo | brak | scenariusze zawodnika | 2.0.6 |
| Hot-seat (`hotseat/`, `ui/GraWieloosobowa.tsx`, `ui/TuraHotseat.tsx`) | częściowo | brak | kilku zawodników na jednym urządzeniu | 2.0.6 |

## 25. UI i nawigacja

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Menu główne dwóch trybów (`ui/MenuGlowne.tsx`, `App.tsx`) | tak | działa | nic | — |
| Kreator zawodnika (`ui/zawodnik/KreatorZawodnika.tsx`) | tak | działa | wspólny wybór regionu (patrz Świat) | — |
| Ekran KZ z 5 zakładkami (`ui/zawodnik/KarieraZawodnika.tsx`) | tak | działa | nic | — |
| Boczny pasek na komputerze, skróty 1–6, swipe, chowany pasek (`App.tsx: BocznyPasek, PasekZakladek, ObszarZChowanymPaskiem, PrzejscieZakladki`) | tak | brak | ta sama rama nawigacji dla KZ | 2.0.0 |
| Nagłówek ze sceną 3D (`tlo3d/ScenaNaglowka.tsx`, `NaglowekKlubu`) | tak | brak | podpiąć | 2.0.0 |
| Klimat, motyw klubu, kurtyna przejść (`ds/klimat.ts`, `motyw.ts`, `App.tsx: motywKariery`) | tak | działa | nic | — |
| Hub „Więcej” (`ui/Wiecej.tsx`) | tak | brak odpowiednika | hub KZ z ekranami do odczytu (puchary, ligi, reprezentacje, przepisy, encyklopedia, muzyka, ustawienia, autorzy) | 2.0.0 |
| Panel dnia, karta dnia, przejście dnia (`ui/PanelDnia.tsx`, `ui/KartaDnia.tsx`, `ui/PrzejscieDnia.tsx`) | tak | częściowo (KZ ma własną funkcję `KartaDnia`, ta sama nazwa co plik `ui/KartaDnia.tsx`) | użyć wspólnych komponentów | 2.0.0 |
| Podsumowanie sezonu (`podsumowanie.ts`, `ui/PodsumowanieSezonu.tsx`) | tak | brak (tylko wpis w dzienniku) | plansze sezonu ligi oraz plansza zawodnika | 2.0.0 |
| Zdjęcie drużyny (`zdjeciaDruzyny.ts`, `ui/ZdjecieDruzyny.tsx: GaleriaZdjec`) | tak (jest na zdjęciu) | brak | podpiąć galerię | 2.0.0 |
| Karta kolekcjonerska i album (`karty.ts`, `ui/KartaKolekcjonerska.tsx`, `ui/AlbumKart.tsx`) | tak | brak | karta zawodnika w profilu | 2.0.0 |
| Biografia (`generatorKarier/`, `ui/BiografiaZawodnika.tsx`) | tak | częściowo: `zapewnijBiografie` generuje zawodnikowi zmyśloną przeszłość, niewidoczną i niespójną z kreatorem | biografia z danych kreatora i z kariery, podpiąć widok | 2.0.0 |
| Dziennik (`dziennik.ts`, `ui/Dziennik.tsx`) | tak | działa (własny `kz.dziennik`) | scalić z momentami kariery z `dziennik.ts` | 2.0.0 |
| Profil zawodnika menedżera (`ui/ProfilZawodnika.tsx`) | tak | częściowo (KZ ma własny profil) | reuse w trybie tylko do odczytu (bez akcji menedżera) | 2.0.0 |
| Autorzy zdjęć i licencje (`ui/AutorzyZdjec.tsx`) | tak (wymóg licencji) | brak w KZ | podpiąć | 2.0.0 |
| Samouczek (`ui/Samouczek.tsx`) | tak | brak | samouczek KZ | 2.0.6 |
| Edytory (`ui/EdytorZawodnika.tsx`, `ui/EdytorKlubu.tsx`) | częściowo | brak (słusznie: chroni przed oszukiwaniem) | ewentualnie jako opcja | 2.0.6 |
| Biuro trenera 3D w menu (`menu/BiuroTrenera3D.tsx`) | częściowo | brak | „pokój zawodnika” | 2.0.6 |
| Ekran ładowania i ciekawostki (`ui/EkranLadowania.tsx`, `menu/ciekawostkiLadowania.ts`) | tak | działa | nic | — |

## 26. Dźwięk i głos

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Muzyka (`ui/muzyka.ts`, `ui/Odtwarzacz.tsx`) | tak | częściowo (gra globalnie, w KZ nie ma odtwarzacza ani ustawień) | podpiąć `Odtwarzacz` | 2.0.0 |
| Ustawienia dźwięku (`ui/dzwiek/UstawieniaDzwieku.tsx`) | tak | brak | podpiąć | 2.0.0 |
| Dźwięki interfejsu (`ui/dzwiek/efekty.ts`, `muzyka.ts`) | tak | działa (przez wspólne komponenty) | nic | — |
| Dźwięk meczu, dźwięk przestrzenny (`dzwiek/dzwiekMeczu.ts`, `three/dzwiek.ts`, `leniwe/dzwiekPrzestrzenny.ts`) | tak | brak | razem z meczem | 2.0.3 |
| Głosy postaci i generator głosów (`ui/glosy/`, `three/glos.ts`) | tak (głos zawodnika i trenera) | brak | głos zawodnika w wywiadach | 2.0.4 |

## 27. Inne

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Reżyser wydarzeń (`generatorWydarzen/`, `ui/DecyzjeRezysera.tsx`) | częściowo (afery z udziałem zawodników) | częściowo: działa w tle, decyzje dla menedżera bez odpowiedzi | dramaturgia wokół zawodnika | 2.0.4 |
| Wydarzenia z życia zawodników (`generatorKarier: wydarzeniaZycia`) | tak | częściowo: zmieniają morale i formę zawodnika bez jego decyzji (`pilnujSwiata` usuwa tylko nieobecność) | decyzje życiowe gracza | 2.0.6 |
| Koniec kariery: emerytura (`koniecKariery/decyzja.ts: ocenaKonca`, `sezon.ts: konczyKariere`) | tak | działa (2.0.5: jedna ocena — wiek, kontuzje, forma, oferty, rodzina — dla AI i postaci gracza; propozycja zarządu, ceremonia i numer w `koniecKariery/ceremonia.ts`; strażnik nie przywraca zawodnika po końcu) | — | 2.0.5 |
| Przejście w trenera w tym samym świecie (`koniecKariery/przejscie.ts`, `sezon.ts: rozpocznijKariere`) | tak (domknięcie „jednej gry”) | działa (2.0.5: ta sama osoba — DNA, data urodzenia, wygląd z edytora, kariera piłkarska w profilu — obejmuje klub w karierze menedżera) | — | 2.0.5 |
| Legenda klubu, podsumowanie po karierze (`koniecKariery/podsumowanie.ts`) | tak | działa (2.0.5: statystyki, trofea, rekordy, oś czasu, galeria, miejsce w historii klubu — ten sam moduł dla emerytów świata) | — | 2.0.5 |
| Piłka kobieca w tle (`pilkaKobieca/`) | nie | działa (w tle) | nie dotyczy | — |
| Osoby generowane, odmiana, nazwy lig (`osobyGenerowane/`, `odmiana.ts`, `nazwaLigiTekst.ts`) | tak (teksty) | działa | nic | — |
| Teksty bez źródeł (`bezZrodel.ts`) | tak | częściowo: UI KZ pokazuje źródła przepisów (uchwały, paragrafy) i „Futbolowa Wycena (serwis fikcyjny)” | usunąć źródła z tekstów dla gracza | 2.0.0 |

---

## Łatka 2.0.1: wspólny moduł `engine/szatnia`

Wszystkie elementy szatni liczy jeden moduł, a oba tryby czytają je jednym selektorem `widokSzatni(s, zid)`. Widok to `ui/szatnia/PanelSzatni` w profilu zawodnika menedżera i w zakładce „Szatnia” kariery zawodnika. Kontrola parytetu jest w `scripts/latka201/tester.ts` (`parytet`).

| element | moduł | menedżer | zawodnik |
|---|---|---|---|
| decyzja o składzie, minuty, rotacja | `szatnia/decyzja.ts` (asystent AUTO, `dlaczegoNieGra`, `statystykiLigowe`) | profil zawodnika | „Szatnia”, decyzja trenera, raport dnia |
| prośby o minuty, pozycję, rolę i ich skutki | `szatnia/prosby.ts`, `szatnia/ustalenia.ts` | rozpatruje prośbę zawodnika | prosi trenera AI |
| morale, pewność siebie, presja | `szatnia/nastroj.ts` | profil | „Szatnia” |
| relacje w szatni, gesty | `szatnia/relacje.ts` | profil | „Szatnia” (gesty wobec kolegów) |
| kapitan i jego głosowanie | `szatnia/kapitan.ts` (na `kapitanowie/`) | „Kapitanowie” → głosowanie | wynik i status |
| wykonawcy SFG | `szatnia/sfg.ts` (na `generatorTaktyki/sfg`, `sezon.wykonawca`) | profil | „Szatnia”, prośba o SFG |
| kartki i pauzy (PZPN 2026/27) | `szatnia/kartki.ts` (na `generatorDyscypliny/przepisy`, `zestawienieKartek`) | profil | „Szatnia” |
| cieszynki | `szatnia/cieszynki.ts` (DNA, `Mecz3D`) | profil | wybór w „Szatni”, wpis po golu |
| kamizelka GPS, monitoring | `szatnia/gps.ts` (na `generatorTreningu`) | profil | „Szatnia”, raport dnia treningowego |

## Łatka 2.0.1: wszystkie rozmowy przez wspólny generator (`engine/generatorRozmow`)

Każdy tekst rozmowy w obu trybach przechodzi przez jedną warstwę: `generatorRozmow/rejestr.ts` (`tekstRozmowy`, `linieRozmowy`) albo przez generator, który z niej korzysta (`szatnia.ts`, `przemowy.ts`, `sceny.ts`, `silnik.ts`, `konferencja.ts`). Każda scena ma ten sam układ: scena, otwarcie, treść z prawdziwymi faktami, reakcja, zamknięcie, z płcią mówiącego i adresata. Strażnik unikalności to `generatorRozmow/unikat.ts`. Trzyma 32-bitowe hasze pełnych tekstów w zapisie w zwartej postaci (`pamiecRozmow.uhB`: trójki haszy jako 16 znaków base64, `uhR`: 0–2 hasze w kolejce), FIFO do 100 000 tekstów (ok. 530 kB w najgorszym przypadku). Stary format `uh` jest migrowany przy pierwszym użyciu. Fałszywy alarm haszu kosztuje tylko ponowne losowanie. Przy kolizji generator losuje wariant od nowa, deterministycznie z ziarna zapisu; rama kontekstowa (miejsce, pora, pogoda, tabela, data) jest ostatnią deską ratunku. Skutki rozgrywki (morale, zarząd, kibice, motywacja) zostają w swoich modułach. Ujednolicony jest tylko tekst.

| system | moduł / wejście | menedżer | zawodnik |
|---|---|---|---|
| prośby do trenera, gesty, głosowanie na kapitana | `generatorRozmow/szatnia` ← `szatnia/prosby`, `relacje`, `kapitan` | prośba zawodnika w profilu (gracz decyduje), głosowanie | rozmowa z trenerem AI, gesty, głosowanie |
| rozmowy 1:1 (zawodnik, sztab, prezes, agent, lekarz, dziennikarz) | `generatorRozmow/silnik.rozpocznijRozmowe` (rejestr: `rozmowa1na1` / `sztab` / `zarzad` / `agent` / `media`) | Rozmowy | przez szatnię (wspólna pamięć rozmów) |
| szybka rozmowa z zawodnikiem | `rozmowy.zastosujRozmowe` → `sceny.rozmowaSzybka` (`rozmowaProsta`) | profil zawodnika | ta sama funkcja (tester) |
| szatnia przed meczem, mowa przed meczem | `przedmecz.rozmowySzatni`, `mowaPrzedMeczem` → `generatorRozmow/przemowy` | mecz na żywo → przed meczem | raport dnia meczowego: „🗣 Odprawa — trener AI” |
| mowa w przerwie | `meczNaZywo.mowaWPrzerwie` → `przemowy` (`m.mowaTekst`) | mecz na żywo → przerwa | ten sam generator (przemowa „przerwa”) |
| słowa po meczu | `przemowy` (rodzaj `po`) | — (konferencja pomeczowa) | raport dnia: „🗣 Po meczu — trener AI” |
| konferencje prasowe | `konferencje.pakiet` → `generatorRozmow/konferencja.ubierzKonferencje` z ziarnem zapisu, warianty losowane od nowa przy powtórce (`konferencja`) | ekran meczu | ta sama funkcja (tester); 2.0.3: wywiad zawodnika dla mediów po meczu na żywo (`generatorRozmow/meczZawodnika.wywiadDlaMediow`, system `media`) |
| zarząd: budżet, rozliczenia kwartalne | `budzetZarzadu` → `sceny.rozmowaZarzadu` (spotkanie z prezesem, ta sama osoba co w rozmowach 1:1) (`zarzad`) | biuro / skrzynka | ta sama funkcja (tester) |
| negocjacje ze sponsorem | `generatorSponsorow/negocjacje` → `sceny.rozmowaSponsora` (stały przedstawiciel marki) (`sponsor`) | finanse → sponsorzy | kontrakty reklamowe zawodnika: 2.0.3 |
| negocjacje kontraktów i transferów (2.0.2) | `generatorRozmow/kontrakty.rozmowaKontraktowa` (`negocjacje`) ← `transfery.ts`, `kontrakty/oferty.ts` | negocjacje transferowe, przedłużenia, sprzedaż | oferty dla zawodnika, przedłużenie, wypożyczenie, wolny zawodnik |
| agent zawodnika (2.0.2) | `rozmowaKontraktowa` (`agent`) ← `kontrakty/agent.ts`, kwestie agenta w negocjacjach | agent zawodnika przy stole negocjacji | podpisanie, rozstanie, wygaśnięcie umowy o reprezentację |
| testy (2.0.2) | `rozmowaKontraktowa` (`testy`) ← `testy.ts`, `poprawkiGracza/testy.ts` | testowani zawodnicy | zaproszenie, start, wynik testu, zgoda klubu |
| prezentacja (2.0.2) | `generatorRozmow/kontrakty.generatorPrezentacji` (`prezentacja`) ← `prezentacja.ts` | prezentacja nowego zawodnika | prezentacja zawodnika w nowym klubie |
| giełda plotek (2.0.2) | `rozmowaKontraktowa` (`gieldaPlotek`) ← `generatorRynku/plotki.ts` | rynek → plotki | plotki o zawodniku |
| spory w Izbie PZPN (2.0.2) | `rozmowaKontraktowa` (`izbaPzpn`) ← `kontrakty/spory.ts`, `wydzialGier.ts` | wnioski zawodników, zakaz transferów | wnioski zawodnika do izby |
| mecz z oczu zawodnika (2.0.3) | `generatorRozmow/meczZawodnika` (`meczZawodnika`): podpowiedzi trenera z ławki, okrzyki kolegów, wywiad przy linii ← `meczNaZywo` (głosy śledzonego), `karieraZawodnika/mecz.ts` | mecz 3D → „👁 Śledź zawodnika” (podpowiedzi do śledzonego) | mecz na żywo zawodnika: ławka, koledzy, wywiad po meczu |
| wywiad dla mediów i fizjo po meczu (2.0.3) | `meczZawodnika.wywiadDlaMediow` (`media`), `meczZawodnika.rozmowaZFizjo` (`sztab`) — każda kwestia osobno przez strażnika | konferencje (wspólny system `media`), rozmowy ze sztabem | raport meczu zawodnika: „📰 Wywiad dla mediów”, „🩺 Gabinet fizjoterapii” |

Testy: `scripts/latka201/test_rozmowy.ts` sprawdza szatnię (100 000 rozmów, para na 10 sezonów, płeć, determinizm, zapis). `scripts/latka201/test_systemy.ts` sprawdza każdy system osobno, wszystkie łącznie przez 10 sezonów w obu trybach, dni kariery zawodnika i parytet (licznik rejestru i importy).

**API dla 2.0.2 (negocjacje).** Każdą kwestię agenta lub dyrektora sportowego przepuść przez `tekstRozmowy(s, "negocjacje", \`${ofertaId}|${runda}\`, (proba) => tekstWariantu(proba))`. Wynik `.tekst` jest nowy w zapisie i deterministyczny. Dla list wypowiedzi jest `linieRozmowy`. Nie trzeba niczego dopisywać w zapisie: strażnik siedzi w `pamiecRozmow`.

**2.0.2 (zrobione).** Teksty kontraktów, transferów, agenta, testów, prezentacji, giełdy plotek i Izby PZPN składa `generatorRozmow/kontrakty.ts`: scena, otwarcie, treść z faktami (kwoty, kluby, lata), reakcja, zamknięcie, z płcią mówiącego i adresata oraz odmianą. Systemy `negocjacje`, `agent`, `testy`, `prezentacja`, `gieldaPlotek`, `izbaPzpn` są w rejestrze. Test: `scripts/latka202/tester.ts --rozmowy` (10 sezonów, oba tryby, 0 powtórek).

**Poza 2.0.1 (z powodem):**
- Wywiady zawodnika dla mediów i konferencja z jego punktu widzenia → zrobione w 2.0.3 (wywiad przy linii i dla mediów po meczu na żywo; pełny ekran mediów — 2.0.4).
- Rozmowy ze sztabem i fizjo w karierze zawodnika → zrobione w 2.0.3 (rozmowa z fizjoterapeutą po meczu na żywo, system `sztab`).
- Teksty świata (prasa, społeczność, kibice w `generatorSpolecznosci`, `generatorZywegoSwiata/prasa`) to wpisy świata, a nie rozmowy. Mają własne generatory z pamięcią; jeśli zajdzie potrzeba, przejście na rejestr w 2.0.4.

**2.0.4 (zrobione).** Teksty rozgłosu zawodnika (wpisy i komentarze kibiców w serwisie Kibicownik, własne wpisy, wywiady pomeczowe z czterema tonami odpowiedzi, wiadomości kadry, przyśpiewki z nazwiskiem, listy i upomnienia sponsorów) składa `generatorRozmow/rozglos.ts` przez `tekstRozmowy` (strażnik unikalności w zapisie). Systemy `kibice`, `media`, `kadra`, `sponsor` są w rejestrze. Test: `scripts/latka204/tester.ts` (3 sezony kariery zawodnika z akademii U-17 i z klasy A, sezon menedżera w Ekstraklasie i klasie A: 0 powtórek, korektor, parytet, determinizm).
- Wydarzenia klubu (`generatorWydarzen`, `generatorZyciaKlubu`) to decyzje z opisem, a nie dialog. Bez zmian.

## Zdublowana logika (kopie w `karieraZawodnika/` i `ui/zawodnik/`)

| # | Kopia w KZ | Istniejący wspólny moduł | Uwagi |
|---|---|---|---|
| 1 | `trener.ts: xiJuniorow` | `ligaJuniorow.ts: xiJun` (nieeksportowana) | Komentarz w kodzie wprost mówi „kopia logiki”. Zmiana w jednym miejscu rozjedzie decyzję trenera i symulację. Wyeksportować `xiJun`. |
| 2 | `trener.ts: decyzjaTrenera` (powody niedostępności), `dzien.ts: statusTekst` | `asystentPrzepisow.ts: dlaczegoNieGra`, `wymogiPrzedMeczem` | Dwa zestawy wyjaśnień „dlaczego nie gra”. |
| 3 | `trening.ts: zajeciaDodatkowe` (1:1) | `trening.ts` (engine): `ustawTreningIndywidualny`, `limitIndywidualnych`, `treningGracza`, `kontuzjaTreningowa`, `generatorTreningu/katalogUm` | KZ ma własny trening indywidualny bez limitu, obciążeń i ryzyka urazu, a do tego z `Math.random` (reszta silnika losuje deterministycznie). |
| 4 | `cele.ts: noweCeleSezonu, postepCelow` | `statystykiLigowe/plan.ts: propozycjeCelow, ustalPlan, postepPlanu, rozliczPlany` | Cele rozwoju zawodnika już istnieją w silniku. |
| 5 | `statystyki.ts`: `kz.biezace`, `kz.historia`, `suma` | `statystykiLigowe/odczyt.ts: segmentySezonu, statySezonu, statyKariery, wierszeKariery`, `statyKlubowe.ts`, `z.kariera` | Dwa źródła prawdy dla tych samych liczb. Rejestr KZ liczy różnice liczników silnika, więc rozjazd w meczach nieobjętych hakiem (sparing, Superpuchar, kadra, rezerwy) jest gwarantowany. |
| 6 | `dzien.ts: udzialZProtokolu` (minuty z protokołu) | `statystykiLigowe/rejestr.ts: minutyDruzyny`, `mlodziezowiec20/` („prawdziwe minuty”) | Minuty liczone trzecim sposobem. |
| 7 | `dzien.ts: meczeSeniorow, wynikMeczu` (szuka wyniku po wszystkich ligach) | `kartaMeczu.ts`, `ui/mecz/Relacja.tsx`, `statystykiLigowe/rejestr.ts: kodMeczu` | |
| 8 | `selektory.ts: najblizszeMecze` | `statystykiLigowe/kartki.ts: najblizszeMecze(s, klubId)`, `kartaMeczu.ts` | Ta sama nazwa, inna sygnatura. |
| 9 | `selektory.ts: profilZawodnika` (przedział potencjału, forma, status) | `ui/ProfilZawodnika.tsx`, skauting (zakres potencjału), `statystykiLigowe/odczyt.ts: opisFormy` | Inny algorytm przedziału potencjału niż w skautingu menedżera (warto ujednolicić). |
| 10 | `wspolne.ts: dzisData` (`dataGry`) | `dzien.ts: dataBiezaca` (`dzisiaj(s).data`) | Inne źródło daty „dziś”; możliwy rozjazd w tygodniach przerwy (`tydzienPrzerwy`). |
| 11 | `wspolne.ts: fmtData, isoData` | `dzien.ts: fmtData` (ta sama nazwa, inny format), `ui/format.ts` | Kolizja nazwy. |
| 12 | `wspolne.ts: wpisDziennika` i `kz.dziennik`, `kz.debiutSeniorzy` | `dziennik.ts: zapiszMoment, momentyDziennika` (dziennik kariery z debiutem i momentami), `ui/Dziennik.tsx` | Dwa dzienniki kariery. |
| 13 | `kreator.ts: wiekZDaty` | `swiat.ts: wiekNaStartSezonu`, `urodziny/` | Wrapper z własnym parsowaniem daty. |
| 14 | `kreator.ts: poziomAkademii` (wzór z `renoma`) | `akademia/stan.ts` i `akademia/certyfikacja.ts` (gwiazdki akademii) | Kreator pokazuje inną ocenę akademii niż ekran Akademii. |
| 15 | `kreator.ts: litKlasy, poziomMaxAkademii` (regex „Klasa A/B/C”) | `nazwaLigiTekst.ts`, `regiony.ts`, `generatorAwansowSpadkow/`, `ligaJuniorow.ts` (zespoły juniorów od klasy A) | Kruche: zależy od tekstu nazwy ligi. |
| 16 | `kreator.ts: numerAkademiiDomyslny` | `swiat.ts: nadajNumerNowemu` (numery wg pozycji), `koszulkaTransferu.ts` | |
| 17 | `przepisy.ts: PRZEPISY, WIEK_SENIORA, WIEK_KONCA_AKADEMII` | `przepisyPzpn/`, `realia5.ts`, `mecz.ts: dostepny` (16 lat), `juniorzy.ts` (19 lat), `akademia/umowy.ts` (umowa szkoleniowa, kontrakt małoletniego do 3 lat, RSTP art. 18) | Magiczne liczby skopiowane; przepisy oznaczają „umowę szkoleniową” jako NIEZWERYFIKOWANĄ, choć `akademia/umowy.ts` ma `podpiszUmoweSzkoleniowa`. |
| 18 | `kz.umowa` (typ, od, do, opis) i `kz.numerAkademii` | `Zawodnik.kontraktTyp/kontraktDo/pensja`, `akademia/umowy.ts: maKontraktAkademii`, `Zawodnik.numer` | Równoległy stan umowy i numeru. |
| 19 | `trener.ts: powolanieZAkademii` (awaryjne dopisanie) | `juniorzy.ts: promujJuniora`, `kadryLimity/` | Awaryjna ścieżka omija limity i zgłoszenie. |
| 20 | `straznik.ts: przeniesDoKlubu` | `sezon.ts: rozpocznijKariere` (zmiana pracy trenera), `transfery.ts`, `swiat.ts: przejscieDoKlubu` | Transfer zawodnika udaje zmianę pracy menedżera (patrz ryzyka). |
| 21 | `dzien.ts: doNastepnegoMeczu` | `dzien.ts: doMeczu, przewin` | Trzecia pętla przewijania. |
| 22 | `dzien.ts: pilnujSwiata` (zarząd ≥ 35, kontrakt trenera, `zwolniony = false`) | `trudnosc/`, `celeZarzadu.ts`, `sezon.ts` (zwolnienia) | Łata zamiast trybu w module. |
| 23 | `ui/zawodnik/RaportMeczuZawodnika.tsx` | `ui/mecz/Relacja.tsx`, `ui/mecz/KartaMeczu.tsx`, `ds/ekranyGry: TablicaMeczu` | |
| 24 | `ui/zawodnik/KarieraZawodnika.tsx`: `KartaDnia`, `Tydzien`, `MojZawodnik`, pasek „Dalej” | `ui/KartaDnia.tsx`, `ui/PanelDnia.tsx`, `ui/KalendarzMiesiac.tsx`, `ui/ProfilZawodnika.tsx`, `ui/Pulpit.tsx` | Kolizja nazwy `KartaDnia`. |
| 25 | `ui/zawodnik/KreatorZawodnika.tsx`: wybór ścieżki z listy | `ui/WyborRegionu.tsx`, `ui/MapaWojewodztwa.tsx`, `ui/NowaGra.tsx` | |
| 26 | `selektory.ts: wolneNumery` | `swiat.ts: zmienNumer, uzupelnijNumery` (numery zastrzeżone) | Częściowo ta sama logika zajętości numerów. |

### Stan duplikatów po 2.0.0 (usunięte = kod KZ woła wspólny moduł)

| # | Stan | Jak |
|---|---|---|
| 1 | usunięte | `ligaJuniorow.ts: xiJun` wyeksportowana; `trener.ts` woła ją bezpośrednio (brak `xiJuniorow`) |
| 2 | usunięte | `decyzjaTrenera` bierze tytuł i wyjaśnienie z `asystentPrzepisow.dlaczegoNieGra` (bez podstawy prawnej w UI) |
| 3 | usunięte | trening 1:1 = plan indywidualny generatora treningów (`generatorTreningu/indywidualne.ts: ustawPlanIndywidualny, indywidualneDnia`; limit sztabu `limitPlanow`, losowość deterministyczna, ryzyko urazu `trening.ts: kontuzjaTreningowa` + `losZ`); seniorzy rozliczani we wspólnym dniu treningowym, juniorzy tą samą funkcją po zajęciach akademii |
| 4 | usunięte (seniorzy) | cele seniora = IPR `statystykiLigowe/plan.ts` (`propozycjeCelow`, `ustalPlan`, `postepPlanu`, rozliczenie `rozliczPlany`); akademia: cele ligi juniorów zostają, bo IPR liczy tylko ligę seniorów → IPR juniorów 2.0.1 |
| 5 | usunięte | sumy sezonu i kariery: `statystykiLigowe` (`segmentySezonu`, `wierszeKariery` — wszystkie rozgrywki) i liczniki ligi juniorów (`z.jun`, `z.junKariera`); `kz.mecze` to tylko dziennik meczów do raportów |
| 6, 7 | częściowo | protokół meczu nadal czytany w `udzialZProtokolu` tylko do raportu dnia (dwa mecze jednego dnia); liczby — patrz 5 → 2.0.3 (mecz z oczu zawodnika: `kartaMeczu`) |
| 8, 9 | do zrobienia | 2.0.1 (karta zawodnika menedżera w trybie odczytu) |
| 10 | usunięte | `dzisData = dataBiezaca` (engine/dzien.ts) |
| 11 | usunięte | `isoData = planDnia.kluczDnia`; format dd.mm.rrrr nazwany `dataWpisu` (bez kolizji z `dzien.ts: fmtData`) |
| 12 | usunięte | dziennik zawodnika = `dziennik.ts: zapiszMoment` (klucz „kz|n”, debiut = moment „debiut”); w KZ momenty trenera AI i kronika klubu nie trafiają do dziennika gracza |
| 13–16 | do zrobienia | 2.0.6 (smaczki kreatora: wiek z `urodziny/`, gwiazdki akademii z `akademia/certyfikacja.ts`, numer z `nadajNumerNowemu`) |
| 17 | częściowo | `WIEK_SENIORA`/`WIEK_KONCA_AKADEMII` = stałe silnika (`mecz.ts: WIEK_GRY_SENIORA`, `juniorzy.ts: WIEK_MAKS_JUNIORA`); umowa szkoleniowa wpisywana w `akademia/umowy.ts: podpiszUmoweSzkoleniowa`; teksty przepisów przez `bezZrodel` |
| 18 | częściowo | j.w.; równoległy `kz.umowa` (opis) zostaje do 2.0.2 (kontrakty) |
| 19 | usunięte | brak awaryjnego dopisania: przy pełnej kadrze klub robi miejsce jak każdy klub AI (`kadryLimity/ai.ts: porzadkujKadreAI`), potem `promujJuniora`; inaczej punkt zaczepienia `hakTransferu` |
| 20 | usunięte | `przeniesDoKlubu` nie woła `rozpocznijKariere` i nie kasuje akademii: zmienia tylko drużynę w klubie; zmiana klubu = `hakTransferu` (2.0.2) |
| 21 | uzasadnione | pętla „do meczu” to kolejne wywołania wspólnego `dalejDzien` (przez `dalejDzienZawodnika`), bo każdy dzień daje raport zawodnika; świat liczy się identycznie; przewijanie „do daty” → 2.0.1 |
| 22 | usunięte | `pilnujSwiata` bez ochron: zarząd ocenia normalnie, trener AI przyjmuje propozycję przedłużenia (`przyjmijPropozycjeTrenera`), zwolniony → `data/trenerzy.ts: zwolnijTreneraAI` (następca jak w każdym klubie AI), osiągnięcia trenera (`osiagniecia.ts`) wyłączone w KZ |
| 23–26 | do zrobienia | 2.0.1–2.0.3 (ekrany menedżera w trybie odczytu, mecz z oczu zawodnika) |
| nowe | wspólne | kreator wyglądu zawodnika (`ui/zawodnik/KreatorWygladu`, `engine/tworzenieZawodnika`) w obu trybach; kreator klubu (`ui/KreatorKlubu`, `ui/klub/*`, `engine/tworzenieKlubu`, `engine/wlasnyKlub`) w ścieżce „Zacznij w swoim klubie”, lustro kreatora zawodnika na wspólnej ramie `ui/kreator/Ramka` |


### Stan podpięć 2.0.0 (76 wierszy z łatką 2.0.0)

„zrobione” = działa w 2.0.0 (w kolumnie łatki tabel powyżej zostaje historyczne „2.0.0”); pozostałe przesunięte do wskazanej łatki.
Razem — 2.0.1: 9, 2.0.2: 1, 2.0.3: 9, 2.0.4: 3, 2.0.6: 9, częściowo: 2, uzasadnione: 1, zrobione: 42.

| Element | Stan | Jak / dokąd |
|---|---|---|
| Awanse, spadki, baraże | 2.0.3 | mecz barażowy w rejestrze zawodnika razem z meczem z oczu zawodnika |
| Przegląd wszystkich lig | zrobione | zakładka „Świat” → „Wszystkie ligi” (`PrzegladLig` na kopii stanu) |
| Serwis „Wiadomości z kraju” | zrobione | „Świat” → „Wiadomości z kraju” (`SerwisKraj`, `PrasaKibice`, `Reprezentacja`) |
| Encyklopedia | zrobione | „Świat” → „Encyklopedia” |
| Branding lig, logo ligi | 2.0.6 | logo ligi w profilu i tabeli (smaczek) |
| Mapa województwa | 2.0.6 | wspólny wybór regionu w kreatorze (dziś lista klubów startowych + „Zacznij w swoim klubie” ze wspólnym kreatorem klubu) |
| Puchar Polski i puchary ZPN | zrobione (ekran) | „Świat” → „Puchar” (`PucharEkran`: drabinka i wyniki); osobny hak `relacjaPuchar` zostaje do 2.0.3 |
| Puchary europejskie | zrobione (ekran) | „Świat” → „Puchary europejskie” (`EuropejskiePuchary`) |
| Superpuchar | 2.0.3 | Superpuchar jako mecz silnika ze składem — z meczem z oczu zawodnika |
| Puchar juniorów | 2.0.3 | mecze pucharu juniorów w rejestrze dnia (liczniki `z.jun` już je liczą — statystyki sezonu są kompletne) |
| Sparingi lato, zima i w sezonie | 2.0.3 | sparingi jako dni meczowe zawodnika |
| Ekran reprezentacji | zrobione | „Świat” → „Reprezentacje” (`EkranReprezentacji`, leniwy jak w menedżerze) |
| Skład akademii, liga juniorów U-17/U-19 | zrobione | `xiJun` wyeksportowana i wołana bezpośrednio (duplikat 1) |
| Powołanie z akademii | zrobione | bez awaryjnego dopisania; `porzadkujKadreAI` + `promujJuniora`, inaczej `hakTransferu` (duplikat 19) |
| Młodzieżowiec | 2.0.1 | powód „młodzieżowiec” w decyzji trenera (szatnia i trener) |
| Przepisy kariery zawodnika | częściowo | teksty przez `bezZrodel`; scalenie z `przepisyPzpn/` → 2.0.1 |
| Moduł i ekran „Przepisy PZPN” | zrobione (ekran) | „Świat” → „Przepisy i regulaminy” (`PrzepisyPzpn`); rozdział „status zawodnika” → 2.0.2 |
| Asystent przepisów „dlaczego nie gra” | zrobione | `decyzjaTrenera` używa `dlaczegoNieGra` (duplikat 2) |
| Limity kadr i zgłoszenie | zrobione | dopisywanie do kadry tylko mechanizmami kadr (duplikat 19) |
| Extranet, karta zawodnika, badania, ITC | 2.0.2 | karta zawodnika z Extranetu razem z kontraktami |
| Wydział Gier i dyscyplina | zrobione | „Świat” → „Wydział gier” (`WydzialGier`, `WydzialDyscypliny`) |
| Fair play | zrobione | zakładka „Tabela” to wspólna `Tabela` z klasyfikacją fair play |
| Sprawy związkowe | zrobione | „Świat” → „Sprawy związkowe” |
| Okres przygotowawczy: urlop, obóz, testy, sparingi | 2.0.1 | okres przygotowawczy w „Tydzień” (obóz, testy, urlop) z trenerem |
| Kalendarz miesiąca | zrobione | „Świat” → „Kalendarz” (`KalendarzMiesiac` na kopii — bez planu dnia menedżera) |
| Plan dnia drużyny | 2.0.1 | plan trenera w „Tydzień” |
| Przewijanie | uzasadnione | pętla „do meczu” = kolejne `dalejDzien` (duplikat 21); przewijanie do daty → 2.0.6 |
| Godzina meczu | zrobione | godzina meczu w „Tydzień” (tytuł dnia z `planTygodnia`: „Mecz ligowy · godz. …”) |
| Pogoda dnia | 2.0.6 | pogoda w „Tydzień” i w raporcie |
| Edytor wyglądu | zrobione | wspólny edytor wyglądu (`ui/zawodnik/KreatorWygladu`, `engine/tworzenieZawodnika`) w obu trybach |
| Twarz i portret 3D | zrobione | portret 3D w kreatorze (portret, twarz z bliska, sylwetka 3D) i w galerii „Jak wyglądałem” |
| Starzenie twarzy i ciała | zrobione | starzenie w portrecie i galerii (`generatorStarzenia`) |
| Karnacja | zrobione | karnacja w edytorze wyglądu (z DNA, do zmiany) |
| Komplety, kołnierze, ubiór wg pogody | zrobione (podgląd) | „Świat” → „Stroje” (`Stroje` klubu); koszulka z nazwiskiem → 2.0.6 |
| Naszywki rozgrywek | 2.0.6 | naszywki w podglądzie stroju |
| Reklamy na stroju | 2.0.6 | reklamy w podglądzie stroju |
| Korki i sprzęt osobisty | zrobione | `SprzetZawodnika` w profilu |
| Urazy w dniach i etapy powrotu | 2.0.3 | typ urazu i etapy powrotu w profilu (z raportem meczu i fizjo) |
| Obciążenia ACWR i wellness | częściowo | trening 1:1 ma ryzyko urazu (`kontuzjaTreningowa`) i limit; ACWR zawodnika → 2.0.1 |
| Urazy wzrostowe juniora | 2.0.1 | urazy wzrostowe na karcie wychowanka |
| Rejestr meczów zawodnika | zrobione | jedno źródło liczb: `statystykiLigowe` + liczniki ligi juniorów; `kz.mecze` tylko dziennik meczów (duplikat 5) |
| Statystyki ligowe: minuty wg rozgrywek, oceny, forma, kartki | zrobione | sezon i kariera z `odczyt.ts` (`segmentySezonu`, `wierszeKariery`) |
| Plany rozwoju | zrobione | cele seniora = IPR (`plan.ts`); akademia — cele ligi juniorów (IPR juniora → 2.0.1) |
| Liga w liczbach, raport dyrektora sportowego | zrobione | „liga w liczbach” — w zakładce „Tabela” (wspólna `Tabela`) |
| Wykresy zawodnika | zrobione | `PierscienOVR` w sekcji „Atrybuty” |
| Statystyki w barwach klubu | 2.0.6 | statystyki w barwach klubu |
| Relacja i karta meczu | 2.0.3 | `Relacja` i karta meczu — mecz z oczu zawodnika |
| Cele sezonu | zrobione | patrz plany rozwoju (IPR) |
| Nagrody indywidualne, galeria sław, medale | 2.0.4 | nagrody i galeria sław w profilu (media) |
| Historia kariery | zrobione | `HistoriaKariery` (z `z.kariera`) w profilu |
| Skrzynka wiadomości | 2.0.4 | filtrowany feed skrzynki w Dzienniku (media) |
| Prasa lokalna po meczu | zrobione | „Świat” → „Wiadomości z kraju” (`PrasaKibice`) |
| Taktyka, role i instrukcje | 2.0.3 | rola i instrukcje indywidualne w raporcie przedmeczowym |
| Sędziowie | 2.0.3 | sędzia w raporcie meczu |
| Derby | 2.0.3 | oznaczenie derbów w meczach |
| Trening klubowy: fokus, intensywność, mikrocykl | 2.0.1 | fokus trenera w „Tydzień” |
| Trening indywidualny 1:1 | zrobione | wspólny plan indywidualny z limitem i deterministyczną losowością (duplikat 3) |
| Nauka nowej pozycji | 2.0.1 | nauka nowej pozycji (rozmowa z trenerem) |
| Akademia rozszerzona: szkoła, rodzina, testy motoryczne, wiek biologiczny, ścieżka rozwoju | 2.0.1 | akademia rozszerzona na karcie wychowanka |
| Ekran akademii | zrobione | „Świat” → „Akademia” (U-17 i U-19, kopia stanu) |
| Eksport do pliku | zrobione | „Świat” → „Zapisz jako…” (`ZapiszGre`: slot, nowy, plik) |
| Ustawienia grafiki i motywu | zrobione | „Świat” → „Grafika” (`UstawieniaGrafiki` z hubu menedżera) |
| Boczny pasek na komputerze, skróty 1–6, swipe, chowany pasek | 2.0.6 | boczny pasek i skróty na komputerze |
| Nagłówek ze sceną 3D | 2.0.6 | nagłówek ze sceną 3D |
| Hub „Więcej” | zrobione | zakładka „Świat” (`ui/zawodnik/SwiatZawodnika.tsx`): 19 kafli, ekrany menedżera na kopii stanu, baner „tylko do odczytu” |
| Panel dnia, karta dnia, przejście dnia | 2.0.6 | wspólny panel i przejście dnia |
| Podsumowanie sezonu | 2.0.4 | plansze sezonu (z mediami) |
| Zdjęcie drużyny | zrobione | „Świat” → „Zdjęcia drużyny” |
| Karta kolekcjonerska i album | zrobione | `KartaKolekcjonerska` w profilu; „Świat” → „Album kart” |
| Biografia | 2.0.1 | biografia z danych kreatora |
| Dziennik | zrobione | `dziennik.ts: zapiszMoment` (duplikat 12) |
| Profil zawodnika menedżera | 2.0.1 | profil menedżera w trybie odczytu (karta, duplikaty 8–9) |
| Autorzy zdjęć i licencje | zrobione | „Świat” → „Licencje i autorzy zdjęć” |
| Muzyka | zrobione | „Świat” → „Muzyka i dźwięk” (`Odtwarzacz`) |
| Ustawienia dźwięku | zrobione | „Świat” → „Muzyka i dźwięk” (`UstawieniaDzwieku`) |
| Teksty bez źródeł | zrobione | `bezZrodel` w ekranach KZ (ryzyko 9) |

### Kreator klubu = lustro kreatora zawodnika (2.0.0)

Oba kreatory stoją na jednej ramie `ui/kreator/Ramka.tsx`: suwak, wybór, sekcje pól, panel podglądu z osią czasu,
gotowe ustawienia z cofnięciem, siatka propozycji, karta wpływu, lista błędów i pasek kroków. Poprawka w ramie zmienia oba kreatory.
Schemat pól ma wspólny typ `PoleKreatora` (`engine/tworzenieKlubu.ts`, a `wygladSchemat.PoleWygladu` to jego alias).
Kreator klubu to jeden komponent (`ui/KreatorKlubu.tsx` + `ui/klub/*`) w karierze menedżera (NowaGra → „Własny klub”)
i w karierze zawodnika („Zacznij w swoim klubie”). Sprawdza to `scripts/parytet-trybow/tester.ts`, sekcja 8.

| Kreator zawodnika | Kreator klubu |
|---|---|
| `ui/zawodnik/KreatorZawodnika.tsx`: kroki Start · Klub · Zawodnik · Twarz · Wygląd | `ui/KreatorKlubu.tsx`: kroki Start · Liga · Klub · Herb · Wygląd |
| Start: ścieżka (akademia U-17 / U-19 / amator / własny klub), `KartaWyboru` | Start: archetyp (wiejski, miejski, akademia, ambitny, robotniczy, kibicowski, „od zera z DNA”), `KartaWyboru` |
| Klub: wybór klubu startowego i numeru | Liga: wybór klubu, którego miejsce zajmuje nowy klub, albo dołączenie do klasy A–C (regulamin PZPN, `ligaOtwarta`) |
| Zawodnik: imię, nazwisko, data urodzenia, pozycja, noga, wzrost | Klub: nazwa (+ podpowiedź), skrót, miasto, rok założenia, stadion, przydomek, motto, grupa kibiców, historia |
| Twarz: `WyborTwarzy` (6 unikalnych DNA, „Pokaż inne”) | Herb: `WyborHerbu` (6 unikalnych DNA klubu, „Pokaż inne”), monogram, własny plik herbu |
| Wygląd: `EdytorWygladu` | Wygląd: `EdytorKlubu` |
| `useKreatorWygladu` (DNA → wartości bazowe, zmiany) | `useKreatorKlubu` (DNA klubu → wartości bazowe, zmiany) |
| `propozycjeTwarzy` (unikalne w świecie) | `propozycjeHerbow` (herb i barwy unikalne w lidze) |
| `POLA_WYGLADU`, 6 zakładek: Głowa · Twarz · Włosy · Ciało · Detale · Sprzęt | `polaKlubu`, 6 zakładek: Herb · Barwy · Stroje · Stadion · Tożsamość · Zarząd |
| `wartosciBazowe(dna, wzrost, wiek)` | `wartosciBazoweKlubu(dna, poziom, rywale)` |
| Gotowe: Losuj, Losuj twarz, Losuj ciało, Podobny do rodzica, Cofnij, Z DNA | Gotowe: Losuj, Losuj herb, Losuj barwy, W stylu regionu, Cofnij, Z DNA (+ archetypy na starcie) |
| Podgląd: Portret · Twarz z bliska · Sylwetka 3D | Podgląd: Herb · Strój na zawodniku 3D (domowy, wyjazdowy, trzeci, bramkarskie) · Stadion 3D |
| Oś czasu: wiek 18–50 (starzenie, `generatorStarzenia`) | Oś czasu: dziś, +5 … +50 lat (`etapKlubu`: rozbudowa trybun, dach, maszty, jubileusze, gwiazdki w herbie) |
| Suwaki (np. nos, waga, siwienie od) i wybory (fryzura, kolor…) | Suwaki (pojemność, gwiazdki, akademia) i wybory (kształt, podział, godło, wstęga, barwy, wzory strojów, murawa, trybuny…) |
| Wzrost / BMI (suwak w kroku Zawodnik) | Pojemność stadionu (suwak w zakresie szczebla, `zakresPojemnosci`) |
| `KartaWplywu` z `wplywWygladu` (łagodny wpływ budowy na grę) | `KartaWplywu` z `wplywKlubu` (budżet startowy, renoma, frekwencja, obiekty) |
| `walidujWyglad` + unikalne DNA | `walidujKlub`: nazwa i skrót bez duplikatów, brak marek i prawdziwych klubów, herb + barwy nie jak klub ligi, kontrast barw, rok 1880–sezon |
| `ListaBledow`, `PasekKrokow` „Rozpocznij karierę” | `ListaBledow`, `PasekKrokow` „⚽ Zakładamy klub!” |
| Zapis: `z.dna` + `z.wyglad` (`nadajWyglad`) | Zapis: `klub.projektKlubu {dna, v}` + `strojePola`, `herbProjekt`, `strojeBramkarskie` (`projektKlubu` → `stworzWlasnyKlub`) |
| Rejestr wyglądu po wczytaniu (`ustawWygladOsoby`) | Rejestr strojów i barw po wczytaniu (`zarejestrujBarwy` → `rejestrujStrojePola`, `rejestrujStrojeBramkarskie`) |

Elementy kreatora zawodnika, które nie mają odpowiednika w kreatorze klubu:

| Element zawodnika | Dlaczego nie ma odpowiednika w klubie |
|---|---|
| Data urodzenia i wiek z limitami ścieżki | Klub ma rok założenia (1880–sezon). Nie ma limitów wieku, bo regulamin nie ogranicza wieku klubu. |
| Pozycja, lepsza noga, numer na koszulce | To cechy piłkarza. Klub dostaje kadrę z generatora (`nowyZawodnik`), a każdego zawodnika można potem edytować wspólnym `EdytorZawodnika`. |
| „Twarz z bliska” (zbliżenie 3D) | Klub nie ma twarzy. Na tym miejscu jest „Strój na zawodniku 3D”: wszystkie komplety na postaci, obrót o 360°. |
| „Podobny do rodzica” (gotowe ustawienie) | Klub nie ma rodziców. Odpowiednik to „W stylu regionu”: barwy najczęstsze w lidze. |
| Unikalność DNA w całym świecie | Herb i barwy muszą być unikalne w lidze, a nazwa w całym świecie. W Polsce te same barwy ma wiele klubów w różnych regionach (biało-czerwone, biało-niebieskie), więc wymóg unikalności w całym świecie byłby nierealistyczny. |
| Starzenie twarzy i ciała z sezonu na sezon (zapis wyglądu na każdy sezon) | Oś czasu klubu to tylko podgląd możliwej drogi. Stadion w grze rozbudowuje się decyzjami (ekrany stadionu i finansów), a nie automatycznie. |

Tylko w kreatorze klubu: własny plik herbu (PNG). Zawodnik nie ma zdjęcia z pliku, bo twarz 3D musi się starzeć z DNA.

## Ryzyka

1. **Świat menedżera liczy się bez menedżera.** `dalejDzien` w KZ woła wszystkie moduły decyzyjne (sponsorzy, budowy, życie klubu, reżyser, sztab, finanse, konferencje, oferty pracy). Decyzje czekające na menedżera nigdy nie dostają odpowiedzi, a skrzynka puchnie (ratuje ją tylko `przytnijSkrzynke`). Do tego trofea, historia, osiągnięcia (`sezon.ts:1448`) i dziennik trenera AI zapisują się jako dorobek „gracza” w zapisie KZ.
2. **`pilnujSwiata` łamie zasadę „te same mechanizmy dla wszystkich” (`rownowaga/`).** Klub zawodnika ma nieusuwalnego trenera, zaufanie zarządu wymuszone na co najmniej 35 i przedłużany kontrakt trenera. Świat nie jest więc 1:1 z trybem menedżera.
3. **Strażnik jako łata.** `pilnujZawodnika` cofa skutki modułów świata: podebranie przez agenta, rynek, unikalne nazwiska, wypadnięcie z kadry, koniec kariery (`konczyKariere`). Każdy nowy moduł świata może po cichu ruszyć zawodnika; `kz.odtworzenia` to objaw. Zawodnik w praktyce nie może skończyć kariery.
4. **`przeniesDoKlubu` używa `rozpocznijKariere`.** Przy zmianie klubu silnik kasuje z `s.zawodnicy` wszystkich juniorów starego klubu (akademia przestaje istnieć), zeruje `s.niedostepni` i `s.powolaniKlubowi` oraz otwiera nowy wpis „kariery trenera”. W 2.0.2 (transfery) to zadziała jak zmiana pracy trenera, a nie jak transfer zawodnika.
5. **Rozjazd statystyk.** Rejestr KZ liczy różnice liczników tylko dla dnia ligowego, pucharu i dnia europejskiego. Sparingi, Superpuchar, puchar juniorów, mecze kadry i mecze rezerw w nim nie istnieją, a `statystykiLigowe` je zna, więc profil i statystyki ligowe pokażą różne liczby.
6. **Balans: trening 1:1 bez limitu.** Codziennie, ponad trening drużyny, bez monitoringu obciążeń i bez ryzyka urazu. Zawodnik gracza rozwija się szybciej niż rówieśnicy AI (rośnie przewaga w `porownanieZRowiesnikami`), a `Math.random` łamie deterministyczność.
7. **Biografia i wydarzenia życia.** `zapewnijBiografie` dopisuje zawodnikowi zmyśloną przeszłość niespójną z kreatorem, a `wydarzeniaZycia` zmienia jego morale i formę bez decyzji gracza.
8. **Awaryjne dopisanie do kadry** w `powolanieZAkademii` omija `kadryLimity` i zgłoszenie do rozgrywek. Możliwa sytuacja nieprawidłowa regulaminowo (zawodnik niezgłoszony gra w lidze).
9. **Teksty ze źródłami w UI** (uchwała 34/24/Z, paragrafy, „serwis fikcyjny”) są sprzeczne z zasadą `bezZrodel.ts` i `uczciwoscRozgrywek` („w grze bez numerów artykułów”).
10. **Daty.** `dzisData` (`dataGry`) różni się od `dataBiezaca` (`dzisiaj().data`). `fmtData` ma tę samą nazwę i dwa formaty. Możliwe złe daty w raportach w tygodniach przerwy.
11. **Wydajność.** `porownanieZRowiesnikami` skanuje wszystkich zawodników świata przy każdym renderze profilu. `xiJuniorow` i `skladJun` liczą się kilka razy na dzień. `kz.kopia` to pełna kopia zawodnika w każdym zapisie.
12. **Praca w toku w drzewie.** Niezacommitowane zmiany w `generatorStarzenia/*`, `wygladOsoby.ts` i `three/twarz3d.ts` dotyczą wyglądu w obu trybach. Inwentaryzacja dotyczy HEAD plus tych zmian; stan edytora wyglądu jest „częściowo”.
13. **Reuse ekranów menedżera.** `ProfilZawodnika`, `KalendarzMiesiac`, `PucharEkran`, `Akademia`, `Sztab` i inne zawierają akcje menedżera (wystaw na listę, rozmowa, plan dnia, kontrakt). Przy podpinaniu do KZ potrzebny jest tryb tylko do odczytu, inaczej gracz zawodnik dostanie uprawnienia menedżera.

### Stan ryzyk po 2.0.0

1. częściowo — osiągnięcia i dziennik trenera AI nie trafiają do gracza; trofea i historia klubu zostają jako dane świata (nie profil zawodnika).
2. usunięte — patrz duplikat 22.
3. częściowo — strażnik zostaje jako kontrola spójności zawodnika; koniec kariery tylko z wyboru gracza (2.0.5: brak ofert). Zawodnik gracza jest w `swiat.ts: chronieniZawodnicy`, więc porządkowanie kadr, rynek, emigracja i licytacje go nie ruszają (decyzje o nim — gracz, 2.0.2); test 27 sezonów (23→50 l.) sprawdza, że strażnik nie musi go odtwarzać.
4. usunięte — patrz duplikat 20.
5. usunięte — patrz duplikat 5.
6. usunięte — patrz duplikat 3.
7. do zrobienia — 2.0.1 (biografia z kreatora, wydarzenia życia jako decyzje).
8. usunięte — patrz duplikat 19.
9. usunięte w ekranach KZ — `bezZrodel` na tekstach przepisów, bez nazwy „serwisu” wyceny.
10. usunięte — patrz duplikaty 10, 11.
11. do zrobienia — 2.0.1.
12. nieaktualne — praca zacommitowana.
13. usunięte — ekrany menedżera w KZ (zakładka „Świat”, `Tabela` z profilami i klubami) dostają kopię stanu (`SwiatZawodnika.tsx: kopiaDoOdczytu`) i baner „tylko do odczytu”; tester parytetu (sekcja 7) pilnuje, że żaden z nich nie dostaje żywego stanu (poza zapisem do pliku i ustawieniami urządzenia).

---

## Podsumowanie liczbowe

Policzone skryptem z tabel powyżej: 204 elementy w 27 obszarach.

Stan inwentaryzacji 2.0.0. Scalenie łatek 1.6.7, 1.9 i 1.10 z 2.0.1 dopisało w obszarze 17 trzy wiersze „działa” (ludzie świata, relacje kibiców, trybuny); nie są wliczone do liczb poniżej.

**Stan w karierze zawodnika:**

| stan | liczba |
|---|---|
| działa (moduł wywoływany) | 64 |
| częściowo (liczy się w tle albo działa połowicznie, nie dociera do gracza) | 50 |
| brak | 90 |
| **razem** | **204** |

19 elementów nie dotyczy zawodnika (odpowiedź „nie”). 14 z nich i tak działa w tle świata; 3 mają łatkę, bo zmieniają się przy okazji innych łatek (kontrakt trenera i zarząd w 2.0.1, licencje i oferty pracy w 2.0.5).

**Proponowane łatki:**

| łatka | liczba |
|---|---|
| nic do zrobienia: działa | 32 |
| nic do zrobienia: nie dotyczy | 16 |
| **2.0.0** (proste podpięcie bez nowych ekranów, refaktor duplikatów) | **76** |
| 2.0.1 (szatnia i trener) | 16 |
| 2.0.2 (kontrakty i transfery) | 16 |
| 2.0.3 (mecz z oczu zawodnika) | 16 |
| 2.0.4 (kadra, media i sponsorzy) | 13 |
| 2.0.5 (koniec kariery) | 4 |
| 2.0.6 (smaczki) | 15 |
| **razem późniejsze łatki (2.0.1–2.0.6)** | **80** |
| **razem** | **204** |

Osobno: 26 duplikatów logiki (ich scalenie jest w większości ujęte w wierszach 2.0.0) i 13 ryzyk.
