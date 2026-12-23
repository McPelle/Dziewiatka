# Laboratorium silnika

Bezgłowy (bez UI) program, który rozgrywa **tysiące meczów i pełne sezony na prawdziwym silniku gry** (`src/engine/*`)
i porównuje statystyki z realiami polskiej piłki na każdym szczeblu — od PKO BP Ekstraklasy po Klasę C.
Służy do kalibracji: stałe dostrojone na jego podstawie są w jednym miejscu — `src/engine/kalibracja.ts`.

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/laboratorium/symuluj.ts --sezony 3 --poziom 1            # Ekstraklasa
npx tsx scripts/laboratorium/symuluj.ts --sezony 2 --poziom wszystkie    # cała piramida (~2–3 min)
npx tsx scripts/laboratorium/symuluj.ts --sezony 0 --poziom 5,6 --mecze 5000 --na-zywo 500
npx tsx scripts/laboratorium/symuluj.ts --sezony 3 --json wynik.json --ziarno 42
```

| opcja | znaczenie | domyślnie |
|---|---|---|
| `--sezony N` | pełne sezony kalendarza dziennego (warstwa SEZONY; `0` = pomiń) | 2 |
| `--poziom X` | `1`–`9` (1 = Ekstraklasa … 9 = Klasa C), lista `1,5,7` albo `wszystkie` | wszystkie |
| `--mecze M` | mecze ligowe ze zdarzeniami na szczebel (warstwa MECZE) | 2000 |
| `--na-zywo K` | mecze minuta po minucie na szczebel (warstwa NA ŻYWO) | 150 |
| `--puchar P` | pary pucharowe AI na każdą różnicę szczebli | 3000 |
| `--ziarno Z` | ziarno losowania — przebieg powtarzalny | brak |
| `--json [plik]` | wynik jako JSON (stdout albo plik) | — |
| `--cicho` | bez postępu na stderr | — |

Wynik to tabela: **warstwa · metryka · wartość w grze · referencja ± tolerancja · status (OK / ZA_DUŻO / ZA_MAŁO) · próbka · źródło**.
Do tego najczęstsze wyniki meczów, krzywa rozwoju zawodników wg wieku i niespodzianki pucharowe.

## Warstwy

1. **SEZONY** — `nowaGra` + gracz-bot w Ekstraklasie (jej kalendarz ma najwięcej kolejek, więc wszystkie ligi grają pełny
   sezon w kalendarzu dziennym), `dalejDzien` do końca sezonu, potem `nowySezon` (awanse, spadki, starzenie, rynek AI).
   Mierzy: gole, 1X2, 0:0, 5+ goli, tabele (mistrz / pierwsze miejsce spadkowe / ostatni — pkt na mecz, bez kar PZPN za długi),
   najdłuższą serię zwycięstw, urazy (liczba, dni, % kadry niedostępnej — zliczane dzień po dniu), przyjścia do klubów
   (rejestr transferów), mediany kwot transferów i pensji, frekwencję (`derby.ts: frekwencja`), OVR lig i jego dryf,
   liczebność kadr, rozwój OVR wg wieku (z pola / bramkarze), niespodzianki w pucharze ścieżki.
2. **MECZE** — mecze ligowe przez `zagrajMecz(…, zZdarzeniami = true)` — ten sam model, co mecze tła; widać kartki,
   karne, urazy, minuty goli, prowadzenie do przerwy, rozrzut żółtych kartek między meczami.
3. **NA ŻYWO** — `rozpocznijMeczNaZywo` + `dograjDoKonca`: model meczu oglądanego przez gracza (minuta po minucie).
4. **PUCHAR AI** — pary „niższa liga u siebie vs wyższa” rozstrzygane jak mecze pucharowe AI (`rozstrzygnij`, dogrywka, karne).

Silnik losuje przez `Math.random` — `--ziarno` podmienia go na deterministyczny generator (mulberry32).

## Źródła wartości referencyjnych

Wszystkie referencje są w `wzorce.ts`, każda z oznaczeniem źródła:

- **[E]** Ekstraklasa, sezony 2018/19–2024/25 (ekstraklasa.org, 90minut.pl, ekstrastats.pl) — wartości przybliżone,
  wielosezonowe: ~2,6–2,95 gola/mecz, gospodarze ~43–46%, remisy ~25–29%, 0:0 ~6–9%, żółte ~4,3–5,0, czerwone ~0,15–0,25,
  karne (era VAR) ~0,28–0,33/mecz przy skuteczności ~75–80%, mistrz 1,85–2,24 pkt/mecz, ostatni ~0,7–0,9, frekwencja ~9–11 tys.
- **[U]** UEFA Elite Club Injury Study (Ekstrand i in., BJSM 2011 i kolejne raporty): ~50 urazów na drużynę (25 zawodników)
  na sezon, ~12% kadry stale niedostępne.
- **[TM]** Transfermarkt — przyjścia do klubów Ekstraklasy / 1. Ligi (8–14 na sezon), kwoty transferów.
- **[M]** mikro-statystyki lig europejskich (Opta / footystats): ~13% goli w 1–15', ~22% w 76–90+'; prowadzący do przerwy
  wygrywa ~70%, przegrywa ~9%; wariancja/średnia żółtych ≈ 1,1–1,4; pensje Ekstraklasy ~40–60 tys. zł/mies. (media, raporty).
- **[D]** krzywe wieku — szczyt 26–29 lat (np. Dendir 2016), bramkarze później; przełożone na skalę OVR gry: **szacunek**.
- **[SZ]** **szacunek** — dla niższych lig brak pełnych publicznych statystyk; wartości wywiedzione z tabel 90minut.pl /
  regionalnych serwisów wyników i ogólnych prawidłowości (więcej goli, mniej remisów, większy rozrzut punktów niżej).
- **[P]** pochodna rozkładu Poissona przy referencyjnej średniej goli.

Statusy dla [SZ] traktuj jako wskazówkę, nie wyrocznię. Tolerancje są celowo szerokie.

## Kalibracja

Stałe w `src/engine/kalibracja.ts` (obiekt `KALIBRACJA`, w pełni typowany, z opisem „wcześniej / dlaczego”).
Silnik czyta je w `mecz.ts` (mecze tła), `meczNaZywo.ts` (mecz na żywo) i `sezon.ts` (rozwój, kadry i rynek AI).
Po zmianie stałych uruchom laboratorium i sprawdź podsumowanie `OK / ZA_DUŻO / ZA_MAŁO`.

## Diagnoza dryfu OVR

Wiersz „Przepływy kadr / sezon” rozkłada zmianę średniego OVR kadr szczebla na: zawodników, którzy zostali (i ich rozwój),
odeszli, przyszli „z góry” (w tym całe kadry spadkowiczów), „z dołu” (beniaminkowie) i nowych (nabór, regeny).
Wiersz „OVR ligi po kolejnych sezonach” pokazuje średnią „szesnastki” klubów po każdym sezonie.

## Znane ograniczenia

- Pierwszy sezon: niższe ligi zyskują ~1,5–3 OVR (stan startowy generatora leży poniżej równowagi świata); od 2. sezonu
  średnie są stabilne (±0,5/sezon).
- Urazy: urazy treningowe AI są (od kalibracji 2), ale % kadry niedostępnej (~4–5%) wciąż poniżej wartości UEFA dla elity
  (~12%) — gra pomija urazy 1–2-dniowe, które w statystyce UEFA są liczone.
- Frekwencja to baza `frekwencja()` (bez modyfikatorów liczonych tylko dla klubu gracza).
- Pensje w II lidze i niżej są 2–4× poniżej szacunków medialnych. Podniesienie `PENSJA_BAZA` (swiat.ts) bez równoległej
  zmiany przychodów (`SPONSOR_SEZON`, `PRAWA_TV`, bilety) wpędziłoby kluby AI w długi i kary punktowe PZPN
  (`karyFinansowe`) — to zadanie na osobną kalibrację ekonomii.
- Krótkie przebiegi (1–2 sezony) mają duży szum w metrykach tabel — porównuj średnie z kilku ziaren (`--ziarno`).

## Kartki w Ekstraklasie — jeden wzorzec (sesja 6, 23.12)

Decyzja koordynatora: jeden wzorzec dla laboratorium silnika i laboratorium 3D. Jest nim najnowszy pełny sezon ze sprawdzalnym źródłem.

**Źródło:** PKO BP Ekstraklasa 2025/26, ekstraklasa.org, statystyki drużynowe (`?tab=team&season=2025-2026&ranking=druzynowe-zolte-kartki` i `...czerwone-kartki`).

| Sezon | Żółte (18 klubów) | Na mecz (306) | Czerwone | Na mecz |
|---|---|---|---|---|
| 2025/26 | 1215 | 3,97 | 44 | 0,14 |
| 2024/25 | 1175 | 3,84 | 53 | 0,17 |

**Kalibracja** `engine/kalibracja.ts`, tylko indeks Ekstraklasy:
- `kartki.zolteSzczebla[0]`: 1,35 → 1,13;
- `kartkiNaZywo.zolteSzczebla[0]`: 1,42 → 1,20.

**Wynik** (3000 meczów symulacji i 600 na żywo, ziarno 7):

| Miara | Symulacja | Na żywo |
|---|---|---|
| żółte | 3,88 | 3,99 |
| czerwone | 0,20 | 0,19 |
| gole | 2,78 | 2,75 |
| karne | — | 0,27 |

Strażnik w parytecie (kolejki z terminarza na świeżym świecie, bez kumulacji sezonu): symulacja 3,90, na żywo 3,60 — oba w paśmie.

Mecz 3D odgrywa sekwencje meczu na żywo, więc ma te same kartki.

**Strażnik:** parytet 197 — symulacja i na żywo w paśmie 3,97 ± 0,4 i zgodne ze sobą (±15%).

**Niższe szczeble:** brak oficjalnego źródła ZPN/PZPN o kartkach. Decyzja koordynatora 23.12: wzorzec jak Ekstraklasa, oznaczony `[EK]+MODEL`
(żółte 3,97 ± 0,9, czerwone 0,14 ± 0,12).

**Kalibracja:** `kartki.czerwoneSzczebla` 1,1–1,5 → 1 na wszystkich szczeblach. Wcześniej był to szacunek bez źródła, a symulacja dawała na niższych
szczeblach 0,26–0,34 czerwonej, przy 0,14–0,22 w meczu na żywo.

**Wynik** (1500 + 300 meczów na szczebel, ziarno 7):
- żółte 3,39–4,75;
- czerwone 0,20–0,23 w symulacji i 0,13–0,21 na żywo;
- gole bez zmian.

Wszystko w normie.

**Do sesji 1:** na niższych szczeblach symulacja daje więcej goli niż mecz na żywo (np. klasa C 4,46 wobec 3,71). Ten rozjazd istniał wcześniej i nie jest częścią tej zmiany.
