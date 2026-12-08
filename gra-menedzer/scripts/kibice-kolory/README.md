# Ubiór kibiców na trybunach 3D

Publika w scenach stadionu (mecz 3D, tło menu, podgląd stadionu) ubiera się z DNA miejsca i pory roku:

- **koszulka** (kolor instancji): koszulka meczowa klubu w barwie 1 albo 2, biała, czarna, szara, granatowa albo zwykły t-shirt;
- **kurtka** (atrybut `aKurtka`): czarna, granatowa, grafitowa, oliwkowa, bordowa, beżowa, klubowa bluza albo kurtka, kolorowy puchowy bezrękawnik;
- shader wybiera warstwę wg `U_UBIOR.uZima` (0 = upał, 1 = mróz). Ten sam kibic zawsze tak samo: próg wynika z DNA;
- **szalik na szyi** w barwach klubu. Zimą nosi go więcej osób, w młynie prawie każdy. W sektorze gości szalik jest w barwach gości;
- **czapki zimowe** (`U_UBIOR.uCzapki` z mechanizmu pogody) w barwach klubu, ciemne albo jasne, z pasem i pomponem;
- **sektor gości**: koszulki, kurtki, szaliki, machane szaliki i flagi na drzewcach w barwach gości.

Ten sam człowiek ma ten sam strój w obu poziomach szczegółu: jako sylwetka z atlasu i jako kibic 3D z bliska. Jest też dalekim „dywanem” w kadrze TV.

Kod:
- `src/ui/three/zasoby/ubiorKibicow.ts`: `ubiorKibica`, `uniformyBarw`, `U_UBIOR`, `zimaZDaty`, `zimaZTemperatury`, `czapkiZDaty`, GLSL;
- `stadion3d.ts`: sylwetki z atlasu (`materialKibica`), dane instancji, sektor gości;
- `zasoby/kibic3d.ts`: kibic 3D. Części: 1 ramię, 1.1 przedramię, 1.25 tułów. Atrybut `aLok` służy do szalika;
- `pogodaSwiatlo/sezon3d.ts`: temperatura dnia meczu ustawia kurtki i czapki;
- `detaleStadionu.ts`: ludzie tła przy grillu, wejściu i barierce.

**Przyczyna dawnej „beżowej publiki”:** w three r170 we fragmencie shadera kolor instancji to `USE_COLOR`. `USE_INSTANCING_COLOR` jest zdefiniowane tylko w shaderze wierzchołków. Każde `#ifdef USE_INSTANCING_COLOR` we fragmencie wyłączało cały ubiór. Zostawał biały atlas z Blendera, który w ciepłym świetle zimowym wyglądał na beżowy. Tester tego pilnuje.

## Uruchomienie

```
npx tsx scripts/kibice-kolory/tester.ts [--sezony 3] [--kibicow 2500]
```

Tester przelicza Ekstraklasę, III ligę i klasę B przez kilka sezonów, we wszystkich kolejkach terminarza. Sprawdza:
- kurtki zimą i koszulki latem;
- czapki tylko zimą;
- udział barw klubu: 35–85%;
- sektor gości w barwach gości;
- liczbę różnych barw wierzchu;
- strażnika shaderów i niezmieniony budżet `BUDZET_3D = 700`.

Zrzuty przed i po (harness studia grafiki, scena meczu z widzami):

```
node scripts/studio-grafiki/generatory/trojkatyStadionu.mjs <wy> --mecz --kluby "Korona Kielce:1:15550" \
  --ujecia trybuna,blisko,tv,goscie,mlyn --hash "pora=2026-12-05&godz=14:00&goscie=#1a4b9c_#ffffff"
```
