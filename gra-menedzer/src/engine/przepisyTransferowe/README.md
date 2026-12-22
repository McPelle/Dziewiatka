# przepisyTransferowe (2.1.18) — badania, płatności warunkowe, agenci, umowy wstępne, rozwiązanie z ważnej przyczyny

Wspólny moduł dla **obu trybów kariery** (menedżer symulowany/grany, zawodnik symulowany/grany) i **wszystkich klubów AI**:
jedna reguła, jeden los (`los.ts`: ziarno świata + klucz sprawy), różni się tylko to, kto podejmuje decyzję
(menedżer — klub gracza; zawodnik kariery — strona zawodnika; AI — reszta świata).

## KROK 0 — organ i przepis (stan weryfikacji)

| Punkt | Organ / akt | Przepis | Stan |
|---|---|---|---|
| P54 badania | FIFA — Regulations on the Status and Transfer of Players (RSTP) | art. 18 ust. 4: ważność umowy nie może zależeć od pozytywnych badań lekarskich ani od przyznania zezwolenia na pracę | zweryfikowane (treść znana z RSTP; wniosek: badania przed podpisem) |
| P67 płatności warunkowe | FIFA RSTP / FIFA Clearing House Regulations | RSTP nie reguluje treści warunków między klubami (praktyka rynku); rozliczenie przez Clearing House przy transferach międzynarodowych | **do weryfikacji**: numer artykułu Clearing House Regulations — w kodzie bez numeru |
| P71 agenci | FIFA Football Agent Regulations (FFAR, od 1.10.2023) + regulamin agentów piłkarskich PZPN | art. 15 FFAR: limity 5% / 3% (powyżej 200 000 USD rocznie), podwójna reprezentacja 10% / 6%, klub zwalniający do 10% kwoty; zakaz reprezentowania zawodnika i klubu zwalniającego w jednej transakcji; wpisy na platformie agentów FIFA | limity — zweryfikowane co do wartości; **do weryfikacji**: obecny status zawieszenia limitów przez FIFA (2023/2024, okólnik po postępowaniach sądowych) i czy PZPN je stosuje; numery artykułów poza art. 15 — bez numerów w kodzie |
| P72 umowa wstępna | FIFA RSTP | art. 18 ust. 3: klub przed rozmowami musi pisemnie zawiadomić obecny klub; zawodnik może zawrzeć umowę, gdy jego kontrakt wygasł albo wygaśnie w ciągu 6 miesięcy | zweryfikowane |
| P73 rozwiązanie | FIFA RSTP | art. 14bis (≥ 2 miesięczne pensje zaległe, pisemne wezwanie, ≥ 15 dni na zapłatę), art. 15 (zawodnik uznany, < 10% oficjalnych meczów, 15 dni po ostatnim meczu sezonu, bez sankcji sportowych), art. 17 (odszkodowanie) | zweryfikowane co do zasad; wysokość odszkodowania z art. 17 — **model gry** (pozostała wartość umowy, maks. jeden sezon), nie wzór FIFA |

Progi, szanse i kwoty (ryzyko badań, wysokość bonusów, częstość umów wstępnych AI) to **model gry**, nie dane.
Źródeł nie pokazujemy w UI.

## Pliki

- `badania.ts` — `wynikBadan` (zdolny / uwagi → obniżka kwoty / leczenie → przesunięcie podpisu / niezdolny → zerwanie),
  `decyzjaKlubuPoBadaniach`, `badaniaTransferuAI`. Używają: `transfery.ts` (menedżer kupuje — decyzja menedżera),
  `sezon.ts → przyjmijOferte` (AI kupuje od menedżera), `kontrakty/oferty.ts → badania` (zawodnik kariery),
  `generatorRynku` (licytacje, `transferRynkuAI`), `kadryLimity/ai.ts` (wyprzedaż).
- `warunkowe.ts` — bonusy: występy, awans kupującego, gole w sezonie, powołanie do reprezentacji; rejestr `rynekGen.bon`,
  wypłata automatyczna z księgowaniem (`ksieguj`, kategoria „transfery”) po obu stronach. AI–AI, sprzedaż przez menedżera
  (oferta z bonusem), transfer zawodnika kariery.
- `agenci.ts` — `konfliktReprezentacji` (zakaz zawodnik + klub zwalniający), `wpisPlatformy` (rejestr wynagrodzeń agentów,
  `s.przepisyTr.plat`). Limity stawek — `generatorRynku/agenciFifa.ts` (bez zmian).
- `umowaWstepna.ts` — `ostatniePolRoku`, `zapiszUmoweWstepna` (+ zawiadomienie obecnego klubu), `wstepneKlubowAI`
  (raz na kolejkę), `realizujWstepnaInnegoKlubu` (1 lipca; z `transfery.ts → realizujUmowyWstepne`). Zawodnik kariery:
  oferta „wolny” z flagą `wstepna` w `kontrakty/oferty.ts`.
- `rozwiazanie.ts` — 14bis (`wezwijDoZaplaty`, `terminWezwaniaMinal`; wniosek do izby w `kontrakty/spory.ts`), art. 15
  (`art15KoniecSezonu` — wszystkie kluby; zawodnik kariery dostaje 15 dni na decyzję: spór „sportowa”), art. 17
  (`odszkodowanieArt17`, `zaplacOdszkodowanie` przy rozwiązaniu z winy klubu), `zaleglosciKlubowAI`.
- `index.ts` — `dzienPrzepisowTr` (z `generatorRynku → dzienRynku`, raz na kolejkę).

Kontrola: `scripts/parytet-trybow/tester.ts --tylko 84`.
