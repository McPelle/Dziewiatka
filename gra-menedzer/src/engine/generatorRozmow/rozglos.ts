// Łatka 2.0.4 — teksty „rozgłosu” zawodnika: wpisy w serwisie Kibicownik (kibice po meczu, wpisy samego zawodnika, reakcje na
// powołanie, plotkę, transfer), wywiad po meczu z wyborem tonu, przyśpiewki z nazwiskiem (tylko pozytywne lub neutralne),
// fan-klub, wiadomości kadry i opiekuna marki sprzętowej. JEDEN generator dla obu trybów (kariera zawodnika: gracz-piłkarz,
// kariera menedżera: zawodnicy klubu gracza). Każdy gotowy tekst przechodzi przez strażnika unikalności zapisu
// (rejestr.tekstRozmowy) — systemy „media”, „kibice”, „sponsor” i „kadra”: 0 powtórek w całym zapisie.
// Treści: bez polityki, bez obrażania rywali, bez wulgaryzmów — kibice rywala i rozczarowani kibice piszą z szacunkiem.
import type { StanGry } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ, wez } from "./los";
import { tekstRozmowy, type SystemRozmowy } from "./rejestr";
import { imieP, nazwiskoP, klubP, miastoMs, odmL } from "./odmiana";
import { plecOsoby } from "./meczZawodnika";
import { dopMiasta } from "../generatorKibicow/tekst";

export type TonWywiadu = "skromnie" | "pewnie" | "krytycznie" | "dyplomatycznie";
export const TONY_WYWIADU: TonWywiadu[] = ["skromnie", "pewnie", "krytycznie", "dyplomatycznie"];
export const NAZWA_TONU_WYWIADU: Record<TonWywiadu, string> = { skromnie: "Skromnie", pewnie: "Pewnie siebie", krytycznie: "Szczerze, krytycznie", dyplomatycznie: "Dyplomatycznie" };
export type TonWpisu = "podziekowanie" | "praca" | "zart" | "rodzina" | "marka";
export const NAZWA_TONU_WPISU: Record<TonWpisu, string> = { podziekowanie: "Podziękowanie dla kibiców", praca: "Praca i cele", zart: "Z przymrużeniem oka", rodzina: "Rodzina i bliscy", marka: "Wpis z marką sponsora" };

/** Fakty o zawodniku i chwili — wszystko, co tekst może przywołać (brak faktu = alternatywa bez niego). */
export interface FaktyRozglosu {
  imie: string; nazwisko: string; klub: string; miasto?: string; numer?: number; poz?: string; wiek?: number;
  rywal?: string; rywalMiasto?: string; wynik?: string; rez?: "W" | "R" | "P"; nota?: number | null; gole?: number; asysty?: number; minuty?: number;
  kadra?: string; kadraKat?: string; marka?: string; /** „marki Velkor” / „sklepu „Gol”” */ markaD?: string; /** „marką Velkor” */ markaN?: string; fanklub?: string; obs?: number; nowyKlub?: string; plotkaKlub?: string; data?: string; ziarno: string;
}

const POZ_M: Record<string, string> = { BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik" };
const PL1 = (x: number) => x.toFixed(1).replace(".", ",");

const G: Gramatyka = {
  // ——— wpis kibica po meczu (o zawodniku) ———
  kib_W: [
    "[Co za mecz|Pięknie|Ależ to było|Brawo, chłopaki] — [{wynik} z {rywalN}|{wynik} i trzy punkty|wygrana {wynik}]! [{nazwisko} dziś [nie do zatrzymania|w wielkim stylu|na swoim poziomie]|A {nazwisko}? [Klasa|Petarda|Bardzo dobry występ]]. #kibGol# #kibKoniec#",
    "[Mówiłem, że|Wiedziałem, że|Od początku sezonu powtarzam, że] {nazwisko} [to przyszłość tego klubu|jeszcze nam namiesza w lidze|jest dla nas ważny]. [Dziś znowu to pokazał|Kolejny dowód|{wynik} z {rywalN} i znowu on]. #kibGol# #kibKoniec#",
    "[Nota ode mnie dla {nazwiskoD}: {nota}|Dla {nazwiskoD} ode mnie {nota}|Moja nota dla {nazwiskoD}: {nota}]. [Biegał za trzech|Nie odstawiał nogi|Był wszędzie|Grał z głową]. #kibKoniec#",
  ],
  kib_R: [
    "[Remis {wynik} z {rywalN}|{wynik} i po punkcie|Podział punktów]. [{nazwisko} [się starał|walczył do końca|zostawił serce na boisku], ale [zabrakło kropki nad i|piłka nie chciała wpaść|zabrakło szczęścia]|Jedyny plus? {nazwisko}]. #kibKoniec#",
    "[Mieszane uczucia po meczu z {rywalN}|Szkoda tego remisu|Punkt to punkt]. [{nazwisko} na {nota} w mojej skali|Dla {nazwiskoD} ode mnie {nota}|{nazwisko} solidnie, {nota}]. #kibKoniec#",
  ],
  kib_P: [
    "[Ciężki dzień|Bolesna porażka|Smutny wieczór] — [{wynik} z {rywalN}|przegrana {wynik}]. [Nie zrzucam tego na {nazwiskoB}|{nazwisko} przynajmniej próbował|{nazwisko} jeden z niewielu, którzy walczyli]. #kibPocieszenie#",
    "[Porażka boli|Wynik nie cieszy|Nie tak to miało wyglądać]. [{nazwisko}: {nota} ode mnie|Nota dla {nazwiskoD}: {nota}]. [Głowa do góry, wrócicie silniejsi|Następny mecz trzeba wygrać|Jesteśmy z wami mimo wszystko]. #kibKoniec#",
  ],
  kibGol: ["", "", "[Ten gol to [poezja|perełka|bramka do skrótów sezonu]|Gol jak z obrazka|Takie gole się pamięta]!"],
  kibKoniec: ["", "[#{hashtag}|#{hashtag} 💪|⚽]", "[Do zobaczenia w następnym meczu|Jedziemy dalej|Cała trybuna jest z wami]!"],
  kibPocieszenie: ["[Głowa do góry|Jeszcze się odbijemy|Wierzymy w was]!", "[Wracajcie silniejsi|Za tydzień nowy mecz|Nie poddawajcie się]."],
  kom_plus: ["[Zgadzam się|Dokładnie|Podpisuję się|100%]! #komDop#", "[Chłopak ma papiery na granie|To jeszcze nie jest jego ostatnie słowo|Niech tylko zdrowie dopisze]. #komDop#", "[Byłem na stadionie|Widziałem z trybuny|Oglądałem z synem] — [{nazwisko} robił różnicę|tak to wyglądało|potwierdzam]. #komDop#"],
  kom_neutral: ["[Dajmy mu czas|Poczekajmy na kolejne mecze|Jeszcze za wcześnie na oceny]. #komDop#", "[Zobaczymy w następnej kolejce|Forma przyjdzie|Każdy ma gorszy dzień]. #komDop#", "[Ja bym dał trochę mniej|Moim zdaniem o pół oczka niżej|Nota trochę na wyrost], [ale niech gra|ale walczył|ale jest dobrze]. #komDop#"],
  komDop: ["", "", "👏", "⚽", "[Pozdro z sektora|Pozdrawiam z trybuny|Pozdro dla całej ekipy]!"],
  // ——— wpis samego zawodnika ———
  wl_podziekowanie: [
    "[Dziękuję za doping|Dzięki za wsparcie|Dziękuję wam za każdy głos z trybun]{poMeczu}! [Jesteście z nami w każdym meczu|Takie wsparcie niesie|Słyszeliśmy was przez cały mecz]. #wlKoniec#",
    "[Wielkie dzięki|Dziękuję|Ogromne podziękowania] dla [kibiców {klubD}|wszystkich na trybunach|każdego, kto przyszedł]{poMeczu}. [Gramy dla was|To dla was|Bez was nie byłoby tej energii]. #wlKoniec#",
  ],
  wl_praca: [
    "[Krok po kroku|Dzień po dniu|Mecz po meczu]. [Jutro znowu trening|Wracam do pracy|Pracujemy dalej] — [jeszcze dużo przed nami|cel jest jasny|nie zwalniamy]{poMeczu}. #wlKoniec#",
    "[Ciężka praca zawsze się opłaca|Nic nie przychodzi za darmo|Każdy trening coś daje]. [Dziękuję trenerom i kolegom|Wielkie dzięki dla sztabu|Dzięki chłopakom z szatni]. #wlKoniec#",
  ],
  wl_zart: [
    "[Nogi bolą|Łydki mówią „dość”|Jutro schody będą wyzwaniem], [ale uśmiech zostaje|ale było warto|ale głowa szczęśliwa] 😄{poMeczu}. #wlKoniec#",
    "[Ktoś widział moją formę?|Szukam drugiej pary skarpet z meczu|Kolega z szatni twierdzi, że to on dał mi tę piłkę] 😉 [Dzięki za wsparcie|Do zobaczenia na stadionie|Pozdrawiam]. #wlKoniec#",
    "[Kierowca autokaru znowu wygrał wybór muzyki|Fryzura przetrwała cały mecz|Kucharz z bazy zasłużył dziś na medal|Termos z herbatą był dziś najważniejszym zawodnikiem]{poMeczu} 😅 [Do następnego|Wracamy do roboty|Lecimy dalej]! #wlKoniec#",
    "[Trener mówi, że mam się mniej uśmiechać na rozgrzewce|Po treningu przegrałem w karne z bramkarzem — rewanż jutro|W szatni ogłoszono konkurs na najgorszy żart, wygrałem bez walki] 🙈 #wlKoniec#",
  ],
  wl_rodzina: [
    "[Dla mamy i taty|Dla rodziny|Dla dziadka, który był dziś na trybunach|Dla bliskich] — [wy wiecie, ile to znaczy|bez was by mnie tu nie było|dziękuję, że jesteście]{poMeczu}. ❤️ #wlKoniec#",
    "[Najważniejsi kibice zawsze w pierwszym rzędzie|Rodzina na trybunach to najlepsza motywacja|Mama krzyczała najgłośniej]. [Dziękuję|Kocham was|Dla was gram]! #wlKoniec#",
  ],
  wl_marka: [
    "[Nowe korki od {markaD} już na nogach|Nowa para od {markaD} rozchodzona|Z {markaN} na treningu i w meczu] — [czuję się w nich pewnie|lekko i stabilnie|jak w kapciach, tylko szybciej]. [Dzięki za zaufanie|Fajnie być częścią tej ekipy|Razem idziemy dalej]! #wlKoniec#",
    "[Sesja z {markaN} za nami|Dzień zdjęciowy z {markaN}|Kulisy sesji z {markaN}] 📸 [Dzięki ekipie za świetną atmosferę|Wkrótce zobaczycie efekty|Fajny dzień poza boiskiem]. #wlKoniec#",
  ],
  wlKoniec: ["", "", "[⚽|💪|🙏|🔥]", "[#{hashtag}|#{hashtag} ⚽]"],
  // ——— kadra ———
  kad_powolanie: [
    "[Ogromna duma|Wielki dzień|Spełnienie marzeń] — [powołanie do {kadraD}|{nazwisko} z powołaniem do {kadraD}|{imie} {nazwisko} w kadrze {kadraKr}]! [Gratulacje|Brawo|Trzymamy kciuki] [od całego {klubD}|od kibiców {klubD}|z {miastoMs}]. #kadKoniec#",
    "[Mamy reprezentanta!|Nasz chłopak w kadrze!|Jest powołanie!] [{nazwisko} jedzie na zgrupowanie {kadraD}|{imie} {nazwisko} dostał powołanie do {kadraD}]. [Pokaż się z najlepszej strony|Powodzenia na zgrupowaniu|Niech orzełek na piersi niesie]! #kadKoniec#",
  ],
  kad_debiut: [
    "[Debiut w {kadraMs}|Pierwszy mecz w kadrze {kadraKr}|Debiut z orzełkiem na piersi]! [{nazwisko} zagrał przeciwko {rywalC}|{imie} {nazwisko} na boisku w meczu z {rywalN}] ({wynik}). [Pierwszy z wielu|To dopiero początek|Zapamiętamy ten dzień]! #kadKoniec#",
  ],
  kad_gol: [
    "[Gol w kadrze!|Trafienie z orzełkiem na piersi!|{nazwisko} strzela dla Polski!] [Mecz z {rywalN}, {wynik}|{wynik} z {rywalN}] — [a w protokole nasz {nazwisko}|i bramka naszego zawodnika]. #kadKoniec#",
  ],
  kad_wiadomosc: [
    "[Sztab {kadraD} ogłosił listę powołanych|Selekcjoner {kadraD} ogłosił listę powołanych|Jest lista powołanych do {kadraD}] — [jest na niej {imie} {nazwisko}|{imie} {nazwisko} <m:znalazł|znalazła> się na liście|{nazwisko} na liście]. [Zgrupowanie: {termin}|Termin zgrupowania: {termin}|Zbiórka przed zgrupowaniem: {termin}].",
  ],
  kad_rezerwa: ["[{nazwisko} na liście rezerwowej {kadraD}|Lista rezerwowa {kadraD}: jest {nazwisko}|Powołanie rezerwowe do {kadraD}] ({termin}). [Trzeba być w gotowości|Sztab może zadzwonić w każdej chwili|To sygnał, że sztab obserwuje]."],
  kad_odmowa: ["[Klub nie zwolnił {nazwiskoD} na zgrupowanie {kadraD}|Decyzja klubu: {nazwisko} zostaje na mecze ligowe zamiast zgrupowania {kadraD}] ({termin}) — [termin poza oknem FIFA|zgrupowanie poza międzynarodowym oknem]. [Zawód jest spory|Szkoda tej szansy|Trzeba czekać na kolejne zgrupowanie]."],
  kadKoniec: ["", "[🇵🇱|⚽🇵🇱|🦅]", "[#{hashtag}|#{hashtag} 🇵🇱]"],
  // ——— plotka i transfer ———
  plotka: [
    "[Słyszeliście?|Czy to prawda?|Ponoć|Mówi się na mieście, że] {plotkaKlub} [pyta o {nazwiskoB}|interesuje się {nazwiskoN}|obserwuje {nazwiskoB}]. [Byle nie teraz|Chłopak powinien jeszcze tu pograć|Jak ma się rozwijać, to niech idzie, ale z głową|Nie oddawajmy go za grosze]. #kibKoniec#",
    "[Plotka dnia|Gorący temat|Temat na dziś]: {nazwisko} [i {plotkaKlub}|na celowniku {plotkaKlubD}]. [Ja tam wierzę, że zostanie|Zobaczymy, co z tego wyjdzie|Agent pewnie zna szczegóły]. #kibKoniec#",
    "[W mediach głośno o {nazwiskoMs}|Znowu plotki o {nazwiskoMs}|Media piszą o {nazwiskoMs}] — [podobno są pytania o transfer|ponoć inne kluby się przyglądają|mówi się o zainteresowaniu z kilku stron]. [Dla mnie to dobry znak, że chłopak się rozwija|Byle spokojnie i bez nerwów|Niech najpierw dokończy sezon u nas]. #kibKoniec#",
  ],
  tr_rywal: [
    "[Trudno to przyjąć|Nie ukrywamy rozczarowania|Wielu z nas jest zawiedzionych] — {nazwisko} [przechodzi do {nowyKlubD}|zagra w {nowyKlubMs}]. [Szanujemy decyzję, ale na derbach będzie inaczej|Dziękujemy za to, co zrobił tutaj, ale serce boli|Taka piłka, ale łatwo nie będzie]. #kibKoniec#",
    "[Zmiana barw na barwy rywala|Transfer do rywala zza miedzy|Przenosiny do {nowyKlubD}] — [{nazwisko} wybrał taką drogę|{imie} {nazwisko} wybrał inaczej]. [Na trybunach będzie chłodniej|Powitanie przy następnej wizycie będzie raczej ciche|Pamiętamy dobre mecze, ale to boli]. #kibKoniec#",
  ],
  tr_zwykly: [
    "[Dziękujemy|Wielkie dzięki|Powodzenia], {imieW}! [{nazwisko} przechodzi do {nowyKlubD}|Czas na nowy rozdział w {nowyKlubMs}]. [Zawsze będziesz tu mile widziany|Trzymamy kciuki|Pokaż się z najlepszej strony]. #kibKoniec#",
  ],
  // ——— fan-klub i przyśpiewki ———
  fk_zalozenie: [
    "[Powstał {fanklub}|Rusza {fanklub}|Oficjalnie: {fanklub}]! [Kilkunastu kibiców z {miastoD} założyło grupę wsparcia {nazwiskoD}|Grupa kibiców spotkała się w klubowym bufecie i postanowiła działać|Na początek szaliki i transparent na najbliższy mecz]. [Zapraszamy wszystkich|Dołączajcie|Do zobaczenia na trybunie]! #kibKoniec#",
  ],
  przysp: [
    "[{nazwisko}, {nazwisko} — [gol za golem|gra jak z nut|cała trybuna śpiewa z tobą]!|{nazwisko}, {nazwisko}, [hej|ole], [{nazwisko}|nasz {numerTxt}]!]",
    "[Kto biega najwięcej? {nazwisko}!|Kto walczy do końca? {nazwisko}!|Kto zostawia serce na boisku? {nazwisko}!] [Kto tu rządzi? {klubKr}!|Cała trybuna z tobą!]",
    "[Ole, ole, ole, ole|Hej, hej, hej], [{nazwisko} gra|nasz {imie} gra] — [{miasto} śpiewa razem z tobą|i cała trybuna wstaje|i ruszamy po zwycięstwo]!",
    "[{imie} {nazwisko}, numer {numer}|Numer {numer}, {nazwisko}] — [dziś zagraj jak w snach|niech piłka do siatki wpada|niech niesie cię {klubKr}]!",
    "[Z {miastoD} jest nasz {nazwisko}|Wychowanek z {miastoD}, nasz {nazwisko}], [śpiewa o nim cała trybuna|gra dla nas sercem całym|z nim zawsze idziemy naprzód]!",
  ],
  // ——— wywiad po meczu z wyborem tonu ———
  wy_pyt_W: ["[{wynik} z {rywalN}|Zwycięstwo {wynik}|Trzy punkty po meczu z {rywalN}]{golPyt}. [Czy to był {panC} najlepszy mecz w sezonie?|Co zadecydowało o wygranej?|Jak {panM} ocenia swój występ?|Kibice już śpiewają {panD} nazwisko — czuje {panM} to?]"],
  wy_pyt_R: ["[Remis {wynik} z {rywalN}|{wynik} i po punkcie|Podział punktów z {rywalN}]. [Niedosyt czy zadowolenie?|Czego zabrakło do zwycięstwa?|Jak {panM} ocenia swój występ, nota {nota}?|Trener mówił o straconej szansie — zgadza się {panM}?]"],
  wy_pyt_P: ["[Porażka {wynik} z {rywalN}|Przegrana {wynik}|Bolesne {wynik} z {rywalN}]. [Co poszło nie tak?|Kto zawiódł?|Jak wytłumaczyć ten wynik kibicom?|Czy to był {panM} gorszy dzień?]"],
  wy_skromnie: [
    "[Ja tylko robię swoje|Najważniejsza jest drużyna|To zasługa całego zespołu|Wszystko zawdzięczam kolegom], [{golSkr}reszta to praca na treningach|a nota to sprawa dziennikarzy|dziękuję trenerowi za zaufanie|każdy dziś dołożył cegiełkę]. [Jutro wracamy do pracy|Spokojnie, nic się nie stało, gramy dalej|Głowa nisko, nogi do pracy]. #wyKoniec#",
    "[Dziękuję za miłe słowa|Miło to słyszeć|Doceniam], [ale|tylko że] [przede mną jeszcze dużo nauki|jestem dopiero na początku drogi|w szatni są lepsi ode mnie]. #wyPodsum#",
  ],
  wy_pewnie: [
    "[Czuję się świetnie|Jestem w formie|Wiem, na co mnie stać] — [{golPew}i to dopiero początek|takie mecze będę grać częściej|chcę być liderem tej drużyny]. [Niech mówią boisko i liczby|Kibice zobaczą jeszcze więcej|Stać mnie na grę na wyższym poziomie]. #wyKoniec#",
    "[Nie boję się odpowiedzialności|Lubię grać pod presją|Biorę ciężar gry na siebie]. [Wiedziałem, że to będzie mój dzień|Czułem to od rozgrzewki|Na treningach pracuję na takie chwile]. #wyPodsum#",
  ],
  wy_krytycznie: [
    "[Powiem szczerze|Bez owijania w bawełnę|Uczciwie]: [to nie był dobry mecz w naszym wykonaniu|zagraliśmy poniżej oczekiwań|za dużo było prostych błędów]. [Ja też mogłem zagrać lepiej|Zaczynam od siebie — mogłem dać więcej|Wszyscy musimy spojrzeć w lustro]. #wyKoniec#",
    "[Nie będę udawać|Nie ma co ukrywać|Trzeba to powiedzieć głośno], [że brakuje nam pomysłu w ataku|że plan na mecz nie zadziałał|że w szatni musimy pogadać]. [Kibice zasługują na więcej|Tak dalej się nie da|Musimy to szybko naprawić]. #wyPodsum#",
  ],
  wy_dyplomatycznie: [
    "[To był wymagający mecz|Rywal postawił trudne warunki|Każdy mecz w tej lidze jest trudny], [{rywal} zasłużył na szacunek|wyciągniemy wnioski|analiza wideo pokaże więcej]. [Skupiamy się na następnym spotkaniu|Patrzymy do przodu|Liczy się kolejny mecz]. #wyKoniec#",
    "[Nie chcę oceniać na gorąco|Na chłodno to przeanalizujemy|Trener wszystko omówi w szatni]. [Są rzeczy dobre i rzeczy do poprawy|Było kilka dobrych momentów|Plusy i minusy omówimy w zespole]. #wyPodsum#",
  ],
  wyKoniec: ["", "", "[Dziękuję|Dzięki|Pozdrawiam kibiców]."],
  wyPodsum: ["", "[Tyle ode mnie|Dziękuję za rozmowę|Do zobaczenia na stadionie]."],
  // ——— sponsor ———
  sp_oferta: [
    "[Dzień dobry|Witam serdecznie|Cześć], [nazywam się {opiekun}|tu {opiekun}] z [działu marketingu {markaD}|zespołu {markaD}]. [Obserwujemy {panB} od dłuższego czasu|Podoba nam się {panC} styl gry|Widzieliśmy {panB} w ostatnich meczach] i [chcemy zaproponować współpracę|mamy propozycję umowy sprzętowej|chcielibyśmy, żeby grał{aZ} {panM} w naszych butach]. [Szczegóły w ofercie|Warunki przesyłam w załączniku|Czekamy na odpowiedź do końca miesiąca].",
  ],
  sp_podpis: ["[Witamy w rodzinie {markaD}|Umowa z {markaN} podpisana|Zaczynamy współpracę z {markaN}]! [Pierwsza paczka z butami już w drodze|Kurier przywiezie sprzęt w tym tygodniu|Na początek sesja zdjęciowa i nowe korki]. [Powodzenia na boisku|Do usłyszenia|Trzymamy kciuki]!"],
  sp_sesja: ["[Sesja zdjęciowa dla {markaD}|Dzień zdjęciowy z {markaN}|Nagranie spotu dla {markaD}]: [studio na obrzeżach {miastoD}|boisko treningowe i fotograf|plener w centrum miasta]. [Trzy godziny pozowania w nowych butach|Kilka ujęć z piłką i krótki wywiad|Kilkadziesiąt zdjęć i jedno nagranie]."],
  sp_upomnienie: ["[{opiekun} ({marka}) przypomina|Opiekun marki pisze|Wiadomość od {markaD}]: [w umowie są wpisy z marką — w tym miesiącu ich zabrakło|brakuje zaległych wpisów z naszym sprzętem|prosimy o wpisy, które są w umowie]. [Tym razem potrącamy część wynagrodzenia|Zgodnie z umową — kara z najbliższej wypłaty|Liczymy na poprawę]."],
  sp_zerwanie: ["[{marka} rozwiązuje umowę|Koniec współpracy z {markaN}|{opiekun} przekazuje decyzję {markaD}] — [powtarzające się naruszenia obowiązków|marka nie przedłuży współpracy po kolejnych zaległościach]. [Dziękujemy za wspólny czas|Szkoda, że tak się skończyło]."],
};

function sloty(s: StanGry, f: FaktyRozglosu, r: () => number): Record<string, WartoscSlotu> {
  const pl = plecOsoby(f.imie);
  const nd = nazwiskoP(f.nazwisko, "D", pl), nb = nazwiskoP(f.nazwisko, "B", pl), nn = nazwiskoP(f.nazwisko, "N", pl);
  const kadraKr = f.kadraKat ? (f.kadraKat === "A" ? "narodowej" : f.kadraKat.replace(/^U(\d)/, "U-$1")) : null;
  const kadraD = f.kadraKat ? (f.kadraKat === "A" ? "reprezentacji Polski" : `reprezentacji Polski ${kadraKr}`) : null;
  const kadraMs = f.kadraKat ? (f.kadraKat === "A" ? "reprezentacji Polski" : `reprezentacji Polski ${kadraKr}`) : null;
  const kl = f.klub, km = f.miasto;
  const hashtag = (kl.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9]/g, "") || "Pilka").slice(0, 18);
  const marka = f.marka ?? null;
  return {
    imie: f.imie, nazwisko: f.nazwisko, imieW: imieP(f.imie, "W", pl), nazwiskoD: nd, nazwiskoB: nb, nazwiskoN: nn, nazwiskoMs: nazwiskoP(f.nazwisko, "Ms", pl),
    numer: f.numer ? f.numer : null, numerTxt: f.numer ? `numer ${f.numer}` : POZ_M[f.poz ?? ""] ?? "zawodnik",
    klub: kl, klubD: klubP(kl, km, "D"), klubKr: klubP(kl, km, "M"), miasto: km ?? null, miastoMs: km ? miastoMs(km) : null, miastoD: km ? dopMiasta(km) : null,
    rywal: f.rywal ?? null, rywalN: f.rywal ? klubP(f.rywal, f.rywalMiasto, "N") : null, rywalC: f.rywal ? klubP(f.rywal, f.rywalMiasto, "C") : null,
    wynik: f.wynik ?? null, nota: f.nota != null ? PL1(f.nota) : null,
    poMeczu: f.rywal && f.wynik ? () => wez(r, [` po meczu z ${klubP(f.rywal!, f.rywalMiasto, "N") ?? f.rywal}`, "", ` — ${f.wynik} i jedziemy dalej`]) : "",
    golPyt: f.gole ? (f.gole > 1 ? ` i ${f.gole} ${odmL(f.gole, "gol", "gole", "goli")}` : " i gol") : "",
    golSkr: f.gole ? "gol to efekt pracy całego zespołu, " : "", golPew: f.gole ? (f.gole > 1 ? `${f.gole} ${odmL(f.gole, "gol", "gole", "goli")} `.replace(/ $/, ", ") : "gol, ") : "",
    kadraD, kadraMs, kadraKr: kadraKr === "narodowej" ? "narodowej" : kadraKr, termin: f.data ?? null,
    marka, markaD: marka ? f.markaD ?? `marki ${marka}` : null, markaN: marka ? f.markaN ?? `marką ${marka}` : null, opiekun: () => wez(r, ["Marta Zielińska", "Krzysztof Bednarek", "Agata Wróbel", "Rafał Ostrowski", "Natalia Kubiak", "Bartosz Sikora"]),
    fanklub: f.fanklub ?? null, plotkaKlub: f.plotkaKlub ?? null, plotkaKlubD: f.plotkaKlub ? klubP(f.plotkaKlub, undefined, "D") : null,
    nowyKlubD: f.nowyKlub ? klubP(f.nowyKlub, undefined, "D") : null, nowyKlubMs: f.nowyKlub ? klubP(f.nowyKlub, undefined, "Ms") : null,
    hashtag, aZ: pl === "K" ? "a" : "", panM: pl === "K" ? "pani" : "pan", panD: pl === "K" ? "pani" : "pana", panB: pl === "K" ? "panią" : "pana", panC: pl === "K" ? "pani" : "pana",
  };
}

function gen(s: StanGry, f: FaktyRozglosu, zr: string, p: number): Generator {
  const r = losZ(`rozglos|${zr}|${p}`);
  return new Generator({ r, gram: G, sloty: sloty(s, f, r), plecMowiacego: plecOsoby(f.imie), plecAdresata: plecOsoby(f.imie), pamiec: new PamiecFraz(60) });
}
/** Jeden tekst systemu przez strażnika zapisu: kolejne warianty generatora, potem rama kontekstu. `zapisz: false` — podgląd. */
function tekst(s: StanGry, sys: SystemRozmowy, sym: string, f: FaktyRozglosu, o: { zapisz?: boolean } = {}): string {
  const zr = `${sym}|${f.ziarno}`;
  return tekstRozmowy(s, sys, zr, (p) => popraw(gen(s, f, zr, p).symbol(sym) ?? ""), { max: 16, rama: "po", zapisz: o.zapisz }).tekst;
}

export const wpisKibica = (s: StanGry, f: FaktyRozglosu) => tekst(s, "kibice", `kib_${f.rez ?? "R"}`, f);
export const komentarzKibica = (s: StanGry, f: FaktyRozglosu, plus: boolean) => tekst(s, "kibice", plus ? "kom_plus" : "kom_neutral", f);
export const wpisWlasny = (s: StanGry, f: FaktyRozglosu, ton: TonWpisu) => tekst(s, "media", `wl_${ton}`, f);
export const wpisKadry = (s: StanGry, f: FaktyRozglosu, rodzaj: "powolanie" | "debiut" | "gol") => tekst(s, "kibice", `kad_${rodzaj}`, f);
export const wiadomoscKadry = (s: StanGry, f: FaktyRozglosu, rodzaj: "wiadomosc" | "rezerwa" | "odmowa") => tekst(s, "kadra", `kad_${rodzaj}`, f);
export const wpisPlotki = (s: StanGry, f: FaktyRozglosu) => tekst(s, "kibice", "plotka", f);
export const wpisTransferu = (s: StanGry, f: FaktyRozglosu, rywal: boolean) => tekst(s, "kibice", rywal ? "tr_rywal" : "tr_zwykly", f);
export const wpisFanklubu = (s: StanGry, f: FaktyRozglosu) => tekst(s, "kibice", "fk_zalozenie", f);
export const przyspiewkaZNazwiskiem = (s: StanGry, f: FaktyRozglosu) => tekst(s, "kibice", "przysp", f);
export const wiadomoscSponsora = (s: StanGry, f: FaktyRozglosu, rodzaj: "oferta" | "podpis" | "sesja" | "upomnienie" | "zerwanie") => tekst(s, "sponsor", `sp_${rodzaj}`, f);
/** Pytanie dziennikarza po meczu (rezultat W/R/P). */
export const pytanieWywiadu = (s: StanGry, f: FaktyRozglosu) => tekst(s, "media", `wy_pyt_${f.rez ?? "R"}`, f);
/** Cztery odpowiedzi do wyboru (podgląd — zapamiętana zostaje tylko wybrana: `utrwalOdpowiedz`). */
export function odpowiedziWywiadu(s: StanGry, f: FaktyRozglosu): { ton: TonWywiadu; tekst: string }[] {
  return TONY_WYWIADU.map((ton) => ({ ton, tekst: tekst(s, "media", `wy_${ton}`, { ...f, ziarno: `${f.ziarno}|${ton}` }, { zapisz: false }) }));
}
