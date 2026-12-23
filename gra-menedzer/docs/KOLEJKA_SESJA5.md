# Kolejka sesji 5 (postać 4K) — WSTRZYMANA

Stan na 23.12.2026, gałąź `claude/sesja5-postac`. Grafika 3D jest wstrzymana decyzją gracza: robi ją teraz inny program
na osobnej, prywatnej wersji. Poniższe punkty czekają, nic z nich nie jest w toku.

## Wstrzymane

1. **Grzywka: prześwit skóry** (osoba 1 w `scripts/twarze-mecz`). Po zmianie mapy promieni czaszki (cf4f0a51f) karty przy
   czole są rzadsze i widać między nimi skórę. Do sprawdzenia: gęstość kart przy linii włosów dla stylów z kart
   (`wlosy/karty.ts`, `minMaska` i `brzeg`).
2. **Postrzępiona linia włosów** (osoba 2: afro z opaską, `scripts/twarze-mecz`). Brzeg kart nad czołem i skroniami jest
   nierówny. Docelowo powinien miękko przechodzić w farbę, jak przy fade.
3. **Strój bramkarza w hali i na plaży (3D).** Jest tylko zrzut stanu obecnego (e3c513db7,
   `scripts/regresja/zrzuty_sesja5/e2_bramkarz_hala_plaza.jpg`), bez zmian kodu. Do decyzji razem z profilami dyscyplin
   (sesja 3):
   - rękawice i lajkry „kolano” bramkarza na plaży;
   - spodnie bramkarza w futsalu (dziś z temperatury i losu, jak na trawie).
4. Dalsze punkty z planu: 40 (ładowanie strumieniowe), 44 (pory, zarost, blizny, starzenie), G5.16 (zęby; WIP lokalnie
   na `wip/g516-zeby`, niewypchnięty).

## Zrobione w tej serii (przyjęte do 2.1.20)

- 7219393d6 usta (cień pod wargą, refleks)
- 39bd23805 pot, brud, błoto i mokry strój także w WebGPU; mokra skóra w deszczu
- add427ec2 port getrów w WebGPU (`vec4(materialColor)`)
- 6ed764e36 skanowanie boiska (spojrzenie przez ramię)
- cf4f0a51f mapa promieni czaszki ze skóry głowy (bez kasku), krótkie włosy z kart
- ba20ec81f skrypty: `DZ_SCRATCH` zamiast twardej ścieżki `/tmp/claude-0`
