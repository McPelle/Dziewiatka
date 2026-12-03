// Słońce, pora dnia i temperatura meczu — z DATY GRY (dzisiaj(s).data), godziny meczu i położenia stadionu, nigdy z zegara urządzenia.
// Astronomia uproszczona (NOAA): deklinacja, równanie czasu, kąt godzinny → wysokość i azymut słońca dla Polski (czas
// środkowoeuropejski, letni od ostatniej niedzieli marca do ostatniej niedzieli października). Orientacja boiska: dłuższa oś
// mniej więcej północ–południe (jak większość boisk — słońce nie świeci bramkarzom w oczy), trybuna główna z kamerą po zachodniej
// stronie (popołudniowe słońce za plecami widzów i kamery), odchyłka ±25° z DNA obiektu (nazwa klubu). Układ sceny: +x = południe
// (bez odchyłki), −z = wschód, +z = zachód (kamera TV stoi na +z i patrzy na wschód).
import * as THREE from "three";

export interface PolozenieSlonca {
  /** wysokość nad horyzontem [rad] (ujemna = pod horyzontem) */ wys: number;
  /** azymut od północy zgodnie ze wskazówkami zegara [rad] */ azym: number;
  /** kierunek DO słońca w układzie sceny (znormalizowany) */ kier: THREE.Vector3;
}
export type Pora = "dzien" | "zlota" | "zmierzch" | "noc";

const RAD = Math.PI / 180;
/** Średnie temperatury miesięcy w Polsce [°C] (wielolecie, nizinna część kraju) — do pary z ust, szronu i ubioru. */
const TEMP_MIES = [-1.5, -0.5, 3.5, 9, 14, 17, 19, 18.5, 14, 8.8, 3.8, 0];

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** Odchyłka osi boiska od kierunku N–S [rad] z DNA obiektu (stała dla klubu). */
export const orientacjaBoiska = (klucz: string) => ((hasz("orientacja:" + klucz) % 1000) / 1000 - 0.5) * 50 * RAD;

const ostatniaNiedziela = (rok: number, mies0: number) => { const d = new Date(Date.UTC(rok, mies0 + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
/** Przesunięcie strefy czasowej Polski [h] w danym dniu (CET +1 / CEST +2). */
export function strefaPL(data: Date): number {
  const r = data.getFullYear(), m = data.getMonth(), d = data.getDate();
  if (m > 2 && m < 9) return 2;
  if (m === 2) return d >= ostatniaNiedziela(r, 2) ? 2 : 1;
  if (m === 9) return d < ostatniaNiedziela(r, 9) ? 2 : 1;
  return 1;
}
const dzienRoku = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);

/** Godzina „HH:MM” → godziny dziesiętne (brak/niepoprawna → 15:30, typowa pora meczu). */
export const godzinaDziesietna = (godz?: string) => { const [h, m] = (godz ?? "").split(":").map(Number); return Number.isFinite(h) ? h + (Number.isFinite(m) ? m / 60 : 0) : 15.5; };

/** Położenie słońca dla daty gry i godziny lokalnej meczu. Domyślnie środek Polski (52° N, 19,4° E). */
export function polozenieSlonca(data: Date, godzLok: number, odchylka = 0, lat = 52.1, lon = 19.4): PolozenieSlonca {
  const N = dzienRoku(data), g = (2 * Math.PI / 365) * (N - 1 + (godzLok - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // min
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tSlon = godzLok * 60 + eqt + 4 * lon - 60 * strefaPL(data); // czas słoneczny prawdziwy [min]
  const H = (tSlon / 4 - 180) * RAD, f = lat * RAD;
  const sinW = Math.sin(f) * Math.sin(dek) + Math.cos(f) * Math.cos(dek) * Math.cos(H);
  const wys = Math.asin(Math.max(-1, Math.min(1, sinW)));
  const azym = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dek) * Math.cos(f)) + Math.PI; // od północy, na wschód
  // układ sceny: północ = −x, wschód = −z (obrót o odchyłkę osi boiska wokół pionu)
  const c = Math.cos(wys), nx = -1, ez = -1;
  const kier = new THREE.Vector3(Math.cos(azym) * c * nx, Math.sin(wys), Math.sin(azym) * c * ez).applyAxisAngle(new THREE.Vector3(0, 1, 0), odchylka).normalize();
  return { wys, azym, kier };
}

/** Pora wg wysokości słońca: dzień > 14°, złota godzina 4–14°, zmierzch −6…4°, noc poniżej (zmierzch cywilny). */
export const poraZeSlonca = (wysRad: number): Pora => { const w = wysRad / RAD; return w > 14 ? "dzien" : w > 4 ? "zlota" : w > -6 ? "zmierzch" : "noc"; };

/** Szacowana temperatura powietrza w czasie meczu [°C] — miesiąc z daty gry, dobowy przebieg (minimum o świcie, maksimum ~15:00),
 *  pogoda (opady chłodzą, śnieg ≤ 0). Deterministyczna: ziarno z daty. */
export function temperaturaMeczu(data: Date, godzLok: number, pogoda: string): number {
  const m = data.getMonth(), d = data.getDate(), nast = TEMP_MIES[(m + 1) % 12], pop = TEMP_MIES[(m + 11) % 12];
  const sr = TEMP_MIES[m] + (d < 15 ? (pop - TEMP_MIES[m]) * (15 - d) / 60 : (nast - TEMP_MIES[m]) * (d - 15) / 60);
  const amp = [3, 3.5, 4.5, 5.5, 6, 6, 6, 6, 5.5, 4.5, 3, 2.8][m]; // połowa amplitudy dobowej
  const dob = Math.cos(((godzLok - 15) / 24) * 2 * Math.PI) * amp;
  const los = ((hasz(`${data.getFullYear()}-${m}-${d}`) % 1000) / 1000 - 0.5) * 5;
  let t = sr + dob + los;
  if (pogoda === "deszcz") t -= 2; if (pogoda === "mgla") t -= 1;
  if (pogoda === "snieg") t = Math.min(t, -0.5 - Math.abs(los) * 0.4);
  return Math.round(t * 10) / 10;
}

/** Barwa światła słońca wg wysokości (niskie — pomarańczowe, wysokie — prawie białe). */
export function barwaSlonca(wysRad: number, out = new THREE.Color()): THREE.Color {
  const w = Math.max(0, Math.min(1, wysRad / (40 * RAD)));
  return out.setRGB(1, 0.55 + 0.4 * Math.pow(w, 0.6), 0.28 + 0.62 * Math.pow(w, 0.8));
}
