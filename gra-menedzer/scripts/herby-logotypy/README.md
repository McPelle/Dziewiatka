# Oryginalne herby klubów i logotypy ZPN (województwa generowane)

Uzupełnia pipeline `scripts/wojewodztwa/` (nie zmienia jego rdzenia): dobiera ORYGINALNE herby drużynom, którym etapy
`herby`/`herbyzpn`/`herbywiki` herbu nie dały, poprawia herby z małych plików (regiowyniki.pl 100 px) na ostrzejsze
wersje TEGO SAMEGO znaku i dostarcza oryginalne znaki wojewódzkich ZPN do `assets/ligi`.

```bash
cd gra-menedzer
python3 scripts/herby-logotypy/pokrycie.py [woj …] [--braki] [--json plik]   # % drużyn z oryginalnym herbem, per liga; lista braków
python3 scripts/herby-logotypy/herby_dobierz.py [--woj …] [--sucho --podglad KATALOG] [--ulepsz]
python3 scripts/herby-logotypy/arkusz.py KATALOG arkusz.png                   # podgląd wyciętych herbów (kontrola wzrokowa)
python3 scripts/herby-logotypy/logotypy.py [--podglad]                        # znaki 6 ZPN → assets/ligi/zpn_*.png + emblematy lig (tabela EMBLEMATY) → assets/ligi/{maz,wlkp,swk,sla_pod,pkr_pod}_*.png, src/ui/logaLigGen.ts
python3 scripts/herby-logotypy/arkusz_kontrolny.py KATALOG [woj …]            # arkusz WSZYSTKICH drużyn (herb jak w grze; czerwona ramka = brak, żółta = 100 px)
npx tsx scripts/herby-logotypy/test-logotypy.ts [--lista]                     # dobór logo dla każdej ligi; tabela województwo × emblemat ligi / znak podokręgu / znak ZPN
```

Po dopisaniu herbów pliki gry odświeża pipeline województw: `python3 scripts/wojewodztwa/generuj.py --woj <woj> --od model`
(model dziedziczy herby na rezerwy, etap `ts` dopisuje `require()` do `src/data/herbyGen.ts`).

## Źródła herbów (kolejność w `herby_dobierz.py`)

1. `herby_reczne.json` — źródła sprawdzone ręcznie: plik + strona, na której klub/związek publikuje go jako herb klubu
   (Baza Herbów Wielkopolskiego ZPN, profile futbolowo.pl jednoznacznych miejscowości). `pominFutbolowo` — profil
   przypisany w `futbolowo.json` należy do innego klubu (np. KP Zarzecze ≠ GKS Zarzecze).
2. Wyszukiwarka futbolowo.pl (publiczne pole „Znajdź stronę swojego klubu”, `futbolowo.pl/search/<nazwa>`): tylko
   trafienie o identycznym zbiorze słów nazwy (bez form prawnych KS/LKS/…; „AP” = akademia, nie jest pomijane),
   co najmniej 2 słowa (sama nazwa miejscowości bywa niejednoznaczna). Plik herbu z magazynu futbolowo (300 px).
3. bazaherbow.pl — publiczna baza herbów (głównie Podkarpacie; indeks z list województw, plik w pełnej rozdzielczości
   z wp-content/uploads, bez /download/ i /dlm_uploads/ zablokowanych w robots.txt), dopasowanie jak w pkt 2.
4. Herb z profilu futbolowo.pl zebranego przez etap `futbolowo` (gdy etap `herby` go nie przetworzył).

Wpis ręczny z `"zastap": true` podmienia istniejący herb (np. kafelek z niewyciętym tłem, zdjęcie stadionu z infoboksu
Wikipedii, herb gminy zamiast herbu klubu); `"obrobka": "grabcut"` (+ opcjonalnie `"ramka"` w ułamkach) — tło niebiałe
i niejednolite usuwane OpenCV GrabCut (`scripts/oryginaly/wytnij_tlo.py`); każdy taki wynik obejrzany na arkuszu.
`"bezAutomatu": true` — automat (wyszukiwarka futbolowo, bazaherbow, profil futbolowo, także `--ulepsz`) nie rusza
herbu tej drużyny (np. UKS SMS Łódź: trafienie po nazwie to herb AKS SMS); `"zakazaneUrl": [fragmenty]` — kandydaci
o adresie zawierającym fragment są pomijani.

`--ulepsz`: herb z tabeli regiowyniki.pl (100 px) zamieniany na plik z futbolowo.pl tylko, gdy to ten sam znak:
`podobienstwo.py` (korelacja obrazów po wyrównaniu kadru, te same proporcje ±8%) ≥ 0,6 — kalibracja: ten sam herb
0,8–1,0, różne kluby ≤ 0,16. Stary plik trafia do `dane/kopie/<id>.png`.

Obróbka identyczna jak w grze (`scripts/wojewodztwa/herby.py: wytnij`): białe tło od krawędzi, miękka krawędź,
kadrowanie, skalowanie z premultiplikacją alfy, 256 px PNG `assets/herby/<id>.png`. Dodatkowo: jednolite NIEbiałe tło
pliku (np. czarny kwadrat) → przezroczyste; SVG → Inkscape; zaślepki (jednolite obrazy) odrzucane.
Wpis w `dane/<woj>/herby.json`: `status: "nowy"`, `zrodlo` (plik), `zrodloTyp`, `strona`, `opis`, `podobienstwo`,
`poprzednieZrodlo`. Plik czytany tuż przed zapisem (pipeline województw może pracować równolegle).

## Logotypy ZPN (`logotypy.py` → `assets/ligi/zpn_*.png`, źródła w `dane/zrodla_logotypow.json`)

Tylko oficjalne strony/dokumenty związków. Podpięte w `src/ui/LogoLigi.tsx` + `src/ui/logoKlucz.ts` (klucze
`zpnMaz`, `zpnPkr`, `zpnLbl`, `zpnSwk`, `zpnWlkp`, `zpnLdz`) dla wszystkich lig tych województw (IV liga → klasa B, także
po nazwach sponsorskich: Decathlon, MetaLaser/REDBOX/PROTON, Macron 4. Liga). Ligi ze sponsorem tytularnym w tych
województwach nie mają publicznych logotypów w jakości gry (WZPN: znak „LIGA IV” tylko ~55 px w grafice MetaLaser) —
pokazujemy znak związku, jak wcześniej dla podlaskiego/lubuskiego. Naszywek ligowych IV ligi i niżej gra nie rysuje (realia).

## Emblematy lig (tabela `EMBLEMATY` w `logotypy.py` → `src/ui/logaLigGen.ts`)

`LOGA_LIG_GEN` — dokładna nazwa ligi w grze; `LOGA_LIG_WZORY` — wyrażenie regularne (jeden emblemat na szczebel/podokręg).
`LogoLigi.tsx` sprawdza oba przed kluczami z `logoKlucz.ts` (szerokie emblematy ograniczone do 1,6× wysokości).

- mazowieckie: każda grupa osobno — Decathlon IV/V liga (mzpn.pl 2025), KEEZA okręgówki/A/B (pakiety ZIP mzpn.pl 2026/03);
  B Warszawa VIII nie ma pliku w pakiecie → znak MZPN;
- wielkopolskie: MetaLaser IV, REDBOX V i okręgowa, PROTON A i B (wielkopolskizpn.pl/logotypy-rozgrywek, wersje na ciemne tło);
- świętokrzyskie: KEEZA 4 liga / okręgowa / A / B (szpnkielce.pl, 2025-08);
- śląskie: klasy A/B/C — znak podokręgu Śl. ZPN (slzpn.pl, 150 px), Żywiec — własne emblematy klas;
- podkarpackie: okręgówki i klasy A/B — znaki podokręgów Rzeszów/Dębica/Jarosław/Krosno/Stalowa Wola z wektorowej
  „rodziny znaków” Podkarpackiego ZPN (podkarpackizpn.pl/logo/, PDF, str. 3: prostokąt tła usuwany w SVG, render 1000 dpi).
- małopolskie: HAL-MONT Małopolska 5. Liga (obie grupy, malopolskizpn.pl 2026-07); okręgówki/klasy A/B — znaki podokręgów
  Bochnia, Chrzanów, Myślenice, Limanowa, Podhale (znak wycięty z logo poziomego, `okno`), Żabno ze stron *.malopolskizpn.pl;
  Kraków, Nowy Sącz, Gorlice (i Brzesko) nie publikują własnego znaku → znak MZPN. `paleta: true` — PNG 256 kolorów z alfą.
  Pełna lista lig i pochodzenia emblematów: `scripts/loga-lig/` (lista.ts, arkusz.py).

Pliki archiwów i dużych PNG są pobierane raz (pamięć `_PAMIEC`); strony z wyzwaniem anty-botowym są odrzucane.

## Zasady

Publiczne strony bez logowania, uczciwy User-Agent, odstępy i pamięć podręczna (`wspolne.pobierz`), bez obchodzenia
captchy/anty-botów (szpnkielce.pl bywa za wyzwaniem — wtedy tylko plik pobrany zwykłym żądaniem), bez Facebooka, bez
proxy. Nic nie jest dorysowywane ani „podobne”: brak źródła = brak herbu (gra pokazuje wtedy emblemat generowany).
