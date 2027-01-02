# Przepisy w nowym meczu 3D (11, futsal, piłka plażowa)

Gdzie przepis działa, czym jest sprawdzony i z czego wynika. Częstości oznaczone MODEL są dobrane do skali meczu na ekranie (ok. 6 minut gry zamiast 90), a nie przepisane ze statystyk.

Źródła: [IFAB, przepisy 2026/27](https://www.theifab.com/laws/latest/) i [zmiany w przepisach](https://www.theifab.com/law-changes/latest/); [FIFA Futsal Laws of the Game 2025/26](https://the-aiff.com/media/uploads/2025/09/Futsal-Laws-of-the-Game-2025-2026_EN.pdf); [FIFA Beach Soccer Laws of the Game 2024/25](https://the-aiff.com/media/uploads/2024/11/Beach-Soccer-Laws-of-the-Game-2024-25.pdf).

Próby stałe (bez obrazu):
- `node narzedzia/test-dyscyplin.mjs --przepisy` — każdy przepis w samym silniku,
- `node narzedzia/test-koncowki.mjs` — rzuty na koniec każdej części gry,
- `node narzedzia/test-koncowki.mjs --sprawy=4` — sytuacje wywołane na prawdziwym odtwarzaczu meczu: napisy, czas, wznowienie, zmiana po czasie,
- `node narzedzia/test-koncowki.mjs --zdarzenia=16` — całe mecze: zapis zgadza się z boiskiem, nic nie staje, nie ma zdań z dziurą.

Kod: `silnik/gra/przepisyGry.ts` (wspólny dla trzech silników), `silnik/gra/gra.ts`, `silnik/gra/futsal/gra.ts`, `silnik/gra/plaza/gra.ts`, `silnik/varMeczu.ts` (przebieg VAR), `silnik/przerwy.ts` (kartki, zmiany, opieka).

## Duże boisko

| Przepis | Co widać w meczu | Gdzie w kodzie | Stan |
|---|---|---|---|
| 3.3 (od 2026/27) | Schodzący ma 10 s od tablicy. Kto nie zdąży, osłabia drużynę: zmiennik wchodzi w pierwszej przerwie po minucie gry od wznowienia. | `przerwy.ts` `SPOZNIA`, `pozniZmiennicy` | działa, próba 8/8 |
| 5.3 | Korzyść; kartka po niej przy najbliższej przerwie. Za przerwaną obiecującą akcję po korzyści kartki nie ma. | `zalegleKartki`, `kartkaZaFaul` | działa |
| 5.3 (od 2026/27) | Opatrzony po faulu bez kartki albo po starciu schodzi na minutę. Bramkarz i faulowany z kartką dla rywala zostają. | `odgrywaczGra.ts` `poOpiece`, `krokDrobnego` | działa |
| 7.4, 14.1 | Karny podyktowany przed końcem jest zawsze dokończony. | `karnyTrwa`, bezpiecznik 40 s | działa, także w 2.3.0 |
| 8.2, 9 | Piłka odbita od sędziego: rzut sędziowski, gdy zmienia się posiadanie, zaczyna się groźna akcja albo piłka wpada do bramki. W polu karnym dostaje ją bramkarz. Sędzia podnosi piłkę, czeka, aż pozostali odejdą na 4 m, i upuszcza ją; gra rusza, gdy piłka dotknie podłoża. Gola prosto z rzutu sędziowskiego nie ma. | `pilkaWSedziego`, `rzutSedziowski`, `gra/rzutSedziego.ts`, `golNiewazny` | działa, próba 12/12 |
| 10.3, 14.2 | Karny i seria: powtórka albo strata po przewinieniu bramkarza, strzelca i kolegów. | `skutekKarnego`, `wynikSerii` | działa |
| 11 | Spalony liczy się od najdalszej części ciała, którą wolno zagrać. Spalony jest też wtedy, gdy ktoś zasłania bramkarza. Spóźniona chorągiewka po groźnej akcji. | `wystaje`, `zaslaniaBramkarza`, `pozny` | działa |
| 12.1 | Ręka: przy ciele gra dalej, powiększająca obrys ciała to wolny albo karny. Gol zaraz po dotknięciu ręką strzelca jest nieważny. | `rekaPrzyBloku`, `rekaAtakujacego` | działa |
| 12.2 | Niebezpieczna gra, 8 s bramkarza. | `gra.ts`, `odliczanie.ts` | działa |
| 12.3 | Żółta: zdjęta koszulka, za blisko przy wolnym, symulowanie, uporczywe faule, odepchnięcie. Czerwona: brutalny faul, uderzenie, realna szansa na bramkę (w polu karnym przy próbie gry piłką żółta), druga żółta. | `POWOD`, `zaBlisko`, `symuluje`, `odwet` | działa |
| 13.3 | Szybki wolny, także przyciskiem podania gracza. | `szybkiWolny`, `szybkoGracz` | działa |
| 13–17 | Drugi kontakt wznawiającego to wolny pośredni. | `musiOdpuscic`, `dotykaPonownie` | działa |
| 15.2, 16.2 (od 2026/27) | 5 s na wrzut i rzut od bramki. | `odliczanie.ts` | działa |
| Protokół VAR | Gol cofnięty (spalony, ręka strzelca, faul w ataku), gol potwierdzony, karny przyznany, odwołany albo utrzymany; sędzia na słuchawce albo przy monitorze. Tylko w rozgrywkach, które mają VAR. | `varMeczu.ts`, `golSporny`, `krokVar` | działa, próba 7/7 rodzajów |

Częstości z 60 meczów (MODEL): faule 8, żółte 2,1, czerwone 0,15, karne 0,1–0,2, spalone 0,6, ręka odgwizdana 0,25, gol cofnięty przez VAR 0,03–0,05, karny zmieniony przez VAR 0,07.

## Futsal

| Przepis | Co widać w meczu | Gdzie w kodzie | Stan |
|---|---|---|---|
| 3.7 | Zmiennik wbiega, zanim kolega zejdzie: żółta i wolny pośredni z miejsca piłki. | `zaWczesnie`, `emocje/lotne.ts` | działa |
| 3.8 | Gol kończy dwuminutowe osłabienie tylko wtedy, gdy strzela drużyna w przewadze. | `gol`, `osłabienia` | działa |
| 8 | Rzut sędziowski upuszcza sędzia; pozostali 2 m od piłki. | `gra/rzutSedziego.ts` | działa, próba 12/12 |
| 7 | Karny i rzut z 10 m po syrenie są dokończone. | `karnyTrwa`, `poSyrenie` | działa |
| 9, 15 | Piłka w sufit: wrzut nogą dla rywali. | `SUFIT`, `obraz/hale.ts` | działa |
| 12.1 | Ręka jak na dużym boisku. | `rekaPrzyBloku` | działa |
| 12, 13 | Od szóstego faulu w połowie rzut bez muru z 10 m albo z miejsca faulu. Faul, za który jest karny, nie liczy się do sumy. | `akum` | działa |
| 8–16 | Drugi kontakt wznawiającego: wolny pośredni. | `dotykaPonownie` | działa |

Bramki i kartki oglądanego meczu ligi pochodzą z zapisu rozgrywek, więc kartki z tych przepisów pokazują się tylko wtedy, gdy zapis ma jeszcze kartkę tej drużyny.

## Piłka plażowa

| Przepis | Co widać w meczu | Gdzie w kodzie | Stan |
|---|---|---|---|
| 3.8 | Gol kończy osłabienie tylko przy przewadze liczebnej strzelających; przy 4 na 4 i 3 na 3 obie drużyny grają dalej w osłabieniu. | `gol`, `osłabienia` | działa |
| 8 | Rzut sędziowski upuszcza sędzia; pozostali 2 m od piłki. | `gra/rzutSedziego.ts` | działa, próba 12/12 |
| 7 | Karny i każdy rzut wolny po czasie są dokończone; gol po odbiciu od bramkarza albo słupka liczy się. | `karnyTrwa` | działa |
| 8 | Drugie losowanie przed trzecią tercją. | `przerwy.ts` `monetaTrzecia` | działa |
| 12 | Symulowanie i niebezpieczna gra na własnej połowie: wolny ze środka boiska. | `symuluje`, `zeSrodka` | działa |
| 12.1 | Ręka jak na dużym boisku. | `rekaPrzyBloku` | działa |
| 13 | Wolny wykonuje faulowany, bez muru. | `plaza/gra.ts` | działa |

## Nie ma jeszcze na boisku

- Obejrzenie tych scen na prawdziwej stronie meczu (VAR przy monitorze, koszulka, kartka po korzyści, odwet, zmiana po czasie, rzut sędziowski).
- Piłka, która przy przerwaniu gry odleciała dalej niż 26 m: wraca na miejsce rzutu sędziowskiego skokiem, a nie od kogoś.
