# Paczka P11 (pkt 42c) — twarze prawdziwych osób, runda 5

Uwagi gracza po rundzie 2 P8: „nadal niepodobne” (np. Gyökeres) — kolor włosów często zły, szczęka i kości policzkowe
niemierzone, twarze „przeciętne”. W grze dalej **nie ma żadnych zdjęć** — tylko liczby w `src/data/twarzeRealne.ts`
(budowane narzędziem P8 `scripts/paczka-p8/twarze.ts`, które od P11 dokłada wyniki tej paczki).

## Kroki (wszystko lokalnie, bez sieci; pamięć narzędzia: `scratchpad/p11_cache`, poza repozytorium)

```bash
cd gra-menedzer
npx tsx scripts/paczka-p11/punkty.ts          # punkty twarzy (detektor gry) + kadr 640 px każdego zdjęcia-wzoru
npx tsx scripts/paczka-p11/cechy.ts           # pomiar włosów (promienie od zarysu twarzy), skóry, zarostu → cechy.json
npx tsx scripts/paczka-p11/kalibruj.ts <etykiety.json> [<etykiety2.json>]   # wagi modeli → kalibracja-p11.json
npx tsx scripts/paczka-p11/ksztalt.ts --start <parametry_P8.json> [--iter 3] # kształt: analiza przez syntezę → ksztalt.json
npx tsx scripts/paczka-p8/twarze.ts --bez-detekcji                           # przebudowa danych gry (P8 + P11 + przegląd)
npx tsx scripts/paczka-p11/ksztalt.ts --start <parametry_P8.json> --ocena    # błąd dopasowania na danych gry (przed/po)
npx tsx scripts/paczka-p11/tester.ts
```

* **Kształt** (`ksztalt.ts`): 16 proporcji twarzy (długość/szerokość, szerokość żuchwy i dolnej żuchwy, podbródek —
  szerokość i długość, skronie, nos, usta, rozstaw i otwarcie oczu, brwi, czoło, pełność policzków) liczone tym samym
  detektorem na zdjęciu i na renderze NASZEJ głowy z parametrami osoby. Różnica w odchyleniach standardowych populacji
  zdjęć = błąd dopasowania. 23 morfy poprawiane metodą Gaussa–Newtona z regularyzacją (macierz wrażliwości z renderów).
  Wspólne przesunięcie „zdjęcie − render” (obiektyw, siatka głowy) jest odejmowane — dopasowujemy to, czym osoba różni się
  od przeciętnej (inaczej każdy dostawał te same skrajne suwaki). Proporcje zależne od ust pomijane przy otwartych ustach
  i uśmiechu; głowa obrócona > ~20° — kształt bez zmian.
* **Kolor włosów i zarost** (`cechy.ts`, `korekta.ts`): włosy = pierwszy spójny odcinek nie-skóry na promieniach od
  górnego zarysu twarzy (tło i czapka zaczynają się dalej; odcinek podobny do tła z rogów kadru odrzucany), Lab po korekcie
  światła z białek oczu; zarost = ciemnienie i faktura brody, wargi i żuchwy względem policzków. Modele: regresja
  (kolor) i regresja logistyczna (zarost), uczone na przeglądzie ręcznym.
* **Przegląd ręczny** (`nadpisania.ts`): 143 najważniejsze osoby (Ekstraklasa — zawodnicy i trenerzy z legalnym zdjęciem,
  kadra A / Polacy za granicą, kilka gwiazd), sprawdzone na arkuszach zdjęcie | twarz 3D: kolor włosów, fryzura, zarost,
  łysienie, karnacja, okulary trenerów. Pole `pewny` = 1 → w grze przegląd ma pierwszeństwo przed danymi tekstowymi
  (`data/cechyRealnych`) dla podanych pól. 5 zdjęć odrzuconych (`ODRZUCONE`: inna osoba, tło lub tył głowy zamiast twarzy).
  Osoby z głową zbyt obróconą do pomiaru, ale sprawdzone ręcznie, dostają kolory/włosy/zarost z przeglądu, kształt z DNA.
* Nowe pola wzoru (dopisane na końcu `KLUCZE_WZORU`): `lysy` (0–1, jak dane tekstowe; < 0,1 — łysienie z wiekiem z DNA),
  `pewny`, `okulary` (jak edytor: 1 bez, 2–4 oprawki; tylko poza boiskiem). Siwienie: kolor sprawdzony ręcznie (nie siwy)
  osłabia siwienie z genów (zdjęcie pokazało, ile siwizny jest teraz).

## Wyniki (grudzień 2026)

| | przed (P8, 2.1.5) | po (P11) |
|---|---|---|
| błąd proporcji twarzy, render gry vs zdjęcie (śr. \|z\|, 268 osób en face) | 0,676 | 0,44 |
| kolor włosów, błąd (walidacja krzyżowa, przegląd P8, skala 0–3) | 0,589 | 0,555 |
| zarost, trafność 4 klas (walidacja krzyżowa, przegląd P8) | 58,4% | 70,7% |
| fryzura (długość/styl) ze zdjęcia | reguła | reguła (klasyfikator nie przebił najczęstszej klasy) + przegląd ręczny |
| karnacja | 0,79 | bez zmian (nowe cechy nie poprawiły; przegląd ręczny dla 143 osób) |

Ostateczne wagi uczone na obu przeglądach (P8 + P11, 216 osób): kolor 0,571, zarost 69%.
