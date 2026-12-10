# Łowca błędów — gra „jak gracz” i polowanie na błędy

Niezależny tester, który gra w „Dziewiątkę” na różnych szczeblach i zbiera błędy. Nie poprawia gry: wynik idzie do
listy błędów z krokami odtworzenia (`scratchpad/lowca/bledy.md`). Uzupełnia istniejące narzędzia, nie dubluje ich:
inwarianty i bot pochodzą z `scripts/testy-gry`, nawigacja po podzakładkach z `scripts/przewijanie/wykrywacz.mjs`,
profile urządzeń ze `scripts/studio-grafiki/profile.mjs`.

Ciężkie polecenia uruchamiaj przez kolejkę: `flock $SCRATCHPAD/ciezkie.lock -c '…'`.

## 1. Kariery na silniku (`kariery.ts`)

```bash
npx tsx scripts/lowca-bledow/kariery.ts --preset wszystkie --sezony 2          # każdy preset w osobnym procesie
npx tsx scripts/lowca-bledow/kariery.ts --preset uefa --sezony 2 --ziarno 7    # jeden preset
```

| preset | co gra |
|---|---|
| `klasaC` | klasa C śląska (Zabrze), 10. szczebel |
| `ivliga` | IV liga małopolska |
| `iiliga` | Betclic 2. Liga |
| `ekstraklasa` | klub środka tabeli Ekstraklasy |
| `uefa` | klub Ekstraklasy z listy dostępu UEFA 2026/27 (wykrywany z generatora pucharów) |
| `kadra` | Lech Poznań + selekcjoner kadry A (licencja Pro, przyjęta oferta PZPN — praca łączona) |
| `wlasnyB` | własny klub w klasie B (kreator) |

Bot z `testy-gry` gra codziennie (konferencje, transfery, kontrakty, skład, sponsorzy, budowy). Po każdym sezonie:
`nowySezon` → zapis i wczytanie (`zapisZTekstu`, migracje) → zapis stanu do `lowca/zapisy/<preset>-po-sezonie-N.json`;
na końcu 40 dni kolejnego sezonu → `<preset>-sezon-N-jesien.json` (do klikacza).

Co sprawdza ponad inwarianty `testy-gry`:
* **korektor** (`korektor.ts`) każdej nowej wiadomości, raportu dnia i konferencji, a na koniec sezonu — każdego napisu
  w całym stanie: puste wstawki (`undefined`, `NaN`, `null`, `[object Object]`, `${`, `{pole}`), odmiana liczebnik +
  rzeczownik („5 punkty”, „1 punktów”, „zdobył 3 punktów”, „12 lata”), przyimek + liga w mianowniku („w Ekstraklasa”),
  podwójne słowa, spacje przed przecinkiem, kwoty bez separatora tysięcy;
* **zero dubli** — ta sama wiadomość (liczby pominięte) ≥ 6 razy w karierze;
* **realia PZPN/FIFA/UEFA** — umowa zawodowa > 5 lat (RSTP art. 18 ust. 2), małoletni > 3 lata, senior < 15 lat,
  kadra < 14 / > 40, kontrakt zawodowy od V ligi w dół, dwie identyczne osoby w kadrze, lista A UEFA > 25,
  na koniec sezonu: nierówna liczba meczów w tabeli, średnia bramek poza 1,6–5, > 9 bramek drużyny na szczeblu
  centralnym, liczba drużyn szczebla centralnego ≠ 18;
* czas dnia (> 6 s), wyjątki, `console.error/warn` silnika.

Wynik: `lowca/kariery/<preset>.json` + wypis w konsoli. Kod 1 przy błędach.

## 2. Klikacz ekranów (`klikacz.mjs`)

```bash
node scripts/lowca-bledow/klikacz.mjs --katalog /home/user/Dziewiatka/strona \
     --zapisy $S/lowca/zapisy/klasaC-sezon-3-jesien.json,$S/lowca/zapisy/uefa-sezon-3-jesien.json \
     --profile iphone,android-slaby [--dni 10] [--bez-przyciskow] [--z-3d] [--tylko "Puchar|Reprezentacje"]
```

Wstrzykuje zapis do IndexedDB, „Kontynuuj karierę” (czas wczytania), potem: 6 zakładek + każdy wpis „Więcej”
+ podzakładki (rzędy tabów/chipów). Na każdym ekranie:
* tekst najwyższej warstwy przez ten sam korektor (NaN/undefined/odmiana);
* **martwe przyciski** — klik w każdy bezpieczny przycisk (lista zakazanych jak w audycie przewijania + akcje
  zmieniające stan), brak zmiany DOM/okna/adresu = zgłoszenie (do ręcznej weryfikacji — część to przełączniki
  wizualne bez zmiany HTML);
* czas otwarcia (> 6 s na profilu telefonu = „wolny”), sterta JS;
* wyjątki strony, `console.error`, awaria karty, nieudane żądania.

Potem N dni „Dalej” z meczami (Rozpocznij → Dograj → Zakończ), limit 30 s na dzień i 180 s na mecz (zawieszenie),
autozapis → przeładowanie → „Kontynuuj karierę” → data gry musi się zgadzać.
Profil `android-slaby` (Galaxy A14, 360×800) ma CPU ×4 (CDP), `iphone` 390×844 z UA iOS i dotykiem.

Wynik: `lowca/klikacz/raport.txt`, `wynik.json`, zrzuty błędów `<zapis>__<profil>/`.

Martwe przyciski (łatka 1.3): zakładki (`role="tab"`) są pomijane, a przed każdym kliknięciem klikacz sprawdza, czy pod
punktem nadal jest ten sam przycisk — wcześniej klik w „Strzelcy/Czyste konta” zmieniał widok Tabeli i następne kliknięcia
(„▦ Pełna”, wiersze tabeli) trafiały w puste miejsce (fałszywe „martwe”). Pojedynczy ekran z tą samą procedurą sprawdza
`sonda_tabela.mjs --zapis <plik> [--wiersze-najpierw]` (MARTWY/ok + okna aria-modal przed i po kliknięciu).

## 3. Testy regresji łatek (`test_lataka10.ts` … `test_lataka14.ts`)

Każda wydana łatka ma test sprawdzający KAŻDY punkt „Co nowego” z `src/data/wersja.json` (pole `historia`) na silniku
i danych: symulacja dni/sezonu na prawdziwej ścieżce (Kraków I), deterministycznie (`ustawZiarno`), bez sieci i buildów.
Ekrany czysto wizualne (pasek, przycisk zamknięcia, ekran Sprzęt, Rachunek wyników) — test sprawdza funkcję lub dane,
które je zasilają. Wyjście kończy się linią `✓ łatka X: wszystko w porządku` (kod 0) albo `✗ błędów: N` (kod 1).

```bash
bash $S/bin/kolejka.sh ciezka 'for n in 10 11 12 13 14; do npx tsx scripts/lowca-bledow/test_lataka$n.ts || exit 1; done'
```

| test | łatka | co sprawdza | czas |
|---|---|---|---|
| `test_lataka10.ts` | 1.0 | rezerwy jako sekcja klubu (przepisy MZPN, limit 450 min, zasada klubu w każdym meczu rezerw), liga w liczbach, kartki, plany rozwoju, raport DS, Młodzieżowiec 2.0, delegat, agenci FIFA, urodziny, fair play, gra wieloosobowa | ~15 s |
| `test_lataka11.ts` | 1.1 | kołnierze (unikalne w świecie, kadry), korki i ryzyko urazu, układ piersi (sponsor, śliniak), ubiór na pogodę, księga i rachunek sezonu (gracz = AI), asystent AUTO we wszystkich trybach, okna zimowe, data gry, cel zarządu, siła rezerw, korektor wiadomości — pełny sezon Ekstraklasy | ~40 s |
| `test_lataka12.ts` | 1.2 | 5 poziomów trudności i „jeden zapis”, sztab (widełki, pułap płac, wpływ), zlecenia skautów i filtry, logika chowanego paska, przycisk zamknięcia, nazwy lig, naszywki STS PP/Superpuchar/UEFA i pliki logotypów, kategorie młodzieżowe wg konfederacji, debiut, zgrupowania w profilu | ~20 s |
| `test_lataka13.ts` | 1.3 | bramkarze kontrastują, nowy klub bez długów, krótki cel zarządu | ~30 s |
| `test_lataka14.ts` | 1.4 | rękawiczki ≠ rękaw, skarpety antypoślizgowe, ochraniacze | ~15 s |

Ostrzeżenia `⚠` (nie psują wyniku; `--scisle` zamienia je na błędy): znane luki opisane w komentarzach testu
(kołnierze klubów spoza rejestru `generatorKolnierzy/rejestr.ts`, okna zamykane jeszcze znakiem „✕”).
Nowa łatka = nowy `test_latakaNN.ts` w tym samym stylu.

## 4. Regresje poprawek łowcy (`regresje.ts`)

Wołane z `kariery.ts` (po każdym dniu, na koniec sezonu i po przejściu): B1, B2, B3, N17, N24, N28 oraz od łatki 1.6:
* **N13** — wiadomość „📅 … Miesiąca (grudzień RRRR)” / „(czerwiec RRRR)” = błąd (samotna końcówka rundy ma iść jako
  „listopad–grudzień”, „maj–czerwiec”);
* **N23** — na koniec sezonu gracza każda liga świata ma rozegrane wszystkie kolejki (dłuższe ligi dograne przy `koniecSezonu`).

Samodzielnie (bez symulacji sezonu, ~20 s) — testy jednostkowe łatki 1.6:

```bash
npx tsx scripts/lowca-bledow/regresje.ts
```
* N13: okresy nagrody miesiąca w kalendarzach Ekstraklasy i 1. Ligi (2026–2030; każdy okres ≥ 2 kolejki, ciągły, bez
  osobnego „grudnia”) + przypadki syntetyczne (5.12 → „listopad–grudzień”, samotny 27.02 po przerwie → „luty–marzec”,
  5.06 → „maj–czerwiec”, 12.12 zostaje grudniem);
* N33: `formacjaAI` pod rywala — ta sama odpowiedź przy drugim pytaniu (liczone raz na kolejkę), część klubów AI
  zmienia ustawienie, w klasach okręgowych tylko 4-4-2 lub ulubione, analiza rywala asystenta AUTO = formacja, którą
  AI zagra, koszt całej kolejki świata < 8 s. Pomiar przewagi gracza: `scripts/asystent-auto/n33.ts` (wypisuje też
  kalibrację lig: gole/mecz, remisy, wygrane gospodarzy na każdym poziomie).

Pomiar łatki 1.6 (Górnik Zabrze, ziarna 2026, 7, 42, 11; przed = wydana 1.5, po = formacja AI pod rywala):

| miara | przed | po |
|---|---|---|
| n33: przewaga efektywnej siły (morale × forma) | 1,55% | 1,37% |
| n33: reszta punktowa gracza | +0,40 pkt/mecz | +0,40 pkt/mecz |
| n33: miejsca / punkty | 2., 3., 1., 1. / śr. 66,0 | 2., 4., 2., 1. / śr. 63,3 |
| sezon-bez-bota `--szczeble 1`: miejsca / punkty | 3., 4., 1., 1. / śr. 69,3 | 1., 2., 2., 1. / śr. 66,8 |
| gole/mecz poziom 1…10 | 2,79 2,61 2,80 3,29 3,27 3,39 3,54 3,67 4,04 4,08 | 2,82 2,69 2,71 3,18 3,29 3,38 3,47 3,70 3,90 4,00 |

Wszystkie poziomy w ±3,5%. Pierwsza wersja bez ograniczenia łącznych goli podnosiła średnią o 6–8% (poziomy 2, 5, 6),
stąd `TOLERANCJA_GOLI` w `rownowaga/formacjaAI.ts`.

### Łatka 1.10 — kalendarz morale klubów AI (`rownowaga/kalendarzAI.ts`)

Źródła morale i formy: `npx tsx scripts/asystent-auto/zrodlaMorale.ts [--ziarno 2026] [--klub "Górnik Zabrze"]` — przechwytuje
każdą zmianę `forma`/`morale` zawodników ligi gracza, grupuje po miejscu w kodzie (plik:linia) i porównuje sumę na zawodnika
kadry: gracz vs średni klub AI, plus przebieg sezonu (forma i morale 14 najlepszych co kilka kolejek). Wynik przed: klub
gracza bez decyzji wchodził w 1. kolejkę z morale 75 przy 69 u AI (okres przygotowawczy, chemia sztabu, derby/zgody/wieczorne
transmisje, opłatek — u AI nic), a kluby AI dostawały podwójne wyróżnienie treningowe i szatnię co kolejkę. `n33.ts` podaje
teraz także przewagę nad kadrami o podobnej sile (ranking ±2) i resztę punktową takich klubów AI (kontrola krzywizny regresji).

| miara (Górnik, ziarna 2026, 7, 42, 11) | przed (1.6) | po (1.10) |
|---|---|---|
| n33: przewaga efektywnej siły vs cała liga AI | 1,37% | 0,27% |
| n33: … vs sąsiedzi w tabeli / vs kadry o podobnej sile | 0,72% / — | −0,17% / −0,19% |
| n33: morale gracz vs AI | 86,5 vs 83,6 | 86,2 vs 88,8 |
| n33: forma gracz vs AI (sąsiedzi) | 1,50 vs 0,30 (0,82) | 1,39 vs 0,51 (0,86) |
| n33: reszta punktowa gracza (AI o podobnej sile) | +0,40 (—) | +0,34 (+0,07) |
| n33: miejsca / punkty | 2., 4., 2., 1. / śr. 63,3 | 8., 1., 2., 1. / śr. 63,3 |
| sezon-bez-bota `--szczeble 1`: miejsca / punkty / morale gracz vs AI | 1., 2., 2., 1. / śr. 66,8 / 86 vs 83 | 4., 2., 3., 2. / śr. 61,8 / 84 vs 88 |
| gole/mecz poziom 1…10 | 2,82 2,69 2,71 3,18 3,29 3,38 3,47 3,70 3,90 4,00 | 2,86 2,65 2,76 3,20 3,19 3,36 3,62 3,71 3,92 4,14 |

Wszystkie poziomy goli w ±5% (najwięcej poziom 7: +4,3%). Przewaga morale × forma bota zniknęła (vs kadry o podobnej sile
−0,19%), ale reszta punktowa +0,34 pkt/mecz została i ma duży rozrzut (−0,01…+0,60) — nie wynika już z morale ani formy,
tylko z meczu (decyzje asystenta AUTO: role, ustawienie z modelu meczu, instrukcje, zmiany) — kolejny punkt do zbadania.

## Uwagi
* Przewijanie i ucięte treści sprawdza `scripts/przewijanie/tester.mjs` (przyjmuje te same zapisy `--zapis`).
* Kontrast, cele dotyku, emoji w przyciskach — `scripts/studio-grafiki/generatory/ekranyEtap5.mjs`.
* Płynność meczu 3D na profilach — `scripts/studio-meczu/plynnosc.mjs`.
