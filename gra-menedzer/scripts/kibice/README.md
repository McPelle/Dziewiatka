# Generator kibiców i opraw — tester

Moduł: `src/engine/generatorKibicow/` (API w `index.ts`). Rysowanie opraw w 3D: `src/ui/three/zasoby/oprawaRender.ts`.

| Plik | Co robi |
|---|---|
| `tozsamosc.ts` | tożsamość klubu na trybunach: krótka nazwa, rodzaj gramatyczny, przydomek, miasto (dopełniacz), rok założenia, barwy, motywy (herb, rok, przydomek, panorama miasta, motyw z nazwy klubu, motywy regionu dla wszystkich 16 województw), siła sceny |
| `okazje.ts` | okazje z żywego stanu gry: derby/kosa, zgoda, jubileusz (okrągłe rocznice), awans i mistrzostwo (historia), pożegnanie legendy (weteran 34+ z dorobkiem w klubie, ostatni mecz u siebie), start/koniec sezonu, wielki mecz, puchar, pamięć |
| `hasla.ts` | hasła wymyślone i kompozycyjne (szablon × sloty × pas dolny), bez wulgaryzmów i polityki; szablon z niepewną odmianą jest pomijany |
| `oprawa.ts` | oprawa: rodzaj (wg sceny, liczby kibiców, pogody), motyw, układ barw, pirotechnika, opis do relacji i `render` (warstwy dla 3D); każda oprawa klubu inna (podpis w `s.oprawyUzyte`) |
| `plan.ts` | plan opraw meczu (gospodarze i goście, minuty) |
| `wyjazd.ts` | wyjazdy: liczba (szczebel, renoma, odległość drogowa, derby/kosa, zgoda, pogoda, sektor), transport, eskorta, zakaz wyjazdowy, zgody na miejscu |
| `relacje.ts` | zgoda / układ / kosa / derby na meczu (dane + relacje zmienione w grze) |
| `atmosfera.ts` | głośność i nastrój trybun wg wyniku, minuty, relacji, frekwencji, pogody |
| `doping.ts` | prawdziwe przyśpiewki (tylko z `data/przyspiewki.ts`, filtr treści, maskowanie k***a) i generowane szablony dopingu |
| `relacja.ts` | wpisy do relacji: przed meczem, co minutę (gole, przerwa, końcówka, protest, doping), po meczu; zdanie dla komentatora |

Realne nazwy grup kibicowskich pojawiają się tylko na flagach (`flagi.ts`); generator mówi zawsze o „kibicach klubu”.

## Uruchomienie

```
npx tsx scripts/kibice/test.ts [wszystkie|małopolskie,pomorskie,...] [--krotko] [--mecz]
npx tsx scripts/kibice/test.ts --filtr      # które przyśpiewki z danych odrzuca filtr treści
```

Na końcu raport kontroli: słowa zakazane, niezamaskowane wulgaryzmy, puste sloty, powtórzone oprawy, determinizm.
