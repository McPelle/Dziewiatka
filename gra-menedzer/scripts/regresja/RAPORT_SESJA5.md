# Raport sesji 5 — nowa postać 4K (gałąź `claude/sesja5-postac`)

## Etap E1 — nowe ciało, szkielet, proporcje i morfy z DNA (stan: w toku — korki do akceptacji gracza)

**Zrobione**
* Nowe ciało z pełnej siatki MakeHuman/MPFB (CC0): ~19 tys. wierzchołków ciała, palce z paznokciami, uszy, powieki,
  prawdziwe gałki oczne z rogówką (MakeHuman „high-poly eyes”, CC0; tęczówka z własnej tekstury 2048, kolor z DNA).
  Generator w repo: `scripts/postac4k/` (`buduj.sh` — pobranie z kontrolą licencji → tekstury → GLB → osadzenie; odtwarzalny bajt w bajt).
* **Ten sam szkielet 53 kości i te same 52 klipy** (orientacje kości identyczne, stawy przesunięte ≤ 5 mm) — animacje i sesja meczu
  działają bez zmian. Opis szkieletu/API: `src/ui/jakosc4k/PLAN_POSTAC_4K.md` § 10.
* 80 morfów: 44 morfy tożsamości portretu (dotąd model miał 20), wiek/płeć/pochodzenie (bez przesuwania szkieletu), budowa ciała
  z BMI i somatotypu (`c_waga, c_chudy, c_miesnie, c_wiotki, c_brzuch…` — `sylwetka3d.wagiMorfowCiala`), 25 jednostek mimiki FACS.
  Test: 2000 zawodników świata = 2000 różnych wyglądów; ta sama osoba po zapisie/wczytaniu = ten sam wygląd (parytet 160–162).
* Stroje na nowym ciele jako warstwy tkaniny: brzegi cięte dokładnie po linii (bez zębów), obrąbek podwinięty, koszulka opada
  z łopatek i klatki (nie oblepia brzucha i pośladków), kołnierz 3D na dawnej linii dekoltu, **spodenki we współczesnym kroju**
  (prosty brzeg 0,705 m — ok. dłoń nad kolanem, ~2/3 uda), lajkry kończą się z nogawką.
* **Jednolita skóra**: pod getrem leży prawdziwa skóra; opuszczony getr odsłania tę samą skórę co ręce i twarz (hak w shaderze getra
  WebGL + port WebGPU). Pas skóry pod rękawem w tej samej części co przedramię.
* Masywni: tusza jako kształt ciała + odwiedzione ramiona (ręce nie wchodzą w strój).
* Korki: kopyto budowane z projektu (otwarte z tyłu — skarpeta antypoślizgowa wchodzi do buta), dwa rodzaje z DNA:
  **niski** (kołnierz pod kostką, skarpeta widoczna nad butem) i **ze skarpetą** (dzianinowy kołnierz na kostce, ~37% zawodników).

**Uwagi gracza w trakcie (wszystkie wdrożone albo w toku)**
* poszarpane stroje → cięcie po linii + obrąbek; długość spodenek wg UEFA/FIFA/PZPN; lajkry równo z nogawką; jednolita skóra;
  ręce w stroju u masywnych; skarpeta w bucie; korki płaskie, niskie, dwa rodzaje; **wzory z internetu i z filmów gracza 1:1**
  (zasada wpisana do PLAN § 10; poproszono sesję główną o opisy/klatki filmów — nie ma ich w repo).

**Nie zrobione / do akceptacji**
* Korki — druga wersja (po uwagach gracza „trepy”, „dziadostwo”): przyczyna — dach cholewki niższy niż podbicie, skarpeta
  przebijała całe podbicie (wyglądało jak balerina/kapeć), szpiczasty nosek. Teraz: kopyto z projektu prawdziwego korka FG
  (cholewka zakrywa podbicie do języka ~9,5 cm, otwór tylko wokół kostki, zapiętek-miseczka ~6,8 cm, pod kostkami ~5,8 cm,
  nosek migdałowy uniesiony ~1 cm, ścianki zbiegają się ku górze), stała topologia przekroju (otwór maleje płynnie — bez fałd),
  stopa w skarpecie wciśnięta pod projekt (niewidoczna), but sztywny ze stopą (bez wag goleni), **sznurówki 3D** (6 poprzeczek +
  kokardka, kolor pary z generatora korków albo kontrast), **język** nad sznurowaniem, cienka płyta z kołkami (lanki FG, wkręty SG,
  AG, TF — widoczne przy uniesionej stopie). Dobór podeszwy do pogody i nawierzchni był już w grze (generatorKorkow/podeszwa:
  sucho FG, deszcz SG, sztuczna AG — wkręty zakazane, mróz TF, hala IC) — test 163.
  Zdjęć referencyjnych nadal brak: upload.wikimedia.org i API Commons odpowiadają 429 (bez obchodzenia) — kształt wg typowych
  proporcji korka FG. Do dopracowania: wariant „ze skarpetą” — przód kołnierza przy języku ma jeszcze ostrą krawędź; kolor/znak
  cholewki rysuje `korki3d` (agent 4K).
* Skóra 4K (pory, SSS, pot) — E2; tekstura skóry tymczasowo z dawnego modelu (układ UV MakeHuman).
* Włosy na nowej czaszce — brzeg „czapki” przy uchu schodkowy na podglądzie bez shadera (w grze przykrywają go malowane włosy
  i karty) — E3. Postacie cywilne (trenerzy, kibice, ochrona) dalej na dawnym modelu cywila — E6. LOD L0–L3 — E6/E7.

**Ujęcia wzorcowe (W) — poziom z filmów**: W5/W6 (sylwetki, 3 różne osoby) — częściowo; W1–W4, W7–W8 — jeszcze nie (E2+).

**Zrzuty** (`scripts/regresja/zrzuty_sesja5/`, 1600×1600): `e1_{twarz,cialo_przod,cialo_bok,cialo_tyl,dlonie,trzy_osoby}_{przed,po}.jpg`,
`e1_buty_{niskie,kolnierz,bok}_po.jpg` (1. wersja korków), `e1_korki2_{skos,bok,tyl,kolnierz,lanki_FG,wkrety_SG}_po.jpg` (2. wersja: sznurówki, język, kołki), `e1_slaby_vs_4k_po.jpg`, `e1_gra_stroj4k_po.jpg` (prawdziwy widok gry: strój 4K na nowym ciele,
zwykły i masywny zawodnik). Podgląd bez gry: jednolite kolory stroju (tylko kontrola bryły); strój 4K — zrzut z gry.

**Testy**: `npx tsc --noEmit -p .` czysto; `parytet-trybow --tylko 160-162` + 29,50,54,64,76,79,83 zielone; `jakosc4k/tester.ts` — 46/46.
Rozmiar: `modelPilkarza.ts` 5,2 MB (base64; GLB 3,9 MB z kwantyzacją KHR_mesh_quantization).
