# Opaska kapitana — przepisy a projekt gry (sesja 7, G41, 25.12.2026)

Dokument dla twórców (źródła tylko tutaj i w komentarzach kodu; w grze źródeł nie pokazujemy).
Dane tej tabeli są w kodzie: `src/engine/generatorBrandinguLig/opaskaPrzepisy.ts` (`PRZEPISY_OPASKI`). Tester
`scripts/opaska-kapitana/tester.ts` sprawdza, że kod i ta tabela się zgadzają i że żadne rozgrywki w grze nie mają opaski sprzecznej z tabelą.

**Projekt gracza (G41):** tło — barwy klubu i herb klubu jako znak wodny (ton w ton). Pierwszy plan — litera „C” i obok znak rozgrywek.
Znak rozgrywek to **ten sam obraz co naszywka na prawym rękawie** (`generatorNaszywek.naszywkaMeczu` → `naszywkiObraz.naszywkaProjektu`).
Gdy liga nie ma logo, jest znak ZPN/PZPN, dokładnie jak na naszywce.

**Zasada nadrzędna:** przepis jest ważniejszy niż projekt.

**IFAB Przepisy gry 2026/27, Przepis 4.2:** „The team captain must wear the armband issued or authorised by the relevant competition
organiser, or a single-coloured armband that may also have the word ‘captain’ or the letter ‘C’…”. Opaska z herbem i znakiem
rozgrywek jest więc zgodna tylko jako opaska **zatwierdzona przez organizatora**.

Oznaczenia:
- **V** — wprost w przepisie.
- **MODEL** — gra zakłada zgodę organizatora albo przyjmuje interpretację.
- **V2** — praktyka organizatora: opaskę dostarcza UEFA, a gra rysuje własny wzór bez znaków UEFA.
- **ZAKAZ** — elementy projektu, których przepis zabrania. Gra pokazuje wtedy wersję zgodną, a w kodzie (`wylaczone`) zapisuje, co wyłączyła i dlaczego.

## Tabela

| Kategoria (kod) | Rozgrywki | Przepis (dokument, artykuł, sezon 2026/27) | Co wolno na opasce | Co pokazuje gra | Status | ZAKAZ (wyłączone) |
|---|---|---|---|---|---|---|
| `ekstraklasa` | PKO BP Ekstraklasa (liga, baraż) | IFAB 4.2; Regulamin Ekstraklasy 2026/27 art. 33.2, 35.2 — Regulamin Strojów Meczowych (zał. 2) **niepublikowany** | opaska organizatora (Ekstraklasa S.A.) albo jednokolorowa z „C” | barwy klubu + herb wodny, „C” + znak Ekstraklasy z naszywki (dotąd: granatowa opaska ligowa) | MODEL | — |
| `ligaCentralna` | Betclic 1., 2. i 3. Liga | IFAB 4.2; Podręcznik marketingowy PZPN 1.–3. Ligi 2025/26, art. 3 i 6 (opaski nie wymienia); wydanie 2026/27 — luka | jw. (organizator: PZPN) | barwy + herb wodny, „C” + znak ligi z naszywki | MODEL | — |
| `ligaZpn` | IV liga, okręgówka, klasy A, B, C; rezerwy; juniorzy ZPN | IFAB 4.2; Uchwała PZPN IX/140 (opaski nie reguluje) | jw. (organizator: wojewódzki ZPN) | barwy + herb wodny, „C” + znak z naszywki (logo ligi albo znak ZPN) | MODEL | — |
| `pucharPolski` | STS Puchar Polski, Superpuchar Polski | IFAB 4.2; regulamin STS PP 2026/27 — przepisu o opasce nie znaleziono (luka) | jw. (PZPN) | barwy + herb wodny, „C” + znak PP z naszywki | MODEL | — |
| `pucharZpn` | Puchar Polski na szczeblu ZPN i podokręgów, superpuchary ZPN | IFAB 4.2; regulaminy PP ZPN — luka | jw. (ZPN) | barwy + herb wodny, „C” + znak z naszywki PP ZPN | MODEL | — |
| `sparing` | mecze towarzyskie klubów; kluby zagraniczne w swojej lidze | IFAB 4.2 (organizatorem jest klub) | wzór klubu = opaska organizatora | barwy + herb wodny, „C” + znak z naszywki | MODEL | — |
| `uefaEliminacje` | LM / LE / LK — eliminacje i play-off | UEFA Equipment Regulations 2026, art. 42.01h | jedno oznaczenie drużyny ≤ 50 cm², bez producenta, bez ozdób poza słowem „captain” | barwy klubu, „C” + **herb ostry** (oznaczenie drużyny) | V | znak wodny herbu (ozdoba); znak rozgrywek (nie jest oznaczeniem drużyny) |
| `uefaFaza` | LM / LE / LK — faza ligowa, pucharowa, finał, Superpuchar UEFA | UEFA ER 2026, art. 42.01h (UEFA może dostarczyć opaski kampanii) | opaska dostarczona przez UEFA | granatowa opaska kampanii z „C” (wzór gry, bez znaków UEFA) | V2 | herb i znak (opaskę daje organizator) |
| `kadraUefa` | Reprezentacje: Liga Narodów, eliminacje i turnieje ME, U-21/U-19/U-17 (UEFA) | UEFA ER 2026, art. 42.01h | barwy narodowe, „C”, jedno oznaczenie drużyny ≤ 50 cm² | Polska: biało-czerwona + godło jak na koszulce (ostre); inne: barwy narodowe + herb związku (ostry) | V | znak wodny; znak rozgrywek |
| `kadraFifa` | Reprezentacje: eliminacje MŚ, mecze towarzyskie, rozgrywki kontynentalne | FIFA Equipment Regulations (wyd. 2021), art. 13.8.2 i 10.1; wydanie obowiązujące w 2026/27 nie sprawdzone (luka) | kontrast z rękawem, opaska osobna od koszulki, bez producenta, reklam i „Decorative Elements” (m.in. znak wodny, obraz tonalny); „captain” ≤ 5 cm; oznaczenia drużyny nie są ozdobą (art. 10.1) | jak `kadraUefa`: barwy + „C” + herb ostry | MODEL (herb ostry to interpretacja: przepis go nie zabrania) | znak wodny (art. 10.1); znak rozgrywek (odznaki FIFA tylko od FIFA) |
| `kadraFifaFinal` | Turniej finałowy MŚ, MŚ U-20/U-17, turniej olimpijski | FIFA ER (wyd. 2021), art. 13.8.1 — opaska wydana albo zatwierdzona przez FIFA | opaska FIFA | jednokolorowa z „C” (wariant zastępczy IFAB 4.2); wzoru opaski FIFA nie zgadujemy | V | herb, znak wodny, znak rozgrywek |
| `futsalKrajowy` | Futsal Ekstraklasa, I liga, ligi regionalne futsalu | Przepisy gry w futsal FIFA 2025/26, Przepis 4 (jak IFAB 4.2); Regulamin Futsal Ekstraklasy (t.j. 28.08.2024), art. 32 (opaski nie reguluje) | opaska organizatora albo jednokolorowa z „C” | barwy + herb wodny, „C” + znak z naszywki hali (`futsalPlaza/umowy.naszywkiFP`: znak ZPN/PZPN) | MODEL | — |
| `plazaKrajowa` | Ekstraklasa i ligi piłki plażowej PZPN | Przepisy gry w piłkę plażową FIFA 2024/25, Przepis 4 (jak IFAB 4.2) | jw. | barwy + herb wodny, „C” + znak z naszywki plaży | MODEL | — |
| `futsalUefa` | UEFA Futsal Champions League, Futsal EURO | regulamin UEFA Futsal — przepisu o opasce nie sprawdzono (luka); gra stosuje art. 42.01h z piłki 11-osobowej | ostrożnie jak UEFA 42.01h | barwy + „C” + herb ostry | MODEL | znak wodny; znak rozgrywek |
| `fifaFutsalPlazaFinal` | FIFA Futsal World Cup, FIFA Beach Soccer World Cup | FIFA ER (wyd. 2021), art. 28 i 29, które odsyłają do art. 13.8.1 | opaska FIFA | jednokolorowa z „C” | V | herb, znak wodny, znak rozgrywek |
| `plazaBsww` | Euro Beach Soccer League, Euro Winners Cup (BSWW) | regulamin BSWW — przepisu o opasce nie znaleziono (luka); Beach Laws 2024/25, Przepis 4 | bez potwierdzonej zgody organizatora: jednokolorowa z „C” | jednokolorowa z „C” | V | znak wodny, znak rozgrywek |

**Kobiety i juniorzy.** Obowiązuje wiersz rozgrywek, w których grają: ligi i puchary PZPN/ZPN mają status MODEL, rozgrywki UEFA i FIFA — jak wiersze UEFA/FIFA.
W danych gry kategoria nie zmienia organizatora.
**Kolejka 11.11** (7–15 listopada, rozgrywki krajowe). Opaska biało-czerwona z „C”, za zgodą organizatora (status gry).
W UEFA i w kadrach ten wariant nie występuje.
**Opaska żałobna** bez zmian: czarna, IFAB 4.5 (neutralny znak żałoby).

## Wzór gracza (25.12.2026, wersja 2.1.27)

Słowa gracza: „w tle BARWY KLUBU ORAZ HERB jako znak wodny, na wierzchu „C” i znak rozgrywek, w których grają”. Dotyczy wszystkich drużyn:
klubów (Ekstraklasa → klasa C, puchary, sparingi, hala, plaża) i reprezentacji (A, młodzież, kobiety, futsal, plaża — każdej federacji).

- TŁO — obie barwy drużyny w pasach wzdłuż opaski (`rekawy.opaskaNaRekaw`, `opaskaZnaki.tloOpaski`). Pasy zewnętrzne mają barwę,
  która lepiej odcina się od rękawu. Pas środkowy ma drugą barwę. Klub: barwy klubu z danych gry, nie kolory kompletu. Kadra:
  barwy narodowe (`opaskaKlubowa.barwyNarodowe`: Polska — biel i czerwień kompletu domowego 2026, inne — komplet domowy kadry A
  z danych reprezentacji zagranicznych). Biel i czerń pojawiają się tylko wtedy, gdy są barwą drużyny (wyjątek: cienka krawędź,
  gdy żadna barwa nie ma ≥ 3:1 do rękawu).
- HERB — duży znak wodny ton w ton w barwie każdego pasu. Jest na środku strony do kamery, za „C” i znakiem, i powtarza się
  co 1/5 obwodu (`opaskaZnaki.herbWodny`). Tylko tam, gdzie tabela daje `herb wodny`.
- WIERZCH — „C” i obok znak rozgrywek = DOKŁADNIE naszywka prawego rękawu tego meczu, 1:1 (ta sama funkcja i ten sam plik:
  `naszywkaMeczu` → `naszywkiProjektu` → `projekt.prawy[0]` → `naszywkiObraz.znakiOpaski`; opaska nie wybiera własnego logo ani wersji
  jasnej/ciemnej). Jedne rozgrywki = jeden znak u wszystkich drużyn (gracz 25.12, uwaga do arkusza G59): Ekstraklasa — ta sama naszywka
  u 18 klubów (w 2026/27 logo 100. sezonu, jeden plik — bez wariantu granatowego wg rękawu; złota naszywka mistrza wyłączona:
  `smaczki.NASZYWKA_MISTRZA_NA_REKAWIE`), Betclic 1.–3. Liga, ligi ZPN wg ligi i województwa, PP ZPN wg województwa związku
  (`kluby.wojZwiazkuKlubu` — także kluby lig centralnych), STS PP, Superpuchar, hala i plaża wg ligi. Znak zmienia się z rozgrywkami
  meczu i po awansie/spadku, jak naszywka. Sprawdza `scripts/opaska-kapitana/jedenZnak.ts` (tester, sekcja 7). Obie rzeczy są w pełnym kolorze i mieszczą się na
  widocznej stronie ramienia (`pierwszyPlan` zmniejsza je, gdy są za szerokie). „C” dostaje obwódkę, gdy nie ma ≥ 4,5:1 do każdej
  barwy tła i do odcieni znaku wodnego. Znak dostaje obwódkę haftu, gdy zlewa się z którąś barwą.
- Przepis ma pierwszeństwo przed wzorem. UEFA (eliminacje, kadry) i FIFA (kadry poza turniejami finałowymi): tło w barwach drużyny,
  „C” i herb ostry, bez znaku wodnego i bez znaku rozgrywek. Opaska organizatora (faza ligowa UEFA, turnieje finałowe FIFA)
  i BSWW: jedna barwa wg tabeli. Gdy ta barwa zlewa się z rękawem, gra bierze barwę drużyny (`zapas`), a nie biel ani czerń.
  Kadra Polski w finale MŚ ma więc opaskę czerwoną.
- Sceny poza meczem (ceremonia mistrzostwa, feta) mają tę samą opaskę (`naszywkiObraz.opaskaSceny`). Hala i plaża — `naszywkiObraz.opaskaHali`.
- Kadry jak kluby (G53/G60, sesja 7): każda federacja, A i młodzież, kobiety, futsal i plaża — ten sam mechanizm (`strojMeczu`, w hali
  `opaskaHali` rozpoznaje kadrę z nazwy przez `herbFederacji.kodKadry`): barwy narodowe (`barwyNarodowe`; komplet domowy w jednej barwie,
  np. Izrael cały biały — druga barwa z kompletu wyjazdowego tych samych danych), herb związku z tego samego źródła co na koszulce
  (`herbKadry` → `herbFederacji`, Polska — godło; brak pliku — neutralne pole), przepisy z tabeli (w hali domyślnie organizator UEFA:
  `futsalUefa` herb ostry bez znaku, plaża `plazaBsww`). Sprawdza `jedenZnak.ts`, sekcja 8 (211 federacji).
  Płaski nadruk rękawu (`wzorStroju.malujElement`) rysuje się tym samym kodem co bryła 3D.

## Kontrast

- „C” — biała albo prawie czarna, zawsze ta z wyższym kontrastem do opaski (`rekawy.napisNa`). Kontrast ≥ 4,5:1 (minimum dla dowolnego koloru opaski to 4,58:1); sprawdza to tester.
- Opaska a rękaw — ≥ 3:1 (`rekawy.opaskaNaRekaw`). Gdy żadna barwa klubu nie spełnia progu, opaska dostaje cienką krawędź białą albo czarną (bez zmiany barw).
  FIFA art. 13.8.2.1 wymaga „clear contrast” z rękawem.
- Znak rozgrywek albo herb ostry, który zlewa się z opaską (kontrast < 2:1), dostaje obwódkę haftu w kształcie znaku (`naszywkiWektorowe.obwodkaHaftu`), tak jak naszywka na rękawie. Kolory logo się nie zmieniają, a plik nie jest zamieniany na inny wariant (kontrast — tylko obwódką).
  Znak z własnym polem (Betclic, odznaki) obwódki nie dostaje.

## Luki (bez wymyślania)

- Regulamin Strojów Meczowych Ekstraklasy S.A. (zał. 2 do Regulaminu Ekstraklasy 2026/27) nie jest publiczny. Nie wiadomo, czy liga wydaje własną opaskę → MODEL.
- Podręcznik marketingowy 1.–3. Ligi 2026/27 — w grze jest wydanie 2025/26.
- Regulaminy STS PP 2026/27 i PP ZPN: przepisu o opasce nie znaleziono.
- UEFA Equipment Regulations 2026, art. 42.01h — treść z kopii regulaminu cytowanej w `generatorNaszywek/zrodla.ts` (`uefaArt10_11`). Portal documents.uefa.com zwrócił 404 (25.12) i nie został obejściem.
- FIFA Equipment Regulations: sprawdzono wydanie 2021 (digitalhub.fifa.com). Nowszego wydania nie zweryfikowano.
- Regulamin UEFA Futsal i regulamin BSWW — opaski nie sprawdzono → wariant ostrożny.
- Prawdziwy wygląd opasek wydawanych przez UEFA i FIFA nie jest odwzorowany. To cudza grafika — gra rysuje własny wzór.

## Źródła

- IFAB, Laws of the Game 2026/27, Law 4 (4.2 Compulsory equipment, 4.5) — https://www.theifab.com/laws/latest/the-players-equipment/ (odczyt 25.12.2026).
- FIFA Equipment Regulations, wyd. 2021, art. 10.1, 13.8, 28, 29 — https://digitalhub.fifa.com/m/7474d3addab97747/original/FIFA-Equipment-Regulations_2021_EN.pdf (odczyt 25.12.2026).
- UEFA Equipment Regulations 2026, art. 42.01h — `zrodla.ts: uefaArt10_11`.
- Regulamin Ekstraklasy 2026/27 — `zrodla.ts: regEkstra2627`; Podręcznik marketingowy PZPN 2025/26 — `pmBetclic2526`; Uchwała IX/140 — `ix140`.
- Przepisy gry w futsal FIFA 2025/26 i w piłkę plażową FIFA 2024/25, Przepis 4 — cytowane w `src/engine/futsalPlaza/README.md` (tabela przepisów stroju).

## Łatka 2.2.0 — zmiany i luki
- **Proporcje**: „C”, znak i herb liczone z prawdziwej bryły na ramieniu danej osoby (`wyglad3d2110.rozciagniecieOpaski`), nie ze stałej — wcześniej litera była o ok. 45% za szeroka.
- **Barwy**: klub — barwy aktualnego kompletu (koszulka + dodatek); komplet jednobarwny → barwy klubu; reprezentacja → barwy narodowe.
- **Wykończenie** (klasyczna, dzianina z lamówką, żakard satynowy): wybór w Strojach własnego klubu, `Klub.opaskaWariant`; stary zapis → klasyczna.
- **Herb klubu bez pliku** (kreator): `herbGenSvg.uriHerbuGenerowanego` — ten sam projekt co w menu, na koszulce i opasce.
- **Kamera TV**: osobne siatki na planie średnim i dalekim (`opaskaPlanow`). Na silniku WebGPU bez przesunięcia głębi (hak GLSL tam nie działa) — nie sprawdzone.
- **Futsal Ekstraklasa**: Regulamin strojów meczowych (uchwała 07/2024 z 13.11.2024), pkt 17.2a — logotyp ligi na prawym rękawie, nie mniejszy niż 84 × 48 mm; pkt 5 — numer na plecach 25–30 cm, na spodenkach 10–12 cm; pkt 6 — nazwisko obowiązkowe, litery 5,5–7,5 cm. Znak: wersja podstawowa z księgi znaku (futsalekstraklasa.pl/page/oficjalne-logo), bez sponsora tytularnego (zasada: tylko własne marki gry). Luka: wzór naszywki rękawa dostarczany klubom nie jest publiczny; w grze logo ma proporcje 2,5 : 1, więc przy szerokości 8 cm jest niższe niż 48 mm (MODEL).
- **Plaża**: oryginalne znaki istnieją w „Księdze znaków PZPN” (pzpn.pl/federacja/ksiega-znakow-pzpn: „Beach Soccer- Ekstraklasa.pdf”, „Beach Soccer- 1 liga.pdf”; dla I i II ligi futsalu „Futsal.pdf”), ale pzpn.pl odmawia pobrania z sesji (403) — LUKA: do czasu wgrania plików znak PZPN.
- **Ligi bez własnego logo i podokręgu**: `docs/LUKI_ZNAKOW_LIG.md`.

## Stroje względem barw (2.2.0, `scripts/stroje-audyt/audyt.ts`: 5499 klubów)
Mecz 3D brał spodenki zawsze z koloru dodatku, a getry z koszulki; teraz z danych kompletu. Danych nie zmieniono, bo brak oficjalnej strony albo dwóch zgodnych źródeł:
- Podhale Nowy Targ — koszulki 2026/27 z rejestru `strojeWeryfikacja.ts`; kolor spodenek domowych niepotwierdzony (nkp.podhale.pl nie odpowiada) → białe (dodatek).
- Lech Rypin (dom biało-czarny, barwy zielono-żółte), LKS Tworków (zieleń z bielą, barwy zielono-żółte), Start Pruszcz (wyjazd podobny do domowego) — do potwierdzenia.
