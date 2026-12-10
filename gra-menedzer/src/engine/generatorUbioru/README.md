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

## Zasady twarde (polecenie gracza 9.12) i rozszerzenia
- `kolorBielizny(stroj)` → `{ termo, lajkry, skarpety, tasma }` — JEDNO źródło kolorów w całej grze (mecz 3D, okno 360°, obraz
  postaci, zdjęcie drużyny, sędziowie; `wzorStroju.kolorRekawaProjektu` deleguje tutaj): termo = dominujący kolor rękawa
  (`stroj.rekaw` z wyglądu kompletu → wzór „rękaw”/„połówki” → kolor główny; nigdy barwa spoza kompletu), lajkry = kolor główny
  spodenek albo ich dołu, skarpeta antypoślizgowa i taśma = kolor dołu getra (UEFA 42.01c — w całej grze).
- Termo WYKLUCZA długi rękaw meczówki (na termo zawsze krótki rękaw); `zgodnoscZPrzepisami` to sprawdza.
- KAŻDY zawodnik meczowy (pole, bramkarz, rezerwowi, rozgrzewka) ma lajkry — krótkie, dłuższe w chłodzie; bramkarz w mrozie
  może mieć spodnie zamiast lajkr.
- `nawykRekawa(osoba)` (z DNA, stały): „zawsze długi rękaw” (~6%, poza ciepłymi dniami ≥20°C), „długi rękaw” / „termo” w chłodzie,
  „twardziel” — krótki rękaw mimo chłodu (do ok. −4°C odczuwalnej). `Ubior.nawyk`.
- `przesuniecieKlimatu(kraj)` — `OsobaUbioru.kraj`: zawodnicy z ciepłych krajów marzną wcześniej (+3°C do progu), z mroźnych —
  później (−2°C). Temperatura meczu z klimatu miejsca i pory (pogodaSwiatlo: szerokość geograficzna, godzina meczu).
- 3D: `ubior3d.ubiorPodgladu(k, projekt)` (okno 360° i obraz postaci: pogoda z chipu + ręczne nadpisania rękawa i getrów),
  `ubior3d.opcjeSedziego3d` (sędziowie w Mecz3D z tego samego generatora), getry z zarysem nagolennika pod dzianiną
  (`zakresNagolennika`, bump bez tekstur; na słabej jakości tylko kolor), zrolowany getr: wałek + taśma + najwyżej ~8 mm krawędzi
  nagolennika mini.
- Tester: `npx tsx scripts/ubior/tester.ts kolory` (wszystkie kluby, kadry, komplety sędziów × 7 temperatur — 0 niezgodności),
  `rozklad` (odsetki długiego rękawa / termo / rękawiczek / lajkr w 8 temperaturach, klimat ESP vs NOR).

## Łatka 1.6.2
- `krojTermo(osoba, temp, bramkarz)` → `"okragly" | "golf"` — krój koszulki termoaktywnej z DNA (golf: mróz ~41%, chłód ~14%,
  bramkarze +20 p.p.); `Ubior.termo.kroj`. Golf w kolorze rękawa jak całe termo (IFAB Przepis 4). Model 3D: `ui/three/bielizna3d.ts`.
- Skarpety: KAŻDY zawodnik w getrach ciętych + skarpetach antypoślizgowych; widoczna skarpeta/taśma w kolorze getra na każdym
  szczeblu (dawniej w ligach ZPN dowolny kolor — niezgodne z Przepisem 4). Własne białe/czarne skarpety tylko pod taśmą.
