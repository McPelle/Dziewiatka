# Generator sztabu i personelu klubu

Każdy pracownik klubu gracza to osobna osoba (`CzlonekSztabu`). Ma własne atrybuty 1–20, kwalifikację lub licencję, pensję i formę umowy, zadowolenie, zaufanie trenera, osobowość, urodziny, DNA wyglądu i smaczki. Stan jest zapisany w `s.personel` (pole opcjonalne, migracja w `src/ui/zapis.ts`).

## Role (22)

| Grupa | Role |
|---|---|
| Trenerzy | asystent, drugi asystent, trener bramkarzy, trener przygotowania motorycznego, analityk wideo, psycholog / trener mentalny |
| Medyczni i odnowa | lekarz, fizjoterapeuta, drugi fizjoterapeuta, masażysta, dietetyk |
| Organizacja drużyny | kierownik drużyny, kitman |
| Skauting | szef skautingu, skauci (do 6) |
| Klub i obiekt | dyrektor sportowy, koordynator akademii, greenkeeper, SLO (kontakt z kibicami), kierownik ds. bezpieczeństwa, rzecznik prasowy, pełnomocnik ds. osób z niepełnosprawnościami (DAO, wymóg UEFA) |

Pierwsze sześć ról (asystent, bramkarzy, kondycja, analityk, fizjo, skaut) to lustro etatów `Klub.sztab` (`RolaSztabu`). `Klub.sztab` zostaje źródłem prawdy dla umów i pensji tych ról. Gwiazdki (`poziom`) liczone są z atrybutów osoby.

## Pliki

- `typy.ts` — typy (liść, bez importów wykonawczych).
- `role.ts` — katalog ról: atrybuty, drabiny kwalifikacji, zadania, mnożniki płac, przedziały wieku, miejsce na ławce. Drabina trenerska: bez uprawnień → Grassroots C (PZPN) → UEFA C → B → A → Pro.
- `obsada.ts` — obsada wg szczebla (Ekstraklasa … klasa C):
  - szansa obsadzenia roli, forma umowy, kwalifikacje min./maks.;
  - „tylko na mecze” i lekarz na dyżurze;
  - funkcje łączone w niższych ligach (`funkcjeLaczone`), np. kierownik-kitman albo fizjo-masażysta;
  - obowiązki trenera, gdy nikogo nie ma (`obowiazkiTrenera`);
  - wymogi personalne licencji (`wymogiPersonelu`, kategorie A/B/C z zamiennikami) i kary (`karaPersonelu`).
- `osoby.ts`:
  - generowanie osoby (`nowyCzlonek`), adopcja z `Klub.sztab` (`zPracownika`) i z „Życia klubu” (`zOsobyKlubu`, to samo id, DNA i nazwisko);
  - realistyczne płace (`pensjaRoli`);
  - smaczki: wierny kierownik od 30 lat, teczka, kitman z rytuałami, magiczna gąbka, analityk z dronem, trener bramkarzy będący byłym bramkarzem klubu (legendy klubu), lekarz z SOR-u, greenkeeper z linijką i inne.
- `stan.ts`:
  - budowa stanu (`stanPersonelu`, `zbudujPersonel`) i synchronizacja (`synchronizuj`) z `Klub.sztab`, z `s.murawa.greenkeeper` (moduł murawy jest źródłem prawdy i płaci) oraz z `s.planTreningu.psycholog` (płaci moduł treningu);
  - cache `przelicz`: `bonus`, `kosztKolejki`, `brakiLicencji`;
  - ważność licencji trenerskiej (3 lata, doszkalanie);
  - `migrujPersonel`.
- `zarzadzanie.ts`:
  - rynek kandydatów (`rynekRoli`, 5 osób na rolę i tydzień);
  - negocjacje (`negocjuj`: przyjmuje, kontra albo odmowa);
  - `zatrudnij` (premia za podpis);
  - `zwolnij` z odprawą (`odprawa`), `przedluz`;
  - `przydzielZadanie`;
  - kursy i doszkalanie: `kursDla`, `wyslijNaKurs` (koszty z `KURSY` w `licencje.ts`);
  - figurant w protokole (`ustawFiguranta`).
- `zycie.ts` — hak dzienny `dzienSztabu(s, data, meczDzis)`:
  - urodziny;
  - zjazdy i egzaminy kursów;
  - odprawa przedmeczowa zależna od szczebla;
  - typer sztabu (zakłady wewnętrzne o pączki), rozliczany po meczu;
  - magiczna gąbka;
  - spór lekarza z trenerem o powrót zawodnika;
  - raz w tygodniu: morale, doszkalanie, kuszenie przez inny klub, konflikty w sztabie, prośby o podwyżkę (ta sama osoba najwyżej raz na ok. 90 dni), figurant i ryzyko kontroli;
  - kontrola licencyjna po 3. kolejce.

  Najwyżej 3 wiadomości tygodniowo (`LIMIT_TYG`). Decyzje (`DecyzjaSztabu`) rozstrzygają się domyślnie po `doDnia`. Wyjątki trafiają do `BLEDY_SZTABU`, który czytają testery.
- `nowySezon.ts` — `personelNowySezon`:
  - mistrz typera;
  - emerytury;
  - wygasłe umowy;
  - odejścia niezadowolonych;
  - ostrzeżenia licencyjne.
- `efekty.ts` — haki dla innych modułów (sekcja niżej), `obsadaLawki`, `osobySztabuLawki` oraz `personelKlubu(s, klubId)`. Ta ostatnia daje wirtualny, deterministyczny sztab klubów AI; asystent2, psycholog i dietetyk idą „z trenerem”.

## Wpięcia (małe haki w cudzych plikach)

| Plik | Hak |
|---|---|
| `engine/types.ts` | `StanGry.personel?` |
| `engine/sztab.ts` | `poziomSztabu` dodaje `s.personel.bonus`; `kosztSztabuNaKolejke` dodaje `s.personel.kosztKolejki` |
| `engine/dzien.ts` | `dzienSztabu` po `zycieKlubuDnia`, w `try` z wywołaniem `zglosBladSztabu` |
| `engine/sezon.ts` | `personelNowySezon` po `sztabNowySezon` |
| `engine/dna.ts` | faza B: `odwiedz(s.personel.osoby)` i `odwiedz(s.personel.rynek)` |
| `engine/licencje.ts` | `tydzienLicencji`: przy `s.personel.figurant` nie ma kary, a ryzyko kontroli liczy moduł sztabu |
| `engine/przepisyPzpn/licencjaCykl.ts` | braki personelu trafiają do „Do poprawy” |
| `engine/generatorZyciaKlubu/ludzie.ts` | `osobyKlubu` bierze kierownika, lekarza, masażystę, kitmana, rzecznika, koordynatora akademii, kierownika ds. bezpieczeństwa i dyrektora sportowego z personelu (szanuje `pamiec["out:id"]`) |
| `ui/zapis.ts` | krok migracji „sztab i personel” |
| `ui/Sztab.tsx` | sekcja „Cały sztab i personel klubu” (`ui/sztab/PersonelKlubu.tsx`) |

Moduł nie importuje `sztab.ts`, `licencje.ts` ani `generatorZyciaKlubu` w czasie wykonania w kierunku, który tworzyłby cykl. Inne moduły czytają cache z `s.personel` bez importu.

## Haki dla innych modułów

| Funkcja | Zwraca | Dla modułu |
|---|---|---|
| `jakoscGreenkeepera(s)` | 0..1 | murawa |
| `jakoscKoordynatora(s)` | 0..1 | akademia |
| `mnoznikIncydentow(s)` | mnożnik, SLO i bezpieczeństwo go obniżają | kibice i zadymy |
| `jakoscRzecznika(s)` | 0..1 | media i konferencje |
| `jakoscKierownika(s)` | 0..1 | dokumenty i protokół |
| `bonusSfgSztabu(s)` | ≤ 0,05 | mecz na żywo |
| `osobySztabuLawki(s)` | osoby ławki | `lawkaDruzyny` w generatorze ubioru |
| `obsadaLawki(s, {uefa})` | obsada ławki wg regulaminu (`regulaminLawki`) | — |
| `personelKlubu(s, klubId)` | personel dowolnego klubu, także AI | — |

## Tester

Instrukcje uruchomienia są w `scripts/sztab/README.md`.

## Rozbudowa #1153 (obsada v2)
- 37 ról (15 nowych: asystent bramkarzy, II trener przygotowania, analityk danych, trener indywidualny, SFG, rozwoju,
  ortopeda, kucharz, team manager, kierowca, analityk rynku, trener bramkarzy akademii, spiker, organizator meczu,
  ochrona dzieci); hierarchia `PRZELOZONY`/`glebokosc`, tytuły „I/II asystent”, „skaut zagraniczny” (`tytulOsoby`).
- `obsada.ts` — liczebność wg szczebla, wymogi z podręczników licencyjnych (Ekstraklasa 2026/27 P.04–P.25, I/II liga),
  `zasadyZastepstwa` (10 dni na wakat, 60 dni choroby, 30 dni trenera tylko przez I asystenta; UEFA 60 dni).
- `etaty.ts` — widełki sztabu sportowego (Ekstraklasa 25–40 … klasa B 0–3), limity etatów na rolę, pułap płac.
- `wplyw.ts` — mierzalny wpływ z malejącymi zwrotami (`premieEtatow`, `efektyPersonelu`), chemia sztab–trener, hak akademii.
- `zycieRozbudowa.ts` — staże, wakaty i kary Komisji Licencyjnej, „trener w protokole”, ankieta szatni, decyzje.
- `smaczki.ts` — smaczki ról i biografii; `akademiaKadra.ts` — trenerzy grup młodzieżowych (#1157 A, etap 2 — patrz STAN).
- Migracja: `stanPersonelu` → `rozbudujObsade` (wersja 1 → 2, zachowuje osoby). Tester: `scripts/sztab-rozbudowa/`.
