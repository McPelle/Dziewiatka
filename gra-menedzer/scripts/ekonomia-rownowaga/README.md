# Tester równowagi ekonomii gracz – AI

Odpowiada na pytanie: **czy przy tych samych decyzjach klub gracza kończy sezon z podobnym wynikiem finansowym jak
porównywalny klub AI?** Gracz gra jeden sezon samym „Dalej” (asystent decyduje), a księga operacji
(`src/engine/ksiegaFinansow`) rozbija wynik gracza i klubów AI jego ligi na kategorie.

```bash
cd gra-menedzer
npx tsx scripts/ekonomia-rownowaga/tester.ts                          # ziarna 2026,7,42 × Ekstraklasa, III liga, klasa B
npx tsx scripts/ekonomia-rownowaga/tester.ts --ziarna 7 --szczeble 1 --diag   # jedno ziarno + źródła (etykiety uzgodnień)
npx tsx scripts/ekonomia-rownowaga/tester.ts --prog 0.2 --prog-sredniej 0.1   # progi (domyślne)
```

Szczeble: numer poziomu (`1` = Ekstraklasa, `4` = III liga) albo `B` (klasa B na ścieżce `--sciezka`, domyślnie krakow-i).

**Izolacja przypadków (łatka 1.5).** Każdy przypadek szczebel × ziarno liczy się w osobnym procesie (`--jeden 8:7` — jeden
przypadek ręcznie). Generatory trzymają stan modułów między karierami (pamięć ostatnio użytych treści, liczniki), więc w
jednym procesie wynik szczebla zależał od kolejności: klasa A sama dawała −0,7%, a po szczeblach 5–7 −8,9%. Stary tryb:
`--wspolny-proces`. Wiersz szczebla podaje też **wynik sezonu gracza** (wynik operacyjny / budżet planu).
Łatka 1.6: przy każdym przypadku tester podaje też **udział „Pozostałych” w obrocie gracza** (wpływy + wydatki wszystkich
kategorii) — drobne pozycje realiów mają trafiać do właściwych kategorii (cel ≤ 3%).

## Co jest porównywane

- **Wynik operacyjny** = przychody − koszty bez transferów, bez „nadwyżki na inwestycje” AI (decyzje o wydawaniu) i bez
  nagród (zależą od wyniku sportowego; nagrody AI i gracza liczy ten sam kod — `nagrodyKoncaSezonuAI`, `premiaPucharuAI`).
- **Porównywalne AI** = 3 kluby ligi najbliższe budżetem planu i planowanymi wpływami z biletów (frekwencja).
- Różnica normalizowana budżetem planu gracza.

## Progi i uzasadnienie

- jedno ziarno: |różnica| ≤ **20%** budżetu — sezon to szum: miejsce w tabeli zmienia bilety i podział TV o kilka mln,
  a dobór 3 klubów AI potrafi trafić na Legię i Lecha (+6–9 mln zł wyniku samych biletów);
- średnia szczebla (3 ziarna): |różnica| ≤ **10%** — to mierzy przewagę systemową. Przed poprawką (audyt 9.12, pkt 1)
  gracz w Ekstraklasie miał ok. +60% budżetu przewagi (Górnik +35 mln vs AI +13 mln).
- spójność księgi: suma kategorii = zmiana kasy (tolerancja max(1000 zł, 1e-5 zmiany) na zaokrąglenia).

Wyjście: tabela kategorii (gracz vs średnia 3 AI), frekwencja, koszt ochrony i marża sklepu na widza,
z `--diag` — największe pozycje wg etykiet uzgodnień. Kod wyjścia 1 przy przekroczeniu progu.

Pomocnicza sonda `_sonda.ts <poziom|B> <ziarno>` wypisuje 12 dni z największym przyrostem kasy gracza wraz z
komunikatami ze skrzynki (szybkie znalezienie wpływu tylko-dla-gracza).

## Monitoring UEFA w karierze (`uefaKariera.ts`)

`npx tsx scripts/ekonomia-rownowaga/uefaKariera.ts [--ziarno 2026] [--klub "Lech Poznań"] [--placa 3]` — jeden sezon klubem
z pucharów UEFA: ostrzeżenia wskaźnika kosztów kadry, rozliczenie na przełomie sezonu, wpis w historii księgi, limit listy A.
`--placa 3` mnoży pensje kadry, żeby wymusić przekroczenie 70% i sprawdzić karę.
