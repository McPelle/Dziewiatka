# Generator brandingu lig (`src/engine/generatorBrandinguLig/`)

Sponsor tytularny rozgrywek na stroju, konflikty branżowe, smaczki (mistrz, jubileusz, okolicznościowe, numery, opaski) —
wszystko ze źródłami (`generatorNaszywek/zrodla.ts`) i zintegrowane z naszywkami (A) i reklamami (B).

## API
| funkcja | opis |
|---|---|
| `sponsorTytularnyLigi(nazwaWewn)` | sponsor z nazwy handlowej sezonu (`nazwaLigi`: dane 2026/27 albo wymyślony sponsor epoki) |
| `naszywkiSponsoraLigi(r, {niepelnoletni})` | śliniak / pola sponsora rozgrywek (1.–3. Liga) |
| `konfliktySponsorow(r, umowy)` | konflikt branżowy (wyłączność) i skutek dla umowy |
| `naszywkiOkolicznosciowe(s, r, klubId, o)` | mistrz Polski (złota), jubileusz (co 25 lat od założenia), 11.11 |
| `edycjeMeczu` / `edycjaMeczu(s, r, klubId, {derby, data, u_siebie, barwy, wzor})` | edycja specjalna stroju w meczu: PROJEKT koszulki + warunek zgody (edycje.ts) |
| `katalogEdycji(s, r, klubId, {barwy, wzor, derby})` | edycje klubu w sezonie z terminami (ekran Stroje) |
| `opaskaKapitana(r, {data, barwy})`, `opaskaZalobna(powod)` | opaski (rysowane na rękawie: wzorStroju `opaski`) |
| `nazwiskoNaKoszulce`, `numerNaSpodenkach`, `fairPlay` | napisy z polskimi znakami, numer na spodenkach, Fair Play |
| `brakiOznaczen`, `zasadyNapisow`, `opaski` | udokumentowane braki (gwiazdki, PP), numery/nazwiska, opaski |
| `komunikatNaszywek(s)` | hak w `sezon.ts` → `nowySezon`: „🧵 Nowe naszywki ligowe na koszulkach: …” gdy zestaw ligowy się zmienił |

## Sponsor tytularny → miejsce
| szczebel | na stroju | źródło |
|---|---|---|
| PKO BP Ekstraklasa | w naszywce ligi (prawy rękaw) | regulamin strojów niepubliczny; zdjęcia meczowe (V2) |
| Betclic 1. Liga | śliniak ≤96 cm², pod logo ligi na prawym rękawie ≤64 cm², nad nazwiskiem ≤80 cm² | Podręcznik 2025/26 (V) |
| Betclic 2./3. Liga | śliniak ≤96 cm² | Podręcznik 2025/26 (V) |
| IV liga i niżej | sponsor ZPN tylko w nazwie (nazwyOficjalne) — brak obowiązku na stroju → miejsce: emblemat ZPN; liga bez sponsora — tylko emblemat | IX/140 |
| niepełnoletni | bez logotypu sponsora tytularnego | Podręcznik 2025/26 art. 6 ust. 22 |

Awans/spadek: to samo miejsce zmienia się samo od nowego sezonu (emblemat ZPN → Betclic 3. Liga → 2. → 1. → PKO BP
Ekstraklasa i z powrotem) — szczebel z żywego stanu, komunikat w wiadomościach przed sezonem. Zmiana sponsora epoki (nazwa
handlowa) też daje nowy klucz i komunikat.

## Konflikty branżowe
Podręcznik 2025/26 **nie zakazuje** konkurencyjnych sponsorów klubu na stroju; art. 9 daje PZPN wyłączność danych
bukmacherskich. Skutek w grze: brak zakazu, mniej nośników (bez ścianek ligowych/tablicy centralnej), wycena ×0,9
(bukmacher vs Betclic/STS) / ×0,95 (inne branże).

## Smaczki
| element | decyzja | źródło |
|---|---|---|
| naszywka mistrza Polski | złota naszywka Ekstraklasy w sezonie po tytule (zastępuje zwykłą), nie w UEFA | praktyka ligi (V2) |
| gwiazdki za tytuły | **brak** — regulaminy PZPN/Ekstraklasy nie przewidują (analogia: Futsal Ekstraklasa dopuszcza) | futsalStroje2014 |
| zdobywca PP | **brak** naszywki — brak przepisu | Regulamin PP 2026/27 |
| jubileusz (rok założenia) | „N LAT” nad herbem ≤12 cm² w roku jubileuszu (co 25 lat) | Podręcznik: koszulka okolicznościowa za zgodą PZPN/PLP |
| 11 listopada | „11.11” nad herbem 7–15.11 | jw. |
| Respect | odznaka kampanii UEFA pod odznaką rozgrywek | UEFA art. 36.01b |
| stroje okolicznościowe | prawdziwe projekty — tabela niżej | Podręcznik art. 6 ust. 3–5, UEFA 14.04, 32 |
| numery i nazwiska | 1–99 stałe na sezon, nazwisko 5,5–7,5 cm, font ligowy; ligi ZPN — wg protokołu | Podręcznik art. 6, Regulamin Ekstraklasy art. 33.1, UEFA art. 10 |
| opaska kapitana | Ekstraklasa — w barwach ligi; UEFA — opaska UEFA; reszta — klubowa | UEFA art. 42.01h |
| opaska żałobna | dozwolona za zgodą organizatora | UEFA Eq. Reg. / Podręcznik |

## Tester
`npx tsx scripts/naszywki/tester.ts kariera` (B → Ekstraklasa → spadek, komunikat), `smaczki` (mistrz, jubileusz, 11.11,
niepełnoletni, konflikty, napisy, opaski).

## Edycje specjalne (edycje.ts) — projekt koszulki + zgoda
**Prawdziwy klub gra zawsze w prawdziwym stroju** (2.3.0): bez koszulki derbowej, retro i różowej; na jubileusz tylko herb jubileuszowy, na 11 listopada tylko
flaga i napis na karku, w meczu charytatywnym tylko logo fundacji zamiast sponsora. Źródła i jedyna potwierdzona koszulka derbowa (Wisła Kraków,
20.02.2026, przed początkiem gry) — komentarz `prawdziwyStroj`. Tabela niżej to projekty klubów stworzonych w grze (MODEL).

| edycja | kiedy | projekt (rysuje wzorStroju) | zgoda |
|---|---|---|---|
| jubileusz (co 25 lat, rok z `Klub.zalozony` albo data/zalozenie) | mecze u siebie w sezonie jubileuszu | kołnierz polo, złoty ściągacz i mankiety, herb w złotym wieńcu z latami, „1926 · 2026” na karku; w UEFA tylko herb jubileuszowy (≤100 cm², art. 14.04) | Ekstraklasa S.A. (NV) / PZPN-PLP art. 6 ust. 3 (V) / ZPN — brak przepisu / UEFA 14.04 |
| derby | derby u siebie (`jestDerby`) | wzór z historii klubu (szarfa / połówki / pasy / obręcze — inny niż zwykły), hasło lokalne na karku | jw. |
| niepodległościowa | 7–15 listopada | biało-czerwone mankiety, flaga i „NIEPODLEGŁA” na karku; gdy biel i czerwień dałyby >3 kolory (art. 6 ust. 5) — tylko flaga | jw. |
| retro | rok 25./50. rocznicy mistrzostwa | kopia koszulki mistrzowskiej: jednolita, polo, „MISTRZ 2001” | jw. |
| charytatywna | jedna kolejka u siebie (z hasza klubu) | logo fikcyjnej fundacji „{miasto} Pomaga” zamiast sponsora na piersi (sponsor odstępuje 1 mecz) | jw.; UEFA art. 32 (fundacja non-profit, apolityczna) |
| profilaktyczna („różowa”) | 2. połowa października, część klubów | różowe numery, nazwiska, mankiety (gdy numer nadal kontrastuje — art. 6 ust. 12) | jw. |
Sparing, reprezentacja, mecze wyjazdowe (jubileusz, derby) — bez edycji. Wszystkie napisy bez treści politycznych/religijnych (IFAB Przepis 4 pkt 5).

## Opaski, napisy, numery, Fair Play
- **Opaska kapitana** (lewy rękaw): UEFA eliminacje — klubowa (art. 42.01h: ≤50 cm², bez ozdób), UEFA od fazy ligowej — kampanii UEFA (RESPECT), Ekstraklasa — ligowa (NV), kolejka 11.11 — biało-czerwona (gra), reszta — klubowa. Żadnych opasek z przekazem politycznym/światopoglądowym (IFAB Przepis 4 pkt 5; UEFA 42.01h).
- **Czarna opaska żałobna**: cała drużyna (lewy rękaw; kapitan — prawy); w meczu 3D przy okazji „pamięć zmarłego kibica” (generatorKibicow/okazje).
- **Nazwiska**: WIELKIE litery z polskimi znakami (`toLocaleUpperCase("pl-PL")`; UEFA 11.04 — alfabet łaciński), dopuszczalny pseudonim (Podręcznik art. 6 ust. 13).
- **Numer na spodenkach**: przód prawej nogawki 10–12 cm (Podręcznik art. 6 ust. 11; UEFA 10.05: dowolna nogawka 10–15 cm), herb na lewej nogawce (art. 6 ust. 19), prawa nogawka bez logotypów (art. 6 ust. 27).
- **Fair Play**: brak naszywki w ligach (klasyfikacja Fair Play kończy się nagrodą — Regulamin Ekstraklasy art. 36); w UEFA rolę pełni odznaka RESPECT.
- **Krój kołnierza z danych** (`OpcjeStroju3D.kolnierz`, `Kit.kolnierz`, `StrojRysunek.kolnierz`: okragly / v / polo / stojka→polo); brak pola — gra dobiera krój sama.
- **Bramkarz w 3D** (stroj3d.ts): siatka skórowana, ręce opuszczone wzdłuż tułowia (`rekaWzdluzTulowia`), nadruk liczony z pozy spoczynkowej — jedzie z rękawem; `rozlozoneRece: true` przywraca pozę A.
