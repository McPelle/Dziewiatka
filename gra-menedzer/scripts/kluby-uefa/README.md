# kluby-uefa — kluby LM / LE / LK w grze (zadanie #70)

Uzupełnia dane klubów europejskich (pipeline `scripts/kluby-europejskie`) o kluby z bazy rankingu UEFA spoza
LM/LE/LK 2026/27 (mogą zakwalifikować się od 2027/28), domyka luki uczestników 2026/27 i łączy kluby z rynkiem transferowym.
Źródła: en.wikipedia (API, uczciwy UA, pamięć podręczna, odstępy — `kluby-europejskie/wiki.py`; 429 = czekamy, nie obchodzimy),
query.wikidata.org (SPARQL), comp.uefa.com i match.uefa.com (publiczne API uefa.com). Żadnych przeglądarek / proxy.

## Kolejność

```
S=<scratchpad>; KE=$S/ke (dane uczestników 2026/27), DX=$S/kluby_uefa/dx, KB=$S/kluby_uefa/kb, KC=$S/kluby_uefa/kc
KE_DANE=$KE KU_DANE=$DX python3 -I dodatkowe.py                     # lista klubów spoza 2026/27 (UEFA id, QID, artykuł)
KE_DANE=$DX python3 -I ../kluby-europejskie/pobierz_kluby.py         # artykuły, potem uefa_poprzedni.py, parsuj, wikidane,
                                                                     # sezony…kity_klas (jak w kluby-europejskie/README)
KE_DANE=$KB python3 -I uefa_poprzedni.py --wyjscie uefa_poprzednie.json   # zgłoszenia UEFA 2025/26 i 2024/25 (daty ur.)
KE_DANE=$KC python3 -I uefa_poprzedni.py --sezony 2024,2023 --wyjscie uefa_starsze.json  # tylko do dat ur.
KE_DANE=$KB KX_DANE=$DX KC_DANE=$KC python3 -I scal.py                # scalenie (uczestnicy mają pierwszeństwo)
KE_DANE=$KC GRA=<kopia gry> python3 -I ../kluby-europejskie/buduj.py  # przebudowa w KOPII (nie w repo!); potem osm.py
KC_DANE=$KC python3 -I daty_ur.py                                    # brakujące daty ur. (Wikidane P569 / UEFA / P54)
GT=<kopia gry> KC_DANE=$KC python3 -I wlacz.py [--sucho]             # włączenie do repo: nowe kluby + tylko PUSTE pola
KE_DANE=$KC python3 -I miasta.py                                     # „Stadion, Miasto, Kraj” → nazwa; brak miasta → Wikidane
KC_DANE=$KC python3 -I stadiony_uefa.py && KC_DANE=$KC python3 -I stadiony_wlacz.py   # obiekt meczów pucharowych wg UEFA
npx tsx scripts/kluby-uefa/rynek.ts                                  # src/data/kluby-europejskie/rynek.ts (kluby rynku)
npx tsx scripts/kluby-uefa/tester.ts [--audyt] [--sezony 2 --poziomy E,III,B]
```

Plików gry nie generujemy od nowa: `buduj.py` na obecnej pamięci podręcznej nie odtwarza 1:1 plików z repo (ręczne
korekty herbów, `dopelnij.py`, dane OSM z #70) — dlatego `wlacz.py` tylko dopisuje.

## Gra

- `src/engine/klubyUefa/rynek.ts` — kierunki wyjazdów (`kierunekUefa`), realni zawodnicy przychodzący z klubów UEFA
  (`kandydatUefa`, `nadajTozsamoscUefa` — tożsamość, kariera, DNA), lista odeszłych (`s.klubyUefa.odeszli`) — wykluczani
  z kadr gości w pucharach.
- `src/engine/klubyUefa/propozycje.ts` — propozycje kontraktów od realnych zawodników klubów zagranicznych (Ekstraklasa,
  I liga), karta „Propozycje z zagranicy” w Transferach (`src/ui/klubyUefa/PropozycjeZagr.tsx`).
- `generatorPucharowEuropejskich/gra.ts` — `stadionZastepczy` (obiekt meczów pucharowych wg UEFA) w karcie meczu.
- Od III ligi w dół brak realnych przyjazdów i propozycji (zasada: realne osoby tylko do II ligi).
