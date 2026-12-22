# Szatnia i trener — wspólny moduł (łatka 2.0.1)

Jeden moduł dla **kariery menedżera i kariery zawodnika** (zasada jednego silnika). Funkcje działają na dowolnym zawodniku
klubu prowadzonego w grze (`s.mojKlub`); tryby różnią się tylko tym, kto decyduje: gracz-menedżer albo trener AI klubu
(w karierze zawodnika — asystent AUTO `generatorTaktyki`, ten sam co u menedżera).

Import: `import { … } from "src/engine/szatnia"`. Stan: `StanGry.szatnia` (leniwy, `stanSzatni`), `Zawodnik.cieszynka`,
`Zawodnik.nastroj` (impuls pewności/presji). Losowość wyłącznie z ziarna stanu (`los(...)` → `generatorRozmow/los.losZ`).

| plik | co robi | wspólne moduły pod spodem |
|---|---|---|
| `decyzja.ts` | `decyzjaSkladu` — XI / ławka / poza kadrą / niedostępny, powody, rotacja, minuty i rola w rotacji, obietnica minut | `asystentPrzepisow.dlaczegoNieGra`, `mecz.ocenaNaMecz`, `statystykiLigowe` |
| `nastroj.ts` | `nastrojZawodnika` — morale, pewność siebie, presja (0–100) z czynnikami; `dodajImpuls` | forma, oceny, minuty, `z.relacja`, `kapitanowie`, `s.wykonawcy`, ukryta odporność `presja` |
| `prosby.ts` | rozmowa z trenerem: `ocenProsbe` (rada / decyzja AI), `zastosujDecyzjeProsby` (skutki), `rozpatrzProsbe` (trener AI), `prosbaZawodnika` (prośba do menedżera) | `rozmowy.ts` (obietnica minut → `rozliczObietnice`), `trening.ustawNaukePozycji`, `kapitanowie`, `sezon.wykonawca` |
| `relacje.ts` | relacje w drużynie (baza z DNA/języka/wieku/rywalizacji + przesunięcia), `gestWobecKolegi` | `dna.haszDna`, `kapitanowie.stazWKlubie` |
| `kapitan.ts` | `wyboryKapitana` (głosowanie), `kapitanNaSezon` (trener AI / AUTO na starcie sezonu), `statusKapitanski` | `kapitanowie` (hierarchia, opaska w meczu) |
| `sfg.ts` | `rolaSfgZawodnika`, ranking wykonawców | `generatorTaktyki/sfg` (oceny), `sezon.wykonawca` |
| `kartki.ts` | `kartkiZawodnika` — żółte, pauzy, plan pauzy, puchary | `statystykiLigowe/kartki.zestawienieKartek`, `generatorDyscypliny/przepisy` (RD PZPN 2026) |
| `cieszynki.ts` | katalog, firmowa z DNA, odblokowania, `wybierzCieszynke`, `cieszynkaMeczu` (Mecz3D) | `dna.profilWygladu`, `ui/three/realizm3d/cieszynki` |
| `gps.ts` | `daneGps` — kamizelka GPS (dystans, sprinty, szybki bieg, prędkość), obciążenia, wellness | `generatorTreningu` (monitoring, `obc`, `acwr`) |
| `ustalenia.ts` | haki w `sezon.ts`: `przedKolejkaSzatni` (SFG z rozmów, obiecane minuty), `poKolejceSzatni` (relacje), `nowySezonSzatni` (głosowanie) | — |
| `widok.ts` | `widokSzatni` — jeden selektor dla ekranów obu trybów | — |

Ekrany: `ui/szatnia/PanelSzatni.tsx` (profil zawodnika u menedżera i zakładka „Szatnia” zawodnika),
`ui/szatnia/ProsbaDoMenedzera.tsx`, `ui/zawodnik/SzatniaZawodnika.tsx`, przycisk „Głosowanie w szatni” w `ui/KapitanowieWybor.tsx`.

Tester: `npx tsx scripts/latka201/tester.ts [--sezony 2] [--szybko]` — 2 sezony kariery zawodnika (seniorzy i akademia),
sezon menedżera z asystentem AUTO, kamizelka GPS w Ekstraklasie, determinizm (dwa procesy), parytet trybów.

## Balans (2.0.1, druga runda)

- Prośby: szansa zgody = zasadność prośby (forma, różnica oceny wobec najsłabszego w XI, mało minut mimo poziomu, wypadnięcie
  podstawowego zawodnika, wiek) + zaufanie do trenera (ograniczone) + ton (stanowczość pomaga tylko z argumentami, ultimatum bez
  nich szkodzi) + osobowość trenera (`osobowoscTrenera` z `engine/charakter.ts`). W testerze, przy prośbach co 4–6 tygodni na temat:
  ok. 45% zgód i obietnic w modelu, uzasadnione ~85%, nieuzasadnione <10%.
- Morale: `dryfMorale` (codziennie, klub gracza) i `dryfKlubu(..., "tydzien")` (kluby AI w `rownowaga/morale.ts`) — ten sam powrót
  ku poziomowi z `poziomMorale` (rola wg udziału w meczach, zaufanie, seria, zdrowie). Mediana kadry gracza ≈ klubów AI (~75).

## P110 (2.1.18) — relacja z trenerem zmienia rolę i minuty (`relacjaTrenera.ts`)

KROK 0 — źródła: brak przepisu (skład ustala trener); to MODEL GRY. Liczby: `MARGINES_OCENY` 3% oceny na mecz
(`mecz.ts: ocenaNaMecz`) — „wyrównana rywalizacja”; `PROG_ZAUFANIA` 20 pkt zaufania (`z.relacja`, 0–100).

* `korektaZaufania(s)` — po obiecanych minutach w `przedKolejkaSzatni` (tylko automat składu: trener AI w karierze zawodnika,
  asystent AUTO u menedżera; ręczny skład menedżera bez zmian). Najwyżej jedna zamiana na grupę pozycji; zawodnik z obietnicą
  zostaje. Wywołanie w `przygotujKolejke` → ten sam skład dla meczu symulowanego i granego.
* `rywalizacjaOPozycje(s, zid)` — hierarchia grupy pozycji, różnica oceny na mecz (%), zaufanie, „co trzeba, by wyprzedzić”.
  UI: `ui/szatnia/PanelSzatni` (Szatnia kariery zawodnika i profil zawodnika u menedżera).
* Bez zmian (już były): prośby i rozmowy (`prosby.ts`, ultimatum −10 zaufania), obietnica minut (`ustalenia.ts`), rozliczenie
  obietnicy (`rozmowy.ts`: dotrzymana +6, złamana −15). Parytet 97.

## P66 (2.1.20) — kryzys mentalny i psycholog (`kryzys.ts`)

KROK 0 — źródła: brak przepisu; MODEL GRY bez nowych liczb — progi i wielkości wzięte z istniejących zdarzeń: wyzwalacz
nota < 5 („nieudany występ”, `opisNoty`; od tej noty mecz trafia do mediów i kibiców — `rozglos/media: poMeczuMedia`),
impuls pewności −6 / presji +5 na 21 dni (odmowa po ultimatum — `prosby.ts`), forma −0,5 (przeciążenie 1:1 —
`karieraZawodnika/trening.ts`), pomoc psychologa +6 pewności (zgoda trenera), koniec po nocie ≥ 7 („dobry mecz”) albo 21 dniach.
Hak: `ustalenia.ts: poKolejceSzatni` (po meczu ligowym klubu gracza — obie kariery, mecz symulowany i na żywo). Psycholog:
rola w sztabie albo współpraca w planie treningu. UI: `ui/szatnia/BlokKryzysu.tsx`. Parytet 128.
