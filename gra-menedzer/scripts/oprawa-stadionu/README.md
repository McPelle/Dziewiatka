# Oprawa stadionu wg rozgrywek (`scripts/oprawa-stadionu/`)

Na stadionie w meczu 3D i w widoku stadionu stoi to, co w realu: od banerów na barierce w klasie B, przez tablicę
centralną „Betclic 3. Liga” wśród reklam klubowych, pełny pakiet 1. Ligi (łuk, koło środkowe, kubiki, dywany, jamniki),
po czysty stadion UEFA i turnieje reprezentacji. Oprawa zmienia się sama po awansie i spadku (liga klubu w sezonie) i zależy
od rodzaju meczu (liga, STS PP wg rundy, Superpuchar, puchary ZPN, LM/LE/LK wg fazy, reprezentacja, sparing).

## Moduły
| moduł | rola |
|---|---|
| `src/engine/oprawaStadionu/` | **generator planu** `planOprawyStadionu(s, klub, mecz?, { lokalne })` — czysta logika: szczebel oprawy, sekwencja plansz na bandach (klub + lokalne + plansze rozgrywek „§…”), tablica centralna, jamniki, kubiki, dywany, banery, koło, łuk, postument (piłka/trofeum), flagi, ścianka, tunel, osłony trybun, opis do UI |
| `src/engine/reklamyStadionu/` | umowy klubu na nośnikach; UEFA czysty stadion od rundy play-off |
| `src/ui/three/oprawaStadionu/` | 3D: jeden atlas canvas + jedna scalona siatka (statyczne) + ceremonia (`oprawaPrzedmeczowa`), falowanie koła i flag w shaderze z pozycji (bez nowych atrybutów), osoby przy kole jako instancja z LOD; `plansze.ts` — malarz plansz (emblemat ligi, Betclic/STS, UEFA, RESPECT, flaga) |
| `src/ui/three/sponsorzyStadionu3d.ts` | `sponsorzyBand` → sekwencja z planu, `planOprawy`, podpięcie `dodajOpraweStadionu`; eksport `ustawFazeOprawy`, `ledyDoliczonegoDlaRozgrywek` |
| `src/ui/three/zasoby/reklamy.ts` | hak `zarejestrujTablice` — plansze „§…” na bandach LED/statycznych (wspólna tekstura na planszę) |

Haki w `Mecz3D.tsx`: `ustawFazeOprawy(stad.grupa, "przed")` przy wyjściu z tunelu, `"mecz"` po ustawieniu (powitanie),
w doliczonym czasie 1. i 2. połowy LED pokazują rozgrywki (`planszaBand`) tam, gdzie należy on do ligi/organizatora.

## Uruchomienie
```bash
npx tsx scripts/oprawa-stadionu/tester.ts [--sezony 2] [--pokaz]      # tester: kompletność, awans/spadek, UEFA bez reklam klubowych
node scripts/oprawa-stadionu/zrzuty.mjs <wyjście> [--tylko id,..] [--ujecia tv,tunel,wywiad,kolo,bramka] [--lekka]
node scripts/oprawa-stadionu/zrzuty.mjs <wyjście> --scenariusz '{"id":"x","tytul":"…","poziom":3,"poj":5000,"opis":{"rodzaj":"pucharPolski","nazwa":"STS Puchar Polski — 1/8 finału"}}'
node scripts/oprawa-stadionu/zrzuty.mjs <po> --porownaj <przed>       # arkusz przed | po
```
Generator arkusza: dowolne rozgrywki (opis meczu jak w generatorze naszywek), profil iPhone 390×844 DPR 2, zrzuty
`<id>_<ujęcie>.png`, `arkusz.png`, `wyniki.json` (trójkąty i wywołania rysowania na ujęcie, plan oprawy).
Scenariusze: `scenariusze.mjs` (klasa B … Ekstraklasa, PP wczesna runda i finał, LM eliminacje i faza ligowa, LK,
reprezentacja, EURO, sparing, Superpuchar, finał PP ZPN).
