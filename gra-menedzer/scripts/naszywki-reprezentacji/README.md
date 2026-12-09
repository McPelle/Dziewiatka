# Naszywki reprezentacji — wszystkie rozgrywki, każda kadra, edycje z gospodarzami

Moduł gry: `src/engine/naszywkiReprezentacji/` (właściciel: agent naszywek reprezentacji). Rozszerza mechanizm strojów meczowych
(`generatorNaszywek` → `naszywkiObraz` → `wzorStroju` / StrojSvg / Mecz3D) — bez zmian w `src/ui/three`.

## Pliki
| plik | rola |
|---|---|
| `katalog.ts` | 61 rozgrywek (FIFA, MKOl, UEFA, CONMEBOL, CAF, AFC, CONCACAF, OFC, odznaki mistrzów, kampanie): klucz, kategorie, konfederacje, typ, cykl gospodarzy, styl rysunku |
| `dobor.ts` | mecz → wpis katalogu (`wpisDlaRozgrywek`), hak generatora `uzupelnijNaszywkiReprezentacji` (klucz edycji, rok, gospodarze; towarzyski → bez odznaki, FIFA Series → odznaka FIFA Series; kampania FIFA w rozgrywkach FIFA) |
| `edycja.ts` | rok edycji (`rokEdycji`), gospodarze (`gospodarzeR` — z `engine/gospodarzeTurniejow`), obraz naszywki/logo (`obrazEdycji`, pamięć + hasz) |
| `rysunek.ts` | wektorowe SVG bez tła w stylu organizatora (MŚ: cyfry roku w barwach gospodarzy + puchar; EURO: pierścień segmentów; LN: trójkąty flag; European Qualifiers: serce; konfederacje: kształt organizacji, pasy barw gospodarzy, motyw kraju, puchar) |
| `motywy.ts`, `barwyFlag.ts` | motyw kraju gospodarza i barwy flag 217 federacji (z flag gry) |
| `oficjalne.ts` | rejestr prawdziwych logotypów (klucz, edycja, tryb → plik `assets/naszywki/`; adresy rejestruje UI) |
| `index.ts` | API: `obrazNaszywkiReprezentacji`, `logoEdycjiSwiata`, `logoRozgrywekPZPN`, `logoCyklu`, `rozgrywkiDla` |

UI: `src/ui/reprezentacje/NaszywkiMeczuR.tsx` (`LogoEdycji`, `StrojeMeczuR`, `logoMeczuR`, `logoSwiata`, `logoRozgrywkiR`) —
karta meczu kadr PZPN, karta meczu świata, lista i szczegóły edycji świata, zakładka Tabele, zakładka Gospodarze.

## Zasady
* (rozgrywka, edycja, gospodarze, kategoria) → zawsze ten sam rysunek; gospodarze z decyzji kariery (stan gry), bez stanu — ziarno stałe.
* Bieżące edycje odtworzone (MŚ 2026, el. MŚ 2026, baraż międzykontynentalny 2026, odznaka mistrza 2026); późniejsze — generowane.
* Rozgrywki spoza katalogu (nowe w danych) — odznaka zastępcza organizatora z nazwą (nigdy brak).
* Mecz towarzyski — BEZ odznaki rozgrywek (FIFA Series — własna odznaka); eliminacje ME U-21/U-19/U-17 — bez odznak i kampanii (UEFA wydaje je tylko na turniej finałowy). Regulaminy: `scripts/naszywki/ZRODLA_REPREZENTACJE.md` (#1162 C).
* Prawdziwe pliki logo (licencja pozwalająca na użycie) mają pierwszeństwo przed rysunkiem: rejestr `oficjalne.ts`, pliki `assets/naszywki/`, rejestracja w `src/ui/naszywkiReprezentacjiOficjalne.ts`.
* Eliminacje EURO i eliminacje MŚ (UEFA) — wspólne serce European Qualifiers; w grze z wstęgą celu (EURO / WORLD CUP + rok), by chipy się różniły.
* Obrońca LN w finałach — złota odznaka z wstęgą FINALS · HOLDER.

## Testy i grafika
```bash
npx tsx scripts/naszywki-reprezentacji/tester.ts --lata 4 --tlo   # macierz 217×10, edycje 2026–2066 (stabilność), gra N lat, tło
npx tsx scripts/naszywki-reprezentacji/arkusz.ts && node scripts/naszywki-reprezentacji/zrzuty_arkusza.mjs   # arkusze HTML/PNG
node scripts/naszywki-reprezentacji/zrzuty.mjs   # studio: stroje kadr w różnych rozgrywkach + arkusz (iPhone 390×844, DPR 2)
```
Barwy flag: `flagi_eksport.ts` + `barwy_flag.py` (cairosvg).

## Źródła wyglądu (tylko tu i w komentarzach — nie w UI)
Footy Headlines, UEFA (regulaminy strojów, identyfikacja LN / European Qualifiers / EURO 2024), FIFA (Football Unites the World, MŚ 26).

## Niezweryfikowane
Wygląd odznaki LN 2026/27, logo EURO 2028, logo MŚ 2030, bieżące odznaki konfederacji (CAF, AFC, CONCACAF, CONMEBOL, OFC) i
turniejów młodzieżowych — rysowane w stylu organizatora, nie odtworzone. 
