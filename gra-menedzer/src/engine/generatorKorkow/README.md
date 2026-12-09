# generatorKorkow — korki i sprzęt osobisty zawodnika (#1156)

Unikalne buty dla KAŻDEGO zawodnika (PL, kluby UEFA, kadry) — deterministycznie z DNA/ID, szczebla, sezonu i daty.

- `marki.ts` — 12 WYMYŚLONYCH marek butów (+ marki rękawic), znaki tylko z prostych figur (SDF w `ui/three/korki3d.ts`),
  linie modeli (szybkość/kontrola/siła/komfort/klasyka/budżet/dziecięce), poziomy (elita…market) z cenami PL 2025/26,
  `ZAKAZANE_MOTYWY`, `PRAWDZIWE_MARKI` (tylko dla testera).
- `kolory.ts` — pakiety kolorystyczne (4/sezon), blackout, klasyczne, budżetowe; wzory cholewki; `komorkaKoloru` (odcisk).
- `buty.ts` — `butyZawodnika`: kontrakt butowy (sprzętowy/premia/gwiazda, spór → zamalowane na czarno, sklep lokalny, rabat),
  okres pary (pakiet u zawodowców, zakup co 1–3 sezony u amatorów), szczęśliwe buty, buty po bracie, personalizacja, zużycie, szafka.
- `podeszwa.ts` — `butyNaMecz`, `ocenaPodeszwy`: FG/SG/AG/TF/MG/IC do nawierzchni i pogody, druga para na przerwę, pożyczone.
- `index.ts` — rejestr drużyny (`rejestrujDruzyneSprzetu`, `rejestrujKlubSprzetu`): 0 powtórzeń wyglądu w drużynie;
  `sprzetZRejestru`, `butyKompletu` (kompletMeczowy → nogi.buty), `wzorButa3d`.
- `akcesoria.ts` — rękawice bramkarskie (marka, krój, lateks), opaski, kinezjotaping, getry nacinane, biżuteria (IFAB 4).
- `smaczki.ts` — kontrola obuwia przez sędziego, zgubiony but (IFAB 4), zmiana w przerwie, wiadomości (`dzienSprzetu`), `opisSprzetu`.
- `wplyw.ts` — `ryzykoUrazuSprzetu` (×1–1,22 przy złej podeszwie, tylko wybór poszkodowanego), pęcherze. Bez pay-to-win.

Miara unikalności: w drużynie odcisk wizualny (znak marki + komórka koloru cholewki + akcentu + wzór) — 0 powtórzeń;
globalnie — odsetek zawodników z unikalnym odciskiem pełnym (model, krój, kolory, wzór, podeszwa, kołnierz, materiał, personalizacja).
Zapis: wszystko pochodne z DNA/ID (bez migracji). Tester: `npx tsx scripts/korki/tester.ts [--probka|--szybko|--pelny]`.
