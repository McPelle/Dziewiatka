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
