// Zdania duetu komentatorów (K1): kwestie EKSPERTA (ocena, taktyka, spór, humor, rodowód) i kwestie sprawozdawcy w rozmowie
// (pytanie do eksperta, zgoda, spór) oraz warianty zależne od charakteru (krzyk przy golu, sympatia do gospodarzy).
// Zasady jak w frazy.ts: zdania oryginalne, krótkie (napis ≤ 70 znaków), te same pola ({k}, {kD}, {d}, {dD}, {r}, {rD}, {rS},
// {gk}, {w}…). Liczby wyłącznie z silnika (wynik, minuta). Oceny eksperta to OPINIE postaci, nie fakty o przepisach;
// wnioski („częściej pod bramką”) wyłącznie z policzonych zdarzeń meczu (komentator.ts: przewaga).
// K6 rozbuduje to do tysięcy wariantów z odmianą. Kategorie i pola zostają.

export const FRAZY_DUETU = {
  // ——— sprawozdawca: warianty z charakteru ———
  golKrzyk: ["GOOOL! {k}! Co za chwila!", "Jest, jest, JEST! {k}!", "GOL! {k} i stadion eksploduje!", "{k}! Trafia! Niewiarygodne!"],
  golSwoi: ["Jest gol dla gospodarzy! {k}!", "Gospodarze trafiają! {k}!", "Bramka dla gospodarzy! Strzela {k}!"],
  golGosciChlodno: ["Gol dla gości. Trafia {k}.", "Goście zdobywają bramkę, strzelec: {k}.", "Bramka dla {dD}, {k} skuteczny."],
  // ——— sprawozdawca w rozmowie ———
  sPytanie: ["Co na to nasz ekspert?", "Jak to wygląda z boku?", "Ekspert przy mikrofonie — słuchamy.", "Jak oceniasz to, co widzimy?", "Twoim zdaniem, kto ma przewagę?"],
  sZgoda: ["Trudno się nie zgodzić.", "Dokładnie tak.", "Święte słowa.", "Podpisuję się pod tym.", "Tak, to było widać."],
  sSpor: ["Mam co do tego wątpliwości.", "Ja widziałem to inaczej.", "Zobaczymy, czy masz rację.", "Tu się akurat nie zgodzę."],
  // ——— ekspert: gol ———
  eGol: [
    "Tak się wykańcza akcje.", "Zimna krew pod bramką.", "Spokój przy strzale, to robi różnicę.", "Bramkarz nie miał tu nic do powiedzenia.",
    "Dobre wejście w pole karne i precyzja.", "Na to pracuje się na treningach.", "Właśnie po to grają ofensywnie.",
  ],
  eGolEmocja: ["No to jest to! Brawo, {k}!", "Aż wstałem z krzesła!", "Fantastyczna bramka, fantastyczna!", "Ależ to było dobre!"],
  eGolTaktyka: [
    "Zobaczcie, jak rozjechała się linia obrony.", "Obrona {rD} za daleko od siebie.", "Jedno podanie między liniami i po sprawie.",
    "Za mało ludzi w polu karnym {rD}.", "Krycie strefą tu nie zadziałało.",
  ],
  eGolGlowka: ["Świetne wyczucie w powietrzu.", "{k} wygrał pozycję przy dośrodkowaniu.", "Obrońcy zostali w blokach przy dośrodkowaniu."],
  eGolDaleko: ["Z takiej odległości mało kto by się odważył.", "Strzał z dystansu, technika najwyższej próby.", "To się nazywa uderzenie!"],
  eGolKarny: ["Spokojnie, bez nerwów, tak się strzela karne.", "Pewny strzał z jedenastu metrów.", "Bramkarz wyczuty, wszystko jasne."],
  eGolKrytyka: ["Tu obrona {rD} musi sobie zadać pytania.", "Za dużo miejsca dostał {k}.", "To jest błąd w kryciu, nie ma co ukrywać.", "Tak tanio nie można tracić goli."],
  eGolBramkarz: ["Z bramkarskiej perspektywy: tu {gk} nie miał szans.", "Z perspektywy bramki — nie do obrony.", "Bramkarz nic tu nie zrobi, za blisko."],
  // ——— ekspert: parada, pudło, słupek ———
  eObrona: ["Świetny refleks.", "Bramkarz dobrze ustawiony, to połowa sukcesu.", "{gk} trzyma {rS} w grze.", "Pewne ręce, nic dodać."],
  eObronaBramkarz: ["Z bramkarskiej perspektywy: taka parada to klasa.", "Tego nie da się wytrenować, to instynkt.", "Piękna interwencja, czysta bramkarska szkoła."],
  ePudlo: ["Trzeba było spokojniej.", "Dobra decyzja, gorsze wykonanie.", "Pozycja była, zabrakło precyzji.", "Szkoda, było blisko."],
  ePudloKrytyka: ["Takie sytuacje trzeba zamieniać na gole.", "Na tym poziomie to musi być bramka.", "{k} powinien to lepiej rozegrać.", "To się może zemścić."],
  eSlupek: ["Centymetry! Dosłownie centymetry.", "Pech, bo strzał był bardzo dobry.", "Słupek dziś po stronie {rD}.", "Z takich uderzeń w końcu wpadają gole."],
  // ——— ekspert: kartki, karny, faul ———
  eKartka: ["Kartka słuszna, to było nierozważne.", "Sędzia nie miał wyboru.", "Zasłużona kartka.", "{k} musi teraz uważać na każde wejście."],
  eKartkaSpor: ["Moim zdaniem sędzia przesadził.", "Kartka? Moim zdaniem za surowo.", "Surowo, bardzo surowo."],
  eCzerwona: ["To zmienia cały mecz.", "{d} w osłabieniu, trener musi reagować.", "Teraz każdy metr będzie kosztował więcej sił."],
  eKarny: ["Wielka odpowiedzialność dla strzelca.", "Teraz pojedynek nerwów.", "Zobaczymy, kto podejdzie do piłki."],
  eFaul: ["Za późno wszedł w nogi.", "Niepotrzebne przewinienie.", "Tu trzeba było odpuścić."],
  // ——— ekspert: cisza, rozmowa ———
  eCisza: [
    "Kluczowa będzie walka w środku pola.", "W takim meczu decydować mogą stałe fragmenty.", "Ważne, żeby nie tracić piłki w środku pola.",
    "Trener na ławce na pewno już coś notuje.", "Kto pierwszy popełni błąd, ten może przegrać.", "Cierpliwość będzie tu w cenie.",
  ],
  eCiszaTaktyka: [
    "Zwróćcie uwagę na ustawienie bocznych obrońców.", "Pressing wysoko, ale z tyłu robi się sporo miejsca.", "Brakuje mi tu gry na jeden kontakt.",
    "Linie są blisko siebie, trudno znaleźć wolne pole.", "Drugie piłki — tam to się rozstrzyga.",
  ],
  eCiszaHumor: [
    "Mieć tyle sił co oni, to by było coś.", "Kawa w termosie się kończy, a mecz dopiero się rozkręca.",
    "Mój trener powiedziałby, że to bieganie dla zdrowia.", "Ja w ich wieku też dużo myślałem o piłce. Głównie po meczu.",
  ],
  eCiszaDerby: ["Derby rządzą się swoimi prawami.", "W derbach forma z tabeli nie ma znaczenia.", "Tu się gra też dla kibiców, każdy to czuje."],
  ePrzewaga: ["{d} wyraźnie częściej pod bramką rywala.", "Inicjatywa jest po stronie {dD}.", "Więcej z gry ma {d}, to widać."],
  eOdpowiedz: [
    "Na razie przewagi nie widzę, gra jest wyrównana.", "Trudno wskazać faworyta, obie strony ostrożne.", "Wyrównany mecz, czekam na pierwszy błąd.",
    "Jeszcze nikt nie przejął inicjatywy.", "Szanse rozkładają się po równo, to może się zmienić w każdej chwili.", "Obie drużyny szukają swojej drogi do bramki.",
  ],
  eRiposta: ["Zostanę przy swoim.", "Powtórka pokaże, kto ma rację.", "Jeszcze do tego wrócimy."],
  // ——— ekspert: przerwa i koniec (liczby tylko z silnika: wynik) ———
  ePrzerwa: ["Pierwsza połowa za nami, {w}. W szatni będzie o czym rozmawiać.", "Do przerwy {w}. Trenerzy mają chwilę na poprawki.", "Przy {w} wszystko jeszcze możliwe."],
  ePrzerwaPrzewaga: ["W tej połowie przewaga po stronie {dD}.", "Więcej sytuacji po stronie {dD}, zobaczymy po przerwie."],
  eKoniec: ["To był mecz z charakterem.", "Dziękuję, było co komentować.", "Mecz, o którym się jeszcze porozmawia."],
  eKoniecZasluzone: ["Zwycięstwo {dD} zasłużone, więcej sytuacji.", "{d} to dziś lepsza drużyna i wynik to pokazuje."],
  eKoniecRemis: ["Podział punktów, po takim meczu chyba sprawiedliwy.", "Remis, który obie strony muszą zaakceptować."],
  // ——— K5: mecze wyróżnione (najlepszy duet grupy); tylko to, co wynika z kryterium (derby z danych gry, czołówka tabeli z silnika) ———
  zap_hit: ["Hit kolejki! Mecz {dD} {zR}, obie drużyny w czołówce tabeli.", "Spotkanie czołówki tabeli — {d} kontra {r}.", "Mecz na szczycie: rywalizacja {dD} {zR}."],
  zap_derby: ["Derby! Mecz {dD} {zR}, emocje gwarantowane.", "Witamy na derbach! Rywalizacja {dD} {zR}.", "Derbowe emocje: dziś mecz {dD} {zR}."],
  // ——— K3/K4: pamięć, typy i kariera eksperta (liczby tylko z zapisu meczów i z silnika) ———
  eBylyKlub: ["Grałem kiedyś w barwach {dD}. To dla mnie wyjątkowy mecz.", "Barwy {dD} nosiłem przez lata, serce bije mocniej."],
  ePamiec: ["Ostatni nasz mecz tych drużyn: {wp} dla {dD}.", "Pamiętam poprzednie spotkanie: {wp} dla {dD}."],
  ePamiecRemis: ["Ostatni nasz mecz tych drużyn skończył się remisem {wp}.", "Pamiętam poprzednie spotkanie: remis {wp}."],
  sLicznik: ["Komentujemy mecz {dD} już {n}. raz.", "To nasz {n}. mecz z udziałem {dD}."],
  eTyp: ["Mój typ na koniec: wygra {d}.", "Stawiam na zwycięstwo {dD}, tak to widzę po przerwie."],
  eTypRemis: ["Mój typ na koniec: remis.", "Po tej połowie stawiam na podział punktów."],
  eTypOk: ["Mój typ z przerwy się sprawdził.", "Typ z przerwy trafiony, to cieszy."],
  eTypZle: ["Tym razem mój typ się nie sprawdził.", "Pomyliłem się w przerwie, przyznaję."],
  eTypy: ["W tym sezonie trafiłem {t} z {n} typów.", "Moje typy w tym sezonie: {t} trafionych na {n}."],
  // ——— K7: kontekst z danych gry (duet/kontekst.ts: tabela, forma, serie, rewanż, nowi, kariera gracza, taktyka) — liczby z pól silnika ———
  kLider: ["Na czele tabeli: {d}.", "Gra lider tabeli — {d}.", "{d} prowadzi w tabeli tej ligi.", "Lider ligi, czyli {d}, na boisku."],
  kOstatni: ["{d} na ostatnim miejscu w tabeli.", "Ostatnie miejsce w tabeli zajmuje {d}.", "Dla {dD} to trudny czas — ostatnie miejsce w tabeli."],
  kTabela: ["Miejsce {dD} w tabeli: {m}.", "W tabeli {d} na {m}. miejscu.", "Przed meczem {d} na {m}. pozycji w tabeli."],
  kFormaDobra: ["Wygrane {dD} w ostatnich pięciu meczach: {n}.", "Forma {dD} robi wrażenie — {n} wygranych w pięciu ostatnich meczach."],
  kFormaZla: ["Porażki {dD} w ostatnich pięciu meczach: {n}.", "Słaba forma {dD}: {n} przegranych w pięciu ostatnich meczach."],
  kSeriaW: ["Seria zwycięstw {dD}: {n} z rzędu.", "Wygrane {dD} z rzędu: {n}. Czy seria potrwa?"],
  kSeriaBez: ["Mecze {dD} bez porażki z rzędu: {n}.", "Seria bez porażki {dD} trwa: {n} meczów."],
  kSeriaP: ["Porażki {dD} z rzędu: {n}. Trzeba to przełamać.", "Seria porażek {dD}: {n} z rzędu."],
  kSeriaBezW: ["Mecze {dD} bez zwycięstwa z rzędu: {n}.", "Na wygraną {dD} czeka już od {n} meczów."],
  kRewanz: ["W pierwszym meczu tego sezonu {wp} dla {dD}.", "Jesienią {wp} dla {dD}. Dziś rewanż."],
  kRewanzRemis: ["W pierwszym meczu tego sezonu remis {wp}.", "Jesienią remis {wp}. Dziś rewanż."],
  kNowy: ["{k} w barwach {dD} od tego sezonu.", "W kadrze {dD} nabytek tego sezonu: {k}.", "Nabytek tego sezonu w {dN}: {k}."],
  kGracz: ["Bilans {kD} w tym sezonie: mecze {n}, gole {t}.", "Patrzymy na {kB}: w tym sezonie mecze {n}, bramki {t}."],
  kTaktyka: ["{d} w ustawieniu {f}.", "Ustawienie {dD} na dziś: {f}.", "Trener {dD} wybrał ustawienie {f}."],
  kStyl: ["Plan {dD}: {f}.", "Widać pomysł trenera {dD} — {f}."],
  // ——— K9: puchary i kadry (runda i dwumecz z silnika; Superpuchar — regulamin PZPN, źródło w zrodla.ts) ———
  pRunda: ["Gramy: {f}.", "Pucharowa runda: {f}. Przegrany odpada.", "Puchar, {f} — jeden mecz o awans."],
  pFinal: ["Finał! Gra o trofeum.", "Finał pucharu — wygrany bierze wszystko."],
  pSuperpuchar: ["Superpuchar Polski: mistrz Polski kontra zdobywca Pucharu Polski.", "W Superpucharze przy remisie od razu rzuty karne."],
  pDwumeczPierwszy: ["To pierwszy mecz dwumeczu, rozstrzygnięcie w rewanżu.", "Pierwszy mecz dwumeczu — remis tu nikogo nie skreśla."],
  pDwumeczRewanz: ["Rewanż: w pierwszym meczu {wp} dla {dD}.", "Przed rewanżem przewaga {dD}: {wp} z pierwszego meczu."],
  pDwumeczRewanzRemis: ["Rewanż: pierwszy mecz zakończył się remisem {wp}.", "Po pierwszym meczu remis {wp}, wszystko otwarte."],
  pDwumecz: ["W dwumeczu {wd} dla {dD}.", "Stan dwumeczu: {wd} dla {dD}."],
  pDwumeczRemis: ["W dwumeczu remis {wd}.", "Dwumecz na remis: {wd}."],
  // ——— K10: studio (profil z oprawą „studio”): liczby tylko z policzonych zdarzeń silnika ———
  sStudioPrzerwa: ["Liczby po pierwszej połowie: strzały {sd}:{sg}, celne {cd}:{cg}.", "Statystyki połowy — strzały {sd}:{sg}, w tym celne {cd}:{cg}."],
  sStudioKoniec: ["Statystyki meczu: strzały {sd}:{sg}, celne {cd}:{cg}, rożne {rd}:{rg}.", "Po meczu w liczbach: strzały {sd}:{sg}, rzuty rożne {rd}:{rg}."],
  eBohater: ["Bohater meczu? Dla mnie {k} — bramki: {n}.", "Zawodnik meczu: {k}, gole: {n}."],
  eBohaterJedyny: ["Bohater meczu: {k}, autor jedynej bramki.", "Jedna bramka, jeden bohater — {k}."],
  eKluczowyMoment: ["Kluczowy moment: gol w {m}. minucie — od niego prowadzenie {dD} do końca.", "Mecz ustawił gol z {m}. minuty — od tej chwili prowadzenie {dD}."],
  // ——— K13: trybuny (tylko gdy scenariusz dźwięku trybun ma tę reakcję) ———
  tWybuch: ["Stadion eksploduje!", "Co się dzieje na trybunach! Kibice {dD} oszaleli.", "Trybuny wstały z miejsc!"],
  tWybuchDerby: ["W derbach taki gol smakuje podwójnie — trybuny szaleją!", "Derby i taki wybuch radości na trybunach!"],
  tZawod: ["Pomruk zawodu na trybunach gospodarzy.", "Gol {dD} i niezadowolenie na trybunach gospodarzy.", "Kibice gospodarzy nie kryją zawodu."],
  tGwizdy: ["Gwizdy z trybun na przerwę — kibice {dD} oczekują więcej.", "Gospodarze schodzą przy gwizdach własnych kibiców."],
  // ——— K14: hala i plaża (Futsal / Beach Soccer Laws of the Game 2025/26, BSWW — źródła w zrodla.ts) ———
  fFaul5: ["Piąty faul {dD} w tej połowie. Kolejny to rzut z 10 metrów.", "{d}: pięć fauli w połowie. Następny — rzut z 10 metrów."],
  fFaul6: ["{n}. faul {dD} w połowie — rzut z 10 metrów, bez muru.", "Faul akumulowany numer {n}. Rzut z 10 metrów, bez muru."],
  // 2.1.24 (sesja 3): faul od 6. w górę, gdy scena NIE gra rzutu z tej minuty — tylko to, co widać (bez zapowiedzi rzutu)
  fFaul6Bez: ["{n}. faul {dD} w tej połowie.", "Faul akumulowany numer {n} — {d}."],
  // 2.1.23: mecz hali i plaży w scenie 3D — tercje plaży, przerwa na żądanie i osłabienie po czerwonej kartce
  plKoniecTercji: ["Koniec {t} tercji, na tablicy {w}.", "Gwizdek na koniec {t} tercji. Jest {w}.", "{w} po {t} tercji."],
  plTercja: ["Zaczynamy {t} tercję przy wyniku {w}.", "Piłka w grze, {t} tercja rozpoczęta.", "Wracamy na piasek, {t} tercja, {w}."],
  ePlTercja: ["Po {t} tercji {w}. Na piasku wynik zmienia się błyskawicznie.", "{w}, ale na plaży jedna akcja potrafi wszystko odwrócić.", "Tempo wysokie, a do końca jeszcze sporo grania."],
  ePlPrzewaga: ["W tej tercji więcej z gry miała drużyna {dD}.", "Więcej sytuacji po stronie {dD} w tej części meczu."],
  fTimeout: ["Przerwa na żądanie dla {dD}. Minuta na wskazówki.", "Prośba {dD} o przerwę na żądanie.", "Czas dla {dD}, trener zbiera zawodników."],
  eTimeout: ["Dobry moment na przerwę, trzeba było wybić rywala z rytmu.", "Trener coś zauważył, zobaczymy zmianę ustawienia.", "Ta minuta może zmienić obraz gry."],
  fOslabienie: ["Osłabienie {dD}: dwie minuty albo do straconego gola.", "Dwie minuty w czwórkę dla {dD}, chyba że straci gola."],
  plOslabienie: ["Osłabienie {dD}: po dwóch minutach wejdzie rezerwowy.", "Dwie minuty w czwórkę dla {dD}, potem wejdzie rezerwowy."],
  plRemis: ["Remis, a na piasku remisów nie ma. Dogrywka: trzy minuty.", "Remis! Teraz dogrywka trzy minuty, a potem rzuty karne."],
  // ——— reprezentacje: fakty ze stanu gry (generatorReprezentacji); stawka z zasad rozgrywek (regulaminy UEFA) ———
  kKadraLN: ["Przed nami {f}.", "To mecz o punkty: {f}."],
  kKadraEl: ["Przed nami {f}.", "{f}. Punkty na wagę awansu."],
  kKadraBaraz: ["Przed nami {f}. Tu nie ma miejsca na błąd.", "{f} — mecz o wszystko."],
  kKadraTurniej: ["Przed nami {f}.", "Wielki turniej — {f}."],
  kKadraTow: ["Mecz towarzyski — czas na sprawdzenie nowych rozwiązań.", "Towarzysko, ale z orłem na piersi gra się zawsze o coś."],
  kKadraMlodziez: ["Gra {f} — to przyszłość reprezentacji.", "Mecz kadry młodzieżowej: {f}."],
  kKadraTabela: ["Przed meczem {d} jest {m}. w grupie, punkty: {n}.", "W tabeli grupy {d} na {m}. miejscu z dorobkiem {n} pkt."],
  kKadraStawka: ["Stawka: {f}.", "Zasady grupy — {f}."],
  kKadraRanking: ["W rankingu FIFA {d} zajmuje {m}. miejsce.", "{d} jest {m}. w rankingu FIFA."],
  kDebiut: ["{k} debiutuje w reprezentacji!", "Debiut {kD} w kadrze — wielka chwila dla zawodnika."],
  kJubileusz: ["{k} rozgrywa dziś {n}. mecz w reprezentacji.", "Jubileusz: {n}. występ {kD} z orłem na piersi."],
  kKadraNowi: ["Na tym zgrupowaniu nowych zawodników bez występu w kadrze: {n}.", "Selekcjoner dał szansę nowym — bez występu w kadrze było ich {n}."],
  kKapitan: ["W ostatnim meczu kadry opaskę kapitana nosił {k}.", "{k} był kapitanem w poprzednim meczu kadry."],
  // ——— K8: przepisy (IFAB Przepisy Gry, protokół VAR; źródła w zrodla.ts) — ekspert wyjaśnia po zdarzeniu, raz w meczu ———
  ePrzepisSpalony: ["Spalony: przy podaniu był bliżej bramki niż piłka i przedostatni rywal.", "Za spalonego jest rzut wolny pośredni.",
    "Na własnej połowie nie ma spalonego — tu był już na połowie rywala."],
  ePrzepisMur: ["Mur musi stać co najmniej 9,15 metra od piłki.", "Przy murze z trzech lub więcej zawodników rywale muszą stać metr od muru."],
  ePrzepisRozny: ["Z rzutu rożnego można zdobyć bramkę bezpośrednio.", "Bezpośrednio z rzutu rożnego nie ma spalonego."],
  ePrzepisAut: ["Z autu nie można zdobyć bramki bezpośrednio.", "Bezpośrednio z autu nie ma spalonego."],
  ePrzepisKarny: ["Przy karnym bramkarz musi mieć choć część stopy na linii bramkowej.", "Przy karnym bramkarz zostaje na linii bramkowej do chwili kopnięcia."],
  eDrugaZolta: ["Druga żółta kartka w meczu oznacza czerwoną.", "Dwie żółte to czerwona — zawodnik musi zejść."],
  // K8: akumulacja żółtych w lidze — {n} i pauza ({f}) z ewidencji silnika (przepisyPzpn/kartki: skutekZoltejLigowej)
  kPauzaZolte: ["Dla {kD} to {n}. żółta w sezonie — pauza {f}.", "{k} pauzuje {f}: {n}. żółta kartka w sezonie.",
    "{n}. żółta kartka w sezonie oznacza dla {kD} pauzę {f}.", "{n}. napomnienie {kD} w sezonie — pauza {f}."],
  kZolteKrawedz: ["{n}. żółta kartka {kD} w sezonie — kolejna oznacza pauzę.", "Dla {kD} to {n}. żółta w sezonie, jest o krok od pauzy.",
    "{k} ma {n}. żółtą kartkę w sezonie. Następna to pauza."],
  eVar: ["Przy bramce sędzia VAR sprawdza, czy nie było przewinienia.", "VAR jeszcze sprawdzi tę bramkę."],
  // ——— K2: profile transmisji (duet/profile.ts): zapowiedź po pierwszym gwizdku i uwagi w ciszy wg rodzaju meczu ———
  zap_lokalna: ["Witamy przy boisku! Gramy: {d} kontra {r}.", "Lokalna transmisja, {d} u siebie. Zapraszamy!", "Witamy wszystkich kibiców {dD}!"],
  cisza_lokalna: [
    "Na tym poziomie gra się dla miejscowości i dla przyjaciół.", "Wielu z nich po meczu wraca prosto do pracy i do rodzin.",
    "Kibice znają tu każdego zawodnika po imieniu.", "Szacunek dla amatorów — trenują po pracy, grają z sercem.",
  ],
  zap_regionalna: ["Witamy na transmisji: {d} kontra {r}.", "Dzień dobry! Przed nami mecz {dD} z rywalem z regionu."],
  cisza_regionalna: [
    "W tej lidze każdy punkt liczy się w walce o awans i utrzymanie.", "Tabela potrafi się tu zmienić po jednej kolejce.",
    "Na tym szczeblu awans to wielka sprawa dla całego regionu.",
  ],
  zap_rezerwy: ["Mecz rezerw {dD} — okazja, by zobaczyć młodych.", "Rezerwy {dD} na boisku, patrzymy na talenty."],
  cisza_rezerwy: ["W rezerwach formę szlifują też gracze pierwszej drużyny.", "Kto się tu wyróżni, może dostać szansę wyżej."],
  zap_ligaZawodowa: ["Witamy państwa na stadionie! {d} — {r}, zaczynamy.", "Dobry wieczór! Transmisja: {d} kontra {r}."],
  cisza_ligaZawodowa: [
    "Na tym poziomie kluczowe momenty rozstrzygają mecze.", "Każda decyzja trenera będzie analizowana w studiu po meczu.",
    "Forma z ostatnich tygodni ma w takim meczu znaczenie.",
  ],
  zap_pucharWojewodzki: ["Puchar! Tu mały może ograć dużego.", "Mecz pucharowy: {d} kontra {r}. Będzie sensacja?"],
  cisza_pucharWojewodzki: ["W pucharze ranga ligi nie gra roli.", "Dla mniejszej drużyny to mecz sezonu.", "Sensacje w pucharze zdarzają się co roku."],
  zap_pucharKrajowy: ["Puchar Polski! {d} kontra {r}, wielkie emocje przed nami.", "Pucharowy wieczór — tu jeden mecz decyduje o wszystkim."],
  cisza_pucharKrajowy: ["W pucharze nie ma jutra, gra się o wszystko.", "Sensacje to część historii Pucharu Polski.", "Jeden błąd może tu kosztować odpadnięcie."],
  zap_uefa: ["Europejski wieczór! {d} kontra {r}.", "Dobry wieczór z pucharów europejskich!"],
  cisza_uefa: ["Od sezonu 2021/22 gole na wyjeździe nie liczą się podwójnie.", "Rywal z zagranicy, inny styl gry — to jest Europa.", "Europejskie puchary to zupełnie inne tempo."],
  zap_kadra: ["Po hymnie gramy! Reprezentacja na boisku.", "Mecz reprezentacji — zaczynamy! Trzymamy kciuki."],
  cisza_kadra: ["Gra z orłem na piersi to największy zaszczyt.", "W meczach kadry liczy się każdy szczegół.", "Cały kraj patrzy dziś na ten mecz."],
  zap_mlodziez: ["Witamy na meczu młodzieży! Patrzymy na talenty.", "Mecz młodzieżowy — dużo zapału i nauki gry."],
  cisza_mlodziez: ["Na tym etapie najważniejszy jest rozwój, nie wynik.", "Błędy są tu częścią nauki, tak się dorasta w piłce.", "Kto wie, kogo z nich zobaczymy kiedyś wyżej."],
  zap_futsal: ["Hala gotowa, gramy futsal! Szybki rytm przed nami."],
  cisza_futsal: ["W futsalu czas gry jest zatrzymywany.", "Od szóstego faulu drużyny w połowie — rzut z 10 metrów.", "Na wznowienie gry są tylko cztery sekundy.", "Lotny bramkarz to broń na końcówkę."],
  zap_plaza: ["Piasek i widowisko — gramy piłkę plażową!"],
  cisza_plaza: ["W piłce plażowej nie ma remisów.", "Przy remisie dogrywka trzy minuty, potem rzuty karne.", "Na piasku przewrotki to codzienność."],
} as const;

export type KategoriaDuetu = keyof typeof FRAZY_DUETU;
