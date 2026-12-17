# Język polski — audyt polszczyzny w grze

Dwa narzędzia, które się uzupełniają:

- `skaner.ts` czyta kod (parser TypeScript) i ocenia **szablony** tekstów, zanim gra je złoży;
- `kariery.ts` gra karierę botem i ocenia **gotowe teksty** z prawdziwymi klubami, ligami i liczbami.

Wspólne reguły (formy rzeczowników po liczebniku, angielskie wtrącenia, terminologia PZPN) są w `wspolne.ts`.

## skaner.ts — szablony w src/

```
npx tsx scripts/jezyk-polski/skaner.ts [--slownik <ścieżka>/pl_PL] [--reguly liczebnik,przyimek,…] [--json wynik.json] [--dane] [katalogi…]
```

Bez argumentów skanuje `src/engine` i `src/ui`. Z `--dane` dochodzi `src/data`. Trwa około 10 s i nie wymaga kolejki.
Pliki z niezacommitowanymi zmianami (wg `git status`) są oznaczone `[zmieniony]`: należą do innych agentów, więc się je tylko zgłasza.

| reguła | co łapie | przykład |
|---|---|---|
| `liczebnik` | `${n} goli` bez `odm()`. Sprawdza formy dla n = 0, 1, 2, 5, 12 i 22. Łapie też literały typu „2 goli”. | „22 goli” → `odm(n, "gol", "gole", "goli")` |
| `przyimek` | `z ${klub.nazwa}`, `do ${liga.nazwa}`, `w ${k.nazwa}` bez `dopKlubu`/`narzKlubu`/`zKlubem`/`dopLigi`/`wLidze`. Pokazuje przykład z Pogonią, Stalą i Lechem. | „w Legia Warszawa” |
| `czasownik` | `${odm(n, …)} przyszło` — orzeczenie, które nie zmienia się z liczbą | 1 przyszedł / 2 przyszli / 5 przyszło |
| `mala-litera` | tytuły, etykiety, placeholdery, pierwszy tekst w `<Text>` i wiadomości zaczynające się małą literą | „dotknij, aby pominąć” |
| `angielski` | angielskie wtrącenia w tekście dla gracza | „Deadline day!” |
| `termin` | terminologia niezgodna z Przepisami gry / PZPN | „wyrzut z autu” → „wrzut z autu” |
| `literowka` | wyrazy nieznane słownikowi pl_PL i rzadkie w grze. Wymaga `--slownik`. | „zawodnk” |

Wynik jest celowo podejrzliwy, więc czyta go człowiek. Typowe fałszywe alarmy to dopełniacz po „z udziałem”, „od” i „w wieku”
(np. „w wieku 22 lat”), wartości zawsze ≥ 5 oraz etykiety pisane małą literą jako dopisek pod liczbą.

### Słownik do literówek

Słownika nie trzymamy w repo (ok. 5 MB). Pobiera się go z pakietu `hunspell-pl` i rozpakowuje bez instalacji:

```
mkdir -p /tmp/slownik && cd /tmp/slownik && apt-get download hunspell-pl && dpkg-deb -x hunspell-pl_*.deb .
npx tsx scripts/jezyk-polski/skaner.ts --reguly literowka --slownik /tmp/slownik/usr/share/hunspell/pl_PL
```

`slownik.ts` to mały czytnik Hunspella w TS (.dic + .aff, ISO-8859-2, przyrostki i przedrostek „nie-”). Nie wymaga binarki `hunspell`.

## kariery.ts — teksty z kariery

```
npx tsx scripts/jezyk-polski/kariery.ts <ziarno> <sciezkaId> <poziom> [istniejacy|wlasny] [dni=200] [--zrzut teksty.txt]
```

Gra botem z `scripts/testy-gry` przez podaną liczbę dni. Zbiera wiadomości, raporty dni, prasę, social, konferencje i historię.
Nazwy klubów bierze z żywego stanu gry, więc sprawdza każdy klub ligi.

| reguła | co łapie |
|---|---|
| `liczebnik` | „3 goli”, „5 mecze”, „22 punktów” w gotowym tekście |
| `orzeczenie` | „5 kibiców przyszli”, „2 kibice przyszło”, „5 zawodników sięgają” |
| `przyimek-klub` | przyimek + nazwa klubu w mianowniku, gdy `dopKlubu` zna odmianę („w Piast Namysłów”) |
| `przyimek-liga` | „do Klasa A”, „w IV liga” |
| `rodzaj` | imię i nazwisko kobiety z czasownikiem męskim („Anna Nowak podpisał”) |
| `mala-litera` | wiadomość lub tytuł raportu zaczynający się małą literą |
| `angielski`, `termin` | jak w skanerze; oficjalne nazwy lig ze sponsorem w nawiasie są pomijane |
| `powtorzenie` | „w w”, „się się” |

Jedna kariera to ok. 25 s na 200 dni. Pojedynczą, krótką karierę można puścić bez kolejki.
Serię karier na kilka sezonów puszcza się przez `flock …/ciezkie.lock` (zasady wspólne).

Zestaw użyty w audycie z 9.12 obejmuje Ekstraklasę, III ligę, IV ligę, klasę okręgową (mazowiecką i podkarpacką), klasę B oraz własny klub w klasie B:

```
for k in "11 krakow-i 1 istniejacy" "21 pomorskie-gdansk 4 istniejacy" "31 slaskie-b-bytom 5 istniejacy" \
         "41 mazowieckie-ciechanow 7 istniejacy" "51 podkarpackie-debica-i 6 istniejacy" "61 opolskie-b1 8 istniejacy" \
         "71 dolnoslaskie-b-wroclaw1 8 wlasny"; do npx tsx scripts/jezyk-polski/kariery.ts $k 200; done
```

## Pomocniki w silniku (używaj zamiast pisać formy ręcznie)

- liczebniki: `odm(n, "gol", "gole", "goli")` i `odmSlowo(n, …)`, gdy liczbę formatuje `toLocaleString` (`engine/losuj.ts`);
- kluby: `dopKlubu`, `narzKlubu`, `zKlubem`, `zKlubu`, `bierKlubu` (`engine/odmiana.ts`); w miejscowniku piszemy „w klubie X”;
- ligi: `dopLigi` (`generatorAwansowSpadkow/tekst.ts`), `wLidze` (`audyt2026/ligi.ts`), `nazwaLigiTekst` / `wLidzeTekst` (`engine/nazwaLigiTekst.ts`) i `ligaWDopelniaczu` (`nagrody.ts`);
- miejscowości: `wMiejscowosci`, `zMiejscowosci`, `doMiejscowosci`, `dopMiejscowosci` (`audyt2026/miejsce.ts`);
- rodzaj nazwy klubu: `czKlubu`, `czTer`, `ukaranyKlub` (`audyt2026/rodzaj.ts`).
