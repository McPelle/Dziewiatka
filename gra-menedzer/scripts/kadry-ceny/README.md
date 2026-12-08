# Kadry i ceny — limity zgłoszeń i cennik transferów

Moduły:

- `src/engine/kadryLimity/` — limity kadr wg szczebla, lista zgłoszeń klubu, blokada gracza, porządki kadr AI.
- `src/engine/rynekTransferowy/wycena.ts` — cennik transferów polskich lig (jedna wycena dla całej gry).
- UI: `src/ui/kadryLimity/ZgloszenieKadry.tsx` (karta „Zgłoszenie do rozgrywek” w Kadrze, skrót w Transferach),
  przyciski „Wycofaj zgłoszenie / Zgłoś do gry” i „Do rezerw” w profilu zawodnika (`AkcjeTransferowe`).

## Przepisy (stan wiedzy gry)

| Szczebel | Regulamin | W grze |
|---|---|---|
| Ekstraklasa | lista A ≤ 25 (miejsca 1–17 dowolni, 18–22 szkoleni w Polsce, 23–25 wychowankowie klubu), lista B bez limitu: młodzieżowcy (Polacy lub szkoleni w klubie), młodzi cudzoziemcy najwyżej 5; cudzoziemców dowolnie wielu | lista A jak w regulaminie, lista B do 8 nazwisk (AI: cel kadry 28) |
| 1., 2., 3. Liga | dowolna liczba uprawnionych, do protokołu 20 nazwisk, na boisku najwyżej 2 spoza UE | limit gry 28 / 26 / 26, cel AI 26 / 24 / 23 |
| IV liga i niżej | regulaminy ZPN nie ograniczają liczby uprawnionych | limit gry 25 (IV), 24 (V, okręgowa), 22 (klasy A–C); cel AI 22 … 18 |

Regulamin Ekstraklasy sprawdzony w brzmieniu 2020/21 (art. 9.7–9.14); dla 2026/27 nie udało się pobrać tekstu —
gra zakłada te same zasady z przesuniętym rocznikiem (2005 i młodsi na liście B). Regulamin 1.–3. Ligi — 2025/26.

Zawodnik spoza listy (ponad limit / brak miejsca na liście A) nie zagra w lidze: wpis `📝 Zgłoszenie:` w `s.niedostepni`
(jak Extranet), ostrzeżenie w wiadomościach i na karcie. Dopisanie nowego zawodnika ponad limit jest blokowane
(`blokadaZgloszenia`: kupno, wolny, wypożyczenie do siebie, odkup, pierwokup, klauzula, powrót z wypożyczenia,
promocja juniora, talent ze skautingu).

AI (`przegladKadrAI`, codziennie z `dzienRynkuTr`; na starcie kariery z `rozpocznijKariere`): nadmiar → skrócenie
wypożyczenia (wypożyczony spoza listy wraca do klubu macierzystego), wypożyczenie młodych (okno, limity FIFA), rezerwy
(drugi zespół klubu), sprzedaż z przeceną (okno), rozwiązanie umowy za porozumieniem (odprawa, wolny zawodnik).

## Cennik (`CENNIK` w wycena.ts)

Wycena wg szczebla klubu zawodnika (średniak / czołówka szczebla): Ekstraklasa 500 tys. / 2,5 mln zł, I liga
120 tys. / 1 mln, II liga 30 / 250 tys., III liga 8 / 60 tys., IV liga 2 / 10 tys., niżej kilkaset złotych – kilka
tysięcy (amatorzy i tak przechodzą za ekwiwalent / porozumienie / za darmo). Mnożniki wieku i potencjału, zawodnik
ponad ligę — część wyceny wyższego szczebla. Kupujący: `popytKupca` (wyżej +12% za szczebel, niżej ×0,5 za szczebel),
`SUFIT_KUPCA` (najwyższa kwota szczebla — także po licytacji / presji w `warunkiAI`). Klauzule odstępnego: Ekstraklasa ~22% nowych umów (częściej najlepsi i młodzi),
I liga ~8%, II liga ~2%, niżej brak; kwota 1,6–2,8× wyceny (min. 400 / 100 / 30 tys. zł).
Porządki kadr AI: sprzedaż tylko powyżej progu (¼ średniej szczebla centralnego, ½ niżej) — taniej rozwiązać umowę.

Laboratorium: `KALIBRACJA.cenaTransferuAI` nie jest już używane w `kwotaAI` (generatorRynku/umowy.ts) — ceny kalibruj
w `CENNIK` / `SUFIT_KUPCA` / `popytKupca`. `zagranica.ts` (przyjazdy cudzoziemców) nadal korzysta z kalibracji.

## Tester

```
npx tsx scripts/kadry-ceny/tester.ts [--sezony 2] [--poziomy 1,4,9] [--ziarno 7] [--sciezka krakow-i] [--gadatliwy]
```

Klub gracza w Ekstraklasie (1), III lidze (4) i klasie B (9); świat AI na wszystkich szczeblach. Raport: kadry
(min / mediana / max, lista A/B, poza listą), drogi pozbywania się nadmiaru, kwoty wg szczebla kupującego (mediana,
90. centyl, maks., ekwiwalenty, porozumienia, wolne transfery, sprzedaże za granicę), klauzule, ceny wywoławcze,
blokada gracza. Błąd = klub AI ponad limit po zamknięciu okna, mediana kupna ponad normę szczebla, brak blokady.
Jeden poziom × 2 sezony ≈ 10 min — poziomy warto puścić równolegle (osobne procesy).

## Zrzuty ekranu

```
npx tsx scripts/kadry-ceny/przygotujZapis.ts --poziom 1 --wyjscie /tmp/zapis_e.json
bash scripts/kadry-ceny/zrzuty.sh KATALOG /tmp/zapis_e.json      # build przez kolejkę build.lock; STRONA=gotowy_folder → bez buildu
```
