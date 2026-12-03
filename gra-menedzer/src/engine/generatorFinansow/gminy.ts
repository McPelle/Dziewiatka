// Wielkość gminy/miasta klubu — podstawa dotacji samorządowej (upowszechnianie kultury fizycznej, umowy promocyjne miasta).
// Liczby mieszkańców miast (tys., zaokrąglone, GUS ok. 2023 — fakty publiczne). Miejscowości spoza tabeli (wsie, małe
// miasteczka, także nowe województwa) dostają szacunek deterministyczny: typowa gmina wiejska/miejsko-wiejska 4–16 tys.
import { haszDna } from "../dna";

const MIASTA_TYS: Record<string, number> = {
  "Warszawa": 1860, "Kraków": 806, "Wrocław": 674, "Łódź": 658, "Poznań": 541, "Gdańsk": 487, "Szczecin": 391, "Bydgoszcz": 330,
  "Lublin": 334, "Białystok": 292, "Katowice": 285, "Gdynia": 243, "Częstochowa": 207, "Radom": 198, "Rzeszów": 197, "Toruń": 196,
  "Sosnowiec": 193, "Kielce": 184, "Gliwice": 175, "Olsztyn": 170, "Zabrze": 156, "Bielsko-Biała": 167, "Bytom": 160,
  "Zielona Góra": 139, "Rybnik": 134, "Ruda Śląska": 134, "Opole": 126, "Tychy": 125, "Gorzów Wielkopolski": 118, "Elbląg": 116,
  "Płock": 115, "Dąbrowa Górnicza": 117, "Wałbrzych": 108, "Włocławek": 105, "Tarnów": 105, "Chorzów": 105, "Koszalin": 105,
  "Kalisz": 98, "Legnica": 97, "Grudziądz": 92, "Jaworzno": 89, "Słupsk": 89, "Jastrzębie-Zdrój": 86, "Nowy Sącz": 83,
  "Jelenia Góra": 77, "Siedlce": 77, "Mysłowice": 74, "Konin": 72, "Piła": 72, "Piotrków Trybunalski": 70, "Inowrocław": 70,
  "Lubin": 70, "Ostrów Wielkopolski": 70, "Suwałki": 69, "Stargard": 67, "Gniezno": 67, "Ostrowiec Świętokrzyski": 66,
  "Siemianowice Śląskie": 66, "Głogów": 65, "Pabianice": 63, "Leszno": 62, "Żory": 62, "Zamość": 61, "Pruszków": 62,
  "Łomża": 62, "Ełk": 61, "Tomaszów Mazowiecki": 61, "Chełm": 60, "Mielec": 60, "Kędzierzyn-Koźle": 59, "Przemyśl": 58,
  "Stalowa Wola": 59, "Tczew": 59, "Biała Podlaska": 56, "Bełchatów": 56, "Świdnica": 55, "Będzin": 55, "Zgierz": 54,
  "Piekary Śląskie": 54, "Racibórz": 53, "Legionowo": 54, "Ostrołęka": 51, "Świętochłowice": 49, "Wejherowo": 47,
  "Zawiercie": 48, "Starachowice": 47, "Skierniewice": 47, "Kutno": 42, "Puławy": 46, "Wodzisław Śląski": 47, "Starogard Gdański": 47,
  "Rumia": 50, "Tarnobrzeg": 45, "Krosno": 45, "Kołobrzeg": 46, "Otwock": 45, "Dębica": 45, "Nysa": 43, "Ciechanów": 43,
  "Oświęcim": 36, "Chrzanów": 36, "Sopot": 34, "Sanok": 36, "Jarosław": 36, "Mikołów": 41, "Knurów": 38, "Bolesławiec": 38,
  "Malbork": 38, "Brzeg": 35, "Żyrardów": 40, "Kraśnik": 34, "Ostróda": 32, "Olkusz": 35, "Świnoujście": 40, "Wołomin": 37,
  "Augustów": 30, "Nowy Targ": 33, "Mińsk Mazowiecki": 41, "Gorlice": 27, "Bochnia": 30, "Zakopane": 26, "Wadowice": 19,
  "Andrychów": 20, "Skawina": 24, "Wieliczka": 25, "Niepołomice": 16, "Myślenice": 18, "Limanowa": 15, "Brzesko": 16,
  "Trzebinia": 19, "Kęty": 19, "Sucha Beskidzka": 9, "Libiąż": 17, "Proszowice": 6, "Miechów": 11, "Słomniki": 4, "Wolbrom": 8,
  "Dąbrowa Tarnowska": 11, "Stary Sącz": 9, "Krynica-Zdrój": 10, "Rabka-Zdrój": 13, "Jordanów": 5, "Maków Podhalański": 6,
  "Grybów": 6, "Szczawnica": 7, "Bukowno": 10, "Sułkowice": 7, "Zabierzów": 4, "Alwernia": 3, "Brzeszcze": 11, "Chełmek": 9,
  "Kalwaria Zebrzydowska": 4, "Mszana Dolna": 8, "Piwniczna-Zdrój": 6, "Muszyna": 5, "Tuchów": 7, "Ryglice": 3, "Żabno": 4,
  "Radłów": 3, "Wojnicz": 3, "Zakliczyn": 2, "Biecz": 4, "Bobowa": 3, "Ciężkowice": 2, "Nowe Brzesko": 2, "Skała": 4, "Książ Wielki": 1,
  "Kartuzy": 15, "Kościerzyna": 23, "Chojnice": 40, "Kwidzyn": 38, "Lębork": 35, "Bytów": 17, "Pruszcz Gdański": 32,
  "Władysławowo": 10, "Puck": 11, "Człuchów": 13, "Sztum": 10, "Ustka": 15, "Miastko": 10, "Żukowo": 7, "Czersk": 10,
  "Brusy": 5, "Skórcz": 4, "Gniew": 7, "Pelplin": 8, "Reda": 27, "Hel": 3, "Debrzno": 5, "Dzierzgoń": 5, "Nowy Staw": 4,
  "Łęczna": 18, "Świdnik": 39, "Lubartów": 22, "Biłgoraj": 26, "Hrubieszów": 17, "Tomaszów Lubelski": 19,
  "Zgorzelec": 30, "Oława": 33, "Oleśnica": 37, "Dzierżoniów": 32, "Bielawa": 29, "Kłodzko": 26, "Polkowice": 22, "Złotoryja": 15,
  "Nowa Sól": 38, "Żary": 37, "Żagań": 25, "Świebodzin": 21, "Międzyrzecz": 17, "Sulechów": 16, "Kostrzyn nad Odrą": 17,
  "Grodzisk Mazowiecki": 33, "Piaseczno": 50, "Nowy Dwór Mazowiecki": 28, "Ząbki": 40, "Marki": 38, "Płońsk": 22, "Mława": 30,
  "Sochaczew": 36, "Łowicz": 27, "Radomsko": 44, "Sieradz": 40, "Zduńska Wola": 40, "Wieluń": 22, "Łęczyca": 13, "Opoczno": 21,
  "Kozienice": 17, "Grójec": 17, "Pułtusk": 19, "Wyszków": 27, "Ostrów Mazowiecka": 22, "Garwolin": 17, "Sokołów Podlaski": 18,
  "Bielsk Podlaski": 25, "Hajnówka": 20, "Zambrów": 21, "Grajewo": 21, "Sokółka": 18, "Wysokie Mazowieckie": 9, "Mońki": 10,
  "Giżycko": 29, "Mrągowo": 21, "Kętrzyn": 26, "Bartoszyce": 23, "Iława": 32, "Działdowo": 20, "Nidzica": 13, "Szczytno": 22,
  "Braniewo": 16, "Lidzbark Warmiński": 15, "Pisz": 19, "Olecko": 16, "Gołdap": 13, "Nowe Miasto Lubawskie": 11,
  "Brodnica": 28, "Chełmno": 19, "Świecie": 25, "Nakło nad Notecią": 18, "Rypin": 16, "Golub-Dobrzyń": 12,
  "Aleksandrów Kujawski": 12, "Ciechocinek": 10, "Tuchola": 13, "Wąbrzeźno": 13, "Żnin": 14, "Mogilno": 12, "Lipno": 14,
  "Wągrowiec": 25, "Września": 30, "Śrem": 30, "Środa Wielkopolska": 23, "Kościan": 23, "Jarocin": 25, "Krotoszyn": 28,
  "Szamotuły": 19, "Oborniki": 18, "Chodzież": 18, "Złotów": 18, "Wolsztyn": 13, "Grodzisk Wielkopolski": 15, "Turek": 26,
  "Koło": 21, "Słupca": 13, "Kępno": 14, "Rawicz": 20, "Gostyń": 20, "Pleszew": 17, "Nowy Tomyśl": 15, "Trzcianka": 17,
  "Szczecinek": 40, "Wałcz": 25, "Police": 32, "Goleniów": 22, "Gryfino": 21, "Pyrzyce": 13, "Myślibórz": 11, "Białogard": 24,
  "Świdwin": 15, "Darłowo": 13, "Kamień Pomorski": 9, "Łobez": 10, "Choszczno": 15, "Drawsko Pomorskie": 11, "Barlinek": 13,
  "Lubliniec": 23, "Myszków": 31, "Kłobuck": 13, "Pszczyna": 25, "Cieszyn": 33, "Żywiec": 31, "Ustroń": 15, "Wisła": 11,
  "Czechowice-Dziedzice": 35, "Bieruń": 19, "Lędziny": 17, "Orzesze": 21, "Łaziska Górne": 22, "Czeladź": 30, "Wojkowice": 9,
  "Radzionków": 17, "Tarnowskie Góry": 61, "Kalety": 8, "Pyskowice": 18, "Głubczyce": 12, "Prudnik": 20, "Strzelce Opolskie": 17,
  "Krapkowice": 16, "Kluczbork": 22, "Namysłów": 16, "Olesno": 9, "Głuchołazy": 13, "Ozimek": 9, "Zawadzkie": 7,
  "Busko-Zdrój": 15, "Jędrzejów": 14, "Końskie": 19, "Skarżysko-Kamienna": 44, "Sandomierz": 23, "Staszów": 14, "Pińczów": 10,
  "Włoszczowa": 10, "Opatów": 6, "Kazimierza Wielka": 5, "Łańcut": 18, "Przeworsk": 15, "Ropczyce": 16, "Leżajsk": 14,
  "Nisko": 15, "Lubaczów": 12, "Strzyżów": 9, "Brzozów": 7, "Ustrzyki Dolne": 9, "Lesko": 5, "Kolbuszowa": 9, "Jasło": 34,
  "Ryki": 9, "Łuków": 30, "Radzyń Podlaski": 15, "Parczew": 10, "Włodawa": 13, "Krasnystaw": 18, "Janów Lubelski": 12,
};

export type TypGminy = "metropolia" | "duze_miasto" | "miasto_srednie" | "male_miasto" | "gmina_wiejska";
export interface Gmina { nazwa: string; tys: number; typ: TypGminy; znana: boolean }

const typZ = (tys: number): TypGminy => tys >= 300 ? "metropolia" : tys >= 90 ? "duze_miasto" : tys >= 30 ? "miasto_srednie" : tys >= 10 ? "male_miasto" : "gmina_wiejska";

/** Gmina klubu: znane miasto (liczba mieszkańców) albo deterministyczny szacunek dla wsi/miasteczka (gmina 4–16 tys.). */
export function gminaKlubu(miasto: string): Gmina {
  const m = (miasto || "").trim();
  const baza = MIASTA_TYS[m] ?? MIASTA_TYS[m.replace(/[-–].*$/, "").trim()] ?? MIASTA_TYS[m.split(" ")[0]];
  if (baza != null) return { nazwa: m, tys: baza, typ: typZ(baza), znana: true };
  // wieś albo małe miasteczko: liczymy całą gminę (dotację uchwala rada gminy), 4–16 tys. mieszkańców
  const h = haszDna(`gmina:${m}`);
  const tys = 4 + ((h % 1200) / 100);
  return { nazwa: m, tys: Math.round(tys * 10) / 10, typ: "gmina_wiejska", znana: false };
}

/** Odmiana „gmina/miasto X” do opisu: dopełniacz nazwy samorządu wg wielkości. */
export const samorzadNazwa = (g: Gmina) => (g.typ === "gmina_wiejska" ? `Gmina ${g.nazwa}` : g.typ === "male_miasto" ? `Gmina i Miasto ${g.nazwa}` : `Miasto ${g.nazwa}`);
