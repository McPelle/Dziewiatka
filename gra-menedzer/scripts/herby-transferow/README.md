# Herb przy każdym klubie z transferu, historii kariery i kadry

Problem: na liście „Przyszli / Odeszli” (i w innych miejscach) herb pokazywał się tylko wtedy, gdy nazwa klubu była
**dokładnie** nazwą klubu ze świata gry. Brakowało go przy rezerwach zapisanych inaczej („ŁKS Łódź II” vs „ŁKS II Łódź”),
klubach zagranicznych („Bodø/Glimt”), klubach spoza wybranego regionu i nazwach z innych źródeł („HNK Hajduk (Split)”,
„Legia Warsaw”, „KKS Kalisz”).

## Jedna droga: nazwa → herb

- `src/ui/herbZNazwy.ts` — `herbDlaNazwy(s, nazwa, rodzajBraku)` (bez react-native, działa w Node). Kolejność:
  1. klub ze świata gry (także rezerwy w każdej pisowni — herb pierwszej drużyny, jak `ui/Herb.tsx`),
  2. plik herbu po nazwie (`data/herbyNazwy.ts`, wszystkie województwa — także kluby spoza regionu kariery),
  3. normalizacja: diakrytyki, wielkość liter, interpunkcja, `[[…]]`, „(Split)” → „Split”, „(asystent)” → pominięte,
     znaczniki rezerw (II, III, B, 2, U-19, Castilla, Jong, Primavera…), rok w nazwie, prefiksy (FC, FK, KS, MKS, LKS…),
     nazwa bez miejscowości („Chojniczanka” → jedyny klub o tym początku), aliasy (`dane/aliasy.json`), kropki w skrótach
     („U.S. Salernitana” = „US Salernitana”), pełne nazwy oficjalne („Koninklijke …”, „… Kulübü”, greckie „AO/AE/APS/GS …”),
  3a. **warianty nazwy** (`wariantyNazwy`): szkoły i akademie klubów → herb klubu macierzystego („SI Arka Gdynia”, „SSM Wisła
     Płock”, „APN GKS Tychy”, „MOSP Jagiellonia Białystok”, „MSPN Górnik Zabrze”, „UKS SMS Stal Mielec”, „AP ŁKS Łódź”,
     „KSZO Junior Ostrowiec Świętokrzyski”, „Zagłębie Lubin Future”), dawne nazwy miast i polskie egzonimy („Stargard
     Szczeciński” → „Stargard”, „Zurych” → „Zürich”), człony sponsorskie i łączone („Pogoń-Ekolog Zduńska Wola”,
     „Finishparkiet Drwęca …”, „Chojniczanka II/Jantar Pawłowo” — tylko gdy wynikiem jest polski herb), rok w środku nazwy,
     dopisane miasto („1.FC Slovácko Uherské Hradiště” → „1. FC Slovácko”, tylko dokładnie),
  3b. kluby z regionów ładowanych leniwie (klasy A/B Małopolski) — `HERBY_DODATKOWE` w `data/herbyZagraniczne.ts`,
     plik herbu ma pierwszeństwo przed emblematem, gdy to ten sam klub („Odra Wodzisław Śląski” ↔ „WTS Odra …”),
  4. kluby spoza świata (`data/herbyZagraniczne.ts`, ~2,5 tys.) → **emblemat gry w prawdziwych barwach klubu**
     (ten sam generator co `HerbEuro` w pucharach — zasada projektu dla klubów zagranicznych, `data/europa-kluby.ts`),
  5. barwy z danych gry (`data/barwy.ts`), kluby wymyślone przez generatory („LKS Zieloni Mucharz”) — emblemat w barwach,
  6. ostateczność: emblemat z samej nazwy (tester to zgłasza jako dane do uzupełnienia).
  Brak klubu (wolny agent, koniec kontraktu, akademia, nabór z niższych lig, wyjazd do pracy, „klub z ligi X”,
  reprezentacja) → ikona ze studia graficznego (`ui/Ikona.tsx`: sylwetka, czapka, piłka, globus, teczka, flaga).
- `src/ui/HerbKlubuNazwa.tsx` — `<HerbKlubuNazwa s={s} nazwa={…} rozmiar={14} brak="akademia" />`: **jedyny** komponent
  do herbu przy nazwie klubu. Nowe kluby (zagraniczne z rynku, nowe ligi, nowo założone, rezerwy) dostają herb
  automatycznie — nic nie trzeba dopisywać w UI.

Podpięte: Historia transferów (Przyszli/Odeszli), profil zawodnika (historia kariery), giełda plotek (ruchy zagraniczne),
oferty za zawodników (Transfery), kariera trenera rywala (widok klubu), podgląd klubu europejskiego (kariery, „wyp. z”),
reprezentacje (kadra rywala, powołania, lista do powołań), królowie strzelców Pucharu Polski.

## Strażnik i bramka (na stałe)

- `regula.ts` — reguła strażnika **herb-nazwy** (`scripts/straznik/sprawdz.ts`): wiersz UI z „z: ${…}”/„do: ${…}”,
  „wyp. z”, `{x.od} → {x.do}`, `{w.klub}`/`{h.klub}`/`{k.klub}`, `o.zagr`, `z.wypozyczonyZ` bez `HerbKlubuNazwa`
  (lub `<Herb>`) w pobliżu = BŁĄD. Świadomy wyjątek: komentarz `herb-nazwy: ok` w linii. Pliki innych agentów z
  opisanym hakiem (`ZNANE_HAKI`) — UWAGA.
- `tester.ts` — wołany przez `scripts/straznik/bramka.sh` i `wydaj.sh`; kod 1 = wydanie zablokowane.

```bash
cd gra-menedzer
npx tsx scripts/herby-transferow/tester.ts                 # start + 1 zasymulowany sezon (ok. 1–2 min)
npx tsx scripts/herby-transferow/tester.ts --lista --braki /tmp/braki.json   # pełne listy + nazwy do uzupełnienia
npx tsx scripts/herby-transferow/tester.ts --scisle        # blokuje też na emblemacie z nazwy w karierach/kadrach
npx tsx scripts/herby-transferow/regula.ts                 # sama reguła strażnika
```

Tester liczy każdy wiersz z nazwą klubu: rejestr transferów (start i po symulacji okien), kariery zawodników świata,
baza prawdziwych karier (`data/karieryRealne.ts`), historie trenerów, kariery i wypożyczenia klubów europejskich,
rynek zagraniczny. Blokuje: **dziura** (nic do pokazania / klucz herbu bez pliku) albo **emblemat z nazwy w rejestrze
transferów** (lista z zgłoszenia użytkownika).

## Uzupełnianie danych (nowe nazwy z nowych danych)

```bash
npx tsx scripts/herby-transferow/tester.ts --bez-symulacji --braki /tmp/braki.json
python3 -I scripts/herby-transferow/pobierz.py /tmp/braki.json     # Wikidane (CC0): P6364 barwy, P571 rok, P154 logo (nazwa pliku), artykuł enwiki
python3 -I scripts/herby-transferow/pobierz_dbpedia.py             # zapas: barwy kompletów z infoboksu enwiki przez DBpedia
python3 -I scripts/herby-transferow/pobierz_kity.py braki.json     # zapas: body1/shorts1 z infoboksu en.wikipedia (index.php?action=raw)
python3 -I scripts/herby-transferow/pobierz_90minut.py braki.json  # karta klubu 90minut.pl (pole „Barwy:”, id klubu z scripts/kariery/.dane/m90.json) → dane/reczne.json ze źródłem
python3 -I scripts/herby-transferow/pobierz_plwiki.py braki.json   # infoboks pl.wikipedii: barwy (colorbox / słowa „biało-zielone”) → dane/plwiki.json
npx tsx scripts/herby-transferow/sprawdz_nazwy.ts braki.json --nieznane --zapisz-nieznane reszta.json   # szybki podgląd resolvera bez świata
npx tsx scripts/herby-transferow/buduj.ts                          # → src/data/herbyZagraniczne.ts
```

- `dane/wikidane.json` — wynik pobierania (nazwa → Q, barwy, rok, kraj, logo, enwiki, źródło barw).
- `dane/plwiki.json` — barwy z infoboksu pl.wikipedii (nazwa → barwy, rok, artykuł, sposób odczytu). Kolejność w `buduj.ts`:
  ręczne → europa-kluby → kluby europejskie → Wikidane P6364 → pl.wikipedia → komplety en.wikipedii/DBpedii.
- Wikimedia ogranicza wspólny adres IP (429): skrypty czekają Retry-After, ale nie krócej niż 5, 10, 20… s, i przerywają
  po serii odmów (dane częściowe zapisane, pamięć podręczna zostaje — wystarczy uruchomić ponownie).
- `dane/aliasy.json` — ręczne aliasy (tylko ten sam klub: inna pisownia, skrót, nazwa historyczna/sponsorska).
- `dane/reczne.json` — ręczne barwy `[nazwa, barwa, barwa2, rok, źródło]` (źródło tylko tutaj, nigdy w grze).
- Pamięć podręczna pobrań: `.dane/` (poza repo). Uczciwy User-Agent, odstępy, Retry-After; blokad nie obchodzimy.
  Wikidane (WDQS) bywają ograniczane do 1 zapytania/min, API Wikipedii zwraca „too many requests” — skrypty czekają.

Polskie kluby bez pliku herbu (np. Skra Częstochowa) dopisuje się procesem herbów (`scripts/herby-brakujace`,
`scripts/oryginaly`) — resolver podchwyci je sam.

## Źródła i licencje

Wikidane (CC0), DBpedia / en.wikipedia (CC BY-SA — tylko kody kolorów strojów, fakt), dane klubów europejskich gry
(`data/kluby-europejskie`, `data/europa-kluby.ts`). Logotypów klubów zagranicznych nie kopiujemy (znaki towarowe) —
gra rysuje własny emblemat w barwach klubu; nazwy plików logo z Commons (P154) są w `wikidane.json` na wypadek
decyzji o dociągnięciu wolnych (PD-textlogo) wersji z licencją.

## Polskie akademie i szkółki (90minut.pl)

Nazwy z bazy prawdziwych karier to w dużej części polskie akademie (APMM, Progres, AP 21, FA Szczecin…) bez artykułów
w Wikipedii. `pobierz_90minut.py` bierze `kid` (id_klub 90minut) zapisany przy każdym klubie w `scripts/kariery/.dane/m90.json`,
czyta kartę klubu (`skarb.php?id_klub=…`, pola „Barwy:” i „Rok założenia:”) i dopisuje do `dane/reczne.json`
`[nazwa, barwa, barwa2, rok, "…skarb.php?id_klub=X — Barwy: biało-niebieskie"]`. Puste pole „Barwy:” = nic nie dopisujemy.
Stan 04.12.2026: z 386 nazw z id 90minut 56 ma barwy na karcie klubu, 330 ma pole puste (i brak artykułu/barw w pl.wikipedii)
— zostają na emblemacie z nazwy do czasu, aż barwy pojawią się w źródłach.
