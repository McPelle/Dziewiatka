# Porównanie zawodników (P115, 2.1.18) — `porownanieZawodnikow.ts`

KROK 0 — źródła: brak przepisów; tylko odczyt danych gry. Atrybuty — grupy umiejętności (`atrybuty.ts`), statystyki —
`statystykiLigowe` (sezon, wszystkie rozgrywki), wycena — `swiat.wartosc` (ten sam szacunek co w profilu), kontrakt i pensja.

* Wiedza jak w reszcie gry: własny klub (i sam zawodnik w karierze zawodnika) — dokładnie; obcy — tylko z raportu skauta
  (OVR i potencjał jako przedział, profil umiejętności po ≥ 2 obserwacjach albo przy przedziale ≤ 8 — reguła pajęczyny
  z `ui/SkautPanel.tsx`, szacunek pensji); bez raportu — „?”. Nieznana wartość nie wygrywa porównania.
* Na 90 minut od 90 rozegranych minut w sezonie (mniej — „—”). Najwyżej 3 zawodników.
* UI: `ui/PorownanieZawodnikow.tsx` — „⚖ Porównaj” w profilu zawodnika (kadra, transfery, tabela, przegląd lig…) i w skautingu,
  pasek „Do porównania”, arkusz z tabelą. Lista czyszczona przy nowej grze / wczytaniu (`resetModulow`). Parytet 93.
