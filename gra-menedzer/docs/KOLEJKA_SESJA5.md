# Kolejka sesji 5 (postać 4K) — WZNOWIONA 24.12

Stan na 24.12.2026, gałąź `claude/sesja5-postac`. Decyzja gracza (24.12): przekazanie grafiki innemu programowi
cofnięte — grafika postaci (twarze, włosy, stroje) wraca do sesji 5. W kodzie nic nie było usuwane.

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
| włosy 4K: bez ciemnych kropek na skroni i pod opaską | bb35a07f0 | wlosy/karty.ts | parytet 169 ✓ |
| strój bramkarza hala/plaża (ochraniacze kolan, czapka) — zrobione przez S3 | 6e2862f2e | (sesja 3) | scalenie u koordynatora sesji 5 |

## Do zrobienia (sesja 5)

1. **Ładowanie modelu (pkt 40).** Pomiar: wczytanie ok. 0,7 s (atob 25 ms, parse 165 ms, przebudujButy 105 ms,
   przygotujKoszulke 409 ms, synchronicznie). Warianty:
   - (a) zapiec przygotujKoszulke/przebudujButy w generatorze;
   - (b) kroki z przerwą na klatkę;
   - (c) osobny lekki GLB z LOD1/2.
2. ~~**Strój bramkarza w hali i na plaży (3D).**~~ Zrobione przez S3 (6e2862f2e: ochraniacze kolan i czapka);
   scalenie do tej gałęzi u koordynatora sesji 5.
3. **Drobne:**
   - jaśniejsze, oświetlone końce kart przy czole (zaczes, z bliska);
   - zęby jako jednolity pas (bez podziału na zęby);
   - (zgłoszenie koordynatora 24.12) resztki ciemnych kropek przy brzegu masy włosów (undercut, boki) — po bb35a07f0;
   - (zgłoszenie koordynatora 24.12) czubek ucha 4K pokryty farbą włosów.

## Archiwum

- `docs/wip/g516-zeby.patch` — pierwotna łatka WIP zębów. Jest już nałożona w 03b1f2b88; plik zostaje tylko jako zapis.
