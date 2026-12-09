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

## Przyszłe edycje — tożsamość edycji (#1162 E)
Edycje po ostatniej ogłoszonej dostają komplet identyfikacji w stylu organizatora (`src/engine/naszywkiReprezentacji/tozsamosc.ts`,
`maskotka.ts`, API `pelnaEdycjaCyklu` / `pelnaEdycjaSwiata`):
- gospodarze z `engine/gospodarzeTurniejow` (rotacja konfederacji FIFA, wymogi stadionowe, współgospodarze, wykluczenia; nowy cykl
  Pucharu Arabskiego FIFA: Katar 2025/2029/2033, potem członkowie UAFA);
- logo i naszywka: rodzina marki turnieju (MŚ — puchar przed cyframi roku, EURO — pierścień segmentów, konfederacje — kształt
  organizatora) + motyw gospodarza: paleta flag, wariant układu (0–3), wzór wypełnienia (pasy, pionowe, fale, mozaika), symbol kraju;
- naszywka na rękaw tylko w turnieju finałowym (eliminacje — wspólna odznaka eliminacji, niezależna od gospodarzy);
- maskotka (gatunek kojarzony z krajem, imię z sylab „w języku” gospodarza, para dla dwóch gospodarzy), hasło (EN + PL), obrońca
  tytułu z archiwum świata reprezentacji; w UI oznaczone dyskretnie „projekt gry” (zakładka Gospodarze, ekran turnieju świata);
- deterministyczne: (rozgrywki, rok, gospodarze) → ten sam SVG; gospodarze zależą od ziarna kariery. Prawdziwe logo/maskotki/hasła
  nie są kopiowane (lista `ZAKAZANE`, `HASLA_PRAWDZIWE`).

Tester: `npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts [--ziaren 20] [--do 2210] [--probka] [--arkusz <katalog>]`
(`--do` — horyzont lat; imiona maskotek, hasła, logo i naszywki muszą być unikalne w cyklu przez cały horyzont: imiona — para
sylab niepowtarzalna w oknie n·(n−1) lat + sylaba „epoki” dla kolejnych okien, hasła — szablon + drugi człon (16 dopisków),
naszywka EURO wygenerowanej edycji — z rokiem pod pierścieniem).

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
