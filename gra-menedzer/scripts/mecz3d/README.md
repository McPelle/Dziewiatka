# Laboratorium meczu 3D

Program bez grafiki, który rozgrywa mecze przez **prawdziwy silnik** (`engine/meczNaZywo`) i **nowy rdzeń 3D**
(`src/ui/mecz3d`: fizyka piłki i ciał, AI bez piłki, odgrywacz minuty). Porównuje statystyki z oficjalnymi wzorcami i sprawdza
parytet z silnikiem. Służy do kalibracji fizyki, AI i ruchu. Architektura: `docs/ARCHITEKTURA_MECZ3D.md`.

```bash
cd gra-menedzer
npx tsx scripts/mecz3d/laboratorium.ts --mecze 200            # Ekstraklasa, tryb pełny (minuta = 60 s gry), ~3 s/mecz
npx tsx scripts/mecz3d/laboratorium.ts --mecze 1000 --json lab.json --ziarno 7
npx tsx scripts/mecz3d/laboratorium.ts --tryb skrot --mecze 50 # tryb meczu z grą (zegar przyspieszony)
npx tsx scripts/mecz3d/kontrole.ts                             # kontrole parytetu (też w parytecie trybów, sekcje 140–143)
```

Kod wyjścia jest różny od 0, gdy parytet 3D z silnikiem się nie zgadza (gole i strzały co do minuty), któraś minuta zawiśnie
albo murawa wyjdzie poza normy FIFA.

## Wzorce (KROK 0, oficjalne źródła)

| klucz | wzorzec | źródło |
|---|---|---|
| gole, strzały, celne, podania, celność, faule, rożne, spalone, kartki, karne | Ekstraklasa 2024/25 (306 meczów) | **[EK]** https://www.ekstraklasa.org/statystyki/?tab=team&season=2024-2025 (sumy drużyn ÷ mecze, przeliczone z danych oficjalnych) |
| żółte kartki (od 23.12) | Ekstraklasa 2025/26 — ostatni pełny sezon, jedna norma z laboratorium sesji 6 | **[EK 2025/26]** https://www.ekstraklasa.org/statystyki/?tab=team&season=2025-2026 — 3,97 / mecz |
| mecze z posiadaniem > 60%, dystans zawodnika, sprinty, prędkość maks. | MŚ 2022 (64 mecze, dane TRACAB) | **[FIFA]** https://www.fifatrainingcentre.com/en/fwc2022/post-match-summaries/post-match-summary-reports.php (przeliczone z raportów pomeczowych) |
| dystans > 20 km/h | MŚ 2022: 9001 m na drużynę bez bramkarza → ok. 900 m na zawodnika | **[FIFA-F]** https://fifatrainingcentre.com/en/fwc2022/physical-analysis/what-distances-did-teams-cover.php |
| najwyższa prędkość ≤ 37,6 km/h | LM 2023/24 (Adeyemi) | raport techniczny UEFA LM 2023/24 |
| strzał p95 ≤ 112 km/h | maks. uderzenie podbiciem w testach | **[TEST]** Sporis i in., JSSM 2007 Suppl. 10; Rađa i in., PLoS One 2019 (meczowych pomiarów oficjalnych brak) |
| murawa: odbicie 0,60–1,00 m, toczenie 4–10 m | wymagania „Quality” | **[FQP]** FIFA Quality Programme for Football Turf, Test Manual I i II (2024) |

Tolerancje są szerokie, bo ligi, sezony i definicje zdarzeń (np. „posiadanie” FIFA bez czasu „w walce”) się różnią.
Tolerancje to **MODEL** oceny, a nie fakt.

## Co laboratorium mierzy, a co należy do silnika

* **Rdzeń 3D (ta sesja):**
  * podania i ich celność (podania obiegowe AI plus zagrania z sekwencji, przechwyty);
  * posiadanie z czasu przy piłce;
  * dystans, bieg > 20 km/h, sprinty i prędkość maksymalna zawodników;
  * prędkość strzałów;
  * odbicie i toczenie piłki;
  * czas piłki w grze.
* **Silnik meczu (wspólny, kalibracja `engine/kalibracja.ts`):** gole, strzały, celne, faule, rożne, spalone, kartki, karne,
  posiadanie. Rdzeń 3D pokazuje je 1:1. Odchylenia od wzorca laboratorium zgłasza w raporcie sesji (`RAPORT_SESJA4.md`),
  ale ich nie zmienia, bo kalibracja silnika jest wspólna dla wszystkich trybów i agentów.

## Parametry modelu (MODEL) i ich kalibracja

| parametr | wartość | plik | skalibrowane do |
|---|---|---|---|
| opór toczenia (× g) | naturalna 0,078, sztuczna 0,068 (mokro × 0,72, śnieg × 2,2, mróz × 0,85, zużycie do +35%) | `rdzen/stale.ts` | toczenie z rampy FIFA 4–10 m (wynik: 6,5 / 7,3 m) |
| restytucja murawy | naturalna 0,62, sztuczna 0,66 (mokro −0,05, mróz +0,06, śnieg −0,1) | `rdzen/stale.ts` | odbicie z 2 m FIFA 0,60–1,00 m (wynik: 0,71 / 0,81 m) |
| C_d, C_L | 0,47 → 0,27 (kryzys oporu przy ok. 11 m/s), C_L = min(0,35; 1,05·S) | `rdzen/stale.ts` | literatura (Goff i Carré 2009, Asai 2007) |
| prędkość / przyspieszenie zawodnika | 7,2–9,7 m/s, 3,4–5,6 m/s² (atrybuty 30–95) | `rdzen/stale.ts`, `rdzen/ciala.ts` | prędkość maks. średnio 31,3 km/h, najwyżej ≤ 37,6 km/h |
| tempo dojścia na pozycję, korekty ustawienia | progi 0,25 / 2,2 / 6 / 15 m, korekty ±1,2 m co ok. 9 s | `rdzen/ai.ts` | dystans 10,4 km, > 20 km/h ok. 900 m, sprinty ok. 48 |
| prędkość strzału | v_silnik × 31/34 | `rdzen/odgrywacz.ts` | 34 m/s z silnika ↦ 112 km/h (górna granica testów) |
| piłka w grze | 60% minuty (tryb pełny) | `rdzen/odgrywacz.ts` | podania ok. 814 na mecz |
| czas przerw przed stałymi fragmentami | rożny 28 s, wolny 30 s, aut 14 s, gol 55 s itd. | `rdzen/odgrywacz.ts` | czas piłki w grze ok. 50–58 min |
| zasięg przyjęcia | 2,0 m piłka niska, 1,3 m wysoka | `rdzen/odgrywacz.ts` | brak zgubionych podań przez geometrię |

## Wynik kalibracji (22.12.2026, Ekstraklasa, tryb pełny)

Pełna tabela: `scripts/regresja/RAPORT_SESJA4.md`. Parytet: 0 minut bez zgodności goli i strzałów, posiadanie 3D różni się od
silnika średnio o ok. 2 punkty procentowe, 0 zawieszonych minut.

## Podziękowania (biblioteki ruchu, gdy potok ruchu trafi do gry)

„The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.”
Pełna lista licencji: `docs/ARCHITEKTURA_MECZ3D.md`, sekcja 5.
