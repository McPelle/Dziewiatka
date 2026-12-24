# Skauting młodzieży — zasięg, liczba i jakość talentów wg poziomu skautów (audyt 2.1.20)

KROK 0 — źródła: brak przepisu i brak badania o liczbowym efekcie „poziomu skauta”. **MODEL GRY** — wszystkie wartości
pochodzą z istniejącego silnika (bez nowych liczb). Tester: `scripts/audyt-szkolenia/skautingMlodziezy.ts`.

## Skąd się bierze poziom skauta

* **Poziom roboczy** `poziomSztabu(s, "skaut")` (`sztab.ts`) = poziom etatu `Klub.sztab.skaut` (1–5; skaut-cudzoziemiec
  nie traci za język) + premia pełnego personelu `s.personel.bonus.skaut`, razem maks. 5. Bez etatu: `min(1, premia)`.
* **Premia personelu** (`generatorSztabu/wplyw.ts: premieEtatow`):
  `b.skaut = min(2, ćwiartka(0,22 × (zespół(0,9 × jakość skautów) + 0,7 × Z(analityk rynku) + [dyrektor sportowy ≥ 3] × 1)))`,
  gdzie `zespół(q) = Σ q(i) × 0,55^i` (najlepszy w pełni, drugi 55%, trzeci 30%…), jakość = `poziomZAtr(atr)` (−1 przy
  zadowoleniu < 25, ×0,5 „tylko mecze”, ×0,8 wolontariusz, 0 na stażu). Premia jest w ćwiartkach — poziom bywa ułamkowy (3,25).
* **Sieć skautów** (`poprawkiGracza/siecSkautow.ts`): osobni skauci (limit wg szczebla 8/5/4/3/2/1/1/1/1), każdy z własnym
  poziomem `round((oko × 0,55 + nos × 0,45) / 4 + 0,8 [znany region] + 0,5–0,8 [specjalizacja])` (1–5) i premią nazwisk
  `floor(kontakty / 7)`; każdy prowadzi jedną misję.

## Efekty

| efekt | wzór | gdzie |
|---|---|---|
| dostęp do misji | poziom 0 (brak etatu i sieci) → odmowa; od poziomu 1 **wszystkie** 6 regionów (województwo, Polska, 2× Europa, Ameryka Płd., Afryka) | `skauting.ts: wyslijMisje` |
| równoległe misje | etat: 0 / 1 (lvl ≤ 2) / 2 (lvl ≤ 4) / 3 (lvl 5) + 1 na każdego skauta sieci | `limitMisjiGlownego`, `limitMisji` |
| czas misji | `round(max(3, śr(widełki regionu) × (1,18 − 0,06 × lvl)))` dni; widełki: woj. 5–9, Polska 12–20, Europa 16–26, dalej 24–38; ×0,85 specjalizacja „region”/„zagranica”; cel „kluby” +4/+7 | `planMisji` |
| obejrzane mecze | `mecze = max(1, round(dni bazowe / 3·4·5))` (2.1.22: z bazowego czasu misji, nie ze skróconych dni), obserwacje w raporcie `obs = min(4, max(1, round(mecze / 2)))` | `planMisji`, `zakonczMisjeFiltr` |
| liczba talentów | `2 + round(0,9 × lvl + bonus specjalizacji) + [województwo] 1` (+ kontakty skauta sieci) | `zakonczMisjeFiltr` |
| potencjał talentu | `min(94, max(pot. wylosowany, round(OVR + U(14, 26) + 2 × lvl)))`; Polacy dodatkowo `profilujTalent` (iskra ±3, profil ±2, perełka) | `talent`, `generujPasujacego`, `generatorTalentow/profil.ts` |
| jakość bazowa (OVR) | `nowyZawodnik(szczebel 4–6)` — niezależnie od szczebla klubu; wiek: woj. 15–18, inne 35% 10–14 / 65% 15–18, młodszy −2,2 OVR za rok do 17 | `talent` |
| narodowość (zasięg) | województwo i Polska → Polak (województwo: miasto z regionu), zagranica → kraj regionu | `talent` |
| dokładność raportu | połowa widełek OVR `w = mgła(max(0, round(9 − 1,3 × lvl − 1,5 × bonus − 2 × (obs − 1))))`, potencjału `wp = max(1, round(1,4w + 3 [≤ 17 l.] / 1 [≤ 20 l.]))`; środek przesunięty o U(−w/2, w/2); mgła × poziom trudności (0,7 / 1 / 1,2) | `sporzadzRaport`, `trudnosc/haki.ts: mglaRaportu` |
| szczegóły raportu | lvl ≥ 3: słabsza noga, cechy negatywne; lvl ≥ 4: 3 mocne/słabe strony zamiast 2 | `sporzadzRaport` |
| sparingi | 1–2 raporty o zawodnikach rywala z `lvl = max(1, skaut)`, premia jak specjalizacja (+1) | `planDnia.ts` |
| koszt misji | `max(500, baza × mnożnik szczebla × 1000)`, baza woj. 0,45 / Polska 1 / Europa 2,2 / dalej 4; mnożnik 40 / 14 / 4 / 1,2 (Ekstraklasa … niższe) | `kosztMisji` |
| akademia | nabór „z ulicy” i nabór dyrektora akademii **nie zależą od skauta** (poziom akademii, składka, UKS-y, certyfikat); talent ze skautingu trafia do akademii tylko przez `sciagnijTalent` | `juniorzy.ts: naborUlicy`, `akademia/index.ts: mnoznikNaboru` |
| „odkrycie życia” (2.1.22) | misja „talenty”: szansa `lvl/5 × dni bazowe / 300` (dni bazowe = środek widełek regionu), najlepszy z nowych +4–8 pot. (≤ 99, w widełkach filtra); maks. 1 na kraj talentu na sezon (`s.perelkiSkauta`); lvl = skaut sieci albo etat (0 = brak) | `zakonczMisjeFiltr`, `szansaOdkryciaZycia` |
| kluby AI | `poziomSztabu` czyta tylko klub gracza; misje generują bezklubowych — kadry AI bez zmian | `sztab.ts`, `skauting.ts` |

## MODEL GRY — podsumowanie

* **Zasięg nie rośnie z poziomem.** Każdy skaut (od poziomu 1) może jechać wszędzie; poziom skraca wyjazd (−6 pkt proc. na
  poziom) i zwiększa liczbę równoległych misji (1/1/2/2/3). „Obszary” personelu (`efektyPersonelu.regiony`, zadania skautów
  region/polska/zagranica/młodzież) są tylko opisem w UI.
* **Liczba:** +0,9 talentu na misję na poziom; razem z równoległymi misjami i krótszym czasem — kilkukrotnie więcej talentów
  na sezon na poziomie 5 niż na 1.
* **Jakość:** +2 pkt potencjału na poziom (średnio, po przycięciu do 94).
* **Dokładność:** −1,3 pkt połowy widełek na poziom; dłuższa obserwacja (więcej meczów) −2 pkt — przy czym lepszy skaut jedzie
  krócej, więc ogląda mniej meczów (efekt częściowo się znosi, zob. propozycje).

## Wyniki pomiaru (`npx tsx scripts/audyt-szkolenia/skautingMlodziezy.ts`, ziarno 2026, I liga, krakow-i)

Część statyczna — 40 misji „talenty” (filtr domyślny 15–19 l.) × 4 regiony (województwo, Polska, Europa Zach., Afryka) na poziom,
premie personelu wyłączone, skaut bez specjalizacji:

| poziom | talenty / misję | śr. potencjał | maks. | szer. przedziału pot. | błąd środka | szer. OVR | czas misji woj./PL/EZ/Afryka (dni) |
|---|---|---|---|---|---|---|---|
| 1 | 3,3 | 53,9 | 81 | 17,1 | 1,0 | 8,3 | 8 / 18 / 24 / 35 |
| 2 | 4,3 | 55,7 | 87 | 15,6 | 0,9 | 7,3 | 7 / 17 / 22 / 33 |
| 3 | 5,3 | 57,9 | 87 | 13,6 | 0,7 | 6,2 | 7 / 16 / 21 / 31 |
| 4 | 6,3 | 59,5 | 82 | 11,5 | 0,5 | 4,2 | 7 / 15 / 20 / 29 |
| 5 | 7,3 | 61,2 | 87 | 8,4 | 0,2 | 2,6 | 6 / 14 / 18 / 27 |

Równoległe misje: 1/1/2/2/3; poziom 3 + sieć 0…3 skautów: 2/3/4/5. Premia personelu (skauci jakości 3): 0/1/2/3/4/6 osób →
+0 / +0,75 / +1 / +1,25 / +1,5 / +1,5 poziomu; 6 skautów jakości 5 → +2 (sufit). 4200 talentów: 0 poza granicami (wiek 15–19,
potencjał ≤ 99, OVR ≤ potencjał), 0 o złej narodowości; ~5% ma ułamkowy potencjał (zob. propozycje). Kadry 164 klubów AI bez zmian.

Część sezonowa — 5 sezonów całego świata (`dalejDzien` do końca sezonu, `nowySezon`), gracz wysyła misje „talenty” po kolei
we wszystkie regiony, gdy tylko skaut jest wolny (koszt zwracany do kasy), przed przełomem podpisuje do 3 najlepszych talentów
≤ 19 l.; etat skauta trzymany na siłę (dyrektor sportowy sam obsadza wakat — licencja I ligi wymaga skauta), sieć skautów pusta:

| skaut | misje | talenty | śr. potencjał | maks. | z zagranicy | podpisani (śr. pot.) | nabór „z ulicy” (śr. pot.) | koszt misji |
|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | — | — | 0 | 0 | 85 (71,4) | 0 |
| 3 | 126 | 641 | 57,4 | 81 | 410 | 6 (76,4) | 66 (72,2) | 5,86 mln zł |
| 5 | 239 | 1692 | 61,5 | 86 | 1092 | 7 (77,9) | 60 (71,2) | 10,93 mln zł |

Poziom 5 daje 2,6× więcej talentów niż 3 (1,9× misji, bo 3 zamiast 2 naraz i krótsze wyjazdy; 7,1 zamiast 5,1 talentu na misję)
i +4,1 pkt średniego potencjału. Podpisanych jest mało (akademia zapełnia się naborem — limit juniorów), a najlepsi z listy
mają podobny potencjał (górna część rozkładu, sufit 94). Nabór „z ulicy” nie zależy od skauta (różnice to losowość).
Średni potencjał kadr AI (szczeble 1–4): 61,4 / 61,9 / 62,1 — światy wariantów rozchodzą się losowo; niezależność AI sprawdza
kontrola statyczna A1. Kontrola S3 (talenty z misji podpisane przez kluby AI) — **do dopomiaru**: w tym przebiegu tester liczył
też raporty ze sparingów (zawodnicy klubów AI: 25 / 23 / 17, najwięcej w wariancie bez misji); poprawione w testerze:
`flock …/ciezkie.lock timeout 5000 npx tsx scripts/audyt-szkolenia/skautingMlodziezy.ts --sezony 5 --poziomy 0,3,5`.

## Propozycje poprawek (audyt 2.1.20; zastosowane oznaczone ✅)

1. ✅ (zastosowane w 2.1.22 — zob. niżej) **„Odkrycie życia” nigdy nie zachodzi** — `skauting.ts:121–149`: `zakonczMisjeFiltr` (l. 122) przez `misje()` (l. 216)
   przenosi `s.skauting` do `s.misjeSkautow`, więc l. 123 zawsze kończy funkcję; cała stara ścieżka (perełka z województwa,
   +4–8 potencjału, 40%) jest martwa. Propozycja: w `zakonczMisjeFiltr` po l. 424:
   `if (f.cel === "talenty" && region === "Moje województwo" && znalezieni.length && szansa(0.4)) { const gem = [...znalezieni].sort((a, b) => b.potencjal - a.potencjal)[0]; gem.potencjal = Math.min(99, gem.potencjal + losInt(4, 8)); /* wiadomość jak l. 136 */ }`.
2. **Zasięg nie zależy od poziomu** — `wyslijMisje` (l. 233–253) dopuszcza każdy region od poziomu 1, choć kwalifikacje
   skauta (`sztab.ts:320`) mówią „obserwator lokalny … skaut międzynarodowy” (poziom 4). Propozycja (MODEL GRY):
   `if (!wykonawca && !["Moje województwo", "Polska"].includes(region) && lvl < 3) return "Wyjazdy zagraniczne — skaut z poziomem ≥ 3 (albo skaut sieci znający region).";`.
3. ✅ (zastosowane w 2.1.22) **Lepszy skaut ogląda mniej meczów** — `planMisji` (l. 64): `mecze` liczone z dni już skróconych poziomem, więc `obs`
   spada (Polska: 5 meczów/obs 3 na poziomie 1, 4/obs 2 na poziomie 5) i dokładność rośnie wolniej. Propozycja:
   `const mecze = Math.max(1, Math.round(((a + b) / 2 + (f?.cel === "kluby" ? (region === "Moje województwo" ? 4 : 7) : 0)) / (region === "Moje województwo" ? 3 : region === "Polska" ? 4 : 5)));`.
4. ✅ (zastosowane w 2.1.22) **Wiek przycinany po „odmłodzeniu” atrybutów** — `generujPasujacego` l. 294: talent 10–14 l. (35%) dostaje −2,2 OVR za rok
   (l. 110) i potencjał od tego OVR, a potem filtr 15–19 robi z niego 15-latka z atrybutami 10-latka. Propozycja:
   `const w0 = z.wiek; z.wiek = Math.max(...); if (z.wiek > w0) rozwinAtrybuty(z, (Math.min(17, z.wiek) - w0) * 2.2);` (albo
   losować wiek z filtra przed `talent`).
5. **Ułamkowy potencjał** (~5% talentów, np. 81,19) — `generatorTalentow/profil.ts:80`: `Math.max(z.umiej + 2, …)` →
   `Math.max(Math.ceil(z.umiej + 2), …)`.
6. **„Raporty/tydz.” i „obszary” personelu tylko w UI** — `generatorSztabu/wplyw.ts:80–89` (`efekty.raporty`, `efekty.regiony`)
   czyta wyłącznie `ui/sztab/PersonelKlubu.tsx:325`; silnik nie generuje cotygodniowych raportów, a zadania skautów
   (region/polska/zagranica/młodzież) nie zmieniają misji. Propozycja: w `bonusSpecjalizacji` (`skauting.ts:257`) dodać +0,5,
   gdy któryś skaut personelu ma zadanie zgodne z regionem misji (`region`→„Moje województwo”, `polska`→„Polska”,
   `zagranica`→pozostałe, `mlodziez`→`f.wiekDo ≤ 21`), albo zmienić etykietę w UI na „premia do poziomu skauta”.
7. (MODEL GRY, do decyzji) jakość bazowa talentu `nowyZawodnik(s, losInt(4, 6))` (`skauting.ts:100`) nie zależy od szczebla
   klubu — klub Ekstraklasy i klasy B dostają tych samych 15–19-latków; skaut nie wpływa też na nabór akademii
   (`juniorzy.ts:98`).

## Poprawki 2.1.22 (zgoda koordynatora)

1. **„Odkrycie życia” realnie zachodzi** (propozycja 1). Logika przeniesiona do `zakonczMisjeFiltr` (stara ścieżka
   w `zakonczMisjeJesliCzas` usunięta — `misje()` zawsze przenosiła `s.skauting` do listy, więc była martwa). MODEL GRY:
   ~1 na sezon na kraj przy skaucie poziomu 5, × lvl/5 przy słabszym, 0 bez skauta (etat odszedł w trakcie misji → 0).
   Szansa na misję `min(1, lvl/5 × dni bazowe / 300)`; w ciągłej pracy w Polsce wychodzi na sezon 0,18 / 0,38 / 0,60 /
   0,85 / 1,14 (lvl 1–5), bo lepszy skaut częściej wraca. Limit 1 na kraj talentu (Polak = „Polska”) na sezon. Losowanie
   `szansa`/`losInt` z `losuj.ts` (jak cały moduł). Kluby AI nie prowadzą misji (bez zmian). Kontrola **O1** w testerze.
2. **Lepszy skaut ogląda tyle samo albo więcej meczów** (propozycja 3). `planMisji`: `mecze` liczone z bazowego czasu
   misji (`dniBazoweMisji` = środek widełek regionu + mecze ligowe dla celu „kluby”), bez skrócenia za poziom
   i specjalizację — lepszy skaut wraca szybciej, a ogląda tyle samo meczów. Teraz: województwo 2, Polska 4, Europa 4,
   Ameryka/Afryka 6 (cel „kluby”: 3 / 6) na każdym poziomie; dawniej Polska 5 (lvl 1) → 4 (lvl 5), Afryka 7 → 5.
   Skaut 1–2 (misja dłuższa od bazowej) traci 1 mecz względem dawnego wzoru — świadomie, żeby obserwacje nie malały
   z poziomem. Misje wysłane przed poprawką zachowują zapisane `m.mecze`. Kontrola **Z4** w testerze.
3. **Wiek docelowy, atrybuty do wieku** (propozycja 4). `generujPasujacego` przekazuje widełki wieku filtra do `talent()`:
   wiek jest przycinany do filtra PRZED „odmłodzeniem” (−2,2 OVR za rok poniżej 17) i przed wyliczeniem potencjału, więc
   15-latek ma atrybuty 15-latka. Gałąź zamiany kategorii pozycji (talent wylosowany na inną pozycję niż w filtrze — około
   ¾ przypadków) wcześniej w ogóle nie odmładzała nowego zawodnika; teraz odmładza do tego samego wieku. Rozkład wieku
   bez zmian (te same losowania). Pomiar (ziarno 2026, poziom 3): filtr 15–19 — OVR 15/16/17 l. 27,5 / 29,4 / 31,0
   (dawniej 30,0 / 31,8 / 31,8); filtr 10–12 — śr. OVR 20,8 (dawniej 30,1, jak 17-latek). Średni potencjał talentów
   (część statyczna) 52,7 → 59,8 (lvl 1 → 5), dawniej 53,9 → 61,2 — niższy, bo potencjał liczy się od uczciwego OVR.
   Kontrola **G2** w testerze. Uwaga (bez zmiany): w gałęzi zamiany pozycji nowy zawodnik nie przechodzi
   `profilujTalent` (miejscowość, szkółka, profil, perełka generatora) — do decyzji.

