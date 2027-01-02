// Wejście z palców gracza — wspólny format dla trzech silników (gałka, pressing, polecenia z przycisków). Co z nim zrobić, decyduje każdy silnik u siebie.
export interface Polecenie { b: "strzal" | "technicznie" | "podcinka" | "podanie" | "gora" | "prostopadle" | "prostopadleGora" | "zwod" | "wslizg" | "zmiana" | "oslona" | "podwojenie" | "wyjscie"; /** 0..1 z przytrzymania */ sila: number; /** zwód: dokąd gracz przesunął palec po przycisku (układ boiska, długość 1) */ palec?: { x: number; z: number } }
/** Gałka w układzie boiska (−1..1), sprint, przytrzymany odbiór/pressing, polecenia z tej klatki. */
export interface Wejscie { x: number; z: number; sprint: boolean; odbior: boolean; polecenia: Polecenie[] }
/** Od połowy wychylenia gałki pełny sprint; poniżej tempo rośnie płynnie z wychyleniem — ta sama krzywa, którą pokazuje gałka (hud: tempoZGalki). */
export const PROG_SPRINTU = 0.5;
export const tempoGalki = (w: number) => (w < 0.08 ? 0 : w >= PROG_SPRINTU ? 1 : 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06);
/** Przesunięcie palca po przycisku ZWÓD jedzie razem z siłą, żeby nie zmieniać układu przycisków gry: ułamek to przytrzymanie, dziesiątki to jeden z 16 kierunków na ekranie. */
export const zwodZPalca = (trzyma: number, dx: number, dy: number, prog: number): number => Math.min(0.99, Math.max(0, trzyma)) + (Math.hypot(dx, dy) < prog ? 0 : 10 * (1 + ((Math.round((Math.atan2(dy, dx) / (2 * Math.PI)) * 16) + 16) % 16)));
/** Odwrotnie: ile trzymał i dokąd przesunął (na ekranie: x w prawo, y w dół) albo null. */
export const palecZeZwodu = (sila: number): { trzyma: number; kier: [number, number] | null } => { if (sila === 1) return { trzyma: 0, kier: null }; /* zwykłe naciśnięcie (klawisz, dawny ekran) */ const k = Math.floor(sila / 10), a = ((k - 1) / 16) * 2 * Math.PI; return k ? { trzyma: sila - k * 10, kier: [Math.cos(a), Math.sin(a)] } : { trzyma: sila, kier: null }; };
