# Generator ubioru (`src/engine/generatorUbioru/`)

Jedno miejsce, które decyduje, w co ubrany jest zawodnik, rezerwowy i sztab: warstwy zależne od pogody, getry bez stopy z białą
skarpetą antypoślizgową, znaczniki na rozgrzewkę, kurtki i parki na ławce, ubiór trenera i sztabu, wyposażenie ławki.
Deterministyczny (hash z id/DNA osoby + klucz meczu), bez losowania per klatka.

## API
- `ubiorZawodnika(osoba, warunki, stroj, rola)` → `Ubior` (termo w kolorze rękawa, lajkry w kolorze spodenek, długość wg temperatury
  odczuwalnej i typu zawodnika, spodnie bramkarza w mrozie, rękawiczki, getry bez stopy + skarpeta, komin zawsze `false`).
- `ubiorDruzyny(...)`, `zgodnoscZPrzepisami(...)`, `kontrolaUbioru(...)` (zdarzenia w tunelu), `przerwaNaSchlodzenie(...)`, `opisUbioru(...)`.
- Ławka (`lawka.ts`): `regulaminLawki(rozgrywkiLawki(szczebel, {...}))` (limity rezerwowych, osób funkcyjnych, rozgrzewki),
  `znacznikiMeczu`, `rozgrzewajacy`, `sztabNaLawce`, `kolorSztabu`, `ubiorSztabu`, `wyposazenieLawki`, `instruujacy`,
  `zdarzenieStrefy`, `lawkaDruzyny` (wszystko naraz).
- 3D: `src/ui/ubior3d.ts` — `warunkiUbioru`, `strojUbioru`, `opcjeModeluUbioru`, `warstwyPoUtworzeniu` (lajkry w shaderze skóry),
  `nalozWierzch` / `zdejmijWierzch` (kurtka/znacznik — współdzielone materiały, zero alokacji na klatkę). Podpięte w Mecz3D.
- Pogoda: `pogodaUbioruMeczu` (src/ui/three/pogodaSwiatlo) → `warunkiUbioru`.

Teksty dla gracza nie zawierają źródeł; źródła (IFAB 1.9/4/5/7.3, UEFA 42/44/47/57, regulaminy Ekstraklasy, 1.–3. Ligi,
Lubuskiego ZPN) są w `zrodla.ts` i komentarzach.

## Tester
`npx tsx scripts/ubior/tester.ts [zawodnicy|progi|determinizm|lawka] [--sciezek=N]` — wszystkie kluby (świat + ścieżki),
Polska i 211 kadr zagranicznych, komplety z pola i bramkarskie: kolory IFAB, 100% getrów bez stopy + skarpet, 0 kominów,
progi temperatur, determinizm, limity ławki, kolory sztabu i znaczników, brak źródeł w tekstach.
