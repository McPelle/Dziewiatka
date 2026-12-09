# Naszywki rozgrywek reprezentacji — źródła (#1162 C)

Plik tylko dla twórców gry: źródła i licencje NIE trafiają do UI.
Moduł: `src/engine/naszywkiReprezentacji/` (rejestr prawdziwych plików `oficjalne.ts`), adresy plików rejestruje UI:
`src/ui/naszywkiReprezentacjiOficjalne.ts` (import w `src/ui/naszywkiObraz.ts`).
Pobieranie i licencje: `python3 -I scripts/naszywki/commons_reprezentacje.py` (uczciwy User-Agent, pamięć podręczna, odstęp,
przy 429 czeka dokładnie tyle, ile każe `Retry-After`, a po 3 próbach kończy — bez obchodzenia limitu).

## 1. Co faktycznie nosi się na rękawach (regulaminy, sprawdzone 9.12.2026)

| rozgrywki | prawy rękaw | lewy rękaw | źródła (min. 2) |
|---|---|---|---|
| mecz towarzyski | BRAK odznaki rozgrywek (odznaki UEFA/FIFA tylko na ich rozgrywki; UEFA wydaje odznakę „only when provided by the UEFA administration”) | brak | UEFA Equipment Regulations 2026 art. 37.01; Regulamin LN 2026/27 art. 38.03 i EURO 2026–28 art. 42.03 („none of the badges may be used in any other competition”) |
| FIFA Series (turniej FIFA w oknie towarzyskim) | odznaka FIFA Series | — | FIFA Equipment Regulations; footyheadlines.com (2024) |
| Liga Narodów UEFA (faza ligowa, play-offy, ćwierćfinały, finały) | odznaka rozgrywek; obrońca tytułu — odznaka obrońcy ZAMIAST zwykłej | odznaka kampanii UEFA | Regulamin LN 2026/27 art. 38.01–38.02 (documents.uefa.com); Equipment Regulations 2026 art. 37.01 (≤ 50 cm², środek strefy wolnej) |
| eliminacje EURO i eliminacje MŚ w strefie UEFA (European Qualifiers) | odznaka European Qualifiers | kampania UEFA | Regulamin EURO 2026–28 art. 42.01–42.02 (jedna „competition badge” dla całych rozgrywek); Equipment Regulations 2026 art. 37 |
| EURO — turniej finałowy | odznaka turnieju; obrońca tytułu — odznaka obrońcy | kampania UEFA | Regulamin EURO 2026–28 art. 42.01–42.02; Equipment Regulations 2026 art. 39 (odznaki zwycięzców) |
| MŚ FIFA 2026 | logo MŚ 26 (wersja jasna / ciemna; złota dla byłych mistrzów) | kampania FIFA („Football Unites the World”, w fazie grupowej „Unite for Peace” — przeciek) | footyheadlines.com 05.2026 „2026 world cup sleeve badges revealed”; Avery Dennison (licencjonowany producent odznak FIFA) — apparelsolutions.averydennison.com „FIFA World Cup official sleeve badges” |
| ME U-21 — turniej finałowy | odznaka turnieju | kampania UEFA | Regulamin ME U-21 2025–27 art. 37 „Badges in the final tournament” |
| ME U-21 — eliminacje | BRAK odznak | brak | jw. (art. 37 obejmuje tylko turniej finałowy); analogicznie ME U-19 |
| ME U-19 / U-17 — turniej finałowy | odznaka turnieju | kampania UEFA | Regulamin ME U-19 2026/27 art. 39.01–39.02; ME kobiet U-17 2026/27 art. 48 |
| ME U-19 / U-17 — eliminacje | BRAK odznak („none of the badges may be used in the qualifying competition”) | brak | Regulamin ME U-19 2026/27 art. 39.03 |

Zmiany w grze wynikające z tabeli (9.12, #1162 C):
* mecz towarzyski — usunięta odznaka FIFA „Football Unites the World” (była konwencją gry, brak potwierdzenia w źródłach); zostaje
  FIFA Series oraz okolicznościowa 11.11 nad herbem (konwencja gry);
* eliminacje ME U-21/U-19/U-17 — bez odznaki rozgrywek i bez kampanii (dotąd gra rysowała odznakę „QUALIFYING”).

## 2. Pliki logo — co pobrano, co odrzucono i dlaczego

Stan 9.12.2026: w `assets/naszywki/` NIE dodano żadnego pliku reprezentacji — nie było źródła, które jednocześnie (a) jest
oficjalne/wierne i (b) pozwala na użycie w grze. Odznaki na rękawach nadal rysuje generator (`rysunek.ts`, styl organizatora).

### Oficjalne źródła (pobrane do sprawdzenia, NIE włączone do gry — warunki licencji)
| plik | skąd | warunki | decyzja |
|---|---|---|---|
| `european_qualifiers_logo.zip` (QUAL_PRT_LRG_FullCol_OnBlk/OnWht.png — serce European Qualifiers) | uefa.com → Inside UEFA → Media services → Media download (editorial.uefa.com/resources/0261-10454b633d87-…/european_qualifiers_logo.zip) | dołączony PDF „Use of UEFA's marks — Media guidelines”: wyłącznie użycie redakcyjne przez media, bez modyfikacji, bez przekazywania osobom trzecim, bez celów promocyjnych | odrzucone (gra ≠ media) |
| `uefa_nations_league_logo.zip` (UNL_Logo_portrait_FCcmyk_onDARK/onLIGHT.png) | jw. (…/0261-10454cf15cc9-…/uefa_nations_league_logo.zip) | jw. | odrzucone |
| `uefa_under_21_championship_hungary-slovenia_2021_logo.zip`, `uefa_under_19_championship_logo.zip` (2020, 2021), `uefa_under_17_championship_logo.zip` (2020, 2021), `uefa_euro_2020_logo.zip` | jw. | jw.; do tego edycje sprzed startu gry (2026) | odrzucone |
| logo MŚ FIFA 26 (brand kit) | inside.fifa.com — komunikat „FIFA World Cup 26 Official Brand unveiled…” (link do paczki dla mediów) | „editorial purposes only”; ochrona marki: inside.fifa.com/tournament-organisation/brand-protection | nie pobierano |

Kopie robocze paczek UEFA leżały tylko w scratchpadzie (usunięte po sprawdzeniu).

### Wikimedia Commons (licencje sprawdzone API, `commons_reprezentacje.py info`)
| plik Commons | licencja | do czego by pasował | stan |
|---|---|---|---|
| File:UEFA Euro 2028 logo.svg (512×235) | Public domain (PD-textlogo), znak towarowy | logo edycji EURO 2028 (tryb „logo”, ekrany) | NIE pobrany — upload.wikimedia.org: 429, Retry-After 600 s (2×), limit uszanowany |
| File:UEFA Euro 2028 Logo.svg (174×17), File:UEFA EURO 2028 logo (PD version).png (825×141) | PD-textlogo | jw. (sam znak słowny) | nie pobrane (jw.) |
| File:Uefa nations league textlogo.png (668×344) | PD-textlogo | znak słowny LN na ekranach (nie odznaka rękawa — odznaka to flaga z trójkątami, chroniona) | nie pobrany (jw.) |
| File:UEFA Euro 2024 logo.svg | PD-textlogo, autor UEFA | edycja 2024 — sprzed startu gry | pominięty |
| File:2026 FIFA World Cup emblem.svg / (dark mode).svg | PD-textlogo / CC BY-SA 4.0, kategoria „Intentionally faked symbols” | — | odrzucone: celowo nieidentyczne z oryginałem (nie „prawdziwe logo”) |

Do zrobienia, gdy Commons przestanie zwracać 429: pobrać `UEFA Euro 2028 logo.svg` i `Uefa nations league textlogo.png`
(`python3 -I scripts/naszywki/commons_reprezentacje.py pobierz "File:…" assets/naszywki 600`), przyciąć tło, dopisać do `PLIKI`
w `src/ui/naszywkiReprezentacjiOficjalne.ts` z `tryb: "logo"` (to znaki słowne — na rękaw nadal odznaka generatora) i
`klucze: ["uefa:euro"], lata: [2028]` / `klucze: ["uefa:ln", "uefa:lnF"]`.

## 3. Strony regulaminów (dostęp 9.12.2026)
* https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27/Article-38-Badges-Online
* https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Football-Championship-2026-28/Article-42-Badges-Online
* https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Under-21-Championship-2025-27/Article-37-Badges-in-the-final-tournament-Online
* https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Under-19-Championship-2026/27/Article-39-Badges-Online
* https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Women-s-Under-17-Championship-2026/27/Article-48-Badges-Online
* UEFA Equipment Regulations 2026, art. 37 „UEFA competition badges”: https://documents.uefa.com/r/kAuxpRxKhaqJDwAnTtB4CQ/H6Lr3fHkePgPqFNJTq91pw
* https://www.uefa.com/insideuefa/mediaservices/mediadownload/ (paczki logo + „Use of UEFA's marks”)
* https://footyheadlines.com/2026/05/2026-world-cup-sleeve-badges-revealed.html ; https://apparelsolutions.averydennison.com/en/fifa-world-cup-official-sleeve-badges-adidas-names-and-numbers
* https://inside.fifa.com/media-releases/fifa-world-cup-26-tm-official-brand-unveiled-in-a-celebration-of-football
