// Bank fragmentów komentarza. Zdania składane są z kilku części (okrzyk + opis + kontekst + reakcja drugiego głosu),
// a każda część ma wiele wariantów — liczba kombinacji idzie w setki tysięcy, a pamięć fraz (los.ts) pilnuje,
// żeby ten sam fragment nie wrócił w meczu ani w kolejnych meczach.
//
// Zasady gramatyki (żeby nie było złych końcówek):
// • drużyna ({dr}, {rw}) występuje tylko w zdaniach BEZ orzeczenia odmienianego przez rodzaj/liczbę („prowadzenie {drD}”,
//   „{dr} w natarciu”) — bo „Wisła”, „Górnik” i „gospodarze” wymagają innych końcówek czasownika;
// • zawodnik ({zaw}) jest zawsze mężczyzną w liczbie pojedynczej — czasowniki w formie męskiej;
// • D = dopełniacz (i biernik osobowy), N = narzędnik — z engine/odmiana.ts.
//
// Sloty: {zaw} {zawD} {zawN} — główny aktor; {asy} {asyD} — asystujący; {br} {brD} {brN} — bramkarz rywala;
// {we} {sch} {schD} — zmiana; {dr} {drD} {drN} — drużyna aktora; {rw} {rwD} {rwN} — rywal; {wynik}; {min}; {powod};
// {widzowie}; {proc}; {stadion}; {miasto}; {n}; {wiek}; {gole}.

export type Pula = readonly string[];

// ——————————————————————— GOL — mowa (TV, region, stream, radio) ———————————————————————
export const OKRZYK: Record<string, Pula> = {
  emocjonalny: ["GOOOOL!", "Jeeest!", "Bramka, bramka, bramka!", "Tak jest!", "No i jest!", "Siatka faluje!", "Jest gol, jest gol!", "GOL! GOL! GOL!", "Jeeest, jest, jest!", "No jest! Jest!"],
  rzeczowy: ["Gol.", "Bramka.", "Jest bramka.", "I mamy gola.", "Trafienie!", "Piłka w siatce.", "Gol — zapisujemy.", "Bramka, i to zasłużona."],
  poeta: ["Piłka całuje siatkę!", "Siatka zatrzepotała jak żagiel!", "Ach, co za chwila!", "I stało się!", "Jest! Futbol w najczystszej postaci!", "Ten moment zostanie w pamięci!", "Piłka znalazła drogę do domu!"],
  gawedziarz: ["No i proszę bardzo!", "A nie mówiłem?!", "No i doczekaliśmy się!", "I co, kto nie wierzył?", "Ha! Jest!", "No i mamy to!", "Proszę, proszę, proszę!"],
};
export const OKRZYK_RADIO: Pula = ["Proszę Państwa, gol!", "Proszę Państwa, bramka!", "Halo, halo, jest gol!", "Uwaga, uwaga — bramka!", "Jest bramka, proszę Państwa!"];
export const OKRZYK_STREAM_NASI: Pula = ["Gol dla nas!", "Jeeest! Nasi trafiają!", "Tak jest, chłopaki!", "Jest! Jest! Jest! Nasz gol!", "Kocioł! Gol dla nas!", "No i jest nasz gol!"];
export const OKRZYK_STREAM_ONI: Pula = ["Niestety, gol dla gości.", "No cóż… tracimy bramkę.", "Zimny prysznic.", "Ech, bramka dla rywali.", "Szkoda. Tracimy gola.", "Niedobrze — piłka w naszej siatce."];

export const OPIS_GOLA: Record<string, Pula> = {
  dystans: [
    "{zaw} huknął z dystansu — nie do obrony!", "{zaw} zaryzykował z daleka i piłka wpada przy słupku!", "Bomba {zawD} zza pola karnego!",
    "{zaw} przymierzył z dwudziestu metrów — prosto w okienko!", "Strzał z dystansu {zawD} i {br} tylko odprowadza piłkę wzrokiem!",
    "{zaw} uderzył z woleja zza szesnastki — co za trafienie!", "{zaw} złożył się do strzału z daleka i trafił w samo okienko!",
    "Petarda {zawD}! Piłka leciała jak z armaty!", "{zaw} podciął piłkę z dystansu, ta przelatuje nad {brN}!", "Uderzenie {zawD} z dwudziestu pięciu metrów — po koźle, w róg!",
  ],
  pole: [
    "{zaw} wykańcza akcję strzałem z kilkunastu metrów!", "{zaw} w polu karnym — przyjęcie, strzał, gol!", "{zaw} odnalazł się w tłoku i trafił po ziemi!",
    "Płaski strzał {zawD} w długi róg!", "{zaw} nie zmarnował takiej okazji!", "{zaw} obrócił się z piłką i huknął pod poprzeczkę!",
    "Zamieszanie w polu karnym, a najprzytomniejszy był {zaw}!", "{zaw} dopadł do odbitej piłki i dobił z bliska!", "{zaw} strzałem w krótki róg zaskoczył {brD}!",
    "Wymiana podań na jeden kontakt i {zaw} kończy akcję!", "{zaw} wpadł w pole karne i przy bliższym słupku — gol!",
  ],
  samnasam: [
    "{zaw} sam na sam z {brN} — i zimna krew!", "{zaw} wyszedł na czystą pozycję i spokojnie przelobował {brD}!", "{zaw} minął {brD} i wturlał piłkę do pustej bramki!",
    "Sam na sam, zwód, gol — {zaw} jak z podręcznika!", "{zaw} uciekł obrońcom i strzelił obok wychodzącego {brD}!", "{zaw} pomknął sam na bramkę — i nie pomylił się!",
    "Prostopadłe podanie, {zaw} sam przed {brN} — i gol!", "{zaw} wygrał wyścig z obrońcą i płaskim strzałem pokonał {brD}!",
  ],
  glowka: [
    "{zaw} głową po dośrodkowaniu!", "{zaw} wyskoczył najwyżej i strzałem głową pokonał {brD}!", "Główka {zawD} — i piłka w siatce!",
    "{zaw} wbiegł przed obrońcę i trącił piłkę głową!", "Dośrodkowanie, {zaw} w powietrzu, gol!", "{zaw} szczupakiem! Co za odwaga!",
    "Centra z boku, a {zaw} głową w długi róg!", "{zaw} zawisł w powietrzu i skierował piłkę głową do siatki!",
  ],
  wolny: [
    "{zaw} z rzutu wolnego — nad murem, w okienko!", "Rzut wolny {zawD} i piłka ląduje dokładnie tam, gdzie chciał!", "{zaw} przymierzył ze stałego fragmentu — mur podskoczył, piłka przeleciała!",
    "Stały fragment jak z treningu — {zaw} i gol!", "{zaw} podkręcił piłkę nad murem — {br} nawet nie drgnął!", "Wolny {zawD} — i piłka w samym okienku!",
  ],
  rozny: [
    "Rzut rożny i {zaw} głową!", "Po rożnym najwyżej wyskoczył {zaw}!", "{zaw} wygrywa walkę w powietrzu po kornerze!", "Korner, zamieszanie, a {zaw} dokłada głowę!",
    "Rożny, piłka na bliższy słupek i {zaw} przedłuża ją do siatki!", "Stały fragment — {zaw} urwał się obrońcy i strzelił głową!",
  ],
  karny: [
    "{zaw} pewnie z jedenastu metrów!", "{zaw} — rozbieg, strzał… gol! {br} w jedną stronę, piłka w drugą!", "Pewny strzał {zawD} z karnego!",
    "{zaw} wytrzymał presję — gol z rzutu karnego!", "{zaw} uderzył mocno w środek — {br} rzucił się w bok!", "Jedenastka wykorzystana — {zaw} w róg, przy samym słupku!",
    "{zaw} z zimną krwią z wapna!",
  ],
  samoboj: [
    "Pech! {zaw} pakuje piłkę do własnej bramki!", "Samobój! {zaw} chciał wybić, a skierował piłkę do siatki!", "Nieszczęście {zawD} — trafienie do własnej bramki!",
    "Rykoszet od {zawD} i piłka w siatce — samobójcze trafienie!", "{zaw} interweniował tak niefortunnie, że zaskoczył własnego bramkarza!", "Kuriozalny gol — {zaw} do własnej siatki!",
  ],
};

export const ASYSTA: Pula = [
  "Asysta: {asy}.", "Podawał {asy}.", "Kapitalne podanie {asyD}!", "{asy} wyłożył jak na tacy.", "A wszystko po zagraniu {asyD}.",
  "Świetne dogranie {asyD}.", "{asy} z asystą.", "Ostatnie podanie — {asy}.", "Brawa też dla {asyD} za podanie.",
];

export const KONTEKST_WYNIKU: Record<string, Pula> = {
  otwarcie: ["Prowadzenie {drD}!", "{wynik} — pierwsza bramka w tym meczu!", "Otwarcie wyniku!", "Lody przełamane — {wynik}!", "{wynik}! Mamy pierwszego gola!", "Worek z bramkami rozwiązany — {wynik}!"],
  wyrownanie: ["Wyrównanie! {wynik}!", "Mamy remis — {wynik}!", "Wszystko od nowa — {wynik}!", "I znowu remis — {wynik}!", "{wynik}! Wszystko trzeba zaczynać od początku!", "Remis! Gra zaczyna się od nowa!"],
  kontakt: ["Kontaktowy gol! {wynik}.", "{wynik} — jeszcze nie wszystko stracone dla {drD}!", "Kontakt złapany — {wynik}!", "{wynik}! Mecz znowu żyje!", "Gol kontaktowy — robi się ciekawie!"],
  podwyzszenie: ["{wynik}! Prowadzenie {drD} rośnie!", "Podwyższenie na {wynik}!", "{wynik} — robi się nieciekawie dla {rwD}!", "{wynik}! Dwie bramki zapasu!", "{wynik} i spokój w szeregach {drD}."],
  ponownie: ["Znowu prowadzenie {drD}! {wynik}.", "{wynik} — {dr} znów z przodu!", "Odpowiedź błyskawiczna — {wynik}!", "{wynik}! Remis nie trwał długo!"],
  pogrom: ["{wynik}! To już jest pogrom!", "{wynik} — demolka!", "{wynik}! Kolejny cios dla {rwD}.", "{wynik} — {rw} na deskach.", "{wynik}! Rozbiórka w biały dzień!"],
  zwyciezki: ["{wynik} w samej końcówce — to może być gol na wagę trzech punktów!", "{wynik}! Czy to gol na wagę zwycięstwa?", "{wynik} — i zegar teraz gra dla {drD}!"],
  odrabianie: ["{wynik} — {dr} wciąż z tyłu, ale pościg trwa.", "{wynik}. Pościg trwa!", "{wynik} — nadzieja wraca!"],
};

export const KONTEKST_MINUTY: Record<string, Pula> = {
  start: ["I to już na samym początku!", "Ledwo zaczęliśmy, a już gol!", "Kibice jeszcze nie usiedli, a tu bramka!", "Błyskawiczny początek!"],
  doPrzerwy: ["Tuż przed przerwą — najlepszy moment na gola!", "Gol do szatni!", "Na chwilę przed gwizdkiem na przerwę!", "To zmienia rozmowę w szatni!"],
  poPrzerwie: ["Szybko po zmianie stron!", "Ledwo wyszli z szatni!", "Druga połowa zaczyna się od mocnego akcentu!"],
  doliczony: ["W doliczonym czasie!", "Rzutem na taśmę!", "W ostatnich sekundach!", "Gol w doliczonym — szaleństwo!"],
  koncowka: ["W samej końcówce!", "Pięć minut przed końcem!", "Na finiszu meczu!"],
};

export const KONTEKST_ZAWODNIKA: Record<string, Pula> = {
  dublet: ["Dublet {zawD}!", "Drugi gol {zawD} w tym meczu!", "{zaw} po raz drugi!", "Dwa gole {zawD} — świetny dzień!"],
  hattrick: ["Hat-trick! {zaw} ma trzy gole!", "Klasyczny hat-trick {zawD}!", "Trzeci gol {zawD} — piłka meczowa należy do niego!"],
  wiecej: ["{n}. gol {zawD} w tym meczu — niesamowite!", "{zaw} strzela po raz {n}. — kosmos!"],
  pierwszy: ["Pierwszy gol {zawD} w tym sezonie!", "{zaw} przełamał się — pierwsze trafienie w sezonie!", "Wreszcie! {zaw} z pierwszym golem w sezonie!"],
  premiera: ["Premierowe trafienie w tym sezonie.", "Otwiera swój licznik goli w tym sezonie.", "Pierwsza bramka w nowych rozgrywkach."],
  sezon: ["To jego {n}. gol w sezonie.", "{zaw} ma już na koncie {gole} w sezonie.", "Licznik {zawD}: {gole} w tym sezonie.", "{n}. trafienie {zawD} w tych rozgrywkach."],
  jubileusz: ["Jubileuszowe, {n}. trafienie w karierze!", "{n}. gol w karierze {zawD} — okrągła liczba!"],
  mlody: ["A ma dopiero {wiek} lat!", "{wiek}-latek z zimną krwią!", "Młodzież wchodzi do gry — {wiek} lat i taki gol!"],
  wychowanek: ["Wychowanek klubu — trybuny to kochają!", "Własny wychowanek, a to smakuje podwójnie!", "Chłopak stąd — i strzela dla swoich!"],
  kapitan: ["Kapitan daje przykład!", "Kapitan bierze sprawy w swoje ręce!", "Opaska zobowiązuje — gol kapitana!"],
  obronca: ["Obrońca, a strzela jak rasowy napastnik!", "Gol stopera — takie też się liczą!", "Obrońca w roli snajpera!"],
  zmiennik: ["Dżoker z ławki!", "Zmiennik, który wszedł w {n}. minucie — co za zmiana!", "Trener miał nosa — rezerwowy trafia!"],
};

export const EKSPERT_GOL: Record<string, Pula> = {
  taktyk: [
    "Proszę zobaczyć, jak rozjechała się linia obrony {rwD}. Za duże odległości między stoperami.", "To było przygotowane. Przesunięcie na jedną stronę i szybkie przeniesienie gry.",
    "Druga piłka wygrana, a potem już tylko kwestia wykończenia.", "Nikt nie przypilnował strefy przed polem karnym. Błąd w organizacji.",
    "Pressing się opłacił — odbiór wysoko i od razu do przodu.", "{zaw} zszedł z pozycji i nikt za nim nie poszedł. Krycie strefowe ma swoje wady.",
    "Boczny obrońca podłączył się do akcji i zrobił przewagę. Książkowo.", "Trzy podania i bramka. Tak się atakuje szybko.",
  ],
  zrzeda: [
    "Obrońcy przyglądali się jak w teatrze. Ja bym zdjął połowę w przerwie.", "Bramkarz musi to mieć. Musi! Nie ma dyskusji.", "Za moich czasów za takie krycie siedziałoby się na trybunach.",
    "Ładny gol, nie powiem. Ale jak można zostawić tyle miejsca?", "Takie bramki traci się na podwórku, a nie w lidze.", "Tragiczne krycie. Ale gol jest gol.",
    "No dobrze, strzelił. Ale gdzie była obrona? Na kawie?", "Ja to bym obrońcom obciął premie. Za darmo oddali.",
  ],
  luzak: [
    "No i pięknie! Aż mi się kawa wylała.", "O, to lubię! Prosto, skutecznie, bez filozofii.", "Kibice dziś nie żałują, że przyszli!",
    "Takie gole to się ogląda w powtórkach do rana.", "{zaw} będzie dziś stawiał w szatni, mówię wam.", "Brawo! Trzeba się cieszyć, póki można.",
    "Mówiłem przed meczem, że będą gole? No to są!", "Cudo. Po prostu cudo.",
  ],
  byly_napastnik: [
    "Instynkt. Tego się nie da nauczyć — albo się ma, albo nie.", "Pierwszy kontakt z piłką był kluczowy. Potem już tylko spokój.", "Napastnik czeka na taką piłkę cały mecz. Dostał — wykorzystał.",
    "Zauważcie, jak on się ustawił przed strzałem. Pół kroku przed obrońcą.", "Nie myślał, uderzył. I o to chodzi.", "W polu karnym trzeba być bezczelnym. {zaw} był.",
    "Ja bym strzelił tak samo. No, może trochę mocniej.", "Snajper zawsze wie, gdzie spadnie piłka.",
  ],
  byly_bramkarz: [
    "Bramkarz był bez szans, nie ma się do czego przyczepić.", "Moim zdaniem bramkarz był źle ustawiony — za daleko od bliższego słupka.", "Z perspektywy bramkarza: ręce nie miały gdzie pójść. Świetny strzał.",
    "Tu bramkarz mógł wyjść wcześniej. Pół sekundy spóźnienia.", "Zasłonięty, piłka przeszła między nogami obrońcy — nie widział jej do końca.", "Bez szans. Tak się wykańcza akcje.",
    "Rękawice same nie bronią — tu trzeba było szybciej zareagować.", "Bramkarz zrobił, co mógł. Strzał był za dobry.",
  ],
};
export const EKSPERT_KARNY_GOL: Pula = ["Pewnie, w róg, bramkarz w drugą stronę. Wzorowo.", "Rzut karny to głowa, nie nogi. Wytrzymał.", "Tego się nie broni.", "Spokojny rozbieg, patrzył na bramkarza do końca. Klasa.", "Mocno i precyzyjnie — bramkarz mógł tylko zgadywać."];
export const EKSPERT_SAMOBOJ: Pula = ["Pech, ale obrońca nie miał gdzie się podziać.", "Ech, nieszczęście. Chciał dobrze, wyszło jak zawsze.", "Takie rzeczy się zdarzają, ale w takim momencie boli podwójnie.", "Nie ma co go winić, piłka szła w jego nogi.", "Brak komunikacji z bramkarzem. Jeden krzyk i nie byłoby tematu."];
export const STREAM_NASI_GOL: Pula = ["Brawo, chłopaki!", "Tak się gra u siebie!", "Kocioł na trybunach!", "Słyszycie ten stadion?!", "Do przodu, panowie!", "Piękny widok z naszej kamery!"];
export const STREAM_ONI_GOL: Pula = ["Głowy do góry, jeszcze jest czas.", "Trzeba się otrząsnąć.", "Nic straconego, gramy dalej.", "Szkoda tej sytuacji, mogło być inaczej.", "Teraz trzeba odpowiedzieć."];

// ——————————————————————— GOL — relacja tekstowa i kibic z telefonem ———————————————————————
export const JAK_GOL: Record<string, Pula> = {
  dystans: ["z dystansu", "bombą zza szesnastki", "strzałem z daleka"], pole: ["z bliska", "z pola karnego", "po ziemi w róg"],
  samnasam: ["w sytuacji sam na sam", "po rajdzie na bramkę", "z zimną krwią sam na sam"], glowka: ["głową", "główką po dośrodkowaniu", "głową z bliska"],
  wolny: ["z rzutu wolnego", "z wolnego nad murem"], rozny: ["głową po rożnym", "po kornerze"], karny: ["z karnego", "z jedenastki"], samoboj: ["samobój", "do własnej bramki"],
};
export const TEKST_GOL_NASI: Pula = [
  "⚽ GOOOL! {zaw} {jak}! {wynik}! 💪", "⚽ JEEEST! {zaw} {jak} i mamy {wynik}! 🔥", "⚽ BRAMKA! {zaw} {jak}! {wynik}! Dawaj, dawaj!", "⚽ {zaw} {jak}! {wynik}! Tak się gra! 💚",
  "⚽ Gol! Strzelcem {zaw}, {jak}. {wynik}!", "⚽ GOL!!! {zaw}! {wynik}! Trybuny wariują 🙌", "⚽ {wynik}! {zaw} {jak} — piękna akcja!",
];
export const TEKST_GOL_ONI: Pula = [
  "😩 Tracimy gola. {zaw} {jak}. {wynik}.", "Niestety, {wynik}. Gola dla {drD} strzelił {zaw}.", "😕 {wynik}. {zaw} {jak}. Głowy do góry!", "Bramka dla rywali — {zaw}. {wynik}. Gramy dalej!",
  "Zimny prysznic: {zaw} {jak}, {wynik}.", "{wynik}. Chwila nieuwagi i {zaw} to wykorzystał.",
];
export const KOMENTARZE_GOL_NASI: Pula = [
  "Brawo! 👏👏", "Kocham ten klub ❤️", "A mówiłem, że strzeli!", "Dawaj, jeszcze jeden!", "Pozdrowienia z delegacji, trzymam kciuki! ✊", "Ale petarda 😍", "Tak jest!!!", "Szkoda, że mnie tam nie ma 😭",
  "Najlepszy zawodnik w lidze, mówię wam", "Leciiiimy! 🚀", "Mama strzelca dumna 😄",
];
export const KOMENTARZE_GOL_ONI: Pula = [
  "Obrona śpi…", "Co ten bramkarz robi?!", "Spokojnie, odrobimy.", "No k***a, znowu to samo.", "Sędzia, był faul!", "Trener, zmiany!", "Ehh… 😞", "Jeszcze nic straconego!",
  "Kto tak kryje?", "Głowy do góry chłopaki 💪",
];
export const KIBIC_GOL_NASI: Pula = [
  "JEEEST! {zaw} strzela! Widzieliście to?!", "Gol, gol, gooool! {zaw}! Kamera mi się trzęsie, sorry!", "{zaw}, kocham cię, chłopie! {wynik}!", "Ale wpakował! {wynik}! Ludzie skaczą przy barierce!",
  "Jest! Jest! {zaw}! Telefon mi prawie wypadł!", "No i co, panowie?! {wynik}! {zaw}!", "Gooool! Pan Zdzisiu z bufetu aż wybiegł!", "GOL! {zaw}! Szwagier mało mnie nie przewrócił!", "Jest! {wynik}! Klaksony na parkingu!", "{zaw} strzela! {wynik}! Tak jest!", "Wpadło! {zaw}! Ludzie, co za radość!", "No i {zaw} trafia! {wynik}, chłopaki!"];
export const KIBIC_GOL_ONI: Pula = [
  "No i masz babo placek. {wynik}.", "Ech… {zaw} nam wpakował. {wynik}.", "K***a mać, jak można tak bronić…", "Dobra, nic się nie stało, gramy dalej. {wynik}.",
  "No nie… {wynik}. Kto go krył?!", "Cisza na boisku, tylko goście się drą. {wynik}.", "Eh, {wynik}. Znowu stały fragment.", "Wpadło nam. {wynik}. Szkoda.", "No to {wynik}. Trzeba gonić.", "Cholera, {zaw} trafił. {wynik}.", "Tracimy. {wynik}. Ale walczymy dalej!"];
export const SZWAGIER_GOL_NASI: Pula = [
  "Mówiłem ci, że ten chłopak umie kopnąć.", "Stawiam kiełbasę, że będzie jeszcze jeden.", "Hehe, bramkarz w szoku.", "Tak to się gra, a nie jak w zeszłym tygodniu.",
  "Nagrałeś? Wyślij mi potem.", "Jego ojciec też tak strzelał, pamiętam.", "No, to rozumiem!", "Widzisz? Mówiłem, że dziś wygramy.", "Ten to ma nogę, chłopie.", "Ha! Bramkarz nawet się nie ruszył.", "Teraz już z górki.", "Za taki gol to bym mu postawił obiad."];
export const SZWAGIER_GOL_ONI: Pula = [
  "Ja bym tam stał bliżej słupka.", "Mówiłem, że ten obrońca jest za wolny.", "Spokojnie, oni zawsze tracą pierwsi.", "No to teraz musimy dwa strzelić.", "Sędzia z ich gminy, mówię ci.", "Nasz bramkarz chyba zaspał.", "Mówiłem trenerowi, żeby grać trójką z tyłu.", "Bez paniki, jeszcze dużo czasu.", "Taki gol to tylko w B-klasie.", "Przecież tam był spalony!", "No to się zaczęło."];

// ——————————————————————— Kartki ———————————————————————
export const ZOLTA: Pula = [
  "Żółta kartka dla {zawD}.", "{zaw} ukarany żółtą kartką.", "Sędzia sięga do kieszeni — żółta dla {zawD}.", "Kartonik dla {zawD}.", "{zaw} trafia do notesu sędziego.",
  "Żółta dla {zawD} za {powod}.", "{zaw} z żółtą kartką za {powod}.", "Upomnienie dla {zawD}.",
];
export const CZERWONA: Pula = [
  "Czerwona kartka! {zaw} wylatuje z boiska!", "Sędzia nie miał wyjścia — czerwień dla {zawD}!", "{zaw} musi opuścić plac gry! {dr} w osłabieniu!",
  "Czerwona! {zaw} schodzi do szatni przed czasem!", "Wykluczenie {zawD}! To może zmienić losy meczu!",
];
export const DRUGA_ZOLTA: Pula = [
  "Druga żółta i w konsekwencji czerwona — {zaw} schodzi z boiska!", "{zaw} z drugą żółtą kartką! {dr} w dziesiątkę!", "Druga żółta dla {zawD}! Koniec meczu dla niego!",
  "Sędzia pokazuje drugą żółtą, a potem czerwoną — {zaw} wylatuje!",
];
export const EKSPERT_ZOLTA: Pula = [
  "Słusznie. Faul taktyczny, przerwał akcję.", "Musiał to zrobić, inaczej szła kontra.", "Trochę na wyrost, moim zdaniem.", "Teraz musi uważać do końca meczu.",
  "Niepotrzebna kartka. Głupia strata.", "Sędzia trzyma mecz w ryzach i dobrze.", "Za gadanie? Szkoda nerwów.", "To było spóźnione wejście, kartka się należała.", "Kartka dla porządku.", "Sędzia zapamiętał wcześniejsze przewinienia.", "Wejście na pograniczu, ale żółta na miejscu.", "Ta kartka może jeszcze zaważyć.", "Bez sensu, w tym miejscu nie było zagrożenia.", "Dyscyplina — tego brakuje w tym zespole."];
export const EKSPERT_CZERWONA: Pula = [
  "To zmienia cały mecz.", "Gra w dziesiątkę przez tyle minut to katorga.", "Brak głowy. Kompletny brak głowy.", "Teraz trener musi przebudować ustawienie.",
  "Zostawił kolegów na lodzie.", "Czerwona słuszna, nie ma o czym dyskutować.",
];

// ——————————————————————— Urazy, zmiany ———————————————————————
export const URAZ: Pula = [
  "{zaw} leży na murawie, potrzebna pomoc.", "Kłopoty {zawD} — wbiegają medycy.", "{zaw} kuleje — to nie wygląda dobrze.", "Przerwa w grze, opatrywany jest {zaw}.",
  "{zaw} siada na trawie i daje znak ławce.", "Niepokojący obrazek: {zaw} trzyma się za nogę.",
];
export const EKSPERT_URAZ: Pula = ["Oby to nic poważnego.", "Na takim boisku o uraz nietrudno.", "Szkoda chłopaka, był w dobrej dyspozycji.", "To wyglądało groźnie. Trzymamy kciuki.", "Mięśnie przy tej pogodzie potrafią zaskoczyć."];
export const ZMIANA: Pula = [
  "Zmiana w zespole {drD}: {we} za {schD}.", "{we} wchodzi, {sch} schodzi.", "{sch} kończy występ, w jego miejsce {we}.", "Roszada: na boisku pojawia się {we}.",
  "Świeża krew — {we} zmienia {schD}.", "Zmiana: schodzi {sch}, wchodzi {we}.", "Trener reaguje — {we} na boisku.", "{sch} dostaje oklaski, wchodzi {we}.",
];
export const EKSPERT_ZMIANA: Record<string, Pula> = {
  NAP: ["Więcej siły w ataku.", "Trener szuka gola.", "Świeży napastnik na zmęczonych obrońców — dobry pomysł.", "Ten chłopak potrafi zrobić różnicę w polu karnym."],
  POM: ["Świeże nogi w środku pola.", "Zmiana w środku — trzeba odzyskać kontrolę.", "Więcej biegania w drugiej linii."],
  OBR: ["Trener zamyka mecz.", "Dodatkowy obrońca — sygnał, że wynik ma być dowieziony.", "Zmiana na utrzymanie wyniku."],
  BR: ["Zmiana bramkarza — rzadki widok.", "Bramkarz z ławki musi być od razu gotowy."],
  uraz: ["Zmiana wymuszona urazem.", "Nie było wyboru — kontuzja.", "Plan trenera trzeba zmieniać w locie."],
};

// ——————————————————————— Sytuacje ———————————————————————
export const OBRONA: Pula = [
  "{br} broni!", "Świetna interwencja {brD}!", "{br} na posterunku!", "{br} wyciąga się jak struna!", "{br} pewnie łapie piłkę.", "Parada {brD}!",
  "{br} odbija piłkę na bok!", "Refleks {brD}!", "{br} końcami palców!", "{br} wybija na rzut rożny!",
"{br} zatrzymuje strzał!", "{br} w dobrym miejscu!", "Udana interwencja {brD}!", "{br} broni na raty!", "{br} przenosi piłkę nad poprzeczką!", "Pewny chwyt {brD}."];
export const OBRONA_STRZELEC: Pula = ["Strzał {zawD}, ale {br} na miejscu!", "{zaw} uderza, {br} broni!", "Groźnie po strzale {zawD} — {br} czujny!", "{zaw} próbuje, {br} nie daje się zaskoczyć."];
export const EKSPERT_OBRONA: Pula = [
  "Dobra robota bramkarza.", "Tam trzeba było uderzyć mocniej.", "Bramkarz ratuje swoich.", "Ustawienie bramkarza — wzorowe.", "Za blisko bramkarza, łatwa piłka.",
  "Tak się zarabia na kontrakt.", "Strzał był do obrony, ale i tak trzeba to zrobić.",
"Pewne ręce.", "Bramkarz czytał ten strzał od początku.", "Dobre wyjście do piłki.", "Tu zdecydował refleks.", "Bez kompleksów między słupkami.", "Gdyby nie on, byłoby już po meczu.", "Za słabo, za centralnie — łatwa robota dla bramkarza.", "Bramkarz ma dziś swój dzień."];
export const SLUPEK: Pula = [
  "Słupek! Ależ szczęście {rwD}!", "Obramowanie bramki ratuje {rwD}!", "Słupek! O centymetry!", "W słupek! Było tak blisko!", "Piłka odbija się od słupka!",
  "Poprzeczka drży! Nie wpadło!", "{zaw} trafia w słupek!",
];
export const PUDLO_A: Pula = [
  "Niecelnie.", "Obok słupka.", "Nad poprzeczką.", "{zaw} pudłuje.", "Za lekko i za wysoko.", "Strzał w trybuny.", "Daleko od bramki.", "Minimalnie obok!",
  "{zaw} uderza, ale piłka mija bramkę.", "{zaw} przestrzelił.", "Strzał {zawD} — wysoko nad bramką.", "{zaw} z woleja — nie trafił czysto.", "Uderzenie z ostrego kąta, w boczną siatkę.",
  "{zaw} próbował płasko, piłka toczy się obok słupka.", "Strzał zablokowany przez obrońcę.", "{zaw} szukał dalszego rogu — o metr za daleko.", "Uderzenie głową, ale nad poprzeczką.",
  "Piłka po strzale {zawD} ląduje za bramką.", "{zaw} skiksował.", "Strzał z dystansu — bramkarz tylko odprowadza piłkę wzrokiem.",
];
export const PUDLO_B: Pula = ["", "", "", "", "Szkoda!", "Mogło być groźnie.", "Trzeba było podawać.", "Coś tam jednak było.", "Kibice łapią się za głowy.", "Wyraźnie nie ten dzień do strzelania.", "Bramkarz nawet nie musiał interweniować.", "Na trybunach jęk zawodu."];
export const KARNY_PODYKTOWANY: Pula = [
  "Rzut karny! Sędzia wskazuje na wapno!", "Jedenastka dla {drD}!", "Karny! Faul w polu karnym!", "Gwizdek i ręka w stronę punktu — karny!", "Sędzia nie ma wątpliwości — rzut karny!",
];
export const EKSPERT_KARNY: Pula = ["Był kontakt. Karny słuszny.", "Bardzo naiwne zachowanie obrońcy.", "Kontrowersja! Ja tu faulu nie widzę.", "Wejście spóźnione, noga zahaczona — karny.", "Niepotrzebnie wchodził wślizgiem w polu karnym."];
export const KARNY_OBRONIONY: Pula = ["{br} broni karnego!", "Wyczuł go! {br} zatrzymuje jedenastkę!", "Obroniony karny! {br} bohaterem!", "{br} rzuca się w dobry róg — obronił!"];
export const KARNY_PUDLO: Pula = ["{zaw} marnuje karnego!", "Pudło z jedenastu metrów!", "Obok! {zaw} nie trafia z karnego!", "Nad poprzeczką! Zmarnowany rzut karny!"];
export const NIEUZNANY: Pula = ["Gol nieuznany — spalony!", "Radość przedwczesna — bramka anulowana.", "Chorągiewka w górze, gola nie ma.", "Spalony! Bramka się nie liczy."];
export const NIEUZNANY_VAR: Pula = ["VAR anuluje bramkę — spalony!", "Analiza wideo i gol anulowany.", "Powtórka nie zostawia złudzeń — spalony, bramki nie ma."];

// ——————————————————————— Przerwa, koniec, start ———————————————————————
export const PRZERWA: Pula = ["Koniec pierwszej połowy. {wynikP}.", "Sędzia zaprasza do szatni — {wynikP}.", "Przerwa! Do szatni przy wyniku {wynik}.", "Gwizdek na przerwę, {wynikP}.", "Pierwsza połowa za nami: {wynikP}.", "Przerwa. Na tablicy {wynikP}.", "Czas na herbatę w szatni — {wynikP}.", "Sędzia kończy pierwszą połowę. {wynikP}.", "Po pierwszych czterdziestu pięciu minutach: {wynikP}.", "Do przerwy {wynikP}."];
export const DRUGA_POLOWA: Pula = ["Ruszyła druga połowa!", "Wznawiamy grę — druga odsłona.", "Zaczynamy drugą połowę.", "Druga połowa — piłka w grze!", "Po przerwie piłka znów w grze.", "Gwizdek — gramy dalej!", "Drużyny wróciły na murawę, zaczynamy drugą połowę.", "Ostatnie czterdzieści pięć minut, piłka w grze!", "Druga część meczu — zobaczymy, co przyniosła rozmowa w szatni.", "Wracamy na boisko. Druga połowa!", "Startuje druga połowa — przed nami decydujące minuty."];
export const KONIEC: Pula = ["Koniec meczu! {wynikP}.", "Sędzia kończy spotkanie — {wynikP}.", "Ostatni gwizdek! {wynikP}.", "Po meczu! {wynikP}.", "To już jest koniec — {wynikP}.", "Koniec! Sędzia zabiera piłkę — {wynikP}.", "Trzy gwizdki i po wszystkim: {wynikP}.", "Mecz zakończony. {wynikP}.", "Finał spotkania — {wynikP}.", "Gasną emocje, zostaje wynik: {wynikP}."];

// ——————————————————————— Wypełniacze ———————————————————————
export const GRA: Pula = [
  "Gra toczy się w środku pola.", "Spokojne rozegranie {drD} od tyłu.", "{dr} — długa wymiana podań, ale bez przyspieszenia.", "Sporo walki, mało piłki.",
  "Piłka wędruje od skrzydła do skrzydła.", "Faul w środku pola, sędzia puszcza grę — korzyść.", "Aut dla {drD} na wysokości pola karnego.", "Przerwa w grze, zawodnik poprawia getry.",
  "Długie podanie za plecy obrońców — za mocno.", "Odbiór w środku pola i szybka kontra… ale podanie niedokładne.", "Rzut z autu, piłka szybko wraca do środka.",
  "Przepychanki przy linii bocznej, sędzia uspokaja.", "Bramkarz wznawia grę długim wykopem.", "Pojedynki główkowe w środku pola — twardo, ale czysto.",
  "Akcja skrzydłem, dośrodkowanie wybite.", "Piłka w aucie — trochę oddechu dla obu stron.", "Rozegranie krótkie, cierpliwe.", "Wślizg i odbiór — czysto zagrane.",
"Gra przenosi się pod pole karne.", "Krótki rozegrany rzut wolny — nic z tego nie wynika.", "Obrońcy wymieniają piłkę między sobą.", "Próba prostopadłego podania — przechwyt.", "Dośrodkowanie z prawej strony, piłka mija wszystkich.", "Szybka wymiana podań na jeden kontakt.", "Zawodnik leży po starciu, ale już wstaje.", "Piłka odbija się od nogi i wychodzi na rzut rożny.", "Trener z ławki macha rękami — chce szybszej gry.", "Kapitan uspokaja kolegów."];
export const PRESJA: Pula = ["Wyraźna przewaga {drD} w ostatnich minutach.", "Napór {drD} — rywale nie mogą wyjść z własnej połowy.", "Fala za falą — ataki {drD}.", "Coraz śmielsze ataki {drD}.", "{dr} zdecydowanie przy piłce.", "Teraz inicjatywa po stronie {drD}."];
export const POGODA: Record<string, Pula> = {
  deszcz: ["Deszcz zacina, murawa coraz bardziej śliska.", "Piłka nabiera prędkości na mokrej trawie.", "Zawodnicy ślizgają się przy każdym zwodzie.", "Kałuże przy linii bocznej, piłka staje w miejscu."],
  snieg: ["Śnieg prószy — obsługa pilnuje, żeby linie było widać.", "Linie ledwo widać spod śniegu.", "Zimowa sceneria — futbol w śniegu ma swój urok."],
  mroz: ["Mróz szczypie, oddechy zawodników widać jak parę.", "Twarda, zmrożona murawa — piłka skacze nieobliczalnie.", "Rękawiczki na rękach, czapki na głowach — zimno."],
  wiatr: ["Wiatr robi swoje — długie podania lądują w aucie.", "Z wiatrem łatwiej, pod wiatr — mordęga.", "Podmuchy zmieniają tor lotu piłki."],
  upal: ["Upał daje się we znaki, tempo siada.", "Żar leje się z nieba, zawodnicy szukają wody przy linii.", "W taki skwar każdy sprint kosztuje podwójnie."],
  mgla: ["Mgła gęstnieje — z drugiej strony boiska widać tylko sylwetki.", "Przy takiej mgle bramkarz widzi piłkę w ostatniej chwili.", "Mleko nad boiskiem, ledwo widać chorągiewki."],
  sztorm: ["Wichura targa siatkami, piłka żyje własnym życiem.", "Wiatr urywa głowę, długie piłki to loteria."],
  slonce: ["Piękne słońce, idealne warunki do gry.", "Pogoda wymarzona, murawa w świetnym stanie.", "Słońce świeci, kibice dopisali — futbolowe popołudnie."],
  pochmurno: ["Pochmurno, ale sucho — dobre warunki do grania.", "Szare niebo, ale murawa w dobrym stanie."],
};
export const FREKWENCJA: Record<string, Pula> = {
  komplet: ["Komplet publiczności — {widzowie} widzów!", "Stadion wypełniony po brzegi — {widzowie} osób.", "Nie ma wolnego miejsca — {widzowie} kibiców."],
  duzo: ["{widzowie} widzów na trybunach — {proc}% pojemności.", "Dziś na stadionie {widzowie} kibiców.", "Frekwencja dopisała: {widzowie} osób."],
  malo: ["Pustawo — ledwie {widzowie} osób na trybunach.", "Skromna frekwencja: {widzowie} widzów.", "Trybuny świecą pustkami — {widzowie} kibiców."],
  wies: ["Przy barierkach jakieś {widzowie} osób i dwa psy.", "Około {widzowie} kibiców — prawie cała wieś przyszła.", "{widzowie} osób przy linii, kilka rowerów opartych o płot."],
};
export const DERBY: Pula = ["Derby to derby — tabela się nie liczy.", "W derbach każdy pojedynek jest na noże.", "Atmosfera derbów — gęsta jak smoła.", "Derby! Tu się gra o honor, nie tylko o punkty.", "W takich meczach nogi same niosą."];

export const EKSPERT_WYP: Record<string, Pula> = {
  taktyk: ["{dr} — linia obrony wysoko, a za plecami za dużo miejsca.", "Brakuje mi zawodnika między liniami.", "Boczni obrońcy za rzadko podłączają się do ataku.", "Pressing jest, ale bez asekuracji.", "Środek pola to dziś klucz do tego meczu.", "Zwróćmy uwagę na odległości między formacjami — za duże.", "Druga piłka — kto ją wygrywa, ten rządzi.", "Za mało ruchu bez piłki w środku.", "Skrzydłowi za szeroko, brakuje łącznika.", "Widać plan na stałe fragmenty — i dobrze.", "Szybkie przejście do ataku to ich największa broń.", "Obrona za płasko, nikt nie asekuruje.", "Rotacja pozycji w ataku — ciekawe rozwiązanie.", "Gra przez środek nie przechodzi, trzeba szukać boków."],
  zrzeda: ["Dużo biegania, mało grania.", "Nikt nie chce wziąć gry na siebie.", "Podanie do tyłu, podanie w bok… nuda.", "Kiedyś to się grało do przodu!", "Ja za to bym biletów nie kupił.", "Ile można dośrodkowywać na aferę?", "Gdzie jest odwaga w tej drużynie?", "Kto ich uczył tak podawać?", "Długa piłka i módl się — to nie jest plan.", "Za dużo gadania z sędzią, za mało grania.", "Ten środek pola stoi jak słupy.", "Jak tak dalej pójdzie, zasnę.", "Kondycja? Jakiej kondycji?", "Ja bym im wszystkim kazał biegać po meczu."],
  luzak: ["Mecz się rozkręca, czuję to.", "Kibice chcą gola, ja też.", "Nie narzekam, oglądam z przyjemnością.", "Fajnie się to ogląda, mimo wszystko.", "Takie mecze lubię — otwarte, z jajem.", "Spokojnie, gole przyjdą.", "Fajna atmosfera, aż chce się grać.", "Chłopaki się starają, to widać.", "Uśmiech na twarzy, piłka przy nodze — tak ma być.", "Ja bym tu chętnie wszedł na dziesięć minut.", "Mecz dla koneserów, ale ja jestem koneserem.", "Każdy kibic znajdzie tu coś dla siebie."],
  byly_napastnik: ["Napastnicy są odcięci od podań.", "Trzeba częściej uderzać, bramkarz nie jest z gumy.", "Napastnik musi dostać piłkę w polu karnym, a nie na trzydziestym metrze.", "Brakuje ruchu bez piłki z przodu.", "Jedna dobra piłka i będzie gol — ja to czuję.", "Napastnik musi być egoistą, a tu za dużo podawania.", "Trzeba wbiegać na bliższy słupek, tam padają gole.", "Za mało dośrodkowań na głowę.", "Napastnik bez piłki to jak samochód bez paliwa.", "Ja bym spróbował z dystansu, bramkarz stoi wysoko.", "Pierwsze tempo — tego dziś brakuje."],
  byly_bramkarz: ["Bramkarze na razie mają spokojny mecz.", "Zwracam uwagę na grę nogami bramkarza — bardzo pewna.", "Przy tej pogodzie bramkarz musi uważać na odbicia.", "Komunikacja bramkarza z obrońcami — tu jest problem.", "Bramkarz musi krzyczeć, ustawiać mur, rządzić polem karnym.", "Bramkarz dobrze skraca kąt, widać szkołę.", "Przy dośrodkowaniach bramkarz musi wychodzić odważniej.", "Wznowienia od bramki — za długie, za przewidywalne.", "Bramkarz to też pierwszy rozgrywający.", "Na takim boisku piłka po koźle potrafi zaskoczyć.", "Dobrze, że bramkarz się rozgrzał porządnie przed meczem."],
};

export const TEKST_WYP: Pula = [
  "Gramy w środku pola, wynik bez zmian.", "Nasi przeważają, brakuje ostatniego podania.", "Walka na całym boisku, {wynik}.", "Rzut rożny dla nas — nic z tego.", "Goście próbują kontr, nasi czujni.",
  "Sędzia gwiżdże dużo fauli, gra się rwie.", "Wynik wciąż {wynik}. Trzymajcie kciuki!", "Dobra akcja lewą stroną, dośrodkowanie za mocne.",
];
export const KOMENTARZE_WYP: Pula = ["Dawać, chłopaki!", "Kiedy gol?", "Pozdro z Holandii, śledzę relację 🇳🇱", "Jaki wynik?", "Sędzia znowu kalosz?", "Wiem, że dacie radę 💪", "Kto gra na bramce?", "Relacja na medal, dzięki admin!", "Ile ludzi na meczu?"];
export const KIBIC_WYP: Pula = [
  "Dobra, nic się nie dzieje, pokażę wam trybunę.", "Zimno, ręce mi grabieją.", "Pan Józek z bufetu właśnie przyniósł kiełbaski.", "Sorry za obraz, ktoś mi zasłania.",
  "Przy barierce sami znajomi, pozdrawiamy!", "Piłka znowu za płotem, młody leci szukać.", "Nasi grają lewą stroną, tam jest dziura.", "Sędzia ma chyba dziś zły dzień.",
  "Wiatr taki, że czapkę mi zwiało.", "Bateria 30%, ale nagrywam do końca!",
];
export const SZWAGIER_WYP: Pula = ["Daj mi zobaczyć, nic nie widzę przez ten telefon.", "Ten sędzia to chyba z gminy obok.", "Za moich czasów to my tu wygrywali sześć zero.", "Ten lewy obrońca to syn sołtysa?", "Idę po kiełbasę, nie strzelać beze mnie.", "Mówię ci, zaraz coś wpadnie."];

/** Powód kartki z silnika → biernik do zdania „za {powod}” (większość form jest taka sama jak w mianowniku). */
export function powodKartki(opis: string): string {
  const o = (opis || "").trim().toLowerCase();
  if (!o || o === "druga żółta") return "faul";
  if (o === "gra na czas") return "grę na czas";
  if (/symul/.test(o)) return "symulowanie";
  return o;
}

// ——————————————————————— Dopiski (druga część zdania wypełniaczy — kompozycja A + B) ———————————————————————
export const KIBIC_WYP2: Pula = [
  "Na boisku tymczasem bez zmian.", "Wynik dalej {wynik}.", "Gramy dalej.", "Nic się nie dzieje, ale klimat jest.", "Ktoś ma ładowarkę?", "Piszcie w komentarzach, kto ogląda!",
  "Pozdro dla tych, co nie mogli przyjść.", "Za chwilę pokażę ławkę rezerwowych.", "Sędzia coś tam liczy na palcach.", "Kiełbasa po 8 zł, polecam.", "Słychać tylko nasze krzyki i wronę.", "Trawa wysoka, piłka staje.",
];
export const KIBIC_WYP_A: Pula = [
  "Dobra, nic się nie dzieje, pokażę wam trybunę.", "Zimno, ręce mi grabieją.", "Pan Józek z bufetu właśnie przyniósł kiełbaski.", "Sorry za obraz, ktoś mi zasłania.", "Przy barierce sami znajomi.",
  "Piłka znowu za płotem, młody leci szukać.", "Nasi grają lewą stroną, tam jest dziura.", "Sędzia ma chyba dziś zły dzień.", "Wiatr taki, że czapkę mi zwiało.", "Bateria 30%, ale nagrywam do końca.",
  "Trener naszych coś się wydziera przy linii.", "Na parkingu ktoś trąbi, chyba na naszą cześć.", "Bramkarz gości stoi i drapie się po głowie.", "Dziadek obok mnie komentuje lepiej niż w telewizji.",
  "Kierownik drużyny biega z wiaderkiem wody.", "Słońce mi świeci prosto w ekran.", "Pies sołtysa wbiegł na boisko, już go łapią.", "Chłopaki z juniorów podają piłki.", "Ktoś z ławki krzyczy: grać na nogę!",
  "Kolejny aut, dzisiaj chyba rekord.", "Kamera mi się trzęsie, bo skaczę z zimna.", "Na tablicy wyników ktoś ręcznie przekłada cyfry.",
];
export const TEKST_WYP2: Pula = ["Dalej!", "Trzymajcie kciuki!", "Jesteśmy z Wami! 💪", "Do boju!", "Wynik: {wynik}.", "Relacja trwa, zostańcie z nami.", "💚", "Walczymy!", "Cierpliwie…", "Dajemy radę!"];
export const TEKST_WYP_A: Pula = [
  "Gramy w środku pola, wynik bez zmian.", "Nasi przeważają, brakuje ostatniego podania.", "Walka na całym boisku.", "Rzut rożny dla nas — nic z tego.", "Goście próbują kontr, nasi czujni.",
  "Sędzia gwiżdże dużo fauli, gra się rwie.", "Dobra akcja lewą stroną, dośrodkowanie za mocne.", "Strzał z dystansu, ale nad bramką.", "Rzut wolny dla nas z 25 metrów — w mur.", "Spokojne rozegranie, szukamy luki.",
  "Goście cofnięci, bronią się całym zespołem.", "Mocne wejście rywala, nasz zawodnik już wstał.", "Trener przestawia ustawienie.", "Nasza obrona pewna, bez nerwów.", "Gra się wyrównała.",
  "Boisko ciężkie, sporo walki w powietrzu.", "Kolejny aut, kolejna przepychanka.", "Nasza ławka już rozgrzewa zmienników.",
];
export const KOMENTARZE_A: Pula = [
  "Dawać, chłopaki!", "Kiedy gol?", "Pozdro z Holandii, śledzę relację 🇳🇱", "Jaki wynik?", "Sędzia znowu kalosz?", "Wiem, że dacie radę 💪", "Kto gra na bramce?", "Relacja na medal, dzięki admin!",
  "Ile ludzi na meczu?", "Pozdrowienia z pracy, nie mogłem przyjść 😢", "Dajcie znać jak gol!", "Trener, więcej odwagi!", "Ten nasz nowy z przodu jest szybki jak strzała", "Słychać was aż u mnie na osiedlu 😄",
  "Wujek gra? Pozdro wujek!", "Murawa da radę po tym deszczu?", "Admin, dzięki że jesteś!", "Kto stoi na bramce u gości?", "Bez nerwów, mamy czas", "Byle do zwycięstwa",
];
export const SZWAGIER_A: Pula = [
  "Daj mi zobaczyć, nic nie widzę przez ten telefon.", "Ten sędzia to chyba z gminy obok.", "Za moich czasów to my tu wygrywali sześć zero.", "Ten lewy obrońca to syn sołtysa?", "Idę po kiełbasę, nie strzelać beze mnie.",
  "Mówię ci, zaraz coś wpadnie.", "Ja bym tego środkowego zmienił.", "Oni grają za wąsko, trzeba skrzydłami.", "Ten ich napastnik to grał kiedyś w okręgówce.", "Herbata w termosie, chcesz?",
  "Ten nasz bramkarz to złote ręce, ale nogi drewniane.", "Trzeba im krzyknąć, żeby szybciej grali.", "Ja w ich wieku to biegałem jak sarna.", "Zobacz, jak ten mały kiwa.", "Czemu oni ciągle grają do tyłu?",
  "Sędzia liniowy znowu zaspał.", "Na wiosnę będzie lepiej, mówię ci.", "Ten numer dziewięć się nie męczy, w ogóle nie biega.",
];
export const GRA2: Pula = [
  "", "", "", "Tempo spada.", "Bez większego zagrożenia.", "Kibice domagają się więcej.", "Na razie bez konkretów.", "Wynik wciąż {wynik}.", "Gra się zagęszcza.", "Cierpliwość będzie dziś kluczem.",
];

// ——————————————————————— Tekst i kibic: przerwa, druga połowa, koniec, obrony ———————————————————————
export const TEKST_PRZERWA: Pula = ["⏸ Przerwa! {wynikP}.", "⏸ Do szatni przy wyniku {wynik}.", "⏸ Koniec pierwszej połowy: {wynikP}.", "⏸ Przerwa. Na tablicy {wynik}, wracamy za kwadrans!", "⏸ Pierwsza połowa za nami — {wynikP}.", "⏸ Gwizdek na przerwę. {wynik}!"];
export const TEKST_DRUGA: Pula = ["▶️ Druga połowa rozpoczęta!", "▶️ Gramy dalej — druga połowa!", "▶️ Wracamy! Startuje druga część meczu.", "▶️ Druga połowa w toku, trzymajcie kciuki!", "▶️ Piłka w grze — druga odsłona."];
export const TEKST_KONIEC: Pula = ["🏁 KONIEC! {wynikP}. Dzięki, że byliście z nami!", "🏁 Po meczu: {wynikP}. Dziękujemy za doping!", "🏁 Sędzia kończy mecz — {wynikP}.", "🏁 Koniec spotkania! {wynikP}. Do zobaczenia za tydzień!", "🏁 {wynikP} — to już koniec. Dzięki za śledzenie relacji!"];
export const KIBIC_PRZERWA: Pula = ["Przerwa, {wynik}. Idę po herbatę, zaraz wracam.", "Przerwa! {wynik}. Bateria do ładowania, wracam za chwilę.", "Do szatni, {wynik}. Kolejka do bufetu już się ustawia.", "Przerwa, {wynik}. Trener coś tam tłumaczy przy ławce.", "No to przerwa. {wynik}, kto by pomyślał."];
export const KIBIC_DRUGA: Pula = ["Dobra, wracamy, druga połowa!", "Jesteśmy z powrotem, gramy drugą połowę.", "Druga połowa, kamera włączona!", "Wróciłem, herbata wypita, gramy!", "No to lecimy z drugą połową."];
export const KIBIC_KONIEC: Pula = ["Koniec! {wynikP}. Dzięki za oglądanie, bateria zaraz padnie!", "Po meczu, {wynikP}. Do zobaczenia za tydzień!", "Sędzia gwiżdże koniec — {wynikP}. Narka!", "Koniec, {wynikP}. Idę uścisnąć chłopakom ręce.", "I po wszystkim: {wynikP}. Dzięki, że byliście!"];
export const KIBIC_OBRONA: Pula = ["Uuu, blisko! Bramkarz wyciągnął.", "Ale strzał! Obronił, cholercia.", "Bramkarz {br} dziś w formie.", "Jeszcze trochę i by wpadło!", "Bramkarz złapał, jakby to nic.", "Ojej, obronione w ostatniej chwili!", "Strzał prosto w bramkarza, szkoda.", "{br} rzucił się jak kot!"];
export const TEKST_OBRONA: Pula = ["🧤 Groźny strzał, {br} broni.", "Blisko! {br} na posterunku.", "Strzał {zawD}, bramkarz czujny.", "🧤 Świetna parada {brD}!", "Uderzenie z dystansu — {br} pewnie łapie.", "🧤 {br} wybija na róg.", "Groźnie pod bramką, ale {br} górą."];

export const KIBIC_KARNY: Pula = ["Karny! Sędzia pokazał na wapno!", "Jedenastka! No to teraz nerwy.", "Karny dla {drD}! Ktoś się przewrócił w szesnastce.", "Sędzia gwiżdże karnego, ludzie się kłócą przy barierce.", "Wapno! Kto będzie strzelał?"];
export const TEKST_KARNY: Pula = ["❗ Rzut karny dla {drD}!", "❗ Jedenastka dla {drD}!", "❗ Sędzia dyktuje karnego — dla {drD}.", "❗ Karny! Faul w polu karnym."];
export const KIBIC_ZOLTA: Pula = ["Żółtko dla {zawD}.", "{zaw} z kartką, sędzia się rozkręca.", "Kartka dla {zawD}, no ale faul był.", "Sędzia wyciąga żółtą — {zaw}.", "{zaw} dostaje żółtą, ludzie gwiżdżą.", "Kartonik dla {zawD}, spokojnie chłopie."];
export const KIBIC_CZERWONA: Pula = ["Czerwona! {zaw} do domu!", "Wyleciał {zaw}! Gramy dziesięciu na jedenastu.", "No i {zaw} wyleciał, sędzia bez litości.", "Czerwień! {zaw} schodzi, a ludzie się wydzierają.", "{zaw} z czerwoną, no to teraz będzie ciężko."];
export const KIBIC_ZMIANA: Pula = ["Zmiana, wchodzi {we}.", "{sch} schodzi, wchodzi {we}, zobaczymy.", "O, {we} się rozgrzewał i wchodzi.", "Trener zmienia — {we} za {schD}.", "{we} na boisko, {sch} na ławkę.", "Wchodzi {we}, młody, szybki, zobaczymy."];

// ——— Budowanie akcji (kod akcji z generatorAkcji: Zdarzenie.akcja / ScenGol.akcja, linie „🔁” silnika) ———
/** Jak powstała bramka — zdanie komentatora PO okrzyku, zgodne ze sposobem zdobycia (budowa akcji). */
export const BUDOWA_GOLA: Record<string, Pula> = {
  odBramkarza: ["A zaczęło się od bramkarza — spokojne wyjście, podanie po podaniu.", "Cierpliwe wyprowadzenie od własnej bramki i tak to się kończy!", "Rozegranie od tyłu, przez całe boisko — modelowo."],
  krotkieWymiany: ["Atak pozycyjny, cierpliwe granie i wreszcie luka w obronie {rwD}.", "Długo klepali przed polem karnym, aż znalazła się dziura.", "Cierpliwość {drD} nagrodzona — obrona rozmontowana podaniami."],
  skrzydlo: ["Wszystko poszło skrzydłem — rywale nie zdążyli zamknąć boku.", "Akcja bokiem boiska, dogranie i jest!", "Skrzydło znów robi różnicę — obrona {rwD} rozciągnięta."],
  dlugaPilka: ["Jedno długie podanie i cała obrona {rwD} do tyłu!", "Laga do przodu, zgranie — prosto, ale skutecznie.", "Długa piłka za linię obrony, bez kombinowania."],
  kontra: ["Klasyczna kontra! Obrona {rwD} nie zdążyła wrócić.", "Szybki kontratak, trzy podania i piłka w siatce!", "Strata {rwD} pod polem karnym rywala i błyskawiczna odpowiedź!"],
  odbiorPressing: ["Pressing popłacił — odbiór wysoko i od razu strzał!", "Doskok, odbiór na połowie {rwD} i natychmiast kara!", "Wysoki pressing {drD} — rywale sami się podłożyli."],
  drybling: ["Indywidualna akcja — minął jednego, drugiego i zrobił to sam!", "Rajd z piłką przy nodze, obrońcy tylko się przyglądali.", "Popis dryblingu i taki finał!"],
  przerzut: ["Zmiana strony gry jednym podaniem i obrona {rwD} przesunięta za późno.", "Przerzut na drugą flankę — tam było pełno miejsca.", "Piłka z jednej strony na drugą i rywale rozjechani."],
  prostopadla: ["Prostopadłe podanie rozcięło obronę jak nóż!", "Jedno podanie w tempo, między stoperów — i po sprawie.", "Kluczowe było to prostopadłe zagranie — linia obrony za wysoko."],
  bladRywala: ["Prezent od obrony {rwD}! Takich błędów się nie wybacza.", "Błąd w rozegraniu {rwD} i kara bez litości.", "Niefrasobliwość w defensywie rywali — i kara natychmiast."],
  zbieranie: ["Druga piłka zebrana przed polem karnym i od razu z tego gol.", "Wybili, ale niedaleko — zebrana piłka i bramka!", "Walka o drugą piłkę wygrana i jest efekt."],
  wyrzutAutu: ["Wszystko po wyrzucie z autu — rywale zaspali!", "Długi aut w pole karne i zamieszanie zakończone golem.", "Aut, zgranie, gol — w szeregach {rwD} nikt nie upilnował stałego fragmentu."],
  klepka: ["Gra na jeden kontakt — ściana, druga ściana i gol!", "Klepka w polu karnym, obrońcy tylko patrzyli.", "Szybka wymiana podań z pierwszej piłki, piękne!"],
};
/** Gol po błędzie bramkarza (kod „!b”) — dopowiedzenie. */
export const BLAD_BRAMKARZA_GOL: Pula = ["Ale tu bramkarz musi wziąć to na siebie…", "{br} powinien to obronić, nie ma co ukrywać.", "Niestety dla {rwD} — {br} pomógł.", "Ten gol obciąża {brD}."];
/** Groźna akcja w trakcie budowania (linia „🔁” bez gola) — krótka zapowiedź komentatora. */
export const BUDOWA_AKCJI: Record<string, Pula> = {
  kontra: ["{dr} z kontrą!", "Szybki atak {drD}, rywale wracają sprintem!"], odbiorPressing: ["Odbiór wysoko i od razu atak {drD}!", "Pressing {drD} i strata rywala!"],
  skrzydlo: ["Akcja {drD} skrzydłem…", "Atak {drD} bokiem boiska…"], dlugaPilka: ["Długa piłka do przodu…", "Długie podanie w wykonaniu {drD}…"],
  prostopadla: ["Prostopadłe podanie!", "Podanie za plecy obrońców!"], bladRywala: ["Błąd w obronie {rwD}!", "Strata {rwD} pod własną bramką!"],
  drybling: ["Indywidualna akcja!", "Jeden na jeden z obrońcą…"], przerzut: ["Zmiana strony gry…", "Przerzut na drugą stronę…"],
  odBramkarza: ["Rozegranie {drD} od bramkarza…"], krotkieWymiany: ["Cierpliwe budowanie ataku {drD}…", "Atak pozycyjny {drD}…"],
  zbieranie: ["Druga piłka zebrana przez {drD}…"], wyrzutAutu: ["Aut w pole karne…"], klepka: ["Gra na jeden kontakt!"],
};
/** Krótka etykieta budowy do relacji tekstowej („Kowalski z bliska (po kontrze)”). */
export const JAK_BUDOWA: Record<string, string> = {
  odBramkarza: "po rozegraniu od bramkarza", krotkieWymiany: "po ataku pozycyjnym", skrzydlo: "po akcji skrzydłem", dlugaPilka: "po długim podaniu",
  kontra: "po kontrze", odbiorPressing: "po odbiorze pressingiem", drybling: "po indywidualnej akcji", przerzut: "po zmianie strony gry",
  prostopadla: "po prostopadłym podaniu", bladRywala: "po błędzie rywali", zbieranie: "po zebranej drugiej piłce", wyrzutAutu: "po wyrzucie z autu", klepka: "po grze na jeden kontakt",
};
/** Zdania ekspertów o golu, które opisują konkretny sposób budowy — mówimy je tylko, gdy kod akcji się zgadza (albo go brak). */
export const EKSPERT_BUDOWA: [RegExp, readonly string[]][] = [
  [/[Pp]ressing|odbiór wysoko/, ["odbiorPressing", "bladRywala"]], [/Druga piłka/, ["zbieranie"]],
  [/Boczny obrońca|przeniesienie gry/, ["skrzydlo", "przerzut"]], [/Trzy podania/, ["kontra", "klepka", "prostopadla", "odbiorPressing"]],
];
