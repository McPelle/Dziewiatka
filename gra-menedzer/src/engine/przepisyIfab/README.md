# Przepisy Gry IFAB w logice meczu (P1–P4)

Jeden moduł dla obu silników: `engine/mecz.ts` (mecz symulowany — MS, ZS) i `engine/meczNaZywo.ts` (mecz grany / oglądany /
mecz tła liczony minutą — MG, ZG). Losowanie tylko haszem z klucza meczu: strumień `Math.random` obu silników i wynik meczu
symulowanego bez zmian. Zdarzenia minut mają w obu silnikach TEN SAM klucz (`kluczMinuty`: para, sezon, kolejka, połowa, minuta),
więc ten sam mecz ma w MS i MG te same zdarzenia minut. Wpisy trafiają do `Wynik.zdarzenia` jako `typ: "przepis"`
(relacja meczu w obu karierach); w meczu na żywo także do komentarza. Szybki model tła (`zZdarzeniami: false`) nie zapisuje
zdarzeń w ogóle — nie dotyczy (zdarzenia przepisów nie zmieniają wyniku).

## Organ i przepisy (sprawdzone w KROKU 0)

Organ: **IFAB (International Football Association Board), Przepisy Gry 2026/27** (wydanie bieżące na theifab.com;
w Polsce publikowane przez PZPN jako „Przepisy Gry”). W UI nie pokazujemy źródeł.

* **Przepis 8.2 — rzut sędziowski.** Piłka w polu karnym → rzut sędziowski dla bramkarza drużyny broniącej w jej polu karnym;
  w innym miejscu → dla jednego zawodnika drużyny, która ostatnia dotknęła piłki. Wszyscy pozostali zawodnicy (obu drużyn)
  co najmniej 4 m od piłki, dopóki nie jest w grze; piłka w grze, gdy dotknie podłoża. Bramka z rzutu sędziowskiego tylko po
  dotknięciu przez co najmniej dwóch zawodników. Sytuacje w grze: przerwa z powodu urazu bez przewinienia (Przepis 5),
  piłka trafiła sędziego i zmieniła posiadanie / zaczęła obiecujący atak / wpadła do bramki (Przepis 9.2), ingerencja z zewnątrz
  (druga piłka), uszkodzona piłka (Przepis 2).
* **Przepis 14 — rzut karny.** Bramkarz na linii bramkowej (co najmniej część jednej stopy na linii / w jej linii / za nią)
  do kopnięcia; pozostali co najmniej 9,15 m od punktu karnego. Naruszenia przed wprowadzeniem piłki do gry (14.2):
  * strzelec lub partner: gol → **powtórka**; brak gola → **rzut wolny pośredni** dla obrońców;
  * wyjątki — rzut wolny pośredni bez względu na wynik: niedozwolony zwód po zakończeniu rozbiegu (+ napomnienie strzelca),
    kopnięcie do tyłu, wykonanie przez niewłaściwego zawodnika;
  * bramkarz lub jego partner: gol → **gol uznany**; obrona → **powtórka**; piłka obok bramki / od słupka — powtórka tylko,
    gdy naruszenie bramkarza wyraźnie wpłynęło na strzelca; bramkarz: ostrzeżenie za pierwsze, napomnienie za kolejne;
  * zawodnicy obu drużyn → **powtórka** (chyba że jeden popełnił poważniejsze przewinienie, np. zwód);
  * przypadkowe podwójne dotknięcie (obiema stopami jednocześnie, odbicie od nogi zakrocznej): gol → **powtórka**,
    brak gola → **rzut wolny pośredni** (zmiana obowiązuje w bieżącym wydaniu przepisów).
* **Przepisy 12.2 i 13 — rzut wolny pośredni.** Gra w niebezpieczny sposób; przeszkadzanie w poruszaniu się rywala bez kontaktu;
  bramkarz w swoim polu karnym: ponowne dotknięcie ręką po wypuszczeniu piłki, zanim dotknie jej inny zawodnik; dotknięcie ręką
  piłki celowo zagranej nogą przez partnera; dotknięcie ręką piłki bezpośrednio z wrzutu partnera. Przepis 13.2: rzut wolny
  pośredni wbity bezpośrednio do bramki rywala → rzut od bramki. (Trzymanie piłki przez bramkarza ponad 8 sekund → rzut
  rożny — Przepis 12.3, obsłużone wcześniej w `meczNaZywo.ts`.)
* **Przepis 15 — wrzut.** Bramki nie można zdobyć bezpośrednio z wrzutu: piłka w bramce rywala → rzut od bramki;
  w bramce wrzucającego → rzut rożny. **Przepis 16 — rzut od bramki**: piłka bezpośrednio do własnej bramki → rzut rożny.

## Częstotliwości — model gry (brak wiarygodnych statystyk ligowych; wartości konserwatywne)

| Zdarzenie | Na mecz / szansa |
|---|---|
| rzut sędziowski (sędzia trafiony, druga piłka, uszkodzona piłka) | 0,25 / mecz |
| rzut sędziowski po urazie bez przewinienia | 35% urazów meczowych (20% z nich — w polu karnym, dla bramkarza) |
| wolny pośredni: gra niebezpieczna / przeszkadzanie bez kontaktu | 0,45 / 0,20 na mecz |
| wolny pośredni: bramkarz — podanie nogą od partnera / z wrzutu / ponowne dotknięcie | 0,03 / 0,01 / 0,01 na mecz |
| strzał z wolnego pośredniego wprost do bramki (nieuznany) | 2% (12% dla pośrednich w polu karnym) |
| wrzut wprost do bramki rywala / własnej; rzut od bramki do własnej | 0,005 / 0,001 / 0,0005 na mecz |
| karny: bramkarz wcześniej z linii (ukarane) | 2% kopnięć (4% z VAR) |
| karny: wbiegnięcie obrońcy / atakującego / obu | 1% / 1% / 0,2% |
| karny: przypadkowe podwójne dotknięcie / niedozwolony zwód | 0,2% / 0,2% |

Mecz symulowany zna tylko gole z planu (bez niewykorzystanych karnych), dlatego przebieg karnego losuje warunkowo
(`przebiegKarnegoZWynikiem`: odrzucanie z tego samego modelu), a obok wykorzystanego karnego dokłada z hasza karny
niewykorzystany w proporcji modelu meczu na żywo (0,24 : 0,76). Kartki z procedury (zwód, kolejne wyjście bramkarza) liczą się
jak każda żółta w obu silnikach.
