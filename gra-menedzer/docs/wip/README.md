# Niedokończona praca sesji 2 (WIP — niewłączać bez weryfikacji)

Zapisane jako łatki przy postoju (25.12.2026), żeby nie przepadły razem z kontenerem. Kod gry na gałęzi bez zmian.
Nałożenie: `git am docs/wip/<plik>.patch` na bazie wskazanej niżej (albo `git apply --3way`).

| Plik | Baza | Stan |
|---|---|---|
| sesja2-wip-niedziela-baraze.patch | 54e324ed3 | WIP: sekcja 353 (data rośnie o 1 dzień) nieuruchomiona; znikająca niedziela tylko zdiagnozowana (przebudowa tygodnia ~1–2 dni, zmienia wyniki); baraże ZPN (3 województwa) ✓, poprawka „wicemistrz bez licencji” w sezon.ts, IV liga bez licencji ✗ (los?), blok B sekcji 351 ✗ (niesprawdzone, czy na bazie); strażnicy i 4 kariery nieuruchomione |
| sesja2-wip-p106-selekcjoner.patch | 894cc92dd lub nowsza sesja2-2118 | P106 rozmowa z selekcjonerem i wspólna reguła powołań: sekcja 360 KOD 0 (20 ✓), strażnicy zieloni, 4 kariery 3/4 bez różnic (halaPlaza niepoliczona); numery ustępów FIFA RSTP do sprawdzenia z aktualnym tekstem |

Włączone do 2.2.0 (29.12.2026, testy zielone): sesja2-wip-niedziela-baraze.patch (sekcje 351 i 353), s3-h25.patch (sekcja 100).
