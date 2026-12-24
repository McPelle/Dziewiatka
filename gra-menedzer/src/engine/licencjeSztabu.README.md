# Licencje i kwalifikacje sztabu — wymogi wg szczebla i konsekwencje braku

Opis stanu silnika (2.1.20, zadanie d). Kod: `sztab.ts` (`wymogiLicencyjne`, `kwalifikacjaSztabu`, `brakiLicencyjne`,
`karaLicencyjnaSztabu`, `obsadzSztabKlubu`, `sztabNowySezon`), `licencje.ts` (`wymaganaLicencja`, `tydzienLicencji` —
pierwszy trener), `uprawnieniaTrenera.ts` (P.08/P.09/P.21), `generatorSztabu/obsada.ts` (`wymogiPersonelu`,
`karaPersonelu`, `zasadyZastepstwa` — role spoza etatów), `realia.ts:325` (wywołanie kontroli). Tester:
`scripts/audyt-szkolenia/licencjeSztabu.ts`.

Oznaczenia źródła:
* **PZPN (sprawdzone)** — przepis przeczytany i opisany w repo (`uprawnieniaTrenera.README.md`, dostęp 22.12.2026);
* **PZPN (komentarz)** — przepis przytoczony w komentarzu kodu, ale audyt `docs/AUDYT_SZKOLENIA_2120.md` (sekcja 3 i „Luki”)
  zapisuje, że ten podręcznik nie został odczytany (pzpn.pl zwraca 403 automatom) — do sprawdzenia ręcznie;
* **ZPN** — regulamin wojewódzkiego ZPN 2026/27 przytoczony w `licencje.ts` (`LIC_ZPN`);
* **MODEL** — decyzja gry bez przepisu; **luka** — brak źródła, wartość niepewna.

Skala gwiazdek etatu (`kwalifikacjaSztabu`): asystent ★1 Grassroots C, ★2 UEFA C, ★3 UEFA B, ★4 UEFA A, ★5 UEFA Pro;
trener bramkarzy ★3 UEFA GK B, ★4 UEFA GK A; fizjoterapeuta ★1 masażysta sportowy, ★2 technik fizjoterapii,
★3 mgr fizjoterapii (PWZFz). Uwaga: gwiazdki to jednocześnie jakość pracy (efekty w meczu) i licencja — MODEL.

## 1. Wymogi: szczebel × rola

| szczebel | pierwszy trener (`wymaganaLicencja`) | I asystent | trener bramkarzy | fizjoterapeuta | przygotowanie fiz. | analityk / skaut |
|---|---|---|---|---|---|---|
| 1 Ekstraklasa | UEFA Pro — PZPN (komentarz: Podręcznik Ekstraklasy 2026/27, P.08) | ★4 UEFA A — PZPN (komentarz, P.09) | ★4 UEFA GK A — PZPN (komentarz, P.12) | ★3 PWZFz — PZPN (komentarz, P.07) | brak wymogu — PZPN (komentarz: „nie jest kryterium”) | brak wymogu |
| 2 I liga | UEFA Pro — **PZPN (sprawdzone)**, Podręcznik I ligi 2025/26, P.08 | ★4 UEFA A — **PZPN (sprawdzone)**, P.09 | brak wymogu — PZPN (komentarz: GK A „tylko Ekstraklasa”) | ★2 wykształcenie kierunkowe — PZPN (komentarz, P.07) | brak | brak |
| 3 II liga | UEFA A — luka (podręcznik II ligi 2025/26 nieodczytany) | ★4 UEFA A — PZPN (komentarz: Podręcznik 2 Ligi **2023/24**, P.06/P.08) | brak | ★2 — PZPN (komentarz) | brak | brak |
| 4 III liga | UEFA A — luka (nie znaleziono podręcznika III ligi) | brak wymogu — luka | brak | ★1 „opieka medyczna (masażysta/fizjoterapeuta)” — MODEL/luka | brak | brak |
| 5 IV liga | UEFA B (K-PZPN, LZPN: UEFA A — ZPN) | brak — luka | brak | brak (personel: zabezpieczenie medyczne meczu, kat. B — MODEL) | brak | brak |
| 6 V liga / okręgówka | UEFA B — ZPN (K-PZPN, WMZPN, WZPN, LZPN) | brak — luka | brak | brak (jw.) | brak | brak |
| 7–9 klasa A, B, C | UEFA C (Grassroots C / animator — ZPN) | brak | brak | brak (jw.) | brak | brak |

Uwagi:
* Numer szczebla różni się między województwami — licencja trenera jest liczona z typu ligi (nazwa), etaty sztabu
  wyłącznie z numeru szczebla (`wymogiLicencyjne(poziom)`).
* Wymogi są monotoniczne (wyższa liga ≥ niższej) dla etatów i trenera — kontrola W1.
* Personel spoza etatów (`wymogiPersonelu`): lekarz z Licencją Lekarską PZPN (1–3), koordynator akademii
  (UEFA Elite Youth A w Ekstraklasie, UEFA A / Elite Youth A w I i II lidze), trener bramkarzy młodzieży UEFA GK B (tylko
  Ekstraklasa, kat. B), dyrektor sportowy, bezpieczeństwo, rzecznik, SLO, spiker… — źródło: komentarze w `obsada.ts`
  (Podręcznik Ekstraklasy 2026/27, uchwała VI/133; I liga i 2 Liga 2023/24); III liga i niżej — MODEL.
* Sprzeczność do wyjaśnienia: `obsada.ts` i `sztab.ts` cytują konkretne kryteria podręcznika Ekstraklasy 2026/27, a audyt
  2.1.20 zapisuje ten podręcznik jako nieodczytany. Dla II ligi kod cytuje wydanie 2023/24, audyt — brak wydania 2025/26.

## 2. Konsekwencje braku

| co brakuje | kto | kiedy sprawdzane | konsekwencja | termin na uzupełnienie | wiadomość | źródło |
|---|---|---|---|---|---|---|
| etat sztabu poniżej `minPoziom` albo wakat (asystent, tr. bramkarzy, fizjo) — brak sprzed kontroli | klub gracza | raz w sezonie, 3. kolejka (`realia.ts:325` → `karaLicencyjnaSztabu`) | kara za każdy brak: Ekstraklasa 40 000 zł, I liga 15 000, II liga 6 000, III liga 2 000; jeśli brak trwa — kolejna co 4 tygodnie | okres przygotowawczy + kolejki do kontroli | „📑 Komisja ds. Licencji: braki w kryteriach personalnych (…) — kara … zł” | kwoty MODEL |
| jw. — wakat albo spadek poniżej minimum **po** kontroli (zwolnienie, odejście, rezygnacja, podkupienie) | klub gracza | codziennie (`dzienWakatowSztabu`, hak w `dzien.ts`) | po 60 dniach kara jak wyżej, potem co 4 tygodnie do uzupełnienia; zatrudnienie kasuje licznik | **60 dni** (2.1.21, W6) | „⏳ Wymóg licencyjny: … 60 dni na uzupełnienie (pełniący obowiązki: …)”, „📑 Komisja ds. Licencji: … brak od N dni (termin 60 dni minął) — kara … zł” | **UEFA CL&FS 2025, art. 58.01 (sprawdzone)**; PZPN — luka; kwoty i rytm 4 tyg. MODEL |
| jw. — punkty ujemne, nadzór, odmowa licencji | klub gracza | procedura `przepisyPzpn/licencjaCykl` (31.03 / 25.04) | brak: braki personelu trafiają tylko do „zaleceń”/„do poprawy”, wynik licencji zależy od infrastruktury i finansów | — | wiadomość komisji wymienia braki | MODEL |
| funkcja z `wymogiPersonelu` (lekarz, koordynator, SLO…) | klub gracza (gdy personel aktywny) | (a) P.21: wakat > 10 dni (szczeble 1–3); (b) kontrola raz w sezonie po 3. kolejce | (a) `karaPersonelu` co 4 tygodnie, kat. A — nadzór licencyjny do uzupełnienia; (b) kara kat. A = baza, kat. B = 40% bazy, kat. C = 0 | 10 dni (1–3), niżej brak terminu | „Wakat: … 10 dni …”, „Komisja ds. Licencji Klubowych: od N dni brak …” | 10 dni — PZPN (komentarz: Ekstraklasa P.25, I liga P.20, II liga P.15); kwoty MODEL |
| pierwszy trener bez licencji — I liga | klub gracza | co kolejkę (`tydzienLicencji`) | po 10 dniach kara za mecz (12 000 zł w I lidze), także w trakcie kursu; asystent z licencją w protokole (figurant) — bez kary do 30 dni, potem kara co 4 tygodnie | 10 dni (P.21), figurant 30 dni (P.21 ust. 2) | „⏳ … ma 10 dni …”, „⚖️ … kara … za mecz” | **PZPN (sprawdzone)**; kwoty MODEL |
| pierwszy trener bez licencji — pozostałe szczeble | klub gracza | co kolejkę | kara co 4. kolejkę (20 000 … 200 zł wg szczebla), chyba że brak prawa zapisu na kurs albo kasy (prowadzenie warunkowe) lub figurant | brak | „📋 … prowadzisz warunkowo”, „⚖️ Komisja Licencyjna …” | MODEL |
| licencja trenera wygasła (3 lata) | klub gracza | 1. kolejka (ostrzeżenie), co 4. kolejkę kara | kara jak wyżej | do 20 grudnia (doszkalanie 15 pkt) | „🪪 …”, „⚖️ …” | Konwencja Trenerska PZPN V/64 art. 31 (komentarz) |
| dowolny brak | **kluby AI** (także klub zawodnika w karierze zawodnika) | start klubu i przełom (`dopelnijWymogiAI`); podkupienie — następca z minimum; kariera zawodnika — codziennie | **brak kar**; klub obsadza w terminie sam | — | — | MODEL |
| dowolny brak, gracz nie prowadzi kadr (`kadrySam = false`) | dyrektor sportowy | przełom sezonu (`sztabNowySezon`) i w trakcie sezonu (`dzienWakatowSztabu`) | obsadza wakat / wymienia specjalistę poniżej wymogu (z odprawą), następca z minimum (`dyrektorObsadzaEtaty`; W7 od 2.1.20) | w trakcie sezonu po 21 dniach (brak sprzed kontroli: po 7) — przed terminem 60 dni | „🗂 Dyrektor sportowy obsadził wakaty …” | MODEL |

UI: ekran Sztab (`src/ui/Sztab.tsx:86–101`) — karta „📑 Kryteria personalne licencji (PZPN)” z ✅/❌ dla każdej roli,
wiersz roli „Wymóg licencyjny: … (min. ★)”, ostrzeżenie przy zwolnieniu (`:138`). Karta mówi „braki na starcie sezonu
= kara”, a kontrola jest w 3. kolejce. Personel: `src/ui/sztab/PersonelKlubu.tsx:243` (lista `wymogiPersonelu`).
Ekran Przepisy PZPN — `brakiLicencyjne` z `licencjaCykl` (personel jako lista).

## 3. Wyniki testera (24.12.2026, ziarno 2026, ścieżka krakow-i — 6/9 ✓)

| kontrola | wynik | szczegóły |
|---|---|---|
| W1 monotoniczność | ✓ | etaty: E (asystent 4, GK 4, fizjo 3) ≥ I (4, –, 2) = II (4, –, 2) ≥ III (fizjo 1) ≥ IV–C (brak); trener Pro/Pro/A/A/B/B/B/C/C; wymagane role są etatami szczebla |
| W2 opis = kwalifikacja | ✓ | ★4 asystenta = UEFA A, ★4 tr. bramkarzy = UEFA GK A, ★3 fizjo = PWZFz |
| W3 UI i wiadomości | ✓ | karta szczebla, wiersz roli, ostrzeżenie przy zwolnieniu, wiadomość Komisji z opisem; uwaga: „braki na starcie sezonu” vs kontrola w 3. kolejce |
| W4 brak → kara | ✓ | usunięty / obniżony etat → kara w 3. kolejce (52–59 dni od startu gry): E 40 000 zł, I 15 000 (×2 przypadki), II 6 000, III 2 000 |
| W5 spełniony → brak kary | ✓ | szczeble 1–5: 0 braków, 0 kar |
| W6 termin 10 dni (P.21) | ✗ | wakat I asystenta od 4. kolejki: w 17 dni brak konsekwencji; kara dopiero po 361 dniach (3. kolejka kolejnego sezonu, klub awansował — 80 000 zł za asystenta i tr. bramkarzy) |
| W7 dyrektor sportowy | ✗ | asystent ★2 z ważną umową zostaje po przełomie, dyrektor nic nie robi, gracz płaci 15 000 zł |
| W8 kluby AI na starcie | ✓ | 72 kluby szczebli 1–4 — bez braków |
| W9 kluby AI później | ✗ | rotacja po wygasłej umowie w Ekstraklasie: 79 z 119 następców poniżej UEFA A; po przełomie 7 braków w 76 klubach (beniaminkowie II i III ligi); klubów AI nie dotyczy żadna kara |

Propozycje poprawek (niezastosowane): raport zadania (d).

## Aktualizacja po poprawkach (sesja 5, 2.1.20) — tester 8/9 ✓

- **W7 ✓.** Dyrektor sportowy (`sztab.ts: sztabNowySezon`) wymienia także specjalistę z kwalifikacjami poniżej wymogu, np. po
  awansie. Umowę rozwiązuje z odprawą, a następca ma co najmniej wymagane minimum (także następca po wygasłej umowie).
- **W9 ✓.** `dopelnijWymogiAI` działa na starcie klubu i na każdym przełomie sezonu dla klubów AI (rotacja, beniaminkowie).
  Kontrola testera pomija kluby poza symulowaną piramidą (`pozaPiramida`, `pozaLiga`, `wycofany`), bo z założenia nie mają
  kadr ani sztabu (SIL-001). Wcześniejsze 3 „braki” w III lidze to były właśnie takie kluby.
- UI (`Sztab.tsx`): ostrzeżenie mówi „kontrola w 3. kolejce”, zgodnie z silnikiem.
- **W6 ✗ — do decyzji koordynatora/gracza** (stan 2.1.20; rozwiązane w 2.1.21 — sekcja niżej). Etat zwolniony w trakcie sezonu nie ma terminu P.21 (10 dni): kara przychodzi
  dopiero przy kontroli w 3. kolejce następnego sezonu. Propozycja jest opisana wyżej (kara co 4 tygodnie po 10 dniach na
  szczeblach 1–3); nie wdrożono.


## 2.1.21 [sztab] — W6: termin 60 dni na etat zwolniony w trakcie sezonu (tester 9/9 ✓)

**Źródło terminu (sprawdzone 24.12.2026):** *UEFA Club Licensing and Financial Sustainability Regulations, Edition 2025*
(PDF opublikowany przez federację Mołdawii, fmf.md/cdn/docs/Regulations_CLFS_2025_EN.pdf, s. 33), **Article 58 „Duty of
replacement during the season”**:
> 58.01 If a function defined in Article 36 to Article 52 becomes vacant during the licence season, the licensee must ensure
> that, within a period of a maximum of 60 days, the function is taken over by someone who holds the required qualification.
> 58.02 In the event that a function becomes vacant due to illness or accident, the licensor may grant an extension to the
> 60-day period only if reasonably satisfied that the person concerned is still medically unfit to resume their duties.
> 58.03 The licensee must promptly notify the licensor of any such replacement.

Art. 36–52 obejmuje m.in. fizjoterapeutę (art. 40), asystenta pierwszego trenera (art. 48) i trenera bramkarzy (art. 49), czyli
wszystkie etaty z `wymogiLicencyjne`. Art. 18.02: niespełnienie art. 54–58 nie prowadzi do odmowy licencji, tylko do sankcji
z katalogu licencjodawcy — stąd kara pieniężna, a nie utrata licencji. Ta sama reguła (60 dni, przedłużenie przy chorobie)
jest w wydaniu 2026 regulacji klubowych UEFA dla rozgrywek kobiet (documents.uefa.com, art. 49). W wydaniu męskim 2026
(w mocy od 1.06.2026) ten artykuł ma numer 58 — jego treści nie odczytano, to **luka** (zakładamy brak zmian).
**Luka PZPN:** podręcznika licencyjnego PZPN 2026/27 nie odczytano — pzpn.pl zwraca 403 automatom (24.12.2026, bez obchodzenia).
Na szczeblach krajowych (I–III liga) 60 dni to przeniesienie reguły UEFA — **MODEL**. Do sprawdzenia ręcznie: odpowiednik art. 58
w podręczniku PZPN.

**Silnik** (`sztab.ts`):
- `dzienWakatowSztabu` (codziennie, `dzien.ts` po `dzienSztabu`) — klub gracza na szczeblu z niepustym `wymogiLicencyjne`:
  - brak (wakat albo kwalifikacje poniżej minimum) powstały po kontroli w 3. kolejce — wiadomość „⏳ Wymóg licencyjny: … — wakat.
    60 dni na uzupełnienie (pełniący obowiązki: …)”. Pełniący obowiązki: dla asystenta trener bramkarzy albo trener przygotowania,
    a w ostateczności pierwszy trener; dla trenera bramkarzy — I asystent; dla fizjoterapeuty — trener przygotowania albo lekarz
    z masażystą (MODEL);
  - po 60 dniach kara `stawkaKaryLicencyjnej` (te same kwoty co w kontroli corocznej), potem co 28 dni do uzupełnienia;
  - uzupełnienie (zatrudnienie z wymaganym minimum) kasuje licznik;
  - dyrektor sportowy (`kadrySam === false`) obsadza wakat po 21 dniach, przed terminem (`dyrektorObsadzaEtaty` — ta sama
    funkcja co na przełomie). Braki sprzed kontroli obsadza po 7 dniach (MODEL).
- Braki z okresu letniego i z kolejek przed kontrolą (`zastany`) rozlicza jak dotąd kontrola coroczna w 3. kolejce
  (`karaLicencyjnaSztabu`). Jeśli brak trwa, licznik jest już po terminie i kara wraca co 4 tygodnie. Kontrola pomija
  braki z biegnącym terminem 60 dni. Okres zimowy nie przerywa liczenia, bo sezon licencyjny trwa.
- Stan `StanGry.wakatySztabu` (`klub`, `role` z `od`/`kara`/`zastany` w `licznikDni`). Stare zapisy nie mają tego pola,
  więc licznik startuje od wczytania i nie ma fałszywych kar za czas sprzed wczytania. Zmiana klubu zeruje licznik.
- **Kluby AI:** w trakcie sezonu etatów nie tracą, bo wszystkie usunięcia w trakcie sezonu (`zwolnijSztab`, `realia5` #172,
  `generatorSztabu/zycie.ts`, `zarzadzanie.ts`) dotyczą klubu gracza. Jedyna luka była na przełomie: podkupienie
  (`rozwojSztabu.ts`, po `dopelnijWymogiAI`) dawało następcę bez minimum, np. II liga, asystent ★<4. Teraz następca ma co
  najmniej wymagane minimum.
- **Kariera zawodnika:** klub zawodnika działa jak klub AI. Braki uzupełnia od razu (`dopelnijWymogiAI`), bez licznika i bez
  kar (także bez kontroli corocznej).
- UI (`Sztab.tsx`): karta kryteriów i potwierdzenie zwolnienia mówią o 60 dniach i karze co 4 tygodnie.

**Tester W6** (I liga, wakat I asystenta od 4. kolejki):
- (a) kadry prowadzi gracz: wiadomość w 1. dniu, 0 kar przed terminem, pierwsza kara w 62. dniu (15 000 zł), powtórna po
  28 dniach. Po zatrudnieniu asystenta ★4 przez 70 dni nie ma kar, licznik skasowany.
- (b) z dyrektorem sportowym: wiadomość o terminie, w 22. dniu „Dyrektor sportowy obsadził wakaty sztabu”, asystent ★4,
  0 kar w 90 dni.
