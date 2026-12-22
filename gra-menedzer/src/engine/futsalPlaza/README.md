# Futsal i piłka plażowa czynnego piłkarza (łatka 2.0.6, część B)

Jeden silnik dla obu trybów: `futsalPlazaDnia(s, flagi)` wołane z `engine/dzien.ts` (flagi: mecz ligowy dziś / jutro
— kolizja terminów i zmęczenie). Osoby — te same co w `smaczkiB`. Teksty: system rozmów `halaPlaza`.
UI: `ui/futsalPlaza/PanelHaliPlazy.tsx` (zakładka „Hala i plaża” w karierze zawodnika; w profilu u menedżera
menedżer jako klub macierzysty wydaje / odmawia / cofa zgodę).

## Zasady łączenia (zweryfikowane — uchwała Zarządu PZPN z 30.07.2024 o łączeniu piłki nożnej, futsalu i plażowej)
- klub macierzysty = klub piłki 11-osobowej; druga dyscyplina dopiero po uprawnieniu w nim na sezon (1.07–30.06);
- klub z drużynami w piłce i w futsalu → futsal tylko w sekcji własnego klubu (`sekcjaFutsalu`, model: część klubów od III ligi);
- najwyżej 3 kluby w sezonie, 2 w jednej dyscyplinie, 1 klub drugiej dyscypliny;
- amator — bez zgody; zawodnik z kontraktem — zgoda klubu macierzystego w Extranecie (nie przed 1 lipca); cofnięcie →
  utrata prawa po 7 dniach; brak kontraktu zawodowego w klubie drugiej dyscypliny (gra za zwrot kosztów);
- zmiana klubu macierzystego wygasza zgodę; ekwiwalent tylko dla klubu macierzystego.
- Zapis w umowie (dozwolone / za zgodą / zakaz) — od 2.1.9 prawdziwy zapis umowy (`kontrakty/zapisy.ts`), ustalany w negocjacjach
  obu karier i aneksem; umowy sprzed 2.1.9 — dawny zapis z haszu (model gry, `hpKlubuStart`).

## Piłka plażowa 2026 (uchwała Zarządu PZPN z 19.02.2026 — regulamin rozgrywek piłki plażowej 2026)
Ekstraklasa (10 drużyn, każdy z każdym, ósemka do finału MP), 1 Liga (2 awansują), Puchar Polski, Mistrzostwa Polski,
MMP U-21, rozgrywki kobiet; kadra do 24 (+3 w sezonie), protokół 3–12, ≥3 Polaków na boisku, 3 młodzieżowców;
jedna drużyna w sezonie (inaczej walkower 0:5); kartki: 2. i 4.+ żółta = pauza, czerwona = 2 min osłabienia.

## Futsal 2026/27
Futsal Ekstraklasa (start 29–30.08.2026), I i II liga futsalu, ligi ZPN, Puchar Polski, MMP U-19/U-17/U-15/U-13
(uchwała z 11.08.2025), CLJ U-19 w futsalu, Ekstraliga kobiet; latem jednodniowe turnieje (model).
Kadry: futsal — A, U-19, kobiet; plaża — A, kobiet (kadr młodzieżowych plażowych nie wymyślamy).

## Wpływ na piłkarza (model z literatury)
Futsal: przyjęcie, drybling, technika, decyzje, zwinność, krótkie podanie, opanowanie (Travassos i in. 2018 — futsal
w szkoleniu piłkarzy). Plaża: równowaga, skoczność, siła, wytrzymałość, gra głową (Lejeune i in. 1998 — koszt biegu
w piasku). Limit przyrostu w sezonie, nawyki po 10–40 meczach, zmęczenie (Impellizzeri 2008), ryzyko urazu wyższe
przy meczu 11-osobowym dzień później.

## Nagrody indywidualne (2.1.15, model gry)
Po zakończonych rozgrywkach (≥ 50% meczów): król strzelców, najlepszy zawodnik rozgrywek (śr. ocena ≥ 8,0 i ≥ 3 razy zawodnik
meczu), drużyna sezonu (≥ 7,3) albo najlepszy zawodnik drużyny (≥ 7,0). Statystyki rywali nie są śledzone — najlepszy strzelec
reszty ligi = gole ligi / drużyny × 35–55% (model). Gablota w zakładce „Historia”, wpis w raporcie dnia.

## Czerwona kartka drużyny (2.1.16, model gry)
- Przepisy FIFA: w futsalu drużyna gra w osłabieniu 2 minuty albo do straconego gola; w piłce plażowej zawodnik wykluczony może być zastąpiony po 2 minutach.
- Model: szansa na czerwoną drużyny w meczu (CZERWONA_FP.szansa), tempo goli rywala w przewadze ×2,5 przez 2 minuty meczu (futsal 40 min, plaża 36 min); w futsalu najwyżej 1 gol w przewadze.
- Osobny los (losFP "czerwona") — podstawowe wyniki bez zmian; na plaży dalej bez remisów (dogrywka / karne — P136).

## Faule akumulowane i 4 sekundy — futsal (2.1.17, model gry)
- Przepisy FIFA (futsal): 5 fauli drużyny na połowę bez kary; od 6. faulu rywal wykonuje rzut z drugiego punktu karnego (10 m) bez muru. Przekroczenie 4 sekund przy wznowieniu = rzut wolny pośredni dla rywala.
- Model (FAULE_FP): średnia fauli na połowę, skuteczność rzutu z 10 m, liczba przekroczeń 4 sekund i szansa gola z pośredniego; słabsza drużyna fauluje częściej. Osobny los (losFP "faule"). Nie dotyczy plaży.

## Tabele i punktacja (2.1.18 — P121, P136; KROK 0)
- **Futsal** — Regulamin Rozgrywek o Mistrzostwo Futsal Ekstraklasy na sezon 2024/25 i lata następne (Futsal Ekstraklasa sp. z o.o.,
  tekst jednolity 28.08.2024), art. 4 (3/1/0) i art. 5.2–5.4: przy równej liczbie punktów — punkty i bilans w meczach między
  drużynami (przy więcej niż dwóch także bramki w tych meczach), potem bilans i bramki całego cyklu, zwycięstwa, zwycięstwa na
  wyjeździe, losowanie Komisji Ligi; w trakcie sezonu mecze bezpośrednie liczą się tylko po rozegraniu wszystkich meczów między
  drużynami (5.3–5.4). I i II liga futsalu, ligi ZPN — te same kryteria (model: regulaminów tych lig nie sprawdzono).
- **Plaża** — Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026), art. 8: zwycięstwo 3 pkt,
  po dogrywce 2, po rzutach karnych 1, porażka 0; przy równej liczbie punktów — dwie drużyny: wynik meczu bezpośredniego, więcej:
  punkty i bilans w meczach między nimi, bilans i bramki całego cyklu; dalej losowanie Komisji Technicznej Turnieju. Model: przed
  meczem bezpośrednim (tabela w trakcie) — bilans i bramki całego cyklu; dogrywka 3 min, seria karnych po 3 strzały i dalej do
  skutku (`DOGRYWKA_PLAZA`). Losowanie: deterministyczne (`tabelaLosowanie.losTabeli`, sezon + liga + drużyna).

## Luki
- Regulamin plażowy 2026 nie reguluje łączenia z piłką 11-osobową — przyjęto analogię z uchwałą o łączeniu (model).
- Regulamin plażowy 2027 nieznany — sezon 2027 jak 2026; terminy zjazdów modelowe.
- Nazwy i liczebność I/II ligi futsalu 2026/27, ligi ZPN — model; dokładne terminy kolejek (poza startem Ekstraklasy) — model.
- Terminy zgrupowań kadr futsalu i plaży, rywale — model; drużyny fikcyjne.
- Kary za żółte kartki w futsalu — uproszczone (co 3. żółta).
