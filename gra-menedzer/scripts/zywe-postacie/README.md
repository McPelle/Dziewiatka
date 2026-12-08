# Żywe postacie 3D — rozmowy i konferencje (`src/ui/three/zywePostacie/`)

| moduł | rola |
|---|---|
| `sygnalMowy.ts` | szyna zdarzeń mowy: `glos.ts → mow()` nadaje `start` / `slowo` (granice słów z syntezy) / `koniec`; sceny 3D słuchają przez `naMowe(cb)`. Przy wyłączonym głosie też jest `start` (usta w tempie tekstu). |
| `mowa3d.ts` | tekst → oś głosek (polskie wizemy: a/e/i/o/u, m-b-p zwarcie, f-w, sz-cz-rz, ś-ć-ź, pauzy na interpunkcji), współartykulacja, `Mowca` (start, korekta z granic słów, koniec), wagi morfów `e_szczeka/e_rozciag/e_zacisk`. |
| `zycie3d.ts` | `zycie(p)` + `krokZycia(...)`: kontakt wzrokowy (głowa i szyja na cel — od kości `head`), sakkady, kiwanie na akcentach, potakiwanie słuchających, odwracanie wzroku (`unik`), usta z `Mowca` przez `twarzModelu.ustawMowe`. |
| `scenografiaKonferencji.ts` | `planScenografii(poziom)` (czysty) i `budujScenografie(...)`: sala prasowa ze ścianką i bandą LED (Ekstraklasa), sala z 2 kamerami (I liga), roll-upy (II liga), świetlica z herbem i telefonem na statywie (III–IV), szatnia z szafkami (okręgówka, A), barak z boazerią, jarzeniówką i prezesem (B, C). |

Podpięte: `Konferencja3D.tsx` (scenografia, pula dziennikarzy z DNA z `dziennikarzeKlubu`, pytający podnosi rękę i trzyma dyktafon,
trener patrzy pytającemu w oczy, realizacja: pytający zza ramienia trenera → zbliżenie trenera → plan ogólny, reakcja sali na
skutek odpowiedzi: przychylna — uśmiechy, kontrowersyjna — szmer, dziennikarze odwracają się do siebie; unik — trener odwraca
wzrok), `Rozmowa3D.tsx` (usta, kontakt wzrokowy, zły zawodnik unika wzroku, kanciapa w baraku w klasach B–C),
`Konferencja.tsx` (przekazuje poziom, pulę dziennikarzy, pytającego, skutek odpowiedzi). Morale/zarząd/kibice z odpowiedzi
liczy silnik jak dotąd (`odpowiedzKonferencja`) — scena tylko to pokazuje.

```bash
npx tsx scripts/zywe-postacie/tester.ts                       # oś głosek, płynność ust, scenografia wg szczebla
node scripts/studio-grafiki/rozmowy3d.mjs [nazwa] [--poziomy 1,3,5,7,9] [--rozmowa 1,8]   # zrzuty bez kariery (kilka s budowy)
```
