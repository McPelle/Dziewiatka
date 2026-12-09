# Audyt rozgrywek reprezentacji (patch 1.4)

Zakres: generator świata reprezentacji (`src/engine/generatorSwiataReprezentacji`) i generator PZPN
(`src/engine/generatorReprezentacji`). Sprawdzałem przepisy PZPN, UEFA, FIFA, CONMEBOL, CONCACAF, CAF, AFC i OFC.
Każdy fakt opiera się na co najmniej 2 źródłach. Źródła są wyłącznie w `zrodla.ts` i w komentarzach, nie ma ich w UI.

Statusy: **NAPR** — naprawione w kodzie, **ZAŁ** — świadome założenie, **NIE** — nie da się (brak danych).

## Kat. A (seniorzy)

| # | Rozbieżność | Stan przed | Przepis | Status |
|---|---|---|---|---|
| 1 | Tabele eliminacji MŚ (wszystkie konfederacje) | najpierw mecze bezpośrednie | regulamin eliminacji FIFA: pkt → bilans → bramki → mecze bezpośrednie | NAPR (świat + tabela `EL_MS` w generatorze PZPN) |
| 2 | Tabele Copa América, Złotego Pucharu i Ligi Narodów CONCACAF | jak w UEFA | bilans bramek przed meczami bezpośrednimi | NAPR (`k: "b"`, `KONF_BILANS`) |
| 3 | Kryteria UEFA | mecze bezpośrednie liczone jednorazowo | mecze bezpośrednie stosowane ponownie wobec drużyn nadal równych, potem bilans, bramki, bramki wyjazdowe, zwycięstwa, zwycięstwa na wyjeździe | NAPR |
| 4 | Bramki wyjazdowe na terenie neutralnym | liczone | na terenie neutralnym nie ma wyjazdu | NAPR |
| 5 | Copa América: karne | dogrywka w każdej fazie KO | od razu rzuty karne, dogrywka tylko w finale | NAPR (`bezDg: "pozaFinalem"`) |
| 6 | Finalissima | dogrywka | od razu rzuty karne | NAPR |
| 7 | Dwumecze CONCACAF (Liga Narodów / play-in) | remis w dwumeczu → dogrywka | bramki wyjazdowe, potem dogrywka i karne | NAPR (`wyjazdowe`, `zwyciezca`) |
| 8 | Baraże CAF do MŚ | losowe pary, 2 drużyny do baraży międzykontynentalnych | rozstawienie wg rankingu FIFA, do baraży międzykontynentalnych idzie tylko zwycięzca | NAPR |
| 9 | Baraż międzykontynentalny | losowe pary | 2 rozstawione drużyny trafiają do finałów ścieżek; pozostałe są losowane; dwie drużyny z jednej konfederacji nie trafiają do tej samej ścieżki; dogrywka | NAPR |
| 10 | Eliminacje OFC | jeden turniej | R1: 4 najsłabsze (wrzesień); R2: 2 grupy po 4, jedna runda (październik–listopad); R3: półfinały i finał (marzec) | NAPR |
| 11 | Losowanie el. EURO 2028 | bez limitu podróży | zakaz nadmiernych podróży (Kazachstan, Azerbejdżan, Islandia z listami rywali) | NAPR (`UEFA_PODROZE`) |
| 12 | Gospodarze EURO 2028 w eliminacjach | ranking wg wszystkich meczów | gdy gospodarz zajmie miejsce w grupie: porównanie tylko meczów z drużynami z miejsc 1–4 | NAPR |
| 13 | Baraże EURO 2028 | losowy gospodarz | ścieżki z koszyków 1–4: półfinały 1–4 i 2–3 u wyżej rozstawionego, gospodarz finału losowany | NAPR |
| 14 | Pary zakazane UEFA | nie stosowane w Lidze Narodów (3×18), ligach el. MŚ 2030 i turniejach UEFA | pary zakazane obowiązują we wszystkich losowaniach UEFA | NAPR (`grupyZKoszykow`, domyślne `rozdziel`) |
| 15 | Kolizja sparingów z drugą rundą el. CONCACAF (rozstawieni z rundy 2 grali sparing w tym samym oknie) | błąd ujawniony przez zmiany | drużyna z meczem o stawkę w oknie nie gra sparingu | NAPR (`towarzyskieOkna`) |

## U-23 / igrzyska olimpijskie

| # | Rozbieżność | Status |
|---|---|---|
| 16 | Preolímpico 2027: rok i termin (było w roku olimpijskim) → 5–27.06.2027, Ekwador | NAPR |
| 17 | Puchar Narodów Afryki U-23 2027: Egipt, 19.11–4.12.2027 | NAPR |
| 18 | Puchar Azji U-23 2028: Japonia, 4–22.01.2028 | NAPR |
| 19 | Igrzyska 2028 (12 drużyn): UEFA 3 miejsca z ME U-21 2027, w tym jednomeczowy baraż olimpijski z dogrywką 3.07.2027 (Bačka Topola); bez drużyn brytyjskich; CONCACAF = Meksyk (pula gospodarza) | NAPR (`iopo2027`, `uefaIO`, cykl `iopo${rok}`) |

## U-21

| # | Rozbieżność | Status |
|---|---|---|
| 20 | ME U-21 2027: 16.06–3.07, terminy KO (oba generatory) | NAPR |
| 21 | Losowanie el. U-21 bez par zakazanych | NAPR |

## U-20

| # | Rozbieżność | Status |
|---|---|---|
| 22 | MŚ U-20 2027: 17.09–9.10; miejsca: AFC 5 (z Uzbekistanem), CAF 4, CONCACAF 4, CONMEBOL 4, OFC 1, UEFA 5 (z Azerbejdżanem) + 1 z baraży; finał przed 10.10 | NAPR (także cykl 2029+) |

## U-19

| # | Rozbieżność | Status |
|---|---|---|
| 23 | ME U-19 2027: 18.06–1.07; półfinały i finał z dogrywką (art. 20) | NAPR (terminy w obu generatorach, test dogrywki) |

## U-17

| # | Rozbieżność | Status |
|---|---|---|
| 24 | ME U-17: remis w KO → od razu karne (bez dogrywki); 24.05–6.06.2027 | NAPR (świat + mecze Polski U-17 w generatorze PZPN) |
| 25 | MŚ U-17 (48 drużyn): bez dogrywki; terminy KO | NAPR |

## U-15, U-16, U-18

Brak oficjalnych turniejów UEFA i FIFA. W grze tylko mecze towarzyskie. Zgodne, bez zmian. Wyjątki to turnieje
konfederacji, które istnieją naprawdę, np. mistrzostwa OFC U-16.

## Kobiety

| # | Rozbieżność | Status |
|---|---|---|
| 26 | MŚ kobiet 2027: AFC 6, CAF 4, CONCACAF 4, CONMEBOL 2 + Brazylia, OFC 1, UEFA 11 + 3 z turnieju barażowego 10 drużyn (luty 2027) | NAPR |

## Założenia i ograniczenia (ZAŁ / NIE)

- **NIE**: podział miejsc MŚ 2030 i szczegóły eliminacji UEFA 2030 nie są opublikowane. Cykl oznaczono jako orientacyjny.
- **ZAŁ**: 6. miejsce w barażu międzykontynentalnym 2030 jest nieznane. W grze trafia do finalisty baraży CAF (`zapas`).
- **NIE**: nie da się zweryfikować rzeczywistych par ćwierćfinałów Ligi Narodów 2026/27. Są losowane zgodnie z regulaminem.
- **ZAŁ**: kryteria w Lidze Narodów CONCACAF i turniejach młodzieżowych CONCACAF przyjęto jak w Złotym Pucharze, bo tekstu PDF CONCACAF nie udało się odczytać.
- **NIE**: fair play i losowanie jako ostatnie kryteria nie są modelowane, bo symulacja nie ma kartek. Rozstrzyga stabilna kolejność.
- **ZAŁ**: UEFA ma 11 miejsc na MŚ U-17, a ME U-17 liczą 8 drużyn. Pozostałe miejsca uzupełniono wg siły drużyn z eliminacji.

## Testy

`scripts/swiat-reprezentacji/tester.ts` sprawdza:
- jednostkowo: kryteria h2h i bilans, ponowne stosowanie meczów bezpośrednich, bramki wyjazdowe na terenie neutralnym, karne bez dogrywki, remis w dwumeczu rozstrzygany bramkami wyjazdowymi;
- na edycjach: podziały miejsc, daty, Preolímpico, PNA U-23 i Puchar Azji U-23, karne i dogrywki per turniej, `k: "b"`, baraż CAF i baraż międzykontynentalny, OFC, limit podróży i pary zakazane UEFA.
