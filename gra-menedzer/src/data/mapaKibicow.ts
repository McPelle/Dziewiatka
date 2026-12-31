// KM1 — mapa kibicowska Polski: której drużynie kibicuje dana miejscowość. Tylko dane potwierdzone; miejscowość bez wiersza pokazuje w grze „brak danych”, nigdy zgadywany klub.
// Tu dopisuje się nowe wiersze (kolejność dowolna; powtórzona miejscowość: kluby się łączą, stan bierze się z ostatniego wiersza). Nazwy klubów dokładnie jak w grze — pilnuje tego scripts/kibice/mapaKibicow.ts.
// Źródła zostają w komentarzach albo poza grą, nigdy w tekstach dla gracza.
export type StanMiejsca = "jeden" | "podzielone" | "neutralne" | "miejscowy";
export interface MiejsceKibicow {
  /** województwo małymi literami, np. "pomorskie" */ woj: string; miejsce: string;
  /** jeden klub, kilka klubów, żaden albo tylko miejscowa drużyna */ stan: StanMiejsca; kluby: string[];
  /** kluby, które mają tu swój fanklub */ fankluby?: string[];
  /** napis na fladze tej miejscowości, tylko gdy taka flaga naprawdę istnieje */ flaga?: string;
  /** szerokość i długość geograficzna — tylko gdy gra nie zna miejscowości */ gps?: [number, number];
}
export const MAPA_KIBICOW: MiejsceKibicow[] = [
  { woj: "pomorskie", miejsce: "Bytów", stan: "jeden", kluby: ["Lechia Gdańsk"] },
  { woj: "pomorskie", miejsce: "Bolszewo", stan: "jeden", kluby: ["Arka Gdynia"] },
  { woj: "pomorskie", miejsce: "Chałupy", stan: "jeden", kluby: ["Arka Gdynia"] },
  { woj: "pomorskie", miejsce: "Bożepole", stan: "podzielone", kluby: ["Arka Gdynia", "Pogoń Lębork"], gps: [54.5745, 17.9686] }, // położenie: Bożepole Wielkie, powiat wejherowski (OpenStreetMap)
];
