# Mapa kodu (generowana: `python3 scripts/mapa-kodu.py`)

## src
- `ponowPobieranie.ts` (39) Ponawianie pobierania części gry (2.1.7). Gra ładuje ~180 części JS leniwie (import()); gdy hosting chwilowo o

## src/data
- `agenci.ts` (23) Agenci piłkarscy. Zawodnicy II liga → Ekstraklasa (poziom ≤ 3) mają REALNYCH agentów/agencje
- `aliasyNazwKlubow.ts` (66) Aliasy nazw klubów: nazwa WYŚWIETLANA różna od klucza.
- `barwy.ts` (2441) Prawdziwe barwy klubów (fakt publiczny). Emblemat rysuje się w tych kolorach.
- `barwyZHerbowStrojow.ts` (724) WYGENEROWANE przez scripts/stroje-audyt/barwy_z_herbow.py — nie edytuj ręcznie (README tamże).
- `barwyZeZrodel.ts` (184) WYGENEROWANE przez scripts/stroje-audyt/barwy_scal.py — nie edytuj ręcznie (README tamże).
- `budowaRealna.ts` (50) Prawdziwy wzrost i waga osób (Ekstraklasa → II liga, trenerzy, sędziowie) — assets/budowa-realna/*.json
- `cechyRealnych.ts` (39) WYGENEROWANE: scripts/twarze-podobienstwo/buduj.py — nie edytuj ręcznie (README tamże).
- `ciekawostki.ts` (221) Ciekawostki na ekranie ładowania i w menu — sprawdzone, ogólnie znane fakty o polskiej piłce i przepisach gry.
- `cljSklad.ts` (7) PLIK GENEROWANY — nie edytuj. Źródło: scripts/aktualizacja-swiata/konfig/sezony/RRRR-RR.json, pole „clj” (tylk
- `derby.ts` (706) Mecze derbowe / podwyższonego ryzyka — pary zwaśnionych klubów (prawdziwe polskie derby).
- `dolnoslaskie.ts` (993) Województwo DOLNOŚLĄSKIE — piramida IV liga → klasa B (2026/27), 4 podokręgi: Wrocław, Legnica, Wałbrzych, Jel
- `encyklopedia.ts` (4) Encyklopedia polskiej piłki — zweryfikowane dane (pl.wikipedia, 90minut.pl, pzpn.pl, RSSSF; adresy źródeł w ka
- `europa-kluby.ts` (74) Prawdziwe europejskie kluby — tylko FAKTYCZNE dane publiczne: nazwa, kraj, miasto, stadion, pojemność, rok zał
- `flagiKadry.ts` (56) Płótna kibiców na meczach reprezentacji (2.2.0): napis, układ i kolory odczytane ze zdjęć; zdjęć nie kopiujemy
- `flagiKibicow.ts` (210) Prawdziwe flagi kibiców wywieszane na stadionach (plik generowany: scripts/kibice/flagi/zapisz.py — nie edytow
- `flagiKibicowTypy.ts` (41) Typy danych prawdziwych flag kibiców (src/data/flagiKibicow.ts) — osobno, żeby kod startowy nie wciągał danych
- `geografiaPogody.ts` (92) Geografia pogodowa miejscowości (wybrzeże, góry, kotliny, doliny, biegun zimna) — czyste dane bez importów sil
- `godloRpDane.ts` (5) Godło RP (herb na koszulkach reprezentacji Polski) — plik wzoru z Wikimedia Commons „File:Herb_Polski.svg” (do
- `granice.ts` (23) Granice województw (uproszczone kontury, lon,lat) — na podstawie danych PRG/GUGiK (repozytorium ppatrzyk/polsk
- `grupyKibicow.ts` (7346) Prawdziwe grupy kibicowskie (ultras, ekipy, fankluby), nazwy trybun i zgody — tylko potwierdzone w źródłach
- `haleFutsalu.ts` (24) Sesja 7 (24.12.2026): PRAWDZIWE hale domowe klubów Futsal Ekstraklasy 2026/27 — tylko źródła oficjalne (strony
- `herby.ts` (3184) WYGENEROWANE — mapowanie id herbu → plik. Herby z regiowyniki.pl (użytek prywatny).
- `herbyFutsal.ts` (60) Herby klubów Futsal Ekstraklasy 2026/27 — PRAWDZIWE herby klubów (decyzja gracza 23.12, WSPOLNE_ZASADY: klub z
- `herbyGen.ts` (2034) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `herbyNazwy.ts` (3168) WYGENEROWANE — nazwa klubu (jak w danych gry) → klucz herbu w HERBY (src/data/herby.ts).
- `herbyObce.ts` (14549) WYGENEROWANE przez scripts/herby-obce/buduj.py — nie edytuj ręcznie (opis: scripts/herby-obce/README.md).
- `herbyOryginaly.ts` (16) WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap herby --napraw) — nie edytuj ręcznie.
- `herbyOryginalyNazwy.ts` (74) WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap herby --napraw) — nie edytuj ręcznie. Pliki: herbyOryg
- `herbyZagraniczne.ts` (5647) WYGENEROWANE przez scripts/herby-transferow/buduj.ts — nie edytuj ręcznie (opis: scripts/herby-transferow/READ
- `iii-liga-gr1.ts` (32) Poziom 4 — Betclic 3. Liga, grupa I (2026/2027; łódzkie / mazowieckie / podlaskie / warmińsko-mazurskie).
- `iii-liga-gr3.ts` (30) Poziom 4 — Betclic 3. Liga, grupa III (2026/2027; dolnośląskie / lubuskie / opolskie / śląskie).
- `kadryFutsalFE.ts` (318) G61 (sesja 3): PRAWDZIWE kadry i trenerzy drużyn Futsal Ekstraklasy — dosłownie ze stron kadr oficjalnego serw
- `kadryPlazaPE.ts` (19) G61 (sesja 3): PRAWDZIWE dane klubów Ekstraklasy piłki plażowej 2026 — oficjalny serwis BSWW (beachsoccer.com)
- `kadryPolskiFP.ts` (17) G61 (sesja 3): PRAWDZIWE dane reprezentacji Polski w piłce plażowej (mężczyźni) — oficjalny serwis BSWW (beach
- `kapitanowieRealni.ts` (55) Prawdziwa hierarchia kapitanów (kapitan, wicekapitan, 3. kapitan) klubów Ekstraklasy, 1. i 2. Ligi — stan pocz
- `karieryRealne.ts` (9) WYGENEROWANE: scripts/kariery/pobieranie/buduj.py — nie edytować ręcznie (opis: scripts/kariery/README.md).
- `karieryRealneTypy.ts` (17) Typy danych prawdziwych karier (src/data/karieryRealne.ts — generuje scripts/kariery/pobieranie/buduj.py).
- `kibiceSiec.ts` (123) Relacje kibicowskie zebrane w całym kraju (scripts/kibice: karty ekip stadionowioprawcy.net, sekcje „Kibice”
- `kluby.ts` (117) Kluby w grze. Edytuj śmiało: nazwa + miasto.
- `klubyZagrFikcyjne.ts` (10) Fikcyjne kluby zagraniczne z ofert wypożyczeń (wypozyczenia.kandydatOferty) — jedno miejsce nazw, z którego ko
- `kolorNaszywek.ts` (112) WYGENEROWANY: python3 -I scripts/naszywki-wektor/kolory.py — NIE edytować ręcznie.
- `kontrastHerbow.ts` (10) WYGENEROWANE przez scripts/herby-kontrast/kontrast.py — nie edytuj ręcznie.
- `kontrastLogoLig.ts` (248) WYGENEROWANE przez scripts/loga-lig/kontrast.py — NIE EDYTOWAĆ RĘCZNIE (python3 -I scripts/loga-lig/kontrast.p
- `krajowe-adresy.ts` (85) Realne nazwy stadionów i adresy klubów szczebli krajowych (Ekstraklasa / I / II / III liga).
- `ksztaltyDuzychStadionow.ts` (136) Kształty DUŻYCH stadionów (≥ ok. 36 tys. miejsc): kluby z pucharów europejskich, areny finałów, stadiony repre
- `ksztaltyStadionow.ts` (485) Przybliżony PRAWDZIWY kształt stadionów (3D): które boki mają trybuny, ile poziomów, dachy, narożniki, bieżnia
- `kujawsko-pomorskie.ts` (587) Województwo KUJAWSKO-POMORSKIE — piramida IV liga → klasa B (sezon 2026/2027).
- `lodzkie.ts` (555) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `lubelskie.ts` (441) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `lubuskie.ts` (396) Województwo LUBUSKIE — piramida IV liga → klasa B (sezon 2026/2027). Dwa podokręgi: Gorzów Wlkp. (północ) i Zi
- `malopolska.ts` (695) WYGENEROWANE z regiowyniki.pl, sezon 2026/2027 — oryginalne nazwy i herby klubów.
- `malopolskaPpn.ts` (540) WYGENEROWANE: python3 -I scripts/przynaleznosc/mzpn_grupy.py — klasy A i B podokręgów MZPN 2026/27, których br
- `mazowieckie.ts` (769) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `miasta.ts` (436) Przybliżone współrzędne miast (pomorskie i małopolskie) do liczenia odległości wyjazdów.
- `miastaDodatkowe.ts` (1633) Współrzędne mniejszych miejscowości klubów niższych lig (4 województwa) — geokodowane z OpenStreetMap (Nominat
- `miastaWoj.ts` (175) Współrzędne miejscowości, których nazwy powtarzają się w różnych województwach (klucz: „województwo|miejscowoś
- `nagrodyCentralne.ts` (142) Trofea, medale, premie i nagrody indywidualne SZCZEBLA CENTRALNEGO (PZPN, Ekstraklasa SA, media) — stan 2026/2
- `nagrodyZpn.ts` (319) Nagrody i trofea WOJEWÓDZKICH związków piłki nożnej (ZPN) i ich podokręgów — dane, nie kod.
- `narodowosci.ts` (147) Narodowości zawodników (obcokrajowcy od Klasy B po Ekstraklasę). Dane generyczne (popularne imiona/nazwiska).
- `naszywkiWektor.ts` (10) WYGENEROWANY: python3 -I scripts/naszywki-wektor/wektoryzuj.py — NIE edytować ręcznie.
- `nazwy.ts` (72)
- `nazwyKlubowOficjalne.ts` (224) WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap nazwy --napraw) — nie edytuj ręcznie.
- `nazwyLigOficjalne.ts` (243) Oficjalne nazwy rozgrywek 2026/27 (z nazwami sponsorów tytularnych i oznaczeniami grup wg komunikatów ZPN:
- `noweKluby.ts` (51) Dane generatora nowych klubów (#1160): pula PRAWDZIWYCH miejscowości bez klubu w grze (OSM/PRNG/TERYT — boisko
- `obozy.ts` (543) Obozy kibicowskie (patronat): lokalne kluby sympatyzujące z dużym klubem (fankluby, sekcje terenowe),
- `opolskie.ts` (483) Województwo OPOLSKIE — piramida IV liga → klasa B (sezon 2026/2027). OZPN nie ma podokręgów — wszystkie klasy
- `otoczenieOsm.ts` (5398) Prawdziwe otoczenie stadionów z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap): budynki, drzewa, l
- `paletyLogoLig.ts` (112) WYGENEROWANE przez scripts/oprawa-rozgrywek/paleta.py — NIE EDYTOWAĆ RĘCZNIE (python3 -I scripts/oprawa-rozgry
- `podkarpackie.ts` (922) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `podlaskie.ts` (133) Województwo PODLASKIE — piramida IV liga → klasa A (sezon 2026/2027). W podlaskim NIE MA klasy B
- `podzialTrybun.ts` (15) Podział pojemności stadionu na trybuny (plan 2D z góry i typowy stadion 3D) — czysta funkcja, bez zależności.
- `pojemnosci.ts` (2993) Prawdziwe pojemności stadionów (fakt; źródła: stadiony.net / stadiumdb.com / Wikipedia).
- `pomorskie.ts` (705) Województwo POMORSKIE — podokręg Gdańsk. Prawdziwe kluby III liga → Klasa B (nazwy + miasta: pl.wikipedia.org,
- `pozycje.ts` (117) Szczegółowe pozycje boiskowe (nad 4 kategoriami używanymi przez formacje/silnik).
- `prezesiKlubow.ts` (86) Prawdziwi prezesi klubów Ekstraklasy, I i II ligi 2026/27 (sesja 7, sprawdzenie 24.12.2026 po południu).
- `producenciStrojow.ts` (16) Fikcyjne marki strojów (dostawcy strojów klubowych) — bez znaków towarowych i bez podobieństwa do prawdziwych
- `przydomki.ts` (286) Realne, powszechnie znane przydomki klubów (koloryt). Tylko potwierdzone — reszta bez przydomka.
- `przyspiewki.ts` (3625) Prawdziwe przyśpiewki kibiców (krótkie, z dopingu) — tylko znalezione w źródłach (śpiewniki kibiców, prace nau
- `przyspiewkiWulgarne.ts` (63) Wulgarne przyśpiewki kibiców (decyzja gracza z 29.12, zmienia zasadę 40 tylko w części o wulgaryzmach): prawdz
- `regionalne-adresy.ts` (1302) Realne stadiony i adresy klubów niższych lig (IV liga → klasa B) wszystkich 4 województw.
- `relacjeKibicow.ts` (4038) Relacje kibicowskie (zgody, układy, kosy) — tylko potwierdzone w źródłach (stadionowioprawcy.net, Wikipedia, p
- `relacjeKibicowSiec.ts` (1516) PLIK GENEROWANY — scripts/kibice/scal.py (nie edytować ręcznie). Źródła i daty odczytu: scripts/kibice/zrodla.
- `renoma.ts` (102) Kalibracja renomy (siły marki) klubu. Renoma wpływa na budżet, pojemność stadionu, frekwencję i premię do umie
- `role.ts` (86) Role taktyczne zawodników (jak w Football Managerze, po polsku) — per kategoria pozycji. Gracz wybiera rolę w
- `sciezkaDomyslna.ts` (10) Osobny moduł bez importu silnika — zapobiega cyklowi swiat.ts ↔ sciezki.ts (błąd TDZ przy starcie).
- `sciezki.ts` (25) Regiony do wyboru przy nowej grze. Małopolska (podokręgi krakowskie) + Pomorskie (podokręg Gdańsk).
- `sciezkiGen.ts` (11) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `sedziowie.ts` (233) Kadra sędziowska świata wg realiów PZPN.
- `sedziowieDebiuty.ts` (174) WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py (z profili sędziów w archiwum 90minut) — nie edytować ręc
- `sedziowieFifa.ts` (165) Sędziowie międzynarodowi FIFA spoza UEFA — oficjalna lista obsady MŚ 2026 („FIFA World Cup 2026 — List of appo
- `sedziowieKs.ts` (356) REALNI sędziowie szczebla centralnego PZPN 2026/27 — z komunikatów obsad PZPN (Ekstraklasa, 1. i 2. Liga) i „L
- `sedziowieUefa.ts` (341) WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py — nie edytować ręcznie.
- `sedziowieUefaZespoly.ts` (329) Dane z scripts/sedziowie/zrodla/surowe/uefa_zespoly.json (pobierz_uefa_obsady.py). Sekcja „zespoly_uefa” gener
- `sedziowieZpnRealni.ts` (2063) WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py — nie edytować ręcznie.
- `silaKlubow.ts` (3740) WYGENEROWANE przez scripts/sila/kalibruj.ts — nie edytuj ręcznie (zmiana: python3 scripts/sila/pobierz.py, pot
- `slaskie.ts` (873) Województwo ŚLĄSKIE — piramida IV liga → klasa B/C (2026/27), 12 podokręgów Śl. ZPN; V liga w 2 grupach, klasa
- `stadionyOsm.ts` (5944) Układ obiektów klubów odwzorowany z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap): wymiary boiska
- `stroje.ts` (228) Prawdziwe stroje klubów (komplety z pola: domowy, wyjazdowy, trzeci) — kolory z prezentacji strojów, sklepów k
- `strojeBramkarzy.ts` (100) Prawdziwe stroje bramkarskie klubów (kolory przybliżone z publicznych źródeł: sklepy klubowe, producenci stroj
- `strojeWeryfikacja.ts` (101) Weryfikacja prawdziwych strojów 2026/27 — Ekstraklasa, Betclic 1. Liga i Betclic 2. Liga (paczka 2 „Stroje”, 9
- `swietokrzyskie.ts` (189) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `trenerzy.ts` (350) Trenerzy klubów (pierwsi szkoleniowcy). REALNI, AKTUALNI trenerzy tylko od Ekstraklasy do II ligi (poziom 1–3)
- `twarzeRealne.ts` (588) Twarze prawdziwych osób NA PODOBIEŃSTWO (paczka P8, pkt 42). Część danych (między znacznikami <dane>) jest WYG
- `warminsko-mazurskie.ts` (270) Województwo WARMIŃSKO-MAZURSKIE — piramida IV liga → klasa B (sezon 2026/2027).
- `wielkopolskie.ts` (772) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `wojewodztwaGen.ts` (300) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `wojewodztwaGenDane.ts` (8957) WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źró
- `zachodniopomorskie.ts` (744) Województwo ZACHODNIOPOMORSKIE — piramida IV liga → klasa B (sezon 2026/2027).
- `zalozenie.ts` (2415) Rok założenia klubu (fakt publiczny). Znane kluby + pomorskie III/IV/V ligi (z infoboksów Wikipedii).
- `zmianyNazwKlubow.ts` (62) Zmiany nazw drużyn w danych gry (nazwa w grze = nazwa w tabeli rozgrywek ZPN sezonu 2026/27: regiowyniki.pl, 9
- `znakiMorfow.ts` (4) Suwaki kształtu twarzy, które siatka portretu (glowa3d) ma zapisane odwrotnie niż opis w edytorze i model 3D:
- `znakiRozgrywek.ts` (7) WYGENEROWANY: python3 -I scripts/naszywki-wektor/znaki_rozgrywek.py — NIE edytować ręcznie.

## src/data/archiwum
- `centralne.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `dolnoslaskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `index.ts` (147) Archiwum sezonów: PRAWDZIWE tabele końcowe ostatnich sezonów (IV liga → najniższa klasa w 16 województwach ora
- `kujawsko-pomorskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `lodzkie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `lubelskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `lubuskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `malopolskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `mazowieckie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `opolskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `pliki.ts` (21) WYGENEROWANE przez scripts/archiwum/pobierz.py — rejestr plików archiwum (kolejność: województwa, centralne).
- `podkarpackie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `podlaskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `pomorskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `slaskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `swietokrzyskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `warminsko-mazurskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `wielkopolskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc
- `zachodniopomorskie.ts` (4) WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końc

## src/data/kluby-europejskie
- `baza.ts` (452) WYGENEROWANE: scripts/puchary-europejskie/buduj_kluby.py — nie edytować ręcznie (format: typy.ts, README.md).
- `herby.ts` (5) WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie. Nazwy klubów pucharowych 2026/27 (pol
- `historia.ts` (7307) WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie (opis: scripts/kluby-europejskie/READM
- `index.ts` (31) Kluby zagraniczne w europejskich pucharach: baza (ranking UEFA 2026) + dane z data/europa-kluby.ts (stadion, b
- `kadry.ts` (434) WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie (opis: scripts/kluby-europejskie/READM
- `kraje.ts` (84) Federacje UEFA (55) — współczynniki krajowe sezonów 2021/22–2025/26 i ranking krajowy, który wyznacza listę do
- `otoczenie.ts` (426) Otoczenie stadionów klubów europejskich z OpenStreetMap (© autorzy OpenStreetMap, ODbL) — ten sam format binar
- `polozenie.ts` (424) WYGENEROWANE: scripts/puchary-europejskie/polozenie.ts — nie edytować ręcznie.
- `rynek.ts` (410) WYGENEROWANE: scripts/kluby-uefa/rynek.ts — nie edytować ręcznie. Kluby LM/LE/LK z prawdziwą kadrą i trenerem
- `sezon2026.ts` (52) Prawdziwa obsada sezonu 2026/27 (kolejność ligowa kwalifikowanych drużyn i zdobywcy pucharów krajowych) — pier
- `szczegoly.ts` (439) WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie (opis: scripts/kluby-europejskie/READM
- `typy.ts` (65) FORMAT DANYCH KLUBU ZAGRANICZNEGO (europejskie puchary) — opis w src/engine/generatorPucharowEuropejskich/READ
- `typyRealne.ts` (60) Rozszerzenia wspólnego formatu klubów zagranicznych (typy.ts) — dane agenta „prawdziwe kluby europejskie”
- `uzupelnienia.ts` (439) WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie (opis: scripts/kluby-europejskie/READM

## src/data/przynaleznosc
- `dolnoslaskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `index.ts` (33) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — rejestr danych przynależności terytorialnej klubów (16
- `kujawsko_pomorskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `lodzkie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `lubelskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `lubuskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `malopolskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `mazowieckie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `opolskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `podkarpackie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `podlaskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `podzial.ts` (382) Podział terytorialny 16 wojewódzkich ZPN w sezonie 2026/27: okręgi/podokręgi (OZPN, PPN, podokręgi Śl. ZPN, po
- `pomorskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `slaskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `swietokrzyskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `warminsko_mazurskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `wielkopolskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po
- `wszystkie.ts` (19) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — dane wszystkich 16 ZPN w jednej części ładowanej leniwi
- `zachodniopomorskie.ts` (6) WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/po

## src/data/reprezentacje-zagraniczne
- `flagi.ts` (218) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `herby.ts` (151) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `kadry.ts` (6) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `kodyKrajow.ts` (4) WYGENEROWANE przez scripts/herby-kadr/kody.ts z kraje.ts — nie edytuj ręcznie.
- `kraje.ts` (7) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `otoczenie.ts` (406) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `stadiony.ts` (219) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `stroje.ts` (8) WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).
- `typy.ts` (71) Prawdziwe reprezentacje rywali Polski (55 federacji UEFA + uczestnicy MŚ 2026) — typy danych. Pliki z danymi (

## src/engine
- `akcjeKatalog.ts` (556) Katalog zachowań kibiców na polskich stadionach (derby, mecze podwyższonego ryzyka, zwykłe kolejki).
- `analizaPrzerwy.ts` (44) P48 (2.1.22, sesja 2): analiza na przerwie meczu na żywo — dane wyłącznie z silnika (statystyki 1. połowy:
- `asystentPrzepisow.ts` (32) Lista 2, #196–#197: asystent przepisów — wyjaśnia, dlaczego zawodnik nie może zagrać (z podstawą prawną),
- `atrybuty.ts` (73) System atrybutów i OVERALL zawodnika (własny, oryginalny).
- `bezZrodel.ts` (100) Teksty dla gracza BEZ ŹRÓDEŁ (polecenie użytkownika): w grze nie pokazujemy URL-i, nazw serwisów, z których br
- `bezpieczenstwo.ts` (345) Bezpieczeństwo meczów (wg ustawy o bezpieczeństwie imprez masowych — uproszczone):
- `budowa.ts` (267) „Generator budowy ciała” — wzrost (cm), waga (kg), BMI, somatotyp i szerokość sylwetki KAŻDEJ osoby w grze:
- `budowaGra.ts` (331) Budowa ciała w stanie gry: wypełnianie wzrostu/wagi (prawdziwe dane → DNA), rozwój juniorów i starzenie,
- `budowy.ts` (188) Budowy jako projekty: przetarg (fikcyjne firmy budowlane), czas budowy w dniach, zaliczka i rozliczenie,
- `budzetZarzadu.ts` (68) Budżet sezonu z zarządem (#84): na start sezonu ustalacie wariant budżetu (limit tygodniowych płac + budżet
- `celeZarzadu.ts` (116) Cele zarządu (krótko- i długofalowe) dopasowane do AKTUALNEJ ligi, siły kadry, budżetu i ambicji klubu.
- `centrumPrzepisow.ts` (86) P120 (2.1.18): centrum przepisów sezonu — jeden ekran ze zmianami IFAB / PZPN / ZPN sezonu 2026/27 i ich skutk
- `charakter.ts` (22) Charakter każdej generowanej osoby (sztab, trenerzy, działacze) — stały, wynika z DNA osoby (bez DNA: id, imię
- `czasZdarzen.ts` (32) Czas zdarzenia meczu (2.1.19, zgłoszenie sesji 2): połowa i minuta doliczona zapisane przy zdarzeniu — „45+1”
- `daneLeniwe.ts` (49) Punkt 35 (start na iPhonie): duże dane silnika POZA paczką startową. Menu gry ich nie potrzebuje — potrzebuje
- `debiutLM.ts` (38) Naszywka „DEBIUT” w Lidze Mistrzów (paczka P3, punkt 52) — JEDEN moduł dla kariery menedżera i kariery zawodni
- `derby.ts` (146) Wydajność (scripts/wydajnosc): jestDerby/jestPrzyjazn są wołane tysiące razy na kolejkę (kronika świata, rywal
- `dna.ts` (331) „DNA wyglądu” — jedno źródło unikalności KAŻDEJ osoby w grze (zawodnik, junior, trener, sztab, sędzia, prezes,
- `dodatkiDnia.ts` (20) Dzienny hak dodatków rundy 9 (audyt propozycji 9.12.2026): urodziny i wiek z daty (pkt 16), ogłoszenie klasyfi
- `dyrektorzy.ts` (20) 2.1.20 [sztab][akademia] (sesja 5): automaty dyrektorów — dyrektor sportowy (sztab: przedłużenia, następcy, wa
- `dzien.ts` (608)
- `dziennik.ts` (300) Dziennik kariery trenera — oś czasu kluczowych momentów (debiut, pierwsza wygrana, awanse/spadki, tytuły,
- `etapyAsync.ts` (74) Budowa świata i start kariery kawałkami (paczka P17): wykonuje generator etapów silnika (engine/swiat.ts → now
- `europa.ts` (282) Europejskie puchary — format OBOWIĄZUJĄCY OD SEZONU 2024/25 (reforma UEFA).
- `extranet.ts` (231) Extranet PZPN i karty zawodników (#79) + certyfikat ITC dla zawodników z zagranicy (#126).
- `flagi.ts` (191) Kultura trybun: młyn (sektor najzagorzalszych kibiców z gniazdowym, bębnem i megafonem), oflagowanie płotu
- `flagiKadry.ts` (45) Flagi na meczach reprezentacji (2.2.0): na meczach Polski kibice klubów z całego kraju wieszają biało-czerwone
- `flagiRealne.ts` (28) Prawdziwe flagi kibiców (src/data/flagiKibicow.ts) — dane ładowane leniwie (import()), żeby nie powiększać pac
- `hakiSilnika.ts` (13) 2.1.23 (sesja 2): komplet modułów silnika, które przy imporcie rejestrują haki (ustawHak…, zarejestruj…, sluch
- `historiaOsob.ts` (33) Historia osób świata gry → wspólny generator starzenia (2.0.0). Jeden mechanizm dla kariery menedżera i karier
- `jezyki.ts` (265) Języki w szatni: cudzoziemiec, który nie zna jeszcze polskiego, mówi w swoim języku (głosem w tym języku),
- `juniorzy.ts` (288) Zespół juniorów (U-21) i akademia „z ulicy". Osobny skład młodzieżowy przy Twoim klubie:
- `kalendarz.ts` (401) Kalendarz sezonu: realny polski rytm jesień–wiosna z przerwą zimową.
- `kalibracja.ts` (173) KALIBRACJA SILNIKA — jedno miejsce na stałe dostrojone „laboratorium silnika” (scripts/laboratorium/symuluj.ts
- `karnacja.ts` (84) Karnacja osoby wg narodowości i pochodzenia — jedno źródło prawdy dla portretów 3D (ui/three/twarzParametry.ts
- `kartaMeczu.ts` (121) Karta meczu — dane zapowiedzi (mecz przyszły) z żywego stanu gry: forma, tabela, bezpośrednie mecze, kontuzje
- `karty.ts` (235) Karty kolekcjonerskie zawodników (w stylu kart „Ultimate Team"): kolor/ranga wg overall (brąz/srebro/złoto)
- `karyTrybunSwiata.ts` (40) 2.1.25 — kary za trybuny w meczach świata (kluby AI), jeden mechanizm z meczami klubu gracza.
- `kibice.ts` (187) Kibice z charakterem — zwłaszcza na derbach i meczach podwyższonego ryzyka: graffiti na sektorze gości,
- `klubowyMs.ts` (42) 2.1.20 P98: Klubowe Mistrzostwa Świata FIFA w kalendarzu świata — kwalifikacja klubów UEFA i ogłoszenie uczest
- `kolejnoscGrup.ts` (51) Naturalna kolejność grup lig: „gr. I < gr. II < … < gr. X”, „grupa 2 < grupa 10”, „Poznań 1 < Poznań 2”.
- `konferencje.ts` (163) Konferencje prasowe — PRZEDMECZOWE i POMECZOWE, po 3–4 pytania zależne od sytuacji.
- `koszulkaTransferu.ts` (129) Numer na koszulce po transferze (kupno, sprzedaż, wolny transfer, wypożyczenie, powrót z wypożyczenia) i cieka
- `kreatorMenedzera.ts` (138) Kreator menedżera (łatka 1.12) — wygląd i profil trenera gracza na TYCH SAMYCH modułach co kreator zawodnika:
- `licencjaKlubu.ts` (110) Licencja klubowa jako warunek awansu (R101) i stadion zastępczy (R102) — realia PZPN.
- `licencje.ts` (133) Licencje trenerskie UEFA (C → B → A → PRO): doświadczenie daje prawo zapisu, licencję zdobywa się na płatnym k
- `liczebnoscGrupZpn.ts` (27) Najwyższa liczebność grup najniższych klas wg regulaminów wojewódzkich ZPN — tylko tam, gdzie regulamin ją pod
- `ligaJuniorow.ts` (408) Rozgrywki juniorskie — liga i puchar w dwóch kategoriach: U-19 (juniorzy starsi) i U-17 (juniorzy młodsi),
- `losuj.ts` (68) P43 (sesja 3, 2.1.19): źródło losowości. Poza meczem — Math.random (bez zmian). W `zLosem(stan, fn)` — generat
- `mecz.ts` (1291)
- `meczNaZywo.ts` (1946) Mecz na żywo: symulacja minuta po minucie meczu Twojej drużyny, z możliwością zmian taktyki i zmian zawodników
- `mediaFikcyjne.ts` (28) Łatka 1.19 (pkt 39): media w grze są WYMYŚLONE (gazety, portale, radia, telewizje regionalne, redakcje dzienni
- `miaryCiala.ts` (16) Wymiary ciała dorosłego z wzrostu i wagi. ŹRÓDŁO: ANSUR II (2012 Anthropometric Survey of U.S. Army Personnel,
- `migracjaMarek.ts` (27) 1.6.3: zmiany nazw fikcyjnych marek w zapisach. Indeksy PRODUCENCI (sezon.ts) bez zmian — zmienia się tylko na
- `modeleMeczu.ts` (38) P52 (przeniesione z claude/agent-herby-2117 cf8cf29f6, decyzja sesji nadrzędnej; pomiar powtórzony na tej gałę
- `muzeum.ts` (161) Muzeum klubu: historia sezonów (z kadencji trenera), legendy klubu (najwięcej meczów / goli w barwach klubu),
- `nagrody.ts` (473) System nagród: trofea zespołowe (mistrzostwa wszystkich szczebli, awanse, puchary centralne i ZPN, superpuchar
- `napisKoszulki.ts` (160) Napis nad numerem na koszulce (łatka 1.12) — JEDEN moduł dla kariery menedżera i kariery zawodnika:
- `nazwaLigiTekst.ts` (154) JEDNA funkcja nazw lig w tekstach gry (audyt 2026, uwaga 307). Wewnętrzne nazwy lig z danych („IV liga TEXOM m
- `noweKlubySwiata.ts` (22) 2.1.21 (sesja 2, #87): przegląd klubów założonych w grze (generatorNowychKlubow — zgłoszenia do najniższej kla
- `obsadaSedziowska.ts` (132) Obsada sędziowska według szczebla rozgrywek (#135).
- `odmiana.ts` (226) Odmiana nazw klubów (i lig) w zdaniach: dopełniacz („kibice Olimpii Godzięcin”) i narzędnik („mecz z Olimpią G
- `ofertyPracy.ts` (170) Oferty pracy dla trenera — realistycznie (PZPN): zasięg szczebli zależny od dorobku i licencji UEFA,
- `okres.ts` (323) Okresy przygotowawcze: LATO (po sezonie) i ZIMA (po rundzie jesiennej) — urlop, przygotowania, sparingi, obozy
- `oprawy.ts` (63) Oprawy kibicowskie — każda jest INNA i nigdy się nie powtarza (niepisana zasada polskich trybun).
- `osiagniecia.ts` (92) Osiągnięcia trenera (odblokowywane w trakcie kariery) i poziomy trudności.
- `pilki.ts` (48) Piłka meczowa wg rozgrywek — łatka 1.11.2: dane i reguły w engine/pilkaRozgrywek (katalog piłek 2026/27, przyp
- `planDnia.ts` (199) Planowanie dni w kalendarzu (jak w Football Managerze): w każdy dzień bez meczu możesz ustawić zajęcia drużyny
- `podatekNieruchomosci.ts` (58) Punkt 108 (lista 2): podatek od nieruchomości za własny obiekt klubu. KROK 0 — źródła (w UI tylko nazwy aktów,
- `podpisKlubow.ts` (30) Sesja 2 (zapis = gra bez przerwy): podpis klubów świata do kluczy pamięci indeksów budowanych z klubów (miejsc
- `podsumowanie.ts` (83) Podsumowanie sezonu jak w telewizyjnym magazynie: kolejne plansze (tabela, strzelcy, mecz sezonu, seria, derby
- `pogoda.ts` (120) Pogoda meczowa — z wyraźnym akcentem nadmorskim (Pomorze). Wpływa na grę (mniej goli przy wietrze/deszczu/szto
- `porownanieZawodnikow.ts` (107) P115 (2.1.18): porównanie 2–3 zawodników obok siebie (skauting, transfery, kadra) — atrybuty, statystyki na 90
- `potencjalWidoczny.ts` (51) P62 (2.1.20): niepewny, ale widoczny potencjał — przedział zamiast liczby, pewność rośnie z obserwacjami.
- `powtorkaMeczu.ts` (62) P50 — powtórka meczu z zapisu zdarzeń (przeniesione z claude/agent-herby-2117 194d93db4, decyzja sesji nadrzęd
- `pozycjeSezonu.ts` (27) Punkt 194 (lista 2): przebieg sezonu klubu gracza — miejsce w tabeli po każdej rozegranej kolejce ligowej. Zap
- `ppZpn.ts` (172) Puchar Polski na szczeblu wojewódzkich ZPN — sezon 2026/27, wg regulaminów pucharowych związków:
- `prezentacja.ts` (87) Prezentacja nowego zawodnika — scenariusz dialogów (prezes, trener, zawodnik, tłumacz, dziennikarze, kibice) z
- `projektTrybuny.ts` (98) Projekt trybuny przy rozbudowie stadionu: lokalizacja, konstrukcja, zadaszenie, krzesełka (rodzaj, kolory, wzó
- `protokolMeczu.ts` (75) P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minut
- `protokolMeczuKartki.ts` (87) P47 (2.1.26, sesja 2): kategoria kartki w protokole meczu — wyłącznie oficjalne kategorie Przepisów Gry IFAB.
- `przedDniem.ts` (12) obraz — ui/zapis.ts przygotujNowaGrePozniej). Moduł bez importów; dalejDzien i dalejDzienZawodnika wołają prze
- `przedmecz.ts` (202) Przed meczem: szatnia (przebranie, rozmowy zawodników), rozgrzewka na boisku i ostatnie słowa trenera.
- `przelomSezonu.ts` (42) Łatka 1.14: JEDEN przełom sezonu dla obu trybów. Kariera menedżera („Dalej”, „Do meczu”, przewijanie kalendarz
- `przelozeniaMeczow.ts` (25) P95 (2.1.20): przełożenia meczów klubu gracza w jednym miejscu — powód, organ, decyzja, zaległości (termin rez
- `przepisyDlaczego.ts` (120) P18 (audyt listy 150): asystent przepisów „Dlaczego?” — JEDEN słownik wyjaśnień do blokad i ostrzeżeń przepiso
- `przepisyGry2026.ts` (37) Łatka 1.17 — nowe Przepisy Gry IFAB 2026/27 w silniku meczu (jedna reguła dla meczu na żywo w karierze menedże
- `przyspiewki.ts` (52) Przyśpiewki na trybunach: dobór do sytuacji (wynik, derby/kosa, zgoda). Zasada 40: na trybunę trafiają tylko t
- `puchar.ts` (835) Puchar — jak w Polsce: najpierw wojewódzki (regionalny) Puchar Polski dla amatorów,
- `pzpnCykl.ts` (56) Haki cyklu gry dla realiów PZPN: Extranet/badania/ITC (#79, #126), zgłoszenie drużyny i wycofania (#133),
- `raportTransferowy.ts` (51) 2.1.19 P80: raport transferowy sezonu — dla każdego klubu (gracz i AI, obie kariery), z rejestru transferów:
- `realia.ts` (332) Realia polskiej piłki — partia urealnień (lista 100 propozycji): przepisy ZPN, życie niższych lig, kalendarz
- `realia5.ts` (953) Lista 2 urealnień — partia 1: statut i uchwały PZPN o zawodnikach + regulaminy rozgrywek.
- `region.ts` (193) Życie regionu — każde z 10 województw ma własne, prawdziwe media i instytucje:
- `regiony.ts` (220) Regiony klubów: województwo i podokręg — żeby awanse i spadki były realne (PZPN/ZPN):
- `regulyZpn.ts` (161) Regulaminy awansów, spadków i baraży 2026/27 — każdy wojewódzki ZPN i podokręg, granice od IV ligi w dół.
- `rehabilitacja.ts` (60) P56 (2.1.20): rehabilitacja z decyzjami — operacja albo leczenie zachowawcze (urazy ciężkie), pełna rehabilita
- `rejestrTransferow.ts` (146) Rejestr transferów wszystkich klubów (Ekstraklasa → klasa B): kto przyszedł / odszedł, skąd / dokąd, na jakich
- `rejestracjaZawodnika.ts` (132) Rejestracja nowego zawodnika w systemie PZPN (łatka 1.12) — JEDEN moduł dla kariery zawodnika (kreator kariery
- `reorganizacja.ts` (31) Reorganizacje lig (#134): ZPN co jakiś czas zmienia system rozgrywek na szczeblu wojewódzkim (np. nowa grupa V
- `reprezentacje.ts` (111) Reprezentacje: powołania w przerwach FIFA (wrzesień, październik, listopad, marzec; czerwiec — mecze po sezoni
- `resetModulow.ts` (24) Łatka 1.14 (dryf świata): pamięć modułów silnika, która żyje dłużej niż jedna gra (pamięci podręczne, rejestry
- `rezerwy.ts` (218) Zespoły jednego klubu (I, II, III) — wspólna kadra i gra w różnych zespołach wg uchwały PZPN IX/140 §4
- `rozbicieNoty.ts` (104) P46 (2.1.18): rozbicie noty meczowej 1–10 — co dało plus, co minus. Bez nowej mechaniki: składniki to te same
- `rozmowy.ts` (194) Rozmowy trenera z zawodnikiem. Tematy zależą od sytuacji (forma, rola, wiek, kontrakt, kontuzja, kartki, plotk
- `rozstrzygniecie.ts` (66) Rozstrzyganie meczów pucharowych i barażowych (symulacja, gdy mecz nie jest oglądany na żywo) — wg Przepisów G
- `rynekGracza.ts` (121) Rynek wokół klubu gracza: oferty wypożyczenia za wystawionych, licytacje (kilka klubów), oferty za amatorów
- `rynekRealia.ts` (87) Realizm rynku transferowego klubów AI: kto realnie zmienia szczebel w dół, a kto idzie tylko na wypożyczenie.
- `serwisKraj.ts` (44) Wiadomości z kraju (#52): serwis informacyjny ze świata gry po każdej kolejce — Ekstraklasa i I liga (lider, h
- `sezon.ts` (5513)
- `sezonZawodnika.ts` (42) Bilans BIEŻĄCEGO sezonu zawodnika = seniorzy (z.mecze/gole/asysty — liga, puchary, rezerwy liczone przez silni
- `silaKlubow.ts` (84) Siła klubów wg PRAWDZIWYCH wyników (kalibrator scripts/sila/kalibruj.ts → src/data/silaKlubow.ts).
- `skauting.ts` (499) Rozbudowany scouting talentów — serce pracy skauta. Wysyłanie w regiony świata,
- `skladMinimum.ts` (64) najpierw dostępni z kadry pierwszego zespołu, potem juniorzy z akademii (16+, powołanie na mecz), na końcu
- `sklep.ts` (313) Sklep klubowy: własna kolekcja szalika i koszulki meczowej (replika z nazwiskiem zawodnika).
- `skrzynka.ts` (116) Skrzynka wiadomości — jedna stała limitu i ochrona WAŻNYCH wiadomości.
- `spadekWiekowy.ts` (31) Spadek formy sportowej z wiekiem (2.0.0) — JEDNA reguła dla wszystkich zawodników świata (AI, wolni, zawodnik
- `sparingRelacja.ts` (39) Relacja ze sparingu (w trakcie sezonu i w okresie przygotowawczym): wynik z meczu na żywo albo szybkiej symula
- `statyKlubowe.ts` (42) Audyt 2026 r6 — statystyki zawodnika W BARWACH obecnego klubu (sezon bieżący).
- `superpucharNaZywo.ts` (49) STS Superpuchar Polski z udziałem klubu gracza — rozgrywany NA ŻYWO w swoim terminie (lipiec, przed startem Ek
- `swiat.ts` (1195)
- `sztab.ts` (490) Sztab szkoleniowy KAŻDEGO klubu (Ekstraklasa→B klasa, oba województwa) — specjaliści działają jak piłkarze:
- `taktyka.ts` (590) TAKTYKA — własne formacje (siatka slotów jak w Football Managerze), instrukcje zespołowe i indywidualne, stałe
- `testy.ts` (208) Zawodnicy na testach (realia niższych lig, IV liga → klasa B). Testowani to WOLNI zawodnicy (wolna karta):
- `transfery.ts` (437) Transfery rozłożone w czasie (dni kalendarza), z realiami polskiego futbolu:
- `trenerProfil.ts` (148) Profil trenera gracza: edycja danych osobowych + uprawnienia licencyjne wg uchwał PZPN o licencjach trenerskic
- `trening.ts` (235) System treningu — rozbudowany. Trzy warstwy, wszystkie wpływają na rozwój Twojej kadry:
- `treningLive.ts` (82) Trening „na żywo" (dla chętnych): program zajęć z bloków ćwiczeń, zdarzenia na boisku z decyzjami trenera,
- `tryby.ts` (42) Tryby gry (lista 2: #199 „sezon jednej rundy”, #200 wyzwanie „Ratuj klub przed upadłością”).
- `tworzenieKlubu.ts` (302) Tworzenie klubu (łatka 2.0.0) — LUSTRO engine/tworzenieZawodnika.ts dla kreatora klubu. Jeden moduł dla obu tr
- `tworzenieZawodnika.ts` (61) Tworzenie i edycja wyglądu zawodnika — JEDEN moduł dla kariery menedżera i kariery zawodnika (docs/ZASADA_JEDN
- `types.ts` (937) behawioralne (wpływ na mecz, kontuzje, formę, transfery):
- `ukladTrybun.ts` (121) UKŁAD TRYBUN NA DZIAŁCE STADIONU (czyste dane, bez three.js — używane w oknie projektu, w planie 2D, w duchu 3
- `umiejetnosci.ts` (547) Szczegółowe umiejętności zawodnika — model jak w Football Managerze (skala gry 1–99, spójna z OVR).
- `umowyWstepneAI.ts` (84) P72: umowy wstępne zawierane przez kluby AI (obie kariery) — ten sam stan co umowa wstępna gracza (z.przyszlyK
- `uprawnieniaTrenera.ts` (38) P112 (2.1.18): uprawnienia trenera — praca wyżej bez wymaganej licencji jest zablokowana, wyjątki ograniczone
- `urazy.ts` (195) KONTUZJE W DNIACH — realne typy urazów i czasy przerwy, etapy powrotu (leczenie → indywidualny trening → pełny
- `urazyMeczu.ts` (118) 2.1.22 (sesja 2): JEDNA ścieżka urazów meczowych dla meczu symulowanego (mecz.ts: zagrajMecz) i meczu na żywo
- `wlasnyKlub.ts` (144) Własny klub: gracz zakłada nowy klub i zgłasza go do wybranej ligi (zastępuje jedną z drużyn).
- `wydarzeniaKlubu.ts` (89) Życie klubu poza boiskiem:
- `wydzialGier.ts` (196) Wydział Gier, Kolegium Sędziów i Izba ds. Rozwiązywania Sporów Sportowych PZPN — sprawy „przy zielonym stoliku
- `wygladDodatki.ts` (136) Łatka 2.1.10 — wygląd i sprzęt, część druga (kreator zawodnika: krój napisu na plecach, podeszwa i cholewka ko
- `wygladOsoby.ts` (222) Wygląd osoby ustawiony ręcznie (2.0.0 — edytor wyglądu w kreatorze zawodnika). Jeden wspólny mechanizm dla OBU
- `wyszukiwarka.ts` (109) P116 (2.1.18): globalne wyszukiwanie z filtrami — zawodnik, klub, sędzia, liga — i zapisane filtry skautingu.
- `wyzwania.ts` (111) Tryb „Wyzwania”: gotowe scenariusze z celem i terminem (np. z B-klasy dwa awanse w 3 sezony, ratunek najsłabsz
- `zadyma.ts` (147) Zadyma na trybunach — eskalacja krok po kroku, z inteligentnymi reakcjami kibiców, ochrony i policji:
- `zakladanieKlubu.ts` (139) Zakładanie klubu od nowa (łatka 1.12) — proces wg realiów 2026/27, JEDEN moduł dla kariery menedżera (NowaGra
- `zakresUmiej.ts` (7) Zakres umiejętności zawodników na poziomie (indeks 0 = Ekstraklasa). Osobny moduł bez importów — używają go sw
- `zalegleMecze.ts` (72) [rozgrywki] 2.1.22 (d2, etap 1): zaległe mecze ligowe — mecz odwołany (decyzja sędziego: boisko niezdatne do g
- `zdarzeniaKompakt.ts` (44) Krótki zapis przebiegu meczu tła (Wynik.zt) — strzelcy, kartki i urazy meczów WSZYSTKICH lig piramidy (≈72 B/m
- `zdjeciaDruzyny.ts` (76) Zdjęcie drużyny na początku sezonu — zapisujemy tylko minimalne dane (sezon, klub, osoby z numerami);
- `zgloszenie.ts` (167) Zgłoszenie drużyny do rozgrywek (#133): opłata wpisowa (ryczałt za udział) wg szczebla, termin płatności,
- `ziarnoMeczuGracza.ts` (24) P43 (sesja 2, 2.1.2x): ziarno meczu gracza ustalone w stanie gry PRZED startem meczu. Mecz na żywo losował zia
- `zmeczenieMeczu.ts` (25) 2.1.22 (sesja 2): JEDNO zmęczenie meczowe dla meczu symulowanego (mecz.ts: zagrajMecz) i na żywo (meczNaZywo.t
- `zmianaWlasciciela.ts` (61) 2.1.20 P85: zmiana właściciela klubu — sprzedaż klubu (spółki) nowemu inwestorowi z celem: szybki awans albo o
- `zmiany.ts` (114) Zasady zmian zawodników wg regulaminów rozgrywek (źródła: dokumenty PZPN i wojewódzkich ZPN, sezon 2025/26 i 2
- `znacznikLosu.ts` (6) Znacznik pozycji strumienia losowań na początku każdego meczu ligowego kolejki (engine/sezon.ts) — dla testów
- `zpn.ts` (154) Rejestr wojewódzkich związków piłki nożnej (ZPN) dostępnych w grze — jedno miejsce na regulaminy i nazwy,
- `zywySwiat.ts` (130) Żywy świat wokół klubu: lokalna prasa (artykuł po każdym meczu), media społecznościowe kibiców, realne godziny

## src/engine/aiKlubu
- `graNaCzas.ts` (24) P36 (łatka 2.1.22) — trener AI chroni wynik i gra na czas w granicach przepisów (IFAB, Przepisy Gry 2026/27):
- `potrzeby.ts` (48) P41 (łatka 2.1.22) — rynek klubów AI według potrzeb taktycznych: kupiec ocenia kandydata nie tylko po OVR, ale
- `premieUmowy.ts` (42) 2.1.25 — premie za gole i występy w umowach: jedna reguła dla umów gracza i klubów AI.
- `rotacja.ts` (156) P34 (łatka 2.1.22) — rotacja składu w tygodniu z dwoma meczami (liga + Puchar Polski / puchary UEFA) z planem
- `sprzedazZPrzymusu.ts` (164) P78 (audyt) — sprzedaż „z przymusu”: klub prowadzony przez trenera AI, któremu dług, brak kasy albo zagrożona
- `stylKlubu.ts` (83) P40 (łatka 2.1.22) — styl gry klubu (tożsamość) budowany latami. Każdy klub zapamiętuje, jak grali jego kolejn

## src/engine/aiSedziow3d
- `decyzje.ts` (305) Zdarzenia (faul, kartka, spalony, aut, rożny, gol, VAR) przychodzą z silnika przez odgrywacz — tu tylko sposób
- `hala.ts` (183) Zespół sędziowski w meczu 3D futsalu i piłki plażowej — ten sam mechanizm co 11-osobowy (czysta funkcja migawk
- `index.ts` (11)
- `laboratorium.ts` (50) Laboratorium dystansu: 90 minut przebiegu piłki z sekwencji silnika (meczNaZywo, oś 0–100) → ruch zespołu sędz
- `rdzen.ts` (46) Adapter dla rdzenia sesji 4 (src/ui/mecz3d/rdzen): migawka rdzenia (hakAI.MigawkaSwiata — ten sam format piłki
- `sygnaly.ts` (38) Sygnały sędziów — IFAB, Przepis 5.6 („Refer to graphics for approved referee signals”) i Przepis 6.6 (sygnały
- `typy.ts` (137) Układ współrzędnych = układ rdzenia sesji 4 (src/ui/mecz3d/rdzen): metry, środek boiska (0,0), x wzdłuż boiska
- `ustawienie.ts` (131) Ustawienie zespołu sędziowskiego — IFAB, Przepisy Gry, „Practical guidelines for match officials: Positioning,
- `var.ts` (61) Przebieg VAR w 3D — IFAB, „Video Assistant Referee (VAR) protocol” (theifab.com/laws/latest/video-assistant-re
- `zespol.ts` (49) Skład zespołu sędziowskiego w meczu 3D — z istniejących modułów, bez dublowania reguł:

## src/engine/aiZawodnika3d
- `decyzje.ts` (457) Kształt drużyny i zamiary: taktykaZespolu/mecz3d (te same dane co szybki silnik). Wynik (strzały, faule, gole)
- `hala.ts` (157) spalonego: futsal nie ma przepisu o spalonym) i w Piłkę Plażową FIFA 2024/25 (Przepis 1: bramka 5,5 × 2,2 m, p
- `index.ts` (6)
- `model.ts` (96) szansa podania (przechwyt na linii podania), szansa dryblingu, parametry trudności. Wszystko deterministyczne.
- `rdzen.ts` (48) Typy wejścia poniżej odwzorowują hakAI.ts strukturalnie (bez importu z ui — silnik nie zależy od warstwy widok
- `typy.ts` (72) UKŁAD jak w rdzeniu sesji 4: metry, środek boiska (0, 0), x wzdłuż boiska, z w poprzek; drużyna atakuje w stro

## src/engine/akademia
- `certyfikacja.ts` (115) Program Certyfikacji PZPN dla Szkółek Piłkarskich (U6–U13) w akademii klubu: drużyny dziecięce z wirtualnych r
- `finanse.ts` (81) Finanse akademii: rozbicie pozycji „młodzież” z planu budżetu klubu (generatorFinansow) na realne składniki, s
- `index.ts` (81) Akademia klubu — publiczne API (engine/akademia). Rozbudowuje istniejące moduły zamiast je dublować:
- `realia.ts` (108) Realia szkolenia młodzieży w Polsce — dane do akademii (bez źródeł w UI; źródła tylko tutaj, w komentarzach).
- `rok.ts` (126) Przełom sezonu w akademii (wołany z engine/sezon.ts → nowySezon, po dokończeniu lig juniorów, przed awansami):
- `rozwoj.ts` (56) Wpływ akademii na rozwój juniorów: certyfikat i zaplecze, legendarny trener, morale, szkoła (sesja, matura, SM
- `stan.ts` (98) Stan akademii klubu gracza — tworzony leniwie przy pierwszym użyciu (stare zapisy bez migracji też działają).
- `tydzien.ts` (165) Tydzień akademii (wołany z juniorzy.naborUlicy, raz na tydzień gry): finanse miesięczne, agenci, kontuzje wzro
- `typy.ts` (80) Stan modułu „Akademia klubu” (engine/akademia). Zapis celowo mały: wszystko, co da się wyliczyć z DNA juniora,
- `umowy.ts` (150) Umowy wychowanków (umowa szkoleniowa z rodzicami, pierwszy kontrakt zawodowy — ceremonia), agenci podbierający
- `wychowankowieStartu.ts` (28) 2.1.20 [akademia] (sesja 5): WYCHOWANKOWIE NA STARCIE ŚWIATA. Zawodnicy nowej gry mają wygenerowaną prehistori
- `zawodnik.ts` (249) Wychowanek „od środka”: szkoła i oceny, matura, rodzice, dojazdy/internat, wiek biologiczny, efekt daty urodze

## src/engine/aktualizacjaSwiata
- `index.ts` (160) Żywy świat między sezonami i w trakcie sezonu (#78, łatka 1.8) — kadry klubów AI w zgodzie z przepisami PZPN/Z

## src/engine/aktualizacjaSwiata/rocznik
- `index.ts` (147) Roczna aktualizacja świata (sesja 7, P119 + #78): dane PRAWDZIWEGO świata (transfery w trakcie sezonu, nazwy l
- `paczki.ts` (24) Paczki zmian prawdziwego świata. KAŻDA zmiana ma źródło z listy `zrodla` paczki; bez źródła — tylko wpis w `lu
- `typy.ts` (35) Typy rocznej aktualizacji świata (sesja 7, P119 + #78).

## src/engine/antydoping
- `index.ts` (80) łączenie 2.1.18: nazwa ANTYDOPING zajęta przez zasady sesji 3 (hala/plaża) — tu stałe Kodeksu pod nazwą ANTYDO

## src/engine/audyt2026
- `firma.ts` (21) Audyt 2026 r5 — nazwa firmy (sponsora, wykonawcy) w zdaniu z rzeczownikiem „firma” w odpowiednim przypadku:
- `ligi.ts` (9) Audyt 2026 — miejscownik nazw lig („w Betclic 2. Lidze”, „w TEXOM Małopolskiej 4. Lidze”, „w klasie okręgowej”
- `miejsce.ts` (49) Audyt 2026 — nazwa miejscowości po przyimku: „w Krasiejowie”, „z Opola”, „do Nysy” zamiast „w Krasiejów”, „z O
- `rodzaj.ts` (29) Audyt 2026 — czasownik w czasie przeszłym zgodny z rodzajem nazwy klubu: „Legia odrzuciła”, „Czarni wycofali s
- `samorzad.ts` (27) Audyt 2026 — prawdziwy samorząd klubu (gmina z TERYT, generatorPrzynaleznosci) zamiast „Urząd Miasta <wieś>”.

## src/engine/dyscyplinaRealia
- `dyskryminacja.ts` (42) P27 — kary po meczu za zachowania dyskryminacyjne kibiców (osobno od procedury 3 kroków w trakcie meczu — spik
- `kasowanie.ts` (66) P25 — przedawnienie i kasowanie kartek, osobne liczniki rozgrywek.
- `wideo.ts` (36) P28 — weryfikacja po meczu na podstawie zapisu wideo (RD PZPN, tekst z uchwałą VII/84):
- `zrodla.ts` (48) Łatka 2.1.21 — źródła przepisów dyscyplinarnych (KROK 0). Teksty sprawdzone w dokumentach:

## src/engine/fairPlay
- `index.ts` (95) Klasyfikacja fair play ligi (audyt r9, pkt 20) — liczona z wyników (pełne zdarzenia meczu gracza albo krótki z

## src/engine/finanseRealia
- `bilety.ts` (43) P86 — ceny biletów i karnetów: elastyczność popytu i strefy cenowe (model gry — brak przepisu o cenach; limity
- `dotacje.ts` (75) P91 — dotacja celowa gminy dla klubu sportowego (ustawa o sporcie, Dz.U. 2026 poz. 95, art. 27–28; ustawa o fi
- `finansowanie.ts` (148) P88 — kredyt bankowy, pożyczka od właściciela, faktoring wpływów z praw medialnych i ryzyko dla licencji.
- `godzinaTV.ts` (26) P87 — godzina meczu ustalana przez nadawcę w ligach centralnych (Ekstraklasa, 1. Liga, 2. Liga): terminarz ze
- `index.ts` (9) Łatka 2.1.19 — realia finansów klubu (P81, P84, P86, P87, P88, P91). README.md w tym katalogu.
- `prawaMedialne.ts` (40) P84 — prawa medialne: podział puli między kluby (jedna funkcja dla klubów AI i klubu gracza, wszystkie kariery
- `stale.ts` (27) Łatka 2.1.19 — stałe z aktów prawnych i komunikatów (KROK 0, README.md w tym katalogu). Moduł bez importów (be
- `ulga.ts` (44) P81 — ulga sponsoringowa (prosportowa). Ustawa o CIT art. 18ee (Dz.U. 2026 poz. 554) i ustawa o PIT art. 26ha

## src/engine/futsalPlaza
- `akademia.ts` (30) H15 (sesja 3) — akademia: sekcja futsalu juniorów klubu z sekcją futsalu (wersja streszczona, ten sam kod w 4
- `antydopingFP.ts` (17) P147 (sesja 3) — antydoping w futsalu i na plaży: te same zasady co w piłce 11-osobowej (wspólny moduł engine/
- `asystentFP.ts` (36) 2.1.20 (sesja 3, poziom podstawowy) — asystent AUTO meczu hali i plaży: ta sama funkcja dla drużyny gracza i d
- `budzet.ts` (91) H32 (sesja 3) — budżet sekcji / drużyny futsalu i piłki plażowej: sponsorzy, nagrody, premie, koszty (wersja s
- `dlaczego.ts` (31) P150 (sesja 3) — asystent przepisów „Dlaczego nie gra?” w hali i na plaży (ten sam kod w 4 karierach). Zbiera
- `dzien.ts` (421) Futsal i piłka plażowa — dzień (wspólny dla obu trybów, wołany z silnika dnia): zgody, oferty, dołączenie,
- `europa.ts` (194) Sesja 3 (2.1.19) — europejskie puchary klubowe w hali i na plaży, w tle (wersja streszczona). Los: losFP "euro
- `finaly.ts` (321) Mistrzostwa, Superpuchar, baraże i awanse w hali i na plaży (2.1.18, wersja STRESZCZONA — w tle, raport dnia,
- `frekwencja.ts` (33) H35 (sesja 3) — frekwencja, bilety i transmisje meczów hali i plaży — MODEL GRY (brak źródeł z liczbami: frekw
- `glowna.ts` (39) H37 (sesja 3) — kariera dwutorowa i stałe przejście do futsalu (albo na plażę), ten sam kod w 4 karierach.
- `grafikaTV.ts` (27) H47 (sesja 3) — grafiki TV i plansze rozgrywek hali i plaży (własne, bez logo i znaków rozgrywek; dane wyłączn
- `index.ts` (60) Futsal i piłka plażowa (2.0.6 B) — czynny piłkarz w drugiej dyscyplinie. Jeden silnik dla obu trybów.
- `kadry.ts` (102) Futsal i piłka plażowa — powołania do reprezentacji: futsal (A, U-19), plaża (A). Kadry kobiet tylko w katalog
- `kategorieMMP.ts` (36) 2.1.22 (a) — wspólne podstawy młodzieży i akademii futsalu (bez zależności zwrotnych): kategorie MMP i wiek (a
- `kluby2026.ts` (255) 2.1.18 (H6/H7): prawdziwe kluby i terminarz fazy zasadniczej Futsal Ekstraklasy 2026/27 — z oficjalnego termin
- `kobiety.ts` (110) H14 (sesja 3) — rozgrywki kobiet w hali i na plaży, w tle (katalog + tabele; postacie gry to mężczyźni — bez o
- `komplety.ts` (38) 2.1.20 (sesja 3) — komplety strojów drużyn hali i plaży jako DANE i EKONOMIA (wygląd strojów — poza tym modułe
- `kontrolaFormatu.ts` (71) Każda rozgrywka rozegrana w tle przechodzi przez `kontrolaFinalu` / `kontrolaPucharu` — lista naruszeń jest pu
- `licencja.ts` (53) H29 (sesja 3) — licencje klubowe w futsalu (wersja streszczona, ten sam kod w 4 karierach). Los: losFP "licenc
- `liga.ts` (277) Futsal i piłka plażowa — drużyny (fikcyjne), terminarz, symulacja meczów (Poisson), tabela. Ligi tworzone tylk
- `minutaFP.ts` (175) Minuta meczu hali i plaży dla sceny 3D (2.1.19, dla sesji 4 — MeczGrany3D wg profilDyscypliny3d): sekwencja za
- `mlodziez.ts` (277) Młodzież w futsalu (2.1.18, wersja STRESZCZONA — w tle, raport dnia, zakładka, gablota; bez 3D). Jeden silnik
- `mlodziezPlaza.ts` (45) H13 (sesja 3) — Młodzieżowe Mistrzostwa Polski U-21 w piłce nożnej plażowej, w tle (wersja streszczona).
- `nagrody.ts` (30) Futsal i piłka plażowa — nagrody indywidualne po sezonie (2.1.15, tylko dodatek): król strzelców, najlepszy za
- `nawierzchnia.ts` (44) H43 (sesja 3) — parkiet i piasek: urazy typowe dla nawierzchni, upał, zmęczenie, kalendarz bez kolizji (ten sa
- `obiekty.ts` (55) H30/H31 (sesja 3) — obiekty: hale futsalu i sezonowe areny plażowe (wersja streszczona, deterministycznie z na
- `oboz.ts` (31) P144 (sesja 3) — kolizja gry w hali / na plaży z okresem przygotowawczym klubu piłki 11-osobowej (ten sam kod
- `okna.ts` (34) H33 (sesja 3) — okna transferowe (rejestracyjne) w futsalu i w piłce plażowej; uprawnienie w Extranecie.
- `oprawaTV.ts` (104) 2.1.19 (sesja 3) — oprawa transmisji meczów hali i plaży: tożsamość rozgrywek, realizacja i profil grafik TV n
- `osobaBezKadry.ts` (7) Zawodnik AI hali i plaży, którego nie ma w kartotece świata gry: stała osoba z identyfikatora (wiek, kraj, DNA
- `piramida.ts` (70) Piramida futsalu 1:1 i awanse/spadki (H5, 2.1.18) + strefy tabeli piłki plażowej. Czyste dane i funkcje (bez l
- `piramidaKlubow.ts` (146) Ciągłość klubów hali i plaży (FP1, 2.2.0): prawdziwe kluby z sezonu 2026/27 grają dalej w kolejnych sezonach —
- `prasa.ts` (40) H45 (sesja 3) — prasa i wywiady w hali i na plaży (wersja streszczona; ten sam kod w 4 karierach). Los: losFP
- `premiaWyceny.ts` (22) P149 (sesja 3) — premia z hali i plaży do wyceny transferowej. Plik bez importów silnika (tylko typy), żeby ha
- `profil.ts` (19) P130 (sesja 3) — statystyki futsalowe i plażowe w profilu zawodnika, osobno od piłki 11-osobowej (te same dane
- `protokolZawodow.ts` (75) Sesja 3 — protokół zawodów hali i plaży (P122 futsal, P140 plaża) i klasyfikacja Fair Play drużyn ligi (P128).
- `przeniesienie.ts` (19) H42 (sesja 3) — przeniesienie umiejętności z hali i plaży na boisko 11-osobowe (ten sam kod w 4 karierach).
- `przepisy.ts` (51) Futsal i piłka plażowa — przepisy łączenia dyscyplin i regulaminy (2.0.6 B). Pola `zrodlo` i `pewnosc` są
- `przepisyMeczu.ts` (296) Sesja 3 (2.1.19) — przepisy meczowe hali i plaży (lista P122–P150): czyste funkcje + teksty do zakładki „Zasad
- `puchar.ts` (351) Puchar Polski w futsalu (H1) i w piłce nożnej plażowej (H3), 2.1.17, wersja STRESZCZONA: rozgrywki w tle (loso
- `ranking.ts` (49) H24 (sesja 3) — ranking reprezentacji (futsal, piłka plażowa) i rozstawienia w losowaniach.
- `raportTygodnia.ts` (48) P148 (sesja 3) — tygodniowy raport sekcji „Hala i plaża” (ten sam kod w 4 karierach). Dane wyłącznie z silnika
- `realniFP.ts` (40) G61 (sesja 3, 2.1.27) — warstwa danych PRAWDZIWYCH osób Futsal Ekstraklasy 2026/27 (src/data/kadryFutsalFE.ts)
- `rejestrSwiata.ts` (8) Sesja 3 (2.1.19) — rejestr wszystkich rozgrywek w tle (import modułów katalogu = rejestracja). Jedno miejsce w
- `relacja.ts` (88) H46 (sesja 3) — relacja tekstowa „na żywo” z meczu futsalu i piłki plażowej (wersja tekstowa; mecz 11-osobowy
- `reprezentacje.ts` (335) Sesja 3 (2.1.19) — turnieje reprezentacji w hali i na plaży, w tle (wersja streszczona). Los: losFP "reprFP".
- `rozgrywki.ts` (65) Futsal i piłka plażowa — katalog rozgrywek 2026/27 (2026 dla plaży) i terminy. Nazwy szczebli centralnych z re
- `rozmowy.ts` (81) Futsal i piłka plażowa — teksty (system rozmów „halaPlaza”, gramatyka + strażnik unikalności zapisu).
- `rozwoj.ts` (63) Futsal i piłka plażowa — wpływ na piłkarza: przyrost umiejętności (z limitem na sezon, przez wspólne
- `sedziowie.ts` (77) H27 (sesja 3) — sędziowie futsalu i piłki plażowej: kategorie PZPN, obsady meczów (wersja streszczona, ten sam
- `skladyFP.ts` (185) 2.1.20 (sesja 3) — kadry drużyn hali i plaży z PRAWDZIWYCH osób świata gry (poziom „podstawowy”): ta sama osob
- `stan.ts` (23) Futsal i piłka plażowa — stan (s.futsalPlaza, leniwie), los z ziarna świata.
- `statystykiFP.ts` (92) 2.1.23 (c): statystyki sezonu i historii w hali i na plaży — królowie strzelców lig i pucharów, najlepsi zawod
- `stroje.ts` (58) H49 (sesja 3) — stroje do futsalu i piłki plażowej w kreatorze zawodnika (zakładka Hala i plaża; ten sam kod w
- `swiat.ts` (127) Sesja 3 (2.1.19) — rejestr rozgrywek hali i plaży w tle (wersja STRESZCZONA): każda rozgrywka = wpis katalogu
- `taktykaFP.ts` (90) Sesja 6 (2.1.20) — podstawowa taktyka hali i plaży: ten sam układ co w piłce 11-osobowej (asystent AUTO albo w
- `trener.ts` (55) H38 (sesja 3) — licencje trenerskie w futsalu: UEFA Futsal C → Futsal B → Futsal A (ten sam kod w 4 karierach:
- `trening.ts` (56) H41 (sesja 3) — trening w drużynie futsalu i piłki plażowej (ten sam kod w 4 karierach). Los: losFP "treningFP
- `turniej.ts` (215) Sesja 3 (2.1.19) — wspólny silnik rozgrywek w tle dla hali i plaży: grupy (każdy z każdym, jeden lub dwa mecze
- `typy.ts` (90) Futsal i piłka plażowa (2.0.6 B) — typy. Czynny piłkarz 11-osobowy gra „drugą dyscyplinę” w innym klubie
- `umowy.ts` (53) 2.1.20 (sesja 3) — kontrakty strojowe i sponsorzy drużyn hali i plaży ze WSPÓLNEGO kodu piłki 11-osobowej (poz
- `widok.ts` (158) Futsal i piłka plażowa — selektor widoku (UI obu trybów). Zasady bez pól z pochodzeniem.
- `wycena.ts` (18) P149 (sesja 3) — wpływ hali i plaży na wycenę i profil zawodnika. Wycena rynkowa należy do modułu transferów /
- `wypozyczeniaFP.ts` (77) 2.1.22 (d) (sesja 3) — wypożyczenia (uprawnienie czasowe) w futsalu i limit dopisanych na plaży; limity ze WSP
- `zarzad.ts` (34) 2.1.20 (sesja 3, poziom podstawowy) — zarząd sekcji hali i plaży: cel sezonu drużyny i jego ocena, tą samą zas
- `zgoda.ts` (175) Futsal i piłka plażowa — łączenie z piłką 11-osobową: klub macierzysty, sekcja futsalu klubu, limity klubów w
- `zimowe.ts` (31) H10 (sesja 3) — zimowe turnieje halowe w tle (MODEL GRY, opisany w README): w przerwie zimowej kluby piłki 11-

## src/engine/generatorAkcji
- `akcje.ts` (291) Budowanie akcji: skąd wzięła się sytuacja strzelecka. Kompozycja z faz (początek → rozwinięcie → ostatnie poda
- `bramkarze.ts` (39) Błędy bramkarzy — rzadkie w Ekstraklasie, częste w klasach A/B/C (słabsza technika, nierówne boiska, brak tren
- `index.ts` (12) Generator meczów i akcji — budowanie akcji, stałe fragmenty, sytuacje sporne (VAR tam, gdzie jest), błędy bram
- `los.ts` (40) Deterministyczny losownik generatora akcji (mulberry32 z ziarna-napisu).
- `osoby.ts` (25) Formy nazwisk zawodników do zdań generatora („J. Nowak”, „J. Nowaka”, „J. Nowakiem”).
- `profil.ts` (38) Profil szczebla rozgrywek: jak NAPRAWDĘ wygląda gra od Ekstraklasy do klasy C.
- `sporne.ts` (121) Sytuacje sporne: spalony „na styk”, ręka, faul w ataku, karny po kontakcie, protesty przy decyzji bez gwizdka.
- `stale.ts` (79) Warianty stałych fragmentów gry: rzuty rożne, wolne, karne (sposób wykonania), dalekie wyrzuty z autu.
- `tla.ts` (110) Mecze tła (zwykła symulacja engine/mecz.ts): przy golu zapisujemy tylko KRÓTKI kod akcji (kilkanaście bajtów w
- `trenerAI.ts` (270) Trenerzy AI z charakterem. Każdy szkoleniowiec rywala to unikalna osoba z trwałym id i DNA (engine/dna.ts, rol

## src/engine/generatorAwansowSpadkow
- `awanseSpozaStrefy.ts` (100) generatorAwansowSpadkow — awanse SPOZA regulaminowej strefy tabeli, które są zgodne z regulaminem, i wiadomość
- `index.ts` (240) Generator awansów i spadków 2026/27 — przepisy KAŻDEJ ligi gry: od PKO BP Ekstraklasy po najniższą klasę w każ
- `liczebnosc.ts` (15) Liczebność grup wg regulaminów 2026/27 — generator awansów i spadków.
- `prognoza.ts` (142) Prognoza spadków zależnych — ilu spadkowiczów i ilu awansujących da KAŻDA granica ścieżki gracza przy OBECNYM
- `tekst.ts` (33) generatorAwansowSpadkow — tekst dla gracza: zasady opisane naturalnie, BEZ źródeł (polecenie użytkownika: w gr
- `wydarzenia.ts` (127) generatorAwansowSpadkow — wydarzenia sezonu: walkowery i wykluczenia w trakcie rozgrywek (wszystkie grupy ście
- `zrodla.ts` (54) Źródła przepisów awansów, spadków, baraży i nagród ligowych 2026/27 — generator awansów i spadków.

## src/engine/generatorBrandinguLig
- `edycje.ts` (206) Stroje okolicznościowe jako PRAWDZIWE projekty koszulki (jubileusz, derby, 11 listopada, charytatywna, profila
- `index.ts` (11) Generator brandingu lig — API (README.md w katalogu).
- `komunikat.ts` (21) Komunikat przed sezonem: „Nowe naszywki ligowe na koszulkach” — gdy po awansie/spadku albo zmianie sponsora ty
- `konflikty.ts` (43) Wyłączność branżowa: klub ma sponsora z tej samej branży co sponsor tytularny rozgrywek (np. inny bukmacher w
- `opaskaKlubowa.ts` (67) OPASKI KAPITANA KLUBOWE (łatka 2.1.18, prośba gracza 19.12): każda drużyna w grze — kluby Ekstraklasa→klasa C,
- `opaskaPrzepisy.ts` (90) OPASKA KAPITANA — PRZEPISY (sesja 7, G41, prośba gracza 25.12): co wolno na opasce w KAŻDYCH rozgrywkach gry.
- `smaczki.ts` (111) „Smaczki” stroju zgodne z realiami: naszywka mistrza Polski na sezon po tytule, gwiazdki za tytuły, oznaczenie
- `sponsorLigi.ts` (75) Sponsor tytularny ligi i jego obowiązki na stroju — z ŻYWEGO stanu (nazwa handlowa sezonu: dane 2026/27 albo
- `zrodla.ts` (53) Katalog źródeł opaski kapitana (sesja 7, G41) — rekordy dla programistów (bez-zrodel: pliki zrodla.ts nie traf

## src/engine/generatorDyscypliny
- `index.ts` (548) Generator Wydziału Gier i Dyscypliny — „zielony stolik” ligi gracza, kolejka po kolejce.
- `organy.ts` (85) Organy dyscyplinarne i rozgrywkowe wg szczebla oraz 16 wojewódzkich ZPN (także tych, których jeszcze nie ma w
- `przepisy.ts` (162) Katalog przepisów dyscyplinarnych używanych przez generator — JEDNO miejsce na liczby i źródła.
- `typy.ts` (71) Typy generatora Wydziału Gier i Dyscypliny. Stan w StanGry.dyscyplina (pole opcjonalne — stare zapisy dostają

## src/engine/generatorEpoki
- `epoka.ts` (127) Generator historii alternatywnej świata — przejście sezonu. W długiej grze (10–30+ sezonów) świat zmienia się
- `index.ts` (13) Generator historii alternatywnej świata (epoka) — publiczne API.
- `kluby.ts` (100) Kluby w epoce: wykrywanie zmian (nowe kluby, upadki, reaktywacje, fuzje, wyjścia z piramidy), tożsamość nowych
- `ligi.ts` (120) Ligi w epoce: sponsorzy tytularni rozgrywek (wygasają, przychodzą nowi — wymyśleni), nazwy handlowe (NAZWY_EPO
- `migawka.ts` (66) Migawka świata w chwili zakończenia sezonu (po dograniu wszystkich kolejek, przed awansami/spadkami, starzenie
- `nazwy.ts` (141) Nazwy w epoce: nowe kluby (UKS-y, akademie, kluby wiejskie i miejskie) realistyczne dla regionu, wymyśleni spo
- `panteon.ts` (86) Galeria Sław epoki i rekordy: legendy (zawodnicy kończący kariery z wielkim dorobkiem), królowie strzelców, mi
- `sedziowie.ts` (89) Sędziowie w epoce: co sezon część kadry kończy karierę (limit wieku, decyzje kolegiów), najlepsi awansują o kl
- `slowniki.ts` (86) Słowniki generatora epoki — KLOCKI (rdzenie nazw, formy prawne klubów, sylaby wymyślonych firm, palety barw).
- `stadiony.ts` (74) Stadiony w epoce: rozbudowy pod wymogi licencyjne (PZPN: pojemność, oświetlenie, podgrzewana murawa), moderniz
- `stan.ts` (80) Stan generatora epoki w zapisie gry (s.epoka): zwięzłe rejestry „historii alternatywnej” świata — co się zmien
- `straz.ts` (37) Strażnik stabilności epoki: po każdym przejściu sezonu sprawdza spójność piramidy (kluby istnieją, nikt nie gr
- `teksty.ts` (152) Teksty epoki: wpisy kroniki świata (typ „epoka”, wyświetlane w kronice klubu) i wiadomości dla gracza.
- `tozsamosc.ts` (80) Tożsamość nowych klubów: barwy, herb (projekt proceduralny HerbGen), przydomek — spójne z nazwą i regionem,
- `trenerzy.ts` (118) Kariery trenerów AI w epoce: rejestr karier (kluby, tytuły, awanse, spadki), „karuzela” — trener z sukcesem

## src/engine/generatorFinansow
- `budzet.ts` (314) Plan finansowy klubu na sezon — unikalna, realna struktura przychodów i kosztów wg szczebla.
- `firmy.ts` (100) Wymyślone firmy-sponsorzy (kompozycyjnie: branża × rdzeń × forma prawna) — żadnych prawdziwych marek.
- `gminy.ts` (77) Wielkość gminy/miasta klubu — podstawa dotacji samorządowej (upowszechnianie kultury fizycznej, umowy promocyj
- `index.ts` (11) Generator finansów klubów — publiczne API (szczegóły: README.md w tym katalogu).
- `migracja.ts` (95) Migracja starych zapisów do modelu finansów generatorFinansow (wersja 1).
- `opis.ts` (36) Opis planu finansowego klubu (tester CLI, ekran Finanse, profil rywala).
- `rownowaga.ts` (102) Równowaga ekonomii gracz–AI (audyt 9.12, pkt 1): ten sam model pieniędzy dla klubu gracza i klubów AI.
- `rozliczenie.ts` (262) Rozliczenie finansów w trakcie sezonu (co kolejkę) i na przełomie sezonów (długi, ratunek, kary PZPN).
- `stawki.ts` (127) Stawki ekonomii szczebli (zł) — jedno źródło dla generatora finansów i dla swiat.ts (pensje, kasa startowa, sk
- `typy.ts` (66) Typy generatora finansów klubów.

## src/engine/generatorKarier
- `biografia.ts` (506) Generator biografii zawodnika: pochodzenie, juniorzy, droga seniorska z epizodami, życie poza boiskiem,
- `index.ts` (7) Generator zawodników i karier — publiczne API.
- `klubyKariery.ts` (121) Wcześniejsze kluby seniorskie z REGIONU zawodnika: prawdziwe kluby ze świata gry (s.kluby) z odpowiedniego szc
- `miejsca.ts` (200) Miejsca w biografii: realna miejscowość rodzinna z regionu klubu (z danych gry i współrzędnych),
- `naprawaB1.ts` (231) Dawna nowa gra nie ustawiała s.karieryWersja, więc pierwsze wczytanie uruchamiało odswiezKarieryRealne (swiat.
- `realne.ts` (84) Prawdziwe kariery (src/data/karieryRealne.ts → scripts/kariery/pobieranie/buduj.py) → etapy kariery gry (WpisK
- `sciezka.ts` (272) Spójność ścieżki klubowej zawodnika (z.kariera) — reguły, walidator i naprawa. Używane: przy tworzeniu karier
- `typy.ts` (34) Typy generatora biografii i karier zawodników.
- `zycie.ts` (166) Dynamiczna kariera: wydarzenia z życia zawodników w trakcie gry (ślub, narodziny dziecka, studia, praca,

## src/engine/generatorKibicow
- `atmosfera.ts` (72) Zachowanie tłumu: głośność i nastrój trybun wg wyniku i minuty, derbów/kosy/zgody, frekwencji (wypełnienie
- `doping.ts` (104) Doping: prawdziwe przyśpiewki (TYLKO z istniejących danych data/przyspiewki.ts, dosłownie — zasada 40: filtr t
- `hasla.ts` (161) Hasła opraw — WYMYŚLONE, kompozycyjne (szablon × sloty × pas dolny), bez wulgaryzmów i polityki. Sloty biorą
- `index.ts` (23) Generator kibiców i opraw — publiczne API.
- `los.ts` (32) Deterministyczne losowanie generatora kibiców: ziarno z kontekstu (sezon, kolejka, kluby, licznik opraw) — ten
- `motywyKlubow.ts` (54) Własne motywy opraw klubu i miasta (2.2.0): przydomek i jego pochodzenie, herb klubu albo miasta, znak rozpozn
- `okazje.ts` (68) Okazje do oprawy — z żywego stanu gry: derby i kosy, zgody, jubileusz (rok założenia), awans i mistrzostwo
- `oprawa.ts` (250) Generator opraw: rodzaj (wg siły sceny, liczby kibiców w sektorze, pogody i okazji), motyw (herb, rok założeni
- `plan.ts` (59) Plan opraw na mecz: ile i jakie oprawy pokażą gospodarze i goście, w których minutach — wg okazji (derby, zgod
- `relacja.ts` (130) Wpisy kibicowskie do relacji na żywo i transmisji: przed meczem (atmosfera, pogoda, wyjazd, relacja kibiców,
- `relacje.ts` (59) Zgody, układy i kosy na konkretnym meczu — z danych (relacjeKibicow.ts, derby.ts) i z relacji zmienionych w gr
- `tekst.ts` (197) Narzędzia tekstowe generatora kibiców: filtr treści (zasada 40 — na trybunach w grze NIE ma treści wulgarnych,
- `tozsamosc.ts` (91) Tożsamość klubu na trybunach — z czego kibice robią oprawy: herb, rok założenia, przydomek, miasto, barwy,
- `typy.ts` (69) Typy generatora kibiców i opraw.
- `ustawieniaPrzyspiewek.ts` (8) Wulgarne przyśpiewki — przełącznik gracza (decyzja 29.12; domyślnie włączone). Wspólny dla obu karier; zapis:
- `wyjazd.ts` (73) Wyjazdy kibiców: ilu pojedzie (szczebel, renoma, siła sceny, odległość drogowa, derby/kosa, zgoda, pogoda, poj

## src/engine/generatorKolnierzy
- `generator.ts` (233) Generator kołnierzy: szablon kroju drużyny (deterministycznie z ziarna: id drużyny, grupa kompletów, numer roz
- `index.ts` (7) Generator kołnierzy (#1155) — każdy komplet każdej drużyny w grze ma realistyczny, UNIKALNY kołnierz. README.m
- `kadry.ts` (15) Kołnierze reprezentacji: Polska (KOMPLETY_2026 — opis kroju z prezentacji jako podpowiedź) i rywale (strojeRyw
- `kod.ts` (176) Kod tekstowy kołnierza (pole `Kit.kolnierz` — płynie przez wszystkie ścieżki strojów bez nowych pól), normaliz
- `profile.ts` (91) Profile krojów producentów (katalogi teamwear i linie meczowe) — w grze producenci są fikcyjni (sezon.PRODUCEN
- `realne.ts` (39) Kołnierze z PRAWDZIWYCH strojów 2026/27 (tylko tam, gdzie krój jest opisany w źródłach). Reszta kompletów tych
- `rejestr.ts` (46) Rejestr drużyn świata dla kołnierzy: szczebel i kraj drużyny po nazwie (leniwie, z danych gry) oraz kanoniczna
- `rozwiazania.ts` (8) WYGENEROWANE przez scripts/kolnierze/buduj.ts — nie edytuj ręcznie.
- `swiat.ts` (29) Kołnierze klubów spoza rejestru (wylosowanych przy nowaGra — np. „Losowy region”, własny klub gracza, rywale p
- `typy.ts` (61) Generator kołnierzy — typy. Czysty TypeScript (bez three/DOM): silnik, testery i warstwa 3D (ui/three/kolnierz

## src/engine/generatorKorkow
- `akcesoria.ts` (176) Akcesoria osobiste zawodnika (unikalne, z DNA): rękawice bramkarskie (marka, krój, lateks, usztywniacze, kolor
- `buty.ts` (321) Generator butów piłkarskich zawodnika — deterministycznie z DNA/ID, szczebla, sezonu i dnia kalendarza.
- `index.ts` (308) GENERATOR KORKÓW I SPRZĘTU OSOBISTEGO (#1156) — jedno API dla całej gry (README.md w tym katalogu).
- `kolory.ts` (114) Kolorystyki butów: kolekcje sezonowe marek („pakiety” wydawane ~4 razy w roku, jak u prawdziwych producentów:
- `marki.ts` (196) Marki butów i rękawic — WYMYŚLONE (zasada projektu: generowani producenci i sponsorzy nie mogą przypominać pra
- `podeszwa.ts` (48) Dobór podeszwy na mecz: nawierzchnia (naturalna / podgrzewana / hybryda / sztuczna / hala), wilgotność i tward
- `podeszwaModelu.ts` (103) Podeszwa buta jako dane (czysty TS): obrys płyty, układ i kształt kołków, bieżnik halówek oraz kolory spodu.
- `rejestrGlobalny.ts` (48) Paczka P2 (punkt 46) — GLOBALNY rejestr sprzętu osobistego: korki zawodników, rękawice bramkarzy i buty sędzió
- `smaczki.ts` (113) Smaczki sprzętowe: kontrola obuwia przez sędziego (IFAB Prawo 4), zgubiony but w akcji, zmiana butów w przerwi
- `typy.ts` (69) Typy generatora korków i sprzętu osobistego zawodnika.
- `unikalnosc.ts` (64) Niepowtarzalne pary butów: żaden zawodnik w świecie gry nie ma takich samych butów jak inny (marka może się po
- `wplyw.ts` (39) Wpływ sprzętu na mecz — MAŁY i realistyczny, bez „pay-to-win” (droższe buty nie dają umiejętności):

## src/engine/generatorNaszywek
- `index.ts` (14) Generator naszywek rozgrywek — API (README.md w katalogu).
- `kluby.ts` (82) Naszywki KLUBÓW w pucharach i lista rozgrywek klubu do podglądu strojów (chipy): liga, baraż, STS Puchar Polsk
- `mapa.ts` (131) Paczka P3 (pkt 14 i 26) — MAPA OZNACZEŃ STROJÓW: jedna, uporządkowana mapa naszywek i napisów dla wszystkich r
- `naszywki.ts` (201) Generator naszywek rozgrywek: dla KAŻDEGO meczu i KAŻDEGO zawodnika (także bramkarza) — zestaw naszywek na kos
- `rekawy.ts` (208) UKŁAD RĘKAWÓW — jedno miejsce, które decyduje, co i gdzie jest na rękawach koszulki w CAŁEJ grze (podgląd stro
- `reprezentacje.ts` (265) Naszywki REPREZENTACJI (Polska i rywale, wszystkie kategorie wiekowe): odznaka rozgrywek na prawym rękawie (ka
- `rozgrywki.ts` (74) Rozpoznanie rozgrywek KONKRETNEGO meczu (liga / baraż / STS PP / PP ZPN / Superpuchar / UEFA / reprezentacja /
- `typy.ts` (117) Typy generatora naszywek rozgrywek (src/engine/generatorNaszywek) — czysty TypeScript, bez React Native i thre
- `zagraniczne.ts` (60) Naszywki i napisy LIG ZAGRANICZNYCH klubów UEFA (#84 / #1162 D, łatka 1.7): klub zagraniczny (id „euro:ENG-ars
- `zrodla.ts` (188) Źródła zasad (naszywki, reklamy na strojach, branding lig) — wspólne dla generatorNaszywek, generatorReklamStr

## src/engine/generatorNowychKlubow
- `herb.ts` (173) Herb fikcyjnego nowego klubu (#1160) — projekt w konwencji polskich klubów amatorskich (tarcza hiszpańska / zw
- `index.ts` (294) generatorNowychKlubow (#1160) — co sezon, bez końca, w najniższej klasie każdego z 16 województw zgłaszają się
- `rejestr.ts` (23) Rejestracja fikcyjnego nowego klubu w słownikach gry (po założeniu i po wczytaniu zapisu): współrzędne prawdzi

## src/engine/generatorOkresuPrzygotowawczego
- `ai.ts` (209) Kluby AI w tle: każdy klub piramidy ma swój okres (ramy szczebla), decyzję o obozie (szansa zagranicy/kraju wg
- `fazy.ts` (56) Fazy i mikrocykle okresu przygotowawczego: badania i testy → blok ogólnorozwojowy (wytrzymałość tlenowa, siła
- `gra.ts` (443) Okres przygotowawczy klubu GRACZA: stan w s.okres.gen (tworzony leniwie — stare zapisy i okresy w toku działaj
- `historiaTestow.ts` (30) P65 (2.1.20): historia testów okresu przygotowawczego i porównanie z poprzednim — ten sam zapis dla każdego za
- `index.ts` (12) Generator okresu przygotowawczego (lato / zima) — API publiczne. README.md w katalogu.
- `los.ts` (22) Deterministyczna losowość generatora okresu przygotowawczego (ziarno kariery + kontekst) — bez Math.random.
- `oboz.ts` (74) Oferty obozów / zgrupowań — kompozycyjnie: miejsce (osrodki.ts) × długość × standard × termin, wg szczebla, bu
- `osrodki.ts` (66) Miejsca obozów i zgrupowań: krajowe (ośrodki COS OPO, kurorty górskie i nadmorskie, ośrodki z bazą treningową)
- `przygotowanie.ts` (137) Sesja 5 (decyzje L1–L3, MODEL GRY): „przygotowanie” zawodnika po okresie przygotowawczym — jedna ścieżka dla k
- `rywaleZagraniczni.ts` (77) Prawdziwe kluby zagraniczne, z którymi polskie drużyny grają sparingi na obozach (zimą Turcja/Hiszpania/Cypr/P
- `sparingi.ts` (128) Sparingi: dobór rywali (polskie kluby z gry — wyższe/niższe ligi, rezerwy, juniorzy; zagraniczne na obozach i
- `szczeble.ts` (48) Profile szczebli (Ekstraklasa → klasa C): rytm treningów, obozy, liczba sparingów, zakres badań. Wartości z pr
- `terminy.ts` (91) Terminy okresu przygotowawczego dla KAŻDEGO klubu: urlop, start rundy (kalendarz szczebla — engine/kalendarz.t
- `turniejHalowy.ts` (44) P103 (2.1.20): przerwa zimowa w niższych ligach (od klasy okręgowej w dół, poziom ≥ 5) — lokalny turniej halow
- `typy.ts` (73) Typy generatora okresu przygotowawczego (stan w s.okres.gen — opcjonalny, tworzony leniwie: stare zapisy dział
- `zrodla.ts` (21) ŹRÓDŁA generatora okresu przygotowawczego — WYŁĄCZNIE do komentarzy, skryptów i raportów. Nigdy nie wyświetlać

## src/engine/generatorPogody
- `boisko.ts` (123) Stan boiska w dniu meczu: zależy od nawierzchni (podgrzewana / naturalna / sztuczna), drenażu i zaplecza klubu
- `index.ts` (146) Generator pogody i boisk — punkt wejścia dla gry (StanGry). Pogoda jest DETERMINISTYCZNA: zależy od ziarna świ
- `klimat.ts` (187) Klimat Polski dla generatora pogody: sieć stacji z normami miesięcznymi (średnia temperatura dobowa i suma opa
- `prognoza.ts` (71) Prognoza pogody dla gracza: im dalej w przód, tym większy błąd (temperatura ±1°C na jutro, ±4°C za tydzień;
- `przebieg.ts` (206) Pogoda dzień po dniu: ciągła w czasie (fronty, serie, fale upałów i mrozów) i w przestrzeni (sąsiednie miasta
- `szum.ts` (102) Deterministyczny „szum pogodowy": hash z ziarna, gładkie procesy w czasie (fronty, serie) i w przestrzeni (sąs
- `warunki.ts` (208) Warunki meczu: pogoda w godzinie rozpoczęcia + stan boiska + decyzja sędziego (regulamin) + skutki dla gry i d

## src/engine/generatorPrzynaleznosci
- `index.ts` (343) Generator przynależności terytorialnej klubów (README.md obok).

## src/engine/generatorPucharow
- `archiwum.ts` (49) Archiwum pucharów: historia finałów Pucharu Polski i Superpucharu (data/encyklopedia.ts — duży plik, więc ten
- `centralny.ts` (167) STS Puchar Polski — szczebel centralny wg Regulaminu PP 2026/27 (uchwała PZPN VI/79, zrodla.ts REG_PZPN):
- `dzien.ts` (123) Dzienny krok pucharów kraju (wołany z engine/dzien.ts): wiadomości o rundach STS PP, finałach PP ZPN i Superpu
- `index.ts` (12) Generator pucharów — publiczne API (lekkie; archiwum z encyklopedią ładuj leniwie: import("./archiwum")).
- `kadry.ts` (135) Kadry drużyn w pucharach (także klubów spoza świata gry — inne województwa, niższe klasy) i strzelcy meczów sy
- `kraj.ts` (189) Sezon pucharowy całego kraju: 16 × PP ZPN → STS PP → Superpuchar (+ superpuchary regionalne), deterministyczni
- `losowanie.ts` (70) Losowanie par rundy pucharu wg regulaminów (jeden kod dla symulacji kraju i silnika gry):
- `model.ts` (197) Model kraju dla pucharów: drużyny 16 województw (z danych ścieżek + żywego świata gry) i deterministyczna symu
- `oprawa.ts` (95) Oprawa meczu pucharowego: transmisja (stacja rundy), godzina (sztuczne oświetlenie albo mecz w dzień), stadion
- `silnik.ts` (172) Most generatora pucharów z silnikiem gry (engine/puchar.ts): skład STS PP wg regulaminu, kluby-goście (zdobywc
- `smaczki.ts` (104) Smaczki Pucharu Polski: „Kopciuszek” (najniżej notowana drużyna w stawce), niespodzianki rundy i seria „pogrom
- `stadionFinalu.ts` (18) Stadion neutralny meczu pucharowego dla widoku 3D: finał STS Pucharu Polski na PGE Narodowym (pkt 10 regulamin
- `terminy.ts` (99) Terminy rozgrywek pucharowych — rdzeń bez stanu (lekki, ładowany statycznie przez engine/puchar.ts).
- `typy.ts` (85) Typy generatora pucharów (wszystkie rozgrywki pucharowe w Polsce: podokręgi → PP ZPN → STS PP → Superpuchar).
- `wojewodzki.ts` (154) Puchar Polski na szczeblu ZPN (16 województw) — etap I w podokręgach/strefach/delegaturach albo jedna drabinka
- `zrodla.ts` (80) Źródła generatora pucharów (sezon 2026/27). Każda reguła, termin i kwota w generatorze ma tu swój adres URL.

## src/engine/generatorPucharowEuropejskich
- `dostep.ts` (106) Lista dostępu UEFA (cykl 2024–27; gra przyjmuje ją też dla kolejnych sezonów, dopóki UEFA nie opublikuje listy
- `gra.ts` (558) Integracja generatora pucharów europejskich ze światem gry (StanGry): sezon s.uefa, historia s.uefaHist, polsk
- `index.ts` (14) Generator pucharów europejskich (LM / LE / LK) — publiczne API. UWAGA: ten plik wciąga silnik i dane klubów —
- `kadra.ts` (91) Zgłoszenie zawodników do rozgrywek UEFA (Regulamin LM 2026/27, art. 31 — zrodla REG_LM): Lista A — maks. 25 za
- `kalibracjaGosci.ts` (72) Nakładka kalibracji UEFA (MODEL, gra.kalibracjaPL / zrodla KALIBRACJA_PL) na mecz klubu gracza: gracz = AI, ws
- `los.ts` (15) Deterministyczna losowość generatora (ziarno kariery + kontekst) — niezależna od Math.random (powtarzalność, t
- `losowania.ts` (163) Losowania UEFA: eliminacje (rozstawieni/nierozstawieni wg współczynnika, bez par z jednej federacji i par zaka
- `most.ts` (94) Most do generatora pucharów europejskich — JEDYNY moduł importowany statycznie (dzien.ts, UI). Silnik (gra.ts,
- `obsada.ts` (88) Obsada sezonu: ranking federacji → lista dostępu → drużyny każdej federacji (2026/27 — prawdziwa obsada; późni
- `podroze.ts` (95) P63 (sesja 2): obciążenie podróżą na mecze pucharów europejskich — JEDEN mechanizm dla klubu gracza (kariera m
- `premie.ts` (49) Premie UEFA (cykl 2024–27; kwoty sezonu 2026/27 z okólnika UEFA nr 48/2026 — zrodla OKOLNIK_PREMIE). W kolejny
- `przedmeczowe.ts` (146) Otoczenie meczu UEFA klubu gracza (smaczki z realiów pucharów, kompozycyjnie i deterministycznie z ziarna sezo
- `regulamin.ts` (68) Przepisy meczowe UEFA w pucharach europejskich (Regulamin LM/LE/LK 2026/27; LE i LK mają te same artykuły mecz
- `skladyZastepcze.ts` (41) Zastępcza kadra klubu zagranicznego bez prawdziwej kadry w danych (np. kluby z kolejnych sezonów symulacji): 2
- `symulacja.ts` (475) Rdzeń sezonu pucharów europejskich (bez StanGry): graf etapów LM → LE → LK, przesunięcia listy dostępu (obrońc
- `terminy.ts` (130) Terminy pucharów europejskich: prawdziwy kalendarz 2026/27 (LM, LE, LK) + przesunięcie na kolejne sezony z zac
- `typy.ts` (117) Typy generatora pucharów europejskich (LM / LE / LK). Stan sezonu jest w zapisie gry (s.uefa) — klucze krótkie
- `wspolczynniki.ts` (95) Współczynniki UEFA (Regulamin LM 2026/27, Annex D — zrodla ANNEX_D): krajowe i klubowe, liczone z wyników GRY
- `zrodla.ts` (59) Źródła faktów generatora pucharów europejskich (każdy fakt w kodzie odwołuje się do jednej z tych pozycji).

## src/engine/generatorReklamStroju
- `index.ts` (8) Generator reklam na strojach — API (README.md w katalogu).
- `rozmieszczenie.ts` (113) Rozmieszczenie WSZYSTKICH sponsorów klubu (np. 17 umów) na meczu: TOP sponsorzy na koszulkę wg ważności umowy
- `sponsorzyKlubu.ts` (40) Lista umów sponsorskich klubu do rozmieszczenia: klub gracza — prawdziwe umowy (s.sponsorzy, aktywne w sezonie
- `wycena.ts` (38) Wartość ekspozycji: miejsce wpływa na wartość umowy. Koszulka (pierś) najdroższa, potem rękaw, plecy, spodenki
- `zasady.ts` (72) Zasady reklam na strojach (i powierzchni stadionu) wg rozgrywek meczu — ze źródłami (generatorNaszywek/zrodla.

## src/engine/generatorReprezentacji
- `budowaKadry.ts` (17) Budowa ciała kadrowiczów spoza ligi gry (prawdziwi zagraniczni `rz:` i wirtualni juniorzy `rw:`) — przez gener
- `dane.ts` (171) Prawdziwe dane reprezentacji Polski (sezon 2026/27, stan na 3.12.2026). Każda pozycja ma źródło w zrodla.md (t
- `emblematy.ts` (56) Emblematy rozgrywek reprezentacyjnych i federacji — własne stylizowane rysunki (SVG), oddające kształt i barwy
- `etapy.ts` (697) Etapy rozgrywek: tworzenie (prawdziwe dane 2026/27 + cykl UEFA/FIFA dla kolejnych sezonów), losowania, przejśc
- `index.ts` (25) Generator reprezentacji Polski (PZPN): kadry A, U-21, U-20, U-19, U-18, U-17, U-16, U-15 — prawdziwe sztaby, r
- `kadrowiczeRealne.ts` (152) WYGENEROWANE: scripts/reprezentacje/dane/ekstrakt.py (Wikipedia: kadry reprezentacji Polski A, U-21, U-20, U-1
- `kraje.ts` (65) Reprezentacje narodowe — rywale Polski. Dane prawdziwe (źródła: zrodla.md):
- `mecz.ts` (152) Mecz reprezentacji Polski: wyjściowa jedenastka i zmiany z powołanych, siła z jedenastki, wynik (rozgrywki.ts)
- `naZywo.ts` (179) Łatka 1.13 — mecz reprezentacji NA ŻYWO z kalendarza zawodnika (powołanie → dzień meczu kadry → MeczNaZywo / M
- `powolania.ts` (118) Powołania: sztab kadry wybiera z puli (pula.ts) wg pozycji, umiejętności, formy, grania w klubie i doświadczen
- `powolaniaApi.ts` (49) Wspólne API powołań reprezentacyjnych — JEDEN mechanizm dla wszystkich federacji (bez dublowania):
- `pula.ts` (165) Pula kandydatów do kadr: (1) polscy zawodnicy świata gry (wszystkie szczeble, także klub gracza i jego akademi
- `regulaminy.ts` (82) Regulaminy rozgrywek, w których gra Polska — zasady zaimplementowane w etapy.ts / mecz.ts / studio.ts, każda z
- `rejestrPowolan.ts` (24) Rejestr zewnętrznych źródeł powołań (inne federacje) — bez zależności, żeby studio.ts i powolaniaApi.ts nie tw
- `rozgrywki.ts` (189) Rdzeń rozgrywek reprezentacji: los z ziarna, terminarze (każdy z każdym, dwumecze), symulacja wyników z siły d
- `sedziowie.ts` (43) Paczka P5 (pkt 57): obsada sędziowska meczów kadr PZPN (A i młodzieżowe) — wspólna dla kariery menedżera (sele
- `selekcjoner.ts` (177) Tryb selekcjonera: PZPN oferuje graczowi prowadzenie kadry (A albo młodzieżowej), gdy zwolni się stanowisko,
- `stroje.ts` (183) Stroje reprezentacji Polski — komplety zawodników z pola i bramkarzy (cykl 2026), historia strojów, herb na ko
- `studio.ts` (310) Studio reprezentacji: stan w zapisie, przetwarzanie kalendarza kadr dzień po dniu (zadania → powołania → mecze
- `sztabOsoby.ts` (80) Sztaby reprezentacji — biogramy (data i miejsce urodzenia, kariera zawodnicza i trenerska) ze stron osób w Wik
- `typy.ts` (135) Typy generatora reprezentacji (src/engine/generatorReprezentacji/). Stan w `s.reprezentacjePZPN` (opcjonalny —
- `wzrostRealny.ts` (79) WYGENEROWANE: scripts/reprezentacje/dane/wzrost.py — wzrost prawdziwych kadrowiczów z infoboksów Wikipedii (pl
- `zwolnienia.ts` (107) Zwolnienie zawodnika przez klub na zgrupowanie (łatka 2.0.4) — JEDNA reguła dla obu trybów.

## src/engine/generatorRozmow
- `charakter.ts` (198) Charakter osoby (v2 „studio rozmów”) — jak twarz: stały, liczony deterministycznie z DNA i żywego stanu gry.
- `definicje.ts` (59) Definicje tematów rozmów (wspólny kształt dla zawodników, sztabu, prezesa, agentów).
- `emocje.ts` (32) Emocje kwestii → mimika 3D (nazwy z twarzModelu.EMOCJE), walencja (−1..1, poza/gesty), intonacja głosu i etyki
- `gramatyka.ts` (210) Gramatyka generatywna (rekurencyjna) generatora rozmów.
- `index.ts` (26) GENERATOR ROZMÓW — publiczne API.
- `konferencja.ts` (595) Konferencje prasowe: dziennikarze z osobowością i redakcją (wyłącznie fikcyjne tytuły), pytania formułowane
- `kontekst.ts` (149) Kontekst rozmowy: konkretne, aktualne fakty z gry (ostatni mecz i własna ocena, gole, kontuzja w dniach,
- `kontrakty.ts` (538) Rozmowy kontraktowe i transferowe (łatka 2.0.2) — JEDEN generator wariantów dla obu trybów (kariera menedżera
- `kwestiaOsoby.ts` (13) Pkt 47 cz. 2 (sesja 2): kwestia osoby bez powtórek — ta sama osoba (klucz: rola + klub/kategoria/imię) nie pow
- `los.ts` (31) Losowość generatora rozmów: deterministyczna z ziarna (testy, próbki) albo zwykła (gra).
- `meczZawodnika.ts` (210) Łatka 2.0.3 — teksty meczu „z oczu zawodnika” z generatora rozmów (rejestr: system „meczZawodnika”, a wywiad d
- `odmiana.ts` (384) Odmiana przez przypadki na potrzeby generatora rozmów: imiona, nazwiska, kluby, miejscowości, zdrobnienia, ksy
- `osobowosc.ts` (210) Osobowość rozmówcy — stała dla osoby, liczona deterministycznie z DNA (engine/dna.ts) i prawdziwych danych:
- `pamiec.ts` (190) Pamięć rozmów (w zapisie gry, zwięźle): co trener komu obiecał, kogo chwalił, na kogo krzyczał, kto prosił o t
- `pasje.ts` (670) Pasje i zainteresowania osób (zawodnicy, sztab, prezes, lekarz, kierownik) — katalog słowników do rozmów.
- `przemowy.ts` (138) Przemowy trenera do drużyny (łatka 2.0.1) — przed meczem, w przerwie i po meczu — oraz reakcje szatni. JEDEN g
- `rejestr.ts` (153) Rejestr systemów rozmów (łatka 2.0.1) — JEDNA warstwa, przez którą przechodzi KAŻDY tekst rozmowy w grze, w ob
- `rozglos.ts` (201) Łatka 2.0.4 — teksty „rozgłosu” zawodnika: wpisy w serwisie Kibicownik (kibice po meczu, wpisy samego zawodnik
- `sceny.ts` (185) Sceny rozmów biura klubu (łatka 2.0.1): zarząd (budżet, rozliczenia kwartalne), sponsorzy (negocjacje) i szybk
- `silnik.ts` (804) Silnik rozmów: scena (miejsce, kto zaczyna, powitanie), tematy z faktów gry, drzewo dialogowe z eskalacją,
- `styl.ts` (126) Warstwa stylu mówiącego: osobiste wtrącenia, lekkie akcenty gwarowe, zawahania, maskowane przekleństwa (tylko
- `swiatReaguje.ts` (72) Świat reaguje na rozmowy: co kolejkę przecieki z szatni trafiają do prasy, nastrój szatni dryfuje i wpływa
- `szatnia.ts` (387) Generator rozmów — szatnia i trener (łatka 2.0.1). Wspólny dla obu trybów (zasada jednego silnika):
- `tematyKadry.ts` (243) Tematy rozmów o reprezentacji (hak generatora reprezentacji: generatorReprezentacji/selekcjoner.ts → tematyKad
- `tematyOsobiste.ts` (497) Tematy własne osoby (v2 „studio rozmów”): pasje i zainteresowania, sprawy prywatne z biografii, marzenia, lęki
- `tematySztab.ts` (235) Rozmowy ze sztabem i otoczeniem klubu: asystent, trener bramkarzy, fizjoterapeuta, lekarz, trener przygotowani
- `tematyZawodnik.ts` (440) Tematy rozmów z zawodnikiem — z faktami z gry, pamięcią i wieloma odpowiedziami o różnym tonie.
- `typy.ts` (112) Wspólne typy generatora rozmów.
- `unikat.ts` (119) Strażnik unikalności PEŁNYCH tekstów rozmów (łatka 2.0.1) — wspólny dla każdego systemu rozmów w obu trybach.
- `wspolne.ts` (208) Wspólna gramatyka: wtrącenia, łączniki, wzmacniacze, zawahania, piłkarski slang — klocki, z których

## src/engine/generatorRynku
- `agenci.ts` (125) Agenci zawodników — WYŁĄCZNIE wymyśleni (osoby i agencje). Profil agenta wynika deterministycznie z jego nazwi
- `agenciFifa.ts` (71) Agenci z licencją FIFA (audyt r9 #7) — realia regulaminu agentów piłkarskich PZPN (od 1.10.2023, zgodny z FFAR
- `amatorzy.ts` (75) Zmiana klubu przez zawodnika AMATORA (okręgówka → klasa B; w grze: kontrakt „amator”) wg przepisów PZPN.
- `index.ts` (262) GENERATOR RYNKU TRANSFEROWEGO — żywy rynek w całym świecie gry (Ekstraklasa → klasa B, wszystkie województwa).
- `licytacje.ts` (178) Licytacje: kilka klubów zabiega o jednego zawodnika. Przebieg w dniach kalendarza:
- `los.ts` (17) Deterministyczny los rynku: ziarno = (sezon, dzień gry, kontekst, licznik). Ten sam stan → te same plotki i li
- `okna.ts` (32) Okna transferowe dla KAŻDEGO szczebla wg dzisiejszej daty kalendarza gry (żywy rynek AI w całym świecie, nie t
- `plotki.ts` (105) Plotki transferowe — kompozycyjne (źródło × czasownik zainteresowania × opis zawodnika × szczegół × kwota).
- `stan.ts` (45) Stan generatora rynku + kanał wiadomości z budżetem (bez spamu) + migracja starych zapisów.
- `typy.ts` (98) Typy generatora rynku transferowego (stan zapisywany w s.rynekGen — zwięźle, krótkie klucze, bo zapis gry ma b
- `umowy.ts` (166) Warunki umów transferowych klubów AI (kwota zgodna z kalibracją + klauzule) i ich wykonanie:
- `zagranica.ts` (294) Kluby zagraniczne na rynku — tak jak reszta gry: PRAWDZIWE kluby europejskie wyłącznie z danych gry (europa-kl

## src/engine/generatorSedziow
- `cykl.ts` (171) Cykl sędziowski: po meczu (rotacja, bilans, ocena) i po sezonie (ranking kolegium, awanse/spadki, egzaminy,
- `index.ts` (22) Generator sędziów — publiczne API (patrz README w scripts/sedziowie/).
- `kadra.ts` (165) Kadra sędziowska kolegium wojewódzkiego ZPN — GENEROWANA (III liga → klasa B), per kolegium/podokręg.
- `kary.ts` (66) Kary w świecie sędziów (studio sędziów).
- `obsada.ts` (348) Obsada sędziowska meczu (główny + asystenci + techniczny, VAR/AVAR) — DETERMINISTYCZNA: ten sam mecz
- `obserwacje.ts` (46) Ile meczów ma obserwatora — wg szczebla (audyt 9.12, poz. 26). Źródła (tylko w kodzie):
- `oceny.ts` (130) Oceny obserwatorów (kolegium ZPN) — deterministyczne z profilu sędziego, jego dyspozycji i przebiegu meczu.
- `realniZpn.ts` (93) PRAWDZIWI sędziowie kolegiów ZPN 2026/27 (publiczne listy: KS ZZPN, KS Śl. ZPN, Podkarpacki ZPN, KS Wlkp. ZPN,
- `reprezentacje.ts` (122) Paczka P5 (pkt 57): obsada sędziowska meczów REPREZENTACJI (kadra A, kadry młodzieżowe, U-15) — jak w pucharac
- `ryczalty.ts` (61) Ryczałty sędziowskie (koszt obsady meczu) — ŹRÓDŁA (zrodla.ts):
- `smaczki.ts` (123) Smaczki studia sędziów: ocena obserwatora po Twoim meczu, „sędzia kolejki” w Extranecie kolegium, klasyfikacja
- `statystyki.ts` (33) Statystyki sędziów z rozegranych meczów (wyniki wszystkich lig w stanie gry). Kartki i karne są znane tylko z
- `stroje.ts` (166) Stroje sędziowskie wg rozgrywek (studio sędziów). Dane czyta UI (MeczNaZywo → Mecz3D przez ui/three/strojSedzi
- `styl.ts` (104) Styl sędziego z DNA: surowość, konsekwencja, przepuszczanie gry, odporność na presję, forma.
- `typy.ts` (91) Generator sędziów — typy wspólne.
- `uefa.ts` (296) Sędziowie UEFA w pucharach europejskich (LM / LE / LK — od eliminacji do finału) i delegacje polskich sędziów
- `wiek.ts` (29) Granice wieku sędziów (bez zależności — używane przez kadra.ts i smaczki.ts/cykl.ts).
- `wyglad.ts` (45) Twarz, sylwetka i ruch sędziego z DNA (rola „sedzia” w engine/dna.ts) + mechanika specyficzna dla arbitra:
- `zapowiedz.ts` (100) Teksty: zapowiedź obsady (przed meczem), wstęp do relacji na żywo, karta sędziego.
- `zasady.ts` (61) Skład obsady sędziowskiej wg rozgrywek — ZASADY ZE ŹRÓDŁAMI (zrodla.ts):
- `zrodla.ts` (40) Źródła studia sędziów (tylko strony publiczne, bez logowania). Listy kolegiów ZPN — także w data/sedziowieZpnR

## src/engine/generatorSpolecznosci
- `autorzy.ts` (167) Autorzy wpisów: kibice, mieszkańcy, kibice rywali, profile oficjalne. Każda osoba powstaje deterministycznie z
- `index.ts` (16) GENERATOR MEDIÓW SPOŁECZNOŚCIOWYCH — publiczne API (wymyślona platforma „Kibicownik”).
- `kanal.ts` (639) Kanał społecznościowy klubu gracza: z żywego stanu gry (wyniki, terminarz, tabela, transfery, kontuzje, przeci
- `styl.ts` (47) Styl pisania autora (warstwa na gotowym tekście): lekka gwara regionu i wtrącenia (generator rozmów), emoji, „
- `teksty.ts` (224) Gramatyka wpisów i komentarzy (składnia generatora rozmów: [a|b] wybór, #symbol# rozwinięcie, {slot} fakt z gr
- `typy.ts` (81) Typy generatora mediów społecznościowych (wymyślona platforma „Kibicownik”).

## src/engine/generatorSponsorow
- `branze.ts` (116) Branże sponsorów i prawo reklamy w polskiej piłce (stan prawny 2026, w grze bez podawania źródeł):
- `haki.ts` (193) Haki silnika (BEZ importu sezon.ts — sezon.ts i dzien.ts importują ten plik):
- `index.ts` (145) Generator sponsorów klubu — API dla UI (ekran Sponsorzy) i migracji zapisu. Haki silnika: ./haki (bez importu
- `negocjacje.ts` (110) Negocjacje umowy sponsorskiej: klub żąda (wyższa kwota, dłuższa/krótsza umowa, bez klauzuli spadkowej, wyższa
- `obsluga.ts` (190) Obsługa sponsorów: satysfakcja (wyniki, frekwencja, TV, wizerunek, realizacja świadczeń, obsługa partnerów), p
- `oferty.ts` (248) Generator ofert sponsorskich — kompozycyjny i deterministyczny (klub, sezon, slot, licznik): firma (wymyślona,
- `sprawy.ts` (287) Sprawy sponsorów — decyzje gracza z realnych sytuacji polskiej piłki: sponsor obrażony po przegranych derbach,
- `stan.ts` (59) Stan generatora sponsorów (s.sponsoring) — leniwy, odporny na stare zapisy; pomocnicze: losowanie z ziarna, wi
- `szczebel.ts` (94) Realia rynku sponsorskiego wg szczebla: widełki kwot umów (zł/sezon), typowe źródła ofert, widownia TV i inter
- `typy.ts` (119) Generator sponsorów klubu gracza — typy stanu (s.sponsoring) i warunków umowy (Sponsor.umowa).

## src/engine/generatorStarzenia
- `cialo.ts` (41) Generator starzenia — ciało i ruch: postawa (kifoza, głowa wysunięta do przodu), wolniejszy i krótszy krok u s
- `czas.ts` (47) Generator starzenia — wiek w dniu gry, przedziały wieku (klucz pamięci portretów), droga życia (junior → zawod
- `geny.ts` (120) Generator starzenia — geny starzenia osoby: osobny strumień losowy z DNA (engine/dna.ts), niezależny od roli,
- `historia.ts` (68) Generator starzenia — historia życia osoby (2.0.0): stres w pracy i ślady kariery. Wspólne dla WSZYSTKICH tryb
- `index.ts` (39) Generator starzenia — starzenie WSZYSTKICH postaci w grze (zawodnicy, juniorzy, trenerzy, sztab, sędziowie, dz
- `rejestr.ts` (14) Generator starzenia — rejestr wieku osób (DNA → wiek w bieżącym dniu gry). Portret/scena, która zna wiek osoby
- `styl.ts` (125) Generator starzenia — styl w czasie: fryzura i zarost osoby zmieniają się z etapami życia (deterministycznie z
- `tlo.ts` (56) Generator starzenia — osoby bez trwałego wieku: tło (kibic, steward, policjant), postacie scen bez danych (rze
- `twarz.ts` (153) Generator starzenia — twarz i włosy: deterministycznie z DNA (geny starzenia) i wieku w dniu gry.
- `typy.ts` (34) Generator starzenia — katalog WSZYSTKICH typów postaci w grze i ich droga przez generator starzenia.
- `wizerunek.ts` (35) Generator starzenia — osoby o wyglądzie wybranym przez gracza (zdjęcie z modułu wizerunku: kolor włosów, fryzu

## src/engine/generatorSwiata
- `fakty.ts` (113) Fakty klubu (z danych gry — NIE zmyślane) + kontekst miejsca: typ miejscowości, samorząd, media lokalne (wymyś
- `historia.ts` (456) Historia klubu: fakty z danych gry + kronika gry (legendy, rekordziści, sezony symulowane wstecz, anegdoty),
- `index.ts` (10) Generator świata i historii — publiczne API.
- `kronika.ts` (288) Kronika na bieżąco: detektory zdarzeń z żywego stanu gry (wyniki, serie, liderzy, rocznice założenia, jubileus
- `los.ts` (32) Deterministyczny los generatora świata: ta sama kariera (ziarno) + ten sam kontekst (klub, sezon, kolejka, typ
- `osoby.ts` (63) Generowane osoby świata (legendy, rekordziści, ludzie klubu): imię wg pokolenia i regionu, nazwisko z regional
- `slowniki.ts` (173) Słowniki generatora świata — KLOCKI, nie gotowe teksty. Teksty powstają z kompozycji (osoba × rola × rok × mie
- `stan.ts` (71) Stan generatora świata w zapisie gry (s.kronikaSwiata): ziarno świata, zwięzłe wpisy kroniki (tekst odtwarzany
- `teksty.ts` (262) Teksty kroniki: nagłówek + lead + medium z (ziarno świata, wpis). Kompozycja z klocków (formy czasowników wg r

## src/engine/generatorSwiataReprezentacji
- `eliminacje.ts` (180) Eliminacje kolejnych edycji turniejów bez osobnego modelu (kariera bez końca): ME U-19 i U-17 (runda 1 i runda
- `formaty.ts` (190) Formaty rozgrywek (wielokrotnego użytku): turniej finałowy (grupy → drabinka), grupy „każdy z każdym” (elimina
- `index.ts` (47) Generator świata reprezentacji — publiczne API (silnik, UI, tester).
- `kalendarz.ts` (56) Kalendarz międzynarodowy FIFA (mężczyźni) — okna 2026–2030 z oficjalnego kalendarza FIFA (en.wikipedia „FIFA I
- `katalog.ts` (1340) Katalog rozgrywek świata: każda edycja ma datę utworzenia (losowanie), budowę (uczestnicy, grupy, terminarz) i
- `kontekst.ts` (26) Kontekst przetwarzania świata (stan gry + stan świata + los + siła). Osobny plik — bez cykli importów.
- `kraje.ts` (64) Reprezentacje świata: 211 federacji FIFA (ranking FIFA mężczyzn 25.11.2026 — dane/kraje.ts, wygenerowane z pub
- `pogodaSwiata.ts` (66) Pogoda meczów świata reprezentacji poza Polską: prosty model klimatu (generator pogody gry — generatorPogody —
- `powolania.ts` (290) Powołania zawodników gry przez WSZYSTKIE federacje (poza PZPN): każdy obcokrajowiec z dowolnej ligi gry (także
- `ranking.ts` (38) Ranking FIFA mężczyzn — formuła „SUM” (FIFA, „Revision of the FIFA / Coca-Cola World Ranking”, 2018):
- `rozplan.ts` (67) Planowanie rund: rozkład listy par na rundy tak, by drużyna grała najwyżej raz w rundzie (przeszukiwanie z naw
- `sedziowie.ts` (48) Sędziowie meczów świata reprezentacji spoza obsady UEFA (generatorSedziow/uefa.ts): listy międzynarodowych sęd
- `silnik.ts` (160) Rdzeń symulacji świata: los z ziarna, wynik meczu z siły (Elo — ta sama skala co ranking FIFA), terminarze, ta
- `smaczki.ts` (84) Smaczki świata reprezentacji: hymny przed meczem, sensacje (wyniki „kopciuszków”), kamienie milowe zawodników
- `stan.ts` (323) Stan i dzień świata reprezentacji: leniwe tworzenie (stare zapisy — migracja przy pierwszym dniu), tworzenie e
- `typy.ts` (66) Typy generatora świata reprezentacji. Stan w `s.swiatReprezentacji` (leniwie, kompaktowo — stare zapisy dostaj
- `u15.ts` (176) Paczka P5 (punkt 55) — KADRY U-15 CAŁEGO ŚWIATA (decyzja gracza): każda federacja ma kadrę U-15 jak pozostałe
- `zrodla.ts` (89) Źródła każdej zasady i faktu generatora świata reprezentacji (wyłącznie publiczne strony: fifa.com, uefa.com,

## src/engine/generatorSwiataReprezentacji/dane
- `kraje.ts` (12) WYGENEROWANE: scripts/swiat-reprezentacji/buduj.py — nie edytować ręcznie.
- `realne.ts` (18) WYGENEROWANE: scripts/swiat-reprezentacji/buduj.py — nie edytować ręcznie. Wyniki rzeczywiste (en.wikipedia, r
- `sedziowie.ts` (368) WYGENEROWANE: scripts/swiat-reprezentacji/sedziowie.py — sędziowie międzynarodowi z list obsady turniejów FIFA

## src/engine/generatorSztabu
- `akademiaKadra.ts` (303) Trenerzy grup młodzieżowych (#1157 A, część sztabu #1153): I trener i asystenci KAŻDEJ grupy, którą klub ma w
- `efekty.ts` (102) Wpływ personelu na resztę gry + haki dla innych modułów (czytaj, nie licz od nowa):
- `etaty.ts` (71) Limity etatów sztabu i budżet płacowy (rozbudowa #1153). Realia: sztab sportowy pierwszej drużyny w Ekstraklas
- `index.ts` (18) Generator sztabu i personelu klubu (README.md w katalogu). Hak dzienny: dzienSztabu (dzien.ts), przełom sezonu
- `nowySezon.ts` (71) Przełom sezonu dla personelu klubu gracza (hak w sezon.ts po sztabNowySezon): wygasłe umowy, emerytury, licenc
- `obsada.ts` (190) Obsada sztabu i personelu wg szczebla — od Ekstraklasy (pełne działy) po klasę B (trener jest też kierownikiem
- `osoby.ts` (224) Generator osób sztabu i personelu: deterministycznie z trwałego klucza (klub + rola + numer / rynek + tydzień)
- `role.ts` (168) Katalog ról sztabu i personelu klubu: nazwy (M/K), grupy, atrybuty 1–20, drabiny kwalifikacji i licencji,
- `rozwojSztabu.ts` (162) Paczka P5 (punkt 25) — sztab szkoleniowy W CZASIE, jeden mechanizm dla obu karier i dla klubów AI:
- `smaczki.ts` (126) Smaczki osób sztabu — rozbudowa #1153. Kompozycyjnie (rdzeń + wariant + szczegół z liczbą/miejscem), determini
- `stan.ts` (269) Stan sztabu i personelu klubu gracza (`s.personel`, opcjonalny — stare zapisy dostają go leniwie): budowa z ob
- `sztabWGrze.ts` (157) Sztab w grze (łatka 1.15) — JEDEN moduł dla kariery menedżera, kariery zawodnika i widoku innych klubów:
- `typy.ts` (166) Typy generatora sztabu i personelu klubu (src/engine/generatorSztabu). Liść — importuje tylko typy.
- `wplyw.ts` (108) Mierzalny wpływ całego personelu (rozbudowa #1153). Każda rola dokłada się do jednego z kanałów, które silnik
- `zarzadzanie.ts` (233) Zarządzanie personelem: rynek kandydatów (deterministyczny na tydzień), negocjacje (oczekiwania z osobowości i
- `zycie.ts` (386) Codzienne życie sztabu (hak `dzienSztabu` w dzien.ts): urodziny, kursy i egzaminy, doszkalanie, odprawa przedm
- `zycieRozbudowa.ts` (192) Życie rozbudowanego sztabu (#1153) — wołane z dzienSztabu (zycie.ts), deterministycznie z klucza (klub, dzień)
- `zycieSmaczki.ts` (109) Smaczki sztabu, etap 2 (łatka 1.7) — wołane z dzienRozbudowy (zycieRozbudowa.ts), deterministycznie z klucza (

## src/engine/generatorTaktyki
- `druzynaAZ.ts` (201) Łatka 1.13 — ASYSTENT AUTO A–Z: JEDNA drużyna meczowa dla każdego trybu gry.
- `formacje.ts` (88) Generator taktyki — katalog formacji (standardowe silnika + warianty generatora) i ich charakterystyka.
- `haki.ts` (17) Haki asystenta AUTO dla modułów, które nie mogą importować generatora taktyki wprost (cykl importów:
- `index.ts` (447) GENERATOR TAKTYKI — asystent AUTO decyduje o wszystkim przed meczem: ustawienie (ranking formacji wg dostępnyc
- `instrukcje.ts` (88) Generator taktyki — mentalność i instrukcje zespołowe ustalane przez asystenta z profilu własnej jedenastki
- `kontekst.ts` (109) Generator taktyki — KONTEKST MECZU dla asystenta: rodzaj meczu (liga PZPN/ZPN, puchar, UEFA, reprezentacja, sp
- `modelMeczu.ts` (52) Model meczu asystenta = ten sam model wyniku, którym gra silnik (mecz.ts → zagrajMecz, modelWyniku).
- `odprawa.ts` (127) Generator taktyki — ODPRAWA PRZEDMECZOWA asystenta: krótko i po ludzku, jak w szatni. Dlaczego to ustawienie,
- `przepisy.ts` (109) Generator taktyki — przepisy meczu dla wyboru składu: młodzieżowiec (uchwała PZPN dla 1.–3. Ligi, regulaminy Z
- `przydzial.ts` (238) Generator taktyki — PRZYDZIAŁ OPTYMALNY: algorytm węgierski (Kuhn–Munkres) dla zawodnik ↔ slot i zawodnik ↔ ro
- `reprezentacja.ts` (54) Asystent AUTO w reprezentacji (gracz-selekcjoner, generatorReprezentacji): jedenastka i ławka z powołanych wed
- `role.ts` (84) Generator taktyki — role i zadania na każdej pozycji. Rola z katalogu data/role.ts (silnik liczy jej wkład prz
- `rywal.ts` (85) Generator taktyki — analiza najbliższego rywala: jego ustawienie (to samo, którym zagra w silniku — formacjaAI
- `sfg.ts` (82) Generator taktyki — stałe fragmenty gry: wykonawcy (karne w kolejności, wolne bezpośrednie i z boku, rożne z k
- `tryby.ts` (188) Generator taktyki — TRYBY ASYSTENTA. Każdy tryb to osobny, pełny mechanizm: zmienia ocenę zawodników na ten me
- `typy.ts` (121) Generator taktyki — typy wspólne (liść: bez importów silnika poza typami).
- `wybor.ts` (180) Generator taktyki — wybór zawodników tygodnia: ocena gotowości (forma z treningu, kondycja, wellness i obciąże
- `zmianyLive.ts` (21) Mecz na żywo z włączonym AUTO: asystent sam przeprowadza zaplanowane zmiany (plan zmian z planu meczowego —

## src/engine/generatorTalentow
- `index.ts` (27) Generator talentów i akademii — publiczne API.
- `kategorie.ts` (64) Kategorie wiekowe PZPN (od skrzata do juniora starszego) i statusy młodego zawodnika (młodzieżowiec, uprawnien
- `opis.ts` (145) Opis talentu: historia sprzed gry (od pierwszych treningów do akademii — deterministycznie z ziarna), profil,
- `pochodzenie.ts` (148) Pochodzenie talentu: realna miejscowość z regionu klubu (miasta klubów z danych gry + baza współrzędnych — tak
- `profil.ts` (152) Profil talentu: rozwój (wczesny / typowy / późny), sufit, „perełka”, przewidywana zmiana pozycji, cechy mental
- `roczniki.ts` (124) Wirtualne roczniki akademii: każdy klub ma w każdej kategorii (od skrzatów do trampkarzy) grupę chłopców, któr
- `typy.ts` (73) Typy generatora talentów i akademii. Zapis celowo MAŁY (kotwica ~60–120 bajtów na juniora): cała historia sprz
- `wydarzenia.ts` (178) Wydarzenia talentów w trakcie gry: turnieje młodzieżowe (halowe zimą, gminne i szkolne wiosną, kadry jesienią)

## src/engine/generatorTransmisji
- `frazy.ts` (396) Bank fragmentów komentarza. Zdania składane są z kilku części (okrzyk + opis + kontekst + reakcja drugiego gło
- `index.ts` (11) Generator transmisji i komentarza meczowego — publiczne API.
- `komentarz.ts` (439) Komentarz na żywo: czyta przyrost zdarzeń meczu (gole, kartki, urazy, zmiany, statystyki, wpisy silnika)
- `kontekst.ts` (127) Kontekst transmisji z żywego stanu gry: odmienione nazwiska i nazwy drużyn, tabela, seria, historia zawodników
- `los.ts` (64) Losowanie z pamięcią fraz: deterministyczne (ziarno + licznik), bez powtórek w meczu i — o ile się da — między
- `media.ts` (107) Kto transmituje mecz i kto komentuje — zależnie od szczebla. Wszystkie stacje i kanały są WYMYŚLONE (albo opis
- `statystyki.ts` (42) Statystyki „telewizyjne” (plansze w trakcie transmisji) — styl zależny od medium.
- `studio.ts` (160) Studio przed meczem (zapowiedź, przewidywane składy, klucz do meczu, typ eksperta) i po meczu (oceny, zawodnik
- `typy.ts` (107) Typy generatora transmisji i komentarza meczowego (engine/generatorTransmisji).

## src/engine/generatorTreningu
- `blizniak.ts` (78) Trening „bliźniaczy” z kartą zawodnika: rozwój dowolnej umiejętności z karty (też osobowość, słabsza noga,
- `cwiczenia.ts` (319) Katalog ćwiczeń — RODZINY z parametrami (liczba zawodników, wymiary pola, ograniczenia, serie, warianty),
- `frekwencja.ts` (104) Frekwencja na treningu. Zawodowcy są niemal zawsze (choroba, sprawy rodzinne za zgodą klubu), a w niższych lig
- `index.ts` (23) Generator treningów „Dziewiątki” — codzienne zajęcia Twojej drużyny: rytm tygodnia wg szczebla, mikrocykl, pog
- `indywidualne.ts` (109) Indywidualizacja treningu: plan indywidualny na KONKRETNĄ umiejętność (także słabsza noga, rzuty wolne, gra gł
- `katalogUm.ts` (133) Trening „bliźniaczy” z kartą zawodnika: KAŻDA umiejętność z karty (techniczne, mentalne, fizyczne, bramkarskie
- `los.ts` (34) Deterministyczna losowość generatora treningów: ziarno = klub × data × cel (× zawodnik × licznik).
- `mentoring.ts` (55) P59 (2.1.20): mentoring — starszy zawodnik przekazuje młodemu cechy (profesjonalizm, opanowanie, decyzje, konc
- `metodyka.ts` (170) Metodyka treningu: jednostki treningowe mikrocyklu, szablony planu tygodnia, periodyzacja (mezocykl 3:1, taper
- `naZywo.ts` (31) Trening na żywo (TreningNaZywo.tsx): program głównej sesji boiskowej z generatora — nazwy i cele ćwiczeń,
- `obciazenia.ts` (223) Monitoring obciążeń treningowych (Twoja kadra): sRPE (minuty × RPE w skali Borga CR-10), obciążenie ostre (7 d
- `plan.ts` (354) Plan dnia treningowego: rytm tygodnia wg szczebla (Ekstraklasa — dwie sesje, siłownia, wideo; B klasa — dwa tr
- `planNauki.ts` (35) P57 (2.1.20): nauka nowej pozycji i słabszej nogi jako plan z postępem tydzień po tygodniu. Bez nowej mechanik
- `pogodaDnia.ts` (124) Pogoda w dniu treningu i stan boiska — deterministycznie z daty i miejscowości (klimat Polski wg miesiąca, reg
- `przedmeczowe.ts` (55) P60 (2.1.20): indywidualny trening przed meczem — wykonawcy stałych fragmentów (karne, wolne, rożne), bramkarz
- `przygotowanie.ts` (52) Przygotowanie do meczu z tygodnia treningowego → mnożniki w silniku meczu (mecz.ts): przećwiczone stałe fragme
- `realia.ts` (90) Realia treningu wg szczebla: koszty obiektów (wynajem hali / balonu / sali gimnastycznej / sztucznego boiska,
- `rozliczenie.ts` (282) Rozliczenie dnia treningowego: rozwój (NEUTRALNY dla tempa rozwoju wg wieku — patrz niżej), urazy zgodne z kal
- `stan.ts` (139) Stan rozbudowanego treningu klubowego w zapisie gry (`s.planTreningu`) — plan tygodnia (szablon + jednostki dn
- `szkoleniePzpn.ts` (75) Szkolenie dzieci i młodzieży wg modelu PZPN (kategorie wiekowe, formy gry, akcenty treningowe, wymagane licenc
- `tydzien.ts` (136) Tydzień treningowy: codzienne zamknięcie obciążeń + w poniedziałek raport asystenta z minionego tygodnia
- `typy.ts` (85) Typy generatora treningów.
- `zdarzenia.ts` (144) Zdarzenia na treningu: wyróżnienia, słabszy dzień, konflikty i anegdoty. Spójne z pamięcią rozmów (generatorRo

## src/engine/generatorUbioru
- `akredytacje.ts` (45) Łatka 1.19 C — akredytacje na smyczy dla sztabu w meczach pucharów europejskich (i kadr). Czysta logika: kto n
- `czapkaZimowa.ts` (62) Czapka zimowa sztabu (łatka 1.12, poprawka po przeglądzie zrzutów): klubowa czapka z dzianiny, nie czapka Miko
- `gps.ts` (37) Łatka 1.19 C — kamizelka GPS pod koszulką: kto ją nosi i jak ją widać w scenach 3D (szatnia, trening, mecz). C
- `index.ts` (444) GENERATOR UBIORU — jeden centralny moduł warstw stroju KAŻDEGO zawodnika w KAŻDEJ scenie (mecz 3D, zdjęcie dru
- `krew.ts` (70) Łatka 1.19 C — zmiana koszulki przy krwawiącej ranie. Czysta logika (bez three.js), wspólna dla kariery menedż
- `lawka.ts` (256) ŁAWKA REZERWOWYCH I SZTAB — część generatora ubioru. Ten sam jeden moduł mówi: ilu rezerwowych i osób funkcyjn
- `maska.ts` (18) 2.2.0 UBIÓR: maska ochronna na twarz po urazie. Przepisy: IFAB Laws of the Game 2026/27, Law 4 pkt 4 („non-dan
- `rekawiczki.ts` (46) Kolor rękawiczek zawodnika (z pola i bramkarza) — ZAWSZE wyraźnie inny niż widoczny rękaw: długi rękaw koszulk
- `sedzia.ts` (47) 2.1.12 (jeden organizm — zawodnicy, sztab, sędziowie): ubiór SĘDZIEGO (główny, asystent związkowy, techniczny)
- `wspolne.ts` (8) Wspólne narzędzia generatora ubioru (hasz, kolory).
- `wyjscie.ts` (45) Łatka 1.19 C — dresy i kurtki przy wyjściu z tunelu, zdejmowane przy hymnie. Czysta logika (kto, w czym, kiedy
- `zrodla.ts` (81) Źródła zasad ubioru zawodnika (pobrane i przeczytane 3.12.2026). Każda reguła w generatorUbioru wskazuje klucz

## src/engine/generatorWydarzen
- `efekty.ts` (38) Skutki wydarzeń: zmiana nastrojów, finansów, dostępności, urazy. Każdy zwraca krótki opis do wiadomości („Skut
- `index.ts` (5) Generator wydarzeń i dramaturgii („reżyser”) — publiczne API.
- `kontekst.ts` (45) Kontekst żywego stanu kariery (raz na dzień): tabela vs oczekiwania, forma, finanse, nastroje, kadra.
- `los.ts` (34) Deterministyczny los reżysera: ziarno z (sezon, dzień gry, klub, kontekst, licznik) → mulberry32.
- `pomoc.ts` (23) Drobne pomocniki szablonów: bohaterowie łańcucha (czy nadal w klubie), odmiana, nazwy rywali.
- `rezyser.ts` (184) „Reżyser” (storyteller): śledzi napięcie i nudę kariery, codziennie decyduje, czy i co się wydarzy, prowadzi
- `teksty.ts` (75) Kompozycyjne teksty reżysera: wymyślone firmy (bez prawdziwych marek), media opisowo (bez nazw realnych redakc
- `typy.ts` (77) Typy „reżysera” wydarzeń (storyteller): stan zapisywany w grze, łańcuchy wydarzeń, decyzje gracza, szablony.
- `wiesci.ts` (120) Wieści z lig (skrzynka wiadomości; kronika klubów to osobny moduł generatorSwiata): raz na kolejkę 0–2 wiadomo

## src/engine/generatorWydarzen/szablony
- `finanse.ts` (94) Finanse: zaległe wypłaty (protest drużyny), komornik (wierzyciel — wymyślona firma), zbiórki i apele do samorz
- `index.ts` (31) Rejestr szablonów reżysera. Nowy typ wydarzenia = nowy szablon tutaj (waga z żywego stanu, obsada, etapy).
- `kibice.ts` (44) Kibice: protest i transparent po serii porażek (bez przypisywania do realnych grup), gest wsparcia po dobrej s
- `plotki.ts` (60) Plotki transferowe: zainteresowanie wyższego klubu najlepszym zawodnikiem → rozproszenie → realna oferta w okn
- `pogoda.ts` (41) Pogoda: akcja odśnieżania przed meczem u siebie (naturalna murawa, prognozowany śnieg/mróz) — realnie wpływa
- `prywatne.ts` (112) Sprawy prywatne zawodników: narodziny dziecka, choroba w rodzinie, praca na zmiany (amatorzy), ślub w dniu mec
- `sponsor.ts` (94) Sponsorzy: wycofanie partnera (negocjacje, kara umowna, spór) i nowy lokalny partner po dobrej serii (wymyślon
- `swiat.ts` (78) Świat wokół: kłopoty klubu AI w Twojej lidze (zaległości → walkower → wycofanie wg regulaminu ZPN), rozmowy fu
- `szatnia.ts` (231) Szatnia: konflikty liderów, klika językowa, imprezy przed meczem, pechowe treningi.
- `zarzad.ts` (100) Zarząd i prezes: ultimatum z rozliczeniem w czasie, ingerencja w skład (protegowany prezesa / sponsora).

## src/engine/generatorZyciaKlubu
- `decyzje.ts` (389) Decyzje dla gracza: wiadomości z wyborem i skutkami. Część wynika z kalendarza klubu (walne, wybory, jubileusz
- `index.ts` (15) Studio życia klubu — publiczne API (szczegóły: README.md w tym katalogu).
- `kalendarz.ts` (107) Kalendarz klubu na sezon (lipiec roku `sezon` → czerwiec roku `sezon+1`): walne zebranie (co 4 lata wyborcze),
- `kontekst.ts` (50) Kontekst dnia dla DOWOLNEGO klubu (klub gracza: dokładny terminarz tygodnia; kluby AI: z ich ligi i kolejki).
- `ludzie.ts` (344) Ludzie klubu: zarząd, sztab, obsługa (kierownik drużyny, gospodarz obiektu, pani od strojów…), działacze i wol
- `relacje.ts` (99) Relacje i konflikty w klubie: każda para ludzi ma stosunek (−100…100) wynikający z charakterów (DNA), naturaln
- `sprawy.ts` (348) Sprawy dnia — codzienne życie klubu, kompozycyjnie (osoba × czynność × szczegół × komplikacja × kontekst dnia)
- `studio.ts` (349) „Studio życia klubu” — dzienny hak (dalejDzien), stan w zapisie, decyzje gracza i ich pamięć, wiadomości z lim
- `typy.ts` (139) „Studio życia klubu” — typy. Ludzie klubu (zarząd, sztab, obsługa, działacze, wolontariusze), ich relacje,
- `ustroj.ts` (97) Ustrój klubu — forma prawna, władze i urzędy, z którymi klub ma do czynienia (deterministycznie z klubu i szcz

## src/engine/generatorZyciaKlubu/zdarzenia
- `index.ts` (17) Zdarzenia klubowe — katalog (kilkaset sytuacji z życia klubu) + silnik dzienny. Szczegóły: ../README.md.
- `kibice.ts` (118) Kibice i stadion: stowarzyszenie kibiców, spotkania, oprawy (bez polityki), karnety, frekwencja, wyjazdy, sekt
- `nizsze.ts` (76) Życie na niższych szczeblach: wyjazdy busem i autami, kanapki od pani z bufetu, zrzutka na paliwo, zbiórka na
- `pomoc.ts` (99) Pomocniki zdarzeń klubowych: kwoty wg szczebla, osoby klubu, goście z DNA (sołtys, radny, legenda, malarz…),
- `rok.ts` (90) Kalendarz roku klubu: obozy (lato i zima — wyjazd → wieczór integracyjny → powrót), przerwa zimowa (rozpiski,
- `silnik.ts` (206) Silnik zdarzeń klubowych: codziennie (z zycieKlubuDnia) odpala kroki łańcuchów, zdarzenia o stałej dacie (świę
- `spolecznosc.ts` (117) Wydarzenia i społeczność: jubileusz (przygotowania), Galeria Sław (nominacje → głosowanie → gala), mecze chary
- `sponsorzyMedia.ts` (109) Sponsorzy i media: lokalni sponsorzy i ich imprezy, gala sponsorów, kolacja dla partnerów, klub biznesu, barte
- `szatnia.ts` (97) Szatnia: grupy w szatni, rytuały i przesądy, muzyka (spór o głośnik), urodziny zawodników, ślub (zapowiedź → w
- `typy.ts` (73) Zdarzenia klubowe — typy katalogu. Jedno zdarzenie = jedna sytuacja z życia klubu (zebranie, sesja rady, ślub
- `wiecej.ts` (129) Dodatkowe smaczki życia klubu: codzienność biura i obiektu, kibice i miasto, szatnia, młodzież, pogoda i pory
- `wladze.ts` (250) Władze, formalności i samorząd: zarząd i prezes, walne zebranie członków (stowarzyszenie) albo zgromadzenie ws

## src/engine/generatorZywegoSwiata
- `amatorzy.ts` (98) Życie amatorów (IV liga i niżej): sprawy, które zabierają zawodnika na kilka kolejek — nie losowo co tydzień,
- `dzisiaj.ts` (67) „Co dziś ważne” — podsumowanie dnia gry (czysta funkcja, do pulpitu): data, pora roku i słońce, święto, pogoda
- `godziny.ts` (99) Realne godziny rozpoczęcia meczów wg szczebla, dnia tygodnia, miesiąca i oświetlenia stadionu.
- `index.ts` (10) GENERATOR ŻYWEGO ŚWIATA — publiczne API (README.md w katalogu).
- `los.ts` (29) Deterministyczne losowanie generatora żywego świata: ziarno = tekst (klub, sezon, kolejka, zawodnik, rodzaj).
- `podroz.ts` (84) Wyjazdy na mecze: środek transportu wg szczebla, czas jazdy, zbiórka, nocleg, koszt i zmęczenie.
- `pora.ts` (116) Pora roku, słońce i święta w kalendarzu gry — czyste funkcje z DATY GRY i położenia miasta klubu.
- `prasa.ts` (203) Lokalna prasa — generator kompozycyjny (deterministyczny z sezonu, kolejki i klubu), oparty na żywym stanie gr

## src/engine/gospodarzeTurniejow
- `generator.ts` (245) Generator gospodarzy: prawdziwi tam, gdzie znani; dla pozostałych edycji — wybór według zasad federacji, deter
- `hak.ts` (77) Hak dnia świata reprezentacji: ogłoszenia wyborów gospodarzy (wiadomość dla gracza + wpis w kronice klubu przy
- `regionalne.ts` (56) GOSPODARZE TURNIEJÓW REGIONALNYCH (COSAFA, CECAFA, WAFU, Puchar Zatoki, SAFF, EAFF E-1) — GP1. Nie mają cyklu
- `stan.ts` (95) Stan gospodarzy w zapisie gry (s.gospodarzeTurniejow) i publiczne API: gospodarze edycji, nazwa turnieju z gos
- `swiat.ts` (71) Integracja ze światem reprezentacji (generatorSwiataReprezentacji): gospodarze, nazwa, awans gospodarza i stad
- `turnieje.ts` (115) Definicje cykli turniejów: kto organizuje, które konfederacje mogą gościć, lata edycji, wymogi infrastruktury,
- `typy.ts` (65) Typy generatora gospodarzy turniejów (reprezentacje i finały klubowe, wszystkie konfederacje).

## src/engine/gospodarzeTurniejow/dane
- `regiony.ts` (52) Regiony do wspólnych kandydatur (sąsiedzi, którzy realnie składają wspólne oferty), strefy rotacji AFC (Zachód
- `stadiony.ts` (173) WYGENEROWANE przez scripts/gospodarze-turniejow/pobierz_stadiony.py — nie edytuj ręcznie.
- `znani.ts` (149) Gospodarze ZNANI (wybrani lub ogłoszeni) — stan wiedzy z 30.12.2026. Źródła w polu `zrodlo` (tylko dane, nigdy

## src/engine/herbWlasny
- `praca.ts` (172) Własny herb — przeglądarka: wczytanie pliku (bez sieci), Web Worker z silnikiem, zapis wyniku do data URI.
- `silnik.ts` (1077) Własny herb gracza — SILNIK obróbki (łatka 2.0.0). Ten sam schemat co nasz proces herbów (A→Z), przeniesiony d

## src/engine/hotseat
- `index.ts` (248) Gra kilku osób na jednym urządzeniu (hot-seat) — zarządzanie: dołączanie menedżerów, podmiana profili, kolejka
- `stan.ts` (159) Gra kilku osób na jednym urządzeniu (hot-seat) — WARSTWA STANU, bez importów silnika sezonu (sezon.ts importuj

## src/engine/kadryLimity
- `ai.ts` (347) Porządki kadrowe klubów AI: gdy kadra przekracza limit (Ekstraklasa — lista A/B, niżej — limit gry) albo w okn
- `bramkarze.ts` (31) chroniły drugiego bramkarza, ale inne drogi odejścia — rynek AI (kupno i wypożyczenie), wypożyczenia młodzieżo
- `index.ts` (15) LIMITY KADR I ZGŁOSZENIA DO ROZGRYWEK (kadry klubów od Ekstraklasy do klasy C):
- `przepisy.ts` (86) Limity kadr i zgłoszeń do rozgrywek wg szczebla (stan 2026/27; w UI bez źródeł).
- `zgloszenie.ts` (227) Lista zgłoszeń klubu (kto jest uprawniony do gry w lidze): Ekstraklasa — lista A (25, w tym miejsca dla szkolo

## src/engine/kapitanowie
- `index.ts` (289) KAPITANOWIE — hierarchia opaski w KAŻDYM klubie gry: kapitan, wicekapitan, 3. kapitan.

## src/engine/karieraZawodnika
- `cele.ts` (68) Cele sezonu. Seniorzy: INDYWIDUALNY PLAN ROZWOJU ze wspólnego modułu (statystykiLigowe/plan.ts: propozycjeCelo
- `dzien.ts` (511) Dzień po dniu w karierze zawodnika: ten sam kalendarz i silnik co kariera menedżera (dzien.ts: dalejDzien — św
- `index.ts` (17) Kariera zawodnika (łatka 2.0.0) — publiczne API modułu. Opis: README.md w tym katalogu.
- `koniec.ts` (113) Kariera zawodnika — weteran i koniec kariery (2.0.0 → 2.0.5). Bez sztywnego limitu wieku: w niższych ligach (I
- `kreator.ts` (214) Kreator zawodnika (2.0.0): świat dla wybranej ścieżki (województwo/podokręg), lista klubów startowych (akademi
- `mecz.ts` (216) Łatka 2.0.3 — mecz z oczu zawodnika w karierze zawodnika. Bez własnej logiki meczu: ten sam MeczLive (meczNaZy
- `migracja.ts` (22) Migracja zapisu kariery zawodnika (wołana przy wczytaniu w ui/zapis.ts). Kariera menedżera (brak pola) — bez z
- `przepisy.ts` (82) Przepisy kariery zawodnika (2.0.0): wiek w akademii, status amatora, umowa szkoleniowa, wiek gry w seniorach.
- `rynek.ts` (83) Rynek w karierze zawodnika (2.0.2): kontrakty i transfery z WSPÓLNEGO modułu engine/kontrakty (oferty klubów,
- `rywalJun.ts` (45) Rywal w meczu ligi juniorów na żywo (kariera zawodnika). Liga juniorów liczy rywali siłą szczebla (ligaJunioro
- `selektory.ts` (174) Selektory i akcje dla ekranów kariery zawodnika (2.0.0). Selektory czyste (nie zmieniają stanu); akcje opisane
- `statystyki.ts` (75) Statystyki kariery zawodnika — JEDNO źródło liczb, wspólne z karierą menedżera:
- `straznik.ts` (118) Strażnik „Mojego zawodnika”: moduły świata (akademia, rynek, wyjazdy za granicę, porządki kadr, unikalne imion
- `trener.ts` (89) Trener AI a „Mój zawodnik”: decyzja o składzie (forma, OVR, pozycja, kondycja), powołanie z akademii do senior
- `trening.ts` (89) Trening 1:1 zawodnika = PLAN INDYWIDUALNY ze wspólnego treningu (engine/generatorTreningu/indywidualne.ts:
- `tydzien.ts` (137) P113 (2.1.18): „Mój tydzień” — tygodniowe podsumowanie kariery zawodnika (trening, minuty, noty, rozwój), tak
- `typy.ts` (182) Kariera zawodnika (łatka 2.0.0) — typy stanu. Stan siedzi w StanGry.karieraZawodnika (ten sam świat, ten sam s
- `wspolne.ts` (65) Wspólne pomocnicze kariery zawodnika (bez zależności od reszty modułu — unika cykli importów).

## src/engine/karuzelaTrenerska
- `bezPracy.ts` (329) #33 Okres „trener bez pracy”. Po zwolnieniu, rezygnacji albo wygaśnięciu umowy trener nie musi od razu brać pi
- `formacja.ts` (28) Ustawienie i nastawienie klubu AI — JEDNO źródło dla ligi (sezon.ts formacjaAI / nastawienieAI), meczu na żywo
- `index.ts` (9) Karuzela trenerska — publiczne API (UI, testery). Hak w silniku: sezon.ts importuje bezpośrednio tozsamosc/tym
- `planMeczu.ts` (43) P33: plan trenera AI na konkretnego rywala — forma rywala (ostatnie wyniki ligi), jego styl (charakter trenera
- `przeglad.ts` (51) Sesja 6 (2.1.21, MODEL): przegląd trenerów klubów AI w przerwach — zarząd ocenia rundę (przerwa zimowa) i cały
- `reputacja.ts` (37) Renoma trenera gracza (0–100) na rynku trenerskim: dorobek (szczebel, tytuły, awanse, spadki, bilans punktowy)
- `rozstanie.ts` (109) #32 Rozstanie trenera gracza z klubem z własnej inicjatywy:
- `stan.ts` (34) Karuzela trenerska — stan w zapisie (s.karuzela, tworzony leniwie) i pomocnicze: wiadomość, teksty bez powtóre
- `tozsamosc.ts` (197) #38 Tożsamość taktyczna trenerów AI. Każdy szkoleniowiec rywala ma swój „podpis”: ulubione ustawienie, plan B
- `tymczasowi.ts` (243) #18 Trener tymczasowy po zwolnieniu (kluby AI). W polskiej piłce po zwolnieniu drużynę bardzo często prowadzi
- `typy.ts` (96) Karuzela trenerska — typy stanu (opcjonalne pole s.karuzela; stare zapisy działają bez migracji, stan tworzy s
- `zmianaKlubu.ts` (37) Zmiana klubu przez gracza (hak: sezon.ts → przejmijKlub): stary klub dostaje trenera (tymczasowego albo następ

## src/engine/kibiceRelacje
- `druzyna.ts` (37) Drużyna kibicowska klubu — rezerwy (II, III) mają tych samych kibiców co pierwsza drużyna: zgody, układy, kosy
- `index.ts` (9) Łatka 1.9 — kibice, część 1: relacje kibiców pierwszych drużyn (zgody, układy i sojusze, kosy) i ich wpływ na
- `mecz.ts` (103) Łatka 1.9 — wpływ relacji kibiców na mecz (oba tryby: wołane ze wspólnego silnika kolejki engine/sezon.ts i z
- `siec.ts` (143) Łatka 1.9 — sieć relacji kibiców PIERWSZYCH drużyn: zgody, układy (pary z danych oraz sojusze trójstronne i da
- `stan.ts` (34) Łatka 1.9 — stan relacji kibiców w zapisie (s.kibiceRelacje): recydywa kar w sezonie, transfery do klubów z ko
- `transfer.ts` (43) Łatka 1.9 — transfer do klubu, z którym kibice dawnego klubu mają kosę: reakcja trybun (transparent, gwizdy pr
- `typy.ts` (45) Łatka 1.9 — relacje kibiców pierwszych drużyn: typy (bez importów silnika).

## src/engine/klubyEuropejskieRealne
- `gosc.ts` (107) Klub-gość w pucharach europejskich (rywal klubu gracza) z PRAWDZIWYCH danych (scripts/kluby-europejskie): wybó
- `index.ts` (193) Prawdziwe kluby europejskie (uczestnicy LM/LE/LK 2026/27 + kluby z eliminacji) — dostęp do danych zebranych pr

## src/engine/klubyUefa
- `propozycje.ts` (76) Propozycje z zagranicy DLA KLUBU GRACZA (Ekstraklasa, I liga): klub z LM/LE/LK (słabszy, z mniejszej ligi albo
- `rynek.ts` (133) Kluby LM / LE / LK na rynku transferowym — PRAWDZIWE kluby i PRAWDZIWI zawodnicy z danych gry (data/kluby-euro

## src/engine/kompletMeczowy
- `getry.ts` (274) Komplet meczowy — nogi zawodnika: getry (zrolowane / do kolana / nad kolano), taśma, nagolenniki i buty. Deter
- `index.ts` (79) KOMPLET MECZOWY — jeden skrypt dla całej gry: co KAŻDY zawodnik (i bramkarz) ma na sobie w KAŻDYM meczu, wg pr
- `kontrolaOchraniaczy.ts` (43) Kontrola ochraniaczy przed meczem — smaczki z życia, BEZ kar w meczu (IFAB Prawo 4.1/4.2/4.6: sędzia sprawdza
- `nadruki.ts` (106) Komplet meczowy — numery i nazwiska na koszulkach wg szczebla rozgrywek (realia polskiej piłki).
- `ochraniacze.ts` (97) OCHRANIACZE (nagolenniki) — nawyk sprzętowy KAŻDEGO zawodnika w każdym wieku: model, rozmiar wg wzrostu, kolor

## src/engine/koniecKariery
- `ceremonia.ts` (51) Koniec kariery (2.0.5) — pożegnanie i ceremonia: wspólne kryteria „zasłużonego” dla zawodników klubu menedżera
- `decyzja.ts` (82) Koniec kariery (2.0.5) — JEDNA reguła decyzji dla wszystkich zawodników świata: zawodnicy klubów AI, kadra men
- `drabina.ts` (42) P111 (2.1.18): droga trenerska UEFA C → B → A → Pro (PZPN, Szkoła Trenerów) — jeden widok dla byłego zawodnika
- `index.ts` (14) Koniec kariery (łatka 2.0.5) — publiczne API. JEDEN moduł dla obu trybów: emerytury świata i kadry menedżera
- `poKarierze.ts` (207) Koniec kariery (2.0.5) — życie po karierze postaci gracza (StanGry.poKarierze). Ta sama osoba (DNA, wygląd, hi
- `podsumowanie.ts` (80) Koniec kariery (2.0.5) — podsumowanie kariery: statystyki, trofea, nagrody, rekordy, oś czasu, galeria (portre
- `przejscie.ts` (85) Koniec kariery (2.0.5) — płynne przejście: były zawodnik (postać kariery zawodnika) zostaje trenerem i gra dal
- `rozmowy.ts` (102) Koniec kariery (2.0.5) — teksty: rozmowa z zarządem o końcu kariery, pożegnanie z kibicami, ceremonia, życie p
- `rynek.ts` (11) Koniec kariery (2.0.5) — „brak ofert” z prawdziwego rynku kontraktów (engine/kontrakty, łatka 2.0.2). Jedno we
- `sciezki.ts` (116) Koniec kariery (2.0.5) — ścieżki po karierze: katalog, warunki (kursy trenerskie PZPN, licencja agenta FIFA, k
- `staleKursow.ts` (8) Stałe kursów trenerskich PZPN (uchwała V/75 — źródła w README koniecKariery). Osobny moduł bez importów: używa
- `swiat.ts` (66) Koniec kariery (2.0.5) — emerytury świata (wołane z sezon.ts: nowySezon dla KAŻDEGO klubu): pożegnanie i cerem
- `typy.ts` (94) Koniec kariery (łatka 2.0.5) — typy. Liść: importuje tylko typy. Moduł jest WSPÓLNY dla kariery menedżera (zaw
- `zasady.ts` (47) Koniec kariery (2.0.5) — realia ścieżek po karierze. Źródła tylko w kodzie (UI pokazuje treść przez bezZrodel)

## src/engine/kontrakty
- `agent.ts` (89) Agent zawodnika (2.0.2): wybór agenta z licencją FIFA albo „znajomego menedżera” bez licencji, prowizja i jako
- `haki.ts` (10) Haki trybu gry (2.0.2): wspólny moduł nie zna trybów — kariera zawodnika rejestruje tu, co zrobić, gdy „jej” z
- `index.ts` (27) Kontrakty i transfery (łatka 2.0.2) — wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Opis: README.
- `odszkodowanie.ts` (86) Odszkodowanie dla ZAWODNIKA za przedterminowe rozwiązanie umowy z winy klubu (P73) — jeden mechanizm dla obu t
- `oferty.ts` (418) Oferty dla zawodnika (2.0.2): transfery, wypożyczenia, testy w klubach, nowa umowa w obecnym klubie, wolny zaw
- `portfel.ts` (68) Portfel zawodnika (2.0.2): pensja za kolejkę z kontraktu, premie za gole i występy (Zawodnik.bonusy), zaległoś
- `premieMeczu.ts` (36) Punkt 41: premie wypłacone za mecz — zapis w raporcie meczu (Wynik.premie), z miejsc, w których premie naprawd
- `przepisy.ts` (129) Przepisy kontraktów i transferów zawodnika (2.0.2) — JEDNO miejsce dla obu trybów. W kodzie źródła i stan wery
- `rozmowy.ts` (57) Rozmowa o przyszłości (2.0.2): prośba zawodnika o zgodę na transfer albo o nowy kontrakt — przez rozmowę z tre
- `spory.ts` (102) Spory kontraktowe (2.0.2) — izba PZPN rozstrzygająca spory zawodnik ↔ klub. Jeden model dla obu trybów:
- `stan.ts` (29) Kontrakty (2.0.2) — stan w StanGry.kontrakty (leniwy), deterministyczna losowość z ziarna stanu, wiadomości dl
- `typy.ts` (97) Kontrakty i transfery (łatka 2.0.2) — typy wspólnego modułu obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md).
- `warunki.ts` (65) Warunki kontraktu (2.0.2) — jedna ocena i jedna wycena dla obu trybów:
- `zapisy.ts` (334) Zapisy umowy (łatka 2.1.9) — detale kontraktu wspólne dla obu trybów (jedna logika: negocjacje menedżer ↔ zawo

## src/engine/kreatorZawodnika
- `api3d.ts` (38) Kreator zawodnika (sesja 6, obszar B) — JEDNO zapytanie dla sceny 3D (sesja 4 — ruch, cieszynki, tunel; sesja

## src/engine/kronikaSwiata
- `index.ts` (109) KRONIKA ŻYWEGO ŚWIATA (łatka 1.13) — media o tym, co kluby, zawodnicy i trenerzy AI robią sami, w OBU trybach
- `stan.ts` (39) Kronika żywego świata (łatka 1.13) — stan w zapisie i notatki z modułów świata. Moduł-liść: tylko typy, bez im

## src/engine/ksiegaFinansow
- `haki.ts` (18) Haki księgi finansów wołane z pętli gry (dzien.ts, sezon.ts) — składają rdzeń księgi z monitoringiem UEFA
- `index.ts` (7) Księga operacji finansowych (gracz i kluby AI jego ligi) — patrz README.md w tym katalogu.
- `ksiega.ts` (184) Księga operacji finansowych klubów (gracz i AI) — lekka: sumy kategorii, nie pojedyncze pozycje.
- `migracja.ts` (30) Migracja zapisu do księgi finansów (zapis.ts → krok „księga finansów”).
- `typy.ts` (79) Księga operacji finansowych — typy (moduł bez importów silnika: bez cykli).
- `uefaKosztyKadry.ts` (188) Wskaźnik kosztów kadry UEFA (squad cost ratio) — przepisy UEFA o licencjonowaniu i zrównoważeniu finansowym

## src/engine/lista2Reszta
- `index.ts` (480) Lista urealnień 2 — reszta (punkty 8, 15, 22, 127, 161; 38 i 42 — mecz na żywo w naZywo.ts).
- `mlodziezowiec.ts` (42) Lista urealnień 2, punkt 15 — „zawodnik wyszkolony w Polsce” i przepis o młodzieżowcu (moduł-liść, bez importó
- `naZywo.ts` (212) Lista urealnień 2 — zdarzenia meczu na żywo: #38 (rozgrzewka i zachowanie rezerwowych) i #42 (urazy głowy, pro
- `obywatelstwo.ts` (102) Lista urealnień 2, punkt 8 — podwójne obywatelstwo i wybór federacji (moduł-liść: importuje tylko DNA i typy,
- `typy.ts` (41) Stan modułu „lista urealnień 2 — reszta” (punkty 8, 15, 22, 38, 42, 127, 161). Wszystko opcjonalne — stare zap
- `zaMecz.ts` (21) Lista urealnień 2, punkt 127 — umowy „za mecz” w IV lidze i niższych klasach (moduł-liść: tylko typy, bez cykl

## src/engine/ludzieSwiata
- `index.ts` (337) Łatka 1.6.7 — ludzie świata: trwałe osoby wokół klubów i miast (prezes i działacze, spiker, kierownik ochrony
- `odczyt.ts` (26) Łatka 1.6.7 — ludzie świata: odczyt rejestru (bez importów silnika poza rejestrem wieku — używają go rozmowy,
- `typy.ts` (43) Łatka 1.6.7 — ludzie świata: typy stanu (StanGry.ludzieSwiata). Bez importów silnika (czytają je rozmowy i życ

## src/engine/miniMiasto
- `index.ts` (2)
- `plan.ts` (237) GENERATOR „MINI-MIASTA” WOKÓŁ STADIONU (czysta logika, bez three.js) — prośby gracza #17, #416, #563, #1026:

## src/engine/mlodziezowiec20
- `index.ts` (223) Młodzieżowiec 2.0 — liczenie PRAWDZIWYCH minut (audyt r9 #12) w lidze, Pucharze Polski, pucharach UEFA i repre
- `zasady.ts` (97) Młodzieżowiec 2.0 (audyt r9 #12, #30) — zasady programu PZPN (uchwała Zarządu z 19.05.2025), czyste funkcje be

## src/engine/modelWyniku
- `index.ts` (200) MODEL WYNIKU MECZU — jedno źródło prawdy dla szybkiej symulacji kolejki (mecz.ts → zagrajMecz) i meczu na żywo
- `relacja.ts` (37) Model wyniku w relacji meczu na żywo: komentarz mówi to, co widać na boisku — motywacja z tabeli (awans, utrzy

## src/engine/murawa
- `boiskoHak.ts` (43) Murawa → generator pogody i boisk: stan boiska w dniu meczu klubu gracza liczony z JEGO murawy (drenaż, sprzęt
- `dane.ts` (225) Murawa — dane: gatunki i mieszanki traw, nawierzchnie, wzory koszenia, sprzęt, zabiegi, koszty, wymagania lice
- `gra.ts` (460) Murawa w grze: dzień po dniu (hak dalejDzien w dzien.ts), decyzje gracza (koszenie, plan pielęgnacji, zabiegi,
- `hak.ts` (83) Murawa — haki dla innych modułów (lekkie, bez importów silnika gry poza typami i czystym modelem):
- `index.ts` (9) Murawa jako osobna gałąź klubu (README: scripts/murawa/README.md).
- `licencja.ts` (101) Murawa a przepisy: wymogi licencyjne PZPN wg szczebla (pole gry, wymiary, podgrzewanie z okresem obowiązkowym
- `model.ts` (334) Murawa — model dnia (CZYSTY: bez StanGry; ten sam model liczy grę i tester scripts/murawa).
- `stan.ts` (120) Murawa — stan początkowy klubu (z danych klubu: szczebel, rodzaj murawy, pojemność, zadaszenie, baza) i ludzie
- `typy.ts` (134) Murawa jako osobna gałąź klubu — typy stanu (zapis gry: s.murawa, pole opcjonalne; stare zapisy dostają stan p

## src/engine/nadzorFinansowy
- `index.ts` (161) Nadzór finansowy klubów (P24 / P83 / P82) — JEDNE reguły dla każdego klubu piramidy: klubu gracza (4 kariery)
- `trener.ts` (32) 2.1.19: trener klubu gracza (kariera menedżera) po upadłości likwidacyjnej klubu.

## src/engine/naszywkiReprezentacji
- `barwyFlag.ts` (222) WYGENEROWANY: scripts/naszywki-reprezentacji/barwy_flag.py — NIE edytować ręcznie.
- `dobor.ts` (101) DOBÓR: mecz reprezentacji (Rozgrywki z generatora naszywek) → wpis katalogu, edycja i komplet naszywek na ręka
- `edycja.ts` (75) EDYCJE: (rozgrywka, edycja/rok, gospodarze, kategoria) → naszywka i logo edycji. Gospodarze z generatora gospo
- `index.ts` (113) Naszywki reprezentacji — wszystkie rozgrywki świata, każda reprezentacja (U-15 → A, kobiety), logo i naszywki
- `katalog.ts` (162) KATALOG wszystkich rozgrywek reprezentacji na świecie (FIFA, MKOl, UEFA, CONMEBOL, CAF, AFC, CONCACAF, OFC, tu
- `katalogDodatkowy.ts` (135) KATALOG DODATKOWY (GP1): rozgrywki reprezentacji spoza cykli decyzji generatora gospodarzy — kobiety (seniorki
- `maskotka.ts` (205) RYSUNEK MASKOTKI edycji (tożsamość edycji, #1162 E, GP1): cała postać w stylu maskotek turniejowych — głowa z
- `motywy.ts` (45) Motyw kraju-gospodarza w logo edycji turnieju: barwy flagi (barwyFlag.ts, wygenerowane z flag gry) i symbol ko
- `oficjalne.ts` (40) OFICJALNE LOGOTYPY rozgrywek reprezentacji (#1162 C): prawdziwe pliki z assets/naszywki/ zamiast rysunku „w st
- `rysunek.ts` (410) RYSUNEK naszywek i logo edycji turniejów reprezentacji — czyste SVG (wektor: ostre w każdej skali), BEZ TŁA: p
- `tozsamosc.ts` (258) TOŻSAMOŚĆ EDYCJI turnieju (#1162 E) — dla edycji bez ogłoszonego logo (po ostatniej prawdziwej) gra projektuje

## src/engine/oprawaStadionu
- `index.ts` (223) OPRAWA STADIONU MECZU (łatka 1.11) — czysta logika, bez three.js: co z „ubrania” obiektu stoi na tym meczu, wg

## src/engine/osobyGenerowane
- `bariera.ts` (27) Bariera „imiennik prawdziwej osoby” dla generatorów osób (zawodnicy, juniorzy, trenerzy, sztab, osoby świata).
- `indeks.ts` (97) Indeks imion i nazwisk osób stanu gry (moduł-liść bez importów — mogą go używać pliki danych, np. data/trenerz
- `index.ts` (20) Zasada DANYCH „generowani ludzie od III ligi w dół”: do klubów III ligi i niżej nie wczytujemy prawdziwych osó
- `osoby.ts` (72) Generator osób klubów III ligi i niżej: imię wg rocznika (najczęstsze imiona danego pokolenia), nazwisko z reg
- `realne.ts` (72) Indeks PRAWDZIWYCH osób znanych grze (imię + nazwisko). Służy jako bariera: od III ligi w dół nikt nie może no
- `straz.ts` (100) Rdzeń strażnika „DANE: od III ligi w dół nie wczytujemy prawdziwych ludzi”. Bez importów z swiat/sezon (woła g
- `unikalnosc.ts` (154) UNIKALNOŚĆ OSÓB (wymóg gracza: każda postać jedyna): wśród osób GENEROWANYCH nie ma dwóch różnych osób o tym s

## src/engine/osrodek
- `index.ts` (5) Ośrodek treningowy i wyposażenie boiska: generator siatek bramkowych, plan ośrodka (boiska, budynki, sprzęt),
- `plan.ts` (229) GENERATOR OŚRODKA TRENINGOWEGO (czysta logika, bez three.js) — co stoi w bazie klubu i gdzie: boiska (naturaln
- `siatki.ts` (130) GENERATOR SIATEK BRAMKOWYCH (czysta logika, bez three.js) — wzór oczek, kolor, grubość linki i sposób napięcia
- `stan.ts` (34) Stan ośrodka klubu gracza (s.osrodek — pole opcjonalne, tworzone leniwie; stare zapisy działają bez migracji):

## src/engine/pilkaKobieca
- `dzien.ts` (64) Dzienny hak piłki kobiecej (osobny plik — import świata reprezentacji tylko tutaj, bez cykli z szablonami reży
- `index.ts` (98) Piłka kobieca i dziewcząt w tle (audyt r9, pkt 28) — lekko: decyzja zarządu o sekcji kobiecej (reżyser wydarze
- `szablon.ts` (37) Decyzja zarządu: sekcja kobieca (reżyser wydarzeń — karta „Do decyzji”). Raz na kilka sezonów, gdy klubu nie m

## src/engine/pilkaRozgrywek
- `dna.ts` (26) DNA PIŁKI (PL7, decyzja gracza 30.12): każda piłka w grze jest inna i żadna nie wraca — jak ludzie. Wzór bazow
- `edycje.ts` (184) PIŁKA EDYCJI (GP1): każda edycja rozgrywek kadr (turnieje sześciu konfederacji, eliminacje, Liga Narodów, młod
- `eliminacje.ts` (17) PIŁKA ELIMINACJI (PL5, decyzja gracza 30.12): eliminacje każdego turnieju kadr — od U-15 do seniorów, kobiety,
- `index.ts` (129) PIŁKA MECZU wg ROZGRYWEK (łatka 1.11.2) — wynika z tej samej tożsamości rozgrywek co oprawa (engine/realizmMec
- `katalog.ts` (133) KATALOG PIŁEK MECZOWYCH 2026/27 (łatka 1.11.2) — jedno źródło danych dla meczu 3D, ceremonii, zdjęć, podglądu
- `malowanie.ts` (460) MALOWANIE PIŁEK (PL1, 2.2.0) — wzory z przejściami barw, fakturą i szwami, odtworzone ze zdjęć prawdziwych pił
- `marki.ts` (30) Producent piłki → NASZA marka sportowa (decyzja gracza 1.11.2): na piłkach nie ma prawdziwych producentów. Każ
- `obroty.ts` (42) Obrót wzoru pod znaki — plik tworzy scripts/pilki-rozgrywek/obroty.ts; kolumny macierzy obrotu.
- `pracaWTle.ts` (17) PIŁKA W TLE (2.2.0, PL8) — kod Web Workera: wzór piłki 4K liczy się poza wątkiem gry, start meczu na niego nie
- `umowy.ts` (46) UMOWY NA PIŁKI (decyzja gracza 30.12): jeden organizator — jedna marka na czas umowy. Ekstraklasa osobno; 1.–3
- `wzory.ts` (153) WZORY PANELI PIŁEK (łatka 1.11.2) — czysta geometria na sferze, bez three.js i bez DOM: dla kierunku d (wektor
- `zima.ts` (55) KIEDY GRAMY PIŁKĄ ZIMOWĄ (łatka 1.11.3) — JEDNA decyzja dla całej gry: silnik meczu na żywo (realizmMeczu/pogo
- `zwiazki.ts` (70) PIŁKI POLSKICH ROZGRYWEK (PL1, 2.2.0): każdy z 16 związków ma własną piłkę ligową (IV liga → klasa C — jedna n

## src/engine/pogoda
- `index.ts` (247) MECHANIZM POGODY KARIERY — fasada dla gry (StanGry) nad generatorem pogody (engine/generatorPogody: klimat 16
- `zjawiska.ts` (130) Zjawiska pogodowe dnia — warstwa nad generatorem pogody (engine/generatorPogody): to, czego surowy przebieg dz

## src/engine/poprawkiGracza
- `bramkarz.ts` (34) Zasada bramkarza w ręcznym ustawianiu składu (edytor boiska, zamiany): bramkarz (BR) gra tylko w bramce, a zaw
- `index.ts` (16) Poprawki gracza — dzienny krok (wołany z dzien.ts → dalejDzien, obok negocjacji i rynku): zerwane przedłużenia
- `migracja.ts` (28) Migracja starych zapisów dla poprawek gracza (wołane z ui/zapis.ts → przygotuj): pusty stan poprawek i podmian
- `nazwySponsorow.ts` (86) Generator nazw sponsorów — kompozycyjny (rdzeń z sylab + końcówka + branża wg miejsca umowy), deterministyczny
- `numery.ts` (84) Numery na koszulkach — zasady wg szczebla i ręczna zmiana numeru przez gracza.
- `przedluzenie.ts` (103) Przedłużenie kontraktu = pełne negocjacje (transfery.ts → zlozPrzedluzenie / przetworzNegocjacje, jak przy tra
- `siecSkautow.ts` (144) Sieć skautów klubu gracza: poza głównym skautem sztabu klub zatrudnia kolejnych skautów (limit wg szczebla), k
- `sklad.ts` (118) Trwały skład gracza między meczami: zapisany plan (taktyka.plan) wraca co kolejkę (sezon.ts → przygotujKolejke
- `sparingZagr.ts` (44) Rozegranie sparingu z rywalem zagranicznym w trakcie sezonu (planDnia → case "sparing" z a.zagr). Rywal spoza
- `sparingi.ts` (202) Sparingi w trakcie sezonu (planowane w kalendarzu — KartaDnia):
- `sponsorzy.ts` (96) Sponsorzy = realne pieniądze w budżecie klubu gracza:
- `stan.ts` (45) Stan poprawek gracza + deterministyczne losowanie z ziarna (DNA kariery, data, kontekst, licznik).
- `testy.ts` (152) Testy zawodników — rozszerzenie engine/testy.ts:
- `typy.ts` (64) Poprawki gracza (7 zgłoszeń): typy stanu. Wszystko opcjonalne w StanGry.poprawki — stare zapisy dostają pusty

## src/engine/projektyTrofeow
- `index.ts` (157) Paczka P3 (pkt 49) — projekty trofeów rozgrywek regionalnych: każda liga ZPN (IV liga → klasa C, 16 związków),

## src/engine/przepisyIfab
- `doliczony.ts` (32) Doliczony czas (IFAB, Przepis 7.3: zmiany, ocena i znoszenie kontuzjowanych, marnowanie czasu, kary dyscyplina
- `index.ts` (213) Przepisy Gry IFAB w logice meczu (P1–P4): rzut sędziowski (Przepis 8.2), procedura rzutu karnego z powtórką (P
- `odleglosci.ts` (16) Odległości przy stałych fragmentach — Przepisy Gry IFAB 2026/27 (opis organu i przepisu: README.md tego modułu
- `przebieg.ts` (74) 2.1.20 — przepisy przebiegu meczu wspólne dla meczu symulowanego (mecz.ts) i na żywo (meczNaZywo.ts):
- `raport.ts` (55) P108 — wydarzenia z przepisów (P1–P17: rzut sędziowski, procedura karnego, wolne pośrednie, gol z wrzutu, Law
- `sytuacje.ts` (114) P13–P14 i P8 — przepisy IFAB 2026/27 powiązane z SYTUACJĄ meczu, jeden model dla meczu symulowanego (mecz.ts)
- `sztab.ts` (31) Dyscyplina po meczu (pauza, kara finansowa) — generatorDyscypliny (jak dotąd).
- `var.ts` (129) P19 + P20 — protokół VAR (IFAB, Przepisy Gry: „Video Assistant Referee (VAR) protocol”) i to, GDZIE VAR jest.
- `wymiary.ts` (25) Wymiary z Przepisów Gry IFAB 2026/27 — JEDNO źródło liczb przepisowych dla wszystkich działów (WSPOLNE_ZASADY

## src/engine/przepisyKadrowe
- `index.ts` (31) Przepisy kadrowe (runda 9b, punkty 15, 19, 21, 22, 24, 25, 29 audytu propozycji 9.12):
- `limitSpozaUe.ts` (65) Limit zawodników spoza UE/EOG — egzekwowanie wg szczebla (#21 audytu propozycji 9.12).
- `mlodzi.ts` (28) Gra 14- i 15-latków w zespole seniorów (#15) — szybkie sprawdzenie uprawnienia (hak: mecz.dostepny).
- `pensje.ts` (96) Pensje MIESIĘCZNE (#19 audytu propozycji 9.12).
- `przyjeciaAkademii.ts` (103) Przyjęcie juniora do akademii (#24): nikt nie „dołącza od ręki”. Zanim chłopak wejdzie na trening i do protoko
- `stan.ts` (116) Stan modułu przepisyKadrowe (pole `s.przepisyKadrowe`, opcjonalne — stare zapisy działają bez migracji).
- `wycofanie.ts` (143) Wycofanie drużyny z rozgrywek: kara finansowa i degradacja wg szczebla (#25 audytu propozycji 9.12).
- `wypozyczenia.ts` (482) Wypożyczenia: limity FIFA (także międzynarodowe), gwarancja minut, odwołanie, raporty z gry wypożyczonego
- `zgodySeniorskie.ts` (162) Zgoda na grę 14/15-latka w seniorach (#15) — proces jak w realu: wniosek klubu → pisemna zgoda rodziców →

## src/engine/przepisyPzpn
- `delegat.ts` (186) Delegat meczowy (audyt 9.12, poz. 6 i 13). Źródła (tylko w kodzie):
- `ekonomia.ts` (72) Ekonomia dnia meczowego i obciążenia publicznoprawne klubu: bilety ulgowe i rodzinne, piwo w bufecie (tam, gdz
- `index.ts` (25) Moduł „Przepisy PZPN” — hak cyklu: po kolejce gracza (wołany z pzpnCykl.pzpnPoKolejce, gdy s.kolejka wskazuje
- `kartki.ts` (58) Ostrzeżenie przed pauzą za kartki: kierownik drużyny pilnuje ewidencji napomnień i przed meczem zgłasza trener
- `licencjaCykl.ts` (134) Procedura licencyjna na obecny szczebel (Ekstraklasa, 1., 2. i 3. Liga) — terminy, kryteria, nadzory, odwołani
- `maloletni.ts` (107) Ochrona małoletnich przy transferach międzynarodowych — RSTP FIFA art. 19 (stan z lutego 2024, tekst odczytany
- `maloletniZdarzenia.ts` (63) Zdarzenia z transferami małoletnich w akademii klubu gracza (RSTP FIFA art. 19 — zasady w maloletni.ts):
- `przerwany.ts` (63) Mecz przerwany przez sędziego i dokończony w innym terminie.
- `reformaPkr.ts` (279) Reorganizacja rozgrywek Podkarpackiego ZPN od sezonu 2027/28: nowa V liga (dwie grupy) między IV ligą a klasam
- `rejestr.ts` (172) Rejestr przepisów PZPN/ZPN/UEFA/FIFA w grze — „mapa” dwóch punktów planu (przepisy/ekonomia/boisko oraz realia
- `typy.ts` (59) Stan modułu „Przepisy PZPN” w zapisie gry (StanGry.przepisyPzpn — pole leniwe, tworzone przy pierwszym użyciu;

## src/engine/realizmMeczu
- `analiza.ts` (126) Analiza meczu: heatmapy zawodników (z toru piłki — kto i gdzie był przy piłce), heatmapy drużyn (silnik: m.cie
- `grafikaTV.ts` (60) Grafika transmisji wg szczebla — dane dla UI (belka wyniku, plansza składów, plansza statystyk). Oryginalny wy
- `index.ts` (9) Realizm meczu i transmisji — punkt wejścia dla UI i innych modułów (silnik importuje tylko ./silnik).
- `lawkaLive.ts` (85) Ławka i trener w meczu na żywo: kartki dla osób funkcyjnych (Przepis 12 IFAB od 2019/20 — żółta/czerwona dla c
- `pogodaLive.ts` (121) Pogoda w meczu na żywo — ta sama aura, co w prognozie, scenie 3D i wyniku (pogoda.ts → generatorPogody), teraz
- `sedziowieLive.ts` (67) Zespół sędziowski w meczu na żywo: kto co robi wg obsady (generatorSedziow — obsada meczu, ta sama co w wyniku
- `silnik.ts` (88) Haki silnika meczu na żywo (meczNaZywo.ts) — JEDYNY plik modułu importowany przez silnik (brak cykli importów:
- `szczebel.ts` (116) Oprawa meczu wg szczebla: od klasy B (małe boisko, ludzie przy barierce, sam sędzia i klubowi asystenci, ktoś
- `typy.ts` (107) Typy modułu „Realizm meczu i transmisji” (engine/realizmMeczu) — oprawa wg szczebla, pogoda w symulacji na żyw

## src/engine/realizmMeczu/oprawaRozgrywek
- `index.ts` (310) Oprawa transmisji wg ROZGRYWEK meczu (nie tylko wg poziomu): tożsamość (nazwa ze sponsorem, emblemat, paleta,
- `kolory.ts` (35) Narzędzia barw oprawy (bez zależności): mieszanie, luminancja i kontrast WCAG, budowa palety belki z barw embl
- `reprezentacje.ts` (67) Oprawa transmisji meczu REPREZENTACJI (świat reprezentacji „Obejrzyj”, mecze kadr): tożsamość rozgrywek z logo
- `tozsamosc.ts` (288) Tożsamość wizualna KAŻDYCH rozgrywek w grze: nazwa oficjalna (ze sponsorem tytularnym 2026/27 — data/nazwyLigO
- `typy.ts` (122) Typy „oprawy rozgrywek” — tożsamość wizualna transmisji KAŻDYCH rozgrywek w grze (PKO BP Ekstraklasa … klasa C

## src/engine/realizmMeczu/oprawaTV
- `index.ts` (38) Oprawa TV meczu — pełny zestaw grafik transmisji KAŻDYCH rozgrywek (README: ../README.md, sekcja „Oprawa TV”).
- `profil.ts` (84) Profil oprawy TV (które grafiki i w jakim stylu) dla KAŻDYCH rozgrywek — z tożsamości i realizacji (../oprawaR
- `sklad.ts` (184) Plansza składu jak w telewizji: pełna nazwa i barwy klubu, lista numer — imię i nazwisko z oznaczeniami (BR) b
- `typy.ts` (117) Typy „oprawy TV meczu” — pełny zestaw grafik transmisji KAŻDYCH rozgrywek (plansza składu jak w telewizji: nag
- `zdarzenia.ts` (96) Grafiki zdarzeń meczu (dolne belki): gol i strzelec, kartka, zmiana, VAR, doliczony czas — z żywego stanu mecz

## src/engine/realizmMeczu/planszeTV
- `index.ts` (132) Plansze transmisji — JEDEN katalog wszystkich grafik meczu i ich wariant w KAŻDYCH rozgrywkach (sesja 7, #74).

## src/engine/reklamyStadionu
- `bandyTV.ts` (136) BANDY W TRANSMISJI (czysta logika) — co widać na bandach wzdłuż linii z kamery głównej, wg szczebla, obiektu i
- `index.ts` (72) PLAN REKLAM NA STADIONIE (czysta logika, bez three.js) — które umowy sponsorskie klubu widać na obiekcie i na
- `ledTresc.ts` (53) TREŚĆ BAND LED (czysta logika, sesja 7, #75) — co i jak długo pokazuje obwodowy system LED w meczu:

## src/engine/reprezentacjeKlubu
- `index.ts` (93) Reprezentacje z perspektywy KLUBU gracza (paczka 3, #57/#814): kalendarz kadr i powołań, bieżące zgrupowanie z

## src/engine/reprezentacjeZagraniczne
- `index.ts` (161) Prawdziwe reprezentacje rywali Polski (55 federacji UEFA + uczestnicy MŚ 2026), kategorie A, U-21 … U-15 — dos
- `komplety3.ts` (38) Trzy komplety z pola KAŻDEJ kadry (paczka 3, #809–812): młodzieżówka z własnymi, ale niepełnymi strojami dosta
- `roczniki.ts` (121) Roczniki kadr reprezentacji rywali w KAŻDYM sezonie gry (dynamicznie, od daty gry) — ta sama reguła co kadry P
- `stroje.ts` (34) Prawdziwe stroje kadr rywali (2026) dla generatora reprezentacji: rejestruje dostawcę w generatorReprezentacji

## src/engine/rezerwyKlubu
- `gracz.ts` (173) Rezerwy w rękach gracza: kto z kadry pierwszego zespołu schodzi do rezerw na mecz (plan na kolejkę), stałe prz
- `index.ts` (39) Rezerwy klubu — przepisy o grze w drużynach jednego klubu (ZPN 2026/27), minuty (450 / 48 h), plan gracza na k
- `matka.ts` (21) Liść (tylko typy): drużyna rezerw jako sekcja klubu macierzystego. Używają go swiat.ts (cel zarządu),
- `minuty.ts` (112) Minuty i mecze zawodników klubów wielozespołowych — podstawa przepisów o grze w niższej drużynie klubu:
- `przepisy.ts` (93) Przepisy o grze zawodników w zespołach jednego klubu (I, II, III) — wg regulaminów rozgrywek ZPN 2026/27.
- `sekcja.ts` (46) Trener rezerw: drużyna „II” to sekcja klubu macierzystego, nie samodzielny klub.
- `silaRezerw.ts` (106) Siła własnej kadry drużyn rezerw (punkt 2 audytu: „Cracovia II — 33 zwycięstwa z rzędu”).
- `sluchacze.ts` (8) Słuchacze meczów W GRZE (liść bez importów wykonawczych — bez cyklu mecz.ts ↔ sezon.ts ↔ rezerwyKlubu).
- `typy.ts` (37) Stan modułu rezerw klubu (pole StanGry.rezerwyKlubu — opcjonalne; stare zapisy tworzą je leniwie).

## src/engine/rownowaga
- `formacjaAI.ts` (89) Formacja klubu AI pod rywala (N33, łatka 1.6). Asystent AUTO gracza przed każdym meczem ocenia ustawienia mode
- `index.ts` (136) RÓWNOWAGA klub gracza ↔ kluby AI — te same mechanizmy dla wszystkich, tylko decyzje dają przewagę.
- `kalendarzAI.ts` (89) ŁATKA 1.10 (równowaga): kalendarz klubu AI — te same automatyczne bodźce morale, które klub gracza dostaje bez
- `morale.ts` (102) Morale i forma klubów AI po meczu ligowym — ten sam model co dla klubu gracza (sezon.ts: po_meczu + tygodniowe
- `rozwoj.ts` (111) RÓWNOWAGA ROZWOJU — te same mnożniki rozwoju treningowego dla klubu gracza i klubów AI (audyt 2026 r7, poz. 29
- `smaczkiAI.ts` (43) Łatka 1.19 (pkt 18, łowca N33): smaczki codzienności (2.0.6) a kluby AI. Smaczki (szkoła, dieta, bliscy, praca
- `szczeble.ts` (120) RÓWNOWAGA SZCZEBLI — stabilny rozkład siły lig przez wiele sezonów (dryf OVR niższych lig).

## src/engine/rozglos
- `dzien.ts` (92) Rozgłos (2.0.4) — hak dnia: engine/dzien.ts → dalejDzien (oba tryby, po meczach i kadrach dnia). Dla każdej śl
- `index.ts` (11) Rozgłos (2.0.4) — kadra, media, kibice i sponsor zawodnika: jeden moduł dla kariery menedżera i kariery zawodn
- `kadra.ts` (177) Kadra z perspektywy jednego zawodnika (2.0.4) — warstwa odczytu i zdarzeń nad generatorem reprezentacji (powoł
- `kibice.ts` (71) Kibice zawodnika (2.0.4): popularność (dryf do bazy), fan-klub, przyśpiewki z nazwiskiem (tylko pozytywne lub
- `media.ts` (210) Media zawodnika (2.0.4): konto w serwisie Kibicownik (obserwujący, wpisy kibiców po meczach, własne wpisy), wy
- `selekcjoner.ts` (220) P106 — rozmowa z selekcjonerem (oba tryby; jeden moduł, warstwa odczytu nad generatorem reprezentacji).
- `sponsor.ts` (185) Sponsor sprzętowy zawodnika (2.0.4): oferty marek (fikcyjne marki generatora korków — generatorKorkow/marki.ts
- `stan.ts` (79) Rozgłos (2.0.4) — stan, osoby śledzone w trybie, los z ziarna, dziennik wydarzeń. Bez zależności od karieraZaw
- `typy.ts` (47) Rozgłos zawodnika (łatka 2.0.4) — typy stanu. Stan w StanGry.rozglos (leniwy, wspólny dla obu trybów): osoby ś

## src/engine/rynekTransferowy
- `index.ts` (18) RYNEK TRANSFEROWY GRACZA — rozbudowa modułu transferów (transfery.ts, sezon.ts, generatorRynku, rynekGracza) o
- `operacje.ts` (486) Operacje transferowe gracza wprost z profilu zawodnika: sprzedaż do wybranego klubu (z klauzulami: % od następ
- `prawaZeSprzedazy.ts` (66) P68: „Ile mamy na sprzedanych” — przegląd praw klubu gracza do zawodników, którzy od niego odeszli, i tego, co
- `przepisy.ts` (192) Przepisy rynku transferowego (stan 2026/27) — w kodzie źródła, w UI tylko treść zasad (bez przypisów):
- `sezonowe.ts` (151) Krok dzienny i rozliczenia po sezonie modułu transferów gracza:
- `stan.ts` (32) Stan modułu w zapisie gry (s.rynekTr) + deterministyczny los (ten sam generator co reżyser wydarzeń i rynek).
- `typy.ts` (64) Typy modułu „rynek transferowy gracza” (s.rynekTr) — zwięźle, krótkie klucze: zapis gry ma być mały.
- `wycena.ts` (112) Cennik transferów w realiach polskich lig — jedna wycena dla całej gry (zamiast wykładniczej „wartości rynkowe

## src/engine/silnikSymulacja
- `blok.ts` (58) Blok drużyny (widoczny pressing): wysokość linii obrony i pierwszej linii pressingu, kompaktowość i szerokość
- `decyzje.ts` (244) Łatka 2.0.3 — mecz „z oczu zawodnika”: decyzje w kluczowych momentach, nota na żywo, minuty i kondycja.
- `fizykaZagran.ts` (68) Fizyka zagrań z silnika meczu (dla fizyki piłki w 3D — ui/three/fizykaPilki.ts liczy tor, Magnusa, kozły i toc
- `hakTla.ts` (44) Hak „mecze tła tym samym modelem co mecz na żywo” — moduł BEZ importów silnika (sezon.ts woła go bez cyklu imp
- `index.ts` (15) Silnik i symulacja — punkt wejścia: rejestruje mecze tła modelem na żywo (hak w sezon.ts bez cyklu importów)
- `korekta.ts` (6) Korekta tempa goli meczu NA ŻYWO per szczebel — przeniesiona do jednego modelu wyniku (engine/modelWyniku: NA_
- `meczTla.ts` (23) Mecz tła modelem meczu na żywo: rozpocznijMeczNaZywo (tryb „tło” — bez relacji kibiców, studia, opisów akcji)
- `ocenaSzansy.ts` (20) Ocena szansy decyzji „z oczu zawodnika” (2.0.3, poprawka po przeglądzie zrzutów) — kolor szansy w panelu decyz
- `planZmian.ts` (18) Plan zmian trenera AI — ile zmian wykorzysta w meczu (centralne ligi ~3–5, niższe częściej komplet, zmiany pow
- `spalony.ts` (73) Spalony liczony z pozycji (Przepisy Gry, Przepis 11): w chwili podania napastnik jest na pozycji spalonej, gdy
- `trenerMeczu.ts` (51) Trener AI w meczu — zmiana USTAWIENIA wg wyniku, minuty i zmęczenia (nastawienie i zmiany zawodników robi już
- `typy.ts` (45) Typy modułu „Silnik i symulacja” (engine/silnikSymulacja) — blok drużyny (pressing/linia obrony), spalony licz

## src/engine/skanerTwarzy
- `algebra.ts` (104) Skaner twarzy — mała algebra liniowa (czysty TS, bez DOM, bez zależności): obroty, układy równań, rozkład włas
- `cechy.ts` (168) Skaner twarzy (runda 2) — cechy obrazu do rozpoznania fryzury i zarostu oraz cechy kształtu z reszt dopasowani
- `danePunktow.ts` (4) WYGENEROWANE (scripts/latka1171/generuj-dane.ts + korekta ucz.ts) — nie edytować ręcznie.
- `dopasowanie.ts` (206) Skaner twarzy — silnik dopasowania: punkty twarzy ze zdjęcia (1–2 widoki: przód + opcjonalnie profil/pół-profi
- `index.ts` (119) Skaner twarzy (łatka 1.17.1) — JEDEN moduł dla całej gry: kreatory (zawodnik w karierze zawodnika, menedżer, z
- `jakosc.ts` (66) Skaner twarzy — ocena zdjęcia przed dopasowaniem: wielkość twarzy, ustawienie głowy, oczy/usta, ostrość, świat
- `kalibracja.ts` (33) Skaner twarzy — kalibracja kolorów i progów: jak NASZ render wygląda dla każdej wartości palety (te same pomia
- `kolory.ts` (202) Skaner twarzy — kolory ze zdjęcia: skóra, tęczówki, włosy, brwi, zarost. Balans bieli i ekspozycja z białek oc
- `model.ts` (63) Skaner twarzy — model punktów naszej głowy 3D: dla każdego punktu gęstej siatki twarzy (układ MediaPipe) jego
- `punkty.ts` (38) Skaner twarzy — indeksy punktów gęstej siatki twarzy (478 punktów: 468 siatki + 10 tęczówek, układ MediaPipe F
- `wyglad.ts` (120) Skaner twarzy — wynik (kształt + kolory) → wartości edytora wyglądu (te same klucze co suwaki kreatora: engine

## src/engine/skautingZlecenia
- `filtry.ts` (37) Zlecenia wyszukiwania (#1157 B): dodatkowe kryteria do istniejącego FiltrSkauta (skauting.ts) — status rynkowy
- `gwiazdki.ts` (61) Gwiazdki raportu (#1158): obecne umiejętności i potencjał w skali 0,5–5 (co pół gwiazdki), ZAWSZE względem nas
- `index.ts` (6) Zlecenia skautingowe (#1157 B, #1158) — API dla UI i innych modułów.
- `obserwacja.ts` (240) Zlecenie obserwacji konkretnego zawodnika (#1158). Gracz wskazuje piłkarza → wybierany jest najlepszy wolny sk
- `typy.ts` (46) Zlecenia skautingowe (#1157 B, #1158): typy wspólne. Stan zleceń obserwacji: s.personel.obserwacje (generatorS

## src/engine/sklepKibica
- `index.ts` (254) Sklep kibica (fanshop) — API dla silnika i UI.
- `katalog.ts` (142) Katalog sklepu kibica: szablony produktów od Ekstraklasy (oficjalny sklep, online, megastore) do klasy B
- `rdzen.ts` (478) Sklep kibica — rdzeń: stan, baza kibiców, popyt dzienny, magazyn, zamówienia, kanały sprzedaży, koszty stałe.
- `smaczki.ts` (285) Sklep kibica — smaczki: edycje okolicznościowe (awans, mistrzostwo, puchar, jubileusz, derby, Święto Niepodleg
- `typy.ts` (171) Sklep kibica (fanshop) — typy stanu. Stan klubu gracza w StanGry.sklepKibica (leniwie, migracja w zapis.ts).
- `zarzadca.ts` (287) Sklep kibica — zarządca (tryb automatyczny), koszty stałe, umowa z producentem/drukarnią, przełom sezonu,
- `zasady.ts` (78) Zasady sklepu kibica: czego nie wolno sprzedawać, co wolno nadrukować, prawa do wizerunku zawodników,

## src/engine/smaczki
- `badania.ts` (92) Punkt 8 — badania i antydoping. Orzeczenie lekarskie (wspólny Extranet: ważność, przypomnienie przed wygaśnięc
- `bliscy.ts` (97) Punkt 4 — rodzina i agent. Rodzice (wsparcie, presja, wizyty na meczach — bliżej domu częściej), partnerka i d
- `choroby.ts` (40) P63 (2.1.20): choroby i infekcje sezonowe — wpływ na kondycję (zmęczenie) i formę. Wspólne dla obu karier (dzi
- `decyzje.ts` (74) Smaczki (2.0.6) — decyzje: jeden mechanizm dla wszystkich punktów i obu trybów. Zdarzenie tworzy decyzję z opc
- `dieta.ts` (125) Punkt 2 — dieta i sen. Plan żywienia (swobodna, zbilansowana, sportowa, redukcja, masa) i docelowa liczba godz
- `dojazdy.ts` (82) Punkt 12 — dojazdy na treningi i mecze. Odległość dom–klub z biografii (realna miejscowość rodzinna i współrzę
- `dzien.ts` (95) Smaczki (2.0.6) — hak dnia: engine/dzien.ts → dalejDzien (oba tryby, po rozgłosie). Kontekst dnia liczony raz;
- `galeria.ts` (81) Punkt 7 — Galeria Sław klubu. Członkowie: legendy (zakończone kariery z archiwum emerytur świata — engine/koni
- `index.ts` (139) Smaczki (łatka 2.0.6) — publiczne API modułu (UI obu trybów, testy, kolejne części łatki).
- `lokalnie.ts` (83) Punkt 15 — życie lokalne: kalendarz miasta klubu na sezon (piknik rodzinny klubu we wrześniu, jesienny turniej
- `mecz.ts` (30) Smaczki (2.0.6) — mecz osoby z dnia (różnica liczników kariery) i jego wynik: wspólne wejście dla rekordów, pr
- `media.ts` (102) Punkt 14 — lokalne media (fikcyjne): tygodnik powiatowy (relacje z ocenami w skali szkolnej, jedenastka kolejk
- `moduly.ts` (17) Smaczki (2.0.6) — rejestracja podmodułów (import z efektem ubocznym). Punkty 16–30: dopisz tu import nowego pl
- `nazwy.ts` (67) Smaczki (2.0.6) — fikcyjne nazwy: lokalne media (gazeta powiatowa, fanpage, radio, portal), plebiscyty, pracod
- `pieniadze.ts` (85) Punkt 13 — pieniądze w niższych ligach, wyłącznie legalnie: umowa amatorska (bez wynagrodzenia, zwrot kosztów
- `plebiscyty.ts` (91) Punkt 5 — plebiscyty (fikcyjne). Lokalna gazeta (14. media) organizuje coroczny plebiscyt: nominacje na począt
- `praca.ts` (119) Punkt 11 — praca i studia amatorów (IV liga i niżej; umowy amatorskie wyżej, część zawodników III ligi). Zawód
- `prywatne.ts` (73) Punkt 9 — życie prywatne. Mieszkanie (u rodziców, internat, wynajem, kredyt, własne), auto, hobby, przyjaciele
- `rejestr.ts` (34) Smaczki (2.0.6) — rejestr podmodułów. Każdy punkt łatki to moduł z tym samym kształtem: inicjalizacja osoby, k
- `rekordy.ts` (92) Punkt 6 — nagrody, rekordy, statystyki. Osoba: rekordy kariery (gole w meczu, hat-tricki, najwyższa nota, seri
- `rozmowy.ts` (206) Smaczki (2.0.6) — teksty zdarzeń i rozmów: szkoła, dieta, fizjo, rodzina, agent, plebiscyty, rekordy, Galeria
- `stan.ts` (81) Smaczki (2.0.6) — stan, osoby śledzone w trybie, los z ziarna świata, dziennik osoby. Bez zależności od karier
- `szkola.ts` (130) Punkt 1 — szkoła i matura młodego zawodnika. Typ szkoły (szkoła mistrzostwa sportowego, liceum z klasą sportow
- `typy.ts` (144) Smaczki (łatka 2.0.6) — typy. Liść: importuje tylko typy. Moduł WSPÓLNY dla kariery menedżera (kadra i akademi
- `wplyw.ts` (70) Smaczki (2.0.6) — jedna funkcja skutków dla wszystkich punktów: morale, forma, kondycja, popularność (wspólny
- `zasady.ts` (66) Smaczki (2.0.6) — stałe z przepisów i zaleceń (sezon 2026/27). Pochodzenie każdej wartości opisano w komentarz
- `zdrowie.ts` (105) Punkt 3 — kontuzje i fizjoterapia. Na wspólnym modelu urazów w dniach (engine/urazy.ts: z.uraz, etapy powrotu,

## src/engine/smaczkiB
- `boisko.ts` (59) mechanizmów (bez dublowania): pogoda dnia — engine/pogoda (pogodaDniaKlubu), przełożenia z powodu aury i zaleg
- `dyscyplina.ts` (62) ewidencja kartek i progi pauz — szatnia/kartki.ts (RD PZPN 2026, odstępstwa ZPN), orzeczenia organów, komunika
- `dzien.ts` (69) Smaczki B (2.0.6) — dzień: JEDNA funkcja wołana z silnika dnia (engine/dzien.ts) w obu trybach. Dla każdej śle
- `index.ts` (18) Smaczki B (2.0.6) — punkty 16–30: obozy, trener personalny, kursy PZPN, kalendarz PL, podatki i ZUS, kadry woj
- `kadryWoj.ts` (67) cztery turnieje: wrzesień, październik, kwiecień, maj (terminy 2026/27 — model wg poprzedniego sezonu),
- `kalendarz.ts` (79) majówka, Wszystkich Świętych, Wigilia (wolna od 2025 r.), przerwa zimowa z planem na urlop. Skutki: morale, wa
- `kursy.ts` (77) III ligi → od razu UEFA B, 7 lat Ekstraklasy/I ligi → B+A), czas i koszt kursów pochodzą z engine/koniecKarier
- `oboz.ts` (89) (generatorOkresuPrzygotowawczego: krajowe ośrodki COS OPO — Wałcz, Spała, Zakopane, Szklarska Poręba, Cetniewo
- `oferty.ts` (59) (engine/kontrakty: oferty zawodnika, okna transferowe szczebla, ekwiwalent za wyszkolenie) — bez własnych regu
- `po35.ts` (74) drużyna oldbojów (rozgrywki 35+), halówka (futsal), plażówka, grupa dzieci w klubowej akademii (wymóg: licencj
- `podatki.ts` (105) Forma rozliczenia wynika z umowy (engine/kontrakty — typ kontraktu 2.0.2): amator bez wynagrodzenia (drobny ry
- `rozmowy.ts` (104) Smaczki B (2.0.6) — teksty wszystkich punktów 16–30 przez wspólny generator rozmów (gramatyka + strażnik unika
- `rytualy.ts` (57) ten sam posiłek, wyjście z tunelu ostatni, ta sama piosenka, broda w serii zwycięstw…). Każdy ma „wiarę” (0–10
- `sponsorzy.ts` (94) fizjoterapii, myjnia, kwiaciarnia — firmy fikcyjne (nazwy z nazwisk właścicieli generowanych). Umowy barterowe
- `stan.ts` (57) Smaczki B (2.0.6) — stan, osoby śledzone w trybie, los z ziarna, dziennik. Osoby i „kto decyduje” — te same co
- `szatnia.ts` (89) kasa drużyny z kar (wydatek na Wigilię drużyny i na koniec sezonu). Te same funkcje w obu trybach.
- `testy.ts` (63) (generatorOkresuPrzygotowawczego/gra.ts: testyStartowe — Yo-Yo IR1, beep test, VO2max wg Bangsbo, sprint, CMJ,
- `trener.ts` (96) miesięczny), ustala liczbę sesji w tygodniu. Skutki: rozwój wybranych umiejętności (z limitem potencjału — ten
- `typy.ts` (71) Smaczki zawodnika, część B (łatka 2.0.6, punkty 16–30) — typy. Liść: importuje tylko typy.
- `widok.ts` (51) Smaczki B (2.0.6) — selektor widoku (UI obu trybów). Bez zapisu w stanie (poza leniwym osobaB przy akcjach).
- `wyjazdy.ts` (62) (autokar klubowy, bus, prywatne auta, w Ekstraklasie na najdalsze wyjazdy czarter), nocleg przed meczem na dal
- `zasady.ts` (96) Smaczki B (2.0.6) — realia PL 2026/27. Źródła wyłącznie w polach `zrodlo` (UI pokazuje tylko `tresc`).

## src/engine/spiker
- `bezpieczenstwo.ts` (147) dyskryminacyjnych. Każdy skutek, o którym mówi spiker, ma przepis w PRZEPISY_SPIKERA (źródło tylko tu i w READ
- `hala.ts` (18) pojawia się jednym zdaniem w raporcie meczu osoby. Tylko zdarzenia, które liczy silnik (futsalPlaza/liga.ts) i
- `index.ts` (113) Spiker zawodów — generator zapowiedzi stadionowych (polskie realia, od klasy okręgowej po Ekstraklasę).
- `jezyki.ts` (173) (napisy z tłumaczeniem). Kraje bez przygotowanego zestawu — angielski (UEFA: język urzędowy rozgrywek) — luka
- `meczFP.ts` (143) 2.1.23 (spiker FP) — spiker zawodów w meczu 3D hali (futsal) i plaży: TEN SAM moduł co 11 × 11 (osoba z osoba.
- `osoba.ts` (227) Unikalność jak u komentatorów (KOMENTATORZY_PLAN §9): stałe DNA, cechy w skali 1–20, styl, własne powiedzonka,
- `przebieg.ts` (212) gol (spiker podaje numer i imię → trybuny nazwisko), zmiany, doliczony czas, frekwencja, zawodnik meczu, pożeg
- `zagranica.ts` (91) S7: mecz na stadionie zagranicznym (puchary UEFA, mecz kadry u rywala) — spiker gospodarza jest miejscowy (oso
- `zycie.ts` (180) S5: minuta ciszy (pamięć zmarłego kibica — okazja z generatora kibiców), minuta aplauzu przy pożegnaniu legend

## src/engine/statystykiLigowe
- `codzienne.ts` (38) Dzienny krok statystyk ligowych (hak w engine/dzien.ts) i migracja starych zapisów (hak w ui/zapis.ts).
- `index.ts` (12) Statystyki ligowe — punkty 34, 35, 39, 42, 43, 44, 45 (audyt propozycji 9.12.2026). Opis: README.md w tym kata
- `kartki.ts` (120) Punkt 39: zestawienie kartek i pauz drużyny — trzy OSOBNE ewidencje, jak w przepisach:
- `klasyfikacje.ts` (35) Klasyfikacje i historia rozgrywek — wspólne narzędzia statystyk gry (dopisane w 2.1.23 c; bez zmian w liczeniu
- `ligaWLiczbach.ts` (127) Punkt 43: „Liga w liczbach” — zestawienie sezonu jak w serwisach ligowych. Wyniki, serie i rekordy liczone z
- `odczyt.ts` (113) Odczyt statystyk zawodnika (punkty 34 i 35): minuty sezonu i kariery wg rozgrywek, średnia ocen, forma (5 osta
- `plan.ts` (135) Punkt 42: indywidualny plan rozwoju zawodnika na sezon (IPR — jak w akademiach i klubach zawodowych: cele mier
- `raportDS.ts` (102) Punkt 45: raport dyrektora sportowego „Mój klub na tle ligi” — raz na rundę wiadomość + ekran (Sztab → Persone
- `rejestr.ts` (239) Rejestracja meczu w agregatach (wołane z engine/mecz.ts: koniec zagrajMecz i meczZeScenariusza — każdy mecz gr
- `terminy.ts` (97) Punkt 44: pasek nadchodzących terminów (Pulpit) — z istniejących funkcji, bez nowych danych w zapisie:
- `typy.ts` (95) Statystyki ligowe (runda 9, punkty 34, 35, 39, 42, 43, 44, 45 z audytu propozycji 9.12.2026).

## src/engine/statystykiMeczu
- `druzyny.ts` (55) P44 (2.1.22, sesja 2): pełne statystyki meczu obu drużyn — jedno źródło dla symulacji (Wynik z engine/mecz.ts
- `index.ts` (7) Statystyki zawodników w meczu — jeden punkt odczytu (engine/statystykiMeczu). Opis definicji: zbieranie.ts.
- `strefy.ts` (29) P48 (audyt listy 150): strefy strat piłki i xG obu drużyn z podziałem na okresy — jeden generator dla przerwy
- `typy.ts` (36) Statystyki zawodników w meczu (2.1.19, zgłoszenie sesji 2; wzorzec liczników: gałąź agent-herby-2117 cf8cf29f6
- `zbieranie.ts` (147) Zbieranie statystyk zawodników z toru piłki każdej minuty (m.sekwencja: punkty x/y z nośnikiem). Hak: koniec k

## src/engine/superpucharUefa
- `emblemat.ts` (44) Emblemat oprawy Superpucharu UEFA (paczka P3) — ORYGINALNY projekt gry: tarcza z sylwetką pucharu i dwiema gwi
- `index.ts` (145) SUPERPUCHAR UEFA (paczka P3, punkt 47) — JEDEN moduł dla kariery menedżera, kariery zawodnika i świata repreze
- `rola.ts` (15) Superpuchar UEFA — liść bez zależności (tylko typy): rola klubu w edycji sezonu. Importowany przez generatorNa

## src/engine/szatnia
- `cieszynki.ts` (46) Szatnia (2.0.1) — cieszynki: katalog radości po golu (te same typy, które gra Mecz3D przez ui/three/realizm3d/
- `decyzja.ts` (74) Szatnia (2.0.1) — decyzja o składzie dotycząca jednego zawodnika: wyjściowa jedenastka / ławka / poza kadrą /
- `gps.ts` (64) Szatnia (2.0.1) — kamizelka GPS i dane z monitoringu jednego zawodnika. Poziom monitoringu klubu, obciążenia (
- `index.ts` (16) Szatnia i trener (łatka 2.0.1) — wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Opis: README.md w
- `kapitan.ts` (68) Szatnia (2.0.1) — opaska kapitana: głosowanie drużyny (każdy zawodnik głosuje na kandydata wg oceny kapitański
- `kartki.ts` (38) Szatnia (2.0.1) — kartki i pauzy jednego zawodnika wg przepisów PZPN 2026/27. Liczb NIE liczymy od nowa: ewide
- `kryzys.ts` (55) P66 (2.1.20): spadek formy i kryzys mentalny po nieudanym meczu (krytyka w mediach i u kibiców) — pętla zdarze
- `nastroj.ts` (110) Szatnia (2.0.1) — nastrój zawodnika: morale (pole silnika), pewność siebie i odczuwana presja. Pewność i presj
- `prosby.ts` (289) Szatnia (2.0.1) — rozmowa zawodnika z trenerem z inicjatywy zawodnika: prośba o minuty, zmianę pozycji (przekw
- `relacjaTrenera.ts` (62) P110 (2.1.18): relacja z trenerem zmienia rolę i minuty — wspólne dla kariery zawodnika (trener AI klubu) i ka
- `relacje.ts` (129) Szatnia (2.0.1) — relacje między zawodnikami drużyny. Relacja pary (−100…100) = baza deterministyczna (charakt
- `sfg.ts` (33) Szatnia (2.0.1) — rola zawodnika przy stałych fragmentach (karne, wolne, rożne): kto dziś wykonuje (s.wykonawc
- `stan.ts` (30) Szatnia (2.0.1) — stan i pomocnicze: leniwy StanGry.szatnia, deterministyczna losowość z ziarna (bez Math.rand
- `typy.ts` (85) Szatnia i trener (łatka 2.0.1) — typy wspólnego modułu. Działa tak samo w karierze menedżera i karierze zawodn
- `ustalenia.ts` (65) Szatnia (2.0.1) — punkty zaczepienia w silniku sezonu (engine/sezon.ts), wspólne dla obu trybów:
- `widok.ts` (35) Szatnia (2.0.1) — jeden selektor dla ekranów obu trybów (profil zawodnika u menedżera, zakładka „Szatnia” w ka

## src/engine/tabelaLosowanie
- `index.ts` (32) P93 — ostatnie kryterium kolejności w tabeli ligowej: LOSOWANIE przeprowadzone przez organ prowadzący rozgrywk

## src/engine/taktykaZespolu
- `auto.ts` (61) Taktyka zespołu (sesja 6) — #76: asystent AUTO ustawia drużynę od A do Z także w części sesji 6: nowe instrukc
- `formacje.ts` (63) Taktyka zespołu (sesja 6) — P30: cztery formacje z prawdziwymi slotami i rolami: 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-
- `hakiMeczu.ts` (144) Taktyka zespołu (sesja 6) — JEDYNE punkty styku z silnikami meczu. mecz.ts (symulacja: kariera menedżera i zaw
- `index.ts` (13) Taktyka zespołu (sesja 6) — API modułu (README.md obok). Silniki meczu wołają wyłącznie hakiMeczu.ts.
- `instrukcje.ts` (136) Taktyka zespołu (sesja 6) — P31: nowe instrukcje indywidualne z realnym efektem w silniku (oba silniki: symula
- `kapitan.ts` (40) Taktyka zespołu (sesja 6) — P42: kapitan i lider na boisku. Odporność drużyny r ∈ [−1, 1] (opaska z engine/kap
- `kontrTaktyka.ts` (70) Taktyka zespołu (sesja 6) — P37: kontrtaktyka. Gdy jedna drużyna zmieni USTAWIENIE (gracz, trener AI klubu zaw
- `mecz3d.ts` (337) Taktyka zespołu (sesja 6) — API dla meczu 3D (sesja 4): deterministyczne zapytanie „na tick”, z którego rdzeń
- `odprawa.ts` (84) Taktyka zespołu (sesja 6) — P39: odprawa przedmeczowa z danymi o rywalu: mocne i słabe strony (analiza tymi sa
- `plan.ts` (52) Taktyka zespołu (sesja 6) — jeden plan drużyny na mecz (instrukcje P31, krycie indywidualne, SFG P32, zgranie
- `planWynikuAI.ts` (130) P33 (audyt listy 150): plan trenera AI na wynik W MECZU — nie tylko nastawienie. Ten sam kształt co plan na wy
- `sfg.ts` (127) Taktyka zespołu (sesja 6) — P32: plan stałych fragmentów (edytor SFG). Rożne (strefa / indywidualne / mieszane
- `typy.ts` (73) Taktyka zespołu (sesja 6) — typy wspólne. Stan w zapisie jest opcjonalny (stare zapisy działają bez migracji).
- `znajomosc.ts` (49) Taktyka zespołu (sesja 6) — P38: zgranie taktyczne. Formacja: istniejące `znajomoscFormacji` (mecze + trening

## src/engine/tozsamosc
- `cele.ts` (73) Tożsamość zawodnika — cel kariery: etapy (zadania) z postępem i nagrodami (morale, popularność, premia do ofer
- `cieszynki.ts` (30) Tożsamość zawodnika — cieszynki po golu: wybór z listy (1–4) i ulubiona na ważne gole. Teksty relacji meczu (r
- `index.ts` (10) Tożsamość zawodnika (łatka 2.1.10) — publiczne API. Opis modelu: README.md w tym katalogu.
- `katalog.ts` (90) Tożsamość zawodnika — katalogi (opisy własne gry, bez danych udających prawdziwe). Wpływy liczbowe: rdzen.ts /
- `pochodzenie.ts` (63) Tożsamość zawodnika — pochodzenie: miasto i województwo z danych świata gry (miasta klubów), klub młodzieżowy
- `przedmecz.ts` (49) Tożsamość zawodnika (łatka 2.1.11) — rytuał przedmeczowy i styl gry w tekstach: relacja przed meczem na żywo (
- `rdzen.ts` (153) Tożsamość zawodnika — rdzeń: odczyt z zapisu albo z DNA (deterministycznie, tani hasz — wołane także w silniku
- `start.ts` (82) Tożsamość zawodnika — zapis z kreatora (kariera zawodnika i „Stwórz zawodnika” menedżera) i wpływ ścieżki star
- `typy.ts` (48) Tożsamość zawodnika (łatka 2.1.10) — osobowość i pochodzenie. Wspólne dla kariery zawodnika, zawodnika tworzon

## src/engine/trudnosc
- `dzien.ts` (175) Dzień poziomu trudności (#1159) — hak: engine/dzien.ts obok kibiceDzien.
- `haki.ts` (81) Haki poziomu trudności — małe, czyste funkcje wołane z istniejących modułów (jedna linia w miejscu użycia).
- `poziomy.ts` (180) Poziomy trudności kariery (#1159) — definicje i parametry. Moduł BEZ importów silnika (tylko typy) — można go
- `smaczki.ts` (136) Generator smaczków poziomu trudności (#1159): presja mediów po porażkach, pamięć kibiców (rewanż za klęskę, de
- `stan.ts` (117) Stan poziomu trudności kariery: wybór przy nowej grze, obniżanie w trakcie (tylko w dół, z adnotacją w histori
- `taktykaRywala.ts` (36) Jakość taktyczna trenerów AI wg poziomu trudności (#1159): trener rywala przygotowuje się pod Twoje ustawienie

## src/engine/trybunyKibicow
- `doBojuPolsko.ts` (85) Paczka P2 (zasada 40) — oprawa „Do boju Polsko” wygląda jak prawdziwa: wierne odwzorowanie MOTYWU i UKŁADU bia
- `index.ts` (14) Łatka 1.10 — Kibice, część 2 (trybuny): oprawy niepowtarzalne w całej grze, wędrująca oprawa „Do boju Polsko”
- `ludzie.ts` (16) Łatka 1.10 — ludzie trybun: gniazdowy, ultras, steward, kierownik ochrony, policjant i rzecznik policji to IST
- `sluzby.ts` (36) Łatka 1.10 — ochrona meczu: służba porządkowa i informacyjna wg ustawy o bezpieczeństwie imprez masowych (licz
- `stan.ts` (88) Łatka 1.10 — stan trybun w zapisie (s.trybunyKibicow): hasze projektów opraw (strażnik unikalności), rejestr z
- `straznik.ts` (46) Łatka 1.10 — strażnik unikalności opraw W CAŁEJ GRZE: hasz projektu (to, co widać na trybunie: rodzaj, warstwy
- `typy.ts` (118) Łatka 1.10 — kibice, część 2 (trybuny): typy bez importów silnika. Oprawy niepowtarzalne w całej grze (hasz pr
- `uefa.ts` (91) Łatka 1.10 — puchary europejskie: kary UEFA dla polskich klubów za zachowanie kibiców (pirotechnika, rzucanie
- `wedrujaca.ts` (132) Łatka 1.10 — wędrująca oprawa „Do boju Polsko”. Paczka P2 (decyzja gracza, zasada 40): płótno wygląda jak praw
- `wzoryKadry.ts` (60) Oprawy kibiców reprezentacji Polski bez powtórek (2.2.0): układy bieli i czerwieni, pozy orła, pieśni i kolejn
- `zgody.ts` (73) Łatka 1.10 — mecze zgodowe i z kosą: wsparcie zgody w meczu wyjazdowym (przyjaciele gości przyjeżdżają do sekt

## src/engine/uczciwoscRozgrywek
- `przepisy.ts` (59) Uczciwość rozgrywek: przepisy (audyt r9, pkt 23). Liczby i podstawy w JEDNYM miejscu; w grze bez numerów artyk
- `stan.ts` (22) Stan „uczciwości rozgrywek” w zapisie (lekki): rejestr zgłoszeń/spraw klubu gracza (raport integralności) i zn
- `szablony.ts` (268) Uczciwość rozgrywek (audyt r9, pkt 23) — szablony reżysera wydarzeń (generatorWydarzen): łańcuchy z decyzjami

## src/engine/urodziny
- `data.ts` (69) Daty urodzenia zawodników — rdzeń bez importów silnika (bez cykli): dzień i miesiąc z trwałego id (albo z praw
- `index.ts` (103) Urodziny i wiek z daty gry (audyt r9, pkt 16).

## src/engine/zarzad
- `prezes.ts` (19) Charakter prezesa (DNA, generatorZyciaKlubu.charakterZycia) w decyzjach zarządu — nadrzędne gracza 23.12: char

## src/engine/zaufanieKibicow
- `index.ts` (77) Zaufanie kibiców i sondaże — publiczne API (README: scripts/kibice-zaufanie/README.md).
- `model.ts` (432) Model zaufania kibiców klubu gracza — zrównoważony, z punktem równowagi i wyjaśnieniami.
- `segmenty.ts` (55) Grupy kibiców klubu (segmenty) — kto chodzi na mecze i kto głosuje w sondażach. Udziały zależą od szczebla, mo
- `sondaze.ts` (371) Sondaże wśród kibiców przed decyzjami klubu: ceny biletów i karnetów, nazwa stadionu (naming rights), herb, ba
- `szablon.ts` (102) Szablon reżysera wydarzeń (generatorWydarzen): sondaż wśród kibiców jako łańcuch z decyzjami.
- `typy.ts` (87) Typy modelu zaufania kibiców (engine/zaufanieKibicow). Stan jest opcjonalny w zapisie (s.kibiceZaufanie) i two

## src/ui
- `Akademia.tsx` (257)
- `AlbumKart.tsx` (79) Album kart kolekcjonerskich: karty całej kadry (wg rangi) + karty specjalne zdobyte w karierze.
- `AutorzyZdjec.tsx` (23) Licencje i autorzy materiałów gry. Zasada użytkownika: ZERO prawdziwych zdjęć osób w grze — twarze prawdziwych
- `Bezpieczenstwo.tsx` (78) Bezpieczeństwo meczów u siebie: firma ochroniarska (płaci klub), obsada względem minimum ustawowego,
- `BiografiaZawodnika.tsx` (35) Sekcja „Biografia” w profilu zawodnika (engine/generatorKarier) — zwinięta: zajawka + 2 pierwsze części; rozwi
- `Boisko.tsx` (35) Boisko jako grafika (render z Blendera, lekka perspektywa) + przeliczanie pozycji na boisku na punkt obrazu (h
- `BoiskoEdytor.tsx` (359) „Ustaw skład na boisku” — ekran jak w FIFA/FM: boisko z Blendera, karty zawodników (twarz, nazwisko, numer, OV
- `BoiskoXI.tsx` (42) Jedenastka kolejki — ta sama grafika boiska (render z Blendera) i te same karty zawodników co ekran „Ustaw skł
- `BudowaInfo.tsx` (70) Budowa ciała w interfejsie: wzrost, waga, BMI i typ sylwetki z ikonami Studia graficznego (Ikona: wzrost/waga/
- `Budowy.tsx` (74) komunikaty w stylu gry (ui/okna) — bez systemowych okienek
- `BudzetZarzadu.tsx` (29) Panel budżetu sezonu uzgodnionego z zarządem: wybór wariantu, limit płac vs obecne płace, rozliczenia kwartaln
- `CeremoniaMistrza.tsx` (63) Ceremonia dekoracji po ostatniej kolejce (generatorAwansowSpadkow): karta w tabeli ligi, gdy sezon ligi jest r
- `CeremoniaPucharu3D.tsx` (215) Ceremonia wręczenia trofeum po finale STS Pucharu Polski (PGE Narodowy) i po Superpucharze — scena 3D.
- `DecyzjeRezysera.tsx` (53) Karta „Do decyzji” na pulpicie: sprawy od reżysera wydarzeń (szatnia, zarząd, finanse, sponsorzy, kibice…)
- `DlaczegoPrzepisu.tsx` (28) P18: rozwijane „Dlaczego?” przy komunikacie przepisowym (blokada / ostrzeżenie). Teksty — jeden słownik
- `DniKlubu.tsx` (27) Panel „Dni klubu”: festyn, dzień otwarty, turniej dla dzieci (raz na rundę).
- `Dziennik.tsx` (187) Dziennik kariery trenera — oś czasu kluczowych momentów (dane: src/engine/dziennik.ts).
- `EdytorKlubu.tsx` (110)
- `EdytorZawodnika.tsx` (364) Kreator / edytor zawodnika (profesjonalny): zakładki Dane · Wygląd · Pozycja · Atrybuty · Cechy · Kontrakt.
- `EkranLadowania.tsx` (59) Ekran ładowania z logo gry (Inkscape) — przy starcie aplikacji i wczytywaniu kariery.
- `Encyklopedia.tsx` (140) kluby, legendy, stadiony, PZPN, ciekawostki. Zakładki + wyszukiwarka + zwijane sekcje. Źródła zostają w danych
- `EuropejskiePuchary.tsx` (321) Ekran „Europejskie puchary” (generatorPucharowEuropejskich): nasza droga, eliminacje, faza ligowa 36 drużyn, d
- `Extranet.tsx` (99) Extranet PZPN: karty zawodników (potwierdzenie, badania lekarskie, ITC), zgłoszenie drużyny do rozgrywek
- `FinalUefaPoSezonie.tsx` (46) Mecze UEFA klubu gracza po zakończeniu sezonu ligowego (finały LM / LE / LK na przełomie maja i czerwca): kart
- `Finanse.tsx` (103)
- `FinanseRealia.tsx` (76) Łatka 2.1.19 — realia finansów klubu w ekranie Finanse: podział praw medialnych, strefy cenowe biletów, pory m
- `FlagaSvg.tsx` (63) Flaga kibiców w 2D (react-native-svg) — ten sam generator pól co 3D (flagaRysunek.ts): układ, kolory, napis, s
- `GieldaPlotek.tsx` (55) wyjazdy za granicę i zasady zmiany klubu amatora. Zamiast zasypywać skrzynkę wiadomości.
- `GraWieloosobowa.tsx` (111) Gra wieloosobowa na jednym urządzeniu (hot-seat) — ekran w „Więcej": zaproszenie menedżerów, kolejka, odejście
- `Grafika.tsx` (29) Tło w pasy skoszonej murawy (jak boisko) — subtelne, kładzione pod treść nagłówka.
- `Gwiazdki.tsx` (41) Gwiazdki raportu skauta (#1158): 0,5–5 co pół gwiazdki, ikony z Ikona (bez emoji). Opcjonalne widełki niepewno
- `Herb.tsx` (102)
- `HerbEuro.tsx` (33) Herb europejskiego rywala: oryginalny herb klubu, gdy gra go ma (ui/herbZNazwy.ts → data/herbyObce.ts, typ „pl
- `HerbGen.tsx` (124) Oryginalny, proceduralny herb klubu — WŁASNY emblemat w prawdziwych barwach klubu
- `HerbKlubuNazwa.tsx` (41) Herb klubu PO NAZWIE — jedyny komponent do herbu przy klubie z transferu, historii kariery, wiadomości, rynku,
- `HistoriaKariery.tsx` (203) Profil zawodnika: „Historia kariery” (etapy klubowe z wypożyczeniami i rezerwami, rozwijane sezony, sumy bez
- `HistoriaTransferow.tsx` (95) Historia transferów klubu (każdy klub: Ekstraklasa → klasa B): przyszli / odeszli w wybranym sezonie,
- `Ikona.tsx` (200) Spójny zestaw ikon interfejsu (studio graficzne, 2026-12): rysowane wektorowo ikony liniowe 24×24 (jedna grubo
- `KafelkiPulpitu.tsx` (85) Pulpit jak w aplikacji klubowej (#56): kafelki — forma drużyny (ostatnie 5 wyników kolorami), tabela „wokół Ci
- `KalendarzMiesiac.tsx` (121) zakończenia budów, odpowiedzi w negocjacjach. Przewijanie miesięcy.
- `KapitanowieWybor.tsx` (62) Hierarchia kapitanów klubu gracza (kapitan, wicekapitan, 3. kapitan) — wybór w ekranie składu (engine/kapitano
- `KarieraTrenera.tsx` (239)
- `KartaDnia.tsx` (138) (`zawodnik`) ta sama karta: plan drużyny tylko do wglądu (ustala trener), a pod nim zajęcia dodatkowe zawodnik
- `KartaKolekcjonerska.tsx` (106) Karta kolekcjonerska zawodnika (styl „Ultimate Team”): ranga wg overall (brąz/srebro/złoto) lub karta specjaln
- `KlubEuroWiersz.tsx` (34) Klub w tabelach europejskich pucharów (faza ligowa, pary eliminacji i drabinki, losowania): ORYGINALNY herb (H
- `Konferencja.tsx` (112)
- `KontraktTrenera.tsx` (87)
- `KreatorKlubu.tsx` (232) Kreator własnego klubu (2.0.0) — LUSTRO kreatora zawodnika (ui/zawodnik/KreatorZawodnika.tsx), krok po kroku:
- `KronikaKlubu.tsx` (131) „Historia i kronika” w podglądzie klubu (WidokKlubu): fakty, kalendarium, sezony, legendy i rekordziści, rywal
- `ListaWiadomosci.tsx` (53) Lista wiadomości skrzynki (jak w FM: ikona tematu, treść, najnowsza wyróżniona, ważne przypięte). Wspólna dla
- `LogoLigi.tsx` (128) Oryginalne logo rozgrywek szczebla centralnego (PKO BP Ekstraklasa, Betclic 1./2./3. Liga) — z Transfermarktu
- `LogoMarki.tsx` (48) Wygenerowane logo marki (oryginalne, deterministyczne z nazwy) — bez znaków towarowych.
- `MapaWojewodztwa.tsx` (616) Mapa województwa i mapa Polski — prawdziwe granice (PRG/GUGiK), podokręgi ZPN (z powiatów), relief (SRTM/EU-DE
- `MeczNaZywo.tsx` (879)
- `MenuGlowne.tsx` (170) dane lig wszystkich województw (ok. 0,9 MB źródeł do skompilowania przed menu). Zgodność z SCIEZKI: parytet-tr
- `Muzeum.tsx` (259) Muzeum klubu: gablota trofeów, zastrzeżone numery, legendy (mecze / gole w barwach klubu), historia sezonów,
- `NegocjacjePanel.tsx` (115)
- `NowaGra.tsx` (445)
- `NowyMecz3D.tsx` (74) Nowy mecz 3D do grania (public3d/mecz3d-nowy) wpięty w obie kariery: MeczNaZywo → ta ramka → wynik wraca do Me
- `Odtwarzacz.tsx` (98) Odtwarzacz soundtracku (jak w grach sportowych): „Teraz gra”, poprzedni/następny, pauza, losowo, głośność, cał
- `OfertyPracy.tsx` (72) Karta ofert pracy dla trenera: szczegóły (liga, miejsce w tabeli, pensja, długość umowy, kiedy, odstępne, term
- `Osiagniecia.tsx` (44) Osiągnięcia trenera i poziom trudności (Centrum klubu). 2.1.11: ten sam komponent w karierze zawodnika (`baza`
- `PanelBarazy.tsx` (40) Baraże drużyny gracza (po ostatniej kolejce): tabela par, mecz na żywo albo symulacja. Wspólny panel kariery m
- `PanelDnia.tsx` (160)
- `PanelOkresu.tsx` (153)
- `PodgladKlubuEuro.tsx` (260) Podgląd prawdziwego klubu europejskiego (rywal w LM/LE/LK) — jak widok polskiego klubu: skład (realni zawodnic
- `PodgladPilki.tsx` (21) Łatka 1.11.2: okienko podglądu oficjalnej piłki meczu (ekran startu meczu) — ta sama tekstura co w scenie 3D
- `PodgladSkladu.tsx` (47) Podgląd składu (2.1.13) — kariera zawodnika: XI najbliższego / ostatniego meczu na boisku, Twój zawodnik wyróż
- `PodsumowanieSezonu.tsx` (72) Podsumowanie sezonu w stylu magazynu telewizyjnego: plansze z belką „na żywo”, paskiem postępu i głosem prowad
- `PorownanieZawodnikow.tsx` (77) P115 (2.1.18): porównanie 2–3 zawodników (engine/porownanieZawodnikow) — jeden komponent w skautingu, transfer
- `Prezentacja.tsx` (82) Prezentacja nowego zawodnika: koszulka z numerem i nazwiskiem, pierwsze słowa (cudzoziemiec — w swoim języku z
- `ProfilTrenera.tsx` (102) Edycja profilu trenera gracza + licencja trenerska (ważność, uprawnienia na szczeblach, doszkalanie) wg realió
- `ProfilZawodnika.tsx` (621)
- `ProjektTrybuny.tsx` (144) Okno projektu trybuny: lokalizacja, konstrukcja, zadaszenie, krzesełka, kolory, wzór/napis, sektor + podgląd i
- `PrzedMeczem.tsx` (201) Przed meczem (dla chętnych — każdy etap można zasymulować):
- `PrzegladLig.tsx` (218)
- `PrzejscieDnia.tsx` (92) Przejście do kolejnego dnia jak w Football Managerze, ale w 3D: kartka kalendarza z poprzednim dniem odwraca s
- `Przewijanie.tsx` (116) Przewijanie kalendarza o wiele dni naraz (obok „Dalej” dzień po dniu): szybkie skoki, wybór dnia,
- `PrzyciskSuperpucharu.tsx` (49) STS Superpuchar Polski z udziałem klubu gracza: karta meczu w dniu Superpucharu (okres przygotowawczy albo pie
- `PrzyciskSuperpucharuUefa.tsx` (48) Paczka P3 (pkt 47) — Superpuchar UEFA z udziałem klubu gracza (zwycięzca LM albo LE): karta meczu w dniu meczu
- `PrzyciskUefa.tsx` (39) Mecz europejski klubu gracza w dniu kalendarza (LM / LE / LK): karta z rywalem i przycisk „na żywo” (MeczNaZyw
- `PrzyciskWstecz.tsx` (17)
- `PucharEkran.tsx` (382)
- `PucharyKraju.tsx` (333) Puchary kraju (generatorPucharow): drabinki wszystkich rozgrywek pucharowych sezonu — podokręgi → 16 × PP ZPN
- `Pulpit.tsx` (493)
- `RachunekSezonu.tsx` (142) Rachunek zysków i strat sezonu (audyt 9.12, pkt 31) — z księgi operacji finansowych (engine/ksiegaFinansow):
- `RaportIntegralnosci.tsx` (26) Raport integralności klubu (audyt r9, pkt 23): zgłoszone podejścia do zawodników, sprawy zakładów, szkolenia
- `Reprezentacja.tsx` (61)
- `Rozmowa.tsx` (212) Rozmowa — okno dialogowe generatora rozmów (engine/generatorRozmow): zawodnicy, sztab, prezes, agenci.
- `Samouczek.tsx` (69) Samouczek na start kariery — krótki przewodnik po najważniejszych funkcjach (można pominąć i włączyć ponownie
- `Scouting.tsx` (83)
- `SekcjeOkresu.tsx` (180) Sekcje panelu okresu przygotowawczego (generator: engine/generatorOkresuPrzygotowawczego): terminy, plan obcią
- `SerwisKraj.tsx` (23) Panel „Wiadomości z kraju”: serwis ze świata gry (Ekstraklasa, I liga, zmiany trenerów, transfery, kadra).
- `SiecSkautow.tsx` (63) Sieć skautów klubu (poza głównym skautem sztabu): zatrudnieni skauci z atrybutami, regionem, specjalizacją, pe
- `SkautPanel.tsx` (308) Panel sieci skautów: misje z filtrem (cel, region, dokładna pozycja BR→DN, wiek, OVR, potencjał, szczebel, kon
- `Sklad.tsx` (307)
- `Sklep.tsx` (253) Sklep klubowy: projekt szalika i koszulki, ceny, prognoza i statystyki sprzedaży.
- `SkrotArchiwum.tsx` (115) „Przed karierą”: skrót PRAWDZIWEGO archiwum sezonów klubu (src/data/archiwum, źródło 90minut.pl) — tabele końc
- `Spolecznosc.tsx` (122) „Kibice w sieci” — wymyślona platforma społecznościowa: kanał klubu (wyniki, noty kibiców, memy, przecieki z s
- `Sponsorzy.tsx` (9) Ekran Sponsorzy — pełny moduł w src/ui/sponsorzy/EkranSponsorow.tsx (oferty, negocjacje, umowy, sprawy, obsług
- `SprawyZwiazkowe.tsx` (105) Ekran „Sprawy związkowe” (lista urealnień 2: 8, 15, 22, 38, 42, 127, 161) — decyzje gracza, przepis o młodzież
- `SprzetZawodnika.tsx` (77) Karta zawodnika — sekcja „Sprzęt” (#1156): buty z generatora korków (marka wymyślona, model, krój, kolorystyka
- `StrojSvg.tsx` (356) Grafika kompletu meczowego (SVG, projekt wektorowy jak w Inkscape): koszulka z rękawami, kołnierzem, mankietam
- `Stroje.tsx` (195)
- `StrukturaBudzetu.tsx` (29)
- `Sztab.tsx` (278)
- `SzybkiMecz.tsx` (135) Tryb „Szybki mecz”: dowolne dwie drużyny (Ekstraklasa → klasa C, 10 województw), mecz na żywo w 3D z całą otoc
- `SzybkiMeczReprezentacji.tsx` (64) Szybki mecz reprezentacji: dowolne dwie kadry świata (ranking FIFA świata gry), mecz towarzyski albo pucharowy
- `Tabela.tsx` (265)
- `TabelaArchiwum.tsx` (43) Prawdziwa tabela końcowa z archiwum sezonów (src/data/archiwum, źródło: 90minut.pl) — tylko odczyt.
- `TabelaFairPlay.tsx` (52) Zakładka „Fair play” w tabeli ligi (audyt r9, pkt 20): punkty karne za kartki wszystkich drużyn ligi (engine/f
- `TabelaJuniorow.tsx` (51) Łatka 2.1.10: tabela ligi juniorów (kariera zawodnika — junior w U-17/U-19). Otwiera się na rozgrywkach zawodn
- `TaktykaPanel.tsx` (259) Zakładka „Taktyka” w Składzie — czytelne sekcje jak w FM, ale zrozumiale: ustawienie (formacje standardowe i w
- `TarczaJuniorow.tsx` (28) Łatka 2.1.10: własna tarcza lig juniorów (U-17 / U-19) — zamiast ogólnej plakietki „•”. Bez cudzych logotypów:
- `TekstJednaLinia.tsx` (24) Tekst zawsze w JEDNEJ linii: czcionka zmniejsza się do szerokości miejsca (nazwy lig ze sponsorem, np. „Gdańsk
- `Terminarz.tsx` (63)
- `TloStadion.tsx` (113) Oryginalna, wektorowa scena tytułowa: nocny stadion, jupitery, boisko w perspektywie,
- `Transfery.tsx` (615)
- `Trening.tsx` (174)
- `TreningNaZywo.tsx` (149) Trening na żywo (dla chętnych): ok. 2 godziny zajęć w 2–3 minuty. Boisko 3D, cały sztab, program ćwiczeń,
- `Trofea.tsx` (144) Trofea i nagrody w UI: lista trofeów (gablota kariery / historia klubu), nagrody zawodnika (profil), Galeria S
- `TrybunyKibicow.tsx` (56) Łatka 1.10 — widok trybun klubu (oba tryby: kariera menedżera i kariera zawodnika — ten sam komponent, ten sam
- `TuraHotseat.tsx` (76) Gra wieloosobowa (hot-seat): panel tury na pulpicie i zasłona „przekaż urządzenie".
- `Twarz.tsx` (374) Generowany awatar — realistyczny portret wektorowy (światłocień, rysy zależne od wieku, fryzury, zarost).
- `TworzeSwiat.tsx` (31) Ekran „Tworzę świat…” (paczka P17): płynny pasek postępu budowy świata / startu kariery w stylu gry (ds). Siln
- `WczytajGre.tsx` (107)
- `WidokKlubu.tsx` (418)
- `WidokStadionu.tsx` (336) Rysunek stadionu z lotu ptaka. Wszystko liczone z danych klubu:
- `Wiecej.tsx` (246)
- `WierszTabeli.tsx` (50) Jeden wspólny wiersz tabeli ligowej — ten sam wygląd na pulpicie („Tabela wokół Ciebie”) i w zakładce Tabela:
- `WyborRegionu.tsx` (36) Dwustopniowy wybór regionu (województwo → podokręg) zamiast ~110 chipów naraz — Szybki mecz i Wyzwania.
- `WydzialDyscypliny.tsx` (61) Panel „Wydział Dyscypliny” (generatorDyscypliny): komunikaty organów (numer, data, skład, uchwały, pouczenie),
- `WydzialGier.tsx` (51) Panel „Wydział Gier i Kolegium Sędziów”: protesty po meczach, oceny sędziów ze skargą, zaległości płacowe i Iz
- `WykresyZawodnika.tsx` (132) Wykresy zawodnika (react-native-svg): pierścień OVR z pierścieniem potencjału oraz radar („pajęczyna”) grup um
- `Wyszukiwarka.tsx` (55) P116 (2.1.18): globalne wyszukiwanie (engine/wyszukiwarka) — zawodnik, klub, sędzia, liga, z filtrami. Ten sam
- `Wyzwania.tsx` (91) Ekran trybu „Wyzwania”: wybór regionu i scenariusza → kariera startuje od razu w wyznaczonym klubie z celem.
- `ZapiszGre.tsx` (87) komunikaty w stylu gry (ui/okna) — bez systemowych okienek
- `ZaproszeniaSparingu.tsx` (65) Sparing w trakcie sezonu: ocena terminu, wolne terminy, rozesłanie zaproszenia do wielu klubów (także zagranic
- `ZasadyLigi.tsx` (113) Zasady ligi 2026/27 pod tabelą: awans, spadek (także spadki zależne), ścieżka baraży, kolejność przy równej li
- `ZdjecieDruzyny.tsx` (327) Zdjęcie drużyny na początku sezonu: cała kadra w trzech rzędach (dwa stoją, pierwszy siedzi), trener
- `ZnakWodny.tsx` (16) Herb klubu jako znak wodny w karcie (jak w FIFA/FM): duży, obrócony, ~8% krycia, przycięty krawędzią karty.
- `ZycieKlubu.tsx` (314) Ekran „Życie klubu” (Więcej → Klub): ludzie klubu z portretami z DNA, ich relacje, sprawy dnia, kalendarz klub
- `ZywySwiat.tsx` (103)
- `barwy.ts` (38) Barwy klubu (z nazwy) i emblematy lig — spójne w całej grze (herb, stroje).
- `danePulpitu.ts` (78) Dane kafelków pulpitu (2.1.13, „jeden organizm”): forma drużyny, najbliższy mecz, liga, tabela „wokół Ciebie”
- `dzienEtapami.ts` (69) 2.1.25: „Dalej” bez długiej blokady wątku — dzień gry liczony etapami (engine/dzien.ts: dalejDzienEtapami, gen
- `dziennikPozycje.ts` (18) P10: oś czasu dziennika kariery jako płaska lista (nagłówek sezonu + momenty) — źródło dla wirtualnej listy dz
- `flagaRysunek.ts` (151) Rysowanie flag kibiców generatorem (oryginalny rysunek, żadnych zdjęć): układ pól, kolory, napis, symbol.
- `format.ts` (34) Jednolite formatowanie liczb w UI (polski zapis): spacja jako separator tysięcy (także dla 4 cyfr: „1 300”),
- `herbGenProjekt.ts` (74) Projekt emblematu gry (herb zastępczy klubu bez oryginału) — decyzje BEZ rysowania: kształt (tarcza/koło), wzó
- `herbGenSvg.ts` (45) 2.2.0: herb klubu BEZ pliku (kreator klubu, kluby bez herbu w danych) jako obraz SVG (data URI) — ten sam proj
- `herbKlucz.ts` (60) JEDYNA logika wyboru klucza herbu dla klubu świata gry: Herb.tsx (listy, kreatory, tabele), sceny 3D, motyw, m
- `herbPonawianie.ts` (25) Odporne ładowanie herbów (poprawka po przeglądzie zrzutów): przy błędzie pobrania obrazu herb NIE zamienia się
- `herbZNazwy.ts` (396) JEDYNA droga od NAZWY klubu (transfer, historia kariery, wiadomość, rynek, wypożyczenie, kadra rywala) do jego
- `hymnPrzedmeczu.ts` (18) Motyw przedmeczowy przy wyjściu drużyn (pucharowe rozgrywki europejskie) — wspólne wywołanie dla ekranu „Rozpo
- `hymnUefa.ts` (112) Motyw przedmeczowy pucharów europejskich — WŁASNA, oryginalna kompozycja gry (nie prawdziwy hymn UEFA ani jego
- `kalendarzZdarzenia.ts` (101) Wpisy kalendarza miesiąca (mecze, pauzy, okna transferowe, baraże, święta, życie klubu, kolejne sezony, kadry,
- `karnacjaPortretu.ts` (58) Karnacja awatara 2D (twarz wektorowa, ręce na zdjęciu drużyny) = karnacja portretu 3D tej osoby (DNA + kraj +
- `kolnierzeSwiata.ts` (85) Unikalne kołnierze w KAŻDYM świecie gry (#1155 uzupełnienie, łatka 1.4.2). Rejestr rozwiązań kolizji (generato
- `komponenty.tsx` (227) Wspólne klocki interfejsu w stylu menu gier piłkarskich (EA FC / Football Manager):
- `kontrastLogo.ts` (113) Kontrast emblematu ligi z tłem interfejsu — dobór plakietki (tło + obrys + ewentualna poświata) dla LogoLigi `
- `kontrastTekstu.ts` (8) 2.1.22 (sesja 2, przegląd ekranów G2-A): wybór czytelnego koloru napisu na tle barw klubu — kontrast WCAG 2.x
- `logaLigGen.ts` (87) WYGENEROWANE przez scripts/herby-logotypy/logotypy.py — oficjalne emblematy lig (źródła: scripts/herby-logotyp
- `logoKlucz.ts` (53) Dobór oryginalnego logo rozgrywek po nazwie ligi/pucharu (bez zależności od React Native — testowalne).
- `logoOprawy.ts` (16) Łatka 1.11.2: adres obrazka oficjalnego logo rozgrywek dla oprawy stadionu 3D (łuk, koło, tablice, LED, postum
- `logoSponsora.ts` (160) Studio graficzne — logo sponsora generowane z „DNA” nazwy (oryginalne, deterministyczne, bez znaków towarowych
- `mapaKlubow.ts` (149) Dane do mapy klubów: rzut współrzędnych (stożkowe Lamberta, km), lista klubów województwa / Polski z położenie
- `motyw.ts` (156) Motyw w barwach klubu (#57, rozbudowa 2026-12): w KARIERZE (po wybraniu/wczytaniu klubu) akcenty, nagłówki sek
- `muzyka.ts` (417) Soundtrack „Dziewiątki” — własne, oryginalne utwory generowane na żywo przez Web Audio (bez plików, zero MB):
- `muzykaLista.ts` (56) PLIK GENEROWANY (scripts/generatory/muzyka/lista_ts.py z lista.json kompozytora) — nie edytować ręcznie.
- `naszywkiKonfederacji.ts` (146) Naszywki rozgrywek KONFEDERACJI SPOZA UEFA (#1162 D): CONMEBOL, CONCACAF, CAF, AFC, OFC — prawdziwe znaki z of
- `naszywkiObraz.ts` (248) Obrazy naszywek i projekt stroju meczowego (2D/3D) z generatorów: generatorNaszywek (naszywki rozgrywek), gene
- `naszywkiReprezentacjiOficjalne.ts` (26) Prawdziwe pliki logo rozgrywek reprezentacji (#1162 C) → rejestr silnika (engine/naszywkiReprezentacji/oficjal
- `naszywkiWektorowe.ts` (94) Naszywki maksymalnie ostre (wektor): naszywki Betclic 1./2./3. Ligi jako CAŁY znak z jego polem (czerwone pole
- `naszywkiZagraniczne.ts` (24) Obrazy naszywek LIG ZAGRANICZNYCH klubów UEFA (#84, łatka 1.7): prawdziwe znaki z oficjalnych stron lig (asset
- `nazwaGry.ts` (7) Nazwa gry (decyzja gracza 15.12, łatka 2.0.0): „Dziewiątka: Piłkarski Świat” — dwa tryby (kariera menedżera i
- `odznakaRekawa.ts` (452) Generator odznak tekstowych na rękaw/pierś (SVG, własne oryginalne wzory — bez chronionych logotypów rozgrywek
- `odznakiOficjalne.ts` (161) Odznaki rozgrywek na rękaw i śliniak WIERNE oryginałom tam, gdzie kształt da się pewnie odtworzyć (8.12, polec
- `okna.tsx` (71) Okna gry (łatka 2.1.9): komunikaty i potwierdzenia w stylu gry — JEDNO miejsce dla całej gry (kariera menedżer
- `perspektywaKalendarza.ts` (56) Kalendarz 1:1 w obu trybach (JEDEN SILNIK A–Z): kariera menedżera i kariera zawodnika używają tych samych komp
- `pilkaHerby.ts` (15) Znaki na piłce (2.2.0): adres obrazka dla PilkaMeczu.herby — te same pliki co naszywka i oprawa (LogoLigi), a
- `pomiarWydajnosci.ts` (14) Hak pomiaru wydajności dla scripts/wydajnosc/mierz.mjs (Playwright). Działa WYŁĄCZNIE, gdy narzędzie ustawi
- `portretPuli.ts` (44) Wybór portretu z puli (zasoby/portrety.ts) zgodnego z DNA osoby — czysty TypeScript (testowalny w node: script
- `silnikGry.ts` (18) Silnik gry dla App.tsx i menu — ładowany WYŁĄCZNIE leniwie: zaladujSilnik() w ui/zapisMenu.ts (import()).
- `sondaWebgl.ts` (32) Jedna, wspólna próba WebGL na całą grę (2.1.6).
- `sponsorzyStroju.ts` (32) Rozmieszczenie sponsorów na stroju meczowym — fasada UI nad generatorem reklam na strojach
- `strojOsoby.ts` (150) Strój osoby na portrecie (2D i 3D: twarz z koszulką na szyi, karta, podglądy) liczony W CHWILI RENDERU z bieżą
- `strojeDane.ts` (366) Komplety strojów klubów (3 dla zawodników z pola + 3 bramkarskie) i dobór na mecz bez kolizji kolorów —
- `styl.ts` (93) Profesjonalny motyw „nocna murawa” — głęboka zieleń, subtelne linie, złoto jako akcent.
- `tarczaJuniorowDane.ts` (13) Łatka 2.1.10: dane tarczy lig juniorów (bez React Native — używane też przez testery).
- `ubior3d.ts` (726) Ubiór 3D — tłumaczy opis z generatora ubioru (src/engine/generatorUbioru) na model 3D piłkarza. Jedyne miejsce
- `ubiorOsob.ts` (242) UBIÓR KAŻDEJ OSOBY SPOZA DRUŻYN (łatka 2.1.12) — jedno źródło dla wszystkich postaci, które nie są zawodnikiem
- `ubiorSztabu3d.ts` (240) Ubiór sztabu i wyposażenie ławki w 3D — most między generatorem ubioru (src/engine/generatorUbioru/lawka.ts: u
- `ubranieOsob.ts` (50) UBRANIE 3D Z UBIORU OSOBY (plan 9.6): rodzaj góry i spodni wprost z danych (ui/ubiorOsob.ts — służby, media, g
- `uriZasobu.ts` (11) Adres obrazka z require() / { uri } / { default } (web) — do tekstur 3D (herby, naszywki) i <img>.
- `wersja.tsx` (60) Numer wersji gry widoczny dla gracza („czy łatka się wczytała?”) i toast „Zaktualizowano do wersji X — co nowe
- `wiekOsoby.ts` (39) całą karierę). Z daty urodzenia (Profil trenera), a bez niej: wiek domyślny z DNA w sezonie startu gry (2026/2
- `wyborPliku.ts` (54) Wspólny wybór pliku w przeglądarce (łatka 2.1.9) — JEDEN pomocnik dla skanera twarzy (ui/skaner/detektor),
- `zabrudzenia3d.ts` (88) 2.2.0 UBIÓR (gracz, G4 / LZ1: „strój brudzi się na bieżąco”): zabrudzenie w MIEJSCU KONTAKTU z podłożem i pot
- `zakladkiUklad.ts` (29) Układ paska zakładek (poprawka po przeglądzie zrzutów): gdy pełne nazwy zakładek nie mieszczą się w szerokości
- `zapis.ts` (605)
- `zapisGzip.ts` (90) G2-F (sesja 2): kompresja zapisu gry w IndexedDB — gzip przez CompressionStream (standard WHATWG Compression S
- `zapisKolnierze.ts` (32) Czas wczytania (sesja 2, zgoda sesji głównej): szybka ścieżka kołnierzy przy wczytaniu zapisu. Pełne rozstrzyg
- `zapisMagazyn.ts` (116) Magazyn zapisu kariery (IndexedDB na webie, AsyncStorage natywnie) — wydzielony z ui/zapis.ts w 2.1.23 (sesja
- `zapisMenu.ts` (60) Lekka część zapisu kariery — wszystko, czego potrzebuje menu główne przed pierwszym obrazem (start gry).
- `zapisOdporny.ts` (139) P117 (2.1.18): odporny zapis gry — wspólny dla 4 karier (menedżer / zawodnik, symulowana / grana: ten sam Stan
- `zapisWKawalkach.ts` (98) Autozapis w tle bez zacięć (Android, słaby telefon): JSON.stringify całego stanu gry (5–12 MB) blokował główny
- `zdjecie.ts` (51) Dynamiczny import — działa, gdy użytkownik doda `npx expo install expo-image-picker`.

## src/ui/akademia
- `KartaWychowanka.tsx` (171) Karta wychowanka akademii: nagłówek, ścieżka rozwoju, wiek biologiczny, testy motoryczne (centyle wobec roczni
- `Widoki.tsx` (378) Zakładki rozbudowanego ekranu akademii (Akademia.tsx): przegląd i certyfikacja, roczniki, wychowankowie, nabór

## src/ui/apk
- `orientacja.ts` (23) Most aplikacji Android (APK z Capacitora — scripts/apk/) — sesja 3, obszar APK.

## src/ui/dostepnosc
- `PanelDostepnosci.tsx` (63) P118 (2.1.18): panel „Dostępność” — ten sam w „Więcej” kariery menedżera i kariery zawodnika (ustawienie urząd
- `index.ts` (74) P118 (2.1.18): ustawienia dostępności — rozmiar tekstu, tryb dla daltonistów, czytnik ekranu dla komentarza te
- `kolory.ts` (50) P118 (2.1.18): kolory dla daltonistów — czysta matematyka (bez UI), testowana w parytecie 95.
- `strefy.ts` (30) P118 (2.1.18): kolory stref tabeli (awans, puchary, baraże, spadek) — podstawowe i w trybie dla daltonistów (O

## src/ui/ds
- `arkusz.tsx` (83) P10 (łatka 2.1.7) — JEDEN arkusz ekranu klubu (Finanse, Akademia, Trening, Sztab… — okna wysuwane od dołu). Wc
- `arkuszUklad.ts` (14) P10: progi arkusza ekranu (czyste, bez react-native — testowalne w Node: scripts/paczka-p10/tester.ts).
- `autoJakosc.ts` (77) AUTO-JAKOŚĆ GRAFIKI 3D — wybiera „lekką grafikę” (localStorage dz_lekka, czytane przez leniwe/grafika.ts i sce
- `chowanyPasek.tsx` (130) Chowany dolny pasek zakładek (prośby gracza #952, #960–966; paczka 6 „Interfejs”) — jak w aplikacjach iOS/Andr
- `ekrany.tsx` (192) Klocki ekranów kariery (#69, etap 3) — jeden język dla zakładek Klub, Skład, Tabela, Mecze, Transfery i ekranó
- `ekranyGry.tsx` (225) Klocki pozostałych ekranów gry (#69, etap 4) — menu startowe, kreator nowej kariery, Szybki mecz, Wyzwania, Wc
- `etykietaLiczby.ts` (17) Czysty TS (bez react-native): rozmiar etykiety paska liczb na telefonie — test w scripts/paczka-p7/tester.ts.
- `index.ts` (16) System wizualny „Dziewiątka” — jedno miejsce importu dla ekranów: tokeny, ruch, klimat, komponenty.
- `klimat.ts` (73) Klimat ekranów kariery: pora dnia (zegar urządzenia + wschód/zachód słońca w mieście klubu), dzień meczowy (in
- `komponenty.tsx` (286) Biblioteka komponentów systemu wizualnego (src/ui/ds): nagłówek ekranu, karta, przyciski, odznaki, kafle, tabe
- `kontekstArkusza.ts` (9) P10: kontekst „treść arkusza” (ds/arkusz → ArkuszEkranu). Karty sekcji (komponenty → Sekcja, ds/arkusz → Karta
- `kwota.ts` (11) Skrót kwoty do pasków liczb nagłówków (ds/ekrany NaglowekZakladki, PasekLiczb) — czysta funkcja bez react-nati
- `listaStopniowa.ts` (44) P6: wirtualizacja długich list (kadra, sztab, rynek) bez przebudowy ekranów na FlatList w kolumnach układu:
- `listaWirtualna.tsx` (35) P10: lista wirtualna (FlatList) dla długich list, które same są przewijanym obszarem ekranu/arkusza (dziennik
- `listaWirtualnaParametry.ts` (7) P10: parametry okna listy wirtualnej (czyste — test: scripts/paczka-p10/tester.ts). Okno 7 = ekran + 3 ekrany
- `menuKariery.ts` (44) Menu kariery — JEDNO miejsce dla obu trybów (czysta logika, bez react-native: testy w scripts/parytet-trybow).
- `naglowekKariery.tsx` (117) Nagłówek kariery — JEDEN dla kariery menedżera (App.tsx) i kariery zawodnika (ui/zawodnik/KarieraZawodnika.tsx
- `naglowki.tsx` (105) Wspólny renderer nagłówków ekranów (#69) — jedna belka dla wszystkich ekranów poza paskiem kariery:
- `pasekDolny.tsx` (34) Dolny pasek nawigacji kariery — JEDEN komponent dla kariery menedżera (App.tsx: Klub, Skład, Tabela, Mecze, Tr
- `pasekDolnyUklad.ts` (34) Układ dolnego paska nawigacji (wspólny dla kariery menedżera i zawodnika — ds/pasekDolny.tsx). Czysta logika (
- `pauzaPrzewijania.ts` (31) Płynność przewijania list z portretami (Skład, Transfery, Tabela): na czas przewijania wstrzymujemy kolejkę re
- `przejscia.tsx` (234) System przejść między ekranami „Dziewiątka” — jeden język ruchu dla całej gry:
- `responsywnosc.ts` (151) System responsywności „Dziewiątki” — JEDEN zestaw progów i skali dla całej gry (telefon / tablet / komputer).
- `responsywnoscProgi.ts` (47) Progi układu (czyste, bez react-native — testowalne w Node: scripts/responsywnosc/tester.ts). Używać przez ds/
- `ruch.ts` (78) Ruch w interfejsie: przejścia i mikroanimacje (kartka kalendarza, gwizdek, siatka bramki, pulsujące „na żywo”,
- `siatkaDzialow.tsx` (43) Siatka działów (kafle w grupach) — JEDEN komponent huba „Więcej” kariery menedżera, huba „Więcej” kariery zawo
- `tekst.ts` (57) P10: długie nazwy bez ucinania (iPhone 390 px / Android 412 px) — „44 Apostolos Konstantopoulos”, „Wieczysta K
- `tokeny.ts` (95) System wizualny „Dziewiątka 2027” — wspólne tokeny projektu (kolory semantyczne, typografia, odstępy, promieni
- `uklad.tsx` (67) Klocki układu responsywnego (ds/responsywnosc → useUklad): kolumny treści, wyśrodkowany obszar o maks. szeroko
- `wstecz.ts` (68) Nawigacja WSTECZ w całej grze — jedna kolejka dla: klawisza Esc (komputer), systemowego przycisku/gestu „wstec
- `zamknij.tsx` (20) Wspólny przycisk zamknięcia okien i arkuszy (prośba gracza #1039: „X u góry całkiem nie widać”). Zamiast znaku
- `zapisKariery.tsx` (50) Zapis kariery — JEDEN klocek dla kariery menedżera („Więcej”: Wiecej.tsx) i kariery zawodnika („Więcej”: Karie

## src/ui/dzwiek
- `UstawieniaDzwieku.tsx` (104) Ustawienia dźwięku meczu (Więcej → Muzyka): głośność ogólna, głośność trybun, wyciszenie i próbki efektów.
- `atmosfera.ts` (25) Atmosfera stadionu wg szczebla i frekwencji (łatka 1.8) — jeden wzór dla dźwięku (profil stadionu: zapał młyna
- `dsp.ts` (177) Klocki DSP dźwięku meczu — czysty TypeScript, bez Web Audio: ten sam kod liczy próbki w przeglądarce (bufor →
- `dzwiekMeczu.ts` (416) Silnik dźwięku meczu na żywo (Web Audio): gwar trybun w dwóch pętlach (spokój ↔ wrzenie, przenikanie wg emocji
- `efekty.ts` (245) Efekty boiska syntezowane fizycznie: gwizdek z kulką (strumień + kulka modulująca szczelinę), piłka jako impul
- `generator.ts` (85) Jedno wejście dla wszystkich zdarzeń dźwiękowych meczu: (typ, parametry, profil stadionu, licznik) → bufor ste
- `mikser.ts` (64) Mikser offline (bez Web Audio): renderuje scenę meczu — gwar, pogodę, otoczenie i zdarzenia na osi czasu — z t
- `most3d.ts` (64) Most: zdarzenia silnika 3D → dźwięk meczu (łatka 1.8). Każdy dźwięk boiska gra w chwili, gdy to widać: kopnięc
- `mowa.ts` (211) Okrzyki jako krótkie sylabiczne formanty (nie synteza mowy): źródło głośni Rosenberga → kaskada formantów Klat
- `poglos.ts` (41) Odpowiedź impulsowa stadionu (do ConvolverNode i do miksera offline): wczesne odbicia od trybun i ziemi,
- `profil.ts` (150) Profil akustyczny stadionu i charakter jego trybun — liczony deterministycznie z klucza (DNA) stadionu i jego
- `relacja.ts` (121) Most między silnikiem meczu na żywo (engine/meczNaZywo) a dźwiękiem: z toru piłki minuty (sekwencja punktów
- `tlum.ts` (353) Tłum: gwar (rozmowy najbliższych, skupiska głosów, szum masy), reakcje (gol, jęk, „uuu”, gwizdy z buczeniem,
- `worker.ts` (27) Web Worker syntezy dźwięku meczu — cała ciężka synteza poza głównym wątkiem (gra i 3D nie gubią klatek).
- `workerKod.ts` (4) PLIK GENEROWANY — nie edytuj. Źródło: worker.ts + DSP; przebuduj: node scripts/dzwiek/buduj_worker.mjs
- `zgodnosc.ts` (27) Nakładka zgodna z API starego modułu src/ui/three/dzwiek.ts (te same nazwy i sygnatury) — przełącza widok 3D
- `zlecenia.ts` (54) Zlecenia syntezy (dane bez funkcji — da się je wysłać do Web Workera). Ten sam kod wykonuje worker

## src/ui/dzwiek/przestrzen
- `akustyka.ts` (44) Akustyka meczu: pogłos zależny od wielkości i zadaszenia stadionu (profil z pojemności — data/pojemnosci.ts →
- `dopingRytm.ts` (153) Rytmiczny doping sektorów: bębny, klaskanie i śpiew jako syntetyczna fraza BEZ SŁÓW (samogłoski „o-o-o”, „a-le
- `efektyOtoczenia.ts` (99) Odgłosy otoczenia boisk niższych lig (synteza fizyczna, bez nagrań): pies zza płotu, przejeżdżające auto
- `geometria.ts` (109) Geometria dźwięku: gdzie stoją trybuny, młyn, klatka gości, ławki, sędzia i piłka — i jak słyszy je kamera.
- `graf.ts` (195) Graf Web Audio dźwięku przestrzennego: PannerNode (HRTF na komputerze, „equalpower” na słabszym telefonie)
- `hak.ts` (27) Hak, którym leniwie ładowany silnik przestrzenny wpina się w dzwiekMeczu (tylko typy — zero kodu w paczce star
- `index.ts` (250) Silnik dźwięku przestrzennego meczu — ładowany LENIWIE (src/ui/leniwe/dzwiekPrzestrzenny.ts) i wpinany hakiem
- `otoczenie.ts` (77) Źródła odgłosów otoczenia z prawdziwej okolicy stadionu (OpenStreetMap — ui/three/otoczenieDane.ts, ładowane
- `plan.ts` (62) Plan dźwięku meczu z żywego stanu gry — korzysta z istniejących generatorów zamiast liczyć od zera:
- `reakcje.ts` (138) Tłum: warstwy zależne od frekwencji (74 widzów B-klasy to pojedyncze głosy przy barierce, 30 tys. to ściana) i
- `sedzia.ts` (24) Styl gwizdka z DNA sędziego i stylu sędziowania (generatorSedziow → stylZDna): wysokość gwizdka (konkretny
- `typy.ts` (131) Typy dźwięku przestrzennego (dane — bez Web Audio i bez stanu gry, żeby dało się je liczyć w testerze i w work
- `ustawienia.ts` (23) Ustawienia dźwięku przestrzennego (localStorage): głośność warstw, tryb (auto/HRTF/stereo/mono), przyciszanie

## src/ui/futsalPlaza
- `HerbFP.tsx` (34) Herb klubu hali i plaży: prawdziwy herb klubu z oficjalnego źródła ligi (data/herbyFutsal.ts — także z logo sp
- `Mecz3DFP.tsx` (143) 2.1.20 (sesja 3) — mecz hali i plaży w nowej scenie meczu 3D (MeczGrany3D sesji 4: ten sam rdzeń, kamera, świa
- `Obiekt3DFP.tsx` (60) 2.1.19 (H48) — hala futsalu i boisko plażowe w 3D na wspólnym silniku renderowania (renderer/scenaZywa: startu
- `OprawaZdarzenFP.tsx` (93) 2.1.23 (sesja 3) — grafiki zdarzeń meczu hali i plaży nad sceną 3D z modułów oprawy 11 × 11 (bez kopii klocków
- `PanelHaliPlazy.tsx` (491) Hala i plaża (2.0.6 B) — futsal i piłka plażowa czynnego piłkarza. Wspólny panel obu trybów: zakładka w karier
- `arena3d.ts` (153) 2.1.19 (sesja 3) — arena plażowa (stadion tymczasowy): trybuny na rusztowaniu, bandy reklamowe, siatki za bram
- `arenaOtoczenie.ts` (118) 2.1.19 (sesja 3) — otoczenie areny plażowej na poziomie hal: morze (shader: fale Gerstnera, Fresnel, odbicie n
- `dzwiekFP.ts` (40) 2.1.20 (sesja 3) — dźwięk meczu hali i plaży w nowej scenie 3D: trybuny i atmosfera wg szczebla (atmosferaMecz
- `flagiKadryFP.ts` (34) 2.2.0: płótna kibiców na meczach reprezentacji w hali i na plaży — wiszą na balustradzie trybuny naprzeciw kam
- `generatorObiektow.ts` (129) 2.1.19 (sesja 3) — generator setek unikalnych hal futsalowych i aren plażowych (decyzja gracza: każdy obiekt i
- `hala3d.ts` (255) 2.1.19 (sesja 3) — budynek hali futsalowej: trybuny teleskopowe i stałe, ściany, dach z kratownicami, oprawy L
- `herbKlubuFP.ts` (11) Plik herbu klubu hali i plaży: herb z ligi futsalu, herb tego samego klubu 11-osobowego, rezerwy — herb pierws
- `lawkaFP.ts` (97) 2.2.0 UBIÓR: rezerwowi na ławce w hali i na plaży — ta sama ścieżka co 11 × 11 (generator ubioru → opcjeModelu
- `nawierzchnia3d.ts` (111) 2.1.19 (sesja 3, D1 „wszystko w 4K”) — nawierzchnie hali i areny plażowej składane w przeglądarce do 4096 px z
- `nawierzchnieDane.ts` (8) Nawierzchnie hali i plaży (generator scripts/generatory/nawierzchnie.py): kafle 1024 px — drewno parkietu (R w
- `obiekt3dBudowa.ts` (228) 2.1.19 (H48) — budowa sceny hali futsalu i boiska plażowego (bez React Native — do widoku i do zrzutów kontrol
- `odbicieParkietu.ts` (53) 2.1.19 (sesja 3) — połysk lakieru parkietu: odbicie płaskie (Reflector, three/examples) z lekkim rozmyciem i w
- `profilDyscypliny3d.ts` (156) 2.1.19 (sesja 3) — profil dyscypliny dla wspólnej sceny meczu 3D (MeczGrany3D, sesja 4): futsal w hali i piłka
- `rozpryskPiasku.ts` (79) 2.1.27 (sesja 3, nagrania transmisji MŚ w piłce plażowej) — rozprysk piasku spod stopy przy strzale i spod cia
- `scalanieFP.ts` (20) 2.1.19 (sesja 3) — wydajność: scalanie statycznej geometrii hali / areny w jedną siatkę na materiał (setki rur
- `scenaMeczuFP.ts` (129) 2.1.20 (sesja 3) — źródło sceny meczu 3D (MeczGrany3D sesji 4) dla meczu hali / plaży: minuty silnika hali (mi
- `spikerFP.ts` (40) 2.1.23 (spiker FP) — spiker meczu 3D hali i plaży przez WSPÓLNY moduł spikera 11 × 11: kwestie z engine/spiker
- `stadionFP.ts` (47) 2.1.19 (sesja 3) — hala / arena jako „stadion” wspólnego potoku meczu 3D: ten sam kształt co Stadion3D (ui/thr
- `stanPowtorkiFP.ts` (35) 2.1.24 (sesja 3) — stan powtórki meczu hali i plaży wystawiany przez halę (zamiast odpytywania narzędzi sceny
- `strojeFP.ts` (46) 2.2.0 UBIÓR: stroje meczu hali i plaży z TEGO SAMEGO doboru co 11 × 11 (strojeDane.dobierzStroje → strojSedzie
- `tablicaFP.ts` (16) Tablica wyników hali / areny (wyświetlacz LED): skróty drużyn, wynik, czas gry — przerysowywana tylko przy zmi
- `tekstury4kFP.ts` (18) Adapter potoku tekstur 4K dla hali i plaży — te same nazwy i znaczenie co wspólny fundament `ui/jakosc4k/tekst
- `terenPiasku.ts` (40) 2.1.19 (sesja 3) — teren piasku areny plażowej: piasek zryty grą (dołki po stopach z wałem wokół, kopki, kolei
- `tlumFP.ts` (69) 2.1.19 (sesja 3) — kibice na trybunach hali i areny: wspólny tłum 3D gry (zasoby/kibic3d.ts — bryła, ruch w sh
- `transmisjaFP.ts` (194) 2.1.23 (sesja 3) — transmisja meczu hali i plaży w scenie 3D TYM SAMYM kodem co 11 × 11 (audyt komentarza i be

## src/ui/glosy
- `GeneratorGlosow.tsx` (160) Ekran „Głosy” (Więcej → Głosy, ładowany leniwie): pobranie polskich głosów gry (pasek postępu, offline), włącz
- `fonetyka.ts` (257) Fonetyzacja polszczyzny dla neuronowych głosów gry (VITS/Piper): tekst → fonemy IPA w konwencji, na której mod
- `generator.ts` (262) GENERATOR GŁOSÓW — każda osoba w grze ma własny, stały głos wyliczony z jej DNA (src/engine/dna.ts).
- `licencje.ts` (9) Licencje głosów gry — wyświetlane WYŁĄCZNIE na ekranie licencji (Więcej → Licencje i autorzy), jak atrybucje O
- `mapaFonemow.ts` (5) Mapa fonem → identyfikator modeli Piper (pl_PL darkman/gosia, „phoneme_id_map” z pliku .onnx.json — identyczna
- `normalizacja.ts` (174) Normalizacja tekstu przed syntezą: liczby słownie (główne, porządkowe z odmianą, wyniki „2:1”, godziny, lata,
- `przetwarzanie.ts` (413) Przekształcanie głosu bazowego (wyjście modelu VITS) w głos konkretnej osoby — czysty TypeScript (Web Worker g
- `rolaRozmowcy.ts` (14) Pkt 46 (sesja 2, GŁOSY A–Z): barwa głosu z roli rozmówcy generatora rozmów — każdy mówiący ma rolę głosu zgodn
- `silnik.ts` (247) Silnik głosów neuronowych (kawałek ładowany leniwie): pobieranie modeli z naszej strony do Cache Storage (pase
- `stan.ts` (97) Stan głosów gry (mały moduł w paczce startowej): czy modele są pobrane, czy włączone, własne głosy osób
- `synteza.ts` (62) Rdzeń syntezy (bez DOM): tekst → zdania → fonemy → model VITS (onnxruntime-web) → przekształcenie głosu (DSP).
- `worker.ts` (100) Web Worker syntezy głosów: onnxruntime-web (WASM, 1 wątek) + fonetyzacja + generator głosów (DSP) poza głównym
- `workerKod.ts` (4) PLIK GENEROWANY — nie edytuj. Źródło: worker.ts + fonetyka/generator/DSP; przebuduj: node scripts/glosy/buduj_

## src/ui/herbWlasny
- `PanelHerbuWlasnego.tsx` (256) Własny herb z pliku (łatka 2.0.0) — JEDEN komponent dla:

## src/ui/historia
- `PrzebiegSezonu.tsx` (57) Punkt 194 (lista 2): przebieg sezonu — miejsce w tabeli po każdej kolejce (dane: engine/pozycjeSezonu). Linia:
- `dotykWykresu.ts` (37) G2-E (sesja 2): podpowiedź po dotknięciu na wykresach SVG (przebieg sezonu, ryzyko nawrotu) — bez zależności.

## src/ui/jakosc4k
- `UstawieniaProfilu.tsx` (37) Ustawienia → Grafika: jakość obrazu 3D — Auto / Słaby / Średni / Wysoki / 4K (fundament 4K, łatka 2.1.18). Bez
- `budzet.ts` (49) FUNDAMENT 4K — budżet pamięci tekstur (bez three.js, czysty — test w scripts/jakosc4k/tester.ts i parytecie 76
- `inwentarz.ts` (59) INWENTARZ 4K (wymóg gracza 22.12: „4K wszystko od A do Z, 1:1”) — każdy element graficzny gry: źródło dziś (na
- `ktx2.ts` (67) FUNDAMENT 4K — tekstury PLIKOWE skompresowane w GPU: KTX2 / Basis Universal (ASTC na iPhonie i nowych Androida
- `profil.ts` (259) FUNDAMENT 4K (łatka 2.1.18) — profile jakości grafiki 3D: słaby / średni / wysoki / 4K. BEZ importu three.js
- `rozgrzewka.ts` (38) FUNDAMENT 4K — rozgrzewka profilu w przeglądarce (bez three.js): gdy na ekranie jest duże płótno 3D, mierzymy
- `tekstury3d.ts` (92) FUNDAMENT 4K — potok tekstur three.js: JEDEN mechanizm dla tekstur proceduralnych (murawa, stroje, herby 3D, b

## src/ui/kadryLimity
- `ZgloszenieKadry.tsx` (109) Karta „Zgłoszenie do rozgrywek” (Kadra i Transfery): limit kadry / lista A i B Ekstraklasy, ostrzeżenie o zawo

## src/ui/karuzela
- `BezPracyPanel.tsx` (111) Okres „trener bez pracy” (engine/karuzelaTrenerska/bezPracy): stan przerwy, plan tygodnia, kurs licencyjny, of
- `RozstanieKarta.tsx` (49) Rozstanie z klubem z własnej inicjatywy (engine/karuzelaTrenerska/rozstanie): porozumienie stron (odprawa),

## src/ui/kibice
- `GlosTrybun.tsx` (152) „Głos trybun”: zaufanie kibiców z wyjaśnieniem (punkt równowagi, składniki, ostatnie zmiany, sezony), grupy ki
- `barwyKibicowGosci.ts` (14) Barwy kibiców gości w sektorze gości — JEDNA funkcja dla obu scen meczu (MeczGrany3D i stara Mecz3D), decyzja
- `ubiorKadry.ts` (21) 2.2.0: jak ubierają się kibice REPREZENTACJI — jedna reguła dla stadionu, hali i plaży. Na trybunie kadry domi

## src/ui/klub
- `EdytorKlubu.tsx` (103) Edytor klubu (2.0.0) — LUSTRO ui/zawodnik/EdytorWygladu.tsx: krok „Wygląd” kreatora klubu. Ten sam układ i te
- `KreatorHerbu.tsx` (45) Kreator herbu i klubu (2.0.0) — LUSTRO ui/zawodnik/KreatorWygladu.tsx. JEDEN komponent dla obu trybów:

## src/ui/klubyUefa
- `PropozycjeZagr.tsx` (58) Propozycje z zagranicy dla klubu gracza (engine/klubyUefa/propozycje.ts): prawdziwy zawodnik klubu LM/LE/LK do

## src/ui/komentarz3d
- `NapisyKomentarza.tsx` (139) Komentarz meczu 3D na ekranie (łatka 1.8): komentator słucha szyny zdarzeń widoku 3D (three/zdarzenia3d) — nap
- `bezPowtorzen.ts` (70) „BEZ POWTÓRZEŃ” — wybór zdań komentarza bez zgrzytu powtórek (łatka 1.8). Własny, mały moduł komentarza meczu
- `duetZMeczu.ts` (21) Duet komentatorów meczu z danych meczu — wspólny dla napisów 3D (NapisyKomentarza)
- `etapGlosuB.ts` (24) K12 (etap B głosu): pobrane „Głosy gry” (src/ui/glosy — polskie modele Piper, licencje w glosy/licencje.ts, in
- `frazy.ts` (114) Zdania komentarza meczu 3D (łatka 1.8) — oryginalne, krótkie, „telewizyjne”: da się je przeczytać w napisie w
- `frazyDuetu.ts` (197) Zdania duetu komentatorów (K1): kwestie EKSPERTA (ocena, taktyka, spór, humor, rodowód) i kwestie sprawozdawcy
- `frazyOdmiana.ts` (163) K6: TYSIĄCE ZDAŃ Z ODMIANĄ, BEZ POWTÓRZEŃ. Słownik komentarza = zdania bazowe (frazy.ts) + nowe rdzenie (niżej
- `glosKomentatora.ts` (100) Głos komentatora meczu 3D (łatka 1.8): najlepszy polski głos urządzenia (wyborGlosu), tempo i wysokość z emocj
- `komentator.ts` (588) KOMENTATOR MECZU 3D (łatka 1.8) — słucha zdarzeń silnika 3D (three/zdarzenia3d) i układa krótkie zdania w chwi
- `poraPowitania.ts` (27) Pora powitania komentatora (2.1.27, zgłoszenie z 2.1.26: „Dobry wieczór!” w pełnym słońcu). Podział gry dzień
- `trybuny.ts` (46) K13: emocje komentarza zsynchronizowane z trybunami. Trybuny reagują na zdarzenia silnika 3D (dzwiek/most3d.ts
- `ustawienia.ts` (23) Ustawienia komentarza meczu 3D (łatka 1.8) — mały moduł bez DOM (ekran ustawień, przycisk w meczu, widok 3D).
- `wyborGlosu.ts` (76) Wybór najlepszego polskiego głosu systemowego dla komentatora (łatka 1.8) — czysty moduł (tester CLI na liście
- `wymowa.ts` (66) K9: słownik wymowy obcych nazwisk — TYLKO dla głosu (napis zostaje w oryginalnej pisowni). Polski syntezator c
- `zrodla.ts` (39) KROK 0 (plan komentatorów, zasada „nic nie zmyślamy”): kategorie zdań, które mówią o PRZEPISACH lub regulamina

## src/ui/komentarz3d/duet
- `index.ts` (16) Duet komentatorów (K1): sprawozdawca i ekspert na każdym meczu. Czysty moduł (bez DOM), wspólny dla 4 karier.
- `kadra.ts` (86) Komentarz meczów reprezentacji (kadra A i młodzieżowe) — fakty WYŁĄCZNIE ze stanu gry (generatorReprezentacji)
- `kontekst.ts` (112) K7: kontekst meczu z DANYCH GRY — tabela, forma, serie, pierwszy mecz tych drużyn w sezonie, nowi zawodnicy (r
- `osoby.ts` (165) Osoba komentatora (K1, K3): wymyślony Polak (imię wg pokolenia, nazwisko z ogólnopolskiej albo regionalnej pul
- `prawdziwi.ts` (35) Filtr prawdziwych komentatorów i dziennikarzy (K1, plan „Komentatorzy”, sekcja 4 i 7). Komentatorzy w grze są
- `profile.ts` (116) Profile transmisji (K2): jeden silnik komentarza i profil dla każdego rodzaju meczu (plan „Komentatorzy”, sekc
- `przydzial.ts` (46) Przydział duetu komentatorów do meczu (K1). KAŻDY mecz ma dwie osoby: sprawozdawcę i eksperta. Nigdy nie jest
- `pula.ts` (255) PULA KOMENTATORÓW ŚWIATA GRY (K3 + K4): ~400 wymyślonych Polaków w stałych miejscach pracy („slotach”) według
- `szczebel.ts` (28) Szczebel rozgrywek z NAZWY ligi w danych gry (K2), a nie z numeru poziomu. Numer poziomu zależy od struktury w
- `typy.ts` (119) Typy duetu komentatorów (K1). Czysty moduł bez importów silnika. Z tych typów korzystają przydział (przydzial.
- `wazne.ts` (15) K5: hit kolejki z tabeli silnika. Bez przepisu (to decyzja redakcyjna transmisji, nie regulamin) — dlatego kry

## src/ui/kreator
- `PodgladNaZywo.tsx` (66) Podgląd na żywo obok kreatora (łatka 1.12) — JEDEN układ dla kreatora zawodnika (oba tryby: kariera zawodnika
- `Ramka.tsx` (210) Wspólna rama kreatorów (łatka 2.0.0) — JEDNA podstawa kreatora zawodnika (ui/zawodnik/KreatorZawodnika, Edytor
- `Wojewodztwa.tsx` (31) Wybór województwa — JEDEN klocek dla startu kariery menedżera (ui/NowaGra: „Województwa — IV liga i niżej”, „D

## src/ui/leniwe
- `ceremonia.tsx` (14) Ceremonia wręczenia trofeum (finał STS PP, Superpuchar) — scena 3D ładowana przy pierwszym otwarciu (osobny ka
- `ceremoniaMistrza.tsx` (14) Ceremonia dekoracji mistrza ligi (generatorAwansowSpadkow) — scena 3D ładowana przy pierwszym otwarciu (osobny
- `dzwiekPrzestrzenny.ts` (22) Leniwe ładowanie dźwięku przestrzennego meczu (src/ui/dzwiek/przestrzen/*): osobny kawałek JS pobierany dopier
- `grafika.ts` (8) Lekkie ustawienia grafiki bez three.js — te same reguły co w src/ui/three/Stadion3DWidok.tsx (grafika3D, lekka
- `kadrTla.tsx` (78) Zapamiętany kadr sceny 3D tła menu (łatka 1.6.1): stadion 3D włącza się chwilę po pokazaniu menu (osobny kawał
- `leniwy.tsx` (89) Części gry ładowane przy pierwszym użyciu (podział kodu, scripts/paczka/README.md).
- `skaner.tsx` (13) Skaner twarzy (łatka 1.17.1) — okno ładowane przy pierwszym otwarciu (osobny kawałek JS: silnik dopasowania i
- `spokoj.ts` (16) Punkt 35 (start na iPhonie): „spokój” po pokazaniu menu — tło 3D menu (three.js, scena stadionu, otoczenie OSM
- `stroj3d.ts` (24) Stroje 3D ładowane leniwie: silnik (three.js + siatka piłkarza + tkaniny) pobiera się przy pierwszym stroju, a
- `trojwymiar.tsx` (88) Sceny 3D i ekrany z 3D ładowane przy pierwszym użyciu (osobne kawałki JS: three.js, modele GLB, tekstury, otoc
- `twarz3d.ts` (26) Portrety 3D ładowane leniwie: silnik twarzy (three.js + siatka głowy + fryzury, ok. 2 MB) pobiera się przy pie

## src/ui/magazyn
- `PasekPobierania.tsx` (17) 2.1.22: pasek postępu strumieniowego pobierania zasobów (magazyn.ts: pobierzZasoby) — dla scen 3D meczu / stad
- `PodpowiedzInstalacji.tsx` (28) 2.1.22: podpowiedź instalacji gry na iPhonie (Safari nie pokazuje własnego przycisku „Zainstaluj” — instrukcja
- `Rozgrzewka.tsx` (73) 2.1.22 (sesja 2): ekran wczytywania przed startem kariery i meczu — rozgrzewka silnika portretów (pierwszy ren
- `ZaslonaRozgrzewki.tsx` (17) 2.1.22 (c): ten sam ekran co EkranRozgrzewki (Rozgrzewka.tsx: pełnoekranowa zasłona + wspólny pasek pobierania
- `magazyn.ts` (86) 2.1.22 (sesja 2): magazyn gry w przeglądarce — trwałość, miejsce, wykrywanie wyczyszczenia pamięci, strumienio
- `planer.ts` (203) 2.1.22 (sesja 2): wspólny planer prac w bezczynności — jedno miejsce, w którym gra odkłada ciężką pracę wątku
- `rozgrzewkaDane.ts` (14) 2.1.22 (sesja 2): dane ekranu wczytywania (bez React Native — testowalne w Node): limit czasu i wybór portretó
- `zapisMeczuKrok.ts` (69) 2.1.22 (sesja 2): zapis meczu na żywo krok po kroku — obok zapisu silnika (MeczNaZywo: stan minuty co 3 min i

## src/ui/mecz
- `AnalizaPrzerwy.tsx` (49) P48 (2.1.22, sesja 2): ekran przerwy — analiza 1. połowy (statystyki, noty, ryzyka) i zalecenie asystenta (mow
- `KartaMeczu.tsx` (197) Karta meczu — otwierana dotknięciem meczu w terminarzu (klubu, ligi, pucharu), w wynikach kolejki i w kalendar
- `KartaMeczuEuro.tsx` (228) Karta meczu europejskich pucharów (LM / LE / LK, eliminacje, faza ligowa, faza pucharowa) — ten sam wygląd co
- `ListaTwoichMeczow.tsx` (127) „Twoje mecze” — JEDNA lista meczów dla kariery menedżera (zakładka Mecze: Terminarz.tsx) i kariery zawodnika (
- `MenuPauzy.tsx` (189) 2.1.22 (sesja 2): menu pauzy meczu na żywo — układ jak we wzorcu (nagrania Gry B, N5 i N9: zakładki Statystyki
- `PanelOczu.tsx` (106) Łatka 2.0.3 — panel „z oczu zawodnika” w meczu na żywo. JEDEN panel dla obu trybów: kariera zawodnika (gracz j
- `PanelPrzelozen.tsx` (26) P95 (2.1.20): przełożenia meczów — ten sam panel w terminarzu menedżera i w meczach kariery zawodnika (engine/
- `PowtorkaMeczu.tsx` (50) P50 (2.1.22): powtórka meczu z zapisu zdarzeń — oś czasu (minuty z akcjami wyróżnione) i sytuacja na boisku 2D
- `ProtokolMeczu.tsx` (81) P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minut
- `Relacja.tsx` (200) Relacja z rozegranego meczu (wynik, przebieg minuta po minucie, sędziowie, statystyki, oceny, analiza) — wspól
- `RozbicieNoty.tsx` (32) P46 (2.1.18): rozbicie noty — plusy i minusy (engine/rozbicieNoty). Jeden komponent: raport meczu kariery zawo
- `StatystykiMeczu.tsx` (30) P44 (2.1.22, sesja 2): pełne statystyki meczu obu drużyn — wspólny widok (relacja menedżera, raport meczu zawo
- `StrefyMeczu.tsx` (28) P48 (audyt listy 150): strefy strat piłki i xG obu drużyn z podziałem na okresy — wspólny widok przerwy meczu
- `TerminarzLigi.tsx` (86) Terminarz i wyniki kolejki całej ligi (każdy szczebel Twojej piramidy): wybór ligi i kolejki, wszystkie mecze

## src/ui/mecz3d
- `MeczGrany3D.tsx` (1158) Nowy mecz 3D z grą (sesja 4, etap B planu: kroki 9–14) — scena na nowym fundamencie:
- `PowlokaPozioma.tsx` (85) Powłoka meczu — ZAWSZE POZIOMO (WSPOLNE_ZASADY §7 / D10, decyzja gracza 22.12):
- `cienSlonca.ts` (56) Pudło mapy cienia słońca dopasowane do kadru (scena wzorcowa 26.12): wcześniej stałe ±38 m wokół celu kamery —
- `cieszynkaGola.ts` (22) 2.2.0: cieszynka strzelca (wybór zawodnika + sytuacja meczu) — osobno od realiaMeczu, bo woła ją rdzeń meczu (
- `dyscyplinaSceny.ts` (30) Futsal i piłka plażowa w tej samej scenie meczu (MeczGrany3D) co 11 × 11 — jeden pipeline (WSPOLNE_ZASADY): lu
- `emocjePostaci.ts` (58) 2.1.24 [postac] (sesja 5): emocje twarzy w NOWEJ scenie meczu (MeczGrany3D, właściciel: sesja 4) — przez haki
- `haki.ts` (102) [mecz3d] 2.1.24 — haki nowej sceny meczu (MeczGrany3D, właściciel: sesja 4) dla innych sesji, bez edycji samej
- `lawki.ts` (35) Ławki rezerwowych w meczu 3D (sesja 4: miejsca w scenie; geometria wiaty i foteli — sesja 7, lawkaRezerwowych3
- `most.ts` (109) Most silnik ↔ nowy mecz 3D: z MeczLive + StanGry składa wejście odgrywacza (składy z profilem ciała, minuta: s
- `mostFP.ts` (171) Most silnik hali / plaży ↔ nowy mecz 3D (ten sam rdzeń i scena co 11 × 11 — jeden pipeline). Źródłem minut jes
- `napisPominiecia.ts` (15) 2.1.26 (usterki 26.12): JEDEN styl napisu „Dotknij, aby pominąć” w scenie meczu 3D — przedmecz (przedmecz/belk
- `obrotPilki.ts` (34) OBRÓT PIŁKI W OBRAZIE (zgłoszenie gracza 30.12: „piłka się ślizga”). Rdzeń liczy rotację (StanPilki.w), ale sc
- `poraMeczu.ts` (34) JEDNO ŹRÓDŁO PORY DNIA meczu 3D (sesja 4): data gry + godzina meczu + miasto klubu (studio pogody i światła,
- `powtorka.ts` (90) Powtórki w meczu 3D (sesja 4, D11): bufor ostatnich ~10 s (stały krok 1/60 s — każda klatka symulacji). Położe
- `powtorkaKamery.ts` (167) Powtórka gola z 3–4 ujęć (PLAN_MECZ3D, etap D pkt 25–26) dla MeczGrany3D — czysty moduł (bez three.js), odtwar
- `realiaMeczu.ts` (38) 2.2.0 (nicNieGinie): realia meczu ze starej sceny (three/Mecz3D) w nowej — jedno miejsce dla sceny i dla ubior
- `rekwizytySedziow.ts` (59) Rekwizyty zespołu sędziowskiego w meczu 3D (sesja 4): chorągiewka asystenta (zawsze w ręku), kartka sędziego (
- `scalanieSiatek.ts` (32) Scalanie statycznych siatek poddrzewa w jedną siatkę na materiał (słaby szczebel: mniej wywołań rysowania przy
- `swiatloMeczu.ts` (64) Światło i obraz sceny meczu 3D wg pory dnia, pogody i dyscypliny — jedno miejsce liczb (grafika 4K, etap 1). S
- `szynaZdarzen.ts` (38) Most nowej sceny meczu (sesja 4) do wspólnej szyny zdarzeń 3D (three/zdarzenia3d): komentarz 3D (NapisyKomenta
- `tlumTV.ts` (78) Daleki tłum w obrazie TV (sesja 4 — właściciel światła i obrazu sceny meczu). Materiał kibica z atlasu (stadio
- `ubiorPostaci.ts` (312) 2.1.24 [postac] (sesja 5): ubiór z generatora ubioru w NOWEJ scenie meczu (MeczGrany3D, właściciel: sesja 4) —
- `wydajnosc.ts` (113) Wydajność nowego meczu 3D: profile urządzeń i regulator jakości (czysty TS — test w scripts/mecz3d, użycie w s

## src/ui/mecz3d/hud
- `Hud.tsx` (101) HUD nowego meczu 3D (etap B planu: kroki 10–13) — nasza oprawa TV, polskie napisy:
- `Sterowanie.tsx` (196) Sterowanie dotykowe meczu 3D — język projektowy 1:1 jak w nowszych filmach gracza (Gra B, FILMY_ANALIZA §7.3;
- `ikony3d.ts` (20) PLIK GENEROWANY (scripts/sterowanie-dotyk/ikony3d: przyciski.py → pakuj.py). Przyciski i gałka wyrenderowane w
- `wieloDotyk.ts` (23) Wielodotyk dla gałki i przycisków meczu: każdy palec ma swój element (zdarzenia wskaźnika z przechwyceniem), w

## src/ui/mecz3d/przedmecz
- `belka.ts` (49) 2.1.24 (tunel i szpaler): belka meczu z herbami i nazwami drużyn na dole kadru (PLAN_MECZ3D pkt 3) i podpowied
- `flaga.ts` (38) 2.1.25 (przedmecz: cisza nakładek): JEDNA flaga „trwa przedmecz” nowej sceny meczu (mecz3d/przedmecz) — w styl
- `index.ts` (203) 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5): sekwencja przedmeczowa nowej sceny meczu (MeczGrany3D) — JEDN
- `plan.ts` (224) 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5): plan sekwencji przedmeczowej — czysta funkcja bez three.js, D
- `szpaler.ts` (80) 2.1.24 (tunel i szpaler): ruch uczestników przedmeczu po drogach z planu (plan.ts) — sędziowie, kapitanowie, z
- `tunel.ts` (299) 2.1.24 (tunel i szpaler): korytarz wyjścia na płytę (stadion: tunel pod trybuną główną; hala: krótki korytarz

## src/ui/mecz3d/rdzen
- `ai.ts` (154) przesuwanie linii obrony (wyjście do przodu, cofanie przy zagrożeniu, pułapka ofsajdowa), pressing (doskok + k
- `ciala.ts` (128) Ciała zawodników w nowym meczu 3D: masa i bezwładność z budowy, prędkość i przyspieszenie z atrybutów, ogranic
- `glowka.ts` (105) Pojedynek główkowy w nowym meczu 3D (MeczGrany3D) — WARSTWA RUCHU I OBRAZU, nie rozstrzygnięcie: kto przejmie
- `hakAI.ts` (8) Hak AI zawodnika (sesja 6: src/engine/aiZawodnika3d) — JEDEN interfejs: typy z modułu sesji 6 (bez własnej kop
- `los.ts` (23) Losownik rdzenia meczu 3D — deterministyczny (mulberry32) z ziarna tekstowego (ziarno meczu + połowa + minuta)
- `migawkaStanu.ts` (55) Migawka stanu meczu 3D (sesja 4, dla zapisu w trakcie meczu — sesja 2): pełny stan odgrywacza (piłka z flagą s
- `odgrywacz.ts` (804) Odgrywacz minuty nowego meczu 3D — JEDEN ORGANIZM: wynik minuty (gole, strzały, faule, kartki, stałe fragmenty
- `pilka.ts` (227) Fizyka piłki nowego meczu 3D (czysty TypeScript, bez three.js — ten sam kod w scenie i w laboratorium).
- `rezyser.ts` (231) Reżyser realizacji TV nowego meczu 3D (czysty TS: scena + testy). Wybiera ujęcie i prowadzi kamerę płynnie:
- `stale.ts` (59) Stałe fizyczne meczu 3D. KROK 0: każda liczba z przepisów albo z literatury — źródła w docs/ARCHITEKTURA_MECZ3

## src/ui/mecz3d/ruch
- `baza.ts` (33) Wczytanie bazy ruchu (public3d/ruch/baza-cmu.json — wynik scripts/mecz3d/ruch/importuj.ts) i zapytanie z ciała
- `bvh.ts` (76) Parser BVH i kinematyka prosta (czysty TS) — potok ruchu nowego meczu 3D (etap 4).
- `dopasowanie.ts` (80) Motion matching (czysty TS): baza klatek z cechami ruchu i wyszukiwanie klatki najlepiej pasującej do tego, co
- `ik.ts` (48) stopa, która stoi na murawie, nie ślizga się, choć ciało (z rdzenia fizyki) jedzie dalej; puszczana przy oderw
- `inercja.ts` (47) G4.25 — płynne przejścia ruchu: inercyjne wygładzanie pozy po mikserze (inertialization, D. Holden / Bollo, GD
- `korektaRak.ts` (93) Korekta rąk po mikserze animacji (sesja 4, na prośbę sesji 5 — strażnik dopasowania stroju, parytet 164): prze

## src/ui/menu
- `BiuroTrenera3D.tsx` (458) Biuro trenera 3D — menu główne w trakcie kariery (następca prostego Biuro3D; te same właściwości { s, klub }).
- `HerbZywy.tsx` (40) Herb gry „Dziewiątka” z renderu 3D (Blender, studio grafiki: scripts/studio-grafiki/generatory/logoGry) — „żyw
- `Mapa3D.tsx` (397) Mapa województwa (i Polski) w 3D — makieta terenu z prawdziwych danych: rzeźba terenu (SRTM / EU-DEM — Tatry,
- `PodtytulGry.tsx` (15)
- `ProfilTreneraRywala.tsx` (43) Profil trenera rywala (karta w podglądzie klubu): styl gry i plan B, temperament, skłonność do ryzyka, jak rea
- `SciezkaLicencji.tsx` (53) Ścieżka kształcenia trenerów PZPN (Konwencja Trenerska UEFA) jako oś kursów: UEFA C (Grassroots C) → UEFA B →
- `TarczaZywa.tsx` (146) Żywa tarcza logo „Dziewiątki” w menu: wnętrze tarczy to prawdziwe boisko (trawa z pasami koszenia i ziarnem, b
- `ciekawostkiLadowania.ts` (50) Ciekawostki na ekranie ładowania — sprawdzone, powszechnie znane fakty o polskiej piłce i przepisach gry
- `plenerMenu.ts` (238) Plener do kinowych ujęć menu (BiuroTrenera3D): stadion klubu ze wspólnego budowniczego (three/stadion3d — tylk
- `poraDnia.ts` (134) Pora dnia i okazje sezonowe dla menu głównego (biuro trenera 3D, ekran ładowania) — czyste funkcje bez three.j
- `rezyser.ts` (68) Reżyser ujęć menu (czysta logika, bez three.js): z pory dnia, dnia w kalendarzu gry (mecz, odprawa, po meczu,
- `sciezkaSvg.ts` (26) Parser ścieżek SVG mapy gry (granice województw w km) na kontury — dla makiety 3D (Mapa3D) i testera.
- `tarczaRama.ts` (5) WYGENEROWANE (scripts/grafika/tarcza/rama.svg → Inkscape → WebP): rama tarczy logo — złota obwódka, „9”, cień
- `teren3d.ts` (205) Teren mapy 3D (część Mapa3D.tsx, ładowana razem z nią): próbkowanie prawdziwych wysokości (SRTM / EU-DEM),

## src/ui/menu/teren
- `index.ts` (25) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_dolnoslaskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_kujawsko_pomorskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_lodzkie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_lubelskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_lubuskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_malopolskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_mazowieckie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_opolskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_podkarpackie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_podlaskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_polska.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_pomorskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_slaskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_swietokrzyskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_warminsko_mazurskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_wielkopolskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `sat_zachodniopomorskie.ts` (4) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane
- `wysokosci.ts` (5) WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane

## src/ui/miniMiasto
- `LegendaMiniMiasta.tsx` (49) Legenda „mini-miasta” wokół stadionu (bez three.js — działa też bez WebGL i przy planie 2D): bramy, kasy, park

## src/ui/murawa
- `Murawa.tsx` (573) Ekran „Murawa” (Więcej → Klub): murawa jako osobna gałąź klubu. Zakładki:
- `PodgladMurawy3D.tsx` (91) Podgląd murawy 3D na ekranie „Murawa”: samo boisko z materiałem PBR (src/ui/three/zasoby/murawa.ts) — wybrany

## src/ui/obraz3d
- `Przedmiot3D.tsx` (67) Przedmioty jako obrazy z 3D („wygląd 3D, koszt 2D”): trofea i medale z Blendera (gablota, lista trofeów, nagro
- `StrojObraz3D.tsx` (136) Strój na zawodniku — „wygląd 3D, koszt 2D”: zamiast żywej sceny WebGL na ekranie (dawny podgląd 360° w karcie
- `budzet.ts` (112) Obrazy 3D — budżety pamięci w MB (2.1.25, G24: pamięć przy długim przeglądaniu klubów i zawodników; Safari na
- `diag.ts` (12) Obrazy 3D — diagnostyka w przeglądarce: window.__dzObraz3d.stan() (renderer, pamięci obrazów, kolejki, czasy r
- `gpu.ts` (45) Obrazy 3D — czekanie na GPU bez blokowania wątku gry (bez three.js). Render (gl.draw*) tylko kolejkuje polecen
- `kolejka.ts` (55) Obrazy 3D („wygląd 3D, koszt 2D”) — planowanie renderów w bezczynności (bez three.js: w paczce startowej).
- `obrazPostaci.ts` (78) Obrazy 3D — strój na zawodniku jako zwykła grafika (bez three.js w tym pliku: scena w leniwym kawałku postac.t
- `obrazPrzedmiotu.ts` (61) Obrazy 3D — przedmioty (trofea, medale, herby-odznaki) jako zwykła grafika (bez three.js w tym pliku: scena w
- `odcisk.ts` (26) Obrazy 3D — odcisk wersji malowania strojów (kawałek leniwy). Obrazy w pamięci podręcznej muszą się odświeżyć
- `pamiec.ts` (144) Obrazy 3D — pamięć podręczna gotowych obrazów (bez three.js). RAM: adresy blob: (dane obrazu trzyma przeglądar
- `portret.ts` (89) AW1 — awatar z menu to ta sama osoba co na boisku: popiersie TEJ SAMEJ postaci 3D (zawodnik3d.stworzPostac: gł
- `postac.ts` (128) Obrazy 3D — strój NA ZAWODNIKU jako jednorazowy obraz (kawałek leniwy: tylko przez import() z obrazPostaci.ts)
- `przedmiot.ts` (173) Obrazy 3D — PRZEDMIOTY jako jednorazowe obrazy (kawałek leniwy: tylko przez import() z obrazPrzedmiotu.ts):
- `renderer.ts` (254) Obrazy 3D — JEDEN współdzielony, krótko żyjący renderer offscreen dla wszystkiego, co gra pokazuje jako „grafi
- `typy.ts` (15) Obrazy 3D — typy wspólne (bez three.js).
- `typyPrzedmiotu.ts` (7) Obrazy 3D przedmiotów — typy wspólne (bez three.js).
- `wersja.ts` (8) Obrazy 3D — odcisk kodu nadruków (obraz3d/odcisk.ts) znany BEZ wczytywania kawałka 3D: zapamiętany w localStor
- `wstrzymanie.ts` (39) Okno 360° na pierwszym planie: obrazy 3D liczone w tle (miniatury, pozostałe komplety) czekają na jego zamknię

## src/ui/osrodek
- `LegendaOsrodka.tsx` (31) Legenda ośrodka treningowego (bez three.js — działa też bez WebGL): co już jest, co przybędzie z rozbudową, bo
- `WyborSiatki.tsx` (54) Wybór siatek bramkowych (Murawa → Koszenie): wzór oczek, kolor, napięcie i grubość linki — z ograniczeniami sz

## src/ui/projektTrybuny
- `Lokalizacja.tsx` (65) Sekcja „Gdzie stanie trybuna” w oknie projektu: stadion 3D z podświetlonym duchem nowej bryły (przesuwanie pal
- `PlanDucha.tsx` (77) Plan 2D działki stadionu (z góry) z „duchem” projektowanej trybuny: przesuwanie jednym palcem / myszą, obrót d

## src/ui/przepisy
- `PrzepisyPzpn.tsx` (110) Ekran „Przepisy i regulaminy” — żywy stan przepisów PZPN/ZPN dla klubu gracza: liga (awanse, spadki, tabela),

## src/ui/przepisyKadrowe
- `PanelePrzepisow.tsx` (110) Panele przepisów kadrowych (runda 9b): zgody na grę 14/15-latków w seniorach, przyjęcia do akademii (Akademia)

## src/ui/realizm
- `AnalizaMeczu.tsx` (152) Analiza meczu (UI): mapa strzałów z xG, przebieg xG, heatmapy drużyn i zawodników, skróty z odtworzeniem toru
- `GrafikaTV.tsx` (95) Grafika transmisji na obrazie meczu wg szczebla (engine/realizmMeczu/grafikaTV): belka wyniku, plansza składów
- `OprawaTV.tsx` (301) Grafika transmisji w stylu ROZGRYWEK meczu (engine/realizmMeczu/oprawaRozgrywek): belka wyniku (kształt, faktu

## src/ui/realizm/oprawaTV
- `ElementyTV.tsx` (308) Grafiki transmisji w stylu rozgrywek (spec. sekcja 3): zapowiedź meczu, rezerwowi i trenerzy, sędziowie, sting
- `LogoOprawy.tsx` (20) Logo rozgrywek na grafice TV (osobny moduł — bez cyklu importów OprawaTV ↔ oprawaTV/*; OprawaTV re-eksportuje)
- `PlanszaSkladuTV.tsx` (201) Plansza składu drużyny jak w telewizji (engine/realizmMeczu/oprawaTV.planszaSkladuTV) w dwóch realnych wariant
- `SekwencjaPrzedmeczowaTV.tsx` (84) Sekwencja grafik przed pierwszym gwizdkiem (spec. 3.1, różnica 5): opener (stinger z logo rozgrywek) → zapowie
- `WarstwaOprawyTV.tsx` (89) Warstwa grafik zdarzeń na obrazie meczu (spec. 3.2–3.5, różnice 3, 4, 7): kolejka dolnych belek (gol i strzele
- `wspolne.tsx` (172) Klocki grafiki TV (src/ui/realizm/oprawaTV): kroje pisma wg rozgrywek (stosy czcionek systemowych — bez pobier

## src/ui/reprezentacje
- `EkranReprezentacji.tsx` (272) Ekran „Reprezentacje” (ładowany leniwie z Wiecej.tsx): kadry PZPN od A do U-15 — sztaby i roczniki, terminarz
- `EmblematFederacji.tsx` (18) Emblemat federacji: prawdziwy herb (data/reprezentacje-zagraniczne/herby.ts — oryginał z wyciętym tłem, ładowa
- `FlagaKraju.tsx` (33) Flaga państwowa reprezentacji (wektor SVG z Wikimedia Commons — symbol państwowy, domena publiczna). Dane łado
- `GospodarzeTurniejow.tsx` (106) Zakładka „Gospodarze” w Świecie reprezentacji: kto organizuje turnieje (MŚ, EURO, turnieje kontynentalne, młod
- `KartaMeczuR.tsx` (135) Karta meczu reprezentacji (terminarz i wyniki kadr PZPN A → U-15): mecz rozegrany → relacja (wynik, strzelcy,
- `MeczSwiata.tsx` (139) Karta meczu świata reprezentacji (rozwijana w terminarzu / tabelach ekranu „Świat reprezentacji”): korzysta z
- `MeczSwiata3D.tsx` (44) „Obejrzyj” — mecz świata reprezentacji na żywo w 3D (istniejący ekran MeczNaZywo → Mecz3D, bez zmian w nich).
- `NaszywkiMeczuR.tsx` (71) Logo edycji i stroje meczu reprezentacji z naszywkami TEGO meczu (engine/naszywkiReprezentacji): karta meczu k
- `PodgladReprezentacji.tsx` (330) Podgląd reprezentacji rywala — jak polskiej kadry: kadra (prawdziwi zawodnicy z DNA: wiek, klub, wzrost/waga,
- `StrojeKadry.tsx` (128) Zakładki ekranu reprezentacji: „Stroje” (komplety 3D zawodnika i bramkarza z generatora strojów — ten sam co d
- `SwiatReprezentacji.tsx` (185) Ekran „Świat reprezentacji” (ładowany leniwie z ekranu Reprezentacji): wszystkie rozgrywki FIFA i konfederacji
- `TozsamoscEdycjiR.tsx` (62) Tożsamość edycji turnieju (#1162 E): logo edycji, naszywka na rękaw (tylko turniej finałowy — eliminacje mają
- `WierszKadrowicza.tsx` (75) Wiersz kadrowicza na każdej liście powołań / kadry reprezentacji (Polska i rywale): TYLKO imię i nazwisko (kli
- `emblematSvg.ts` (164) Emblemat federacji — WŁASNY rysunek gry (wektor SVG) wg opisu oryginału (EmblematZ w data/reprezentacje-zagran
- `herbFederacji.ts` (53) JEDYNY wybór herbu federacji (reprezentacji): prawdziwy herb z data/reprezentacje-zagraniczne/herby.ts (ładowa
- `otoczenieRywali.ts` (8) Rejestruje prawdziwe otoczenie OSM stadionów kadr rywali (src/data/reprezentacje-zagraniczne/otoczenie.ts, © a
- `strojeKadryMecz.ts` (51) Stroje meczu kadry dla sceny 3D (Mecz3D): komplety zapisane w meczu (MeczR.stroje — kompletNaMecz, kontrast z
- `strojeReprezentacji.ts` (61) Stroje reprezentacji (Polska i rywale) dla podglądu i meczu: komplety z pola z danych (prawdziwe, 2026) + 3 ko
- `swiat3d.ts` (76) Adapter „Obejrzyj” (bez React Native — testowalny w Node): świeży świat gry, w którym dwa kluby Ekstraklasy zo

## src/ui/rezerwy
- `EkranRezerw.tsx` (328) Ekran „Rezerwy” (Skład → Rezerwy) w systemie wizualnym src/ui/ds:

## src/ui/rozglos
- `PanelRozglosu.tsx` (257) Rozgłos (łatka 2.0.4) — wspólne panele obu trybów: zakładki „Kadra”, „Media” i „Sponsor” w karierze zawodnika
- `Wywiad3D.tsx` (34) Wywiad po meczu w 3D (łatka 1.15) — wspólny dla kariery zawodnika (zakładka Media) i profilu zawodnika u mened

## src/ui/rynekTransferowy
- `AkcjeTransferowe.tsx` (352) Karta „Transfery i kontrakt” w profilu zawodnika — wszystkie decyzje transferowe w jednym miejscu, czytelnie n
- `PanelRynku.tsx` (108) Panel „Rynek transferowy” w zakładce Transfery: okno (daty, odliczanie, ostatni dzień), limity (wypożyczenia F
- `PrawaZeSprzedazy.tsx` (48) P68: sekcja „Ile mamy na sprzedanych” w panelu rynku (zakładka Transfery): procent od następnej sprzedaży, pra

## src/ui/skaner
- `PrzyciskSkanera.tsx` (31) Skaner twarzy (łatka 1.17.1) — przycisk w edytorze wyglądu (wspólny dla 3 kreatorów: zawodnik w karierze zawod
- `SkanerTwarzy.tsx` (269) Skaner twarzy (łatka 1.17.1) — okno skanera w kreatorach wyglądu (kawałek JS ładowany przy pierwszym otwarciu)
- `adapter.ts` (49) Skaner twarzy — połączenie silnika (engine/skanerTwarzy) z edytorem wyglądu gry. Czysty TS (bez DOM): używa go
- `detektor.ts` (127) Skaner twarzy — detektor punktów twarzy w przeglądarce (część WEBOWA; silnik dopasowania: engine/skanerTwarzy
- `dostepnosc.ts` (8) Skaner twarzy — czy działa na tej platformie (mały moduł bez detektora, do paczki startowej).

## src/ui/sklepKibica
- `Miniatura.tsx` (82) Miniatury produktów sklepu kibica. Koszulki: istniejący renderer stroju (StrojSvg → strój 3D z herbem, sponsor
- `SklepKibica.tsx` (374) Sklep kibica — ekran: przegląd (sprzedaż, wykres miesięcy, kanały, bestsellery, nazwiska na plecach), asortyme

## src/ui/smaczki
- `GaleriaKlubu.tsx` (64) Smaczki (łatka 2.0.6) — Galeria Sław i okolica klubu: członkowie galerii, rekordy klubu, piłkarz miesiąca kibi
- `PanelZycia.tsx` (173) Smaczki (łatka 2.0.6) — wspólny panel „Życie” obu trybów (część A: engine/smaczki, część B: engine/smaczkiB —

## src/ui/smaczkiB
- `PanelZycia.tsx` (196) Życie piłkarza (2.0.6 B) — wspólny panel obu trybów: zakładka „Życie” w karierze zawodnika i sekcja w profilu

## src/ui/spiker
- `NapisySpikera.tsx` (30) Spiker stadionowy (2.1.18) — napisy spikera (osobny przełącznik w Ustawieniach dźwięku). Mały pasek u góry ekr
- `glosSpikera.ts` (41) Spiker stadionowy (2.1.18) — mówienie kwestii spikera (engine/spiker/przebieg) po kolei: głos roli „spiker” (g
- `index.ts` (5) Spiker stadionowy (2.1.18): głos i napisy (silnik kwestii: engine/spiker).
- `spikerZawodow.ts` (86) 2.1.24 (audyt próśb gracza): spiker zawodów w pełnym zakresie S1–S8 także nad nową sceną MeczGrany3D.
- `ustawienia.ts` (13) Spiker stadionowy (2.1.18) — napisy spikera z osobnym przełącznikiem (niezależnym od napisów komentarza). Zapi

## src/ui/sponsorzy
- `EkranSponsorow.tsx` (329) Ekran Sponsorzy — zakładki: Umowy (sloty, warunki, satysfakcja, ekspozycja), Oferty (szukanie partnerów, negoc

## src/ui/stabilnosc
- `GranicaBledu.tsx` (58) Lokalna granica błędu: wyjątek w renderze jednego ekranu (zakładki, okna) NIE zrywa całej gry.
- `czarnaSkrzynka.ts` (111) Czarna skrzynka gry (web: iPhone/Android/komputer) — po nieoczekiwanym restarcie strony wiadomo, CO się stało.
- `kompilacja.ts` (96) Bezpieczna kompilacja shaderów w tle (zamiennik WebGLRenderer.compileAsync z three.js 0.170).
- `oknoPrzywrocenia.ts` (24) 2.1.22 (sesja 2): po nieoczekiwanym restarcie strony (iOS ubija kartę — pamięć, WebGL) gra wraca nie tylko na
- `strazWebgl.ts` (85) Strażnik kontekstów WebGL (web: iPhone/Android/komputer).
- `wznowienie.ts` (90) Stabilność kariery na telefonie (iPhone/Android, PWA z ekranu początkowego).

## src/ui/stadion2d
- `planOsm.tsx` (96) Plan 2D stadionu z PRAWDZIWYCH danych obiektu (OpenStreetMap, ODbL — atrybucja tylko na ekranie autorów):

## src/ui/statystykiLigowe
- `KartkiDruzyny.tsx` (141) Punkt 39: zakładka „Kartki” w Składzie — kto pauzuje (i które mecze opuści), kto jest „jedną żółtą od pauzy”,
- `LigaWLiczbach.tsx` (150) Punkt 43: zakładka „Liczby” w Tabeli — liga w liczbach jak w serwisach ligowych: przegląd sezonu, rankingi ind
- `PasekTerminow.tsx` (52) Punkt 44: pasek „Nadchodzące terminy” na Pulpicie — do 3 pozycji z odliczaniem (mecze, okna transferowe, kontr
- `PlanRozwoju.tsx` (68) Punkt 42: indywidualny plan rozwoju zawodnika (profil, tylko własny klub). Wybór do 3 celów z propozycji dopas
- `RaportDyrektora.tsx` (50) Punkt 45: raport dyrektora sportowego „Mój klub na tle ligi” (zakładka „Raport” w Sztab → Personel): 12 miar
- `StatystykiZawodnika.tsx` (133) Punkty 34 i 35: statystyki zawodnika w profilu — minuty sezonu i kariery wg rozgrywek (liga, Puchar Polski, pu
- `wspolne.tsx` (102) Wspólne klocki ekranów statystyk ligowych (punkty 34/35/39/43/44/45): sekcja-karta, wiersz rankingu, iskra for

## src/ui/stroj360
- `Stroj360.tsx` (220) Strój 360° — jeden komponent do obracania CAŁEGO kompletu palcem (dotyk) albo myszą, wszędzie, gdzie gra pokaz
- `Widok360.tsx` (38) Strój 360° — warstwa React nad sceną three.js (kawałek leniwy: importowany WYŁĄCZNIE przez import() z Stroj360
- `poza360.ts` (15) Poza spoczynkowa postaci w podglądach stroju (okno 360°, obraz postaci): naturalna poza do zdjęcia stroju zami
- `scena360.ts` (733) Strój 360° — scena three.js (kawałek ładowany leniwie: Stroj360 → import("./Widok360") → ten plik).
- `typy.ts` (66) Podgląd stroju 360° — typy wspólne dla części bez three.js (Stroj360.tsx, StrojSvg) i leniwego kawałka 3D (Wid

## src/ui/szatnia
- `BlokKryzysu.tsx` (26) P66 (2.1.20): kryzys mentalny i pomoc psychologa — panel szatni (obie kariery): engine/szatnia/kryzys.
- `BlokMentoringu.tsx` (32) P59 (2.1.20): mentoring w panelu szatni (obie kariery) — engine/generatorTreningu/mentoring.
- `BlokRehabilitacji.tsx` (35) P56 (2.1.20): decyzje o leczeniu urazu — panel szatni (obie kariery): engine/rehabilitacja.
- `PanelSzatni.tsx` (142) Szatnia (łatka 2.0.1) — wspólny panel obu trybów: profil zawodnika u menedżera i zakładka „Szatnia” w karierze
- `ProsbaDoMenedzera.tsx` (45) Szatnia (łatka 2.0.1) — prośba zawodnika do gracza-menedżera (profil zawodnika). Ten sam model co w karierze z
- `PrzebiegUrazu.tsx` (82) G2-D (sesja 2): przebieg urazu i powrotu — oś etapów (leczenie → trening indywidualny → pełny trening z drużyn
- `Rozmowa3DScena.tsx` (47) Rozmowa zawodnika z trenerem w 3D (łatka 1.15) — wspólna dla kariery zawodnika (Szatnia: prośba o minuty, pozy
- `RozmowaWidok.tsx` (42) Szatnia (łatka 2.0.1) — wspólny widok rozmowy z generatora rozmów (engine/generatorRozmow): te same linie w ka

## src/ui/sztab
- `KartaSztabu.tsx` (63) Karta sztabu szkoleniowego klubu (łatka 1.15) — wspólna dla kariery zawodnika (Szatnia: „Twój sztab”), widoku
- `PersonelKlubu.tsx` (408) Ekran pełnego sztabu i personelu klubu (generatorSztabu): Ludzie (karty każdej osoby), Zadania, Umowy, Rynek (

## src/ui/taktyka
- `AsystentTaktyki.tsx` (222) Asystent trenera (generatorTaktyki) w zakładce „Taktyka”: kto decyduje przed meczem (ręcznie / asystent wybier
- `EdytorSfg.tsx` (87) Edytor stałych fragmentów (sesja 6, P32) w Taktyce: rożne (obrona strefa / indywidualne / mieszana, blok, krót
- `OdprawaRywala.tsx` (48) Odprawa przedmeczowa z danymi o rywalu (sesja 6, P39): mocne i słabe strony, wykonawcy stałych fragmentów, ost
- `TaktykaHaliPlazy.tsx` (33) Sesja 6 (2.1.20) — podstawowy ekran taktyki hali i plaży: ten sam komponent wyboru co w piłce 11-osobowej (Wyb
- `TrybyAsystenta.tsx` (59) Tryby asystenta AUTO na ekranie składu (generatorTaktyki/tryby.ts): Auto, Najmocniejszy, Rotacja, Młodzież, Po
- `WyborOpcji.tsx` (25) Wybór jednej opcji (chipy) — wspólny komponent ekranów taktyki: 11-osobowa (TaktykaPanel) oraz hala i plaża (T

## src/ui/three
- `BazaTreningowa3D.tsx` (254) Baza treningowa 3D: boiska (naturalne / sztuczne), budynek szatni, siłownia, maszty oświetleniowe, boisko akad
- `Biuro3D.tsx` (102) Biuro trenera 3D (#54) — tło menu głównego przy trwającej karierze: biurko z laptopem (herb klubu na ekranie),
- `CeremoniaMistrzostwa3D.tsx` (194) Ceremonia wręczenia pucharu za mistrzostwo ligi w 3D (generatorAwansowSpadkow): scena na murawie po ostatnim m
- `Cwiczenia3D.tsx` (225) Boisko z ćwiczeniami w 3D — wspólne dla treningu w tygodniu i rozgrzewki przedmeczowej.
- `Konferencja3D.tsx` (322) Konferencja prasowa w 3D. Scenografia wg szczebla klubu (zywePostacie/scenografiaKonferencji): sala prasowa ze
- `LosowanieUefa3D.tsx` (178) Losowanie UEFA w 3D (generatorPucharowEuropejskich): gala losowania fazy ligowej w Monako (koniec sierpnia) al
- `Mecz3D.tsx` (2424) Widok meczu w 3D: postacie biegające za akcją, piłka po torze z łukami, bramkarze, sędzia i asystenci,
- `Prezentacja3D.tsx` (138) Prezentacja nowego zawodnika w 3D: ścianka z herbem klubu, stolik z kontraktem, prezes, trener i zawodnik w ko
- `Rozmowa3D.tsx` (161) Rozmowa z zawodnikiem w gabinecie trenera (3D): biurko, okno z widokiem na boisko, tablica taktyczna, gablota
- `Stadion3DMenu.tsx` (141) Tło menu: dokładnie ta wersja stadionu 3D, która działała w aplikacji z ikony na iPhonie (wersja 2), uruchamia
- `Stadion3DWidok.tsx` (223) Stadion 3D do oglądania: w zakładce klubu (zwiedzanie: obracanie, przybliżanie, przesuwanie, gotowe ujęcia, sp
- `Szatnia3D.tsx` (417) Szatnia w przerwie meczu (3D): szafki z koszulkami i numerami, ławki pod ścianami, zawodnicy w strojach meczow
- `Trofea3D.tsx` (211) Gablota trofeów (3D) — puchary za mistrzostwa, awanse i puchary, medale za wyróżnienia, tabliczki z sezonami;
- `akcesoria3d.ts` (139) grubość 3–5 mm (przesunięcie wierzchołków), prążki frotki, połysk silikonu;
- `bandyScalone.ts` (45) Bandy reklamowe jako JEDNA siatka (1 wywołanie rysowania zamiast ~28) — wydajność telefonów.
- `bielizna3d.ts` (549) Bielizna termoaktywna i brzegi stroju na modelu piłkarza (łatka 1.6.2, zgłoszenie gracza: „termo i lajkry są n
- `brudCiala3d.ts` (43) 2.2.0 UBIÓR (G4 / LZ1, reszta): brud, krew i pot NA CIELE — skóra (kolano, łokieć, dłoń, twarz), rękawice bram
- `dachMroz.ts` (7) Dach rozsuwany (Narodowy, Bernabéu…) zasuwa się w deszcz, śnieg i mróz — mróz z pogody meczu (bez three.js: te
- `debugSilnika.ts` (74) Debug silnika 3D (tylko audyt / testy): liczniki renderu na klatkę, rejestr mikserów animacji i wykrywanie sko
- `dekoltKoszulki4k.ts` (31) Koszulka wokół dekoltu bez uskoku (grafika 4K). Gładka pierś i barki spotykały się z pasem przy szyi (obojczyk
- `detaleBoiska.ts` (66)
- `detaleStadionu.ts` (275) Detale czyniące każdy stadion INNYM — z „DNA stadionu” (haszDna("stadion:" + nazwa klubu) → losDna) i realiów
- `dlugosciStroju.ts` (27) JEDNA definicja długości elementów stroju (WSPOLNE_ZASADY §2 — właściciel: agent 4K). Inne działy (hala/plaża,
- `dopasowanieRuchu.ts` (76) Dopasowanie ruchu (lekki „motion matching”) dla klipów z generatora ruchu (scripts/silnik → ruch_cechy.json).
- `duchTrybuny.ts` (89) „Duch” projektowanej trybuny w scenie 3D: półprzezroczysta, podświetlona bryła (schodkowy przekrój rzędów, opc
- `dzieckoLod.ts` (156) 2.1.26 [postac] (sesja 5, 25.12): poziomy szczegółu DZIECKA z eskorty (osoby3d.postacDziecka) — wzorem LOD pos
- `dzwiek.ts` (111) Dźwięk meczu generowany w grze (Web Audio, bez plików): szum trybun zależny od frekwencji i akcji, przestrzenn
- `fizykaPilki.ts` (234) Fizyka piłki meczowej: tor lotu z grawitacją, oporem powietrza i efektem Magnusa (podkręcenie), kozłowanie z t
- `getrZeSkory.ts` (140) 2.1.27 [postac] (G135 cz. 5, wymóg gracza): getr postaci 4K to JEDEN jednolity kawałek materiału od kostki do
- `glos.ts` (115) Polski głos (wbudowana synteza mowy przeglądarki/telefonu). Każda postać mówi głosem swojej płci:
- `herb3d.ts` (266) HERB 3D — jeden silnik bryły herbu dla KAŻDEGO klubu (polskiego, zagranicznego, z emblematem gry) i KAŻDEJ rep
- `herb3dObraz.ts` (130) Obraz herbu dla herbu 3D (three/herb3d.ts) — TEN SAM wybór co herb w UI:
- `jakoscObrazu.ts` (117) Prototypy jakości obrazu meczu 3D — przełączane w locie (audyt mierzy przed/po w tej samej sesji, te same waru
- `kibiceZBliska.ts` (507) 2.2.0 (warunek gracza: „wszyscy na meczu wyglądają tak dobrze jak zawodnicy”): KIBICE Z BLISKA — najbliższe ka
- `klatkaKoszulki.ts` (36) 2.2.0 UBIÓR: przód koszulki nie oblepia klatki piersiowej. Siatka stroju powstała z ciała, więc pod tkaniną ry
- `klinKameryTV.ts` (73) Klin widoku kamery TV meczu (1.16): kamera stoi za schowaną trybuną przy linii bocznej (Mecz3D chowa trybunę i
- `klonMaterialu.ts` (10) Kopia materiału bez kopiowania userData przez JSON. Material.copy z three robi JSON.parse(JSON.stringify(userD
- `kolnierz3d.ts` (139) Kołnierz koszulki 3D — wspólny GLSL dla modelu piłkarza (pilkarzModel.materialStroju: mecz, okno 360°, obraz p
- `kolnierzSzyja3d.ts` (321) 2.1.18 (wymóg gracza 22.12: „kołnierzyk do szyi, bez rozcięcia — nigdy już”): PRAWDZIWY kołnierz 3D — ściągacz
- `korki3d.ts` (341) Korki 3D — prawdziwe buty piłkarskie na modelu piłkarza (pilkarzModel: mecz, podgląd stroju 360°, zdjęcie druż
- `korki4k.ts` (264) Korki postaci 4K (grafika 4K, etap 5): pięć brył buta wg kategorii linii z generatora korków (szybkość, kontro
- `koszulkaHD.ts` (404) 2.1.18 (sesja 4K, stroje): koszulka wysokopoligonowa — podział siatki stroju z przeniesieniem wag skóry i morf
- `krojKolnierza3d.ts` (91) 2.2.0 UBIÓR (UB1 g, decyzja gracza 22.12: kołnierz zawsze do szyi, bez rozcięcia i widocznej skóry): KRÓJ kołn
- `krojNapisu.ts` (32) Łatka 2.1.10 — krój napisu na plecach (nazwisko nad numerem i numer): JEDEN rysunek dla tekstury projektu stro
- `krojStroju.ts` (71) Krój stroju meczowego na modelu piłkarza (łatka 2.1.11, zgłoszenie gracza: „spodenki za krótkie — jak z lat 80
- `krokSpodenek4k.ts` (50) Krok i tył spodenek (grafika 4K). Siatka modelu to dwie rury połączone dopiero na wysokości 0,925 m — tuż pod
- `ksztaltTrybun.ts` (47) Kształt trybun stadionu do budowy 3D: prawdziwy (ręczny / z OSM) albo typowy wg pojemności, z dachami z rozbud
- `lawkaRezerwowych3d.ts` (88) Ławka rezerwowych (sesja 7): wiata z poliwęglanu na stalowych żebrach, przeszklone boki, podest, fotele w barw
- `liniiBoiska.ts` (79) Linie boiska i bramka wg Przepisu 1 (jedno źródło dla murawy PBR, tekstury trybu lekkiego, bramki 3D i audytu
- `lodKsztalt.ts` (52) Każda postać ma własną geometrię tych siatek (kolory wierzchołków), a three trzyma osobną teksturę 81 morfów n
- `lodPostaci.ts` (18) Poziom szczegółu osób poza boiskiem — osobny lekki plik: używa go też ławka hali i plaży (bez wciągania całego
- `luzneUbranie.ts` (29) 2.2.0: LUŹNE UBRANIE osób spoza boiska — spodnie, bluza i peleryna odsunięte od ciała modelu zawodnika (te sam
- `lzejszaOdziez.ts` (38) 2.2.0: krótsze listy trójkątów odzieży (odziez3d) dla służb i zamaskowanych — w kordonie i awanturze stoi ich
- `maska3d.ts` (107) 2.2.0 UBIÓR: maska ochronna na twarz (engine/generatorUbioru/maska) — skorupa z POWIERZCHNI twarzy tej osoby:
- `maszt3d.ts` (52) Maszt oświetleniowy stadionu (sesja 7): stożkowy słup stalowy (16 ścian), drabina z koszem ochronnym, podest s
- `modelPilkarza.ts` (4) Postać 4K (scripts/postac4k: generuj.py — MakeHuman/MPFB CC0, szkielet game_engine 53 kości, morfy twarzy/ciał
- `nadrukKoszulki.ts` (100) 2.3.0 — NUMER I NAZWISKO W TKANINIE. Dotąd była to płaska kartka 0,3 × 0,3 m przypięta do jednej kości kręgosł
- `nadrukKurtki.ts` (51) 2.2.0 UBIÓR (RZ1): plecy kurtki ławki — herb i nazwa klubu. Herb klubu i napisy na odzieży ławkowej to standar
- `numerPlecow.ts` (24) 2.2.0 UBIÓR: nazwisko i numer na plecach — JEDEN rysunek dla projektu kompletu, meczu, szatni i podglądów, w m
- `odziez3d.ts` (232) 2.2.0 UBIÓR: ODZIEŻ WIERZCHNIA JAKO BRYŁA — kurtka, płaszcz ławkowy, bluza, spodnie dresowe i siatkowy znaczni
- `odziez4k.ts` (337) Szafa osób na meczu (plan 9.6): ubrania cywilne i służbowe na TEJ SAMEJ postaci 4K co zawodnik. Kurtka, puchów
- `odziezSiedzaca.ts` (163) 2.2.0 UBIÓR: ODZIEŻ SIEDZĄCEGO REZERWOWEGO. Bryły z odziez3d powstają w pozycji spoczynkowej (ręce odwiedzione
- `opaskaZnaki.ts` (236) G41 (sesja 7, wzór gracza 25.12: „w tle BARWY KLUBU ORAZ HERB jako znak wodny, na wierzchu „C” i znak rozgrywe
- `opaski3d.ts` (437) P20b — opaski na ochraniacze i taśma jako PRAWDZIWA geometria (życzenie gracza: „mają odstawać od nogi jak pra
- `oprawaStadionu3d.ts` (314) OPRAWA STADIONU 3D (łatka 1.11) — rysunek planu z engine/oprawaStadionu: tablica centralna rozgrywek naprzeciw
- `osoby3d.ts` (173) OSOBY SPOZA DRUŻYN W 3D (łatka 2.1.12) — jedyne miejsce, w którym ubiór osoby (ui/ubiorOsob.ts) staje się post
- `otoczenie3d.ts` (345) Otoczenie stadionu 3D (#32): miasto (bloki z wielkiej płyty, wieżowce, ulice, park), miasteczko (bloki + domki
- `otoczenieDane.ts` (86) Dekoder prawdziwego otoczenia stadionu z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap).
- `otoczenieOsm3d.ts` (457) PRAWDZIWE otoczenie stadionu z OpenStreetMap (dane ODbL, © autorzy OpenStreetMap) — dekodowane w otoczenieDane
- `otoczenieZagraniczne.ts` (48) Wspólny punkt wejścia dla PRAWDZIWEGO otoczenia stadionów spoza polskich lig: rywale w pucharach europejskich
- `pilkaTekstura.ts` (123) TEKSTURA PIŁKI MECZOWEJ (łatka 1.11.2): wzór paneli danej piłki (engine/pilkaRozgrywek/wzory — ten sam dla mec
- `pilkaWTle.ts` (23) Wątek roboczy piłki 4K (2.2.0, PL8): zlecenia wzoru, wynik wraca bez kopiowania; po 20 s bez zleceń wątek się
- `pilkaWorkerKod.ts` (3) PLIK GENEROWANY: node scripts/pilki-rozgrywek/buduj_worker.mjs (źródło: engine/pilkaRozgrywek/pracaWTle.ts, ma
- `pilkarzModel.ts` (1550) Piłkarz 3D z Blendera (MakeHuman/MPFB, CC0): szkielet + animacje (trucht, sprint, stoi, strzał, podanie, główk
- `podeszwy4k.ts` (105) Podeszwa buta w 3D składana w grze z danych modelu (engine/generatorKorkow/podeszwaModelu): płyta z talią pod
- `pokrywaSniegu.ts` (35) Pokrywa śniegu na boisku (łatka 1.11.3, poprawka po przeglądzie zrzutów): jedna reguła dla Mecz3D, podglądów s
- `rabekKoszulki.ts` (30) 2.2.0 UBIÓR: równy rąbek koszulki w ruchu. Wagi kości przy dolnym brzegu były z siatki ciała — sąsiednie punkt
- `reakcjeTrybun3d.ts` (49) Tłum reaguje na akcję (pkt 45, sesja 7) — nowa scena meczu: emocje trybun ze zdarzeń szyny 3D (zdarzenia3d), j
- `receNaBiodrach.ts` (36) 2.2.0 UBIÓR: ręce na biodrach — nadgarstek przy boku koszulki TEJ osoby (szerokość z siatki i budowy), dłoń pł
- `receNaLawce.ts` (31) 2.2.0 UBIÓR: ręce siedzącego rezerwowego. Klip „siedzi” trzymał dłonie w powietrzu wnętrzem do góry, a w „sied
- `receOdStroju.ts` (61) 2.2.0 UBIÓR (KB5): dłonie i przedramiona nie wchodzą w koszulkę ani spodenki w ŻADNEJ pozie (bieg, kroki boczn
- `regiony3d.ts` (73) Cechy krajobrazu województw (tylko ogólne, realne): Śląsk — familoki z czerwonej cegły, hałdy i wieże szybowe
- `rekawDlugi3d.ts` (71) 2.2.0 UBIÓR: długi rękaw koszulki jednym kawałkiem i z mankietem. Siatka rękawa składa się z krótkiego rękawa
- `rekawice3d.ts` (132) 2.2.0 UBIÓR (uwaga gracza 29.12: „rękawice nie przylegają”): rękawica jako bryła na dłoni, nie kolor na skórze
- `rozlozWidownie.ts` (67) Rozmieszczenie jak na prawdziwym meczu: każde miejsce dostaje „atrakcyjność” — trybuna główna (S) pierwsza, po
- `ruchStudio.ts` (150) Klipy STUDIA RUCHU (scripts/studio-ruchu): realistyczniejsze akcje — strzały z nagrań mocap (CMU, wolna licenc
- `rynsztunek3d.ts` (76) 2.2.0: RYNSZTUNEK ODDZIAŁU PREWENCJI — kask z przyłbicą i osłoną karku, kamizelka, naramienniki, ochraniacze p
- `sedziowie3d.ts` (82) Studio sędziów w 3D: gesty z klipów STUDIA RUCHU (sygnały IFAB) i rozgrzewka zespołu sędziowskiego przed wyjśc
- `siatkaBramki.ts` (125) Siatki bramkowe 3D: wzór oczek (kwadratowe, rombowe, heksagonalne „plaster miodu”, gruba linka), kolor (biała,
- `siatkaReakcja.ts` (69) Siatka bramki reagująca na gol (łatka 1.11): zamiast drgania CAŁEJ siatki obu bramek (skala x) — lokalny worek
- `siatkaTkanina.ts` (305) Siatka bramki jako TKANINA (sesja 4, mechanizm wspólny: mecz 11 × 11, hale, plaża — każda bramka z `siatkaNaBr
- `silnikSymulacja3d.ts` (62) Haki 3D dla danych z engine/silnikSymulacja (moduł NIE modyfikuje Mecz3D.tsx — właściciel sceny podpina je w k
- `skarpety3d.ts` (125) Skarpety antypoślizgowe (grip socks) pod getrem ciętym nad kostką — łatka 1.4 (zgłoszenie gracza: „Brak skarpe
- `skoraJednolita.ts` (187) Jednolita skóra postaci (łatka 1.6, zgłoszenie gracza: skóra nogi w dwóch odcieniach — uda jaśniejsze, łydka n
- `skoraKolana.ts` (103) 2.1.27 [postac] (G135 cz. 4, „jeden zawodnik do końca”): zagęszczenie skóry kolana postaci 4K.
- `skoraUda.ts` (42) 2.2.0 UBIÓR: pas uda pod nogawką (część „Lajkry”, od 0,62 m) ma być tą samą skórą co noga niżej. Model jest ta
- `sponsorzyStadionu3d.ts` (211) SPONSORZY WIDOCZNI NA STADIONIE (3D) — po podpisaniu umowy, znikają po jej wygaśnięciu. Co i gdzie — engine/re
- `sprzatanie.ts` (48) Sprzątanie scen 3D: zwolnienie pamięci GPU (geometrie, materiały, tekstury, render targety) i kontekstu WebGL.
- `sprzet3d.ts` (273) P21 — SPRZĘT Z KREATORA NA MODELU 3D (zakładka „Sprzęt” edytora wyglądu): koszulka w spodenkach / na wierzchu,
- `sprzetRealizacji3d.ts` (91) SPRZĘT REALIZACJI TV PRZY BOISKU (sesja 7, G7.19) — kamery na statywach, skrzynie transportowe i szpule kabli,
- `sprzetSedziego3d.ts` (81) 2.2.0 UBIÓR (SE1): SPRZĘT SĘDZIEGO NA POSTACI — zegarek (u głównego dwa), gwizdek na palcu, zestaw słuchawkowy
- `srodkiPirotechniczne3d.ts` (102) 2.2.0 (polecenie gracza 29.12): ŚRODKI PIROTECHNICZNE W DŁONI — sam obraz: raca ręczna, świeca dymna, strobosk
- `stadion3d.ts` (1161) Stadion 3D budowany z danych klubu (Three.js): murawa z pasami koszenia, linie, bramki z siatkami, trybuny wg
- `stroj3d.ts` (338) Stroje 3D (studio graficzne): komplet meczowy jako zdjęcie produktowe „na niewidzialnym manekinie” — koszulka,
- `strojDaleki3d.ts` (20) 2.2.0 UBIÓR: strój na planie średnim i dalekim (kamera TV) z tymi samymi szczegółami co z bliska: fałdy koszul
- `strojFaldy4k.ts` (61) Fałdy i luźniejsza sylwetka stroju postaci 4K wg linii napięcia tkaniny (grafika 4K, etap 5) — zamiast gładkie
- `strojGladki4k.ts` (336) Strój bez odbicia ciała pod spodem, równe podwinięcie i długość spodenek (grafika 4K, etap 5).
- `strojSedziego3d.ts` (109) Warstwa 3D strojów sędziów (studio sędziów, engine/generatorSedziow/stroje.ts) — OSOBNY plik, żeby nie ruszać
- `sylwetka3d.ts` (228) Sylwetka 3D z prawdziwej budowy ciała (engine/budowa.ts → budowaOsoby: wzrost cm, waga kg, BMI, somatotyp, sze
- `szalikKibica3d.ts` (40) 2.2.0: szalik kibica z bliska — dzianina z grubością, zagięciami, frędzlami i wzorem w barwach klubu. Wymiary
- `tatuaze3d.ts` (237) Tatuaże na przedramionach modelu 3D (pole ParametryTwarzy.tatuaze: 1 — jedna ręka, 2 — obie; dziś tylko z dany
- `teksturaLogo.ts` (44) Znak marki jako tekstura alfa (1.6.3): logo z generatora (ui/logoSponsora, układ „znak”, biały, bez tła) — kol
- `trofeumProceduralne.ts` (117) Paczka P3 (pkt 49) — bryła 3D trofeum z projektu silnika (engine/projektyTrofeow): korpus obrotowy (Lathe) wg
- `trybuny3d.ts` (1042) Trybuny 3D budowane z przekrojów „ciągniętych" po prostej (trybuna) albo po łuku (narożnik, łuk za bramką przy
- `tuleja3d.ts` (102) 2.2.0 UBIÓR (zasada gracza 29.12: „każdy element przylega do ciała tak jak w rzeczywistości”): wspólne narzędz
- `twarz3d.ts` (1148) Portrety 3D renderowane w przeglądarce: jedna głowa z Blendera (MakeHuman/MPFB, CC0) z ~70 morfami (kształt tw
- `twarzModelu.ts` (930) Twarz modeli postaci w scenach 3D (PILKARZ_GLB / CYWIL_GLB): te same parametry co portret 3D (twarzParametry.t
- `twarzParametry.ts` (607) Parametry twarzy osoby (deterministyczne z nazwiska): kształt twarzy (wagi morfów), karnacja, włosy, zarost, b
- `twarzSkora4k.ts` (145) Skóra twarzy postaci 4K z map (grafika 4K, etap 3) — zamiast plam malowanych wzorami: rozkład barwników skóry
- `ubiorStadionuMeczu.ts` (186) UBIÓR STADIONU MECZU (sesja 7) — wszystko, co scena meczu zakłada na stadion wg rozgrywek, w JEDNYM miejscu dl
- `ukladPiersi.ts` (98) Układ przodu koszulki 3D (metry siatki piłkarza, przodem do +Z; lewa pierś zawodnika = +x): herb, producent, s
- `wagiBarku.ts` (18) 2.2.0 UBIÓR: bark koszulki bez plamki i dziurki. Na szwie rękawa z tułowiem sąsiednie wierzchołki miały skokow
- `warunkiWidoku.ts` (38) Warunki widoku stadionu 3D poza meczem (zakładka klubu „Stadion z lotu ptaka”, tło menu): pora roku i aura
- `wierzchLod.ts` (23) 2.2.0: wierzch (znacznik, bluza, kurtka) na planach średnim i dalekim. nalozWierzch podmienia materiał tylko s
- `wyglad3d2110.ts` (1330) Łatka 2.1.10 — wygląd i sprzęt z kreatora na modelu 3D (woła sprzet3d.nalozSprzetOsoby — mecz, szatnia, rozmow
- `wzorStroju.ts` (507) Projekt graficzny stroju (płótno 2D) — wspólny dla strojów 3D (stroj3d.ts) i koszulki na portretach 3D (twarz3
- `zamaskowani3d.ts` (54) 2.2.0 (życzenie gracza 29.12: „jak Batman” → prawdziwi ludzie): ZAMASKOWANI z pirotechniki i zadymy — zwykły c
- `zasobyBlender.ts` (150) Zasoby 3D z Blendera wspólne dla całej gry (mecz, rozgrzewka, baza treningowa, widok stadionu w menu, prezenta
- `zawodnik3d.ts` (320) Zawodnik 3D z przegubami (biodra, kolana, ramiona) — animacja biegu, strzału, wślizgu, rzutu bramkarza i ciesz
- `zdarzenia3d.ts` (51) ZDARZENIA MECZU 3D (łatka 1.8) — jedna szyna zdarzeń widoku meczu 3D: kopnięcia w chwili kontaktu stopy z piłk
- `zdzbla3d.ts` (104) Źdźbła trawy 3D w zbliżeniach (pkt 29, sesja 7): przy niskiej, bliskiej kamerze (powtórki, kamera przy linii,
- `zdzbla4k.ts` (99) Źdźbła trawy 3D w zbliżeniach (grafika 4K, etap 2): przy niskiej, bliskiej kamerze z murawy wyrastają prawdziw

## src/ui/three/mechanika
- `bramkarz.ts` (77) Bramkarz w meczu 3D (łatka 1.11.1): ustawienie względem piłki (na dwusiecznej kąta między piłką a słupkami, od
- `formacja.ts` (9) Sloty formacji w 3D (przeniesione z Mecz3D.tsx w łatce 1.11.1, bez zmian wartości — wspólne dla sceny i tester
- `kontaktPrzyPilce.ts` (36) Ruch w scenie. Decyzje o zdarzeniach i wyniku pozostają w jednym silniku obu karier.
- `los.ts` (20) Deterministyczny „los” mechaniki meczu 3D (łatka 1.11.1): skrót z klucza (mecz, minuta, odcinek, zawodnik) zam
- `plan.ts` (174) Plan minuty w 3D (łatka 1.11.1) — JEDNO źródło tego, co widać na boisku w danej minucie, liczone z wyniku symu
- `pojedynki.ts` (46) Zderzenia i walka o piłkę w meczu 3D (łatka 1.11.1): rodzaj pojedynku przy odbiorze piłki (przechwyt podania,
- `taktyka.ts` (59) Taktyka widoczna na boisku (łatka 1.11.1): z ustawień drużyny — gracza (StanGry.taktyka) albo trenera AI (char
- `ustawienie.ts` (127) Zachowanie zawodników bez piłki (łatka 1.11.1): ustawienie w formacji, blok w obronie (linia obrony, kompaktow

## src/ui/three/miniMiasto
- `scena3d.ts` (370) MINI-MIASTO 3D wokół stadionu (plan: engine/miniMiasto) — bramy i kołowroty, kasy, parkingi z autami, budki z

## src/ui/three/osrodek
- `Osrodek3D.tsx` (121) Podgląd 3D ośrodka treningowego (Klub → „Ośrodek treningowy”): scena z planu engine/osrodek (boiska, budynki,
- `PodgladSiatki3D.tsx` (59) Podgląd 3D bramki z siatką (Murawa → Koszenie → „Siatki bramkowe”): ta sama budowa siatki co na stadionie
- `scenaOsrodka.ts` (288) Scena 3D ośrodka treningowego z planu engine/osrodek (planOsrodka): boiska z liniami i liniami małych gier, br

## src/ui/three/otoczenie
- `bryly.ts` (90) Zbieracz geometrii (niezindeksowane trójkąty, płaskie normalne, kolory wierzchołków) z atrybutami wzoru elewac
- `budynki3d.ts` (182) Bryły budynków z planu: ściany z wzorem elewacji (shader), dachy dwuspadowe, kopertowe, namiotowe, jednospadow
- `geom.ts` (81) Geometria 2D (płaszczyzna x–z, metry, układ boiska): wielokąty, prostokąty opisane, rzuty na drogi.
- `index.ts` (88) GENERATOR OTOCZENIA 3D stadionu (rozwinięcie wokół obiektu) zasilany danymi OpenStreetMap (© autorzy OSM, ODbL
- `los.ts` (23) Deterministyczne losowanie generatora otoczenia: wszystko wynika z klucza klubu (nazwa) i położenia obiektu,
- `materialy.ts` (141) Materiały generatora otoczenia: elewacje rysowane PROCEDURALNIE w shaderze (bez tekstur — okna, firanki, ramy,
- `obiekty.ts` (142) Obiekty małej architektury i ruchome: płoty (sztachety, siatka, przęsła z klinkierowymi słupkami, panele, desk
- `plan.ts` (570) PLAN otoczenia stadionu (bez three.js — czyste dane, testowalne w CLI): z danych OpenStreetMap (budynki, drogi
- `pora.ts` (75) Pora roku, pogoda i pora dnia → parametry wyglądu otoczenia (bez three.js — testowalne w CLI).
- `roslinnosc.ts` (102) Drzewa: impostory z atlasu Blendera (brzoza, klon, wierzba, sosna, świerk) jako JEDNA siatka instancji dla wsz
- `szyldy.ts` (62) Szyldy sklepów i punktów usługowych — WYMYŚLONE (żadnych prawdziwych sieci handlowych), kompozycyjnie z ziarna
- `szyldy3d.ts` (36) Szyldy sklepów, remiz i hurtowni: wspólny atlas na płótnie (napis + podpis, kolory tablicy), jedna siatka na w
- `teren.ts` (212) Teren: siatka gruntu z kolorami wierzchołków (pola w pasy z uprawą zależną od miesiąca, łąki, trawniki i ogród

## src/ui/three/otoczenieMeczu
- `akcjeKibicow.ts` (217) AKCJE KIBICÓW W TRAKCIE MECZU (2.2.0) — przeniesione 1:1 ze starej sceny Mecz3D dla nowej (otoczenieNowejSceny
- `flagiKibicow.ts` (91) OTOCZENIE MECZU 3D — flagi kibiców (wydzielone 1:1 ze starej sceny three/Mecz3D, 2.1.24): jedna flaga (płótno
- `index.ts` (6) OTOCZENIE MECZU 3D (Mecz3D): plan osób i zachowań wokół boiska wg szczebla, reżyser reakcji trybun, ławka, rek
- `kartoniada3d.ts` (54) 2.2.0: kartoniada z ludzi — każdy widz w młynie trzyma nad głową jeden karton, kolor wynika z jego miejsca (da
- `lawka.ts` (12) OTOCZENIE MECZU 3D — ławka (czysty moduł). Nakłada się na generator ubioru (engine/generatorUbioru.wierzchReze
- `oprawyKibicow.ts` (96) OTOCZENIE MECZU 3D — oprawy kibiców (wydzielone 1:1 ze starej sceny three/Mecz3D, 2.1.24): płótno oprawy (sekt
- `plan.ts` (145) OTOCZENIE MECZU 3D — plan osób i zachowań wokół boiska wg SZCZEBLA (czysty moduł, bez three.js, deterministycz
- `plotnaMlyna.ts` (193) OTOCZENIE MECZU 3D — oflagowanie młyna i klatki gości (2.2.0, etap 1): ciągła ściana różnych płócien na balust
- `rezyserTrybun.ts` (141) REŻYSER TRYBUN — reakcje publiki na przebieg meczu na żywo (czysty moduł, bez three.js; deterministyczny z zia
- `sceneria3d.ts` (134) OTOCZENIE MECZU 3D — rekwizyty przy boisku (three.js, tanie: instancje, po jednym wywołaniu rysowania na rodza
- `sektorowka3d.ts` (48) OTOCZENIE MECZU 3D — SEKTORÓWKA jako tkanina (2.2.0): płótno oprawy z generatora (zasoby/oprawaRender — projek
- `sylwetkiOsob.ts` (67) OTOCZENIE MECZU 3D — ludzie poza boiskiem jako sylwetki w instancjach (2.1.24, budżet telefonu): te same bryły

## src/ui/three/otoczenieNowejSceny
- `gps.ts` (20) 2.1.26: kamizelka GPS zawodników w nowej scenie MeczGrany3D — PODŁĄCZONE z gotowych modułów starej sceny Mecz3
- `index.ts` (179) OTOCZENIE NOWEJ SCENY MECZU (2.1.24, sesja 7) — to, co miała stara scena three/Mecz3D, a nie ma nowa mecz3d/Me
- `ludzie.ts` (418) OTOCZENIE NOWEJ SCENY — ludzie poza boiskiem (ławki, sztab, służby, media, podający, gniazdowy) i wspólne dane

## src/ui/three/pogodaSwiatlo
- `index.ts` (137) STUDIO POGODY I ŚWIATŁA — punkt wejścia dla scen 3D (mecz: Mecz3D, tło menu: Stadion3DMenu).
- `niebo.ts` (145) Niebo studia pogody i światła: kopuła wokół kamery (1 wywołanie, rysowana na dalekiej płaszczyźnie po bryłach
- `opady.ts` (144) Opady studia pogody i światła — całość liczona w shaderach (bufory statyczne, czas i kamera jako uniformy, 1 w
- `paraZUst.ts` (72) Para z ust przy chłodzie (pkt 17, sesja 7): obłoczki oddechu zawodników i sędziów. Widoczne przy temperaturze
- `plan.ts` (213) STUDIO POGODY I ŚWIATŁA — plan sceny (czysta logika, bez WebGL): z DATY GRY, godziny meczu, położenia miasta k
- `sezon3d.ts` (239) PORY ROKU W 3D — warstwa studia pogody i światła (mechanizm pogody: engine/pogoda → sezonSceny):
- `smugiJupiterow.ts` (50) Smugi światła jupiterów (pkt 18, sesja 7): rozproszenie światła reflektorów w zawieszonych kroplach — widoczne
- `wiatr.ts` (68) Wiatr studia pogody i światła: jedna siła (km/h z generatora pogody) i kierunek (DNA dnia) dla całej sceny —

## src/ui/three/postac4k
- `buty4k.ts` (60) Postać 4K (sesja 5, 2.1.20): dwa rodzaje korków na nowym ciele — niski (kołnierz pod kostką, nad butem widać s
- `dzianina4k.ts` (68) Dzianina czapki zimowej 4K (sesja 5, agent F): splot generowany w grze (bez plików, offline, identyczny na każ
- `liniaWlosow4k.ts` (57) Linia włosów i boki postaci 4K jako MASKA Z ZANIKANIEM wypalona w Blenderze (sesja 5): gęste pojedyncze włoski
- `skora4k.ts` (113) Skóra 4K postaci (sesja 5, E2): mikrostruktura skóry — pory, drobne bruzdy i nierówności naskórka — jako kafel

## src/ui/three/realizm3d
- `PowtorkaSkrotu3D.tsx` (50) Powtórka 3D skrótu z zapisanego meczu (Terminarz → Analiza meczu → „🎬 3D”): nowa scena meczu (MeczGrany3D, ses
- `cieszynki.ts` (29) GENERATOR CIESZYNEK — plan radości po golu z DNA strzelca (firmowa cieszynka ze stylu postaci) i z sytuacji me
- `eskorta3d.ts` (56) Dzieci wyprowadzające piłkarzy (eskorta / „player escorts”) przy wyjściu z tunelu — w Ekstraklasie, I i II lid
- `lawkaMeczu3d.ts` (47) Ławka rezerwowych w meczu 3D: siedziska pod siedzącymi rezerwowymi i sztabem medycznym.
- `losowanie3d.ts` (112) Losowanie stron przed meczem w kole środkowym (Przepis 8.1 IFAB; dane z silnika: engine/kapitanowie.losowanieK
- `operatorTV.ts` (104) Operator kamery głównej transmisji (#56) — czysty moduł (bez three.js), testowany w scripts/dodatkowy-realizm.
- `powitanieSpikera.ts` (22) Powitanie spikera zawodów przy wyjściu drużyn — wspólne dla starej sceny (three/Mecz3D, blok „spiker zawodów”)
- `profilLod.ts` (77) GENERATOR PROFILU LOD — poziom szczegółów sceny meczu wg urządzenia (iPhone / Android / iPad / komputer), auto
- `stylGry.ts` (85) Styl gry zawodnika widoczny w 3D — z umiejętności szczegółowych (engine/umiejetnosci: dryb, podK/podD, wizja,
- `ujeciaTV.ts` (30) GENERATOR UJĘĆ TV — zestaw kamer powtórki gola jak u realizatora transmisji. Czysty moduł (bez three.js): Mecz
- `wyjscieDruzyn.ts` (25) Wyjście drużyn z tunelu — wspólne kawałki starej sceny (three/Mecz3D) i nowej (mecz3d/przedmecz), przeniesione
- `zaslonySponsorow.ts` (14) Zasłonięte logo sponsora na stroju w meczu UEFA na wyjeździe w kraju z zakazem branży (generatorSponsorow.zasl

## src/ui/three/renderer
- `UstawieniaRenderera.tsx` (63) Ustawienia → Grafika: przełącznik diagnostyczny silnika grafiki 3D (Automatycznie / WebGPU / WebGL) i licznik
- `licznikFps.ts` (53) Licznik klatek na ekranie (diagnostyka dla gracza: Więcej → Ustawienia → Grafika → „Licznik klatek”).
- `opisDiagnostyki.ts` (39) Ludzkie opisy diagnostyki silnika 3D (Ustawienia → Grafika). Czyste funkcje — bez React i three.js,
- `portyPostaci.ts` (1032) P16 (pkt 61.2/4) — PORTY TSL POSTACI: skóra i twarz, strój (wzór pasy/rękawy, projekt kompletu, kołnierz), get
- `portyTSL.ts` (82) Porty TSL (materiały węzłowe WebGPU) naszych shaderów GLSL. Moduł ładowany TYLKO razem z three/webgpu (leniwie
- `scenaZywa.ts` (164) SCENA ŻYWA (P9, pkt 61) — jedno uruchomienie sceny 3D poza nagłówkiem: hub klubu (biuro), stadion klubu, szatn
- `ustawienia.ts` (55) Ustawienia wyboru renderera 3D (WebGPU / WebGL) — BEZ importu three.js, żeby ekran ustawień i licznik FPS
- `utworzRenderer.ts` (282) WSPÓLNA FABRYKA RENDERERA 3D: WebGPU tam, gdzie jest (iPhone z iOS 26 / Safari 26, Chrome i Edge na komputerze
- `webgpuModul.ts` (104) Część fabryki renderera ładowana leniwie (osobna paczka razem z three/webgpu, ~820 kB min.) — tylko gdy wybran
- `zgodnosc.ts` (100) Zgodność sceny z WebGPU (three.js r170, WebGPURenderer z backendem WebGPU).

## src/ui/three/ruch3d
- `dopasowanieRuchu.ts` (56) Silnik ruchu 1.7 — dopasowanie ruchu (lekki „motion matching”): przy wejściu w akcję i przy powrocie do biegu
- `lustroKlipow.ts` (100) Silnik ruchu 1.7 — lustrzane KLIPY zamiast lustra całej postaci (korzen.scale.x = −1).
- `pedCiala.ts` (49) Silnik ruchu 1.7 — pęd całego ciała w akcjach z kontaktem z murawą (wślizg, upadek po faulu). Klipy są „w miej
- `sledzenie.ts` (28) SILNIK RUCHU 1.7 — śledzenie wybranego zawodnika (wspólny moduł meczu oglądanego w karierze menedżera i karier
- `sterowanie.ts` (104) SILNIK RUCHU 1.7 — sterowanie zawodnikiem między celem z symulacji a postacią 3D (czysty moduł, bez three.js).

## src/ui/three/tv
- `cienStop.ts` (24) Cień kontaktowy pod butami i ciałem przy murawie (grafika 4K): okluzja liczona wprost w shaderze murawy i źdźb
- `cienieMiekkie.ts` (111) Cienie sceny meczu (grafika 4K, etap 1):
- `kompozytorTV.ts` (273) Łańcuch obrazu meczu 3D (grafika 4K, etap 1) — jeden przebieg sceny i kilka tanich przebiegów ekranowych zamia
- `obiektywTV.ts` (178) „Obiektyw TV” — jeden przebieg końcowy po mapowaniu tonów (OutputPass), w przestrzeni ekranu (sRGB):
- `oswietlenieTV.ts` (203) Oświetlenie fizyczne meczu jak w transmisji: słońce z daty gry i godziny meczu (azymut, wysokość, barwa, zachm
- `paraZUst.ts` (59) Para z ust w chłodzie (temperatura z daty gry i godziny meczu — slonce.ts → temperaturaMeczu, nie z zegara tel
- `slonce.ts` (76) Słońce, pora dnia i temperatura meczu — z DATY GRY (dzisiaj(s).data), godziny meczu i położenia stadionu, nigd
- `studio.ts` (45) Uchwyt STUDIA OBRAZU MECZU (scripts/studio-meczu) — w zwykłej grze nieaktywny. Włącza się, gdy przed startem a

## src/ui/three/twarzMeczu
- `emocjeMeczu.ts` (180) TWARZ W MECZU — czysta logika (bez three.js): emocje meczowe, rzut mimiki na morfy modelu, mruganie, wzrok, LO
- `galkiOczne.ts` (83) G50 (sesja 5): RUCH GAŁEK OCZNYCH postaci 4K — wzrok, sakkady i mikrosakkady z twarzZywa (krokWzroku) widoczne
- `ksztaltBrwi.ts` (17) Kształt brwi osoby — jedna formuła dla postaci 3D (twarzSkora4k), portretu z menu (twarz3d) i sprawdzianu podo
- `ksztaltTwarzy4k.ts` (228) Grafika 4K — kształt twarzy modelu według miar prawdziwych ludzi i światło z kształtu osoby.
- `oslonaOka.ts` (45) Osłona oka 4K: oko leży w oczodole, za powieką, rzęsami i łukiem brwiowym. Bez tego w dziennym świetle meczu s
- `przebiegEmocji.ts` (128) PRZEBIEG EMOCJI W CZASIE (E5, ujęcia W1/W2/W4) — czysta logika (bez three.js), jedno źródło dla symulacji i me
- `twarzZywa.ts` (331) TWARZ ŻYWA — dopracowanie twarzy modeli 3D (mecz, ławka, sędziowie, trenerzy; też rozmowy i zdjęcie drużyny):
- `usta4k.ts` (137) Wnętrze ust postaci 4K: korony zębów, dziąsło, język, ciemna jama, poprawione miny ust.
- `wypiekTwarzy.ts` (70) Twarz na dalszych planach (ławka, boisko z kamery TV, sędzia w tle) taka sama jak z bliska: barwa skóry, brwi,
- `zblizeniaTwarzy.ts` (53) ZBLIŻENIA TWARZY w realizacji TV meczu: półzbliżenie „głowa i klatka piersiowa” (teleobiektyw ~28°, kamera ≥ 3

## src/ui/three/wlosy
- `fryzKrotka.ts` (49) Krótkie i średnie fryzury (krótko, dłuższa góra, undercut, zaczesane, z przedziałkiem, grzywka, pixie) jako ze
- `karty.ts` (651) Karty włosów (hair cards) generowane proceduralnie na skórze głowy portretowej (MakeHuman/MPFB, CC0) — własny
- `lokiMasa.ts` (28) Zwarta masa loków (afro, kręcone) na głowie postaci 4K: tekstura wysokości włosów, kafelkowana bez szwu, liczo
- `material4k.ts` (73) Materiał włosów postaci 4K (grafika 4K, etap 4): karty z atlasem pojedynczych pasm (scripts/postac4k/wlosy_atl
- `tekstura.ts` (62) Atlas pasm włosów (karty z alfą) rysowany w przeglądarce na płótnie — własny, deterministyczny, 0 bajtów w pac
- `wlosyModelu.ts` (265) Karty włosów na modelach postaci w scenach 3D (mecz, szatnia, konferencja, rozmowa…) — ta sama fryzura co na p

## src/ui/three/zasoby
- `blachaTrapezDane.ts` (6) Profil blachy trapezowej spodu dachów trybun: ambientCG CorrugatedSteel009 (CC0 — LICENCJE/MAPA.md), 256 × 4 p
- `cywil.ts` (3) Postać w kurtce i długich spodniach (Blender + MakeHuman/MPFB, CC0) — policja, ochrona, sztab, trenerzy. Gener
- `detale.ts` (4) Detale stadionów i otoczenia z Blendera (kontener szatni, wiata, budka spikera, bufet, grill, tablice, zegar,
- `fasady.ts` (4) Atlas elewacji budynków (Blender, Cycles): blok z wielkiej płyty, dom z tynkiem, cegła, blacha falista; alfa =
- `flagaKraju3d.ts` (48) „czerwony prostokąt z białym”) flaga państwowa z danych gry (engine/reprezentacjeZagraniczne → flagaSvg: wekto
- `flagi.ts` (73) Rekwizyty kibiców w barwach klubu: flagi na drzewcach (łopoczące — 4 klatki z atlasu, każda z inną fazą i temp
- `flagiDane.ts` (5) Rekwizyty kibiców (generator scripts/generatory/flagi.py): maski do barwienia R cień, G barwa 1, B barwa 2, A
- `glowa3d.ts` (7) Głowa 3D (Blender + MakeHuman/MPFB, zasoby CC0; mimika: MakeHuman faceunits01, CC0) — siatka z morfami twarzy
- `kibic3d.ts` (350) Kibic 3D (bliski poziom szczegółu tłumu): prosta bryła z ok. 200 trójkątów — buty, łydki, uda, biodra, tułów (
- `kibic4kDane.ts` (6) Dalszy kibic (tłum) z modelu zawodnika — PLIK WYGENEROWANY: node scripts/kibice3d/zrzuty.mjs --cialo
- `kibicDalekiDane.ts` (3) Daleki kibic: trójkąty (Uint16, base64) na wierzchołkach bryły 4K — generuje scripts/kibice3d/daleki.ts
- `kibicModelDane.ts` (3) PLIK WYGENEROWANY: node scripts/kibice3d/zrzuty.mjs --indeksy (listy trójkątów części modelu zawodnika dla kib
- `kibice.ts` (5) Atlas kibiców wyrenderowany w Blenderze (MakeHuman/MPFB, CC0): 64 osób + maska ubrania — generowane skryptem.
- `konstrukcje.ts` (4) Tekstury konstrukcji trybun z Blendera (beton z zaciekami, blacha falista dachów) — skala szarości, generowane
- `konstrukcjePHDane.ts` (5) Beton i blacha trybun: baza z Blendera (konstrukcje.ts) + detal Poly Haven (CC0 — LICENCJE/MAPA.md), 512 px, s
- `korkiDane.ts` (7) Wygenerowane przez scripts/postac4k/korki_pakuj.py (projekt buta: korki_model.py) — nie edytować ręcznie.
- `korkiMapyDane.ts` (4) Wygenerowane przez scripts/postac4k/korki_pakuj.py (projekt buta: korki_model.py) — nie edytować ręcznie.
- `krzesla.ts` (3) Tekstura rzędów krzesełek na stopniach trybuny (render z Blendera, odcienie szarości — barwę daje kolor sektor
- `liniaWlosowDane.ts` (7) Maski linii włosów i boków postaci 4K — wypalone w Blenderze z pojedynczych włosków (scripts/postac4k/liniaWlo
- `malowanaFlagaKadry.ts` (15) Biało-czerwone płachty kibiców reprezentacji (2.2.0): układ pól z engine/trybunyKibicow/wzoryKadry, napis w od
- `malowanaScena.ts` (116) MALOWANA SCENA OPRAWY (2.2.0): płachta wygląda jak robota kibiców, nie jak naklejki. Wzór techniki: rysunek pr
- `malowaneMotywy.ts` (111) Motywy opraw „malowane pędzlem” (2.2.0; zakaz emoji na płótnach): własny rysunek z krzywych — ciemny kontur, d
- `malowaneMotywyKlubow.ts` (64) Rysunki do opraw klubowych (2.2.0): przydomki, herby miast i ich znaki rozpoznawcze — lista i źródła w engine/
- `malowanyOrzel.ts` (33) Orły na oprawy kibiców reprezentacji (2.2.0): osiem póz oprócz orła w koronie z malowaneMotywy. Własny rysunek
- `medale.ts` (3) Medale z Blendera (złoty/srebrny/brązowy, wstążka barwiona w grze) — generowane skryptem.
- `murawa.ts` (336) Murawa PBR: materiał boiska (i trawy wokół) liczony w shaderze z kafelkowalnych map (scripts/generatory/murawa
- `murawa4k.ts` (162) Murawa scen meczu (grafika 4K, etap 2): ten sam stan boiska co zasoby/murawa.ts (wspólne uniformy: poziom ligi
- `murawa4kDane.ts` (7) Murawa 4K (generator scripts/generatory/murawa_blender.py + murawa_pakuj.py): darń z własnych źdźbeł 3D wypalo
- `murawaDane.ts` (10) Murawa PBR (generator scripts/generatory/murawa.py): darń na poziomie źdźbeł 2048 px — 4K (R jasność, G zeschn
- `naTrybunie.ts` (48) Ustawianie płaskich rekwizytów kibiców (sektorówki, transparenty) NA trybunie — na kibicach, przodem do boiska
- `niebaHdri.ts` (39) Mapa otoczenia (odbicia strojów, piłki, band; oświetlenie otoczenia PBR) z prawdziwego nieba HDRI — Poly Haven
- `niebaHdriDane.ts` (9) Niebo HDRI (Poly Haven, CC0 — https://polyhaven.com/license), płaskie RGBE 256×128 w base64.
- `obiekty.ts` (3) Obiekty stadionowe z Blendera (maszt oświetleniowy 30 m z 12 naświetlaczami, ławka rezerwowych z wiatą) — gene
- `oprawaRender.ts` (201) Rysowanie opraw z generatora kibiców (engine/generatorKibicow → OprawaGen.render, format wersja 1):
- `otoczenie.ts` (6) Otoczenie stadionów z Blendera: drzewa (Sapling Tree Gen: brzoza, klon, wierzba, sosna, świerk — impostory) i
- `pilka.ts` (3) Tekstura piłki meczowej (wzór własny gry, wypalony w Blenderze) — generowane skryptem.
- `pilkaMaska.ts` (3) Maska wzoru piłki z Blendera (R = pas 1, G = pas 2, B = szwy paneli) — barwy nadaje piłka danych rozgrywek. Ge
- `planszeBand.ts` (34) Plansze band, które NIE są markami sponsorów (engine/reklamyStadionu/bandyTV: kodujPlansze) — rozgrywki w ich
- `race.ts` (185) Race kibiców (pirotechnika): miękki, migoczący blask płomienia (tekstura z alfą, mieszanie addytywne, mały roz
- `reklamy.ts` (210) Bandy reklamowe z atlasu wygenerowanego skryptem scripts/generatory/reklamy.py: każda fikcyjna marka (SPONSORZ
- `reklamyDane.ts` (10) Bandy reklamowe fikcyjnych sponsorów (generator scripts/generatory/reklamy.py): atlas 4×20 tablic 1024×128 px
- `ruchStudioKlipy.ts` (10) Klipy ruchu ze studia ruchu (scripts/studio-ruchu): mocap CMU (mocap.cs.cmu.edu, NSF EIA-0196217) przeniesiony
- `sponsorKlubu.ts` (18) Sponsor na piersi koszulki: klub gracza — prawdziwy sponsor główny z umowy; pozostałe kluby — stała (z nazwy k
- `strojFaldyDane.ts` (7) Fałdy i sylwetka stroju postaci 4K (grafika 4K, etap 5): scripts/postac4k/tkanina_symulacja.py (gęsta siatka),
- `tkaniny.ts` (258) Tkaniny strojów: nakłada na materiał koszulki / spodenek / getrów wygenerowane mapy (scripts/generatory/tkanin
- `tkaninyCywilne.ts` (112) TKANINY CYWILNE (P9 r2, pkt 61) — faktura ubrań osób spoza boiska: garnitur prezesa / rzecznika / dziennikarza
- `tkaninyDane.ts` (15) Tkaniny strojów (generator scripts/generatory/tkaniny.py): mapy normalnych i ORM (R okluzja, G szorstkość, B f
- `trawa.ts` (3) Faktura źdźbeł trawy z Blendera (mapa wysokości, widok z góry) — generowane skryptem.
- `trofea.ts` (4) Trofea polskiej piłki z Blendera (sylwetki wg opisów/zdjęć, bez logo; brakujące — zaprojektowane) — generowane
- `twarzSkora4kDane.ts` (11) Mapy skóry twarzy postaci 4K (grafika 4K, etap 3) — generatory: scripts/postac4k/skora_twarzy.py, wloski_twarz
- `twarzeTlumuDane.ts` (3) PLIK WYGENEROWANY: node scripts/kibice3d/zrzuty.mjs --twarze (24 osoby z modelu gry × przód, bok, tył)
- `ubiorKibicow.ts` (220) UBIÓR KIBICÓW NA TRYBUNACH (sylwetki z atlasu + kibice 3D z bliska — ten sam człowiek, ten sam strój w obu LOD
- `ukladOprawy.ts` (77) Zgłoszenie: na oprawie Widzewa koło motywu zakrywało napis. Przyczyna: generator (engine/generatorKibicow/opra
- `wlosy3d.ts` (5) Fryzury 3D (proxy włosów MakeHuman, CC0) do portretów — wygenerowane skryptem t3d/wlosy.py + pakuj_wlosy.py, n
- `wlosyAtlasDane.ts` (3) Atlas pasm włosów postaci 4K (grafika 4K, etap 4): scripts/postac4k/wlosy_atlas.py — własny generator. Plik ge

## src/ui/three/zwiedzanie
- `PanelZwiedzania.tsx` (87) Zwiedzanie stadionu: przyciski na podglądzie 3D — przybliż / oddal / reset, pełny ekran, pora dnia, spacer
- `detaleZblizenia.ts` (121) Zwiedzanie stadionu: szczegóły dociągane dopiero przy zbliżeniu (poziom szczegółów — LOD), żeby z daleka iPhon
- `index.ts` (82) Zwiedzanie stadionu w podglądzie (zakładka klubu „Stadion”, podglądy stadionów reprezentacji): spina kamerę
- `kamera.ts` (323) Zwiedzanie stadionu: sterowanie kamerą podglądu (zakładka klubu i inne podglądy stadionu poza meczem).
- `kolizje.ts` (125) Zwiedzanie stadionu: lekka siatka kolizji (trójkąty statycznej sceny w kubełkach 2D po x/z).
- `pora.ts` (36) Zwiedzanie stadionu: przełączanie pory dnia w podglądzie bez przebudowy sceny i bez nowego kontekstu WebGL —
- `ujecia.ts` (65) Zwiedzanie stadionu: gotowe ujęcia kamery liczone z prawdziwej geometrii zbudowanego stadionu (obrysy trybun,

## src/ui/three/zywaNawierzchnia
- `czastki.ts` (67) Żywa nawierzchnia — cząstki: źdźbła i grudki spod korków, krople z mokrej trawy, czarny granulat sztucznej mur
- `glslNacisk.ts` (21) Żywa nawierzchnia — wspólne uniformy i odczyt mapy śladów w shaderach (murawa4k, zdzbla4k, piasek, parkiet). B
- `mapaSladow.ts` (118) Żywa nawierzchnia (grafika 4K) — jedna mapa śladów na całe boisko, wspólna dla trawy, sztucznej murawy, piasku
- `odciskiKorkow.ts` (49) Żywa nawierzchnia — odciski kołków: dołki dokładnie w układzie kołków pary, którą zawodnik ma na nogach (podes
- `podlogi.ts` (53) Żywa nawierzchnia — piasek i parkiet: dopisek do istniejących materiałów (nawierzchnia3d.ts), bez nowych siate
- `zywaNawierzchnia.ts` (127) Żywa nawierzchnia (grafika 4K) — spina mapę śladów, cząstki i odciski kołków z meczem 3D. Wszystko bierze się

## src/ui/three/zywePostacie
- `autoJakosc.ts` (56) Automatyczne obniżanie jakości scen rozmów i konferencji 3D (łatka 1.15) — wspólne dla Konferencja3D, Rozmowa3
- `mowa3d.ts` (102) MOWA 3D — ruch ust zsynchronizowany z tekstem wypowiedzi (polska fonetyka uproszczona do wizemów).
- `rozmowaZywa.ts` (65) ROZMOWA ŻYWA (P9, pkt 61) — JEDEN moduł dla konferencji przed i po meczu (Konferencja3D: menedżer, kariera zaw
- `scenografiaKonferencji.ts` (154) SCENOGRAFIA KONFERENCJI I ROZMÓW wg szczebla klubu — jak to wygląda naprawdę w polskiej piłce:
- `sygnalMowy.ts` (35) SYGNAŁ MOWY — lekka szyna zdarzeń między głosem gry (ui/three/glos.ts: mow) a scenami 3D (konferencja, rozmowa
- `teksturyWnetrz.ts` (81) P6: faktury wnętrz rozmów i konferencji (płótno 2D → tekstura, raz na scenę, bez plików): parkiet w jodełkę/de
- `zycie3d.ts` (81) ŻYCIE POSTACI 3D (sceny rozmów i konferencji): kontakt wzrokowy, kiwanie głową w rytm mowy, odwracanie wzroku,

## src/ui/tlo3d
- `ScenaNaglowka.tsx` (102) Scena 3D w pasku nagłówka kariery: JEDEN renderer (WebGPU/WebGL z fabryki) na całą karierę (zostaje między zak
- `scenyNaglowka.ts` (164) Sceny 3D paska nagłówka kariery — każda zakładka ma własną, małą scenę związaną z treścią:

## src/ui/transmisja
- `HerbTV.tsx` (10) Herb klubu na grafice transmisji (belki, plansze, karty) — JEDYNE miejsce rysowania herbu w oprawie TV.
- `KoszulkaZawodnikaTV.tsx` (20) Koszulka zawodnika na grafice transmisji (karta strzelca, plansze zdarzeń) — JEDYNE miejsce, decyzja gracza 22
- `koszulkaZawodnikaDane.ts` (23) Dane koszulki zawodnika na grafice TV (czysty TS, bez React Native — działa w testerze): komplet, nadruk, nume
- `most3d.tsx` (108) Most oprawy TV do sceny meczu 3D 11 × 11 (sesja 7, #74 — nowa scena mecz3d/MeczGrany3D sesji 4). Warstwy zdarz
- `ukladTV.ts` (13) Układ grafiki transmisji w meczu POZIOMYM (WSPOLNE_ZASADY §7 i §9, Gra B): belka wyniku na górze POŚRODKU, wsz

## src/ui/transmisja/hala
- `BelkaHalowaTV.tsx` (61) Belka wyniku TV dla futsalu i piłki plażowej (sesja 7 dla sesji 3) — ten sam styl co belka transmisji (pozycja

## src/ui/transmisja/kadry
- `KadryTV.tsx` (670) Grafika transmisji TV meczów REPREZENTACJI w skórce turnieju (./skorki.ts): belka wyniku, sekwencja otwarcia (
- `dane.ts` (138) Dane grafik TV meczu kadr (czysty TS): kraje drużyn (kod FIFA, konfederacja, barwy flagi), hymny w kolejności
- `index.ts` (4) Oprawa TV meczów reprezentacji (wszystkie konfederacje) — skórki turniejów i komponenty grafik. README: script
- `skorki.ts` (419) Skórki transmisji TV meczów REPREZENTACJI — wszystkie konfederacje (MŚ 2026 i kolejne, EURO i eliminacje, Liga

## src/ui/transmisja/plansze
- `WarstwaPlanszTV.tsx` (407) Warstwa plansz transmisji uzupełniająca WarstwaOprawyTV (sesja 7, #74): napisy sytuacji pod belką wyniku (SPAL
- `kolejka.ts` (40) API plansz transmisji dla sceny meczu (sesja 4 — reżyser/kamera decyduje KIEDY, sesja 7 — CO i JAK wygląda).

## src/ui/trener
- `DrabinaLicencji.tsx` (25) P111 (2.1.18): droga trenerska UEFA C → Pro — ten sam widok po karierze zawodnika i w profilu trenera (kariera
- `KreatorMenedzera.tsx` (177) Kreator menedżera (łatka 1.12) — TA SAMA rama co kreator zawodnika i klubu (ui/kreator/Ramka, ui/kreator/Podgl

## src/ui/trening
- `PanelPrzedmeczowy.tsx` (40) P60 (2.1.20): trening przedmeczowy — jeden panel w obu karierach (engine/generatorTreningu/przedmeczowe).
- `ZakladkiTreningu.tsx` (480) Centrum treningowe — rozbudowa: plan tygodnia (jednostki dni, szablony, auto-plan, mezocykl, prewencja, psycho

## src/ui/trudnosc
- `WyborTrudnosci.tsx` (175) Poziom trudności (#1159) — wybór przy nowej karierze (NowaGra), panel w Więcej (obniżanie tylko w dół, histori
- `jedenZapis.ts` (30) Tryb „jeden zapis” (Legendarny, #1159): kariery nie da się cofnąć do wcześniejszego stanu. Autozapis zapamiętu

## src/ui/umowa
- `ZapisyUmowy.tsx` (90) Zapisy umowy (łatka 2.1.9) — JEDEN komponent dla obu karier: negocjacje menedżera (NegocjacjePanel) i żądania

## src/ui/wizerunek
- `EdytorKadru.tsx` (108) Generator wizerunku — edytor kadru po wgraniu zdjęcia: przesuwanie (przeciągnij), przybliżenie, obrót, owalny
- `index.ts` (120) ———————————————————————— GENERATOR WIZERUNKU ————————————————————————
- `jpegMaly.ts` (93) Generator wizerunku — natywny odczyt kolorów zdjęcia BEZ canvasu i bez nowych natywnych zależności:
- `kolory.ts` (156) Generator wizerunku — analiza kolorów zdjęcia (czysty TypeScript, bez DOM): karnacja i kolor włosów
- `magazyn.ts` (54) Generator wizerunku — magazyn zdjęć na urządzeniu. Web: osobna baza IndexedDB „dziewiatka-wizerunki” (nie zale
- `obraz.ts` (83) Generator wizerunku — obróbka zdjęcia na urządzeniu (canvas 2D, web): kadr na twarz (przesunięcie, przybliżeni
- `rejestr.ts` (116) Generator wizerunku — rejestr w pamięci (RAM): klucze zdjęć, DNA → klucz, osoba → klucz, subskrypcje.
- `wizerunek3d.ts` (88) Generator wizerunku — zdjęcie gracza na głowie modelu 3D. Projekcja na przód głowy w układzie twarzy portretow

## src/ui/zasoby
- `boisko.ts` (7) Boisko do ekranu „Ustaw skład” — render Blender 4.5 (Cycles CPU): murawa z pasami koszenia, linie, bramki, świ
- `fontyFlag.ts` (11) GENEROWANE: scripts/kibice/flagi/fonty.py — fonty napisów flag kibiców (podzbiory łacina + polskie znaki, WOFF
- `ikonyMenu.ts` (3) Ikony 3D dolnego menu wyrenderowane w Blenderze — generowane skryptem.
- `logo.ts` (7) Logo gry (Inkscape): tarcza z „9” i napis DZIEWIĄTKA — generowane skryptem. Od 2.0.0 napis bez dawnego podtytu
- `mapaPolski.ts` (24) WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — nie edytować ręcznie.
- `mapaRelief.ts` (4) WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — cieniowany relief Polski i okolic (Terrain Tiles: SRTM / EU
- `mapaStadiony.ts` (4) WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — położenie boisk klubów [szer., dł.] z OpenStreetMap (© auto
- `portrety.ts` (486) Pula portretów z Blendera (MakeHuman/MPFB, CC0): 96 osób × 5 etapów życia (18, 26, 34, 44, 56 lat) — generowan
- `portretyCechy.ts` (5) Cechy portretów z puli (zasoby/portrety.ts) odczytane z obrazów skryptem (scratchpad wyglad_zgodnosc/klasy.py)
- `tloMenu.ts` (4) Tło gry z Blendera (nocny stadion, rozmyte światła trybun i masztów) — generowane skryptem.
- `zdjecia.ts` (6) Prawdziwe zdjęcia osób — USUNIĘTE (zasada użytkownika: zero prawdziwych zdjęć w grze). Twarze prawdziwych zawo

## src/ui/zawodnik
- `EdytorTozsamosci.tsx` (163) Osobowość i pochodzenie zawodnika (łatka 2.1.10) — JEDEN edytor dla kreatora kariery zawodnika (krok „Osobowoś
- `EdytorWygladu.tsx` (188) Edytor wyglądu zawodnika (2.0.0) — krok „Wygląd” kreatora: podgląd na żywo (portret 3D w wieku 18/25/32/38/44/
- `KarieraZawodnika.tsx` (709) Ekran kariery zawodnika (łatka 2.0.0; obudowa 1:1 z karierą menedżera od 2.1.9): nagłówek kariery (ds/naglowek
- `KartaNapisu.tsx` (61) Napis na koszulce (łatka 1.12) — JEDNA karta dla kreatora zawodnika (oba tryby, zakładka „Sprzęt” edytora wygl
- `KartaRejestracji.tsx` (62) Rejestracja zawodnika w Extranecie PZPN + smaczki (łatka 1.12) — JEDEN komponent dla kreatora kariery zawodnik
- `KontraktZawodnika.tsx` (159) Zakładka „Kontrakt” kariery zawodnika (łatka 2.0.2): umowa, portfel, agent, oferty klubów (negocjacje: pensja,
- `KreatorWygladu.tsx` (79) Kreator wyglądu zawodnika — JEDEN komponent dla obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md):
- `KreatorZawodnika.tsx` (308) Kreator kariery zawodnika (łatka 2.0.0): 4 kroki — Start (akademia U-17 / U-19 albo amator w klasie A–C, wojew
- `MojTydzien.tsx` (37) P113 (2.1.18): „Mój tydzień” — raporty tygodniowe kariery zawodnika (engine/karieraZawodnika/tydzien.ts). Ten
- `PlanNauki.tsx` (41) P57 (2.1.20): nauka pozycji i słabszej nogi — paski postępu, tempo, tygodnie do końca, historia tygodni (obie
- `PoKarierze.tsx` (130) Koniec kariery (łatka 2.0.5) — ekrany kariery zawodnika: propozycja zarządu (przed końcem), podsumowanie karie
- `RaportMeczuZawodnika.tsx` (105) Raport meczu z perspektywy zawodnika (2.0.0): tablica wyniku, nota 1–10 z opisem, minuty, gole, asysty, kartki
- `RozwojMinuty.tsx` (22) P58 (2.1.20): rozwój a minuty — wskaźnik z silnika (rownowaga/rozwoj: mnoznikMinut), obie kariery.
- `SwiatZawodnika.tsx` (205) Zakładka „Świat” kariery zawodnika (łatka 2.0.0, PARYTET_TRYBOW.md: hub „Więcej” dla KZ) — te same ekrany co w
- `SzatniaZawodnika.tsx` (122) Zakładka „Szatnia” kariery zawodnika (łatka 2.0.1): rozmowa z trenerem (minuty, pozycja, rola — trener AI decy
- `TestyPrzygotowan.tsx` (26) P65 (2.1.20): testy okresu przygotowawczego z porównaniem do poprzedniego — ten sam blok w profilu zawodnika (
- `ZmianaFryzury.tsx` (66) Łatka 2.1.10: „Zmień fryzurę” w karierze zawodnika (Życie) — fryzura, długość, kolor, pasemka, fryzura meczowa
- `belkiZakladek.ts` (103) Belki zakładek kariery zawodnika (łatka 1.16, #69) — te same nagłówki co w karierze menedżera: karta-belka
- `szablonyWygladu.ts` (23) P21: „Moje szablony wyglądu” — do 5 zapisanych zestawów wartości edytora wyglądu (twarz, włosy, ciało, detale,
- `wygladSchemat.ts` (248) Edytor wyglądu zawodnika (2.0.0) — schemat pól (zakładki Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt), war

## src/ui/zdjecie
- `opis.ts` (87) Zdjęcie drużyny 3D — składanie danych sceny ze stanu gry (bez three.js; w paczce startowej) i klucz pamięci po
- `scena3d.ts` (303) Zdjęcie drużyny w 3D — JEDNA scena i JEDEN renderer na całe zdjęcie (zamiast osobnego renderu stroju i portret
- `tloStadionu.ts` (121) Zdjęcie drużyny — tło: trybuna główna STADIONU KLUBU (kawałek leniwy, tylko scena3d.ts). Kształt z danych stad
- `typy.ts` (43) Zdjęcie drużyny 3D — dane wejściowe sceny (bez three.js: składa je UI, renderuje leniwie ładowany scena3d.ts).
- `zdjecie3d.ts` (109) Zdjęcie drużyny 3D — pamięć podręczna (RAM + IndexedDB, klucz: wersja sceny + wymiary + skład z wyglądem) i le
