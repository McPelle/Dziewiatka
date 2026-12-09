# Rezerwy klubów — tester, zapisy, zrzuty

Narzędzia do drużyn rezerw (punkty 2, 17 i 36 audytu): przepisy o grze zawodników z wyższych drużyn, siła rezerw,
sekcja rezerw jako część klubu (bez własnych sponsorów, budżetu gminy, sklepu i „Awansu”), ekran gracza Skład → Rezerwy.

Silnik: `src/engine/rezerwyKlubu/` (przepisy ZPN, liczniki minut, sekcja, akcje gracza) + `src/engine/rezerwy.ts`
(powołania, blokady, AI). Ekran: `src/ui/rezerwy/EkranRezerw.tsx` (system wizualny `src/ui/ds`).

Ciężkie polecenia tylko przez kolejkę: `flock …/scratchpad/ciezkie.lock -c '…'`.

| polecenie | co robi |
|---|---|
| `npx tsx scripts/rezerwy/tester.ts [--ziarna 2026,7,42] [--sezony 2] [--kariery E,III,B,REZ,POM]` | kariery na prawdziwych ścieżkach (każda w osobnym procesie). Sprawdza: brak dominacji rezerw (% zwycięstw, najdłuższa seria, odsetek mistrzostw, porównanie z klubami samodzielnymi tej samej ligi; błąd: ≥ 85% zwycięstw lub seria ≥ 15 ponad najlepszy klub samodzielny tych lig albo seria ≥ 20), przepisy niezależnym licznikiem minut (48 h, 450 min w półroczu dla rocznika > 22, 2/3 meczów, zasada klubu 5/3), sekcję rezerw (brak sponsorów, dotacji gminy, sklepu, celu „Awans” bez prawa awansu, klub-matka płaci przydział), akcje gracza (plan na kolejkę, odmowy, stałe przesunięcia w obie strony). Kod wyjścia 1 = błąd. |
| `npx tsx scripts/rezerwy/tester.ts --jedna <ziarno> <tryb> <sezony>` | jedna kariera (wynik JSON) — do diagnozy |
| `npx tsx scripts/rezerwy/zapis.ts <plik.json> [--tryb E\|REZ] [--kolejki 6]` | zapis kariery do zrzutów: E — trener klubu Ekstraklasy z rezerwami (plan ręczny, przesunięcia, dziennik meczów rezerw), REZ — trener drużyny rezerw (sekcja) |
| `bash scripts/studio-grafiki/szybki.sh <build>` + `node scripts/rezerwy/zrzuty.mjs <wyjście> --katalog <build> --zapis-e e.json --zapis-rez rez.json [--profil iphone,android]` | zrzuty DPR 2 (iPhone 390×844, Pixel 7 412×915): zakładki ekranu Rezerwy strona po stronie, zasady, panel sekcji, Więcej → Sponsorzy / Sklep kibica w sekcji; `pomiar.json` (ucięte teksty, cele < 44 px, tekst poza ekranem, błędy strony) |

Tryby karier testera: `E` Ekstraklasa (Kraków), `III` klub III/IV ligi z rezerwami, `B` klasa B (Opole), `REZ` gracz prowadzi
rezerwy, `POM` Pomorskie (zwolnienie z 2/3 do 21 lat).

## Przepisy (stan wiedzy)

Wzór (MZPN § 11 ust. 2–5, DZPN, ŚZPN — teksty sprawdzone): zasada 48 godzin (> 45 min w meczu jednej drużyny klubu wyklucza
mecz innej drużyny w ciągu 48 h, bramkarz tylko w bramce zwolniony); klub z drużyną w Ekstraklasie/I/II lidze — zawodnik,
który w roku zakończenia sezonu kończy najwyżej 22 lata, bez limitu, starszy traci prawo gry niżej po 450 minutach w wyższej
drużynie w półroczu (1.07–31.12 / od 1.01); III liga i niżej — po 2/3 meczów wyższej drużyny (DZPN: tylko ligowe); po
zakończeniu sezonu wyższej drużyny — tylko zawodnicy z ponad połową meczów drużyny niższej. Inne ZPN: wariant ostrożny
(wzór) z oznaczeniem „do potwierdzenia” w kodzie (`src/engine/rezerwyKlubu/przepisy.ts`, nagłówek ze źródłami).
Liczba zawodników z pierwszej drużyny w meczu rezerw nie jest regulowana przez przepisy — w grze to zasada klubu
(`POLITYKA_KLUBU`: najwyżej 5, w tym 3 starszych niż młodzieżowcy; 2, gdy rezerwy są tylko jeden poziom niżej; AI i asystent:
najwyżej 2 zawodników „klasy ponad ligę” — OVR > mediana ligi rezerw + 4 — a 1, gdy rezerwy grają 3+ szczeble niżej).
Kadry rezerw: `src/engine/rezerwyKlubu/silaRezerw.ts` (generowani zawodnicy spoza wieku talentów sprowadzeni do poziomu ligi).
