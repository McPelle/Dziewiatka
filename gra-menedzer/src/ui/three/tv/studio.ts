// Uchwyt STUDIA OBRAZU MECZU (scripts/studio-meczu) — w zwykłej grze nieaktywny. Włącza się, gdy przed startem aplikacji
// localStorage „dz_studio” zawiera JSON z ustawieniami, np. {"tv":true,"data":"2027-01-23","godz":"18:00","jakosc":3}.
//  • tv: false — obraz „przed” (dotychczasowe światło, bez obiektywu TV, bez ruchu wtórnego, stary reżyser) do porównań;
//  • data / godz — data GRY i godzina meczu dla sceny (zima bez grania pół sezonu); pogoda i pora: „dz_zrzuty_warunki” (MeczNaZywo);
//  • jakosc — wymuszony poziom auto-jakości (0–3), bez — automatyczny.
// window.__studio: perf() (FPS, czasy klatek, wywołania), kamera(tryb), ujecie(poz, cel), klatki(n) — dane do raportu studia.
import type * as THREE from "three";

export interface UstawieniaStudia { tv?: boolean; data?: string; godz?: string; jakosc?: number; /** bez wyjścia z tunelu */ bezWyjscia?: boolean; /** maks. krok czasu sceny [s] (domyślnie 0,05) */ dtMaks?: number;
  /** studio pogody i światła: nadpisanie nawierzchni / oświetlenia obiektu (zrzuty scenariuszy) */ pogodaSwiatlo?: { murawa?: "podgrzewana" | "naturalna" | "sztuczna"; oswietlenie?: boolean; /** wyłącz studio (pomiar „przed”) */ wylacz?: boolean } }

export const ustawieniaStudia = (): UstawieniaStudia | null => {
  try { const t = typeof window !== "undefined" ? window.localStorage?.getItem("dz_studio") : null; return t ? JSON.parse(t) as UstawieniaStudia : null; } catch { return null; }
};

/** Data gry ze studia zrzutów (dz_studio.data) — PIERWSZEŃSTWO przed datą meczu ze sceny: zrzut „grudzień” ma grudzień w całym
 *  otoczeniu (tłum, służby, media), nie tylko w porze dnia (scena podaje hakom o.data = dzień stanu gry, por. MeczGrany3D). */
export const dataStudia = (): Date | undefined => { const d = ustawieniaStudia()?.data; if (!d) return undefined; const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? undefined : t; };

export interface UchwytStudia {
  renderer: THREE.WebGLRenderer; perf: () => Record<string, unknown>; /** zerowanie liczników sceny razem z reset() (łatka 1.7: koszt szkieletów) */ resetLicznikow?: () => void;
  pomiar: (n?: number) => Record<string, number>; kamera: (tryb: string | null) => void; zrzut: () => Promise<string>; jakosc: (j: number) => number; powtorka: () => boolean; ujecie: (poz: number[], cel: number[], t?: number, fov?: number) => void;
  /** murawa klubu z haka murawy (null poza klubem gracza) i podgląd wzoru koszenia + logo w kole (studio ujęć) */ murawa?: () => unknown; murawaTest?: (wzor: string, logo: boolean) => boolean;
  /** profiler sceny: koszt (wywołania, trójkąty, w tym cienie i efekty) każdej grupy najwyższego poziomu — ukrycie i pomiar */ rozbicie?: () => { nazwa: string; wywolania: number; trojkaty: number }[];
  /** pokaz cieszynki z generatora (realizm3d/cieszynki): typ 0–6, wariant; strzelec — napastnik gospodarzy */ cieszynka?: (typ: number, wariant?: string) => string | null;
  /** stan powtórki (studio ujęć): czy trwa, nr ujęcia, kamera, postęp czasu nagrania 0..1 */ stanPowtorki?: () => { trwa: boolean; ujecie: number; kamera: string; postep: number } | null;
  /** otoczenie meczu (otoczenieMeczu): plan wg szczebla, wymiary boiska, log reakcji trybun; wymuszenie reakcji do zrzutów */ otoczenie?: { stan: () => unknown; wymus: (typ: string) => void };
  /** wspólny silnik ruchu obu karier (łatka 1.7, scripts/studio-meczu/tryby.mjs): śledzony zawodnik i sterowanie z zewnątrz */
  sledzenie?: { zawodnicy: () => string[]; ustaw: (id: string | null) => void; steruj: (id: string, x: number | null, z?: number) => void; stan: (id: string) => { x: number; z: number; v: number; kat: number; priorytet: boolean; kamera: number[]; cel: number[] } | null };
  /** próbka ruchu do testu płynności animacji: pozycje postaci na boisku [x, z] i kamery [x, y, z] w tej klatce */ ruch?: () => { t: number; p: [number, number][]; k: [number, number, number] };
  /** próbka animacji (łatka 1.7, scripts/studio-meczu/animacja.mjs): na zawodnika [x, z, kąt, stopaL xyz, stopaP xyz, odległość od kamery] */ animacja?: () => { t: number; p: number[][] };
}
const czasy: number[] = []; let ost = 0;
/** Rejestruje scenę dla studia (no-op poza studiem). Zwraca funkcję zapisu czasu klatki (wołana z pętli meczu). */
export function podlaczStudio(u: UchwytStudia): (teraz: number) => void {
  if (!ustawieniaStudia()) return () => undefined;
  const w = window as unknown as { __studio?: unknown };
  w.__studio = {
    ...u,
    czasyKlatek: () => czasy.slice(),
    reset: () => { czasy.length = 0; u.resetLicznikow?.(); },
  };
  return (teraz: number) => { if (ost) { czasy.push(teraz - ost); if (czasy.length > 3000) czasy.shift(); } ost = teraz; };
}
