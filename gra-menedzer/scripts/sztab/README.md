# Sztab i personel klubu — tester i zrzuty

```bash
cd gra-menedzer
npx tsx scripts/sztab/tester.ts probka                  # karta personelu: Ekstraklasa, III liga, klasa B (ok. 20 s)
npx tsx scripts/sztab/tester.ts sezony --sezony 2       # symulacja sezonów dla trzech szczebli (ok. 4 min)
npx tsx scripts/sztab/tester.ts wszystko --ziarno 7
npx tsx scripts/sztab/determinizm.ts                   # 2 przebiegi tej samej kariery (osobne procesy) × Ekstraklasa / III liga / klasa B, 60 dni
```

`determinizm.ts` sprawdza trzy rzeczy:

- identyczny hasz stanu w obu przebiegach;
- `zapewnijDna` po dniu niczego nie zmienia;
- każda osoba personelu ma jedno DNA we wszystkich strukturach: `s.personel`, `Klub.sztab`, życie klubu i murawa.

Opcje: `--dni N`, `--poziomy 1,4,8`, `--ziarno N`.

## Co sprawdza tester

- lustro `Klub.sztab` ↔ `s.personel`;
- brak zdublowanych id i kolizji DNA;
- brak NaN w płacach;
- zapis i wczytanie (`zapisZTekstu`);
- odprawy przy zwolnieniu i urodziny;
- deterministyczny sztab klubów AI;
- negocjacje przy ofercie 100%;
- `BLEDY_SZTABU`, czyli wyjątki z haka dziennego.

Wynik `✓ bez błędów` albo lista błędów i kod wyjścia 1. Tester podaje też statystykę zdarzeń na sezon (odprawy, urodziny, kuszenie, spory, egzaminy, gąbka, typer) i maksymalną liczbę wpisów sztabu w tygodniu.

## Zrzuty ekranu

Build idzie przez kolejkę `build.lock`. Zrzuty powstają w profilu iPhone (390×844, DPR 2) i Android (Pixel 7).

```bash
S=/tmp/…/scratchpad/sztab
npx tsx scripts/sztab/przygotujZapis.ts --poziom 1 --kolejka 8 --wyjscie $S/zapis_ekstraklasa.json
npx tsx scripts/sztab/przygotujZapis.ts --poziom 4 --kolejka 9 --wyjscie $S/zapis_3liga.json
npx tsx scripts/sztab/przygotujZapis.ts --poziom 8 --kolejka 6 --wyjscie $S/zapis_klasab.json
bash scripts/sztab/zrzuty.sh $S $S/zapis_ekstraklasa.json $S/zapis_3liga.json $S/zapis_klasab.json
STRONA=<gotowy folder strony> bash scripts/sztab/zrzuty.sh …   # bez buildu
```
