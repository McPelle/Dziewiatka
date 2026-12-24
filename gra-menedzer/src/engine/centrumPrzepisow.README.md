# Centrum przepisów sezonu (P120, 2.1.18) — `centrumPrzepisow.ts`

KROK 0 — organy i źródła (tylko w kodzie, pole `zrodlo`; w UI nigdy):
* **IFAB** — Laws of the Game 2026/27, zmiany z 28.04.2026 (theifab.com/law-changes/latest): Law 5.3 (minuta poza boiskiem),
  Law 15.2 / 16.2 (odliczanie 5 s), protokół VAR (druga żółta, pomyłka co do osoby); „tylko kapitan” — obowiązek od 1.07.2027.
* **PZPN** — Przepisy Gry 2026/27 art. 3 pkt 3 (tylko kapitan); uchwała V/66 (Pro Junior System 2026/27); podręczniki
  licencyjne 2026/27 (VI/133, I/5 i dalsze); Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 (VI/78) art. 3 ust. 4 (delegaci).
* **Podkarpacki ZPN** — Regulamin Rozgrywek 2026/27 zał. 15 pkt 1, komunikat z 17.07.2026 (V liga od 2027/28).

Treść przepisów wzięta z modułów, które ich już używają (`przepisyGry2026.ts`, `przepisyIfab/README.md`, `przepisyPzpn/*`,
`mlodziezowiec20/*`) — moduł nie dodaje reguł. Parytet 96 sprawdza, że każda pozycja ma plik i funkcję w silniku, a opisy
zgadzają się z jego liczbami (1 minuta, 5 sekund, rocznik PJS, sezon reformy). Zmiany wcześniejszych sezonów (np. Law 14.2 —
podwójne dotknięcie, 2025/26) nie są pokazywane jako „nowe”. Ekran: `ui/przepisy/PrzepisyPzpn.tsx` (sekcja na górze),
ten sam w „Więcej” menedżera i w „Świecie” kariery zawodnika.
