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
