// Herby klubów Futsal Ekstraklasy 2026/27 — PRAWDZIWE herby klubów (decyzja gracza 23.12, WSPOLNE_ZASADY: klub ze sponsorem
// w nazwie ma oficjalną pełną nazwę i swój prawdziwy herb, także z logo sponsora; wyjątek dotyczy tylko herbu i nazwy klubu,
// nie banerów, LED ani strojów). Źródło: oficjalna strona ligi futsalekstraklasa.pl (spółka Futsal Ekstraklasa, PZPN) —
// pliki herbów z paska klubów strony głównej (futsalekstraklasa.pl/uploads/…, pobrane 23.12.2026), przycięte do herbu,
// najwyżej 512 px. Klucz = nazwa klubu dokładnie jak w tabeli ligi (futsalPlaza/kluby2026.ts KLUBY_FE_2026).
import type { ImageSourcePropType } from "react-native";

export const HERBY_FUTSAL: Record<string, ImageSourcePropType> = {
  "AZS UŚ Katowice": require("../../assets/herby/futsal/azs-us-katowice.png"),
  "BSF ABJ Bochnia": require("../../assets/herby/futsal/bsf-abj-bochnia.png"),
  "Constract Olsztyn": require("../../assets/herby/futsal/constract-olsztyn.png"),
  "ENEA Red Dragons Pniewy": require("../../assets/herby/futsal/enea-red-dragons-pniewy.png"),
  "FC Reiter Toruń": require("../../assets/herby/futsal/fc-reiter-torun.png"),
  "Futsal Wiara Lecha": require("../../assets/herby/futsal/futsal-wiara-lecha.png"),
  "Futsal Świecie": require("../../assets/herby/futsal/futsal-swiecie.png"),
  "GI Malepszy Leszno": require("../../assets/herby/futsal/gi-malepszy-leszno.png"),
  "Jagiellonia Białystok": require("../../assets/herby/futsal/jagiellonia-bialystok.png"),
  "Jaxan Śląsk Wrocław": require("../../assets/herby/futsal/jaxan-slask-wroclaw.png"),
  "KKF Motus Kazimierza Wielka": require("../../assets/herby/futsal/kkf-motus-kazimierza-wielka.png"),
  "Legia Warszawa": require("../../assets/herby/futsal/legia-warszawa.png"),
  "Piast Gliwice": require("../../assets/herby/futsal/piast-gliwice.png"),
  "Rekord Bielsko-Biała": require("../../assets/herby/futsal/rekord-bielsko-biala.png"),
  "TEXOM EUROBUS PRZEMYŚL": require("../../assets/herby/futsal/texom-eurobus-przemysl.png"),
  "We-Met Futsal Club Gmina Sierakowice": require("../../assets/herby/futsal/we-met-futsal-club-gmina-sierakowice.png"),
  // Ekstraklasa piłki plażowej 2026 — herby z terminarza i grafik wyników na stronie klubu ligi bscpoddebice.pl (odczyt 1.01.2027; robots.txt dopuszcza), wycięte z tła;
  // 13F, Gubernatorzy i Red Devils Dragon tylko w małym rozmiarze (ok. 120 px) — większego pliku nie znaleziono. Ostatni: klub I ligi futsalu, tarcza z tej samej grafiki.
  "KP Łódź": require("../../assets/herby/plaza/kp-lodz.png"),
  "BSC Laktoza Łyszkowice": require("../../assets/herby/plaza/laktoza-lyszkowice.png"),
  "BSC Hemako Sztutowo": require("../../assets/herby/plaza/hemako-sztutowo.png"),
  "BSC Termy Poddębice": require("../../assets/herby/plaza/termy-poddebice.png"),
  "Red Devils Dragon Chojnice/Bojano": require("../../assets/herby/plaza/red-devils-dragon.png"),
  "MUKS Włókniarz Pabianice": require("../../assets/herby/plaza/wlokniarz-pabianice.png"),
  "Zgoda Chodecz BST": require("../../assets/herby/plaza/zgoda-chodecz.png"),
  "13F Kostrzyn nad Odrą": require("../../assets/herby/plaza/13f-kostrzyn.png"),
  "BS Currenda Sopot": require("../../assets/herby/plaza/currenda-sopot.png"),
  "Gubernatorzy Zgierz": require("../../assets/herby/plaza/gubernatorzy-zgierz.png"),
  "Red Devils Chojnice": require("../../assets/herby/plaza/red-devils-chojnice.png"),
  // Niższe ligi futsalu — herby ze stron klubów (odczyt 1.01.2027): futsalkoscian.pl, futsalpila.pl, jaguargdansk.pl, orleta.wroclaw.pl (sekcja AZS AWF Wrocław);
  // pozostałe z terminarzy drużyn młodzieżowych BSF Bochnia (bsfbochnia.pl/games — herby rywali).
  "Warriors Słomniki": require("../../assets/herby/futsal-nizsze/warriors-slomniki.png"),
  "AZS UE Kraków": require("../../assets/herby/futsal-nizsze/azs-ue-krakow.png"),
  "Futsal Nowiny": require("../../assets/herby/futsal-nizsze/futsal-nowiny.png"),
  "Futsal Club Tarnów": require("../../assets/herby/futsal-nizsze/futsal-club-tarnow.png"),
  "Heiro Rzeszów": require("../../assets/herby/futsal-nizsze/heiro-rzeszow.png"),
  "Gwiazda Ruda Śląska": require("../../assets/herby/futsal-nizsze/gwiazda-ruda-slaska.png"),
  "Futsal Aniela Nowa Sarzyna": require("../../assets/herby/futsal-nizsze/futsal-aniela.png"),
  "Futsal Kościan": require("../../assets/herby/futsal-nizsze/futsal-koscian.png"),
  "Futsal Piła": require("../../assets/herby/futsal-nizsze/futsal-pila.png"),
  "Jaguar Gdańsk AP": require("../../assets/herby/futsal-nizsze/jaguar-gdansk.png"),
  "AZS AWF Wrocław": require("../../assets/herby/futsal-nizsze/azs-awf-wroclaw.png"),
};

/** 2.2.0 (FP2): kluby futsalu o tej samej nazwie i miejscowości co klub 11-osobowy w grze — ten sam herb klubu (data/herbyNazwy.ts),
 *  i zespoły rezerwowe — herb pierwszej drużyny. Pozostałe kluby bez pliku: neutralne pole (HerbFP), nic nie zmyślamy. */
export const HERB_KLUBU_11: ReadonlySet<string> = new Set([
  "Widzew Łódź",
  "Ruch Chorzów",
  "GKS Tychy",
  "Górnik Polkowice",
  "Sośnica Gliwice",
  "Polonia Bielany Wrocławskie",
  "BKS Stal Bielsko-Biała",
  "Orzeł Ząbkowice Śląskie",
  "Górnik Sosnowiec",
  "GLKS Wilkowice",
  "Iskra Kochlice",
  "Miedź Legnica",
  "Stal Chocianów",
  "Wilk Długołęka",
  "Victoria Koronowo",
  "Beskid Andrychów",
  "Stal Mielec",
  "Chojniczanka Chojnice",
  "KS Bytonia",
  "Borowiak Czersk",
  "Jantar Ustka",
  "Rozbark Bytom",
  "Inter Krostoszowice",
  "Victoria Września",
  "Wielim Szczecinek",
]);
export const HERB_PIERWSZEJ_FP: Record<string, string> = {
  "Constract II Lubawa": "Constract Olsztyn", "Śląsk II Wrocław": "Jaxan Śląsk Wrocław", "Sośnica II Gliwice": "Sośnica Gliwice", "Widzew II Łódź": "Widzew Łódź",
  "Rekord II Bielsko-Biała": "Rekord Bielsko-Biała", "Futsal II Świecie": "Futsal Świecie", "We-Met Futsal Club II Gmina Sierakowice": "We-Met Futsal Club Gmina Sierakowice",
};
