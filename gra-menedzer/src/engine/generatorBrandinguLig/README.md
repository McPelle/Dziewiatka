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
| `strojOkolicznosciowy(s, r, klubId, {derby, data})` | wersja okolicznościowa (jubileusz / derby / 11.11) z warunkiem zgody |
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
| derby / jubileusz / 11.11 — strój okolicznościowy | `strojOkolicznosciowy(s, r, klubId, {derby: jestDerby(...)})` → opis + warunek zgody (ligi PZPN: zgoda PZPN/PLP; ZPN: decyzja klubu; UEFA: brak) | Podręcznik art. 6 ust. 3 |
| numery i nazwiska | 1–99 stałe na sezon, nazwisko 5,5–7,5 cm, font ligowy; ligi ZPN — wg protokołu | Podręcznik art. 6, Regulamin Ekstraklasy art. 33.1, UEFA art. 10 |
| opaska kapitana | Ekstraklasa — w barwach ligi; UEFA — opaska UEFA; reszta — klubowa | UEFA art. 42.01h |
| opaska żałobna | dozwolona za zgodą organizatora | UEFA Eq. Reg. / Podręcznik |

## Tester
`npx tsx scripts/naszywki/tester.ts kariera` (B → Ekstraklasa → spadek, komunikat), `smaczki` (mistrz, jubileusz, 11.11,
niepełnoletni, konflikty, napisy, opaski).
