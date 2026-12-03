# Generator epoki (historia alternatywna świata) — tester

Moduł: `src/engine/generatorEpoki/`. W długiej grze (10–30+ sezonów) świat zmienia się sam i realnie — każde
przejście sezonu (`nowySezon`) dopisuje rozdział historii alternatywnej.

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/epoka/test-epoka.ts                                   # po 1 ścieżce z każdego województwa, 30 sezonów, 4 procesy
npx tsx scripts/epoka/test-epoka.ts --region "Słupsk" --sezony 5 --rownolegle 1
npx tsx scripts/epoka/test-epoka.ts --cicho                           # bez tabel sezon po sezonie
npx tsx scripts/epoka/test-epoka.ts --raport scripts/epoka/raport-30-sezonow.md
```

Sezon symulacji (cała piramida, ~170 klubów) trwa kilka sekund — 30 sezonów × 12 ścieżek to ok. 15–25 min na 4 rdzeniach.

## Kontrole testera

- **stabilność**: liczba klubów w piramidzie (±6%), liczebność lig (centralne i IV liga — bez zmian, niższe ±4),
  pełne kadry, brak zdublowanych nazw w piramidzie, liczba zawodników nie puchnie, strażnik nie musiał nic naprawiać;
- **treść**: brak prawdziwych marek wśród nowych sponsorów i w tekstach, brak prawdziwych mediów, brak dziur (`undefined`);
- **determinizm** tekstów kroniki epoki; **zapis/wczytanie** — nazwy handlowe lig odtwarzają się identycznie.

## Co robi generator (`src/engine/generatorEpoki/`)

| plik | zakres |
|---|---|
| `epoka.ts` | orkiestracja przejścia sezonu, wiadomości dla gracza (max 6, tylko jego otoczenie), statystyki |
| `migawka.ts` | stan świata na koniec sezonu (tabele, trenerzy, kandydaci na legendy, królowie strzelców) — tylko w pamięci |
| `kluby.ts` | rejestr nowych klubów / dołączeń / upadków / reaktywacji / fuzji; sponsorzy tytularni w nazwach klubów epoki, UKS → KS |
| `nazwy.ts`, `slowniki.ts` | nazwy nowych klubów (UKS, akademie, LKS/LZS/GLKS, kluby miejskie, FC) z rdzeniami regionu; wymyśleni sponsorzy |
| `tozsamosc.ts` | DNA klubu → barwy spójne z nazwą (Zieloni są zieloni), projekt herbu (HerbGen), przydomek; miejscowości z okręgu |
| `ligi.ts` | sponsorzy tytularni rozgrywek (Ekstraklasa / ligi PZPN / IV liga / ligi ZPN), nazwy handlowe (`nazwaLigi()`), liczebność grup A/B/C |
| `stadiony.ts` | rozbudowy pod licencję, maszty, murawy, modernizacje, nowe obiekty (także „im. legendy”) |
| `trenerzy.ts` | rejestr karier trenerów AI, karuzela (sukces → angaż szczebel–dwa wyżej), licencje UEFA, emerytury |
| `sedziowie.ts` | odejścia, awanse o klasę, nowi sędziowie (także kobiety); realni sędziowie centralni stopniowo odchodzą |
| `panteon.ts` | Galeria Sław epoki (max 3 legendy/sezon), rekordy epoki, kronika sezonów (mistrz, ostatni, król strzelców), złote pokolenia |
| `straz.ts` | strażnik piramidy: kluby istnieją, brak dubli, poziom = szczebel, liczebność w granicach |
| `teksty.ts` | wpisy kroniki typu `epoka` (wyświetlane w kronice klubu) i wiadomości |

Struktura piramidy (liczba szczebli, wewnętrzne nazwy lig) celowo się nie zmienia — silnik rozpoznaje szczeble po
nazwach. Nazw prawdziwych klubów z danych nie zmieniamy (herby, barwy, derby, regiony); zmieniają się nazwy klubów
założonych w trakcie gry.
