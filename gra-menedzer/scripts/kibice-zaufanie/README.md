# Zaufanie kibiców i sondaże (engine/zaufanieKibicow)

Model zaufania kibiców klubu gracza z punktem równowagi i wyjaśnieniami oraz sondaże wśród kibiców przed decyzjami
klubu. Zastępuje dawne stałe premie `+2…+4` bez wygaszania (zaufanie przyklejało się do 100 albo spadało do kilku punktów).

## Moduł `src/engine/zaufanieKibicow/`

| plik | co robi |
|---|---|
| `model.ts` | punkt równowagi (`przeliczRownowage`), oczekiwania (`oczekiwaneMiejsce`, `punktyOczekiwane`), dzień (`kibiceDzien`), kolejka (`kibiceKolejka`), rozliczenie sezonu (`rozliczSezonKibicow`), `zmienZaufanie` (zmiana z opisem i malejącym zwrotem), `pochlonObce` (zmiany z innych modułów), `zgodaSondazu`, `nastroj` |
| `segmenty.ts` | grupy kibiców klubu (młyn i stowarzyszenie, karnetowicze, rodziny, okazjonalni, starsi kibice, sympatycy w sieci i na emigracji; niżej: sąsiedzi, rodziny zawodników, działacze) z cechami T/C/S/N/R i frekwencją głosowania; `bazaKibicow` |
| `sondaze.ts` | tematy (ceny biletów, karnety, nazwa stadionu, herb, barwy i komplet strojów, stadion / niżej budżet obywatelski lub fundusz sołecki, kontrowersyjny transfer), wynik z grup (`policzSondaz`), opis (`opisWynikow`), skutki decyzji (`zastosujDecyzje`), dostępność (`tematyDostepne`), oferta naming z generatora sponsorów (`ofertaNaming`) |
| `szablon.ts` | szablon reżysera wydarzeń `sondazKibicow` (łańcuch: pomysł → zlecić sondaż / zdecydować bez pytania / odłożyć → wyniki → decyzja → skutki) |
| `index.ts` | API: `wyjasnienieZaufania`, `linijkaZaufania`, `zlecSondaz`, `sondazeKlubu` + reeksport |
| `typy.ts` | `StanZaufania` (pole `s.kibiceZaufanie`), `Sondaz`, `WpisZaufania` |

UI: `src/ui/kibice/GlosTrybun.tsx` — pasek zaufania na Pulpicie (karta Zarząd) z kreską punktu równowagi, krótkim
„dlaczego” i oknem „Głos trybun” (składniki, ostatnie zmiany, sondaże z wynikami grup, kto jest na trybunach, sezony).

## Model

`z` (zaufanie) = punkt równowagi `E` + wstrząsy, które wygasają.

- `E` = baza szczebla (Ekstraklasa 50 … klasa B 61) + **tabela względem oczekiwań** (±26, waga rośnie przez pierwsze 30% sezonu)
  + forma (±9) + ceny biletów (podwyżka boli, niżej bardziej; wyniki łagodzą) + karnety + wychowankowie w XI (niżej waga większa)
  + zarząd (klub pod kreską, infrastruktura dla kibiców, trwająca budowa, stowarzyszenie / prywatny inwestor, zamknięte trybuny,
  komercyjna nazwa stadionu w klubie z tradycją — łagodniej po sondażu, mocniej wbrew niemu) + **pamięci** gasnące z czasem
  (derby ~70 dni, transfery ~45, rozliczenie sezonu ~85, sondaże, gesty zarządu, „nowa miotła” ~23).
- **Oczekiwania**: prestiż klubu w lidze (siła XI + renoma), cel zarządu, miejsce w poprzednim sezonie, tradycja (renoma ponad średnią ligi).
- Dzień: powrót do `E` (2%/dzień × zmienność szczebla; wolniej przy wielu karnetach), wykrywanie zmian cen i transferów (wzmocnienie,
  odejście lidera, **przyjście z klubu rywala**), wygasanie pamięci.
- Kolejka: **niespodzianka** = punkty − punkty oczekiwane (prestiż obu klubów + boisko) × 2 × zmienność; wysokie zwycięstwo / blamaż;
  derby ×1,8 i pamięć derbów (mecz podwyższonego ryzyka — kosa, wrogie obozy — ×1,3 i słabsza pamięć); **malejący zwrot** symetryczny przy 100 i przy 0.
- Zmiany z innych modułów (`s.zaufanieKibicow += …` w akcjach, wydarzeniach, sklepie, mediach): pochłaniane raz dziennie,
  dodatnie ×0,75 z tygodniowym limitem nasycenia (3 pkt, potem 20%) i malejącym zwrotem; poważne ujemne (≤ −8) bolą co najmniej w 60%.
  Opis w dzienniku = ostatnia wiadomość o kibicach.
- Koniec sezonu: cel przekroczony / zrealizowany / **niezrealizowany (spadek zaufania tym większy, im gorzej od oczekiwań)**,
  mistrzostwo, awans, spadek (beniaminkowi łagodniej) → wstrząs i pamięć sezonu, archiwum sezonu.

Dla innych modułów: zamiast `s.zaufanieKibicow = Math.min(100, … + 2)` wołaj `zmienZaufanie(s, 2, "klub", "opis dla gracza")`
— gracz zobaczy powód w „Głosie trybun”. Stary zapis też działa (zostanie pochłonięty z opisem z wiadomości).

## Sondaże

- Z inicjatywy zarządu/partnerów (reżyser, wg żywego stanu: karnety w okresie przygotowawczym, ceny przy długach lub wysokim
  zaufaniu, herb na jubileusz co 25 lat, naming w klubach do V ligi bez sponsora stadionu, stroje, stadion, transfer z obozu rywala)
  albo na żądanie gracza (okno „Głos trybun” → „Zleć sondaż”).
- Kanał wg szczebla: aplikacja klubowa (jeden głos na konto kibica) → strona i karty przy kasach → klubowa grupa i karty przy wejściu
  → urna w klubowym barze i zebranie w świetlicy; w stowarzyszeniu herb i barwy — głosowanie członków przed walnym zebraniem.
- Głosów: od kilkunastu tysięcy (Ekstraklasa) do kilkudziesięciu (klasa B). Niskie zaufanie = część głosów to „głos protestu”.
- Decyzja zgodna z wynikiem: + (malejąco przy kolejnych ankietach w 60 dni; przy nadmiarze — „ile można pytać”);
  wbrew: −(2 + różnica × 9) × waga tematu × frekwencja (najwyżej −10). Bez sondażu przy tematach tożsamości: −1,5 × waga.
- Skutki: cena biletów, karnety (udział i kasa), naming (podpis / podpis z tradycyjnym członem −15% / odrzucenie oferty
  z generatora sponsorów; protest po podpisie łagodniejszy po zgodzie kibiców), herb/barwy/stadion (pamięć zarządu, komunikat),
  transfer (przyjście zawodnika rywala boli mniej po zgodzie, bardziej wbrew).

## Tester

```
flock $S/ciezkie.lock -c 'npx tsx scripts/kibice-zaufanie/tester.ts [--ziarna 2026,7,42] [--sezony 3] [--szczeble 1,4,B] [-v]'
```

Kilka sezonów samym „Dalej”: rozkład zaufania (histogram, p5/p50/p95, udział próbek przy 0/100 ≤ 5%, sd ≥ 4), korelacja
z wynikami względem oczekiwań (r > 0,35), rozliczenie sezonu (niezrealizowany cel < 0), jeden sondaż na sezon (suma 100%,
liczba głosów, decyzja wbrew większości obniża zaufanie).

## Haki dla innych agentów

- sklep kibica: `zgodaSondazu(s, "herb")` / sondaż `herb` z decyzją `retro` → kolekcja retro; `barwy` (`tak` / `retro`) → trzeci komplet.
- stroje: decyzja sondażu `barwy` (`s.kibiceZaufanie.sondaze`) — kolor trzeciego kompletu w `dane.kolor`.
- budowy: decyzja sondażu `stadion` (`modern` / `etap` / `nowy`, niżej `trybuna` / `oswietlenie` / `zaplecze`).
- każdy moduł: `zmienZaufanie(s, d, kat, opis)` zamiast bezpośredniego zapisu.
