# przepisyTransferowe (2.1.18–2.1.20) — badania, płatności warunkowe, agenci, umowy wstępne, rozwiązanie z ważnej przyczyny

Wspólny moduł dla **obu trybów kariery** (menedżer symulowany/grany, zawodnik symulowany/grany) i **wszystkich klubów AI**:
jedna reguła, jeden los (`los.ts`: ziarno świata + klucz sprawy), różni się tylko to, kto podejmuje decyzję
(menedżer — klub gracza; zawodnik kariery — strona zawodnika; AI — reszta świata).

## KROK 0 — organ i przepis (stan weryfikacji)

| Punkt | Organ / akt | Przepis | Stan |
|---|---|---|---|
| P54 badania | FIFA — Regulations on the Status and Transfer of Players (RSTP) | art. 18 ust. 4: ważność umowy nie może zależeć od pozytywnych badań lekarskich ani od przyznania zezwolenia na pracę | zweryfikowane (treść znana z RSTP; wniosek: badania przed podpisem) |
| P67 płatności warunkowe | FIFA RSTP / FIFA Clearing House Regulations (wyd. styczeń 2025) | RSTP nie reguluje treści warunków między klubami (praktyka rynku); rozliczenia szkoleniowe przez Clearing House: art. 6 (wyzwalacz — transfer międzynarodowy w TMS), art. 7 (transfer krajowy z kwotą), art. 11 (dowód zapłaty → rozliczenie solidarności), art. 12 (Allocation Statement), art. 13 (nowy klub płaci w 30 dni; zwłoka — 2,5% opłaty i 7 dni), art. 14 (wypłata klubom szkolącym) | zweryfikowane (PDF FIFA, 22.12.2026) |
| P71 agenci | FIFA Football Agent Regulations (FFAR, od 1.10.2023) + regulamin agentów piłkarskich PZPN | art. 15 FFAR: limity 5% / 3% (powyżej 200 000 USD rocznie), podwójna reprezentacja 10% / 6%, klub zwalniający do 10% kwoty; zakaz reprezentowania zawodnika i klubu zwalniającego w jednej transakcji; wpisy na platformie agentów FIFA | limity — zweryfikowane co do wartości; **do weryfikacji**: obecny status zawieszenia limitów przez FIFA (2023/2024, okólnik po postępowaniach sądowych) i czy PZPN je stosuje; numery artykułów poza art. 15 — bez numerów w kodzie |
| P72 umowa wstępna | FIFA RSTP | art. 18 ust. 3: klub przed rozmowami musi pisemnie zawiadomić obecny klub; zawodnik może zawrzeć umowę, gdy jego kontrakt wygasł albo wygaśnie w ciągu 6 miesięcy | zweryfikowane |
| P73 rozwiązanie | FIFA RSTP | art. 14bis (≥ 2 miesięczne pensje zaległe, pisemne wezwanie, ≥ 15 dni na zapłatę), art. 15 (zawodnik uznany, < 10% oficjalnych meczów, 15 dni po ostatnim meczu sezonu, bez sankcji sportowych), art. 17 (odszkodowanie) | zweryfikowane co do zasad; wysokość odszkodowania z art. 17 — **model gry** (pozostała wartość umowy, maks. jeden sezon), nie wzór FIFA |

| P68 sell-on (2.1.19) | — (umowa klubów, nie przepis) | praktyka rynku; wypłata przy każdej sprzedaży z kwotą; przy transferze międzynarodowym przez FIFA Clearing House | model gry: % od całej kwoty kolejnego transferu |
| P69 wymiana (2.1.19) | — (dwa transfery definitywne w jednej umowie) | badania (RSTP art. 18 ust. 4), rejestracja w oknie | wycena — model gry (`kwotaAI`) |
| P70 szkolenie (2.1.19) | FIFA RSTP + PZPN | art. 20 + zał. 4 (rekompensata za wyszkolenie), art. 21 + zał. 5 (solidarność 5%); krajowo: uchwała Zarządu PZPN V/88 (t.j. 19.08.2024; E = L × W × M) | zweryfikowane (22.12.2026): V/88 art. 1 pkt 1 i art. 2 ust. 1 — ekwiwalent dotyczy **zawodnika wolnego**, któremu wygasł kontrakt lub deklaracja gry amatora, do końca roku 24. urodzin (amortyzacja 75% / 50% / 0%); art. 2 ust. 2: nie przysługuje przy V kat. → V kat., rozwiązaniu z winy klubu i **po 12 miesiącach od wygaśnięcia umowy** (2.1.20: dodane w `ekwiwalentKrajowy`, kalendarz gry liczy sezonami); rozwiązanie z winy klubu — nie modelowane; kategorie klubów zagranicznych — szacunek po kwocie |
| P74 okno (2.1.19) | PZPN — uchwała VIII/124 o statusie zawodników (t.j. 23.10.2026) / FIFA RSTP art. 6 | § 27 ust. 1 lit. b (bez umowy i bez gry 12 miesięcy), lit. e (bramkarz przy kontuzji uprawnionego bramkarza), ust. 4 (wolny przed końcem okna letniego → do końca okna zimowego), ust. 5 (wolny przed końcem okna zimowego → do 31 marca); § 21 ust. 2 (3 kluby w sezonie, mecze w 2) | zweryfikowane (22.12.2026); gra stosuje granicę 31 marca dla każdego wolnego — **do weryfikacji**: czy ust. 4 ogranicza zawodnika wolnego od lata do końca okna zimowego, czy pierwszeństwo ma ust. 5 |
| P75 wypożyczenie (2.1.19) | FIFA RSTP art. 10 (+ PZPN III/42 — patrz `przepisyKadrowe/wypozyczenia.ts`) | wcześniejszy powrót = nowa rejestracja, tylko w oknie; opcja/obowiązek wykupu i klauzula odwołania — postanowienia umowy klubów | model gry: szanse i kwoty |
| P78 sprzedaż z potrzeby (2.1.20) | — (decyzja klubu); przymus wynika z przepisów opisanych w `nadzorFinansowy/README.md` (RSTP art. 12bis, 24; PLE pkt 12.20, 6.2.4) | klub z zaległościami, w nadzorze finansowym lub w postępowaniu sprzedaje taniej i częściej wystawia zawodników; prośba zawodnika o transfer obniża oczekiwania; klub menedżera — zarząd żąda sprzedaży | model gry: progi i mnożniki (`sprzedaz.ts`), stan nadzoru tylko czytany |
| P79 mecze z klubem macierzystym (2.1.20) | UEFA — oświadczenie z 11.04.2014 (uefa.com, „UEFA statement on integrity of competitions”); PZPN — regulamin 1., 2. i 3. Ligi 2026/27, regulamin Ekstraklasy 2023/24, uchwała VIII/124 | UEFA: postanowienie umowy, które wpływa na to, kogo klub wystawia, jest wobec UEFA nieważne; egzekwowanie podlega karze (przepisy Ligi Mistrzów i dyscyplinarne) → w pucharach UEFA wypożyczony gra zawsze. Regulaminy PZPN nie zakazują gry przeciwko klubowi macierzystemu → bez klauzuli w umowie gra | sprawdzone (22.12.2026); gra: klauzula tylko w umowie wypożyczenia, tylko w meczach ligowych; Puchar Polski bez sprawdzonego źródła — klauzula nie działa; **do weryfikacji**: zgodność takich klauzul z § 20 ust. 1 uchwały VIII/124 / RSTP art. 18bis (zakaz wpływu drugiego klubu) — brak rozstrzygnięcia PZPN; szansa na klauzulę — model gry |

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
- `odsprzedaz.ts` (P68) — `klauzuleTransferowe`: sell-on, opcja/obowiązek wykupu, odwołanie, umowa wstępna — ekran kontraktu
  zawodnika kariery i profil zawodnika u menedżera. Wypłata sell-on: `sezon.ts → wyplacOdsprzedaz` (księga), wołana też przy
  zakupie przez menedżera, wyjeździe AI za granicę i wymianie.
- `wymiana.ts` (P69) — `wartoscWWymianie`, `doplataWymiany`, `wykonajWymianeKlubow` (menedżer: `rynekTransferowy/operacje`,
  AI: `wymianyAI`, zawodnik kariery: oferta z `wym`).
- `szkolenie.ts` (P70) — `rozliczMiedzynarodowy` (wyjazd menedżera i klubów AI, rejestr `s.przepisyTr.ch`),
  `ekwiwalentKrajowy` / `zaplacEkwiwalent` (menedżer, zawodnik kariery, AI `dobierzWolnego`).
- P74 — `kadryLimity/ai.ts → dobierzWolnego` sprawdza `blokadaZmianyKlubu`; oferty zawodnika kariery: `wOknie` (zgoda w oknie
  → rejestracja po badaniach) i gorączka ofert w ostatnich dniach okna (`koncowkaOkna`).
- `wypozyczenia.ts` (P75) — `klauzuleWypozyczenia` (opcja/obowiązek wykupu + odwołanie zimą: AI, kadryLimity, zawodnik kariery),
  `odwolaniaAI`, `odwolaj`; wykup w karierze zawodnika rozlicza `rozliczWykupyAI` jak każdy klub AI.
- `sprzedaz.ts` (P78) — `potrzebaSprzedazy` (płynność + odczyt `s.nadzorFin`), `mnoznikSprzedazy` (cena wywoławcza dla menedżera,
  licytacje AI, oferty dla zawodnika kariery), `wagaSprzedazyZPotrzeby` (kto trafia na rynek), `presjaZarzaduNaSprzedaz` i
  `odrzuconaWPotrzebie` (klub menedżera: zarząd naciska, decyzja gracza).
- `macierzysty.ts` (P79) — `klauzulaMacierzystego` (każde wypożyczenie: AI, kadryLimity, zawodnik kariery, menedżer do/z klubu),
  `klauzuleMacierzystegoKolejki` (przed składem gracza i przed składami AI w `zagrajKolejke` → `s.niedostepni`),
  `zdejmijKlauzuleMacierzystego` (po meczach ligowych — puchary bez klauzuli).
- `index.ts` — `dzienPrzepisowTr` (z `generatorRynku → dzienRynku`, raz na kolejkę).

Kontrola: `scripts/parytet-trybow/tester.ts --tylko 84`.
