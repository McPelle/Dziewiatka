# Rozbicie noty meczowej (P46, 2.1.18) — `rozbicieNoty.ts`

KROK 0 — źródła: brak przepisów (ocena 1–10 to model gry). Liczby wyłącznie z silnika: wagi z `mecz.ts` (ocenDruzyne,
rozliczenie meczu na żywo) i `meczNaZywo.ts` (start noty, gole, kartki, `ocenyKoncowe`, rozliczenie decyzji „z oczu”).
Silnik meczu NIE został zmieniony; parytet 92 czyta jego źródła i robi się czerwony, gdy wagi się rozjadą.

* `rozbijNote(dane)` → składniki (punkt wyjścia, OVR, forma, gole, asysty, czyste konto / stracone, wynik, kartki, a w meczu
  granym — decyzje zawodnika: odbiory, pojedynki w dryblingu, straty, „strata i gol rywala” = błąd prowadzący do gola)
  + `reszta` (to, czego silnik nie zapisuje osobno) + `braki`. Zawsze: suma składników + reszta = nota.
* `rozbicieMeczuZawodnika(z, mecz)` — kariera zawodnika (mecz z `zOczu` → model meczu na żywo, inaczej symulacja).
* `rozbicieZWyniku(s, wynik, id)` — kariera menedżera (relacja meczu: `Wynik.oceny` + `zdarzenia`).
* UI: `ui/mecz/RozbicieNoty.tsx` — raport meczu zawodnika i relacja meczu menedżera (dotknięcie oceny zawodnika).

## Czego silnik nie udostępnia (co musiałby wystawić, żeby „reszta” zniknęła)

1. **meczNaZywo.ts** — `ocena(m, id, d)` zmienia notę bez śladu. Wystarczy dziennik `m.ocenyLog: { id, min, d, powod }[]`
   (powód: strzał celny/niecelny, obrona, strata, pojedynek, błąd bramkarza, dotknięcia z `ocenyKoncowe`, rozrzut), zapisany
   do `Wynik` meczu → pełne rozbicie każdego zawodnika, nie tylko decyzji z widoku z oczu.
2. **mecz.ts (symulacja)** — model noty nie liczy pojedynków ani strat piłki (są tylko gole, asysty, kartki, stracone,
   wynik, forma i losowy rozrzut `los(-0.4, 0.4) * (1.3 - stałość/170)`). Do rozbicia brakuje zapisanej wartości rozrzutu
   (np. `Wynik.rozrzutNoty[id]`) i, jeśli model miałby je liczyć, liczników pojedynków/strat.
3. **Zdarzenie gola** — brak pola asystenta (`Zdarzenie.asysta?: string`), więc w relacji menedżera asysty trafiają do reszty.
4. **Wynik** — brak znacznika, czy mecz był grany na żywo (`Wynik.naZywo?: boolean`); relacja menedżera używa wag symulacji.
5. **MeczZawodnika** — `kartki` to tylko nowe żółte; czerwona kartka nie jest zapisana osobno.
