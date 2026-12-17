# Parytet trybów: kariera menedżera ↔ kariera zawodnika (inwentaryzacja)

Stan po łatce **„Parytet A–Z”** (gałąź `claude/parytet-az`). Pierwsza inwentaryzacja powstała na 2.0.0 (HEAD `5be6b41`);
tabele poniżej mają już stan po A–Z i po scaleniu wydań 2.0.4, 2.0.5, 1.11.3 i 1.12: każdy wiersz jest „działa”, „nie dotyczy” (z powodem) albo „czeka na 1.10” (dwa wiersze kibiców).
Zasada: JEDEN SILNIK — kariera zawodnika woła te same moduły co kariera menedżera; różni się tylko to, KTO decyduje
(w KZ drużynę prowadzi trener AI: `meczNaZywo.ts: decydujeGracz` zwraca `false`, gdy `s.karieraZawodnika` istnieje).
Tester `scripts/parytet-trybow/tester.ts` sprawdza każdy wiersz (sekcje 5 i 15) i działanie (sekcja 16); `--tylko 15,16` uruchamia wybrane sekcje.

## Jak czytać tabelę

* **Stan w karierze zawodnika (KZ):**
  * **działa**: moduł jest wywoływany i jego wynik dociera do zawodnika (do rejestru, profilu albo ekranu KZ); w nawiasie punkt podpięcia (plik w backtickach — tester sprawdza, że istnieje i jest osiągalny z kodu KZ);
  * **nie dotyczy**: element należy wyłącznie do roli trenera lub do trybu z menu (powód w kolumnie „Co trzeba zrobić”);
  * **czeka na 1.10**: element zależy od łatki kibiców 1.10 — podpięcie nastąpi tam, bez kopii w KZ (wiersze 2.0.4, 2.0.5 i 1.12 są już „działa” — kod jest w bazie);
  * historycznie (2.0.0) były też stany „częściowo” i „brak” — po A–Z nie ma ich w tabelach (tester traktuje je jako błąd).
* Tło techniczne. `dalejDzienZawodnika` (`karieraZawodnika/dzien.ts`) woła pełne `dalejDzien`, więc **cały świat menedżera liczy się w KZ**. Trener AI to `s.trener`, a `s.mojKlub` to klub zawodnika. Natomiast UI KZ (`ui/zawodnik/KarieraZawodnika.tsx`) miało przed 2.0.0 tylko 5 zakładek: Profil, Tydzień, Mecze, Tabela, Dziennik (od 2.0.0 także „Świat” — patrz „Stan podpięć 2.0.0”). Ze wspólnego UI używa tylko `Tabela`, `Herb`, `Twarz` (2D) i komponentów `ds/`. Dlatego większość modułów ma stan „częściowo”: liczą się, ale gracz ich nie widzi.
* **Łatka:** „A–Z” = domknięte w łatce Parytet A–Z. 2.0.0 to proste podpięcie bez nowych ekranów (reuse istniejącego ekranu lub komponentu, selektor, refaktor). 2.0.1 to szatnia i trener. 2.0.2 to kontrakty i transfery. 2.0.3 to mecz z oczu zawodnika. 2.0.4 to kadra, media i sponsorzy. 2.0.5 to koniec kariery. 2.0.6 to smaczki. „—” oznacza, że nic nie trzeba robić (działa) albo że element nie dotyczy zawodnika.

---

## 1. Świat i ligi

| Element (plik / moduł) | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Generacja świata i ścieżki (`swiat.ts: nowaGra`, `generatorSwiata/`, `data/sciezki`) | tak: ten sam świat | działa (`swiatDlaKreatora` → `nowaGra`) | nic | — |
| Ligi, terminarz, tabela (`sezon.ts`, `ui/Tabela.tsx`) | tak | działa (zakładka „Tabela”) | nic | — |
| Awanse, spadki, baraże (`generatorAwansowSpadkow/`, `regulyZpn.ts`, `sezon.ts: przygotujBarazeGracza`) | tak: klub zawodnika awansuje lub spada | działa (baraże: ten sam `PanelBarazy` co na Pulpicie, wynik do rejestru zawodnika przez `zapiszMeczNaZywoZawodnika`; awans/spadek w dzienniku z wiadomości świata) | nic | A–Z |
| Przegląd wszystkich lig (`ui/PrzegladLig.tsx`) | tak (podgląd świata) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Wszystkie ligi”, kopia stanu) | nic | A–Z |
| Żywy świat, kadry AI, nowe kluby, reorganizacje (`aktualizacjaSwiata/`, `generatorZywegoSwiata/`, `generatorNowychKlubow/`, `reorganizacja.ts`) | częściowo (tło) | działa (w tle; strażnik `straznik.ts` cofa ingerencje w „Mojego zawodnika”) | nic, poza punktem o strażniku w sekcji ryzyk | — |
| Serwis „Wiadomości z kraju” (`serwisKraj.ts`, `ui/SerwisKraj.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Wiadomości z kraju”) | nic | A–Z |
| Encyklopedia (`ui/Encyklopedia.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Encyklopedia”) | nic | A–Z |
| Historia alternatywna (`generatorEpoki/`) | tło | działa | nic | — |
| Przynależność terytorialna, regiony (`generatorPrzynaleznosci/`, `regiony.ts`, `zpn.ts`) | tak (kreator: województwo) | działa | nic | — |
| Siła klubów, kalibracja, model wyniku (`silaKlubow.ts`, `kalibracja.ts`, `modelWyniku/`) | tło | działa | nic | — |
| Branding lig, logo ligi (`generatorBrandinguLig/`, `ui/LogoLigi.tsx`) | częściowo | działa (`LogoLigi` w meczu na żywo `ui/MeczNaZywo.tsx` i we wspólnej `Tabela`) | nic | A–Z |
| Mapa województwa (`ui/MapaWojewodztwa.tsx`, `ui/WyborRegionu.tsx`, `menu/Mapa3D.tsx`) | tak (wybór ścieżki startu) | działa (wybór województwa i podokręgu w kreatorze `ui/zawodnik/KreatorZawodnika.tsx` — te same ścieżki `data/sciezki` co w nowej grze menedżera; rejestracja zawodnika 1.12 `ui/zawodnik/KartaRejestracji.tsx`) | nic | A–Z / 1.12 |
| Własny klub (`wlasnyKlub.ts`, `tworzenieKlubu.ts`, `ui/KreatorKlubu.tsx`) | tak: „Zacznij w swoim klubie” | działa (ten sam kreator klubu, lustro kreatora zawodnika — patrz „Kreator klubu = lustro kreatora zawodnika”) | nic | 2.0.0 |

## 2. Puchary i UEFA

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Puchar Polski i puchary ZPN (`puchar.ts`, `ppZpn.ts`, `generatorPucharow/`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Puchar” i „Puchary kraju”; mecz pucharu na żywo przez `meczDniaNaZywo` w `engine/karieraZawodnika/dzien.ts`) | nic | A–Z |
| Puchary europejskie (`generatorPucharowEuropejskich/`, `europa.ts`, `ui/EuropejskiePuchary.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Puchary europejskie”, z losowaniem 3D) | nic | A–Z |
| Losowanie UEFA 3D (`three/LosowanieUefa3D.tsx`) | częściowo | działa (`ui/EuropejskiePuchary.tsx` → `three/LosowanieUefa3D` w „Świat” → „Puchary europejskie”) | nic | A–Z |
| Superpuchar (`superpucharNaZywo.ts`) | tak | działa (ten sam `PrzyciskSuperpucharu` we wspólnym `ui/PanelDnia.tsx` (zakładka „Kalendarz” `ui/zawodnik/KarieraZawodnika.tsx`); mecz na żywo, wynik do rejestru zawodnika) | nic | A–Z |
| Puchar juniorów (`ligaJuniorow.ts`, puchar U-19/U-17) | tak (akademia) | działa (liczniki `z.jun` z `ligaJuniorow.ts` — te same co u menedżera; statystyki sezonu juniora kompletne) | nic | A–Z |
| Sparingi lato, zima i w sezonie (`sparingRelacja.ts`, `okres.ts`, `generatorOkresuPrzygotowawczego/`, `ui/ZaproszeniaSparingu.tsx`) | tak | działa (`okres.ts: planujSparingiTreneraAI` — trener AI planuje sparingi; protokół z kadrą meczu `sparingRelacja.ts`; dzień sparingu w `engine/karieraZawodnika/dzien.ts`: `meczSparingu`) | nic | A–Z |
| Ceremonie mistrza i pucharu (`ui/CeremoniaMistrza.tsx`, `CeremoniaPucharu3D.tsx`, `three/Trofea3D.tsx`) | tak: zawodnik podnosi puchar | działa (`ui/Tabela.tsx` → `CeremoniaMistrza` we wspólnej zakładce „Tabela”; ceremonia pucharu w meczu na żywo) | nic | A–Z |
| Propozycje klubów UEFA dla klubu (`klubyUefa/`) | nie (sprawa klubu) | działa (w tle) | nie dotyczy | — |

## 3. Kadry (reprezentacje)

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Powołania do kadr PZPN U-15 do A (`generatorReprezentacji/` w tym `pula.ts: kandydaci`, `reprezentacje.ts`, `reprezentacjeKlubu/`) | tak | działa (powołanie: wpis w dzienniku `engine/karieraZawodnika/dzien.ts` z wiadomości świata, bieżące powołanie i mecze kadry w „Gablocie” profilu `ui/zawodnik/KarieraZawodnika.tsx`; ekran kadr w „Świat”) | nic | A–Z |
| Ekran reprezentacji (`ui/reprezentacje/EkranReprezentacji`, `ui/Reprezentacja.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Reprezentacje”, leniwy `EkranReprezentacji`) | nic | A–Z |
| Świat reprezentacji FIFA (`generatorSwiataReprezentacji/`) | tło | działa | nic | — |
| Kadra wojewódzka, Puchar Kadr (`generatorTalentow/` z `z.tal` „kw”, `akademia/tydzien.ts: pucharKadr`) | tak (junior) | działa (karta wychowanka `ui/akademia/KartaWychowanka.tsx` w profilu juniora `ui/zawodnik/KarieraZawodnika.tsx`; powołania w dzienniku) | nic | A–Z |
| Naszywki reprezentacji (`naszywkiReprezentacji/`) | tak (gdy gra w kadrze) | działa (`ui/reprezentacje/EkranReprezentacji.tsx` w „Świat” → „Reprezentacje”) | nic | A–Z |
| Szybki mecz reprezentacji (`ui/SzybkiMeczReprezentacji.tsx`) | nie (tryb poza karierą) | nie dotyczy | tryb z menu dla menedżera (szybka gra), poza karierą zawodnika | — |

## 4. Juniorzy i rezerwy

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Skład akademii, liga juniorów U-17/U-19 (`juniorzy.ts`, `ligaJuniorow.ts`) | tak | działa (XI, mecze, nota z `z.jun`, `najblizszeMeczeJun`) | usunąć kopię `xiJun` (patrz sekcja „Zdublowana logika”) | 2.0.0 |
| Powołanie z akademii (`juniorzy.ts: promujJuniora`, `karieraZawodnika/trener.ts: powolanieZAkademii`) | tak | działa | usunąć awaryjne dopisanie do kadry ponad limit (omija `kadryLimity`) | 2.0.0 |
| Rezerwy (`rezerwy.ts`, `rezerwyKlubu/`, `ui/rezerwy/EkranRezerw`) | tak (senior może zejść do II zespołu) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Rezerwy” (`ui/rezerwy/EkranRezerw`); zejście do rezerw decyduje asystent `rezerwyKlubu/gracz.ts` jak u menedżera, informacja w dzienniku) | nic | A–Z |
| Młodzieżowiec (`mlodziezowiec20/`, `swiat.jestMlodziezowcem`) | tak (bardzo częste w niższych ligach) | działa (powód w decyzji trenera: `karieraZawodnika/trener.ts` → `mlodziezowiec20: postepM20`) | nic | A–Z |
| Generator talentów (`generatorTalentow/`) | tak (tło) | działa | nic | — |

## 5. Przepisy

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Przepisy kariery zawodnika (`karieraZawodnika/przepisy.ts`) | tak | działa (zakładka „Dziennik”) | scalić z `przepisyPzpn/` (duplikat); usunąć źródła i paragrafy z tekstów dla gracza (zasada `bezZrodel.ts`, `uczciwoscRozgrywek`) | 2.0.0 |
| Moduł i ekran „Przepisy PZPN” (`przepisyPzpn/`, `ui/przepisy/PrzepisyPzpn`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Przepisy i regulaminy”, leniwy `PrzepisyPzpn`) | nic | A–Z |
| Asystent przepisów „dlaczego nie gra” (`asystentPrzepisow.ts: dlaczegoNieGra`) | tak | działa (`karieraZawodnika/trener.ts: decyzjaTrenera` → `asystentPrzepisow.ts: dlaczegoNieGra`) | nic | A–Z |
| Limity kadr i zgłoszenie (`kadryLimity/`, `zgloszenie.ts`) | tak | działa (`karieraZawodnika/trener.ts: powolanieZAkademii` → `kadryLimity/ai: porzadkujKadreAI` + `promujJuniora`) | nic | A–Z |
| Extranet, karta zawodnika, badania, ITC (`extranet.ts`, `pzpnCykl.ts`, `ui/Extranet.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Extranet” — karta zawodnika, badania); ITC przy transferze — czeka na 2.0.4 | nic | A–Z |
| Wydział Gier i dyscyplina (`wydzialGier.ts`, `generatorDyscypliny/`, `ui/WydzialDyscypliny.tsx`, `ui/WydzialGier.tsx`) | tak (kartki, pauzy, kary) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Wydział gier” — `WydzialGier`, `WydzialDyscypliny`) | nic | A–Z |
| Fair play (`fairPlay/`, `ui/TabelaFairPlay.tsx`) | częściowo | działa (w tle) | opcjonalnie tabela w zakładce „Tabela” | 2.0.0 |
| Zasady zmian (`zmiany.ts`) | tak (w meczu) | działa (silnik) | nic | — |
| Realia i urealnienia (`realia.ts`, `realia5.ts`, `lista2Reszta/`, `uczciwoscRozgrywek/`) | tło | działa | nic | — |
| Sprawy związkowe (`ui/SprawyZwiazkowe.tsx`) | częściowo | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Sprawy związkowe”) | nic | A–Z |
| Licencja klubu (`licencjaKlubu.ts`) | nie (klub) | działa (w tle) | nie dotyczy | — |

## 6. Kalendarz

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Dzień po dniu, plan tygodnia (`dzien.ts: dalejDzien, planTygodnia`) | tak | działa | nic | — |
| Przerwy FIFA (`dzien.ts: tygodniePrzerwyPrzedKolejka`, `kalendarz.ts`) | tak | działa | nic | — |
| Okres przygotowawczy: urlop, obóz, testy, sparingi (`okres.ts`, `generatorOkresuPrzygotowawczego/`, `ui/PanelOkresu.tsx`, `ui/SekcjeOkresu.tsx`) | tak | działa (wspólny `ui/PanelOkresu.tsx` + `ui/SekcjeOkresu.tsx` (odczyt na kopii) w „Kalendarz” `ui/zawodnik/KarieraZawodnika.tsx`; sparingi trenera AI) | nic | A–Z |
| Kalendarz miesiąca (`ui/KalendarzMiesiac.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Kalendarz”, `KalendarzMiesiac`) | nic | A–Z |
| Plan dnia drużyny (`planDnia.ts`) | częściowo (ustala trener) | działa (domyślnie; zajęcia zawodnika są osobno w `kz.planDni`) | nic (karta dnia wspólnego kalendarza pokazuje „Plan drużyny (ustala trener)”) | 2.0.0 |
| Przewijanie (`dzien.ts: przewin, doMeczu`, `ui/Przewijanie.tsx`) | tak | działa (`dzien.ts: dalejDzien` — „Do meczu” to kolejne dni silnika; przewijanie do daty to narzędzie menedżera) | nic | A–Z |
| Godzina meczu (`zywySwiat.godzinaMeczu`) | tak | działa (`planDnia.ts: planTygodnia` — tytuł dnia „Mecz ligowy · godz. …” we wspólnym `PanelDnia` (zakładka „Kalendarz”)) | nic | A–Z |
| Urodziny i wiek z daty (`urodziny/`, `dodatkiDnia.ts`) | tak | działa (wiek) | wpis i życzenia w dzienniku | 2.0.6 |

## 7. Pogoda

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Pogoda dnia (`pogoda/`, `generatorPogody/`) | tak | działa (`pogoda.ts: pogodaDniaKlubu` w karcie każdego dnia wspólnego kalendarza (`ui/KartaDnia.tsx`, oba tryby)) | nic | A–Z |
| Pogoda w meczu na żywo, światło 3D (`realizmMeczu/pogodaLive.ts`, `three/pogodaSwiatlo`) | tak | działa (`ui/MeczNaZywo.tsx` — ten sam mecz na żywo w KZ: pogoda, światło 3D) | nic | A–Z |
| Murawa (`murawa/`) | częściowo (stan boiska w meczu) | działa (w tle) | opis boiska w meczu; zarządzanie murawą nie dotyczy | 2.0.3 |

## 8. Twarze, DNA i starzenie

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Portret 2D w stroju klubu (`ui/Twarz.tsx: TwarzZawodnika`) | tak | działa | nic | — |
| Propozycje twarzy z unikalnym DNA (`dna.ts`, `kreator.ts: propozycjeTwarzy`) | tak | działa | nic | — |
| Edytor wyglądu (`wygladOsoby.ts`, niezacommitowany, „wspólny dla obu trybów”) | tak | działa (`ui/zawodnik/EdytorWygladu.tsx`, `ui/zawodnik/KreatorWygladu.tsx`, `wygladOsoby.ts`) | nic | A–Z |
| Twarz i portret 3D (`three/twarz3d.ts`, `leniwe/twarz3d.ts`, `three/twarzModelu.ts`) | tak | działa (`ui/zawodnik/EdytorWygladu.tsx` — portret 3D w kreatorze i edytorze; `ui/ProfilZawodnika.tsx` w „Pełna karta”) | nic | A–Z |
| Starzenie twarzy i ciała (`generatorStarzenia/`) | tak | działa (`generatorStarzenia/` przez portret i „Pełną kartę” `ui/ProfilZawodnika.tsx`) | nic | A–Z |
| Budowa ciała (`budowa.ts`, `budowaGra.ts`) | tak | działa (waga uzupełniana, wzrost juniora rośnie) | nic | — |
| Karnacja (`karnacja.ts`) | tak | działa (`ui/zawodnik/wygladSchemat.ts` — wybór w edytorze wyglądu, z DNA) | nic | A–Z |
| Włosy i tatuaże 3D (`three/wlosy`, `three/tatuaze3d.ts`) | tak | działa (fryzura, długość, kolor i tatuaże w edytorze wyglądu `ui/zawodnik/wygladSchemat.ts`; render `three/tatuaze3d.ts` — wspólny z menedżerem) | nic | 1.12 |
| Cechy charakteru (`z.cechy`, ukryte umiejętności, `charakter.ts`) | tak | działa (cechy w profilu `ui/zawodnik/KarieraZawodnika.tsx`; nadawane wspólnymi mechanizmami `generatorTalentow/profil.ts`, używane w szatni `szatnia/relacje.ts`) | nic | A–Z |

## 9. Stroje, naszywki i sprzęt

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Strój w portrecie (`strojOsoby.ts`, `strojZawodnikaTeraz`) | tak | działa | nic | — |
| Komplety, kołnierze, ubiór wg pogody (`ui/Stroje.tsx`, `strojeDane.ts`, `generatorKolnierzy/`, `kompletMeczowy/`, `generatorUbioru/`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Stroje”; koszulka z nazwiskiem i numerem 360° w `ui/HistoriaKariery.tsx`; ubiór wg pogody w meczu na żywo) | nic | A–Z |
| Stroje i 3D łatki 1.19 C: rzep rękawic, zapasowa koszulka przy krwi, akredytacje, kamizelka GPS, wyjście z tunelu, czapka zimowa (`generatorUbioru/krew.ts`, `generatorUbioru/akredytacje.ts`, `generatorUbioru/gps.ts`, `generatorUbioru/wyjscie.ts`) | tak | działa (mecz na żywo — `meczNaZywo.ts`; szatnia i trening 3D wg poziomu monitoringu klubu) | nic | A–Z |
| Naszywki rozgrywek (`generatorNaszywek/`, `ui/naszywki*`) | tak | działa (`ui/naszywkiObraz` w meczu na żywo `ui/MeczNaZywo.tsx`; „Świat” → „Stroje”) | nic | A–Z |
| Reklamy na stroju (`generatorReklamStroju/`, `ui/sponsorzyStroju.ts`) | tak (nosi je) | działa (`ui/Stroje.tsx` w „Świat” → „Stroje”; koszulka w meczu 3D) | nic | A–Z |
| Korki i sprzęt osobisty (`generatorKorkow/`, `ui/SprzetZawodnika.tsx`) | tak | działa (`ui/SprzetZawodnika.tsx` w profilu) | nic | A–Z |
| Kontrakt butowy i wybór butów (`generatorKorkow/`) | tak | działa (2.0.4: umowa sprzętowa z rozgłosu `engine/rozglos/sponsor.ts` → `generatorKorkow/buty.ts`; panel „Sponsor” `ui/rozglos/PanelRozglosu.tsx`) | nic | 2.0.4 |
| Piłka meczowa (`pilki.ts`) | tak | działa (silnik) | pokazać w meczu | 2.0.3 |
| Ubiór 3D: koszulka, skarpety, korki, bielizna (`ui/ubior3d.ts`, `three/stroj3d.ts`, `skarpety3d.ts`, `korki3d.ts`, `bielizna3d.ts`) | tak | działa (`three/Mecz3D` w `ui/MeczNaZywo.tsx`; lajkry w kolorze spodenek, termo w kolorze koszulki — wspólny generator) | nic | A–Z |
| Replika koszulki z nazwiskiem (`sklep.ts`, `sklepKibica/`) | tak (popularność) | czeka na 1.10 | sprzedaż replik zawodnika jako miernik popularności — łatka kibiców 1.10 | 1.10 |

## 10. Kontuzje i zdrowie

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Urazy w dniach i etapy powrotu (`urazy.ts: synchronizujUrazy`) | tak | działa (`z.kontuzja`, status w profilu) | pokazać typ urazu i etap powrotu (dziś tylko „ok. X tyg.”) | 2.0.0 |
| Raport medyczny, fizjoterapeuta (`dzien.ts: raportMedyczny`, `generatorSztabu/`) | tak | działa (`skrzynka.ts: wiadomosciZawodnika` — raporty medyczne w Dzienniku `ui/zawodnik/KarieraZawodnika.tsx`; uraz i etapy powrotu w profilu `urazy.ts: opisPowrotu`; rozmowa z fizjo w szatni) | nic | A–Z |
| Obciążenia ACWR i wellness (`generatorTreningu/tydzien.ts`) | tak | działa (`szatnia/gps.ts` w zakładce „Szatnia” `ui/zawodnik/SzatniaZawodnika.tsx`) | nic | A–Z |
| Kondycja, zmęczenie, odnowa przed meczem (`rownowaga/`) | tak | działa | nic | — |
| Badania lekarskie (`pzpnCykl.ts`) | tak | działa | nic | — |
| Urazy wzrostowe juniora (`akademia/tydzien.ts: urazyWzrostowe`) | tak (akademia) | działa (`ui/akademia/KartaWychowanka.tsx` — „Karta wychowanka” w profilu juniora) | nic | A–Z |

## 11. Statystyki

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Rejestr meczów zawodnika (`karieraZawodnika/statystyki.ts`, `dzien.ts: meczeSeniorow/meczJuniorow`) | tak | działa | scalić ze `statystykiLigowe` (podwójne źródło prawdy) | 2.0.0 |
| Statystyki ligowe: minuty wg rozgrywek, oceny, forma, kartki (`statystykiLigowe/` w tym `odczyt.ts: segmentySezonu, wierszeKariery, statyKariery`) | tak | działa (`statystykiLigowe/odczyt.ts` przez `karieraZawodnika/statystyki.ts`) | nic | A–Z |
| Plany rozwoju (`statystykiLigowe/plan.ts`) | tak | działa (`statystykiLigowe/plan.ts` przez `karieraZawodnika/cele.ts`) | nic | A–Z |
| Liga w liczbach, raport dyrektora sportowego (`statystykiLigowe/ligaWLiczbach.ts`, `raportDS.ts`) | częściowo | działa (w tle) | „liga w liczbach” w zakładce „Tabela”; raport DS nie dotyczy | 2.0.0 |
| Wykresy zawodnika (`ui/WykresyZawodnika.tsx`: PierscienOVR itd.) | tak | działa (`ui/WykresyZawodnika.tsx`: `PierscienOVR` w profilu; pełne wykresy w „Pełna karta”) | nic | A–Z |
| Statystyki w barwach klubu (`statyKlubowe.ts`) | tak | działa (`statyKlubowe.ts` — wiersz „W barwach” w profilu) | nic | A–Z |
| Relacja i karta meczu (`kartaMeczu.ts`, `ui/mecz/Relacja.tsx`, `ui/mecz/KartaMeczu.tsx`) | tak | działa (`ui/zawodnik/RaportMeczuZawodnika.tsx` → wspólna `Relacja` z protokołem `selektory.ts: protokolMeczu`) | nic | A–Z |
| Krótki zapis meczów tła (`zdarzeniaKompakt.ts`) | tło | działa | nic | — |
| Porównanie z rówieśnikami (`selektory.ts`) | tak | działa (nowe) | wydajność: skanuje cały świat przy każdym renderze | — |
| Cele sezonu (`karieraZawodnika/cele.ts`) | tak | działa (nowe) | patrz plany rozwoju (duplikat) | 2.0.0 |
| Nagrody indywidualne, galeria sław, medale (`nagrody.ts: przyznajNagrode → z.nagrody`, `medaleDlaKadry`, `nagrodyMiesieczne`, `plebiscytPilkiNoznej`) | tak | działa („Gablota” w profilu `ui/zawodnik/KarieraZawodnika.tsx`: `z.nagrody`, medale, kadry; wpis w dzienniku `engine/karieraZawodnika/dzien.ts`) | nic | A–Z |
| Historia kariery (`z.kariera`, `ui/HistoriaKariery.tsx`) | tak | działa (`ui/HistoriaKariery.tsx` z `z.kariera`) | nic | A–Z |
| Muzeum klubu i legendy (`muzeum.ts`, `ui/Muzeum.tsx`) | tak (zawodnik może zostać legendą) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Muzeum klubu”, leniwe `Muzeum`); wpis „legenda klubu” po karierze — czeka na 2.0.5 | nic | A–Z |

## 12. Media i konferencje

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Skrzynka wiadomości (`skrzynka.ts`, `s.wiadomosci`) | tak | działa (`ui/ListaWiadomosci.tsx` + `skrzynka.ts: wiadomosciZawodnika` w Dzienniku `ui/zawodnik/KarieraZawodnika.tsx`; bez spraw zarządu i finansów klubu) | nic | A–Z |
| Prasa lokalna po meczu (`zywySwiat.ts: poMeczu`, `ui/ZywySwiat.tsx: PrasaKibice`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Wiadomości z kraju” — `PrasaKibice`) | nic | A–Z |
| Artykuły i wywiady o zawodniku (`skrzynka.ts: wiadomosciOOsobie`) | tak | działa (`skrzynka.ts: wiadomosciOOsobie` — artykuły i wiadomości z nazwiskiem zawodnika trafiają do dziennika `engine/karieraZawodnika/dzien.ts`) | nic | A–Z |
| Konferencje prasowe (`konferencje.ts`, `sezon.ts: generujKonferencje`, `ui/Konferencja.tsx`, `three/Konferencja3D.tsx`) | częściowo (zawodnik: wywiad pomeczowy, flash) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Konferencja prasowa” — `KonferencjaEkran`, odczyt wypowiedzi trenera) | nic | A–Z |
| Media społecznościowe „Kibicownik” (`generatorSpolecznosci/`, `ui/Spolecznosc.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Kibicownik” — `Spolecznosc`) | nic | A–Z |
| Giełda plotek (`ui/GieldaPlotek.tsx`, `generatorRynku/` plotki) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Giełda plotek”) | nic | A–Z |
| Media regionu (`region.ts`) | częściowo | działa (w tle) | wzmianki o zawodniku | 2.0.4 |
| Presja mediów (`trudnosc/smaczki.ts: presjaMediow`) | nie (trener) | działa (na trenera AI) | nie dotyczy (wersja „presja na zawodnika”: 2.0.4) | — |
| Prezentacja nowego zawodnika (`prezentacja.ts`, `three/Prezentacja3D.tsx`) | tak (przy transferze) | działa (2.0.2: ten sam `ui/Prezentacja.tsx` po transferze, kolejka `kontrakty.prezentacje` w `ui/zawodnik/KontraktZawodnika.tsx`) | nic | 2.0.2 |

## 13. Szatnia 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Szatnia 3D (`three/Szatnia3D.tsx`) | tak | działa (`ui/PrzedMeczem.tsx` → `three/Szatnia3D` przed meczem na żywo) | nic | A–Z |
| Przed meczem: rozmowy w szatni, mowa trenera, rozgrzewka (`przedmecz.ts`, `ui/PrzedMeczem.tsx`) | tak (słucha trenera AI) | działa (`ui/PrzedMeczem.tsx` — mowa trenera AI („Słuchasz”), rozgrywka rozgrzewki bez wyboru gracza) | nic | A–Z |
| Rozmowy trener ↔ zawodnik (`rozmowy.ts`, `generatorRozmow/`, `ui/Rozmowa.tsx`, `three/Rozmowa3D.tsx`) | tak (odwrócone role) | działa (2.0.1): `engine/szatnia/prosby.ts` — zawodnik prosi trenera AI o minuty, pozycję lub rolę; menedżer rozpatruje tę samą prośbę w profilu zawodnika (`ui/szatnia/ProsbaDoMenedzera`) | — | 2.0.1 |
| Języki w szatni (`jezyki.ts`) | częściowo (koledzy obcokrajowcy) | działa (`jezyki.ts` w `ui/PrzedMeczem.tsx` i w rozmowach szatni) | nic | A–Z |
| Kapitanowie (`kapitanowie/`, `ui/KapitanowieWybor.tsx`) | tak | działa (2.0.1): `engine/szatnia/kapitan.ts` — głosowanie w szatni (wspólne dla obu trybów), status kapitański w zakładce „Szatnia” i w profilu | — | 2.0.1 |
| Życie klubu (`generatorZyciaKlubu/`, `ui/ZycieKlubu.tsx`) | częściowo | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Życie klubu”, „Wokół klubu”) | nic | A–Z |
| Wydarzenia klubu: opłatek, plebiscyty (`wydarzeniaKlubu.ts`) | tak | działa (`ui/ZycieKlubu.tsx` w „Świat”; plebiscyty i wydarzenia z nazwiskiem zawodnika w dzienniku `engine/karieraZawodnika/dzien.ts`) | nic | A–Z |

## 14. Stadion 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Widok stadionu i zwiedzanie (`three/Stadion3DWidok.tsx`, `ui/WidokStadionu.tsx`, `three/zwiedzanie`, `ui/stadion2d`) | częściowo | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Stadion 3D” — `Stadion3DWidok`) | nic | A–Z |
| Stadion w meczu (`three/stadion3d.ts`, `trybuny3d.ts`, `otoczenieMeczu`, `sponsorzyStadionu3d.ts`) | tak | działa (`three/Mecz3D` w `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Budowy, projekt trybuny, układ trybun (`budowy.ts`, `budowaGra.ts`, `projektTrybuny.ts`, `ukladTrybun.ts`, `ui/Budowy.tsx`) | nie (decyzje klubu) | działa (w tle) | nie dotyczy | — |
| Reklamy stadionu (`reklamyStadionu/`) | nie (decyzje) | działa (w tle) | widoczne w meczu 3D | 2.0.3 |
| Ośrodek treningowy 3D (`osrodek/`, `three/BazaTreningowa3D.tsx`, `three/osrodek`) | tak (tu trenuje) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Ośrodek treningowy” — `BazaTreningowa3D` + `LegendaBazy`; trening na żywo w ośrodku) | nic | A–Z |
| Bezpieczeństwo imprez (`bezpieczenstwo.ts`) | nie | działa (w tle) | nie dotyczy | — |

## 15. Mecz na żywo i 3D

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Mecz na żywo (`meczNaZywo.ts`, `ui/MeczNaZywo.tsx`) | tak | działa (`karieraZawodnika/dzien.ts: meczDniaNaZywo` + `ui/MeczNaZywo.tsx`; drużynę prowadzi trener AI — `meczNaZywo.ts: decydujeGracz`) | nic | A–Z |
| Mecz 3D (`three/Mecz3D.tsx`, `silnikSymulacja3d.ts`, `zawodnik3d.ts`, `modelPilkarza.ts`, `fizykaPilki.ts`, `zywePostacie`) | tak | działa (`three/Mecz3D` w `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Generator akcji: SFG, VAR, błędy (`generatorAkcji/`) | tak | działa (silnik w tle) | wykonawca SFG widoczny | 2.0.3 |
| Silnik symulacji i mecze tła (`silnikSymulacja/`, `mecz.ts`) | tak | działa | nic | — |
| Realizm meczu: ławka live, sędziowie live, analiza (`realizmMeczu/`) | tak | działa (`realizmMeczu/` w `ui/MeczNaZywo.tsx`: ławka, sędziowie, analiza) | nic | A–Z |
| Taktyka, role i instrukcje (`taktyka.ts`, `generatorTaktyki/` w tym `role.ts`, `sfg.ts`, `odprawa.ts`) | tak | działa (rola i pozycja w decyzji trenera `szatnia/decyzja.ts`; taktyka, zmiany i mowy podejmuje trener AI w `meczNaZywo.ts`) | nic | A–Z |
| Sędziowie (`generatorSedziow/`, `obsadaSedziowska.ts`, `three/sedziowie3d.ts`) | tak | działa (sędzia w protokole `ui/zawodnik/RaportMeczuZawodnika.tsx`; sędziowie live w meczu na żywo) | nic | A–Z |
| Derby (`derby.ts`) | tak | działa (`derby.ts` — oznaczenie w raporcie meczu `selektory.ts: derbyMeczu` i w meczu na żywo) | nic | A–Z |
| Szybki mecz z menu (`ui/SzybkiMecz.tsx`) | nie (tryb poza karierą) | nie dotyczy | tryb z menu (towarzyski mecz dowolnych drużyn), nie część kariery | — |
| Profil trenera rywala (`menu/ProfilTreneraRywala.tsx`) | nie | działa (`ui/WidokKlubu.tsx` → `menu/ProfilTreneraRywala` z tabeli i „Świat”) | nic | A–Z |

## 16. Transmisja i oprawa

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Transmisja i komentarz (`generatorTransmisji/`, `ui/transmisja/kadry`, `three/tv`) | tak (komentator mówi o zawodniku) | działa (`generatorTransmisji/` w `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Oprawa TV i rozgrywek, grafika TV (`realizmMeczu/oprawaTV`, `oprawaRozgrywek`, `grafikaTV.ts`) | tak | działa (`realizmMeczu/oprawaTV` w `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Spiker zawodów (`spiker/`) | tak (zapowiedź nazwiska) | działa (mecz na żywo `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Hymn UEFA (`ui/hymnUefa.ts`) | tak | działa (`ui/hymnUefa.ts` — leniwie w `ui/MeczNaZywo.tsx` przy meczu europejskim) | nic | A–Z |

## 17. Kibice

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Kibice, oprawy, flagi, przyśpiewki, zadyma (`kibice.ts`, `oprawy.ts`, `flagi.ts`, `flagiRealne.ts`, `przyspiewki.ts`, `zadyma.ts`, `generatorKibicow/`, `akcjeKatalog.ts`) | tak (przyśpiewka o zawodniku) | działa (`kibice.ts`, `oprawy.ts`, `przyspiewki.ts`, `zadyma.ts` w `ui/MeczNaZywo.tsx`; decyzje przy zadymie podejmuje klub — przyciski ukryte) | nic | A–Z |
| Popularność zawodnika wśród kibiców | tak | czeka na 1.10 | podstawowa popularność i fan-klub już liczy `engine/rozglos/kibice.ts` (2.0.4); pamięć kibiców i reakcje trybun — łatka kibiców 1.10 | 1.10 |
| Pamięć kibiców (`trudnosc/smaczki.ts: pamiecKibicow`) | częściowo | działa (na trenera AI) | wersja dla zawodnika | 2.0.4 |
| Ludzie świata: kibice (gniazdowy, ultrasi, stali), stewardzi i kierownik ochrony, policja, dziennikarze, fotoreporter, prezes, działacze, spiker (`ludzieSwiata/`, łatka 1.6.7) | tak: te same osoby w meczu, rozmowach i 3D, starzeją się co sezon | działa (`dalejDzien`, `nowySezon: ludzieNowySezon`, `ui/zapis.ts`; parytet: tester parytetu trybów, sekcja 17) | nic | — |
| Relacje kibiców pierwszych drużyn: zgody, układy, kosy (`kibiceRelacje/`, łatka 1.9) | tak: kategoria meczu, służby, reakcja trybun na transfer | działa (`sezon.ts: profilKibicowMeczu`, `rejestrTransferow.ts: reakcjaNaTransfer`, `ui/zapis.ts`; sekcja 18) | nic | — |
| Trybuny: rozróby i kary, oprawy bez powtórzeń, wędrująca oprawa, sankcje UEFA (`trybunyKibicow/`, `ui/TrybunyKibicow.tsx`, łatka 1.10) | tak | działa (w tle przez `dalejDzien` i `nowySezon`; widok w karcie klubu w zakładce „Świat”; sekcja 19) | nic | — |

## 18. Sponsorzy i finanse

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Sponsorzy klubu (`generatorSponsorow/`, `ui/Sponsorzy.tsx`) | nie (decyzje klubu) | działa (w tle) | nie dotyczy | — |
| Sponsor osobisty zawodnika (`rozglos/sponsor.ts`) | tak | działa (2.0.4: `engine/rozglos/sponsor.ts`, panel „Sponsor” `ui/rozglos/PanelRozglosu.tsx`; u menedżera decyduje agent zawodnika) | nic | 2.0.4 |
| Finanse klubu, księga, budżet zarządu (`generatorFinansow/`, `ksiegaFinansow/`, `budzetZarzadu.ts`, `ui/Finanse.tsx`, `RachunekSezonu`, `StrukturaBudzetu`) | nie | działa (w tle) | nie dotyczy | — |
| Finanse osobiste: pensja, premie, zwrot kosztów amatora (`kontrakty/portfel.ts`) | tak | działa (2.0.2: portfel `engine/kontrakty/portfel.ts` — pensja, premie, zaległości; widok w zakładce „Kontrakt”) | nic | 2.0.2 |
| Sklep kibica: zarządzanie (`sklepKibica/`, `ui/sklepKibica`) | nie | działa (w tle) | nie dotyczy | — |
| Dotacja gminy (`zywySwiat.dotacjaGminy`) | nie | działa (w tle) | nie dotyczy | — |

## 19. Trening

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Trening klubowy: fokus, intensywność, mikrocykl (`trening.ts`, `generatorTreningu/`) | tak | działa (zajęcia drużyny naliczane, auto-fokus) | pokazać fokus trenera w „Kalendarz” | 2.0.0 |
| Trening indywidualny 1:1 (`trening.ts: ustawTreningIndywidualny` oraz kopia `karieraZawodnika/trening.ts`) | tak | działa (`karieraZawodnika/trening.ts` — wspólny limit i ryzyko urazu `kontuzjaTreningowa`, deterministyczna losowość) | nic | A–Z |
| Nauka nowej pozycji (`trening.ts: ustawNaukePozycji`) | tak | działa (`szatnia/prosby.ts` → `trening.ts: ustawNaukePozycji` — prośba do trenera w „Szatni”) | nic | A–Z |
| Trening na żywo 3D (`treningLive.ts`, `ui/TreningNaZywo.tsx`, `three/Cwiczenia3D.tsx`, `ui/trening/ZakladkiTreningu.tsx`) | tak | działa (`ui/TreningNaZywo.tsx` — przycisk „Trening” w `ui/zawodnik/KarieraZawodnika.tsx`; zajęcia prowadzi trener AI, wynik przez `s.treningLive`) | nic | A–Z |
| Etapy szkolenia PZPN (`generatorTreningu/szkoleniePzpn`) | tak (akademia) | działa (w tle) | nic | — |

## 20. Akademia

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Akademia rozszerzona: szkoła, rodzina, testy motoryczne, wiek biologiczny, ścieżka rozwoju (`akademia/zawodnik.ts`, `akademia/tydzien.ts`) | tak | działa (`ui/akademia/KartaWychowanka.tsx` w profilu juniora) | nic | A–Z |
| Agenci podbierający juniorów (`akademia/umowy.ts: tydzienAgentow`) | tak | działa (`akademia/umowy.ts: tydzienAgentow` jak w każdym klubie; agent zawodnika i decyzja w `engine/kontrakty/agent.ts`; nielegalne podkupienie cofa strażnik `karieraZawodnika/straznik.ts`) | nic | 2.0.2 |
| Umowy akademii: umowa szkoleniowa, pierwszy kontrakt z ceremonią, rozmowa z rodzicami (`akademia/umowy.ts`) | tak | działa (umowa szkoleniowa z kreatora `karieraZawodnika/kreator.ts` → `akademia/umowy.ts: podpiszUmoweSzkoleniowa`; pierwszy kontrakt wg `engine/kontrakty/przepisy.ts`) | nic | 2.0.2 |
| Certyfikacja i finanse akademii (`akademia/certyfikacja.ts`, `akademia/finanse.ts`) | nie (klub) | działa (w tle) | nie dotyczy (gwiazdki akademii w kreatorze: patrz duplikaty) | — |
| Ekran akademii (`ui/Akademia.tsx`, `ui/akademia/Widoki.tsx`) | częściowo (koledzy z rocznika) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Akademia”, `ui/Akademia.tsx` na kopii) | nic | A–Z |

## 21. Transfery i kontrakty

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Rynek transferowy (`transfery.ts`, `generatorRynku/`, `rynekGracza.ts`, `rynekTransferowy/`, `rynekRealia.ts`) | tak | działa (2.0.2: `engine/kontrakty/oferty.ts` — oferty z rynku świata, zgoda klubu, `wykonajTransferAI`; zakładka „Kontrakt” `ui/zawodnik/KontraktZawodnika.tsx`) | nic | 2.0.2 |
| Kontrakt zawodowy (`swiat.ts: kontraktTyp, pensjaDla`) | tak | działa (2.0.2: `engine/kontrakty/przepisy.ts` + `engine/kontrakty/warunki.ts` — te same reguły co w negocjacjach menedżera) | nic | 2.0.2 |
| Wypożyczenia (`kontrakty/oferty.ts`) | tak | działa (2.0.2: `engine/kontrakty/oferty.ts` → `sezon.ts: wypozyczDoKlubu`) | nic | 2.0.2 |
| Agent zawodnika (`z.agent`, `kontrakty/agent.ts`) | tak | działa (2.0.2: `engine/kontrakty/agent.ts` — wybór, prowizja, umowa) | nic | 2.0.2 |
| Testy w innych klubach (`testy.ts`) | tak (amator) | działa (2.0.2: zaproszenia na testy w `engine/kontrakty/oferty.ts`) | nic | 2.0.2 |
| Rejestr i historia transferów (`rejestrTransferow.ts`, `ui/HistoriaTransferow.tsx`) | tak | działa (2.0.2: przejścia przez `wykonajTransferAI` / `wypozyczDoKlubu` → `rejestrTransferow.ts: zapiszTransfer`; „Świat” → „Historia transferów”) | nic | 2.0.2 |
| Numer po transferze (`koszulkaTransferu.ts`) | tak | działa (2.0.2: `swiat.ts: nadajNumerNowemu` przy przejściu, jak u AI) | nic | 2.0.2 |
| Klauzula odstępnego (`z.klauzula`, `kontrakty/oferty.ts`) | tak | działa (2.0.2: odstępne w kontrakcie zawodowym — `engine/kontrakty/oferty.ts`) | nic | 2.0.2 |
| Negocjacje (`ui/NegocjacjePanel.tsx`) | tak | działa (2.0.2: negocjacje w `ui/zawodnik/KontraktZawodnika.tsx`; ocena `engine/kontrakty/warunki.ts` wspólna z `transfery.ts`) | nic | 2.0.2 |
| Wartość rynkowa (`swiat.wartosc`) | tak | działa | nic | — |
| Skauting (`skauting.ts`, `skautingZlecenia/`, `ui/SiecSkautow.tsx`, `ui/Scouting.tsx`) | częściowo (skauci obserwują zawodnika) | nie dotyczy | skauting zleca klub; zawodnik nie prowadzi sieci skautów (oferty dla zawodnika — 2.0.4) | — |
| ITC (`extranet.ts`) | tak (przy wyjeździe za granicę) | działa (transfer międzynarodowy przez `transfery.ts: transferMiedzynarodowy` i `engine/kontrakty/przepisy.ts` (art. 19, rekompensata); karta i uprawnienia — „Świat” → „Extranet”) | nic | 2.0.2 |

## 22. Sztab

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Sztab i personel (`sztab.ts`, `generatorSztabu/`, `ui/Sztab.tsx`, `ui/sztab/PersonelKlubu.tsx`) | tak (fizjo, trener przygotowania, analityk) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Sztab”) | nic | A–Z |
| Trener AI i decyzja o składzie (`karieraZawodnika/trener.ts`, `s.trener`) | tak | działa (2.0.1: seniorzy przez wspólne `engine/szatnia/decyzja.ts: decyzjaSkladu` — ten sam tekst co u menedżera; minuty, rola w sezonie, rotacja, obietnica) | realne zmiany trenera (dziś zablokowane, patrz ryzyka) | później |
| Profil trenera i charakter (`ui/ProfilTrenera.tsx`, `trenerProfil.ts`, `charakter.ts`) | tak (styl trenera AI) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Profil trenera” — `ProfilTrenera`; charakter trenera steruje mową w `meczNaZywo.ts: mowaTreneraAI`) | nic | A–Z |
| Kontrakt trenera, zarząd, cele zarządu (`ui/KontraktTrenera.tsx`, `celeZarzadu.ts`) | nie | działa, ale wymuszane przez `pilnujSwiata` | rozluźnić wymuszanie | 2.0.1 |
| Licencje trenerskie, oferty pracy (`licencje.ts`, `koniecKariery/poKarierze.ts`, `ofertyPracy.ts`, `ui/OfertyPracy.tsx`) | tak (po karierze) | działa (2.0.5: kursy PZPN UEFA C → B → A → Pro i B+A dla byłych zawodników, licencja, oferty pracy trenera — wspólne `koniecKariery/zasady.ts` z `licencje.ts: KURSY`) | — | 2.0.5 |

## 23. Zapis i ustawienia

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Autozapis, sloty, wczytanie (`ui/zapis.ts`, `ui/WczytajGre.tsx`) | tak | działa (osobne klucze `zawodnik-*`) | nic | — |
| Migracja zapisu (`karieraZawodnika/migracja.ts`) | tak | działa | nic | — |
| Eksport do pliku (`ui/ZapiszGre.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Zapisz jako…” — `ZapiszGre`) | nic | A–Z |
| Ustawienia grafiki i motywu (`ui/Grafika.tsx`, `ds/autoJakosc.ts`, `leniwe/grafika.ts`, `motyw.ts` ze znakiem wodnym) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Grafika” — `UstawieniaGrafiki`) | nic | A–Z |
| Raport integralności (`ui/RaportIntegralnosci.tsx`) | nie (narzędzie diagnostyczne; tester KZ liczy `kz.odtworzenia`) | działa (`ui/WydzialDyscypliny.tsx` → `RaportIntegralnosci` w „Świat” → „Wydział gier”) | nic | A–Z |

## 24. Poziomy trudności

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Poziom trudności (`trudnosc/`, `ui/trudnosc/WyborTrudnosci`) | tak | działa (wybór poziomu w kreatorze zawodnika `ui/zawodnik/KreatorZawodnika.tsx` → `trudnosc/stan.ts: ustawPoziomStart` — ten sam co w nowej grze menedżera) | nic | A–Z |
| Osiągnięcia (`osiagniecia.ts`, `ui/Osiagniecia.tsx`) | tak | działa (`osiagniecia.ts: OSIAGNIECIA_ZAWODNIKA` — ten sam mechanizm; w „Gablocie” `ui/zawodnik/KarieraZawodnika.tsx` i w dzienniku) | nic | A–Z |
| Wyzwania i tryby (`wyzwania.ts`, `tryby.ts`, `ui/Wyzwania.tsx`) | częściowo | nie dotyczy | wyzwania menedżerskie (budżet, ratowanie klubu) dotyczą trenera | — |
| Hot-seat (`hotseat/`, `ui/GraWieloosobowa.tsx`, `ui/TuraHotseat.tsx`) | częściowo | nie dotyczy | gra wieloosobowa przy jednym urządzeniu — tryb menedżera | — |

## 25. UI i nawigacja

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Menu główne dwóch trybów (`ui/MenuGlowne.tsx`, `App.tsx`) | tak | działa | nic | — |
| Kreator zawodnika (`ui/zawodnik/KreatorZawodnika.tsx`) | tak | działa | wspólny wybór regionu (patrz Świat) | — |
| Ekran KZ z 5 zakładkami (`ui/zawodnik/KarieraZawodnika.tsx`) | tak | działa | nic | — |
| Boczny pasek na komputerze, skróty 1–6, swipe, chowany pasek (`App.tsx: BocznyPasek, PasekZakladek, ObszarZChowanymPaskiem, PrzejscieZakladki`) | tak | działa (`ui/ds/uklad.tsx: BocznyPasek` i skróty 1–7 w `ui/zawodnik/KarieraZawodnika.tsx`) | nic | A–Z |
| Nagłówek ze sceną 3D (`tlo3d/ScenaNaglowka.tsx`, `NaglowekKlubu`) | tak | działa (`ui/tlo3d/ScenaNaglowka.tsx` w `ui/zawodnik/KarieraZawodnika.tsx` na komputerze) | nic | A–Z |
| Klimat, motyw klubu, kurtyna przejść (`ds/klimat.ts`, `motyw.ts`, `App.tsx: motywKariery`) | tak | działa | nic | — |
| Hub „Więcej” (`ui/Wiecej.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx` — zakładka „Świat”) | nic | A–Z |
| Panel dnia, karta dnia, przejście dnia (`ui/PanelDnia.tsx`, `ui/KartaDnia.tsx`, `ui/PrzejscieDnia.tsx`) | tak | działa (karta dnia, „Dalej”, „Na żywo”, „Trening” w `ui/zawodnik/KarieraZawodnika.tsx`; dzień = `dzien.ts: dalejDzien`) | nic | A–Z |
| Podsumowanie sezonu (`podsumowanie.ts`, `ui/PodsumowanieSezonu.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Podsumowanie sezonu” — `PodsumowanieSezonu`) | nic | A–Z |
| Zdjęcie drużyny (`zdjeciaDruzyny.ts`, `ui/ZdjecieDruzyny.tsx: GaleriaZdjec`) | tak (jest na zdjęciu) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Zdjęcia drużyny”) | nic | A–Z |
| Karta kolekcjonerska i album (`karty.ts`, `ui/KartaKolekcjonerska.tsx`, `ui/AlbumKart.tsx`) | tak | działa (`ui/KartaKolekcjonerska.tsx` w profilu; „Świat” → „Album kart”) | nic | A–Z |
| Biografia (`generatorKarier/`, `ui/BiografiaZawodnika.tsx`) | tak | działa (`ui/BiografiaZawodnika.tsx` w profilu; kotwica z kreatora `generatorKarier/biografia.ts: kotwicaZKreatora`) | nic | A–Z |
| Dziennik (`dziennik.ts`, `ui/Dziennik.tsx`) | tak | działa (własny `kz.dziennik`) | scalić z momentami kariery z `dziennik.ts` | 2.0.0 |
| Profil zawodnika menedżera (`ui/ProfilZawodnika.tsx`) | tak | działa (`ui/ProfilZawodnika.tsx` — „Pełna karta” na kopii stanu) | nic | A–Z |
| Autorzy zdjęć i licencje (`ui/AutorzyZdjec.tsx`) | tak (wymóg licencji) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Licencje i autorzy zdjęć”) | nic | A–Z |
| Samouczek (`ui/Samouczek.tsx`) | tak | działa (`ui/Samouczek.tsx` z planszami `KROKI_ZAWODNIKA`) | nic | A–Z |
| Edytory (`ui/EdytorZawodnika.tsx`, `ui/EdytorKlubu.tsx`) | częściowo | nie dotyczy | edytory bazy (zawodnik, klub) to narzędzia menedżera; zawodnik ma edytor wyglądu | — |
| Biuro trenera 3D w menu (`menu/BiuroTrenera3D.tsx`) | częściowo | nie dotyczy | biuro trenera — zawodnik nie ma biura (ma szatnię) | — |
| Ekran ładowania i ciekawostki (`ui/EkranLadowania.tsx`, `menu/ciekawostkiLadowania.ts`) | tak | działa | nic | — |

## 26. Dźwięk i głos

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Muzyka (`ui/muzyka.ts`, `ui/Odtwarzacz.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Muzyka i dźwięk” — `Odtwarzacz`) | nic | A–Z |
| Ustawienia dźwięku (`ui/dzwiek/UstawieniaDzwieku.tsx`) | tak | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Muzyka i dźwięk” — `UstawieniaDzwieku`) | nic | A–Z |
| Dźwięki interfejsu (`ui/dzwiek/efekty.ts`, `muzyka.ts`) | tak | działa (przez wspólne komponenty) | nic | — |
| Dźwięk meczu, dźwięk przestrzenny (`dzwiek/dzwiekMeczu.ts`, `three/dzwiek.ts`, `leniwe/dzwiekPrzestrzenny.ts`) | tak | działa (`dzwiek/dzwiekMeczu`, `leniwe/dzwiekPrzestrzenny` w `ui/MeczNaZywo.tsx`) | nic | A–Z |
| Głosy postaci i generator głosów (`ui/glosy/`, `three/glos.ts`) | tak (głos zawodnika i trenera) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Głosy” — `GeneratorGlosow`; głosy w meczu na żywo) | nic | A–Z |

## 27. Inne

| Element | Dotyczy zawodnika? | Stan w KZ | Co trzeba zrobić | Łatka |
|---|---|---|---|---|
| Reżyser wydarzeń (`generatorWydarzen/`, `ui/DecyzjeRezysera.tsx`) | częściowo (afery z udziałem zawodników) | działa (`ui/zawodnik/SwiatZawodnika.tsx`: „Wokół klubu” — `DecyzjeRezysera`) | nic | A–Z |
| Wydarzenia z życia zawodników (`generatorKarier: wydarzeniaZycia`) | tak | działa (`generatorKarier/` — ten sam generator co dla każdego zawodnika; wpisy z nazwiskiem w dzienniku `engine/karieraZawodnika/dzien.ts`) | nic | A–Z |
| Koniec kariery: emerytura (`sezon.ts: konczyKariere`) | tak | działa (2.0.5: jedna ocena `engine/koniecKariery/decyzja.ts` dla AI i gracza; decyzja i ceremonia `ui/zawodnik/PoKarierze.tsx`) | nic | 2.0.5 |
| Przejście w trenera w tym samym świecie (`sezon.ts: rozpocznijKariere`, `licencje.ts`) | tak (domknięcie „jednej gry”) | działa (2.0.5: `engine/koniecKariery/przejscie.ts` — ta sama osoba obejmuje klub w karierze menedżera) | nic | 2.0.5 |
| Legenda klubu, wpis do encyklopedii po karierze (`koniecKariery/podsumowanie.ts`) | tak | działa (2.0.5: `engine/koniecKariery/podsumowanie.ts` — miejsce w historii klubu, rekordy; zakładka „Po karierze”) | nic | 2.0.5 |
| Piłka kobieca w tle (`pilkaKobieca/`) | nie | działa (w tle) | nie dotyczy | — |
| Osoby generowane, odmiana, nazwy lig (`osobyGenerowane/`, `odmiana.ts`, `nazwaLigiTekst.ts`) | tak (teksty) | działa | nic | — |
| Teksty bez źródeł (`bezZrodel.ts`) | tak | działa (`bezZrodel.ts` w ekranach KZ; pilnuje strażnik bez źródeł) | nic | A–Z |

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

## Łatka „Parytet A–Z”: co domknięto

137 wierszy „brak/częściowo” (88 brak, 49 częściowo) → **128 działa**, 7 nie dotyczy, 2 czeka na 1.10.
Etap 1 domknął 106 wierszy; etap 2 (po scaleniu wydań 2.0.4, 2.0.5, 1.11.3 i 1.12) kolejne 22: kontrakty i transfery
(`engine/kontrakty`, zakładka „Kontrakt”), rozgłos (`engine/rozglos`: sponsor osobisty, kontrakt butowy), koniec kariery
(`engine/koniecKariery`, „Po karierze”), kreator (województwo, fryzura i tatuaże, **poziom trudności** — nowy wybór w kreatorze
zawodnika przez `trudnosc/stan.ts: ustawPoziomStart`). Mecz na żywo w KZ to jedna ścieżka: „👁 Zagraj mecz” z 2.0.3
(`karieraZawodnika/mecz.ts`), z drużyną prowadzoną przez trenera AI (`decydujeGracz`, `mowaTreneraAI`); osobny start
„Na żywo” z etapu 1 usunięto przy scaleniu (bez dwóch dróg do jednego meczu). Najważniejsze podpięcia:

* **Mecz na żywo** (`engine/karieraZawodnika/dzien.ts: meczDniaNaZywo`, `zapiszMeczNaZywoZawodnika`): ten sam `ui/MeczNaZywo.tsx`, `PrzedMeczem` (szatnia 3D, mowa trenera AI), Mecz 3D, transmisja, spiker, oprawa TV, kibice, pogoda; liga, puchar, Superpuchar i baraże (`ui/PanelBarazy.tsx`, `ui/PrzyciskSuperpucharu.tsx`). Wynik wraca przez `s.meczLive` / `s.meczLivePuchar` jak u menedżera. Decyzje (taktyka, zmiany, mowy, zadyma) podejmuje trener AI (`meczNaZywo.ts: decydujeGracz`, `mowaTreneraAI` z charakteru trenera).
* **Trening na żywo** (`ui/TreningNaZywo.tsx`): ten sam trening 3D; zdarzenia rozstrzyga trener AI.
* **Sparingi**: trener AI planuje sparingi okresu (`okres.ts: planujSparingiTreneraAI`), protokół z XI i zmiennikami (`sparingRelacja.ts`), dzień sparingu w rejestrze zawodnika (`meczSparingu`).
* **Dzień i media**: skrzynka w Dzienniku (`ui/ListaWiadomosci.tsx` + `skrzynka.ts: wiadomosciZawodnika` bez spraw zarządu/finansów), wiadomości o zawodniku (`wiadomosciOOsobie`) i ważne (nagrody, powołania, urodziny) w dzienniku; pogoda dnia w karcie dnia wspólnego kalendarza (`KartaDnia` → `pogodaDniaKlubu`).
* **Profil**: uraz i powrót, „W barwach”, „Pełna karta” (`ProfilZawodnika` na kopii), karta wychowanka, Gablota (nagrody, kadry, bieżące powołanie, osiągnięcia `OSIAGNIECIA_ZAWODNIKA`), Biografia (kotwica z kreatora `generatorKarier/biografia.ts: kotwicaZKreatora`), protokół i derby w raporcie meczu.
* **Świat** (`ui/zawodnik/SwiatZawodnika.tsx`, kopia stanu): +16 kafli — puchary kraju, Extranet, stadion 3D, ośrodek 3D, murawa, sztab, profil trenera, życie klubu, rezerwy, historia transferów, muzeum, „Wokół klubu”, Kibicownik, giełda plotek, konferencja, podsumowanie sezonu, głosy.
* **UI**: boczny pasek i skróty 1–7 na komputerze, scena 3D nagłówka (`ui/tlo3d/ScenaNaglowka.tsx`), samouczek zawodnika (`KROKI_ZAWODNIKA`), młodzieżowiec w decyzji trenera (`mlodziezowiec20: postepM20`).

### Duplikaty i ryzyka po A–Z

| # | Stan po A–Z |
|---|---|
| duplikaty 6, 7 | usunięte z ekranu: raport meczu pokazuje wspólny protokół (`selektory.ts: protokolMeczu` → `ui/mecz/Relacja`); `udzialZProtokolu` zostaje tylko do raportu dnia (uzasadnione: dwa mecze jednego dnia) |
| duplikaty 8, 9 | usunięte — „Pełna karta” to `ui/ProfilZawodnika.tsx` na kopii stanu |
| duplikaty 13–16 | usunięte w 1.12 (kreatory: rejestracja, numer, wiek ze wspólnych modułów) |
| duplikaty 17, 18 | usunięte w 2.0.2/2.0.4 — `kz.umowa` jest opisem kontraktu silnika (`karieraZawodnika/straznik.ts` synchronizuje z `engine/kontrakty`) |
| duplikat 21 | uzasadnione (bez zmian) |
| duplikaty 23–26 | 23, 24: usunięte (wspólne `Relacja`, `ProfilZawodnika`, `SekcjeOkresu`, `ListaWiadomosci`, `PanelBarazy`); 25, 26: usunięte w 1.12 (wspólny wybór ścieżki, numery) |
| ryzyko 1 | usunięte — osiągnięcia zawodnika (ten sam mechanizm), dziennik z wiadomości świata o zawodniku; decyzje zarządu i finansów klubu nie trafiają do gracza (filtr `wiadomosciZawodnika`) |
| ryzyko 3 | usunięte w 2.0.5 — koniec kariery z jednej oceny `engine/koniecKariery` |
| ryzyko 5 | usunięte — sparingi, Superpuchar, baraże i mecze na żywo trafiają do rejestru zawodnika |
| ryzyko 7 | usunięte — biografia zakotwiczona w kreatorze; wydarzenia życia jak u każdego zawodnika (jeden silnik) |
| ryzyko 11 | bez zmian (wydajność — poza zakresem parytetu) |

**Luki źródeł.** W łatce nie dodano żadnego nowego przepisu: sparingi, młodzieżowiec, baraże i Superpuchar korzystają z istniejących, opisanych już modułów (`przepisyPzpn/`, `mlodziezowiec20/`, `regulyZpn.ts`). Nie wymyślano liczby sparingów z regulaminu — to decyzja trenera AI (cel 3–5, jak w generatorze okresu). Brak źródła dla: limitu sparingów okresu przygotowawczego w niższych ligach (przyjęto zwyczaj klubów, nie przepis).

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
| Okres przygotowawczy: urlop, obóz, testy, sparingi | 2.0.1 | okres przygotowawczy w „Kalendarz” (obóz, testy, urlop) z trenerem |
| Kalendarz miesiąca | zrobione | „Świat” → „Kalendarz” (`KalendarzMiesiac` na kopii — bez planu dnia menedżera) |
| Plan dnia drużyny | 2.0.1 | plan trenera w „Kalendarz” |
| Przewijanie | uzasadnione | pętla „do meczu” = kolejne `dalejDzien` (duplikat 21); przewijanie do daty → 2.0.6 |
| Godzina meczu | zrobione | godzina meczu w „Kalendarz” (tytuł dnia z `planTygodnia`: „Mecz ligowy · godz. …”) |
| Pogoda dnia | 2.0.6 | pogoda w „Kalendarz” i w raporcie |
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
| Trening klubowy: fokus, intensywność, mikrocykl | 2.0.1 | fokus trenera w „Kalendarz” |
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

Policzone skryptem z tabel powyżej: 204 elementy inwentaryzacji A–Z + 3 wiersze łatek kibiców = 207 w 27 obszarach (tester parytetu liczy je ponownie i porównuje z tą tabelą).

Scalenie łatek 1.6.7, 1.9 i 1.10 (paczka 1.12.1) dopisało w obszarze 17 trzy wiersze „działa” (ludzie świata, relacje kibiców, trybuny) — razem 207 wierszy.

**Stan w karierze zawodnika po A–Z (etap 2) i scaleniu łatek kibiców:**

| stan | liczba |
|---|---|
| działa | 198 |
| nie dotyczy | 7 |
| czeka na 1.10 | 2 |
| **razem** | **207** |

Przed A–Z (po 2.0.0): działa 67, częściowo 49, brak 88. Domknięte w A–Z: 128 z 137 (etap 1: 106, etap 2 po scaleniu 2.0.4/2.0.5/1.12: 22); 7 „nie dotyczy”, 2 czeka na 1.10.

## Kalendarz 1:1 (kariera zawodnika = kalendarz menedżera)

* Zakładka „Kalendarz” kariery zawodnika renderuje **te same komponenty** co pulpit menedżera: `ui/PanelDnia.tsx` (dzień, pasek
  tygodnia, raport dnia, „Dalej” / „Do meczu”, wejścia na mecz na żywo), `ui/PanelOkresu.tsx` (okres przygotowawczy),
  `ui/KalendarzMiesiac.tsx` (miesiąc i rok; wpisy z jednej funkcji `ui/kalendarzZdarzenia.ts: zdarzeniaKalendarza`),
  `ui/KartaDnia.tsx` (szczegóły dnia), `ui/PrzejscieDnia.tsx` (kartka zmiany dnia), `ui/PrzyciskUefa.tsx`,
  `ui/PrzyciskSuperpucharu.tsx`, `ui/PanelBarazy.tsx`.
* Różnica trybów to tylko **perspektywa** (`ui/perspektywaKalendarza.ts: PerspektywaZawodnika`): „Dalej” liczy dzień kariery
  zawodnika, „Do meczu” staje w dniu meczu (`karieraZawodnika/mecz.ts: doMeczuZawodnika`), mecz na żywo idzie JEDNĄ drogą
  („Zagraj mecz” → `meczNaZywoDnia` → `MeczNaZywo` oczami zawodnika → `zakonczMeczZawodnika`), a karta dnia zamiast planowania
  zajęć drużyny (decyduje trener) pokazuje plan drużyny i zajęcia dodatkowe zawodnika.
* Mecz na żywo zawodnika: liga, puchar, sparing (okres i tydzień), liga juniorów U-17/U-19 (jedenastka akademii zawodnika;
  rywal — jego juniorzy albo kadra meczowa gości o sile z `silaJun`, tworzona przy starcie meczu i usuwana po nim:
  `karieraZawodnika/rywalJun.ts`; wynik → `ligaJuniorow.juniorKolejka` przez `s.meczLiveJun`), UEFA, Superpuchar, baraże; poza kadrą — mecz drużyny z trybun.
* Testy: `scripts/kalendarz-zawodnika/tester.ts`, sekcja 20 w `scripts/parytet-trybow/tester.ts`.

## Łatka 1.13: żywy świat + asystent AUTO A–Z

* **Żywy świat** — kluby, zawodnicy i trenerzy AI żyją sami w OBU trybach, bo robią to istniejące moduły świata wołane z
  `engine/dzien.ts: dalejDzien` i `engine/sezon.ts: nowySezon` (kariera zawodnika woła pełne `dalejDzien`): transfery i
  wypożyczenia między klubami AI w oknach PZPN (`sezon.ts: rynekAI`, `wypozyczenieAI`; okna wg szczebla), zwolnienia i
  zatrudnienia trenerów (`sezon.ts: trenerzyWTrakcie`, `data/trenerzy.ts: zwolnijTreneraAI / obsadzWakat / trenerzyNowySezon`),
  rozwój, urazy i końce karier (`koniecKariery/swiat.ts: emeryturaSwiata`), przejście do 2027/28 (`nowySezon`).
  Nowy moduł `engine/kronikaSwiata` niczego nie symuluje — **czyta** rejestr transferów i notatki (karuzela trenerska,
  emerytury) i raz w tygodniu wysyła „🌍 Żywy świat — przegląd tygodnia”, a po przełomie sezonu „🌍 Żywy świat — lato …”.
  Ta sama wiadomość jest w skrzynce menedżera i (`karieraZawodnika/dzien.ts`) w dzienniku zawodnika.
* **Jedna osoba = jedna twarz** — trener AI ma tożsamość `trenerId` (imię, nazwisko, kraj) i DNA od razu przy zatrudnieniu;
  zwolniony trener idzie na rynek z DNA i zabiera je do nowego klubu; nowy trener nie jest imiennikiem trenera innego klubu.
* **Asystent AUTO A–Z** — `generatorTaktyki/druzynaAZ.ts` + `index.ts: ustawDruzyneAZ`: jedna drużyna meczowa (formacja, XI,
  ławka, role: kapitan, karne, wolne, rożne, zmiany i liczba rezerwowych wg przepisów rozgrywek, taktyka pod rywala) dla
  menedżera z AUTO, trenera AI w karierze zawodnika i kadr (`ustawKadreAZ` — selekcjoner AI, gracz-selekcjoner z AUTO, mecz
  kadry na żywo). Jedna kontrola: `kontrolaDruzynyAZ`.
* **Z kalendarza zawodnika** — puchar juniorów U-17/U-19 i mecz reprezentacji (po powołaniu) grają się na żywo tą samą drogą co
  każdy mecz dnia (`meczNaZywoDnia → przygotujMeczZawodnika → MeczNaZywo → zakonczMeczZawodnika`); mecz kadry: drużyny
  meczowe na czas meczu (`generatorReprezentacji/naZywo.ts`), wynik i występy do meczu kadry (te same liczniki `z.kadry`).
  Mecze UEFA trafiają do meczów i statystyk zawodnika (koszyk „UE”).
* Testy: `scripts/latka113/tester.ts`, sekcja 22 w `scripts/parytet-trybow/tester.ts`.
* Luki: kariera menedżera przechodzi do nowego sezonu przyciskiem na pulpicie (jak dotąd; kariera zawodnika — sama);
  regulamin pucharów juniorów ZPN (dogrywka czy od razu karne) nie jest opublikowany jednolicie — gra przyjmuje rzuty karne
  bez dogrywki; kadra rywala w meczu kadry na żywo jest generowana (siła z tabeli krajów, imiona z narodowości rywala).
