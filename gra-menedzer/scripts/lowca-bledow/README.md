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

## Uwagi
* Przewijanie i ucięte treści sprawdza `scripts/przewijanie/tester.mjs` (przyjmuje te same zapisy `--zapis`).
* Kontrast, cele dotyku, emoji w przyciskach — `scripts/studio-grafiki/generatory/ekranyEtap5.mjs`.
* Płynność meczu 3D na profilach — `scripts/studio-meczu/plynnosc.mjs`.
