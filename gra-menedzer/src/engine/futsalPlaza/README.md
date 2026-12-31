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

### Kalendarz plaży (2.1.22 (e))
- Źródła: Regulamin Rozgrywek Piłki Plażowej 2026 (uchwała II/29 z 19.02.2026, PDF komunikatu na cdn.laczynaspilka.pl): art. 2 ust. 1 — „Wszystkie rozgrywki w sezonie prowadzone są systemem jednorundowym”; art. 2 ust. 3 pkt 2 — punkty startowe MP „po turniejach eliminacyjnych”; art. 3 ust. 3–4 — terminy, miejsca i harmonogramy turniejów ustala Komisja ds. Futsalu i Piłki Plażowej PZPN; art. 10 ust. 7 — drużyna może grać „więcej niż jeden mecz w ciągu dnia”. Kujawsko-Pomorski ZPN (kpzpn.pl, 18.08.2026): „Droga do podium rozpoczęła się od dwóch turniejów Ekstraklasy w sezonie 2026”, finały MP „w dniach 6–8 sierpnia na Stadionie Letnim w Gdańsku”.
- Gra: Ekstraklasa plażowa — 2 turnieje eliminacyjne piątek–niedziela (9 kolejek: 2+2+1 i 1+2+1, do 2 meczów dziennie); MP od pierwszego czwartku sierpnia (3 dni), nie wcześniej niż 7 dni po lidze (2026: 6–8.08 jak w źródle). Mecz 11 × 11 tego samego dnia ma pierwszeństwo, ligi hali (od końca sierpnia) i Puchar plażowy (lipiec) nie mają wspólnych dni z turniejami. Zapisy sprzed 2.1.22 zachowują terminy ligi (MP 14 dni po ostatniej kolejce).
- MODEL: daty turniejów (pierwszy od 12.06, drugi od 17.07 — przed Pucharem plażowym, od 2.1.23 czwartek od 23.07 jak w 2026 wg Pomorskiego ZPN), podział kolejek na dni, reguła MP w kolejnych latach; 1 Liga i turnieje amatorskie — bez zmian (formułę 1 Ligi ustala Komisja wg liczby zgłoszeń, art. 2 ust. 3 pkt 3).
- Luki: oficjalny terminarz turniejów 2026 (miejsca, daty eliminacji) — w dostępnych źródłach brak (pzpn.pl i artykuły laczynaspilka.pl odpowiadają 403); format MP w źródle KPZPN obejmuje półfinał (Zgoda Chodecz: 3 mecze grupowe, półfinał, mecz o 3. miejsce), od 2.1.26 w grze po grupach półfinały A1–B2 i B1–A2, finał i mecz o 3. miejsce (pary — MODEL, do weryfikacji regulaminem MP).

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

## Statystyki sezonu i historii (2.1.23 c)
`statystykiFP.ts` — kronika rozstrzygniętych edycji (ligi, play-off i MP, Superpuchar, Puchary Polski, rozgrywki w tle: UFCL,
Euro Winners Cup, turnieje zimowe, kobiet, reprezentacji, MMP) liczona wspólnym kodem `statystykiLigowe/klasyfikacje.ts`
(klasyfikacjaStrzelcow, krolStrzelcow, dopiszDoHistorii — te same reguły co klasyfikacje 11 × 11, bez losowania).
- Strzelcy: tylko z rzeczywistych zdarzeń meczów osób gry — gole w lidze (graOsoby → udział sezonu) i w meczach kadry (o.kadry).
- Korona w lidze: osoba gry, jeśli ma co najmniej tyle goli, co lider spoza obserwowanych drużyn (krolRywaliFP, udzialLideraFP —
  ten sam los „krol” co nagroda sezonu, odtwarzany, nie zużywany); inaczej — MODEL: liczba goli bez nazwiska.
- Puchary, play-off, MP, Superpuchar, turnieje w tle: mecze bez strzelców i ocen — korona i najlepszy zawodnik turnieju: MODEL,
  bez nazwisk (nie zmyślamy). Najlepszy zawodnik rozgrywek ligi — tylko z nagrody sezonu osoby (progi nagród — MODEL).
- Definicji nagród „najlepszy zawodnik turnieju” (Final Four UFCL, Euro Winners Cup, MP) z regulaminów nie przyjęto — MODEL.
- Zapis: opcjonalne `kronika` w stanie hali i plaży — ostatnie 5 sezonów, najwyżej 60 wpisów (LIMIT_KRONIKI). Stare zapisy: brak pola = pusta kronika.

## Czerwona kartka drużyny (2.1.16, model gry)
- Przepisy FIFA: w futsalu drużyna gra w osłabieniu 2 minuty albo do straconego gola; w piłce plażowej zawodnik wykluczony może być zastąpiony po 2 minutach.
- Model: szansa na czerwoną drużyny w meczu (CZERWONA_FP.szansa), tempo goli rywala w przewadze ×2,5 przez 2 minuty meczu (futsal 40 min, plaża 36 min); w futsalu najwyżej 1 gol w przewadze.
- Osobny los (losFP "czerwona") — podstawowe wyniki bez zmian; na plaży dalej bez remisów (dogrywka / karne — P136).
- 2.1.20 — audyt wg FIFA Futsal Laws 2025/26 i Beach Soccer Laws 2024/25: Przepis 3.8 w obu tekstach — osłabienie 2 min albo do gola rywala w przewadze, więc **także na plaży najwyżej 1 gol w przewadze** (wcześniej bez limitu); dwie jednoczesne czerwone na plaży — część wspólna bez przewagi (osobny los „czerwonaMinPlaza”). Przepis 12.3 (oba teksty): tylko żółta i czerwona kartka — **niebieskiej kartki nie ma** (`KARTKI_FP`). Obsada: Przepis 5.1 — dwóch sędziów, Przepis 6.1 — trzeci, czwarty i mierzący czas „may be appointed” (obowiązkowi tylko w meczach międzynarodowych, 6.3) — obsada wg szczebla zgodna; czwarty sędzia — nie modelowany. Test: parytet 100.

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
- Audyt 2.1.23 (b): ✓ istnienie — Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała II/29 z 19.02.2026, PDF komunikatu na
  cdn.laczynaspilka.pl), art. 1 ust. 1 c: „Pucharu Polski w Piłce Nożnej Plażowej Mężczyzn”; art. 2 ust. 3 pkt 4: „Formułę na dany sezon ustala
  Komisja ds. Futsalu i Piłki Plażowej PZPN, w zależności od liczby zgłoszonych drużyn”; nagroda za zdobycie 12 000 zł (art. 14 ust. 5 d).
  ✓ grupy, potem faza pucharowa — art. 10 ust. 3: kartki „otrzymane w fazie grupowej są anulowane […] wykonywane w kolejnych fazach rozgrywek”
  (m.in. w Pucharze Polski mężczyzn). ✓ kto startuje — kluby zgłoszone (art. 5 ust. 2, ankieta i wpisowe 500 zł, termin 18.05.2026 — art. 5
  ust. 3 c, 4 b); skład 10 + 6 i 16 drużyn — MODEL. ✗ → poprawione: termin i miejsce — Pomorski ZPN (pomorski-zpn.pl, 22.07.2026): „Puchar Polski
  mężczyzn, który zostanie rozegrany w Gdańsku w dniach 23-26 lipca” (było: czwartek od 9.07, 5 dni). Gra: czwartek od 23.07, 4 dni
  (czwartek — 1. kolejka, piątek — 2., sobota — 3. kolejka i ćwierćfinały, niedziela — półfinały, mecz o 3. miejsce i finał; podział — MODEL);
  zawsze tydzień po drugim turnieju Ekstraklasy i przed MP. Puchary zapisane wcześniej grają w zapisanych terminach. Luka: brak oficjalnej
  liczby drużyn i drabinki edycji 2026 (strona laczynaspilka.pl z tym samym tekstem — 403, nieużyta).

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

Audyt 2.1.22 (c) — awanse i spadki względem regulaminów (bez zmian w kodzie gry; test w sekcji 100 testera parytetu):
- ✓ Futsal Ekstraklasa: 16 klubów (art. 1.1), spadek 14–16 „po rundzie zasadniczej” (art. 7.1), awans zwycięzców I PLF grupa północ
  i południe oraz zwycięzcy baraży drużyn z 2. miejsc (art. 7.2) — sprawdzone z tekstem regulaminu (tekst jednolity 28.08.2024);
- ✓ I/II Liga (II/25 z 11.08.2025, „na sezon 2025/2026 i następne” — obejmuje 2026/27): grupy, liczebność, 1. miejsca, baraż 2. miejsc I Ligi,
  spadki 11–12 i 7–8, pary ZPN — wg zapisu z 2.1.18; w 2.1.22 tekstu nie dało się ponownie odczytać (pzpn.pl odpowiada 403, kopii regulaminu
  na stronach ZPN nie znaleziono) — luka weryfikacji, nie zmiana; bilans piramidy się zgadza: 3 = 2 + 1, 2 × 2 = 4 × 1, 4 × 2 = 8 par;
- ✓ plaża: 1 Liga 1–2 awans (II/29 z 19.02.2026), spadek 9–10 — MODEL (bilans 2 ↔ 2); regulaminu 2026 nie dało się ponownie odczytać (pzpn.pl 403).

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

- **Piłka plażowa 2026 (2.1.19, uzupełnienie H6)**: 6 klubów Ekstraklasy 2026 ze źródła związkowego — Kujawsko-Pomorski ZPN, „Historyczny sukces
  Zgody Chodecz Beach Soccer Team!” (https://kpzpn.pl/2026/08/18/historyczny-sukces-zgody-chodecz-beach-soccer-team/): KP Łódź, BSC Termy Poddębice,
  Zgoda Chodecz BST, Hemako Sztutowo, BSC Laktoza Łyszkowice, MUKS Włókniarz Pabianice (uczestnicy finałów MP 6–8.08.2026 w Gdańsku, czyli miejsca 1–8
  Ekstraklasy wg art. 2 ust. 3 regulaminu II/29). Liga `pEkstra|2026` ma je na pierwszych miejscach listy; nazwy wstawiane po losowaniu (los „liga”
  bez zmian); pozostałe 4 drużyny, siła i wyniki — MODEL. Stare zapisy zachowują swoją ligę. I liga futsalu 2026/27: grupy i terminarz publikują
  tylko serwisy nieoficjalne — zostaje MODEL. MMP i CLJ 2026/27 (uchwały VIII/118 i VIII/119 z 21.08.2026): tekstów nadal brak w dokumentach
  pzpn.pl (jest tylko sprawozdanie z posiedzenia Zarządu nr VIII/2026) — gra stosuje regulaminy z 2025.

## Młodzież w futsalu: MMP U-19/U-17/U-15/U-13 i CLJ U-19 (2.1.18, wersja streszczona — H11, H12)
Moduł `mlodziez.ts`, wołany codziennie z `futsalPlazaDnia` (zawsze symulowany, ten sam kod w 4 karierach). Osobny los: losFP "mmpFP"
(MMP) i "cljFP" (CLJ). Edycje sezonu R/R+1 powstają od 15 września; zapis — nowe pole opcjonalne `mlodziez` (stare zapisy bez zmian),
edycje starsze niż poprzedni sezon usuwane. Zakładka „Hala i plaża” (futsal): sekcje MMP (etap, drużyna osoby, podium, ścieżka w finale)
i CLJ (tabele grup ze strefami). Juniorzy — tylko tekst, bez twarzy i zdjęć.

Regulaminy (organ + źródło; pzpn.pl → Dokumenty):
- **MMP w futsalu** — uchwała Zarządu PZPN nr II/28 z 11.08.2025 (Regulamin Rozgrywek Młodzieżowych Mistrzostw Polski w Futsalu na sezon
  2025/2026 i następne): kategorie mężczyzn U-19, U-17, U-15, U-13 (art. 2); kadra na turniej do 14 (art. 3 ust. 3); faza eliminacyjna —
  „o podziale na grupy, systemie rozgrywek eliminacyjnych i liczbie drużyn awansujących […] zdecyduje Komisja ds. Futsalu i Piłki Plażowej
  PZPN”, w U-19 miejsca 3–6 grup CLJ mają zapewniony udział w III fazie (art. 4 ust. 1a); turniej finałowy 16 drużyn: gospodarz, mistrz
  poprzedniego sezonu, 14 z eliminacji, w U-19 miejsca 1–2 grup CLJ (art. 4 ust. 1b); 4 grupy, do ćwierćfinałów po 2 z grupy, pary A1–B2 (25),
  B1–A2 (27), C1–D2 (26), D1–C2 (28), półfinały 25–26 i 27–28, finał i mecz o 3. miejsce, od ćwierćfinałów bez dogrywki — rzuty karne (art. 5);
  wiek (art. 6); czas gry 2×10 w eliminacjach i w U-13, 2×12 „w fazie pucharowej w turniejach finałowych” (art. 1 ust. 1a); 3/1/0 i kryteria:
  mecze bezpośrednie (punkty, bramki), bramki ogółem, losowanie (art. 13); nagrody U-19 6/5/3/2 tys. zł (art. 9 — w grze tylko gablota).
- **CLJ Futsalu U-19** — uchwała Zarządu PZPN nr II/27 z 11.08.2025 (Regulamin Rozgrywek o Mistrzostwo CLJ Futsalu U-19 na sezon 2025/2026):
  maks. 24 drużyny w 4 grupach po maks. 6 (I: warmińsko-mazurski, podlaski, mazowiecki, łódzki; II: pomorski, zachodniopomorski,
  kujawsko-pomorski, wielkopolski; III: dolnośląski, opolski, śląski, lubuski; IV: świętokrzyski, małopolski, podkarpacki, lubelski — art. 1
  ust. 1); w lidze drużyny z poprzedniego sezonu (art. 1 ust. 3); kluby CLJ nie grają eliminacji MMP U-19 (art. 1 ust. 4); 6. miejsce spada,
  uzupełnienie — decyzja Komisji i DRK PZPN (art. 1 ust. 5); mecz i rewanż, 3/1/0 (art. 7); 1–2 → turniej finałowy MMP U-19, 3–6 → III faza
  eliminacji (art. 8). Na sezon 2026/27 Zarząd PZPN przyjął nowe regulaminy MMP (uchwała VIII/118) i CLJ (VIII/119) z 21.08.2026 — ich treści
  nie ma jeszcze w dokumentach pzpn.pl, gra stosuje teksty z 2025 (sprawozdanie z posiedzenia Zarządu PZPN nr VIII/2026).

Model gry (brak w regulaminach — w README, w UI neutralnie):
- eliminacje MMP: I faza — 16 turniejów w ZPN po 4 drużyny (U-19: awans zwycięzców, pozostałe: dwie pierwsze), II faza — turnieje po 4 w
  makroregionach (U-19: dwie pierwsze → III faza z CLJ 3–6, 6 turniejów, awans zwycięzców; pozostałe: 8 zwycięzców + 6 najlepszych drugich);
  turnieje eliminacyjne „każdy z każdym” jednego dnia na obiekcie neutralnym;
- terminy: CLJ od pierwszej soboty października co 14 dni (przerwa 14.12–10.01), I faza — listopad, II — styczeń, III — marzec, finały:
  U-19 maj, U-17 maj, U-15 czerwiec, U-13 czerwiec (3 dni od piątku); grupy turnieju finałowego 2×10 min (regulamin mówi o 2×12 w fazie
  pucharowej); losowanie grup finału — los; miejsca 5–16 wg wyników grup;
- drużyny i siła — fikcyjne (prawdziwych uczestników CLJ i MMP 2026/27 nie ma w dostępnych oficjalnych źródłach); uzupełnienie CLJ po spadku —
  nowa drużyna z tych samych ZPN; mistrz sezonu startuje w następnym finale jako obrońca tytułu;
- drużyna osoby: junior (wiek z art. 6), który w danym sezonie gra w futsal, wystawia drużynę „<drużyna> U-19/U-17” w eliminacjach swojego
  ZPN (zastępuje jedną z drużyn turnieju); wynik fazy i finału w raporcie dnia, miejsce w finale w gablocie; kategorie kobiet — tylko w katalogu.

## Kontrola formatu play-off i finałów (2.1.19 — H8)
Moduł `kontrolaFormatu.ts` (czysta funkcja, bez losu): `kontrolaFinalu(F)` i `kontrolaPucharu(P)` zwracają listę naruszeń formatu rozegranych w tle rozgrywek; `FORMATY_FP` — formaty w jednym miejscu.
- Play-off Futsal Ekstraklasy (regulamin FE 2024/25 i kolejne, art. 4.2.1–4.2.2): 8 drużyn, pary 1–8, 2–7, 3–6, 4–5, półfinały 1/8–4/5 i 2/7–3/6, do 2 zwycięstw (mecz 1 u niżej sklasyfikowanego), finał do 3 (1-2-2), mecz o 3. miejsce do 2; każdy mecz z rozstrzygnięciem — dogrywka 2×5 min (Przepisy Gry w Futsal FIFA 2025/26, Law 10.2: dwie części po najwyżej 5 min), potem rzuty karne (Law 10.3).
- Superpuchar (uchwała PZPN II/24 z 11.08.2025, art. 6): jeden mecz, remis → od razu karne.
- Baraże I/II ligi (II/25 z 11.08.2025, art. 7 ust. 4): punkty, różnica bramek, dogrywka 2×5 min, karne.
- Puchar Polski w futsalu (II/29 z 11.08.2025): 1/2 i finał w dwumeczu, finał 1 i 3 maja; mecze jednorazowe z rozstrzygnięciem.
- MP w piłce plażowej (II/29 z 19.02.2026, art. 2 ust. 3, art. 8): grupy 1-4-5-8 / 2-3-6-7, start 2-2-1-1 pkt, punkty 3/2/1; bez remisów — dogrywka 3 min (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Law 10.2: jedna część do 3 min), potem karne.
Wynik kontroli: wszystkie formaty zaimplementowane w 2.1.17–2.1.18 są zgodne (test na 5 sezonach w obu światach). Brak zmian w losowaniu i wynikach.

## Puchary ZPN — etap wojewódzki Pucharu Polski w futsalu (2.1.19 — H9)
- Źródło: uchwała Zarządu PZPN nr II/29 z 11.08.2025 (Regulamin Rozgrywek o Puchar Polski w Futsalu Mężczyzn na sezon 2025/2026 i następne): etap I prowadzą wojewódzkie ZPN według własnych regulaminów i wyłaniają 16 zdobywców (po jednym z ZPN), którzy wchodzą do I rundy etapu PZPN.
- Gra: zakładka pokazuje 16 zdobywców i finalistów pucharów ZPN (wynik finału); drużyna osoby, która zagrała w finale ZPN, trafia do gabloty (1. lub 2. miejsce) i do raportu dnia.
- Model gry (bez zmian od 2.1.17): 8 drużyn w każdym województwie, 1/4, 1/2 i finał jednym meczem (wrzesień–październik) — regulaminy 16 ZPN różnią się i nie są zebrane w jednym źródle.

## Rozgrywki w tle — sesja 3 (2.1.19): wspólny silnik i rejestr
Moduły `turniej.ts` (silnik: grupy „każdy z każdym” z rewanżem lub bez, mini-turnieje, mecz pucharowy, dwumecz, Final Four; tabela z meczami bezpośrednimi) i `swiat.ts` (rejestr: organ, nazwa, tag losu, etapy, drużyny, drużyna osoby). `swiatDnia` wołane z `futsalPlazaDnia` (zawsze symulowane, 4 kariery 1:1); wyniki w raporcie dnia osób, których drużyna gra; miejsca w gablocie; zakładka „Świat”. Zapis: nowe pole opcjonalne `swiat` (stare zapisy bez zmian), edycje starsze niż 3 lata usuwane. Każda rozgrywka ma własny tag losu — mecze lig, pucharów, finałów i młodzieży z 2.1.17–2.1.18 bez zmian.
- Punkty: futsal 3/1/0; plaża 3 / 2 po dogrywce / 1 po karnych, bez remisów (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Law 10.2). Dogrywka: futsal dwie części do 5 min (Przepisy Gry w Futsal FIFA 2025/26, Law 10.2), plaża jedna do 3 min. Mecze: model Poisson (jak liga gry).

### Zimowe turnieje halowe (H10) — MODEL GRY
Brak ogólnopolskiego regulaminu: zimowe turnieje halowe klubów piłki 11-osobowej organizują kluby, gminy i ZPN-y według własnych zasad. Model: „Zimowy Turniej Halowy” (własna nazwa), druga sobota stycznia, 8 drużyn (kluby osób gry + kluby z ich szczebla i województwa), 2 grupy po 4, półfinały A1–B2 / B1–A2, mecz o 3. miejsce i finał tego samego dnia, mecze na przepisach futsalu; siła drużyny wg szczebla klubu (model). Los: `zimoweFP`.

### Młodzieżowe Mistrzostwa Polski U-21 w piłce nożnej plażowej (H13)
- Źródło: Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026): MMP U-21 w katalogu rozgrywek PZPN; wycofanie z MMP U-21 — wykluczenie i 5000 zł (art. 12 ust. 1b); zgłoszenia do 18.05.2026 (art. 5 ust. 4–5); protokół 3–12 (art. 6 ust. 8); punkty 3/2/1 (art. 8 ust. 1).
- MODEL GRY (regulamin nie podaje formuły): 8 drużyn, 2 grupy po 4, półfinały A1–B2 / B1–A2, o 3. miejsce i finał; trzy dni od drugiej soboty sierpnia, obiekt neutralny; drużyny — zespoły U-21 klubów Ekstraklasy plażowej z gry (inaczej fikcyjne); drużyna osoby: gracz plażowy, który w roku turnieju kończy najwyżej 21 lat (granica kategorii — model z nazwy U-21). Los: `mmpPlazaFP`.

## Akademia — sekcja futsalu juniorów (2.1.19 — H15)
- Źródła: Przepisy Licencyjne dla klubów futsalu na sezon 2021/2022 i następne (uchwała Zarządu PZPN nr V/85 z 25.05.2021), kryterium S.01 — klub zgłasza drużyny do MMP w futsalu w co najmniej dwóch kategoriach, w tym U-19 albo U-17; uchwała Zarządu PZPN nr VII/104 z 30.07.2024, art. 3 — klub z drużynami w piłce i w futsalu: futsal tylko w sekcji własnego klubu; MMP w futsalu (uchwała II/28 z 11.08.2025): kategorie i wiek (art. 6), kadra na turniej do 14 (art. 3 ust. 3).
- Gra (`akademia.ts`): juniorzy klubu z sekcją futsalu (kadra U-21 akademii i młodzi zawodnicy kadry) przypisani do kategorii MMP wg art. 6, kadra turniejowa 14 najlepszych halowo; zakładka Futsal pokazuje drużyny sekcji i spełnienie S.01. Osoba-junior takiego klubu bez gry futsalu w innej drużynie gra MMP w drużynie „<klub> Futsal <kategoria>”.
- Model: które kluby mają sekcję futsalu (bez zmian od 2.0.6); wybór kadry wg oceny halowej. Uwaga: aktualność Przepisów Licencyjnych 2021 na sezon 2026/27 — niezweryfikowana.

### Rozgrywki kobiet — futsal i piłka plażowa (H14, katalog + tabele, w tle)
Postacie gry to mężczyźni — rozgrywki kobiet toczą się w tle, z tabelami i wynikami w zakładce „Świat” (bez osób w składach). Moduł `kobiety.ts`, los `kobietyFP`.
- **Ekstraliga Futsalu Kobiet** — Regulamin Rozgrywek o Mistrzostwo Ekstraligi Futsalu Kobiet na sezon 2021/2022 i następne (PZPN; numer uchwały w PDF nie podany), art. 1: 12 drużyn w 2 grupach po 6 (I — północ, II — południe), mecz i rewanż; miejsca 1–4 → ćwierćfinały w dwumeczach II4–I1, II3–I2, I3–II2, I4–II1; Final Four (gospodarza wybiera Komisja ds. Futsalu i Piłki Plażowej PZPN); 6. miejsca spadają, 5. — baraż z 2. drużynami I ligi; protokół z 9 rezerwowymi (art. 23 ust. 1); gra od 16 lat, wyjątkowo od 15 (art. 12 ust. 9); 1 zawodniczka spoza UE w protokole.
- **I liga futsalu kobiet** — uchwała Zarządu PZPN nr VIII/130 z 30.08.2017: 2 grupy po maks. 6, zwycięzcy grup awansują, 2. miejsca — baraż. Uwaga: regulamin Pucharu Polski 2025 mówi o 32 drużynach I ligi — aktualna struktura I ligi niezweryfikowana (gra stosuje tekst z 2017).
- **Puchar Polski w Futsalu Kobiet** — uchwała Zarządu PZPN nr II/30 z 11.08.2025: etap I w WZPN (16 zdobywców) → runda wstępna → I runda (+32 drużyny I ligi) → 1/16 (+12 Ekstraligi) → 1/8 → 1/4 → 1/2 jednym meczem, gospodarz — niższa klasa → finał w dwumeczu (pkt 10.1).
- **Piłka plażowa kobiet** — Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała II/29 z 19.02.2026): art. 1 ust. 1 f–h (MP, PP i Ekstraklasa kobiet), art. 2 ust. 1 (jedna runda); Ekstraklasa kobiet maks. 6 drużyn, każdy z każdym, wszystkie w MP (art. 2 ust. 3 pkt 7); MP kobiet 8 drużyn — 6 z Ekstraklasy + 2 z Pucharu, grupa 1: miejsca 1, 4, 5 + drużyna z Pucharu, grupa 2: 2, 3, 6 + zdobywca Pucharu (pkt 8); Puchar — formuła wg liczby zgłoszeń (pkt 6).
- MODEL GRY: drużyny i siła (fikcyjne — brak oficjalnych list), terminy, przydział ZPN do grup Ekstraligi (jak grupy I ligi mężczyzn), losowanie Pucharu bez makroregionów (gospodarz — słabsza drużyna), Puchar plażowy kobiet: 8 drużyn (ćwierćfinały, Final Four), po grupach MP kobiet finał zwycięzców i mecz o 3. miejsce drugich drużyn; awanse i spadki opisane w katalogu (drużyny generowane co sezon).

### Liga Mistrzów UEFA w futsalu (H16)
Moduł `europa.ts`, los `europaFP`.
- Źródła: Regulamin UEFA Futsal Champions League 2026/27, art. 14 (documents.uefa.com): faza kwalifikacyjna w mini-turniejach 3–4 drużyn u jednego z klubów, 3/1/0; Path A — obrońca tytułu i kluby z miejsc 1–11 i 16–19 rankingu klubowego; pozostałe — runda wstępna albo Path B; z rundy wstępnej zwycięzcy grup i najlepsze drugie drużyny → Path B; do 1/8: trzy pierwsze drużyny grup Path A i zwycięzcy grup Path B. uefa.com „2026/27 UEFA Futsal Champions League dates, format”: Path A 4 grupy po 4, Path B 4 grupy po 4, 1/8 i 1/4 w dwumeczach (drużyny z miejsc 1–2 Path A grają pierwszy mecz 1/8 na wyjeździe), turniej finałowy 4 drużyn z meczem o 3. miejsce; terminy 2026/27: runda wstępna 25–30.08.2026, główna 27–31.10, 1/8 23.11 i 4.12, 1/4 8 i 19.02.2027, finały 7 i 9.05.2027 (Biel/Bienne). uefa.com „New Futsal Champions League format from 2025/26”: każda federacja — jeden klub, trzy najwyższe w rankingu reprezentacji — dwa (2025/26 i 2026/27: Portugalia, Hiszpania, Kazachstan, Ukraina); Rosja wykluczona. uefa.com „Main round groups”: mistrz Polski Piast Gliwice — Path B, grupa 5 (gospodarz) z Buba Mara, Araz-Naxçivan i Újpest.
- Gra: mistrz Polski (2025/26 — Piast Gliwice; od 2027/28 — zwycięzca play-off Futsal Ekstraklasy z gry) startuje w Path B; zawodnik drużyny mistrza gra w Lidze Mistrzów (raport dnia, gablota).
- MODEL GRY: liczba zgłoszeń (44: 16 Path A, 12 Path B, 12 w rundzie wstępnej — UEFA nie podaje stałej liczby), przydział federacji do ścieżek i siła (kolejność federacji `FEDERACJE_FUTSAL`), etykiety klubów zagranicznych „<kraj> — mistrz” (nazw nie wymyślamy; poza grupą Piasta 2026/27), mini-turnieje na obiekcie neutralnym, losowanie 1/4, pary półfinałów, terminy kolejnych sezonów (te same dni), mistrz Polski bez play-off w grze — ostatni znany.

- Audyt 2.1.22 (b) — źródła: editorial.uefa.com „UEFA Futsal Champions League 2026/27 Preliminary & Main Round Draw Procedure” (8.07.2026) i „Round of 16 and Quarter-Finals – Draw Procedure” (4.11.2026), uefa.com „Main round groups”, „Preliminary round starts Tuesday”. ✓ Path A (obrońca + 11 + rankingi 16–19, 4×4, awans 3), mini-turnieje 4 drużyn 3/1/0, terminy, Final Four z meczem o 3. miejsce. ✗ → poprawione: „a total of 56 clubs from 52 national associations entered” (było 44); runda wstępna — rankingi 24–55, „32 teams … eight groups of four … The eight group winners qualify for Main Round Path B” (było 12, 3 grupy i najlepsza druga); Path B — 8 zwycięzców rundy wstępnej + rankingi 12–15 i 20–23 (było 12 + 4); wszystkie grupy 2026/27 z losowania 8.07.2026 (`ZGLOSZENIA_UFCL_2026`, `LOSOWANIE_UFCL_2026`) z wymianą przy parach zakazanych (Armenia–Azerbejdżan, Kosowo–BiH, Kosowo–Serbia, Ukraina–Białoruś); 1/8 — losowanie z koszyków: rozstawieni (1. i 2. miejsca Path A) grają rewanż u siebie, nierozstawieni (3. miejsca Path A, zwycięzcy Path B) — 1. mecz u siebie; Ukraina–Białoruś nie mogą trafić na siebie; 1/4 „pre-determined” drabinką 1/8 (było: osobne losowanie); Białoruś (Stalitsa Minsk) gra (wcześniej brak w liście federacji). Jedna funkcja zgłoszeń `zgloszeniaUFCL` dla klubów AI i klubu gracza: mistrz Polski (`mistrzPolskiFutsal`, zwycięzca play-off FE z gry) zawsze w miejscu Piasta (indeks 16, Path B). Nowe losy: `ufclFormat` (siła, losowanie 1/8); mecze nowych etapów — wspólny silnik turniejów (`meczT`), istniejące losowania bez zmian. Edycje zapisane przed 2.1.22 (44 kluby) dokończone starym formatem.
- MODEL GRY (2.1.22): dokładne miejsca w rankingu (znane tylko przedziały koszyków), pozycje 3/4 zwycięzców rundy wstępnej w grupach Path B (poza opisaną wymianą Unisport–Újpest), drabinka 1/4 (para 1–2, 3–4 … — drabinka w PDF jest obrazem), gospodarz 1. meczu 1/4, pary półfinałów, mini-turnieje na obiekcie neutralnym, siła z miejsca w rankingu, od 2027/28 te same przedziały i federacje (etykiety „<kraj> — mistrz”), obrońca tytułu w miejscu Sporting CP. Luka: United Galati wycofał się z rundy głównej 2026/27 (data nieznana) — w grze gra.

### Euro Winners Cup — piłka plażowa, kluby (H17)
- Źródła: beachsoccer.com (BSWW) — Euro Winners Cup 2026: 7–14.06.2026, Nazaré (Estádio do Viveiro), faza grupowa w grupach A–I, potem faza pucharowa; en.wikipedia „2026 Euro Winners Cup” (źródło wtórne): 35 klubów z 23 krajów, grupy po 4, od 1/8 finału, kluby z lig krajowych. Edycja 2026 rozegrana przed startem gry (20.07.2026) — gra zaczyna od edycji 2027.
- Gra: Polskę reprezentuje mistrz Polski w piłce plażowej z poprzedniego roku (turniej finałowy MP z gry); zawodnik tej drużyny gra w Nazaré (raport dnia, gablota).
- Audyt 2.1.22 (b) — beachsoccer.com „Euro Winners Cup & Challenge Group Stage Draw” (13.05.2026): ✓ 7–14.06, Nazaré, grupy A–I. ✗ → poprawione: „nine groups of four teams” — 36 klubów (było 35 wg Wikipedii); „the nine group winners and five best runners-up advance automatically to the Round of 16. The remaining four runners-up compete in play-off matches for the final two spots” (było 7 najlepszych drugich bez baraży); 1/8 11.06, półfinały 13.06, finał 14.06 (wyniki na beachsoccer.com; było 12–13.06). Polska 2026 — jeden klub, KP Łódź („Participating Teams”; kraj z nazwy). Jedna funkcja `zgloszeniaEWC` (los `ewcFormat`) dla klubów AI i klubu gracza. Edycje zapisane wcześniej (35) — stary format.
- MODEL GRY (od 2.1.22 — zastępuje liczby z akapitu niżej): 36 klubów (Portugalia jako gospodarz — 4), baraż (najlepszy z czterech drugich z najsłabszym), losowanie 1/8 (zwycięzcy grup A–H rozstawieni), baraż 10.06 i 1/4 12.06, mecz o 3. miejsce; kto z Polski jedzie — BSWW nie publikuje zasad zgłoszeń (luka).
- MODEL GRY: 35 klubów (federacje z kilkoma klubami — model; nazw klubów zagranicznych nie wymyślamy — etykiety „<kraj> — mistrz”), 9 grup, do 1/8 zwycięzcy grup i 7 najlepszych drugich drużyn (regulaminu BSWW nie opublikowano — „play-off słabszych drugich” uproszczony), 1/8, 1/4, półfinały, o 3. miejsce, finał; termin — tydzień od pierwszej niedzieli czerwca; siła wg kolejności federacji `FEDERACJE_PLAZA` (model). Los `europaFP`.

### Mistrzostwa Europy w futsalu z eliminacjami — kadra A (H18)
Moduł `reprezentacje.ts`, los `reprFP`. Osoba gra w meczach Polski, gdy spełnia próg powołania kadry A (ten sam co zgrupowania — `progKadry`, kadry.ts); każdy mecz trafia do historii powołań (statystyki kadry), raport dnia, miejsce turnieju — gablota.
- Źródła: uefa.com „Futsal EURO 2026: Entries, format, calendar” — od 2022 co 4 lata, 16 drużyn; eliminacje 2026: runda wstępna 12 drużyn w 3 mini-turniejach (awans 2), runda główna 40 drużyn w 10 grupach po 4 (mecz i rewanż), 10 zwycięzców awansuje, 8 najlepszych drugich → 4 dwumecze barażowe; 34 najwyżej sklasyfikowane od rundy głównej; finały: 4 grupy po 4, dwie najlepsze do ćwierćfinałów. uefa.com „Spain return to summit: Futsal EURO 2026 at a glance” — EURO 2026 (21.01–7.02.2026, Ryga, Kowno, Lublana): Hiszpania — Portugalia 5:3, 3. miejsce Chorwacja (karne z Francją); Polska (grupa D): Węgry 2:4, Włochy 0:4, Portugalia 2:3 — zapis historyczny w zakładce Kadry. uefa.com „Record number of interested bidders to host UEFA Futsal EURO” — EURO 2030: styczeń–luty 2030, kandydaci: Chorwacja, Finlandia, Francja, Gruzja, Kazachstan, Polska, Hiszpania; wybór we wrześniu 2027.
- MODEL GRY: eliminacje EURO 2030 wg formatu 2026 (format 2030 nieogłoszony), terminy eliminacji (runda wstępna styczeń 2028, główna kwiecień 2028 – kwiecień 2029, baraże wrzesień 2029), gospodarz — los spośród 7 kandydatów (30.09.2027), skład finałów 16 = gospodarz + 10 zwycięzców grup + najlepsza druga drużyna + 4 zwycięzców baraży (przy jednym gospodarzu), mecz o 3. miejsce, siła reprezentacji (kolejność federacji), etap ujawniany po jego ostatnim dniu (wersja streszczona).

### Mistrzostwa Europy U-19 w futsalu (H19)
- Źródło: uefa.com „2027 U19 Futsal EURO: Match dates” — edycja 2027 w Astanie, 26.09–3.10.2027, 8 drużyn (gospodarz Kazachstan + 7), dwie grupy po 4, półfinały i finał; eliminacje: 37 zgłoszeń, runda wstępna 19–24.01.2027 (12 drużyn, 3 grupy, awans zwycięzców), runda główna 30.03–4.04.2027 (7 grup po 4, awans zwycięzców). Poprzednie edycje: 2019, 2022, 2023, 2025.
- Gra: reprezentacja Polski U-19 w futsalu gra eliminacje; powołany junior (próg kadry U-19 — kadry.ts) gra w meczach (historia kadry, raport dnia, gablota).
- MODEL GRY: kolejne edycje co 2 lata (2029, 2031 …) w tym samym formacie i terminach (UEFA nie podaje stałego cyklu), gospodarz od 2029 — los z czołówki federacji, przydział do rund wg siły (25 od rundy głównej, 12 we wstępnej), półfinały A1–B2 / B1–A2, brak meczu o 3. miejsce (źródło go nie wymienia), siła reprezentacji.

- Przegląd źródeł (2.1.19): uefa.com „Under-19 Futsal EURO main round groups” (26.11.2026) — 7 grup rundy głównej z losowania UEFA w grze od edycji 2027 (`U19_GLOWNA_2027`), w tym grupa 6: Portugalia (gospodarz), Polska, Anglia, zwycięzca grupy C rundy wstępnej; zwycięzcy grup A, B i C wstępnej trafiają do grup 4, 1 i 6. Skład rundy wstępnej (12 drużyn) — MODEL (kolejne federacje). Edycje zapisane wcześniej zachowują swoje losowanie.
### Mistrzostwa Europy kobiet w futsalu (H20, katalog, w tle)
- Źródło: uefa.com „UEFA Women's Futsal EURO 2027 dates and format” — 4. edycja: Osijek (Chorwacja), 14–21.03.2027, 8 drużyn, odtąd co 4 lata (edycje 2019, 2022, 2023 — turnieje 4 drużyn, wszystkie wygrała Hiszpania); eliminacje: runda główna (marzec 2026, 12 drużyn — przed startem gry), runda elitarna 7–11.10.2026 — 4 grupy po 4, awans zwycięzców i 2 najlepszych drugich; baraż w listopadzie 2026.
- Gra: wyniki i tabele w zakładce „Świat” (postacie gry to mężczyźni — bez osób w składach).
- MODEL GRY: skład rundy elitarnej (16 federacji — wyniki rundy głównej 2026 nieznane), baraż = dwumecz 3. i 4. najlepszej drugiej drużyny, finały: 2 grupy po 4, półfinały i finał; następne edycje co 4 lata (2031 …) w tym formacie, gospodarz — los; siła; udział Polski — niezweryfikowany (w grze wg losu i siły).

- Przegląd źródeł (2.1.19): uefa.com „UEFA Women's Futsal EURO 2027 elite round guide” (11.10.2026) — grupy rundy elitarnej w grze (`KOBIETY_ELITARNA_2027`): 1 — Portugalia, Finlandia, Holandia, Czechy; 2 — Węgry, Szwecja, Słowacja, Bośnia i Hercegowina; 3 — Hiszpania, Włochy, Francja, Słowenia; 4 — Polska, Norwegia, Ukraina, Belgia. W rzeczywistości awansowały Węgry, Włochy, Polska (debiut), Portugalia, Hiszpania i Szwecja, baraż Finlandia — Norwegia; w grze wyniki rundy elitarnej są symulowane (jak wszystkie mecze po starcie gry).
### Mistrzostwa Świata FIFA — futsal i piłka plażowa, z eliminacjami (H21)
- Futsal — uefa.com „2028 Futsal World Cup qualifying: how it works”: MŚ 2028 7–29.10.2028, 24 drużyny (gospodarz nieogłoszony), Europa — 7 miejsc (6, gdy gospodarz z UEFA); eliminacje UEFA: runda wstępna 24 drużyny (6 grup po 4, awans 2), runda główna 36 (12 grup po 3, mecz i rewanż, plus baraże), runda elitarna 20 (5 grup po 4, plus baraże). inside.fifa.com — MŚ 2024 (Uzbekistan): 6 grup po 4, potem 1/8 finału; finał Brazylia — Argentyna 2:1, 3. miejsce Ukraina.
- Plaża — inside.fifa.com: MŚ 2025 (Seszele, 1–11.05.2025), 16 drużyn, 32 mecze, Brazylia — Białoruś 4:3, 3. miejsce Portugalia; MŚ 2027 — Salwador (Rada FIFA, 16.12.2026), „druga połowa 2027”, daty nieogłoszone — w grze turniej finałowy w listopadzie 2027 (MODEL), kolejne edycje w maju. beachsoccer.com — europejskie kwalifikacje do MŚ 2025 (BSWW, Kadyks, 4–13.10.2024): 24 drużyny, 6 grup po 4, 1/8 finału, dwie grupy po 4, po dwie najlepsze — 4 miejsca.
- Historia (zakładka Kadry): MŚ 2024 w futsalu, MŚ 2025 na plaży, MŚ kobiet w futsalu 2025 (Filipiny, Brazylia — Portugalia 3:0).
- Gra: powołany zawodnik (próg kadry A futsalu / plaży — kadry.ts) gra w meczach Polski (historia kadry, raport dnia, gablota). Los `reprFP`.
- MODEL GRY: przejście z rundy głównej do elitarnej (12 zwycięzców + 8 najlepszych drugich — baraże rundy głównej uproszczone), baraże elitarne (4 najlepsze drugie → 2 dwumecze), terminy eliminacji, uczestnicy spoza Europy i ich siła (kraje z ostatnich turniejów — lista modelowa, bez rozkładu miejsc konfederacji), termin MŚ plażowych 2027 (maj — jak 2025), kwalifikacje plażowe do MŚ 2027 w formacie 2025 (październik 2026), format finałów plażowych: 4 grupy po 4, ćwierćfinały, półfinały, o 3. miejsce, finał (32 mecze jak w 2025), kolejne MŚ plażowe co 2 lata, w futsalu co 4.

- Przegląd źródeł (2.1.19): uefa.com „2028 Futsal World Cup qualifying: Main round groups” (9.12.2026) — eliminacje 2028 w grze od rundy głównej (runda wstępna rozegrana przed startem gry): 12 grup z losowania 19.06.2026 (`MS_GLOWNA_2028`, grupa 5: Bośnia i Hercegowina, Irlandia Północna, Polska), okna 14–21.10, 6–11.11, 8–9.12.2026 i 23.02–3.03.2027; do rundy elitarnej 12 zwycięzców i 4 najlepsze drugie drużyny, pozostałe 8 drugich — baraże 12–21.04.2027 (losowanie otwarte); runda elitarna 6–15.09, 11–20.10, 13–22.12.2027 (5 grup po 4, mecz i rewanż); 5 zwycięzców do finałów, 4 najlepsze drugie — baraże 10–19.04.2028. Gospodarz MŚ 2028 — nadal nieogłoszony (inside.fifa.com: terminy 7–29.10.2028 z kalendarza 2025–2028). Białoruś i Irlandia Północna dopisane do federacji UEFA w futsalu. Edycja zapisana wcześniej kończy się w dawnym formacie. MODEL: rozkład meczów w oknach.
### Euro Beach Soccer League (H22)
- Źródła (format od 2026): beachsoccer.com — „Road to Viareggio: Euro Beach Soccer League 2026 venues and dates defined” (20.03.2026): Dywizja A — 16 drużyn w 4 grupach po 4 wg tabeli 2025; grupy A i B — El Puerto de Santa María (20–24.05), C i D — Mołdawia (29.07–2.08); do Superfinału (Viareggio, do 13.09) — 4 najlepsze z każdego turnieju (wariant: gdy gospodarz Włochy jest 5. lub 6. — Włochy, po 3 najlepsze i najlepsza 4. drużyna); Superfinał: 2 grupy po 4, półfinały 1A–2B i 1B–2A, mecz o 3. miejsce, finał; runda spadkowa — po 2 najsłabsze z każdego turnieju, każdy z każdym, 2 ostatnie spadają; Dywizja B — jeden turniej (Batumi, 15–19.07), 4 najlepsze z fazy grupowej do półfinałów, obaj zwycięzcy półfinałów awansują. „Euro Beach Soccer League Superfinal Viareggio 2026 groups confirmed” (6.08.2026): grupa A — Włochy, Dania, Niemcy, Mołdawia; grupa B — Hiszpania, Portugalia, Białoruś, Szwajcaria (Polski nie ma). Sezon 2025: Superfinał w Viareggio (9–14.09.2025), spadek Łotwy i Gruzji, awans Litwy i Rumunii. Zwycięzca 2026 (Hiszpania, 2. Włochy) — en.wikipedia, źródło wtórne.
- Poprawka 2.1.19: dawny wpis „Polska — 5. miejsce w Dywizji A 2026” (źródło wtórne) był sprzeczny ze składem Superfinału — historia mówi teraz „poza Superfinałem”.
- Gra: od 2027 format 2026 (etapy a1, a2, b, bsf, spad, sfg, sf, o3, f); skład dywizji w kolejnych sezonach — awanse i spadki z poprzedniej edycji. Edycje zapisane wcześniej w formacie 12 + 10 kończą się w starym formacie, a następny sezon zaczyna się w nowym od składów wyjściowych. Powołany zawodnik plażowy (próg kadry A — kadry.ts) gra w meczach Polski; los `reprFP`.
- MODEL GRY: skład Dywizji A 2027 poza ośmioma drużynami Superfinału 2026 (dawny skład gry z Dywizji A, Rumunia i Litwa, Azerbejdżan) i skład Dywizji B (10 drużyn w 2 grupach po 5); wariant „Włochy 5.–6.” pominięty; „2 najsłabsze z turnieju” = 4. miejsca grup; półfinały i finały turniejów fazy zasadniczej pominięte (nie wpływają na awans); rozstawienie Superfinału — los; siła; terminy kolejnych sezonów — te same dni.

### Igrzyska Europejskie i turnieje towarzyskie reprezentacji (H23)
- Igrzyska Europejskie 2027 (Stambuł): program 26 dyscyplin zatwierdzony 13.03.2026 — bez piłki nożnej plażowej (ANOC „4th European Games Istanbul 2027 confirmed with 26 sports in the programme”) → w grze nie ma turnieju igrzysk. Igrzyska Europejskie 2023 (Kraków-Małopolska): piłka plażowa w Tarnowie, 8 drużyn mężczyzn i 6 kobiet (beachsoccer.com, european-games.org) — zapis w historii (medalistów nie podajemy — niezweryfikowani).
- Turniej towarzyski reprezentacji futsalu — MODEL GRY (brak jednego źródła; reprezentacje grają towarzyskie turnieje 4 drużyn w oknach meczowych): co roku w listopadzie, Polska + 3 reprezentacje UEFA (los), każdy z każdym w 3 dni; powołany zawodnik gra w meczach (historia kadry). Zgrupowania i mecze towarzyskie z 2.0.6 (kadry.ts) — bez zmian.

### Ranking reprezentacji i rozstawienia (H24)
Moduł `ranking.ts` (nowe pole opcjonalne zapisu `ranking`).
- Źródła: FIFA Futsal World Ranking — od 2024, mężczyźni i kobiety, metoda Elo, podstawa rozstawień MŚ (inside.fifa.com „FIFA launches FIFA Futsal World Ranking for women's and men's senior national teams”); UEFA rozstawia losowania eliminacji futsalu wg współczynnika reprezentacji (uefa.com — artykuły o formatach EURO 2026 i eliminacji MŚ 2028); BSWW publikuje ranking reprezentacji w piłce plażowej (beachsoccer.com/rankings).
- Gra: po każdym etapie rozgrywek seniorskich reprezentacji mężczyzn (EURO, MŚ, EBSL, turniej towarzyski) punkty zmieniają się wzorem Elo: P = P0 + I·(W − We), We = 1 / (10^(−dr/600) + 1); W: wygrana 1, remis 0,5, porażka 0, wygrana po karnych 0,75, porażka po karnych 0,5 (zasady rankingu FIFA). Siła reprezentacji w nowych losowaniach i rozstawienie do koszyków — z punktów rankingu. Zakładka Kadry: czołówka i miejsce Polski.
- MODEL GRY: punkty startowe z kolejności federacji (lista modelowa — prawdziwych punktów FIFA/UEFA/BSWW nie wpisujemy), wagi meczów I: towarzyski 10, eliminacje 25, turniej finałowy 50 (FIFA stosuje inne wagi zależne od rangi), przeliczenie punktów na siłę meczową; U-19 i kobiety — bez rankingu w grze.

## Sędziowie futsalu i piłki plażowej (2.1.19 — H27)
Moduł `sedziowie.ts` (nowe pole opcjonalne zapisu `sedziowie`, los `sedziowieFP` — wyniki meczów bez zmian).
- Źródła: Konwencja Sędziowska PZPN (tekst jednolity — uchwała Zarządu PZPN nr VII/93 z 13.06.2022, zm. IX/133 z 24.09.2024): szczebel centralny futsalu (Ekstraklasa, I i II liga, Puchar Polski na szczeblu centralnym), w Kolegium Sędziów PZPN — Zespół Futsalu KS PZPN; te same zasady obejmują sędziów tylko futsalu lub tylko piłki plażowej (Definicje pkt 4 i 16, § 28 ust. 2). Uchwała Zarządu PZPN nr III/34 z 9.02.2022 („Zasady awansów i spadków sędziów szczebla centralnego futsalu”): poziomy Ekstraklasa i TopAmator (A, B, C), uprawnienia na sezon, limit wieku 48 lat, liczbę sędziów w klasach ustala ZF KS PZPN, TopAmator A może prowadzić Ekstraklasę (rozdz. I pkt 2 i 8, rozdz. II pkt 1–3); lista FIFA — sędzia Ekstraklasy z co najmniej 15 meczami Ekstraklasy, angielski (rozdz. VII). Regulamin Futsal Ekstraklasy art. 25.1 — obsady wyznacza ZF KS PZPN. Przepisy Gry w Futsal FIFA 2025/26, Przepis 5–6: dwóch sędziów + do trzech asystentów (trzeci, czwarty, mierzący czas; trzeci i mierzący czas obowiązkowi w meczach międzynarodowych). Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 5–6: dwóch sędziów + trzeci, czwarty, mierzący czas.
- Gra: pula sędziów (unikalne osoby) w klasach, obsada każdego meczu ligi (Ekstraklasa — klasa Ekstraklasa / TopAmator A, I liga — TopAmator A/B, II liga — B/C, III liga — sędziowie ZPN), licznik meczów, awanse i spadki po sezonie, odejście po 48. roku życia; zakładka: sędziowie następnego meczu i liczebność klas.
- MODEL GRY: liczebność klas (24 / 20 / 20 / 20, plaża 16), wiek i oceny, trzeci sędzia i mierzący czas w Ekstraklasie i I lidze (Przepisy dopuszczają, regulaminy nie przesądzają), awanse/spadki po 2 sędziów wg oceny, lista FIFA przy ocenie ≥ 85.

## Licencje klubowe w futsalu (2.1.19 — H29)
Moduł `licencja.ts`, los `licencjaFP`.
- Źródła: Przepisy Licencyjne dla klubów futsalu na sezon 2021/2022 i następne (uchwała Zarządu PZPN nr V/85 z 25.05.2021): kryteria prawne, sportowe, infrastrukturalne, personalne, finansowe; Komisja ds. Licencji Klubowych PZPN, odwołanie do Komisji Odwoławczej w 5 dni; dokumenty do 10.06 (Futsal Ekstraklasa) / 15.06 (I liga), decyzje do 25.06 / 30.06; sankcje 100–5000 zł albo 1–5 pkt; S.01 (MMP w ≥ 2 kategoriach, w tym U-19 lub U-17), S.02 (≥ 2 młodzieżowców w protokole przy 14), I.03 (sektor gości ≥ 5% miejsc, min. 15), I.04 (boisko ≥ 38 × 18 m), P.04 (trener z ważną licencją), F.01–F.03 (brak przeterminowanych zobowiązań na 31.05). Regulamin Futsal Ekstraklasy art. 2.1–2.3, 23.1–23.4 — licencja i protokół weryfikacji hali. Aktualność przepisów z 2021 — niezweryfikowana.
- Gra: postępowanie licencyjne drużyny osoby w Futsal Ekstraklasie i I lidze na sezon (kryteria spełnione / niespełnione, decyzja, sankcja) — zakładka Futsal.
- MODEL GRY: spełnienie kryteriów (los zależny od ligi), wysokość sankcji, wynik odwołania; brak wycofań z powodu licencji; sankcja punktowa pokazywana, ale nie odejmowana w tabeli (tabela ligi bez zmian — zgodność zapisów).

## Obiekty: hale futsalu i areny plażowe (2.1.19 — H30, H31)
Moduł `obiekty.ts` (deterministycznie z nazwy drużyny, los `obiektyFP`); zakładka: obiekt drużyny osoby.
- **Hala (H30)** — Przepisy Gry w Futsal FIFA 2025/26, Przepis 1: boisko w meczach międzynarodowych 38–42 × 20–25 m, w pozostałych 25–42 × 16–25 m, linie 8 cm, bramka 3 × 2 m; Przepisy Licencyjne dla klubów futsalu (PZPN V/85 z 25.05.2021) I.04 — boisko co najmniej 38 × 18 m, I.03 — sektor gości ≥ 5% miejsc, min. 15; Regulamin Futsal Ekstraklasy art. 23 — protokół weryfikacji hali. MODEL GRY: wymiary w dozwolonych przedziałach wg szczebla (Ekstraklasa / I liga ≥ 38 × 20), pojemność (np. Ekstraklasa 500–3000), koszt wynajmu hali za mecz (zł) — brak źródeł z cenami, wartości modelowe.

### Sezonowa arena plażowa (H31)
- Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 1: boisko 35–37 × 26–28 m, linie z taśmy 10 cm, piasek drobny, w zawodach międzynarodowych co najmniej 40 cm, bramka 5,5 × 2,2 m, pole karne 9 m od linii bramkowej. Rozgrywki plażowe PZPN — sezon letni (Regulamin Rozgrywek Piłki Plażowej 2026, uchwała II/29 z 19.02.2026).
- Gra (`obiekty.ts`): arena drużyny plażowej osoby — wymiary z Przepisu 1, głębokość piasku ≥ 40 cm, pojemność trybun tymczasowych, koszt rozstawienia na sezon; arena stoi od 1 czerwca do 31 sierpnia (poza sezonem — „rozebrana”).
- MODEL GRY: pojemność (60% hali tego szczebla), koszt rozstawienia areny (zł), daty sezonu areny.

## Budżet drużyny: sponsorzy, nagrody, premie (2.1.19 — H32)
Moduł `budzet.ts` (los `budzetFP`) — widok budżetu sezonu drużyny osoby (zakładka Futsal / Plaża). Finanse klubu piłki 11-osobowej bez zmian (tylko widok).
- Kwoty z regulaminów: Superpuchar Polski w futsalu — 10 000 zł zwycięzca / 5 000 zł finalista (uchwała PZPN II/24 z 11.08.2025, art. 4); MMP U-19 w futsalu — 6 / 5 / 3 / 2 tys. zł (II/28 z 11.08.2025, art. 9); piłka plażowa 2026 — wpisowe Ekstraklasa M 1000 zł, I liga 500 zł (II/29 z 19.02.2026, art. 5 ust. 3), nagrody kobiet: mistrz 13 000 zł, Puchar 12 000 zł (art. 15); kary za niestawienie: I liga futsalu 5000 zł, II liga 2000 zł (II/25 art. 9 ust. 4), plaża 1000 zł (II/29 art. 12 ust. 1); sędziów Futsal Ekstraklasy opłaca PZPN (Regulamin FE art. 3.7 i 25.1).
- MODEL GRY: sponsor tytularny, sponsorzy lokalni, dotacja miasta (kwoty wg szczebla), premie za zwycięstwa, podróże, sędziowie niższych lig, zwrot kosztów 14 zawodników z protokołu (stawka z umowy osoby), wynajem hali / rozstawienie areny (obiekty.ts).

## Okna rejestracyjne i transfery — futsal i plaża (2.1.19 — H33)
Moduł `okna.ts`; wpływ na grę: dołączenie do drużyny poza oknem → uprawnienie w Extranecie od otwarcia kolejnego okna (`uprawnionyOd` — nowe pole opcjonalne), mecze wcześniejsze bez zawodnika; po ostatnim oknie sezonu — dołączenie niemożliwe.
- Źródła: Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 9.3 — okno letnie od 1 lipca do ostatniego piątku przed rundą jesienną (do 16:00), okno zimowe — terminy ustala Zarząd Futsal Ekstraklasy sp. z o.o.; art. 9.6 — wnioski tylko przez Extranet. Uchwała Zarządu PZPN nr II/25 z 11.08.2025 (I i II liga) art. 10 ust. 1–3 (Extranet) i ust. 5–7: okno letnie od 1 lipca do piątku przed rozpoczęciem rundy jesiennej, okno zimowe od ostatniego meczu rundy jesiennej do piątku przed rundą wiosenną; zawodnicy łączący grę z piłką 11-osobową — uprawnienie tylko w oknach. Uchwała Zarządu PZPN nr VII/104 z 30.07.2024, art. 4 — w sezonie najwyżej jeden klub drugiej dyscypliny: zmiana drużyny futsalu w trakcie sezonu i wypożyczenia w drugiej dyscyplinie nie występują (łączący grę — bez wypożyczeń; zawodnik z dyscypliną główną futsal — wypożyczenia od 2.1.22, sekcja niżej). Piłka plażowa 2026 (II/29 z 19.02.2026): listy zawodników najpóźniej 7 dni przed rozgrywkami (art. 5 ust. 5), w sezonie do 3 zawodników spoza klubu (art. 6 ust. 4).
- MODEL GRY: okno zimowe Futsal Ekstraklasy jak w I/II lidze (terminy Zarządu FE nieopublikowane); III liga ZPN jak II liga; letnie turnieje — bez okien; runda jesienna = pierwsza połowa terminarza; plaża — zgłoszenie po terminie działa od pierwszego zjazdu ≥ 7 dni później.

### Wypożyczenia w hali i dopisani na plaży (2.1.22 — d)
Moduł `wypozyczeniaFP.ts` (reguły), akcje w `dzien.ts` (`wypozycz`, `powrotZWypozyczenia`); nowe pola opcjonalne: `OfertaFP.wypozyczenie`, `UdzialFP.wypozyczenie`, `UdzialFP.dopisany`.
- Audyt okien (H33) wobec źródeł: ✓ FE art. 9.3 a/ — okno letnie 1.07 – ostatni piątek przed rundą jesienną; ✓ FE art. 9.3 b/ — okno zimowe ustala Zarząd FE (w grze MODEL: jak I/II liga — od ostatniego meczu jesieni do piątku przed wiosną, II/25 art. 10 ust. 5–7); ✓ FE art. 9.7 e/ — łączący grę z 11 × 11 tylko w oknach; ✓ VII/104 art. 4 ust. 3 — w sezonie mecze tylko jednego klubu drugiej dyscypliny; ✗ (do 2.1.21) FE art. 9.9 — „uprawnienie czasowe” (wypożyczenie) w futsalu istnieje, w grze go nie było; ✗ (do 2.1.21) II/29 art. 6 ust. 4 — limit 3 dopisanych w sezonie był tylko w Zasadach (`kadraPlazyOk`), bez wpływu na dołączenie.
- Rozbieżność źródeł: FE art. 9.7 f/ dopuszcza uprawnienie łączącego grę w innym klubie futsalu w tym samym sezonie (w oknie, za zgodą klubu macierzystego), a uchwała PZPN VII/104 art. 4 ust. 3 — mecze tylko jednego klubu drugiej dyscypliny w sezonie. W grze obowiązuje uchwała PZPN (akt wyższy, FE art. 9.7 e/ sam do niej odsyła).
- Wypożyczenie: tylko zawodnik z dyscypliną główną futsal (bez klubu 11-osobowego), tylko w otwartym oknie, tylko ligi futsalu (bez letnich turniejów i bez plaży); nowa drużyna przerywa grę w macierzystej (FE art. 9.9); bez podwypożyczenia i bez przejścia w trakcie wypożyczenia (FIFA RSTP art. 10, jak w 11 × 11).
- Limity — wspólne stałe i zwolnienie z `rynekTransferowy/przepisy.ts` (VIII/124 § 26 ust. 4–7: 8 do / 8 z drużyny, para 4, do 21 lat poza limitem, amatorzy bez limitu), liczone wśród osób gry. Uchwała V/82 (status zawodników futsalu) utraciła moc na mocy VII/104.
- Plaża: po terminie list (7 dni przed 1. zjazdem) dołączenie = dopisanie w trakcie sezonu; w drużynie najwyżej 3 dopisanych (II/29 art. 6 ust. 4, `kadraPlazyOk`).
- MODEL GRY: 35% ofert przejścia to wypożyczenia, z okna letniego pół na pół „na rundę” (powrót po ostatnim meczu jesieni, w oknie zimowym) albo „do końca sezonu”, z zimowego — do końca sezonu (losFP „wypozyczenieFP”; VIII/124 § 26 — najwyżej do końca sezonu, FIFA RSTP art. 10 — co najmniej do następnego okna). Luka danych: regulamin I/II ligi futsalu (II/25) i terminy Zarządu FE nie podają osobnych limitów wypożyczeń w futsalu; tekst VIII/124 zweryfikowany tylko pośrednio (komentarz rynku 11 × 11) — oficjalna kopia na pzpn.pl niedostępna (403).

## Frekwencja, bilety, transmisje (2.1.19 — H35) — MODEL GRY
Moduł `frekwencja.ts` (los `frekwencjaFP`). Brak źródeł z liczbami (frekwencje, ceny biletów, umowy transmisyjne Futsal Ekstraklasy i niższych lig nie są wpisywane) — wszystkie wartości z silnika: pojemność hali (obiekty.ts), miejsce w tabeli obu drużyn, derby (to samo miasto), końcówka sezonu; sektor gości ≥ 5% miejsc, min. 15 (Przepisy Licencyjne futsalu I.03, PZPN V/85).
- Model: wypełnienie hali 25–95%, bilet wg szczebla (Ekstraklasa 15–30 zł, I liga 10–20 zł, niżej 0–10 zł), transmisja: Futsal Ekstraklasa — każdy mecz w internecie, część także w TV; I liga i Ekstraklasa plażowa — część w internecie; niżej — brak. Zakładka: średnia i rekord frekwencji u siebie, liczba transmisji; bilety w budżecie drużyny (H32).

## Kariera dwutorowa i stałe przejście do futsalu / na plażę (2.1.19 — H37)
Moduł `glowna.ts` (nowe pole opcjonalne `glowna`), los `glownaFP` (decyzje AI).
- Źródło: uchwała Zarządu PZPN nr VII/104 z 30.07.2024: art. 2 — klub macierzysty to klub, w którym zawodnik jest uprawniony, łączenie dopiero po uprawnieniu w nim; art. 5 — w klubie drugiej dyscypliny bez kontraktu zawodowego. Wolny zawodnik (bez klubu piłki 11-osobowej), który wybiera futsal (albo plażę) jako dyscyplinę główną, jest uprawniony w klubie tej dyscypliny — zgoda innego klubu niepotrzebna, kontrakt zawodowy możliwy (zakaz z art. 5 dotyczy klubu drugiej dyscypliny). Podpisanie umowy w piłce 11-osobowej przywraca układ „piłka — dyscyplina główna”.
- Gra: przycisk „Przejdź na stałe” (zakładka Futsal / Plaża, tylko wolny zawodnik), oferty futsalu dla zawodnika bez klubu 11-osobowego w dyscyplinie głównej, sekcja „Kariera dwutorowa” w Historii (piłka 11-osobowa, futsal, plaża). Te same funkcje dla gracza i AI (4 kariery).
- MODEL GRY: wynagrodzenie zawodowe = 3 × zwrot kosztów, decyzja AI (wolny zawodnik ≥ 27 lat, ocena halowa ≥ 60, gra w futsal — szansa), zawodnik z umową musi ją najpierw rozwiązać (przejście tylko jako wolny zawodnik).

## Licencje trenerskie w futsalu — UEFA Futsal C, B, A (2.1.19 — H38)
Moduł `trener.ts` (nowe pole opcjonalne `trenerzy`); te same funkcje dla menedżera (klucz „menedzer”) i postaci zawodnika (jego id).
- Źródła: UEFA Coaching Convention 2025 — dyplomy podstawowe Futsal C, Futsal B, Futsal A; minimalnie 60 / 120 / 180 godzin kontaktowych (połowa w sali, połowa w praktyce); przyjęcie na Futsal A — ważna licencja Futsal B i co najmniej rok pracy jako pierwszy trener lub asystent w futsalu po uzyskaniu B (art. 23); licencje wg Konwencji 2020 zachowują ważność; w piłce plażowej UEFA nie prowadzi dyplomów. uefa.com „UEFA coaching licences: every course for which UEFA sets minimum” — Futsal B 120 h, warunek UEFA C lub krajowy certyfikat futsalu. Przepisy Licencyjne futsalu (PZPN V/85) P.04 — trener pierwszej drużyny z ważną licencją.
- Gra: zakładka Zasady — posiadane licencje, kurs w toku (godziny), sezony pracy w futsalu, zapis na kurs (warunki), zaliczenie → licencja (raport dnia w karierze zawodnika).
- MODEL GRY: tempo 12 godzin kontaktowych tygodniowo, opłaty (1500 / 4000 / 8000 zł — tylko informacja), rok pracy w futsalu = sezon menedżera klubu z sekcją futsalu (model), warunek UEFA C dla Futsal B realizowany kursem Futsal C; godziny i program Szkoły Trenerów PZPN — niezweryfikowane.

## Reprezentacje hali i plaży — audyt wobec UEFA / FIFA / BSWW (2.1.23 a)
Moduły `reprezentacje.ts`, `kadry.ts`, `dzien.ts`. Bez nowych losowań (zwolnienia i progi to czysty odczyt; istniejące strumienie bez zmian).
- ✓ Okna kadry A futsalu (`OKNA_FIFA_FUTSAL`) = FIFA Futsal International Match Calendar 2025–2028 (FIFA, wersja ostateczna 28.08.2025), co do dnia i typu: 2025 — 27.01–5.02, 3–12.03, 7–16.04, 15–24.09, 13–22.10, 9–12.11 (II), 15–24.12; 2026 — 6–15.04, 12–21.10, 2–11.11, 6–9.12 (II); 2027 — 22.02–3.03, 12–21.04, 6–15.09, 11–20.10, 13–22.12; 2028 — 10–19.04, 3–6.09 (II), 10–13.12 (II); Type I: „Monday morning to Wednesday night (following week)”, do 4 meczów; Type II: od niedzieli, do 2.
- ✗ → poprawione: komentarz w kadry.ts przypisywał EURO okno 24.01–6.02.2028 — w IMC to „Championships for »A« representative teams of all confederations”; UEFA gra EURO co 4 lata (2026, 2030 — uefa.com „Futsal EURO 2026: Entries, format, calendar”).
- ✓ MŚ futsalu 2028 — eliminacje UEFA (uefa.com „2028 Futsal World Cup qualifying: how it works” i „Main round groups”; regulamin UEFA 2026–28, art. 21): runda główna 12–21.10, 2–11.11, 6–9.12.2026, 22.02–3.03.2027, baraże 12–21.04.2027, elitarna 6–15.09, 11–20.10, 13–22.12.2027, baraże 10–19.04.2028 — wszystkie mecze gry w tych oknach.
- ✗ → poprawione: terminy eliminacji EURO 2030 (MODEL) leżały poza oknami IMC 2028 (wstępna 25.01.2028 — okno mistrzostw konfederacji, główna 3–6.04.2028 i 2–5.10.2028 — w czasie MŚ). Teraz jak w cyklu EURO 2026 (wstępna 8–17.04.2024, główna w 4 oknach 9.12.2024–16.04.2025, baraże 18–24.09.2025 — uefa.com): wstępna 10–14.04.2028, główna 10 i 13.12.2028, 25 i 28.02, 14 i 17.04.2029, baraże 8 i 12.09.2029. MODEL: okna 2029 jak 2027 (IMC 2029+ nieopublikowany). Format EURO 2030 nieogłoszony — nadal format 2026. Edycja z rozegraną już styczniową rundą wstępną zostaje w dawnych terminach.
- ✗ → poprawione: kwalifikacje europejskie MŚ plażowych 2027 grały się w grze 4–12.10.2026, a beachsoccer.com („El Salvador appointed host nation…”, 16.12.2026) podaje, że 4 miejsca UEFA są jeszcze do rozstrzygnięcia (rozkład: AFC 3, CAF 2, Concacaf 2, CONMEBOL 3, OFC 1, UEFA 4, gospodarz 1 ✓). MODEL: 28.06–6.07.2027 (lipiec jak Baku 2–9.07.2023), format jak 2025 (Kadyks). Edycja z kwalifikacjami już rozegranymi w październiku 2026 — bez zmian.
- ✗ → poprawione: U-19 futsalu — „players born on or after 1 January 2008” (Regulations of the UEFA European Under-19 Futsal Championship 2026/27, rozdz. IV), w grze był wiek ≤ 19 w dniu gry. Teraz rocznik edycji (`rocznikU19Futsal(R)` = `KADRY.U19.rocznik(R − 1)` — wspólna definicja z kadrą U-19 11 × 11, `rokUr` z generatorReprezentacji), także w turnieju finałowym (26.09–3.10).
- ✗ → poprawione: mecz turnieju reprezentacji nie zwalniał z meczu klubowego hali (zwalniało tylko zgrupowanie z `kadryFPDnia`). `zwolnienieReprFP`: kadra A futsalu — mecz w oknie IMC → całe okno; turniej finałowy EURO / MŚ — od 10 / 12 dni przed startem do ostatniego meczu Polski w etapie (IMC, s. 2); inne kadry i mecze poza oknami — dni meczów (MODEL; kalendarza zwolnień FIFA dla plaży w źródłach brak).
- ✓ Kod wspólny z 11 × 11: prawo gry dla Polski (`kwalifikujeSieDoPolski`), blokada meczu hali przy powołaniu 11 × 11 (`naKadrze`), od 2.1.23 także w progu powołań hali i plaży (pierwszeństwo kadry 11 × 11 — MODEL: jeden zawodnik, jedno zgrupowanie w dniu); rocznik U-19 z `KADRY`. Powołania hali i plaży nie są w rejestrze `powolaniNaDzien` (rejestr dotyczy innych federacji 11 × 11) — luka świadoma, bez zmian w obszarze sesji 4.
- MODEL bez zmian: progi powołań (ocena, szczebel ligi, wiek min. 19 w A futsalu i 18 na plaży — PZPN nie publikuje kryteriów, pzpn.pl 403), terminy zgrupowań U-19 i plaży, turniej towarzyski futsalu w listopadzie (✗ wobec IMC: po 20.11 brak okna — w 2026 okno 2–11.11, w 2027 brak listopadowego; termin zostawiony, by nie zmieniać przebiegu istniejących edycji; zwalnia tylko w dni meczów).
- Luki danych: format i terminy EURO 2030 (wybór gospodarza 09.2027), terminy MŚ plażowych 2027 i ich kwalifikacji, EBSL 2027 (miejsca i daty), IMC po 2028, kadry PZPN futsalu i plaży (pzpn.pl — 403, nie obchodzimy).

## Powołania i statystyki reprezentacyjne (2.1.19 — H39)
- Kategorie w grze: reprezentacja Polski w futsalu (A), U-19 w futsalu, reprezentacja w piłce nożnej plażowej (A) — progi powołań bez zmian (kadry.ts, model z 2.0.6); kadry kobiet (futsal, plaża) — tylko katalog (postacie gry to mężczyźni); młodzieżowych kadr plażowych w źródłach PZPN nie ma — nie wymyślamy.
- Powołanie do meczów turniejów (EURO, MŚ, U-19 EURO, EBSL, turniej towarzyski) — na bieżąco wg progu (`progKadry`); każdy mecz w historii powołań.
- Statystyki (`statystykiKadry`, zakładka Kadry): w każdej kategorii — powołania, mecze, gole, debiut (data i rywal), turnieje.
- Model: próg powołania (ocena halowa/plażowa, szczebel ligi, wiek — z 2.0.6), udział w meczu (80%) i gole w meczu reprezentacji.

## Trening w drużynie futsalu i piłki plażowej (2.1.19 — H41) — MODEL GRY
Moduł `trening.ts`, los `treningFP`. Brak regulacji — model oparty na tej samej literaturze co rozwój z meczów (Travassos i in. 2018: futsal — przyjęcie, decyzje, gra na małej przestrzeni; Lejeune i in. 1998: koszt biegu w piasku — siła, wytrzymałość, równowaga).
- Futsal: 2 treningi tygodniowo (wtorek, czwartek) w trakcie gry w drużynie; plaża: 3 (poniedziałek, środa, piątek) od czerwca do sierpnia. Programy: futsal — gra na małej przestrzeni, technika podeszwą i drybling, gra w przewadze i osłabieniu (lotny bramkarz), zwinność i szybkość; plaża — gra w powietrzu i przewrotki, siła i równowaga w piasku, skoczność i gra głową, wytrzymałość. Wybór: gracz (zakładka), AI — program z najsłabszą cechą.
- Przyrost — ¼ przyrostu z meczu, wspólny limit sezonu z meczami (LIMIT_SEZON 3,5); zmęczenie 2–3 pkt kondycji; trening odpuszczany przed meczem 11-osobowym, przy urazie i kondycji < 45.

## Przeniesienie umiejętności z hali i plaży na boisko 11-osobowe (2.1.19 — H42)
Moduł `przeniesienie.ts`. Hala i plaża zmieniają te same umiejętności zawodnika, z których korzysta mecz 11-osobowy (`rozwinUmiejetnosc` → detale → OVR pozycji) — przeniesienie jest bezpośrednie i działa tak samo w 4 karierach. Moduł liczy, ile z przyrostu sezonu „pracuje” na pozycji zawodnika: wkład cechy = przyrost × waga cechy w OVR jego pozycji szczegółowej (`WAGI_POZ` silnika). Historia → „Na boisko 11-osobowe”: cechy, wartości, wkład w OVR. Model wpływu — literatura jak w README 2.0.6 (Travassos i in. 2018; Lejeune i in. 1998); liczby wyłącznie z silnika.

## Parkiet i piasek: urazy, upał, kalendarz bez kolizji (2.1.19 — H43)
Moduł `nawierzchnia.ts` (los `nawierzchniaFP` — tylko opis urazu, `pogodaFP` — temperatura).
- Źródła: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 4.4 — obuwie niedozwolone (gra boso, dozwolone elastyczne opaski na stopy), Przepis 7.5 — przerwy na napój / schłodzenie (do 1 min) wg regulaminu rozgrywek; Przepisy Gry w Futsal FIFA 2025/26, Przepis 1 — nawierzchnia drewniana lub syntetyczna; literatura (README 2.0.6) — Lejeune i in. 1998, koszt biegu w piasku.
- Gra: decyzja o urazie i jego długość bez zmian (ten sam los z 2.0.6 — rozwoj.ts / urazy.ts), opis dopasowany do nawierzchni (parkiet: skręcenie przy zmianie kierunku, stłuczenia o parkiet, przeciążenie łydek; piasek: oparzenie i otarcia stóp, skręcenie w miękkim piasku, skurcze z odwodnienia) — uraz trafia do wspólnej historii zdrowia zawodnika; upał na plaży (≥ 30 °C) — +40% zmęczenia i wpis w raporcie dnia; kalendarz bez kolizji: jeden mecz drugiej dyscypliny dziennie (futsal i plaża tego samego dnia — drugi mecz opuszczony, wpis o kolizji; kolizja z meczem 11-osobowym — bez zmian od 2.0.6).
- MODEL GRY: temperatury (czerwiec 20–30 °C, lipiec–sierpień 24–36 °C), próg upału, mnożnik zmęczenia, odsetek urazów opisanych jako „nawierzchniowe” (70%).

## Prasa i wywiady (2.1.19 — H45) — MODEL GRY
Moduł `prasa.ts` (los `prasaFP`, nowe pole opcjonalne `prasa`). Brak regulacji. Redakcje — własne, fikcyjne marki gry (Tygodnik Hala i Plaża, Serwis Parkiet, Radio Bryza, Portal Piąty Zawodnik, Magazyn Piasek) — bez prawdziwych tytułów i logo.
- Artykuł w raporcie dnia po ważnym wydarzeniu: podium lub nagroda indywidualna w lidze, medal w rozgrywkach w tle (turnieje, puchary europejskie, reprezentacje), dublet w meczu reprezentacji. Co drugi artykuł — prośba o wywiad: trzy odpowiedzi (skromnie / pewnie / „najważniejsza piłka 11-osobowa”), skutek: morale +1…+4, rozpoznawalność; AI odpowiada losowo. Zakładka Historia → Prasa.

## Relacja tekstowa „na żywo” (2.1.19 — H46)
Moduł `relacja.ts` (los `relacjaFP`). Wynik meczu — z silnika ligi (bez zmian); relacja rozkłada go w czasie zgodnie z przepisami; zakładka: „Relacja z ostatniego meczu” odsłaniana wpis po wpisie (albo całość). Mecz 11-osobowy na żywo — bez zmian.
- Przepisy: futsal — 2 × 20 min czystej gry (Przepisy Gry w Futsal FIFA 2025/26, Przepis 7.1), jeden time-out 1 min na drużynę w połowie (7.3), faule akumulowane — od 6. faulu w połowie rzut z drugiego punktu karnego (10 m) (13.4–13.5), czerwona kartka — osłabienie 2 min lub do straconego gola (3.8); plaża — 3 × 12 min (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 7.1), przewrotki i nożyce chronione (12), czerwona — uzupełnienie po 2 min (3.8); sędziowie z obsady (Przepisy 5–6, sedziowie.ts).
- MODEL GRY: minuty goli, fauli i time-outów (rozkład losowy), sposób zdobycia gola, autor gola (osoba gry — z wyniku jej meczu; rywale — nazwa drużyny, bez wymyślonych nazwisk).

## Grafiki TV i plansze rozgrywek (2.1.19 — H47)
Moduł `grafikaTV.ts` + komponenty w zakładce (własna grafika gry — bez logo i znaków rozgrywek, dane wyłącznie z silnika).
- Tablica wyniku wg przepisów: futsal — czas czystej gry 2 × 20 min, licznik fauli akumulowanych w połowie (5 bez kary, od 6. — 10 m), time-out na połowę (Przepisy Gry w Futsal FIFA 2025/26, 7.1, 7.3, 13.4–13.5); plaża — 3 tercje po 12 min (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, 7.1). Tablica zmienia się z każdym wpisem relacji (H46).
- Plansza TV tabeli ligi: pozycja, skrót drużyny, nazwa (pełna oficjalna — tylko tekst), punkty, strefa.
- MODEL GRY: kolory i układ, skróty (3 litery z nazwy), licznik fauli pokazuje 5 po zdarzeniu „5. faul akumulowany” relacji.

## Hala i boisko plażowe w 3D (2.1.19 — H48)
Komponent `ui/futsalPlaza/Obiekt3DFP.tsx` na wspólnym silniku renderowania (`renderer/scenaZywa` → `startujScene`: fabryka WebGPU/WebGL, prerender, oszczędzanie baterii, lekka grafika). System jakości obrazu (4K) — tylko przez to API, bez zmian w jakosc4k/ i Mecz3D.tsx. Zakładka: „Pokaż obiekt w 3D” przy drużynie osoby.
- Wymiary i linie z silnika (obiekty.ts) i z Przepisu 1: futsal (Przepisy Gry w Futsal FIFA 2025/26) — boisko dł. × szer., linia środkowa, koło środkowe r = 3 m, pola karne (ćwierćokręgi r = 6 m), punkt karny 6 m i drugi punkt karny 10 m, bramki 3 × 2 m, linie 8 cm; plaża (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25) — boisko 35–37 × 26–28 m, linie z taśmy 10 cm, linia pola karnego 9 m, bramki 5,5 × 2,2 m, chorągiewki narożne.
- MODEL GRY: trybuny (liczba rzędów z pojemności), kolory parkietu i piasku, sufit hali, morze w tle areny, kamera krążąca. Własna grafika — bez logo.

## Stroje do futsalu i na plażę (2.1.19 — H49)
Moduł `stroje.ts` (nowe pole opcjonalne `stroj`); wybór w zakładce Futsal / Plaża (kreator stroju drugiej dyscypliny), ten sam kod w 4 karierach.
- Źródła: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 4.4 — obuwie niedozwolone; dozwolone elastyczne opaski na stopy, jeśli nie zakrywają całkowicie pięt ani palców; dozwolone miękkie ochraniacze, czapka bramkarza, okulary sportowe. Przepisy Gry w Futsal FIFA 2025/26, Przepis 4 — obowiązkowo: koszulka, spodenki, getry, ochraniacze, obuwie.
- Gra: plaża — boso albo opaski (skarpety zakrywające całą stopę i obuwie — odrzucane z powodem), futsal — obuwie halowe (gra boso — odrzucana); kolory.
- MODEL GRY: warianty obuwia halowego (płaska podeszwa „niebrudząca” — wymóg zarządców hal, nie Przepisów; z bieżnikiem), zakaz korków na parkiecie (zasady hali), paleta kolorów; AI — warianty domyślne.

## Jeden organizm — te same dane w obu trybach (2.1.19 — H50)
- Wszystkie nowe moduły sesji 3 (24 pliki w `engine/futsalPlaza/`) nie rozróżniają trybów gry (kontrola statyczna w sekcji parytetu 100); jedyne miejsca zależne od kariery to klucz osoby trenera (menedżer / postać zawodnika — H38) i decyzja gracz/AI (decydujeGracz — jak w 2.0.6).
- Test wielodniowy (sekcja 100): rok gry dzień po dniu (1.08.2026 – 31.07.2027) w świecie menedżera i zawodnika — dwa przebiegi dają identyczny stan hali i plaży (deterministyczność: każdy mechanizm ma własny tag losFP), w obu światach powstają te same rozgrywki w tle, ranking i widok „Świat”.
- Poprawka znaleziona przez test: widok licencji trenerskich (H38) zapisywał pusty wpis w stanie przy samym odczycie — widok jest teraz czysty.
- Regresja: sekcje parytetu 66–69, 77, 82 i 100, tester łatki 2.0.6 B (`scripts/latka206b`), `npx tsc --noEmit` — zielone; MAPA 2.1.19 — wiersze każdego punktu.

## Przepisy meczowe — lista P122–P150 (2.1.19, moduł `przepisyMeczu.ts`)
Czyste funkcje i teksty zakładki Zasady → „Przepisy meczu” (w UI bez źródeł).
- **P122 — protokół futsalu**: Przepisy Gry w Futsal FIFA 2025/26, Przepis 3.1 (najwyżej 5 zawodników na boisku, mecz nie rozpoczyna się / nie jest wznawiany przy mniej niż 3), 3.2 (zmiany bez limitu, w rozgrywkach oficjalnych najwyżej 9 rezerwowych → 14), 3.4 (zmiany lotne w strefie zmian, także w czasie gry, bez zgody sędziego; zmieniony zawodnik wraca); Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 32.4 (protokół 14, pierwsza piątka rozpoczyna) i art. 26.5 (dziewięciu rezerwowych). Gra: `sprawdzProtokol` (14 / min. 3), `zmianaDozwolona`.

- **P123 — walkower i wycofanie (futsal)**: Regulamin Futsal Ekstraklasy art. 5.6.1 (walkower 0:5: niestawienie lub spóźnienie ponad 15 min, nieuprawniony zawodnik, zejście / mniej niż 3 zawodników, wykluczony nie opuszcza boiska w 2 min, więcej niż 2 zawodników spoza UE w protokole), art. 5.7 (obustronny), art. 5.8 (korzystniejszy wynik z boiska zostaje), art. 8 (wycofanie — spadek o dwie klasy; 3 nierozegrane mecze z winy klubu — ostatnie miejsce, wykluczenie); uchwała PZPN II/25 z 11.08.2025: art. 19 (0:5 wg IX/140), art. 9 ust. 4 (kara za niestawienie: I liga 5000 zł, II liga 2000 zł), art. 9 ust. 1–3 (wycofanie — spadek o jedną klasę; 3 nierozegrane — wykluczenie; < 50% meczów — wyniki anulowane, ≥ 50% — pozostałe walkowerem). Gra: `walkowerFutsal`, `wycofanieFutsal`. Model: walkower obustronny zapisany 0:0 (punktów nie dostaje żadna drużyna).

- **P124 — obcokrajowcy i młodzieżowcy**: Regulamin Futsal Ekstraklasy art. 9.11 (rejestracja obcokrajowców bez limitu), 32.6 (w protokole i na boisku jednocześnie najwyżej 2 spoza UE), 32.7 (co najmniej 2 młodzieżowców — obywatel Polski kończący w roku zakończenia sezonu 21 lat lub mniej; za każdego brakującego mniej rezerwowych); uchwała PZPN II/25 art. 10 ust. 8–9 (2 spoza UE w protokole; I liga — 2 młodzieżowców, 2026/27: urodzeni w 2006 i później); Regulamin Ekstraligi Futsalu Kobiet 2021/22 i następne (1 zawodniczka spoza UE w protokole); piłka plażowa 2026 — PZPN II/29 art. 6 ust. 5 (1 spoza UE w protokole), ust. 7 (co najmniej 3 Polaków na boisku przez cały mecz — inaczej jak gra nieuprawnionego), ust. 9 (Ekstraklasa M i MP M — 3 młodzieżowców: Polacy kończący w roku rozgrywek 22 lata lub mniej; brak — mniejsza kadra). Gra: `LIMITY_PROTOKOLU`, `mlodziezowiec`, `brakMlodziezowcow` (miejsca w protokole), warunek spoza UE w `sprawdzProtokol`, `polacyNaBoisku`.

- **P125 — uprawnienie w Extranecie**: Regulamin Futsal Ekstraklasy art. 9.6 (wnioski wyłącznie przez Extranet), art. 9.3 (okno letnie do ostatniego piątku przed rundą jesienną, do 16:00), art. 9.13.1 (orzeczenie lekarskie ważne najwyżej 12 miesięcy); uchwała PZPN II/25 art. 10 ust. 1–3 (Extranet), ust. 10–11 (trener lub kierownik potwierdza badania przed meczem), art. 16 ust. 3 (sprawozdanie sędziego w Extranecie w 12 godzin). Gra: `wniosekWTerminie` (granica 16:00 w ostatnim dniu okna), `badaniaWazne`; okna — okna.ts (H33).

- **P126 — junior w seniorach**: Regulamin Futsal Ekstraklasy art. 9.14–9.15 (od 16 lat; wyjątkowo od 15 — pisemna zgoda rodziców / opiekunów i pozytywna opinia przychodni sportowo-lekarskiej); Regulamin Ekstraligi Futsalu Kobiet 2021/22 i następne, art. 12 ust. 9 (tak samo). Piłka plażowa 2026 (II/29) — wieku minimalnego nie określa (MODEL: jak futsal). Gra: `juniorMozeGracSeniorow` — oferty drużyn seniorskich (dzien.ts → ofertyDnia) i asystent „Dlaczego nie gra?” (dlaczego.ts) liczą wiek z prawdziwym stanem zgód; od sesji 3 (audyt) 15-latek w karierze zawodnika prosi rodziców o pisemną zgodę i idzie po opinię lekarza medycyny sportowej (`zgodaJuniora`, panel hali i plaży), stan w `OsobaFP.junior` (pole opcjonalne — stary zapis bez zgód gra jak dawniej). MODEL GRY: rodzice zgadzają się z szansą 80% (nowy los `zgodaRodzicowFP`, raz na sezon; odmowa — do końca sezonu, zgoda trwa), lekarz wydaje pozytywną opinię zdrowemu zawodnikowi (z urazem — po wyleczeniu); 15-latkowie, o których nie decyduje gracz, o zgody nie proszą (jak dawniej — bez ofert do 16 lat).

- **P127 — protesty i odwołania**: Regulamin Futsal Ekstraklasy art. 16 (48 godzin, e-mailem z kopią do przeciwnika, termin w dzień świąteczny — do 12:00 następnego dnia roboczego, kaucja 500 zł zwracana po uwzględnieniu, protest spóźniony / bez kaucji nierozpatrywany); uchwała PZPN II/25 art. 20 (48 h, 500 zł, odwołanie do Najwyższej Komisji Odwoławczej PZPN w 3 dni); piłka plażowa — PZPN II/29 z 19.02.2026 art. 16 (pisemnie do Komisji Technicznej w 2 h po meczu, 500 zł, decyzje sędziego nie podlegają protestowi, decyzja ostateczna). Gra: `rozpatrzProtest`. Model: „dzień świąteczny” = +12 godzin terminu.

- **P128 — Fair Play**: Regulamin Futsal Ekstraklasy art. 18 (kluby przestrzegają zasad Fair Play); kryteria tabeli (art. 5.2) nie zawierają klasyfikacji Fair Play; osobnego Pucharu Fair Play w regulaminach PZPN futsalu i plaży nie znaleziono → MODEL GRY: klasyfikacja kartek osoby w sezonie (żółta 1 pkt, czerwona 3 pkt), tylko informacja w zakładce (bez wpływu na tabelę). Gra: `punktyFairPlay`.

- **P130 — statystyki w profilu (osobno od piłki 11-osobowej)**: moduł `profil.ts` — dane z sezonów w drużynach; mecze, minuty (średnio na mecz), gole i asysty na 40 minut gry w futsalu (czas gry 2 × 20 min — Przepisy Gry w Futsal FIFA 2025/26, Przepis 7.1) i na 36 minut na plaży (3 × 12 — Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 7.1), kartki, MVP, średnia ocena, najlepszy sezon; od sesji 3 (audyt) w futsalu gole z rzutów z 10 m (`UdzialFP.z10m`, pole opcjonalne): dzien.ts → graOsoby przydziela część goli osoby z goli drużyny z 10 m (`MeczFP.z10mG`, rzuty po 6. faulu akumulowanym — Przepisy Gry w Futsal FIFA 2025/26, Przepis 13) — MODEL GRY: każdy gol osoby jest z 10 m z prawdopodobieństwem równym udziałowi takich goli w golach drużyny, najwyżej tyle, ile drużyna strzeliła z 10 m (nowy los `gole10mFP`; pozostałe losowania bez zmian). Widok w Historii („Futsal w liczbach”, „Piłka plażowa w liczbach”) — profil zawodnika u menedżera i kariera zawodnika (ten sam panel).

### Zgodność z WSPOLNE_ZASADY (claude/wspolne-zasady, docs/WSPOLNE_ZASADY.md)
- Liczby futsalu i plaży w jednym module — `obiekty.ts` (`PRZEPIS_1`: bramki, linie, koło środkowe, pole karne, punkty karne, piasek); widok 3D (H48) importuje je zamiast przepisywać.
- Widok 3D obiektu (H48): bez kształtów zastępczych (usunięte trybuny z prostopadłościanów, siatka z prostopadłościanu i stożki chorągiewek) — trybuny i siatki 3D dopiero z modułów właścicieli (agent 4K / wspólny moduł siatek), pojemność pokazana tekstem.
- Stroje (H49): tylko wybór i walidacja obuwia wg przepisów (futsal — obuwie halowe obowiązkowe, plaża — boso / opaski wg Przepisu 4.4); żadnych własnych modeli 3D strojów — kształt i wymiary strojów wyłącznie przez API agenta 4K.

- **P131 — bezpieczeństwo, impreza masowa**: Ustawa z 20.03.2009 o bezpieczeństwie imprez masowych (t.j. Dz.U. 2023 poz. 616), art. 3 pkt 3 — masowa impreza sportowa: co najmniej 1000 miejsc na stadionie / obiekcie niebędącym budynkiem / terenie otwartym, co najmniej 300 w hali sportowej lub innym budynku; art. 3 pkt 1 — wyłączenia (m.in. zawody dzieci i młodzieży, osób niepełnosprawnych, imprezy w szkołach). Gra: `imprezaMasowa` (pojemność obiektu z obiekty.ts — model), wiersz „Bezpieczeństwo” przy drużynie. Szczegółowe obowiązki organizatora (zezwolenie, służby) — tylko jako informacja, bez wymyślonych liczb.

- **P132 — ubezpieczenie i urazy**: piłka plażowa 2026 — PZPN II/29 art. 6 ust. 6 (bez ważnego dokumentu tożsamości i ubezpieczenia NNW zawodnik nie zostaje dopuszczony do turnieju), art. 14 ust. 3 (drużyna ubezpieczona od wszystkich ryzyk udziału); Regulamin Futsal Ekstraklasy art. 22.4 (polisa klubu od wszystkich ryzyk udziału, OC gospodarza); osobnego wymogu NNW zawodnika w futsalu nie znaleziono. Gra: uraz z hali i plaży to ten sam uraz zawodnika (`z.uraz` — nadajUraz z urazy.ts, wspólny z piłką 11-osobową; zdrowie — obszar sesji 2, bez zmian) + dziennik urazów drugiej dyscypliny (`urazyFP`, nowe pole opcjonalne) w Historii → „Zdrowie — hala i plaża”; `dopuszczenieNaPlaze`. Od sesji 3 (audyt) `dopuszczenieNaPlaze` sprawdzane w dniu meczu ligi plażowej (dzien.ts → rozegrajLigi: niedopuszczony opuszcza mecz z wpisem w dzienniku) i w asystencie „Dlaczego nie gra?”; zgłoszenie do drużyny plażowej zapisuje `UdzialFP.nnw = true` (brak w starym zapisie = ubezpieczony); koszt „ubezpieczenie NNW zawodników” w budżecie drużyny plażowej (budzet.ts, `NNW_PLAZY`). MODEL GRY: NNW na plaży zapewnia drużyna przy zgłoszeniu, dokument tożsamości ma każdy zawodnik (w grze nikt nie jest więc niedopuszczony — warunek jest podłączony, ale dziś zawsze spełniony); składka 50 zł za zawodnika × 12 miejsc w protokole (kwoty w regulaminach i w repozytorium nie ma).

- **P133 — rozstrzygnięcie meczu pucharowego**: Przepisy Gry w Futsal FIFA 2025/26 — Przepis 10.2 (dogrywka: dwie równe części, każda najwyżej 5 min), 13 (faule akumulowane z drugiej połowy przechodzą na dogrywkę), 7.3 (bez time-outów w dogrywce), 10.3 (karne: po 5, potem do pierwszej różnicy); Puchar Polski w futsalu (PZPN II/29 z 11.08.2025) — remis → dogrywka 2 × 5 min → karne, dwumecze — punkty, bilans, dogrywka, karne; Superpuchar (II/24 art. 6) — od razu karne; plaża — Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 10.2–10.3 (dogrywka do 3 min, potem karne). W grze działa od 2.1.17 (puchar.ts — `meczPP`: 10/40 i 3/36 tempa goli); tu — przepis w Zasadach, `ROZSTRZYGNIECIE`, `czasDogrywki` i kontrola meczów pucharowych.

- **P134 — kary sekcji**: niestawienie — I liga futsalu 5000 zł, II liga 2000 zł (PZPN II/25 art. 9 ust. 4); plaża — walkower 0:5 i 1000 zł (PZPN II/29 z 19.02.2026 art. 12 ust. 1), wycofanie z Ekstraklasy / 1 Ligi / Pucharu 2000 zł (art. 12 ust. 1a), z MP / MMP U-21 / MP kobiet 5000 zł (art. 12 ust. 1b), trzecia jednoczesna czerwona kartka — przerwanie i walkower 0:5 (art. 10 ust. 6); licencja — 100–5000 zł albo 1–5 pkt (PZPN V/85); kaucja protestu 500 zł; wycofanie z Futsal Ekstraklasy — spadek o dwie klasy i sankcje (Regulamin FE art. 8). Gra: `KARY_SEKCJI`, `karaSekcji`; kara licencyjna w złotych trafia do kosztów budżetu drużyny (H32). Od sesji 3 (audyt): koszt „kary walkowerowe” w budżecie drużyny (budzet.ts) — walkowery z wyników ligi, w których drużyna była winna (walkower obustronny — obie), kwota z `karaSekcji` (niestawienie I / II liga futsalu, plaża), gdy brak kodu — kara zapisana w meczu; decyzja licencyjna drużyny osoby (licencja z nadzorem, sankcja w złotych albo punkty ujemne odjęte w tabeli) — wpis w dzienniku raz na udział (dzien.ts, `UdzialFP.licencjaWpis`). Braki: plaża w `ksiegujSekcje` (kasa klubu 11 × 11) — kluby 11-osobowe nie mają w grze własnych drużyn plażowych, więc nie ma czego księgować; zaległości (niezapłacona kara z terminem płatności) — niesymulowane (kara płatna w sezonie, w budżecie). Kary za kartki zawodników — bez zmian (2.0.6).

- **P135 — kolejność karnych**: Przepisy Gry w Futsal FIFA 2025/26 i w Piłkę Nożną Plażową FIFA 2024/25, Przepis 10.3 — uprawnieni wszyscy zawodnicy i rezerwowi poza kontuzjowanymi, którzy opuścili boisko, i wykluczonymi; każdy uprawniony wykonuje rzut, zanim ktokolwiek wykona drugi; drużyna z większą liczbą uprawnionych może zmniejszyć ją do liczby rywala; po 5 rzutów, potem do pierwszej różnicy. Gra: `kolejnoscKarnych`. MODEL GRY: kolejność w drużynie wg oceny wykonawcy, bramkarz na końcu (przy wyrównaniu liczby odpada jako ostatni).

- **P137 — czerwona kartka na plaży**: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 3.8 (wykluczonego zastępuje rezerwowy po 2 min czystej gry albo wcześniej po golu rywala w przewadze; wykluczenie w przerwie / przed dogrywką — kolejna część w osłabieniu); Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29) art. 10 ust. 5 (2 min osłabienia) i ust. 6 (trzecia jednoczesna czerwona — przerwanie, walkower 0:5). Wpływ na wynik działa od 2.1.16 (`CZERWONA_FP`, los „czerwona”); tu: `czerwonePlaza`, `uzupelnienie`, przepis w Zasadach.

- **P138 — turniej plażowy i zmęczenie**: format rozgrywek plażowych — zjazdy (piątek–niedziela, po 3 kolejki) w Ekstraklasie i 1 Lidze (2.0.6; regulamin 2026 — PZPN II/29: terminy ustala Komisja, art. 3 ust. 3–4), turniej finałowy MP (3 dni, H4), Puchar (1 dzień, H3). MODEL GRY: kolejne mecze zjazdu dzień po dniu bez pełnej regeneracji — za każdy kolejny dzień serii −0,2 oceny meczowej i −4 kondycji (`ZMECZENIE_TURNIEJU`, nowe pole opcjonalne `seria`); los meczów bez zmian.

- **P139 — pogoda na plaży**: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 5 (sędzia decyduje, czy stan boiska i pogoda pozwalają na grę; może mecz przerwać lub zakończyć), Przepis 7.5 (regulamin rozgrywek może przewidzieć przerwy na napój / schłodzenie do 1 minuty). Gra: `pogodaPlazy` (nawierzchnia.ts, los `pogodaFP`) — temperatura (H43), wiatr, burza; w relacji meczu (H46): pogoda, przerwy na napój w upale, przerwa burzowa i wznowienie; wynik meczu z silnika bez zmian. Od sesji 3 (audyt) dzień meczu ligi plażowej (dzien.ts → rozegrajLigi) liczy tę samą pogodę (`pogodaPlazy` z daty kolejki) przed symulacją: burza z przerwą ponad 30 minut (`burzaPrzeklada`) — kolejka przełożona na następny dzień zjazdu, a gdy to ostatni dzień zjazdu — na pierwszy dzień kolejnego zjazdu (mecz zaległy, wzorzec zaległych meczów 11 × 11), po ostatnim zjeździe — na dzień następny; `LigaFP.przelozone` (pole opcjonalne) i nowa data w `L.terminy[k]`, więc relacja i scena 3D liczą pogodę nowego dnia (relacja dopisuje „Mecz przełożony z …”). Przełożenie raz — w nowym terminie burza tylko przerywa mecz. Puchar, MP i młodzież na plaży — bez przekładania. MODEL GRY: wiatr 5–45 km/h, burza 6% dni lipca–sierpnia, przerwa 10–40 min, próg przełożenia 30 min, napój 1 min w każdej tercji przy ≥ 30 °C.

- **P140 — protokół plażowy**: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 3.1–3.2 (5 zawodników, min. 3; zmiany bez limitu, najwyżej 7 rezerwowych → 12); Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29) art. 6 ust. 8 (3–12 zawodników + 4 osoby towarzyszące), ust. 10 (protokół 45 min przed meczem), ust. 3–4 (kadra do 24, w sezonie do 3 spoza klubu), ust. 12 (mniej niż 3 — mecz nie rusza / nie jest kontynuowany). Gra: `PROTOKOL.plaza` w `sprawdzProtokol`, `KADRA_PLAZY`, `kadraPlazyOk`.

- **P141 — zgłoszenia plażowe i letnie okno**: Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29) art. 5 ust. 4 (zgłoszenia drużyn: Ekstraklasa M do 22.03.2026, pozostałe do 18.05.2026), ust. 5 (listy zawodników najpóźniej 7 dni przed rozgrywkami), ust. 3 (wpisowe), art. 6 ust. 4 (w sezonie do 3 spoza klubu). Uprawnienie w drużynie — okna.ts (H33): po terminie od pierwszego zjazdu ≥ 7 dni później. Gra: `terminZgloszeniaPlazy`, `ZGLOSZENIA_PLAZY`. Uwaga: czy listy składa się w Extranecie — w zebranych źródłach niezweryfikowane (w grze — „lista zawodników”). MODEL: kolejne sezony — te same dni.

- **P142 — przewrotki i nożyce**: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 12 — przewrotki i nożyce są nieodłączną częścią gry, ich wykonanie jest chronione (przeszkadzanie karane). Gra: gole osoby na plaży dzielone na typy (los `golePlazaFP`, wynik meczu bez zmian), nowe pole opcjonalne `przewrotki`, profil (P130) — „Gole z przewrotki i nożyc”. MODEL GRY: udział 20% goli plażowych (`TYPY_GOLI_PLAZA`).

- **P143 — walkower na plaży**: Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29) art. 7 (walkower 0:5 wg IX/140), art. 12 ust. 1 (nieusprawiedliwione niestawienie — 0:5 i 1000 zł), ust. 1a–1b (wycofanie — wykluczenie, 2000 / 5000 zł), jedna drużyna w sezonie (gra w drugiej — 0:5), art. 10 ust. 6 (trzecia jednoczesna czerwona — 0:5), art. 6 ust. 7 (mniej niż 3 Polaków — jak nieuprawniony), art. 8 ust. 1 (3 pkt za zwycięstwo w czasie regulaminowym). Gra: `walkowerPlaza`. MODEL zapisu: walkower jako 5:0 bez dogrywki (3 pkt).

### Protokół zawodów i Fair Play drużyn (P122, P140, P128 — `protokolZawodow.ts`)
Czyste funkcje liczone przy odczycie z danych, które gra już zapisuje — bez losowania, bez nowych pól w zapisie (widok `widokFP` → sekcje
„Protokół zawodów” i „Klasyfikacja Fair Play” w `ui/futsalPlaza/PanelHaliPlazy.tsx`).
- **`protokolZawodowFP(s, L, kol, m)`** — protokół meczu: składy obu drużyn z `skladyFP.protokolMeczuFP` (pierwsza piątka i rezerwowi; limit
  `PROTOKOL` — futsal do 14: Przepisy Gry w Futsal FIFA 2025/26, Przepis 3.1–3.2, Regulamin FE art. 32.4 i 26.5; plaża 3–12: Przepisy Gry w Piłkę
  Nożną Plażową FIFA 2024/25, Przepis 3.1–3.2, PZPN II/29 art. 6 ust. 8), numery koszulek tylko z `Zawodnik.numer` (brak numeru — bez numeru),
  sędziowie z `sedziowie.obsadaFP` (futsal Przepisy 5–6: sędzia, drugi, trzeci sędzia, mierzący czas), wynik (walkower — `MeczFP.wo`, wynik
  z boiska po proteście), strzelcy tylko z `MeczFP.strzelcy`, kartki drużyn (`zolte` / `czerw`), faule akumulowane w połowach (`fa`; Przepis
  13.4–13.5), rzuty i gole z 10 m (`z10m` / `z10mG`); plaża — rozstrzygnięcie remisu `MeczFP.roz` (dogrywka / rzuty karne, `karne`) i kolejność
  wykonawców serii z `skladyFP.karneMeczuFP`. Tercji w zapisie meczu nie ma — protokół podaje tylko wynik końcowy i rozstrzygnięcie.
  2.1.26: mecz z osobą gry zapisuje przy rozegraniu skład z dnia meczu (`MeczFP.sklady`, ten sam `protokolMeczuFP` co przepisy meczu, bez
  losowania) i gole osób gry (`MeczFP.goleOsob` z `graOsoby`) — protokół pokazuje je jako „Skład z dnia meczu” i strzelców. Pozostałe mecze
  i zapisy sprzed 2.1.26 — obecna kadra z dopiskiem „skład orientacyjny” (MODEL). LUKA: silnik hali i plaży nie przydziela goli zawodnikom
  bez osoby gry (wynik drużyny bez strzelców) — strzelcy tylko osób gry.
- **`fairPlayLigiFP(L)`** — klasyfikacja Fair Play drużyn ligi: suma kartek z `L.wyniki` (walkower po proteście — kartki z boiska, walkower bez gry
  — bez kartek) przez `punktyFairPlay` (MODEL: żółta 1, czerwona 3). Regulamin FE art. 18 nakazuje przestrzegać zasad Fair Play, kryteria tabeli
  (art. 5.2) Fair Play nie zawierają, a kolejności takiej klasyfikacji regulaminy nie podają — MODEL: mniej punktów wyżej, potem mniej czerwonych,
  więcej meczów, nazwa. Bez wpływu na tabelę ligi (`liga.ts` nie korzysta z Fair Play — test parytetu).

### Przepisy meczowe w silniku ligi (2.1.25 — P123, P124, P127, P135, P143 podłączone)
Funkcje z `przepisyMeczu.ts` (bez zmian) wołane z silnika ligi hali i plaży — jeden kod w symulacji, relacji i scenie 3D (sim = live = 3D):
- **Protokół meczu (P124, P122, P140)** — `skladyFP.protokolMeczuFP` (i `skladMeczowyFP` na nim): kadra ligi w kolejności asystenta AUTO, potem
  `LIMITY_PROTOKOLU` (najwyżej 2 spoza UE w futsalu — FE art. 32.6, II/25 art. 10 ust. 8; 1 na plaży — II/29 art. 6 ust. 5; nadmiarowi, najsłabsi,
  poza protokołem), `brakMlodziezowcow` (FE art. 32.7, II/29 art. 6 ust. 9 — mniej miejsc, wypadają najsłabsi nie-młodzieżowcy), `polacyNaBoisku`
  (II/29 art. 6 ust. 7 — 3 Polaków w piątce i w drugiej czwórce zmian hokejowych: zamiana z ławki, a gdy Polaków brak — obcokrajowcy z ławki poza
  rotacją), na koniec `sprawdzProtokol`. Polak / UE — ta sama reguła co `mecz.czyUE` 11 × 11 (`maObywatelstwoPolskie`, `data/narodowosci`).
  MODEL: obywatele Ukrainy liczą się do limitu spoza UE (wyjątek uchwały XI/200 dotyczy piłki 11-osobowej; regulaminy FE, II/25 i II/29 go nie powtarzają).
- **Walkower bez gry (P123, P143)** — `dzien.przepisyMeczuLigi` → `liga.walkowerMeczuFP` (`walkowerFutsal`, `walkowerPlaza`): drużyna z protokołem
  poniżej 3 zawodników nie może rozpocząć meczu (Przepis 3.1 futsalu i plaży) — walkower 0:5; futsal: kara za niestawienie z `WALKOWER`
  (II/25 art. 9 ust. 4: I liga 5000 zł, II liga 2000 zł; FE — bez kwoty w regulaminie), plaża 1000 zł (II/29 art. 12 ust. 1); obie drużyny —
  walkower obustronny (FE art. 5.7; zapis 0:0, bez punktów, w tabeli porażka obu — MODEL, na plaży jak w futsalu). Mecz się nie odbył: bez
  statystyk osób, relacja — jeden wpis.
- **Protest (P127)** — protokół z błędem, którego asystent nie usunął (np. plaża: mniej niż 3 Polaków w całym protokole): mecz się odbywa,
  poszkodowany składa protest — `rozpatrzProtest` (FE art. 16, II/25 art. 20: 48 h; II/29 art. 16: 2 h; kaucja 500 zł). MODEL: godzina złożenia
  (futsal 1–60 h, plaża 0–3 h) i kaucja (95%) z nowego strumienia `losFP(s, "protestFP", …)`, losowanego tylko przy naruszeniu. Uwzględniony —
  walkower (futsal: art. 5.8 — korzystniejszy wynik z boiska zostaje; plaża — 0:5); mecz z boiska w `MeczFP.wo.boisko` (statystyki osób, relacja,
  scena 3D — mecz rozegrany; tabela — walkower).
- **Kolejność karnych (P135)** — `skladyFP.karneMeczuFP` → `kolejnoscKarnych`: uprawnieni z protokołu obu drużyn, bez wykluczonego czerwoną kartką
  (ten sam zawodnik co w scenie 3D — `wykluczonyFP`, wybór jak w `minutaFP`); wpis w relacji przed końcem meczu. Liczba rzutów — dłuższa seria
  wyniku, co najmniej 3 (MODEL serii plaży z symulacji).
- Zwykłe mecze (protokoły bez błędów) — wynik symulacji bez zmian (ten sam obiekt, bez losowania); sprawdzone na pełnej piramidzie (1305 meczów,
  18 lig) i na roku gry (wyniki lig, pucharów i finałów identyczne przed i po). Nowe pole zapisu `MeczFP.wo` — opcjonalne.
- **Luki (silnik nie ma danych):** spóźnienie ponad 15 minut i wykluczony, który nie zszedł w 2 minuty (P123) — silnik nie modeluje przyjazdu
  drużyn ani czasu zejścia; nieuprawniony zawodnik w protokole — silnik nie dopuszcza osób bez uprawnienia (dzien: `uprawnienie`, okna), więc
  protest „o nieuprawnionego” nie powstaje; gra w drugiej drużynie w sezonie (P143) — zablokowana przy dołączaniu (jeden klub drugiej dyscypliny);
  trzecia jednoczesna czerwona (P143, `czerwonePlaza`) — symulacja losuje najwyżej jedną czerwoną na drużynę; kontuzja w trakcie meczu (P135) —
  silnik nie zna kontuzjowanych w meczu; walkower i kolejność karnych w Pucharze Polski, finałach, turniejach (puchar.ts, finaly.ts, turniej.ts) —
  drużyny tych rozgrywek nie mają kadr z osób (tylko ligi — `kadryLigiFP`); kary za walkower trafiają do dziennika, nie do budżetu drużyny
  (budżet liczony z modelu, bez księgowania kar); decyzja sędziego jako przedmiot protestu (P127) — silnik nie ma spornych decyzji.

## Okres przygotowawczy w klubie 11-osobowym (2.1.19 — P144)
Moduł `oboz.ts` (los `obozFP`, nowe pole opcjonalne `oboz`); wpływ na grę: mecz drugiej dyscypliny w okresie przygotowawczym klubu macierzystego opuszczony, gdy zawodnik wybrał obóz albo klub go nie puszcza (wpis w raporcie dnia).
- Źródło: uchwała Zarządu PZPN nr VII/104 z 30.07.2024 — prawo gry w drugiej dyscyplinie zależy od klubu macierzystego (art. 5: zawodnik z kontraktem — zgoda klubu w Extranecie, cofnięcie → utrata prawa po 7 dniach); zapis w umowie o hali i plaży (kontrakty/zapisy.ts, 2.1.9).
- MODEL GRY: terminy okresów przygotowawczych (lato 25.06–31.07, zima 10.01–28.02), wybór gracza (grać w drużynie / jechać na obóz), decyzja menedżera dla zawodników własnego klubu (puszcza / nie puszcza), klub AI zatrzymuje zawodnika z kontraktem z szansą 65% (Ekstraklasa) malejącą o 10 p.p. na szczebel (min. 10%), amatora nie zatrzymuje.

- **P145 — sędziowie plażowi w komentarzu**: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepisy 5–6 (dwóch sędziów + trzeci sędzia, czwarty sędzia, mierzący czas); obsada z `sedziowie.ts` (H27). Gra: relacja meczu plażowego (H46) zawiera decyzje obu sędziów, trzeciego sędziego i mierzącego czas z nazwiskami z obsady. MODEL GRY: treść i czas wpisów.

## Antydoping — wspólne zasady (2.1.19 — P147)
Nowy wspólny moduł `engine/antydoping/` (czyste funkcje, bez losu i bez haków w silniku 11-osobowym — do importu przez inne działy; w grze nie było wcześniej modułu antydopingowego zawodników) + `futsalPlaza/antydopingFP.ts` (los `antydopingFP`).
- Źródła: ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie (Dz.U. 2017 poz. 1051; t.j. Dz.U. 2022 poz. 1258) — Polska Agencja Antydopingowa (POLADA), przepisy obowiązują polskie związki sportowe i ich zawodników, bez odrębnych zasad dla futsalu i plaży; Przepisy Antydopingowe POLADA 2021 (wersja 1.3, na podstawie Kodeksu WADA 2021) art. 10.2.1 (4 lata: substancja niespecyficzna, chyba że zawodnik wykaże brak umyślności; specyficzna — gdy POLADA wykaże umyślność), art. 10.2.2 (pozostałe — 2 lata), obniżenia art. 10.5–10.7.
- Gra: `okresDyskwalifikacji`, dyskwalifikacja obejmuje piłkę, futsal i plażę; kontrole po meczach ligowych osoby (raport dnia, dziennik `kontrole`). MODEL GRY: szansa kontroli 3% (najwyższe szczeble) / 1% (niżej), wynik zawsze ujemny — gra nie wymyśla wpadek dopingowych zawodników. Tekst Kodeksu WADA (źródło pierwotne) i zmiany Kodeksu 2027 — niezweryfikowane.

## Tygodniowy raport sekcji „Hala i plaża” (2.1.19 — P148)
Moduł `raportTygodnia.ts`. Dane wyłącznie z silnika: wpisy raportu dnia osoby z ostatnich 7 dni (punkt 31), drużyny osoby, miejsce w tabeli, mecze i gole w sezonie, najważniejsze wydarzenia (waga 3). W poniedziałek — wpis „Tydzień w hali i na plaży” w raporcie dnia osoby, która w tygodniu grała; zakładka Futsal — sekcja „Ten tydzień w hali i na plaży”. MODEL GRY: kategorie wpisów wg ikon.

- 2.1.27 (uzupełnienie): wyniki drużyny z ostatnich 7 dni (`tydzienDruzyny`), kartki drużyny w tych meczach, kartki i pauza osoby, dwa najbliższe mecze; żółta i czerwona kartka osoby trafia do dziennika (te same losowania i kolejność w `graOsoby`). Zakładka i wpis poniedziałkowy pokazują te dane. Czysty odczyt, bez losowania; test sekcji 100.

## Wpływ hali i plaży na wycenę i profil (2.1.19 — P149)
Moduł `wycena.ts`. Wycena rynkowa należy do modułu transferów / finansów (poza obszarem sesji) — tu szacunek do odczytu, a ta sama premia trafia minimalnym, wydzielonym hakiem (`>>> HAK sesji 3`) do `wycenaTransferowa` (rynekTransferowy/wycena.ts) przez `premiaWyceny.ts` (czysty odczyt, bez importów silnika — bez cyklu; zawodnik bez osiągnięć w hali = ×1, wycena bez zmian): wartość bazowa z silnika (`wartosc`, swiat.ts) + premia z hali i plaży. Profil — statystyki osobno od piłki 11-osobowej (P130), przeniesienie umiejętności (H42), trofea, nagrody, kadra, prasa.
- MODEL GRY: premia 1% za trofeum (miejsca 1–3), 1% za nagrodę indywidualną, 0,2% za mecz w reprezentacji futsalu / plaży, 0,1% za punkt rozpoznawalności — najwyżej 10%; przyrost umiejętności z hali i plaży jest już w OVR (nie liczony podwójnie). Podpięcie do wyceny transferowej — na polecenie sesji głównej (hak P149).

## Asystent przepisów „Dlaczego nie gra?” (2.1.19 — P150)
Moduł `dlaczego.ts` (czysta funkcja). Zbiera warunki, które silnik dnia faktycznie sprawdza przed meczem drugiej dyscypliny: drużyna, prawo gry i zgoda klubu macierzystego (uchwała PZPN VII/104, zapis w umowie), wiek seniora (P126), uprawnienie w Extranecie od okna (H33), uraz, kondycja (poniżej 35 — odpoczynek), pauza za kartki, okres przygotowawczy klubu (P144), NNW na plaży (P132), kolizja z meczem 11-osobowym. Zakładki Futsal i Plaża — lista ✓/✗ z powodami.

### Hala i arena 3D — poprawka (2.1.19, po audycie D1–D15)
- Siatki bramek: wspólny moduł `ui/three/siatkaBramki.ts` (`siatkaNaBramke` — szerokość i wysokość bramki jako parametry, bez zmian w module): futsal 3 × 2 m, głębokość bramki co najmniej 0,8 m u góry i 1 m przy ziemi (Przepisy Gry w Futsal FIFA, Przepis 1); plaża 5,5 × 2,2 m, głębokość — domyślna modułu (Przepisy plaży jej nie podają — model). Parametry w `PRZEPIS_1` (obiekty.ts).
- Budowa sceny w `ui/futsalPlaza/obiekt3dBudowa.ts` (bez React Native — także do zrzutów kontrolnych); poprawione kąty ćwierćokręgów pola karnego futsalu (r = 6 m od słupków), sprawdzone na zrzutach (hala z góry i przy bramce, arena plażowa).
- Trybuny 3D: moduł `ui/three/trybuny3d.ts` ma wymiary boiska przycięte do 90–120 × 45–90 m (`ustawWymiaryBoiska`) — hali 25–42 m nie zbuduje bez zmiany jego geometrii; zgłoszone sesji głównej (bez własnej wersji, bez kształtów zastępczych).

### Nawierzchnie, oznaczenia i bramki 3D (2.1.19, D1 „wszystko w 4K”)
Źródła: FIFA Futsal Laws of the Game 2025/26, Przepis 1 (nawierzchnia „płaska, gładka, nieścieralna, najlepiej drewniana”; linie 8 cm; punkty r 6 cm; znaczniki 5 m obok punktu 10 m r 4 cm; kreska bramkarza 8 × 40 cm 5 m przed punktem 10 m; kreski rożne 8 × 40 cm poza boiskiem, 5 m od łuku, 5 cm od linii końcowej; łuk rożny r 25 cm; strefa zmian 5 m od linii środkowej, 5 m długości, kreski 80 cm, 40 cm na boisku; pole karne — ćwierćokręgi r 6 m od ZEWNĘTRZNEJ krawędzi słupków + odcinek 3,16 m; słupki 8 cm, bramka nieprzymocowana do podłogi, stabilizowana ciężarem z tyłu); FIFA Beach Soccer Laws of the Game 2024/25, Przepis 1 (piasek równy, bez kamieni i muszli, ≥ 40 cm; linie 10 cm z taśmy, najlepiej niebieskiej; linia środkowa i linia pola karnego WYOBRAŻONE; znaczniki 1 m od narożników, +5 m, 2,5 m od środka po stronie ławek, 5 m od środka po drugiej stronie, na wysokości pól karnych; 10 chorągiewek ≥ 1,5 m, nieostro zakończonych — czerwone w narożnikach i przy linii środkowej, żółte przy liniach pól karnych, 1–1,5 m za liniami bocznymi; słupki 10 cm, najlepiej żółte, bramka mocno osadzona w gruncie).
- Parkiet: deska sportowa Junckers 22 × 129 × 3700 mm z dwóch rzędów klepek, pióro-wpust, lakier PU Ultra Matt / Silkmatt, klon „jasny, o równym usłojeniu” (junckers.com, karty produktów Maple i Beech SylvaSport). Turnieje FIFA/UEFA grają na przenośnej podłodze drewnianej lakierowanej i malowanej jednolitym kolorem (Mondo Fast Break System — mondoworldwide.com); malowana nawierzchnia turniejowa — jeszcze nie w grze (kolory zależne od turnieju, UEFA.com: EURO 2026 boisko ciemnoniebieskie 40 × 20 m). MODEL: długości klepek w desce (0,4–1,4 m), odcień, połysk lakieru (wartości materiału).
- Kafel parkietu 7,4 × 7,48 m w 4096 px (~550 px/m, klepka ~35 px) powtarzalny; piasek 4096 px na plażę + mapa normalnych co 2 m (ziarno, zmarszczki, ślady stóp). Nierówności piasku w geometrii (`wysPiasku`, do ~4 cm na boisku, do ~15 cm poza nim — MODEL; taśmy dopasowane do piasku). Barwa piasku — MODEL (źródła jej nie podają).
- Bramki wg producentów: futsal — profil kwadratowy 80 × 80 mm z zaokrąglonymi krawędziami (Kübler, Marty Sport), pasy 200 mm czerwono-białe (FORZA Alu80 — opis sklepu), łuki boczne z rury Ø32 i tylna rura podłogowa, przeciwwagi (Stadia FOT-670P: 4 × 17 kg; Kübler, Sodex), siatka biała 4 mm, oczko 100 mm, głębokość 0,8 / 1 m (Huck 114N, Artec 30525). Plaża — profil owalny 120 × 100 mm, żółty (Artec 30120-1, Kübler Funtec Pro / Basic, Pesmenpol), słupki w tulejach ~30 cm pod piaskiem (Kübler, Decathlon), pałąki „P” z rury Ø30 bez ramy podłogowej, dół siatki obciążony łańcuchem w rurce (Artec), siatka żółta 4 mm, oczko 120 mm, 0,8 / 1 m (Artec). Wymiar płótna chorągiewki — MODEL (0,45 × 0,32 m).
- Trybuny i budynek hali / areny — w toku (wspólny moduł trybun nie ma trybu hali).

### Budynek hali i arena plażowa 3D (2.1.19, etap 2)
Wzory / źródła: strefa ≥ 1,5 m od linii do ścian i barier (PZPN, uchwała IX/159); trybuna teleskopowa: podest 0,85 m, przewyższenie 0,35 m, 3–16 rzędów, krzesełka kubełkowe z oparciem (Sport Plus TT-BETA-P, sportplus.eu); szerokość miejsca 0,55 m (stała MIEJSCE z trybuny3d); trybuna stała: podest ≥ 0,8 m, miejsce ≥ 0,5 m, ~28 miejsc między przejściami (FIFA Football Stadiums Guidelines 5.2); wysokość w świetle 8,5 m (Gryfino), 13 m (Arena Ursynów, 2000 miejsc), 15,5 m (Puławy, 3268 miejsc); oświetlenie ≥ 1200 lx (UEFA, U-19 Futsal EURO art. 31); hala mieszana stałe + teleskopowe (Puławy). Arena: 90% aren tymczasowych, BSWW ≥ 2000 miejsc (The National); 1600 / 2000 miejsc (NUSSLI), 2820 (Luque 2019), 3500 (Paradise Arena); reklamy pionowe ≥ 1 m od linii i siatki bramki, nic na piasku (Beach Soccer LotG, Przepis 1); siatki ochronne za bramkami, tablica i zegar (FIFA Beach Soccer Competition Guide). Linie innych sportów w hali (Przepis 1 futsalu — inny kolor): IHF (9 m przerywana, 7 m, 4 m), FIBA (28 × 15, 6,75 m, 4,9 × 5,8 m, r 1,8 / 1,25 m), FIVB (18 × 9, linia ataku 3 m).
- MODEL (bez źródła liczbowego): wysokość barierek (1,1 m — PN-EN 13200 płatna), kratownice co 6 m, okładziny ścian (maty 1,2 × 2 m), kolory krzesełek / ścian / band / linii innych sportów, liczba opraw, rozkład trybun na bokach wg pojemności, przewyższenie trybuny plażowej 0,4 m, wysokość siatek za bramkami (6 m), rusztowanie (rury Ø48); teren piasku (`terenPiasku.ts`: ~5200 dołków po stopach z wałem, ~700 kopek, gęściej przy bramkach i w środku, wydmy poza areną) — Przepis 1 wymaga piasku wyrównanego przed meczem, nierówności to stan w trakcie gry.
- Parkiet: klepki na całą długość deski 3,7 m, proste usłojenie klonu, lakier z połyskiem — odbicie płaskie (Reflector, Fresnel F0 0,04; scena hali w WebGL), mapa chropowatości; adapter `tekstury4kFP.ts` (te same nazwy co `jakosc4k/tekstury3d` — przy scaleniu re-eksport). Piasek mokry (po burzy) — wariant materiału.

### Generator obiektów 3D — setki unikalnych hal i aren (2.1.19, etap 3)
Decyzja gracza: każda hala i arena inna w KAŻDYM elemencie, stała przy każdym otwarciu, w granicach przepisów dla poziomu rozgrywek. Moduł `ui/futsalPlaza/generatorObiektow.ts` (czyste dane; budowa 3D — hala3d.ts / arena3d.ts / nawierzchnia3d.ts). Ziarno: drużyna | miasto | dyscyplina (`ObiektFP.ziarno`, obiekty.ts), osobny strumień losowy dla każdego elementu.
- Hala — podłoga: drewno (klon / buk — Junckers; dąb) albo PU / winyl sportowy (PZPN zakazuje tylko betonu, asfaltu i sztucznej trawy — uchwała IX/159; Futsal LotG: „najlepiej drewniana”), układ klepki (deska Junckers 129 mm z 2 / 3 rzędów, klepka MFMA 57 / 83 mm), odcień, połysk lakieru, zużycie (matowe plamy przy bramkach i w środku — słabsze odbicie), zestaw kolorów linii innych sportów (inne niż linie futsalu — Przepis 1) albo hala tylko do futsalu; bramka: profil (kwadratowy / zaokrąglony / okrągły — Przepis 1 dopuszcza przekrój kwadratowy, prostokątny, okrągły, eliptyczny), pasy (czerwono-, niebiesko-, czarno-białe — FORZA, Marty) albo jednolita (Kübler), podstawa (rama z płytami — Kübler; łuki i „torebki” 17 kg — Stadia; rama z obciążnikami — FORZA), siatka (biała / dwukolorowa / heks — Artec, Huck), zużycie farby; trybuny: ławki albo krzesełka, 1–3 barwy (paleta Hussey), układ (jednolity / sektory / góra-dół / mozaika), wyblaknięcie; budynek: wysokość (8,5–15,5 m wg pojemności), dach (kratownica / dźwigary klejone / łuk), rozstaw dźwigarów, okładzina (pionowa / pozioma / kaseton), okna (pas górny / świetliki), wentylacja (kanały okrągłe / prostokątne), oprawy (panele / okrągłe / liniowe), luksy (≥ 1200 w lidze centralnej — UEFA art. 31), tablica (ścienna / kostka wideo), wejścia (2–4, drzwi dwuskrzydłowe), flagi pod dachem, reklamy ścienne (bez logo), cokół (maty ochronne / deska odbojowa).
- Arena — piasek (ten sam materiał): odcień, ziarno 0,2–0,3 mm (BSWW), grabienie przed meczem, liczba dołków i kopek, mokre plamy, krawędź (drewniana skrzynia — FIFA Competition Guide BASIC / worki / naturalna plaża); trybuny: boki, rzędy, barwy, zadaszenie (membrana — NUSSLI), baner tylny; otoczenie: tło (morze / promenada z zabudową 3–6 kondygnacji / park / jezioro — Poddębice: arena w parku termalnym), maszty oświetleniowe (4 / 6), namioty VIP (pagody), flagi plażowe, niebo (słońce, chmury), barwy band; bramka: owal / okrągły, kolor siatki (płowienie), zużycie.
- Strażnik (parytet, sekcja 100): 300 hal + 300 aren z silnika (wszystkie poziomy) — unikalność osobno dla podłogi, bramki, trybun, budynku, piasku, otoczenia; determinizm; `naruszeniaPrzepisow` = 0 (wymiary Przepisu 1, 36 × 18 m PZPN w lidze centralnej, kolory linii, PU boisko ≠ strefa, wysokość, piasek ≥ 40 cm, ziarno 0,2–0,3 mm).
- MODEL: wszystkie barwy i proporcje wyboru wariantów, kształty dachów, zabudowa tła, drzewa, namioty, maszty (18 m), wymiary banerów i reklam.

### Otoczenie areny i wnętrze hali — poprawki po przeglądzie (2.1.19, etap 4)
- Hala: flagi klubowe zawieszone na ścianach podłużnych (drążek na wspornikach ściennych, płótno z falowaniem), słupy stalowe (dwuteownik) pod każdym dźwigarem, rygle poziome co 2 m, okładzina z blachy trapezowej (mapa normalnych), kostka wideo tylko w halach ≥ 11 m (pod dachem). Ujęcie TV z wysokości ~5,6 m pokazuje dach, oprawy i kanały.
- Arena (`arenaOtoczenie.ts`): morze — shader (fale Gerstnera, Fresnel, odbicie nieba, odblask słońca, piana na grzbietach i przy brzegu, mgiełka do horyzontu), mokry pas piasku przy wodzie; molo na palach z balustradą i latarniami (referencja kształtu: molo w Gdańsku-Brzeźnie); jezioro (płytsza fala, inna barwa); drzewa — sosny nadmorskie i liściaste (pień, gałęzie, karty igieł / liści z kanałem alfa, 3 warianty na gatunek, instancje); maszty oświetleniowe (rura stożkowa, drabina, pomost, rama z 8 naświetlaczami z daszkami); namioty pagody z ramą (nogi, płatwie okapu, krokwie narożne), lambrekin z falbanami, stół; bandy 1 m z fikcyjnymi markami (sylaby — bez istniejących nazw i logo); tył trybun — siatka mesh (prześwituje rusztowanie); perspektywa powietrzna (`scene.fog`, `MGLA`). Pudełkowe miasto usunięte (D5) — promenada = morze z molo.
- MODEL: wszystkie wymiary i kształty otoczenia (molo, maszty 20 m, drzewa, namioty 5 × 5 m), barwy wody, gęstość mgiełki, nazwy marek.

### Wzorzec Gra B (N1–N14) — kibice, bandy LED, światło (2.1.19, etap 5)
Porównanie z klatkami wzorca (artefakt „Wzorzec Gra B — klatki N1–N14”, tylko jako wzorzec): pełne trybuny, świecące bandy, jasny i czysty obraz.
- Kibice: `tlumFP.ts` — wspólny tłum 3D gry (zasoby/kibic3d.ts: bryła, ruch w shaderze; engine/dna, engine/budowaGra — wzrost i tusza; zasoby/ubiorKibicow — ubiór w barwach) rozstawiony na krzesełkach hali i areny; zapełnienie i barwy z ziarna obiektu (MODEL — do podpięcia frekwencji H35 i barw klubu w widoku meczu); lekka grafika: najwyżej 700 kibiców.
- Bandy LED: hale ligi centralnej (poziom ≤ 2) — pas band przed trybuną naprzeciw ławek (≥ 1 m od linii bocznej — Przepis 1), areny — bandy świecące; marki fikcyjne, bez logo.
- Światło: hala — LED ~5000 K (półkula 1,45, reflektory ×1,27), arena — słońce 2,6, ekspozycja ACES 1,15; odbicie w lakierze ograniczone (alfa ≤ 0,3, PU 0,1), siatka płaszczyzny odbicia 24 × 24; usunięta zdublowana posadzka (migotanie głębi).

### Wzorzec Gra B — etap 6 (2.1.19)
- Arena: tył trybun otwarty (rusztowanie widoczne), maszty za trybuną naprzeciw kamery TV i za końcami (poza kadrem), cienie słońca (PCF, mapa 2048, tylko pełna grafika), grunt z miękkim przejściem piasek → trawa (kolory wierzchołków, szum) i kępy trawy wydmowej (karty alfa, instancje), jezioro bez nakładania gruntu, ślady na piasku widoczne z daleka (zacienienie zagłębień w kolorach wierzchołków), cieniowane listowie drzew.
- Hala: banery 1,6 × 3,5–5 m z fałdami (barwy + nazwa miasta, bez herbów), wstęga LED nad trybuną naprzeciw ławek (marki fikcyjne), podświetlone znaki „WYJŚCIE” nad drzwiami (oznakowanie dróg ewakuacyjnych — przepisy ppoż.; rysunek wg PN-EN ISO 7010 E001 — MODEL), mapa światła podłogi (plamy pod oprawami, zacienienie pod trybunami i przy ścianach — MODEL), światło skierowane na boisko (rozproszone 0,8, reflektory mocniejsze, górne ściany ciemniejsze).
- Porównanie z klatkami Gra B — pary w scripts/regresja/zrzuty_sesja3/etap6/README.md (klatki nie trafiają do repozytorium).

### Wspólny potok meczu 3D (2.1.19, etap 7)
- `stadionFP.ts` — hala / arena w kształcie `Stadion3D` (grupa, kibice, siatki, reflektory, `aktualizuj(t, emocje)` — ruch tłumu, `tablica(dom, gosc, gd, gg, min)` — zegar 20:00 futsalu / 12:00 tercji plaży, Przepis 7 obu dyscyplin), mgła i cienie dla sceny meczu: mecz futsalu i beach soccera może iść przez Mecz3D (gracze, kamera TV, oprawa, fizyka piłki i siatek — sesja 4) bez osobnej uproszczonej wersji.
- Podgląd obiektu (`Obiekt3DFP`): ten sam łańcuch obrazu co Mecz3D (EffectComposer, MSAA, UnrealBloom z parametrami obrazu TV — hala jak noc, arena jak dzień, OutputPass), kamera TV wewnątrz hali (wcześniej krążyła poza budynkiem), przywrócone upraszczanie materiałów w lekkiej grafice.
- `tablicaFP.ts` — tablica wyników przerysowywana przy zmianie.
- Niebo areny: mapowanie tonów i sRGB w shaderze (zgodnie z łańcuchem), barwy przy horyzoncie; tłum lekkiej grafiki rozłożony po wszystkich trybunach.

### Moduły stadionu sesji 7 i kamera TV (2.1.19, etap 8)
- Trybuny hali i areny: `zbudujTrybuneModulowa` (sesja 7). W hali są rzędy z balustradą przed pierwszym rzędem, na plaży rusztowanie z otwartym tyłem. Rzędy, przejścia i miejsca liczy moduł według Green Guide (SGSA, wyd. 6). Układ boków, liczbę rzędów i barwy daje generator obiektów.
- Bandy: `zbudujBandy(…, pole, strefa)` (sesja 7), czyli ekran LED z rotacją reklam i marki fikcyjne. Odległość od linii: hala 1,6 m, plaża 2 m. Do siatki bramki (głębokość 1 m) zostaje wtedy 1,17 m i 1,15 m, a przepis 1 obu dyscyplin wymaga co najmniej 1 m. Bandy stoją za ławkami (`strefa`), więc strefa zmian jest wolna.
- Arena: maszty `zbudujMaszt` oraz ławki z wiatą i stolik sędziów `zbudujLawkeRezerwowych` / `zbudujStanowiskoCzwartego` (sesja 7). Przód wiaty stoi 1,35 m od linii. W hali ławki zostają bez wiaty: wiata to wymóg stadionowy (UEFA SIR art. 8.01), a hale futsalowe jej nie mają.
- Kamera podglądu: operator TV z Mecz3D (`operatorTV`, wariant małego boiska z `fovBazowy`). W hali kamera stoi na galerii wewnątrz budynku.
- MODEL: 10 miejsc na ławce plażowej, rząd foteli 2,6 m od linii, maszt 20 m z 3 × 4 naświetlaczami.

### Drzewa areny (2.1.19, etap 8b)
- `drzewa()` w `arenaOtoczenie.ts` korzysta z `zbudujDrzewa` sesji 7 (otoczenie/roslinnosc): impostory z atlasu Blendera w jednej siatce instancji, pora roku w shaderze. Własne karty liści i model drzewa zostały usunięte. Sezon to lato (lipiec). Gatunki: na wybrzeżu sosna (bory nadmorskie), w parku klon, lipa, brzoza, dąb i sosna. Rozstawienie i liczba pochodzą z generatora (MODEL).

### Grunt wokół areny (2.1.19, etap 8c)
- Strefa przejścia piasek → trawa: kolory wierzchołków (MODEL) z fakturą gruntu otoczenia stadionu (`teksturaGruntu`, sesja 7: szum, kępy, ślady, co 4 m). Własne kępy trawy 3D (karty) zostały usunięte, bo z bliska były kanciaste.

### Maszty i niebo areny (2.1.19, etap 8d)
- Maszty (`POZ_MASZTOW`, MODEL) stoją daleko za kamerą TV: narożniki przy z = S/2 + 32, a przy 6 masztach dwa dodatkowe między nimi. Stronę naprzeciw oświetlają naświetlacze na tylnej ramie trybuny N (maszt sesji 7 w skali 1:2), tak jak oświetla się trybuny tymczasowe na arenach BSWW (MODEL rozstawu). Przegląd kadrów kamery TV i kamery niskiej jest w parytecie 100.
- Niebo: `zbudujNiebo` z planu `pogodaSwiatlo` (ten sam co w Mecz3D), czyli słońce z miasta, daty i godziny, chmury, ekspozycja i mgła z planu. Podgląd przyjmuje lipiec, 17:00 (MODEL: sezon turniejów plażowych). Własny shader nieba został usunięty.

### Oprawa TV hali i plaży (2.1.19, etap 9)
- `oprawaTV.ts`: `oprawaRozgrywekFP` i `profilOprawyFP` budują oprawę w kształcie wspólnej oprawy rozgrywek (`OprawaRozgrywek`, `profilOprawyTV`, sesja 7). Profil ma dodatkowe pola dyscypliny: okresy (futsal 2 × 20, plaża 3 × 12), czas czystej gry, licznik fauli akumulowanych i znacznik time-outu (futsal). VAR, doliczony czas, tablica zmian i jubileusz Ekstraklasy 11-os. są wyłączone. Logo nie ma (`logo: null`). Barwy oprawy są własne (MODEL).
- Realizacja: FOGO Futsal Ekstraklasa 2025/26 ma wszystkie mecze bezpłatnie na kanale YouTube ligi, realizowane przez Sfera TV i KP Sport (komunikat spółki: https://www.futsalekstraklasa.pl/aktualnosc/komunikat-ws-transmisji-meczow-fogo-futsal-ekstraklasy-w-sezonie-20252026). TVP Sport pokazuje wybrane mecze fazy zasadniczej, najciekawsze mecze play-off i finał (umowa do końca sezonu 2025/26: https://sport.tvp.pl/83093343/fogo-futsal-ekstraklasa-ponownie-na-antenach-tvp-sport-umowa-podpisana-do-konca-sezonu-20252026). W grze liga to `tv_lekka`, a play-off i finał to `tv`. I liga futsalu, Superpuchar, puchar i piłka plażowa: NIEZWERYFIKOWANE, MODEL (stream klubu, stream organizatora turnieju MP, niższe szczeble bez grafiki).
- Zasady na grafice: zmiany hokejowe bez limitu (Przepis 3 obu dyscyplin). Plaża nigdy nie kończy się remisem: dogrywka 3 min i rzuty karne, także w lidze (Przepis 10). Futsal: remis w lidze, w meczu pucharowym dogrywka 2 × 5 min i karne (`ROZSTRZYGNIECIE`).
- Gesty sędziego futsalu: `GESTY_SEDZIEGO_FP` i `zdarzenieSedziegoFP(wpis)`. Wznowienie daje `futsalOdliczanie` (sędzia odlicza 4 s na widoku, Przepis 13), time-out daje `futsalCzas` (znak „T”, Przepis 7). Klipy pochodzą z pakietu ruchu sesji 4 (`gestStudia`). Scena meczu bierze je przez `stadionFP.gestSedziego(wpis)`.

### Komentarz i oprawa TV meczu 3D tym samym kodem co 11 × 11 (2.1.23)
- `ui/futsalPlaza/transmisjaFP.ts` (`TransmisjaFP`, `kontekstKomentarzaFP`, `planszaSkladuFP`, `planszaSedziowFP`) i `ui/futsalPlaza/OprawaZdarzenFP.tsx`. Scena hali nie nadaje minut i gwizdków na szynę zdarzeń 3D (MeczGrany3D robi to tylko dla 11 × 11), więc robi to transmisja z minut silnika hali (`minutaFP`), jak `nadajMinute`.
- Komentarz: duet sprawozdawca + ekspert z puli świata (`duetMeczuSwiata`, profil futsal / plaża), napisy i głos `NapisyKomentarza` z opcją `wlasny`. Plaża: 3 tercje, bez „połowy”, dogrywki 2 × 15 i typu 1X2. Futsal: przerwa na żądanie z relacji, faule akumulowane z silnika hali (ten sam licznik co belka). Czerwona: osłabienie 2 min (futsal: albo do straconego gola). Głos relacji („komentator-hali”) zastąpiony duetem.
- Belka: wynik rośnie dopiero po golu w 3D, zegar okresu odliczany (czas czysty, bez doliczonego czasu), faule akumulowane z minuty silnika; w powtórce belka schowana.
- Grafiki wspólne z 11 × 11: belka strzelca i czerwonej kartki (`DolnaBelkaTV`), napisy PRZERWA / KONIEC 1. TERCJI / KONIEC MECZU (z karnymi lub „po dogrywce”), statystyki w przerwie i po meczu (`StatystykiTVKarta`: strzały, faule, faule akumulowane, czerwone kartki), lista składów i sędziowie przed meczem, przerywnik i stinger powtórki. Zmian lotnych nie podpisujemy (MODEL realizacji).
- MODEL: szczebel komentarza wg realizacji (TV / internet — duet, stream — jeden głos, nagranie — amatorski), minuta na belce gola = minuta silnika hali. Test: parytet 100 („2.1.23 (audyt komentarza i belki FP)”).

### Morze i horyzont (2.1.19, etap 8e)
- Shader morza bierze barwy odbicia i horyzontu z `koloryNieba` (pogodaSwiatlo, jak Mecz3D). Za falującą wodą (650 m) leży płaska woda do zasięgu kamery meczu (900 m). Perspektywa powietrzna kończy się przy 860 m w kolorze horyzontu nieba, więc woda i niebo łączą się bez pasa.
- Trybuna S (strona kamery TV) nie dostaje dachu z generatora: nad nią stoi podest kamery głównej (MODEL), a membrana zasłaniała kadr operatora.

### Belka TV w relacji meczu (2.1.19, etap 9b)
- Relacja meczu w zakładce Hala i plaża pokazuje `BelkaHalowaTV` sesji 7 (ui/transmisja/hala) zamiast własnej tablicy. Dane podaje `tablicaTV` (wynik, okres, czas, faule akumulowane, time-out), a profil `profilOprawyFP` mówi, czy pokazać faule i T-O (futsal: tak, plaża: nie). Widok ligi podaje szczebel (`poziom`, pole opcjonalne).

### Profil dyscypliny 3D (2.1.19, etap 10)
- Kształt uzgodniony z sesją 4: `profilDyscypliny3d("futsal" | "plaza", { obiekt })` → { dyscyplina, boisko {dl, sz}, bramka {szer, wys, glebokosc, slupek}, naStrone, pilka {r, masa, e, mu, crr}, sedziowie [{id, rola}], obiekt(lekka) (stadionFP), gestSedziego, kamera, zrodla, szczegoly }. Wariant „11x11” wypełnia rdzeń sesji 4 swoimi stałymi. Tarcie `mu` i opór toczenia `crr` to MODEL.
- `ui/futsalPlaza/profilDyscypliny3d.ts` → `profilDyscypliny3d(dysc, dl, szer)`: dane dla wspólnej sceny meczu (MeczGrany3D, sesja 4), która gra 5 × 5 tym samym potokiem co 11 × 11. Profil zawiera:
  - boisko i linie (plaża: linie wyobrażone), bramkę (wymiary, słupek, głębokość siatki), pole karne i punkty;
  - strefy zmian (futsal: przed ławką, 5 m od linii środkowej, 5 m długości; plaża: 2,5 m po obu stronach środka, strona ławek);
  - ławki i stolik sędziego mierzącego czas, tak jak stoją w obiekcie (test w parytecie 100);
  - skład (5 na boisku, rezerwowi z PROTOKOL, zmiany hokejowe bez limitu) i obsadę (sędzia, drugi; trzeci i mierzący czas przy stoliku);
  - czas (2 × 20 / 3 × 12 czystej gry, time-out futsalu, dogrywki, faule akumulowane);
  - piłkę (Przepis 2), podłoże i kamery (TV i niska jak N4 01:38).
- Odbicie piłki od parkietu e = √(h₂/h₁) = 0,535 wynika z badania z Przepisu 2 futsalu (z 2 m odbija się na 50–65 cm). Podłoże plaży (odbicie 0,2, toczenie 0,35) to MODEL, bo przepisy nie podają liczb.
- Bez DOM (testy w Node) arena nie buduje drzew ani band LED, bo to płótna; obraz w przeglądarce się nie zmienia.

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

### Przepis 8.1 — losowanie stron (2.1.19)
- Źródło: IFAB, Laws of the Game 2025/26, Law 8.1 (theifab.com): drużyna, która wygra losowanie monetą, wybiera bramkę w 1. połowie albo rozpoczęcie; druga drużyna rozpoczyna 2. połowę, drużyny zmieniają strony.
- Gra: engine/kapitanowie.losowanieKapitanow (hasz meczu — strumień RNG bez zmian), wpisLosowania → Wynik.zdarzenia (typ „przepis”, min. 0) w meczu symulowanym i na żywo. MODEL: jak często zwycięzca wybiera bramkę (0,72 + wiatr/słońce).

### Herby klubów hali i plaży (decyzja gracza 23.12, WSPOLNE_ZASADY)\n- Nazwy klubów Futsal Ekstraklasy 2026/27 (ze sponsorem) — dokładnie jak w tabeli ligi futsalekstraklasa.pl (spółka Futsal Ekstraklasa, PZPN); sprawdzone 23.12.2026: 16/16 zgodne z kluby2026.ts.\n- Herby: prawdziwe herby klubów z oficjalnej strony ligi (futsalekstraklasa.pl/uploads/…, pasek klubów strony głównej), przycięte do herbu, najwyżej 512 px — assets/herby/futsal, data/herbyFutsal.ts, ui/futsalPlaza/HerbFP.tsx.\n- Luki (brak oficjalnego źródła herbu): Ekstraklasa piłki plażowej 2026 — KP Łódź, BSC Termy Poddębice, Zgoda Chodecz BST, Hemako Sztutowo, BSC Laktoza Łyszkowice, MUKS Włókniarz Pabianice (PZPN i laczynaspilka.pl bez stron klubów; FB/IG niedozwolone) — emblemat gry w barwach z nazwy; I liga futsalu — kluby modelowe (brak oficjalnej listy 2026/27).

### P129 — czerwona kartka w futsalu (2.1.19)\n- Źródło: Przepisy Gry w Futsal FIFA, Law 3 „Players and substitutes sent off” (tekst: thefa.com, FIFA Futsal Laws of the Game): rezerwowy zastępuje wykluczonego po dwóch pełnych minutach; wcześniej po golu: 5 na 4 i gol drużyny w przewadze — uzupełnienie do pięciu; 3–4 na 3–4 — bez zmian; 5 na 3 / 4 na 3 — tylko o jednego; gol drużyny w mniejszej liczbie — bez zmian; wykluczony nie wraca.\n- Gra: przepisyMeczu.poGoluWOslabieniu (wszystkie przypadki), wpis P129 w Zasadach; liga.ts: czerwone obu drużyn w tym samym czasie — część wspólna 4 na 4 bez przewagi (minuty kartek z osobnego losu „czerwonaMin”, tylko przy dwóch czerwonych — pozostałe mecze bez zmian). MODEL: szansa czerwonej i tempo goli w przewadze (jak w 2.1.16).

### minutaFP — minuta meczu dla sceny 3D (2.1.19, dla sesji 4)\n- `minutaFP(s, L, kol, m, min, sklady?)` → sekwencja zagrań w formacie meczu na żywo (PunktAkcji), delty strzałów, fauli i goli, czerwona kartka, faule akumulowane w połowie, okres. Gole w minutach z relacji (`planRelacjiFP` — te same losowania co tekst), w minucie gola sekwencja kończy się golem; faule z wyniku ligi (`MeczFP.fa` — z tych samych losowań co rzuty z 10 m, Przepisy Gry w Futsal FIFA 2025/26, Przepis 13.4–13.5); deterministycznie z klucza meczu.\n- MODEL: strzały na mecz (STRZALY_FP: futsal 18, plaża 16 na drużynę — brak publicznej statystyki), czasy fauli w połowie (hasz), kształt sekwencji, faule na plaży.

### Stroje wg dyscypliny (2.1.20, audyt — decyzja gracza 23.12)
`ui/futsalPlaza/profilDyscypliny3d`: `szczegoly.stroj` (StrojDyscypliny) i `modelPostaci` — opcje dla `stworzModel` / `pilkarzModel` sesji 5: plaża `{ boso: true }` (af073b3c3), futsal `{ korki: "IC" }` (1771f5a3b). Scenę z postaciami składa sesja 4 (MeczGrany3D), która łączy te opcje z opcjami zawodnika.

| Punkt | Futsal | Piłka plażowa |
|---|---|---|
| Obuwie | obowiązkowe; FIFA nie określa rodzaju → podeszwa halowa bez kołków (IC) = **MODEL** | „Footwear is not permitted.” — boso |
| Skarpety/getry | obowiązkowe; taśma w kolorze getra | brak (nie ma ich w wyposażeniu obowiązkowym) |
| Ochraniacze | obowiązkowe, zakryte getrami (FIFA; FE art. 32.1 d) | brak |
| Opaski i bandaże stóp | — | „Elastic foot bindings are permitted provided that they do not fully cover the heels or toes”; PZPN: „boso lub w miękkich ściągaczach” |
| Koszulka, spodenki | koszulka z rękawem, spodenki | koszulka z rękawem, spodenki „may not be rolled up” |
| Warstwy termo | podkoszulek w kolorze rękawa (albo dokładnie jego wzór), spodenki/legginsy w kolorze spodenek, cała drużyna w jednym kolorze | to samo |
| Bramkarz | barwy różne od zawodników i sędziów; długie spodnie dozwolone („Goalkeepers may wear trousers”); rękawice i miękkie ochraniacze kolan dozwolone, nie obowiązkowe (ochraniacze w kolorze spodenek/spodni albo czarne/białe) — FIFA Futsal Laws 2025/26, Przepis 4, s. 38–39 | to samo + czapka bramkarza („goalkeepers’ caps”); boso, elastyczne opaski stóp bez zakrycia pięt i palców — FIFA Beach Soccer Laws 2024/25, Przepis 4, s. 38–39 |
| Kapitan | opaska od organizatora albo jednokolorowa (może mieć „C”) | to samo |
| Numery | 1–99, stałe na sezon (FE art. 32.2), zgodne z protokołem (art. 32.4.2); UEFA Futsal CL art. 37.01: 1–99, „1” tylko bramkarz | stałe numery w turnieju, zgodne z protokołem (PZPN 2026) |
| Rezerwowi | znacznik (bib) innego koloru niż obie drużyny | to samo |
| Biżuteria | zakazana, taśma na biżuterii też | to samo (PZPN: łańcuszki, opaski, obrączki, kolczyki) |
| Ochraniacze miękkie | kolana i łokcie dozwolone, w kolorze rękawa/spodenek albo wszystkie czarne/białe | to samo |

Źródła:
- Futsal Laws of the Game 2025/26, Law 4 (FIFA; kopia federacji: https://jfa.jp/documents/pdf/futsal/law_futsal_202526.pdf; polski tekst: https://futsalekstraklasa.pl/uploads/przepisy_gry_futsal.pdf).
- Beach Soccer Laws of the Game 2024/25, Law 4 (FIFA; kopia federacji: https://the-aiff.com/media/uploads/2024/11/Beach-Soccer-Laws-of-the-Game-2024-25.pdf). BSWW gra wg przepisów FIFA (https://beachsoccer.com/laws-of-the-game).
- Regulamin Rozgrywek o Mistrzostwo Futsal Ekstraklasy 2024/25 i kolejne, art. 32 (https://futsalekstraklasa.pl/uploads/Regulamin%20Rozgrywek%20o%20Mistrzostwo%20Futsal%20Ekstraklasy%20na%20sezon%202024-25%20i%20kolejne%20TEKST%20JEDNOLITY_2024_08_28.pdf). Regulamin Strojów Meczowych Futsal Ekstraklasy (art. 32.3) nie jest opublikowany — luka.
- Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026, pzpn.pl → Dokumenty), ustęp o strojach.
- Regulations of the UEFA Futsal Champions League 2026/27, art. 37.01 (https://documents.uefa.com/r/Regulations-of-the-UEFA-Futsal-Champions-League-2026/27-Online).

### Akustyka hali dla dźwięku meczu (2.1.20)
- `hala3d` zapisuje `grupa.userData.akustyka` = `{ hala: { dl, sz, wys, sufitAkustyczny }, pojemnosc, nazwaHali }`: wnętrze między ścianami, wysokość pod poszycie, liczba krzesełek. Kształt jest zgodny z opcjami `startZHali(s, dom, gosc, widzow, o)` sesji 7 (11551b8b2: pogłos Sabine, echo trzepoczące). `stadionFP(...).akustyka` udostępnia to scenie meczu (futsal). Plaża nie ma akustyki hali: plener, `startZMeczu` z pogodą.
- `sufitAkustyczny` pominięty: model budynku nie opisuje sufitu, więc dźwięk sesji 7 liczy typowy sufit hali (MODEL).

### Mecz w nowej scenie 3D (2.1.20)
- `ui/futsalPlaza/scenaMeczuFP.ts` → `scenaMeczuFP(s, L, kol, m, obiekt, nazwy)` = `{ hala, dyscyplina }` dla `MeczGrany3D` (sesja 4, `mecz3d/mostFP`). `hala` to źródło minut z `minutaFP`: gole w minutach relacji, faule akumulowane, czerwona kartka; składy `skladZastepczyFP`, numery 1–5 (bramkarz „1”). `dyscyplina` to `profilDyscypliny3d` z obiektem gospodarza (`obiektDruzyny` → `stadionFP`).
- Wynik sceny = wynik ligi (kontrola w sekcji 100).
- `ui/futsalPlaza/Mecz3DFP.tsx`: przycisk „Obejrzyj mecz w 3D” w panelu hali i plaży (ostatni mecz drużyny osoby, `engine/futsalPlaza.ostatniMeczFP`). Scena na pełnym ekranie zamyka się po meczu albo przyciskiem.
- `StadionFP.tablica` ma podpis jak Stadion3D: 6. argument to wynik serii karnych, a okres przeszedł na 8. miejsce.
- Zrzuty: `node scripts/futsalPlaza3d/zrzutHali.mjs` (harness `harnessHali.tsx`), pliki w `scripts/regresja/zrzuty_sesja3/mecz3d/`.

### Dźwięk meczu 3D hali i plaży (2.1.20)
- `ui/futsalPlaza/dzwiekFP.ts`:
  - `startDzwiekuFP(L, nazwy, widzow, pojemnosc, akustyka)` składa start dźwięku: atmosfera wg szczebla (`atmosferaMeczu`), w hali pogłos z prawdziwej hali (`stadionFP.akustyka` → dźwięk sesji 7), na plaży plener z pogodą (MODEL: słońce). Drużyny hali nie są klubami świata, więc `startZMeczu` / `startZHali` (czytają `s.kluby`) nie da się tu użyć wprost.
  - `wypowiedziMinutyFP` podaje komentatorowi gole, czerwone kartki, time-outy, 5. faul akumulowany i karne z relacji meczu, w minucie, którą gra scena. Spiker ogłasza gole gospodarzy, jak spiker stadionu 11 × 11.
- `Mecz3DFP` startuje dźwięk po zbudowaniu obiektu, wycisza muzykę menu i podpina wypowiedzi pod pobieranie minuty przez scenę. Reakcje trybun na strzały, gole i kartki daje scena (`dzwiek/most3d`).
- MODEL: zapełnienie trybun 60%. Muzyka plażowa w przerwach tercji czeka na utwory sesji 7.

### Stroje: przepis → stan w grze (2.1.19, zbliżenia 23.12)
Zrzuty: `node scripts/futsalPlaza3d/zrzutHali.mjs --zblizenia` (2 zawodników z każdej drużyny, bramkarz, sędzia; przód i plecy). Podgląd: `scripts/regresja/zrzuty_sesja3/stroje/PODGLAD_*` (z kodem sesji 5 scalonym tylko do podglądu).

| Przepis (źródło) | Futsal: stan w grze | | Plaża: stan w grze | |
|---|---|---|---|---|
| Obuwie — futsal obowiązkowe (FIFA Futsal 2025/26, Law 4.2); plaża „Footwear is not permitted” (FIFA Beach Soccer 2024/25, Law 4.4) | buty, podeszwa halowa IC (profil → MeczGrany3D, a7bccfefb; IC z sesji 5) | ✓ | boso (sesja 5, 93b7484fc — po scaleniu); dziś na gałęzi sesji 3: buty i getry | ✗ → ✓ po sesji 5 |
| Getry i ochraniacze zakryte getrami (Futsal Law 4.2; FE art. 32.1 d) | getry do kolan | ✓ | brak getrów (po sesji 5) | ✗ → ✓ po sesji 5 |
| Koszulka z rękawem, spodenki (Law 4.2 obu) | tak | ✓ | tak | ✓ |
| Numer na plecach, widoczny i odróżniający się od koloru koszulki (Law 4, „Principles”: number visible on the back) | numer na plecach | ✓ | numer na plecach | ✓ |
| Numery 1–99, stałe (FE art. 32.2; UEFA Futsal CL art. 37.01: „1” tylko bramkarz) | 1–5 w meczu z protokołu, bramkarz „1” | ✓ | to samo | ✓ |
| Bramkarz w barwach innych niż drużyny i sędziowie (Law 4.3); długie spodnie dozwolone (Law 4.4) | żółty wobec zielonych i czerwonych; spodenki (dozwolone) | ✓ | żółty wobec bordowych i białych | ✓ |
| Opaska kapitana (Law 4.2) | brak w scenie hali | ✗ (sesja 4/5) | brak | ✗ (sesja 4/5) |
| Termika w kolorze rękawa / spodenek (Law 4.3) | nie występuje (dozwolona, nie obowiązkowa) | ✓ | to samo | ✓ |
| Biżuteria zakazana (Law 4.1) | brak biżuterii | ✓ | brak | ✓ |
| Okulary sportowe, ochraniacze miękkie, rękawice — dozwolone (Law 4.4) | nie występują (dozwolone, nie obowiązkowe) | ✓ | to samo; czapka bramkarza dozwolona | ✓ |
| Opaski elastyczne na stopach, bez zakrycia pięty i palców (Beach Law 4.4; PZPN 2026: „w miękkich ściągaczach”) | — | — | nie występują (dozwolone) | ✓ |
| Sędziowie: wyposażenie Law 6 (gwizdek, kartki, notes, zegarek), bez biżuterii; strój i obuwie — przepisy milczą (plaża boso: praktyka BSWW = MODEL) | brak sędziów w scenie hali (odgrywaczFP bez sędziów) | ✗ (sesja 4) | brak | ✗ (sesja 4) |
| Piłka: futsal rozmiar 4, obwód 62–64 cm, 400–440 g, odbicie z 2 m 50–65 cm (Law 2); plaża obwód 68–70 cm, 0,4–0,6 atm | profil: r 0,1003 m, 0,42 kg, e 0,53 | ✓ | profil: obwód 69 cm, 0,42 kg, e 0,2 (MODEL) | ✓ |

Co z ✗: boso na plaży i brak getrów — kod sesji 5 (93b7484fc) wejdzie przy scaleniu łatki; opaska kapitana i sędziowie w scenie hali / plaży — zgłoszone sesji 4 (scena) i sesji 5 (opaska na ciele 4K).

**2.1.27 (G56) — sędziowie na plaży boso.** Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 o stroju sędziów nie mówią (Przepis 4 dotyczy wyposażenia zawodników: „Footwear is not permitted”), więc **sędziowie boso — praktyka BSWW = MODEL** (nagrania transmisji: bez butów, getrów i skarpet, koszulka z krótkim rękawem w kolorze odmiennym od obu drużyn i bramkarzy — komplet kolegium dobrany jak dotąd, `strojSedziego3d.zKompletemSedziow` — ciemne krótkie spodenki, gołe nogi, bez znaków producentów i FIFA). Scena (`MeczGrany3D.dodajSedziego`, poprawka w obszarze sesji 4) podaje sędziom tę samą opcję `boso` modelu postaci sesji 5 co zawodnikom (`profilDyscypliny3d` → `modelPostaci.boso`): `pilkarzModel` ukrywa buty, getry, skarpety, kołnierz buta i sznurówki i pokazuje stopy na każdym poziomie LOD, `sprzet3d` / `ubior3d` omijają getry; sędzia jest jedną postacią w tunelu, przy wyjściu, w szpalerze, w meczu, z bliska i w powtórkach (przedmecz bierze `sedziowie3d` sceny). Na plaży bez lajkr, termo i rękawiczek, bez znaku producenta i naszywki kolegium (MODEL — z nagrań). Stały test: parytet 100.

**2.1.27 (G58) — plaża to lato.** Scena plaży brała ubiór z zapasu miesiąca (klubu plaży nie ma w planie pogody 11 × 11 — `ubiorPostaci.warunkiMeczu` → `pogodaZapasowaMeczu`: 16 °C, więc część zawodników i sędziów w długich rękawach i rękawiczkach), a tłum areny z globalnego stanu ubioru kibiców (`U_UBIOR.uZima` — po stadionie 11 × 11 w grudniu kurtki). Teraz temperatura dnia meczu z silnika plaży (`nawierzchnia.temperaturaPlazy` z daty kolejki — ta sama co relacja, upał i przerwy na napój; MODEL GRY: VI 20–30 °C, VII–VIII 24–36 °C; bez nowego losowania) idzie drogą `scenaMeczuFP.terminScenyFP(L, kol, s).temp` → `Mecz3DFP` → `MeczGrany3D temp` (tylko z profilem dyscypliny) → `KontekstPostaci.temp` / `KontekstSedziego.temp` → generator ubioru (poprawka w obszarze sesji 5: `warunkiMeczu` bierze tę temperaturę) oraz tłum areny (`U_UBIOR.uZima` z temperatury, ≥ 20 °C — same koszulki, bez czapek zimowych — MODEL). Futsal (pod dachem — bez terminu) i 11 × 11 bez zmian. Na arenie plaży nie ma dziś trenerów, sztabu, służb, mediów ani ratowników w 3D (otoczenie sesji 7 dla hali i plaży się nie buduje), a tłum (kibic3d) nie ma okularów, czapek z daszkiem, kapeluszy, topów ani sukienek — do uzgodnienia z sesjami 5 i 7. Stały test: parytet 100.

### Kontrakty strojowe i sponsorzy (2.1.20, wspólny kod 11 × 11)
- `engine/futsalPlaza/umowy.ts`:
  - `umowyDruzynyFP(s, L, nazwa)` woła `generatorReklamStroju/sponsorzyKlubu.umowyKlubu`, tę samą funkcję co dla klubów AI: sponsorzy według szczebla, producent strojów z przetargiem co 3–5 sezonów, katalog marek własnych gry;
  - `umowaButowFP(s, zid)` woła `kompletMeczowy/getry.umowaButowOsoby`, więc ta sama osoba ma tę samą markę butów, skarpet, frotek i opaski w 11 × 11, w hali i na plaży.
- Widok dyscypliny (`umowy`) i jedna linia w panelu: producent, sponsorzy, Twoje buty.
- MODEL: szczebel finansowy drużyny hali i plaży = szczebel ligi + 3 (Futsal Ekstraklasa i Ekstraklasa plażowa ≈ III liga w budżecie; brak publicznych danych o umowach lig halowych i plażowych).

### Nadruki na strojach w scenie 3D (2.1.19)
- `umowy.reklamyStrojuFP(s, L, nazwa)`: rozmieszczenie reklam na stroju (`generatorReklamStroju.rozmiescUmowy` + `zasadyReklam` ligi), czyli te same miejsca i producent na piersi co w 11 × 11.
- `scenaMeczuFP` → `HalaSceny.projekt(sd)` (sponsorzy); `Mecz3DFP` dokłada herb klubu futsalowego (HERBY_FUTSAL; plaża — brak oficjalnych herbów, więc bez herbu).
- `MeczGrany3D` (ścieżka hali) maluje komplet tym samym malarzem co 11 × 11 (`wzorStroju.projektZOpcji` → `malujProjekt`).
- Podgląd: `scripts/regresja/zrzuty_sesja3/stroje/PODGLAD_*_nadruki.jpg`.
- Bez nazwisk na plecach: drużyny hali grają składem zastępczym (bez osób). Naszywka rozgrywek hali: brak w `naszywkiProjektu` dla lig hali i plaży — luka.

### Naszywka rozgrywek i herb sekcji (2.1.20)
- `umowy.naszywkiFP(s, L, nazwa)` woła `generatorNaszywek.naszywkiDlaRozgrywek`, tę samą funkcję co 11 × 11. Liga hali bez naszywki w zasobach dostaje znak związku: wojewódzki ZPN dla ligi regionalnej, PZPN dla centralnej. `nazwaLigi` to wewnętrzny klucz ligi hali, bo nazwa handlowa „Futsal Ekstraklasa” dopasowałaby logo Ekstraklasy 11 × 11. Poziom ≥ 5, bo szczeble 1–4 to naszywki lig 11-osobowych.
- Herb plażowy: drużyna o nazwie klubu świata gry (sekcja klubu) nosi herb tego klubu (`Herb.kluczHerbu`, jak 11 × 11). Inne drużyny plażowe zostają bez herbu (luka, bez wymyślania).
- Podgląd: `scripts/regresja/zrzuty_sesja3/stroje/PODGLAD_naszywka_rekaw.jpg`.

### Kadry z prawdziwych osób (2.1.20)
- `engine/futsalPlaza/skladyFP.ts` → `kadryLigiFP(s, L)` i `skladMeczowyFP(s, L, i)`. Kadra drużyny hali / plaży (12 osób) składa się kolejno z:
  - osób świata grających w tej drużynie (udział w dyscyplinie);
  - pełnoletnich zawodników klubów z miasta drużyny;
  - zawodników z województwa i z kraju.
- Ta sama osoba ma tę samą twarz, DNA, głos, imię i nazwisko co w 11 × 11. Każdy gra w lidze w jednej drużynie, numery w drużynie się nie powtarzają, bramkarz jest pierwszy. Dobór jest deterministyczny (hasz), bez losowania świata, ok. 7 ms na ligę.
- MODEL: dobór z klubów regionu (futsal i plaża w Polsce to głównie zawodnicy klubów amatorskich i półzawodowych) i kadra 12 osób.
- `scenaMeczuFP` gra tymi osobami (piątka i ławka). Przy niepełnej kadrze zostaje skład zastępczy.
- 2.1.26 (sesja 2, a6cf8abdc): kadry są w STANIE GRY, nie w pamięci modułu — opcjonalne pole `LigaFP.kadryFP = { sig, k, dr }`:
  `sig` — podpis udziałów osób gry w dyscyplinie (dołączenie, przejście, koniec), `k` — kadry drużyn (indeks drużyny → id, [0] = bramkarz),
  `dr` — nazwy drużyn w chwili liczenia. Zasada: kadra zapisana obowiązuje, dopóki zgadzają się `sig`, liczba i nazwy drużyn oraz wszystkie
  osoby kadry są w świecie; inaczej liczona od nowa (ten sam deterministyczny dobór) i zapisywana. Dzięki temu gra ciągła i gra po wczytaniu
  zapisu dają te same kadry, a więc ten sam `MeczFP.sklady` (protokół zawodów, skład z dnia meczu). Kadry innych lig (`kadryFP` w ich stanie)
  wykluczają osoby już zajęte — niezależnie od kolejności wywołań. Dawna pamięć modułu (CACHE po `s.zawodnicy`) usunięta.

### Budżet z umów (2.1.20)
- `budzet.budzetDruzyny`: przychody od sponsorów i producenta strojów są teraz pozycjami z umów drużyny (`umowyDruzynyFP` — wspólny `umowyKlubu`), z nazwą firmy i typem umowy. Kwoty idą z widełek generatora sponsorów 11 × 11 (`generatorSponsorow.widelki`) dla szczebla finansowego drużyny. Dotacja miasta, bilety, nagrody i koszty bez zmian; strumień losowań budżetu bez zmian.
- Przykład (Futsal Ekstraklasa): sponsor główny ok. 165 tys. zł, rękaw 46 tys., plecy 31 tys., bandy, napoje, medialny, producent strojów.

### Przejścia i agenci (2.1.20, poziom podstawowy)\n- Zawodnik z dyscypliną główną (bez klubu 11-osobowego) może przejść do innej drużyny tej samej dyscypliny — tylko w otwartym oknie uprawnień (H33: FE art. 9.3, PZPN II/25 art. 10 ust. 5–7; plaża — 7 dni przed zjazdem). Łączący grę z piłką 11-osobową: w sezonie najwyżej jeden klub drugiej dyscypliny (uchwała PZPN VII/104 art. 4 — bez zmian).\n- AI przechodzi do wyższej ligi albo za zwrot ≥ 125% obecnego (MODEL).\n- Agent zawodnika (wspólny `profilAgenta` 11 × 11) negocjuje zwrot wg charakteru (`chciwosc`), wynagrodzenie wg stawki profilu w limitach regulaminu agentów PZPN (`rozliczenieAgenta`: 5% / 3%, małoletni bez umowy zawodowej — 0 zł); podstawa — zwroty za mecze sezonu (MODEL: zwrot kosztów jako wynagrodzenie klienta).

### Zarząd sekcji (2.1.20, poziom podstawowy)\n- `zarzad.celZarzaduFP(L, druzyna)`: cel sezonu wg rangi drużyny w lidze (punkty siły) tą samą zasadą co zarząd klubu 11 × 11 (`swiat.celSezonu`): czołówka (3 najsilniejsze) — awans / baraż albo, w ligach z play-off i turniejem MP, czołowa czwórka (MODEL); górna połowa; utrzymanie (próg = miejsce przed strefą spadku); liga bez spadku — wspólne `celMiejsca(progMiejscaNajnizszej(n))`.\n- Strefy z regulaminów (piramida.strefa: Regulamin Futsal Ekstraklasy art. 4.2.1 i 7.1; uchwały PZPN II/25 i II/29).\n- Stan: na kursie / zagrożony w trakcie, spełniony / niespełniony po ostatniej kolejce. Bez losowań i bez zapisu w stanie.

### Komplety — dane i ekonomia (2.1.20)\n- `komplety.kompletyDruzynyFP(s, L, druzyna)`: 2 komplety z pola (podstawowy i rezerwowy) i 2 bramkarskie na mecz; przy podobnych barwach w futsalu zmienia GOSPODARZ, na plaży — goście; w Futsal Ekstraklasie kolory w Extranecie najpóźniej 10 dni przed meczem.\n- Źródła: Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 32.5, 32.1 a–c, 10.8; Przepis 4 pkt 3 (FIFA Futsal Laws 2025/26, Beach Soccer Laws 2024/25).\n- Umowa sprzętowa wspólnym kodem sponsorów 11 × 11: producent z `umowyKlubu`, liczba kompletów w sezonie `KOMPLETY_SPRZETU`, wartość sprzętu `UDZIAL_SPRZETU_DOMYSLNY` × górna widełka sponsora głównego (szczebel finansowy FP).\n- MODEL: I/II liga i III liga ZPN jak Futsal Ekstraklasa; plaża — zmiana stroju przez gości jak w 11 × 11; dwa komplety bramkarskie (z art. 32.1 c). Wygląd strojów — poza tym modułem.

### Kalendarz: kolizje i okna FIFA (2.1.20)\n- Mecz ligowy 11 × 11 tego samego dnia ma pierwszeństwo przed meczem hali i plaży u każdego zawodnika łączącego dyscypliny (uchwała PZPN VII/104): klub gracza — z planu tygodnia, kluby AI — `kalendarz.meczLigowyKlubuWDniu` (tydzień kolejki z kalendarza szczebla, dzień z tej samej reguły co plan tygodnia). Wcześniej kolizję liczono tylko u zawodników klubu gracza.\n- Okna reprezentacji A futsalu z FIFA Futsal International Match Calendar 2025–2028 (wersja ostateczna 28.08.2025): Type I (zwolnienie pon. → śr. następnego tygodnia, do 4 meczów), Type II (niedz. → śr., do 2). Powołanie zapisuje okno (od–do); mecz klubowy hali w tym czasie zawodnik opuszcza. MODEL: po 2028 — okna jak w 2027; U-19 futsalu i plaża — terminy modelowe.

### Kalibracja futsalu (2.1.20)\n| miara | norma FE 2025/26 (240 meczów, sprawozdania futsalekstraklasa.pl) | gra przed | gra po |\n|---|---|---|---|\n| gole na mecz | 6,96 (dom 3,82, gość 3,14) | 7,27 (3,94 / 3,33) | 6,91–7,24 |\n| wygrane gosp. / remisy / wygrane gości | 0,48 / 0,15 / 0,37 | 0,50 / **0,10** / 0,41 | 0,47–0,48 / 0,14–0,15 / 0,39 |\n| czerwone kartki na mecz | 0,183 | **0,125** | 0,17–0,19 |\n| żółte kartki na mecz | 1,63 | — (silnik ligi nie liczy żółtych) | — |\nPoprawione tylko miary poza normą (błąd próby 240 meczów): `CZERWONA_SZANSA.futsal` 0,06 → 0,09 na drużynę; `REMIS_FUTSAL` 0,24 — osobny los „remisFE”: część meczów wygranych jednym golem kończy się remisem (zwycięzcy ubywa gola). Losowania wyniku, kartek i fauli bez zmian. Plaża: brak opublikowanych statystyk Ekstraklasy plażowej 2026 — bez zmian (MODEL, luka).

### Rozkład różnicy bramek (2.1.24)
Dane: oficjalne terminarze fazy zasadniczej Futsal Ekstraklasy z wynikami (futsalekstraklasa.pl/terminarz/sezonRRRRRRRR, Futsal Ekstraklasa sp. z o.o.), sezony 2023/24, 2024/25 (bez 1 meczu bez wyniku), 2025/26 i 2026/27 do 24.12.2026 — 837 meczów, plik `scripts/futsalPlaza3d/daneWynikowFE.json`. Porównanie: `scripts/futsalPlaza3d/rozkladWynikow.ts` (40 sezonów gry).

| miara | dane FE (837) | gra przed — FE / I / II / III liga ZPN | gra po (K = 1,6) — FE / I / II / III |
|---|---|---|---|
| gole na mecz | 7,01 (sezony 6,70–7,25) | 7,23 / 7,24 / 7,26 / 7,16 | 7,14 / 7,16 / 7,17 / 7,08 |
| remisy | 12,5% (11,3–14,6%) | 14,2 / 13,6 / 14,6 / 14,7% | 14,5 / 13,9 / 14,9 / 15,1% |
| \|różnica\| = 1 | 20,3% | 14,5 / 13,7 / 14,8 / 14,4% | 14,6 / 14,2 / 15,1 / 14,8% |
| \|różnica\| ≥ 8 | 7,8% | 9,2 / 9,1 / 8,9 / 9,2% | 7,8 / 7,6 / 7,5 / 7,8% |
| \|różnica\| ≥ 10 | 3,2% (27 meczów) | 3,6 / 3,4 / 3,3 / 3,7% | 2,7 / 2,7 / 2,5 / 2,8% |
| \|różnica\| ≥ 12 | 0,7% (6) | 1,4 / 1,3 / 1,1 / 1,2% | 0,9 / 0,8 / 0,6 / 0,9% |
| \|różnica\| ≥ 15 | 0 | 0,2 / 0,3 / 0,2 / 0,2% | 0,1% |
| maks. | 15:1 (Piast Gliwice – RED DEVILS Chojnice 2024/25); ≥ 12: także 14:1, 13:0 ×2, 13:1, 12:0 | 20:0 | 19:0 |

- Zmiana: `ROZNICA_SIL_FP` / `tlumRoznicy` w liga.ts — wykładnik siły x = Δ/45 tłumiony x → K·tanh(x/K) (x = 0,4 → 0,39; x = 1,18 → 1,00). Te same losowania („mecz” i pozostałe strumienie, ta sama kolejność); rozegrane mecze w zapisach bez zmian.
- Wynik 0:15 to rzadki skrajny wynik przy dużej różnicy sił, nie błąd modelu: w danych 6 meczów z różnicą ≥ 12 (15:1, 14:1, 13:0 ×2, 13:1, 12:0), średnio 1–2 na sezon; w grze po zmianie ≥ 15 goli różnicy ok. 1 mecz na 1000.
- Zostaje (MODEL): za mało wyników jednym golem (gra ok. 15%, dane 20%) — gole obu drużyn losowane niezależnie, bez efektu końcówki (lotny bramkarz). REMIS_FUTSAL 0,145 (z 0,24): remisy 12,5% wg 837 meczów FE 2023–2026 (decyzja koordynatora, 2.1.24).
- Luki: I/II liga futsalu i III liga ZPN — brak dostępnych oficjalnych wyników (pzpn.pl i laczynaspilka.pl odpowiadają 403, Wikipedia — 429; nie obchodzono); w niższych ligach ten sam model. Plaża — brak opublikowanych wyników Ekstraklasy plażowej; tłumienie obejmuje też plażę (MODEL): Ekstraklasa plażowa po zmianie 9,04 gola, ≥ 10 — 4,4%.

### Finanse sekcji — 3 sezony (2.1.20)\n| liga | przychody śr. | saldo śr. (min / max) | deficyt |\n|---|---|---|---|\n| Futsal Ekstraklasa | 699 tys. zł | +15 tys. (+6 / +24 tys.) | 0% |\n| I liga futsalu | 159 tys. | +3 tys. | 0% |\n| II liga futsalu | 54 tys. | +1 tys. (−0,6 / +1,7 tys.) | 8% (do 625 zł) |\n| III liga ZPN | 27 tys. | 0 | 0% |\n| Ekstraklasa plażowa | 67 tys. | +22 tys. | 0% |\n| 1 Liga plażowa | 21 tys. | +1 tys. | 0% |\nPrzed: FE +441 tys. zł na drużynę (brak wynagrodzeń), III liga ZPN 100% na minusie, plaża +237 tys. (sponsorzy na szczeblu III ligi).\n- Zasada planu budżetu klubów 11 × 11 (generatorFinansow): ligi centralne futsalu — fundusz zawodników (wynagrodzenia + premie, premie ≤ 30%) = przychody − pozostałe koszty − `MARGINES` szczebla; amatorzy (III liga ZPN, plaża) — zwrot kosztów, premia `PREMIA_ZWYCIESTWA_AMATOROW.A` × 14, brak pokrywają gmina i składki członków; ochrona meczów — `ochronaAI`.\n- Kwoty z regulaminów: kara 500 zł, gdy co najmniej 5 zawodników drużyny ma kartkę w meczu (Regulamin FE art. 14.2), Superpuchar 10/5 tys. zł, wpisowe plaży, kary za niestawienie.\n- MODEL: szczebel finansowy plaży = liga + 5 (wcześniej + 3), bilety i frekwencja (frekwencja.ts).

## Luki
- **Do decyzji gracza (2.1.20):** futsal juniorek (młodzieżowe rozgrywki dziewcząt PZPN) — brak w modelu. Rozgrywki kobiet są (Ekstraliga i I liga futsalu kobiet, Puchar Polski kobiet; plaża: Ekstraklasa, Puchar i MP kobiet — w tle, bez postaci, bo postacie gry to mężczyźni). Juniorek nie dodano bez decyzji: wymagają osobnych drużyn i regulaminu kategorii dziewcząt; młodzieżowe rozgrywki chłopców (MMP U-13–U-19, CLJ U-19, MMP plaży U-21) są.
- Regulamin plażowy 2026 nie reguluje łączenia z piłką 11-osobową — przyjęto analogię z uchwałą o łączeniu (model).
- Regulamin plażowy 2027 nieznany — sezon 2027 jak 2026; terminy zjazdów modelowe.
- Nazwy i liczebność I/II ligi futsalu 2026/27, ligi ZPN — model; terminy kolejek niższych lig — model (Ekstraklasa 2026/27 — z terminarza, wyżej).
- Terminy zgrupowań kadr futsalu i plaży, rywale — model; drużyny fikcyjne.
- Kary za żółte kartki w futsalu — uproszczone (co 3. żółta), bez orzeczeń Wydziału Dyscypliny (do 2.2.0).
- Puchar Polski: regulaminy pucharów wojewódzkich ZPN i formuła pucharu plażowego — model (wyżej); śledzona tylko drużyna osoby, statystyki indywidualne w pucharze — nie.

### Taktyka hali i plaży (sesja 6, 2.1.20) — MODEL GRY
- Opcje: futsal 3-1 / 4-0 / 2-2 / 1-2-1 (FIFA Futsal Coaching Manual, rozdz. 11.3.1), lotny bramkarz (Futsal LotG 2025/26, P3), nastawienie, pressing; plaża 1-2-1 / 2-1-1 / 1-1-2 i nastawienie (Beach Soccer LotG 2024/25, P3). Kod: `taktykaFP.ts`, ekran `ui/taktyka/TaktykaHaliPlazy.tsx` (wspólny `Wybor` z 11-osobową).
- MODEL GRY: asystent dobiera nastawienie i pressing z różnicy sił z rywalem (≤ −6 obronne / niski, ≥ +6 ofensywne / wysoki). Skutek w punktach siły (`efektTaktykiFP`, hak `bonusA/bonusB` w `symulujMecz`, `dzien.ts`): AUTO = 0 dla wszystkich drużyn (wyniki lig bez zmian); ręcznie — nastawienie trafione +1, krok obok −1; pressing +0,5 / −0,5 za krok; system spoza podstawowego −0,5 (2-2 −1); lotny bramkarz „często” −0,5 (FIFA TSG 2024: 4,2% akcji 5 na 4 z golem, 6,5% z golem straconym). Suma w granicach −3…+1,5.

## Domknięcia po audycie hali i plaży (2.1.26)
Opis zmian tej wersji (bez pełnej tabeli audytu). Nic nie budowano od nowa — podłączone gotowe moduły; nowe losowania — brak.
- **H29 — sankcja punktowa licencji w tabeli.** Decyzja licencyjna (`licencja.ts`, PZPN V/85 — sankcja 1–5 pkt) zapisuje się w lidze (`LigaFP.ujemne`, pole opcjonalne) i `tabelaFP` odejmuje punkty przed ustaleniem kolejności (wiersz `ujemne`, w zakładce „w tym −n — licencja”). Ten sam los „licencjaFP” co widok licencji. Stare zapisy: liczone przy pierwszym użyciu ligi; ligi już rozliczone — bez zmian. Kara w złotych — jak dotąd w kosztach budżetu.
- **H32 — budżet sekcji w kasie klubu.** Drużyna „<klub> Futsal” (sekcja futsalu klubu 11-osobowego — `zgoda.sekcjaFutsalu`) po rozliczeniu ligi przekazuje saldo sezonu (`budzetDruzyny`: przychody − koszty, z karami) do kasy klubu wspólną księgą 11 × 11 (`ksiegaFinansow.wplac`, kategoria „inne”), raz na ligę i klub (`LigaFP.budzetKlubu`). MODEL: rozliczenie raz po sezonie. Samodzielne kluby hali i plaży — bez zmian. Do 2.2.0: wydatki sekcji w trakcie sezonu, zakazy przy deficycie i premie z budżetu (jak budżet zarządu 11 × 11 — `budzetZarzadu.ts`).
- **H25 — time-out i 4 sekundy w minucie sceny.** `minutaFP` podaje `timeouty` (wpisy relacji — FIFA Futsal Laws 2025/26, Przepis 7.3) i `czterySekundy` (liczba z wyniku silnika — nowe pole `MeczFP.c4`, zapis wartości już losowanej w `symulujMecz`; czas w minucie — hasz, MODEL). Tylko do pokazania: sekwencja, gole, minuty goli i wynik bez zmian.
- **H26 — plaża: rzut wolny wykonuje sfaulowany.** Beach Soccer Laws of the Game 2024/25 (FIFA, w mocy od 4.11.2024), Przepis 13.2 („If the offence was a foul, the player who was fouled must take the kick, unless this player has been seriously injured…”), Przepis 14.1 — to samo przy rzucie karnym. Gra: `przepisyMeczu.wykonawcaRzutu`, `minutaFP.wolnyWykonuje` (plaża), wpis w relacji. Od kiedy reguła obowiązuje — wcześniejszych wydań nie sprawdzono.
- **H4 — półfinały MP w piłce plażowej.** Po grupach półfinały A1–B2 i B1–A2 (drugi dzień), finał i mecz o 3. miejsce (trzeci dzień). Źródło formatu: kpzpn.pl (Zgoda Chodecz — 3 mecze grupowe, półfinał, mecz o 3. miejsce); pary krzyżowe — MODEL (regulaminu MP z parami nie znaleziono). Półfinały — osobny strumień losu („|pf”), finał i mecz o 3. miejsce z dotychczasowymi numerami losowań; turnieje utworzone w starych zapisach — bez zmian.
- **H49 — strój z kreatora dla 3D.** `stroje.strojSceny3dFP(s, zid, dysc)`: futsal — kolor obuwia (`buty`) i podeszwa bez kołków (`korki: null`), plaża — `boso`, opaski w kolorze z kreatora. Scena meczu i widok 360° (obszar sesji 4/5) muszą go jeszcze odczytać dla zawodnika z protokołu.
- Bez zmian (luki): I i II liga futsalu, ligi ZPN i część drużyn plażowych — fikcyjne, terminarze poza Futsal Ekstraklasą — model (brak oficjalnych źródeł: pzpn.pl / laczynaspilka.pl 403); kary za kartki w futsalu — uproszczone, bez orzeczeń Wydziału Dyscypliny (do 2.2.0 — wymaga tekstu przepisów o karach w futsalu); gala nagród — nagrody indywidualne są, samej gali (wydarzenia jak Gala Ekstraklasy w `engine/nagrody.ts`) nie ma — do 2.2.0, kategorie wymagają źródła.

## Plaża w 3D wg nagrań transmisji mistrzostw świata (2.1.27)
- Gol z przewrotki / nożyc i z woleja: technika z tekstu relacji (`relacja.planRelacjiFP` — `gole[].technika`, bez nowego losowania; P142, Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 12) → minuta silnika (`minutaFP.technika`: strzelec → technika) → scena (`mostFP.meczHali.technikaStrzalu` → `userData.typStrzalu`) → gotowe klipy studia ruchu `strzalPrzewrotka` (lądowanie na plecach, `wstawaniePlecy`) i `strzalWolej` (ruchStudio). Piłka przy przewrotce leci z ziemi jak dotąd (luka: bez podbicia w sekwencji).
- Rozprysk piasku (`ui/futsalPlaza/rozpryskPiasku`): strzał, upadek po faulu, parada — zdarzenia szyny 3D, rozrzut z hasza (bez losowania), krok w czasie sceny. MODEL: liczba ziaren, prędkości 1,5–4,5 m/s, wielkość ziarna w obrazie.
- Bramkarz po paradzie zostaje na piasku 1,4 s (`scenaMeczuFP.LEZENIE_PO_PARADZIE_PLAZA`, MODEL).
- Słońce: data meczu z terminarza ligi plażowej (`L.terminy`), godzina 13:00 (`GODZINA_MECZU_PLAZA`, MODEL — silnik nie podaje godzin), położenie słońca z planu pory (tv/slonce) zamiast stałego położenia 11 × 11 — krótkie, ostre cienie.
- Ślady i nierówności piasku na całym boisku (terenPiasku, 2.1.19), powtórka gola, reakcja trybun i belka strzelca (OprawaZdarzenFP) — były, bez zmian.

### Punkty za mecz na plaży (G118, 2.1.27)
- 3 — zwycięstwo w czasie gry, 2 — po dogrywce, 1 — po rzutach karnych, 0 — porażka. Rozgrywki krajowe: regulamin rozgrywek piłki plażowej
  PZPN 2026, art. 8 ust. 1 (MP: art. 2 ust. 3 pkt 2 i art. 8). Turnieje międzynarodowe i klubowe (BSWW): zasady na beachsoccer.com
  („Laws of the game”, sprawdzone 25.12.2026) — ta sama punktacja. Jedna reguła w `liga.punktyFP`, `finaly.tabelaGrupyMP`,
  `puchar.tabelaGrupyPP` i `turniej.tabelaT`; test w sekcji 100 (wszystkie kariery tym samym modułem).

### Prawdziwe kadry — dane (G61, 2.1.27)
- `src/data/kadryFutsalFE.ts`: kadry i trenerzy 16 drużyn Futsal Ekstraklasy (270 zawodników) z oficjalnego serwisu ligi futsalekstraklasa.pl (odczyt 25.12.2026). Etykieta strony „Aktualny sezon 2027/2028” jest błędna — kadry to sezon **2026/27**: strony klubów (piastgliwice.com „Sezon 26/27”, legiafutsal.com „Sezon 2026/27”, jagielloniafutsal.pl „Kadra sezon 2026/2027”, bts.rekord.com.pl — komunikaty z XII 2026 o sezonie 2026/27) i protokoły meczów ligi z 29.08–03.10.2026 mają tych samych zawodników z tymi samymi numerami i tych samych trenerów.
- `src/data/kadryPolskiFP.ts`: reprezentacja Polski w piłce plażowej — trener Andrzej Szłapa (BSWW beachsoccer.com, zgodnie Wikipedia pl), skład meczu z 24.05.2026 (EBSL, BSWW — nazwiska bez imion i klubów). Futsal: trener i powołania tylko w Wikipedii (pl, en) — luka.
- Oba pliki nie są jeszcze podłączone do świata gry (luki i plan podłączenia — `docs/LUKI_HALA_PLAZA.md`).

### Kluby hali i plaży przez wszystkie sezony (2.2.0, FP1 i FP2)
- `piramidaKlubow.ts`: kluby zostają w grze na zawsze; po sezonie awansują i spadają według tabel gry (liga nierozegrana w grze — wynik z siły klubów i losu świata). Wcześniej od 2027/28 zastępowały je drużyny modelowe.
- I liga 2026/27 (2 × 12) i II liga (8, 8, 7 i 6 drużyn), odczyt 30.12.2026: regionalnyfutbol.pl (I i II liga), zgodność z futsal-polska.pl (I liga) i pomorskifutbol.pl (I liga PN, II liga gr. 2). I liga PD, II liga gr. 4 i III liga świętokrzyska A także zgodne z kieleckapilka.pl. II liga gr. 1 i 3 oraz pozostałe III ligi: jedno źródło (regionalnyfutbol.pl) — do potwierdzenia drugim.
- III liga: 11 lig wojewódzkich; dolnośląskie i lubuskie grają razem; świętokrzyskie — dwie grupy, w grze jedna liga (MODEL). Lubelskie, opolskie, podlaskie, warmińsko-mazurskie: brak ligi w źródle — MODEL. Miejscowość „woj. …” = źródło nie podaje miejscowości.
- Ekstraklasa plażowa 2026 (10 drużyn): pomorski-zpn.pl (22.07.2026) i bscpoddebice.pl.
- MODEL: od 2027/28 II liga ma 4 × 8 drużyn, III liga 6–12; rezerwy nie awansują do I ligi; siła klubów; kluby niewymienione w źródłach.
