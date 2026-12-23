# Wyszukiwarka i zapisane filtry skautingu (P116, 2.1.18) — `wyszukiwarka.ts`

KROK 0 — źródła: brak przepisów; tylko odczyt świata gry (zawodnicy, kluby, kadra sędziowska `s.sedziowie`, ligi).

* `szukaj(s, tekst, filtry)` — zawodnik / klub (nazwa, miasto) / sędzia (główny, VAR, asystent, regionalny) / liga; bez polskich
  znaków; filtry zawodnika z danych publicznych: pozycja (kategoria lub szczegółowa), wiek, szczebel, bez klubu, umowa do
  końca sezonu. **Bez OVR i potencjału** (te zna tylko skaut — filtr misji skauta), żeby wyszukiwarka nie ujawniała liczb.
* Zapisane filtry misji skauta: `StanGry.filtrySkauta` (max 10, kopia filtra; stare zapisy bez pola) — `ui/SkautPanel.tsx`.
* UI: `ui/Wyszukiwarka.tsx` — kafel „🔎 Szukaj” w „Więcej” menedżera i w „Świecie” kariery zawodnika (kopia stanu do
  odczytu); zawodnik → profil. Parytet 94.
