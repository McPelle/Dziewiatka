# Smaczki B (łatka 2.0.6, część B) — punkty 16–30

Jeden silnik dla kariery menedżera (kadra i akademia klubu gracza) i kariery zawodnika (postać gracza).
Hak: `engine/dzien.ts` → `smaczkiBDnia(s)` (po świecie reprezentacji); kariera zawodnika tylko odbiera wpisy
(`odbierzNoweB`) do raportu dnia. Kto decyduje — `decydujeGracz` (moduł rozgłosu 2.0.4): postać gracza decyduje sama,
pozostali zawodnicy — AI zawodnika (te same funkcje). Teksty: system rozmów `zyciePilkarza` (generatorRozmow).
UI: `ui/smaczkiB/PanelZycia.tsx` — część „Wokół piłki” wspólnej zakładki „Życie” (`ui/smaczki/PanelZycia.tsx`: `ZycieZawodnika` w karierze
zawodnika, `ZycieIHala` w profilu u menedżera); „Hala i plaża” — `ui/futsalPlaza/PanelHaliPlazy.tsx` (osobna zakładka).

| Pkt | Moduł | Co robi |
|----|-------|---------|
| 16 | `oboz.ts` | obóz klubu z perspektywy zawodnika: pokój i współlokator (relacje), dzień zgrupowania, integracja, kary do kasy drużyny, archiwum; w karierze zawodnika obóz klubu wybiera AI z tej samej listy ośrodków (COS OPO Wałcz, Spała, Zakopane, Szklarska Poręba, Cetniewo i inne) |
| 17 | `trener.ts` | trener personalny (specjalizacje, koszt z portfela, sesje 1–3×/tydz., przyrost umiejętności przez `rozwinUmiejetnosc`, prewencja, konflikt ze sztabem, przeciążenie) |
| 18 | `kursy.ts` | kurs PZPN w trakcie gry (zjazdy w soboty, nieobecności przez mecze, przedłużenie, egzamin) — licencje przechodzą do `koniecKariery` (`rozpocznijPoKarierze`), progi z `koniecKariery/sciezki` (bez duplikatu) |
| 19 | `kalendarz.ts` | dni wolne (z Wigilią od 2025 r., Wielkanoc ruchoma), majówka, Wszystkich Świętych, plan przerwy zimowej (rozpiska / odpoczynek / halówka / aktywny) |
| 20 | `podatki.ts` | ZUS, zdrowotna, zaliczka PIT, ulga dla młodych, 30-krotność, formy (zlecenie, etat, działalność), zeznanie w kwietniu (zwrot / dopłata) |
| 21 | `kadryWoj.ts` | kadry ZPN: U-13 (Puchar im. K. Górskiego), U-15 (4 grupy, turnieje), 16–19 (konsultacje — model), ranking w województwie |
| 22 | `dyscyplina.ts` | ostrzeżenie przed pauzą, pauza, orzeczenia organów (generatorDyscypliny), wezwanie, kara wewnętrzna, wniosek o odwołanie |
| 23 | `testy.ts` | testy na starcie okresu (beep → VO2max wg Légera, Yo-Yo, sprint, CMJ, tkanka tłuszczowa), normy, retest po 6 tygodniach |
| 24 | `wyjazdy.ts` | plan wyjazdu klubu (km z `data/miasta`, transport wg szczebla, nocleg, zbiórka, posiłek, zmęczenie), miejsce w autokarze |
| 25 | `oferty.ts` | transfer vs wypożyczenie z perspektywy piłkarza: rola w nowym klubie, szansa gry, ekwiwalent, kroki w Extranecie (oferty z `engine/kontrakty` 2.0.2) |
| 26 | `boisko.ts` | pogoda i murawa (engine/pogoda), przełożenia (zaległe mecze), walkower, trening na zmarzniętym boisku |
| 27 | `sponsorzy.ts` | lokalni sponsorzy osobiści (fikcyjne firmy: piekarnia, warsztat, siłownia, bistro…), barter, obowiązki, zerwanie |
| 28 | `rytualy.ts` | przesądy (do 3), wiara rośnie po zwycięstwach, wykonany rytuał = impuls pewności, złamany (wyjazd z noclegiem) = presja |
| 29 | `szatnia.ts` | grupy w szatni (z relacji), konflikty par (przeprosić / postawić się / kara), kasa drużyny na Wigilię i koniec sezonu |
| 30 | `po35.ts` | propozycje 35+: oldboje, halówka, plażówka, grupa dzieci (wymaga licencji z pkt 18), praca w klubie → ścieżka „rekreacja” w `koniecKariery` |

## Źródła (tylko w kodzie, pola `zrodlo` w `zasady.ts`; gracz ich nie widzi)
- ustawa o dniach wolnych od pracy (Wigilia wolna od 2025 r.), ustawa o PIT (skala 12/32%, kwota zmniejszająca 3600 zł,
  ulga dla młodych 85 528 zł, KUP), ustawa o systemie ubezpieczeń społecznych (stawki, 30-krotność 282 600 zł w 2026),
  płaca minimalna 2026: 4806 zł.
- PZPN: rozgrywki reprezentacji WZPN U-15 2025/26 (grupy, terminy turniejów), Puchar im. K. Górskiego (U-13),
  Regulamin Dyscyplinarny PZPN (przez `generatorDyscypliny`), uchwała o licencjach trenerskich (przez `koniecKariery`).
- COS: ośrodki przygotowań olimpijskich (lista z `generatorOkresuPrzygotowawczego/osrodki.ts`).
- Literatura: Léger 1988 (VO2max z testu wahadłowego), Bangsbo 2008 (Yo-Yo), Damisch 2010 (przesądy a pewność siebie).

## Luki (model gry)
- ZUS przedsiębiorcy i minimum składki zdrowotnej 2026 — wartości przybliżone (komunikaty ZUS nieprzeczytane w całości).
- Regulaminy kadr wojewódzkich U-16–U-19 2026/27 nieznalezione — konsultacje modelowe; terminy U-15 2026/27
  przyjęte wg wzoru 2025/26.
- Plany kursów trenerskich ZPN 2026/27 nieprzeczytane — rytm zjazdów modelowy.
- Regulaminy wewnętrzne drużyn (kary, kasa), zapisy sponsorskie, przesądy, konflikty — zwyczaj, nie przepis.
- Wielkość efektu rytuałów i trenera personalnego — model.
