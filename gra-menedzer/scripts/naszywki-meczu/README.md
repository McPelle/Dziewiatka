# Naszywki w meczach kariery

Trzy testery łańcucha naszywek na rękawach. Łańcuch wygląda tak: `generatorNaszywek` (`naszywkaMeczu`) → `ui/naszywkiObraz` (`strojMeczu`, `naszywkiProjektu`) → Mecz3D, Stroje, Stroj360 i wybór strojów w MeczNaZywo.

## `tester.ts`: realne mecze w karierze

```
npx tsx scripts/naszywki-meczu/tester.ts [--kluby "Lech Poznań;Polonia Bytom"] [--dni 330] [--szczegoly]
```

Tester rozgrywa karierę dzień po dniu (`dalejDzien`). W dniu meczu gracza buduje mecz tak samo jak ekran MeczNaZywo:

- liga przez `paraMojegoMeczu`;
- STS PP i PP ZPN przez `meczPucharuGracza`;
- LM, LE i LK przez `meczUefaDnia`.

Potem używa `rozpocznijMeczNaZywo` i `m.puchar`, czyli tego samego obiektu, który dostaje Mecz3D.

Dla obu drużyn wypisuje naszywki na prawym i lewym rękawie, a następnie sprawdza:

- Ekstraklasa ma naszywkę ligi, a mistrz Polski złotą naszywkę;
- 1., 2. i 3. Liga mają naszywkę Betclic swojego szczebla;
- IV liga i niższe mają logo ligi albo ZPN;
- STS PP ma odznakę na obu rękawach;
- PP ZPN ma odznakę wojewódzką;
- UEFA ma odznakę swoich rozgrywek, a od fazy ligowej także odznakę kampanii, bez śliniaka sponsora ligi;
- obraz na prawym rękawie jest inny w każdym rodzaju rozgrywek.

## `ligi.ts`: każda liga 16 województw

```
npx tsx scripts/naszywki-meczu/ligi.ts [--lista]
```

Tester liczy ligi z prawdziwym logo ligi, z logo wojewódzkiego ZPN (gdy liga nie ma własnego) i ligi bez logo. Ligi bez logo są błędem. Wyjątek to fikcyjny „Losowy region”: nie ma województwa, więc dostaje plakietkę tekstową. Tester sprawdza też, czy pliki logo wszystkich 16 ZPN są w zasobach.

## `awans.ts`: zmiana ligi po sezonie

```
npx tsx scripts/naszywki-meczu/awans.ts [--sciezka "Pomorskie"]
```

Tester symuluje pełny sezon i wywołuje `nowySezon`. Porównuje naszywki klubów z poziomów 3–7:

- na początku sezonu;
- na końcu sezonu (w trakcie sezonu naszywka się nie zmienia);
- po przejściu do nowego sezonu.

Kluby po awansie lub spadku muszą mieć naszywkę nowej ligi. Inne musi być też id naszywki i klucz pamięci strojów 3D (`stroj3d.kluczStroju`), więc stary obraz nie zostaje w pamięci.

`atrapaRN.ts` to zaślepka react-native dla CLI (moduły UI importują RN tylko dla stylów).
