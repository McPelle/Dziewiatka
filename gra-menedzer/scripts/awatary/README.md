# Awatary — realistyczne, unikalne i starzejące się twarze wszystkich osób

Twarz każdej osoby (zawodnik, junior, trener, sztab, sędzia, prezes, dziennikarz, kibic, steward, policjant…) powstaje z jej DNA
(`src/engine/dna.ts`) w jednym miejscu: `src/ui/three/twarzParametry.ts` → portret 3D (`src/ui/three/twarz3d.ts`) i twarze modeli
w scenach 3D (`twarzModelu.ts`). Wiek zmienia wygląd przez generator starzenia (`src/engine/generatorStarzenia/`):
siwienie (skronie → całość, broda wcześniej, brwi najpóźniej), łysienie wg skali Norwooda, zmarszczki wg regionów, opadanie tkanek,
**tusza z wiekiem** (`StarzenieTwarzy.tusza`) i **styl w czasie** (`styl.ts`: fryzura i zarost zmieniają się etapami życia).

Zasoby: głowa i fryzury z MakeHuman/MPFB (CC0) przygotowane w Blenderze; wszystko inne proceduralnie (shader). Żadnych zdjęć ani twarzy
prawdziwych osób. Licencja widoczna wyłącznie na ekranie licencji (`src/ui/AutorzyZdjec.tsx`).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/awatary/tester.ts [liczba]          # styl w czasie, tusza, determinizm, ciągłość, rozkłady wg wieku, życiorysy wyglądu
node scripts/awatary/arkusz.mjs 30                   # arkusz 30 różnych osób (wiek, płeć, pochodzenie, role) + czas renderu
node scripts/awatary/arkusz.mjs wiek --osoby 1,4     # te same osoby w wieku 18/25/32/40/55/70
```
Wyniki PNG (deviceScaleFactor 2): `scratchpad/awatary/` (albo `$AWATARY_TMP`).

Zmiana wyglądu = podbij `WERSJA` w `twarzParametry.ts` (klucz portretu) i nazwę bazy `BAZA_PORTRETOW` w `twarz3d.ts`
(stara baza jest usuwana, portrety renderują się od nowa).
