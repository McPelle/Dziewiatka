# Wypożyczenia młodzieżowców a rozwój — minuty → przyrost (MODEL)

Audyt szkolenia (b). Zasada: młody zawodnik rośnie z **gry o stawkę**, nie z samego statusu „wypożyczony”. Wypożyczenie
do niższej ligi, w której gra regularnie, ma dawać więcej niż ławka w klubie macierzystym; wypożyczenie bez gry — nie.
Kierunek (bez przenoszenia liczb): publiczne opracowania o rozwoju młodych piłkarzy (np. raporty CIES Football Observatory
o minutach zawodników U-21, programy wypożyczeń akademii) zgodnie wskazują minuty w meczach seniorskich jako kluczowy
czynnik przejścia junior → senior. Wszystkie współczynniki poniżej to MODEL gry.

## Jak to działa (jedna ścieżka dla klubu gracza i klubów AI)

| efekt | wzór | gdzie |
|---|---|---|
| rozwój tygodniowy — minuty (≤ 21 lat) | `×(0,85 + 0,45 · udział)`, udział = `z.mecze / s.kolejka` (od 4. kolejki); na wypożyczeniu liczą się mecze w klubie wypożyczającym (licznik zerowany przy przejściu — `przejscieDoKlubu`) | `rownowaga/rozwoj.ts` → `mnoznikMinut`, `mnoznikRozwojuKlubu` |
| rozwój tygodniowy — szczebel | liczba treningów szczebla `treningiWTygodniu` (E/I 6 … III/IV 4 … A/B 2) → `0,4 + 0,12 · freq`; akademia/baza/asystent **względem standardu ligi** (klub przeciętny dla swojej ligi = ×1) | `sezon.ts` → `rozwojTreningowy`, `treningMn` |
| rezerwy | rzadko grający w I zespole, a klub ma rezerwy → `×1,15`; mecze w rezerwach (`meczeRezerwy`) liczą się do udziału końca sezonu | `rownowaga/rozwoj.ts` → `graWRezerwachAI`; `sezon.ts` nowySezon |
| koniec sezonu — minuty (≤ 23 lata, zapas > 0,5) | udział = `(mecze + meczeRezerwy) / kolejki ligi klubu`; ≥ 0,5 → `+min(zapas, U(0,4; 1,4))`; < 0,15 → 50% szans na `−U(0; 0,4)` | `sezon.ts` nowySezon („Lista 2 #136–#137”) |
| powrót z wypożyczenia — „ogranie” (≤ 23 lata) | `+U(0,5; 1,5)` **tylko gdy udział w meczach klubu wypożyczającego ≥ 0,5** (etap wypożyczenia w karierze + bieżący licznik; w trakcie sezonu — rozegrane kolejki) | `sezon.ts` → `wrocZWypozyczenia` (koniec sezonu i skrócenie wypożyczenia) |
| sufit | każdy dodatni przyrost obcięty do `potencjał − umiej` | `umiejetnosci.ts` → `rozwinDetale` |
| wypożyczenia AI | kluby E/I ligi (kadra > 22, 50%/okno) wypożyczają najzdolniejszego młodzieżowca ≤ 21 spoza składu (miejsce na pozycji > 3) 1–2 szczeble niżej; wraca po sezonie (`zakonczWypozyczenia`) | `sezon.ts` → `wypozyczeniaMlodziezowcowAI`, `wypozyczenieAI` |

Poziom ligi wypożyczenia działa tylko pośrednio: niższa liga = mniej treningów w tygodniu (wolniejszy rozwój tygodniowy),
ale łatwiej o miejsce w składzie (minuty: ×1,30 zamiast ×0,85 i premie końca sezonu). Nie ma osobnego mnożnika „mecz o
stawkę w niższej lidze vs trening w wyższym klubie” — rozstrzygają minuty i liczba treningów.

## Co było złamane i co poprawiono

Premia „ogranie” przy powrocie (`+0,5…1,5`) należała się **każdemu** wracającemu ≤ 23 lata — także temu, kto na
wypożyczeniu nie grał. Wypożyczenie samo w sobie było nagrodą (wypożyczony ławkowicz rósł szybciej niż ławkowicz w domu),
a grający dostawał ją niezależnie od minut. Poprawka (jedno miejsce, `wrocZWypozyczenia` — ta sama funkcja dla
wypożyczeń gracza i AI): premia tylko przy udziale ≥ 50% meczów klubu wypożyczającego (ten sam próg co reguła końca sezonu).

## Pomiar — `scripts/audyt-szkolenia/wypozyczenia.ts`

Kontrolowany eksperyment na jednym świecie: młodzi ≤ 21, zapas ≥ 3, spoza składu w E / I lidze, dzieleni naprzemiennie
po zapasie: A — zostają, B — wymuszone wypożyczenie 1–2 szczeble niżej do klubu, w którym są w składzie. Δ = OVR po
`nowySezon` − OVR na starcie (rozwój tygodniowy + koniec sezonu + powrót).

Ziarno 2026, 1 sezon:

| grupa | przed: n · Δ/rok · Δ/zapas | po: n · Δ/rok · Δ/zapas |
|---|---|---|
| A — ławka w E/I lidze | 103 · +2,57 · 0,334 | 107 · +2,61 · 0,339 |
| A bez minut (< 15%) | 46 · +2,19 · 0,299 | 45 · +2,19 · 0,296 |
| B — wypożyczeni niżej, gra ≥ 50% | 16 · +4,74 · 0,402 | 17 · +4,74 · 0,394 |
| B vs A, zapas ≥ 10 | — | B 14 · +4,77 vs A 23 · +2,93 |
| udział < 15% / 15–50% / ≥ 50% (zapas ≥ 3) | +2,19 / +2,20 / +3,06 | +2,07 / +2,17 / +3,07 |
| świat AI: wypożyczeni, gra < 50% | 5 · +3,21 (koniec sezonu +0,94) | 4 · +2,29 (koniec sezonu +0,00) |
| świat AI: niewypożyczeni, gra < 50% | 71 · +1,97 | 70 · +1,96 |
| wypożyczeni AI bez gry (< 15%) z premią > 0,4 | **4/10** ✗ | **0/9** ✓ |

(„przed” i „po” to ten sam świat startowy; składy grup różnią się minimalnie, bo poprawka zmienia strumień losowy.)

Kontrole (po): minuty → przyrost monotonicznie ✓, wypożyczenie z grą ≥ ławka ✓, brak przyrostu ponad potencjał ✓ (0/568),
wypożyczenie zamknięte po sezonie ✓ (35/36 wraca do macierzystego; 1 po powrocie bez klubu — `wygasanieKontraktow` działa już po `zakonczWypozyczenia`), brak premii
„ogranie” bez gry ✓.
