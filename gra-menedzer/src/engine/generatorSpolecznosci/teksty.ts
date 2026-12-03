// Gramatyka wpisów i komentarzy (składnia generatora rozmów: [a|b] wybór, #symbol# rozwinięcie, {slot} fakt z gry).
// Klocki są małe i zagnieżdżone, więc liczba kombinacji rośnie multiplikatywnie; fakty (wynik, strzelcy, tabela,
// transfery, przecieki) pochodzą z żywego stanu gry. Brak faktu albo niepewna odmiana → alternatywa odpada.
// Treść: krytyka wyłącznie sportowa i łagodna, bez polityki i bez obrażania kogokolwiek.
import type { Gramatyka } from "../generatorRozmow/gramatyka";

export const G: Gramatyka = {
  brawo: ["Brawo[| chłopaki| panowie| drużyna| {klub}]!", "Tak się gra[| u siebie| na wyjeździe| w tej lidze]!", "No i pięknie!", "Jest[|, jest| trzy punkty]!", "Wielkie brawa dla całej drużyny!", "[Ale|Co za] mecz!", "Szacunek, panowie!", "Tak trzymać!"],
  wreszcie: ["Wreszcie", "No w końcu", "I o to chodzi", "Nareszcie", "No proszę", "To rozumiem"],
  pochwala: ["{strzelec} [to jest snajper|znowu trafia|nie zawodzi|w gazie|— kto go zatrzyma?]", "{najlepszy} [dziś na szóstkę|zagrał koncert|był wszędzie|— zawodnik meczu, bez dyskusji|dziś w formie życia]", "obrona [dziś jak mur|w końcu pewna|bez błędów]", "[druga połowa|końcówka|pierwsze pół godziny] [w wykonaniu naszych|naszych chłopaków] — [palce lizać|pierwsza klasa|bajka]"],
  zaslugi: ["[Szacunek|Respekt|Wielkie dzięki] dla [chłopaków|całej ekipy|sztabu|trenera i drużyny]", "[Za taki mecz|Za taką grę] warto było [zmarznąć|stać w deszczu|przyjechać|kupić bilet]", "[Takiego {klubD} chcemy oglądać|Tak ma to wyglądać co tydzień|Na to czekaliśmy]"],
  pamietam: ["Pamiętam [mecz z {rokDawny}|czasy, jak graliśmy na starym boisku|sezon {rokDawny}/{rokDawny2}|jeszcze drewniane ławki], ", "Za moich czasów [na boisku było błoto po kostki|na mecz szło się całą ulicą|bramki stały krzywo], ", "Chodzę na mecze od [lat|dziecka|{rokDawny}], "],
  sasiad: ["[Żona pyta, czemu tak krzyczę przy telewizorze|Sąsiad zza ściany już wie, jaki był wynik|Pies schował się pod stół przy drugim golu|Teściowa zadzwoniła z gratulacjami, pierwszy raz w historii|Na grillu u szwagra nikt już nie gadał o niczym innym]"],
  wies: ["{calaMiejscowosc} [dziś świętuje|mówi tylko o meczu|ma dziś dobry humor]", "[W poniedziałek w sklepie|Jutro pod kościołem|Na przystanku] [nie będzie innego tematu|tylko o tym będzie mowa]"],
  szkoda: ["Szkoda[|, bo było blisko|, ale głowa do góry|, naprawdę szkoda]", "Nie tak miało być", "Przykro się patrzyło", "Szkoda chłopaków, walczyli"],
  dalej: ["[Następny mecz trzeba wygrać|W sobotę trzeba się odkuć|Nie ma co płakać, gramy dalej|Liga jest długa|Wyciągnąć wnioski i do roboty]"],
  znowu: ["[Znowu to samo|Ile można|Kolejny raz|To już się robi nudne]"],
  problem: ["[prowadzimy grę, a gole strzelają oni|stałe fragmenty nas zabijają|w obronie za dużo miejsca|w ataku brakuje konkretów|pierwsze dwadzieścia minut przespane|po przerwie jakby inna drużyna wyszła]"],
  apel: ["[Trenerze, coś trzeba zmienić|Czas na zmiany w składzie|Potrzebna reakcja|Trzeba usiąść i pogadać w szatni]"],
  glowa: ["[Chłopaki, głowa do góry|Nie wszystko stracone|Trzymamy kciuki dalej|Jesteśmy z wami]", "[Kibic jest od tego, żeby wspierać też w gorszych chwilach|W sobotę znowu będziemy na trybunie|Razem się podniesiemy]"],
  sedzia: ["[sędzia nie pomógł|ten karny to była loteria|ze spalonym bym polemizował|kartki rozdawane jak ulotki]"],
  remis: ["[Punkt to punkt|Lepszy rydz niż nic|Remis szanujemy|Punkcik do tabeli]", "[Niedosyt|Mieszane uczucia|Ani ziębi, ani grzeje|Ani to wygrana, ani porażka]"],
  remisDalej: ["[Ale stać nas na więcej|Z tym rywalem to dobry wynik|Mieliśmy swoje sytuacje|Druga połowa dawała nadzieję|Pod koniec mogło się skończyć różnie]"],
  pewnie: ["[Moim zdaniem|Jak dla mnie|Szczerze mówiąc|Powiem tak]"],
  typ: ["Typuję {typ}", "Stawiam na {typ}", "Moim zdaniem {typ}", "{typ} i do domu", "Obstawiam {typ}"],
  zrodlo: ["[Ktoś potwierdzi?|Nie wiem, ile w tym prawdy.|Info z dość pewnego źródła.|Nie mówię, że na pewno, ale…|Zobaczymy, czy klub coś napisze.]"],
  sceptyk: ["[Źródło: wróbelek z parkingu|Źródło: szwagier kolegi kuzyna|Plotki, plotki|Bez potwierdzenia z klubu to tylko gadanie|Ty to zawsze coś słyszysz]"],
};

/** Teksty komentarzy wg (rodzaj zdarzenia → ton). */
export const KOM: Record<string, Partial<Record<string, string[]>>> = {
  wygrana: {
    zachwyt: ["#brawo# #pochwala#!", "#wreszcie#! #zaslugi#.", "{wynik} z {rywalN}[| i to zasłużenie| i nikt nie powie, że fart| — tak się wygrywa]! #zaslugi#.", "#brawo# #brawo#", "[To był|Ale to był] [koncert|mecz do zapamiętania|piękny wieczór], a nie mecz! #pochwala#."],
    plus: ["#brawo# [Ważne trzy punkty|Trzy punkty w kieszeni|Spokojnie, bez nerwów, i jest wygrana].", "[Dobra robota|Solidnie|Konkretnie], [panowie|chłopaki]. #pochwala#.", "[Wygrana z {rywalN}|{wynik} z {rywalN}] [cieszy|smakuje|daje spokój]. [Teraz|Za tydzień] {nastepny}!"],
    humor: ["#sasiad#. [Warto było|Nie żałuję]!", "[Dziadek zawsze mówił|Mój stary trener mówił], że [z {rywalN} trzeba wygrywać|w sobotę się nie przegrywa|u siebie się nie oddaje punktów]. Miał rację!", "[{strzelec}, stawiam ci piwo|{strzelec}, u mnie w sklepie masz rabat|{strzelec} — od dziś nazywam tak kota]!"],
    ironia: ["[No dobra, wygrali|Wygrali, fajnie|Jest wygrana, nie powiem], ale [pierwsza połowa to była męka|z takim rywalem to obowiązek|zobaczymy z kimś mocniejszym|nerwów było za dużo].", "[Trzy punkty są|Wynik w porządku], #problem#, [ale niech będzie|ale nie narzekam|tylko że dziś się udało]."],
    troska: ["[Wygrana cieszy, ale|Punkty są, tylko że|Fajnie, ale] {najgorszy} [dalej szuka formy|musi popracować nad podaniami|dziś trochę obok meczu]. [Wierzę, że się rozkręci|Spokojnie, przyjdzie]."],
    neutralny: ["[Statystycznie|Liczbowo|Z liczb]: {statystyka}. [Wynik zasłużony|Liczby mówią same za siebie|Tak wygląda drużyna z planem].", "[Ustawienie {formacja}|Pressing od pierwszej minuty|Gra skrzydłami] [zrobiło robotę|to był klucz|zadziałało]. [Trener trafił|Brawo za odwagę|Tak trzymać]."],
    pozno: ["[W doliczonym!|W końcówce!|Na sam koniec!] [Serce mi stanęło|Myślałem, że nie wytrzymam|Cały sektor oszalał|Ręce mi się do teraz trzęsą]!", "[{minuta}. minuta|Ostatnie minuty] i [{strzelec}|gol]! [Takie mecze się pamięta|Na takie chwile chodzi się na mecze]!"],
    weteran: ["#pamietam#[ale takiej gry dawno nie widziałem|dzisiaj było podobnie|i wtedy też tak zaczynaliśmy dobre sezony]. [Brawo|Gratulacje], chłopcy!"],
    lokalny: ["#wies#. [Brawo nasi|Gratulacje dla chłopaków]!", "[Gratulacje dla naszych chłopaków|Brawo nasi]! {wynik} z {rywalN}. #wies#."],
    rodzina: ["[Jesteśmy dumni z chłopaków|Babcia trzymała kciuki cały mecz|Gratulacje dla całej drużyny], [następny mecz też jedziemy całą rodziną|ciasto na następny mecz już planuję|tak trzymać]!"],
    rywal: ["[Gratulacje, byliście dziś lepsi|Należało się wam, szacunek|Gratulacje, zasłużenie|Dziś wasz dzień, gratulacje]. [W rewanżu zobaczymy|U nas tak łatwo nie będzie|Do zobaczenia w rewanżu]."],
  },
  porazka: {
    zawod: ["#szkoda#. #dalej#.", "#znowu# — #problem#. #apel#.", "[Porażka z {rywalN}|{wynik} z {rywalN}] [boli|bardzo boli|to zimny prysznic]. #dalej#."],
    zlosc: ["[Słabo|Bez ambicji|Bez charakteru|Tak się nie gra|Bez pomysłu], [panowie|chłopaki]. [Kibice zasłużyli na więcej|Na trybunie marzniemy, a na boisku spacer|Za taką grę wstyd przed rodziną]!", "#znowu#! #problem#! #apel#!", "[Dlaczego|Po co] {lawka} [na ławce|siedział na ławce]? #apel#!"],
    ironia: ["[Przynajmniej pogoda dopisała|Dobrze, że bufet był otwarty|Kiełbasa z grilla jako jedyna nie zawiodła|Najlepszy był dziś nasz doping, i to nie komplement dla drużyny].", "[Ciekawy pomysł na mecz|Odważna taktyka]: [oddać rywalowi piłkę i patrzeć|nie strzelać na bramkę|czekać na cud]. [Nie zadziałało|Cud nie nadszedł]."],
    troska: ["#glowa#. #glowa#.", "{najgorszy} [dziś niewidoczny|zagubiony na boisku|nie miał swojego dnia], ale [każdy ma gorszy dzień|wierzę, że się odbuduje|za tydzień pokaże, co umie]."],
    neutralny: ["[Statystycznie|Liczbowo]: {statystyka}. [Wynik nie oddaje gry|Za mało konkretów|Trzeba to przeanalizować].", "#pewnie# #sedzia#, ale [przegraliśmy na własne życzenie|to nie jest wymówka|i tak trzeba było strzelić więcej]."],
    weteran: ["#pamietam#[a gorsze rzeczy przeżyliśmy|i spadek przeżyliśmy, i awans|nie takie porażki się widziało]. [Głowa do góry|Spokojnie, będzie dobrze]."],
    lokalny: ["[Szkoda chłopaków|Szkoda naszych]. [W poniedziałek w sklepie wszyscy będą trenerami|Teraz każdy {wMiejscowosci} będzie wiedział lepiej]."],
    rodzina: ["[Chłopaki walczyli|Widać było, że się starali|Nie było łatwo]. #glowa#!"],
    rywal: ["[Dzięki za punkty|Miłej drogi do domu|Pozdrowienia z sektora gości|Następnym razem może wam się uda]😉 [Bez urazy|Szacunek za doping mimo wszystko]."],
  },
  blamaz: {
    zlosc: ["{oni} [goli straconych|bramek w plecy] z {rywalN}? [Dawno takiego lania nie było|Takiego wstydu nie pamiętam|To się nie mieści w głowie]!", "[Kompromitacja|Blamaż|Lanie], [nie ma innego słowa|tak to trzeba nazwać]. #apel#."],
    zawod: ["[Wróciłem do domu i nie wiem, co powiedzieć|Siedzę i dalej nie rozumiem|Nie ma słów]. #dalej#."],
    ironia: ["[Dobrze, że nie było transmisji|Całe szczęście, że wieczorem padało i mało kto przyszedł|Na tablicy wyników zabrakło miejsca]."],
    troska: ["#glowa#. [Takie mecze się zdarzają|Trzeba to szybko zapomnieć|Jeden mecz, nie dramatyzujmy]."],
  },
  remis: {
    neutralny: ["#remis#. #remisDalej#.", "[Statystycznie|Liczbowo]: {statystyka}. #remis#."],
    plus: ["#remis#. [Z {rywalN} punkt to nie wstyd|Seria bez porażki trwa|Charakter był]!"],
    zawod: ["#remis#… #remisDalej#. [Trzeba było to wygrać|Dwa punkty stracone, nie jeden zdobyty]."],
    ironia: ["[Remis, czyli|Klasyczny remis:] [nikt nie płacze, nikt się nie cieszy|wszyscy niezadowoleni|ani ziębi, ani grzeje]."],
    humor: ["[Po takim meczu|Przy takim wyniku] [nawet bufet nie wiedział, czy świętować|kiełbasa była jedynym zwycięzcą|szwagier wygrał zakład, a ja przegrałem]."],
    weteran: ["#pamietam#[remisy też się liczyły|wtedy też się remisowało z {rywalN}]. Punkt do tabeli."],
    lokalny: ["[Remis z {rywalN}|Punkt z {rywalN}]. [Dobrze, że chłopaki walczyli do końca|Za tydzień trzeba wygrać]."],
    rywal: ["[Sprawiedliwy remis|Remis w porządku], [chyba nikt nie narzeka|pozdrawiamy]."],
  },
  zapowiedz: {
    plus: ["#typ#! [Jedziemy|Dawaj|Wierzę w chłopaków]!", "[Będę|Będziemy całą rodziną|Biorę syna i idziemy]! #typ#.", "[Trzy punkty muszą zostać u nas|Czas na rewanż|To nasz mecz], [czuję to|bez dwóch zdań]."],
    neutralny: ["#typ#. [Rywal w formie, więc łatwo nie będzie|Ważne, żeby nie stracić szybko gola|Wszystko w głowach]."],
    troska: ["[Byle bez kontuzji|Oby pogoda dopisała|Byle nie jak ostatnio]. #typ#."],
    humor: ["[Przyjdę, jeśli żona pozwoli|Biorę termos i krzesełko|Idę, nawet jakby śnieg padał]. #typ#!"],
    rywal: ["[Do zobaczenia w sobotę|Szykujcie się|Przyjeżdżamy po punkty]😉 #typ#."],
  },
  przyjscie: {
    plus: ["[Witamy|Witaj w drużynie|Powodzenia u nas]! [Liczymy na gole|Pokaż się z dobrej strony|Niech się dobrze gra]!", "[Wreszcie ktoś na {pozycjaB}|Tego nam brakowało|Wzmocnienie na papierze konkretne]. [Witamy|Powodzenia]!"],
    neutralny: ["[Kto to?|Ktoś coś wie o nim?|Pierwsze słyszę.] [Zobaczymy na boisku|Boisko zweryfikuje|Oby był wzmocnieniem].", "[W {odKlubMs}|W poprzednim klubie] [grał regularnie|był podstawowym zawodnikiem|zbierał dobre recenzje]? [Ktoś widział go w akcji?|Zobaczymy.]"],
    ironia: ["[{kwota} za zawodnika, którego nikt nie zna?|Kolejny „wzmocnieniem”?|Ilu jeszcze ich przyjdzie?] [Oby się udało|Trzymam kciuki, ale sceptycznie]."],
    statystyk: ["[Rocznik {rocznik}, {pozycja}|{wiek} lat, {pozycja}] — [pasuje do profilu drużyny|młody, więc jest przyszłość|doświadczenie się przyda]."],
  },
  odejscie: {
    plus: ["[Dziękujemy|Dzięki za wszystko|Powodzenia], {imieKrotko}! [Zawsze będziesz tu mile widziany|Szacunek za lata w klubie|Wszystkiego dobrego]."],
    zawod: ["[Szkoda, dobry chłopak|Szkoda, ale taka piłka|Tego się nie spodziewałem|Szkoda, był ważny dla drużyny]. [Kto go zastąpi?|Mam nadzieję, że klub ma plan]."],
    ironia: ["[Najlepsi odchodzą, a potem się dziwimy|Znowu sprzedajemy najlepszych|I kto teraz będzie strzelał?]"],
  },
  przeciek: {
    sceptyk: ["#sceptyk#.", "[Bez potwierdzenia klubu nie wierzę|Sezon ogórkowy dla plotek widzę], [ale zobaczymy|ale kto wie]."],
    plus: ["[Jak to prawda, to dobrze|Byle w drużynie był spokój|Oby to wyszło na dobre]."],
    troska: ["[Oby to nie rozbiło szatni|Ważne, żeby to nie wpłynęło na wyniki|Takie rzeczy powinny zostać w szatni]."],
  },
  prasa: {
    plus: ["[Dobrze napisane|Mądry tekst|Prawda]. [Zgadzam się w stu procentach|Nic dodać, nic ująć]."],
    ironia: ["[Dziennikarze znowu wiedzą lepiej|Ciekawe, skąd oni to biorą|Nagłówek mocniejszy niż treść]."],
    neutralny: ["[Coś w tym jest|Częściowo się zgadzam|Ciekawe, co na to klub]."],
  },
  sklad: {
    troska: ["[Ktoś wie, czy {lawka} jest zdrowy?|Czy {lawka} ma kontuzję?|Co z {lawkaN}?] [Na treningu podobno był|Dawno go nie widziałem w pierwszym składzie]."],
    zlosc: ["[Dlaczego {lawka} nie gra?|{lawka} na ławce? Serio?] #apel#!"],
    plus: ["[Debiut {debiutD}!|Brawo, {debiut}!] [Wychowanek|Chłopak stąd] — [pięknie|tak trzymać|niech gra więcej]!", "[Młodzież dostaje szansę|Fajnie, że młodzi grają|Na to czekaliśmy]. [Brawo trener|Szacunek za odwagę]!"],
    neutralny: ["[Pewnie decyzja trenera|Trener widzi treningi, my nie|Może chodzi o taktykę]. [Poczekajmy|Nie oceniajmy za szybko]."],
  },
  tabela: {
    plus: ["[Pięknie to wygląda|Oby tak zostało|Lubię ten widok]!", "[Byle utrzymać formę|Jeszcze dużo grania|Krok po kroku]."],
    zawod: ["[Nie tak to miało wyglądać|Trzeba się wziąć w garść|Na razie bieda]."],
    neutralny: ["[Liga jest długa|Wszystko jeszcze możliwe|Za wcześnie na wnioski]."],
  },
  kontuzja: {
    troska: ["[Zdrowiej szybko|Wracaj szybko|Dużo zdrowia|Trzymamy kciuki]{zdrowiejKto}!", "[Szkoda, akurat był w formie|Tego nam brakowało|Pech]. [Wracaj silniejszy|Zdrowia]!"],
  },
  kronika: {
    plus: ["[Gratulacje|Brawo|Piękna sprawa]! [Niech trwa|Tak trzymać|Kolejne przed nami]!", "[Historia się pisze|Do zapamiętania|To trzeba oprawić w ramkę]."],
    weteran: ["#pamietam#[a teraz piszą historię nowi|i dalej mnie to wzrusza|dobrze, że ktoś to liczy]."],
  },
  mem: {
    humor: ["[Hahaha|Ha, dobre|Leżę|Złoto|Płaczę ze śmiechu]", "[Wysyłam do szwagra|Wieszam w szatni|Zapisuję]", "[Prawda|Za prawdziwe|Bolesne, ale prawdziwe]"],
  },
  lokalne: {
    plus: ["[Super inicjatywa|Brawo|Fajnie, że ktoś to robi|Dziękujemy]!", "[Będę|Przyjdę|Wpadnę z dziećmi]!", "[Mogę pomóc|Zapisuję się|Ja też chętnie]."],
    neutralny: ["[O której?|Gdzie dokładnie?|A w razie deszczu?]", "[Udostępniam|Podaję dalej|Dam znać sąsiadom]."],
    humor: ["[Byle nie jak ostatnio|Tylko niech znowu nie leje|Pamiętam, jak skończyło się poprzednio]😅"],
  },
  rywal: {
    humor: ["[Nie cieszymy się… no dobra, trochę|Bez komentarza|Ojej, jaka szkoda]😉", "[Sąsiedzi mają swoje problemy|U sąsiadów pochmurno]. [Pozdrawiamy|Trzymajcie się tam]."],
    plus: ["[Szacunek, wygrali|Mają formę], [trzeba to przyznać|ale w derbach liczy się co innego]."],
  },
};

/** Odpowiedzi na komentarze (dyskusje pod wpisem). */
export const ODP: Record<string, string[]> = {
  zgoda: ["[Dokładnie|Święta racja|Podpisuję się|Też tak uważam]{dopisek}", "[Tak jest|No właśnie|Otóż to]{dopisek}"],
  spor: ["[Przesadzasz|Nie zgodzę się|Spokojnie|Bez przesady], [jeden mecz to nie sezon|w tabeli jesteśmy {miejsce}.|ten skład dopiero się zgrywa|trzeba dać czas]", "[A co, ty byś lepiej zagrał?|Łatwo krytykować z trybuny|Na kanapie każdy jest trenerem]😉"],
  info: ["[Z tego, co wiem|Podobno|Słyszałem, że], [{lawka} trenował normalnie|to decyzja trenera|chodzi o taktykę|rywal grał bardzo nisko]", "[Sprawdzałem|Patrzyłem w tabelę]: {statystyka}"],
};
export const DOPISKI = ["", "", ".", "!", ", nic dodać", ", nic ująć", " — tak trzeba"];

/** Teksty postów oficjalnych / autorów (wg typu postu). */
export const POST: Record<string, string[]> = {
  wynikKlub: [
    "[⏱ KONIEC MECZU|🔚 Koniec spotkania|📣 Po meczu|🏁 Gwizdek końcowy] | {wynikPelny}[|. {zKomentarzem}]\n{strzelcyLinia}[Dziękujemy za doping|Dziękujemy kibicom za wsparcie|Do zobaczenia w następnej kolejce|Dzięki, że byliście z nami]!",
  ],
  wynikKlubNisko: [
    "[Wynik|Po meczu|Koniec]: {wynikPelny}. {strzelcyLinia}[Dziękujemy wszystkim, którzy przyszli|Dzięki za doping|Dziękujemy za wsparcie]! [Następny mecz: {nastepnyPelny}.|]",
  ],
  komWyniku: ["{zwyciestwoOpis}", "[Ważne|Cenne] trzy punkty", "[Ciężki|Trudny] mecz", "Podział punktów", "Gramy dalej"],
  zapowiedz: [
    "[🔜 Zapowiedź|📅 Najbliższy mecz|⚽ Dzień meczowy coraz bliżej|📣 Przed nami] | {zapowiedzPara}. [Początek o {godz}|Gramy o {godz}|Start: {godz}]. [{bilety}|] [Widzimy się na trybunach|Przyjdź i wesprzyj drużynę|Liczymy na Was]!",
  ],
  przyjscie: [
    "[✍️ Witamy|🆕 Nowy zawodnik|🤝 Mamy to|📝 Wzmocnienie]! {imieNazwisko} [dołącza do drużyny|zostaje zawodnikiem {klubD}|podpisał kontrakt z {klubN}]{odKlubu}. [Pozycja: {pozycja}|Gra na pozycji: {pozycja}], wiek: {wiek}. [Powodzenia|Witaj w drużynie|Witaj w {klubMsBez}]!",
  ],
  odejscie: [
    "[🙏 Dziękujemy|👋 Pożegnanie|💙 Dzięki za wszystko], {imieNazwisko}! [Zawodnik przechodzi do {doKlubD}|Nowym klubem zawodnika jest {doKlub}|Zawodnik kończy przygodę z {klubN}]. [Powodzenia|Wszystkiego dobrego na dalszej drodze]!",
  ],
  przeciek: [
    "[Podobno|Słyszałem, że|Ptaszki ćwierkają, że|Nieoficjalnie:|Z dobrze poinformowanych źródeł:] {plotka}. #zrodlo#",
  ],
  prasa: ["[Czytaliście?|Ciekawy tekst|No proszę|Gazeta pisze o nas|Wrzucam dla tych, co nie widzieli] 👇"],
  kronika: ["[Piękna chwila|Historia pisze się na naszych oczach|Warto odnotować|Gratulacje]! 👇"],
  kontuzja: ["[🚑 Informacja medyczna|ℹ️ Komunikat|🏥 Wieści z gabinetu]: {imieNazwisko} — {uraz}. [Przerwa potrwa ok. {tyg}.|Zawodnika czeka {tyg} przerwy.] [Wracaj szybko|Trzymamy kciuki|Zdrowiej szybko]!"],
  tabela: ["[📊 Tabela po {kol}. kolejce|📈 Sytuacja w tabeli|🧮 Liczymy punkty]: {klub} [na {miejsce}. miejscu|— {miejsce}. miejsce], {pkt} pkt[| ({bilans})]. {tabelaKomentarz}"],
  sklad: [
    "[Ktoś wie, czemu|Pytanie do znających temat: czemu|Może ktoś wytłumaczy, dlaczego] {lawka} [nie zagrał|siedział na ławce|nawet się nie rozgrzewał] [z {rywalN}|w ostatnim meczu]? [Pytam serio|Bez złośliwości, ciekawi mnie to].",
  ],
  debiut: ["[Debiut|Pierwszy mecz w seniorach] {debiutD} ({wiekDebiut})! [Chłopak z naszej akademii|Wychowanek|Młody, ambitny], [oby to był początek dużej kariery|pięknie|niech się rozwija]! 👏"],
  rywal: ["[U sąsiadów|Wieści od sąsiadów|A tymczasem u rywala zza miedzy]: {wynikRywala}. [No cóż|Bez komentarza|Tak tylko wrzucam]…"],
};

export const PLOTKI: Record<string, string[]> = {
  awantura: ["w szatni było ostatnio głośno — trener i {im} mieli [ostrą|poważną] wymianę zdań", "{im} i trener [nie są ostatnio w najlepszych stosunkach|mieli spięcie po treningu]"],
  transfer: ["{im} [myśli o zmianie klubu|rozgląda się za nowym klubem|poprosił o transfer]", "[ktoś pyta o|kilka klubów pyta o] {imB}, a [on sam nie mówi nie|zawodnik chętnie by posłuchał]"],
  podwyzka: ["{im} dostał lepsze warunki", "{im} [wywalczył podwyżkę|ma nową umowę na lepszych warunkach]"],
  kapitan: ["opaska kapitana trafia do {imD}", "{im} ma być nowym kapitanem"],
  grozba: ["trener postawił {imC} [ultimatum|twarde warunki]", "{im} [usłyszał, że musi się poprawić|jest pod ścianą u trenera]"],
  obietnica: ["{im} usłyszał od trenera, że dostanie szansę", "trener obiecał {imC} więcej minut"],
  zlamana: ["{im} [jest rozczarowany, bo obiecane minuty nie przyszły|czeka na szansę, której ciągle nie ma]"],
  pochwala: ["trener [bardzo chwali|nie może się nachwalić] {imB} na treningach", "{im} [robi furorę na treningach|ma świetny okres na treningach]"],
  kara: ["{im} [dostał karę finansową|ma problem z regulaminem drużyny]"],
  przeprosiny: ["trener i {im} [wyjaśnili sobie wszystko|podali sobie ręce po ostatnim spięciu]"],
  zart: ["w szatni [dobra atmosfera|dużo śmiechu], a {im} [jest duszą towarzystwa|rozbawia wszystkich]"],
};

/** Lokalne grupy mieszkańców (niższe ligi): życie wokół boiska. */
export const LOKALNE: string[] = [
  "[Czy ktoś jedzie na mecz do {wyjazdMiasto}?|Jedzie ktoś w sobotę na wyjazd?] [Szukam miejsca w aucie dla siebie i syna|Potrzebuję podwózki, zwrócę za paliwo]. [Dziękuję|Z góry dzięki]!",
  "[Kto zostawił|Ktoś zgubił] [niebieską bluzę|klucze z breloczkiem|okulary przeciwsłoneczne|parasol] [w szatni|na ławce przy boisku|pod trybuną] po meczu? [Leży u gospodarza obiektu|Do odebrania w {sklep}|Oddam właścicielowi].",
  "[Prośba do wszystkich|Apel]: [nie jeździmy autami po murawie|psy na smyczy przy boisku|po meczu zabieramy śmieci ze sobą]. [Dziękujemy za zrozumienie|Szanujmy wspólne boisko].",
  "[Bufet na najbliższym meczu|W sobotę przy boisku]: [drożdżówki|ciasto domowe|kiełbasa z grilla|grochówka], [kawa z termosu|herbata z cytryną]. [Dochód na stroje dla trampkarzy|Dochód na piłki dla młodzików|Cały dochód na klub]!",
  "[Szukamy chętnych|Potrzebne ręce do pracy] [do koszenia boiska|do malowania linii|do naprawy siatki za bramką|do sprzątania szatni] w [sobotę|niedzielę] o [8:00|9:00|10:00]. [Kawa i drożdżówka na nas|Kiełbasa po pracy gwarantowana]!",
  "[Zbiórka na nowe siatki do bramek|Zbieramy na nowe piłki dla dzieci|Zbiórka na ławki dla kibiców] — [puszka stoi w {sklep}|można wpłacać u kierownika drużyny|zbieramy przy wejściu na mecz]. [Każda złotówka się liczy|Dziękujemy z góry]!",
  "Ktoś wie, o której [jutro|w sobotę|w niedzielę] mecz? [Na plakacie na przystanku|Na tablicy przy sklepie] [{godz}|jedna godzina], a [w internecie|na profilu klubu] [inna|jeszcze inna]…",
  "[Trampkarze|Młodziki|Orliki] [wygrali turniej w {okolica}|zagrali świetny turniej|zdobyli puchar na turnieju gminnym]! [Gratulacje dla dzieciaków i trenera|Brawo maluchy]! 👏",
  "[Festyn przy boisku|Piknik rodzinny na boisku|Mecz oldbojów] w [sobotę|niedzielę] — [dmuchańce dla dzieci|loteria fantowa|grochówka z kotła|pokaz strażaków z OSP]. [Zapraszamy całe rodziny|Przyjdźcie tłumnie]!",
  "[Dziękujemy|Wielkie podziękowania dla] {sponsor} za [nowe stroje|piłki|wsparcie przy remoncie szatni]! [Tak się buduje lokalny klub|Bez takich ludzi by nas nie było].",
  "[Na boisku od wczoraj|Od tego tygodnia przy boisku] [nowe ławki|świeżo pomalowane bramki|nowa siatka za bramką|nowy zegar]. [Brawo dla wszystkich, którzy pomogli|Pięknie to wygląda]!",
];

/** Memy opisane tekstem: scena × podpis. */
export const MEMY = {
  scena: [
    "kot w szaliku klubowym siedzi przed telewizorem", "dziadek z termosem na pustej trybunie w deszczu", "pies z piłką w pysku patrzy w obiektyw",
    "kosiarka stoi na środku boiska", "chłopiec w za dużej koszulce klubu krzyczy z radości", "rozmazane zdjęcie z telefonu — gol z perspektywy płotu",
    "trener rysuje coś na tablicy, nikt nic nie rozumie", "kierownik drużyny niesie sześć worków z piłkami naraz", "ławka rezerwowych pod parasolami",
    "ktoś szuka piłki w pokrzywach za bramką", "bufetowa nalewa herbatę z ogromnego termosu", "cały sektor patrzy w telefony na wynik innego meczu",
    "bramkarz leży na trawie i patrzy w niebo", "statysta w kurtce wycina „100” z kartonu", "gołąb siedzi na poprzeczce",
  ],
  gora: {
    wygrana: ["Rywal przed meczem: „łatwe trzy punkty”", "My po {wynik} z {rywalN}", "Gdy {strzelec} wchodzi w pole karne", "Kibice {klubD} w sobotę wieczorem", "Ja w poniedziałek w pracy"],
    porazka: ["Plan na mecz z {rywalN}", "My po pierwszym kwadransie", "Obrona przy stałym fragmencie", "Ja wracający z meczu", "Kibic po {wynik}"],
    remis: ["Gdy oba zespoły chcą wygrać", "Mecz z {rywalN} w skrócie", "Remis {wynik}", "Ja próbujący się cieszyć z punktu"],
    zapowiedz: ["Kibice przed meczem z {rywalN}", "Ja w piątek wieczorem", "Szalik gotowy od środy", "Gdy w sobotę mecz, a żona planuje zakupy"],
  },
  dol: {
    wygrana: ["„Kto by pomyślał?”", "„Spokojnie, panowie, mamy to”", "„Tak się gra!”", "„To nie był przypadek”", "„Jeszcze jeden i idę spać”"],
    porazka: ["„Wszystko pod kontrolą”", "„Za tydzień będzie lepiej… prawda?”", "„Kto zostawił otwartą bramę?”", "„Czy można już iść do domu?”", "„Nie pytajcie”"],
    remis: ["„No i co teraz?”", "„Punkt to punkt”", "„Ani śmiać się, ani płakać”", "„Każdy dostał po trochu”"],
    zapowiedz: ["„Tym razem na pewno”", "„Wierzę!”", "„Szykujcie się”", "„Odliczam godziny”"],
  },
};
