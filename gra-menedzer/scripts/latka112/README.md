# Łatka 1.12 — kreatory (podgląd na żywo, kreator menedżera, napis na koszulce, zakładanie klubu, rejestracja zawodnika)

Jeden silnik dla kariery menedżera i kariery zawodnika — wszystkie zmiany są we wspólnych modułach:

| Obszar | Silnik | UI (oba tryby) |
|---|---|---|
| Podgląd 3D na żywo | `ui/stroj360/scena360.ts` (podmiana samej postaci, tekstury stroju z pamięci, `odswiez`, `cywil`) | `ui/kreator/PodgladNaZywo.tsx`, `ui/zawodnik/EdytorWygladu.tsx` |
| Napis na koszulce | `engine/napisKoszulki.ts` | `ui/zawodnik/KartaNapisu.tsx` (kreator, profil menedżera, „Mój zawodnik”), `Mecz3D`, `Stroje` |
| Rejestracja zawodnika | `engine/rejestracjaZawodnika.ts` (+ `extranet.nowaKarta`) | `ui/zawodnik/KartaRejestracji.tsx` (kreator kariery zawodnika, „Stwórz zawodnika” menedżera) |
| Zakładanie klubu | `engine/zakladanieKlubu.ts` (+ `tworzenieKlubu.walidujKlub`, `wlasnyKlub`) | `ui/KreatorKlubu.tsx` — krok „Formalności” |
| Kreator menedżera | `engine/kreatorMenedzera.ts`, `generatorUbioru/lawka.ts` (preferencje stroju) | `ui/trener/KreatorMenedzera.tsx` (z profilu trenera) |

Testy: `npx tsx scripts/latka112/tester.ts` (78 sprawdzeń), sekcja 9 w `scripts/parytet-trybow/tester.ts`.
Zrzuty: `node scripts/latka112/zrzuty.mjs <swiat.json> <katalog>` (esbuild + react-native-web, bez buildu gry).

## Źródła (sprawdzone)

- UEFA Equipment Regulations, art. 11 (nazwisko/pseudonim nad numerem; pseudonim za zgodą UEFA) — wydanie obowiązujące od 1.06.2024.
- PZPN: Podręcznik marketingowy / regulaminy rozgrywek szczebla centralnego (nazwiska na koszulkach obowiązkowe); uchwała o stroju meczowym.
- K-PZPN, załącznik 1B na sezon 2026/27 — roczniki kategorii wiekowych (2008 U-19 A1 … 2015 U-12 D2).
- Ustawa o sporcie, art. 15 ust. 3 — w lidze zawodowej uczestniczą wyłącznie spółki akcyjne / spółki z o.o.

## Luki w źródłach (uproszczenia gry)

- **Limit znaków napisu** — żaden dokument PZPN/UEFA nie podaje limitu; gra przyjmuje 14 znaków.
- **Procedura zgody na pseudonim w PZPN** — brak opisu; gra: klub zgłasza pseudonim organizatorowi razem z numerem.
- **Art. 11 UEFA Equipment Regulations w edycji 2026** — edycja zatwierdzona w maju 2026, pełnej treści art. 11 nie udało się potwierdzić; przyjęto brzmienie z 2024.
- **Opłaty za przystąpienie nowego klubu do ZPN** — różne w każdym związku, nie znaleziono aktualnych taryf; gra używa opłat wpisowych z `engine/zgloszenie.ts` wg szczebla.
- **Wymogi licencyjne IV ligi w poszczególnych ZPN** — tylko część związków publikuje podręczniki licencyjne; gra używa `minPojemnoscLicencji` i `wymaganaLicencja` (wyjątki ZPN z `engine/licencje.ts`).
- **Formy prawne w Betclic 1. Lidze** — brak jednoznacznego zapisu; gra wymaga spółki tylko w Ekstraklasie (ustawa o sporcie), UKS nie dopuszcza na szczebel centralny.
- **Zgoda rodzica** — uchwała PZPN o statusie zawodników mówi ogólnie o podpisie przedstawiciela ustawowego; szczegółowego formularza Extranetu nie znaleziono.
- **Kategorie poniżej U-12 (E, F, G)** — nazwy wg zwyczajowej konwencji ZPN, bez weryfikacji w regulaminie 2026/27.
- **Licencja startowa menedżera wg przeszłości** (od zera: C, amator: B, zawodowiec: A) — uproszczenie gry; w rzeczywistości ścieżki skrócone dla byłych zawodowców zależą od programu Szkoły Trenerów PZPN.
- **Dopisanie tylko w B/C (A, gdy najniższa)** — zasada z założeń łatki; regulaminy ZPN mówią o zgłaszaniu nowych drużyn do najniższej klasy, ale nie wszystkie publikują to wprost.
- **Termin potwierdzenia zgłoszenia** (ZPN — następnego dnia, PZPN — 2 dni) — typowy czas, nie przepis.
