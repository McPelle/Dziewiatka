# Realia finansów klubu (łatka 2.1.19)

Jedna reguła dla klubów AI i klubu gracza, w obu trybach (4 kariery). Źródła nie trafiają do UI.

## KROK 0 — źródła (sprawdzone 22.12.2026)

| punkt | źródło | co gra stosuje |
|---|---|---|
| P81 ulga sponsoringowa | ustawa o CIT (Dz.U. 2026 poz. 554) art. 18ee; ustawa o PIT (Dz.U. 2026 poz. 592) art. 26ha; stawki: CIT art. 19 ust. 1, PIT art. 27 ust. 1 i art. 30c ust. 1 | odliczenie 50% kosztów finansowania: klubu z art. 28 ust. 1 ustawy o sporcie (non-profit), stypendium sportowego, imprezy sportowej niebędącej masową; limit — dochód; PIT tylko skala/liniowy |
| P84 prawa medialne | Ekstraklasa SA nie publikuje regulaminu podziału — proporcje z ogłoszonego rozliczenia 2025/26 (pula ok. 301 mln zł: 50% / 33,5% / 14%); 1. Liga — brak zasad | Ekstraklasa: część równa, miejsce w tabeli, ranking historyczny (renoma); 1. Liga — model neutralny: po równo |
| P86 bilety | brak przepisu o cenach | model: elastyczność 0,4 (jak dotychczasowy model gry), mniejsza na derbach i przy formie, większa przy złej pogodzie i niedogodnej porze; 4 strefy cenowe ze średnią ceną = cena bazowa |
| P87 godzina TV | terminarz ligi ze slotami nadawcy (generatorZywegoSwiata/godziny.ts) | model: mnożnik frekwencji wg pory (średnia 1 na slotach ligi), zimowy wieczór słabszy; tylko Ekstraklasa, 1. i 2. Liga |
| P88 kredyt, pożyczka, faktoring | Kodeks cywilny (Dz.U. 2026 poz. 795) art. 359 § 2 i § 2¹; NBP — stopa referencyjna 3,75% od 5.03.2026; Podręcznik licencyjny PZPN dla klubów Ekstraklasy 2026/27 (uchwała VI/133): 12.3.1, 12.3.4, IND.02, 12.15.4, 12.20.2(b) | oprocentowanie ≤ odsetki maksymalne (14,5%); pożyczka podporządkowana i nieoprocentowana liczy się do kapitału; ujemny kapitał bez poprawy o 10% → naruszenie IND.02 → nadzór finansowy (bez automatycznej odmowy licencji) |
| P91 dotacja gminy | ustawa o sporcie (Dz.U. 2026 poz. 95) art. 27–28; ustawa o finansach publicznych (Dz.U. 2025 poz. 1483) art. 251–252; M.P. 2026 poz. 269 (odsetki za zwłokę 10,5%) | dotacja celowa tylko dla klubu non-profit (stowarzyszenie, klub samorządowy); cele z art. 28 ust. 2; zwrot niewykorzystanej części w 15 dni po terminie wykorzystania, po terminie z odsetkami; wydanej niezgodnie z przeznaczeniem — z odsetkami od dnia przekazania |

## Model gry (brak przepisu)

- Forma podatku sponsora wg wielkości firmy (mikro — PIT skala, mała — CIT 9%, średnia i duża — CIT 19%); oszczędność
  podatkowa podnosi górną granicę oferty w negocjacjach (kwota wyjściowa bez zmian).
- Kapitał własny netto = kasa − kredyt − faktoring − oprocentowana pożyczka właściciela (gra nie prowadzi bilansu majątku);
  ocena przy przełomie sezonu dla klubów Ekstraklasy.
- Bank: do 25% rocznego budżetu, marża 3 pkt proc. (+3 przy ujemnej kasie, +2 pod nadzorem), 1–3 sezony, rata
  annuitetowa co kolejkę. Właściciel (inwestor, spółka): do 20% budżetu; zwykła pożyczka na odsetkach ustawowych, 2 sezony.
  Faktor: pozostałe raty praw TV sezonu minus dyskonto (stopa referencyjna + 4 pkt proc. za średni czas do zapłaty).
- Dotacja: umowa na sezon (termin wykorzystania krótszy niż rok budżetowy — art. 251 ust. 3), kwota z planu budżetu;
  koszty kwalifikowane z planu: świadczenia zawodników (stypendia / koszty udziału w zawodach), sztab, obiekt, sędziowie,
  wyjazdy, młodzież, opłaty licencyjne; biuro nie. Brak pieniędzy w terminie → zwrot ze zwłoką 30 dni.
- Konkurs gminy dla klubu gracza (zywySwiat.dotacjaGminy) — tylko klub non-profit, kwota dopisana do umowy dotacji.

## Luki

- Terminy naboru wniosków zależą od uchwał rad gmin — gra nie wybiera konkretnej gminy (wniosek przed sezonem).
- Podręcznik licencyjny 1. Ligi nie był sprawdzany w tej łatce — zasada kapitału stosowana tylko w Ekstraklasie.
- Zdarzenie z wydaniem dotacji niezgodnie z przeznaczeniem — funkcja `wydatekNiezgodny` jest, brak jeszcze decyzji w grze.
- Prawa medialne: pozostałe 2,5% puli Ekstraklasy (premie systemowe) i oglądalność — bez podziału w grze.
