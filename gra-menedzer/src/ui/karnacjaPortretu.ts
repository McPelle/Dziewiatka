// Karnacja awatara 2D (twarz wektorowa, ręce na zdjęciu drużyny) = karnacja portretu 3D tej osoby (DNA + kraj + pochodzenie):
// jedno źródło prawdy — engine/karnacja.ts przez ui/three/twarzParametry.ts. Czysty TypeScript (bez three.js).
// #52: także włosy (kolor, siwizna, fryzura, łysienie), zarost i oczy twarzy wektorowej z tych samych parametrów co portret 3D
// i model 3D — awaryjna twarz 2D (bez WebGL, zanim wczyta się pula) nie może pokazywać innej osoby niż 3D.
import { kluczWygladu } from "../engine/wygladOsoby"; // 2.0.0: edytor wyglądu w kluczu pamięci
import { indeksKarnacji } from "../engine/karnacja";
import { parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "./three/twarzParametry";

const pamiec = new Map<string, number>();
const klucz = (o: OsobaTwarzy) => `${kluczWygladu(o.dna)}${o.dna ?? ""}|${o.seed}|${o.kraj ?? ""}|${o.rola ?? ""}|${Math.round(o.wiek ?? -1)}|${o.plec ?? ""}|${o.cechy?.skora ?? ""}|${o.cechy?.wlosy ?? ""}|${o.cechy?.stylWlosow ?? ""}|${o.cechy?.zarost ?? ""}`;
/** Indeks palety SKORY (0–7) dla osoby — ten sam odcień co na portrecie 3D i w modelu 3D. */
export function indeksSkoryOsoby(o: OsobaTwarzy): number {
  const k = klucz(o);
  const z = pamiec.get(k); if (z != null) return z;
  let i = 1;
  try { i = indeksKarnacji(parametryTwarzy(o).skora); } catch { /* brak danych — jasna karnacja */ }
  pamiec.set(k, i); if (pamiec.size > 4000) pamiec.delete(pamiec.keys().next().value as string);
  return i;
}

/** Cechy twarzy wektorowej 2D wyprowadzone z parametrów portretu 3D (ta sama osoba w 2D i 3D). */
export interface CechyWektorowe {
  /** indeks palety SKORY 0–7 */ skora: number;
  /** kolor włosów „#rrggbb” z siwizną (jak na portrecie 3D) */ wlosy: string;
  /** styl fryzury twarzy wektorowej 0–7 (Twarz.tsx: 0 krótkie, 1 maszynka, 2 krótkie z przedziałkiem, 3 ogolona, 4 loki/afro, 5 długie/dredy, 6 zaczesane, 7 irokez) */ styl: number;
  /** zarost 2D: 0 gładko, 1 kilkudniowy, 2 broda, 3 wąsy + zarost */ zarost: number;
  /** łysienie (zakola/łysina jak na portrecie 3D) */ lysienie: boolean;
  /** kolor oczu „#rrggbb” */ oczy: string;
}

const hex = (c: readonly number[]) => "#" + c.slice(0, 3).map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");
/** Kod fryzury 3D (ParametryTwarzy.fryzura) → styl twarzy wektorowej. */
export function stylWektorowy(f: number): number {
  return ({ 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 5, 7: 6, 10: 5, 11: 5, 12: 5, 13: 6, 14: 4, 15: 6, 16: 5 } as Record<number, number>)[f] ?? 0;
}
/** Zarost 3D (0–6) → zarost twarzy wektorowej (0–3). */
export function zarostWektorowy(z: number): number { return z <= 0 ? 0 : z === 1 ? 1 : z <= 4 ? 2 : 3; }
/** Czysta funkcja: parametry 3D → cechy 2D (testowalna w node). */
export function cechyZParametrow(p: ParametryTwarzy): CechyWektorowe {
  const siw = Math.max(0, Math.min(1, p.siwizna ?? 0)), w = p.wlosy;
  const wl = [w[0] + (0.72 - w[0]) * siw, w[1] + (0.71 - w[1]) * siw, w[2] + (0.69 - w[2]) * siw];
  const lysienie = p.lysina > 0.3 || p.zakola > 0.6;
  // portret 3D bez kart włosów (fryzura3d null: zakola, maszynka) pokazuje włosy tylko malowane na skórze — w 2D krótko przy skórze
  let styl = stylWektorowy(p.fryzura);
  if (!lysienie && p.fryzura < 10 && p.fryzura3d == null && styl !== 3) styl = 1;
  return { skora: indeksKarnacji(p.skora), wlosy: hex(wl), styl, zarost: zarostWektorowy(p.zarost), lysienie, oczy: hex(p.oczy) };
}
const pamiecW = new Map<string, CechyWektorowe | null>();
/** Cechy twarzy wektorowej osoby (pamięć podręczna, jak indeksSkoryOsoby). null — błąd parametrów (zostaje stary rysunek z hasza). */
export function cechyWektoroweOsoby(o: OsobaTwarzy): CechyWektorowe | null {
  const k = klucz(o);
  if (pamiecW.has(k)) return pamiecW.get(k)!;
  let c: CechyWektorowe | null = null;
  try { c = cechyZParametrow(parametryTwarzy(o)); } catch { c = null; }
  pamiecW.set(k, c); if (pamiecW.size > 4000) pamiecW.delete(pamiecW.keys().next().value as string);
  return c;
}
