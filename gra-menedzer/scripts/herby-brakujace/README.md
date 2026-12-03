# Brakujące oryginalne herby

Lista klubów, dla których gra NIE ma oryginalnego herbu — `ui/Herb.tsx: kluczHerbu()` zwraca `undefined`
(→ `HerbGenerowany`) albo klucz wskazuje plik-zaślepkę (szara tarcza „?” z regiowyniki `flags/0.jpg`).

```bash
cd gra-menedzer
npx tsx scripts/herby-brakujace/lista.ts                    # wszystkie ścieżki (ok. 3–5 min)
npx tsx scripts/herby-brakujace/lista.ts --woj Opolskie     # tylko ścieżki z tym prefiksem / województwem
npx tsx scripts/herby-brakujace/lista.ts --json braki.json  # + wynik do pliku
```

Jak liczy: dla KAŻDEJ ścieżki z `data/sciezki.ts` tworzy nową grę (`nowaGra`) i sprawdza wszystkie kluby świata gry
(Ekstraklasa → najniższa klasa, z rezerwami — rezerwy dziedziczą herb 1. drużyny jak w grze). Klub liczony raz,
w najwyższej lidze, w której wystąpił. Kluby **wylosowane** (`swiat.ts: nazwaWylosowana` — fikcyjne nazwy dopełniające
ligę, gdy ścieżka ma za mało drużyn w danych, np. „Losowy region”) wypisywane osobno: nie mają i nie mogą mieć oryginału.
Zaślepka = znany odcisk MD5 albo ten sam plik pod ≥ 8 kluczami.

Wynik: podsumowanie per województwo i szczebel, potem lista `poziom | liga | województwo | miejscowość | klub`.

## Dopisywanie znalezionych herbów

- 10 województw z danych ręcznych i ligi centralne: plik `assets/herby/hb-<woj>-<slug>.png` wycięty tym samym procesem co
  gra (`scripts/wojewodztwa/herby.py: wytnij` + `zapisz` — białe tło od krawędzi, kadrowanie, premultiplikacja alfy,
  256 px, paleta), wpis `require()` w `src/data/herby.ts` i nazwa → klucz w `src/data/herbyNazwy.ts` ze źródłem w komentarzu.
  Klub, który oficjalnie używa herbu innego klubu (np. akademia), dostaje klucz tamtego herbu — ze źródłem.
- Województwa z generatora (`scripts/wojewodztwa`): tylko przez dane generatora (`dane/<woj>/herby.json`,
  `scripts/herby-logotypy/herby_reczne.json`), potem `generuj.py --woj <woj> --od model` — nigdy ręcznie w plikach WYGENEROWANE.

Źródła: tylko publiczne strony bez logowania (regiowyniki.pl, futbolowo.pl, 90minut.pl, futbolowe.abceo.pl,
bazaherbow.pl, pl.wikipedia/Commons, strony klubów i gmin, lokalne serwisy); bez Facebooka, bez obchodzenia blokad.
Nic nie jest dorysowywane ani zastępowane podobnym herbem — brak w źródłach = brak (HerbGen).
