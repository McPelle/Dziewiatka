// Prawdziwe grupy kibicowskie (ultras, ekipy, fankluby), nazwy trybun i zgody — tylko potwierdzone w źródłach
// (Wikipedia, prasa, serwisy kibicowskie, m.in. stadionowioprawcy.net). Używane WYŁĄCZNIE do flag na płotach i opisu
// trybun; incydenty w grze nigdy nie są przypisywane konkretnej grupie — zawsze „kibicom klubu".
export interface GrupyKlubu { trybuna?: string[]; ultras?: string[]; chuligani?: string[]; fanklub?: string[]; zgody?: string[]; kosy?: string[]; flagi?: string[] }
export const GRUPY_KIBICOW: Record<string, GrupyKlubu> = {
 "Lech Poznań": {
  "trybuna": [
   "Kocioł"
  ],
  "ultras": [
   "Lech Poznań Ultras"
  ],
  "chuligani": [
   "Young Freaks'98",
   "Terrormachine",
   "Brygada Banici"
  ],
  "zgody": [
   "Arka Gdynia",
   "Cracovia",
   "KSZO Ostrowiec Świętokrzyski",
   "ŁKS Łódź"
  ],
  "flagi": [
   "Wiara Lecha"
  ],
  "fanklub": [
   "FANKLUB Inowrocław",
   "FANKLUB Janowiec Wielkopolski",
   "FANKLUB Mogilno",
   "FANKLUB Strzelno",
   "FANKLUB Kostrzyn nad Odrą",
   "FANKLUB Świebodzin",
   "FANKLUB Chodzież",
   "FANKLUB Gostyń",
   "FANKLUB Gniezno",
   "FANKLUB Grodzisk Wielkopolski",
   "FANKLUB Jarocin",
   "FANKLUB Kaźmierz",
   "FANKLUB Koło",
   "FANKLUB Komorniki",
   "FANKLUB Konin",
   "FANKLUB Kościelec",
   "FANKLUB Krotoszyn",
   "FANKLUB Kostrzyn",
   "FANKLUB Kępno",
   "FANKLUB Kościan",
   "FANKLUB Leszno",
   "FANKLUB Ostrów Wielkopolski",
   "FANKLUB Ostrzeszów",
   "FANKLUB Opalenica",
   "FANKLUB Oborniki",
   "FANKLUB Owińska",
   "FANKLUB Piła",
   "FANKLUB Pniewy",
   "FANKLUB Rawicz",
   "FANKLUB Szamotuły",
   "FANKLUB Swarzędz",
   "FANKLUB Środa Wielkopolska",
   "FANKLUB Śrem",
   "FANKLUB Września",
   "FANKLUB Wolsztyn",
   "FANKLUB Wągrowiec",
   "FANKLUB Wronki",
   "FANKLUB Złotów"
  ],
  "kosy": [
   "Legia Warszawa",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Elana Toruń",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "Pogoń Szczecin",
   "Zagłębie Sosnowiec",
   "KKS 1925 Kalisz",
   "Wisła Kraków"
  ]
 },
 "Górnik Zabrze": {
  "ultras": [
   "Ultras Górnik Zabrze",
   "Młoda Torca"
  ],
  "chuligani": [
   "Torcida Górnik"
  ],
  "zgody": [
   "Wisłoka Dębica",
   "Hajduk Split"
  ],
  "fanklub": [
   "FANKLUB Ruda Śląska",
   "FANKLUB Gliwice",
   "FANKLUB Piekary Śląskie",
   "FANKLUB Knurów",
   "FANKLUB Tarnowskie Góry",
   "FANKLUB Rybnik",
   "FANKLUB Czerwionka-leszczyny",
   "FANKLUB Orzesze",
   "FANKLUB Syrynia",
   "FANKLUB Mysłowice",
   "FANKLUB Pyskowice",
   "FANKLUB Lubliniec",
   "FANKLUB Rydułtowy",
   "FANKLUB Mikołów",
   "FANKLUB Żory",
   "FANKLUB Świętochłowice",
   "FANKLUB Śląsk Cieszyński",
   "FANKLUB Miasteczko Śląskie"
  ],
  "kosy": [
   "Ruch Chorzów",
   "Wisła Kraków",
   "Elana Toruń",
   "Widzew Łódź",
   "Piast Gliwice",
   "Polonia Bytom",
   "Zagłębie Sosnowiec",
   "Legia Warszawa",
   "GKS Tychy",
   "Odra Opole",
   "Raków Częstochowa",
   "Stomil Olsztyn",
   "Lechia Gdańsk",
   "Chemik Kędzierzyn-Koźle"
  ],
  "flagi": [
   "Torcida Górnik",
   "Torcida",
   "Torcida Crew",
   "Ultras Górnik Zabrze",
   "Supporters",
   "1948 Górnik Zabrze",
   "Będziemy z Tobą Aż Do Śmierci",
   "Klub Sportowy Górnik Zabrze Naszym Życiem",
   "Szacunek Się Należy",
   "Wyznawcy Górnika",
   "Władcy Górnego Śląska",
   "14.12. 1948 Górnik Zabrze"
  ]
 },
 "Jagiellonia Białystok": {
  "ultras": [
   "UJB – Ultras Jagiellonia Białystok",
   "UJB - Ultras Jagiellonia Białystok",
   "Stowarzyszenie Kibiców Jagiellonii Białystok „Dzieci Białegostoku”",
   "BKKN – Białostocki Klub Kibiców Niepełnosprawnych"
  ],
  "zgody": [
   "Mazur Ełk",
   "MKS Mazur Ełk"
  ],
  "flagi": [
   "Dzieci Białegostoku",
   "The Best Fans",
   "Fan Club Piasta",
   "Antoniuk",
   "Zielone Wzgórza",
   "Hajnówka 100% Jaga",
   "Łomża 100% Jaga",
   "Klub Kibica Łapy",
   "Cała Jaga zawsze razem",
   "Wstań, unieś barwy"
  ],
  "fanklub": [
   "FANKLUB Bielsk Podlaski",
   "FANKLUB Brańsk",
   "FANKLUB Czarna Białostocka",
   "FANKLUB Hajnówka",
   "FANKLUB Kolno",
   "FANKLUB Łapy",
   "FANKLUB Mońki",
   "FANKLUB Nowe Miasto",
   "FANKLUB Sejny",
   "FANKLUB Sidra",
   "FANKLUB Sokółka",
   "FANKLUB Boćki",
   "FANKLUB Grajewo",
   "FANKLUB Zambrów",
   "FANKLUB Wysokie Mazowieckie",
   "FANKLUB Choroszcz",
   "FANKLUB Kędzierzyn-Koźle"
  ],
  "kosy": [
   "ŁKS Łomża",
   "Wigry Suwałki",
   "Lechia Gdańsk",
   "Cracovia",
   "Legia Warszawa",
   "Wisła Kraków",
   "Arka Gdynia",
   "Stomil Olsztyn",
   "Wissa Szczuczyn",
   "Sparta Augustów",
   "Sparta 1951 Szepietowo"
  ]
 },
 "Raków Częstochowa": {
  "chuligani": [
   "Berzowcy'98",
   "Red Blue Youngs",
   "Cosa Nostra'03"
  ],
  "zgody": [
   "Chemik Kędzierzyn-Koźle",
   "Videoton Szekesfehervar",
   "Stomil Olsztyn (układ)",
   "Lechia Gdańsk (układ)",
   "Lechia Gdańsk",
   "Stomil Olsztyn"
  ],
  "flagi": [
   "Wieczny Raków",
   "Berzowcy'98",
   "Berzowcy'98 On Tour",
   "Red Blue Youngs",
   "Cosa Nostra'03 Raków",
   "CN'03",
   "Robotniczy Klub Sportowy Raków Częstochowa",
   "Sportowcy",
   "Krzyżowcy",
   "Fanatycy Czerwono-Niebieskich",
   "Święci Grzesznicy",
   "Raków The Religion",
   "Rosso Azzurri"
  ],
  "fanklub": [
   "FANKLUB Herby",
   "FANKLUB Huta Stara B",
   "FANKLUB Radomsko",
   "FANKLUB Rędziny"
  ],
  "kosy": [
   "Widzew Łódź",
   "Ruch Chorzów",
   "Wisła Kraków",
   "Elana Toruń",
   "Górnik Zabrze",
   "Piast Gliwice",
   "Odra Opole"
  ],
  "ultras": [
   "Ultras Raków"
  ]
 },
 "GKS Katowice": {
  "ultras": [
   "Ultras GieKSa'03",
   "Młode Katowice"
  ],
  "chuligani": [
   "Persona Non Grata"
  ],
  "zgody": [
   "Banik Ostrava",
   "JKS Jarosław (układ)",
   "ROW Rybnik (układ)",
   "JKS 1909 Jarosław"
  ],
  "fanklub": [
   "FANKLUB Bieruń (Stary)",
   "FANKLUB Bukowno",
   "FANKLUB Bojszowy",
   "FANKLUB Bystra",
   "FANKLUB Chełm Śląski",
   "FANKLUB Chrzanów",
   "FANKLUB Imielin",
   "FANKLUB Jaworzno",
   "FANKLUB Lędziny",
   "FANKLUB Mysłowice",
   "FANKLUB Libiąż",
   "FANKLUB Ruda Śląska",
   "FANKLUB Siemianowice Śląskie",
   "FANKLUB Skoczów",
   "FANKLUB Sławków",
   "FANKLUB Trzebinia",
   "FANKLUB Zawiercie",
   "FANKLUB Załęże",
   "FANKLUB Żory",
   "FANKLUB Wolbrom"
  ],
  "trybuna": [
   "Blaszok (stadion przy Bukowej)"
  ],
  "kosy": [
   "Ruch Chorzów",
   "Zagłębie Sosnowiec",
   "GKS Tychy",
   "Legia Warszawa",
   "GKS 62 Jastrzębie",
   "Widzew Łódź",
   "Piast Gliwice",
   "Odra Opole",
   "Polonia Bytom",
   "Lechia Gdańsk"
  ],
  "flagi": [
   "Uznani Gentelmani Ultras Gieksa 2003",
   "Persona Non Grata (h)",
   "Górniczy Klub Sportowy",
   "GKS Katowice",
   "Duma Śląska",
   "Crazy Boys",
   "Pseudokibice",
   "Git Banda",
   "One Nine Six Four Ultras Katowice",
   "Nasze Katowice",
   "Banditen",
   "Nie Dla Nas Forma Zła"
  ]
 },
 "Legia Warszawa": {
  "trybuna": [
   "Żyleta",
   "Żyleta (trybuna północna)"
  ],
  "ultras": [
   "Nieznani Sprawcy",
   "UZaLeżnieni",
   "Dobrzy Ludzie"
  ],
  "chuligani": [
   "Teddy Boys '95",
   "Turyści '97"
  ],
  "fanklub": [
   "East Front '03",
   "Squadron",
   "Soldiers '04",
   "Old Fashion Man Club",
   "FANKLUB Brodnica",
   "FANKLUB Chełmża",
   "FANKLUB Chełmno",
   "FANKLUB Lipno",
   "FANKLUB Rypin",
   "FANKLUB Biała Podlaska",
   "FANKLUB Dęblin",
   "FANKLUB Łuków",
   "FANKLUB Puławy",
   "FANKLUB Kostrzyn nad Odrą",
   "FANKLUB Biała Rawska",
   "FANKLUB Rawa Mazowiecka",
   "FANKLUB Skierniewice",
   "FANKLUB Tomaszów Mazowiecki",
   "FANKLUB Białobrzegi",
   "FANKLUB Ciechanów",
   "FANKLUB Garwolin",
   "FANKLUB Grójec",
   "FANKLUB Grodzisk Mazowiecki",
   "FANKLUB Góra Kalwaria",
   "FANKLUB Józefów",
   "FANKLUB Karczew",
   "FANKLUB Legionowo",
   "FANKLUB Łomianki",
   "FANKLUB Łochów",
   "FANKLUB Marki",
   "FANKLUB Mińsk Mazowiecki",
   "FANKLUB Mszczonów",
   "FANKLUB Mława",
   "FANKLUB Nowy Dwór Mazowiecki",
   "FANKLUB Nadarzyn",
   "FANKLUB Otwock",
   "FANKLUB Ostrołęka",
   "FANKLUB Pruszków",
   "FANKLUB Piaseczno",
   "FANKLUB Pułtusk",
   "FANKLUB Płońsk",
   "FANKLUB Pilawa",
   "FANKLUB Radzymin",
   "FANKLUB Raszyn",
   "FANKLUB Sulejówek",
   "FANKLUB Sochaczew",
   "FANKLUB Siedlce",
   "FANKLUB Wołomin",
   "FANKLUB Wyszków",
   "FANKLUB Ząbki",
   "FANKLUB Żyrardów",
   "FANKLUB Żelechów",
   "FANKLUB Wolbrom",
   "FANKLUB Kwidzyn",
   "FANKLUB Opatów",
   "FANKLUB Starachowice",
   "FANKLUB Cieszyn"
  ],
  "zgody": [
   "Zagłębie Sosnowiec",
   "Olimpia Elbląg",
   "Radomiak Radom",
   "ADO Den Haag"
  ],
  "flagi": [
   "Sekcja Sympatyków"
  ],
  "kosy": [
   "Polonia Warszawa",
   "Cracovia",
   "Śląsk Wrocław",
   "Lech Poznań",
   "Arka Gdynia",
   "ŁKS Łódź",
   "Widzew Łódź",
   "Jagiellonia Białystok",
   "Lechia Gdańsk",
   "Wisła Kraków",
   "Ruch Chorzów",
   "Górnik Zabrze",
   "GKS Katowice",
   "GKS Tychy",
   "Korona Kielce",
   "Sandecja Nowy Sącz",
   "Wisła Płock",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "Stomil Olsztyn",
   "Pelikan Łowicz",
   "Polonia Bytom",
   "Polonia Iłowo",
   "Odra Opole"
  ]
 },
 "Zagłębie Lubin": {
  "ultras": [
   "OCB'03 – Orange City Boys'03",
   "OCB'03 - Orange City Boys'03",
   "SSZL Zagłębie Fanatyków'09",
   "TT'07 - Trupek Team'07"
  ],
  "chuligani": [
   "HZL – Hooligans Zagłębie Lubin",
   "HZL - Hooligans Zagłębie Lubin"
  ],
  "zgody": [
   "Arka Gdynia",
   "Odra Opole",
   "Zawisza Bydgoszcz",
   "Polonia Bytom (układ)",
   "Polonia Bytom"
  ],
  "flagi": [
   "Zagłębie Fanatyków",
   "Zagłębie Po Kres Życia HZL",
   "HZL Zagłębie",
   "Orange City Boys",
   "OCB 03",
   "SZL z Nami Zawsze Wesoło",
   "SZL09",
   "TT'07",
   "Zagłębie Lubin",
   "Lubinki Na Przekór Wszystkim",
   "Wielkie Zagłębie",
   "Zagłębie Lubin Ponad Wszystko",
   "Przodek"
  ],
  "fanklub": [
   "FANKLUB Bolesławiec",
   "FANKLUB Chocianów",
   "FANKLUB Chobienia",
   "FANKLUB Chojnów",
   "FANKLUB Polkowice",
   "FANKLUB Prochowice",
   "FANKLUB Ścinawa",
   "FANKLUB Złotoryja",
   "FANKLUB Szprotawa",
   "FANKLUB Sława",
   "FANKLUB Wschowa",
   "FANKLUB Lubań",
   "FANKLUB Lwówek Śląski",
   "FANKLUB Strzegom",
   "FANKLUB Świdnica",
   "FANKLUB Góra"
  ],
  "kosy": [
   "Śląsk Wrocław",
   "Miedź Legnica",
   "Wisła Kraków",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "ŁKS Łódź",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Chrobry Głogów",
   "Elana Toruń",
   "Stilon Gorzów Wielkopolski",
   "Promień Żary"
  ]
 },
 "Wisła Płock": {
  "ultras": [
   "Wisła Płock Ultras"
  ],
  "chuligani": [
   "Patoloyoung",
   "Dogs Band"
  ],
  "zgody": [
   "Stomil Olsztyn",
   "Hutnik Kraków (układ)",
   "Hutnik Kraków"
  ],
  "fanklub": [
   "FANKLUB Drobin",
   "FANKLUB Dobrzyń",
   "FANKLUB Gostynin",
   "FANKLUB Sierpc"
  ],
  "kosy": [
   "Legia Warszawa",
   "Polonia Warszawa",
   "Olimpia Elbląg",
   "Wisła Kraków",
   "Arka Gdynia",
   "Zawisza Bydgoszcz",
   "Znicz Pruszków"
  ]
 },
 "Pogoń Szczecin": {
  "ultras": [
   "UPS - Ultras Pogoń Szczecin"
  ],
  "chuligani": [
   "LFS - Lads From Szczecin",
   "Terror Corps"
  ],
  "zgody": [
   "Feyenoord Rotterdam",
   "BFC Dynamo",
   "NK Osijek (układ)"
  ],
  "flagi": [
   "Pogoń Walcząca"
  ],
  "fanklub": [
   "FANKLUB Chojna",
   "FANKLUB Dębno",
   "FANKLUB Gryfino",
   "FANKLUB Kamień Pomorski",
   "FANKLUB Nowogard",
   "FANKLUB Lipiany",
   "FANKLUB Police",
   "FANKLUB Stargard",
   "FANKLUB Szczecinek",
   "FANKLUB Trzebiatów",
   "FANKLUB Wysoka Kamieńska"
  ],
  "trybuna": [
   "Młyn / Piekiełko (sektory 10–12)"
  ],
  "kosy": [
   "Lech Poznań",
   "Cracovia",
   "Arka Gdynia",
   "Zagłębie Sosnowiec",
   "Lechia Gdańsk",
   "Gryf Słupsk",
   "Gwardia Koszalin",
   "Stilon Gorzów Wielkopolski",
   "Odra Opole"
  ]
 },
 "Radomiak Radom": {
  "ultras": [
   "Ultras Radomiak"
  ],
  "chuligani": [
   "Radomscy Chuligani"
  ],
  "zgody": [
   "Legia Warszawa"
  ],
  "fanklub": [
   "FANKLUB Białobrzegi",
   "FANKLUB Dobieszyn",
   "FANKLUB Iłża",
   "FANKLUB Jastrząb",
   "FANKLUB Przysucha",
   "FANKLUB Szydłowiec",
   "FANKLUB Skaryszew",
   "FANKLUB Wierzchowiny"
  ],
  "kosy": [
   "Broń Radom",
   "Korona Kielce",
   "KSZO Ostrowiec Świętokrzyski",
   "Motor Lublin",
   "GKS Tychy",
   "Polonia Warszawa",
   "Resovia Rzeszów",
   "Resovia",
   "Pelikan Łowicz"
  ]
 },
 "Korona Kielce": {
  "trybuna": [
   "Młyn"
  ],
  "ultras": [
   "Ultrasi '04",
   "Ultras Korona '04"
  ],
  "chuligani": [
   "YBH'01 – Young Boys Hooligans",
   "YBH'01 - Young Boys Hooligans"
  ],
  "flagi": [
   "Złocisto-Krwiści"
  ],
  "fanklub": [
   "FANKLUB Końskie",
   "FANKLUB Północ",
   "FANKLUB Wschód",
   "FANKLUB Chęciny",
   "FANKLUB Sędziszów",
   "FANKLUB Daleszyce",
   "FANKLUB Busko-Zdrój",
   "FANKLUB Miedziana Góra",
   "FANKLUB Chmielnik"
  ],
  "zgody": [
   "Naprzód Jędrzejów (układ)",
   "Naprzód Jędrzejów"
  ],
  "kosy": [
   "KSZO Ostrowiec Świętokrzyski",
   "Widzew Łódź",
   "Wisła Kraków",
   "Radomiak Radom",
   "Legia Warszawa",
   "Hutnik Kraków",
   "Motor Lublin",
   "Stal Stalowa Wola",
   "Star Starachowice"
  ]
 },
 "Motor Lublin": {
  "chuligani": [
   "Banda Motor"
  ],
  "zgody": [
   "Śląsk Wrocław",
   "Hetman Zamość"
  ],
  "flagi": [
   "Motorowcy"
  ],
  "fanklub": [
   "FANKLUB Abramów",
   "FANKLUB Bełżyce",
   "FANKLUB Bychawa",
   "FANKLUB Chlewiska",
   "FANKLUB Kamionka",
   "FANKLUB Konopnica",
   "FANKLUB Kraśnik",
   "FANKLUB Lubartów",
   "FANKLUB Niedrzwica",
   "FANKLUB Niemce",
   "FANKLUB Piaski",
   "FANKLUB Płonki",
   "FANKLUB Poniatowa",
   "FANKLUB Radawiec",
   "FANKLUB Rejowiec Fabryczny",
   "FANKLUB Ryki",
   "FANKLUB Trawniki"
  ],
  "kosy": [
   "Wisła Kraków",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Stal Stalowa Wola",
   "Avia Świdnik",
   "Arka Gdynia",
   "Cracovia",
   "Elana Toruń",
   "KKS 1925 Kalisz",
   "Korona Kielce",
   "Lechia Gdańsk",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce",
   "Radomiak Radom",
   "Stal Rzeszów",
   "Odra Opole"
  ]
 },
 "Cracovia": {
  "ultras": [
   "Opravcy"
  ],
  "chuligani": [
   "Jude Gang",
   "Anty-wisła"
  ],
  "zgody": [
   "Arka Gdynia",
   "Lech Poznań",
   "GKS Tychy",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów"
  ],
  "fanklub": [
   "FANKLUB Andrychów",
   "FANKLUB Czułów",
   "FANKLUB Czernichów",
   "FANKLUB Dąbrowa Tarnowska",
   "FANKLUB Gaj",
   "FANKLUB Golkowice",
   "FANKLUB Krynica-Zdrój",
   "FANKLUB Koszyce",
   "FANKLUB Libiąż",
   "FANKLUB Limanowa",
   "FANKLUB Miechów",
   "FANKLUB Muszyna",
   "FANKLUB Niepołomice",
   "FANKLUB Nowy Targ",
   "FANKLUB Olkusz",
   "FANKLUB Proszowice",
   "FANKLUB Poronin",
   "FANKLUB Rabka-Zdrój",
   "FANKLUB Skawina",
   "FANKLUB Trzebinia",
   "FANKLUB Wieliczka",
   "FANKLUB Wolbrom",
   "FANKLUB Zawada",
   "FANKLUB Zakopane",
   "FANKLUB Kazimierza Wielka",
   "FANKLUB Przemyśl",
   "FANKLUB Jarosław",
   "FANKLUB Sucha Beskidzka",
   "FANKLUB Krzeszowice",
   "FANKLUB Niedźwiedź",
   "FANKLUB Oświęcim",
   "FANKLUB Biała Podlaska",
   "FANKLUB Radom",
   "FANKLUB Rzeszów"
  ],
  "kosy": [
   "Wisła Kraków",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Pogoń Szczecin",
   "Motor Lublin",
   "Zagłębie Sosnowiec",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Glinik Gorlice",
   "Hutnik Kraków",
   "Jagiellonia Białystok",
   "Okocimski KS Brzesko",
   "Podhale Nowy Targ",
   "Unia Tarnów",
   "BKS Bochnia"
  ]
 },
 "Widzew Łódź": {
  "ultras": [
   "Ultras Widzew",
   "Red Workers",
   "Ultra Registi",
   "Wiara spod Zegara"
  ],
  "chuligani": [
   "DHW'95 – Destroyers Hooligans Widzew",
   "DHW'95 - Destroyers Hooligans Widzew"
  ],
  "zgody": [
   "Ruch Chorzów",
   "Elana Toruń",
   "Wisła Kraków (układ)",
   "KKS Kalisz (układ)",
   "CSKA Moskwa (układ)",
   "KKS 1925 Kalisz",
   "Wisła Kraków"
  ],
  "fanklub": [
   "FANKLUB Grudziądz",
   "FANKLUB Drezdenko",
   "FANKLUB Aleksandrów Łódzki",
   "FANKLUB Andrespol",
   "FANKLUB Brzeziny",
   "FANKLUB Biała Rawska",
   "FANKLUB Bełchatów",
   "FANKLUB Głowno",
   "FANKLUB Kutno",
   "FANKLUB Konstantynów Łódzki",
   "FANKLUB Koluszki",
   "FANKLUB Lutomiersk",
   "FANKLUB Łęczyca",
   "FANKLUB Łowicz",
   "FANKLUB Niewiadów",
   "FANKLUB Opoczno",
   "FANKLUB Ozorków",
   "FANKLUB Pabianice",
   "FANKLUB Piotrków Trybunalski",
   "FANKLUB Przedbórz",
   "FANKLUB Rawa Mazowiecka",
   "FANKLUB Radomsko",
   "FANKLUB Rogów",
   "FANKLUB Sieradz",
   "FANKLUB Skierniewice",
   "FANKLUB Stryków",
   "FANKLUB Tomaszów Mazowiecki",
   "FANKLUB Uniejów",
   "FANKLUB Wieluń",
   "FANKLUB Wolbórz",
   "FANKLUB Zduńska Wola",
   "FANKLUB Zgierz",
   "FANKLUB Ciechanów",
   "FANKLUB Gostynin",
   "FANKLUB Końskie",
   "FANKLUB Skarżysko-Kamienna",
   "FANKLUB Starachowice",
   "FANKLUB Koźminek",
   "FANKLUB Opatówek",
   "FANKLUB Turek"
  ],
  "kosy": [
   "ŁKS Łódź",
   "Legia Warszawa",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "Lech Poznań",
   "Cracovia",
   "Motor Lublin",
   "Zawisza Bydgoszcz",
   "Górnik Zabrze",
   "GKS Katowice",
   "Chełmianka Chełm",
   "GKS Tychy",
   "Korona Kielce",
   "Miedź Legnica",
   "Pogoń Grodzisk Mazowiecki",
   "Polonia Bydgoszcz",
   "Raków Częstochowa",
   "Resovia",
   "Włocłavia Włocławek",
   "Zagłębie Lubin",
   "Olimpia Elbląg",
   "Stomil Olsztyn",
   "Odra Opole"
  ]
 },
 "Piast Gliwice": {
  "ultras": [
   "ASP - Anonimowi Sympatycy Piasta",
   "Ultras ASP"
  ],
  "chuligani": [
   "HPG - Hooligans Piast Gliwice",
   "Młode Gliwice"
  ],
  "zgody": [
   "GKS 62 Jastrzębie",
   "BATE Borysów",
   "RKS Radomsko (układ)"
  ],
  "fanklub": [
   "FANKLUB Kleszczów",
   "FANKLUB Rudziniec",
   "FANKLUB Czekanów",
   "FANKLUB Krupski Młyn",
   "FANKLUB Prudnik",
   "FANKLUB Taciszów"
  ],
  "kosy": [
   "Górnik Zabrze",
   "GKS Katowice",
   "Zagłębie Sosnowiec",
   "Polonia Bytom",
   "ROW Rybnik",
   "Raków Częstochowa",
   "Odra Opole"
  ],
  "flagi": [
   "Piast Gliwice Nasz Klub Nasze Miasto",
   "Szlachta Gliwic",
   "Gliwiczanie",
   "19 Piast Gliwice 45",
   "Piast Gliwicki Klub Sportowy",
   "Całe Życie Piast Gliwice",
   "Full Of Hate",
   "Strażnicy Miasta Gliwickiego Piasta",
   "PiastoHolicy",
   "Piast Całe Życie",
   "Legion Gliwice",
   "Okrzei 20 Home Of Football. Honor Miasta",
   "Milenium"
  ]
 },
 "Wisła Kraków": {
  "ultras": [
   "Ultra Wisła"
  ],
  "chuligani": [
   "Wisła Devils",
   "Młoda Ferajna",
   "Wisła Sharks"
  ],
  "zgody": [
   "Ruch Chorzów",
   "Lazio Rzym",
   "Widzew Łódź (układ)",
   "Unia Tarnów (układ)",
   "Slovan Bratysława (układ)",
   "Unia Tarnów",
   "Widzew Łódź"
  ],
  "fanklub": [
   "FANKLUB Alwernia",
   "FANKLUB Bochnia",
   "FANKLUB Bolesław",
   "FANKLUB Brzesko",
   "FANKLUB Brzeszcze",
   "FANKLUB Bukowno",
   "FANKLUB Borek Szlachecki",
   "FANKLUB Biskupice",
   "FANKLUB Balice",
   "FANKLUB Chrzanów",
   "FANKLUB Czernichów",
   "FANKLUB Dąbrowa Tarnowska",
   "FANKLUB Gorlice",
   "FANKLUB Golkowice",
   "FANKLUB Jordanów",
   "FANKLUB Kalwaria Zebrzydowska",
   "FANKLUB Krzeszowice",
   "FANKLUB Limanowa",
   "FANKLUB Libiąż",
   "FANKLUB Miechów",
   "FANKLUB Michałowice",
   "FANKLUB Niepołomice",
   "FANKLUB Nowy Targ",
   "FANKLUB Olkusz",
   "FANKLUB Proszowice",
   "FANKLUB Pcim",
   "FANKLUB Rabka-Zdrój",
   "FANKLUB Sucha Beskidzka",
   "FANKLUB Skawina",
   "FANKLUB Szczawnica",
   "FANKLUB Świątniki Górne",
   "FANKLUB Trzebinia",
   "FANKLUB Ujanowice",
   "FANKLUB Wadowice",
   "FANKLUB Wieliczka",
   "FANKLUB Wolbrom",
   "FANKLUB Zielonki",
   "FANKLUB Zakopane",
   "FANKLUB Busko-Zdrój",
   "FANKLUB Kazimierza Wielka",
   "FANKLUB Połaniec",
   "FANKLUB Jaworzno",
   "FANKLUB Zawiercie",
   "FANKLUB Kresy Wschodnie"
  ],
  "kosy": [
   "Cracovia",
   "Motor Lublin",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "Hutnik Kraków",
   "BKS Stal Bielsko-Biała",
   "Zagłębie Sosnowiec",
   "Legia Warszawa",
   "Lech Poznań",
   "Arka Gdynia",
   "Beskid Andrychów",
   "GKS Tychy",
   "Górnik Zabrze",
   "Jagiellonia Białystok",
   "Korona Kielce",
   "Miedź Legnica",
   "Raków Częstochowa",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów",
   "Wisła Płock",
   "Włocłavia Włocławek",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Stilon Gorzów Wielkopolski",
   "Odra Opole"
  ]
 },
 "Śląsk Wrocław": {
  "ultras": [
   "Ultravaganza",
   "Ultras Silesia",
   "Fighters",
   "Nabojka",
   "Młoda Banda Śląska",
   "Ultras Śląsk Wrocław"
  ],
  "chuligani": [
   "Ave Silesia",
   "Łaziory'99"
  ],
  "zgody": [
   "Motor Lublin",
   "Miedź Legnica",
   "Lechia Gdańsk",
   "SFC Opava",
   "Ferencváros"
  ],
  "flagi": [
   "Wielki Śląsk",
   "Łaziory99",
   "Ultras Silesia",
   "Śląsk Wrocław",
   "WKS Śląsk Wrocław",
   "WKS Śląsk",
   "WKS Śląsk w Delegacji",
   "Szlachta z Wrocławia",
   "Wojskowi",
   "Nasz Honor To Bronić Tych Barw",
   "Wrocławianie",
   "Furiaci",
   "Legiony Wrocławia"
  ],
  "fanklub": [
   "FANKLUB Bielawa",
   "FANKLUB Bystrzyca Kłodzka",
   "FANKLUB Bierutów",
   "FANKLUB Brzeg Dolny",
   "FANKLUB Jelenia Góra",
   "FANKLUB Jawor",
   "FANKLUB Kłodzko",
   "FANKLUB Kudowa-Zdrój",
   "FANKLUB Kąty Wrocławskie",
   "FANKLUB Lubiąż",
   "FANKLUB Milicz",
   "FANKLUB Nowa Ruda",
   "FANKLUB Oleśnica",
   "FANKLUB Oława",
   "FANKLUB Oborniki Śląskie",
   "FANKLUB Sobótka",
   "FANKLUB Strzelin",
   "FANKLUB Stronie Śląskie",
   "FANKLUB Syców",
   "FANKLUB Skokowa",
   "FANKLUB Strzegom",
   "FANKLUB Środa Śląska",
   "FANKLUB Trzebnica",
   "FANKLUB Wołów",
   "FANKLUB Ząbkowice Śląskie",
   "FANKLUB Zgorzelec",
   "FANKLUB Żmigród",
   "FANKLUB Brzeg",
   "FANKLUB Namysłów",
   "FANKLUB Nysa",
   "FANKLUB Jelcz-Laskowice",
   "FANKLUB Bielany Wrocławskie",
   "FANKLUB Kobierzyce",
   "FANKLUB Jordanów Śląski",
   "FANKLUB Łagiewniki",
   "FANKLUB Kamieniec Ząbkowicki",
   "FANKLUB Bardo",
   "FANKLUB Złoty Stok",
   "FANKLUB Lądek-Zdrój",
   "FANKLUB Kluczbork",
   "FANKLUB Prusice",
   "FANKLUB Siechnice",
   "FANKLUB Żerniki Wrocławskie",
   "FANKLUB Paczków",
   "FANKLUB Biestrzyków",
   "FANKLUB Kamieniec Wrocławski",
   "FANKLUB Szczodre",
   "FANKLUB Ziębice",
   "FANKLUB Bolków",
   "FANKLUB Kowary",
   "FANKLUB Bogatynia",
   "FANKLUB Świdnica",
   "FANKLUB Żarów",
   "Ślężanie (Sobótka, Rogów Sobócki)"
  ],
  "trybuna": [
   "Młyn (trybuna B - północna, za bramką)"
  ],
  "kosy": [
   "Zagłębie Lubin",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Wisła Kraków",
   "Lech Poznań",
   "Arka Gdynia",
   "Chrobry Głogów",
   "Cracovia",
   "Legia Warszawa",
   "Odra Opole",
   "Olimpia Elbląg",
   "Noteć Inowrocław"
  ]
 },
 "Chrobry Głogów": {
  "ultras": [
   "Ultras Chrobry",
   "Młody Chrobry'26"
  ],
  "chuligani": [
   "Głogowscy Hooltaje"
  ],
  "zgody": [
   "Stilon Gorzów Wielkopolski"
  ],
  "fanklub": [
   "FANKLUB Białołęka",
   "FANKLUB Dobrzejowice",
   "FANKLUB Grębocice",
   "FANKLUB Kotła",
   "FANKLUB Krościenko nad Dunajcem",
   "FANKLUB Nowe Miasteczko",
   "FANKLUB Ostaszów",
   "FANKLUB Radwanice",
   "FANKLUB Szlichtyngowa",
   "FANKLUB Żagań"
  ],
  "kosy": [
   "Zagłębie Lubin",
   "Miedź Legnica",
   "Śląsk Wrocław",
   "Górnik Wałbrzych",
   "Falubaz Zielona Góra",
   "Carina Gubin",
   "Dozamet Nowa Sól",
   "Promień Żary",
   "Odra Opole",
   "Carina II Gubin",
   "Górnik Polkowice"
  ],
  "flagi": [
   "Chrobry Głogów",
   "Chrobry - Dla nas najlepszy klub na świecie",
   "Fanatycy Twierdzy Głogów",
   "FC Białołęka",
   "os. Kopernik",
   "Chrobry - 1946 - 2006 - Głogów",
   "Chrobry - only for winners",
   "Młodzi Fanatycy",
   "Głogowscy (H)ooltaje",
   "Chrobry - Pomarańczowy Styl",
   "Wyznawcy Pomarańczowej Religii",
   "Chrobry Głogów - Nieliczni którzy przetrwali - Od wielu lat zawsze z Wami"
  ]
 },
 "ŁKS Łódź": {
  "ultras": [
   "Galera Warriors"
  ],
  "chuligani": [
   "Uliczni Wojownicy"
  ],
  "zgody": [
   "GKS Tychy",
   "Zawisza Bydgoszcz",
   "Lech Poznań"
  ],
  "fanklub": [
   "FANKLUB Włocławek",
   "FANKLUB Aleksandrów Łódzki",
   "FANKLUB Konstantynów Łódzki",
   "FANKLUB Lutomiersk",
   "FANKLUB Piotrków Trybunalski",
   "FANKLUB Pabianice",
   "FANKLUB Poddębice",
   "FANKLUB Uniejów"
  ],
  "trybuna": [
   "Galera (trybuna wschodnia)"
  ],
  "kosy": [
   "Widzew Łódź",
   "Ruch Chorzów",
   "Wisła Kraków",
   "Elana Toruń",
   "Stal Rzeszów",
   "Legia Warszawa",
   "Arka Gdynia",
   "Polonia Bydgoszcz",
   "Unia Skierniewice",
   "Zagłębie Lubin"
  ]
 },
 "Polonia Warszawa": {
  "trybuna": [
   "Kamienna"
  ],
  "ultras": [
   "Ultras Enigma"
  ],
  "chuligani": [
   "Crazy Group'01"
  ],
  "fanklub": [
   "FANKLUB Black Rebels",
   "FANKLUB Iłowo",
   "FANKLUB Żuromin"
  ],
  "zgody": [
   "Ligallo Fondo Norte (Real Saragossa)",
   "Ligallo Fondo Norte - Real Saragossa (układ)"
  ],
  "flagi": [
   "Duma Stolicy",
   "Warszawska Ferajna",
   "Czarne Koszule",
   "Muranów",
   "Bielany",
   "Ochota",
   "Polonia Warszawa",
   "Konwiktorska 6",
   "Polonia Restituta",
   "K6 on tour"
  ],
  "kosy": [
   "Legia Warszawa",
   "Pogoń Grodzisk Mazowiecki",
   "Pogoń Siedlce",
   "Radomiak Radom",
   "Wisła Płock",
   "Znicz Pruszków",
   "Mazovia Mińsk Mazowiecki",
   "Świt Nowy Dwór Mazowiecki",
   "Odra Opole"
  ]
 },
 "Ruch Chorzów": {
  "ultras": [
   "Ultras Niebiescy",
   "UN'08 - Ultras Niebiescy"
  ],
  "chuligani": [
   "PF - Psycho Fans"
  ],
  "zgody": [
   "Widzew Łódź",
   "Wisła Kraków",
   "Atletico Madryt"
  ],
  "flagi": [
   "Wielki Ruch",
   "Najważniejsza jest tradycja",
   "Psycho Fans",
   "PF Psycho Fans Wyjazdówka",
   "UN Ultras Niebiescy",
   "Ultras 1920",
   "Ruch Chorzów",
   "Blue Elite",
   "Persona Non Grata",
   "Fanatyczny Styl Życia",
   "SK 1920",
   "Niebiescy",
   "Chachary",
   "Fabryka Chuliganów",
   "Niebieski Strumień",
   "Special Guest",
   "Herman",
   "Niebieskie Siemce",
   "Świętochłowice",
   "NRŚL Gang",
   "Nakło Śląskie",
   "Kęty",
   "Orzesze",
   "Niewiadom",
   "Mysłowice on tour",
   "Radlin",
   "FC Świętochłowice",
   "Radlin On Tour",
   "FC Niebieskie Jaworzno",
   "Niebieskie Kalety"
  ],
  "fanklub": [
   "FANKLUB Dzierżoniów",
   "FANKLUB Kęty",
   "FANKLUB Bieruń",
   "FANKLUB Cieszyn",
   "FANKLUB Czechowice-Dziedzice",
   "FANKLUB Imielin",
   "FANKLUB Jaworzno",
   "FANKLUB Katowice",
   "FANKLUB Mikołów",
   "FANKLUB Myszków",
   "FANKLUB Mysłowice",
   "FANKLUB Orzesze",
   "FANKLUB Piekary Śląskie",
   "FANKLUB Pilica",
   "FANKLUB Radlin",
   "FANKLUB Ruda Śląska",
   "FANKLUB Siemianowice Śląskie",
   "FANKLUB Strzyżowice",
   "FANKLUB Świętochłowice",
   "FANKLUB Tarnowskie Góry",
   "FANKLUB Zawiercie",
   "FANKLUB Żory",
   "FANKLUB Staszów"
  ],
  "kosy": [
   "Górnik Zabrze",
   "GKS Katowice",
   "Raków Częstochowa",
   "Legia Warszawa",
   "Motor Lublin",
   "GKS Tychy",
   "Zagłębie Sosnowiec",
   "Lech Poznań",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "ROW Rybnik",
   "Cracovia",
   "Miedź Legnica",
   "Polonia Bytom",
   "Resovia",
   "Włocłavia Włocławek",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Olimpia Elbląg",
   "Odra Opole",
   "Chemik Kędzierzyn-Koźle",
   "Włókniarz Kietrz",
   "GLKS Kietrz"
  ]
 },
 "Miedź Legnica": {
  "ultras": [
   "UML - Ultras Miedź Legnica"
  ],
  "chuligani": [
   "Cuprum Invictus"
  ],
  "zgody": [
   "BKS Stal Bielsko-Biała",
   "Śląsk Wrocław",
   "Promień Żary"
  ],
  "flagi": [
   "Tylko Miedź",
   "Cuprum Invictus",
   "Pozostali Najwierniejsi Dołączają Najlepsi CI Cuprum Invictus",
   "UML Ultras Miedź Legnica",
   "MKS Miedź Legnica",
   "Miedzianka",
   "Forever Miedź",
   "OldSchool 1971 Miedź Legnica",
   "Piekary",
   "Piekary Na Tej Dzielnicy Tylko Miedź Się Liczy",
   "Tarninów Byliśmy Jesteśmy Będziemy",
   "Dzielnica Cudów",
   "Dzielnica Cudów On Tour",
   "Legnickie Koty"
  ],
  "fanklub": [
   "FANKLUB Bieniowice",
   "FANKLUB Goczałków",
   "FANKLUB Krotoszyce",
   "FANKLUB Legnickie Pole",
   "FANKLUB Miłkowice",
   "FANKLUB Prochowice"
  ],
  "kosy": [
   "Zagłębie Lubin",
   "Górnik Wałbrzych",
   "Chrobry Głogów",
   "Odra Opole",
   "Widzew Łódź",
   "Wisła Kraków",
   "Unia Tarnów",
   "Ruch Chorzów",
   "Elana Toruń",
   "Stilon Gorzów Wielkopolski",
   "Czarni Żagań",
   "Dozamet Nowa Sól",
   "Polmo Kożuchów",
   "Czarni II Żagań",
   "Korona II Kożuchów"
  ]
 },
 "Puszcza Niepołomice": {
  "ultras": [
   "Puszcza Fans"
  ],
  "zgody": [
   "Garbarnia Kraków"
  ]
 },
 "Polonia Bytom": {
  "ultras": [
   "TNT-Ultras"
  ],
  "chuligani": [
   "Desperados",
   "MCHPB – Młodzi Chuligani Polonii Bytom",
   "MCHPB - Młodzi Chuligani Polonii Bytom"
  ],
  "zgody": [
   "Arka Gdynia",
   "Odra Opole",
   "Góral Żywiec",
   "Gryf Wejherowo",
   "Zagłębie Lubin (układ)",
   "Zagłębie Lubin"
  ],
  "fanklub": [
   "FANKLUB Cieszyn",
   "FANKLUB Radzionków",
   "FANKLUB Tarnowskie Góry",
   "FANKLUB Wojkowice",
   "FANKLUB Gogolin",
   "FANKLUB Prudnik"
  ],
  "kosy": [
   "Górnik Zabrze",
   "GKS Katowice",
   "Zagłębie Sosnowiec",
   "BKS Stal Bielsko-Biała",
   "Piast Gliwice",
   "Ruch Chorzów",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Stilon Gorzów Wielkopolski",
   "Chemik Kędzierzyn-Koźle"
  ],
  "flagi": [
   "PB Desperados",
   "Polonia Bytom MCHPB Młoda Polonia",
   "Banda Jednego Miasta Polonia Bytom",
   "Polonia Bytom",
   "Spodziewaj Się Najlepszego  Przygotuj Się Na Najgorsze Polonia Bytom",
   "Księstwo Bytomskie",
   "1920",
   "Polonia Ponad Zycie",
   "Jedyna Religia",
   "Polonia Bytom Zawsze Wierni",
   "Bytomska Patologia",
   "Bobrek",
   "Patologia Zorganizowana",
   "Spodziewaj się",
   "Pogoda On Tour",
   "Śródmieście"
  ]
 },
 "Pogoń Grodzisk Mazowiecki": {
  "ultras": [
   "Mad Boys",
   "Young Fans"
  ],
  "zgody": [
   "Znicz Pruszków"
  ],
  "kosy": [
   "Widzew Łódź",
   "Broń Radom",
   "Polonia Warszawa"
  ]
 },
 "Odra Opole": {
  "ultras": [
   "UGO - Underground Odra"
  ],
  "chuligani": [
   "VoS'98 – Vikings of South",
   "VoS'98 - Vikings of South"
  ],
  "zgody": [
   "Polonia Bytom",
   "Zagłębie Lubin",
   "FC Sopron"
  ],
  "flagi": [
   "Jedna Odra"
  ],
  "fanklub": [
   "FANKLUB Gogolin",
   "FANKLUB Kluczbork",
   "FANKLUB Lewin Brzeski",
   "FANKLUB Nysa",
   "FANKLUB Skorogoszcz",
   "FANKLUB Strzelce Opolskie",
   "FANKLUB Ozimek",
   "FANKLUB Niemodlin",
   "FANKLUB Brzeg",
   "FANKLUB Dobrzeń Wielki",
   "FANKLUB Głuchołazy",
   "FANKLUB Grodków",
   "FANKLUB Kędzierzyn-Koźle",
   "FANKLUB Kolonowskie",
   "FANKLUB Krapkowice",
   "FANKLUB Łubniany",
   "FANKLUB Olesno",
   "FANKLUB Oława",
   "FANKLUB Prudnik",
   "FANKLUB Strzelin",
   "FANKLUB Turawa",
   "FANKLUB Tułowice",
   "FANKLUB Tarnów Opolski",
   "FANKLUB Zawadzkie",
   "FANKLUB Zdzieszowice",
   "FANKLUB Ziębice"
  ],
  "trybuna": [
   "Młyn"
  ],
  "kosy": [
   "Śląsk Wrocław",
   "Górnik Zabrze",
   "Raków Częstochowa",
   "Chemik Kędzierzyn-Koźle",
   "GKS Katowice",
   "Zagłębie Sosnowiec",
   "Miedź Legnica",
   "Stilon Gorzów Wielkopolski",
   "BKS Stal Bielsko-Biała",
   "Chojniczanka Chojnice",
   "Chrobry Głogów",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Motor Lublin",
   "Piast Gliwice",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "Polonia Nysa",
   "Polonia Warszawa",
   "Ruch Chorzów",
   "Ruch Radzionków",
   "Ruch Zdzieszowice",
   "Stal Brzeg",
   "Stal Stalowa Wola",
   "Start Namysłów",
   "Stomil Olsztyn",
   "Widzew Łódź",
   "Wisła Kraków",
   "Włókniarz Kietrz",
   "Start II Namysłów",
   "GLKS Kietrz"
  ]
 },
 "Stal Rzeszów": {
  "ultras": [
   "Elite Ultras Group'04"
  ],
  "chuligani": [
   "Wojownicy z ulicy'03",
   "Thieves Gang Hooligans'02"
  ],
  "zgody": [
   "Karpaty Krosno",
   "Stal Stalowa Wola (układ)",
   "Łada Biłgoraj (układ)",
   "FC VSS Košice (układ)",
   "Polonia Przemyśl (układ)",
   "Stal Stalowa Wola"
  ],
  "fanklub": [
   "FANKLUB Dynów",
   "FANKLUB Łąka",
   "FANKLUB Raniżów",
   "FANKLUB Tyczyn",
   "FANKLUB Krasne",
   "FANKLUB Sokołów Małopolski",
   "FANKLUB Trzebownisko",
   "FANKLUB Nowa Wieś"
  ],
  "kosy": [
   "Resovia Rzeszów",
   "Motor Lublin",
   "Stal Mielec",
   "Wisłoka Dębica",
   "ŁKS Łódź",
   "JKS Jarosław",
   "Siarka Tarnobrzeg",
   "Czuwaj Przemyśl",
   "Stal Sanok",
   "JKS 1909 Jarosław",
   "Resovia"
  ]
 },
 "Stal Mielec": {
  "ultras": [
   "USM'08 – Ultras Stal Mielec",
   "USM'08 - Ultras Stal Mielec"
  ],
  "zgody": [
   "Sandecja Nowy Sącz",
   "Czarni Jasło"
  ],
  "fanklub": [
   "FANKLUB Chmielnik",
   "FANKLUB Przecław",
   "FANKLUB Wadowice Górne"
  ],
  "kosy": [
   "Siarka Tarnobrzeg",
   "Stal Stalowa Wola",
   "Wisłoka Dębica",
   "Stal Rzeszów",
   "Karpaty Krosno",
   "JKS 1909 Jarosław"
  ]
 },
 "Pogoń Siedlce": {
  "ultras": [
   "Blue Brigade '03"
  ],
  "chuligani": [
   "PSH - Pogoń Siedlce Hooligans"
  ],
  "zgody": [
   "Wisła Puławy",
   "Dolcan Ząbki",
   "Mazovia Mińsk Mazowiecki",
   "AZS Podlasie Biała Podlaska (układ)",
   "Podlasie Biała Podlaska"
  ],
  "kosy": [
   "Motor Lublin",
   "Polonia Warszawa",
   "Górnik Łęczna",
   "Chełmianka Chełm"
  ]
 },
 "Lechia Gdańsk": {
  "ultras": [
   "ULG - Ultras Lechia Gdańsk",
   "Ultras Lechia Gdańsk"
  ],
  "chuligani": [
   "CHWM - Chuligani Wolnego Miasta",
   "Młode Orły"
  ],
  "zgody": [
   "Śląsk Wrocław",
   "Gryf Słupsk",
   "Stomil Olsztyn (układ)",
   "Raków Częstochowa (układ)",
   "Raków Częstochowa",
   "Stomil Olsztyn"
  ],
  "flagi": [
   "Lwy Północy"
  ],
  "fanklub": [
   "FANKLUB Anglia",
   "FANKLUB Bytów",
   "FANKLUB Chojnice",
   "FANKLUB Czersk",
   "FANKLUB Dzierzgoń",
   "FANKLUB Kartuzy",
   "FANKLUB Kościerzyna",
   "FANKLUB Lębork",
   "FANKLUB Malbork",
   "FANKLUB Miłobądz",
   "FANKLUB Mława",
   "FANKLUB Nowe nad Wisłą",
   "FANKLUB Nowy Dwór Gdański",
   "FANKLUB Nowy Targ",
   "FANKLUB Pelplin",
   "FANKLUB Pisz",
   "FANKLUB Pruszcz Gdański",
   "FANKLUB Pszczółki",
   "FANKLUB Sierakowice",
   "FANKLUB Skarszewy",
   "FANKLUB Smętowo",
   "FANKLUB Sopot",
   "FANKLUB Starogard Gdański",
   "FANKLUB Sztum",
   "FANKLUB Tczew",
   "FANKLUB Zblewo"
  ],
  "kosy": [
   "Arka Gdynia",
   "Cracovia",
   "Lech Poznań",
   "Elana Toruń",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Pogoń Szczecin",
   "Gryf Wejherowo",
   "Gwardia Koszalin",
   "Jagiellonia Białystok",
   "Kaszubia Kościerzyna",
   "Legia Warszawa",
   "Motor Lublin",
   "Wisła Kraków",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "Olimpia Elbląg",
   "Polonia Bytom",
   "GKS Katowice",
   "Górnik Zabrze",
   "Zatoka Braniewo",
   "Stilon Gorzów Wielkopolski",
   "Odra Opole"
  ]
 },
 "Arka Gdynia": {
  "trybuna": [
   "Górka"
  ],
  "ultras": [
   "Ultras Arka Gdynia"
  ],
  "chuligani": [
   "HFA (Hooligans From Arka)",
   "Młoda Arka"
  ],
  "zgody": [
   "Cracovia",
   "Lech Poznań",
   "Polonia Bytom",
   "Zagłębie Lubin",
   "KSZO Ostrowiec Świętokrzyski",
   "Gwardia Koszalin"
  ],
  "fanklub": [
   "FANKLUB Bolszewo",
   "FANKLUB Bożepole",
   "FANKLUB Braniewo",
   "FANKLUB Chałupy",
   "FANKLUB Człuchów",
   "FANKLUB Czersk",
   "FANKLUB Dzierzgoń",
   "FANKLUB Gniewino",
   "FANKLUB Gościcino",
   "FANKLUB Hel",
   "FANKLUB Jastarnia",
   "FANKLUB Jastrzębia Góra",
   "FANKLUB Jurata",
   "FANKLUB Kartuzy",
   "FANKLUB Karwia",
   "FANKLUB Kępno",
   "FANKLUB Kościerzyna",
   "FANKLUB Krokowa",
   "FANKLUB Kuźnica",
   "FANKLUB Leśniewo",
   "FANKLUB Lubelskie",
   "FANKLUB Mosty",
   "FANKLUB Oberhausen",
   "FANKLUB Osowa",
   "FANKLUB Ostrowo",
   "FANKLUB Prabuty",
   "FANKLUB Przodkowo",
   "FANKLUB Puck",
   "FANKLUB Reda",
   "FANKLUB Rewa",
   "FANKLUB Rozewie",
   "FANKLUB Ruciane Nida",
   "FANKLUB Rumia",
   "FANKLUB Skarszewy",
   "FANKLUB Sopot",
   "FANKLUB Stare Pole",
   "FANKLUB Starogard Gdański",
   "FANKLUB Suchy Dwór",
   "FANKLUB Swarzewo",
   "FANKLUB Szemud",
   "FANKLUB Tczew",
   "FANKLUB Tuchom",
   "FANKLUB Wejherowo",
   "FANKLUB Władysławowo",
   "FANKLUB Żelistrzewo",
   "FANKLUB Żukowo"
  ],
  "kosy": [
   "Lechia Gdańsk",
   "Śląsk Wrocław",
   "Wisła Kraków",
   "Pogoń Szczecin",
   "Zagłębie Sosnowiec",
   "Legia Warszawa",
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice",
   "Gryf Słupsk",
   "Jagiellonia Białystok",
   "Motor Lublin",
   "Pomezania Malbork",
   "Wisła Płock",
   "ŁKS Łódź",
   "Olimpia Elbląg",
   "Stomil Olsztyn",
   "Jeziorak Iława",
   "DKS Dobre Miasto"
  ]
 },
 "Bruk-Bet Termalica Nieciecza": {
  "ultras": [
   "NF'09 - Nieliczni Fanatyczni"
  ],
  "fanklub": [
   "FANKLUB Łęg Tarnowski"
  ]
 },
 "Unia Skierniewice": {
  "ultras": [
   "Unici"
  ],
  "zgody": [
   "Lechia Tomaszów Mazowiecki",
   "Pelikan Łowicz"
  ],
  "kosy": [
   "ŁKS Łódź",
   "Olimpia Grudziądz",
   "Świt Nowy Dwór Mazowiecki",
   "Mazowsze Grójec",
   "Victoria Sulejówek"
  ]
 },
 "Warta Poznań": {
  "ultras": [
   "Ultras Warta"
  ]
 },
 "Podbeskidzie Bielsko-Biała": {
  "ultras": [
   "Wiecznie Młodzi"
  ],
  "fanklub": [
   "FANKLUB Cieszyn",
   "FANKLUB Czechowice-Dziedzice",
   "FANKLUB Cięcina",
   "FANKLUB Jasienica",
   "FANKLUB Skoczów",
   "FANKLUB Kozy",
   "FANKLUB Międzybrodzie Bialskie"
  ],
  "chuligani": [
   "Wiecznie Młodzi"
  ],
  "kosy": [
   "Zagłębie Sosnowiec",
   "BKS Stal Bielsko-Biała",
   "Znicz Pruszków",
   "Odra Opole"
  ],
  "flagi": [
   "Wiecznie Młodzi",
   "Podbeskidzie",
   "Bielska Duma",
   "1.3.1.2",
   "CeramedSCI logo",
   "Bielska Twierdza",
   "Fanatycy z Podbeskidzia",
   "Rychlińskiego21",
   "Bielszczanie",
   "Ultras Wiecznie Młodzi",
   "1995",
   "Górale Podbeskidzia"
  ]
 },
 "Olimpia Grudziądz": {
  "ultras": [
   "BZF'07 - Biało-Zieloni Fanatycy"
  ],
  "chuligani": [
   "ChzM'05 - Chłopcy z Marginesu",
   "GKS Olimpia Hooligans"
  ],
  "zgody": [
   "Wigry Suwałki"
  ],
  "fanklub": [
   "FANKLUB Łasin",
   "FANKLUB Radzyń Chełmiński",
   "FANKLUB Warlubie"
  ],
  "kosy": [
   "Elana Toruń",
   "Olimpia Elbląg",
   "Stomil Olsztyn",
   "Chojniczanka Chojnice",
   "Sparta Brodnica",
   "Legia Chełmża",
   "Rodło Kwidzyn",
   "Unia Skierniewice",
   "Unia Wąbrzeźno",
   "Włocłavia Włocławek",
   "Sokół Ostróda"
  ]
 },
 "Sandecja Nowy Sącz": {
  "ultras": [
   "Young Group'04"
  ],
  "chuligani": [
   "Travel Gang'04",
   "Nowe Pokolenie'07"
  ],
  "zgody": [
   "Cracovia",
   "GKS Tychy",
   "Stal Mielec",
   "Czarni Jasło"
  ],
  "kosy": [
   "Wisła Kraków",
   "Legia Warszawa",
   "Glinik Gorlice",
   "Unia Tarnów",
   "Okocimski KS Brzesko",
   "Wisłoka Dębica",
   "Podhale Nowy Targ"
  ]
 },
 "Podhale Nowy Targ": {
  "chuligani": [
   "Młode Podhale"
  ],
  "kosy": [
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów",
   "Beskid Andrychów",
   "Okocimski KS Brzesko",
   "Cracovia",
   "Czuwaj Przemyśl",
   "Unia Oświęcim"
  ]
 },
 "Chojniczanka Chojnice": {
  "ultras": [
   "FZGT - Fanatycy z Grodu Tura"
  ],
  "zgody": [
   "KP Starogard Gdański",
   "Gryf Słupsk",
   "Wierzyca Pelplin",
   "Wierzyca Pelplin (układ)"
  ],
  "fanklub": [
   "FANKLUB Brusy",
   "FANKLUB Czersk",
   "FANKLUB Pawłowo"
  ],
  "chuligani": [
   "FZGT - Fanatycy z Grodu Tura"
  ],
  "kosy": [
   "Arka Gdynia",
   "Olimpia Grudziądz",
   "Pogoń Lębork",
   "Stolem Gniewino",
   "Odra Opole"
  ]
 },
 "Stal Stalowa Wola": {
  "ultras": [
   "Ultras Stalówka"
  ],
  "chuligani": [
   "STF - Stalówka The Firm"
  ],
  "zgody": [
   "GKS 62 Jastrzębie",
   "Łada Biłgoraj",
   "Inter Mediolan – Curva Nord Milano",
   "Inter Mediolan",
   "Stal Rzeszów",
   "Polonia Przemyśl",
   "Inter Mediolan - Curva Nord Milano",
   "Stal Rzeszów (układ)",
   "Polonia Przemyśl (układ)"
  ],
  "fanklub": [
   "FANKLUB Janów Lubelski",
   "FANKLUB Modliborzyce",
   "FANKLUB Krzeszów",
   "FANKLUB Nisko",
   "FANKLUB Nowa Dęba",
   "FANKLUB Żabno",
   "FANKLUB Zarzecze"
  ],
  "kosy": [
   "Motor Lublin",
   "Korona Kielce",
   "KSZO Ostrowiec Świętokrzyski",
   "Hutnik Kraków",
   "Stal Mielec",
   "Górnik Łęczna",
   "Chełmianka Chełm",
   "Siarka Tarnobrzeg",
   "Hetman Zamość",
   "JKS 1909 Jarosław",
   "Resovia",
   "Wisłoka Dębica",
   "Odra Opole"
  ]
 },
 "Hutnik Kraków": {
  "ultras": [
   "Ultras Hutnik'23"
  ],
  "chuligani": [
   "Butchers'98",
   "Fighters",
   "Warriors'01"
  ],
  "fanklub": [
   "FANKLUB Igołomia & Pobiednik",
   "FANKLUB Szczyrzyc",
   "FANKLUB Górale"
  ],
  "zgody": [
   "Stomil Olsztyn",
   "Wisła Płock",
   "GKS Bełchatów",
   "1. FC Magdeburg",
   "Stomil Olsztyn (układ)",
   "Wisła Płock (układ)",
   "GKS Bełchatów (układ)",
   "FC Magdeburg (układ)"
  ],
  "kosy": [
   "Wisła Kraków",
   "Unia Tarnów",
   "Stal Stalowa Wola",
   "Cracovia",
   "Polonia Przemyśl",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Resovia",
   "BKS Bochnia"
  ]
 },
 "Resovia": {
  "ultras": [
   "Ultras Sovia Group"
  ],
  "chuligani": [
   "Leśne Ludki"
  ],
  "fanklub": [
   "FANKLUB Boguchwała",
   "FANKLUB Głogów Małopolski",
   "FANKLUB Malawa",
   "FANKLUB Trzeboś",
   "FANKLUB Świlcza",
   "FANKLUB Brzozów",
   "FANKLUB Sędziszów Małopolski",
   "FANKLUB Łańcut"
  ],
  "zgody": [
   "Stal Sanok",
   "Spartacus Nyíregyháza",
   "Stal Sanok (układ)",
   "Spartacus Nyíregyháza (układ)"
  ],
  "kosy": [
   "Stal Rzeszów",
   "Karpaty Krosno",
   "Stal Stalowa Wola",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Elana Toruń",
   "Polonia Przemyśl",
   "Hutnik Kraków",
   "Radomiak Radom"
  ]
 },
 "Górnik Łęczna": {
  "ultras": [
   "Eastsiders'04"
  ],
  "zgody": [
   "Chełmianka Chełm"
  ],
  "fanklub": [
   "FANKLUB Lubartów",
   "FANKLUB Milejów"
  ],
  "kosy": [
   "Avia Świdnik",
   "Stal Stalowa Wola",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce"
  ]
 },
 "Znicz Pruszków": {
  "ultras": [
   "Pruszkowscy Fanatycy"
  ],
  "zgody": [
   "Pogoń Grodzisk Mazowiecki",
   "Ursus Warszawa",
   "GLKS Nadarzyn"
  ],
  "kosy": [
   "Polonia Warszawa",
   "Wisła Płock",
   "Podbeskidzie Bielsko-Biała"
  ]
 },
 "GKS Tychy": {
  "ultras": [
   "TNG'03 - Tyszanie Net Group",
   "Młode Tychy",
   "Kinder Gang",
   "H-Brigade",
   "GTU'24 - GKS Tychy Ultras"
  ],
  "chuligani": [
   "YRH – Young Rats Hooligans",
   "YRH - Young Rats Hooligans"
  ],
  "zgody": [
   "Cracovia",
   "ŁKS Łódź",
   "Górnik Wałbrzych",
   "Sandecja Nowy Sącz",
   "Zawisza Bydgoszcz"
  ],
  "fanklub": [
   "FANKLUB Bieruń",
   "FANKLUB Bojszowy",
   "FANKLUB Piasek",
   "FANKLUB Wola"
  ],
  "kosy": [
   "GKS Katowice",
   "Górnik Zabrze",
   "Ruch Chorzów",
   "Zagłębie Sosnowiec",
   "BKS Stal Bielsko-Biała",
   "Widzew Łódź",
   "Wisła Kraków",
   "Legia Warszawa",
   "Radomiak Radom"
  ],
  "flagi": [
   "Górny Śląsk GKS Tychy",
   "GKS Tychy",
   "GKS Tychy Synowie Ulicy z Miasta Sypialni Wojownicy",
   "Tyszanie GKS Tychy",
   "Chuligani Miasta Sypialni",
   "CHMS",
   "Ultras GKS Tychy 1971",
   "GKS Tychy Ultras",
   "Tyski Fan",
   "Bandyckie Życie GKS Tychy",
   "Pół wieku wiary miłości walki",
   "Miasto Oprychów",
   "BYŁ, BĘDZIE, JEST, TYSKI GKS!",
   "Trójkolorowy Bieruń",
   "Trójkolorowy Kobiór"
  ]
 },
 "Zawisza Bydgoszcz": {
  "ultras": [
   "WKS'10 – Wysokiej Klasy Specjaliści",
   "WKS'10 - Wysokiej Klasy Specjaliści"
  ],
  "chuligani": [
   "Bydgoscy Chuligani"
  ],
  "zgody": [
   "ŁKS Łódź",
   "GKS Tychy",
   "Zagłębie Lubin",
   "Górnik Wałbrzych",
   "Pogoń Lębork"
  ],
  "fanklub": [
   "FANKLUB Barcin",
   "FANKLUB Chełmno",
   "FANKLUB Inowrocław",
   "FANKLUB Janikowo",
   "FANKLUB Kruszwica",
   "FANKLUB Mogilno",
   "FANKLUB Nakło",
   "FANKLUB Pruszcz Pomorski",
   "FANKLUB Potulice",
   "FANKLUB Tuchola",
   "FANKLUB Świecie",
   "FANKLUB Osiek n/Not"
  ],
  "kosy": [
   "Elana Toruń",
   "Widzew Łódź",
   "Polonia Bydgoszcz",
   "Ruch Chorzów",
   "Wisła Kraków",
   "GKM Grudziądz",
   "Legia Warszawa",
   "Lechia Gdańsk",
   "Gryf Słupsk",
   "KP Starogard Gdański",
   "Legia Chełmża",
   "Unia Wąbrzeźno",
   "Wisła Płock",
   "Stomil Olsztyn",
   "Wisła Nowe"
  ]
 },
 "Lechia Zielona Góra": {
  "ultras": [
   "Ultras Lechia"
  ],
  "kosy": [
   "Carina Gubin",
   "Carina II Gubin"
  ]
 },
 "Avia Świdnik": {
  "ultras": [
   "Ultras Lotnicy"
  ],
  "chuligani": [
   "Naughty By Nature"
  ],
  "zgody": [
   "Łada Biłgoraj"
  ],
  "kosy": [
   "Motor Lublin",
   "Górnik Łęczna",
   "Chełmianka Chełm",
   "Orlęta Radzyń Podlaski",
   "Hetman Zamość"
  ]
 },
 "Elana Toruń": {
  "ultras": [
   "Ultras Elana Toruń",
   "Zorganizowana Grupa Kibolska"
  ],
  "chuligani": [
   "GTW - Grupa Trzymająca Władzę"
  ],
  "zgody": [
   "Widzew Łódź",
   "KS Myszków",
   "KKS 1925 Kalisz"
  ],
  "fanklub": [
   "FANKLUB Aleksandrów Kujawski",
   "FANKLUB Ciechocinek",
   "FANKLUB Gniewkowo",
   "FANKLUB Golub-Dobrzyń",
   "FANKLUB Kowalewo Pomorskie",
   "FANKLUB Lubicz",
   "FANKLUB Ostaszewo",
   "FANKLUB Obrowo",
   "FANKLUB Wąbrzeźno",
   "Fan Club Gniewkowo"
  ],
  "kosy": [
   "Apator Toruń",
   "Zawisza Bydgoszcz",
   "Lechia Gdańsk",
   "ŁKS Łódź",
   "Motor Lublin",
   "Goplania Inowrocław",
   "Górnik Zabrze",
   "Kujawiak Kowal",
   "Lech Poznań",
   "Legia Chełmża",
   "Miedź Legnica",
   "Olimpia Grudziądz",
   "Polonia Bydgoszcz",
   "Raków Częstochowa",
   "Resovia",
   "Sparta Brodnica",
   "Włocłavia Włocławek",
   "Zagłębie Lubin",
   "Pogoń Mogilno",
   "Chełminianka Chełmno",
   "Victoria Koronowo",
   "Gopło Kruszwica",
   "Unia Janikowo",
   "Odra Opole"
  ]
 },
 "Bałtyk Gdynia": {
  "ultras": [
   "Ultras Bałtyk Gdynia"
  ],
  "chuligani": [
   "Odczuwalni'18"
  ],
  "kosy": [
   "Arka Gdynia",
   "Kaszubia Kościerzyna",
   "Stolem Gniewino"
  ]
 },
 "Gryf Słupsk": {
  "ultras": [
   "Ultras Gryf Słupsk"
  ],
  "chuligani": [
   "Tricolores Hooligans Gryf",
   "Młoda Wiara Gryfa"
  ],
  "zgody": [
   "Lechia Gdańsk",
   "Chojniczanka Chojnice",
   "Pomezania Malbork",
   "Kotwica Kołobrzeg"
  ],
  "kosy": [
   "Arka Gdynia",
   "Gryf Wejherowo",
   "Gwardia Koszalin",
   "KKS 1925 Kalisz",
   "Pogoń Lębork",
   "Pogoń Szczecin",
   "Zawisza Bydgoszcz"
  ]
 },
 "Kotwica Kołobrzeg": {
  "ultras": [
   "UK'10 - Ultras Kotwa"
  ],
  "chuligani": [
   "Młoda Kotwica"
  ],
  "zgody": [
   "Sokół Karlino",
   "KKS 1925 Kalisz",
   "Gryf Słupsk"
  ],
  "kosy": [
   "Błękitni Stargard",
   "Flota Świnoujście",
   "Gryf Wejherowo",
   "Gwardia Koszalin",
   "Noteć Inowrocław",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Unia Tarnów": {
  "ultras": [
   "WBF - White Blue Fans",
   "Mafia"
  ],
  "chuligani": [
   "UTSC - Unia Tarnów Sportowe Charaktery"
  ],
  "zgody": [
   "ETO Győr",
   "Wisła Kraków"
  ],
  "fanklub": [
   "FANKLUB Dębno&Sufczyn",
   "FANKLUB Wojnicz",
   "FANKLUB Arkadia Olszyny",
   "FANKLUB Radłów",
   "FANKLUB Zakliczyn",
   "FANKLUB Tuchów"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Cracovia",
   "Hutnik Kraków",
   "Miedź Legnica",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów",
   "Wisłoka Dębica"
  ]
 },
 "Gwardia Koszalin": {
  "ultras": [
   "Ultras Gwardia Koszalin"
  ],
  "chuligani": [
   "Ekipa Młodzieżowa'99",
   "Malefactors Brigade"
  ],
  "zgody": [
   "Arka Gdynia",
   "Gryf Wejherowo"
  ],
  "kosy": [
   "Energetyk Gryfino",
   "Flota Świnoujście",
   "Gryf Słupsk",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Odra Chojna",
   "Pogoń Lębork",
   "Pogoń Szczecin",
   "Sokół Karlino",
   "Spójnia Świdwin",
   "Darłovia Darłowo",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Pogoń Lębork": {
  "ultras": [
   "UPL - Ultras Pogoń Lębork"
  ],
  "chuligani": [
   "ChML - Chuligani Miasta Lwa"
  ],
  "zgody": [
   "Zawisza Bydgoszcz"
  ],
  "fanklub": [
   "FANKLUB Bożepole",
   "FANKLUB Charbrowo",
   "FANKLUB Cewice",
   "FANKLUB Krępa Kaszubska",
   "FANKLUB Nowa Wieś Lęborska"
  ],
  "kosy": [
   "Chojniczanka Chojnice",
   "Gryf Słupsk",
   "Gryf Wejherowo",
   "Gwardia Koszalin"
  ]
 },
 "Polonia Bydgoszcz": {
  "ultras": [
   "UFP - Ultras From Polonia"
  ],
  "chuligani": [
   "WRB - White Red Brothers"
  ],
  "zgody": [
   "GKM Grudziądz",
   "Stomil Olsztyn"
  ],
  "fanklub": [
   "FANKLUB Solec Kujawski",
   "FANKLUB Pakość",
   "FANKLUB Tuchola"
  ],
  "kosy": [
   "Elana Toruń",
   "Goplania Inowrocław",
   "Kujawiak Kowal",
   "Widzew Łódź",
   "Włocłavia Włocławek",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Pogoń Mogilno",
   "Chełminianka Chełmno"
  ]
 },
 "Flota Świnoujście": {
  "ultras": [
   "Młodzi Fanatycy",
   "West Coast",
   "Wyspiarze on Tour",
   "Forza Flota",
   "Piraci z Wyspy Uznam"
  ],
  "chuligani": [
   "Brygada Uznam"
  ],
  "zgody": [
   "Falubaz Zielona Góra"
  ],
  "fanklub": [
   "FANKLUB Dziwnów",
   "FANKLUB Kamień Pomorski",
   "FANKLUB Międzyzdroje",
   "FANKLUB Rewal",
   "FANKLUB Wolin"
  ],
  "kosy": [
   "Kotwica Kołobrzeg",
   "Gwardia Koszalin",
   "Gryf Wejherowo",
   "Energetyk Gryfino",
   "Odra Chojna",
   "Stilon Gorzów Wielkopolski",
   "Wybrzeże Rewalskie Rewal"
  ]
 },
 "Pomezania Malbork": {
  "ultras": [
   "Malborscy Lechiści"
  ],
  "zgody": [
   "Gryf Słupsk"
  ],
  "kosy": [
   "Arka Gdynia",
   "Rodło Kwidzyn",
   "Olimpia Elbląg"
  ]
 },
 "Tarnovia Tarnów": {
  "chuligani": [
   "Młodzi Gniewni"
  ],
  "zgody": [
   "Cracovia"
  ],
  "kosy": [
   "Glinik Gorlice",
   "Okocimski KS Brzesko",
   "Podhale Nowy Targ",
   "Unia Tarnów",
   "Wisła Kraków",
   "BKS Bochnia",
   "Orzeł Dębno",
   "Wisła Szczucin"
  ]
 },
 "Goplania Inowrocław": {
  "ultras": [
   "UG'24 - Ultras Goplania"
  ],
  "chuligani": [
   "Sportowa Goplania"
  ],
  "kosy": [
   "Elana Toruń",
   "Legia Chełmża",
   "Polonia Bydgoszcz",
   "Sparta Brodnica",
   "Unia Gniewkowo",
   "Unia Wąbrzeźno",
   "Chełminianka Chełmno",
   "Pałuczanka Żnin",
   "Notecianka Pakość"
  ],
  "zgody": [
   "Czarni Nakło nad Notecią"
  ]
 },
 "Energetyk Gryfino": {
  "ultras": [
   "FZR '14 - Fanatycy znad Regalicy"
  ],
  "zgody": [
   "Odra Chojna",
   "Pogoń Barlinek",
   "Dąb Dębno"
  ],
  "kosy": [
   "Błękitni Stargard",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Olimp Złocieniec",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Sparta Brodnica": {
  "ultras": [
   "Gialloneri"
  ],
  "chuligani": [
   "Spartanie"
  ],
  "zgody": [
   "Legia Chełmża",
   "Mławska Wiara"
  ],
  "kosy": [
   "Elana Toruń",
   "Goplania Inowrocław",
   "Kujawiak Kowal",
   "Olimpia Grudziądz",
   "Unia Wąbrzeźno",
   "Włocłavia Włocławek",
   "Drwęca Nowe Miasto Lubawskie",
   "Lech Rypin",
   "Pałuczanka Żnin",
   "Gopło Kruszwica",
   "Notecianka Pakość",
   "Unia Janikowo"
  ]
 },
 "Włocłavia Włocławek": {
  "ultras": [
   "Ultras Włocłavia Group"
  ],
  "chuligani": [
   "GOC'04 - Gang of Chopina"
  ],
  "zgody": [
   "Kujawiak Kowal"
  ],
  "kosy": [
   "Elana Toruń",
   "Legia Chełmża",
   "Olimpia Grudziądz",
   "Polonia Bydgoszcz",
   "Ruch Chorzów",
   "Sparta Brodnica",
   "Widzew Łódź",
   "Wisła Kraków",
   "Wisła Dobrzyń nad Wisłą"
  ]
 },
 "GKM Grudziądz": {
  "ultras": [
   "YBB'13 - Yellow Blue Brothers"
  ],
  "chuligani": [
   "Młody GKM"
  ],
  "zgody": [
   "Polonia Bydgoszcz"
  ],
  "fanklub": [
   "FANKLUB Mokre",
   "FANKLUB Nicwałd",
   "FANKLUB Wałdowo Szlacheckie",
   "FANKLUB Węgrowo"
  ]
 },
 "Legia Chełmża": {
  "ultras": [
   "MB'13 - Młoda Banda"
  ],
  "chuligani": [
   "Dynamit Boys'05"
  ],
  "zgody": [
   "Sparta Brodnica"
  ],
  "kosy": [
   "Elana Toruń",
   "Goplania Inowrocław",
   "Kujawiak Kowal",
   "Olimpia Grudziądz",
   "Unia Gniewkowo",
   "Unia Wąbrzeźno",
   "Włocłavia Włocławek",
   "Zawisza Bydgoszcz",
   "Pogoń Mogilno",
   "Victoria Koronowo",
   "Pałuczanka Żnin",
   "Gopło Kruszwica",
   "Unia Janikowo"
  ]
 },
 "Unia Wąbrzeźno": {
  "chuligani": [
   "Młoda Unia"
  ],
  "kosy": [
   "Chełminianka Chełmno",
   "Goplania Inowrocław",
   "Kujawiak Kowal",
   "Legia Chełmża",
   "Olimpia Grudziądz",
   "Sparta Brodnica",
   "Zawisza Bydgoszcz",
   "Pogoń Mogilno",
   "Gopło Kruszwica",
   "Unia Janikowo"
  ],
  "zgody": [
   "Drwęca Golub-Dobrzyń"
  ]
 },
 "Kujawiak Kowal": {
  "ultras": [
   "KF'18 - Kowal Fans"
  ],
  "zgody": [
   "Start Pruszcz",
   "Włocłavia Włocławek"
  ],
  "kosy": [
   "Elana Toruń",
   "Legia Chełmża",
   "Polonia Bydgoszcz",
   "Sparta Brodnica",
   "Unia Gniewkowo",
   "Unia Wąbrzeźno",
   "Wisła Dobrzyń nad Wisłą"
  ]
 },
 "Czarni Słupsk": {
  "ultras": [
   "Słupska Elita"
  ],
  "chuligani": [
   "Młoda Banda"
  ]
 },
 "Kaszubia Kościerzyna": {
  "ultras": [
   "UKK"
  ],
  "chuligani": [
   "Młoda Kaszubia",
   "Stara Gwardia"
  ],
  "zgody": [
   "Gryf Wejherowo",
   "Wisła Tczew",
   "Orkan Rumia MKS"
  ],
  "fanklub": [
   "FC Kościerzyna (Arka Gdynia)"
  ],
  "kosy": [
   "Bałtyk Gdynia",
   "Bytovia Bytów",
   "Cartusia Kartuzy",
   "KP Starogard Gdański",
   "Lechia Gdańsk"
  ]
 },
 "KP Starogard Gdański": {
  "ultras": [
   "KF'18 - Kocborowo Fans"
  ],
  "zgody": [
   "Chojniczanka Chojnice"
  ],
  "kosy": [
   "Kaszubia Kościerzyna",
   "Zawisza Bydgoszcz",
   "Unia Janikowo"
  ]
 },
 "Odra Chojna": {
  "ultras": [
   "FCh'92",
   "Ultras Odra Chojna'22"
  ],
  "zgody": [
   "Energetyk Gryfino",
   "Dąb Dębno",
   "Pogoń Barlinek"
  ],
  "kosy": [
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Olimp Złocieniec",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Apator Toruń": {
  "ultras": [
   "Ultra Familiares'08"
  ],
  "chuligani": [
   "UF'08 – Młody Apator 2016"
  ],
  "fanklub": [
   "FANKLUB Lubicz",
   "FANKLUB Łubianka",
   "FANKLUB Łysomice",
   "FANKLUB Pigża",
   "FANKLUB Osiek"
  ]
 },
 "Glinik Gorlice": {
  "ultras": [
   "Glinik Fans'04"
  ],
  "chuligani": [
   "Młoda Banda'19"
  ],
  "zgody": [
   "Karpaty Krosno"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Cracovia",
   "Okocimski KS Brzesko",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów"
  ]
 },
 "Beskid Andrychów": {
  "ultras": [
   "Ultras Beskid'08"
  ],
  "zgody": [
   "Energie Cottbus"
  ],
  "kosy": [
   "Glinik Gorlice",
   "Podhale Nowy Targ",
   "Unia Oświęcim",
   "Unia Tarnów",
   "Wisła Kraków",
   "BKS Bochnia"
  ]
 },
 "Unia Oświęcim": {
  "ultras": [
   "Ultras Unia'08"
  ],
  "chuligani": [
   "Unia Oświęcim Hooligans"
  ],
  "zgody": [
   "Hejnał Kęty"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Podhale Nowy Targ",
   "MKS Libiąż"
  ]
 },
 "Rodło Kwidzyn": {
  "ultras": [
   "Ultras Rodło"
  ],
  "kosy": [
   "Olimpia Grudziądz",
   "Pogoń Prabuty",
   "Pomezania Malbork",
   "Wisła Nowe"
  ]
 },
 "Gryf Wejherowo": {
  "zgody": [
   "Kaszubia Kościerzyna",
   "Orkan Rumia",
   "Gwardia Koszalin",
   "Polonia Bytom",
   "Orkan Rumia MKS"
  ],
  "kosy": [
   "Flota Świnoujście",
   "Gryf Słupsk",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Pogoń Lębork"
  ]
 },
 "Orkan Rumia MKS": {
  "ultras": [
   "Fanatycy Orkana"
  ],
  "fanklub": [
   "Fan Club Arki Gdynia - Rumia"
  ],
  "zgody": [
   "Gryf Wejherowo",
   "Kaszubia Kościerzyna"
  ]
 },
 "Start Pruszcz": {
  "zgody": [
   "Kujawiak Kowal"
  ],
  "kosy": [
   "Pomorzanin Serock"
  ]
 },
 "Sokół Karlino": {
  "ultras": [
   "Ultras Karlino'11"
  ],
  "zgody": [
   "Kotwica Kołobrzeg",
   "Drawa Drawsko Pomorskie"
  ],
  "kosy": [
   "Gwardia Koszalin",
   "Iskra Białogard"
  ]
 },
 "Dąb Dębno": {
  "zgody": [
   "Energetyk Gryfino",
   "Odra Chojna",
   "Pogoń Barlinek"
  ],
  "kosy": [
   "Olimp Złocieniec",
   "Osadnik Myślibórz",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Pogoń Barlinek": {
  "ultras": [
   "Barlineccy Fanatycy"
  ],
  "zgody": [
   "Energetyk Gryfino",
   "Odra Chojna",
   "Dąb Dębno"
  ],
  "kosy": [
   "Olimp Złocieniec",
   "Osadnik Myślibórz",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Rega Trzebiatów": {
  "ultras": [
   "MO '14",
   "Fanatycy Regi"
  ]
 },
 "Okocimski KS Brzesko": {
  "ultras": [
   "BF - Brzescy Fanatycy"
  ],
  "kosy": [
   "Cracovia",
   "Glinik Gorlice",
   "Podhale Nowy Targ",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów"
  ],
  "fanklub": [
   "FANKLUB Jasień"
  ]
 },
 "Victoria 1918 Jaworzno": {
  "ultras": [
   "LSM - Lepsza Strona Miasta"
  ],
  "zgody": [
   "Fablok Chrzanów",
   "MKS Fablok Chrzanów"
  ]
 },
 "MKS Fablok Chrzanów": {
  "zgody": [
   "Victoria Jaworzno",
   "Victoria 1918 Jaworzno"
  ]
 },
 "Garbarnia Kraków": {
  "zgody": [
   "Puszcza Niepołomice"
  ]
 },
 "Pogoń Miechów": {
  "ultras": [
   "Pogoń Ultras'17"
  ],
  "zgody": [
   "Spartak Wielkanoc"
  ]
 },
 "KKS 1925 Kalisz": {
  "ultras": [
   "Duma Kalisza"
  ],
  "zgody": [
   "Elana Toruń",
   "Kotwica Kołobrzeg",
   "Widzew Łódź"
  ],
  "kosy": [
   "Lech Poznań",
   "Górnik Konin",
   "Motor Lublin",
   "Ostrovia Ostrów Wielkopolski",
   "Astra Krotoszyn",
   "Gryf Słupsk"
  ]
 },
 "Bytovia Bytów": {
  "ultras": [
   "Bytoviacy",
   "Ultras Bytovia",
   "Czarne Wilki"
  ],
  "fanklub": [
   "FANKLUB Studzienice"
  ],
  "zgody": [
   "Czarni Słupsk"
  ],
  "kosy": [
   "Kaszubia Kościerzyna"
  ]
 },
 "Cartusia Kartuzy": {
  "ultras": [
   "Kaszubscy Patrioci",
   "Duma Kaszub"
  ],
  "kosy": [
   "Kaszubia Kościerzyna"
  ]
 },
 "Start Miastko": {
  "ultras": [
   "Władcy Powiatu",
   "Miastko Kocha Start"
  ],
  "zgody": [
   "KS Bytów"
  ]
 },
 "Piast Człuchów": {
  "zgody": [
   "Gwardia Koszalin",
   "Myśliwiec Tuchomie"
  ],
  "kosy": [
   "Gryf Słupsk",
   "Brda Przechlewo"
  ]
 },
 "Unia Gniewkowo": {
  "zgody": [
   "Noteć Łabiszyn"
  ],
  "kosy": [
   "Sparta Brodnica",
   "Kujawiak Kowal",
   "Legia Chełmża",
   "Goplania Inowrocław",
   "Pogoń Mogilno",
   "Pałuczanka Żnin",
   "Gopło Kruszwica",
   "Unia Janikowo"
  ]
 },
 "Noteć Czarnków": {
  "zgody": [
   "Nielba Wągrowiec",
   "Polonia Chodzież"
  ],
  "kosy": [
   "Jarota Jarocin"
  ]
 },
 "Błękitni Stargard": {
  "kosy": [
   "Energetyk Gryfino",
   "Kotwica Kołobrzeg"
  ]
 },
 "Iskra Białogard": {
  "kosy": [
   "Sokół Karlino",
   "Spójnia Świdwin",
   "Darłovia Darłowo"
  ],
  "zgody": [
   "Gryf Polanów"
  ]
 },
 "Sparta Gryfice": {
  "ultras": [
   "This is Sparta"
  ],
  "zgody": [
   "Pomorzanin Nowogard"
  ],
  "kosy": [
   "Rega Trzebiatów",
   "Mewa Resko"
  ]
 },
 "Olimp Złocieniec": {
  "ultras": [
   "Młody Olimp",
   "Fanatycy",
   "MKS Olimp Złocieniec",
   "UO"
  ],
  "kosy": [
   "Drawa Drawsko Pomorskie",
   "Odra Chojna",
   "Pogoń Barlinek",
   "Dąb Dębno",
   "Energetyk Gryfino"
  ]
 },
 "Kolejarz Stróże": {
  "zgody": [
   "Glinik Gorlice"
  ],
  "kosy": [
   "Grybovia Grybów",
   "Tarnovia Tarnów"
  ]
 },
 "Limanovia Limanowa": {
  "kosy": [
   "Sokół Słopnice"
  ]
 },
 "Chełmianka Chełm": {
  "chuligani": [
   "YFC'06 - Young Fighters Clan'06",
   "Robotnicy",
   "Spiryt Brigade"
  ],
  "zgody": [
   "Górnik Łęczna"
  ],
  "kosy": [
   "Hetman Zamość",
   "Avia Świdnik",
   "Łada Biłgoraj",
   "Widzew Łódź",
   "Unia Hrubieszów",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce",
   "Stal Stalowa Wola"
  ],
  "fanklub": [
   "FANKLUB Krasnystaw"
  ]
 },
 "KSZO Ostrowiec Świętokrzyski": {
  "chuligani": [
   "Świętokrzyscy Rozbójnicy"
  ],
  "zgody": [
   "Lech Poznań",
   "Arka Gdynia"
  ],
  "kosy": [
   "Korona Kielce",
   "Stal Stalowa Wola",
   "Radomiak Radom",
   "Hutnik Kraków",
   "Naprzód Jędrzejów",
   "Star Starachowice"
  ]
 },
 "Hetman Zamość": {
  "ultras": [
   "Stadionowi Artyści'02"
  ],
  "chuligani": [
   "HWK - Hetman Wielki Koronny"
  ],
  "zgody": [
   "Motor Lublin"
  ],
  "kosy": [
   "Avia Świdnik",
   "Chełmianka Chełm",
   "Łada Biłgoraj",
   "Stal Stalowa Wola",
   "Podlasie Biała Podlaska"
  ],
  "fanklub": [
   "FANKLUB Szczebrzeszyn",
   "FANKLUB Tomaszów Lubelski"
  ]
 },
 "Czarni Połaniec": {
  "kosy": [
   "Pogoń Staszów",
   "Star Starachowice"
  ]
 },
 "Wisłoka Dębica": {
  "ultras": [
   "Ultras Wisłoka"
  ],
  "chuligani": [
   "ŁHE'03 - Łowcy Hordy Edwarda"
  ],
  "zgody": [
   "Górnik Zabrze",
   "ROW Rybnik",
   "Siarka Tarnobrzeg",
   "ROW 1964 Rybnik"
  ],
  "kosy": [
   "Stal Mielec",
   "Unia Tarnów",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Igloopol Dębica",
   "JKS 1909 Jarosław",
   "Sandecja Nowy Sącz"
  ],
  "fanklub": [
   "FANKLUB Pustków",
   "FANKLUB Bobrowa"
  ]
 },
 "Naprzód Jędrzejów": {
  "chuligani": [
   "MG'99 - Młodzi Gniewni",
   "MW'23 - Młoda Wiara"
  ],
  "kosy": [
   "KSZO Ostrowiec Świętokrzyski",
   "Star Starachowice",
   "Granat Skarżysko-Kamienna",
   "Pogoń Staszów"
  ],
  "zgody": [
   "Korona Kielce"
  ]
 },
 "Siarka Tarnobrzeg": {
  "ultras": [
   "Ultras Group Siarka"
  ],
  "chuligani": [
   "STH - Siarka Tarnobrzeg Hooligans"
  ],
  "zgody": [
   "Wisła Sandomierz",
   "Wisłoka Dębica"
  ],
  "kosy": [
   "Stal Stalowa Wola",
   "Stal Mielec",
   "Stal Rzeszów",
   "Karpaty Krosno",
   "Podlasie Biała Podlaska"
  ],
  "fanklub": [
   "FANKLUB Cmolas",
   "FANKLUB Kolbuszowa",
   "FANKLUB Majdan Królewski",
   "FANKLUB Osiek"
  ]
 },
 "Star Starachowice": {
  "ultras": [
   "Wiara Stara"
  ],
  "chuligani": [
   "Młody Star"
  ],
  "zgody": [
   "Granat Skarżysko-Kamienna"
  ],
  "kosy": [
   "Korona Kielce",
   "KSZO Ostrowiec Świętokrzyski",
   "Wisła Sandomierz",
   "Czarni Połaniec",
   "Naprzód Jędrzejów"
  ]
 },
 "JKS 1909 Jarosław": {
  "ultras": [
   "Black Blue Ultras"
  ],
  "chuligani": [
   "Świrlandia",
   "Młody JKS"
  ],
  "zgody": [
   "GKS Katowice",
   "Unia Nowa Sarzyna"
  ],
  "kosy": [
   "Czuwaj Przemyśl",
   "Wisłoka Dębica",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stal Mielec",
   "Polonia Przemyśl"
  ]
 },
 "Podlasie Biała Podlaska": {
  "chuligani": [
   "Wschodnie Charaktery"
  ],
  "zgody": [
   "Warszawianka Warszawa",
   "Pogoń Siedlce",
   "Mazovia Mińsk Mazowiecki"
  ],
  "kosy": [
   "Orlęta Radzyń Podlaski",
   "Chełmianka Chełm",
   "Motor Lublin",
   "Siarka Tarnobrzeg",
   "Hetman Zamość",
   "Górnik Łęczna",
   "Orlęta Łuków"
  ],
  "fanklub": [
   "FANKLUB Chotyłów",
   "FANKLUB Komarno",
   "FANKLUB Leśna Podlaska",
   "FANKLUB Swory",
   "FANKLUB Sokołów Podlaski",
   "FANKLUB Łomazy",
   "FANKLUB Terespol"
  ]
 },
 "Stomil Olsztyn": {
  "ultras": [
   "Stowarzyszenie Kibiców OKS Stomil Olsztyn",
   "Stomilowcy Olsztyn",
   "Ultras Hałastra",
   "Socios Stomil"
  ],
  "zgody": [
   "Polonia Bydgoszcz",
   "Wisła Płock",
   "Lechia Gdańsk",
   "Hutnik Kraków",
   "ŁKS Łomża",
   "Raków Częstochowa"
  ],
  "kosy": [
   "Olimpia Elbląg",
   "Legia Warszawa",
   "Widzew Łódź",
   "Arka Gdynia",
   "Zawisza Bydgoszcz",
   "Jagiellonia Białystok",
   "Górnik Zabrze",
   "Olimpia Grudziądz",
   "Wigry Suwałki",
   "Granica Kętrzyn",
   "MKS Mazur Ełk",
   "Błękitni Orneta",
   "Zatoka Braniewo",
   "Odra Opole"
  ],
  "fanklub": [
   "FANKLUB Barczewo",
   "FANKLUB Bartoszyce",
   "FANKLUB Biskupiec",
   "FANKLUB Dobre Miasto",
   "FANKLUB Dywity",
   "FANKLUB Działdowo",
   "FANKLUB Gietrzwałd",
   "FANKLUB Giżycko",
   "FANKLUB Jonkowo",
   "FANKLUB Kieźliny",
   "FANKLUB Lidzbark Warmiński",
   "FANKLUB Miłakowo",
   "FANKLUB Morąg",
   "FANKLUB Mrągowo",
   "FANKLUB Nidzica",
   "FANKLUB Nikielkowo",
   "FANKLUB Olsztynek",
   "FANKLUB Orneta",
   "FANKLUB Ostróda",
   "FANKLUB Pasłęk",
   "FANKLUB Pasym",
   "FANKLUB Radomsko",
   "FANKLUB Samborowo",
   "FANKLUB Spychowo",
   "FANKLUB Stawiguda",
   "FANKLUB Szczytno",
   "FANKLUB Uniszewo",
   "FANKLUB Wielbark",
   "FCUK"
  ],
  "trybuna": [
   "Sektor I trybuny krytej – młyn"
  ],
  "flagi": [
   "Stomilowcy",
   "Duma Warmii",
   "Stomil nigdy nie zginie",
   "Ratujmy nasz Stomil"
  ],
  "chuligani": [
   "Denaturat Boys",
   "HooliGang'00"
  ]
 },
 "Olimpia Elbląg": {
  "ultras": [
   "Stowarzyszenie Kibiców Olimpii Elbląg „776 p.n.e.”",
   "Ultras SMG'06",
   "EZF '16",
   "Ultras Olimpia"
  ],
  "zgody": [
   "Legia Warszawa",
   "Zagłębie Sosnowiec"
  ],
  "kosy": [
   "Stomil Olsztyn",
   "Jeziorak Iława",
   "Arka Gdynia",
   "Widzew Łódź",
   "Ruch Chorzów",
   "Śląsk Wrocław",
   "Lechia Gdańsk",
   "Wisła Płock",
   "Olimpia Grudziądz",
   "Pomezania Malbork",
   "ŁKS Łomża",
   "MKS Mazur Ełk",
   "Sokół Ostróda",
   "Wisła Nowe",
   "DKS Dobre Miasto",
   "Zatoka Braniewo"
  ],
  "fanklub": [
   "FANKLUB Braniewo",
   "FANKLUB Frombork",
   "FANKLUB Gronowo Elbląskie",
   "FANKLUB Jegłownik",
   "FANKLUB Markusy",
   "FANKLUB Pasłęk",
   "FANKLUB Pieniężno",
   "FANKLUB Rychliki"
  ],
  "flagi": [
   "Młoda Olimpia Elbląg",
   "776 p.n.e.",
   "Olimpijczycy"
  ],
  "chuligani": [
   "Bully Boys'98"
  ]
 },
 "Wigry Suwałki": {
  "ultras": [
   "Vis Maior '99",
   "Blue Boys '22",
   "Lucyfers '04",
   "Lucyfers'04"
  ],
  "zgody": [
   "Granica Kętrzyn",
   "Olimpia Grudziądz"
  ],
  "kosy": [
   "Jagiellonia Białystok",
   "ŁKS Łomża",
   "Sparta Augustów",
   "MKS Mazur Ełk",
   "Stomil Olsztyn",
   "Warmia Grajewo",
   "Sparta 1951 Szepietowo"
  ],
  "fanklub": [
   "FANKLUB Przebród",
   "FANKLUB Gołdap",
   "FANKLUB Olecko"
  ],
  "flagi": [
   "Suwalszczyzna",
   "Fanatycy SKS"
  ],
  "chuligani": [
   "Vis Maior'99"
  ]
 },
 "ŁKS Łomża": {
  "ultras": [
   "Export Boys"
  ],
  "fanklub": [
   "FANKLUB Kolno",
   "FANKLUB Wizna",
   "FANKLUB Piątnica",
   "FANKLUB Śniadowo",
   "FANKLUB Mątwica"
  ],
  "flagi": [
   "Ełkaesiacy'03",
   "Brigade'99",
   "Łomżyca",
   "W jedności siła ŁKS – rodzina"
  ],
  "zgody": [
   "Stomil Olsztyn",
   "Sparta 1951 Szepietowo",
   "FK Voždovac Belgrad"
  ],
  "kosy": [
   "Wigry Suwałki",
   "Olimpia Elbląg",
   "Jagiellonia Białystok",
   "MKS Mazur Ełk",
   "Warmia Grajewo",
   "Granica Kętrzyn",
   "Tur Bielsk Podlaski",
   "Ruch Wysokie Mazowieckie",
   "Pogoń Łapy",
   "Sparta Augustów"
  ]
 },
 "MKS Mazur Ełk": {
  "ultras": [
   "Ultras Mazur Ełk",
   "Młody Mazur"
  ],
  "flagi": [
   "Jedno miasto, jeden klub!",
   "Mazurowcy"
  ],
  "chuligani": [
   "Młody Mazur"
  ],
  "zgody": [
   "Jagiellonia Białystok",
   "Warmia Grajewo"
  ],
  "kosy": [
   "Wigry Suwałki",
   "Olimpia Elbląg",
   "Stomil Olsztyn",
   "ŁKS Łomża",
   "Sparta Augustów",
   "Granica Kętrzyn",
   "Sokół Ostróda",
   "Mazur Pisz"
  ]
 },
 "Sokół Ostróda": {
  "ultras": [
   "Ultras'11",
   "Ekipa z Pika"
  ],
  "flagi": [
   "Ekipa z Pika"
  ],
  "kosy": [
   "Olimpia Elbląg",
   "MKS Mazur Ełk",
   "Warmia Grajewo",
   "Drwęca Nowe Miasto Lubawskie",
   "Motor Lubawa",
   "Granica Kętrzyn",
   "Olimpia Grudziądz",
   "Mazur Ełk"
  ]
 },
 "Jeziorak Iława": {
  "ultras": [
   "UFJ'06 – Ultras Fans Jeziorak",
   "ZNW - Zdecydowani Na Wszystko",
   "UFJ'06 - Ultras Fans Jeziorak"
  ],
  "flagi": [
   "Jeziorowcy"
  ],
  "chuligani": [
   "ZNW – Zdecydowani Na Wszystko"
  ],
  "kosy": [
   "Olimpia Elbląg",
   "Motor Lubawa",
   "Arka Gdynia",
   "Zatoka Braniewo",
   "Granica Kętrzyn"
  ]
 },
 "Granica Kętrzyn": {
  "flagi": [
   "KKS",
   "AVE KKS!"
  ],
  "zgody": [
   "Wigry Suwałki"
  ],
  "kosy": [
   "Stomil Olsztyn",
   "ŁKS Łomża",
   "MKS Mazur Ełk",
   "Warmia Grajewo",
   "Sokół Ostróda",
   "Jeziorak Iława",
   "Motor Lubawa",
   "Mazur Ełk",
   "Sparta 1951 Szepietowo",
   "Mamry Giżycko",
   "Mrągowia Mrągowo",
   "DKS Dobre Miasto",
   "Tęcza Biskupiec"
  ]
 },
 "Warmia Grajewo": {
  "ultras": [
   "Fanatycy Warmii"
  ],
  "flagi": [
   "Młoda Warmia"
  ],
  "zgody": [
   "MKS Mazur Ełk",
   "Mazur Ełk"
  ],
  "kosy": [
   "ŁKS Łomża",
   "Wigry Suwałki",
   "Granica Kętrzyn",
   "Sparta Augustów",
   "Sparta 1951 Szepietowo",
   "Sokół Ostróda",
   "Mazur Pisz",
   "Orzeł Kolno",
   "Sparta Szepietowo"
  ]
 },
 "Mazur Pisz": {
  "ultras": [
   "GF – Grupa Fanatyków'04",
   "Młoda Gwardia",
   "GF - Grupa Fanatyków'04"
  ],
  "zgody": [
   "Mławianka Mława"
  ],
  "kosy": [
   "MKS Mazur Ełk",
   "Warmia Grajewo",
   "Znicz Biała Piska",
   "Orlęta Reszel",
   "Mazur Ełk",
   "MKS Ruciane-Nida"
  ]
 },
 "Motor Lubawa": {
  "ultras": [
   "Motorowcy"
  ],
  "zgody": [
   "Błękitni Orneta"
  ],
  "kosy": [
   "Sokół Ostróda",
   "Jeziorak Iława",
   "Drwęca Nowe Miasto Lubawskie",
   "Granica Kętrzyn",
   "Zatoka Braniewo",
   "Czarni Olecko"
  ]
 },
 "Drwęca Nowe Miasto Lubawskie": {
  "flagi": [
   "Nowomiejskie Lwy",
   "Klub Sportowy Drwęca"
  ],
  "kosy": [
   "Sokół Ostróda",
   "Motor Lubawa",
   "Sparta Brodnica",
   "Świt Nowy Dwór Mazowiecki",
   "DKS Dobre Miasto",
   "Unia Susz"
  ]
 },
 "Orzeł Kolno": {
  "zgody": [
   "KS Śniadowo"
  ],
  "kosy": [
   "Warmia Grajewo",
   "Tur Bielsk Podlaski",
   "Olimpia Zambrów",
   "Ruch Wysokie Mazowieckie",
   "Sparta Augustów"
  ]
 },
 "Mazovia Mińsk Mazowiecki": {
  "ultras": [
   "EP'11",
   "MM'15"
  ],
  "zgody": [
   "Pogoń Siedlce",
   "Podlasie Biała Podlaska"
  ],
  "kosy": [
   "Polonia Warszawa"
  ]
 },
 "Pelikan Łowicz": {
  "ultras": [
   "Pelikan Łowicz 1945 - Duma i Tradycja"
  ],
  "chuligani": [
   "Green Birds"
  ],
  "zgody": [
   "Unia Skierniewice",
   "Lechia Tomaszów Mazowiecki"
  ],
  "kosy": [
   "Świt Nowy Dwór Mazowiecki",
   "Legia Warszawa",
   "Radomiak Radom"
  ]
 },
 "Świt Nowy Dwór Mazowiecki": {
  "ultras": [
   "Ultras Świt"
  ],
  "chuligani": [
   "MKS Stoned Hunters"
  ],
  "kosy": [
   "Drwęca Nowe Miasto Lubawskie",
   "Pelikan Łowicz",
   "Unia Skierniewice",
   "Lechia Tomaszów Mazowiecki",
   "Polonia Warszawa"
  ]
 },
 "Tur Bielsk Podlaski": {
  "ultras": [
   "ulTURas'04"
  ],
  "kosy": [
   "Orzeł Kolno",
   "ŁKS Łomża",
   "Sparta Szepietowo",
   "Cresovia Siemiatycze",
   "Sparta 1951 Szepietowo"
  ]
 },
 "Pogoń Łapy": {
  "ultras": [
   "MG'05"
  ],
  "kosy": [
   "ŁKS Łomża"
  ]
 },
 "Cresovia Siemiatycze": {
  "ultras": [
   "Ultras Cresovia"
  ],
  "kosy": [
   "Tur Bielsk Podlaski",
   "Husar Nurzec"
  ]
 },
 "Sparta 1951 Szepietowo": {
  "ultras": [
   "SFH"
  ],
  "zgody": [
   "ŁKS Łomża"
  ],
  "kosy": [
   "Warmia Grajewo",
   "Ruch Wysokie Mazowieckie",
   "Tur Bielsk Podlaski",
   "Sparta Augustów",
   "Wigry Suwałki",
   "Olimpia Zambrów",
   "Mazur Ełk",
   "Orlęta Czyżew",
   "Granica Kętrzyn",
   "Jagiellonia Białystok"
  ]
 },
 "Chełminianka Chełmno": {
  "ultras": [
   "ŁZC'01 - Łobuzy z Chełmna"
  ],
  "kosy": [
   "Unia Wąbrzeźno",
   "Pogoń Mogilno",
   "Wda Świecie",
   "Goplania Inowrocław",
   "Pałuczanka Żnin",
   "Gopło Kruszwica",
   "Elana Toruń",
   "Polonia Bydgoszcz"
  ]
 },
 "Start Warlubie": {
  "ultras": [
   "Warlubska Patola"
  ],
  "kosy": [
   "Wisła Nowe"
  ]
 },
 "Gopło Kruszwica": {
  "ultras": [
   "Kruszwiccy Kibole"
  ],
  "kosy": [
   "Lech Rypin",
   "Chełminianka Chełmno",
   "Wisła Nowe",
   "Pałuczanka Żnin",
   "Start Radziejów",
   "Elana Toruń",
   "Unia Gniewkowo",
   "Unia Wąbrzeźno",
   "Legia Chełmża",
   "Sparta Brodnica"
  ]
 },
 "Notecianka Pakość": {
  "ultras": [
   "UNP'25 - Ultras Notecianka Pakość"
  ],
  "kosy": [
   "Pogoń Mogilno",
   "Victoria Koronowo",
   "Dąb Barcin",
   "Unia Janikowo",
   "Goplania Inowrocław",
   "Noteć Inowrocław",
   "Kujawiak Włocławek",
   "Sparta Brodnica",
   "Kujawianka Izbica Kujawska"
  ],
  "zgody": [
   "Zagłębie Piechcin"
  ]
 },
 "Szubinianka Szubin": {
  "ultras": [
   "SBN Szajka"
  ],
  "kosy": [
   "Pałuczanka Żnin",
   "Zagłębie Piechcin"
  ],
  "zgody": [
   "Dąb Barcin"
  ]
 },
 "Dąb Barcin": {
  "ultras": [
   "Junior Fans'05"
  ],
  "kosy": [
   "Pałuczanka Żnin",
   "Notecianka Pakość",
   "Noteć Łabiszyn",
   "Zagłębie Piechcin"
  ],
  "zgody": [
   "Szubinianka Szubin"
  ]
 },
 "Unia Janikowo": {
  "ultras": [
   "Kibicowska Unia Janikowo"
  ],
  "kosy": [
   "Notecianka Pakość",
   "Elana Toruń",
   "Zagłębie Piechcin",
   "Unia Gniewkowo",
   "Unia Wąbrzeźno",
   "KKS Kalisz",
   "Legia Chełmża",
   "Sparta Brodnica",
   "KP Starogard Gdański",
   "Pałuczanka Żnin",
   "Noteć Gębice"
  ]
 },
 "Noteć Inowrocław": {
  "ultras": [
   "UNI'23 - Ultras Noteć Inowrocław",
   "Młoda Noteć"
  ],
  "kosy": [
   "Notecianka Pakość",
   "Astoria Bydgoszcz",
   "Cuiavia Inowrocław",
   "Śląsk Wrocław",
   "Kotwica Kołobrzeg",
   "Spójnia Stargard",
   "Polonia Leszno"
  ]
 },
 "Spójnia Świdwin": {
  "ultras": [
   "Kibice Spójni Świdwin"
  ],
  "zgody": [
   "MKS Karlino"
  ],
  "kosy": [
   "Iskra Białogard",
   "Gwardia Koszalin",
   "Gryf Polanów",
   "Ikar Krosino",
   "Światowid Łobez",
   "Światowid 63 Łobez"
  ]
 },
 "Syrena Młynary": {
  "ultras": [
   "Ultras Syrena Młynary"
  ],
  "zgody": [
   "Błękitni Orneta"
  ],
  "kosy": [
   "Wałsza Pieniężno",
   "Zatoka Braniewo"
  ]
 },
 "GKS Wikielec": {
  "ultras": [
   "Wikielec Fans"
  ],
  "zgody": [
   "GKS Ossa Biskupiec"
  ]
 },
 "Mrągowia Mrągowo": {
  "ultras": [
   "Mrągowiacy"
  ],
  "kosy": [
   "Granica Kętrzyn"
  ]
 },
 "Start Nidzica": {
  "ultras": [
   "Szlachta Nidzica"
  ]
 },
 "DKS Dobre Miasto": {
  "ultras": [
   "Młody DKS"
  ],
  "kosy": [
   "Błękitni Orneta",
   "Olimpia Elbląg",
   "Mazur Ełk",
   "Granica Kętrzyn",
   "Drwęca Nowe Miasto Lubawskie",
   "Arka Gdynia",
   "Zatoka Braniewo"
  ]
 },
 "Rominta Gołdap": {
  "ultras": [
   "Cresoviacy'07"
  ],
  "kosy": [
   "Czarni Olecko"
  ],
  "zgody": [
   "Pogoń Banie Mazurskie"
  ]
 },
 "Tęcza Biskupiec": {
  "ultras": [
   "Tęcza Biskupiec Fans"
  ],
  "kosy": [
   "Granica Kętrzyn"
  ]
 },
 "Unia Susz": {
  "ultras": [
   "Fanatycy z Suskiej Dziczy"
  ],
  "kosy": [
   "Drwęca Nowe Miasto Lubawskie",
   "Pogoń Prabuty"
  ]
 },
 "Zatoka Braniewo": {
  "ultras": [
   "UZB – Ultras Zatoka Braniewo"
  ],
  "kosy": [
   "Jeziorak Iława",
   "Motor Lubawa",
   "Syrena Młynary",
   "Błękitni Orneta",
   "DKS Dobre Miasto",
   "Stomil Olsztyn",
   "Olimpia Elbląg",
   "Lechia Gdańsk"
  ]
 },
 "Znicz Biała Piska": {
  "ultras": [
   "Kibice Znicz Biała Piska"
  ],
  "kosy": [
   "Mazur Pisz",
   "Wissa Szczuczyn"
  ]
 },
 "Stolem Gniewino": {
  "ultras": [
   "Ultras Stolem",
   "Młode Gniewino"
  ],
  "zgody": [
   "Sokół Bożepole Wielkie"
  ],
  "kosy": [
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice"
  ]
 },
 "Radunia Stężyca": {
  "ultras": [
   "Raduniacy"
  ]
 },
 "Orzeł Dębno": {
  "ultras": [
   "Ultra Squad'04",
   "Blue Brohters"
  ],
  "zgody": [
   "Jadowniczanka Jadowniki"
  ],
  "kosy": [
   "Pagen Gnojnik",
   "Tarnovia Tarnów",
   "Polan Żabno"
  ]
 },
 "Przebój Wolbrom": {
  "ultras": [
   "Pasjonaci'09"
  ],
  "kosy": [
   "KS Olkusz"
  ]
 },
 "Wisła Szczucin": {
  "ultras": [
   "Azbestowa Horda"
  ],
  "kosy": [
   "Tarnovia Tarnów",
   "Okocimski Brzesko",
   "Dąbrovia Dąbrowa Tarnowska",
   "Tuchovia Tuchów",
   "Polan Żabno"
  ]
 },
 "Stilon Gorzów Wielkopolski": {
  "ultras": [
   "PKS - Prawdziwi Kibice Stilonu",
   "Młody Stilon",
   "Stilon Alkohools'98",
   "Wiecznie Spóźnieni",
   "Ultras Stilon Tasmanian Devils",
   "Stilonowcy",
   "Stilon Fighters'06",
   "Ultras Stilon Tasmanian Devils'07"
  ],
  "zgody": [
   "Chrobry Głogów",
   "Sporting Charleroi",
   "Chrobry Głogów",
   "Sporting Charleroi",
   "Chrobry Głogów (1985-1995 i od 2012 r.)"
  ],
  "kosy": [
   "Dozamet Nowa Sól",
   "Dąb Dębno",
   "Energetyk Gryfino",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Górnik Konin",
   "Karkonosze Jelenia Góra",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Miedź Legnica",
   "Odra Chojna",
   "Odra Opole",
   "WTS Odra Wodzisław Śląski",
   "Pogoń Barlinek",
   "Pogoń Szczecin",
   "Pogoń Świebodzin",
   "Polmo Kożuchów",
   "Polonia Bytom",
   "Wisła Kraków",
   "Zagłębie Lubin",
   "Dozamet Nowa Sól",
   "Pogoń Świebodzin",
   "Polmo Kożuchów",
   "Odra Opole",
   "Dąb Dębno",
   "Energetyk Gryfino",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Górnik Konin",
   "Karkonosze Jelenia Góra",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Miedź Legnica",
   "Odra Chojna",
   "WTS Odra Wodzisław Śląski",
   "Pogoń Barlinek",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Wisła Kraków",
   "Zagłębie Lubin",
   "Pogoń II Świebodzin",
   "Korona II Kożuchów",
   "Korona Kożuchów"
  ]
 },
 "Carina Gubin": {
  "ultras": [
   "Ultras Obuwnicy",
   "Carina On Tour"
  ],
  "kosy": [
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra",
   "Lechia Zielona Góra",
   "Lechia Zielona Góra",
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra"
  ]
 },
 "Celuloza Kostrzyn": {
  "ultras": [
   "Full Service",
   "KKP Celuloza Kostrzyn 26'"
  ],
  "kosy": [
   "Ilanka Rzepin",
   "Ilanka Rzepin"
  ]
 },
 "Czarni Żagań": {
  "ultras": [
   "CF'09 - Czarni Fans",
   "Fanatycy"
  ],
  "kosy": [
   "Dozamet Nowa Sól",
   "Górnik Wałbrzych",
   "Miedź Legnica",
   "Polmo Kożuchów",
   "Promień Żary",
   "Dozamet Nowa Sól",
   "Polmo Kożuchów",
   "Promień Żary",
   "Miedź Legnica",
   "Górnik Wałbrzych",
   "Korona II Kożuchów",
   "Korona Kożuchów"
  ]
 },
 "Dozamet Nowa Sól": {
  "ultras": [
   "Młoda Wiara",
   "Stary Dozamet",
   "Ultras Dozamet",
   "Dozamet On Tour"
  ],
  "kosy": [
   "Stilon Gorzów Wielkopolski",
   "Czarni Żagań",
   "Chrobry Głogów",
   "Czarni Żagań",
   "Karkonosze Jelenia Góra",
   "Miedź Legnica",
   "Pogoń Świebodzin",
   "Promień Żary",
   "Stal Jasień",
   "Stilon Gorzów Wielkopolski",
   "Pogoń Świebodzin",
   "Promień Żary",
   "Stal Jasień",
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra",
   "Miedź Legnica",
   "Pogoń II Świebodzin",
   "Czarni II Żagań"
  ]
 },
 "Lubniewiczanka Lubniewice": {
  "ultras": [
   "Ultras Lubniewice KS",
   "Zawsze Wierni"
  ],
  "kosy": [
   "KS Glisno",
   "KS Glisno",
   "Stal Gorzów Wlkp."
  ]
 },
 "Lubuszanin Drezdenko": {
  "ultras": [
   "Ultras Lubuszanin",
   "Zawsze Wierni"
  ],
  "kosy": [
   "Łucznik Strzelce Krajeńskie",
   "Łucznik Strzelce Krajeńskie",
   "Łucznik Strzelce"
  ]
 },
 "Orzeł Międzyrzecz": {
  "ultras": [
   "Ultras Orzeł",
   "Młodzi Fanatycy",
   "Orle Gniazdo"
  ],
  "kosy": [
   "Ilanka Rzepin",
   "Ilanka Rzepin",
   "Stal Gorzów Wlkp."
  ]
 },
 "Pogoń Skwierzyna": {
  "ultras": [
   "UFS'10",
   "Pogoń To My"
  ],
  "kosy": [
   "Budowlani Murzynowo",
   "Warta Gorzów Wielkopolski",
   "Budowlani Murzynowo",
   "Warta Gorzów Wielkopolski"
  ]
 },
 "Pogoń Świebodzin": {
  "ultras": [
   "Fanatics Pogoń",
   "Forever Pogoń",
   "Pogoń Fans",
   "Nasze Miasto Nasza Duma"
  ],
  "kosy": [
   "Stilon Gorzów Wielkopolski",
   "Dozamet Nowa Sól",
   "Dozamet Nowa Sól",
   "Rokita Brzeg Dolny",
   "Stilon Gorzów Wielkopolski",
   "Rokita Brzeg Dolny"
  ]
 },
 "Polmo Kożuchów": {
  "ultras": [
   "Ultras Polmo"
  ],
  "zgody": [
   "BKS Bolesławiec",
   "Chojnowianka Chojnów",
   "Stal Chocianów",
   "Stal Chocianów",
   "BKS Bolesławiec",
   "Chojnowianka Chojnów"
  ],
  "kosy": [
   "Stilon Gorzów Wielkopolski",
   "Czarni Żagań",
   "Czarni Żagań",
   "Meblarz Nowe Miasteczko",
   "Miedź Legnica",
   "Promień Żary",
   "Sprotavia Szprotawa",
   "Stal Jasień",
   "Stilon Gorzów Wielkopolski",
   "Promień Żary",
   "Stal Jasień",
   "Meblarz Nowe Miasteczko",
   "Sprotavia Szprotawa",
   "Miedź Legnica",
   "Czarni II Żagań",
   "Sprotavia II Szprotawa"
  ]
 },
 "Polonia Słubice": {
  "ultras": [
   "Fanatycy Znad Zachodniej Granicy",
   "Młoda Polonia",
   "UPS'25 - Ultras Polonia Słubice"
  ],
  "kosy": [
   "Ilanka Rzepin",
   "Ilanka Rzepin"
  ]
 },
 "Promień Żary": {
  "ultras": [
   "Ultras Promień Żary",
   "Sekcja Sportowa",
   "Promień On Tour",
   "Tylko Promień"
  ],
  "zgody": [
   "Miedź Legnica",
   "Stal Jasień",
   "Stal Jasień",
   "Miedź Legnica"
  ],
  "kosy": [
   "Czarni Żagań",
   "Dozamet Nowa Sól",
   "Polmo Kożuchów",
   "Chrobry Głogów",
   "Czarni Żagań",
   "Dozamet Nowa Sól",
   "Górnik Wałbrzych",
   "Polmo Kożuchów",
   "Polonia Świdnica",
   "Unia Kunice Żary",
   "Zagłębie Lubin",
   "Unia Kunice Żary",
   "Chrobry Głogów",
   "Zagłębie Lubin",
   "Górnik Wałbrzych",
   "Polonia Świdnica",
   "Czarni II Żagań",
   "Korona II Kożuchów",
   "Korona Kożuchów"
  ]
 },
 "Stal Jasień": {
  "ultras": [
   "Stalowcy"
  ],
  "zgody": [
   "Promień Żary",
   "Promień Żary"
  ],
  "kosy": [
   "Dozamet Nowa Sól",
   "Polmo Kożuchów",
   "Dozamet Nowa Sól",
   "Polmo Kożuchów",
   "Korona II Kożuchów"
  ]
 },
 "Ilanka Rzepin": {
  "ultras": [
   "Beer Drinkers"
  ],
  "kosy": [
   "Celuloza Kostrzyn",
   "Orzeł Międzyrzecz",
   "Polonia Słubice",
   "Celuloza Kostrzyn",
   "Orzeł Międzyrzecz",
   "Polonia Słubice",
   "Celuloza Kostrzyn nad Odrą"
  ]
 },
 "Chemik Kędzierzyn-Koźle": {
  "ultras": [
   "ChB - Chemical Brothers",
   "Ultras Chemik",
   "Piłkarscy Fanatycy",
   "Chemicy On Tour"
  ],
  "zgody": [
   "Raków Częstochowa",
   "Raków Częstochowa"
  ],
  "kosy": [
   "Odra Opole",
   "Górnik Zabrze",
   "Odra Opole",
   "Polonia Bytom",
   "ROW Rybnik",
   "Ruch Chorzów",
   "Polonia Bytom",
   "Górnik Zabrze",
   "Ruch Chorzów",
   "ROW Rybnik"
  ]
 },
 "MKS Kluczbork": {
  "ultras": [
   "Fanatico Ragazzi'09",
   "Kluczborscy Fanatycy'25",
   "Kluczborscy Rezydenci",
   "Wyjazdowicze"
  ],
  "kosy": [
   "Ruch Zdzieszowice",
   "Ruch Zdzieszowice"
  ]
 },
 "Polonia Nysa": {
  "ultras": [
   "Młoda Nysa"
  ],
  "kosy": [
   "Odra Opole",
   "Odra Opole"
  ]
 },
 "Ruch Zdzieszowice": {
  "ultras": [
   "Fanatycy z Koksu Stolicy",
   "Wierni i Oddani"
  ],
  "kosy": [
   "Odra Opole",
   "MKS Kluczbork",
   "LZS Leśnica",
   "MKS Kluczbork",
   "Odra Opole",
   "LZS Leśnica"
  ]
 },
 "Stal Brzeg": {
  "ultras": [
   "Młoda Stal Brzeg",
   "Stalowcy 1967 On Tour"
  ],
  "zgody": [
   "Fortuna Głogówek",
   "Włókniarz Pabianice",
   "Fortuna Głogówek",
   "Włókniarz Pabianice"
  ],
  "kosy": [
   "Odra Opole",
   "Odra Opole",
   "Olimpia Lewin Brzeski",
   "Stal Chocianów",
   "Olimpia Lewin Brzeski",
   "Stal Chocianów"
  ]
 },
 "Start Namysłów": {
  "ultras": [
   "USN - Ultras Start Namysłów",
   "SNH - Start Namysłów Hooligans",
   "MSU - Młody Start Ultras",
   "Chłopcy z Pułaskiego",
   "Ultras Start Namysłów",
   "Start Namysłów Hooligans",
   "Młody Start Ultras"
  ],
  "kosy": [
   "Odra Opole",
   "Odra Opole"
  ]
 },
 "Unia Krapkowice": {
  "ultras": [
   "WZK - Wariaci z Gagarina",
   "Młoda Unia"
  ],
  "kosy": [
   "Unia Tułowice",
   "Unia Tułowice"
  ]
 },
 "Włókniarz Kietrz": {
  "ultras": [
   "Trójkolorowi",
   "Skiold Banda"
  ],
  "zgody": [
   "WTS Odra Wodzisław Śląski",
   "WTS Odra Wodzisław Śląski"
  ],
  "kosy": [
   "Odra Opole",
   "Odra Opole",
   "Ruch Chorzów",
   "Unia Racibórz",
   "Ruch Chorzów",
   "Unia Racibórz"
  ]
 },
 "Pogoń II Świebodzin": {
  "ultras": [
   "Fanatics Pogoń",
   "Forever Pogoń",
   "Pogoń Fans",
   "Nasze Miasto Nasza Duma"
  ],
  "kosy": [
   "Dozamet Nowa Sól",
   "Rokita Brzeg Dolny",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Carina II Gubin": {
  "ultras": [
   "Ultras Obuwnicy",
   "Carina On Tour"
  ],
  "kosy": [
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra",
   "Lechia Zielona Góra"
  ]
 },
 "Czarni II Żagań": {
  "ultras": [
   "CF'09 - Czarni Fans",
   "Fanatycy"
  ],
  "kosy": [
   "Dozamet Nowa Sól",
   "Górnik Wałbrzych",
   "Miedź Legnica",
   "Polmo Kożuchów",
   "Promień Żary"
  ]
 },
 "Korona II Kożuchów": {
  "ultras": [
   "Ultras Polmo"
  ],
  "kosy": [
   "Czarni Żagań",
   "Meblarz Nowe Miasteczko",
   "Miedź Legnica",
   "Promień Żary",
   "Sprotavia Szprotawa",
   "Stal Jasień",
   "Stilon Gorzów Wielkopolski"
  ]
 },
 "Bizon Wilkowo": {
  "ultras": [
   "Ultras Wierni i Oddani Wilkowscy Chuligani"
  ]
 },
 "Celuloza Kostrzyn nad Odrą": {
  "ultras": [
   "Full Service",
   "KKP Celuloza Kostrzyn 26'"
  ],
  "kosy": [
   "Ilanka Rzepin"
  ]
 },
 "Zagłębie Sosnowiec": {
  "ultras": [
   "BB'97 - Barra Bravas",
   "Nuovi Ultras'19",
   "Młoda Wiara",
   "Ultras Zagłębie"
  ],
  "zgody": [
   "Olimpia Elbląg",
   "Legia Warszawa"
  ],
  "kosy": [
   "MKS Libiąż",
   "Odra Opole",
   "GKS Katowice"
  ],
  "flagi": [
   "Barra Bravas 1997",
   "Barra Barvas",
   "Zagłębie Sosnowiec",
   "Zagłębie 1906 Sosnowiec",
   "Wiara Która Przetrwała Zagłębie",
   "Zagłębie Sosnowiec Wiara Która Przetrwała",
   "Adventure Group",
   "Sekcja Turystyczna Zagłębie",
   "Duma Braterstwo Zagłębie",
   "Zagłębie Ponad Wszystko Fanatycy",
   "Łowcy Flag",
   "Official Hooligans Fighting Club"
  ]
 },
 "Górnik Polkowice": {
  "ultras": [
   "Faithful Young"
  ],
  "kosy": [
   "Chrobry Głogów"
  ],
  "flagi": [
   "Górnik Polkowice",
   "Górnik Fanatics - Naszą wiarą jest Górnik - Tworzymy nowe oblicze",
   "Polkowice",
   "Ultras Polkowice",
   "KSG Fans",
   "KS Polkowice"
  ]
 },
 "ROW 1964 Rybnik": {
  "ultras": [
   "Gladiators",
   "Młody ROW",
   "Verdeneri'02",
   "SGRR - Stowarzyszenie Gladiators ROW Rybnik",
   "Młody ROW Rybnik",
   "Gladiators ROW Rybnik"
  ],
  "zgody": [
   "Wisłoka Dębica"
  ],
  "kosy": [
   "GKS 62 Jastrzębie"
  ],
  "flagi": [
   "Gladiators",
   "Gladiators from ROW rybnik",
   "ROW Rybnik",
   "Maroko-Nowiny",
   "Hasta la muerte DoboROWe Towarzystwo",
   "Grubiorze",
   "Chwałowice",
   "(Dzielnicowa)",
   "ROW King"
  ]
 },
 "Barycz Sułów": {
  "ultras": [
   "Sułowscy Fanatycy - SF'47",
   "Młoda Barycz - MB<nowiki>''</nowiki>26"
  ],
  "zgody": [
   "PKS Wołów"
  ],
  "kosy": [
   "Polonia Świdnica"
  ],
  "flagi": [
   "Barycz Sułów - Nie mówię szeptem - Gdy pytają skąd jestem",
   "Fanatycy znad Baryczy",
   "Barycz Racing Team",
   "SF47",
   "Fanatycy z Kabanosów Stolicy",
   "Sułów Volleyball",
   "Barycz Sułów",
   "SF'47",
   "SF'47 On Tour",
   "Baryczanie",
   "SF 47 - Barycz Racing Team",
   "Duża BARYCZ"
  ]
 },
 "Karkonosze Jelenia Góra": {
  "ultras": [
   "White Hunters Brigade"
  ],
  "kosy": [
   "Stilon Gorzów Wielkopolski",
   "Carina Gubin",
   "Dozamet Nowa Sól",
   "Carina II Gubin",
   "Górnik Wałbrzych"
  ],
  "zgody": [
   "Olimpia Kowary"
  ],
  "flagi": [
   "Karkonosze Jelenia Góra",
   "KS Karkonosze Jelenia Góra",
   "Fanatycy Klub Sportowy Karkonosze Jelenia Gora",
   "Władcy Sudetów",
   "Hools Squad",
   "Cieplice",
   "Chuligani Ze Starego Miasta",
   "Karkonoski Styl Kibolski"
  ]
 },
 "Stal II Brzeg": {
  "ultras": [
   "Młoda Stal Brzeg",
   "Stalowcy 1967 On Tour"
  ],
  "zgody": [
   "Fortuna Głogówek",
   "Włókniarz Pabianice"
  ],
  "kosy": [
   "Olimpia Lewin Brzeski"
  ]
 },
 "Start II Namysłów": {
  "ultras": [
   "Ultras Start Namysłów",
   "Start Namysłów Hooligans",
   "Młody Start Ultras",
   "Chłopcy z Pułaskiego"
  ],
  "kosy": [
   "Odra Opole"
  ]
 },
 "GLKS Kietrz": {
  "ultras": [
   "Trójkolorowi",
   "Skiold Banda"
  ],
  "zgody": [
   "WTS Odra Wodzisław Śląski"
  ],
  "kosy": [
   "Odra Opole",
   "Ruch Chorzów",
   "Unia Racibórz"
  ]
 },
 "Korona Kożuchów": {
  "ultras": [
   "Ultras Polmo"
  ],
  "kosy": [
   "Promień Żary",
   "Sprotavia Szprotawa",
   "Stilon Gorzów Wielkopolski",
   "Czarni Żagań",
   "MKS Nowe Miasteczko"
  ]
 },
 "BKS Stal Bielsko-Biała": {
  "ultras": [
   "No Ultra'98",
   "South Boys'99",
   "Ultras Bialska Stal"
  ],
  "flagi": [
   "No Ultra '98",
   "South Boys",
   "NU’98",
   "BKS Bielsko",
   "Bielszczanie",
   "BKS 1922",
   "Bialski Klub Sportowy",
   "Południowcy",
   "BKS Bielsko On Tour",
   "BKS Bielsko Śródmieście"
  ],
  "kosy": [
   "MKS Libiąż",
   "Odra Opole"
  ]
 },
 "Beskid Skoczów": {
  "ultras": [
   "Diablo Beskid"
  ],
  "flagi": [
   "Forza Beskid",
   "Diablo Beskid - Tam gdzie diabeł mówi dobranoc - Official ultras Beskid Skoczów",
   "Spółka Zło - Piekiełko",
   "1923 Beskid Skoczów"
  ]
 },
 "Bielawianka Bielawa": {
  "ultras": [
   "MB - Młoda Bielawianka"
  ],
  "flagi": [
   "Bielawianie"
  ]
 },
 "CKS Czeladź": {
  "ultras": [
   "Fanatyczna Czeladź"
  ],
  "flagi": [
   "Czeladzianie",
   "CKS Czeladź",
   "Musiała",
   "Brygada Rożka 92",
   "Rożka Squad",
   "Bloki Ekipa",
   "Bloki",
   "Rodowici Zagłębiacy",
   "Osiedle Musiała",
   "United Czeladź"
  ]
 },
 "Chojnowianka Chojnów": {
  "ultras": [
   "UCH'23 - Ultras Chojnowianka"
  ],
  "flagi": [
   "Ultras Chojnów - Elitarna Grupa",
   "UCH'23 - Ultras Chojnów - Nieliczni Fanatycy",
   "Duma Miasta"
  ],
  "zgody": [
   "Polmo Kożuchów"
  ]
 },
 "Concordia Knurów": {
  "ultras": [
   "Bestials Boys",
   "Torcida Knurów",
   "Ultras Concordia Knurów"
  ],
  "flagi": [
   "Sekcja Knurów (h)",
   "Ultras Concordia Knurów (u) Concordia",
   "Concordia"
  ]
 },
 "Szombierki Bytom": {
  "ultras": [
   "ZH - Zielona Hołota"
  ],
  "flagi": [
   "Duma Dzielnicy",
   "Górniczy Klub Sportowy Szombierki",
   "Szombry",
   "Zieloni",
   "GKS"
  ]
 },
 "Grunwald Ruda Śląska": {
  "ultras": [
   "Ultras Green'09"
  ],
  "flagi": [
   "GKS - Grunwald Ruda Śląska",
   "Duma Grunwald",
   "Grunwald 1920",
   "Grunwald 1920 Ruda Śl"
  ]
 },
 "Góral 1956 Żywiec": {
  "ultras": [
   "Zakapiory"
  ],
  "flagi": [
   "Góral Żywiec",
   "Góral Football Club",
   "Góral Żywiec FC",
   "Góral Żywiec 1956",
   "Góral F.C",
   "Nigdy Się Nie Poddamy",
   "Góral Ekipa Na Szlaku",
   "Fanatycy Górala Zabłocie",
   "TGŻ – Tylko Góral Żywiec"
  ]
 },
 "Górnik 09 Mysłowice": {
  "ultras": [
   "Ultras G09"
  ],
  "flagi": [
   "Ultras - KS Górnik 09 Mysłowice",
   "Kocina",
   "Mysłowicka Gieksa"
  ]
 },
 "Górnik Piaski": {
  "ultras": [
   "Wiśnia Boyz'98",
   "Młoda Wiara'09"
  ],
  "flagi": [
   "Górnik Piaski - Młoda Wiara",
   "Górnik Piaski",
   "Against Modern Football",
   "Dzielnica Piaski - 41-253",
   "Sekcja Piaski - Wyznawcy Zagłębia",
   "Sekcja Ultras"
  ]
 },
 "Górnik Wałbrzych": {
  "ultras": [
   "Albicelestes",
   "UGW – Ultras Górnik Wałbrzych"
  ],
  "flagi": [
   "Wielki Górnik",
   "KS Górnik Wałbrzych",
   "Górnik Wałbrzych",
   "Biało-Niebiescy",
   "Biało-niebieska definicja Górnik Wałbrzych",
   "GOODS OF WAR",
   "Zawsze z Górnikiem",
   "Klan Urwisów",
   "Wałbrzych – Miasto Jednego Boga",
   "KSGW",
   "Chuligani z Biedaszybów",
   "Wałbrzyski Kocioł",
   "Legion Sudety",
   "Jedna Siła – Ultras Górnik",
   "Tylko Górnik"
  ],
  "kosy": [
   "Czarni Żagań",
   "Promień Żary",
   "Czarni II Żagań",
   "Karkonosze Jelenia Góra"
  ]
 },
 "Górnik Wojkowice": {
  "ultras": [
   "Fanatyczne Wojkowice 1925"
  ],
  "flagi": [
   "Sobieskiego",
   "Plaka 1925",
   "Górnik Wojkowice 1925",
   "Stara Wiara Wojkowice",
   "Górnik Wojkowice z herbami Zagłębia Dąbrowskiego i Górnika",
   "Wojkowice",
   "Niech ta sztama wiecznie trwa"
  ]
 },
 "MKS Myszków": {
  "ultras": [
   "Baku Boys",
   "Młode Pokolenie",
   "Mijaczów Young Boys"
  ],
  "flagi": [
   "Baku Boys (h)",
   "KS Myszków",
   "Chłopaki z Myszkowa",
   "Blue Army",
   "Niepokonani",
   "Ś.P. Mijaczów"
  ]
 },
 "Kryształ Stronie Śląskie": {
  "ultras": [
   "Ludzie z Kryształu"
  ],
  "flagi": [
   "KS Kryształ Stronie Śląskie",
   "K.S Kryształ",
   "Wychowani na SPORTOWEJ",
   "K.S Kryształ Stronie Śl."
  ]
 },
 "Lechia Dzierżoniów": {
  "ultras": [
   "ML - Młoda Lechia",
   "TGR - Terror Group Reichenbach"
  ],
  "flagi": [
   "Lechia Dzierżoniów 1945 on tour"
  ]
 },
 "Moto Jelcz Oława": {
  "ultras": [
   "Fanatycy z Oławy"
  ],
  "flagi": [
   "Moja Jest Oława"
  ]
 },
 "Naprzód Rydułtowy": {
  "ultras": [
   "Torcida Rydułtowy"
  ]
 },
 "Nysa Zgorzelec": {
  "ultras": [
   "Valhalla"
  ],
  "flagi": [
   "Fanatyzm nas nakręca",
   "blask bijący z głębi serca - Nysa Zgorzelec",
   "Old School Family",
   "Nysa Zgorzelec - Manhattan",
   "MKS Nysa",
   "Nysa 1972",
   "Nysa",
   "Zgorzelec"
  ]
 },
 "WTS Odra Wodzisław Śląski": {
  "ultras": [
   "Młoda Krew",
   "UFZG",
   "UOW'08 – Ultras Odra Wodzisław"
  ],
  "flagi": [
   "Odra Wodzisław",
   "MKS Odra",
   "Odra Wodzisław Bez Względu Na Okoliczności",
   "Ultras Boys 1922",
   "The Family",
   "Odra Wodzisław On Tour Fanatycy Znad Granicy Obecni",
   "Fanatycy Znad Granicy",
   "Wychowani Na Bogumińskiej",
   "Os. 1 Maja",
   "Odra Wodzisław Oddanie i Wierność To Dziś Wartości w czynie",
   "Wspierać Swój Klub To Twe Przeznaczenie",
   "Kokoszyce",
   "Działalność Zorganizowana",
   "Obecni"
  ]
 },
 "Odra Ścinawa": {
  "ultras": [
   "Oderka Fans"
  ],
  "flagi": [
   "Odra"
  ]
 },
 "Olimpia Kowary": {
  "ultras": [
   "Fanatycy Znad Jedlicy"
  ],
  "flagi": [
   "Twierdza Kowary",
   "Olimpia Kowary 1946",
   "Kowary On Tour",
   "Kowary - Śląskiej Wiary"
  ],
  "zgody": [
   "Karkonosze Jelenia Góra"
  ]
 },
 "MKP Wołów": {
  "ultras": [
   "Barachło Wołów"
  ],
  "flagi": [
   "Barachło - Tam gdzie wy gracie - Tam zawsze my będziemy",
   "Barachło PKS",
   "Wołowianie",
   "Barachło - Banda pijanych drani"
  ]
 },
 "CKS Piast Cieszyn": {
  "ultras": [
   "Stelaki"
  ],
  "flagi": [
   "Cieszyńskie Księstwo Sportowe",
   "Piast",
   "Ultras'10"
  ]
 },
 "Piast Nowa Ruda": {
  "ultras": [
   "Miejscowi Chuligani Piasta",
   "Ultras Nowa Ruda"
  ],
  "flagi": [
   "GKS Piast Nowa Ruda"
  ]
 },
 "Piast Żmigród": {
  "ultras": [
   "Ultras Piast’13",
   "UP'13"
  ],
  "flagi": [
   "Ultras Piast"
  ]
 },
 "ZKS Polar Wrocław": {
  "ultras": [
   "Ultras Polar",
   "Sport Ekipa"
  ],
  "flagi": [
   "Polar Wrocław"
  ]
 },
 "Polonia-Stal Świdnica": {
  "ultras": [
   "Legion Sudety",
   "Ultras Polonia",
   "Chlor Gang"
  ],
  "flagi": [
   "Polonia Świdnica",
   "Polonia Świdnica Hooligans",
   "MKS Polonia",
   "Księstwo Świdnickie",
   "CENTRUM",
   "Skazani na zadupia",
   "Polonia z gryfem",
   "Wielki Górnik",
   "Najstarszy Klub w Świdnicy"
  ]
 },
 "Przemsza Siewierz": {
  "ultras": [
   "UMP - Ultras Młoda Przemsza"
  ],
  "flagi": [
   "Przemsza Siewierz",
   "Siewierz",
   "Księstwo Siewierskie",
   "Przemsza 1946 On Tour",
   "1946 to siewierskie LKS"
  ]
 },
 "Rokita 1946 Brzeg Dolny": {
  "ultras": [
   "Blue Devils"
  ],
  "flagi": [
   "Rokita 1946 Brzeg Dolny",
   "Rokita",
   "Diabelski Młyn",
   "Devils MKS Rokita",
   "MKS Rokita Brzeg Dolny",
   "Devils",
   "MKS Devil's Fans",
   "Brzeg Dolny"
  ]
 },
 "Ruch Radzionków": {
  "ultras": [
   "South Inferno '04",
   "Brygada RR"
  ],
  "flagi": [
   "South Inferno 04",
   "Ruch Radzionków",
   "Cidry",
   "Cidry Fans",
   "1919 CiderLand",
   "CiderLand",
   "Młoda Wiara",
   "góRRka",
   "Tradycjonaliści",
   "Tylko Ruch Radzionków",
   "Sadowa i Konosały",
   "Os. Zawadzkie",
   "1919",
   "Vitor",
   "Sójcze",
   "RR",
   "Forza Cidry",
   "Warriors"
  ],
  "kosy": [
   "Odra Opole"
  ]
 },
 "Slavia Ruda Śląska": {
  "ultras": [
   "Młoda Slavia"
  ],
  "flagi": [
   "Slavia (H)",
   "Co złego to My - Ruda Śl. Norwida",
   "KS Slavia Ruda Śląska",
   "K.S. Slavia"
  ]
 },
 "Stal Chocianów": {
  "ultras": [
   "Klub Kibica \"Stalowcy\""
  ],
  "flagi": [
   "STAL",
   "Stal Chocianów",
   "Stal",
   "Ratuszowa 18",
   "1950",
   "STAL 1950",
   "Wesoła",
   "Stalowcy",
   "Ultras Stal",
   "Klub sportowy stal chocianów",
   "Duma Tego Miasta"
  ],
  "zgody": [
   "Polmo Kożuchów"
  ],
  "kosy": [
   "Stal Brzeg"
  ]
 },
 "Trojan Lądek Zdrój": {
  "ultras": [
   "Fanatycy z Gór",
   "Młody Trojan"
  ],
  "flagi": [
   "Lądek-Zdrój",
   "Lądek Zdrój - Fanatycy z Gór"
  ]
 },
 "Unia Racibórz": {
  "ultras": [
   "PSC - Patrol Stadionowych Chuliganów'97"
  ],
  "flagi": [
   "Unia Racibórz",
   "Racibórz - Niebieski Bastion"
  ],
  "kosy": [
   "Włókniarz Kietrz",
   "GLKS Kietrz"
  ]
 },
 "Urania Ruda Śląska": {
  "ultras": [
   "Urania Kochłowice Hooligans"
  ],
  "flagi": [
   "Urania Ruda Śląska",
   "Duma Kochłowic",
   "Bykowina",
   "Urania 1921",
   "Ruda 1",
   "Tworzymy Jedność"
  ]
 },
 "MRKS Czechowice-Dziedzice": {
  "ultras": [
   "MWU - Młoda Walcownia Ultras"
  ],
  "flagi": [
   "Młoda Walcownia",
   "19RKS21 - Wasza nienawiść czyni nas mocnymi"
  ]
 },
 "Warta Zawiercie": {
  "ultras": [
   "Green Gang"
  ],
  "flagi": [
   "PamiętaMY",
   "Warta Zawiercie"
  ]
 },
 "Zagłębie Wałbrzych": {
  "ultras": [
   "Thorez'06"
  ],
  "flagi": [
   "Zagłębie Wałbrzych - Semper Fidelis",
   "Biały Kamień",
   "Zagłębie W-ch"
  ]
 },
 "Zamek Kamieniec Ząbkowicki": {
  "ultras": [
   "MZ - Młoda Zamkovia",
   "UZ - Ultras Zamkovia"
  ],
  "flagi": [
   "Młoda Zamkovia",
   "chuliganka)",
   "Zamkovia - Pod dachem wychowani kamienieccy fani"
  ]
 },
 "BKS Bolesławiec": {
  "flagi": [
   "BKS Bolesławiec FC Zagłębie Lubin"
  ],
  "zgody": [
   "Polmo Kożuchów"
  ]
 },
 "Gwarek Tarnowskie Góry": {
  "flagi": [
   "TS Gwarek",
   "barwy klubowe)"
  ]
 },
 "Górnik Pszów": {
  "flagi": [
   "Pszów Górny Śląsk",
   "Forever Pszów",
   "Pszów",
   "Blues Pszów",
   "KS Pszów",
   "KS Górnik Pszów",
   "Forever Górnik Pszów",
   "Fan Club Niebiescy Pszów"
  ]
 },
 "Polonia Bystrzyca Kłodzka": {
  "flagi": [
   "KS Polonia",
   "Polonia Bystrzyca"
  ]
 },
 "Zagłębie Dąbrowa Górnicza": {
  "flagi": [
   "Zagłębiak",
   "Dąbrowskie Smyki"
  ]
 },
 "ŁTS Łabędy": {
  "flagi": [
   "Łabędzcy Fanatycy",
   "ŁTS Łabędy",
   "ŁTS Fanatics",
   "Kto kocha ten wierzy",
   "Łabędy"
  ]
 },
 "GKS 62 Jastrzębie": {
  "ultras": [
   "Młoda Banda",
   "Ultras Squad"
  ],
  "flagi": [
   "GKS Jastrzębie GKS",
   "Górniczy Klub Sportowy Jastrzębie",
   "GKS 62 Jastrzębie",
   "GKS 1962",
   "Jastrzębie GKS",
   "Wojownicy z Południa"
  ]
 },
 "Jaworzanka 1946 Jawor": {
  "ultras": [
   "Dostojnicy"
  ],
  "flagi": [
   "MRKS Kuźnia Jawor",
   "MRKS"
  ]
 },
 "Victoria Świebodzice": {
  "ultras": [
   "N.W.O.K. 1989 (Na Wschód od Kolejowej)"
  ]
 },
 "Barycz Milicz": {
  "ultras": [
   "Banda Milicz"
  ]
 },
 "Dolpasz Skokowa": {
  "ultras": [
   "Sekcja Skokowa"
  ],
  "flagi": [
   "Ultras",
   "Fanatycy"
  ]
 },
 "Polonia Trzebnica": {
  "flagi": [
   "Ultras Polonia"
  ]
 }
};
