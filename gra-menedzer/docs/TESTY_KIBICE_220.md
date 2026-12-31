# Testy kibiców i osób na meczu — wersja 2.2.0

Commit `de9f0011`, 31.12.2026. Uruchomienie: `npx tsx scripts/<nazwa>.ts` (kod 0 = zielone).

| Test | Co sprawdza | Wynik |
|---|---|---|
| `kibice3d/test` | wygląd i różnorodność kibiców, zdarzenia trybun, kamizelki, obsługa hali i plaży | zielony |
| `starzenie/tester` | starzenie się osób | zielony |
| `mecz3d-otoczenie/tester` | otoczenie boiska, stadiony i domy | zielony |
| `mecz3d/nicNieGinie` | nic nie znika ze sceny meczu | zielony |
| `jakosc4k/tester` | poziomy jakości grafiki | zielony |
| `stadiony-dane/test-widownia` | liczba i rozkład widowni | zielony |
| `osoby-stadion/tester` | stewardzi, media, służby | zielony |
| `budowa/tester` | budowa ciała | zielony |
| `kolnierze/tester` | kołnierze | zielony |
| `ubior/tester` | ubiór na meczu | zielony |
| `paczka-p6/tester` | zasady i dane paczki P6 | zielony |
| `paczka-p2/tester` | filtr treści, flagi kadr, marki, przyśpiewki | zielony |
| `kibice/ubiorKadry` | ubiór kibiców kadry | zielony |
| `kibice/barwySektorow` | barwy sektorów | zielony |
| `kibice3d/klonMaterialu.test` | kopie materiałów postaci | zielony |
| `kibice/oprawyZapisy` | oprawy w zapisach gry | zielony |
| `kibice/podobienstwoOpraw` | strażnik podobieństwa: 12 sezonów opraw, żadna nie wraca ani nie jest bardzo podobna | zielony |
| `kibice/pokazPiro` | pokaz: fajerwerki, dym, race, przerwa w grze, kara | zielony |
| `kibice/napisyKrzesel` | napisy z krzesełek | zielony |
| `kibice/starzenieTrybun` | kibice starzeją się co sezon | zielony |
| `kibice/pucharMalego` | puchar mniejszego klubu z rywalem z wyższej ligi | zielony |
| `kibice/mapaKibicow` | mapa kibicowska: dane, karta miejscowości, wyjazd, flagi, zgody mieszkające blisko | zielony |
| `kibice/rezerwyRelacje` | rezerwy: te same zgody, układy, kosy i flagi co pierwsza drużyna, wszystkie ścieżki (ok. 2 min) | zielony |
| `kibice/flagiGlowne` | główna flaga klubu na każdym meczu, u siebie i na wyjeździe; nowe flagi z czasem; zakazane płótna nigdy | zielony |
| `kibice/oprawyMeczu` | ile opraw mają derby, mecze zgody i zwykłe; żadna nie wraca w sezonie | zielony |
| `kibice/wsparcieZgod` | zasada zgód i kos: wszystkie 192 ścieżki, wszystkie kluby i pary; jedno źródło w kodzie; relacje zmienione w karierze (ok. 1 min 45 s, 4 części naraz) | zielony |
| `kibice/zgodyTrybun` | szaliki pół na pół na meczu zgody i na wyjeździe | zielony |
| `kibice/flagi/test` | flagi klubów | zielony |

## Pamięć grafiki (L4)

Pełny stadion, profil iPhone'a Pro Max (956×440, DPR 3, najwyższy szczebel): **810–1106 MB, limit 650 MB przekroczony**.
Pomiar: `OP_GPU=1 OP_PAR='&widzowie=42000' node scripts/mecz3d/zrzuty.mjs --akcje --czesc l`, na gałęzi 2.4.0 po scaleniu tego commita.

Największe pozycje w ujęciu na stewardów (1002 MB): atlasy i rękawy strojów rysowane w profilu 4K (nieskompresowane 4096×4096 i 4096×2048) ok. 300 MB,
tekstury kształtów postaci 8192×2×81 ok. 61 MB, bufory siatek 147 MB, bufory obrazu 44 MB.
To renderowanie programowe w chmurze, nie prawdziwy telefon; rozmiary liczone z formatu każdej tekstury. Porównania sprzed zmian w kibicach nie ma.
