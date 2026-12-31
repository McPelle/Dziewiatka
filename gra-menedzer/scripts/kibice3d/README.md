# Kibice i służby z bliska — zdjęcia i test
- `npx tsx scripts/kibice3d/test.ts` — sąsiedzi nie są identyczni, dłonie z palcami, liczba trójkątów, czapka, kamizelki, wierzch rezerwowego.
- `node scripts/kibice3d/zrzuty.mjs <plik.jpg>` — kibice (geometria i materiał gry); `--osoby` — stewardzi, ochrona, porządkowy, fotoreporter, rezerwowy w znaczniku.
- W scenach: `node scripts/mecz3d/zrzuty.mjs --kibice`, `node scripts/futsalPlaza3d/zrzutHali.mjs --kibice --tylko futsal|plaza`.
- Zawodnik obok kibica i stewarda (ten sam kadr i światło): `node scripts/kibice3d/zrzuty.mjs <plik.jpg> --porownanie`.
- Kibic z bliska = model zawodnika (`src/ui/three/kibiceZBliska.ts`), dalszy tłum = to samo ciało uproszczone. Dane po zmianie modelu: `--indeksy`, potem `MESHOPT=<katalog meshoptimizer 1.x> … --cialo`.
- Płótna opraw: `node scripts/kibice3d/oprawy.mjs <plik.jpg> kadra|kluby` — `kluby` wypisuje też powtórki szablonów haseł i podobieństwo obrazów każdej pary płacht dwóch klubów.
- Trójkąty plaży i hali przy stałej jakości: `SZCZ=0…4 node scripts/futsalPlaza3d/zrzutHali.mjs --kibice --tylko plaza` (bez `SZCZ` regulator sam obniża jakość i wynik się waha).
