# Generator naszywek rozgrywek (`src/engine/generatorNaszywek/`)

Naszywka na rękawie (i pozostałe oznaczenia rozgrywek) dla **każdego meczu, każdego zawodnika i bramkarza** — zależna od rozgrywek
TEGO meczu i szczebla klubu w BIEŻĄCYM sezonie (żywy stan `s.ligi`), więc po awansie/spadku zmienia się sama od nowego sezonu.

## API
| funkcja | opis |
|---|---|
| `naszywkaMeczu(s, mecz, klubId, o?)` | `NaszywkiMeczu { rozgrywki, wersja: ligowa/pucharowa/uefa/reprezentacja/sparingowa, naszywki[], brak?, klucz }` |
| `rozgrywkiMeczu(s, mecz, klubId)` | rozpoznanie rozgrywek z `MeczLive` (`poziom`, `puchar.nazwa`), z nazwy („Liga Mistrzów — 2. runda eliminacji”) albo `null` = liga klubu |
| `naszywkiDlaRozgrywek(s, r, klubId, o)` | to samo dla gotowego `Rozgrywki` |
| `rozgrywkiKlubu(s, klubId)` | chipy podglądu strojów klubu wg szczebla: Liga, Puchar Polski / PP ZPN, Superpuchar, LM el./LM/LE/LK, Sparing |
| `rozgrywkiKadry(kat, konf)` | chipy rozgrywek reprezentacji (A, U-21, U-19, U-17…; UEFA i inne konfederacje) |
| `naszywkiReprezentacji(s, r, o)` | naszywki kadry: odznaka rozgrywek, kampania UEFA (RESPECT / NO TO RACISM / #EQUALGAME), gwiazdki mistrza świata, złota odznaka mistrza świata, obrońca LN, 11.11 |
| `reprZRodzajuR`, `reprZEdycji`, `reprZNazwy` | rozgrywki kadry z terminarza Polski / edycji świata / nazwy |
| `ustawKontekstReprezentacji(s, k)` | kontekst dla świata 3D „Obejrzyj” (Mecz3D bez zmian widzi rozgrywki kadr) |
| `ZRODLA`, `zrodlo(k)` | wszystkie źródła trzech generatorów (URL + fragment) |

`o`: `{ niepelnoletni?, data?, obroncaUefa? }`. Silnik opisuje obraz jako `Emblemat` (`liga` / `zasob` / `sponsor` / `tekst` / `odznaka`);
`odznaka` = własny, oryginalny projekt odznaki rozgrywek (`WzorOdznaki`), rysowany przez `src/ui/odznakaRekawa.ts` (`uriOdznakiRozgrywek`);
obraz rozwiązuje UI: `src/ui/naszywkiObraz.ts` (`obrazEmblematu`, `naszywkiProjektu`, `strojMeczu`) — loga lig z `LogoLigi`
(`zrodloLogoLigi`, `zrodloZasobuLigi`), liga bez emblematu w zasobach → naszywka tekstowa (`skrotLigi`).

## Rozgrywka → naszywka → źródło
| rozgrywki | naszywka (miejsce) | pewność | źródło |
|---|---|---|---|
| PKO BP Ekstraklasa | znak Ekstraklasy, prawy rękaw ≤81 cm² | V2 (regulamin strojów niepubliczny; zdjęcia meczowe) | regEkstra2627, wikiEkstra |
| Betclic 1. Liga | logo ligi prawy rękaw ≤81 cm² + sponsor rozgrywek pod nim ≤64 cm² + nad nazwiskiem ≤80 cm² + śliniak ≤96 cm² | V | Podręcznik marketingowy PZPN 2025/26 |
| Betclic 2. / 3. Liga | logo ligi ≤81 cm² + śliniak ≤96 cm² | V | Podręcznik 2025/26 |
| IV liga, V liga, okręgowa, klasa A/B/C (ZPN, podokręgi) | emblemat rozgrywek ZPN/podokręgu (oryginalny z zasobów gry; brak → tekstowy) | gra — **w realu brak obowiązku** (IX/140 nie reguluje), konwencja gry | ix140 |
| STS Puchar Polski | odznaka „STS Puchar Polski” (prawy rękaw, `pp:sts`) + śliniak STS pod kołnierzem (`pp:sliniak`; nie u niepełnoletnich — zakaz logo bukmachera) | V2 (wzór logo niepubliczny — odznaka tekstowa, kolory STS niezweryfikowane) | stsPzpn2025 (PZPN 19.08.2025: „rękawek oraz tzw. śliniak”), Regulamin PP 2026/27 |
| Puchar Polski ZPN (wojewódzki, podokręgu) | własna odznaka PP ZPN ze skrótem związku województwa klubu | gra | ix140 |
| Superpuchar Polski | odznaka „STS Superpuchar Polski” (prawy rękaw) + śliniak STS (`superpuchar:sliniak`) | V2 | stsPzpn2025 |
| superpuchary regionalne ZPN | **brak** (udokumentowany) | — | — |
| LM / LE / LK | odznaka rozgrywek prawy rękaw ≤50 cm² — LM od baraży (play-off), LE/LK od fazy ligowej; wcześniej `brak` (eliminacje bez odznak). Obrońca trofeum — odznaka obrońcy z liczbą triumfów (starball), obrońca LE w LM / LK w LE — odznaka tytułu niższych rozgrywek. Kampania „UEFA Foundation for Children” pod odznaką (od 2021/22 zamiast RESPECT) od tej samej fazy (LM: baraże, LE/LK: faza ligowa). Odznaka obrońcy WŁASNYCH rozgrywek tylko w LM (art. 43.02; regulaminy LE/LK jej nie przewidują). **Zmiany wg fazy:** LM eliminacje → baraże (pojawia się odznaka + kampania), dalej bez zmian; LE/LK eliminacje = baraże → faza ligowa (odznaka + kampania); w **finale** dochodzi opis meczu na piersi nad herbem (`uefa:final`: „FINAŁ · MIASTO · data · drużyny”, ≤50 cm², litery ≤2 cm; miasto z `mecz.miasto`/`mecz.obiekt`, data z `mecz.data`, opcje `miastoFinalu`, `druzynyFinalu`) | V | ucl2627art43, uel2627art43, uecl2627art43, fundacjaUcl2122, UEFA Eq. Reg. 2026 art. 34 (finał), 36–38 |
| reprezentacje: LN (faza ligowa / finały, obrońca), el. EURO, EURO, el. MŚ, MŚ | osobna odznaka każdych rozgrywek (prawy rękaw) + kampania UEFA na lewym (RESPECT; NO TO RACISM w październiku; #EQUALGAME przed 2021) | V / V2 | UEFA Eq. Reg., UNL art. 55, EURO art. 59 |
| reprezentacje młodzieżowe: el./turniej U-21, U-19, U-17, MŚ U-20/U-17 | odznaki młodzieżowe (kategoria w odznace) | V2 / gra | UEFA U-19 art. 39 |
| inne konfederacje: Copa América, PNA, Puchar Azji, Złoty Puchar, LN CONCACAF, OFC, IO | odznaka kontynentalna (skrót + kolor konfederacji), bez kampanii UEFA | gra | — |
| klub zagraniczny (kluby europejskie) — liga krajowa / baraż | prawdziwy znak ligi na prawym rękawie: Premier League, Bundesliga, Eredivisie (`zagraniczne.ts`, obraz `ui/naszywkiZagraniczne.ts`); inne ligi — bez naszywki (brak oryginału); nigdy polska naszywka; numer z przodu w LaLiga i Ligue 1 | V2 | `scripts/naszywki/ZRODLA_ZAGRANICZNE.md` |
| klub zagraniczny — krajowy puchar | bez naszywki (brak oryginału bez partnera tytularnego) | V2 | j.w. |
| zwycięzca EURO / LN (kadra A UEFA) | odznaka zwycięzcy EURO i obrońcy LN w kolejnych rozgrywkach (prawy rękaw pod odznaką rozgrywek) | V2 (miejsce — konwencja gry) | UEFA Eq. Reg. 2026 art. 39, unl2627art38 |
| mistrz świata | złota odznaka mistrza (kat. A, do następnego MŚ) + gwiazdki nad herbem tylko realnym mistrzom (BRA 5, GER 4, ITA 4, URU 4, ARG 3, FRA 2, ESP 2+, ENG 1) + nowe z archiwum gry | V | FIFA Equipment Reg. |
| towarzyski | brak (Polska 7–18 XI: naszywka 11.11) | V | — |
| klubowy mistrz świata FIFA | złota odznaka na piersi (Chelsea 2025, do 2029) | V | FIFA |
| sparing | **brak** (naszywki tylko w meczach danych rozgrywek) | V | Podręcznik art. 3 ust. 2 |
| baraż | jak liga, w której grany | V | Podręcznik 2025/26 |

Dodatki z `generatorBrandinguLig`: śliniak/pola sponsora tytularnego, złota naszywka mistrza Polski (zamiast zwykłej),
jubileusz, 11 listopada. Kolejność na prawym rękawie: (1) naszywka ligi/rozgrywek, (2) pod nią sponsor rozgrywek / kampania UEFA.

## Decyzja o logach (chronione znaki)
Emblematy lig z `assets/ligi` zostają (konwencja gry). Odznaki pucharów i rozgrywek UEFA/FIFA/kadr NIE używają chronionych
logotypów (starball, logo PP/Superpucharu, logo LN/EURO/MŚ) — każda ma własny, oryginalny projekt (`odznakaRekawa.ts`).
Marki sponsorów z danych (PKO BP, Betclic, STS) nie są rysowane jako osobne logo: śliniak i pola sponsora 1. Ligi pokazują
emblemat ligi (który zawiera markę). Wymyśleni sponsorzy epoki — `logoSponsora` (fikcyjne). Kampania UEFA, 11.11, jubileusz
i odznaki reprezentacji — naszywki tekstowe.

## Hak (3D / UI)
- `src/ui/three/ukladPiersi.ts`: położenie herbu, producenta, sponsora głównego, **śliniaka** i znaków nad herbem — jedno źródło dla malowania i testera. Śliniak: „pod kołnierzykiem (centralnie z przodu)”, ≤ 96 cm² (Podręcznik marketingowy PZPN 1./2./3. Ligi, art. 6 ust. 22; art. 3 ust. 1c — „przednia, górna część koszulki”). Układ z góry na dół: kołnierz → śliniak (≤ 9 cm, ~1 cm pod ściągaczem / szpicem V / listwą) → linia herbu i producenta (przy głębokim dekolcie schodzi niżej na klatkę) → sponsor główny z odstępem ≥ 1 cm. Śliniak ZAWSZE nad linią herbu i producenta (zgłoszenia #1150 Wikęd Luzino, #1151 AKS Busko). Nigdy nie nachodzi na herb, producenta, znaki nad herbem ani kołnierz/listwę (`kolizjePiersi`). Ekstraklasa: brak znaku na piersi (marka sponsora w naszywce ligi na prawym rękawie); ligi ZPN (IV liga → klasa C): brak śliniaka.
- Limit sponsora piersi i numer z przodu: `NaszywkiProjektu.piersMaxCm2` (0 = bez sponsora — reprezentacja; 200 — UEFA; brak = 350 cm² PZPN) i `numerPrzod` (kadra: numer 12 cm pod sponsorem/herbem) — ustawia `naszywkiObraz.naszywkiProjektu` z `zasadyReklam`; zdjęcie drużyny (`zdjecie/scena3d.ts`) bierze wysokość numeru z `ukladPiersi`.
- Rękawy (`rekawy.ts`): znak/napis ≤ 8 cm szerokości na obwodzie (`REKAW.MAX_SZER`) — szerszy zawijał się za rękaw i był ucięty z boku; `sprawdzPlan` to zgłasza.
- `src/ui/three/wzorStroju.ts`: `ProjektStroju.naszywki?: NaszywkiProjektu` (`prawy[]`, `lewy[]`, `sliniak`, `plecy`, `nadHerbem[]`) — rysuje `malujProjekt`; klucz cache w `stroj3d.ts` (`kluczNaszywek`).
- `src/ui/three/Mecz3D.tsx`: `strojMeczu(s, m, klubId)` dla gospodarzy i gości → `projektZOpcji({... naszywki, sponsorzy})` (OpcjeModelu.sponsorzy = `reklamy.naKoszulce`).
- `src/ui/Stroje.tsx`: chipy `rozgrywkiKlubu` (liga / PP / PP ZPN / Superpuchar / LM / LE / LK / sparing) — także w oknie 360°.
- `src/ui/reprezentacje/StrojeKadry.tsx` (`wariantyNaszywekKadry`), `PodgladReprezentacji.tsx`: chipy rozgrywek kadry (Polska i obce, wszystkie kategorie), okno 360°.
- `src/ui/stroj360/Stroj360.tsx`: `Opcje360.rozgrywki` + `rozgrywkiStart` — chipy w oknie 360° przełączają naszywki na żywo.
- `src/ui/StrojSvg.tsx` (`StrojSvgPlaski`, zapas 2D i miniatura przed renderem 3D): rysuje `naszywki` (prawy/lewy rękaw, nad herbem, śliniak).
- `src/ui/reprezentacje/MeczSwiata.tsx` (`opisNaszywekSwiata`) i `swiat3d.ts` (`ustawKontekstReprezentacji`) — mecze świata.
- Klucz cache tekstur w `stroj3d.ts` (`kluczNaszywek`) bierze koniec URI — `uri()` w `odznakaRekawa.ts` dopisuje komentarz z hashem, żeby każda odznaka miała inny klucz.

## Tester
`npx tsx scripts/naszywki-rozgrywek/tester.ts [odznaki|kluby|reprezentacje|swiat3d]` — odznaki rozgrywek klubów i kadr; `npx tsx scripts/naszywki-rozgrywek/arkusz.ts > arkusz.html` — arkusz wszystkich odznak.

`npx tsx scripts/naszywki/tester.ts [ligi|puchary|kariera|tydzien|reklamy|smaczki|determinizm] [--sciezek N] [--pelny]`

## Ograniczenia
Regulamin Strojów Meczowych Ekstraklasy (zał. 2) niepubliczny; podręcznik marketingowy PP 2026/27 niepubliczny (użyty 2012/13);
uefa.com niedostępne z sieci — UEFA Eq. Reg. 2026 z okólnika RFEF i documents.uefa.com. Bramkarz z długimi rękawami: w `stroj3d.ts`
ręce opuszczone wzdłuż tułowia (siatka skórowana, kości ramion obrócone) — naszywki jadą z rękawem.
