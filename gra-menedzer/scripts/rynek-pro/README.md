# rynek-pro — testy i zrzuty modułu transferów gracza

Moduł gry: `src/engine/rynekTransferowy/` (stan w `s.rynekTr`), interfejs: `src/ui/rynekTransferowy/`
(`AkcjeTransferowe` — karta w profilu zawodnika, `PanelRynku` — panel w zakładce Transfery).

## tester.ts — symulacja kilku okien transferowych

```
npx tsx scripts/rynek-pro/tester.ts [--sezony 2] [--poziomy 1,4,9] [--ziarno 7] [--sciezka krakow-i] [--gadatliwy]
```

Dla każdego poziomu (domyślnie Ekstraklasa, III liga, klasa B) zaczyna karierę i gra dzień po dniu. W otwartym oknie
gracz wykonuje to samo, co w profilu: lista transferowa, sprzedaż z klauzulami (procent od następnego transferu, odkup,
pierwokup, raty), wypożyczenia w obie strony z warunkami (udział w pensji, opcja albo obowiązek wykupu, klauzula gry),
wymiany, kontroferty, odkup i rozwiązanie kontraktu za porozumieniem. Świat AI w tym czasie kupuje i sprzedaje.

Co tydzień sprawdza niezmienniki:
- żaden zawodnik nie jest w dwóch kadrach naraz ani jednocześnie w kadrze i wśród wolnych;
- `klubId` zgadza się z kadrą, wypożyczenia mają istniejący klub macierzysty, oferty dotyczą istniejących zawodników;
- kasa każdego klubu jest skończoną liczbą, a po każdej operacji gracza zmienia się dokładnie o kwotę umowy;
- nowe wypożyczenia mieszczą się w limitach FIFA (6/6, najwyżej 3 z jednym klubem) i PZPN dla amatorów (8/4).

Na końcu wypisuje `@@WYNIK bledy=N`. Dla gry bez błędów N = 0.

## zrzuty.mjs — zrzuty ekranu (studio grafiki)

```
bash scripts/studio-grafiki/szybki.sh <build>
node scripts/rynek-pro/zrzuty.mjs <build> <katalog-wyjścia> [--klub "Lech Poznań"] [--liga "PKO BP Ekstraklasa"] [--woj ...] [--android] [--etapy wlasny,transfery,obcy]
```

Zrzuty iPhone 390×844 (dpr 2) albo Android (`--android`):
- profil własnego zawodnika z kartą „Transfery i kontrakt” i arkuszami Sprzedaj, Wypożycz, Lista, Rozwiąż;
- zakładka Transfery z panelem „Rynek transferowy”;
- profil zawodnika innego klubu (Złóż ofertę, Wypożycz, Wymiana, Obserwuj).

## pierwokup.ts — scenariusz prawa pierwokupu i odkupu

```
npx tsx scripts/rynek-pro/pierwokup.ts [--ziarno 3] [--poziom 4]
```

Sprzedaż z prawem pierwokupu → licytacja w nowym klubie → wyrównanie oferty; sprzedaż z klauzulą odkupu → odkup. Sprawdza kasę obu klubów, kadry, wygaśnięcie praw. W klasie A/B sprawdza, że amator nie dostaje klauzul.

Porównanie przed i po: `node scripts/studio-grafiki/generatory/porownanie.mjs`.
