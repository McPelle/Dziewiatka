# Tester poprawek gracza

Sprawdza moduł `src/engine/poprawkiGracza/` na prawdziwej karierze (dzień po dniu, jak w grze):

1. **Numery na koszulkach** — zasady wg szczebla (centralnie / protokół / komplet koszulek), brak duplikatów, zamiana numerów.
2. **Skład i bramkarz** — bramkarz tylko w bramce, zawodnik z pola w bramce tylko świadomie („awaryjnie”), trwałe zastępstwo w zapisanym planie, gdy zawodnik odejdzie.
3. **Przedłużenie kontraktu** — nastawienie zawodnika (ambicje, relacja, wiek, ostatni rok umowy), pełne negocjacje z dziennikiem.
4. **Sparingi w sezonie** — wolne terminy, blokada weekendu ligowego, zaproszenie rozesłane do wielu klubów (także zagranicznych), odpowiedzi po kilku dniach, wybór rywala, rozegranie.
5. **Sponsorzy** — raty po kolejkach w kasie i w księdze wpływów, nazwy z generatora bez podobieństwa do prawdziwych firm.
6. **Sieć skautów** — rynek kandydatów, zatrudnianie, koszt, misja skauta sieci na kilka pozycji szczegółowych (ŚO + LO).
7. **Testy zawodników z klubów** — status prawny (wolny / amator z deklaracją / kontrakt), prośba o zgodę klubu, raport sztabu.
8. **Migracja** — stary zapis bez stanu poprawek, podmiana nazw sponsorów z dawnych pul, unikalne DNA nowych osób.

Uruchom z katalogu `gra-menedzer`:

```
npx tsx scripts/poprawki-gracza/tester.ts [szczebel=4]
```

Kod wyjścia 1, gdy któryś warunek (✘) nie jest spełniony.
