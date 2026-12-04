# Tester „lista urealnień 2 — reszta” (punkty 8, 15, 22, 38, 42, 127, 161)

Sprawdza moduł `src/engine/lista2Reszta/` i jego podpięcia (sezon, mecz na żywo, negocjacje, pula PZPN, strażnik DNA).

```bash
npx tsx scripts/lista2-reszta/tester.ts                # wszystko (mecze na żywo: 120 na szczebel)
npx tsx scripts/lista2-reszta/tester.ts --mecze 400    # więcej meczów na żywo — statystyka kartek rezerwowych i urazów głowy
npx tsx scripts/lista2-reszta/tester.ts --teksty       # pełne teksty decyzji i komunikatów do przejrzenia
```

Kod wyjścia 0 = wszystkie sprawdzenia przeszły.

## Co sprawdza

- **#8 podwójne obywatelstwo** — odsetek wygenerowanych Polaków z drugim obywatelstwem (ok. 3%, kraje emigracji), brak dopisków u prawdziwych zawodników, pula powołań PZPN (obywatel polski, który nie wybrał innej federacji), wszystkie warunki jednorazowej zmiany federacji wg FIFA (tylko kadry młodzieżowe, maks. 3 mecze w pierwszej reprezentacji przed 21. urodzinami, bez turnieju finałowego, 3 lata przerwy, tylko raz), decyzja trenera klubu, decyzja domyślna po terminie, wniosek selekcjonera o zmianę federacji.
- **#15 młodzieżowiec** — 1.–3. Liga: tylko obywatele polscy (podwójne obywatelstwo się liczy, „wyszkolony w Polsce” cudzoziemiec nie); IV liga w ZPN, które dopuszczają zawodnika szkolonego w klubach PZPN (np. Wielkopolska) i w tych, które wymagają obywatelstwa; liczenie 3 sezonów między 15. a 21. rokiem życia; opisy przepisu dla każdego szczebla.
- **#22 fuzja** — klub gracza w kryzysie (V liga i niżej, zaległości): propozycja, zgoda, połączenie po sezonie; klub partnera znika z lig i terminarzy, jego miejsce zajmuje kolejna drużyna z ligi niżej, klub gracza zachowuje nazwę i herb, zawodnicy przechodzą (limit 30).
- **#127 umowy „za mecz”** — stawka zamiast pensji, rozliczenie tylko za rozegrane mecze, utrata statusu amatora, propozycja odrzucana w ligach centralnych.
- **#161 licencje trenerów akademii** — trenerzy z DNA i unikalnymi tożsamościami, wymogi wg roli (koordynator, U-19 … U-10), kary w CLJ (1500 zł, 3000 zł, potem walkower), decyzje: kurs i zatrudnienie trenera z licencją.
- **#38 / #42 mecz na żywo** — upomnienia i kartki dla rezerwowych (strefa rozgrzewki), urazy głowy (ocena, zakaz powrotu, zejście), brak dodatkowej zmiany tam, gdzie organizator nie przyjął protokołu; wymuszony test mechanizmu zmiany „wstrząśnieniowej” (poza limitem, tylko przy urazie głowy, jedna na drużynę).
- We wszystkich tekstach dla gracza: żadnych numerów uchwał, artykułów, adresów ani słowa „źródło”.
