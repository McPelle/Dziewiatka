import { WOJ_GEN } from "../../data/wojewodztwaGen";
// Słowniki generatora świata — KLOCKI, nie gotowe teksty. Teksty powstają z kompozycji (osoba × rola × rok × miejsce ×
// wydarzenie × medium), więc nie ma skończonej listy historii. Wszystkie media, firmy i postacie są WYMYŚLONE.

// ——— Imiona wg pokolenia (realia PL: kto się jak nazywał w danym roczniku) ———
export const IMIONA_M_STARE = ["Henryk", "Zdzisław", "Stanisław", "Tadeusz", "Kazimierz", "Józef", "Ryszard", "Władysław", "Mieczysław", "Zbigniew", "Marian", "Jan", "Edward", "Bogdan", "Wiesław", "Czesław", "Eugeniusz", "Leszek", "Roman", "Jerzy", "Antoni", "Franciszek", "Bolesław", "Lucjan", "Bronisław", "Edmund", "Zenon", "Tadeusz", "Alfred", "Feliks"];
export const IMIONA_M_SREDNIE = ["Andrzej", "Krzysztof", "Marek", "Jacek", "Dariusz", "Waldemar", "Wojciech", "Mirosław", "Grzegorz", "Piotr", "Janusz", "Jarosław", "Sławomir", "Ireneusz", "Zbigniew", "Ryszard", "Roman", "Leszek", "Tomasz", "Adam", "Bogusław", "Henryk", "Włodzimierz", "Zdzisław", "Jan", "Stanisław", "Józef", "Kazimierz"];
export const IMIONA_M_MLODE = ["Tomasz", "Marcin", "Paweł", "Łukasz", "Michał", "Rafał", "Dariusz", "Sebastian", "Bartosz", "Grzegorz", "Robert", "Artur", "Daniel", "Mariusz", "Przemysław", "Kamil", "Krzysztof", "Piotr", "Damian", "Adrian", "Mateusz", "Wojciech", "Arkadiusz", "Radosław"];
/** Imiona tradycyjne na Górnym Śląsku i Opolszczyźnie (koloryt regionalny). */
export const IMIONA_M_SLASK = ["Alojzy", "Gerard", "Engelbert", "Joachim", "Ginter", "Norbert", "Bernard", "Erwin", "Herbert", "Rajmund", "Hubert", "Paweł", "Józef", "Jan"];
export const IMIONA_K_STARE = ["Barbara", "Krystyna", "Halina", "Danuta", "Elżbieta", "Teresa", "Grażyna", "Bożena", "Jadwiga", "Wanda", "Zofia", "Irena", "Stanisława", "Janina", "Maria", "Urszula", "Henryka", "Alicja"];
export const IMIONA_K_MLODE = ["Agnieszka", "Katarzyna", "Monika", "Beata", "Joanna", "Ewa", "Dorota", "Magdalena", "Iwona", "Renata", "Anna", "Małgorzata", "Aneta", "Justyna"];

/** Zdrobnienia „boiskowe” (tak mówi się o ludziach klubu: „pan Heniu od linii”, „pani Basia z bufetu”). */
export const ZDROBNIENIA: Record<string, string[]> = {
  Henryk: ["Heniu", "Henio"], Zdzisław: ["Zdzisiu", "Zdzichu"], Stanisław: ["Stasiu", "Staszek"], Tadeusz: ["Tadziu", "Tadek"], Kazimierz: ["Kaziu", "Kazik"],
  Józef: ["Józiu", "Józek"], Ryszard: ["Rysiu", "Rysiek"], Władysław: ["Władziu", "Władek"], Mieczysław: ["Mietek", "Mieciu"], Zbigniew: ["Zbysiu", "Zbyszek"],
  Marian: ["Maniu", "Marianek"], Jan: ["Jasiu", "Janek"], Edward: ["Edziu", "Edek"], Bogdan: ["Bodziu", "Bogdanek"], Wiesław: ["Wiesiu", "Wiesiek"],
  Czesław: ["Czesiu", "Czesiek"], Eugeniusz: ["Geniu", "Gienek"], Leszek: ["Lesiu", "Lechu"], Roman: ["Romek", "Romeczek"], Jerzy: ["Jurek", "Jureczek"],
  Antoni: ["Antoś", "Antek"], Franciszek: ["Franek", "Franiu"], Bolesław: ["Bolek", "Bolesiu"], Lucjan: ["Lucek"], Bronisław: ["Bronek", "Broniu"],
  Edmund: ["Mundek", "Edmundek"], Zenon: ["Zenek", "Zeniu"], Alfred: ["Fredek"], Feliks: ["Felek"], Andrzej: ["Jędrek", "Andrzejek"],
  Krzysztof: ["Krzysiu", "Krzysiek"], Marek: ["Mareczek", "Maruś"], Jacek: ["Jacuś"], Dariusz: ["Darek"], Waldemar: ["Waldek", "Waldziu"],
  Wojciech: ["Wojtek"], Mirosław: ["Mirek"], Grzegorz: ["Grzesiu", "Grzesiek"], Piotr: ["Piotrek", "Piotruś"], Janusz: ["Januszek"],
  Jarosław: ["Jarek"], Sławomir: ["Sławek"], Ireneusz: ["Irek"], Tomasz: ["Tomek"], Adam: ["Adaś"], Bogusław: ["Bogusiu", "Bogdziu"],
  Włodzimierz: ["Włodek"], Alojzy: ["Alojz", "Lojzik"], Gerard: ["Gerdu"], Joachim: ["Achim"], Ginter: ["Gintek"], Erwin: ["Erwinek"],
  Barbara: ["Basia"], Krystyna: ["Krysia"], Halina: ["Halinka"], Danuta: ["Danusia"], Elżbieta: ["Ela", "Elżunia"], Teresa: ["Tereska", "Renia"],
  Grażyna: ["Grażynka"], Bożena: ["Bożenka"], Jadwiga: ["Jadzia"], Wanda: ["Wandzia"], Zofia: ["Zosia"], Irena: ["Irenka"], Stanisława: ["Stasia"],
  Janina: ["Janeczka", "Janka"], Maria: ["Marysia"], Urszula: ["Ula"], Henryka: ["Henia"], Alicja: ["Ala"],
};

/** Przydomki boiskowe legend (ogólne — charakter, styl gry, wygląd). */
export const PRZYDOMKI_LEGEND = [
  "Profesor", "Cichy", "Kanonier", "Bombowiec", "Lis", "Żyleta", "Doktor", "Mały", "Długi", "Rudy", "Kowboj", "Pancerny", "Generał",
  "Kapitan", "Sztajger", "Mrówka", "Zając", "Sokół", "Wiatrak", "Bocian", "Szeryf", "Kosa", "Młot", "Czołg", "Elektryk", "Magik", "Pirat",
  "Baca", "Dziadek", "Student", "Organista", "Listonosz", "Kolejarz", "Ksiądz", "Murarz", "Tygrys", "Gazela", "Skała", "Ściana", "Pająk",
];
/** Przydomki zależne od pozycji. */
export const PRZYDOMKI_POZ: Record<"BR" | "OBR" | "POM" | "NAP", string[]> = {
  BR: ["Kot", "Pająk", "Ściana", "Wielki Mur", "Gumowy", "Pewna Ręka"],
  OBR: ["Żyleta", "Kosa", "Pancerny", "Skała", "Buldożer", "Generał"],
  POM: ["Profesor", "Mózg", "Magik", "Mrówka", "Dyrygent", "Wiatrak"],
  NAP: ["Bombowiec", "Kanonier", "Lis", "Snajper", "Rakieta", "Pan Gol"],
};

// ——— Zawody i rodowody legend (lata amatorskie: grało się „po robocie”) ———
export const ZAWODY = ["ślusarz", "kierowca autobusu", "górnik", "nauczyciel WF-u", "listonosz", "elektryk", "murarz", "rolnik", "piekarz", "kolejarz", "stolarz", "mechanik samochodowy", "strażak", "hutnik", "tokarz", "operator koparki", "leśniczy", "kowal", "rzeźnik", "malarz pokojowy", "spawacz", "magazynier"];
export const ZAWODY_REGION: Record<string, string[]> = {
  ...Object.fromEntries(WOJ_GEN.filter((w) => w.zawody).map((w) => [w.woj, w.zawody as string[]])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "śląskie": ["górnik dołowy", "sztygar", "hutnik", "elektromonter w kopalni"],
  "opolskie": ["pracownik cementowni", "rolnik", "hutnik"],
  "dolnośląskie": ["górnik w kopalni miedzi", "kamieniarz", "szklarz"],
  "pomorskie": ["rybak", "stoczniowiec", "marynarz"],
  "zachodniopomorskie": ["stoczniowiec", "portowiec", "rybak"],
  "warmińsko-mazurskie": ["leśnik", "rybak jeziorowy", "drwal"],
  "podlaskie": ["mleczarz", "leśnik", "rolnik"],
  "małopolskie": ["cieśla", "baca", "kamieniarz"],
  "lubuskie": ["drwal", "winiarz", "kolejarz"],
  "kujawsko-pomorskie": ["cukrownik", "sadownik", "kolejarz"],
};

// ——— Media (wszystkie WYMYŚLONE) ———
export const GAZETY_LOKALNE = [
  "Kurier spod Trybuny", "Echo Szatni", "Wieści z Boiska", "Tygodnik „Ławka Rezerwowych”", "Kronika Rzutu Rożnego", "Gazeta „Przy Linii”",
  "Nowiny spod Poprzeczki", "Głos Gminnego Kibica", "Tygodnik „Zza Bramki”", "Kurier Niedzielnego Meczu", "Gazeta „Wapno na Linii”", "Tygodnik „Mecz o Szesnastej”",
  "Kronika Okolic", "Wiadomości znad Murawy", "Tygodnik „Nasza Okolica”", "Głos Powiatu i Gmin", "Gazeta „Spalony”", "Kurier Bocznego Boiska",
];
export const PORTALE_LOKALNE = (miasto: string, slug: string): string[] => [
  `${miasto} Na Sportowo`, `portal ${slug}-futbol.info`, `portal „Sport ${miasto}”`, `portal „Gol w Gminie”`, `serwis „Pod Słupkiem”`, `${slug}sport24.info`,
  `portal „Ósma Ławka”`, `serwis „Szósty Gol”`, `portal „Kibic Lokalny”`,
];
export const RADIA_LOKALNE = ["Radio Dolina FM", "Radio Wiatrak", "Radio Pod Lipą", "Radio Ósemka", "Radio Zegar", "Radio Gminna Fala", "Radio Kropka", "Radio Rynek"];
export const MEDIA_KRAJOWE = ["Dziennik „Futbol Kraj”", "Tygodnik Piłkarski „Futbolówka”", "portal Dziewiątka24", "magazyn „Ekstra Sport”", "serwis „Gol i Asysta”", "Radio Sport Polska FM"];
export const MEDIA_REGIONALNE = ["Dziennik Regionu", "portal „Futbol w Województwie”", "Tygodnik „Trzecia Liga i Okolice”", "Radio Region Sport", "serwis „Ligi Wojewódzkie”"];

// ——— Firmy lokalne (wymyślone) ———
export const BRANZE_OGOLNE = ["firma budowlana", "hurtownia materiałów budowlanych", "firma transportowa", "piekarnia", "tartak", "stacja paliw", "zakład stolarski", "ferma drobiu", "skład opału", "warsztat samochodowy", "masarnia", "sklep spożywczo-przemysłowy", "firma brukarska", "zakład pogrzebowy", "szkółka drzew", "firma dekarska"];
export const SUFIKSY_FIRM = ["Bud", "Pol", "Trans", "Drew", "Mex", "Stal", "Rol", "Mar", "Tech", "Kop"];

// ——— Role „ludzi klubu” ———
export interface RolaPostaci { kod: string; nazwa: string; od: string; plec?: "M" | "K"; minPoziom?: number; maxPoziom?: number; opisy: string[] }
/** `od` — dopisek po zdrobnieniu („pan Heniu od linii”); opisy z {rok} (od kiedy), {klub}, {zdrob}, {firma}. */
export const ROLE_POSTACI: RolaPostaci[] = [
  { kod: "linie", nazwa: "kreśli linie na boisku", od: "od linii", minPoziom: 4, opisy: [
    "Od {rok} roku w każdą sobotę rano wyjeżdża z malowarką. Twierdzi, że krzywą linię boczną widzi z drugiego końca wsi.",
    "Linie kreśli od {rok}. Kiedyś wapnem z wiadra, dziś malowarką — ale chorągiewki dalej wbija sam.",
    "Na boisku od {rok}. Mówią, że pole karne odmierza krokami i nigdy nie pomylił się o więcej niż pół metra.",
  ] },
  { kod: "kierownik", nazwa: "kierownik drużyny", od: "kierownik", opisy: [
    "Kierownik drużyny od {rok}. Pilnuje kart zawodników, protokołów i tego, żeby nikt nie zapomniał getrów.",
    "Od {rok} prowadzi teczkę z dokumentami drużyny. Zna na pamięć każdy regulamin ZPN i numer każdego sędziego w okręgu.",
    "W klubie od {rok}. Kierownik, kierowca busa i — jak trzeba — rzecznik prasowy w jednej osobie.",
  ] },
  { kod: "gospodarz", nazwa: "gospodarz obiektu", od: "od boiska", opisy: [
    "Gospodarz obiektu od {rok}. Klucze do szatni nosi na pęku większym niż woźny w szkole.",
    "Od {rok} kosi murawę, naprawia siatki i wie, który kran w szatni trzeba dokręcić kombinerkami.",
    "Opiekuje się obiektem od {rok}. Po każdym meczu sam zbiera butelki zza bramki.",
  ] },
  { kod: "prezes", nazwa: "prezes klubu, lokalny przedsiębiorca", od: "prezes", minPoziom: 4, opisy: [
    "Prezes od {rok}. Prywatnie przedsiębiorca ({firma}). Gdy brakuje na busa, dokłada z własnej kieszeni.",
    "Szefuje klubowi od {rok}. Jego firma ({firma}) postawiła ogrodzenie boiska „po kosztach”, a jej logo wisi na banerze przy ławkach.",
    "Prezes od {rok}. W tygodniu prowadzi interes ({firma}), w weekend stoi przy linii i wszystkich zna po imieniu.",
  ] },
  { kod: "bufet", nazwa: "prowadzi klubowy bufet", od: "z bufetu", plec: "K", maxPoziom: 9, minPoziom: 3, opisy: [
    "Bufet prowadzi od {rok}. Jej kiełbasa z grilla i drożdżówki to tradycja, o której piszą nawet goście.",
    "Od {rok} w przerwie meczu sprzedaje herbatę z termosu i bigos. Mówi, że po wygranej porcje są większe.",
  ] },
  { kod: "stroje", nazwa: "pierze stroje i dba o sprzęt", od: "od strojów", plec: "K", opisy: [
    "Od {rok} pierze komplety meczowe. Każdą koszulkę z numerem 9 prasuje osobno — „na szczęście”.",
    "Stroje drużyny pierze od {rok}. Kto odda koszulkę na lewą stronę, ten słyszy o tym do końca rundy.",
  ] },
  { kod: "spiker", nazwa: "spiker meczowy", od: "spiker", opisy: [
    "Spiker od {rok}. Każdego strzelca gola zapowiada tak, jakby to był finał mistrzostw świata.",
    "Od {rok} prowadzi mecze przez mikrofon. Jego „Proszę państwa, gooool!” znają wszyscy w okolicy.",
  ] },
  { kod: "kronikarz", nazwa: "kronikarz klubu", od: "kronikarz", opisy: [
    "Prowadzi klubową kronikę od {rok}. Ma wklejone wycinki z gazet, zdjęcia drużyn i każdy protokół meczowy.",
    "Kronikarz od {rok}. Z pamięci poda skład z dowolnego meczu sprzed lat — i strzelców bramek.",
  ] },
  { kod: "kibic", nazwa: "najstarszy kibic", od: "z ławki pod wiatą", opisy: [
    "Na mecze przychodzi od {rok}. Zawsze to samo miejsce, ten sam szalik i ten sam okrzyk po pierwszym gwizdku.",
    "Kibicuje od {rok}. Nie opuścił meczu u siebie, odkąd pamięta — nawet w ulewę.",
  ] },
  { kod: "masazysta", nazwa: "masażysta i „lekarz od wszystkiego”", od: "od maści", opisy: [
    "Od {rok} z torbą pełną maści, lodu w sprayu i bandaży. Na każdą kontuzję ma swoją metodę.",
    "W klubie od {rok}. Gdy zawodnik leży, biegnie z wiaderkiem i gąbką szybciej niż niejeden skrzydłowy.",
  ] },
  { kod: "kitman", nazwa: "kierownik magazynu sprzętu", od: "z magazynu", maxPoziom: 3, opisy: [
    "Od {rok} odpowiada za sprzęt pierwszej drużyny. Mówią, że korki każdego zawodnika rozpozna po zapachu smaru.",
    "Magazyn sprzętu prowadzi od {rok}. Na wyjazdy pakuje 40 kompletów i ani jednej zapomnianej skarpety.",
  ] },
];

// ——— Tradycje i zwyczaje ———
export const ATRAKCJE_FESTYNU = ["grochówka z kotła", "loteria fantowa", "dmuchańce dla dzieci", "pokaz sprzętu strażackiego OSP", "konkurs rzutów karnych na bramkarza pierwszej drużyny", "ciasta od koła gospodyń", "zabawa taneczna do północy", "mecz kawalerowie kontra żonaci", "turniej orlików", "przeciąganie liny drużyna kontra kibice", "kiełbaska z grilla dla każdego", "licytacja koszulek z autografami"];
export const ATRAKCJE_MIEJSKIE = ["dzień otwarty stadionu", "zwiedzanie szatni i trybun", "turniej szkółek piłkarskich", "spotkanie z drużyną i autografy", "strefa kibica z grami dla dzieci", "pokaz tricków piłkarskich", "loteria z koszulkami meczowymi"];
export const MIESIACE = ["w styczniu", "w lutym", "w marcu", "w kwietniu", "w maju", "w czerwcu", "w lipcu", "w sierpniu", "we wrześniu", "w październiku", "w listopadzie", "w grudniu"];
export const RYWALE_OLDBOJOW = ["samorządowcy z urzędu gminy", "strażacy z OSP", "nauczyciele z miejscowej szkoły", "oldboje sąsiedniego klubu", "rodzice zawodników akademii", "dawni trenerzy klubu", "reprezentacja lokalnych przedsiębiorców"];
export const PRZESADY = [
  "przed każdym meczem u siebie kierownik obchodzi boisko dookoła — zawsze zgodnie z ruchem wskazówek zegara",
  "drużyna wychodzi z szatni dopiero, gdy spiker puści ten sam marsz co od lat",
  "kapitan zawiązuje opaskę na lewym ramieniu dopiero na linii boiska",
  "po wygranej cała drużyna śpiewa w szatni klubową przyśpiewkę, a trener stawia herbatę",
  "na wyjazdy bus odjeżdża zawsze o pełnej godzinie — kto się spóźni, jedzie z kibicami",
  "przed derbami nikt w klubie nie goli brody od czwartku",
  "rezerwowi zawsze siadają na ławce w tej samej kolejności co w protokole",
  "bramkarz przed pierwszym gwizdkiem dotyka obu słupków i poprzeczki",
  "w ostatnim meczu sezonu najstarszy zawodnik wyprowadza drużynę jako kapitan",
  "każdy debiutant przynosi na następny trening blachę ciasta",
];
export const UROCZYSTOSCI = [
  "opłatek klubowy w grudniu — zawodnicy, zarząd i kibice przy jednym stole",
  "zakończenie sezonu przy ognisku z wręczeniem nagród dla najlepszego zawodnika",
  "msza za zmarłych działaczy i zawodników w listopadzie, a potem wspólny znicz przy tablicy pamiątkowej",
  "uroczyste wręczenie pamiątkowych koszulek zawodnikom kończącym karierę",
  "zimowy turniej halowy w miejscowej hali sportowej",
  "Dzień Dziecka na boisku z meczem rodzice kontra dzieci",
  "przedsezonowa prezentacja drużyny dla kibiców z losowaniem nagród",
];

// ——— Elementy kroniki (dawne zdarzenia — FIKCJA GRY, oznaczana) ———
export const ANEGDOTY = [
  "mecz przerwany przez burzę przy stanie {wynik} — dokończony dopiero po tygodniu",
  "wyjazd, na który drużyna dotarła furgonetką piekarza, bo zepsuł się autobus",
  "spotkanie, w którym bramkarz {nazwisko} obronił trzy rzuty karne",
  "mecz rozegrany przy jednej bramce, bo druga połamała się w trakcie rozgrzewki",
  "sezon, w którym drużyna grała na pożyczonym boisku, bo własne było w remoncie",
  "zwycięstwo {wynik} odniesione w dziewiątkę po dwóch czerwonych kartkach",
  "mecz, w którym {nazwisko} strzelił gola bezpośrednio z rzutu rożnego",
  "spotkanie zakończone po zmroku, przy światłach samochodów zaparkowanych za bramką",
  "derby, na które przyszło więcej kibiców, niż miejscowość ma mieszkańców",
  "mecz, w którym sędzia nie dojechał i spotkanie poprowadził uzgodniony przez obie drużyny działacz",
];
