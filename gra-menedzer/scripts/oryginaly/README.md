# Oryginały — herby klubów, nazwy klubów, nazwy lig

Kontrola i uzupełnianie **oryginalnych** danych dla wszystkich drużyn od IV ligi do najniższej klasy (z rezerwami)
w 16 województwach: czy klub ma prawdziwy herb (a nie generowany `HerbGen`), czy herb nie jest zdublowany z innym klubem
i czy jakością nie odstaje od reszty gry; czy nazwa klubu zgadza się z tabelą rozgrywek ZPN; czy liga ma oficjalną nazwę
(z nazwą sponsora tytularnego) potwierdzoną na stronie związku.

## Jedna komenda

```bash
cd gra-menedzer
python3 scripts/oryginaly/sprawdz.py                              # audyt wszystkiego + raport (bez zmian w grze)
python3 scripts/oryginaly/sprawdz.py --woj opolskie               # jedno województwo
python3 scripts/oryginaly/sprawdz.py --etap herby --szukaj        # + szukanie lepszych/brakujących herbów (sieć) i arkusz do oceny
python3 scripts/oryginaly/sprawdz.py --etap herby --napraw        # + wprowadzenie herbów (auto i zatwierdzone)
python3 scripts/oryginaly/sprawdz.py --etap nazwy --napraw        # + src/data/nazwyKlubowOficjalne.ts (pełne nazwy ze źródłem)
python3 scripts/oryginaly/sprawdz.py --etap ligi --napraw         # + poprawki formalne nazw lig (polskie znaki)
npx tsc --noEmit -p .                                             # po --napraw
```

Wymagania: Python 3 z Pillow i numpy, Node (`npx tsx` — zrzut danych gry), sieć tylko dla `--szukaj/--napraw` i etapów
nazwy/ligi (pamięć podręczna w `dane/cache/`, przerwanie niczego nie psuje). Raport trafia do `$ORYGINALY_WYNIK`
(domyślnie katalog roboczy sesji): `raport.html`, `raport.json`, `braki-herby.txt`, `braki-nazwy.txt`, `braki-ligi.txt`,
`arkusz_herby_przeglad.png` (para „stary | nowy” na ciemnym i jasnym tle — do oceny wzrokowej).

## Etapy

| etap | co sprawdza | źródła | `--napraw` (10 województw z danych ręcznych) |
|---|---|---|---|
| `herby` | herb oryginalny (plik, rozwiązany jak `kluczHerbu()` w `ui/Herb.tsx`: rezerwy → 1. drużyna, pole `herb`, mapa po nazwie) vs generowany; jakość pliku (`herby_jakosc.py`): pusty obraz, niewycięte tło, niska rozdzielczość źródła (efektywnie ≤ 128 px — jak tabela regiowyniki 100 px), biała obwódka (tylko do obejrzenia); ten sam obraz u różnych klubów (odcisk percepcyjny) | pl.wikipedia (infoboks `herb`/`logo`, plik z Commons/pl.wiki z licencją), futbolowo.pl (herb do 500 px), regiowyniki.pl | herb tylko tego klubu → podmiana pliku w miejscu; herb nowy/wspólny → `assets/herby/oryginaly/<slug>.png` + `src/data/herbyOryginaly.ts` (require) i `herbyOryginalyNazwy.ts` (nazwa → klucz, źródło i licencja w komentarzu; bez require — czytany też przez skrypty Node) |
| `nazwy` | nazwa w grze = nazwa drużyny w tabeli grupy 2026/27; ten sam klub pod różnymi nazwami w grze; klucze słowników (barwy, założenie, przydomki, pojemności, stroje, herby) w innej pisowni niż drużyna | regiowyniki.pl (tabele wszystkich grup), pl.wikipedia (`nazwa`, `pełna nazwa`, `przydomek`) | `src/data/nazwyKlubowOficjalne.ts`: pełna nazwa (forma prawna), nazwa krótka, przydomek — każda z adresem artykułu |
| `ligi` | nazwa oficjalna (`nazwyLigOficjalne.ts`, generator: `konfig/<woj>.json` → `nazwyOficjalne`), sponsor tytularny potwierdzony na stronie ZPN (sponsor + szczebel w tym samym tekście), brak polskich znaków w nazwach miejscowości | publiczne wyszukiwarki serwisów ZPN (dzpn.pl, slzpn.pl, lubuskizpn.pl, pomorski-zpn.pl, kpzpn.pl, wmzpn.pl, podlaskizpn.org, zzpn.pl) | poprawki formalne w `nazwyLigOficjalne.ts` |

**Wprowadzanie herbów.** `herby_szukaj.szukaj()` zapisuje `dane/propozycje_herbow.json`: kandydat najbardziej podobny do
obecnego herbu (odległość odcisków ≤ 40 z 256 bitów = ten sam herb) i lepszy jakościowo dostaje decyzję `auto`; nowy herb
dla klubu bez herbu, inny wzór albo duplikat — `przeglad`. Po obejrzeniu arkusza wpisz decyzje w `dane/decyzje_herbow.json`
(`{"<województwo>|<tożsamość z propozycji>": "tak" | "nie"}`; „nie” blokuje też `auto`) i uruchom `--napraw`.
Wycinanie tła: **ten sam proces co dotąd** — `scripts/wojewodztwa/herby.wytnij` (białe tło od krawędzi, kadrowanie,
premultiplikacja alfy, 256 px, paleta 256 kolorów).

## Herby z tłem (prostokąt) i przegląd wzrokowy całej gry

```bash
python3 scripts/oryginaly/tla.py --podglad KATALOG     # arkusz „przed | po” wg przepisów (nic nie zapisuje)
python3 scripts/oryginaly/tla.py [plik.png …]          # zapis w miejscu oryginału (te same klucze herby.ts / herbyGen.ts)
python3 scripts/oryginaly/przeglad.py KATALOG [woj …]  # arkusze WSZYSTKICH herbów na szachownicy (numer → plik w przeglad.json)
```

`dane/tla_przepisy.json` — przepis dla każdego herbu wklejonego jako prostokąt, ustalony po obejrzeniu wariantów:
`gc` (GrabCut), `zal` (zalewanie od ramki z tolerancją), `kolor` (tło w danym kolorze, opcjonalnie mediana na kropkowane
tło, `otoczka` — wypukła tarcza), `biel` (biel połączona z brzegiem), `kandydat` (lepszy, już przezroczysty plik ze
źródła — url, źródło, licencja), `zostaw` (prostokąt jest częścią znaku / już wycięty — z powodem). Obraz wejściowy:
plik ze źródła pipeline'u (zwykle 300 px z futbolowo.pl albo plik z bazy herbów związku), inaczej kopia obecnego pliku
(`dane/cache/tla_kopie/`). Plik zmieniony przez innego agenta po ocenie (mtime > `ocenione`) jest pomijany — do ponownej
oceny. Narzędzia masek: `wytnij_tlo.py` (`zalewanie`, `biel`, `kolor`, `grabcut`, `ksztalt`, `wielokat`, `otoczka`, `wykoncz`).

## Wspólny moduł (API dla pipeline'u województw i innych agentów)

Wszystko importowalne po `sys.path.insert(0, "scripts/oryginaly")` (moduły pipeline'u `scripts/wojewodztwa` są tylko
importowane — bez zmian ich rdzenia):

```python
import herby_jakosc as hj          # jakość i podobieństwo plików herbów
o = hj.ocena("assets/herby/123.png")   # {bok, przezroczyste, narozniki_przezroczyste, biala_obwodka, efektywna, ostrosc, pusty}
hj.slaby(o)                        # ["niska rozdzielczość źródła (efektywnie ~112 px)", "tło niewycięte", …] — [] = OK
hj.odcisk(obraz_lub_plik)          # int 256 bit; hj.hamming(a, b); hj.podobne(a, b) — ten sam herb (≤ PROG_DUPLIKATU)

import zrodla                      # kandydaci z publicznych źródeł (cache: scripts/oryginaly/dane/cache)
tyt = zrodla.artykuly_woj("łódzkie")                          # artykuły z kategorii „Kluby piłkarskie w województwie …”
art = zrodla.artykul_klubu("Warta Sieradz", "Sieradz", tyt)   # (tytuł, wikitekst) | None — ścisłe dopasowanie nazwa+miejscowość
inf = zrodla.infoboks(art[1])                                 # {nazwa, pelna, przydomek, herbPlik}
z = zrodla.herb_wiki(inf["herbPlik"])                         # {bajty, url, zrodlo, licencja, typ:"wiki"}
z = zrodla.herb_futbolowo("Warta Sieradz", "Sieradz")         # {bajty, url, zrodlo, licencja, typ:"futbolowo"}
im = zrodla.przygotuj(z["bajty"]); zrodla.zapisz_png(im, plik) # ten sam proces co etap `herby` pipeline'u

import gra, herby_audyt            # stan gry i audyt
d = gra.wczytaj(); kl = gra.wszystkie_kluby(d)                # drużyny 16 województw (niewpięte — z dane/<woj>/ pipeline'u)
herby_audyt.audyt(kl)              # dopisuje status/uwagi/duplikatZ/jakosc
```

W pipeline'ie (np. nowy etap dodatkowy jak `herby_wiki.py`): po etapie `herby` wywołać `hj.slaby(hj.ocena(plik))` dla
każdego nowego herbu, a dla słabych/brakujących `zrodla.herb_wiki`/`herb_futbolowo` → `zrodla.przygotuj` → zapis do
`assets/herby/<id>.png` i wpis w `herby.json` (`zrodlo`, `zrodloTyp`, `licencja`). Wyniki audytu 6 województw z generatora
są też w `dane/dla_pipeline/<woj>.json` (herby z uwagami, nazwy niezweryfikowane, ligi).

## Zasady

Tylko publiczne strony bez logowania; uczciwy User-Agent; odstępy między zapytaniami i pamięć podręczna (moduł
`scripts/wojewodztwa/wspolne.py`); bez obchodzenia captchy/Cloudflare, bez proxy, bez `curl -k`, bez Facebooka, bez
nieoficjalnych API. Nic nie jest zmyślane: brak źródła = brak zmiany i wpis w raporcie. Licencje: plik z Wikimedia
Commons / pl.wikipedia — licencja ze strony opisu pliku; herby ze stron klubów (futbolowo.pl) i tabel regiowyniki — jak
dotąd w grze (znak klubu, użytek w grze hobbystycznej); źródło każdego herbu zapisane przy wpisie (`herbyOryginaly.ts`,
`dane/herby_zrodla.json`).
