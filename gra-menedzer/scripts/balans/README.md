# Balanser rozgrywki

Symuluje **setki karier gracza** na prawdziwym silniku gry (`nowaGra` → `rozpocznijKariere` → `dalejDzien` … `nowySezon`)
z botem-trenerem w kilku stylach, w różnych województwach, na różnych szczeblach (klasa B … Ekstraklasa) i w klubach
łatwych / średnich / trudnych. Mierzy tempo awansów, zwolnienia, bankructwa, finanse, wpływ decyzji i szuka exploitów.

Uzupełnia laboratorium silnika (`scripts/laboratorium/`, które kalibruje *mecze i świat AI*): tu patrzymy na grę
**oczami gracza** — czy da się za szybko / za wolno awansować, czy pieniądze się zgadzają, czy któraś decyzja łamie grę.
Scenariusze (województwa ze `SCIEZKI`, więc nowe województwa wchodzą automatycznie) i deterministyczna losowość
pochodzą z generatora testów `scripts/testy-gry/` (`wojewodztwa`, `hash`, `ustawZiarno`).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/balans/symuluj.ts                               # 48 karier × 10 sezonów (pełna siatka styl × szczebel)
npx tsx scripts/balans/symuluj.ts --kariery 240 --sezony 10 --json przed.json
npx tsx scripts/balans/symuluj.ts --kariery 20 --sezony 20 --szczeble B --style rozsadny,agresywny,mlodziezowy,bierny
npx tsx scripts/balans/symuluj.ts --z-pliku przed.json          # sam raport z zapisanego przebiegu
npx tsx scripts/balans/symuluj.ts --kariery 48 --kalibracja '{"rozwojTreningowy":0.5}' --json po.json --porownaj przed.json
npx tsx scripts/balans/symuluj.ts --sondy                       # szybkie sondy exploitów (bez sezonów, ~1 min)
```

| opcja | znaczenie | domyślnie |
|---|---|---|
| `--kariery N` | liczba karier | 48 |
| `--sezony S` | sezonów na karierę | 10 |
| `--szczeble L` | cykl szczebli startowych: `B,A,O,4L,3L,2L,1L,E` (B = klasa B, O = okręgówka, 4L = IV liga …) | `B,B,A,O,4L,3L,2L,E` |
| `--style L` | podzbiór stylów bota | wszystkie |
| `--watki W` | procesy robocze (kariery liczą się równolegle) | liczba rdzeni |
| `--ziarno Z` | ziarno przebiegu (ta sama siatka scenariuszy i te same losowania) | 1 |
| `--json plik` | zapis wyników (do `--z-pliku` / `--porownaj`) | — |
| `--porownaj plik` | tabela „przed / po” względem wcześniejszego przebiegu | — |
| `--kalibracja JSON` | wariant stałych `KALIBRACJA` **tylko w pamięci procesów** — sprawdzenie korekty bez edycji `kalibracja.ts` | — |

Czas: jeden sezon to ~12–15 s (silnik rozgrywa wszystkie ligi ścieżki dzień po dniu), 48 × 10 sezonów na 4 rdzeniach ≈ 30 min.
Postęp idzie na stderr, raport na stdout.

## Style bota (`bot.ts`)

| styl | decyzje |
|---|---|
| `rozsadny` | budżet „zrównoważony”, do 3 wzmocnień (≥ +3 OVR na pozycji, ≤ 40% kasy, bilans kolejki ≥ 0), wszystkie wolne sloty sponsorskie, akademia przy 3× nadwyżce, promocja juniorów, konferencje pod zarząd, cotygodniowe rozmowy z zawodnikami |
| `agresywny` | budżet „ambitny”, do 6 wzmocnień za 90% kasy bez patrzenia na bilans, budowy obiektów i trybuny, przyjmuje oferty pracy z wyższych lig |
| `oszczedny` | budżet „oszczędny”, tylko wolni zawodnicy, sprzedaje na każdą ofertę ≥ 0,8 × wartości, bez budów |
| `mlodziezowy` | akademia na maksa, agresywna promocja juniorów, kupuje tylko ≤ 21 lat z potencjałem |
| `handlarz` | **sonda exploitu**: kupuje najtaniej względem wartości (amatorzy, końcówki umów, wolni) i od razu wystawia po wartości rynkowej |
| `bierny` | grupa kontrolna — tylko „Dalej” (przyjmuje przedłużenie umowy trenera) |

Zwolniony bot bierze klub z listy `wolneKlubyDlaZwolnionego` (najbliższy szczebel) i gra dalej — metryki „szczebla” dotyczą
**trenera** (jak w grze), a awanse/spadki — wywalczonych w tabeli.

## Raport

1. wg szczebla startowego — awans/spadek na sezon, ≥ 1 awans w 5/10 sezonach, mediana sezonów do 1. awansu, zwolnienia, bankructwa, kasa;
2. start w klasie B — odsetek karier, które dotarły do IV ligi / III ligi / szczebla centralnego (II liga i wyżej) w 5/10/20 sezonach, wg stylu i trudności klubu;
3. style — wpływ decyzji (siła składu vs średnia ligi, miejsce, morale, zarząd, wydatki, wpływy, budowy, juniorzy);
4. klub łatwy / średni / trudny;
5. gracz vs AI tej samej siły — czy zarządzanie daje przewagę i jak dużą;
6. pieniądze (kasa wg szczebla vs roczny budżet sponsorski `generatorFinansow/stawki.ts`), zysk handlarza, rozmowy i konferencje;
7. referencje realne ze statusem OK / ZA_DUŻO / ZA_MAŁO; 8. porównanie przed/po (z `--porownaj`).

„Bankructwo” = koniec sezonu z długiem > ½ rocznego budżetu sponsorskiego szczebla albo kara punktowa PZPN.

## Referencje (szacunki — wskazówka, nie wyrocznia)

- Awans z klasy B do Ekstraklasy praktycznie nie zdarza się w < 10 sezonów (Bruk-Bet Termalica Nieciecza: ok. 16 lat z niższych
  klas, z dużym kapitałem); 5 awansów w 10 sezonów — pojedyncze kluby z inwestorem.
- W lidze 14–16 drużyn awansuje 1–2 (+ baraże), spadają 2–4 — przeciętnie ~10–30% sezonów z awansem dla klubów, które
  prowadzi ambitny gracz.
- Klub amatorski (okręgówka, A, B) ma budżet kilkanaście–kilkadziesiąt tys. zł rocznie — nie ma setek tysięcy ani milionów.
- Rotacja trenerów w Polsce jest wysoka (w Ekstraklasie ok. połowa klubów zmienia trenera w sezonie).

## Pliki

- `symuluj.ts` — CLI, siatka scenariuszy, procesy robocze, raport; `pracownik.ts` — proces roboczy (IPC);
- `kariera.ts` — jedna kariera (wybór klubu wg trudności, pętla dni, zwolnienia, zapis sezonów);
- `bot.ts` — style i decyzje (wyłącznie publiczne API silnika — to samo, co klika UI);
- `raport.ts` — agregacja, tabele, referencje; `sondy.ts` — sondy exploitów bez symulacji.

## Ograniczenia

- Bot nie gra meczów na żywo (wynik jak „szybka symulacja”), nie ustawia taktyki ręcznie (asystent), nie negocjuje transferów
  przez `transfery.ts` (używa natychmiastowego `kup`), nie ogłasza przetargów budowlanych (bezpośrednie `rozbudujObiekt`).
- Kalendarz dzienny jest kosztowny (~12–15 s/sezon) — dla stabilnych odsetków potrzeba ≥ 100 karier; małe próbki są zaszumione.
- Wzorce realne dla niższych lig to szacunki.
