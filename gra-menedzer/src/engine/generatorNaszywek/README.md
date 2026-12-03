# Generator naszywek rozgrywek (`src/engine/generatorNaszywek/`)

Naszywka na rękawie (i pozostałe oznaczenia rozgrywek) dla **każdego meczu, każdego zawodnika i bramkarza** — zależna od rozgrywek
TEGO meczu i szczebla klubu w BIEŻĄCYM sezonie (żywy stan `s.ligi`), więc po awansie/spadku zmienia się sama od nowego sezonu.

## API
| funkcja | opis |
|---|---|
| `naszywkaMeczu(s, mecz, klubId, o?)` | `NaszywkiMeczu { rozgrywki, wersja: ligowa/pucharowa/uefa/reprezentacja/sparingowa, naszywki[], brak?, klucz }` |
| `rozgrywkiMeczu(s, mecz, klubId)` | rozpoznanie rozgrywek z `MeczLive` (`poziom`, `puchar.nazwa`), z nazwy („Liga Mistrzów — 2. runda eliminacji”) albo `null` = liga klubu |
| `naszywkiDlaRozgrywek(s, r, klubId, o)` | to samo dla gotowego `Rozgrywki` |
| `ZRODLA`, `zrodlo(k)` | wszystkie źródła trzech generatorów (URL + fragment) |

`o`: `{ niepelnoletni?, data?, obroncaUefa? }`. Silnik opisuje obraz jako `Emblemat` (`liga` / `zasob` / `sponsor` / `tekst`);
obraz rozwiązuje UI: `src/ui/naszywkiObraz.ts` (`obrazEmblematu`, `naszywkiProjektu`, `strojMeczu`) — loga lig z `LogoLigi`
(`zrodloLogoLigi`, `zrodloZasobuLigi`), liga bez emblematu w zasobach → naszywka tekstowa (`skrotLigi`).

## Rozgrywka → naszywka → źródło
| rozgrywki | naszywka (miejsce) | pewność | źródło |
|---|---|---|---|
| PKO BP Ekstraklasa | znak Ekstraklasy, prawy rękaw ≤81 cm² | V2 (regulamin strojów niepubliczny; zdjęcia meczowe) | regEkstra2627, wikiEkstra |
| Betclic 1. Liga | logo ligi prawy rękaw ≤81 cm² + sponsor rozgrywek pod nim ≤64 cm² + nad nazwiskiem ≤80 cm² + śliniak ≤96 cm² | V | Podręcznik marketingowy PZPN 2025/26 |
| Betclic 2. / 3. Liga | logo ligi ≤81 cm² + śliniak ≤96 cm² | V | Podręcznik 2025/26 |
| IV liga, V liga, okręgowa, klasa A/B/C (ZPN, podokręgi) | emblemat rozgrywek ZPN/podokręgu (oryginalny z zasobów gry; brak → tekstowy) | gra — **w realu brak obowiązku** (IX/140 nie reguluje), konwencja gry | ix140 |
| STS Puchar Polski | logo PP na obu rękawach ≤49 cm² | V2 | PP 2012/13 prawa marketingowe, Regulamin PP 2026/27 |
| Puchar Polski ZPN (wojewódzki, podokręgu) | znak związku („Puchar Polski WMZPN”) | gra | ix140 |
| Superpuchar Polski | logo Superpucharu | NV | Regulamin PP 2026/27 |
| superpuchary regionalne ZPN | **brak** (udokumentowany) | — | — |
| LM / LE / LK od eliminacji | odznaka rozgrywek (starball / LE / LK) prawy rękaw ≤50 cm²; od fazy ligowej + kampania RESPECT pod odznaką | V | UEFA Equipment Regulations 2026 art. 37, 36.01b |
| reprezentacje (LN, el. MŚ/ME) | odznaka rozgrywek + kampania UEFA; towarzyskie — brak | V | UEFA Eq. Reg. |
| sparing | **brak** (naszywki tylko w meczach danych rozgrywek) | V | Podręcznik art. 3 ust. 2 |
| baraż | jak liga, w której grany | V | Podręcznik 2025/26 |

Dodatki z `generatorBrandinguLig`: śliniak/pola sponsora tytularnego, złota naszywka mistrza Polski (zamiast zwykłej),
jubileusz, 11 listopada. Kolejność na prawym rękawie: (1) naszywka ligi/rozgrywek, (2) pod nią sponsor rozgrywek / kampania UEFA.

## Decyzja o logach (chronione znaki)
Gra już zawiera loga lig, PP i UEFA w `assets` (konwencja gry, użytek prywatny) — naszywki je REUŻYWAJĄ, nie dodają nowych.
Marki sponsorów z danych (PKO BP, Betclic, STS) nie są rysowane jako osobne logo: śliniak i pola sponsora 1. Ligi pokazują
emblemat ligi (który zawiera markę). Wymyśleni sponsorzy epoki — `logoSponsora` (fikcyjne). Kampania UEFA, 11.11, jubileusz
i odznaki reprezentacji — naszywki tekstowe.

## Hak (3D / UI)
- `src/ui/three/wzorStroju.ts`: `ProjektStroju.naszywki?: NaszywkiProjektu` (`prawy[]`, `lewy[]`, `sliniak`, `plecy`, `nadHerbem[]`) — rysuje `malujProjekt`; klucz cache w `stroj3d.ts` (`kluczNaszywek`).
- `src/ui/three/Mecz3D.tsx`: `strojMeczu(s, m, klubId)` dla gospodarzy i gości → `projektZOpcji({... naszywki, sponsorzy})` (OpcjeModelu.sponsorzy = `reklamy.naKoszulce`).
- `src/ui/Stroje.tsx`: przełącznik wersji ligowa / pucharowa / UEFA.

## Tester
`npx tsx scripts/naszywki/tester.ts [ligi|puchary|kariera|tydzien|reklamy|smaczki|determinizm] [--sciezek N] [--pelny]`

## Ograniczenia
Regulamin Strojów Meczowych Ekstraklasy (zał. 2) niepubliczny; podręcznik marketingowy PP 2026/27 niepubliczny (użyty 2012/13);
uefa.com niedostępne z sieci — UEFA Eq. Reg. 2026 z okólnika RFEF i documents.uefa.com. Bramkarz z długimi rękawami w pozie A
(siatka statyczna w `stroj3d.ts`) wygląda jak z rozłożonymi rękami — poprawka nietrywialna, poza tym zadaniem.
