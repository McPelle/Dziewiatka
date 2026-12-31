// Źródła zasad (naszywki, reklamy na strojach, branding lig) — wspólne dla generatorNaszywek, generatorReklamStroju
// i generatorBrandinguLig. Każda reguła w kodzie odwołuje się do klucza z tej tabeli; README pokazuje tabelę z URL.
// Pobrane i przeczytane 3.12.2026 (teksty PDF: scratchpad nasz_src/*.txt). uefa.com nie odpowiada w tej sieci —
// tekst UEFA Equipment Regulations (Edition 2026) pochodzi z załącznika okólnika RFEF nr 81 (pełny tekst angielski).

export interface Zrodlo { tytul: string; url: string; fragment: string }

export const ZRODLA = {
  pmBetclic2526: {
    tytul: "Podręcznik marketingowy PZPN Rozgrywek o Mistrzostwo 1. Ligi, 2. Ligi, 3. Ligi 2025/2026",
    url: "https://pzpn.pl/public/system/files/site_content/635/6842-Podre%CC%A8cznik%20marketingowy%20Betclic%201.%202.%203.%20Liga%202025-2026.pdf",
    fragment: "1. Liga art. 3 ust. 1 b–d (naszywka ligi na zewn. części PRAWEGO rękawka ≤81 cm²; sponsor rozgrywek: przód pod kołnierzykiem ≤96 cm², prawy rękaw pod logotypem ≤64 cm², tył nad nazwiskiem ≤80 cm²); art. 6 ust. 8–29 (numery 1–99, nazwisko nad numerem 5,5–7,5 cm, herb lewa pierś ≤50 cm², reklama przód ≤350 cm², rękaw ≤64 cm², spodenki ≤200 cm², przód max 3 logotypy klubowe, tył max 2, prawa nogawka z numerem bez logotypów, pola ochronne wokół śliniaczka i herbu, logotyp sponsora tytularnego niedozwolony u niepełnoletnich; koszulka okolicznościowa za zgodą PZPN/PLP); 2. i 3. Liga art. 3 (naszywka na prawym rękawie ≤81 cm², śliniak ≤96 cm²); art. 9 (partner betting rights — wyłączność zbierania danych)",
  },
  pmBetclic2425: {
    tytul: "Podręcznik marketingowy PZPN 1., 2., 3. Liga 2024/2025",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/6139-Podr%C4%99cznik%20marketingowy%201%202%203%20Liga%202024.2025.pdf",
    fragment: "art. 3 i art. 6 (te same miejsca i wymiary co 2025/26; bez zakazu dla niepełnoletnich i bez limitu 3+2 logotypów)",
  },
  reg123_2627: {
    tytul: "Regulamin Rozgrywek o Mistrzostwo 1. Ligi, 2. Ligi i 3. Ligi 2026/2027 (Uchwała VI/78 z 14.05.2026)",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/7380-Regulamin%201.%20Ligi%202.%20Ligi%20i%203.%20Ligi%20na%20sezon%202026-2027.pdf",
    fragment: "art. 6 (dwa komplety strojów, stałe numery w 1. Lidze, odesłanie do Uchwały IX/140); art. 20 (Podręcznik Marketingowy PZPN integralną częścią regulaminu)",
  },
  uefaArt10_11: {
    tytul: "UEFA Equipment Regulations 2026 — art. 10 (numery), 11 (nazwiska), 14.04 (herb jubileuszowy), 32 (logo charytatywne), 42.01h (opaska kapitana)",
    url: "https://rfef.es/sites/default/files/pdf/circulares/Circ_81_con_anexos_-_Equipment.pdf",
    fragment: "10.05 numery na przodzie spodenek, dowolna nogawka, 10–15 cm; 11.04 nazwisko jednym kolorem, alfabet łaciński (wielkie i/lub małe litery); 11.06 litery ≤7,5 cm; 14.04 za zgodą UEFA herb jubileuszowy zamiast zwykłego, z literami/liczbami/laurem, łącznie ≤100 cm²; 32.01–32.05 jedno logo charytatywne (organizacja non-profit, apolityczna, bez wynagrodzenia) — kark ≤20 cm², pod numerem ≤100 cm², miejsce sponsora na piersi (łącznie ≤200 cm²) albo lewy rękaw ≤100 cm²; 42.01h opaska kapitana: jedno oznaczenie drużyny ≤50 cm², bez ozdób poza słowem „captain”, UEFA może dostarczyć opaski kampanii",
  },
  ifabPrawo4: {
    tytul: "IFAB — Przepisy gry, Przepis 4 (Ubiór zawodników), pkt 5 Hasła, oświadczenia, wizerunki i reklamy",
    url: "https://www.theifab.com/laws/latest/the-players-equipment/",
    fragment: "Ubiór nie może zawierać haseł, oświadczeń ani wizerunków o charakterze politycznym, religijnym lub osobistym; opaska kapitana — część obowiązkowego ubioru kapitana",
  },
  regEkstra2627: {
    tytul: "Regulamin Rozgrywek Piłkarskich o Mistrzostwo Ekstraklasy 2026/2027 i następne (Uchwała VI/77, sprawozdanie Zarządu PZPN V–VI/2026)",
    url: "https://pzpn.pl/public/system/files/site_content/635/7375-Sprawozdanie%20z%20posiedzenia%20Zarz%C4%85du%20V.2026.pdf",
    fragment: "art. 33.1 (stałe numery 1–99), 33.2 i 35.2 (szczegóły stroju: Regulamin Strojów Meczowych Ekstraklasy S.A. — załącznik nr 2, NIEPUBLIKOWANY), 35.1 (prawa marketingowe — załącznik nr 1)",
  },
  regEkstra2021: {
    tytul: "Regulamin Ekstraklasy 2020/2021",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/3569-Regulamin%20Ekstraklasa%202020.2021.pdf",
    fragment: "art. 33–35 (ta sama konstrukcja: Regulamin Strojów Meczowych jako załącznik); art. 36 Regulamin Fair Play (klasyfikacja na podstawie punktów delegatów, nagroda dla zwycięzcy — bez oznaczenia na stroju)",
  },
  regPP2627: {
    tytul: "Regulamin Pucharu Polski 2026/2027 (Uchwała VI/79 z 14.05.2026)",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/7379-Regulamin%20Pucharu%20Polski%202026-2027.pdf",
    fragment: "prawa marketingowe PZPN i Partnerów/Sponsorów PP — szczegóły w Podręczniku marketingowym (niepublikowany dla PP)",
  },
  pp1213: {
    tytul: "Puchar Polski 2012/2013 — Prawa marketingowe i medialne (PZPN)",
    url: "https://www.pzpn.pl/public/system/files/site_content/691/316-Puchar%20Polski%202012-2013%20-%20Prawa%20marketingowe%20i%20medialne.pdf",
    fragment: "od 1/32 logotyp PP na OBU rękawkach koszulki (7×7 cm, połowa wysokości rękawa); tablica centralna 6×1 m; od 1/4 finału — udostępnienie PZPN wszelkich powierzchni reklamowych stadionu i ścianek sponsorskich",
  },
  uefaEq2026art34: {
    tytul: "UEFA Equipment Regulations (Edition 2026), Article 34 Match-related representations",
    url: "https://rfef.es/sites/default/files/pdf/circulares/Circ_81_con_anexos_-_Equipment.pdf",
    fragment: "34.01 w finałach pucharów klubowych (oraz w meczach eliminacji i turniejów reprezentacji) na koszulce może być opis meczu: data, miasto i oznaczenie obu drużyn; 34.02 na wysokości piersi, ≤50 cm², litery ≤2 cm; 34.03 innych oznaczeń nie wolno bez zgody UEFA",
  },
  uefaEq2026: {
    tytul: "UEFA Equipment Regulations (Edition 2026), zał. do okólnika UEFA nr 36/2026 (okólnik RFEF nr 81)",
    url: "https://rfef.es/sites/default/files/pdf/circulares/Circ_81_con_anexos_-_Equipment.pdf",
    fragment: "art. 7.01c (sleeve free zone: w pucharach klubowych prawy rękaw tylko odznaki UEFA, lewy — sponsor lub logo charytatywne; w reprezentacjach oba rękawy tylko odznaki), 14.03 (herb ≤100 cm²), 22.02 (producent ≤20 cm²), 26.01 (zakaz reklam na spodenkach i getrach), 26.02 (reklama na koszulce tylko w pucharach klubowych), 27.01–27.02 (zakaz tytoniu i mocnego alkoholu >15%, prawo kraju meczu), 28.01–28.04 (max 2 sponsorów: pierś ≤200 cm² — sponsor z rozgrywek krajowych; lewy rękaw ≤100 cm², wys. ≤12 cm), 31.07 (zamiennik zgodny z prawem kraju), 32 (logo charytatywne), 36.01b (kampania UEFA pod odznaką rozgrywek na prawym rękawie), 37.01 (odznaka rozgrywek ≤50 cm² na prawym rękawie), 38 (odznaki wielokrotnych zwycięzców), 39 (odznaki mistrzów — reprezentacje), 40 (Klubowe MŚ — na piersi)",
  },
  stsPzpn2025: {
    tytul: "PZPN, 19.08.2025: „STS Sponsorem Tytularnym Pucharu i Superpucharu Polski” (umowa na 3 sezony)",
    url: "https://pzpn.pl/federacja/aktualnosci/2025-08-19/sts-sponsorem-tytularnym-pucharu-i-superpucharu-polski",
    fragment: "nazwy STS Puchar Polski i STS Superpuchar Polski; odświeżone logotypy trafią na koszulki każdego z klubów grających w Pucharze i Superpucharze Polski (rękawek oraz tzw. śliniak)",
  },
  ucl2627art43: {
    tytul: "Regulations of the UEFA Champions League 2026/27, Article 43 Badges",
    url: "https://rfef.es/sites/default/files/uefa_ucl_2627.pdf",
    fragment: "43.01 odznaka LM od play-offów (nie w eliminacjach), wydanie dla wielokrotnych zwycięzców (3 z rzędu lub 5 razy); 43.02 obrońca nosi odznakę obrońcy zamiast zwykłej; 43.03 obrońca LE — odznaka obrońcy LE (wydanie LM); 43.04 kampania UEFA na prawym rękawie od play-offów",
  },
  uel2627art43: {
    tytul: "Regulations of the UEFA Europa League 2026/27, Article 43 Badges",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-43-Badges-Online",
    fragment: "odznaka LE od fazy ligowej (prawy rękaw), wydanie wielokrotnych zwycięzców; obrońca LK — odznaka obrońcy LK (wydanie LE); kampania UEFA od pierwszego meczu fazy ligowej",
  },
  uecl2627art43: {
    tytul: "Regulations of the UEFA Conference League 2026/27, Article 43 Badges",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-43-Badges-Online",
    fragment: "odznaka LK od fazy ligowej (prawy rękaw), wydanie wielokrotnych zwycięzców; kampania UEFA od pierwszego meczu fazy ligowej",
  },
  unl2627art38: {
    tytul: "Regulations of the UEFA Nations League 2026/27, Article 38 Badges",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27/Article-38-Badges-Online",
    fragment: "38.01 odznaka rozgrywek na prawym rękawie (obrońca — odznaka obrońcy w tym miejscu); 38.02 kampania UEFA na lewym rękawie",
  },
  fundacjaUcl2122: {
    tytul: "Footy Headlines: UEFA Champions League 21-22 sleeve badge (odznaka UEFA Foundation zamiast RESPECT, liczba tytułów na starballu)",
    url: "https://www.footyheadlines.com/2021/05/uefa-champions-league-21-22-sleeve-badge.html",
    fragment: "od 2021/22: odznaka UEFA Foundation pod starballem zamiast RESPECT; liczba triumfów nad starballem; od 2024/25 czarna krawędź odznaki (footyheadlines 2024/05)",
  },
  uefaArt28: {
    tytul: "UEFA Equipment Regulations — Article 28 Sponsor advertising on playing attire (documents.uefa.com)",
    url: "https://documents.uefa.com/r/kAuxpRxKhaqJDwAnTtB4CQ/jT6ByA7x9dsfPye5Rz1z6w",
    fragment: "do dwóch sponsorów: pierś i lewy rękaw",
  },
  uefaArt37: {
    tytul: "UEFA Equipment Regulations — Article 37 UEFA competition badges (documents.uefa.com)",
    url: "https://documents.uefa.com/r/kAuxpRxKhaqJDwAnTtB4CQ/H6Lr3fHkePgPqFNJTq91pw",
    fragment: "odznaka rozgrywek wyśrodkowana na prawym rękawie, ≤50 cm²",
  },
  ix140: {
    tytul: "Uchwała IX/140 Zarządu PZPN o organizacji rozgrywek w piłkę nożną",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/2337-Organziacja%20rozgrywek%20w%20pi%C5%82k%C4%99%20no%C5%BCn%C4%85.pdf",
    fragment: "ponumerowane koszulki, kolizja barw (gość zmienia), bramkarz w odmiennym kolorze — brak przepisów o reklamach i naszywkach na strojach (ligi ZPN)",
  },
  futsalStroje2014: {
    tytul: "Regulamin strojów Futsal Ekstraklasy 2014/15 (PZPN/FE) — analogia dla gwiazdek mistrza",
    url: "https://www.futsalekstraklasa.pl/uploads/stroje2014.pdf",
    fragment: "kluby z tytułami mistrza Polski mogą umieścić gwiazdki oznaczające liczbę tytułów",
  },
  uwtpa: {
    tytul: "Ustawa o wychowaniu w trzeźwości i przeciwdziałaniu alkoholizmowi (t.j. Dz.U. 2023 poz. 2151), art. 13¹",
    url: "https://api.sejm.gov.pl/eli/acts/DU/2023/2151/text.pdf",
    fragment: "art. 13¹ ust. 1 (zakaz reklamy napojów alkoholowych z wyjątkiem piwa), ust. 6 (zakaz informowania o sponsorowaniu imprez sportowych przez producentów/dystrybutorów alkoholu — kluby pokazują marki piwa wyłącznie jako 0,0%)",
  },
  tyton: {
    tytul: "Ustawa o ochronie zdrowia przed następstwami używania tytoniu i wyrobów tytoniowych, art. 8",
    url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19960100055",
    fragment: "zakaz reklamy i promocji wyrobów tytoniowych oraz sponsorowania przez producentów",
  },
  hazard: {
    tytul: "Ustawa o grach hazardowych, art. 29 i 29a",
    url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20092011540",
    fragment: "zakaz reklamy gier hazardowych; sponsorowanie przez podmioty z zezwoleniem na zakłady wzajemne dozwolone (informowanie o sponsorowaniu) — w grze wszyscy bukmacherzy są legalni (fikcyjni)",
  },
  unlArt55: {
    tytul: "Regulamin Ligi Narodów UEFA 2022/23, art. 55 (odznaki) — obrońca tytułu nosi odznakę obrońcy zamiast odznaki rozgrywek",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2022/23/Article-55-Badges-Online",
    fragment: "odznaka rozgrywek na prawym rękawie; aktualny zwycięzca — odznaka obrońcy tytułu w środku strefy wolnej prawego rękawa",
  },
  euroArt59: {
    tytul: "Regulamin UEFA EURO 2022–24, art. 59 (odznaki) — odznaka turnieju na prawym, odznaka kampanii UEFA na lewym rękawie",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Football-Championship-2022-24/Article-59-Badges-Online",
    fragment: "odznaka rozgrywek — strefa wolna prawego rękawa; odznaka kampanii UEFA — strefa wolna lewego rękawa",
  },
  uefaU19Art39: {
    tytul: "Regulamin ME U-19 UEFA 2026/27, art. 39 (odznaki)",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Under-19-Championship-2026/27/Article-39-Badges-Online",
    fragment: "odznaka rozgrywek młodzieżowych UEFA na rękawie (gdy dostarczy UEFA)",
  },
  uefaArt38_2018: {
    tytul: "UEFA Equipment Regulations 2018, art. 38 — odznaki obrońcy tytułu i wielokrotnego zwycięzcy",
    url: "https://ffm.mk/media/files/20180719_Equipment-regulations-2018-en-final.pdf",
    fragment: "titleholder badge (obrońca trofeum) i multiple-winner badge (odznaka honorowa — 5 triumfów albo 3 z rzędu) zamiast zwykłej odznaki rozgrywek",
  },
  fifaChampionsBadge: {
    tytul: "FIFA Champions Badge (Wikipedia; komunikat FIFA o FCWC 2025 — odznaka zwycięzcy noszona 4 lata)",
    url: "https://en.wikipedia.org/wiki/FIFA_Champions_Badge",
    fragment: "zwycięzca MŚ / Klubowych MŚ nosi złotą odznakę mistrza świata na koszulkach pierwszej drużyny od dnia tytułu do finału następnej edycji; Chelsea (KMŚ 2025) do 2029 — https://inside.fifa.com/en/news/world-champions-badge-monogram-4-years-psg-chelsea-fcwc25",
  },
  fifaEq2021: {
    tytul: "FIFA Equipment Regulations 2021 — gwiazdki mistrza świata nad herbem, odznaki rozgrywek FIFA",
    url: "https://digitalhub.fifa.com/m/7474d3addab97747/original/FIFA-Equipment-Regulations_2021_EN.pdf",
    fragment: "gwiazdy (tytuły MŚ) nad emblematem federacji; odznaka turnieju FIFA na rękawie; reklamy zakazane",
  },
  uefaDomestic33: {
    tytul: "UEFA Equipment Regulations 2026, art. 33 (tytuły krajowe i gwiazdki)",
    url: "https://documents.uefa.com/r/kAuxpRxKhaqJDwAnTtB4CQ/usd2D5aNzPd6y2PaYCCHDQ",
    fragment: "gwiazdki i oznaczenia tytułów dopuszczalne nad herbem (np. Urugwaj — 4 gwiazdki: 2 MŚ + 2 IO, zwyczaj federacji)",
  },
  pkoEkstra2627: {
    tytul: "PKO Bank Polski — komunikat 5.11.2026 (karty Ekstraklasy na 100-lecie rozgrywek); 2026–27 Ekstraklasa (Wikipedia)",
    url: "https://www.pkobp.pl/media/aktualnosci/promocja-i-csr/pko-bank-polski-z-nowymi-kartami-ekstraklasy-wyjatkowy-wizerunek-karty-na-100-lecie-rozgrywek",
    fragment: "„PKO Bank Polski, partner tytularny rozgrywek PKO Bank Polski Ekstraklasy” … „w PKO Bank Polski Ekstraklasie w sezonie 2026/2027”; LOTTO — partner tytularny tylko do 2018/19 (od 2019/20 PKO), potem partner główny",
  },
  lottoEkstra2627: {
    tytul: "Koszulki klubów Ekstraklasy 2026/27 — zdjęcia (Flashscore.pl); PKO Bank Polski i LOTTO z Ekstraklasą (komunikat ligi)",
    url: "https://www.flashscore.pl/wiadomosci/wszystkie-koszulki-klubow-ekstraklasy-sezon-2026-27/b1Vw1eZO/",
    fragment: "zdjęcia: GKS Katowice, Śląsk, Cracovia — znak LOTTO na środku piersi, między producentem a herbem, w jednym kolorze nadruku; komunikat (ekstraklasa.org): PKO sponsor tytularny, LOTTO partner główny, „logos will also be displayed on the football kit shirts of the players of the league”",
  },
  wikiEkstra: {
    tytul: "2025–26 Ekstraklasa (Wikipedia) — sponsor tytularny PKO BP, naszywka ligi na prawym rękawie (zdjęcia meczowe)",
    url: "https://en.wikipedia.org/wiki/2025%E2%80%9326_Ekstraklasa",
    fragment: "praktyka: logo Ekstraklasy na prawym rękawie wszystkich klubów; złota wersja naszywki dla aktualnego mistrza",
  },
  usc2026art30: {
    tytul: "Regulations of the UEFA Super Cup 2026, Article 30 Badges (paczka P3)",
    url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Super-Cup-2026/Article-30-Badges-Online",
    fragment: "30.01 obrońca LM — odznaka obrońcy LM (albo wielokrotnego zwycięzcy), obrońca LE — odznaka obrońcy LE, na wolnej strefie prawego rękawa; 30.02 odznaka kampanii UEFA także na prawym rękawie",
  },
  uclDebiut2627: {
    tytul: "uefa.com — UEFA Champions League debut patch to be introduced for 2026/27 season (paczka P3)",
    url: "https://www.uefa.com/uefachampionsleague/news/02a9-217e9add282d-5915750f4f97-1000--uefa-champions-league-debut-patch-to-be-introduced-for-202627-season/",
    fragment: "niebieski element „debiut” w odznace Starball na rękawie przy pierwszym występie zawodnika w LM (także z ławki), od 1. kolejki 2026/27; po meczu odpinany, zawodnik nie nosi go ponownie",
  },
} satisfies Record<string, Zrodlo>;

export type KluczZrodla = keyof typeof ZRODLA;
export const zrodlo = (k: KluczZrodla): string => `${ZRODLA[k].tytul} — ${ZRODLA[k].url}`;
