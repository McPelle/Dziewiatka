# dyscyplinaRealia — łatka 2.1.21 (lista 150: P23, P25, P26, P27, P28)

Jeden kod dla obu karier (menedżer, zawodnik) i obu silników meczu (na żywo, symulacja). Źródła — `zrodla.ts`
(w grze nie są pokazywane).

| Punkt | Co | Gdzie | Źródło | Pewne |
|---|---|---|---|---|
| P23 | Seria karnych: dwa rzuty monetą — bramka (sędzia; bezpieczeństwo przy sektorze gości), potem kolejność (kapitan, który wygra, decyduje) | `kapitanowie/index.ts` `losowanieKarnych`, relacja w `meczNaZywo.ts` (startKarnych), PP symulowany (`puchar.ts`), `rozstrzygniecie.ts` `seriaKarnych(…, pierwszy)` | IFAB Przepis 10.2 | tak |
| P25 | Kary niewykonane: pauza za napomnienia przepada po sezonie (opłata jak za kolejną żółtą), za czerwoną przechodzi; PP — nowa edycja: tylko pauzy za czerwone (żółte z etapu ZPN anulowane po awansie na szczebel centralny); liczniki liga / PP / UEFA w profilu | `kasowanie.ts`, `sezon.ts` (koniec sezonu), `puchar.ts` (`kartki.pauzaCz`), `generatorDyscypliny` (ewidencja pochodzenia pauzy) | RD PZPN art. 20 § 3–4, art. 21 § 2–3 | tak |
| P25 | Kolejność odbywania: najpierw pauza za kartki | `kasowanie.ts` | UEFA DR art. 67 ust. 2; PZPN przyjęto tak samo | nie |
| P26 | Odwołanie: kaucja wg szczebla (trener — osoba fizyczna 350 zł), wstrzymanie wykonania (poza rygorem natychmiastowej wykonalności i pauzą z automatu), skład II instancji, uzasadnienie (art. 147); w karierze zawodnika decyduje klub (reguła: kara ≥ 2 mecze lub ≥ 30% skali kar, klub stać na kaucję) | `generatorDyscypliny/index.ts` (`wniesOdwolanie`, `decyzjaKlubuOOdwolaniu`), UI `WydzialDyscypliny.tsx` | RD PZPN art. 141, 144 § 3–6, 145, 146, 147 | tak (reguła klubu — model) |
| P27 | Po meczu za dyskryminację kibiców: PZPN — 1. naruszenie kara pieniężna (min. 5 000 zł, już w 1.17), 2. w ciągu 2 sezonów — 3 pkt ujemne i mecz bez publiczności, 3.+ — 6 pkt; UEFA — kara pieniężna i częściowe zamknięcie (u siebie) albo zakaz biletów na wyjazd, recydywa w 2 lata — mecz bez publiczności | `dyskryminacja.ts`, `generatorDyscypliny` (kibice), `trybunyKibicow/uefa.ts`, `generatorPucharowEuropejskich/gra.ts` | RD PZPN art. 67 § 1–2; UEFA DR 2024 art. 14 ust. 2–3, art. 25 | wymiar PZPN i kwota UEFA — model |
| P28 | Pomyłka co do osoby (nagranie) — kara z automatu anulowana, ukarany sprawca; czyn na czerwoną niedostrzeżony przez sędziego — kara 2 mecze | `wideo.ts`, `generatorDyscypliny` (wykluczenie, zawodnicy) | RD PZPN art. 48, art. 49 | częstość i wymiar — model |

## Model gry (bez przepisu)
- Częstość: pomyłka co do osoby 3% wykluczeń klubu gracza, czyn niedostrzeżony 1% meczów klubu gracza.
- Okres recydywy w PZPN: 2 sezony (jak UEFA DR art. 25 — RD nie podaje okresu dla „drugiego naruszenia”).
- **Kara za symulację dowiedzioną po meczu — nie dodana.** Symulacja to przewinienie na napomnienie; art. 49 RD obejmuje
  tylko czyny na czerwoną kartkę. Nie znaleziono przepisu PZPN ani Komisji Ligi o karaniu symulacji po meczu.
- Realne kluby AI nie dostają punktów ujemnych z modelu (jak przy walkowerach) — tylko kluby generowane i klub gracza.
