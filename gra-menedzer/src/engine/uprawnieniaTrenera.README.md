# Uprawnienia trenera (P112, 2.1.18) — `uprawnieniaTrenera.ts`

KROK 0 — organ i źródło: **PZPN — „System licencyjny dla klubów I ligi — sezon 2025/2026 i następne”** (Podręcznik licencyjny,
pzpn.pl, przeczytany 22.12.2026, s. 90–92):
* **P.08 (A)** — trener pierwszego zespołu: Licencja trenera UEFA PRO, rejestracja w Centralnym systemie rejestracji licencji
  trenerskich PZPN (Extranet);
* **P.09 (A)** — pierwszy asystent trenera pierwszego zespołu: ważna licencja co najmniej UEFA A;
* **P.21 (B)** — obowiązek zastępstwa: funkcję powierza się osobie z uprawnieniami w ciągu maks. **10 dni** (trener i asystent —
  zgłoszenie min. 24 h przed meczem); przy chorobie lub wypadku przejściowe powierzenie funkcji do **60 dni**, a dla trenera
  pierwszego zespołu najwyżej **30 dni** — i zastępuje go jedynie pierwszy asystent.

W grze:
* **Blokada pracy wyżej bez licencji** (już była, teraz pilnowana testem 99): oferty pracy menedżera (`ofertyPracy.ts:
  licencjaPozwala`), oferty dla trenera bez pracy (`karuzelaTrenerska/bezPracy.ts: warunekLicencji`), objęcie klubu przez
  byłego zawodnika (`koniecKariery/przejscie.ts: mozeObjac`).
* **I liga — termin P.21** (`licencje.ts: tydzienLicencji`): po utracie zgodności (awans, wygaśnięcie licencji) 10 dni na
  powierzenie funkcji osobie z uprawnieniami (w grze: asystent z licencją wpisany jako trener w protokole — mechanizm
  `personel.figurant` z generatorSztabu); po terminie sankcja za każdy mecz (wysokość kary — model gry). Kurs w toku nie
  zwalnia z wymogu (źródło nie zna takiego wyjątku). Pole `StanGry.brakLicencji` (stare zapisy bez pola).
* **Trener tymczasowy pierwszego zespołu** (`karuzelaTrenerska/tymczasowi.ts`, `bezPracy.ts`): poprawione z 60 na 30 dni (P.21).

Luki (nie zrobione bez źródła):
* Podręczniki Ekstraklasy, II i III ligi nie zostały przeczytane — tam zostają dotychczasowe zasady gry (zgoda warunkowa,
  kary co 4 kolejki — model).
* Uchwały PZPN o licencjach trenerskich z wyjątkiem „trener w trakcie kursu może prowadzić drużynę” nie znaleziono (Konwencja
  Trenerska PZPN V/64 — tekst o wyjątkach nieodczytany) — prowadzenie warunkowe w trakcie kursu na niższych szczeblach to
  MODEL GRY (`licencje.ts`), nie przepis.
