import { GRUPY_KIBICOW_GEN, uzupelnij } from "./wojewodztwaGenDane";
import { stosujGrupy } from "./kibiceSiec";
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
   "FANKLUB Bnin",
   "FANKLUB Czarnków",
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
   "Wisła Kraków",
   "BKS Stal Bielsko-Biała",
   "GKS 62 Jastrzębie",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Korona Kielce",
   "Kotwica Kołobrzeg",
   "Miedź Legnica",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Pelikan Łowicz",
   "Piast Gliwice",
   "Podlasie Biała Podlaska",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Resovia",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Unia Oświęcim",
   "Unia Tarnów"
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
   "FANKLUB Świerklany",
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
   "Chemik Kędzierzyn-Koźle",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Beskid Andrychów",
   "CKS Czeladź",
   "GKS 62 Jastrzębie",
   "Górnik Wałbrzych",
   "Hetman Zamość",
   "Hutnik Kraków",
   "KKS 1925 Kalisz",
   "MKS Myszków",
   "Miedź Legnica",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Ruch Radzionków",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Szombierki Bytom",
   "Unia Oświęcim",
   "Unia Tarnów",
   "WTS Odra Wodzisław Śląski",
   "Wisła Płock",
   "Zagłębie Lubin",
   "Śląsk Wrocław"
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
   "FANKLUB Ełk",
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
   "Sparta 1951 Szepietowo",
   "BKS Stal Bielsko-Biała",
   "Granica Kętrzyn",
   "Hetman Białystok",
   "Korona Kielce",
   "Olimpia Elbląg",
   "Pelikan Łowicz",
   "Podlasie Biała Podlaska",
   "Pogoń Szczecin",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Resovia",
   "Stal Stalowa Wola",
   "Widzew Łódź",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław",
   "Świt Nowy Dwór Mazowiecki"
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
   "FANKLUB Raszyn",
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
   "Odra Opole",
   "Arka Gdynia",
   "Concordia Knurów",
   "Cracovia",
   "GKS Katowice",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Kotwica Kołobrzeg",
   "Lech Poznań",
   "Legia Warszawa",
   "MKS Myszków",
   "Olimpia Elbląg",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Resovia",
   "Sandecja Nowy Sącz",
   "Unia Tarnów",
   "Zagłębie Lubin",
   "ŁKS Łódź"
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
   "JKS 1909 Jarosław",
   "ROW 1964 Rybnik"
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
   "Lechia Gdańsk",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Beskid Andrychów",
   "CKS Czeladź",
   "Cracovia",
   "Elana Toruń",
   "Gwardia Koszalin",
   "Górnik Piaski",
   "Górnik Wałbrzych",
   "Hetman Zamość",
   "Hutnik Kraków",
   "KKS 1925 Kalisz",
   "MKS Myszków",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Pogoń Szczecin",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Unia Oświęcim",
   "Unia Skierniewice",
   "WTS Odra Wodzisław Śląski",
   "Wisła Kraków",
   "Zagłębie Lubin",
   "ŁKS Łódź",
   "Śląsk Wrocław"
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
   "Odra Opole",
   "Avia Świdnik",
   "BKS Stal Bielsko-Biała",
   "Chełmianka Chełm",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Gwardia Koszalin",
   "Górnik Wałbrzych",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Hutnik Kraków",
   "JKS 1909 Jarosław",
   "KKS 1925 Kalisz",
   "KSZO Ostrowiec Świętokrzyski",
   "Karkonosze Jelenia Góra",
   "MKS Mazur Ełk",
   "MKS Myszków",
   "Miedź Legnica",
   "Motor Lublin",
   "Pogoń Szczecin",
   "Raków Częstochowa",
   "Resovia",
   "Siarka Tarnobrzeg",
   "Stal Mielec",
   "Stal Stalowa Wola",
   "Tarnovia Tarnów",
   "Unia Oświęcim",
   "Unia Skierniewice",
   "Unia Tarnów",
   "Warta Sieradz",
   "ŁKS Łomża",
   "Broń Radom"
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
   "Promień Żary",
   "BKS Stal Bielsko-Biała",
   "Bielawianka Bielawa",
   "GKS Katowice",
   "Górnik Zabrze",
   "Karkonosze Jelenia Góra",
   "Lechia Dzierżoniów",
   "MKP Wołów",
   "Moto Jelcz Oława",
   "Motor Lublin",
   "Piast Nowa Ruda",
   "Raków Częstochowa",
   "Wisła Płock",
   "Zagłębie Sosnowiec"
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
   "Znicz Pruszków",
   "Elana Toruń",
   "Górnik Zabrze",
   "Korona Kielce",
   "Pogoń Siedlce",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Resovia",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Widzew Łódź",
   "Zagłębie Lubin",
   "Zagłębie Sosnowiec",
   "ŁKS Łódź",
   "Świt Nowy Dwór Mazowiecki",
   "MKS Ciechanów",
   "Narew Ostrołęka"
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
   "FANKLUB Łobez",
   "FANKLUB Drawsko Pomorskie",
   "FANKLUB Gryfice",
   "FANKLUB Wałcz",
   "FANKLUB Myślibórz",
   "FANKLUB Międzyzdroje",
   "FANKLUB Świnoujście",
   "FANKLUB Goleniów",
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
   "Odra Opole",
   "BKS Stal Bielsko-Biała",
   "Błękitni Stargard",
   "Chełmianka Chełm",
   "Flota Świnoujście",
   "GKS Katowice",
   "GKS Tychy",
   "Górnik Zabrze",
   "Górnik Łęczna",
   "Iskra Białogard",
   "Jagiellonia Białystok",
   "Korona Kielce",
   "Legia Warszawa",
   "Miedź Legnica",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Piast Gliwice",
   "Polonia Bytom",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stomil Olsztyn",
   "Wielim Szczecinek",
   "Wisła Płock",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Śląsk Wrocław"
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
   "FANKLUB Jastrzębia",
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
   "Pelikan Łowicz",
   "Arka Gdynia",
   "Avia Świdnik",
   "Chełmianka Chełm",
   "Cracovia",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Gwardia Koszalin",
   "Górnik Zabrze",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Jagiellonia Białystok",
   "Lech Poznań",
   "Lechia Gdańsk",
   "Miedź Legnica",
   "Pogoń Szczecin",
   "Raków Częstochowa",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Widzew Łódź",
   "Wisła Kraków",
   "Wisła Płock",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Śląsk Wrocław",
   "Powiślanka Lipsko"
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
   "FANKLUB Łopuszno",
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
   "Star Starachowice",
   "AKS 1947 Busko Zdrój",
   "Arka Gdynia",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Górnik Łęczna",
   "Jagiellonia Białystok",
   "Lech Poznań",
   "Pogoń Szczecin",
   "Polonia Warszawa",
   "Raków Częstochowa",
   "Ruch Chorzów",
   "Stomil Olsztyn",
   "Wisła Płock",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław"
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
   "FANKLUB Rejowiec",
   "FANKLUB Zaklików",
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
   "Wisła Puławy",
   "Łada Biłgoraj",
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
   "Odra Opole",
   "Chrobry Głogów",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "GKS Tychy",
   "Glinik Gorlice",
   "Górnik Wałbrzych",
   "Górnik Zabrze",
   "JKS 1909 Jarosław",
   "KSZO Ostrowiec Świętokrzyski",
   "Kotwica Kołobrzeg",
   "Lech Poznań",
   "Legia Warszawa",
   "MKS Myszków",
   "Mazovia Mińsk Mazowiecki",
   "Pelikan Łowicz",
   "Piast Gliwice",
   "Pogoń Grodzisk Mazowiecki",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia Warszawa",
   "Sandecja Nowy Sącz",
   "Unia Oświęcim",
   "Unia Tarnów",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "Znicz Pruszków",
   "ŁKS Łomża",
   "ŁKS Łódź"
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
   "FANKLUB Maków Podhalański",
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
   "BKS Bochnia",
   "Beskid Andrychów",
   "Elana Toruń",
   "GKS Katowice",
   "Hetman Zamość",
   "KKS 1925 Kalisz",
   "Kotwica Kołobrzeg",
   "MKS Fablok Chrzanów",
   "Miedź Legnica",
   "Pelikan Łowicz",
   "Piast Gliwice",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Resovia",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Unia Oświęcim",
   "Wisłoka Dębica"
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
   "FANKLUB Żyrardów",
   "FANKLUB Łask",
   "FANKLUB Warszawa",
   "FANKLUB Kalisz",
   "FANKLUB Chełm",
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
   "Odra Opole",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Góral 1956 Żywiec",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Hutnik Kraków",
   "JKS 1909 Jarosław",
   "Jagiellonia Białystok",
   "KSZO Ostrowiec Świętokrzyski",
   "Mazovia Mińsk Mazowiecki",
   "Naprzód Jędrzejów",
   "Olimpia Grudziądz",
   "Pogoń Lębork",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Rodło Kwidzyn",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Stal Mielec",
   "Tarnovia Tarnów",
   "Wisła Płock",
   "Wisłoka Dębica",
   "Zagłębie Sosnowiec",
   "GKS Bełchatów",
   "Victoria Sulejówek"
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
   "Odra Opole",
   "Arka Gdynia",
   "Concordia Knurów",
   "Cracovia",
   "GKS Tychy",
   "Lech Poznań",
   "Motor Lublin",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "ROW 1964 Rybnik",
   "Sandecja Nowy Sącz",
   "WTS Odra Wodzisław Śląski",
   "Wisłoka Dębica",
   "ŁKS Łódź",
   "ŁTS Łabędy"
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
   "Młoda Ferajna"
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
   "FANKLUB Żegocina",
   "FANKLUB Warszawa",
   "FANKLUB Toronto",
   "FANKLUB Londyn",
   "FANKLUB Jaroszowiec",
   "FANKLUB Gdynia",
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
   "FANKLUB Kresy Wschodnie",
   "FANKLUB Brzeźnica",
   "FANKLUB Bysina",
   "FANKLUB Chicago",
   "FANKLUB Cholerzyn",
   "FANKLUB Dobczyce",
   "FANKLUB Gdów",
   "FANKLUB Juszczyn",
   "FANKLUB Kęty",
   "FANKLUB Kłaj",
   "FANKLUB Liszki",
   "FANKLUB Myślenice",
   "FANKLUB Ochojno",
   "FANKLUB Oświęcim",
   "FANKLUB Pińczów",
   "FANKLUB Przemyśl",
   "FANKLUB Skalbmierz",
   "FANKLUB Skała",
   "FANKLUB Sułkowice",
   "FANKLUB Słomniki",
   "FANKLUB Trzciana",
   "FANKLUB Tymbark",
   "FANKLUB Wyspy Brytyjskie",
   "FANKLUB Węgrzce",
   "FANKLUB Węgrzce Wielkie",
   "FANKLUB Zabierzów",
   "FANKLUB Zator"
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
   "Odra Opole",
   "Chełmianka Chełm",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "GKS Katowice",
   "Góral 1956 Żywiec",
   "Górnik Łęczna",
   "Hetman Zamość",
   "JKS 1909 Jarosław",
   "KSZO Ostrowiec Świętokrzyski",
   "Naprzód Jędrzejów",
   "Olimpia Elbląg",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Miechów",
   "Polonia Bytom",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Resovia",
   "Siarka Tarnobrzeg",
   "Stal Mielec",
   "Stal Rzeszów",
   "Wisłoka Dębica"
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
   "FANKLUB Chojnice",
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
   "Noteć Inowrocław",
   "Avia Świdnik",
   "BKS Bolesławiec",
   "Chełmianka Chełm",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "GKS Tychy",
   "Górnik Wałbrzych",
   "Górnik Zabrze",
   "Jagiellonia Białystok",
   "KKS 1925 Kalisz",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Lechia Dzierżoniów",
   "Pelikan Łowicz",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia Warszawa",
   "Polonia-Stal Świdnica",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Unia Tarnów",
   "Zawisza Bydgoszcz"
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
   "Górnik Polkowice",
   "Arka Gdynia",
   "Gwardia Koszalin",
   "Karkonosze Jelenia Góra",
   "Motor Lublin",
   "Polonia Bytom",
   "Polonia-Stal Świdnica",
   "WTS Odra Wodzisław Śląski",
   "ŁKS Łódź"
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
   "Zagłębie Lubin",
   "BKS Stal Bielsko-Biała",
   "Chrobry Głogów",
   "GKS Katowice",
   "KKS 1925 Kalisz",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "MKS Myszków",
   "Motor Lublin",
   "Odra Opole",
   "Olimpia Elbląg",
   "Pelikan Łowicz",
   "Piast Gliwice",
   "Pogoń Szczecin",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Resovia",
   "Stal Stalowa Wola",
   "Star Starachowice",
   "Stomil Olsztyn",
   "Unia Tarnów",
   "Warta Sieradz",
   "Wisła Płock",
   "Zagłębie Sosnowiec",
   "RKS Radomsko"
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
   "Odra Opole",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "GKS Katowice",
   "Hetman Zamość",
   "Jagiellonia Białystok",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Lech Poznań",
   "Lechia Gdańsk",
   "Legia Chełmża",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Podlasie Biała Podlaska",
   "Raków Częstochowa",
   "Sparta Brodnica",
   "Unia Tarnów",
   "Zagłębie Sosnowiec",
   "ŁKS Łódź",
   "Śląsk Wrocław",
   "Victoria Sulejówek",
   "GKP Targówek",
   "MKS Ciechanów",
   "Mazur Radzymin",
   "Nadnarwianka Pułtusk",
   "Narew Ostrołęka"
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
   "FANKLUB Suszec",
   "FANKLUB Łaziska Górne",
   "FANKLUB Rybnik",
   "FANKLUB Racibórz",
   "FANKLUB Pszów",
   "FANKLUB Nowe Chechło",
   "FANKLUB Nakło Śląskie",
   "FANKLUB Miasteczko Śląskie",
   "FANKLUB Lędziny",
   "FANKLUB Koszęcin",
   "FANKLUB Czerwionka-Leszczyny",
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
   "GLKS Kietrz",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Beskid Andrychów",
   "CKS Czeladź",
   "Chełmianka Chełm",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "GKS 62 Jastrzębie",
   "Gwardia Koszalin",
   "Góral 1956 Żywiec",
   "Górnik 09 Mysłowice",
   "Górnik Piaski",
   "Górnik Wałbrzych",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Hutnik Kraków",
   "JKS 1909 Jarosław",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Naprzód Jędrzejów",
   "Naprzód Rydułtowy",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Grodzisk Mazowiecki",
   "Pogoń Lębork",
   "Pogoń Siedlce",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Slavia Ruda Śląska",
   "Tarnovia Tarnów",
   "WTS Odra Wodzisław Śląski",
   "Wisła Płock",
   "Wisłoka Dębica"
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
   "Korona II Kożuchów",
   "Arka Gdynia",
   "Chojnowianka Chojnów",
   "Cracovia",
   "GKS 62 Jastrzębie",
   "GKS Tychy",
   "Górnik Polkowice",
   "Górnik Zabrze",
   "KKS 1925 Kalisz",
   "Lech Poznań",
   "Lechia Dzierżoniów",
   "Legia Warszawa",
   "Pelikan Łowicz",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia-Stal Świdnica",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Zawisza Bydgoszcz"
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
   "Zagłębie Lubin",
   "Góral 1956 Żywiec"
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
   "Chemik Kędzierzyn-Koźle",
   "Chojniczanka Chojnice",
   "Chrobry Głogów",
   "Concordia Knurów",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "JKS 1909 Jarosław",
   "Karkonosze Jelenia Góra",
   "Kotwica Kołobrzeg",
   "Miedź Legnica",
   "Motor Lublin",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Siedlce",
   "Pogoń Szczecin",
   "ROW 1964 Rybnik",
   "Raków Częstochowa",
   "Ruch Radzionków",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Szombierki Bytom",
   "Wisła Kraków",
   "Wisłoka Dębica",
   "Śląsk Wrocław"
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
   "Polonia Warszawa",
   "Motor Lublin",
   "Ruch Chorzów",
   "Unia Skierniewice"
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
   "FANKLUB Głubczyce",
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
   "GLKS Kietrz",
   "Concordia Knurów",
   "ŁKS Łódź"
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
   "Resovia",
   "Chełmianka Chełm",
   "Cracovia",
   "GKS Katowice",
   "GKS Tychy",
   "Górnik Zabrze",
   "Górnik Łęczna",
   "Hetman Zamość",
   "KSZO Ostrowiec Świętokrzyski",
   "Lech Poznań",
   "Miedź Legnica",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów",
   "Unia Tarnów",
   "Wisła Kraków",
   "Wisła Płock",
   "Zagłębie Sosnowiec",
   "Zawisza Bydgoszcz",
   "Śląsk Wrocław"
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
   "JKS 1909 Jarosław",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Górnik Zabrze",
   "Legia Warszawa",
   "Miedź Legnica",
   "Pogoń Szczecin",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Resovia",
   "Stomil Olsztyn",
   "Unia Tarnów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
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
   "Chełmianka Chełm",
   "Arka Gdynia",
   "Avia Świdnik",
   "Polonia Bytom",
   "Ruch Chorzów",
   "Wisła Płock"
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
   "FANKLUB Oslo",
   "FANKLUB Nowe",
   "FANKLUB Gdynia",
   "FANKLUB Dobrowo",
   "FANKLUB Anglia",
   "FANKLUB Bytów",
   "FANKLUB Chojnice",
   "FANKLUB Czersk",
   "FANKLUB Dzierzgoń",
   "FANKLUB Kartuzy",
   "FANKLUB Kościerzyna",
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
   "FANKLUB Zblewo",
   "FANKLUB Hamburg",
   "FANKLUB Łęgowo",
   "FANKLUB Leźno",
   "FANKLUB Lisewo",
   "FANKLUB Dziemiany",
   "FANKLUB Straszyn",
   "FANKLUB Żukowo",
   "FANKLUB Frombork",
   "FANKLUB Słupsk",
   "FANKLUB Kwidzyn",
   "FANKLUB Tuchom",
   "FANKLUB Jantar",
   "FANKLUB Różyny",
   "FANKLUB Biała Piska",
   "FANKLUB Iława"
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
   "Odra Opole",
   "Wikęd Luzino",
   "GKS Tychy",
   "Górnik Wałbrzych",
   "KKS 1925 Kalisz",
   "KSZO Ostrowiec Świętokrzyski",
   "Orkan Rumia",
   "Pelikan Łowicz",
   "Piast Człuchów",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Lębork",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Rodło Kwidzyn",
   "Sandecja Nowy Sącz",
   "Stal Stalowa Wola",
   "Stolem Gniewino",
   "Zagłębie Sosnowiec",
   "ŁKS Łódź"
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
   "FANKLUB Grosseto",
   "FANKLUB Chełmno",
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
   "DKS Dobre Miasto",
   "Żuławy Nowy Dwór Gdański",
   "BKS Stal Bielsko-Biała",
   "Brda Przechlewo",
   "Bytovia Bytów",
   "Chrobry Głogów",
   "Elana Toruń",
   "Flota Świnoujście",
   "GKS Katowice",
   "Grom Nowy Staw",
   "Górnik Zabrze",
   "Górnik Łęczna",
   "Hetman Zamość",
   "KKS 1925 Kalisz",
   "KP Starogard Gdański",
   "Korona Kielce",
   "Kotwica Kołobrzeg",
   "Miedź Legnica",
   "Moto Jelcz Oława",
   "Pelikan Łowicz",
   "Piast Gliwice",
   "Pogoń Siedlce",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Rodło Kwidzyn",
   "Ruch Chorzów",
   "Stal Stalowa Wola",
   "Unia Tarnów",
   "Widzew Łódź"
  ]
 },
 "Bruk-Bet Termalica Nieciecza": {
  "ultras": [
   "NF'09 - Nieliczni Fanatyczni"
  ],
  "fanklub": [
   "FANKLUB Zgierz",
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
   "Victoria Sulejówek",
   "GKS Katowice",
   "Legia Warszawa",
   "Pogoń Grodzisk Mazowiecki",
   "Stomil Olsztyn"
  ]
 },
 "Warta Poznań": {
  "ultras": [
   "Ultras Warta"
  ],
  "kosy": [
   "KKS 1925 Kalisz"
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
   "Odra Opole",
   "Beskid Andrychów",
   "GKS 62 Jastrzębie",
   "Góral 1956 Żywiec",
   "Lechia Gdańsk",
   "MRKS Czechowice-Dziedzice",
   "Miedź Legnica",
   "Olimpia Elbląg",
   "Olimpia Grudziądz",
   "Piast Gliwice",
   "Polonia Bytom",
   "Rekord Bielsko-Biała",
   "Resovia",
   "Ruch Chorzów",
   "Unia Oświęcim",
   "Wisła Kraków"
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
  ],
  "zgody": [
   "Ruch Radzionków"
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
   "Sokół Ostróda",
   "Chełmianka Chełm",
   "Gryf Słupsk",
   "Podbeskidzie Bielsko-Biała",
   "Widzew Łódź"
  ]
 },
 "Sandecja Nowy Sącz": {
  "fanklub": [
   "FANKLUB Stary Sącz"
  ],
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
   "Podhale Nowy Targ",
   "BKS Stal Bielsko-Biała",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Górnik Zabrze",
   "Hutnik Kraków",
   "Kolejarz Stróże",
   "Lechia Gdańsk",
   "Miedź Legnica",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Piast Gliwice",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Raków Częstochowa",
   "Resovia",
   "Ruch Chorzów",
   "Siarka Tarnobrzeg",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Unia Oświęcim",
   "Widzew Łódź",
   "Wisła Płock",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław"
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
  ],
  "zgody": [
   "Stoczniowiec Gdańsk"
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
   "Wierzyca Pelplin (układ)",
   "Moto Jelcz Oława"
  ],
  "fanklub": [
   "FANKLUB Przechlewo",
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
   "Odra Opole",
   "Brda Rytel",
   "Myśliwiec Tuchomie",
   "Bałtyk Gdynia",
   "Czarni Czarne",
   "Elana Toruń",
   "Gryf Wejherowo",
   "Gwardia Koszalin",
   "KKS 1925 Kalisz",
   "Kaszubia Kościerzyna",
   "Legia Warszawa",
   "Olimpia Elbląg",
   "Orkan Rumia",
   "Piast Człuchów",
   "Polonia Bytom",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Wielim Szczecinek",
   "Wisła Kraków",
   "Zawisza Bydgoszcz"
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
   "Odra Opole",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Cracovia",
   "GKS Katowice",
   "GKS Tychy",
   "Gwardia Koszalin",
   "Górnik Zabrze",
   "Jagiellonia Białystok",
   "Lech Poznań",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Miedź Legnica",
   "Polonia Bytom",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Stomil Olsztyn",
   "Tarnovia Tarnów",
   "Unia Tarnów",
   "Wisła Płock",
   "Zagłębie Sosnowiec",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Śląsk Wrocław"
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
   "BKS Bochnia",
   "Avia Świdnik",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Górnik Zabrze",
   "Kotwica Kołobrzeg",
   "Legia Warszawa",
   "Olimpia Elbląg",
   "ROW 1964 Rybnik",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Widzew Łódź",
   "Wisłoka Dębica"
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
   "Radomiak Radom",
   "Avia Świdnik",
   "Cracovia",
   "GKS 62 Jastrzębie",
   "GKS Tychy",
   "Hetman Zamość",
   "Jagiellonia Białystok",
   "KKS 1925 Kalisz",
   "Lech Poznań",
   "Legia Warszawa",
   "Olimpia Elbląg",
   "Podbeskidzie Bielsko-Biała",
   "Raków Częstochowa",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Tarnovia Tarnów",
   "Wisła Kraków",
   "Wisła Płock",
   "ŁKS Łódź"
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
   "Wisła Puławy",
   "Łada Biłgoraj",
   "Avia Świdnik",
   "Stal Stalowa Wola",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce",
   "Arka Gdynia",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Korona Kielce",
   "Lech Poznań",
   "Legia Warszawa",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Ruch Chorzów",
   "Stal Rzeszów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Świt Nowy Dwór Mazowiecki"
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
   "Podbeskidzie Bielsko-Biała",
   "Motor Lublin"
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
   "FANKLUB Kobiór",
   "FANKLUB Chybie",
   "FANKLUB Pszczyna",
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
   "Radomiak Radom",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "KKS 1925 Kalisz",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "MKS Kluczbork",
   "Miedź Legnica",
   "Motor Lublin",
   "Olimpia Elbląg",
   "Piast Gliwice",
   "Pogoń Szczecin",
   "ROW 1964 Rybnik",
   "Resovia",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stoczniowiec Gdańsk",
   "Stomil Olsztyn",
   "Unia Oświęcim",
   "Unia Tarnów",
   "Śląsk Wrocław"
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
   "Wisła Nowe",
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice",
   "KKS 1925 Kalisz",
   "Kotwica Kołobrzeg",
   "MKS Myszków",
   "Miedź Legnica",
   "Motor Lublin",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Sparta Brodnica",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław"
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
   "Hetman Zamość",
   "Hutnik Kraków",
   "JKS 1909 Jarosław",
   "Legia Warszawa",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce",
   "Radomiak Radom",
   "Resovia",
   "Siarka Tarnobrzeg",
   "Wisłoka Dębica",
   "Śląsk Wrocław"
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
   "KKS 1925 Kalisz",
   "MKS Myszków"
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
   "Odra Opole",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Bałtyk Gdynia",
   "Chełmianka Chełm",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "Cracovia",
   "Flota Świnoujście",
   "GKS Katowice",
   "GKS Tychy",
   "Gryf Słupsk",
   "Gwardia Koszalin",
   "Góral 1956 Żywiec",
   "Górnik Wałbrzych",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Hutnik Kraków",
   "JKS 1909 Jarosław",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Legia Warszawa",
   "Olimpia Elbląg",
   "Pogoń Lębork",
   "Polonia Bytom",
   "Polonia Środa Wielkopolska",
   "ROW 1964 Rybnik",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Tarnovia Tarnów",
   "Wielim Szczecinek",
   "Wisła Płock",
   "Wisłoka Dębica",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław"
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
   "Stolem Gniewino",
   "AP Cassubian Bolszewo",
   "Sokół Bożepole Wielkie",
   "Wikęd Luzino",
   "Chojniczanka Chojnice",
   "Elana Toruń",
   "Gryf Słupsk",
   "Gryf Wejherowo",
   "Gwardia Koszalin",
   "Jantar Ustka",
   "KP Starogard Gdański",
   "Kotwica Kołobrzeg",
   "Orkan Rumia",
   "Piast Człuchów",
   "Pogoń Lębork",
   "Zawisza Bydgoszcz"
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
   "Zawisza Bydgoszcz",
   "Bałtyk Gdynia",
   "Błękitni Stargard",
   "Czarni Czarne",
   "Elana Toruń",
   "Kaszubia Kościerzyna",
   "Olimpia Grudziądz",
   "Orkan Rumia",
   "Piast Człuchów",
   "Wielim Szczecinek"
  ]
 },
 "Kotwica Kołobrzeg": {
  "fanklub": [
   "FANKLUB Świdwin"
  ],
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
   "Stilon Gorzów Wielkopolski",
   "Arka Gdynia",
   "Bałtyk Gdynia",
   "Cracovia",
   "GKS Tychy",
   "Górnik Wałbrzych",
   "Hutnik Kraków",
   "Iskra Białogard",
   "Kaszubia Kościerzyna",
   "Lech Poznań",
   "Motor Lublin",
   "Pogoń Lębork",
   "Polonia Bytom",
   "Raków Częstochowa",
   "Wielim Szczecinek",
   "Zagłębie Sosnowiec",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź"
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
   "Wisłoka Dębica",
   "Arka Gdynia",
   "BKS Stal Bielsko-Biała",
   "Chełmianka Chełm",
   "GKS Tychy",
   "Górnik Zabrze",
   "Lech Poznań",
   "Legia Warszawa",
   "Motor Lublin",
   "Okocimski KS Brzesko",
   "Polonia Warszawa",
   "ROW 1964 Rybnik",
   "Raków Częstochowa",
   "Stal Mielec",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Zagłębie Sosnowiec",
   "ŁKS Łódź",
   "Śląsk Wrocław"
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
   "Gryf Wejherowo",
   "Kaszubia Kościerzyna",
   "Piast Człuchów"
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
   "Stilon Gorzów Wielkopolski",
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice",
   "Chrobry Głogów",
   "Dąb Dębno",
   "Elana Toruń",
   "GKS Katowice",
   "Gryf Kamień Pomorski",
   "Jantar Ustka",
   "KKS 1925 Kalisz",
   "Legia Warszawa",
   "Radomiak Radom",
   "Rega Trzebiatów",
   "Ruch Chorzów",
   "Sparta Gryfice",
   "Stal Stalowa Wola",
   "Widzew Łódź",
   "Wielim Szczecinek",
   "ŁKS Łomża",
   "Świt Szczecin"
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
   "Gwardia Koszalin",
   "Bałtyk Gdynia",
   "Czarni Pruszcz Gdański",
   "Elana Toruń",
   "Grom Nowy Staw",
   "Jantar Ustka",
   "KP Starogard Gdański",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Polonia Bydgoszcz",
   "Ruch Chorzów",
   "Stomil Olsztyn",
   "Widzew Łódź"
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
   "Chełminianka Chełmno",
   "Olimpia Elbląg",
   "Pogoń Lębork"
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
   "Wybrzeże Rewalskie Rewal",
   "Arka Gdynia",
   "Dąb Dębno",
   "Elana Toruń",
   "KKS 1925 Kalisz",
   "Pogoń Barlinek",
   "Pogoń Szczecin",
   "Rega Trzebiatów",
   "Stolem Gniewino",
   "Widzew Łódź",
   "Świt Szczecin"
  ]
 },
 "Pomezania Malbork": {
  "ultras": [
   "Malborscy Lechiści"
  ],
  "zgody": [
   "Gryf Słupsk",
   "Żuławy Nowy Dwór Gdański"
  ],
  "kosy": [
   "Arka Gdynia",
   "Rodło Kwidzyn",
   "Olimpia Elbląg",
   "Czarni Czarne",
   "Gryf Wejherowo",
   "Kaszubia Kościerzyna"
  ]
 },
 "Tarnovia Tarnów": {
  "fanklub": [
   "FANKLUB Chicago"
  ],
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
   "Wisła Szczucin",
   "Elana Toruń",
   "KKS 1925 Kalisz",
   "Kolejarz Stróże",
   "Legia Warszawa",
   "Resovia",
   "Ruch Chorzów",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Widzew Łódź"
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
   "Notecianka Pakość",
   "Cuiavia Inowrocław"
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
   "Mławska Wiara",
   "Mławianka Mława"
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
   "Unia Janikowo",
   "Polonia Warszawa",
   "Zawisza Bydgoszcz",
   "Unia Gniewkowo"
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
   "Wisła Dobrzyń nad Wisłą",
   "KKS 1925 Kalisz",
   "Unia Gniewkowo"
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
  ],
  "kosy": [
   "Zawisza Bydgoszcz"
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
   "Unia Janikowo",
   "Drwęca Nowe Miasto Lubawskie",
   "Polonia Warszawa"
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
  ],
  "zgody": [
   "Bytovia Bytów"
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
   "Orkan Rumia",
   "Gwardia Koszalin"
  ],
  "fanklub": [
   "FC Kościerzyna (Arka Gdynia)"
  ],
  "kosy": [
   "Bałtyk Gdynia",
   "Bytovia Bytów",
   "Cartusia Kartuzy",
   "KP Starogard Gdański",
   "Lechia Gdańsk",
   "KS Bytów",
   "Wietcisa Skarszewy",
   "Chojniczanka Chojnice",
   "Gryf Słupsk",
   "Kotwica Kołobrzeg",
   "Pomezania Malbork",
   "Rodło Kwidzyn",
   "Żuławy Nowy Dwór Gdański"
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
   "Unia Janikowo",
   "Arka Gdynia",
   "Bałtyk Gdynia",
   "Gryf Wejherowo",
   "Olimpia Elbląg",
   "Pogoń Lębork",
   "Rodło Kwidzyn",
   "Stolem Gniewino"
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
   "Stilon Gorzów Wielkopolski",
   "Błękitni Stargard",
   "Mieszko Mieszkowice"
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
  ],
  "kosy": [
   "Elana Toruń"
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
   "Karpaty Krosno",
   "Kolejarz Stróże"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Cracovia",
   "Okocimski KS Brzesko",
   "Sandecja Nowy Sącz",
   "Tarnovia Tarnów",
   "JKS 1909 Jarosław",
   "Motor Lublin",
   "Siarka Tarnobrzeg",
   "Wisłoka Dębica"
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
   "BKS Bochnia",
   "Cracovia",
   "GKS Katowice",
   "Górnik Zabrze",
   "MKS Fablok Chrzanów",
   "Podbeskidzie Bielsko-Biała",
   "ROW 1964 Rybnik",
   "Ruch Chorzów",
   "Skawa Wadowice",
   "Victoria 1918 Jaworzno"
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
   "Hejnał Kęty",
   "KKS 1925 Kalisz"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Podhale Nowy Targ",
   "MKS Libiąż",
   "BKS Stal Bielsko-Biała",
   "Concordia Knurów",
   "Cracovia",
   "GKS Katowice",
   "GKS Tychy",
   "Górnik Zabrze",
   "Lech Poznań",
   "Legia Warszawa",
   "Motor Lublin",
   "Podbeskidzie Bielsko-Biała",
   "Sandecja Nowy Sącz",
   "Zagłębie Sosnowiec"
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
   "Wisła Nowe",
   "Wietcisa Skarszewy",
   "Arka Gdynia",
   "Grom Nowy Staw",
   "KP Starogard Gdański",
   "Kaszubia Kościerzyna",
   "Lechia Gdańsk",
   "Widzew Łódź"
  ]
 },
 "Gryf Wejherowo": {
  "zgody": [
   "Kaszubia Kościerzyna",
   "Orkan Rumia",
   "Gwardia Koszalin",
   "Polonia Bytom",
   "Orkan Rumia"
  ],
  "kosy": [
   "Flota Świnoujście",
   "Gryf Słupsk",
   "Kotwica Kołobrzeg",
   "Lechia Gdańsk",
   "Pogoń Lębork",
   "Bałtyk Gdynia",
   "Bytovia Bytów",
   "Cartusia Kartuzy",
   "Chojniczanka Chojnice",
   "Czarni Pruszcz Gdański",
   "Grom Nowy Staw",
   "KP Starogard Gdański",
   "Pomezania Malbork"
  ]
 },
 "Orkan Rumia": {
  "ultras": [
   "Fanatycy Orkana"
  ],
  "fanklub": [
   "Fan Club Arki Gdynia - Rumia"
  ],
  "zgody": [
   "Gryf Wejherowo",
   "Kaszubia Kościerzyna",
   "Orlęta Reda"
  ],
  "kosy": [
   "Bałtyk Gdynia",
   "Cartusia Kartuzy",
   "Chojniczanka Chojnice",
   "Gryf Słupsk",
   "Lechia Gdańsk"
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
   "Stilon Gorzów Wielkopolski",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Sarmata Dobra"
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
   "Stilon Gorzów Wielkopolski",
   "Błękitni Stargard",
   "Flota Świnoujście",
   "Orzeł Wałcz",
   "Sarmata Dobra"
  ]
 },
 "Rega Trzebiatów": {
  "ultras": [
   "MO '14",
   "Fanatycy Regi"
  ],
  "kosy": [
   "Błękitni Stargard",
   "Flota Świnoujście",
   "Gwardia Koszalin",
   "Sarmata Dobra",
   "Vineta Wolin",
   "Sparta Gryfice"
  ],
  "zgody": [
   "Chrobry Drzonowo",
   "Wybrzeże Rewalskie Rewal"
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
   "Tarnovia Tarnów",
   "Unia Tarnów",
   "Wisła Szczucin"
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
  ],
  "kosy": [
   "Beskid Andrychów"
  ]
 },
 "MKS Fablok Chrzanów": {
  "zgody": [
   "Victoria Jaworzno",
   "Victoria 1918 Jaworzno"
  ],
  "kosy": [
   "Beskid Andrychów",
   "Cracovia",
   "KS Chełmek"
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
   "Spartak Wielkanoc",
   "Wierchy Rabka-Zdrój"
  ],
  "kosy": [
   "Orzeł Iwanowice",
   "Wisła Kraków"
  ]
 },
 "KKS 1925 Kalisz": {
  "ultras": [
   "Duma Kalisza"
  ],
  "zgody": [
   "Elana Toruń",
   "Kotwica Kołobrzeg",
   "Widzew Łódź",
   "Unia Oświęcim"
  ],
  "kosy": [
   "Jarota Jarocin",
   "GKS Sompolno",
   "Lech Poznań",
   "Górnik Konin",
   "Motor Lublin",
   "Ostrovia Ostrów Wielkopolski",
   "Astra Krotoszyn",
   "Gryf Słupsk",
   "Arka Gdynia",
   "Chełmianka Chełm",
   "Chojniczanka Chojnice",
   "Concordia Knurów",
   "Cracovia",
   "Flota Świnoujście",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "GKS Tychy",
   "Gwardia Koszalin",
   "Górnik Zabrze",
   "JKS 1909 Jarosław",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Miedź Legnica",
   "Olimpia Elbląg",
   "Polonia Środa Wielkopolska",
   "ROW 1964 Rybnik",
   "Resovia",
   "Siarka Tarnobrzeg",
   "Stolem Gniewino",
   "Stomil Olsztyn",
   "Tarnovia Tarnów",
   "Unia Janikowo",
   "Victoria Września",
   "Warta Poznań",
   "Włocłavia Włocławek",
   "Zagłębie Sosnowiec",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź",
   "Śląsk Wrocław"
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
   "Kaszubia Kościerzyna",
   "Arka Gdynia",
   "Gryf Wejherowo",
   "Myśliwiec Tuchomie"
  ]
 },
 "Cartusia Kartuzy": {
  "ultras": [
   "Kaszubscy Patrioci",
   "Duma Kaszub"
  ],
  "kosy": [
   "Kaszubia Kościerzyna",
   "Gryf Wejherowo",
   "Orkan Rumia"
  ]
 },
 "Start Miastko": {
  "ultras": [
   "Władcy Powiatu",
   "Miastko Kocha Start"
  ],
  "zgody": [
   "KS Bytów"
  ],
  "kosy": [
   "Myśliwiec Tuchomie",
   "Piast Człuchów"
  ]
 },
 "Piast Człuchów": {
  "zgody": [
   "Gwardia Koszalin",
   "Myśliwiec Tuchomie",
   "Orlęta Reda"
  ],
  "kosy": [
   "Gryf Słupsk",
   "Brda Przechlewo",
   "Start Miastko",
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice",
   "Czarni Czarne",
   "Lechia Gdańsk",
   "Wielim Szczecinek"
  ]
 },
 "Unia Gniewkowo": {
  "kosy": [
   "Sparta Brodnica",
   "Kujawiak Kowal",
   "Legia Chełmża",
   "Goplania Inowrocław",
   "Pogoń Mogilno",
   "Pałuczanka Żnin",
   "Gopło Kruszwica",
   "Unia Janikowo",
   "Noteć Łabiszyn",
   "Włocłavia Włocławek"
  ]
 },
 "Noteć Czarnków": {
  "zgody": [
   "Nielba Wągrowiec",
   "Polonia Chodzież"
  ],
  "kosy": [
   "Jarota Jarocin",
   "Grom Nowy Staw",
   "Orzeł Wałcz"
  ]
 },
 "Błękitni Stargard": {
  "kosy": [
   "Energetyk Gryfino",
   "Kotwica Kołobrzeg",
   "Gryf Słupsk",
   "Kluczevia Stargard",
   "Odra Chojna",
   "Pogoń Barlinek",
   "Pogoń Szczecin",
   "Rega Trzebiatów"
  ]
 },
 "Iskra Białogard": {
  "kosy": [
   "Sokół Karlino",
   "Spójnia Świdwin",
   "Darłovia Darłowo",
   "Kotwica Kołobrzeg",
   "Pogoń Szczecin",
   "Wielim Szczecinek"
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
   "Pomorzanin Nowogard",
   "Sowianka Sowno",
   "Światowid 63 Łobez"
  ],
  "kosy": [
   "Rega Trzebiatów",
   "Mewa Resko",
   "Gwardia Koszalin",
   "Sarmata Dobra",
   "Wielim Szczecinek"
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
   "Energetyk Gryfino",
   "Wielim Szczecinek"
  ],
  "zgody": [
   "Gryf Polanów",
   "Orzeł Wałcz"
  ]
 },
 "Kolejarz Stróże": {
  "fanklub": [
   "FANKLUB Berdechów"
  ],
  "zgody": [
   "Glinik Gorlice"
  ],
  "kosy": [
   "Grybovia Grybów",
   "Tarnovia Tarnów",
   "Sandecja Nowy Sącz"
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
   "Wisła Puławy",
   "Hetman Zamość",
   "Avia Świdnik",
   "Łada Biłgoraj",
   "Widzew Łódź",
   "Unia Hrubieszów",
   "Podlasie Biała Podlaska",
   "Pogoń Siedlce",
   "Stal Stalowa Wola",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "KKS 1925 Kalisz",
   "Legia Warszawa",
   "Olimpia Grudziądz",
   "Pogoń Szczecin",
   "Radomiak Radom",
   "Ruch Chorzów",
   "Stal Rzeszów",
   "Unia Tarnów",
   "Wisła Kraków",
   "Wisłoka Dębica",
   "Śląsk Wrocław"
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
   "Star Starachowice",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "Motor Lublin",
   "Pelikan Łowicz",
   "Polonia Warszawa",
   "Raków Częstochowa",
   "Ruch Chorzów",
   "Stal Rzeszów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Śląsk Wrocław"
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
   "Podlasie Biała Podlaska",
   "Arka Gdynia",
   "Cracovia",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Górnik Zabrze",
   "JKS 1909 Jarosław",
   "Lech Poznań",
   "Legia Warszawa",
   "Polonia Warszawa",
   "Radomiak Radom",
   "Resovia",
   "Ruch Chorzów",
   "Stal Rzeszów",
   "Widzew Łódź",
   "Wisła Kraków"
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
  ],
  "zgody": [
   "Siarka Tarnobrzeg"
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
   "Sandecja Nowy Sącz",
   "Avia Świdnik",
   "Chełmianka Chełm",
   "Cracovia",
   "Elana Toruń",
   "Glinik Gorlice",
   "Hutnik Kraków",
   "MKS Myszków",
   "Piast Gliwice",
   "Polonia Bytom",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Wisła Kraków"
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
   "Pogoń Staszów",
   "AKS 1947 Busko Zdrój",
   "MKS Myszków",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Wisła Kraków"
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
   "Wisłoka Dębica",
   "Czarni Połaniec"
  ],
  "kosy": [
   "Stal Stalowa Wola",
   "Stal Mielec",
   "Stal Rzeszów",
   "Karpaty Krosno",
   "Podlasie Biała Podlaska",
   "Avia Świdnik",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "Glinik Gorlice",
   "Hutnik Kraków",
   "KKS 1925 Kalisz",
   "Legia Warszawa",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Star Starachowice",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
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
   "Naprzód Jędrzejów",
   "Siarka Tarnobrzeg",
   "ŁKS Łódź"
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
   "Polonia Przemyśl",
   "Avia Świdnik",
   "Elana Toruń",
   "Glinik Gorlice",
   "Hetman Zamość",
   "KKS 1925 Kalisz",
   "Legia Warszawa",
   "Motor Lublin",
   "Pogoń-Sokół Lubaczów",
   "Polonia Bytom",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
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
   "Orlęta Łuków",
   "Avia Świdnik",
   "Jagiellonia Białystok",
   "Lech Poznań",
   "MKS Mazur Ełk",
   "Polonia Warszawa"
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
   "Odra Opole",
   "Syrena Młynary",
   "Cracovia",
   "GKS Tychy",
   "Jeziorak Iława",
   "KKS 1925 Kalisz",
   "Korona Kielce",
   "Lech Poznań",
   "Pogoń Lębork",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Radomiak Radom",
   "Sandecja Nowy Sącz",
   "Stal Mielec",
   "Stal Stalowa Wola",
   "Unia Skierniewice",
   "Zagłębie Sosnowiec",
   "ŁKS Łódź"
  ],
  "fanklub": [
   "FANKLUB Rybno",
   "FANKLUB Hamburg",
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
   "Zatoka Braniewo",
   "Żuławy Nowy Dwór Gdański",
   "Chojniczanka Chojnice",
   "Elana Toruń",
   "GKS Katowice",
   "GKS Tychy",
   "Górnik Zabrze",
   "Hutnik Kraków",
   "Jagiellonia Białystok",
   "KKS 1925 Kalisz",
   "KP Starogard Gdański",
   "Lech Poznań",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "Polonia Bydgoszcz",
   "Polonia Warszawa",
   "Raków Częstochowa",
   "Resovia",
   "Sandecja Nowy Sącz",
   "Wisła Kraków",
   "ŁKS Łódź"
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
   "FANKLUB Chicago",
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
   "Sparta Augustów",
   "Gwardia Koszalin",
   "Legia Warszawa",
   "Motor Lublin",
   "Olimpia Zambrów"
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
   "Mazur Pisz",
   "DKS Dobre Miasto",
   "Legia Warszawa",
   "Podlasie Biała Podlaska",
   "Sparta 1951 Szepietowo"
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
   "Granica Kętrzyn",
   "Drwęca Nowe Miasto Lubawskie",
   "Stomil Olsztyn"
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
   "Tęcza Biskupiec",
   "Jagiellonia Białystok",
   "Polonia Lidzbark Warmiński"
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
   "Czarni Olecko",
   "Constract Lubawa",
   "Polonia Pasłęk"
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
   "Unia Susz",
   "Jeziorak Iława",
   "Legia Chełmża"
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
   "Polonia Warszawa",
   "Motor Lublin",
   "Widzew Łódź"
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
   "Radomiak Radom",
   "Arka Gdynia",
   "Cracovia",
   "Jagiellonia Białystok",
   "KSZO Ostrowiec Świętokrzyski",
   "Lech Poznań",
   "Lechia Gdańsk",
   "Miedź Legnica",
   "Motor Lublin",
   "ŁKS Łódź",
   "Śląsk Wrocław",
   "Victoria Sulejówek"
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
   "Polonia Warszawa",
   "Górnik Łęczna",
   "Jagiellonia Białystok",
   "Wisła Płock"
  ],
  "zgody": [
   "MKS Ciechanów"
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
   "Jagiellonia Białystok",
   "MKS Mazur Ełk"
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
   "Noteć Gębice",
   "KKS 1925 Kalisz"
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
   "Zatoka Braniewo",
   "Stomil Olsztyn"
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
   "Zatoka Braniewo",
   "MKS Mazur Ełk"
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
  ],
  "zgody": [
   "Orlęta Reda"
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
   "Sokół Bożepole Wielkie",
   "AP Cassubian Bolszewo"
  ],
  "kosy": [
   "Bałtyk Gdynia",
   "Chojniczanka Chojnice",
   "Flota Świnoujście",
   "KKS 1925 Kalisz",
   "KP Starogard Gdański",
   "Lechia Gdańsk"
  ]
 },
 "Radunia Stężyca": {
  "ultras": [
   "Raduniacy"
  ],
  "kosy": [
   "Orzeł Gołubie"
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
   "Polan Żabno",
   "Okocimski KS Brzesko"
  ]
 },
 "Stilon Gorzów Wielkopolski": {
  "fanklub": [
   "FANKLUB Lubniewice"
  ],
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
   "Rokita Brzeg Dolny",
   "Rokita 1946 Brzeg Dolny"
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
   "Korona Kożuchów",
   "Polonia-Stal Świdnica"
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
   "ROW Rybnik",
   "ROW 1964 Rybnik"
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
   "Ruch Zdzieszowice",
   "GKS Tychy"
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
   "Legia Warszawa",
   "BKS Stal Bielsko-Biała"
  ],
  "kosy": [
   "MKS Libiąż",
   "Odra Opole",
   "GKS Katowice",
   "Arka Gdynia",
   "Concordia Knurów",
   "Cracovia",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Tychy",
   "Góral 1956 Żywiec",
   "Górnik 09 Mysłowice",
   "Górnik Zabrze",
   "JKS 1909 Jarosław",
   "Jagiellonia Białystok",
   "KKS 1925 Kalisz",
   "Korona Kielce",
   "Kotwica Kołobrzeg",
   "Lech Poznań",
   "Lechia Gdańsk",
   "MKS Myszków",
   "Piast Gliwice",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia Warszawa",
   "ROW 1964 Rybnik",
   "Ruch Chorzów",
   "Ruch Radzionków",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Stal Mielec",
   "Stal Rzeszów",
   "Stal Stalowa Wola",
   "Stomil Olsztyn",
   "Szombierki Bytom",
   "Unia Oświęcim",
   "Unia Tarnów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Wisła Płock",
   "Zagłębie Lubin",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź"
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
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra",
   "Miedź Legnica",
   "Rokita 1946 Brzeg Dolny"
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
   "Wisłoka Dębica",
   "GKS Katowice",
   "Concordia Knurów"
  ],
  "kosy": [
   "GKS 62 Jastrzębie",
   "BKS Stal Bielsko-Biała",
   "Beskid Andrychów",
   "Chemik Kędzierzyn-Koźle",
   "Elana Toruń",
   "GKS Tychy",
   "Hutnik Kraków",
   "KKS 1925 Kalisz",
   "MKS Myszków",
   "Piast Gliwice",
   "Polonia Bytom",
   "Ruch Chorzów",
   "Stal Mielec",
   "Stal Stalowa Wola",
   "Unia Racibórz",
   "Unia Tarnów",
   "WTS Odra Wodzisław Śląski",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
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
   "PKS Wołów",
   "MKP Wołów",
   "Piast Żmigród"
  ],
  "kosy": [
   "Polonia Świdnica",
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Polonia-Stal Świdnica"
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
   "Górnik Wałbrzych",
   "BKS Bolesławiec",
   "Chrobry Głogów",
   "Górnik Polkowice",
   "Lechia Dzierżoniów",
   "Legia Warszawa",
   "Polonia Bytom",
   "Polonia-Stal Świdnica",
   "Zagłębie Lubin"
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
   "Odra Opole",
   "Arka Gdynia",
   "Concordia Knurów",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "GKS Tychy",
   "Góral 1956 Żywiec",
   "Górnik Zabrze",
   "Jagiellonia Białystok",
   "Lech Poznań",
   "Legia Warszawa",
   "Podbeskidzie Bielsko-Biała",
   "Pogoń Szczecin",
   "Polonia Bytom",
   "Polonia Warszawa",
   "ROW 1964 Rybnik",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Stal Stalowa Wola",
   "Unia Oświęcim",
   "Unia Tarnów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Lubin",
   "ŁKS Łódź"
  ],
  "zgody": [
   "Miedź Legnica",
   "Zagłębie Sosnowiec"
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
  ],
  "kosy": [
   "CKS Piast Cieszyn",
   "Tempo Puńców"
  ]
 },
 "Bielawianka Bielawa": {
  "ultras": [
   "MB - Młoda Bielawianka"
  ],
  "flagi": [
   "Bielawianie"
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Odra Ścinawa",
   "Polonia-Stal Świdnica",
   "Zagłębie Lubin"
  ],
  "zgody": [
   "Rokita 1946 Brzeg Dolny",
   "Moto Jelcz Oława",
   "Orzeł Ząbkowice Śląskie",
   "Piast Nowa Ruda"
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
  ],
  "kosy": [
   "GKS Katowice",
   "Górnik Zabrze",
   "MKS Myszków",
   "Ruch Chorzów",
   "Ruch Radzionków",
   "Szombierki Bytom"
  ],
  "zgody": [
   "Górnik Wojkowice"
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
   "Polmo Kożuchów",
   "BKS Bolesławiec",
   "Stal Chocianów"
  ],
  "kosy": [
   "Miedź Legnica"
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
  ],
  "kosy": [
   "BKS Stal Bielsko-Biała",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "KKS 1925 Kalisz",
   "Legia Warszawa",
   "MKS Myszków",
   "Odra Opole",
   "Piast Gliwice",
   "Polonia Bytom",
   "Raków Częstochowa",
   "Ruch Chorzów",
   "Ruch Radzionków",
   "Szombierki Bytom",
   "Unia Oświęcim",
   "Unia Racibórz",
   "WTS Odra Wodzisław Śląski",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
  ],
  "zgody": [
   "ROW 1964 Rybnik",
   "ŁTS Łabędy"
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
  ],
  "kosy": [
   "CKS Czeladź",
   "Concordia Knurów",
   "Górnik Wojkowice",
   "Górnik Zabrze",
   "Polonia Bytom",
   "Ruch Radzionków",
   "Zagłębie Sosnowiec"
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
  ],
  "kosy": [
   "Slavia Ruda Śląska",
   "Wawel Wirek"
  ],
  "zgody": [
   "Urania Ruda Śląska"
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
  ],
  "kosy": [
   "BKS Stal Bielsko-Biała",
   "Elana Toruń",
   "GKS 62 Jastrzębie",
   "MRKS Czechowice-Dziedzice",
   "Podbeskidzie Bielsko-Biała",
   "Ruch Chorzów",
   "Widzew Łódź",
   "Wisła Kraków",
   "Zagłębie Sosnowiec"
  ],
  "zgody": [
   "Polonia Bytom"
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
  ],
  "kosy": [
   "Niwka Sosnowiec",
   "Ruch Chorzów",
   "Zagłębie Dąbrowa Górnicza",
   "Zagłębie Sosnowiec"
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
  ],
  "kosy": [
   "GKS Katowice",
   "Ruch Chorzów"
  ],
  "zgody": [
   "RKS Grodziec"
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
   "Karkonosze Jelenia Góra",
   "Barycz Sułów",
   "Bielawianka Bielawa",
   "Chrobry Głogów",
   "Elana Toruń",
   "GKS Katowice",
   "Górnik Zabrze",
   "Kotwica Kołobrzeg",
   "Kryształ Stronie Śląskie",
   "Lechia Dzierżoniów",
   "Lechia Gdańsk",
   "Legia Warszawa",
   "MKP Wołów",
   "Miedź Legnica",
   "Moto Jelcz Oława",
   "Motor Lublin",
   "Nysa Zgorzelec",
   "Olimpia Kowary",
   "Orzeł Ząbkowice Śląskie",
   "Piast Nowa Ruda",
   "Pogoń Pieszyce",
   "Polonia Bystrzyca Kłodzka",
   "Rokita 1946 Brzeg Dolny",
   "Ruch Chorzów",
   "Trojan Lądek Zdrój",
   "Zagłębie Wałbrzych",
   "Zamek Kamieniec Ząbkowicki",
   "Śląsk Wrocław"
  ],
  "zgody": [
   "GKS Tychy",
   "Polonia-Stal Świdnica",
   "Zawisza Bydgoszcz"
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
  ],
  "kosy": [
   "Szombierki Bytom"
  ],
  "zgody": [
   "CKS Czeladź"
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
  ],
  "kosy": [
   "CKS Czeladź",
   "Concordia Knurów",
   "GKS Katowice",
   "Górnik Zabrze",
   "Legia Warszawa",
   "Motor Lublin",
   "Naprzód Jędrzejów",
   "ROW 1964 Rybnik",
   "Raków Częstochowa",
   "Ruch Radzionków",
   "Warta Zawiercie",
   "Wisłoka Dębica",
   "Zagłębie Sosnowiec",
   "Zawisza Bydgoszcz",
   "ŁKS Łódź"
  ],
  "zgody": [
   "Urania Ruda Śląska",
   "Elana Toruń"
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
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Nysa Kłodzko",
   "Polonia-Stal Świdnica",
   "Trojan Lądek Zdrój"
  ],
  "zgody": [
   "Piast Nowa Ruda",
   "Polonia Bystrzyca Kłodzka"
  ]
 },
 "Lechia Dzierżoniów": {
  "ultras": [
   "ML - Młoda Lechia",
   "TGR - Terror Group Reichenbach"
  ],
  "flagi": [
   "Lechia Dzierżoniów 1945 on tour"
  ],
  "kosy": [
   "Barycz Sułów",
   "Bielawianka Bielawa",
   "Górnik Wałbrzych",
   "Karkonosze Jelenia Góra",
   "Kryształ Stronie Śląskie",
   "Miedź Legnica",
   "Moto Jelcz Oława",
   "Orzeł Ząbkowice Śląskie",
   "Piast Nowa Ruda",
   "Piast Żmigród",
   "Polonia Bystrzyca Kłodzka",
   "Polonia-Stal Świdnica",
   "Rokita 1946 Brzeg Dolny",
   "Zagłębie Lubin",
   "Zamek Kamieniec Ząbkowicki",
   "Śląsk Wrocław"
  ],
  "zgody": [
   "Pogoń Pieszyce"
  ]
 },
 "Moto Jelcz Oława": {
  "ultras": [
   "Fanatycy z Oławy"
  ],
  "flagi": [
   "Moja Jest Oława"
  ],
  "kosy": [
   "Arka Gdynia",
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Polonia-Stal Świdnica",
   "Zagłębie Lubin"
  ],
  "zgody": [
   "Chojniczanka Chojnice",
   "Bielawianka Bielawa",
   "Rokita 1946 Brzeg Dolny"
  ]
 },
 "Naprzód Rydułtowy": {
  "ultras": [
   "Torcida Rydułtowy"
  ],
  "kosy": [
   "Górnik Pszów",
   "Górnik Radlin",
   "Ruch Chorzów",
   "Unia Racibórz"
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
  ],
  "kosy": [
   "BKS Bolesławiec",
   "Górnik Wałbrzych",
   "Polonia-Stal Świdnica"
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
  ],
  "zgody": [
   "Włókniarz Kietrz",
   "GLKS Kietrz"
  ],
  "kosy": [
   "Stilon Gorzów Wielkopolski",
   "Chrobry Głogów",
   "Concordia Knurów",
   "GKS 62 Jastrzębie",
   "GKS Katowice",
   "Górnik Pszów",
   "Górnik Zabrze",
   "Piast Gliwice",
   "ROW 1964 Rybnik",
   "Ruch Chorzów",
   "Unia Racibórz"
  ]
 },
 "Odra Ścinawa": {
  "ultras": [
   "Oderka Fans"
  ],
  "flagi": [
   "Odra"
  ],
  "kosy": [
   "Bielawianka Bielawa",
   "Legsad Kościelec",
   "Rokita 1946 Brzeg Dolny"
  ],
  "zgody": [
   "Odra Chobienia",
   "Stal Chocianów"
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
   "Karkonosze Jelenia Góra",
   "Piast Żmigród"
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Polonia-Stal Świdnica"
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
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Zagłębie Lubin"
  ],
  "zgody": [
   "Barycz Sułów"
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
  ],
  "kosy": [
   "Beskid Skoczów",
   "Victoria Hażlach"
  ],
  "zgody": [
   "Błyskawica Kończyce Wielkie",
   "Cukrownik Chybie"
  ]
 },
 "Piast Nowa Ruda": {
  "ultras": [
   "Miejscowi Chuligani Piasta",
   "Ultras Nowa Ruda"
  ],
  "flagi": [
   "GKS Piast Nowa Ruda"
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Nysa Kłodzko",
   "Polonia-Stal Świdnica",
   "Stal Chocianów",
   "Trojan Lądek Zdrój",
   "Zagłębie Lubin"
  ],
  "zgody": [
   "Bielawianka Bielawa",
   "Kryształ Stronie Śląskie",
   "Polonia Bystrzyca Kłodzka",
   "Rokita 1946 Brzeg Dolny"
  ]
 },
 "Piast Żmigród": {
  "ultras": [
   "Ultras Piast’13",
   "UP'13"
  ],
  "flagi": [
   "Ultras Piast"
  ],
  "kosy": [
   "Lechia Dzierżoniów",
   "Polonia Trzebnica",
   "Polonia-Stal Świdnica"
  ],
  "zgody": [
   "Barycz Sułów",
   "Olimpia Kowary"
  ]
 },
 "ZKS Polar Wrocław": {
  "ultras": [
   "Ultras Polar",
   "Sport Ekipa"
  ],
  "flagi": [
   "Polar Wrocław"
  ],
  "zgody": [
   "Borowianka Borowa",
   "Pogoń Oleśnica"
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
  ],
  "kosy": [
   "Barycz Sułów",
   "Bielawianka Bielawa",
   "Chrobry Głogów",
   "Karkonosze Jelenia Góra",
   "Kryształ Stronie Śląskie",
   "Lechia Dzierżoniów",
   "Miedź Legnica",
   "Moto Jelcz Oława",
   "Nysa Zgorzelec",
   "Olimpia Kowary",
   "Orzeł Ząbkowice Śląskie",
   "Piast Nowa Ruda",
   "Piast Żmigród",
   "Polonia Bystrzyca Kłodzka",
   "Promień Żary",
   "Rokita 1946 Brzeg Dolny",
   "Trojan Lądek Zdrój",
   "Zagłębie Wałbrzych",
   "Zamek Kamieniec Ząbkowicki",
   "Śląsk Wrocław"
  ],
  "zgody": [
   "Górnik Wałbrzych"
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
  ],
  "kosy": [
   "Znicz Kłobuck"
  ],
  "zgody": [
   "Niwy Brudzowice"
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
  ],
  "kosy": [
   "Górnik Polkowice",
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Odra Ścinawa",
   "Pogoń Świebodzin",
   "Polonia-Stal Świdnica"
  ],
  "zgody": [
   "Bielawianka Bielawa",
   "Moto Jelcz Oława",
   "Piast Nowa Ruda"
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
   "Odra Opole",
   "CKS Czeladź",
   "Concordia Knurów",
   "Gwarek Tarnowskie Góry",
   "Górnik Zabrze",
   "MKS Myszków",
   "Polonia Bytom",
   "Szombierki Bytom",
   "Zagłębie Sosnowiec"
  ],
  "zgody": [
   "Podbeskidzie Bielsko-Biała"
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
  ],
  "kosy": [
   "Grunwald Ruda Śląska",
   "Ruch Chorzów",
   "Urania Ruda Śląska"
  ],
  "zgody": [
   "ŁTS Łabędy"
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
   "Polmo Kożuchów",
   "BKS Bolesławiec",
   "Chojnowianka Chojnów",
   "Odra Ścinawa"
  ],
  "kosy": [
   "Stal Brzeg",
   "Piast Nowa Ruda",
   "Prochowiczanka Prochowice"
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
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Kryształ Stronie Śląskie",
   "Piast Nowa Ruda",
   "Polonia Bystrzyca Kłodzka",
   "Polonia-Stal Świdnica"
  ],
  "zgody": [
   "Sparta Ziębice"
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
   "GLKS Kietrz",
   "Concordia Knurów",
   "Naprzód Rydułtowy",
   "ROW 1964 Rybnik",
   "WTS Odra Wodzisław Śląski"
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
  ],
  "kosy": [
   "Slavia Ruda Śląska",
   "Wawel Wirek"
  ],
  "zgody": [
   "MKS Myszków",
   "Grunwald Ruda Śląska"
  ]
 },
 "MRKS Czechowice-Dziedzice": {
  "ultras": [
   "MWU - Młoda Walcownia Ultras"
  ],
  "flagi": [
   "Młoda Walcownia",
   "19RKS21 - Wasza nienawiść czyni nas mocnymi"
  ],
  "kosy": [
   "Góral 1956 Żywiec",
   "Podbeskidzie Bielsko-Biała"
  ]
 },
 "Warta Zawiercie": {
  "ultras": [
   "Green Gang"
  ],
  "flagi": [
   "PamiętaMY",
   "Warta Zawiercie"
  ],
  "kosy": [
   "MKS Myszków"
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
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Polonia-Stal Świdnica"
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
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Pogoń Pieszyce",
   "Polonia-Stal Świdnica"
  ],
  "zgody": [
   "Orzeł Ząbkowice Śląskie",
   "Sparta Ziębice"
  ]
 },
 "BKS Bolesławiec": {
  "flagi": [
   "BKS Bolesławiec FC Zagłębie Lubin"
  ],
  "zgody": [
   "Polmo Kożuchów",
   "Stal Chocianów",
   "Chojnowianka Chojnów"
  ],
  "kosy": [
   "Karkonosze Jelenia Góra",
   "Nysa Zgorzelec",
   "Śląsk Wrocław"
  ]
 },
 "Gwarek Tarnowskie Góry": {
  "flagi": [
   "TS Gwarek",
   "barwy klubowe)"
  ],
  "kosy": [
   "Ruch Radzionków"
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
  ],
  "kosy": [
   "Naprzód Rydułtowy",
   "WTS Odra Wodzisław Śląski"
  ]
 },
 "Polonia Bystrzyca Kłodzka": {
  "flagi": [
   "KS Polonia",
   "Polonia Bystrzyca"
  ],
  "kosy": [
   "Górnik Wałbrzych",
   "Lechia Dzierżoniów",
   "Nysa Kłodzko",
   "Polonia-Stal Świdnica",
   "Trojan Lądek Zdrój"
  ],
  "zgody": [
   "Kryształ Stronie Śląskie",
   "Piast Nowa Ruda"
  ]
 },
 "Zagłębie Dąbrowa Górnicza": {
  "flagi": [
   "Zagłębiak",
   "Dąbrowskie Smyki"
  ],
  "kosy": [
   "Górnik 09 Mysłowice"
  ]
 },
 "ŁTS Łabędy": {
  "flagi": [
   "Łabędzcy Fanatycy",
   "ŁTS Łabędy",
   "ŁTS Fanatics",
   "Kto kocha ten wierzy",
   "Łabędy"
  ],
  "kosy": [
   "Piast Gliwice"
  ],
  "zgody": [
   "Concordia Knurów",
   "Slavia Ruda Śląska"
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
  ],
  "kosy": [
   "Odra Opole",
   "ROW 1964 Rybnik",
   "BKS Stal Bielsko-Biała",
   "Chełmianka Chełm",
   "Concordia Knurów",
   "GKS Katowice",
   "GKS Tychy",
   "Góral 1956 Żywiec",
   "Górnik Zabrze",
   "Górnik Łęczna",
   "Hetman Zamość",
   "Hutnik Kraków",
   "KKS 1925 Kalisz",
   "KSZO Ostrowiec Świętokrzyski",
   "Korona Kielce",
   "Lech Poznań",
   "Legia Warszawa",
   "Miedź Legnica",
   "Motor Lublin",
   "Podbeskidzie Bielsko-Biała",
   "Polonia Bytom",
   "Radomiak Radom",
   "Resovia",
   "Ruch Chorzów",
   "Sandecja Nowy Sącz",
   "Siarka Tarnobrzeg",
   "Stal Mielec",
   "WTS Odra Wodzisław Śląski",
   "Zagłębie Sosnowiec",
   "Śląsk Wrocław"
  ],
  "zgody": [
   "Piast Gliwice",
   "Stal Stalowa Wola"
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
  ],
  "kosy": [
   "Piast Żmigród"
  ]
 }
};
uzupelnij(GRUPY_KIBICOW, GRUPY_KIBICOW_GEN); // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
/** Listy zgód/kos przed relacjami z sieci — wejście dla scripts/kibice (lista.ts → scal.py). */
export const ZGODY_KOSY_BAZA = Object.entries(GRUPY_KIBICOW).map(([k, g]) => [k, [...(g.zgody ?? [])], [...(g.kosy ?? [])]] as const);
stosujGrupy(GRUPY_KIBICOW); // listy zgód/kos wg relacji z całego kraju (scripts/kibice): byłe usunięte, aktualne dopisane
