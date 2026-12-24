# Kolejka sesji 5 (postać 4K) — PRZEKAZANA

Stan na 24.12.2026, gałąź `claude/sesja5-postac`. Decyzja gracza: grafikę i dźwięk, w tym postacie, twarze i stroje,
przejmuje inny program. Sesja 5 nie robi już grafiki postaci; w kodzie nic nie zostało usunięte.

## Zrobione (przyjęte do 2.1.20)

| zadanie | commit | pliki | testy |
|---|---|---|---|
| usta: cień pod wargą, refleks | 7219393d6 | twarzModelu.ts, renderer/portyPostaci.ts | parytet 169 ✓ |
| pot, brud, błoto, mokry strój (też WebGPU), mokra skóra | 39bd23805 | zasoby/tkaniny.ts, portyPostaci.ts, skoraJednolita.ts, twarzModelu.ts | parytet pełny ✓ (po poprawce 16) |
| port getrów w WebGPU | add427ec2 | portyPostaci.ts | parytet 169 ✓ |
| skanowanie boiska (głowa, oczy) | 6ed764e36 | pilkarzModel.ts, twarzMeczu/twarzZywa.ts | parytet 169 ✓ |
| mapa promieni czaszki ze skóry, krótkie włosy z kart | cf4f0a51f | wlosy/wlosyModelu.ts, wlosy/karty.ts | parytet 169 ✓ |
| skrypty: `DZ_SCRATCH` | ba20ec81f | 87 skryptów | składnia ✓, tsc ✓ |
| zrzut bramkarza hala/plaża (bez kodu) | e3c513db7 | zrzuty_sesja5 | — |
| linia włosów bez „piły”, strzępków | b82a20f3b | wlosy/karty.ts, twarzModelu.ts, portyPostaci.ts | parytet 169 ✓, jakosc4k 46/46 ✓ |
| zęby i język (G5.16) | 03b1f2b88 | postac4k/generuj.py, lod.mjs, modelPilkarza.ts, twarzModelu.ts | parytet 169 ✓, jakosc4k 46/46 ✓ |
| pory i ziarno skóry (pkt 44) | 59e5f2e4e | twarzModelu.ts, portyPostaci.ts | parytet 169 ✓, jakosc4k 46/46 ✓ |

## Do przejęcia (nierozpoczęte)

1. **Ładowanie modelu (pkt 40).** Pomiar: wczytanie ok. 0,7 s (atob 25 ms, parse 165 ms, przebudujButy 105 ms,
   przygotujKoszulke 409 ms, synchronicznie). Warianty:
   - (a) zapiec przygotujKoszulke/przebudujButy w generatorze;
   - (b) kroki z przerwą na klatkę;
   - (c) osobny lekki GLB z LOD1/2.
2. **Strój bramkarza w hali i na plaży (3D).** Rękawice i lajkry na plaży, spodnie w futsalu: decyzja przy profilach
   dyscyplin (sesja 3).
3. **Drobne:**
   - jaśniejsze, oświetlone końce kart przy czole (zaczes, z bliska);
   - zęby jako jednolity pas (bez podziału na zęby).

## Archiwum

- `docs/wip/g516-zeby.patch` — pierwotna łatka WIP zębów. Jest już nałożona w 03b1f2b88; plik zostaje tylko jako zapis.
