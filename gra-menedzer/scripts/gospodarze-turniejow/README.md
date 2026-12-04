# Gospodarze turniejów

Moduł `src/engine/gospodarzeTurniejow/` ustala, kto organizuje każdy turniej reprezentacji (i finały klubowe) przez całą
karierę: **prawdziwi gospodarze tam, gdzie są znani**, dalej **wybór federacji w świecie gry** — deterministycznie
z ziarna kariery i zapisany w stanie gry (`s.gospodarzeTurniejow`).

## Pliki

| plik | rola |
|---|---|
| `src/engine/gospodarzeTurniejow/dane/znani.ts` | znani gospodarze (stan 4.12.2026), kandydatury, historia gospodarzy; źródła w polu `zrodlo` (nie w UI) |
| `dane/stadiony.ts` | stadiony ≥ 8000 miejsc wg kraju (Wikidane) — generowane skryptem `pobierz_stadiony.py` |
| `dane/regiony.ts` | grupy sąsiadów (wspólne kandydatury), pary bez wspólnych ofert, strefy AFC, kraje bez prawa organizacji |
| `turnieje.ts` | cykle turniejów: lata edycji, wyprzedzenie decyzji, wymogi stadionów, rotacja, awans gospodarza |
| `generator.ts` | wybór gospodarza (oferty pojedyncze i wspólne, ocena, łagodzenie zasad) |
| `stan.ts` | API: `gospodarze`, `gospodarzeEdycji`, `nazwaZGospodarzem`, `awansGospodarzy`, `gospodarzLNF`, `gospodarzMiniTurnieju`, `edycjeGospodarzy` |
| `swiat.ts` | integracja ze światem reprezentacji: gospodarz w turnieju, stadion każdego meczu, gospodarz u siebie |
| `hak.ts` | hak dnia: wiadomość o wyborze gospodarza i wpis w kronice |

## Zasady generatora

- **Kiedy**: decyzja na N lat przed turniejem (MŚ 7, MŚ kobiet 8, EURO 5, PNA 4, ME U-21 3, młodzież 1–3, finały UEFA 2);
  gracz dostaje wiadomość w dniu ogłoszenia (wielkie turnieje zawsze, młodzieżowe — gdy dotyczą Polski).
- **Rotacja**: MŚ — bez konfederacji dwóch poprzednich edycji; MŚ kobiet i igrzyska — bez poprzedniej; Copa América —
  kolejka CONMEBOL; Puchar Azji — naprzemiennie Zachód/Wschód; Złoty Puchar zawsze z USA; Klubowe MŚ — chętnie gospodarz
  najbliższych MŚ; finały LM/LE/LK w trzech różnych krajach.
- **Powtórki**: kraj nie organizuje tej samej imprezy przez `bezPowt` edycji; MŚ U-17 — bloki po 5 lat (jak Katar 2025–29).
- **Infrastruktura**: liczba stadionów o wymaganej pojemności i największy obiekt (z danych); duże federacje mogą
  obiecać budowę (brakuje do 35% obiektów).
- **Wspólne kandydatury**: sąsiedzi z `REGIONY`, gdy każdy wnosi stadion; bez par z `BEZ_WSPOLNEJ`.
- **Ocena**: infrastruktura, wielkość federacji (siła, zamożność), „pierwszy raz”, kara za niedawne goszczenie, szum (niespodzianki).
- **Łagodzenie**: gdy nikt nie spełnia zasad — kolejno budowa, powrót niedawnego gospodarza, wyjątek od rotacji (opisany
  w ogłoszeniu). Przykład: MŚ 2038 może trafić tylko do CONCACAF/OFC, a tam obiekty ma właściwie tylko USA (gospodarz 2026).
- **Awans z urzędu**: zwykle wszyscy gospodarze; EURO 2028 — najwyżej dwóch; EURO 2032 — bez gwarancji.

## Tester

```bash
cd gra-menedzer
npx tsx scripts/gospodarze-turniejow/tester.ts                      # znane edycje + 40 karier × 2026–2056 + próbka
npx tsx scripts/gospodarze-turniejow/tester.ts --ziaren 40 --swiat 12  # + świat reprezentacji przez 12 lat
npx tsx scripts/gospodarze-turniejow/tester.ts --probka 2026-2056 --ziarno moje   # wszystkie edycje jednej kariery
```

Sprawdza zgodność znanych edycji z danymi, rotację, brak niemożliwych gospodarzy (zawieszeni, bez stadionów, spoza
federacji), powtórzenia, wyprzedzenie decyzji, stałość (inna kolejność zapytań, zapis/odczyt), nazwy z rokiem i gospodarzem,
a w świecie gry — gospodarzy turniejów, stadion każdego meczu i mecze gospodarza u siebie.

## Dane stadionów

```bash
python3 -I scripts/gospodarze-turniejow/pobierz_stadiony.py   # Wikidane (SPARQL), cache w scripts/budowa-realna, uczciwy User-Agent
```
Ręcznie: mapowanie krajów bez kodu (`RECZNE`), wyłączone obiekty (`POMIN` — zburzone, niezbudowane, nie-piłkarskie),
miasta obiektów bez lokalizacji w Wikidanych (`MIASTA`).
