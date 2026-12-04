# Naszywki rozgrywek — tester i arkusz odznak

Narzędzia do generatora naszywek (`src/engine/generatorNaszywek/`, obraz: `src/ui/odznakaRekawa.ts`) w części „rozgrywki”:
chipy rozgrywek w podglądzie strojów klubu i reprezentacji (także okno 360°) oraz mecze świata reprezentacji w 3D.

## Tester
```
npx tsx scripts/naszywki-rozgrywek/tester.ts [--szczegoly]
```
Sprawdza:
- **odznaki**: każdy wzór (PP, PP ZPN, Superpuchar, LM/LE/LK z wariantami obrońcy i honorowym, KMŚ, LN/finały, el. EURO, EURO,
  el. MŚ, MŚ, młodzieżowe, kontynentalne, IO, mistrz świata, gwiazdki, kampanie) ma inny obraz i inną końcówkę URI
  (klucz pamięci tekstur strojów 3D), bez nazw chronionych znaków;
- **kluby** wszystkich szczebli (Ekstraklasa → klasa B, różne województwa): każdy chip rozgrywek daje inny zestaw naszywek,
  sparing — bez naszywek, PP ZPN ze skrótem właściwego związku;
- **reprezentacje**: Polska i zagraniczne (UEFA i inne konfederacje) we wszystkich kategoriach — towarzyski bez odznaki,
  kampania UEFA tylko w rozgrywkach UEFA, gwiazdki i złota odznaka mistrza świata tylko u realnych mistrzów, obrońca LN;
- **swiat3d**: kontekst meczu „Obejrzyj” — kadry dostają naszywki reprezentacji zamiast ligowych, bez reklam.

Wynik ostatniego przebiegu: 1782 testy, 0 błędów.

## Arkusz odznak
```
npx tsx scripts/naszywki-rozgrywek/arkusz.ts arkusz.html
```
HTML ze wszystkimi odznakami (w rozmiarze rękawa i powiększeniu) — do przeglądu wzrokowego.
