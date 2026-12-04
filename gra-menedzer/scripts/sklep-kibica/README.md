# Sklep kibica (fanshop)

Moduł: `src/engine/sklepKibica/` · UI: `src/ui/sklepKibica/SklepKibica.tsx` (Więcej → Sklep kibica), miniatury `Miniatura.tsx`.

## Co robi
- **Katalog** (`katalog.ts`, 65 szablonów + produkty generowane w grze): koszulki meczowe (domowa, wyjazdowa, rezerwowa, wersja zawodnicza, bramkarska, treningowa, retro, koszulka kibica z lokalnej drukarni), personalizacja nazwisko + numer, szaliki (klasyczny, letni, z przydomkiem, dziecięcy, robiony przez kibica), odzież, czapki, flagi z atestem trudnopalności, proporczyki, wlepki, dom i biuro, gadżety, rzeczy dla dzieci (mini komplet, body, pluszowa maskotka), kolekcje (program meczowy / gazetka z ksero, kalendarz, karty kolekcjonerskie, monografia, miniatura trofeum), vouchery (wycieczka po stadionie, karta podarunkowa, trening z akademią), wsparcie (cegiełki, loteria fantowa). Dostępność wg szczebla (Ekstraklasa ↔ klasa B), ceny i koszty skalowane szczeblem.
- **Ekonomia** (`rdzen.ts`, `zarzadca.ts`): baza kibiców (frekwencja × zasięg × zaufanie × internet), popyt dzień po dniu z kalendarza (start sezonu, szkoła, Mikołajki, święta, czarny piątek, Dzień Dziecka), wyniki (forma, awans/mistrzostwo/spadek, puchar, derby), efekt gwiazdy po transferze i wyprzedaż nadruków po odejściu, elastyczność cenowa, kanały (dzień meczu, sklep stacjonarny, internet, muzeum, punkty w mieście, biuro klubu), magazyn z dostawami i minimalnymi nakładami, stare roczniki na wyprzedaż, koszty stałe (personel, platforma, magazyn, karta kibica), umowa z producentem / hurtownią / drukarnią (generowane nazwy, minimum i kara umowna, premia za sukces), podatek dochodowy (stowarzyszenie zwolnione — cele statutowe; spółka 9% / 19%), podróbki z bazaru. Zarządca (tryb automatyczny) dobiera asortyment i zamawia towar.
- **Smaczki** (`smaczki.ts`): edycje limitowane (awans, mistrzostwo, puchar, jubileusz, derby bez obrażania rywala, 11 listopada), konkurs kibiców na szalik (zwycięzca z DNA), maskotka klubu, licytacja koszulki z podpisami (cel charytatywny bez nazw prawdziwych fundacji), krzesełka z rozbudowy trybuny, murawa w ramce, festyn z loterią fantową, sesja autografów, dzień otwarty, kibic pytający o race.
- **Zasady** (`zasady.ts`): zakaz pirotechniki, alkoholu, przedmiotów niebezpiecznych, treści politycznych/obraźliwych (kontrola napisów), wizerunek zawodników (niepełnoletni — zgoda rodziców, po odejściu bez nadruków), licencja na logo ligi, znak towarowy herbu, zbiórki publiczne.

## Haki
- `src/engine/dzien.ts` → `dzienSklepuKibica(s, data)` (po `postepBudow`).
- `src/engine/sezon.ts` → `meczSklepuKibica(s, widzowie, derby)` + `poDerbach` przy meczu u siebie; część „sklep” z `przychodObiektow` dla klubu gracza wyłączona (liczy ją stoisko sklepu).
- `src/engine/sklep.ts` → stary tygodniowy model wyłączony (`tydzienSklepu` zwraca null).
- `src/ui/zapis.ts` → krok migracji „sklep kibica” (stary szalik autorski i statystyki przenoszone).
- `src/ui/Finanse.tsx` → sekcja „Sklep kibica (sezon)”; `src/ui/Wiecej.tsx` → nowy ekran.

## Tester
```
npx tsx scripts/sklep-kibica/tester.ts [--szczeble 1,2,3,4,5,6,8] [--sezony 3] [--pokaz 1] [--klub 9] [--kariera 4]
```
Symulacja sezonów dzień po dniu na każdym szczeblu (mecze syntetyczne, transfer gwiazdy, awans), porównanie z pasmami realnych przychodów, kontrola zakazów, migracja, determinizm; `--kariera N` — jeden sezon na prawdziwym silniku gry (`dalejDzien`).
