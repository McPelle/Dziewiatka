// Wspólna gramatyka: wtrącenia, łączniki, wzmacniacze, zawahania, piłkarski slang — klocki, z których
// rekurencyjnie składają się wszystkie wypowiedzi. Każdy symbol ma wiele wariantów i sam używa innych symboli.
import type { Gramatyka } from "./gramatyka";
import type { Rejestr } from "./typy";

export const WSPOLNE: Gramatyka = {
  // ——— łączniki i wtrącenia ———
  zaczyn: ["", "", "", "#wtr#, ", "No, ", "Słuchaj, ", "Wiesz co, ", "Dobra, ", "Powiem tak: ", "Okej, "],
  wtr: ["{wtr1}", "{wtr2}", "{wtr1}", "#wtrOgolne#"],
  wtrOgolne: ["szczerze mówiąc", "powiem szczerze", "prawdę mówiąc", "nie ukrywam", "tak między nami", "jeśli mam być uczciwy"],
  przyt: ["", "", "naprawdę ", "serio ", "kompletnie ", "totalnie "],
  bardzo: ["bardzo", "mocno", "naprawdę", "strasznie", "cholernie", "konkretnie"],
  troche: ["trochę", "nieco", "ciut", "odrobinę", "lekko"],
  wiadomo: ["wiadomo", "jasne", "rozumiem", "okej", "dobra"],
  zawahanie: ["…", "… no…", "… tego…", "… znaczy…", "… jak by to…", "… eee…"],
  // ——— oceny i emocje ———
  dobrze: ["dobrze", "nieźle", "solidnie", "porządnie", "przyzwoicie", "konkretnie"],
  swietnie: ["świetnie", "kapitalnie", "znakomicie", "rewelacyjnie", "pierwsza klasa", "na wysokim poziomie"],
  slabo: ["słabo", "kiepsko", "blado", "poniżej oczekiwań", "bez energii", "jak we mgle"],
  forma_dobra: ["w gazie", "w formie", "na fali", "w uderzeniu", "w rytmie"],
  forma_zla: ["w dołku", "bez formy", "bez pewności", "zablokowany", "poza rytmem"],
  // ——— piłkarskie ———
  boisko: ["boisko", "murawa", "plac", "trawa"],
  mecz: ["mecz", "spotkanie", "granie"],
  trening: ["trening", "zajęcia", "jednostka", "trening"],
  szatnia: ["szatnia", "drużyna", "zespół", "chłopaki", "ekipa"],
  szatniaD: ["szatni", "drużyny", "zespołu", "ekipy"],
  zagrac: ["zagrać", "pograć", "wyjść na boisko", "dostać szansę", "pobiegać w meczu"],
  sklad: ["skład", "pierwsza jedenastka", "wyjściowy skład", "jedenastka"],
  skladD: ["składu", "pierwszej jedenastki", "wyjściowego składu", "jedenastki"],
  lawka: ["ławka", "ławka rezerwowych", "ławka"],
  lawkaMs: ["ławce", "ławce rezerwowych", "ławie"],
  minuty: ["minuty", "czas gry", "granie", "szansa"],
  // ——— czas ———
  terazCzas: ["teraz", "w tej chwili", "na dziś", "na ten moment", "obecnie"],
  wkrotce: ["niedługo", "wkrótce", "za chwilę", "w najbliższych tygodniach", "lada moment"],
  wSobote: ["w sobotę", "w weekend", "w najbliższym meczu", "w następnej kolejce"],
  // ——— reakcje uniwersalne ———
  tak: ["Tak jest.", "Jasne.", "Rozumiem.", "Dobra.", "Okej.", "Przyjąłem."],
  krotkaZgoda: ["[Jasne|Okej|Dobra|No dobra|Rozumiem|Przyjąłem|Zrobi się|Jasna sprawa|Niech będzie|W porządku][.|, {zwrot}.|. #dopowiedzZgody#|, {zwrot}. #dopowiedzZgody#]"],
  dopowiedzZgody: ["Będzie zrobione.", "Nie ma sprawy.", "Załatwione.", "Zapamiętam.", "Ogarnę to.", "Ma pan to jak w banku.", "Słowo.", "Nie zawiodę.", "Zobaczy pan.", "Dam radę."],
  krotkiChlod: ["[Mhm.|No.|Okej.|Jasne.|Aha.|Rozumiem.|Niech będzie.|Skoro pan tak mówi.|Jak pan uważa.|Dobra, dobra.|No trudno.|Hm.][| #chlodDopowiedz#]"],
  chlodDopowiedz: ["Zobaczymy.", "Przemyślę to.", "[@Nie powiem, że mi się to podoba.|Nie będę udawał, że mi się to podoba.|Nie powiem, żebym był zachwycony.|Nie podoba mi się to, nie ukrywam.]", "Muszę to przetrawić.", "Pogadamy jeszcze.", "Ale zapamiętam.", ""],
  krotkiZal: ["[Szkoda.|No cóż.|Trudno.|Ech.|Myślałem, że będzie inaczej.|Liczyłem na więcej.|No to pięknie.][| #chlodDopowiedz#]"],
  bede: ["[Będę.|Będę wcześniej.|Jasne, będę.|Będę na pewno.|Będę — jak zawsze.|Postaram się być przed czasem.|Będę, spokojnie.|Jestem, jak zawsze.]"],
  ogonFaktu: [
    "[A w sobotę {nastRywal}, więc|W sobotę gramy {zNast}, a|Przed meczem {zNast}] [[@chcę mieć czystą głowę.|chcę wyjść na boisko z czystą głową.|chcę mieć spokojną głowę.|chcę mieć głowę wolną od tego.]|wolę to wyjaśnić teraz.|nie chcę tego w sobie nosić.]",
    "[Jesteśmy na {pozycjaMs} miejscu, |Tabela jest, jaka jest — {pozycjaM} miejsce, ][każdy punkt się liczy.|każdy to czuje.|szatnia to widzi.]",
    "[Po tym {ostWynik} {zOst}|Od meczu {zOst}] [coś we mnie siedzi.|ciągle o tym myślę.|chodzę jak struty.]",
    "[[@Mówię to, bo mi zależy na {klubC}.|Mówię to, bo zależy mi na {klubC}.|Mówię, bo naprawdę mi zależy na {klubC}.|Mówię o tym, bo mi zależy na tym klubie.]|[@Mówię, bo gram tu nie dla pieniędzy.|Mówię o tym, bo nie gram tu dla kasy.|Mówię, bo nie gram tu dla pieniędzy.|Mówię to, bo pieniądze to nie jest powód, dla którego tu gram.]|[@Nie chcę, żeby pan pomyślał, że marudzę.|Nie chcę, żeby pan pomyślał, że narzekam.|Niech pan nie myśli, że marudzę.|Nie chcę wyjść na marudę.]]",
  ],
  ogonReakcji: ["", "", "", "[Serio.|Naprawdę.|Słowo.]", "[Zobaczy pan w sobotę.|Na {nastRywalB} będę gotowy.|Pokażę to na boisku.]", "[Chłopakom też to powiem.|[@Dobrze, że pan to powiedział wprost.|Dobrze, że pan mówi to prosto z mostu.|Dzięki, że pan nie owija w bawełnę.|Dobrze, że pan to powiedział bez ogródek.]]"],
  detalOtoczenia: ["", "", "{poraOpis}", "[Z oddali słychać|Gdzieś obok słychać|Zza ściany dochodzi] [gwizdek trenera juniorów|dudnienie piłki o bandę|szum kosiarki|czyjś śmiech|stukot korków o beton|radio z bufetu]."],
  dzieki: ["Dzięki.", "Dziękuję.", "Dzięki, naprawdę.", "Doceniam.", "Dzięki, to dużo znaczy."],
};

/** Nakładki rejestru: te same symbole, inny język (prosty/potoczny/standard/elokwentny). */
export const REJESTRY: Record<Rejestr, Gramatyka> = {
  prosty: {
    zaczyn: ["", "", "No ", "No, ", "Dobra, ", "Kurde, ", "No bo ", "Tego, "],
    bardzo: ["bardzo", "mocno", "strasznie", "jak cholera"],
    swietnie: ["super", "ekstra", "dobrze", "fajnie"],
    wtrOgolne: ["no", "znaczy", "tego", "wie pan"],
  },
  potoczny: {},
  standard: {
    zaczyn: ["", "", "#wtr#, ", "Powiem tak: ", "Cóż, ", "Wie pan, ", "Prawda jest taka, że "],
    bardzo: ["bardzo", "wyraźnie", "naprawdę", "zdecydowanie"],
  },
  elokwentny: {
    zaczyn: ["", "Pozwoli pan, że powiem wprost: ", "Cóż, ", "#wtr#, ", "Jeśli mogę: ", "Uczciwie mówiąc, "],
    bardzo: ["bardzo", "zdecydowanie", "wyraźnie", "niewątpliwie"],
    swietnie: ["znakomicie", "bardzo dojrzale", "na wysokim poziomie", "imponująco"],
    slabo: ["poniżej moich możliwości", "nierówno", "bez polotu", "zbyt zachowawczo"],
  },
};

// ——— sceny: miejsca rozmów ———
export interface Miejsce {
  id: string;
  /** dla jakich ról (puste = wszystkie) */ role?: string[];
  /** szczeble: z = zawodowy, p = półprof., a = amator */ szczeble?: string;
  telefon?: boolean;
  /** czy prywatnie (szatnia/autokar = przy innych — przekleństwa maskowane, przecieki częstsze) */ publicznie?: boolean;
  opis: string[];
  waga?: number;
}
export const MIEJSCA: Miejsce[] = [
  { id: "gabinet", opis: [
    "Gabinet trenera. Na biurku stygnie kawa, na tablicy wciąż [rozrysowane ustawienie z ostatniego meczu|strzałki z wczorajszej odprawy|nazwiska poprzestawiane magnesami].",
    "Gabinet. Za oknem [ktoś z obsługi kosi murawę|pada drobny deszcz|słychać piłki odbijane o bandę|zachodzi słońce nad trybuną]. Drzwi lekko uchylone.",
    "Mały pokój trenerów. [Laptop z zatrzymanym klipem z meczu|Stos protokołów meczowych|Kubek z logo klubu i rozpiska mikrocyklu] na biurku.",
  ], waga: 3 },
  { id: "korytarz", publicznie: true, opis: [
    "Korytarz przy szatni. Pachnie maścią rozgrzewającą, ktoś w tle [puszcza muzykę z głośnika|krzyczy, że skończył się ciepły prysznic|trzaska drzwiami od magazynku].",
    "Wąski korytarz pod trybuną. [Na ścianie wisi stara fotografia drużyny z awansu|Słychać kroki na schodach|Obok stoi kosz z brudnymi znacznikami].",
  ], waga: 2 },
  { id: "boisko", opis: [
    "[Boisko treningowe po zajęciach.|Pusta płyta treningowa.|Boczne boisko, kwadrans po treningu.] [Pachołki jeszcze stoją w rzędzie|Siatka z piłkami leży przy linii|Z murawy unosi się para|Na bramce wisi czyjaś bluza|Wiatr przewraca znaczniki], reszta zeszła już do szatni.",
    "[Przy linii bocznej, po treningu.|Przy ławce rezerwowych, po zajęciach.|Przy bramce, gdy reszta schodzi.] [Zraszacze właśnie ruszyły|Wiatr szarpie siatką bramki|Kierownik zbiera znaczniki|Gospodarz obiektu gasi część świateł|W oddali szczeka pies z działek] — tylko wy dwaj.",
  ], waga: 3 },
  { id: "silownia", role: ["zawodnik", "kondycja", "fizjo"], opis: ["Siłownia klubowa. [Brzęk talerzy, z głośnika leci radio|Pachnie gumą mat i potem|Lustro zaparowane, na podłodze hantle|Z głośnika sączy się stary przebój, ktoś liczy powtórzenia na głos]. [Ktoś odkłada sztangę z hukiem|Na bieżni ktoś kończy interwały|Dwóch chłopaków rozciąga się na matach|Ktoś przewija playlistę na telefonie|Kondycyjny zapisuje coś w zeszycie]."] },
  { id: "gabinetFizjo", role: ["fizjo", "lekarz", "zawodnik"], opis: ["Gabinet fizjoterapii. [Kozetka, taśmy, zapach olejku arnikowego|Lód w misce, rolki, na ścianie plansza z mięśniami|Na półce rzędem stoją maści i bandaże|Elektrostymulator mruga zieloną diodą|Ręczniki złożone w kostkę, na blacie kinesiotaping]. [Cicho, tylko szum chłodziarki.|Za ścianą słychać prysznice.|Zegar nad drzwiami tyka głośniej niż zwykle.|Przez uchylone okno wpada gwar z boiska.|Fizjo wyciera ręce i wychodzi na chwilę.]"] },
  { id: "autokar", szczeble: "zp", publicznie: true, opis: [
    "Autokar w drodze na mecz. [Za szybą przesuwają się pola|Ktoś z tyłu gra w karty|Ze słuchawek sąsiada sączy się rap]. Siedzicie z przodu.",
    "Autokar, postój na stacji benzynowej. Połowa drużyny poszła po kawę i drożdżówki.",
  ] },
  { id: "bus", szczeble: "a", publicznie: true, opis: [
    "Bus na wyjazd — trzy rzędy siedzeń, torby z korkami pod nogami. [Kierownik prowadzi i klnie na dziury w drodze|Z radia leci disco polo|Ktoś je kanapkę z jajkiem].",
    "Samochód prezesa, w drodze na wyjazdowy mecz. Na tylnym siedzeniu worek z piłkami i siatka bidonów.",
  ] },
  { id: "parking", opis: [
    "Parking pod stadionem po treningu. [Silnik jeszcze pracuje|Bagażnik otwarty, w środku torba z ciuchami|Latarnia mruga nad wjazdem].",
    "Przy samochodzie, po zajęciach. [Zaczyna kropić|Robi się ciemno|Z boiska obok słychać trening juniorów].",
  ] },
  { id: "szatniaPusta", publicznie: true, opis: ["[Pusta szatnia przed treningiem.|Szatnia, pół godziny przed zajęciami.|Szatnia, jeszcze nikogo nie ma.] [Koszulki wiszą na wieszakach z numerami|Na tablicy jeszcze kredą wypisane stałe fragmenty|Ktoś zostawił otwartą torbę na ławce|Pachnie świeżo wypranymi strojami|Na podłodze leży rolka taśmy]."] },
  { id: "trybuna", opis: ["Pusta trybuna po treningu. Siedzicie w trzecim rzędzie, [na dole kosiarka robi kółka|wiatr przewraca reklamówkę po schodach|słońce świeci prosto w oczy]."] },
  { id: "klubowka", szczeble: "a", publicznie: true, opis: [
    "Klubowy barek pod trybuną, po meczu. [Na ladzie stoją kufle i talerz z kiełbasą z grilla|W telewizorze lecą skróty Ekstraklasy|Pani Ela liczy utarg z bufetu].",
    "Wiata przy boisku, przy grillu po treningu. [Ktoś przewraca kiełbaski|W skrzynce chłodzi się piwo — dla tych, co nie prowadzą|Psy sąsiada szczekają zza siatki].",
  ] },
  { id: "kawiarnia", role: ["prezes", "agent", "dziennikarz", "skaut"], opis: [
    "Kawiarnia w centrum miasta. [Ekspres syczy za ladą|Przy oknie stolik z widokiem na rynek|W tle cicho gra jazz].",
    "Restauracja hotelowa. Biały obrus, [kelner dyskretnie dolewa wody|na stole menu, którego nikt nie otworzył|za szybą parkuje czyjś SUV].",
  ] },
  { id: "biuroPrezesa", role: ["prezes"], opis: [
    "Biuro prezesa. [Na ścianie proporczyki z dawnych meczów|Na biurku segregatory z napisem „Licencja”|W szafce stoi puchar z turnieju halowego sprzed lat], pachnie kawą z ekspresu przelewowego.",
  ] },
  { id: "salaOdpraw", role: ["analityk", "asystent", "bramkarzy", "skaut"], opis: ["Sala odpraw. Projektor szumi, na ekranie zatrzymana klatka z meczu — [ustawienie przy rzucie rożnym|pressing rywala|nasza linia obrony przy kontrze]."] },
  { id: "magazyn", role: ["kierownik"], opis: ["Magazyn sprzętu. [Kartony z nowymi strojami|Suszarka z siatkami getrów|Regał z piłkami podpisanymi markerem]. Kierownik siedzi na skrzynce z wodą."] },
  { id: "telefon", telefon: true, opis: ["Dzwoni telefon. Na wyświetlaczu: {rozmowcaPelne}.", "Telefon wibruje na biurku — {rozmowcaPelne}. Odbierasz.", "Wieczorem, w domu. Telefon: {rozmowcaPelne}."] },
];

export type TypPowitania = "puka" | "zaczepia" | "wzywa" | "telefonNpc" | "telefonTrener" | "zMarszu" | "smalltalk" | "umowione" | "oficjalnie";

/** Powitania: kto zaczyna i jak (gramatyka, sloty: {zwrot}, {zdrob}, {imie}…). */
export const POWITANIA: Record<TypPowitania, { npc?: string[]; trener?: string[]; npcOdp?: string[]; trenerOdp?: string[]; trenerOdpOficjalnie?: string[] }> = {
  puka: {
    npc: ["[Puk, puk.|*puka*|(puka we framugę)] [[@Można na chwilę, {zwrot}?|Można na moment, {zwrot}?|{zwrot}, można na chwilkę?|Znajdzie się chwila, {zwrot}?]|{zwrot}, [@ma pan moment?|ma pan chwilkę?|znajdzie pan moment?|ma pan sekundę?]|Nie przeszkadzam?|Da pan radę pięć minut?]", "{hej}, {zwrot}. [Można?|Mogę wejść?|Ma pan chwilę?]"],
    trenerOdp: ["[Wchodź|Wejdź|Siadaj], [śmiało|{zdrob}|nie stój w drzwiach].", "[Jasne|Pewnie], [siadaj|wchodź]. [Co tam?|Co cię sprowadza?|Słucham.]"],
  },
  zaczepia: {
    npc: ["{zwrot}! [Ma pan minutkę?|Mogę na słowo?|Złapię pana na chwilę?|Da się na moment?]", "[Przepraszam|Sorki], {zwrot} — [[@jedna sprawa|jedna rzecz|mam sprawę]|[@krótka piłka|na szybko|w dwóch słowach]|[@tylko na chwilę|tylko na moment|na sekundę]]."],
    trenerOdp: ["[Mów|Dawaj|Słucham], {zdrob}.", "[Mów|Dawaj], byle szybko.", "Co jest, {zdrob}?", "[Jasne|No pewnie]. [Co jest?|O co chodzi?|Wal śmiało.]"],
  },
  wzywa: {
    trener: ["{przywolanie}, {zdrob}. [Chciałem z tobą pogadać.|Musimy chwilę porozmawiać.|Mamy temat.|Dobrze, że jesteś.]", "{zdrob}, {przywolanieM} — [pogadamy|jest sprawa|chcę coś omówić]."],
    npcOdp: ["[Coś się stało?|Słucham, {zwrot}.|Coś zrobiłem?|Jasne.|Wiedziałem, że pan zawoła.]", "(siada) [No to słucham.|Okej… o co chodzi?|Jestem.]"],
  },
  telefonNpc: {
    npc: ["[Halo, {zwrot}?|Dzień dobry, {zwrot}, tu {imie}.|{zwrot}, nie przeszkadzam?|Cześć, {zwrot} — ma pan chwilę?]"],
    trenerOdp: ["[Słucham.|Tak, słucham.|Cześć, {zdrob}. Co tam?|No, mów.]"],
    trenerOdpOficjalnie: ["[Słucham.|Dzień dobry, słucham pana.|Tak, mam chwilę.]"],
  },
  telefonTrener: {
    trener: ["[Cześć|Dzień dobry], {zdrob}, [nie przeszkadzam?|masz chwilę?|dzwonię w jednej sprawie.]"],
    npcOdp: ["[Dzień dobry, {zwrot}.|O, {zwrot}! Słucham.|Tak, mam chwilę.|Halo? A, {zwrot}. Jasne.]"],
  },
  zMarszu: { npc: [""] },
  oficjalnie: {
    trener: ["[Dzień dobry|Witam], {zdrob}. [Dziękuję, że znalazł pan czas.|Dobrze, że możemy porozmawiać.|Nie zajmę dużo czasu.]"],
  },
  smalltalk: {
    npc: ["#smalltalk#"],
    trenerOdp: ["#smalltalkOdp#"],
    trenerOdpOficjalnie: ["[Racja.|No właśnie.|Ano.] [Ale do rzeczy.|Ale pewnie nie o tym chciał pan rozmawiać.|Słucham, co pana sprowadza.]"],
  },
  umowione: {
    npc: ["[Dzień dobry, {zwrot}.|[@Jestem, tak jak się umawialiśmy.|Jestem, tak jak się umówiliśmy.|Jestem, zgodnie z umową.|Jestem, jak było umówione.]|Punktualnie, jak pan lubi.]"],
    trenerOdp: ["[Siadaj.|Dzięki, że przyszedłeś.|Dobra, to do rzeczy.]"],
    trenerOdpOficjalnie: ["[Dzień dobry. Proszę usiąść.|Dziękuję, że pan znalazł czas.|Dzień dobry. To do rzeczy.]"],
  },
};

export const SMALLTALK: Gramatyka = {
  smalltalk: [
    "[Ale dziś [zimno|wieje|leje|parno], {zwrot}.|[@Widział pan, co się dzieje z pogodą?|Widział pan, co się wyprawia z pogodą?|Widzi pan, co ta pogoda wyprawia?|Widział pan tę pogodę?]] [[@Na treningu aż mnie przewiało.|Na treningu mnie przewiało.|Na zajęciach aż mnie przewiało.|Na treningu porządnie mnie przewiało.]|Murawa jak gąbka.|Człowiek nie wie, co założyć.]",
    "[Widział pan wczoraj skróty?|Oglądał pan ligę w weekend?] [Co tam się działo w końcówce…|Ten gol z przewrotki to coś.|Sędzia znowu bohaterem.]",
    "[Kawa z automatu znowu jest zimna|Ekspres do kawy znowu nie działa|Woda w prysznicach znowu jest zimna|Wi-fi w klubie znowu nie działa|Wi-fi w klubie znowu ledwo zipie]. [Ale nie o tym chciałem.|Ale dobra, nie o tym.|Mniejsza z tym.]",
    "{nastRywal} w sobotę, co? [Już czuję ten mecz.|Chłopaki już o tym gadają.|Będzie gorąco.]",
    "[Słyszał pan, że {klub} ma dostać nowe [bramki|piłki|dresy]?|Podobno w końcu naprawią [ogrzewanie w szatni|oświetlenie|bojler].] [Zobaczymy.|Oby.|[@Nie wierzę, dopóki nie zobaczę.|Uwierzę, jak zobaczę.|Póki nie zobaczę, nie uwierzę.|Zobaczę, to uwierzę.]]",
  ],
  smalltalkOdp: ["[Ano.|No, wiem.|Nie przypominaj.|Haha, dokładnie.|Mhm.] [Ale siadaj.|Dobra, mów, co cię gryzie.|No to co cię sprowadza?|Ale chyba nie o tym przyszedłeś?]"],
};

export type TypZamkniecia = "uscisk" | "logistyka" | "zart" | "cisza" | "trzask" | "przerwanie" | "podziekowanie" | "przypomnienie" | "telefon";
export const ZAMKNIECIA: Record<TypZamkniecia, { npc?: string[]; trener?: string[]; narracja?: string[]; nastroj: "plus" | "minus" | "oba" }> = {
  uscisk: { nastroj: "plus", npc: ["[Dobra, {zwrot}.|Dzięki, {zwrot}.|To lecę.|No to tyle.|To ja nie przeszkadzam.|Dobra, uciekam.] {doZobaczenia}"], narracja: ["(podaje rękę [mocno|krótko, po męsku|i przytrzymuje chwilę dłużej])", "(wstaje, [przybija piątkę|ściska dłoń|kiwa głową])"] },
  logistyka: { nastroj: "oba", trener: ["[Dobra.|Okej.|No to tyle.|Ustalone.] [Jutro trening o {godzina}, nie spóźnij się.|Widzimy się jutro o {godzina}.|Odprawa w czwartek o {godzina}.|Jutro o {godzina} na boisku, punktualnie.|Zbiórka jutro o {godzina}.|Do jutra, {godzina} w szatni.]"], npc: ["[Będę.|Jasne.|Będę wcześniej.|Będę na czas.|Jasne, trenerze.]"] },
  zart: { nastroj: "plus", npc: ["[[@I niech pan nie mówi chłopakom, że byłem na dywaniku!|I niech pan nie mówi chłopakom, że mnie pan wezwał na dywanik!|Tylko niech chłopaki się nie dowiedzą, że byłem na dywaniku!|I proszę nie mówić w szatni, że byłem na dywaniku!]|To ja lecę, zanim mnie pan zapisze na dodatkowe biegi.|[@Dobra, uciekam, zanim pan zmieni zdanie.|Dobra, znikam, zanim pan zmieni zdanie.|To ja uciekam, póki pan nie zmienił zdania.|Lecę, zanim się pan rozmyśli.]|[@To ja spadam, bo jeszcze mnie pan wystawi na bramkę.|To ja spadam, zanim mnie pan postawi na bramce.|Uciekam, bo jeszcze wyląduję na bramce.|Lecę, zanim pan mnie wstawi do bramki.]|[@Lecę, zanim kierownik da mi do noszenia bramki.|Uciekam, zanim kierownik zagoni mnie do bramek.|Lecę, bo kierownik zaraz da mi nosić bramki.|Znikam, zanim kierownik znajdzie mi robotę przy bramkach.]|[@To ja już pójdę, póki jest pan w dobrym humorze.|To ja już się zbieram, póki ma pan dobry humor.|Pójdę już, zanim panu humor przejdzie.|To ja lecę, póki atmosfera dobra.]|[@Dobra, znikam, bo zaraz będę zbierał pachołki.|Dobra, uciekam, zanim każą mi zbierać pachołki.|Dobra, lecę, bo jeszcze wyląduję przy pachołkach.|No to znikam, póki nikt nie woła do pachołków.]]"], trener: ["[Spadaj już.|Zmykaj.|Leć, leć.] [Haha.|(śmiech)|]"] },
  cisza: { nastroj: "minus", narracja: ["(wychodzi bez słowa)", "(długa cisza; kiwa głową i wychodzi)", "(wstaje powoli, nie patrzy w oczy)", "(zamyka za sobą drzwi — cicho, za cicho)"] },
  trzask: { nastroj: "minus", npc: ["[Dobra.|Jasne.|No to wszystko jasne.]"], narracja: ["(trzaska drzwiami)", "(wychodzi szybkim krokiem; drzwi odbijają się od framugi)", "(kopie w kosz na śmieci przy wyjściu)"] },
  przerwanie: { nastroj: "oba", narracja: ["#przerywacz#"] },
  podziekowanie: { nastroj: "plus", npc: ["[[@Dziękuję za rozmowę, {zwrot}.|Dzięki za rozmowę, {zwrot}.|Dziękuję, że mnie <a:pan|pani> wysłuchał<a:|a>, {zwrot}.|Dziękuję za tę rozmowę, {zwrot}.]|Dzięki, że pan znalazł czas.|Dobrze, że pogadaliśmy.|Dzięki, że pan wysłuchał.|Potrzebowałem tej rozmowy.] [Naprawdę.|To dla mnie ważne.|Lżej mi.|Serio.|]"] },
  przypomnienie: { nastroj: "oba", trener: ["[I jeszcze jedno, {zdrob}:|Aha, {zdrob}:|Pamiętaj:|Zanim wyjdziesz:] [od jutra zero spóźnień.|głowa do góry.|telefon w szatni wyciszony.|rozciąganie po treningu, nie zapominaj.|wyśpij się przed sobotą.|lód na łydki po treningu.|zero fast foodów do soboty.|pogadaj z kapitanem, on ci pomoże.]"], npc: ["#krotkaZgoda#"] },
  telefon: { nastroj: "oba", npc: ["[Dobra, to nie zabieram czasu.|To do usłyszenia.|[@Okej, trzymam kciuki za sobotę.|Okej, to trzymam kciuki na sobotę.|Dobra, w sobotę trzymam kciuki.|To powodzenia w sobotę.]] [Na razie!|Do widzenia.|Cześć.]"], narracja: ["(rozłącza się)", "(sygnał przerwanego połączenia)"] },
};
export const PRZERYWACZE: Gramatyka = {
  przerywacz: [
    "Ktoś puka. To {kierownikImie}: „[Szefie|Trenerze], [autokar czeka|bus już pod bramą|sędzia chce protokół|prezes dzwoni]!”",
    "Zagląda {asystentImie}: „[Przepraszam, ale chłopaki już na rozgrzewce.|Trenerze, zaczynamy za pięć minut.|Jest telefon z ZPN-u.]”",
    "Dzwoni telefon trenera — na wyświetlaczu „Prezes”. Rozmowa urywa się w pół słowa.",
    "Z korytarza ktoś krzyczy, że [zalało szatnię gości|ktoś zablokował wyjazd z parkingu|przyjechała dostawa wody]. Trzeba kończyć.",
  ],
};

export const GODZINY = ["9:30", "10:00", "10:30", "16:00", "17:30", "18:00", "18:30", "19:00"];
