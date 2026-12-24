# Roczna aktualizacja świata (sesja 7, P119 + #78)

Moduł wnosi do gry zmiany prawdziwego świata: transfery w trakcie sezonu, nazwy lig i klubów, przepisy nowego sezonu. Zmiany przychodzą w numerowanych paczkach (`paczki.ts`). Ta sama funkcja `zastosujPaczkiSwiata` działa w dwóch miejscach:
- na końcu tworzenia świata (`engine/swiat.ts`, `nowaGraEtapami`), dla nowej gry w obu trybach kariery;
- przy wczytaniu zapisu (`ui/zapis.ts`, krok migracji „aktualizacja świata”). Błąd migracji nie gubi zapisu (SIL-004).

## Zasady
- **Każda zmiana ma źródło** z listy `zrodla` paczki: organ, tytuł, adres https i data. Zmiana bez źródła jest pomijana i trafia do raportu.
- **Źródła tylko oficjalne lub dozwolone.** Są to komunikaty klubów, związków i spółek ligowych, uchwały PZPN, regulaminy UEFA i IFAB Laws of the Game. Nie są źródłem portale plotkarskie, Facebook, Instagram ani wyniki Google. Strony nie są pobierane z obchodzeniem blokad.
- **Gdzie nie ma źródła, nic nie zmieniamy.** Brak trafia do listy `luki` paczki, a stamtąd do raportu sesji.
- **Klub gracza paczka omija:** jego kadrę i nazwę prowadzi gracz. Zmiana trafia wtedy do pominiętych z powodem.
- **Świat gry może pójść inną drogą,** na przykład zawodnik został już sprzedany w grze. Wtedy zmiana jest pomijana z powodem i nic nie jest wymuszane.
- **Zmiana czeka na swój czas.** Zmiana z `odSezonu` wchodzi dopiero w tym sezonie gry, a transfer z prawdziwą datą (`data`, dzień potwierdzenia w oknie PZPN) dopiero w tym dniu gry. Do tego czasu leży w `StanGry.aktualizacjaSwiata.oczekujace`. Sprawdzają ją: wczytanie zapisu, hak tygodnia (`sezon.ts`, `tydzien`) i przełom sezonu (`nowySezon`, po zmianie sezonu) przez `zmianySwiataNaDzis`. Nowa gra zaczynająca się latem 2026 nie dostaje więc od razu transferów z lutego 2027.
- **Idempotencja.** `StanGry.aktualizacjaSwiata.paczka` pamięta ostatnią zastosowaną paczkę. Zaległe paczki wchodzą raz. Zapis z paczką po wczytaniu jest identyczny.
- **Dla gracza** wiadomość pojawia się w skrzynce tylko wtedy, gdy coś się zmieniło w jego świecie (`wiadomoscAktualizacji`).

## Stan (paczka 1, 22.12.2026)
Paczka nie zawiera żadnych zmian. Okno zimowe lig zawodowych (1–25 lutego 2027) jeszcze się nie otworzyło. Skład lig 2027/28 nie jest rozstrzygnięty. Przepisy i regulaminy na 2027/28 (IFAB, UEFA, PZPN) nie są opublikowane. Lista luk jest w `paczki.ts` i w `scripts/regresja/RAPORT_SESJA7.md`.

## Jak dodać paczkę
1. Dopisz w `paczki.ts` paczkę z kolejnym numerem, datą stanu i źródłami.
2. Każda zmiana podaje `zrodlo` (id z listy źródeł), a przy zmianach od nowego sezonu także `odSezonu`.
3. Uruchom tester parytetu, sekcję 215: `npx tsx scripts/parytet-trybow/tester.ts --tylko 215`.
