# Awatar po transferze — tester

Sprawdza, czy portret zawodnika (2D i 3D) pokazuje barwy AKTUALNEGO klubu i czy numer na koszulce jest dobierany po polsku.

```
npx tsx scripts/awatar-transfer/tester.ts [katalog_zrzutow]
```

Scenariusz: kupno (kolizja numeru), wypożyczenie, powrót z wypożyczenia, sprzedaż i powrót po latach, wolny agent i weteran,
zespół rezerw, junior akademii, powołanie (Polska, Czechy, bramkarz kadry), sztab, klub amatorski (komplet 1–22).
Sprawdzane są funkcje, z których liczą portrety: `strojZawodnikaTeraz`, `strojSztabu`, `herbZKluczem` (src/ui/strojOsoby.ts)
oraz numer i ciekawostki (src/engine/koszulkaTransferu.ts, src/engine/prezentacja.ts). Zrzuty „przed / po” — pliki SVG
(koszulka w barwach portretu, numer, klub, rodzaj stroju, klucz pamięci).
