# Interfejs (paczka 6) — tester

Paczka 6 „Interfejs” obejmuje:
- chowany dolny pasek zakładek (`src/ui/ds/chowanyPasek.tsx`);
- przycisk zamknięcia i numer w nagłówkach arkuszy (`src/ui/ds/zamknij.tsx`, `PasekArkusza numer`);
- przejścia podstron (`WejscieStrony` w `src/ui/ds/przejscia.tsx`);
- trzy uwagi z audytu 2026:
  - 307: jedna funkcja nazw lig, `src/engine/nazwaLigiTekst.ts`;
  - 308: raport treningu zaczyna linie wielką literą, `generatorTreningu/rozliczenie.zWielkiej`;
  - 309: cel sportowy w najniższej klasie, `swiat.celSezonu` / `progCeluMiejsca`.

## Tester silnika (307–309)

```
npx tsx scripts/interfejs/tester.ts [--ziarna 2026,7] [--sezony 2] [--szczeble 1,4,B] [--przyklady 12]
```

Uruchamiaj przez kolejkę ciężkich poleceń (`flock …/ciezkie.lock -c '…'`).

Tester gra kilka sezonów samym „Dalej” w Ekstraklasie, III lidze i najniższej klasie. Po każdym dniu sprawdza:
- czy w nowych wiadomościach nie ma wewnętrznych nazw lig;
- czy linie raportu treningu zaczynają się wielką literą;
- czy cel w najniższej klasie nie jest „Utrzymaniem”.

Na koniec wypisuje przykładowe zdania z nazwami lig, żeby przeczytać je okiem kibica.

## Interfejs w przeglądarce

Interfejs sprawdzają:
- `scripts/przewijanie/tester.mjs`, grupa `--tylko pasek`: chowanie i powrót paska na każdej zakładce, iPhone i Pixel 7;
- `scripts/studio-grafiki/generatory/ekranyEtap5.mjs` i `ekranyKariery.mjs`: zrzuty przed/po.

Przed kliknięciem zakładki skrypty wysyłają zdarzenie `dz-pokaz-pasek`. Pokazuje ono schowany pasek, tak samo jak `pokazPasekDolny()` w kodzie gry.

## Jedna funkcja nazw lig

O formie nazwy decyduje `nazwaLigiTekst(nazwa, miejsce, przypadek)`. Miejsce wywołania podaje tylko, czym jest tekst:

| Rodzaj miejsca | Wartości `miejsce` | Forma nazwy | Przykład |
|---|---|---|---|
| oficjalne | `komunikat`, `tabela`, `naglowek`, `wiesci`, `nagroda`, `awans`, `spadek`, `baraz`, `raport`, `licencja` | nazwa ze sponsorem | „w TEXOM Małopolskiej 4. Lidze” |
| potoczne | `cel`, `rozmowa`, `kronika`, `historia`, `potocznie` | zwykła nazwa | „awans do IV ligi” |

Istniejące `dopLigi`, `wLidze` i `ogolnaNazwaLigi` przekazują wywołanie do tej funkcji.

`ujednolicSkrzynke` zamienia wewnętrzne nazwy na oficjalne w gotowych tekstach skrzynki wiadomości. Działa po każdym dniu, a w Pulpicie także przy wyświetlaniu, więc obejmuje stare zapisy.
