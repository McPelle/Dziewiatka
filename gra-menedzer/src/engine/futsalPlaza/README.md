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
- Osobny los (losFP "czerwona") — podstawowe wyniki bez zmian; na plaży dalej bez remisów.

## Faule akumulowane i 4 sekundy — futsal (2.1.17, model gry)
- Przepisy FIFA (futsal): 5 fauli drużyny na połowę bez kary; od 6. faulu rywal wykonuje rzut z drugiego punktu karnego (10 m) bez muru. Przekroczenie 4 sekund przy wznowieniu = rzut wolny pośredni dla rywala.
- Model (FAULE_FP): średnia fauli na połowę, skuteczność rzutu z 10 m, liczba przekroczeń 4 sekund i szansa gola z pośredniego; słabsza drużyna fauluje częściej. Osobny los (losFP "faule"). Nie dotyczy plaży.

## Puchar Polski — futsal (H1) i piłka plażowa (H3) (2.1.17, wersja streszczona)
Moduł `puchar.ts`, wołany codziennie z `futsalPlazaDnia` (zawsze symulowane, ten sam kod w 4 karierach). Rozgrywki toczą
się w tle (losowania, wyniki, drabinka); osoba, której drużyna gra, dostaje wpisy w raporcie dnia, a w zakładce
„Hala i plaża” widzi etap, ścieżkę drużyny i finał. Zdobywca i finalista (plaża: także 3. miejsce) — wpis w gablocie.
Osobny los (losFP "pucharFP"); mecze lig (`symulujMecz`, "czerwona", "faule") bez zmian.

Futsal — organizator i format (Regulamin Rozgrywek o Puchar Polski w Futsalu Mężczyzn na sezon 2025/2026 i następne,
uchwała Zarządu PZPN nr II/29 z 11.08.2025):
- Etap I — wojewódzkie ZPN (własne regulaminy), wyłania 16 zdobywców (po jednym z ZPN).
- Etap II — PZPN: I runda — 32 drużyny II ligi + 16 zdobywców z ZPN, losowanie w 4 makroregionach (I: mazowieckie, łódzkie,
  warmińsko-mazurskie, podlaskie; II: zachodniopomorskie, pomorskie, kujawsko-pomorskie, wielkopolskie; III: śląskie,
  dolnośląskie, opolskie, lubuskie; IV: świętokrzyskie, lubelskie, podkarpackie, małopolskie).
- 1/32 finału — 24 zwycięzców + 24 drużyny I ligi + 16 Futsal Ekstraklasy (makroregiony); 1/16 i 1/8 — losowanie
  północ/południe; 1/4 — bez podziału. Jeden mecz, gospodarz — drużyna niższej klasy (ta sama klasa — wylosowana pierwsza);
  remis → dogrywka 2×5 min → rzuty karne.
- 1/2 i finał — dwumecz: punkty (3/1/0), bilans bramek, dogrywka 2×5 min, karne. Finał 1 i 3 maja.
Model gry: puchar ZPN — 8 drużyn z każdego województwa, 1/4, 1/2 i finał (wrzesień–październik); terminy rund etapu II
do 1/2 (soboty listopad–kwiecień) — model; podział północ = makroregiony I–II, południe = III–IV (regulamin go nie
wymienia); drużyny spoza lig gry — fikcyjne, rdzeń nazwy + miasto województwa; siła wg szczebla + los.

Piłka plażowa — organizator: PZPN (Komisja ds. Futsalu i Piłki Plażowej PZPN; Regulamin Rozgrywek Piłki Plażowej na sezon 2026,
uchwała Zarządu PZPN nr II/29 z 19.02.2026). Formułę Pucharu ustala co sezon Komisja „w zależności od liczby zgłoszonych
drużyn”; punktacja meczów: 3 pkt — zwycięstwo, 2 — po dogrywce, 1 — po karnych (art. 8); zgłoszenia drużyn spoza
Ekstraklasy do 18 maja.
Model gry (brak formuły w regulaminie): turniej 16 drużyn w lipcu (10 z Ekstraklasy, 6 z 1 Ligi), 4 grupy po 4
(koszyk 1 — 4 najsilniejsze), dwie najlepsze do ćwierćfinałów (1. A — 2. B itd.), półfinały, finał i mecz o 3. miejsce
tego samego dnia; dogrywka 3 min, potem karne; mecze na neutralnym obiekcie.

## Mistrzostwa, Superpuchar, piramida z awansami i barażami (2.1.18, wersja streszczona — H2, H4, H5)
Moduły `piramida.ts` (dane i strefy, bez losu) i `finaly.ts` (rozgrywki), wołane codziennie z `futsalPlazaDnia` po ligach i pucharach
(zawsze symulowane, ten sam kod w 4 karierach). Po zakończeniu ligi (`rozliczLige`) strefy tabeli dają: play-off / turniej MP /
baraż / awans / spadek; wyniki z datą ≤ dziś ujawniane w raporcie dnia osób, których drużyna gra; miejsca końcowe w gablocie.
Przed nowym sezonem drużyna osoby proponuje dalszą grę na nowym szczeblu (oferta jak każda inna — AI przyjmuje, gracz decyduje).
Zakładka „Hala i plaża”: strefy w tabeli, sekcje rozgrywek, „Następny sezon”, piramida. Osobny los (losFP "finalyFP"); mecze lig
(`symulujMecz`, "czerwona", "faule") i pucharów ("pucharFP") bez zmian. Zapis: stare ligi zakończone ponad 30 dni wcześniej —
oznaczane jako rozliczone bez wstecznych rozgrywek; nowe pola opcjonalne (`finaly`, `nastepny`, `rozliczona`).

Regulaminy (organ + źródło):
- **Futsal Ekstraklasa** — Regulamin Rozgrywek o Mistrzostwo Futsal Ekstraklasy na sezon 2024/25 i kolejne (tekst jednolity z 28.08.2024,
  Futsal Ekstraklasa sp. z o.o., futsalekstraklasa.pl): 16 klubów, mecz i rewanż (art. 4.2); miejsca 1–8 → play-off: ćwierćfinały 1–8, 2–7,
  3–6, 4–5 do dwóch zwycięstw (mecz 1 u niżej sklasyfikowanego, 2–3 u wyżej), półfinały 1/8–4/5 i 2/7–3/6 tak samo, finał do trzech
  zwycięstw (1-2-2: mecz 1, 4, 5 u wyżej sklasyfikowanego), mecz o 3. miejsce do dwóch (1-2); każdy mecz musi wyłonić zwycięzcę (art. 4.2.1–4.2.2);
  pokonani w ćwierćfinałach — miejsca 5–8 wg rundy zasadniczej; miejsca 14–16 spadają do I Ligi; awansują zwycięzcy obu grup I Ligi
  i zwycięzca baraży drużyn z 2. miejsc (art. 7).
- **I i II Liga futsalu** — uchwała Zarządu PZPN nr II/25 z 11.08.2025 (Regulamin Rozgrywek o Mistrzostwo I Ligi Futsalu Mężczyzn i II Ligi
  Futsalu Mężczyzn na sezon 2025/2026 i następne, pzpn.pl → Dokumenty): I Liga — maks. 24 drużyny w grupie północnej (ZPN: zachodniopomorski,
  pomorski, warmińsko-mazurski, podlaski, mazowiecki, kujawsko-pomorski, wielkopolski, łódzki) i południowej (dolnośląski, lubuski, lubelski,
  podkarpacki, świętokrzyski, małopolski, śląski, opolski), po maks. 12; II Liga — maks. 32 w czterech grupach po maks. 8 (I: warmińsko-mazurski,
  podlaski, mazowiecki, łódzki; II: pomorski, zachodniopomorski, kujawsko-pomorski, wielkopolski; III: dolnośląski, opolski, śląski, lubuski;
  IV: świętokrzyski, małopolski, podkarpacki, lubelski) — art. 1; mecz i rewanż, 3/1/0 (art. 7); 1. miejsca I Ligi → Ekstraklasa, 2. miejsca →
  baraż, 11–12 → II Liga (sezon 2025/26), 1. miejsca II Ligi → I Liga, 7–8 → III liga; mistrzowie III lig wojewódzkich — dwumecze barażowe w parach
  ZPN (tabela par na sezony 2025/26, 2026/27, 2027/28) — art. 8; w dwumeczu barażowym: punkty, różnica bramek, dogrywka 2×5 min, karne (art. 7 ust. 4).
- **Superpuchar Polski w futsalu** — uchwała Zarządu PZPN nr II/24 z 11.08.2025 (Regulamin Rozgrywek o Superpuchar Polski w Futsalu na rok 2025
  i następne): organizator PZPN; aktualny Mistrz Polski i zdobywca Pucharu Polski ostatniej edycji, gdy to ta sama drużyna — finalista PP (art. 2);
  organizatora meczu wyznacza Komisja Futsalu i Piłki Plażowej PZPN (art. 5); jeden mecz, remis → bez dogrywki rzuty karne (art. 6); termin
  wyznacza Komisja (art. 8); nagrody: trofeum, 25 medali, 10 000 / 5 000 zł (art. 4) — w grze trofeum w gablocie (1. i 2. miejsce).
- **Mistrzostwa Polski w piłce nożnej plażowej** — uchwała Zarządu PZPN nr II/29 z 19.02.2026 (Regulamin Rozgrywek Piłki Plażowej na sezon 2026),
  art. 2 ust. 3 pkt 1–3: miejsca 1–8 Ekstraklasy → turniej finałowy w dwóch grupach (1, 4, 5, 8 oraz 2, 3, 6, 7); „drużyny, które po turniejach
  eliminacyjnych zajęły miejsca 1–2” zaczynają z 2 pkt, „3–4” z 1 pkt (gra czyta to jako miejsca w Ekstraklasie); punktacja 3 / 2 po dogrywce /
  1 po karnych, przy dwóch drużynach z równą liczbą punktów — mecz bezpośredni (art. 8); 1 Liga: miejsca 1–2 awansują.

Model gry (brak w regulaminach — w README, w UI neutralnie):
- terminy: play-off od 7 dni po ostatniej kolejce (ćwierćfinał +0/+3/+6, półfinał +14/+17/+20, finał +28…+40, o 3. miejsce +28…+34); baraże
  14 i 21 dni po ostatniej kolejce (gospodarz pierwszego meczu — los; „zasady określi Departament Rozgrywek Krajowych PZPN”); MP plażowe 14 dni po
  Ekstraklasie (3 dni); Superpuchar — tydzień przed startem Futsal Ekstraklasy, obiekt neutralny;
- MP plażowe po fazie grupowej: finał zwycięzców grup, mecz o 3. miejsce drugich drużyn, miejsca 5–8 wg miejsc w grupach;
- spadek z Ekstraklasy plażowej: miejsca 9–10 (regulamin wymienia spadkowiczów, ale nie ich liczbę; awansują 2 z 1 Ligi);
- liczba spadkowiczów I/II Ligi „ulega zwiększeniu lub zmniejszeniu” zależnie od spadkowiczów wyżej — gra stosuje liczbę bazową;
- pary baraży ZPN po sezonie 2027/28 — powtórka cyklu trzech sezonów; III liga futsalu (ZPN): 8 drużyn (regulaminy ZPN różne);
- mistrz Polski do Superpucharu, gdy w grze nie toczyła się Futsal Ekstraklasa — najsilniejsza drużyna Ekstraklasy z pucharu (poza zdobywcą);
- rywale w barażach spoza lig gry — drużyny fikcyjne z miast województw grupy; siła meczu jak w pucharze (Poisson).

## Prawdziwe kluby i terminarz (2.1.18 — H6, H7)
- **Futsal Ekstraklasa 2026/27** — oficjalny terminarz fazy zasadniczej (futsalekstraklasa.pl → Terminarz, Futsal Ekstraklasa sp. z o.o.;
  zapowiedź „Terminarz fazy zasadniczej sezonu 2026/27”): 16 klubów, 30 kolejek po 8 meczów, pary gospodarz–gość i daty kolejek (data z
  nagłówka kolejki; kolejka 11 „31 października – 1 listopada 2026” → 31.10). Dane w `kluby2026.ts`; liga `fEkstra|2026` w grze ma te kluby,
  pary i daty, Puchar Polski 2026/27 — te kluby jako drużyny Ekstraklasy. Nazwy klubów — oficjalne (z nazwami sponsorów tytularnych, jak w
  terminarzu; bez logo i herbów). Miasta — z nazw klubów; „Futsal Wiara Lecha” — Poznań (oficjalna zapowiedź meczu na futsalekstraklasa.pl:
  „Legia Warszawa – Futsal Wiara Lecha Poznań”). Województwa — wg miast (makroregiony losowania pucharu).
- Uwaga o źródle: w opublikowanym terminarzu para TEXOM EUROBUS PRZEMYŚL – AZS UŚ Katowice ma gospodarza Przemyśl w kolejce 13 i 28 (brak meczu
  w Katowicach) — gra zachowuje pary dokładnie jak w źródle.
- Model: siła drużyn (ten sam los „liga”), godziny i dni meczów w ramach kolejki, sezony od 2027/28 (drużyny modelowe).
- **Bez oficjalnych danych (model, drużyny fikcyjne)**: I liga futsalu 2026/27 — PZPN opublikował listę klubów z licencją (komunikat Komisji
  ds. Licencji Klubowych PZPN z 1.07.2026, 22 kluby), ale bez podziału na grupy i terminarza (tabele i terminarze na pzpn.pl bez danych w
  treści strony); II liga futsalu i ligi ZPN — brak list; piłka plażowa 2026 — regulamin (uchwała II/29 z 19.02.2026) nie wymienia drużyn,
  lista klubów Ekstraklasy plażowej i terminy turniejów — nieopublikowane w dostępnych źródłach.

## Luki
- Regulamin plażowy 2026 nie reguluje łączenia z piłką 11-osobową — przyjęto analogię z uchwałą o łączeniu (model).
- Regulamin plażowy 2027 nieznany — sezon 2027 jak 2026; terminy zjazdów modelowe.
- Nazwy i liczebność I/II ligi futsalu 2026/27, ligi ZPN — model; terminy kolejek niższych lig — model (Ekstraklasa 2026/27 — z terminarza, wyżej).
- Terminy zgrupowań kadr futsalu i plaży, rywale — model; drużyny fikcyjne.
- Kary za żółte kartki w futsalu — uproszczone (co 3. żółta).
- Puchar Polski: regulaminy pucharów wojewódzkich ZPN i formuła pucharu plażowego — model (wyżej); śledzona tylko drużyna osoby, statystyki indywidualne w pucharze — nie.
