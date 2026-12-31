# LZ6 — materiały postaci bez wersji WebGPU (zadanie na 2.4.0)

Sceny z postaciami rysują się dziś w WebGL: wystarczy jeden materiał z własnym shaderem GLSL bez portu (`renderer/portyPostaci.ts`), żeby cała scena wróciła do WebGL.
Przy czterech zawodnikach wychodziło 57 wystąpień; to te same **18 rodzajów** materiału powtórzone u kolejnych osób.

Lista na żywo: `npx tsx scripts/ubior/listaWebGPU.ts` (7 postaci: zawodnik, zima, długi rękaw i warstwa spodnia, bramkarz, plaża, trener, sztab w kurtce).
Port jest gotowy, gdy rodzaj znika z tej listy, a zdjęcie WebGPU nie różni się od WebGL.

| Kolejność | Część · materiał | Gdzie powstaje shader | Kto | Występuje u |
|---|---|---|---|---|
| 1 | Skora | `skoraJednolita.ts` | Grafika | wszyscy |
| 2 | SkoraLod | `skoraJednolita.ts`, `pilkarzModel.ts` (`tkaninaNaSkorzeLod` — tę część daje Stroje) | Grafika + Stroje | wszyscy |
| 3 | Wlosy | `pilkarzModel.ts` / `wlosy/` | Grafika | wszyscy |
| 4 | WlosyKarty | `wlosy/material4k.ts`, `wlosy/wlosyModelu.ts` | Grafika | prawie wszyscy |
| 5 | Buty | `korki4k.ts`, `postac4k/buty4k.ts` | Grafika | wszyscy |
| 6 | KolnierzButa | `korki4k.ts` | Grafika | wszyscy |
| 7 | Sznurowki | `korki4k.ts` | Grafika | wszyscy |
| 8 | Korki · Podeszwa | `korki3d.ts` | Grafika | wszyscy w butach |
| 9 | Korki · Kolki | `korki3d.ts` | Grafika | zawodnicy |
| 10 | Spodenki | `pilkarzModel.ts` (`hakSpodenek`), `strojGladki4k.ts` | Stroje | zawodnicy |
| 11 | KolnierzSzyi | `kolnierzSzyja3d.ts`, `krojKolnierza3d.ts` | Stroje | wszyscy poza kurtką |
| 12 | Przedramie (termo) | `bielizna3d.ts` (`materialTermo`) | Stroje | zima |
| 13 | Odziez · warstwaSpodnia | `warstwaSpodnia.ts` | Stroje | wymiana koszulek |
| 14 | Spodnie | `odziez4k.ts` | Stroje | sztab |
| 15 | Koszulka (kurtka) | `odziez4k.ts` | Stroje | sztab |
| 16 | Przedramie (rękaw kurtki) | `odziez4k.ts` | Stroje | sztab |
| 17 | KolnierzOdziezy | `odziez4k.ts` | Stroje | sztab |
| 18 | StrojLod (kurtka) | `odziez4k.ts` (`materialLodOdziezy`) | Stroje | sztab, dalszy plan |

Do sprawdzenia przy porcie: `koszulkaNaUdzie` (`strojGladki4k.ts`) dokłada kod do materiału, który ma już port („stroj”, „strojLod”). Ocena zgodności go nie zgłasza, więc na WebGPU dół koszulki
nie ułoży się na podniesionym udzie.

Pliki w kolumnie „Gdzie” wskazano z kodu; przed pracą potwierdzić, bo kilka haków potrafi nakładać się na jeden materiał. Lista nie obejmuje kibiców, służb i dzieci.
