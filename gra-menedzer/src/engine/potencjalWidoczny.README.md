# Potencjał widziany przez gracza (P62, 2.1.20) — `potencjalWidoczny.ts`

KROK 0 — źródła: brak przepisu; bez nowych liczb dla menedżera — szerokość przedziału to formuła raportu skauta
(`skauting.ts: sporzadzRaport`: mgła 9 − poziom × 1,3 − (obserwacje − 1) × 2, potencjał × 1,4 + młody wiek; mgła wg
poziomu trudności). MODEL: agent w karierze zawodnika = poziom 2, obserwacje = sezony współpracy.

* Własny zawodnik — ocena sztabu (lepszy z asystenta i skauta, obserwacje = sezony w klubie); obcy — raport skauta albo „?”.
* Kariera zawodnika: postać gracza — opinia trenera (asystent klubu) i agenta; koledzy i rywale — „?”.
* Środek przesunięty deterministycznie (id zawodnika + sezon) w granicach połowy przedziału — ocena może się mylić, ale nie skacze.
* UI bez prawdziwej liczby: profil zawodnika (wykres rozwoju, pierścień OVR), transfery (także sortowanie), akademia, skład,
  sztab, trening; profil kariery zawodnika (trener + agent). Edytor zawodnika zostaje (gracz świadomie ustawia potencjał).
* Parytet 126.
