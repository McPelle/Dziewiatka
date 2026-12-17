// Łatka 1.19 C — kamizelka GPS pod koszulką: kto ją nosi i jak ją widać w scenach 3D (szatnia, trening, mecz). Czysta logika.
// Poziom monitoringu klubu liczy wspólny trening (generatorTreningu/obciazenia: poziomMonitoringu) — ten sam w obu karierach
// i w kadrach (kadra korzysta z systemu związku: poziom 3). Wygląd i opis — engine/szatnia/gps.ts (KAMIZELKA_GPS).
//
// Realia (bez źródeł w grze): elektroniczne systemy śledzenia zawodników są dozwolone także w meczu (IFAB, Przepis 4.5 —
// urządzenie nie może być niebezpieczne i musi spełniać normy); kamizelka kompresyjna z kieszonką na moduł między łopatkami,
// pod koszulką widać niewielkie wybrzuszenie. Po zajęciach moduły wracają do skrzyni ładującej w szatni.
import { h32 } from "./wspolne";

export type ScenaGps = "trening" | "mecz" | "szatnia";
export interface KamizelkaGps {
  nosi: boolean;
  /** jak ją widać: „pod” — wybrzuszenie modułu na plecach pod koszulką; „naWierzchu” — sama kamizelka (szatnia, przebieranie) */
  widok: "pod" | "naWierzchu" | null;
  /** kolor kamizelki (czarna kompresyjna) */ kolor: string;
}
const u = (k: string) => (h32(k) % 10000) / 10000;

/** Kamizelka GPS osoby w scenie. `poziom` — poziom monitoringu klubu 0–3 (GPS tylko przy 3), `bramkarz` — część bramkarzy trenuje bez niej. */
export function kamizelkaGps(o: { id: string; poziom: 0 | 1 | 2 | 3; scena: ScenaGps; bramkarz?: boolean; szczebel?: number; kadra?: boolean; organizator?: string }): KamizelkaGps {
  const nie: KamizelkaGps = { nosi: false, widok: null, kolor: "#16181c" };
  if (o.poziom < 3) return nie;
  if (o.bramkarz && u(`gpsBr|${o.id}`) < 0.3) return nie; // bramkarz: część trenuje z osobnym systemem / bez kamizelki
  if (o.scena === "mecz") {
    // w meczu: kluby centralne (Ekstraklasa, 1. Liga), puchary UEFA i kadry; niżej moduły tylko na treningu
    const meczowe = o.kadra || o.organizator === "UEFA" || (o.szczebel ?? 9) <= 2;
    return meczowe ? { nosi: true, widok: "pod", kolor: nie.kolor } : nie;
  }
  if (o.scena === "szatnia") return { nosi: true, widok: u(`gpsSz|${o.id}`) < 0.35 ? "naWierzchu" : "pod", kolor: nie.kolor };
  return { nosi: true, widok: "pod", kolor: nie.kolor };
}

/** Skrzynia ładująca moduły w szatni (stoi tylko w klubach z systemem GPS); liczba gniazd zajętych = zawodnicy bez kamizelki w tej chwili. */
export function skrzyniaGps(poziom: 0 | 1 | 2 | 3, kadra: number): { jest: boolean; gniazd: number } {
  return poziom >= 3 ? { jest: true, gniazd: Math.max(20, Math.min(32, Math.ceil(kadra / 4) * 4)) } : { jest: false, gniazd: 0 };
}
