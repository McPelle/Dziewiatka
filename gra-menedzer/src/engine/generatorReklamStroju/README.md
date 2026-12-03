# Generator reklam na strojach (`src/engine/generatorReklamStroju/`)

Wszystkie umowy sponsorskie klubu (np. 17) rozmieszczone na mecz: TOP sponsorzy na koszulkę wg ważności umowy i miejsc
dozwolonych w rozgrywkach TEGO meczu, reszta → stadion (nazwa stadionu, nazwa trybuny, bandy LED, banery, ścianka, tablica
wyników, tunel, tablice przy ławkach) i program meczowy. Kolejność: pierś = sponsor główny → miejsca wykupione w umowie
(rękaw/plecy/spodenki) → wolne miejsca wg wartości (najpierw kluczowi: techniczny, stadionowy) → stadion wg typu umowy i
infrastruktury (telebim, pojemność, szczebel).

## API
| funkcja | opis |
|---|---|
| `reklamyStroju(s, mecz, klubId)` | `{ rozgrywki, zasady, naKoszulce (do malujProjekt), ekspozycja[], utraceni[], zablokowani[], konflikty[] }` |
| `zasadyReklam(r)` | dozwolone miejsca, limity cm², max logotypów przód/tył, stadion (bandy/ścianka/„czysty”), źródła |
| `rozmiescUmowy(lista, zasady, klub?)` | samo rozmieszczenie |
| `umowyKlubu(s, klub)` | klub gracza: aktywne `s.sponsorzy`; AI: deterministycznie z nazwy (fikcyjne marki z gry) |
| `mnoznikOferty(s, typ)` | wpływ miejsca ekspozycji na wartość nowej umowy (hak w `sezon.ts` → `ofertySponsorow`) |
| `prawoReklamy(nazwa)` | tytoń / alkohol >0,0% zablokowane; browar → wariant „0,0%” |

UI: `src/ui/sponsorzyStroju.ts` (fasada — wersja ligowa), `src/ui/naszywkiObraz.ts` → `strojMeczu`, `Sponsorzy.tsx`
(„📍 gdzie eksponowany” przy każdym sponsorze, panel ekspozycji, wycena ×), `Stroje.tsx` (podgląd ligowa / pucharowa / UEFA).

## Rozgrywka → dozwolone reklamy → źródło
| rozgrywki | koszulka klubu | stadion | źródło (pewność) |
|---|---|---|---|
| PKO BP Ekstraklasa | pierś, lewy rękaw, plecy (nad nazwiskiem i pod numerem, max 2), spodenki (lewa nogawka) | bandy, ścianka | Regulamin Ekstraklasy 2026/27 + limity Podręcznika PZPN (NV — regulamin strojów niepubliczny) |
| Betclic 1. Liga | pierś ≤350 cm² (max 3), lewy rękaw ≤64, plecy pod numerem, kark, spodenki ≤200; **nad nazwiskiem = sponsor rozgrywek** | LED 25/45 min dla PZPN | Podręcznik marketingowy 2025/26 (V) |
| Betclic 2./3. Liga | pierś, lewy rękaw, plecy (max 2), spodenki | jw. | Podręcznik 2025/26 (V) |
| IV liga i niżej (ZPN) | wszystkie 6 miejsc, bez limitów — tylko prawo | bandy, ścianka (ścianka do kl. okręgowej) | Uchwała IX/140, u.w.t.p.a. (V) |
| STS Puchar Polski | pierś, plecy, spodenki — **lewy rękaw zajmuje logo PP** | od 1/4 stadion „czysty” (PZPN) — sponsorzy w programie | PP 2012/13 prawa marketingowe, Regulamin PP 2026/27 (V2) |
| Superpuchar Polski | jak liga PZPN | powierzchnie organizatora | Regulamin PP 2026/27 (NV) |
| LM/LE/LK | **tylko pierś ≤200 cm² i lewy rękaw ≤100 cm² (≤12 cm)**, sponsor z koszulki krajowej; spodenki/getry bez reklam | od fazy ligowej czysty (partnerzy UEFA) | UEFA Eq. Reg. 2026 art. 26.01, 28 (V) |
| reprezentacje | **zakaz reklam** | PZPN/UEFA | UEFA Eq. Reg. art. 26.02 (V) |
| sparing | wszystko — tylko prawo | wszystko | u.w.t.p.a., ustawa tytoniowa (V) |
| każde | zakaz tytoniu; alkohol tylko piwo 0,0%; bukmacher tylko z zezwoleniem MF (gra: marki fikcyjne) | — | u.w.t.p.a. art. 13¹, ustawa tytoniowa art. 8, ustawa o grach hazardowych art. 29/29a |

URL wszystkich źródeł: `src/engine/generatorNaszywek/zrodla.ts` (`ZRODLA`).

## Wartość ekspozycji (wycena.ts)
Waga miejsca (pierś 1, rękaw 0,35, plecy 0,3, spodenki 0,2, nazwa stadionu 0,6, LED 0,25, … program 0,04). Oferty gracza:
miejsce niedostępne w regulaminie ligi ×0,6; plecy w 1. Lidze ×0,92; **klauzula UEFA** (plecy/spodenki gdy klub gra w
pucharach) ×0,9 — sponsor dostaje bandy/program zastępczo (`utraceni` w `reklamyStroju`); konflikt branżowy ze sponsorem
tytularnym ×0,9 (bukmacher) / ×0,95. Wpływa tylko na nowe oferty dla klubu gracza (kluby AI bez zmian — brak dryfu ekonomii).

## Tester
`npx tsx scripts/naszywki/tester.ts reklamy` — 17 umów na każdym szczeblu i w każdych rozgrywkach: liczba reklam ≤ regulamin,
limity przód/tył, każda umowa ma miejsce ekspozycji, nadmiar na stadionie/programie, prawo (browar 0,0%, gorzelnia zablokowana).
