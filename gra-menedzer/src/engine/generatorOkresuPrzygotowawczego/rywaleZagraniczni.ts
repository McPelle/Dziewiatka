// Prawdziwe kluby zagraniczne, z którymi polskie drużyny grają sparingi na obozach (zimą Turcja/Hiszpania/Cypr/Portugalia,
// latem Austria/Słowenia/Czechy/Słowacja) i przy granicy (niższe ligi). `p` — odpowiednik szczebla w Polsce (1 = poziom
// Ekstraklasy, 2 = 1. Liga …), używany do doboru rywala i siły w symulacji sparingu. Bez klubów z Rosji i Białorusi
// (od 2022 polskie kluby nie grają z nimi sparingów — sankcje UEFA/FIFA; zrodla.ts: OBOZY_ZIMA_PRAKTYKA).
export interface KlubZagr { n: string; kraj: string; p: number }
const K = (kraj: string, p: number, ...n: string[]): KlubZagr[] => n.map((x) => ({ n: x, kraj, p }));

export const KLUBY_ZAGR: KlubZagr[] = [
  ...K("Ukraina", 0.6, "Szachtar Donieck", "Dynamo Kijów"),
  ...K("Ukraina", 1.2, "Zoria Ługańsk", "Połesie Żytomierz", "Kryvbas Krzywy Róg", "Oleksandria", "Karpaty Lwów", "Ruch Lwów", "LNZ Czerkasy", "Weres Równe", "Kołos Kowaliwka", "Obołoń Kijów", "Czornomoreć Odessa", "Metalist 1925 Charków"),
  ...K("Kazachstan", 1.3, "Kajrat Ałmaty", "FK Astana", "Tobył Kostanaj", "Ordabasy Szymkent", "Aktobe", "Jelimaj Semej", "Kyzyłżar Pietropawłowsk"),
  ...K("Bułgaria", 1.2, "Łudogorec Razgrad", "CSKA Sofia", "Lewski Sofia", "Botew Płowdiw", "Czerno More Warna", "Lokomotiw Płowdiw", "Arda Kyrdżali"),
  ...K("Rumunia", 1.1, "FCSB", "CFR Kluż", "Rapid Bukareszt", "Universitatea Kluż", "Farul Konstanca", "Universitatea Craiova", "Petrolul Ploeszti"),
  ...K("Węgry", 1.1, "Ferencváros", "Puskás Akadémia", "Paks", "Debreceni VSC", "Győri ETO", "MTK Budapeszt", "Zalaegerszeg"),
  ...K("Czechy", 0.9, "Slavia Praga", "Sparta Praga", "Viktoria Pilzno"),
  ...K("Czechy", 1.3, "Baník Ostrawa", "Sigma Ołomuniec", "Slovan Liberec", "Mladá Boleslav", "Bohemians 1905", "Hradec Králové", "Teplice", "Jablonec", "Karviná", "Slovácko"),
  ...K("Czechy", 2.4, "Fotbal Třinec", "Vyškov", "Opava", "Líšeň", "Prostějov", "Chrudim"),
  ...K("Czechy", 3.6, "Hlučín", "Frýdek-Místek", "Hranice", "Petřkovice", "Bohumín", "Náchod"),
  ...K("Słowacja", 1.2, "Slovan Bratysława", "Spartak Trnawa", "DAC Dunajská Streda", "MŠK Žilina", "Podbrezová", "Ružomberok", "Trenčín", "Michalovce"),
  ...K("Słowacja", 2.6, "Tatran Prešov", "Poprad", "Dubnica", "Púchov", "Petržalka"),
  ...K("Słowacja", 3.8, "Kežmarok", "Spišská Nová Ves", "Námestovo", "Stará Ľubovňa", "Bardejov"),
  ...K("Serbia", 1.0, "Crvena zvezda", "Partizan Belgrad"),
  ...K("Serbia", 1.5, "Vojvodina Nowy Sad", "TSC Bačka Topola", "Čukarički", "Radnički Niš", "Novi Pazar"),
  ...K("Chorwacja", 1.0, "Dinamo Zagrzeb", "Hajduk Split", "HNK Rijeka", "NK Osijek"),
  ...K("Chorwacja", 1.6, "Lokomotiva Zagrzeb", "Varaždin", "Slaven Belupo", "Istra 1961"),
  ...K("Słowenia", 1.4, "Olimpija Lublana", "NK Maribor", "NK Celje", "FC Koper", "NŠ Mura", "Bravo Lublana", "Domžale"),
  ...K("Bośnia i Hercegowina", 1.6, "Zrinjski Mostar", "Borac Banja Luka", "Sarajevo", "Željezničar Sarajewo"),
  ...K("Gruzja", 1.6, "Dinamo Tbilisi", "Dinamo Batumi", "Torpedo Kutaisi", "Saburtalo Tbilisi", "Iberia 1999"),
  ...K("Azerbejdżan", 1.2, "Qarabağ Ağdam", "Neftçi Baku", "Sabah Baku", "Zirə", "Turan Tovuz"),
  ...K("Norwegia", 1.0, "Bodø/Glimt", "Molde FK", "Rosenborg", "Brann Bergen", "Viking Stavanger"),
  ...K("Norwegia", 1.6, "Lillestrøm", "Vålerenga", "Strømsgodset", "Sarpsborg 08", "Tromsø", "HamKam", "Sandefjord", "Fredrikstad"),
  ...K("Szwecja", 1.1, "Malmö FF", "Djurgården", "Hammarby", "AIK Solna", "IFK Göteborg", "BK Häcken", "Elfsborg", "Mjällby"),
  ...K("Szwecja", 1.8, "IFK Norrköping", "Kalmar FF", "Halmstads BK", "Sirius", "Degerfors", "GAIS"),
  ...K("Dania", 1.0, "FC Midtjylland", "FC Kopenhaga", "Brøndby IF"),
  ...K("Dania", 1.5, "AGF Aarhus", "Aalborg BK", "Randers FC", "Silkeborg IF", "Viborg FF", "Odense BK", "Lyngby"),
  ...K("Islandia", 2.4, "Víkingur Reykjavík", "Breiðablik", "Valur", "KR Reykjavík"),
  ...K("Szwajcaria", 1.0, "FC Basel", "Young Boys Berno"),
  ...K("Szwajcaria", 1.4, "FC Zürich", "FC St. Gallen", "FC Lugano", "Grasshoppers", "FC Luzern", "Servette Genewa", "FC Sion", "FC Thun"),
  ...K("Austria", 1.0, "Sturm Graz", "Rapid Wiedeń", "Austria Wiedeń", "LASK Linz"),
  ...K("Austria", 1.6, "Wolfsberger AC", "WSG Tirol", "SV Ried", "TSV Hartberg", "Grazer AK", "Blau-Weiß Linz", "Altach"),
  ...K("Austria", 2.6, "Wacker Innsbruck", "SKN St. Pölten", "Admira Wacker", "Kapfenberger SV", "SV Horn", "Austria Lustenau"),
  ...K("Niemcy", 1.0, "Hertha BSC", "Schalke 04", "Hamburger SV", "1. FC Kaiserslautern", "Fortuna Düsseldorf", "Hannover 96", "Karlsruher SC"),
  ...K("Niemcy", 1.4, "1. FC Magdeburg", "Hansa Rostock", "Dynamo Drezno", "Energie Cottbus", "Erzgebirge Aue", "Arminia Bielefeld", "SC Verl", "SV Sandhausen"),
  ...K("Niemcy", 3.0, "Chemnitzer FC", "Hallescher FC", "FSV Zwickau", "Lokomotive Lipsk", "Carl Zeiss Jena", "BFC Dynamo", "Greifswalder FC", "Viktoria Berlin"),
  ...K("Niemcy", 4.2, "Union Fürstenwalde", "Bischofswerdaer FV", "FC Eilenburg", "Budissa Bautzen", "Hertha 03 Zehlendorf", "Optik Rathenow", "Malchower SV", "FSV Luckenwalde"),
  ...K("Holandia", 1.2, "FC Utrecht", "FC Twente", "SC Heerenveen", "Sparta Rotterdam", "Go Ahead Eagles", "NEC Nijmegen"),
  ...K("Belgia", 1.2, "KAA Gent", "KRC Genk", "Standard Liège", "Royal Antwerp", "Cercle Brugge"),
  ...K("Litwa", 2.0, "Žalgiris Wilno", "FK Sūduva", "Kauno Žalgiris", "Banga Gargżdy", "FK Panevėžys", "Džiugas Telsze"),
  ...K("Łotwa", 2.0, "RFS Ryga", "Riga FC", "FK Auda", "Valmiera"),
  ...K("Estonia", 2.4, "FCI Levadia", "Flora Tallinn", "Paide Linnameeskond"),
  ...K("Cypr", 1.2, "APOEL Nikozja", "Omonia Nikozja", "Pafos FC", "AEK Larnaka", "Aris Limassol", "Apollon Limassol"),
  ...K("Cypr", 1.8, "Anorthosis Famagusta", "AEL Limassol", "Ethnikos Achna", "Karmiotissa", "Enosis Paralimni"),
  ...K("Izrael", 1.3, "Maccabi Hajfa", "Hapoel Beer Szewa", "Maccabi Tel Awiw", "Beitar Jerozolima"),
  ...K("Grecja", 1.3, "Asteras Tripolis", "OFI Kreta", "Atromitos", "Panetolikos", "Volos"),
  ...K("Turcja", 1.0, "Trabzonspor", "Başakşehir", "Kasımpaşa", "Samsunspor", "Antalyaspor", "Alanyaspor", "Konyaspor", "Kayserispor"),
  ...K("Turcja", 2.0, "Bandırmaspor", "Manisa FK", "Ümraniyespor", "Boluspor", "Erzurumspor", "Iğdır FK"),
  ...K("Hiszpania", 2.2, "Hércules CF", "Real Murcia", "FC Cartagena", "CD Eldense", "UD Ibiza", "Atlético Baleares", "CD Alcoyano"),
  ...K("Hiszpania", 3.4, "Marbella FC", "CD Estepona", "UD Torre del Mar", "CF La Nucía", "Orihuela CF", "CD Intercity"),
  ...K("Portugalia", 1.8, "SC Farense", "Portimonense", "Estrela da Amadora", "Gil Vicente", "Casa Pia"),
  ...K("Portugalia", 3.4, "Louletano DC", "SC Olhanense", "Lusitano VRSA", "Imortal DC"),
  ...K("Arabia Saudyjska", 1.2, "Al-Taawoun", "Al-Fateh", "Al-Ettifaq", "Al-Shabab"),
  ...K("Korea Płd.", 1.4, "FC Seoul", "Pohang Steelers", "Daegu FC", "Gangwon FC", "Suwon FC"),
  ...K("Japonia", 1.4, "Consadole Sapporo", "Júbilo Iwata", "Shimizu S-Pulse"),
  ...K("Chiny", 1.8, "Tianjin Jinmen Tiger", "Meizhou Hakka", "Qingdao West Coast"),
];

/** Rywale z danych krajów (np. kraje klubów trenujących w rejonie obozu), dopasowani poziomem. */
export function zagraniczniDla(kraje: readonly string[], poziom: number, tol = 1.2): KlubZagr[] {
  const set = new Set(kraje);
  return KLUBY_ZAGR.filter((k) => set.has(k.kraj) && Math.abs(k.p - poziom) <= tol);
}
/** Kraje przygraniczne wg województwa (niższe ligi: sparingi z sąsiadami zza granicy). */
export const SASIEDZI_WOJ: Record<string, string[]> = {
  "dolnośląskie": ["Czechy", "Niemcy"], "lubuskie": ["Niemcy"], "zachodniopomorskie": ["Niemcy"], "opolskie": ["Czechy"], "śląskie": ["Czechy", "Słowacja"],
  "małopolskie": ["Słowacja"], "podkarpackie": ["Słowacja", "Ukraina"], "lubelskie": ["Ukraina"], "podlaskie": ["Litwa"], "warmińsko-mazurskie": ["Litwa"],
};
