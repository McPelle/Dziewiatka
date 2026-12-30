// Płótna kibiców na meczach reprezentacji (2.2.0): napis, układ i kolory odczytane ze zdjęć; zdjęć nie kopiujemy, płótna rysuje generator.
// Źródła (odczyt 30.12.2026):
//   A — kibice.net, galeria Armenia – Polska, 5.10.2017 (www.kibice.net/galeria/960-armenia-polska.html): dwa rzędy płócien na całym płocie i trzeci pod dachem,
//       płótna 2–8 × 1–2 m; nazwa klubu albo miasta czarna na białym pasie, czarna przez oba pasy albo czerwona na białym i biała na czerwonym; część z orłem.
//   L — lechia.net/kibice/l-t-m/flagi, dział „Reprezentacyjna” (nr 73, 161, 167, 176, 182): flagi Lechii zabierane na mecze kadry.
//   I — infoilawa.pl, Euro 2024, mecz z Holandią w Hamburgu: flagi Polski „Iława” i „Orły do boju”.
//   K — flagi klubowe na biało-czerwonym płótnie ze zdjęć galerii klubowych (scripts/kibice/flagi/dane: Stomil, Arka).
//   G — wzór podany przez gracza: flaga Polski z napisem „ŁKS Łódź”.
//   U — uefa.com, England fans' flagging in France (27.06.2016): krzyż św. Jerzego, nazwa na poprzecznym ramieniu; „the same sea of flags, each marked by the name of a different town or football club”.
//   T — tagesspiegel.de, Die Zaunkönige: czarno-czerwono-złota flaga z białym napisem „Air Bäron” na każdym meczu Niemców.
//   W — kibice.net, galeria Austria – Polska, 21.03.2019: czerwony pas z białym napisem pod młynem gospodarzy.
// Czechy i pozostałe kraje: zdjęć z czytelnymi napisami nie znaleziono — zwykłe flagi kraju, bez napisów.
import type { FontFlagi, UkladFlagi } from "./flagiKibicowTypy";
export interface PlotnoKadry { t: string; k: string[]; u: UkladFlagi; pr: number; /** kolor napisu */ n?: string; /** kolor drugiego wiersza (napis w dwóch wierszach: górny i dolny pas) */ n2?: string; o?: string; g?: string; d?: string; font?: FontFlagi; /** orzeł: L z lewej, P z prawej, S<n> po n literach */ orzel?: string; z: "A" | "L" | "I" | "K" | "G" | "U" | "T" | "W" }
const B = "#ffffff", R = "#d01c1f", C = "#111111", V = "#14883b", Z = "#f2d21b", BR = [B, R], P = "pasy_poziom" as const;
export const PLOTNA_KADRY: Record<string, PlotnoKadry[]> = {
  POL: [
    { t: "ŁKS ŁÓDŹ", k: BR, u: P, pr: 2.6, n: R, n2: B, z: "G" },
    { t: "POZ NAŃ", k: [R, V], u: "ramka", pr: 1, n: B, n2: B, z: "A" },
    { t: "POLONIA BYTOM", k: BR, u: P, pr: 1.9, n: C, n2: C, z: "A" },
    { t: "GÓRAL ŻYWIEC", k: BR, u: P, pr: 2.1, n: R, n2: B, z: "A" },
    { t: "GRODZISK WLKP.", k: BR, u: P, pr: 2.6, n: R, n2: B, z: "A" },
    { t: "MKS KARLINO", k: BR, u: P, pr: 3.6, n: C, o: B, z: "A" },
    { t: "WISŁOKA", k: BR, u: P, pr: 5, n: C, o: B, orzel: "P", z: "A" },
    { t: "KOSZALIN", k: BR, u: P, pr: 3.8, n: C, o: B, orzel: "L", z: "A" },
    { t: "MAŁAPANEW OZIMEK", k: BR, u: P, pr: 1.8, n: C, n2: C, z: "A" },
    { t: "POLSKA BYDGOSZCZ", k: BR, u: P, pr: 2.6, n: R, n2: B, orzel: "P", z: "A" },
    { t: "WROCŁAW", k: BR, u: P, pr: 2.4, n: C, z: "A" },
    { t: "KUŹNIA", k: BR, u: P, pr: 2.4, n: R, z: "A" },
    { t: "KIETRZ", k: BR, u: P, pr: 2, n: C, z: "A" },
    { t: "PIETRASZYN", k: [B], u: "gladka", pr: 4, n: C, z: "A" },
    { t: "PIASECZNO", k: BR, u: P, pr: 2.6, n: C, z: "A" },
    { t: "ŚWIDNIK", k: [C], u: "gladka", pr: 3.4, n: R, o: B, z: "A" },
    { t: "JELENIA GÓRA", k: [B], u: "gladka", pr: 5, n: C, z: "A" },
    { t: "CZUWAJ", k: [B], u: "gladka", pr: 3.4, n: C, z: "A" },
    { t: "SOSNOWIEC POLSKA", k: BR, u: P, pr: 1.9, n: C, n2: C, font: "gotyk", z: "A" },
    { t: "GDAŃSK", k: BR, u: P, pr: 3.8, n: C, o: B, z: "L" },
    { t: "GDAŃSK POLSKA", k: BR, u: P, pr: 2.8, n: V, n2: B, z: "L" },
    { t: "LECHIA", k: BR, u: P, pr: 2.6, n: V, z: "L" },
    { t: "LECHIA GDAŃSK", k: BR, u: P, pr: 1.3, n: R, d: "ON TOUR", z: "L" },
    { t: "LGFT TCZEW", k: [R], u: "gladka", pr: 2.4, n: B, z: "L" },
    { t: "IŁAWA", k: BR, u: P, pr: 1.8, n: C, z: "I" },
    { t: "ORŁY DO BOJU", k: BR, u: P, pr: 1.8, n: C, z: "I" },
    { t: "OLSZTYN", k: [R], u: "gladka", pr: 4.4, n: B, font: "pedzel", z: "K" },
    { t: "OLSZTYNEK", k: [R, B], u: "ramka", pr: 2.2, n: C, o: B, g: "JESZCZE POLSKA NIE ZGINĘŁA", d: "KIEDY MY ŻYJEMY", z: "K" },
    { t: "GDYNIA", k: BR, u: P, pr: 2.2, n: C, o: B, g: "ARKA", d: "OBERHAUSEN", font: "gotyk", z: "K" },
  ],
  ENG: [
    { t: "WOLVES", k: [B, R], u: "krzyz", pr: 2, n: B, z: "U" }, { t: "WOLVES AY WE", k: [B, R], u: "krzyz", pr: 1.6, n: C, z: "U" }, { t: "HUDDERSFIELD", k: [B, R], u: "krzyz", pr: 1.3, n: B, z: "U" },
    { t: "PETERLEE", k: [B, R], u: "krzyz", pr: 1.8, n: B, z: "U" }, { t: "GRANTHAM HEED", k: [B, C], u: "krzyz", pr: 1.6, n: B, z: "U" }, { t: "BATH CITY F.C.", k: [B, R], u: "krzyz", pr: 2, n: B, z: "U" },
    { t: "WIGAN ATHLETIC", k: [B, R], u: "krzyz", pr: 2.2, n: B, z: "U" }, { t: "MIDDLESBROUGH", k: [B, R], u: "krzyz", pr: 2.2, n: B, z: "U" }, { t: "SUSSEX BY THE SEA", k: [B, R], u: "krzyz", pr: 2.4, n: B, z: "U" }, { t: "SEAHORSE", k: [B, R], u: "krzyz", pr: 2.4, n: B, z: "U" },
  ],
  GER: [{ t: "AIR BÄRON", k: [C, R, Z], u: P, pr: 3.4, n: B, o: C, z: "T" }],
  AUT: [{ t: "ÖSTERREICH IST DAS SCHÖNSTE LAND DER WELT!", k: [R], u: "gladka", pr: 16, n: B, z: "W" }],
};
