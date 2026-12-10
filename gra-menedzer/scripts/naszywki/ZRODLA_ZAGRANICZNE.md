# Naszywki lig zagranicznych klubów UEFA — źródła (#84, łatka 1.7, 10.12.2026)

Silnik: `src/engine/generatorNaszywek/zagraniczne.ts` (`LIGI_ZAGRANICZNE`, `naszywkiLigiZagranicznej`, `krajKlubuZagranicznego`).
Obrazy: `src/ui/naszywkiZagraniczne.ts` → `assets/naszywki/liga_{eng,ger,ned}.png` (paleta 256 z alfą, dłuższy bok 512 px).
Przygotowanie: `python3 -I scripts/naszywki/zagraniczne_przygotuj.py <katalog_pobranych> assets/naszywki` (inkscape).
Tester: `npx tsx scripts/naszywki/tester_zagraniczne.ts` (+ sekcje `rekawy` i `uklad` w `tester.ts` mają ligę krajową klubów zagranicznych).

Źródła trzymamy TYLKO tutaj i w komentarzach kodu — nigdy w UI.

## Zasady pobierania
- Tylko oficjalne strony lig, uczciwy User-Agent `Dziewiatka-gra/1.0 (badania naszywek)`, odstępy ≥1 s, bez obchodzenia blokad.
- Wikimedia Commons (API) odpowiedziało **429** — nie ponawiano, nie obchodzono. Znaki lig i tak nie są na Commons na wolnej licencji.
- Znak nie jest przerysowywany: tylko wycięty ze sprite'a / strony, przycięty do samego znaku (bez napisu, bez sponsora), przeskalowany.

## Pliki
| plik | liga | źródło (oficjalne) | obróbka |
|---|---|---|---|
| liga_eng.png | Premier League | premierleague.com — sprite `/resources/v1.58.7/i/svg-output/icons.svg`, symbol `icn-pl-icon-purple` (lew w koronie) | render SVG |
| liga_ger.png | Bundesliga | bundesliga.com/de/bundesliga — inline `<svg class="logo-svg">`; kolory z arkusza strony (`.logo-red` #d20515, `.logo-white` #fff) | kadr na czerwone pole z sylwetką (bez napisu BUNDESLIGA) |
| liga_ned.png | Eredivisie | eredivisie.nl — sprite `/build/svg/symbol/svg/sprite.symbol.svg`, symbol `logo-full` | kadr na znak „e” (bez napisu; wersja `logo-emblem-nl` ma sponsora — pominięta) |

## Gdzie się nosi i napisy (praktyka meczowa lig; pewność V2)
- Premier League: znak ligi na prawym rękawie (lewy — sponsor rękawa od 2017/18); nazwisko nad numerem na plecach, numery stałe w sezonie.
- Bundesliga: znak ligi (czerwone pole z sylwetką) na prawym rękawie; nazwisko i numer na plecach.
- Eredivisie: znak ligi na rękawie; nazwisko i numer na plecach.
- LaLiga i Ligue 1: numer także z przodu koszulki (obowiązek ligowy) → `numerPrzod` w projekcie stroju w meczach ligi.

## Brak oryginału (zostaje strój bez naszywki ligi — bez zastępczej odznaki)
- LaLiga: na laliga.com tylko napis LALIGA (inline SVG) i stary znak 70×77 px (`LaLiga_Logo_Ver.png`, sprzed 2023) — za mały i nieaktualny;
  naszywka meczowa zawiera partnera tytularnego.
- Serie A: legaseriea.it — aplikacja JS, bez znaku w HTML. Ligue 1: ligue1.com — tylko `Logo_Ligue1.webp` 104×48 px (nieostre).
- Liga Portugal: inline SVG tylko fragmentu znaku (kolory z CSS). Jupiler Pro League (proleague.be): znak w sponsorowanym lockupie.
- Pozostałe ligi UEFA (46 federacji): nie sprawdzane w łatce 1.7 — bez naszywki.
- Krajowe puchary (FA Cup, DFB-Pokal, Copa del Rey, Coppa Italia, Coupe de France, KNVB Beker, Taça de Portugal): dfb.de ma tylko znak
  DFB-Pokal kobiet; znaki pucharów zwykle z partnerem tytularnym — brak naszywki.
