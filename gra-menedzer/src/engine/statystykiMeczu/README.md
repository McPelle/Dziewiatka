# statystykiMeczu — ziarno meczu, pełne statystyki, mapy, wskaźniki na 90', różnice modeli (łatka 2.1.20)

Punkty przeglądu 150: **P43** (ziarno losowania meczu), **P44** (pełne statystyki obu drużyn), **P45** (mapa strzałów
i mapy ciepła w relacji i po meczu), **P49** (statystyki na 90 minut), **P52** (model szybki a mecz na żywo).

## KROK 0 — źródła i definicje

| Temat | Źródło / podstawa | Co bierzemy |
|---|---|---|
| Wymiary pola karnego | IFAB, Przepisy gry, Przepis 1 (16,5 m × 40,32 m) | strefa „akcja w polu karnym” na osi 0–100 boiska 105 × 68 m |
| Minuty, mecze, per 90 | jak w statystykiLigowe (README tam): minuty z przebiegu meczu | wskaźnik na 90' = wartość / minuty × 90, próg 90 minut |
| Liczby meczu | **wyłącznie silnik** (tor piłki `m.sekwencja`, `m.staty`) | nic nie jest skalowane do „realnych” średnich ligowych |
| Różnice modeli | pomiar skryptem `scripts/statystyki-meczu/pomiar-modeli.ts` | `pomiarModeli.json` (ziarno i liczba meczów w pliku) |

Nie ma oficjalnego źródła dla definicji zdarzeń w uproszczonym torze piłki — definicje poniżej są **własnym, neutralnym
modelem odczytu** (opisanym tutaj), nie danymi zewnętrznymi.

## P43 — ziarno meczu (`los.ts`)

`meczNaZywo.ts` losuje przez globalne `Math.random`. Start meczu (`rozpocznijMeczNaZywo`) i każdy krok minuty
(`krokMinuty`) idą przez `zLosem` / `zLosemMeczu`: na czas wywołania `Math.random` = mulberry32 ze stanem `m.losM`
(zapisywanym razem z meczem), potem przywracany jest poprzedni generator.

* ziarno = `ziarnoMeczu(sezon, kolejka, gospodarz, gość)` + `s.licznikDni` + `s.ziarnoMeczow` (ziarno kariery, losowane raz);
* ten sam stan gry → ten sam mecz; wczytanie zapisu przed meczem nie zmienia wyniku; przerwany mecz po wczytaniu gra dalej
  tym samym strumieniem; inna decyzja gracza → inna gałąź (tak ma być);
* globalny strumień losowania nie przesuwa się w trakcie meczu, więc mecz nie zmienia losów reszty świata;
* poza ziarnem zostają funkcje wołane z UI między minutami (zmiana, okrzyk, mowa w przerwie, kolejny karny w serii).
  Stary zapis meczu bez `m.losM` gra dotychczasowym `Math.random`.

## P44 — pełne statystyki (`zbieranie.ts`)

Hak: koniec `krokMinuty` → `zbierzMinute(m)` (czyta tor tej minuty, albo `m.sekwencjaKonca` na końcu połowy). Odcinek toru =
zagranie od nośnika punktu i do punktu i+1. Definicje:

* **podanie** — odcinek po ziemi / górą od zawodnika drużyny; **celne** — kończy się u partnera;
* **przechwyt** — podanie po ziemi kończy się u rywala (to także pojedynek na ziemi wygrany przez przechwytującego);
* **pojedynek w powietrzu** — piłka górą kończy się u rywala albo u partnera na połowie rywala; wygrywa drużyna odbierającego;
* **pojedynek na ziemi** — przechwyt po ziemi albo faul (wygrywa faulowany);
* **wybicie** — zagranie z własnego pola karnego, które nie trafia do partnera (wiersz widoczny, gdy > 0);
* **akcja w polu karnym** — nośnik drużyny w polu karnym rywala (raz na akcję minuty);
* **interwencje bramkarza, faule, spalone, strzały, xG, rożne, posiadanie** — `m.staty` (silnik);
* zawodnik (`PZ`): podania, celne, **podania kluczowe** (ostatnie podanie partnera do strzelca), strzały, xG×100, przechwyty,
  wygrane pojedynki. Strzelec — 2.1.21: zapisywany u źródła (`zapiszStrzal` przy każdym liczniku strzałów w `meczNaZywo.ts`: akcja, dobitka, główka, stały fragment, kontra, rzut karny i wolny) — suma strzałów zawodników = licznik drużyny.

Tor piłki silnika to jedna akcja na minutę (kilka punktów), więc liczby podań są mniejsze niż w statystykach prawdziwych
meczów — pokazujemy je bez skalowania, bo to dokładnie to, co policzył silnik.

## P45 / zapis po meczu (`zapis.ts`)

Hak w `statystykiLigowe/rejestr.ts` (adaptery meczu szybkiego i na żywo, wołane z `mecz.ts` dla każdego meczu):
`s.statyMeczow` — mecze śledzonych klubów (liga gracza i jego zespoły), maks. 80, z modelem (`naZywo` / `szybki`).
Mecz klubu gracza liczony modelem na żywo dostaje analizę (`realizmMeczu.zapiszAnalize`: mapa strzałów, mapy ciepła,
skróty), także wtedy, gdy gracz go nie oglądał — relacja po meczu (`ui/mecz/Relacja`) jest taka sama w karierze menedżera
i zawodnika. Mecz oglądany na żywo zapisuje analizę wcześniej (UI, z oprawą) i nie jest nadpisywany.

## P49 — na 90 minut (`na90.ts`)

Nowe liczniki zawodnika w `statystykiLigowe` (`LZ`): strzały, xG×100, podania kluczowe, podania, celne, przechwyty i
`minP` — minuty w meczach modelu na żywo. Gole i asysty na 90' liczą się ze wszystkich minut; xG, strzały i podania
kluczowe — z `minP` (model szybki ich nie zna, więc nie zaniża wskaźnika). Widoki: profil zawodnika (sezon i kariera),
Mecze w karierze zawodnika, raport skauta, porównanie z kolegą (profil umiejętności).

## P52 — model szybki a mecz na żywo (`modele.ts`, `pomiarModeli.json`)

`npx tsx scripts/statystyki-meczu/pomiar-modeli.ts --mecze 600 --zapisz` — te same pary (terminarz szczebli 1–4),
izolacja stanu zawodników, mecze AI. Mierzy gole, W/R/P gospodarza, 0:0, żółte, czerwone i urazy na mecz.
`roznicaModeli(poziom)` zwraca różnice istotne statystycznie (≈95%: odsetki — test dwóch proporcji, liczby na mecz —
Poisson). Ostrzeżenie widać w ustawieniu „Symulacja meczów innych drużyn” i w relacji meczu policzonego modelem szybkim.

## Luki

* Model szybki nie liczy podań, pojedynków ani mapy strzałów — relacja takiego meczu pokazuje tylko wynik, xG i ostrzeżenie.
* (2.1.21) Wszystkie strzały z meczu mają strzelca. Losowania komentarza idą osobnym strumieniem (`zTekstem`, ziarno z ziarna meczu) — tekst nie zmienia wyniku; kadra sędziów nie zależy od nazwiska trenera.
