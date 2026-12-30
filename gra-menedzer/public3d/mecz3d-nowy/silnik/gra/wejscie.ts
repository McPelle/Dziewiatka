// Wejście z palców gracza — wspólny format dla trzech silników (gałka, pressing, polecenia z przycisków). Co z nim zrobić, decyduje każdy silnik u siebie.
export interface Polecenie { b: "strzal" | "technicznie" | "podcinka" | "podanie" | "gora" | "prostopadle" | "prostopadleGora" | "zwod" | "wslizg" | "zmiana" | "oslona" | "podwojenie" | "wyjscie"; /** 0..1 z przytrzymania */ sila: number }
/** Gałka w układzie boiska (−1..1), sprint, przytrzymany odbiór/pressing, polecenia z tej klatki. */
export interface Wejscie { x: number; z: number; sprint: boolean; odbior: boolean; polecenia: Polecenie[] }
/** Od połowy wychylenia gałki pełny sprint; poniżej tempo rośnie płynnie z wychyleniem — ta sama krzywa, którą pokazuje gałka (hud: tempoZGalki). */
export const PROG_SPRINTU = 0.5;
export const tempoGalki = (w: number) => (w < 0.08 ? 0 : w >= PROG_SPRINTU ? 1 : 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06);
