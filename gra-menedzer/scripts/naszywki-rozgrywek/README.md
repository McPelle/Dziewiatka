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

Oczekiwania (8.12): STS Puchar Polski — logotyp na JEDNYM rękawku (prawym, miejsce naszywki ligi) + STS na śliniaku, lewy rękaw
zostaje dla sponsora klubu (PZPN 19.08.2025; podręcznik marketingowy PP 2025/26 niepubliczny, dawne „oba rękawy” z 2012/13 nie
obowiązują); eliminacje LM (do III rundy) — BEZ żadnej naszywki: odznak UEFA jeszcze nie ma, a naszywki ligi krajowej nie wolno
(UEFA Equipment Regulations 2026 art. 7.01c — prawy rękaw tylko na odznaki UEFA); „obraz stroju” = naszywki + miejsca reklam.

Wynik ostatniego przebiegu (8.12): 1964 testy, 0 błędów.

## Arkusz odznak
```
npx tsx scripts/naszywki-rozgrywek/arkusz.ts arkusz.html
```
HTML ze wszystkimi odznakami (w rozmiarze rękawa i powiększeniu) — do przeglądu wzrokowego.
