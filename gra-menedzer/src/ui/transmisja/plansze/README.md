# Plansze transmisji (sesja 7, #74)

Ten moduł odpowiada za treść i wygląd grafik transmisji meczu. To, które ujęcie i kiedy, ustala reżyser sceny 3D (sesja 4, `claude/sesja4-mecz`). Reżyser woła API z tego modułu i nie rysuje plansz sam.

## Pliki
| plik | co robi |
|---|---|
| `engine/realizmMeczu/planszeTV/index.ts` | katalog wszystkich plansz (`TYPY_PLANSZ`) i wariant każdej w danych rozgrywkach (`kompletPlansz`: pełna / prosta / brak); dane plansz z silnika: kontuzja (`m.urazy`), ostrzeżenie po pierwszej żółtej (`m.kartki`), belka strzału, zawodnik meczu (`m.oceny`); napisy sytuacji |
| `ui/transmisja/plansze/kolejka.ts` | API: `pokazPlansze`, `schowajPlansze`, `subskrybujPlansze`, `warstwaPlanszAktywna` (czysty TS, bez Reacta) |
| `ui/transmisja/plansze/WarstwaPlanszTV.tsx` | warstwa nad obrazem meczu (montowana w `MeczNaZywo` obok `WarstwaOprawyTV`) i klocki plansz |

Pozostałe plansze już istniały i zostają tam, gdzie były. Nie ma drugiej wersji tych samych rzeczy:
- `realizm/oprawaTV`: składy, rezerwowi, sędziowie, gol, kartka, zmiana, VAR, tablica sędziego technicznego, doliczony czas, stinger, statystyki;
- `realizm/OprawaTV.tsx`: belka wyniku, plansza wyniku na przerwę i koniec;
- `transmisja/kadry`: skórki turniejów kadr.

Styl każdej planszy bierze się z oprawy rozgrywek meczu (`engine/realizmMeczu/oprawaRozgrywek`). W meczach kadr bierze się ze skórki turnieju (`stylPlansz`).

## API dla sceny meczu (sesja 4)
```ts
import { pokazPlansze, schowajPlansze } from "../transmisja/plansze/kolejka";

pokazPlansze("napisSytuacji", { sytuacja: "spalony" });         // SPALONY | rzutWolny | rzutKarny | aut | rzutOdBramki | rzutRozny | przerwa | koniec | dogrywka | seriaKarnych | przerwaWGrze
pokazPlansze("napisSytuacji", { tekst: "RZUT WOLNY · 20 M" });  // własny krótki napis (wersaliki)
pokazPlansze("strzal", { zawodnikId, strzaly: 3, celne: 2 });  // po celnym strzale; liczby strzałów zawodnika liczy scena 3D
pokazPlansze("kontuzja", { zawodnikId, min: 63 });             // przypomnienie; kontuzje z m.urazy warstwa pokazuje sama
pokazPlansze("ostrzezenieKartki", { zawodnikId });              // przypomnienie; po 1. żółtej warstwa pokazuje sama
pokazPlansze("zawodnikMeczu", {});                              // po meczu (najwyższa ocena z silnika) albo { zawodnikId }
pokazPlansze("wipePowtorki", {});                               // przejście do/z powtórki w stylu rozgrywek (stream: napis POWTÓRKA)
pokazPlansze("statystyki", { etap: "przerwa" });                // karta statystyk na środku ekranu
pokazPlansze("przerwa", {}); pokazPlansze("koniec", {});        // napis PRZERWA / KONIEC MECZU (warstwa robi to też sama przy zmianie stanu)
schowajPlansze(id); schowajPlansze();                           // „Dotknij, aby pominąć”
```
- Każde wywołanie zwraca `id`. Opcja `{ czas: ms }` zmienia czas planszy.
- Plansza, której dana realizacja nie ma (`kompletPlansz` = „brak”, np. klasa B nagrywana telefonem), jest pomijana bez błędu.
- Plansze w tym samym miejscu ekranu idą w kolejce:
  - pod belką wyniku: napisy sytuacji i ostrzeżenia;
  - prawy dół: kontuzja i strzał (lewy dół należy do belek zdarzeń `WarstwaOprawyTV`);
  - środek: zawodnik meczu i statystyki;
  - cały ekran: stinger.
- Podczas powtórki plansze czekają.

## Herb zawsze bez tła (decyzja gracza 22.12.2026)
- Herb klubu na każdej grafice transmisji rysuje wyłącznie `ui/transmisja/HerbTV.tsx`: sam herb, bez poświaty.
- Nie wolno go wstawiać w kółko, blok ani ramkę w barwach klubu. Barwy klubu mogą być co najwyżej cienkim paskiem obok herbu.
- Pilnuje tego tester parytetu, sekcja 204: `<Herb` w oprawie TV i kontener z kolorem lub ramką zawierający sam herb to błąd.

## Wydajność i jakość
- Animacje to tylko `transform` i `opacity` (natywny sterownik). Na iPhonie 17 Pro Max daje to 60 kl./s.
- Tekst jest pisany krojami systemowymi, więc jest ostry w każdej rozdzielczości.
- Krzyż medyczny i kartki są wektorowe (prostokąty), bez obrazów rastrowych.

## KROK 0: przepisy (źródła tylko tutaj, nie w UI)
- **Ostrzeżenie „kolejna żółta kartka = czerwona”.** Organ: IFAB. Źródło: *Laws of the Game 2026/27*, Przepis 12 (Fouls and Misconduct), wykluczenie za drugie napomnienie w tym samym meczu: https://www.theifab.com/laws/latest/fouls-and-misconduct/
- **Które grafiki ma dana realizacja** (TV, stream związku, stream klubu, telefon). Źródłem jest istniejące badanie realiów w `engine/realizmMeczu/oprawaTV/profil.ts` i `oprawaRozgrywek/index.ts`. Ten moduł niczego tu nie dodaje.

## Testy
- Tester parytetu `scripts/parytet-trybow/tester.ts`, sekcje 200–203:
  - 200: komplet plansz;
  - 201: 4 kariery 1:1;
  - 202: dane z silnika;
  - 203: API.
- Arkusz zrzutów: `scripts/regresja/zrzuty_sesja7/`.
