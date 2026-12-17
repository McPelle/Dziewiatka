// Skaner twarzy — kalibracja kolorów i progów: jak NASZ render wygląda dla każdej wartości palety (te same pomiary co na zdjęciu).
// Wartości z testera scripts/latka1171/tester.ts (--kalibruj): renderujemy głowę gry ze znanymi parametrami, mierzymy kolory
// funkcją koloryTwarzy i zapisujemy tutaj. Skaner porównuje zdjęcie (po balansie bieli) z tymi pomiarami — dlatego kolor
// ze zdjęcia trafia w ten wybór palety, który w grze WYGLĄDA tak samo (a nie w ten o podobnym kodzie hex).
import type { RGB } from "./kolory";

export interface Kalibracja {
  /** białko oka na renderze gry (liniowe RGB) — wzorzec balansu bieli i ekspozycji */ bialko: RGB;
  /** zmierzony kolor skóry (sRGB) dla karnacji 0..7 (indeksy palety skóry gry) */ skora: RGB[];
  /** zmierzony kolor tęczówki dla kolorów oczu edytora 0..9 */ oczy: RGB[];
  /** zmierzony kolor włosów dla kolorów włosów edytora 0..10 */ wlosy: RGB[];
  /** linia włosów: pomiar (ułamek wysokości twarzy) przy linii 0 i zmiana pomiaru na jednostkę suwaka */ linia0: number; liniaNaJedn: number;
  /** brwi: pomiar grubości przy brwiGrub 0,25 i 1,35 */ brwiGrub: [number, number];
  /** zarost: ciemnienie obszaru (warga, broda, żuchwa) przy gładkiej twarzy i przy pełnym zaroście */ zarostTlo: [number, number, number]; zarostPelny: [number, number, number];
  /** kształt (scripts/latka1171/ucz.ts): morf → [średnia populacji twarzy gry, rozrzut, wzmocnienie i przesunięcie (przód),
   *  wzmocnienie i przesunięcie (przód + bok), zysk 0..1 = o ile skan zmniejsza błąd względem średniej]. Wzmocnienie 0 — morfu
   *  nie da się zmierzyć z punktów twarzy (zostaje średnia). Brak sekcji — surowe dopasowanie. */
  ksztalt?: Record<string, [number, number, number, number, number, number, number]>;
  /** szum punktów przy kalibracji kształtu [m] */ szumKsztaltu?: number;
}

/** Pomiary na renderach gry (scripts/latka1171/tester.ts --kalibruj). */
export const KALIBRACJA: Kalibracja = {"bialko":[0.3908,0.3143,0.2592],"skora":[[0.8502,0.7566,0.648],[0.8354,0.7124,0.5656],[0.8119,0.6357,0.4504],[0.7769,0.555,0.331],[0.7262,0.4456,0.2152],[0.632,0.3314,0.1422],[0.5026,0.2237,0.1007],[0.3393,0.1375,0.0633]],"oczy":[[0.1853,0.0947,0.0639],[0.1656,0.0855,0.0608],[0.2104,0.1154,0.078],[0.2305,0.1415,0.0827],[0.2235,0.1918,0.1308],[0.2713,0.2306,0.1662],[0.2776,0.2325,0.2343],[0.1959,0.1554,0.1834],[0.2652,0.2421,0.2828],[0.2855,0.1719,0.0922]],"wlosy":[[0.3341,0.2316,0.1717],[0.3632,0.2454,0.1776],[0.4095,0.272,0.1877],[0.5077,0.328,0.2054],[0.6019,0.4003,0.2188],[0.7133,0.5194,0.2647],[0.7117,0.5614,0.2972],[0.5538,0.4616,0.398],[0.6472,0.5831,0.5302],[0.8471,0.7686,0.6039],[0.6604,0.3261,0.1914]],"linia0":0.0767,"liniaNaJedn":0.444,"brwiGrub":[0.118,0.1404],"zarostTlo":[0.3315,0.4324,0.3913],"zarostPelny":[0.3873,0.7427,0.7582],"ksztalt":{"nos_dl":[0.041,0.438,1.547,0.047,1.683,0.04,0.21],"nos_szer":[0.103,0.407,0,0,0,0,0],"nos_garb":[0.287,0.4,0,0,0,0,0],"nos_czubek":[-0.011,0.355,0,0,0,0,0],"nos_wysun":[0.098,0.351,0,0,0,0,0],"nos_skrzydla":[0.098,0.349,0,0,0,0,0],"nos_luk":[0.083,0.336,0,0,0,0,0],"nos_dol":[-0.002,0.291,0,0,0,0,0],"szczeka":[0.203,0.402,0,0,0,0,0],"broda_wysun":[0.105,0.415,0,0,0,0,0],"broda_dl":[0.041,0.317,1.819,0.029,1.733,0.053,0.5],"broda_szer":[0.103,0.403,0,0,0,0,0],"kosci_pol":[0.196,0.405,0,0,0,0,0],"policzki":[-0.002,0.345,0,0,0,0,0],"oczy_rozstaw":[-0.007,0.35,1.896,-0.018,1.976,-0.073,0.49],"oczy_wiel":[-0.2,0.319,3.677,0.115,2.315,0.254,0.3],"oczy_kat":[0.003,0.348,2.167,0.02,0,0,0.11],"oczy_powieka":[0.233,0.319,0,0,0,0,0],"oczy_glab":[0.087,0.348,0,0,0,0,0],"brwi_kat":[0,0.15,0,0,0,0,0],"brwi_wys":[-0.001,0.29,0,0,1.188,0.04,0.14],"brwi_luk":[0,0.15,0,0,0,0,0],"czolo_poch":[0.047,0.322,0,0,0,0,0],"skronie":[0.103,0.292,0,0,0,0,0],"usta_szer":[0.059,0.319,2.243,0.066,1.727,0.219,0.45],"usta_gorna":[0.042,0.378,0,0,0,0,0],"usta_dolna":[0.101,0.393,3.321,-0.033,2.364,-0.049,0.32],"usta_kaciki":[0.102,0.291,2.932,-0.115,2.646,-0.169,0.36],"glowa_szer":[0.05,0.321,1.16,-0.204,1.156,-0.213,0.29],"glowa_dl":[0.028,0.277,0.849,-0.185,0.85,-0.197,0.26],"glowa_kwadr":[0.239,0.299,1.653,-0.003,1.282,0.053,0.15],"glowa_okr":[0.21,0.267,1.957,-0.035,1.281,-0.092,0.3]},"szumKsztaltu":0.0035}; // scripts/latka1171/tester.ts --kalibruj
