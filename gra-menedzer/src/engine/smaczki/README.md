# engine/smaczki — łatka 2.0.6 „Smaczki” (część A: punkty 1–15)

Jeden moduł dla obu trybów. Kariera menedżera liczy kadrę i akademię klubu gracza, kariera zawodnika — postać gracza
(te same funkcje, lista osób z `rozglos/stan.osobyRozglosu`). Różni się tylko to, kto decyduje:

| decyzja | kariera zawodnika | kariera menedżera |
|---|---|---|
| sprawa osobista (`kto: "osoba"`) | gracz | zawodnik (AI, `wyborAI`) |
| sprawa klubu (`kto: "klub"`: plan rehabilitacji, dieta) | gracz | menedżer |
| brak wyboru do terminu | charakter postaci (`wyborAI`) | to samo |

## Pliki

- `typy.ts` — stan (`StanGry.smaczki`), osoba (`OsobaS`), klub (`KlubS`), skutki, decyzje.
- `rejestr.ts` — rejestr podmodułów (`zarejestrujSmaczek`). `moduly.ts` — importy modułów.
- `dzien.ts` — hak dnia `smaczkiDnia` (wołany z `engine/dzien.ts → dalejDzien`, po rozgłosie): najpierw klub (cała kadra),
  potem każda śledzona osoba przez wszystkie moduły. Kariera zawodnika: wpisy trafiają do raportu dnia
  (`karieraZawodnika/dzien.ts`). Kariera menedżera: najważniejsze wpisy (waga 3) do skrzynki, najwyżej 3 dziennie.
- `stan.ts`, `wplyw.ts` (jedna funkcja skutków: morale, forma, kondycja, popularność, portfel, sen, stres, relacje,
  atrybuty, podatność), `decyzje.ts`, `mecz.ts`, `rozmowy.ts` (gramatyka tekstów, system „smaczki” generatora rozmów —
  każdy tekst unikalny), `nazwy.ts` (fikcyjne media, plebiscyty, pracodawcy), `zasady.ts` (liczby z przepisów).
- Punkty: `szkola.ts` (1), `dieta.ts` (2), `zdrowie.ts` (3), `bliscy.ts` (4), `plebiscyty.ts` (5), `rekordy.ts` (6),
  `galeria.ts` (7), `badania.ts` (8), `prywatne.ts` (9), `praca.ts` (11), `dojazdy.ts` (12), `pieniadze.ts` (13),
  `media.ts` (14), `lokalnie.ts` (15). Punkt 10 (parytet) — `scripts/latka206/tester.ts` i sekcja 21 w
  `scripts/parytet-trybow/tester.ts`.
- UI: `ui/smaczki/PanelZycia.tsx` (zakładka „Życie” w karierze zawodnika i sekcja w profilu zawodnika u menedżera),
  `ui/smaczki/GaleriaKlubu.tsx` (hub „Więcej” i zakładka „Świat”).

## Jak dopiąć punkty 16–30 (futsal, plażówka…)

1. Nowy plik `engine/smaczki/<kod>.ts`, na końcu `zarejestrujSmaczek({ kod, nazwa, ikona, punkt, init?, dzien?, klub? })`.
2. Import w `moduly.ts`. Własny stan osoby: `o.ext[kod]` (bez zmian typów) albo nowe pole opcjonalne w `typy.ts`.
3. Teksty: `dopiszGramatyke({ moj_symbol: [...] })` i `tekstS(s, "moj_symbol", ziarno, slotyOsoby(z, {...}))`.
4. Decyzje: `nowaDecyzja(...)` + `hakDecyzji(rodzaj, fn)`; skutki przez `Skutki` (`zastosujSkutki`).
5. Sekcja w panelu: dopisać do `sekcjeOsoby` w `index.ts`, test w `scripts/latka206/` (lub nowym testerze).

## Źródła (dla autorów — w grze nie są pokazywane)

- Matura 2027: komunikat dyrektora CKE z 20.08.2026 o harmonogramie egzaminów w 2027 r. — część pisemna 4–24 maja,
  ustna 6–31 maja, termin dodatkowy 1–16 czerwca, poprawkowy w sierpniu; próg zdania 30%.
- Płaca minimalna 2027: rozporządzenie Rady Ministrów z 14.09.2026 (Dz.U. 2026 poz. 1213) — 4950 zł, 32,30 zł/h;
  2026: 4806 zł, 31,40 zł/h.
- Urlop wypoczynkowy: Kodeks pracy art. 154 (20/26 dni), art. 155 (wliczanie nauki: szkoła średnia 4 lata, studia 8 lat),
  art. 167² (4 dni na żądanie).
- Kilometrówka: rozporządzenie Ministra Infrastruktury z 22.12.2022 (Dz.U. 2023 poz. 5) — 1,15 zł/km (> 900 cm³),
  0,89 zł/km (≤ 900 cm³); zwrot przez klub to dobrowolna praktyka (model gry).
- Ulga dla młodych (PIT-0 do 26 lat, limit 85 528 zł) i zwolnienie ze składek ZUS ucznia/studenta do 26 lat na
  umowie zlecenia — ustawa o PIT art. 21 ust. 1 pkt 148, ustawa o systemie ubezpieczeń społecznych art. 6 ust. 4.
- Stypendia sportowe samorządów: ustawa o sporcie art. 31 (wysokość ustala uchwała rady gminy).
- Antydoping: Światowy Kodeks Antydopingowy 2027 i Lista zabronionych 2027 (w mocy od 1.01.2027) — zawieszenie
  4 lata (naruszenie umyślne) / 2 lata; wyłączenie dla celów terapeutycznych (TUE); kontrole POLADA.
- Orzeczenie lekarskie o zdolności do uprawiania sportu: rozporządzenie MZ (Dz.U. 2019 poz. 395) — 12 miesięcy,
  6 miesięcy do 16 lat (to samo co `extranet.ts`).
- Sen: zalecenia AASM (nastolatki 8–10 h, dorośli ≥ 7 h); żywienie sportowców: stanowisko ACSM/AND/DC
  (węglowodany 5–7 / 6–10 g/kg, białko 1,2–2,0 g/kg).

## Luki (model gry — do potwierdzenia)

- Kodeks WADA 2027: dokładne nowe progi sankcji przy substancjach „specified” i skażeniu suplementów — w grze
  model 90–240 dni (skażony suplement) albo 2 lata; czestość kontroli wg szczebla to model.
- Czas oczekiwania na fizjoterapię w ramach NFZ i ceny prywatnych wizyt (14–45 dni, 140–220 zł) — model.
- Wysokość stypendiów gminnych (300–1200 zł × 10 mies.), pensje i premie w ligach regionalnych, zarobki zawodów — model.
- Netto: uproszczone współczynniki (bez progów podatkowych i kosztów uzyskania przychodu).
- Termin wyników matury (3 lipca) i ferie zimowe (wspólny model dla województw) — model.
- Plebiscyty, gazety, radio, portale, pracodawcy — nazwy fikcyjne (bez odpowiedników w rzeczywistości).

## P64 (2.1.20) — dieta, sen i regeneracja między meczami

KROK 0 — źródła: zalecenia snu wg wieku — jak w `dieta.ts`/`zasady.ts` (SEN); bez nowych liczb (plany diety i formuła
regeneracji — istniejący model). Nowe: `ustawZrodloSnu` — sen faktyczny z planu zawodnika (`dieta.senOst`) zasila ankietę
wellness monitoringu obciążeń (`generatorTreningu/obciazenia.ts`; wellness → ryzyko urazu P53); `regeneracjaZawodnika` —
plan, nawyki, sen, dług snu i dzienny wpływ na kondycję (ta sama formuła co `dzienDiety`). UI: panel szatni (obie kariery);
decyzje — jak dotąd w zakładce Życie (dieta i sen). Parytet 127.

## P63 (2.1.20) — choroby i infekcje sezonowe (`choroby.ts`)

KROK 0 — źródła: CDC (Centers for Disease Control and Prevention) — „Common Colds”: dorośli średnio 2–3 przeziębienia rocznie
(w grze 2,5); „Key Facts About Influenza”: grypa sezonowa obejmuje ok. 3–11% dorosłych w sezonie (w grze 7%). Rozkład w roku —
wagi przeziębienia z `generatorTreningu/frekwencja.ts` (miesiące 10–2 ×1,2, reszta ×0,4), znormalizowane do 2,5/rok.
Skutki — istniejące opcje decyzji „Choroba i lek” (`badania.ts`): przeziębienie kondycja −6; grypa kondycja −12 i forma −0,2.
Raz w tygodniu dla osoby smaczków (zawodnik gracza i kadra klubu gracza — obie kariery). Praca, dojazdy, nauka — przez sen
(`dieta.ts`, P64), bez dubli. Luka: zmęczenie podróżą w pucharach UEFA (krajowe wyjazdy męczą już w meczu — `sezon.ts`). Parytet 132.
