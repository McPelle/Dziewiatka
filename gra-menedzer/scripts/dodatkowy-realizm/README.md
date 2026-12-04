# Dodatkowy realizm (Mecz3D) — tester

Sprawdza moduły, które dodał etap „Dodatkowy realizm” do sceny meczu 3D:

- **spiker zawodów** (`src/engine/spiker`): powitanie, zmiany, doliczony czas, frekwencja, komunikat o pirotechnice, przerwa,
  koniec meczu, wykonawcy w serii karnych. Kwestie są deterministyczne i bez wulgaryzmów, polityki, prawdziwych mediów i źródeł.
- **styl gry** (`src/ui/three/realizm3d/stylGry.ts`): typ zawodnika z umiejętności (drybler, rozgrywający, siłowy,
  szybkościowiec, egzekutor, destruktor, uniwersalny). Sprawdza rozkład, zakresy parametrów ruchu i determinizm.
- **charakter bramkarza**: wychodzący, z linii albo zrównoważony, oraz wyjście w metrach.
- **wymiary boiska** z oprawy szczebla, przycięte do Przepisu 1 IFAB tak jak w `ustawWymiaryBoiska`.

Uruchomienie (z katalogu `gra-menedzer`):

```
npx tsx scripts/dodatkowy-realizm/tester.ts            # wszystko
npx tsx scripts/dodatkowy-realizm/tester.ts spiker     # albo: styl | bramkarze | boisko
```

Kod wyjścia ≠ 0, gdy któryś warunek (✘) nie przejdzie.

## Zasłony sponsorów w meczach UEFA

`npx tsx scripts/dodatkowy-realizm/tester.ts zaslony` — wyjazd w Lidze Mistrzów do kraju z zakazem branży (Hiszpania,
bukmacher). Sprawdza: mecz rozpoznany jako UEFA, sponsor na liście `zaslonyUefa`, logo znika z koszulki gościa
(`ui/three/realizm3d/zaslonySponsorow.ts`, używane w Mecz3D), producent zostaje, u siebie, w lidze i dla innej branży
zasłony nie ma.
