# Równowaga szczebli (dryf OVR lig)

Mechanika: `src/engine/rownowaga/szczeble.ts` (haki w `sezon.ts`: `rekrutAI`, `uzupelnijKadreAI`, `rynekAI`, `rozpocznijKariere`).

- `npx tsx scripts/rownowaga-szczebli/tester.ts [--ziarna 2026,7,42] [--sezony 10] [--sciezka krakow-i] [--przeplywy] [--szybko]`
  — sezony samym „Dalej”, średnia siła (top 14) każdej ligi ścieżki na starcie każdego sezonu; błąd, gdy szczebel
  odpływa (średnia z 3 ostatnich sezonów > ±1,5 OVR od startu albo koniec > ±2,5).
- `--przeplywy` — rozkład zmian: wkład w średnią ligi pozostających (trening, starzenie), naboru (`nowy-gen`,
  `nowy-junior`), wolnych, wypożyczeń (`z-góry-wyp`), weteranów schodzących z góry (`z-góry-31+`), awansów i spadków.

Przyczyny dryfu (przed): kluby AI brały najmocniejszego wolnego (do górnej granicy ligi + 6), a nabór AI miał stałą
głębokość niezależnie od stanu ligi — rozwój treningowy (+0,7…+1 OVR/sezon na każdym szczeblu), wypożyczenia i weterani
z góry przeważały nad odpływem w 2. Lidze, III lidze i klasie B. Teraz: wolny dobierany na miarę ligi, nabór z korektą
dryfu względem siły szczebla z początku kariery (`kotwiceSzczebli`).
