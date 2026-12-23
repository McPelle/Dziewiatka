# Generator treningów — notatki do punktów (README modułu)

## P53 (2.1.20) — obciążenia a urazy

KROK 0 — źródło: Gabbett T.J., „The training–injury prevention paradox: should athletes be training smarter and harder?”,
Br J Sports Med 2016;50:273–280 — strefa ACWR 0,8–1,3, skoki > 1,5 wiążą się z urazami bezkontaktowymi tkanek miękkich.
Wielkość efektu w grze = istniejący model `ryzykoObciazen` (bez nowych liczb).
* `urazy.ts: losujUraz` — waga urazów przeciążeniowych (mięśnie, ścięgna, pachwina) × `mnoznikPrzeciazenia` (rejestrowany
  stąd: `ustawWplywObciazen(ryzykoObciazen)`, bez cyklu importów). Każde losowanie urazu: mecz symulowany i na żywo, trening.
* `ryzykoUrazuZawodnika(s, z)` — ACWR, strefa, wellness, zalecenie sztabu; UI: `ui/szatnia/PanelSzatni` (obie kariery;
  liczby przy monitoringu ≥ 1, inaczej ocena trenera). Parytet 120.

## P60 (2.1.20) — trening przedmeczowy (`przedmeczowe.ts`)

KROK 0 — źródła: brak przepisu; bez nowych liczb. Sesja = istniejący plan indywidualny (`indywidualne.ts:
ustawPlanIndywidualny` — limit planów sztabu, tempo rozwoju z katalogu umiejętności), w karierze zawodnika — trening 1:1
z fokusem na umiejętność. Wykonawcy SFG: ustalenia trenera (`s.wykonawcy`) albo `szatnia/sfg: rankingSfg` (ta sama funkcja
dla klubów AI). Rywal (`analizaRywalaSfg`): bramkarz z hierarchii oceny na mecz i wykonawcy SFG — tylko ze skautem lub
analitykiem (jak raport rywala w `skauting.ts`). UI: `ui/trening/PanelPrzedmeczowy.tsx` (Trening › Kadra; Szatnia zawodnika).
Wiedza o rywalu nie zmienia przebiegu meczu (to wymagałoby haka w `mecz.ts` / `meczNaZywo.ts`). Parytet 121.

## P57 (2.1.20) — plan nauki pozycji i słabszej nogi (`planNauki.ts`)

KROK 0 — źródła: brak przepisu; bez nowych liczb. Tempo pozycji = `trening.ts: tempoNauki` (% na tydzień przy pełnej obecności),
słabsza noga = umiejętność `slabN` (1–5) z planu indywidualnego / treningu 1:1. `zapiszTydzienNauki` — raz w tygodniu
w migawce tygodnia (`tydzien.ts: migawka`, klub gracza w obu karierach) do `Zawodnik.postepNauki` (max 12; stare zapisy bez
pola). `planNauki` — postęp, tempo, tygodnie do końca, historia. UI: `ui/zawodnik/PlanNauki.tsx` (profil zawodnika u menedżera
i profil kariery zawodnika; przycisk: plan indywidualny „słabsza noga” / trening 1:1). Parytet 123.

## P59 (2.1.20) — mentoring (`mentoring.ts`)

KROK 0 — źródła: brak przepisu; MODEL GRY bez nowych liczb (próg = poziom mentora). Para mentorska i codzienny przyrost cech
— jak dotąd (`indywidualne.ts: ustawMentora, indywidualneDnia`). Nowe: `paryMentorskie` (cechy młodego vs mentora, charakter),
`tydzienMentoringu` (raz w tygodniu: porywczy podopieczny, który dorównał mentorowi w opanowaniu, przejmuje jego charakter —
zapis w `z.tozsamosc.charakter`), `poprosOMentora` / `zostanMentorem` (kariera zawodnika — przez `ustawMentora`).
DNA osoby to w grze wygląd i stały strumień tożsamości — mentoring go nie zmienia. UI: `ui/szatnia/BlokMentoringu.tsx`
(panel szatni w obu karierach). Parytet 125.

## P55 (2.1.20) — mechanizm urazu (`urazy.ts: losujUraz`)

KROK 0 — źródła (jakościowe): UEFA Elite Club Injury Study — Ekstrand J., Hägglund M., Waldén M., „Injury incidence and injury
patterns in professional football”, Br J Sports Med 2011;45:553–558 (urazy mięśniowe ok. 1/3, najczęściej mięśnie dwugłowe uda;
więcej urazów pod koniec połów — zmęczenie). Liczby gry: waga typu × (0,5 + umiejętność/100) — przeciętna umiejętność (50) bez
zmian; zmęczenie: kondycja < 75, +1,2%/pkt (ten sam próg i spadek co `mecz.ts: ocenaNaMecz`). Grupy: gra głową → wstrząśnienie;
odbiór (wślizgi) → staw skokowy, więzadła, łąkotka; szybkość (sprinty) → mięśnie dwugłowe, naciągnięcia, Achilles; zmęczenie
i przeciążenie (P53) → mięśnie i ścięgna. Mechanizm zapisany w `Uraz.mech`, widoczny w `opisPowrotu`. Częstość urazów — bez
zmian (liczy mecz / trening). Luka: pogoda w meczu (wymaga haka w `mecz.ts`; w treningu działa już stan boiska). Parytet 129.
