# Ludzie meczu (łatka 2.1.18): L2 i grupy, których brakowało w L1

Każda osoba przy meczu ma unikalne, stałe DNA zapisane w grze (`s.ludzieMeczu`). Składa się na nie wygląd z `profilWygladu`,
charakter (cechy 1–20 z klucza tożsamości) i zachowanie (chód, gest, reakcja na gola z DNA). Tożsamość pochodzi z rejestru
stadionu gospodarza (zakres `k:<klubId>`) albo jego miasta (`m:<miasto>`). Nigdy nie pochodzi z pary klubów: ten sam steward na tym
samym stadionie jest tą samą osobą bez względu na rywala, dzień i tryb kariery.

| Grupa | Zakres | Pula | Pierwsze miejsca | Cechy charakteru |
|---|---|---|---|---|
| stewardzi / służba porządkowa | stadion | 30 | kierownik ochrony + 4 etatowych (ludzieSwiata) | surowość, spokój, czujność |
| ratownicy medyczni | stadion | 4 | — | refleks, spokój, empatia |
| podający piłki (juniorzy akademii, 11–17 lat) | stadion | 8 | — | tempo, zapał, uwaga |
| osoba w stroju maskotki | stadion | 1 | — | energia, humor, cierpliwość |
| goście VIP loży | stadion | 6 | — | emocje, elegancja, gadatliwość |
| ultrasi (pirotechnika) | stadion | 8 | 4 ultrasów (ludzieSwiata) | zapał, odwaga, lojalność |
| policjanci (oddział) | miasto | 18 | 4 policjantów (ludzieSwiata) | stanowczość, spokój, czujność |
| policja konna | miasto | 4 | — | stanowczość, spokój, jeździectwo |
| strażacy PSP | miasto | 6 | — | czujność, spokój, refleks |
| fotoreporterzy | miasto | 8 | fotoreporter lokalnej gazety (ludzieSwiata) | zapał, cierpliwość, refleks |
| kibice na trybunach | stadion | każde miejsce | — | (zachowanie z DNA miejsca: próg wstawania, reakcje) |

Kibice: `DNA = fmix32(blok·2^20 + strefa·2^16 + nr)`. fmix32 jest bijekcją, więc różne miejsca zawsze dają różne DNA. Blok
stadionu jest unikalny w rejestrze. Osoby rejestru dostają DNA spoza bloków kibiców. W meczu kibic, którego DNA trafiłoby na
DNA zawodnika, osoby sztabu albo służb, dostaje zamiennik z zarezerwowanej strefy bloku. Daje to N/N unikalnych w meczu.

Juniorzy poniżej 18 lat (podający) nie dostają prawdziwej twarzy: ich twarz zawsze powstaje z DNA. Ogólnie: `twarzParametry`
nie używa danych realnej osoby, gdy wiek < 18.

Jakość grafiki: w tym drzewie nie ma systemu 4K (`src/ui/jakosc4k/`). Maskotka i koń mają zwykłe parametry: gęstsze siatki
poza trybem lekkim (`ultra: !ust.lekka`).

## 2.1.20: koń z Blendera i hak modelu osoby

Koń: `scripts/kon3d/` (rzeźba SDF w Pythonie: numpy + scikit-image → Blender 4 headless: siatka gry, mapy 4096 normalnych, AO
i przebiegu włosa, szkielet, klipy, rząd z wagami przeniesionymi ze skóry i kontrolą przylegania w pozach → gltfpack 0.24 natywny:
KTX2/BasisU + meshopt → `public3d/kon4k-*.glb`, `kon2k-*.glb`). Uruchomienie: `KON_NUMPY=<site-packages numpy cp312> bash scripts/kon3d/buduj.sh`.
Geometria w całości własna — bez modeli zewnętrznych; zdjęcia wyłącznie jako wzór (lokalnie, nie w repo).

Wzór/źródło (tylko referencja wyglądu, nic nie kopiowane): zdjęcia koni służbowych na stronach Policji (np. tomaszow-mazowiecki.policja.gov.pl,
tag „koń służbowy”); rasa koni ogniw konnych — głównie koń śląski (wywiad PAP z policjantem ogniwa konnego KSP, pap.pl); odblaskowe
napisy „POLICJA” w kolorze srebrnym — przepisy o umundurowaniu Policji (csp.edu.pl, zestawy umundurowania). Kształt czapraka
(granat + taśma odblaskowa) — wygląd własny, bez godła i logo.

Hak modelu osoby (`modelOsoby.ts`): rejestr podaje DNA, rolę, płeć, wiek, juniora, zachowanie i LOD; dostawca (sesja 5) buduje
model; bez dostawcy osoba jest niewidoczna — nigdy bryła.

## KROK 0: źródła ról i wpływu charakteru (w grze źródeł nie pokazujemy)

Ustawa z dnia 20 marca 2009 r. o bezpieczeństwie imprez masowych (Dz.U. 2009 nr 62 poz. 504, tekst: api.sejm.gov.pl/eli/acts/DU/2009/504):

- art. 3 pkt 4–5: mecz piłki nożnej jako impreza masowa (obiekt ≥ 1000 miejsc) i impreza masowa podwyższonego ryzyka;
- art. 5 ust. 2–3: obowiązki organizatora (bezpieczeństwo, porządek, zabezpieczenie medyczne, ochrona przeciwpożarowa).
  Zabezpieczenie spoczywa na organizatorze, a Policja i inne służby działają w zakresie przepisów;
- art. 6 ust. 1 pkt 2: służba porządkowa i informacyjna oraz kierownik ds. bezpieczeństwa (stewardzi, kierownik ochrony);
- art. 6 ust. 1 pkt 3: pomoc medyczna (ratownicy);
- art. 6 ust. 1 pkt 5: drogi dojazdu dla służb ratowniczych i Policji (wóz gaśniczy i radiowozy przed stadionem);
- art. 6 ust. 1 pkt 7: sprzęt ratowniczy i gaśniczy (strażacy z gaśnicami przy narożniku);
- art. 20: uprawnienia służby porządkowej (sprawdzanie uprawnień do udziału, przeglądanie bagaży i odzieży, polecenia,
  środki przymusu w określonych sytuacjach). To podstawa wpływu charakteru stewarda;
- art. 22 ust. 4: wezwanie Policji, gdy służby porządkowe nie radzą sobie same;
- art. 25 ust. 1 pkt 2 i art. 28 ust. 2: opinie komendanta Policji i komendanta Państwowej Straży Pożarnej o niezbędnych siłach
  i środkach, oparte na analizie zagrożeń. Liczebność i rodzaj sił, w tym sekcję konną, określa Policja. Dlatego policja konna
  pojawia się tylko na meczach podwyższonego ryzyka z policją w planie zabezpieczenia, a strażacy tylko na imprezie masowej.

Ustawa z dnia 24 maja 2013 r. o środkach przymusu bezpośredniego i broni palnej: zasada proporcjonalności (art. 6). O doborze
środków decyduje dowódca, stąd taktyka policji przy zadymie zależy od charakteru dowódcy.

IFAB, Przepisy Gry, Przepis 3: osoby inne niż zawodnicy i sędziowie nie wchodzą na pole gry bez zgody sędziego. Maskotka
i podający stoją za liniami.

Polskie miasta z sekcjami konnymi nie zostały sprawdzone w KROKU 0 (brak dostępnego oficjalnego wykazu). Dlatego gra nie
ogranicza policji konnej listą miast. Jej udział wynika wyłącznie z warunku ustawowego (podwyższone ryzyko i siły Policji w planie).

Liczebność widocznych przy boisku strażaków (2, a przy podwyższonym ryzyku 4) i konnych (2–4) to decyzja prezentacji gry.
Przepisy nie podają tych liczb. Nie wpływa ona na wynik.

## Gdzie charakter wpływa na grę (tylko przez istniejące mechanizmy, bez nowych kar)

- **Kierownik ds. bezpieczeństwa (steward: surowość)**: `stylSluzbPorzadkowych`. Tylko przy imprezie masowej zmienia jakość
  służby w `planZabezpieczenia` o ±0,05. Ta jakość, już wcześniej, wpływała na ryzyko incydentu (race, przedmioty, wtargnięcia),
  szansę szybkiego opanowania i przebieg zadymy. Podstawa: art. 6 ust. 1 pkt 2 i art. 20.
- **Dowódca policji (policjant: stanowczość)**: `taktykaPolicji`. Wybiera taktykę zadymy (deeskalacja albo siła), która wcześniej
  była rzutem monetą w `zadyma.ts`. Kolejność losowań zostaje bez zmian.
- **Sędzia: styl gwizdania**: istniejący wcześniej mechanizm (`generatorSedziow/styl.ts`: `stylZDna`). Bez zmian.
- Zachowanie 3D (nie wpływa na wynik): surowy steward szybciej dobiega do intruza, stanowczy policjant stoi bez swobodnej
  maniery, maskotka macha i tańczy wg energii i humoru, a po golu gospodarzy skacze.

## Łatka 2.1.19

- **Rotacja co sezon (L4)**: `ludzieMeczuNowySezon` (wołane z `ludzieNowySezon`) dla każdego stadionu i miasta, rok po roku,
  przelicza odejścia: osoba odchodzi, gdy przekroczy górną granicę wieku grupy albo gdy wypadnie jej odejście w danym sezonie.
  To deterministyczny los z klucza osoby i sezonu z rocznym wskaźnikiem `ODEJSCIA_ROCZNE`. Na jej miejsce wchodzi nowa osoba,
  czyli następne pokolenie slotu (nowe DNA, wiek z przedziału grupy). Kto zostaje, ma to samo DNA i jest o rok starszy.
  Wskaźniki odejść to mechanika gry, nie dane: przepisy i oficjalne statystyki ich nie podają, a na wynik meczu nie wpływają.
  W `kronika` zapisujemy liczbę zmian w zakresie w danym roku.
- **Wyjazdowicze**: w sektorze gości siedzą kibice klubu gości z jego własnego bloku miejsc (młyn W, dolny poziom
  jego stadionu, `dnaWyjazdowiczaBez`). Na każdym wyjeździe są to te same osoby.
- **Ludzie przy stadionie** (kolejki, bary, barierki, `detaleStadionu`) mają strefę T bloku stadionu.
- **Eskorta**: 22 dzieci akademii klubu (6–12 lat, juniorzy, zawsze twarz z DNA).
- **Loża VIP**: VIP-y z rejestru stadionu na krzesełkach środka trybuny głównej (te miejsca nie trafiają do tłumu).
- **Sędziowie zapasowi** (brak obsady w kalendarzu): stałe osoby okręgu miasta gospodarza (`dnaSedziegoZapasowego`),
  niezależne od pary klubów.
