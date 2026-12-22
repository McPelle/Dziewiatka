# Raport sesji 3 — hala i plaża (futsal, piłka plażowa)

Każdy punkt: zrobione / źródło / co jest modelem / ryzyka / commit.

## H8 — kontrola formatu play-off i finałów
- **Zrobione:** walidator formatu `kontrolaFormatu.ts` (play-off, Superpuchar, baraże, MP plażowe, Puchar Polski), FORMATY_FP, sekcja parytetu 100 — 20 rozgrywek finałowych i 10 pucharów bez naruszeń w obu światach.
- **Źródło:** regulamin Futsal Ekstraklasy 2024/25 i kolejne art. 4.2; PZPN II/24, II/25, II/29 z 11.08.2025; PZPN II/29 z 19.02.2026; FIFA Futsal LotG 2025/26 Law 10; FIFA Beach Soccer LotG 2024/25 Law 10.
- **Model gry:** brak nowych elementów modelu (sprawdzenie istniejących).
- **Ryzyka:** regulamin FE na 2026/27 mógł się zmienić — gra stosuje tekst jednolity z 28.08.2024; liczba karnych (Law 10.3: 5 na drużynę) — wynik karnych to model (3–5 trafień).
- **Commit:** commit z kodem punktu w tytule

## H9 — puchary ZPN w futsalu
- **Zrobione:** zdobywcyZPN(), nazwaPucharuZPN(), wpis do gabloty/raportu po finale ZPN, lista w zakładce (puchar futsalu), test w sekcji 100.
- **Źródło:** PZPN II/29 z 11.08.2025 — etap I w ZPN, 16 zdobywców.
- **Model gry:** format pucharów ZPN (8 drużyn, 3 rundy, terminy) — bez zmian, model z 2.1.17.
- **Ryzyka:** regulaminy 16 ZPN nieznane — format wojewódzki może się różnić (więcej rund, turnieje); brak zmian losu.
- **Commit:** commit z kodem punktu w tytule
