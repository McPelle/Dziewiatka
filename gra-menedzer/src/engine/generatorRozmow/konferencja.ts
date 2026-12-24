// Konferencje prasowe: dziennikarze z osobowością i redakcją (wyłącznie fikcyjne tytuły), pytania formułowane
// za każdym razem inaczej, dopytywanie przy wymijających odpowiedziach, nagłówki z cytatów, prasa lokalna/regionalna/
// ogólnopolska wg szczebla. Pracuje na strukturach PytanieKonf z engine/konferencje.ts (zgodność ze starymi zapisami).
import { haszDna, losDna, plecZImienia } from "../dna";
import type { StanGry } from "../types";
import { Generator, pamiecGlobalna, popraw, type Gramatyka } from "./gramatyka";
import { slotyKontekstu, zbudujKontekst, type Kontekst } from "./kontekst";
import { czy, losZ, tasujL, wez, type Los } from "./los";
import { imieP, klubP, nazwiskoP, odmL, rozbierzKlub } from "./odmiana";
/** „4 porażki”, „5 porażek” — liczba z odmienionym rzeczownikiem. */
const ileL = (n: number, a: string, b: string, c: string) => `${n} ${odmL(n, a, b, c)}`;
import { osobaZKlucza, osobowoscOsoby } from "./osobowosc";
import { osobaSwiata } from "../ludzieSwiata/odczyt"; // łatka 1.6.7: trwali dziennikarze lokalnej gazety
import { kiedy, kolNr, swiezeEcha, zapewnijPamiecRozmow } from "./pamiec";
import { WSPOLNE } from "./wspolne";
import { komentarzPogodyPoMeczu, oznaczPogodeSkomentowana, pogodaOstatniegoMeczu, wypowiedzRywalaOPogodzie } from "../pogoda/index";

export type StylDziennikarza = "dociekliwy" | "zyczliwy" | "prowokator" | "analityk" | "weteran" | "mlody";
export interface Dziennikarz { imie: string; nazwisko: string; plec: "M" | "K"; redakcja: string; styl: StylDziennikarza; /** v2: DNA (twarz, głos, charakter) i trwały klucz */ dna?: number; klucz?: string; /** v2: krótki opis charakteru */ opis?: string }
export interface OpcjaKonfG { tekst: string; morale: number; zarzad: number; kibice?: number; motywacja?: number; zawodnik?: { id: string; morale: number }; odzew: string; naglowek?: string; unik?: boolean; dopytanie?: PytanieKonfG }
export interface PytanieKonfG { kontekst: string; pytanie: string; opcje: OpcjaKonfG[]; dziennikarz?: Dziennikarz; dopytanieNr?: number; /** v2: scena otwarcia (pierwsze pytanie) */ scena?: string; /** v2: cytat trenera, do którego wraca dziennikarz */ wspomnienie?: string }

const STYLE: StylDziennikarza[] = ["dociekliwy", "zyczliwy", "prowokator", "analityk", "weteran", "mlody"];

// v2: redakcje kompozycyjne (wyłącznie wymyślone — nazwy z „piłkarskich” rzeczowników, bez nazw regionów i miast)
const RED_A = ["Kurier", "Echo", "Wieści", "Tygodnik", "Magazyn", "Dziennik", "Głos", "Biuletyn", "Kronika", "Kronika Kibica"];
const RED_B = ["Murawy", "Trybun", "Kanoniera", "Spalonego", "Linii Bocznej", "Pola Karnego", "Szatni", "Rożnego", "Bramkarza", "Ofsajdu", "Gwizdka", "Ławki", "Piątki", "Narożnika"];
const RED_KRAJ = ["Radio Kanonier", "Telewizja Arena", "portal NaBramke", "Ofsajd24", "kanał Taktyczna Tablica", "Radio Stoper FM", "portal Spalony24", "kanał Druga Połowa", "Telewizja Arena Sport", "podcast Ławka Rezerwowych"];
const RED_REG = ["Regionalna Telewizja Sportowa", "Radio Region Sport", "portal Futbol w Regionie", "Wieści Sportowe", "Okręgowy Kurier Piłkarski", "kanał Regionalna Piątka"];
const RED_LOK = ["Kurier Powiatowy", "Tygodnik Gminny", "Radio Powiat FM", "fanpage Lokalna Piłka", "Kablówka Gminna", "blog Piłka z Okręgówki", "Gazetka Parafialna — dział sportowy", "fanpage Kibice z Powiatu", "kanał Z Ławki Rezerwowych", "biuletyn sołectwa — rubryka sportowa"];
function redakcja(r: () => number, p: number): string {
  if (p <= 3) return r() < 0.45 ? RED_KRAJ[Math.floor(r() * RED_KRAJ.length)] : `${RED_A[Math.floor(r() * RED_A.length)]} ${RED_B[Math.floor(r() * RED_B.length)]}`;
  if (p <= 5) return r() < 0.5 ? RED_REG[Math.floor(r() * RED_REG.length)] : `${["Regionalny", "Okręgowy", "Sportowy"][Math.floor(r() * 3)]} ${["Kurier", "Głos", "Tygodnik", "Biuletyn"][Math.floor(r() * 4)]} ${RED_B[Math.floor(r() * RED_B.length)]}`;
  return RED_LOK[Math.floor(r() * RED_LOK.length)];
}
const OPIS_STYLU: Record<StylDziennikarza, string[]> = {
  dociekliwy: ["dociekliwy", "drąży do skutku", "notuje każde słowo"], zyczliwy: ["życzliwy", "kibicuje lokalnej piłce", "pyta łagodnie"],
  prowokator: ["prowokator", "szuka nagłówka", "lubi zaczepić"], analityk: ["analityk", "przychodzi z liczbami", "pyta o taktykę"],
  weteran: ["weteran", "pamięta stare czasy", "ma swoje zdanie"], mlody: ["młody", "nagrywa telefonem", "pyta za internet"],
};

/** Stała pula dziennikarzy obsługujących klub (zależna od szczebla — po awansie przychodzą inne media). Każdy ma DNA. */
export function dziennikarzeKlubu(s: StanGry): Dziennikarz[] {
  const k = s.kluby[s.mojKlub]; const p = k?.poziom ?? 6;
  const ile = p <= 3 ? 6 : p <= 5 ? 4 : 2;
  const out: Dziennikarz[] = [];
  // łatka 1.6.7: dwoje dziennikarzy lokalnej gazety to trwali ludzie świata (engine/ludzieSwiata) — starzeją się, czasem odchodzą
  for (let i = 0; i < ile; i++) { const o = i < 2 ? osobaSwiata(s, s.mojKlub, "dziennikarz", i) : undefined; out.push(dziennikarz(s, o?.klucz ?? `dziennikarz:${s.mojKlub}:${p}:${i}`, p, i, o)); }
  return out;
}
/** Gość konferencji (inny w każdej kolejce — student radia, freelancer, dziennikarz z miasta rywala). */
export function dziennikarzGosc(s: StanGry, ziarno: string): Dziennikarz {
  const p = s.kluby[s.mojKlub]?.poziom ?? 6;
  const d = dziennikarz(s, `dziennikarz:gosc:${s.mojKlub}:${ziarno}`, p, 9);
  d.redakcja = ["radio studenckie Akademik FM", "freelancer, pisze dla kilku portali", "dziennikarz z miasta rywala", "kanał kibiców rywala", "praktykantka z redakcji regionalnej", "kanał Piłkarskie Podróże"][haszDna(ziarno) % 6];
  if (d.redakcja.startsWith("praktykantka")) { d.plec = "K"; d.opis = opisNaK(d.opis ?? ""); d.imie = ["Natalia", "Paulina", "Weronika", "Julia", "Oliwia"][haszDna(ziarno + "i") % 5]; d.nazwisko = d.nazwisko.replace(/ski$/, "ska").replace(/cki$/, "cka"); }
  return d;
}
function dziennikarz(s: StanGry, klucz: string, p: number, i: number, trwala?: { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number }): Dziennikarz {
  const o = trwala ?? osobaZKlucza(klucz, 0.4);
  const r = losDna(o.dna != null ? (o.dna ^ 0x9e3779b9) >>> 0 : haszDna(`dz:${klucz.replace(/^dziennikarz:/, "")}`)); // styl pytań i redakcja z DNA osoby (nadrzędne gracza 23.12; DNA ze stałego klucza osoby)
  // styl zależy od wieku (DNA → wiek): weteran to ktoś po pięćdziesiątce, „młody” nagrywa telefonem przed trzydziestką
  const pulaStyli = STYLE.filter((x) => (x !== "weteran" || o.wiek >= 50) && (x !== "mlody" || o.wiek < 33));
  const styl = pulaStyli[Math.floor(r() * pulaStyli.length)];
  const os = osobowoscOsoby(s, "dziennikarz", o.dna, { wiek: o.wiek, poziom: p });
  const cechy = [wez(r, OPIS_STYLU[styl]), os.humor > 0.62 ? "z poczuciem humoru" : os.temperament > 0.62 ? "porywczy" : os.ego > 0.62 ? "pewny siebie" : os.profesjonalizm > 0.62 ? "rzetelny" : "spokojny"];
  const plec = trwala?.plec ?? plecZImienia(o.imie);
  const opis = plec === "K" ? opisNaK(cechy.join(", ")) : cechy.join(", ");
  void i;
  return { imie: o.imie, nazwisko: o.nazwisko, plec, redakcja: redakcja(r, p), styl, dna: o.dna, klucz, opis };
}

// ——— pytania ———
const PYT: Gramatyka = {
  ...WSPOLNE,
  wstepDz: [
    "", "", "{dzImie} {dzNazwisko}, {redakcja}. ",
    "[Dzień dobry.|Dobry wieczór.|Witam.] {redakcja}. ",
    "{redakcja}, krótko: ",
  ],
  wstepStyl_dociekliwy: ["[Konkretnie:|Bez owijania w bawełnę:|Zapytam wprost:|Jedno konkretne pytanie:|Prosto z mostu:] ", ""],
  wstepStyl_zyczliwy: ["[Gratuluję atmosfery wokół drużyny. |Kibice w regionie trzymają kciuki. |Miło znów pana widzieć. |Dziękuję za czas dla mediów. |]", ""],
  wstepStyl_prowokator: ["[Wiele osób pyta:|Nie będę <m:ukrywał|ukrywała>, że w mieście się mówi:|Kibice w internecie piszą wprost:|Powiem, co słychać na trybunach:|Na forach kibiców wrze:] ", ""],
  wstepStyl_analityk: ["[Patrząc na liczby —|Statystyki pokazują jedno:|Z danych wynika ciekawa rzecz:|Liczby nie kłamią:|Tabela mówi swoje:] ", ""],
  wstepStyl_weteran: ["[Widział<m:em|am> w tej lidze niejedno, ale…|Pamiętam ten klub z lepszych czasów. |Piszę o tej lidze od lat, więc zapytam: |Za moich pierwszych lat w redakcji było inaczej. |Stara szkoła dziennikarstwa każe zapytać: |]", ""],
  // v2: sceny otwarcia i zamknięcia (szczebel × typ × wynik)
  scena_zawodowy: ["[Sala konferencyjna pod trybuną.|Ścianka sponsorów, mikrofony na stole, kilka kamer w ostatnim rzędzie.|Sala prasowa pełna — część dziennikarzy stoi pod ścianą.|Klimatyzacja szumi, flesze, butelki wody z logo klubu.] [Rzecznik klubu: „Trener ma dla państwa kwadrans, zaczynamy.”|Rzecznik prosi o krótkie pytania.|Rzecznik: „Pierwsze pytanie, proszę.”|Rzecznik stuka w mikrofon: „Zaczynamy.”]"],
  scena_polprof: ["[Mała salka w budynku klubowym.|Konferencja w klubowej świetlicy — na stole proporczyk i dzbanek kawy.|Pokój odpraw zamieniony na salę prasową; na tablicy jeszcze ślady po taktyce.] [Kierownik prosi o ciszę.|Dwie kamery, kilka dyktafonów na stole.|Ktoś z klubu rozkłada krzesła w ostatniej chwili.]"],
  scena_amator: ["[Konferencja? Raczej rozmowa przy barierce.|Klubowy bar, termos z herbatą, pan z gazety i chłopak od fanpage'a z telefonem.|Szatnia gości pachnąca maścią; dziennikarz lokalnego tygodnika wyciąga notes.|Pod wiatą przy boisku, na plastikowych krzesłach.|Przy grillu za trybuną — dziennikarz trzyma w jednej ręce dyktafon, w drugiej kiełbasę.] [Nikt tu nie stoi na formalnościach.|Ktoś woła, żeby mówić głośniej, bo wiatr.|Prezes przysłuchuje się z boku.|]"],
  scenaPrzed: ["", "[Za oknem trening rezerw.|Wszyscy czekają na jedno: skład na sobotę.|Atmosfera spokojna — na razie.]"],
  scenaPoW: ["[Z szatni dobiega śpiew.|Trener wchodzi z uśmiechem.|Atmosfera rozluźniona.|Na korytarzu ktoś jeszcze polewa wodą kapitana.]"],
  scenaPoP: ["[Na sali cisza.|Dziennikarze wyczuwają temat.|Trener siada ciężko, poprawia mikrofon.|Kibice przed stadionem jeszcze gwiżdżą.]"],
  scenaPoR: ["[Nastroje mieszane.|Trener wchodzi z kartką z notatkami.|Na sali gwar — każdy ma inne zdanie o tym meczu.]"],
  koniec_zawodowy: ["[Rzecznik: „Dziękujemy, to wszystko.”|Rzecznik zamyka konferencję, zanim padnie kolejne pytanie.|Ostatnie flesze; ktoś z końca sali woła jeszcze pytanie — bez odpowiedzi.|Trener zbiera kartki, kiwa głową i wychodzi.]"],
  koniec_polprof: ["[Kierownik: „Dziękujemy, panowie, autokar czeka.”|Trener wstaje, podaje rękę dziennikarzom.|Ktoś wyłącza kamerę, ktoś jeszcze dopytuje na korytarzu.]"],
  koniec_amator: ["[Pan z gazety chowa notes: „Dzięki, trenerze, do soboty.”|Chłopak od fanpage'a kończy transmisję na żywo — oglądało ją kilkudziesięciu ludzi.|Rozmowa urywa się, bo kierownik woła do zamykania szatni.|Dziennikarz pyta jeszcze o festyn, ale prezes już ciągnie trenera do bufetu.]"],
  wstepStyl_mlody: ["[Dla naszych widzów w sieci:|Krótkie pytanie dla naszych obserwujących:|]", ""],
};
/** Pytania wg kontekstu (sloty: {rywal}, {rywalD}, {rywalN}, {derbyNazwa}, {seria}, {pozycjaMs}, {wynik}, {zawodnik}…). */
const PYTANIA: Record<string, string[]> = {
  "Przed derbami": [
    "{derbyNazwa}. [Całe miasto tym żyje|Bilety rozeszły się w godzinę|Kibice mówią o tym od tygodni]. [Co pan powie kibicom?|Jaki komunikat do trybun?|Czym ten mecz różni się od innych?]",
    "[Derby z {rywalN}|Mecz z {rywalN}] — [jak drużyna znosi tę presję?|czuje pan to w szatni?|to jest dla pana zwykły mecz?]",
  ],
  "Przed meczem z faworytem": [
    "{rywal} jest wyżej w tabeli — {rywalPozMs} miejsce. [Macie szanse?|Na co was stać?|Jak chcecie ich ugryźć?]",
    "[Wszyscy typują {rywalB}.|Bukmacherzy nie dają wam szans.|Na papierze {rywal} to inna półka.] [Jak się na to patrzy z waszej perspektywy?|Gracie o punkt czy o trzy?]",
  ],
  "Przed meczem z outsiderem": [
    "[Jesteście faworytem meczu {zRywalN}.|Na papierze {rywal} to łatwy rywal.] [Trzy punkty to obowiązek?|Czy nie boi się pan lekceważenia?|Wygrana to formalność?]",
  ],
  "Seria zwycięstw": [
    "{seriaW} z rzędu. [Co jest receptą?|Skąd ta forma?|Gdzie jest sufit tej drużyny?]",
    "[Seria trwa — {seriaZ}.|Wygrywacie mecz za meczem.] [Nie boi się pan, że głowy odlecą?|Kiedy ostatnio coś pana zaniepokoiło?]",
  ],
  "Kryzys": [
    "{serieP} z rzędu. [Czuje pan, że traci szatnię?|Czy pana posada jest zagrożona?|Co się stało z tą drużyną?]",
    "[Kolejna porażka, kolejne pytania.|Seria bez zwycięstwa się wydłuża.] [Ma pan jeszcze pomysł na tę drużynę?|Kibice tracą cierpliwość — pan też?]",
  ],
  "Walka o utrzymanie": [
    "[Strefa spadkowa.|Jesteście pod kreską.|{pozycjaMs} miejsce i nerwówka.] [Ten mecz to finał?|Ile meczów zostało do ratowania sezonu?|Czy drużyna wytrzyma presję?]",
  ],
  "Przed meczem pucharowym": [
    "[Puchar — dacie szansę rezerwowym czy gracie najmocniejszym składem?|W pucharze nie ma jutra. Jak podchodzicie do tego meczu?|Czy puchar to dla was odskocznia, czy cel?]",
  ],
  "Kontuzje": [
    "[Brakuje {zawodnikD}.|Bez {zawodnikD} to inna drużyna.|Kontuzja {zawodnikD} — jak duży to problem?] [Jak sobie poradzicie?|Kto go zastąpi?]",
  ],
  "Cel sezonu": [
    "[Cel zarządu to „{cel}”. Realne?|Prezes mówi jasno: „{cel}”. Podpisuje się pan pod tym?|„{cel}” — to dla pana minimum czy marzenie?]",
  ],
  "przed:Kibice": [
    "[Kibice apelują o więcej ofensywnej gry. Słyszy ich pan?|Trybuny chcą widowiska. Dostaną je?|Na forach kibice piszą, że gra jest zbyt zachowawcza. Co pan na to?]",
  ],
  "Rywal": [
    "[Trener drużyny {rywalD} mówi, że jesteście w ich zasięgu.|Z obozu {rywalD} słychać pewne siebie głosy.] [Komentarz?|Co pan na to?]",
  ],
  "Sędzia": [
    "[Czerwona kartka zmieniła mecz.|Decyzja sędziego wywołała burzę.] [Sędzia przesadził?|Jak pan ocenia pracę arbitra?]",
  ],
  "Zawodnik meczu": [
    "{zawodnik} [był dziś najlepszy na boisku|zagrał koncert|zrobił różnicę] — ocena {ocena}. [Pochwali go pan?|To zawodnik na wyższą ligę?|Gdzie jest jego sufit?]",
  ],
  "Słaby występ": [
    "{zawodnik} [miał bardzo słaby dzień|wyglądał na zagubionego|zagrał poniżej oczekiwań]. [Straci miejsce w składzie?|Co się z nim dzieje?|Rozmawiał pan już z nim?]",
  ],
  "Po wygranej": [
    "[Trzy punkty {zRywalN}.|Wygrana {wynik}.|Zwycięstwo {zRywalN} {wynik}.] [Zadowolony?|Co zdecydowało?|Gdzie wygraliście ten mecz?]",
    "[Dobry dzień dla {klubD}.|Kibice wychodzą zadowoleni.] [Co pan powie po tym meczu?|Najważniejsza rzecz z dzisiejszego spotkania?]",
  ],
  "Po remisie": [
    "[Remis {wynik} {zRywalN}.|Podział punktów.] [Niedosyt czy punkt zgodnie z planem?|Zabrakło czegoś w końcówce?|Bierzecie ten punkt?]",
  ],
  "Po porażce": [
    "[Porażka {wynik} {zRywalN}.|Przegrany mecz.] [Co poszło nie tak?|Kto zawinił?|Jak to wytłumaczyć kibicom?]",
    "[Trudny wieczór.|Drużyna zeszła z boiska ze spuszczonymi głowami.] [Gdzie przegraliście ten mecz?|Co pan powiedział w szatni?]",
  ],
  "Po wysokiej porażce": [
    "[{wynik}. Dostaliście lanie.|Wysoka porażka {zRywalN}.] [Co się stało?|Czy to wstyd?|Jest pan w stanie to wytłumaczyć?]",
  ],
  "Po wygranych derbach": ["[Wygrane derby!|Derby wasze!] [Co czują kibice?|Jak smakuje to zwycięstwo?|Komu je pan dedykuje?]"],
  "Po przegranych derbach": ["[Porażka w derbach boli podwójnie.|Derby przegrane.] [Przeprosi pan kibiców?|Jak spojrzy pan ludziom w oczy w mieście?]"],
  "Szatnia": [
    "[Podobno w szatni iskrzy.|Słyszeliśmy o ostrej wymianie zdań {zZawodnikN}.|Mówi się, że {zawodnik} jest niezadowolony.] [Potwierdza pan?|Co się dzieje w szatni?|Ma pan nad tym kontrolę?]",
  ],
};
/** Konteksty, których pytania w engine/konferencje.ts mają jedną wersję — można je bezpiecznie formułować na nowo. */
const WSPOLNE_KONTEKSTY = new Set(["Przed derbami", "Przed meczem z faworytem", "Przed meczem z outsiderem", "Seria zwycięstw", "Kryzys", "Walka o utrzymanie", "Przed meczem pucharowym", "Kontuzje", "Cel sezonu", "Rywal", "Sędzia", "Zawodnik meczu", "Słaby występ", "Szatnia"]);
const DOPYTANIA: string[] = [
  "[Ale konkretnie?|To znaczy?|Rozumiem, ale…] [Czy pan nie odpowiada na pytanie?|Kibice chcieliby usłyszeć coś więcej.|Tak albo nie?]",
  "[Przepraszam, że drążę, ale|Jeszcze raz, bo nie usłyszałem odpowiedzi:|Wróćmy do pytania:] [jak to wygląda naprawdę?|co pan zrobi, jeśli to się powtórzy?|czy to oznacza zmianę?]",
  "[Unika pan odpowiedzi.|To dyplomatyczne, ale…] [Czytelnicy zapytają: co dalej?|Czy to nie jest ucieczka od tematu?]",
  "[Ładnie powiedziane, ale|Dobrze, tylko że] [kibice chcą wiedzieć, co dalej.|nasi czytelnicy oczekują konkretów.|to nie jest odpowiedź na moje pytanie.]",
  "[Spróbuję inaczej:|Zadam to pytanie jeszcze raz, prościej:|Ujmę to krócej:] [co się musi zmienić?|kto za to odpowiada?|jaki jest plan?]",
  "[Trenerze,|Panie trenerze,] [to zbyt ogólne.|to brzmi jak formułka.|tego się <m:spodziewałem|spodziewałam>.] [Co konkretnie?|A szczegóły?|Proszę o konkret.]",
];
const ODP_DOPYTANIE = {
  konkret: ["[Dobrze, powiem wprost:|Skoro pan naciska:|Konkretnie:|Niech będzie:|Uczciwie:] [biorę za to odpowiedzialność.|w sobotę zobaczycie zmiany.|ten temat jest zamknięty, a decyzja podjęta.|zmienimy ustawienie i kilka nazwisk.|odpowiedzialność jest po mojej stronie, nie zawodników.]"],
  unik: ["[Powiedziałem, co miałem do powiedzenia.|Następne pytanie, proszę.|Nie będę tego rozwijał.|Na ten temat to wszystko.|Zostawmy to, proszę o kolejne pytanie.|Więcej nie powiem — i to nie jest złośliwość.]"],
  zart: ["[Chce pan, żebym napisał panu ten artykuł? 😄|Jak pan przyjdzie na trening, to opowiem więcej 😄|Dobra próba, ale nie 😄|Ładnie pan to podszedł, ale nie dam się złapać 😄|To pytanie za sto punktów — pas 😄]"],
};
const NAGLOWKI: Record<string, string[]> = {
  ogien: ["„{cytat}” — [trener {klubD} odpala bombę|ostre słowa trenera {klubD}|trener {klubD} nie przebiera w słowach]", "[Wojna na słowa przed meczem {zRywalN}|Gorąco przed meczem {zRywalN}]: „{cytat}”"],
  spokoj: ["Trener {klubD}: „{cytat}”", "[Spokojnie w {klubMs}|Bez nerwów w {klubMs}]. „{cytat}”"],
  krytyka: ["[Trener {klubD} krytykuje zespół|Mocne słowa pod adresem drużyny]: „{cytat}”", "„{cytat}” — [czy w {klubMs} iskrzy?|szatnia {klubD} pod presją]"],
  unik: ["[Trener {klubD} unika odpowiedzi|Cisza w {klubMs}]: „{cytat}”", "„{cytat}”. [Trener {klubD} nie chce rozmawiać o problemach|Dyplomatycznie, ale bez konkretów]"],
  kibice: ["[Ukłon w stronę trybun|Trener {klubD} do kibiców]: „{cytat}”", "„{cytat}” — kibice {klubD} [zachwyceni|to kupią]"],
  pochwala: ["„{cytat}” — [trener {klubD} chwali {zawodnikB}|wielkie słowa o {zawodnikMs}]", "[Laurka dla {zawodnikD}|Trener stawia na {zawodnikB}]: „{cytat}”"],
  // żal po absencji (uraz, kartki): „To ogromna strata…” to nie laurka — nagłówek o braku zawodnika (audyt r7, poz. 292)
  strata: ["[Bez {zawodnikD} będzie trudno|Trener {klubD} o absencji {zawodnikD}|Kłopot {klubD}]: „{cytat}”", "„{cytat}” — [trener {klubD} martwi się o {zawodnikB}|kłopot w {klubMs}]"],
  // audyt r8: wsparcie po słabym meczu / dla obcokrajowca to nie laurka; słowa przeciw jednemu zawodnikowi to nie „krytyka zespołu”;
  // ostrożność („remis będzie dobrym wynikiem”) i zwykła informacja („szukamy zawodników”) to nie krytyka
  wsparcie: ["[Trener {klubD} broni {zawodnikD}|Kredyt zaufania dla {zawodnikD}|Trener {klubD} murem za {zawodnikMs}]: „{cytat}”", "„{cytat}” — trener {klubD} [wspiera {zawodnikB}|nie skreśla {zawodnikD}]"],
  krytykaZaw: ["[Trener {klubD} krytykuje {zawodnikB}|Trener {klubD} wymaga więcej od {zawodnikD}]: „{cytat}”", "„{cytat}” — [{zawodnik} pod presją|chłodny prysznic dla {zawodnikD}]"],
  dystans: ["[Chłodno o {zawodnikMs}|Trener {klubD} bez sentymentów]: „{cytat}”", "„{cytat}” — [chłodny prysznic dla {zawodnikD}|trener {klubD} bez sentymentów]"],
  obawa: ["[Trener {klubD} studzi nastroje|Ostrożnie w {klubMs}]: „{cytat}”", "„{cytat}” — [trener {klubD} bez złudzeń|minorowe nastroje w {klubMs}]"],
};
/** Słowa krytyki (zespołu albo zawodnika) — bez nich ujemne morale to ostrożność albo zwykła informacja, nie „krytyka”. */
const KRYTYKA_RE = /muszą|musi się szybciej|musi jeszcze|musimy grać|nie dojechał|poniżej|lustr|nie można|konsekwencj|kto chce grać|wiem więcej o zawodnikach|zawiedl|wstyd|problem|z gry już mniej|grać lepiej|nie ciągnie/i;

function kategoriaOdpowiedzi(o: OpcjaKonfG): keyof typeof NAGLOWKI {
  if (o.unik) return "unik";
  if (o.zawodnik && o.zawodnik.morale > 3) return /strat|zastąpi|brak(uje|nie)|bez niego/i.test(o.tekst) ? "strata" : /wierzę|wsparci|pomaga|uczy się|pracuje nad|kurs|tłumacz|gorszy mecz/i.test(o.tekst) ? "wsparcie" : "pochwala";
  if (o.zawodnik && o.zawodnik.morale < 0) return KRYTYKA_RE.test(o.tekst) ? "krytykaZaw" : "dystans";
  if ((o.kibice ?? 0) >= 3) return (o.zarzad ?? 0) < 0 ? "ogien" : "kibice";
  if ((o.motywacja ?? 0) >= 0.02 || /pokażemy|rządzi|zobaczymy, czy|skandal/i.test(o.tekst)) return "ogien";
  if (o.morale < 0) return KRYTYKA_RE.test(o.tekst) ? "krytyka" : /remis|stracon|przegramy|nic do stracenia|bez złudzeń/i.test(o.tekst) ? "obawa" : "spokoj";
  return "spokoj";
}
/** Opcja odpowiedzi w wariantach: cały tekst „[a|b|c]” (sesja 7, 2.1.23). */
export const WARIANTY_RE = /^\[[^\[\]]*\|[^\[\]]*\]$/;
/** Pierwszy wariant opcji (oryginalne zdanie) — także ścieżka awaryjna bez generatora. */
export const pierwszyWariant = (t: string): string => (WARIANTY_RE.test(t) ? t.slice(1, -1).split("|")[0] : t);
const UNIK_RE = /nie komentuj|nie składam obietnic|krok po kroku|to sprawa klubu|jak każdy inny|nie wyróżniam|w cztery oczy|każdy ma prawo do opinii|nie liczę zwycięstw|bez paniki/i;

function cytat(t: string): string {
  const zd = t.replace(/[„”"]/g, "").replace(/\s*😄/g, "").split(/(?<=[.!?])\s+/);
  let c = zd[0];
  if (c.length < 18 && zd[1]) c += " " + zd[1];
  c = c.replace(/[.!]$/, "");
  return c.length > 75 ? c.slice(0, 72).replace(/\s+\S*$/, "").replace(/[,—–-]$/, "") + "…" : c;
}

interface DaneKonf { rywalId?: string; zawodnikId?: string; seria?: number; wynik?: string }

/** Ubierz pakiet pytań konferencji: dziennikarze, nowe sformułowania, nagłówki, dopytania przy unikach. */
export function ubierzKonferencje(s: StanGry, typ: "przed" | "po", pytania: PytanieKonfG[], d: DaneKonf = {}, los?: Los): PytanieKonfG[] {
  zapewnijPamiecRozmow(s);
  const r = los ?? losZ(`konf:${s.mojKlub}:${kolNr(s)}:${typ}:${Math.floor(Math.random() * 1e9)}`);
  const dz = [...dziennikarzeKlubu(s)];
  if (czy(r, 0.55)) dz.push(dziennikarzGosc(s, `${kolNr(s)}:${typ}:${Math.floor(r() * 50)}`));
  const kx = zbudujKontekst(s);
  const out: PytanieKonfG[] = [];
  let ostatni = -1;
  pytania.forEach((p, i) => {
    let idx = Math.floor(r() * dz.length); if (idx === ostatni && dz.length > 1) idx = (idx + 1) % dz.length; ostatni = idx;
    const dzi = dz[idx];
    const zawId = d.zawodnikId ?? p.opcje.find((o) => o.zawodnik)?.zawodnik?.id;
    const g = generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: zawId }, p);
    const bank = PYTANIA[`${typ}:${p.kontekst}`] ?? (WSPOLNE_KONTEKSTY.has(p.kontekst) ? PYTANIA[p.kontekst] : undefined);
    const nowe = bank ? g.jedno(bank, "pyt:" + p.kontekst) : null;
    const w1 = g.jedno(["#wstepDz#"]) ?? "";
    const wsp = wstepZPamieci(s, g, dzi, p.kontekst, r);
    const wstep = wsp ? `${w1.replace(/,?\s*krótko:\s*$/, ".")} ${wsp}` : /:$/.test(w1.trim()) ? w1 : w1 + " " + (g.jedno(["#wstepStyl_" + dzi.styl + "#"]) ?? "");
    const tr = nowe ?? p.pytanie;
    const imie = wlasna(s, tr); // „Joan Román…”, „Pogoń Szczecin…” — nazw własnych nie zmniejszamy po dwukropku
    const tresc = popraw(`${wstep.trim()} ${/[:—]$/.test(wstep.trim()) && !imie ? tr.charAt(0).toLowerCase() + tr.slice(1) : tr}`);
    const opcje = p.opcje.map((o0) => {
      // sesja 7 (2.1.23): opcja w wariantach „[a|b|c]” (engine/konferencje.ts) — ten sam sens, inne sformułowanie; kategoria nagłówka
      // i unik liczone z pierwszego wariantu (słowa kluczowe), cytat w nagłówku — z wariantu, który trener wypowiedział
      const pierwszy = pierwszyWariant(o0.tekst), o = { ...o0, tekst: WARIANTY_RE.test(o0.tekst) ? (g.jedno([o0.tekst], "odpT") ?? pierwszy) : o0.tekst };
      const oo: OpcjaKonfG = { ...o, tekst: wlasna(s, o.tekst) ? o.tekst : parafraza(g, o.tekst, r) };
      oo.unik = UNIK_RE.test(pierwszy) || (o.morale === 0 && o.zarzad <= 0 && !o.kibice);
      const kat = kategoriaOdpowiedzi({ ...oo, tekst: pierwszy });
      const gN = o.zawodnik ? generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: o.zawodnik.id }, p) : g;
      const szab = (k: keyof typeof NAGLOWKI) => NAGLOWKI[k].map((n) => n.replace("{cytat}", cytat(o.tekst).replace(/[[\]{}#<>|]/g, "")));
      oo.naglowek = gN.jedno(szab(kat), "nag") ?? g.jedno(szab("spokoj"), "nag") ?? undefined;
      if (oo.unik && (dzi.styl === "dociekliwy" || dzi.styl === "prowokator" || dzi.styl === "analityk" || czy(r, 0.35))) oo.dopytanie = dopytanie(g, p, dzi);
      return oo;
    });
    out.push({ kontekst: p.kontekst, pytanie: tresc, opcje, dziennikarz: dzi });
    void i;
  });
  // pytanie o szatnię, jeśli coś wyciekło
  const echo = swiezeEcha(s).find((e) => e.pr === 2 || e.pr === 1);
  if (echo && typ === "przed" && czy(r, 0.6) && out.length < 5) {
    const zid = echo.z.startsWith("z:") ? echo.z.slice(2) : "";
    const ez = s.zawodnicy[zid];
    if (ez) {
      const dzi = wez(r, dz);
      const g = generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: ez.id }, undefined);
      const t = g.jedno(PYTANIA.Szatnia);
      if (t) out.splice(Math.min(out.length, 1 + Math.floor(r() * out.length)), 0, {
        kontekst: "Szatnia", pytanie: popraw((g.jedno(["#wstepDz#"]) ?? "") + " " + t), dziennikarz: dzi, opcje: [
          { tekst: g.jedno(["[Szatnia jest ze mną. Spory zostają w środku.|To normalne, że są emocje. Wyjaśniliśmy sobie wszystko.]"])!, morale: 2, zarzad: 1, odzew: "Spokojna odpowiedź ucięła spekulacje.", naglowek: g.jedno(["Trener {klubD}: „Spory zostają w szatni”"]) ?? undefined },
          { tekst: g.jedno(["[Nie komentuję plotek.|Nie będę rozmawiał o szatni przez media.]"])!, morale: 0, zarzad: 0, odzew: "Unik — temat wróci.", unik: true, naglowek: g.jedno(["Cisza w {klubMs}. Trener nie zaprzecza"]) ?? undefined, dopytanie: dopytanie(g, { kontekst: "Szatnia", pytanie: "", opcje: [] }, dzi) },
          { tekst: g.jedno(["[Kto nie ciągnie wózka, ten nie gra. Proste.|Jeśli ktoś ma problem, drzwi są otwarte.]"])!, morale: -3, zarzad: 1, zawodnik: { id: ez.id, morale: -6 }, odzew: "Twarde słowa — szatnia to usłyszała.", naglowek: g.jedno(["„Drzwi są otwarte” — trener {klubD} ostro o {zawodnikMs}"]) ?? undefined },
        ],
      });
      echo.pr = 2;
    }
  }
  // v2: rozliczenie dawnych deklaracji trenera (dziennikarz pamięta cytat i zderza go z faktami)
  const rozl = pytanieRozliczenie(s, typ, d, dz, r);
  if (rozl) out.splice(Math.min(out.length, 1 + Math.floor(r() * Math.max(1, out.length - 1))), 0, rozl);
  // v2: scena otwarcia i zamknięcie — inne za każdym razem
  if (out.length) {
    const g0 = generatorKonf(s, kx, out[0].dziennikarz ?? dz[0], r, d, undefined);
    out[0].scena = g0.jedno([`#scena_${kx.szczebel}#`]) ?? undefined;
    const sc2 = typ === "po" ? g0.jedno([kx.ostatni?.wynik === "W" ? "#scenaPoW#" : kx.ostatni?.wynik === "P" ? "#scenaPoP#" : "#scenaPoR#"]) : g0.jedno(["#scenaPrzed#"]);
    if (sc2 && out[0].scena) out[0].scena = popraw(out[0].scena + " " + sc2);
    const ost = out[out.length - 1];
    if (out.length > 1) ost.kontekst = `${ost.kontekst} · ostatnie pytanie`;
    const koniec = g0.jedno([`#koniec_${kx.szczebel}#`]);
    if (koniec) ost.opcje = ost.opcje.map((o) => ({ ...o, odzew: popraw(`${o.odzew} ${koniec}`), dopytanie: o.dopytanie ? { ...o.dopytanie, opcje: o.dopytanie.opcje.map((x) => ({ ...x, odzew: popraw(`${x.odzew} ${koniec}`) })) } : undefined }));
  }
  return out;
}

// ——— v2: pamięć dziennikarzy, rozliczenia deklaracji, wątki dodatkowe ———
const RE_DEKLARACJA: [RegExp, string][] = [
  [/awans|nikt nas nie zatrzyma|po awans/i, "awans"], [/odważnie|ofensywn|widowisk/i, "styl"], [/rewanż/i, "rewanz"],
  [/wygramy|pokażemy|zrobimy to|trzy punkty to obowiązek|każdy wynik poza zwycięstwem|kto rządzi/i, "wynik"],
  [/nie jest na sprzedaż|zostaje/i, "zostaje"], [/biorę|odpowiedzialność|winę na siebie/i, "wina"], [/konsekwencje|zmiany/i, "zmiany"],
];
/** Zapamiętaj odpowiedź z konferencji: dziennikarz (cytat + kategoria) i deklaracje do rozliczenia. Wołać przed odpowiedzKonferencja. */
export function zapamietajOdpowiedzKonf(s: StanGry, k: { kontekst: string; opcje: Pick<OpcjaKonfG, "tekst" | "morale" | "zarzad" | "kibice" | "motywacja" | "zawodnik" | "unik">[]; dziennikarz?: { imie: string; nazwisko: string; klucz?: string } }, idx: number): void {
  const o = k.opcje[idx] as OpcjaKonfG | undefined;
  if (!o) return;
  const p = zapewnijPamiecRozmow(s);
  const kl = k.dziennikarz?.klucz ?? (k.dziennikarz ? `${k.dziennikarz.imie} ${k.dziennikarz.nazwisko}` : "");
  const c = cytat(o.tekst).replace(/[[\]{}#<>|]/g, "");
  if (kl) { const l = (p.dz![kl] ??= []); l.push([kolNr(s), kategoriaOdpowiedzi(o), c, k.kontekst.replace(/ · .*$/, "")]); if (l.length > 6) l.shift(); }
  const dek = RE_DEKLARACJA.find(([re]) => re.test(o.tekst));
  if (dek && !o.unik && !/^Rozliczenie/.test(k.kontekst)) { p.obK!.push([kolNr(s), dek[1], c, 0]); if (p.obK!.length > 10) p.obK!.shift(); }
}

/** Czy tekst zaczyna się od nazwy własnej (imię zawodnika, nazwa klubu lub miasta)? Wtedy nie zmniejszamy pierwszej litery. */
// 2.1.24 (sesja 2, zapis = gra bez przerwy): zbiór ważny w dniu gry (nowi zawodnicy, nowe kluby i zmiany nazw — po wczytaniu byłby świeży)
const cacheNazw = new WeakMap<object, { dzien: number; n: number; m: number; z: Set<string> }>();
function wlasna(s: StanGry, t: string): boolean {
  const dzien = s.licznikDni ?? 0, n = Object.keys(s.zawodnicy).length, m = Object.keys(s.kluby).length;
  const c = cacheNazw.get(s.zawodnicy); let z = c && c.dzien === dzien && c.n === n && c.m === m ? c.z : undefined;
  if (!z) { z = new Set<string>(); for (const x of Object.values(s.zawodnicy)) z.add(x.imie); for (const k of Object.values(s.kluby)) { z.add(k.nazwa.split(" ")[0]); z.add(k.miasto); } cacheNazw.set(s.zawodnicy, { dzien, n, m, z }); }
  const w = t.match(/^[\p{L}-]+/u)?.[0];
  return !!w && /^\p{Lu}/u.test(w) && z.has(w);
}
/** „sprzed tygodnia”, „sprzed dwóch tygodni”, „z początku rundy”… */
function sprzed(teraz: number, wtedy: number): string {
  if (Math.floor(teraz / 100) > Math.floor(wtedy / 100)) return "[z zeszłego sezonu|sprzed roku]";
  const d = teraz - wtedy;
  return d <= 1 ? "[sprzed tygodnia|z ostatniej konferencji]" : d === 2 ? "sprzed dwóch tygodni" : d === 3 ? "sprzed trzech tygodni" : d <= 5 ? "[sprzed miesiąca|sprzed kilku tygodni]" : d <= 9 ? "sprzed dwóch miesięcy" : "[z początku rundy|sprzed kilku miesięcy]";
}
/** Konteksty pytań zadanych na ostatnich konferencjach (dziennikarze nie pytają co tydzień o to samo). */
export function ostatnioPytane(s: StanGry, okno = 3): Set<string> {
  const teraz = kolNr(s); const out = new Set<string>();
  for (const l of Object.values(zapewnijPamiecRozmow(s).dz ?? {})) for (const w of l) if (teraz - w[0] <= okno) out.add(w[3]);
  return out;
}
const NA_K: Record<string, string> = { pewny: "pewna", porywczy: "porywcza", spokojny: "spokojna", rzetelny: "rzetelna", młody: "młoda", dociekliwy: "dociekliwa", życzliwy: "życzliwa", analityk: "analityczka", prowokator: "prowokatorka", weteran: "weteranka" };
const opisNaK = (t: string) => t.replace(/\p{L}+/gu, (w) => NA_K[w] ?? w);
/** Wstęp dziennikarza z pamięci: wraca do Twoich słów albo do uniku sprzed tygodni. */
function wstepZPamieci(s: StanGry, g: Generator, dz: Dziennikarz, kontekst: string, r: Los): string | null {
  const l = zapewnijPamiecRozmow(s).dz?.[dz.klucz ?? ""] ?? [];
  const ost = l[l.length - 1];
  if (!ost || ost[0] >= kolNr(s) || !czy(r, dz.styl === "weteran" || dz.styl === "dociekliwy" ? 0.55 : 0.3)) return null;
  const kd = kiedy(kolNr(s), ost[0]);
  g.sloty = { ...g.sloty, kiedyTo: kd, kiedySprzed: sprzed(kolNr(s), ost[0]), cytatDawny: ost[2] };
  if (ost[1] === "unik") return g.jedno(["[Ostatnio, {kiedyTo}, uciekł pan od mojego pytania.|{kiedyTo} usłyszałem od pana tylko „{cytatDawny}”.] [Dziś liczę na więcej.|Spróbuję jeszcze raz.|Może dziś się uda.]"]);
  if (ost[3] === kontekst.replace(/ · .*$/, "")) return g.jedno(["[Wracam do tematu {kiedySprzed}: mówił pan wtedy „{cytatDawny}”.|Pamiętam pana słowa {kiedySprzed}: „{cytatDawny}”.]"]);
  return g.jedno(["[Znamy się już trochę, więc bez owijania:|Rozmawialiśmy {kiedyTo}, więc od razu do rzeczy:|Pan wie, że ja zawsze o to samo, więc:]"]);
}

/** Pytanie-rozliczenie: dziennikarz przypomina deklarację trenera i zderza ją z faktami (tabela, wynik, seria). */
function pytanieRozliczenie(s: StanGry, typ: "przed" | "po", d: DaneKonf, dz: Dziennikarz[], r: Los): PytanieKonfG | null {
  const p = zapewnijPamiecRozmow(s);
  const teraz = kolNr(s);
  const ob = (p.obK ?? []).filter((x) => !x[3] && x[0] < teraz && teraz - x[0] <= 12);
  if (!ob.length || !czy(r, 0.65)) return null;
  const o = ob[Math.floor(r() * ob.length)];
  o[3] = 1;
  const kx = zbudujKontekst(s);
  const pamieta = dz.find((x) => (p.dz?.[x.klucz ?? ""] ?? []).some((w) => w[2] === o[2])) ?? dz[Math.floor(r() * dz.length)];
  const g = generatorKonf(s, kx, pamieta, r, d, undefined);
  g.sloty = { ...g.sloty, kiedyTo: kiedy(teraz, o[0]), kiedySprzed: sprzed(teraz, o[0]), cytatDawny: o[2] };
  const dobrze = o[1] === "awans" ? kx.strefa === "awans" || kx.strefa === "gora" : o[1] === "wynik" ? kx.ostatni?.wynik === "W" : o[1] === "styl" ? (kx.ostatni?.moje ?? 0) >= 2 : kx.seria >= 0;
  const fakt = ({
    awans: dobrze ? "[Jesteście na {pozycjaMs} miejscu — idzie zgodnie z planem?|Tabela na razie przyznaje panu rację.]" : "[Dziś jesteście na {pozycjaMs} miejscu.|Tabela mówi co innego — {pozycjaMs} miejsce.]",
    wynik: dobrze ? "[I słowa dotrzymał pan.|Wynik przyznał panu rację.]" : "[A potem przyszedł wynik {wynik}.|Skończyło się {wynik}.]",
    styl: dobrze ? "[Kibicom gra się podobała.|Rzeczywiście było z przodu odważniej.]" : "[Kibice tej odwagi nie zobaczyli.|Z trybun słychać, że odwagi zabrakło.]",
    rewanz: "[Rewanż wciąż przed wami.|Kibice pamiętają tę obietnicę.]", zostaje: "[A plotki nie cichną.|Telefony z innych klubów podobno dzwonią dalej.]",
    wina: "[Czy coś się od tego czasu zmieniło?|Drużyna to usłyszała — i co dalej?]", zmiany: "[Kibice pytają, gdzie są te zmiany.|Skład wygląda podobnie jak wtedy.]",
  } as Record<string, string>)[o[1]] ?? "[Podtrzymuje pan?]";
  const pyt = g.jedno([`[{kiedyTo} powiedział pan: „{cytatDawny}”.|Pamiętam pana słowa {kiedySprzed}: „{cytatDawny}”.|Cytuję pana {kiedySprzed}: „{cytatDawny}”.] ${fakt} [Podtrzymuje pan?|Czy coś się zmieniło?|Co pan dziś na to?]`]);
  if (!pyt) return null;
  const pod = g.jedno(["[Podtrzymuję każde słowo.|Nie wycofuję się z niczego.|Powtórzę to samo: tak będzie.]"])!;
  const kor = g.jedno(["[Sytuacja się zmieniła, cel jest ten sam, droga dłuższa.|Byłem może zbyt pewny siebie — korektę biorę na siebie.]"])!;
  const zart = g.jedno(["[Widzę, że pan mnie cytuje częściej niż moja żona 😄|Muszę uważać, co mówię przy panu 😄]"])!;
  const unik = g.jedno(["[Nie wracam do tego, co było.|Liczy się następny mecz.]"])!;
  const nag = (t: string) => g.jedno([`[„${cytat(t).replace(/[[\]{}#<>|]/g, "")}” — trener {klubD} rozliczany ze słów|Trener {klubD} wraca do swoich słów: „${cytat(t).replace(/[[\]{}#<>|]/g, "")}”]`]) ?? undefined;
  return {
    kontekst: "Rozliczenie słów", pytanie: popraw(pyt), dziennikarz: pamieta, wspomnienie: o[2], opcje: [
      { tekst: pod, morale: dobrze ? 2 : 1, zarzad: dobrze ? 1 : -1, kibice: 1, motywacja: 0.01, odzew: dobrze ? "Konsekwencja doceniona." : "Upór — część mediów uzna to za brak pokory.", naglowek: nag(pod) },
      { tekst: kor, morale: 0, zarzad: dobrze ? 0 : 2, odzew: "Pokora i korekta — zarząd docenia realizm.", naglowek: nag(kor) },
      { tekst: zart, morale: 1, zarzad: 0, kibice: 1, odzew: "Śmiech na sali, temat rozładowany.", naglowek: g.jedno(["Śmiech na konferencji w {klubMs}"]) ?? undefined },
      { tekst: unik, morale: 0, zarzad: -1, odzew: "Unik — dziennikarze to zapamiętają.", unik: true, naglowek: nag(unik), dopytanie: dopytanie(g, { kontekst: "Rozliczenie słów", pytanie: "", opcje: [] }, pamieta) },
    ],
  };
}

function generatorKonf(s: StanGry, kx: Kontekst, dz: Dziennikarz, r: Los, d: DaneKonf, p?: PytanieKonfG): Generator {
  const k = slotyKontekstu(kx);
  const ryw = d.rywalId ? s.kluby[d.rywalId] : kx.nastepny ? s.kluby[kx.nastepny.rywalId] : undefined;
  const zw = d.zawodnikId ? s.zawodnicy[d.zawodnikId] : undefined;
  const klub = s.kluby[s.mojKlub];
  const os = (pp: "D" | "N" | "Ms" | "B") => { if (!zw) return null; const a = imieP(zw.imie, pp), b = nazwiskoP(zw.nazwisko, pp); return a && b ? `${a} ${b}` : null; };
  const zZ = (x: string | null) => (x ? ((/^(s|z|ś|ż|ź)[^aeiouyąęó]/i.test(x) ? "ze " : "z ") + x) : null);
  const sloty = {
    ...k, dzImie: dz.imie, dzNazwisko: dz.nazwisko, redakcja: dz.redakcja, redakcjaD: dz.redakcja,
    rywal: ryw ? rozbierzKlub(ryw.nazwa, ryw.miasto).rdzen : null, rywalD: ryw ? klubP(ryw.nazwa, ryw.miasto, "D") : null, rywalN: ryw ? klubP(ryw.nazwa, ryw.miasto, "N") : null, rywalB: ryw ? klubP(ryw.nazwa, ryw.miasto, "B") : null,
    zRywalN: ryw ? zZ(klubP(ryw.nazwa, ryw.miasto, "N")) : null, rywalPozMs: kx.nastepny?.pozycjaRywala ? PORZ[kx.nastepny.pozycjaRywala - 1] : null,
    seria: d.seria ?? (kx.seria > 0 ? kx.seria : null), serieP: kx.seria < 0 ? ileL(-kx.seria, "porażka", "porażki", "porażek") : null,
    seriaW: (d.seria ?? kx.seria) > 0 ? ileL(+(d.seria ?? kx.seria), "wygrana", "wygrane", "wygranych") : null, seriaZ: (d.seria ?? kx.seria) > 0 ? ileL(+(d.seria ?? kx.seria), "zwycięstwo", "zwycięstwa", "zwycięstw") : null, pozycjaMs: PORZ[kx.pozycja - 1] ?? null,
    wynik: d.wynik ?? (kx.ostatni ? `${kx.ostatni.moje}:${kx.ostatni.ich}` : null), cel: s.cel,
    zawodnik: zw ? `${zw.imie} ${zw.nazwisko}` : null, zawodnikD: () => os("D"), zawodnikN: () => os("N"), zawodnikMs: () => os("Ms"), zawodnikB: () => os("B"), zZawodnikN: () => zZ(os("N")),
    ocena: d.zawodnikId ? (s.ostatnieOceny ?? []).find((o) => o.id === d.zawodnikId)?.ocena.toFixed(1).replace(".", ",") ?? null : null,
    klubD: klub ? klubP(klub.nazwa, klub.miasto, "D") : null, klubMs: klub ? klubP(klub.nazwa, klub.miasto, "Ms") : null,
    derbyNazwa: (kx.nastepny?.derby ?? (p?.kontekst === "Przed derbami" ? "Derby" : null))?.replace(/\s*\(.*\)\s*$/, "") ?? null,
  };
  return new Generator({ r, gram: PYT, sloty, plecMowiacego: dz.plec, plecAdresata: "M", pamiec: pamiecGlobalna, osoba: dz.dna ?? haszDna(`dziennikarz:${dz.imie} ${dz.nazwisko}`) }); // sesja 7: idiolekt dziennikarza z DNA
}
const PORZ = ["pierwsze", "drugie", "trzecie", "czwarte", "piąte", "szóste", "siódme", "ósme", "dziewiąte", "dziesiąte", "jedenaste", "dwunaste", "trzynaste", "czternaste", "piętnaste", "szesnaste", "siedemnaste", "osiemnaste"];

/** Lekka parafraza odpowiedzi trenera (różne otwarcia i domknięcia, sens bez zmian). */
function parafraza(g: Generator, t: string, r: Los): string {
  if (!czy(r, 0.55)) return t;
  const pre = g.jedno(["[Powiem tak: |Krótko: |Uczciwie? |Słuchajcie, |Odpowiem jednym zdaniem: |Wiecie co? ]"]) ?? "";
  const suf = czy(r, 0.3) ? (g.jedno(["[ I tyle.| Tyle ode mnie.| Na tym się skupiamy.| To wszystko.]"]) ?? "") : "";
  return popraw(pre + t.charAt(0).toLowerCase() + t.slice(1) + suf);
}
function dopytanie(g: Generator, p: PytanieKonfG, dz: Dziennikarz): PytanieKonfG {
  return {
    kontekst: `${p.kontekst} — dopytanie`, pytanie: g.jedno(DOPYTANIA, "dop") ?? "Ale konkretnie?", dziennikarz: dz, dopytanieNr: 1,
    opcje: [
      { tekst: g.jedno(ODP_DOPYTANIE.konkret) ?? "Konkretnie: biorę to na siebie.", morale: 1, zarzad: 1, odzew: "Konkretna odpowiedź — dziennikarze zadowoleni.", naglowek: g.jedno(["Trener {klubD} przyciśnięty do muru: „[Biorę to na siebie|Decyzja zapadła]”"]) ?? undefined },
      { tekst: g.jedno(ODP_DOPYTANIE.unik) ?? "Następne pytanie.", morale: 0, zarzad: -1, odzew: "Drugi unik z rzędu — prasa to zapamięta.", unik: true, naglowek: g.jedno(["[Trener {klubD} ucieka od tematu|„Następne pytanie”. Napięcie na konferencji w {klubMs}]"]) ?? undefined },
      { tekst: g.jedno(ODP_DOPYTANIE.zart) ?? "Dobra próba 😄", morale: 1, zarzad: 0, kibice: 1, odzew: "Żart rozładował atmosferę na sali.", naglowek: g.jedno(["Śmiech na konferencji w {klubMs}"]) ?? undefined },
    ],
  };
}

/** Pytanie o wynik meczu (generowane; opcje ogólne pasujące do każdego sformułowania). */
export function pytanieWyniku(s: StanGry, moje: number, ich: number, derby: boolean, rywalId?: string, los?: Los): PytanieKonfG | null {
  const r = los ?? losZ(`wyn:${s.mojKlub}:${kolNr(s)}:${Math.floor(Math.random() * 1e9)}`);
  const kx = zbudujKontekst(s);
  const roz = moje - ich;
  const kont = roz > 0 ? (derby ? "Po wygranych derbach" : "Po wygranej") : roz < 0 ? (derby ? "Po przegranych derbach" : roz <= -3 ? "Po wysokiej porażce" : "Po porażce") : "Po remisie";
  const dz = wez(r, dziennikarzeKlubu(s));
  const g = generatorKonf(s, kx, dz, r, { rywalId, wynik: `${moje}:${ich}` });
  const t = g.jedno(PYTANIA[kont]);
  if (!t) return null;
  const O: Record<string, OpcjaKonfG[]> = {
    W: [
      { tekst: g.jedno(["[Liczą się trzy punkty, styl przyjdzie.|Punkty są najważniejsze. Reszta to dodatek.]"])!, morale: 2, zarzad: 2, odzew: "Pragmatyzm doceniony." },
      { tekst: g.jedno(["[Charakter zespołu zrobił różnicę.|Ta drużyna ma serce — dziś to było widać.]"])!, morale: 3, zarzad: 1, odzew: "Pochwała charakteru zmotywowała szatnię." },
      { tekst: g.jedno(["[Wygraliśmy, ale musimy grać lepiej.|Cieszę się z wyniku, ale z gry już mniej.]"])!, morale: -1, zarzad: 2, odzew: "Wymagający ton — zawodnicy pod presją." },
      { tekst: g.jedno(["[To zwycięstwo jest dla kibiców.|Dziękujemy trybunom — nieśli nas.]"])!, morale: 1, zarzad: 1, kibice: 4, odzew: "Ukłon w stronę trybun." },
    ],
    R: [
      { tekst: g.jedno(["[Straciliśmy dwa punkty, stać nas na więcej.|Niedosyt. Ten mecz trzeba było wygrać.]"])!, morale: 0, zarzad: 2, odzew: "Ambitny ton — zarząd zadowolony." },
      { tekst: g.jedno(["[Cenny punkt, budujemy formę.|Szanujemy ten punkt.]"])!, morale: 2, zarzad: 1, odzew: "Spokój udzielił się szatni." },
      { tekst: g.jedno(["[Nie komentuję — muszę obejrzeć mecz jeszcze raz.|Za wcześnie na oceny.]"])!, morale: 0, zarzad: 0, odzew: "Unik — dziennikarze niezadowoleni." },
    ],
    P: [
      { tekst: g.jedno(["[Biorę winę na siebie.|To moja odpowiedzialność, nie zawodników.]"])!, morale: 4, zarzad: -2, odzew: "Ochroniłeś zespół — zawodnicy docenili, zarząd mniej." },
      { tekst: g.jedno(["[Zawodnicy muszą dać więcej.|Niektórzy dziś nie dojechali na mecz.]"])!, morale: -3, zarzad: 2, odzew: "Ostre słowa — szatnia spięta." },
      { tekst: g.jedno(["[Spokojnie, wrócimy silniejsi.|Jedna porażka nie przekreśla pracy.]"])!, morale: 1, zarzad: 0, odzew: "Wyważony przekaz." },
      { tekst: g.jedno(["[Przepraszamy kibiców.|Kibice zasłużyli na więcej. Przepraszam.]"])!, morale: 1, zarzad: 1, kibice: 2, odzew: "Pokora uspokoiła atmosferę." },
    ],
  };
  return { kontekst: kont, pytanie: popraw(t), opcje: O[roz > 0 ? "W" : roz < 0 ? "P" : "R"].filter((o) => o.tekst), dziennikarz: dz };
}

/** v2: dodatkowe wątki konferencji (transfery, sytuacja klubu, sprawy lokalne, skład, młodzież, forma) — z żywego stanu gry. */
export function watkiDodatkowe(s: StanGry, typ: "przed" | "po", d: DaneKonf = {}, los?: Los): PytanieKonfG[] {
  const r = los ?? losZ(`watki:${s.mojKlub}:${kolNr(s)}:${typ}:${Math.floor(Math.random() * 1e9)}`);
  const k = s.kluby[s.mojKlub];
  if (!k) return [];
  const kx = zbudujKontekst(s);
  const kad = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const dz = dziennikarzeKlubu(s);
  const G = (zawId?: string) => generatorKonf(s, kx, wez(r, dz), r, { ...d, zawodnikId: zawId }, undefined);
  const out: PytanieKonfG[] = [];
  const dodaj = (kontekst: string, g: Generator, pyt: string[], opcje: [string[], Omit<OpcjaKonfG, "tekst">][]) => {
    const p = g.jedno(pyt); if (!p) return;
    const op = opcje.map(([t, o]) => ({ ...o, tekst: g.jedno(t) ?? "" })).filter((o) => o.tekst);
    if (op.length >= 2) out.push({ kontekst, pytanie: popraw(p), opcje: op });
  };
  // ——— transfery ———
  const okno = [1, 2, 7, 8].includes(kx.miesiac);
  const gw = [...kad].filter((z) => !z.realny || kx.poziom > 1).sort((a, b) => b.umiej - a.umiej)[0];
  const wyzej = s.ligi.filter((l) => l.poziom < k.poziom && l.poziom >= k.poziom - 2).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub);
  if (okno && czy(r, 0.8)) {
    const g = G();
    dodaj("Transfery", g, ["[Okno transferowe otwarte.|Rynek ruszył.|Kibice czekają na nazwiska.] [Szukacie kogoś?|Czy klub planuje wzmocnienia?|Kogo panu najbardziej brakuje?|Będą nowi zawodnicy przed {nastRywalB}?]"], [
      [["[Szukamy konkretnie — jeden, dwóch zawodników do środka pola.|Rozmawiamy z kilkoma piłkarzami, nazwisk nie podam.]"], { morale: -1, zarzad: 1, kibice: 2, odzew: "Kibice czekają na ogłoszenia, szatnia czuje konkurencję." }],
      [["[Mam pełne zaufanie do tej kadry.|Nie potrzebujemy rewolucji — ta grupa da radę.]"], { morale: 3, zarzad: 0, kibice: -1, odzew: "Kadra poczuła zaufanie." }],
      [["[To pytanie do prezesa.|Nie komentuję spraw transferowych.]"], { morale: 0, zarzad: 0, odzew: "Unik — temat wróci." }],
    ]);
  } else if (gw && wyzej.length && czy(r, 0.45)) {
    const kw = s.kluby[wyzej[Math.floor(r() * wyzej.length)]];
    const g = G(gw.id); g.sloty = { ...g.sloty, klubWyzejD: kw ? klubP(kw.nazwa, kw.miasto, "D") : null, klubWyzej: kw?.nazwa };
    dodaj("Transfery", g, ["[Mówi się, że {zawodnik} jest na liście {klubWyzejD}.|Podobno skauci {klubWyzejD} oglądali {zawodnikB}.|W mieście krąży plotka: {zawodnik} na celowniku {klubWyzejD}.] [Sprzeda go pan?|Jest na sprzedaż?|Boi się pan, że odejdzie?]"], [
      [["[{zawodnik} nie jest na sprzedaż. Kropka.|Nie oddamy go. To fundament tej drużyny.]"], { morale: 2, zarzad: -1, kibice: 3, zawodnik: { id: gw.id, morale: 5 }, odzew: "Deklaracja wierności — kibice zachwyceni." }],
      [["[Każdy ma swoją cenę — taka jest piłka.|Jeśli przyjdzie oferta, której nie da się odrzucić, porozmawiamy.]"], { morale: -1, zarzad: 2, kibice: -2, zawodnik: { id: gw.id, morale: -4 }, odzew: "Zarząd zadowolony z pragmatyzmu, zawodnik mniej." }],
      [["[Nie komentuję plotek.|To sprawa klubu i zawodnika.]"], { morale: 0, zarzad: 0, odzew: "Unik — plotka żyje dalej." }],
    ]);
  }
  // ——— sytuacja klubu ———
  if (k.kasa < 0 || s.zarzad < 45) {
    const g = G();
    dodaj("Sytuacja klubu", g, ["[Mówi się o kłopotach finansowych klubu.|Podobno w kasie klubu jest pusto.|Słychać o opóźnieniach w wypłatach.] [Czy to wpływa na drużynę?|Zawodnicy są spokojni?|Jak pan to tłumaczy chłopakom?]"], [
      [["[Szatnia jest skupiona na piłce. Resztą zajmuje się zarząd.|Chłopaki wiedzą, po co tu są. Pieniądze to sprawa prezesa.]"], { morale: 2, zarzad: 1, odzew: "Spokój — media nie dostały tematu." }],
      [["[Nie będę udawał, że problemu nie ma. Liczę na zarząd.|To trudny czas, ale drużyna nie może być zakładnikiem finansów.]"], { morale: 1, zarzad: -3, kibice: 2, odzew: "Szczerość — zarząd niezadowolony, kibice doceniają." }],
      [["[Nie komentuję spraw finansowych.|To pytanie nie do mnie.]"], { morale: 0, zarzad: 0, odzew: "Unik — temat wróci." }],
    ]);
  } else if (s.zarzad >= 70 && czy(r, 0.5)) {
    const g = G();
    dodaj("Sytuacja klubu", g, ["[Prezes publicznie chwali pana pracę.|Zarząd jest zadowolony z wyników.|W klubie mówi się o przedłużeniu pana umowy.] [Czuje pan wsparcie?|Rozmawialiście o nowym kontrakcie?|To pana klub na lata?]"], [
      [["[Czuję zaufanie i chcę je spłacić wynikami.|Dobrze się tu pracuje — to rzadkość w piłce.]"], { morale: 1, zarzad: 2, odzew: "Ciepłe słowa o współpracy z zarządem." }],
      [["[Kontrakty zostawiam na koniec sezonu.|Rozmowy o umowie — w cztery oczy, nie przez media.]"], { morale: 0, zarzad: 0, odzew: "Dyplomatycznie." }],
      [["[Wsparcie jest, ale potrzebujemy jeszcze wzmocnień.|Słowa to jedno, budżet na transfery to drugie.]"], { morale: 0, zarzad: -2, kibice: 2, odzew: "Prztyczek w stronę zarządu — kibice przyklasnęli." }],
    ]);
  }
  // ——— sprawy lokalne ———
  const widz = s.widzowieOstatniDom?.widzowie;
  // audyt r8 (koordynator): murawa/warunki — wypowiedź z engine/pogoda (komentarzPogodyPoMeczu) zamiast stałych zdań; tylko III liga
  // i wyżej (niżej o pogodzie mówi portal lokalny i rozmowa przy linii — engine/pogoda/README); null → dotychczasowy tekst
  const kp = typ === "po" && (s.kluby[s.mojKlub]?.poziom ?? 99) <= 4 && pogodaOstatniegoMeczu(s) ? komentarzPogodyPoMeczu(s, s.prognoza?.final, d.rywalId) : null;
  const pogodaLok = kp ? ((t: string) => t.charAt(0).toUpperCase() + t.slice(1))(kp.replace(/^🎙\s*/, "").replace(/[[\]{}|#<>]/g, "")) : null;
  let pogodaUzyta = false;
  const lokalne: (() => void)[] = [
    () => { const g = G(); if (pogodaLok) { pogodaUzyta = true; oznaczPogodeSkomentowana(s); } dodaj("Sprawy lokalne", g, [pogodaLok ? `${pogodaLok} [Jak się na tym gra?|To wymówka czy realny problem?|Kto za to odpowiada?]` : kx.poraRoku === "zima" || kx.poraRoku === "jesien" ? "[Murawa po ostatnich opadach wygląda jak kartoflisko.|Boisko jest w fatalnym stanie.|Po deszczach trawa zamieniła się w błoto.] [Jak się na tym gra?|To wymówka czy realny problem?|Kto za to odpowiada?]" : "[Murawa w tym roku wygląda lepiej niż kiedykolwiek.|Kibice chwalą nowe ławki na trybunie.] [Czuć różnicę?|Pomaga to drużynie?]"], [
      [["[Gramy na tym samym boisku co rywal — bez wymówek.|Murawa to nie powód. Przegrywa się głową, nie trawą.]"], { morale: 1, zarzad: 1, odzew: "Bez szukania wymówek." }],
      [["[Apeluję do ośrodka sportu — potrzebujemy lepszych warunków.|Gospodarze obiektu wiedzą, co trzeba zrobić. Czekamy.]"], { morale: 1, zarzad: -1, kibice: 2, odzew: "Apel w sprawie obiektu — trafi do lokalnych mediów." }],
      [["[Dziękuję ludziom, którzy o to dbają — robią to często za darmo.|Wielkie słowa uznania dla gospodarza obiektu i wolontariuszy.]"], { morale: 1, zarzad: 1, kibice: 2, odzew: "Ukłon w stronę ludzi z klubu." }],
    ]); },
    () => { const g = G(); g.sloty = { ...g.sloty, widzowie: widz ? String(widz) : null }; dodaj("Sprawy lokalne", g, [widz ? "[Na ostatnim meczu było {widzowie} widzów.|Frekwencja: {widzowie} osób na trybunach.] [Zadowolony?|Czego pan oczekuje od kibiców w sobotę?|Co zrobić, żeby przyszło więcej ludzi?]" : "[Na trybunach coraz więcej dzieci.|Kibice pytają o tańsze bilety rodzinne.] [Co pan na to?|Klub powinien coś zrobić?]"], [
      [["[Zapraszam wszystkich — gramy dla nich.|Każdy kibic na trybunie to dla nas dodatkowy zawodnik.]"], { morale: 1, zarzad: 1, kibice: 3, odzew: "Zaproszenie dla kibiców — frekwencja może skoczyć." }],
      [["[Na kibiców trzeba zasłużyć grą.|Najpierw my musimy dać ludziom powód, żeby przyszli.]"], { morale: 1, zarzad: 2, kibice: 1, odzew: "Pokora doceniona." }],
      [["[Sprawy biletów to temat dla klubu.|Ja odpowiadam za boisko, nie za kasę biletową.]"], { morale: 0, zarzad: 0, odzew: "Unik — ale bez wpadki." }],
    ]); },
    () => { const g = G(); dodaj("Sprawy lokalne", g, ["[W weekend klub organizuje festyn dla dzieci.|Szkółka klubu ma rekord zapisów.|Na orliku przy szkole dzieciaki grają w koszulkach waszego klubu.] [Drużyna się zaangażuje?|Przyjdzie pan z zawodnikami?|Co pan powie najmłodszym kibicom?]"], [
      [["[Przyjdziemy całą drużyną — autografy, zdjęcia, mecz z dzieciakami.|Oczywiście. To jest najważniejsza część klubu.]"], { morale: 2, zarzad: 2, kibice: 3, odzew: "Drużyna na festynie — lokalna społeczność zachwycona." }],
      [["[Jeśli terminarz pozwoli, będziemy.|Postaramy się, choć tydzień jest napięty.]"], { morale: 0, zarzad: 1, odzew: "Ostrożna deklaracja." }],
      [["[Niech dzieciaki grają, ile się da — z nich będą nasi następcy.|Szkółka to przyszłość — zarząd wie, że trzeba w nią inwestować.]"], { morale: 1, zarzad: 1, kibice: 2, odzew: "Słowa o młodzieży poszły w świat." }],
    ]); },
  ];
  if (czy(r, kx.szczebel === "amator" ? 0.85 : 0.55)) wez(r, lokalne)();
  // ——— skład ———
  if (typ === "przed" && czy(r, 0.6)) {
    const g = G();
    dodaj("Skład", g, [kx.seria > 0 ? "[Zwycięskiego składu się nie zmienia?|Seria trwa — będzie ten sam skład?]" : "[Czy w sobotę będą zmiany w składzie?|Rotacja czy stała jedenastka?|Jaki skład szykuje pan na {nastRywalB}?]"], [
      [["[Nie zdradzam składu przed meczem.|Skład poznacie godzinę przed meczem.]"], { morale: 0, zarzad: 0, odzew: "Klasyczny unik." }],
      [["[Będą zmiany — kilku zawodników musi odpocząć.|Tak, rotujemy. Każdy musi być gotowy.]"], { morale: -1, zarzad: 1, motywacja: 0.01, odzew: "Rezerwowi nadstawili uszu." }],
      [["[Drużyna, która wygrywa, gra dalej.|Nie ruszam tego, co działa.]"], { morale: 2, zarzad: 0, odzew: "Podstawowa jedenastka poczuła zaufanie." }],
    ]);
  }
  // ——— młodzież ———
  const mlody = kad.filter((z) => z.wiek <= 20).sort((a, b) => b.umiej - a.umiej)[0];
  if (mlody && czy(r, 0.45)) {
    const g = G(mlody.id); g.sloty = { ...g.sloty, wiekM: String(mlody.wiek) };
    dodaj("Młodzież", g, ["[{zawodnik} ma dopiero {wiekM} lat, a już puka do składu.|Kibice pytają o {zawodnikB} — {wiekM} lat i taki talent.|O {zawodnikMs} mówi się coraz głośniej.] [Dostanie szansę?|Kiedy debiut na dobre?|Nie boi się pan go spalić?]"], [
      [["[Jest gotowy. Zobaczycie go niedługo.|Zasłużył na minuty — dostanie je.]"], { morale: 1, zarzad: 2, kibice: 2, zawodnik: { id: mlody.id, morale: 6 }, odzew: "Młody zawodnik uskrzydlony, zarząd lubi stawianie na wychowanków." }],
      [["[Spokojnie. Nie róbmy z niego gwiazdy po dwóch treningach.|Bez presji — jego czas przyjdzie.]"], { morale: 1, zarzad: 1, zawodnik: { id: mlody.id, morale: 1 }, odzew: "Ochrona młodego zawodnika." }],
      [["[Musi jeszcze dużo popracować.|Na razie jest daleko od składu.]"], { morale: -1, zarzad: 0, zawodnik: { id: mlody.id, morale: -5 }, odzew: "Chłodny prysznic dla młodego." }],
    ]);
  }
  // ——— warunki (po meczu w trudnej pogodzie: deszcz, śnieg, mróz, upał, mgła, wiatr, zła murawa) — engine/pogoda ———
  if (typ === "po") {
    const wyp = wypowiedzRywalaOPogodzie(s, pogodaOstatniegoMeczu(s), d.rywalId);
    if (wyp && !pogodaUzyta && czy(r, kx.szczebel === "amator" ? 0.6 : 0.8)) { // r8: bez drugiego pytania o te same warunki
      const g = G(); g.sloty = { ...g.sloty, trenerRywala: wyp.trener, cytatRywala: wyp.cytat.replace(/[[\]{}|]/g, "") };
      const zima = wyp.mroz || wyp.kod === "snieg", upal = wyp.upal;
      const przed = out.length;
      const zRywalem = czy(r, 0.55); // pytanie z cytatem trenera rywala albo ogólnie o warunki
      dodaj("Warunki", g, zRywalem ? [
        "[Przed chwilą {trenerRywala} mówił: „{cytatRywala}”|{trenerRywala} tak mówił o warunkach: „{cytatRywala}”] [Zgadza się pan?|Warunki zdecydowały o wyniku?|Jak to wyglądało z pana ławki?]",
      ] : [
        zima ? "[Zimno, śnieg, twarda murawa —|Przy takiej zimie] [czy to jeszcze była piłka?|czy w ogóle powinno się dziś grać?|jak przygotować drużynę na taki mecz?]"
          : upal ? "[W tym upale|Przy takiej temperaturze] [ile sił zostało na drugą połowę?|pomogły przerwy na schłodzenie?|nie myślał pan o wcześniejszych zmianach?]"
          : "[Boisko i pogoda dały się dziś we znaki.|Warunki były bardzo trudne.] [Jak się na tym grało?|Czy to wymówka, czy realny problem?|Kto lepiej się do tego przygotował?]",
      ], [
        [["[Warunki były takie same dla obu drużyn — bez wymówek.|Pogoda to nie powód. Przegrywa się głową, nie aurą.|Nie będę się tłumaczył pogodą. Graliśmy w tym samym, co rywal.]"], { morale: 1, zarzad: 2, odzew: "Bez szukania wymówek — zarząd to docenia." }],
        [[zima ? "[Pokazaliśmy charakter. W takim mrozie liczy się głowa i serce.|Moi chłopcy nie bali się zimna — to procentuje.]" : upal ? "[Wytrzymaliśmy upał lepiej niż rywal — to efekt pracy w okresie przygotowawczym.|Nawodnienie, rotacja, przerwy — wszystko zagrało.]" : "[Drużyna poradziła sobie z warunkami — to też umiejętność.|W błocie i w deszczu widać, kto ma charakter.]"], { morale: 3, zarzad: 0, kibice: 1, odzew: "Pochwała charakteru — szatnia wyprostowała plecy." }],
        [["[Ten mecz nie powinien się odbyć w takich warunkach. Złożymy uwagi do organizatora rozgrywek.|Zdrowie zawodników jest ważniejsze niż terminarz. To boisko nie nadawało się do gry.]"], { morale: 2, zarzad: -2, kibice: 1, odzew: "Ostra krytyka warunków — organizator rozgrywek tego nie lubi, zawodnicy poczuli, że trener ich broni." }],
        zRywalem ? [["[Niech {trenerRywala} martwi się swoją drużyną, a nie pogodą.|Jak się przegrywa, zawsze winna jest aura.]"], { morale: 1, zarzad: -1, kibice: 3, motywacja: 0.01, odzew: "Szpila w stronę rywala — kibice przyklasnęli, rewanż będzie gorący." }]
          : [["[Taki mecz to dla mnie informacja, kto chce grać w każdych warunkach.|Po takim meczu wiem więcej o zawodnikach niż po pięciu treningach.]"], { morale: -1, zarzad: 1, motywacja: 0.01, odzew: "Sygnał dla szatni — rywalizacja o miejsce w składzie przyspiesza." }],
        [[zima ? "[Następnym razem przyniosę termos dla dziennikarzy 😄|Dobrze, że sędzia dał piłkę zimową, bo białej byśmy w tym śniegu nie znaleźli 😄]" : upal ? "[Myślałem, że to mecz na plaży 😄|Najwięcej pracy miał dziś kierownik od wody 😄]" : "[Kalosze zostawiamy na następny raz 😄|Pralka w klubie będzie miała dziś nockę 😄]"], { morale: 1, zarzad: 0, kibice: 2, odzew: "Żart rozładował atmosferę — klip krąży w sieci." }],
      ]);
      if (out.length > przed) oznaczPogodeSkomentowana(s); // temat podjęty na konferencji — bez powtórki w wiadomościach
    }
  }
  // ——— forma (po meczu) ———
  if (typ === "po" && Math.abs(kx.seria) >= 2 && czy(r, 0.7)) {
    const g = G(); const nS = Math.abs(kx.seria); g.sloty = { ...g.sloty, seriaZ: ileL(nS, "zwycięstwo", "zwycięstwa", "zwycięstw"), seriaW: ileL(nS, "wygrana", "wygrane", "wygranych"), seriaM: ileL(nS, "mecz", "mecze", "meczów"), seriaS: ileL(nS, "spotkanie", "spotkania", "spotkań") };
    dodaj("Forma", g, [kx.seria > 0 ? "[{seriaZ} z rzędu.|Seria trwa: {seriaW}.] [Gdzie jest sufit?|Co się zmieniło w drużynie?|Czy pana zespół jest już faworytem ligi?]" : "[{seriaM} bez wygranej.|Seria bez zwycięstwa trwa — to już {seriaS}.] [Gdzie szukać przyczyn?|Czy drużyna wciąż panu wierzy?|Ma pan jeszcze pomysł?]"], [
      [[kx.seria > 0 ? "[Nie patrzę na serie — następny mecz jest najważniejszy.|Ciężka praca na treningach — tylko tyle i aż tyle.]" : "[Przełamiemy to razem. Szatnia jest ze mną.|Wiem, co nie działa, i nad tym pracujemy.]"], { morale: 2, zarzad: 1, odzew: "Spokojna, rzeczowa odpowiedź." }],
      [[kx.seria > 0 ? "[Tak, jesteśmy faworytem i się tego nie boimy.|Ta drużyna może wygrać z każdym.]" : "[Niektórzy muszą spojrzeć w lustro.|Nie wszyscy dają z siebie sto procent.]"], { morale: kx.seria > 0 ? 2 : -3, zarzad: kx.seria > 0 ? 0 : 1, kibice: kx.seria > 0 ? 2 : 0, motywacja: kx.seria > 0 ? -0.01 : 0.01, odzew: kx.seria > 0 ? "Pewność siebie — rywale to przeczytają." : "Ostre słowa — szatnia spięta." }],
      [["[Nie będę tego komentował.|Liczby mówią same za siebie.]"], { morale: 0, zarzad: 0, odzew: "Unik." }],
    ]);
  }
  return tasujL(r, out);
}
