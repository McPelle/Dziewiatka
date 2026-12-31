// 2.3.0 UBIÓR (G123): co zawodnik ma pod koszulką, gdy zdejmie ją po meczu — stałe dla osoby (DNA), zależne od szczebla i pogody. Czysta logika; wygląd: ui/three/podKoszulka3d.
// WZÓR: Zidane i Figo po półfinale MŚ 2006 — obaj z gołym torsem (si.com, wymiana koszulek); kamizelka GPS „krótki top” z modułem między łopatkami i koszulka bez rękawów z tą samą kieszenią (goal.com,
// one.catapultsports.com, uk.shop.statsports.com); szara warstwa spodnia J. Bellinghama po meczu MŚ 2026 (bolavip.com). PRZEPISY: IFAB, Przepis 4 — podkoszulek w kolorze rękawa dotyczy tego, co WIDAĆ w meczu, więc
// widoczne termo zostaje dokładnie takie samo, a reszta ujawnia się dopiero po zdjęciu koszulki. MODEL: udziały wariantów na szczeblach i w mrozie (brak źródła z liczbami).
import { h32 } from "./wspolne";
export type RodzajPod = "termo" | "kompresyjna" | "bezRekawow" | "kamizelkaGps" | "podkoszulek" | "nic";
export interface PodKoszulka { rodzaj: RodzajPod; kolor: string }
/** Udziały [%]: szczebel centralny (Ekstraklasa, 1. Liga, puchary, kadry) / 2.–3. liga / niżej. */
export const UDZIALY_POD: Record<"centralny" | "srodek" | "nizej", [Exclude<RodzajPod, "termo">, number][]> = {
  centralny: [["kamizelkaGps", 28], ["bezRekawow", 17], ["kompresyjna", 17], ["podkoszulek", 12], ["nic", 26]],
  srodek: [["kamizelkaGps", 10], ["bezRekawow", 14], ["kompresyjna", 18], ["podkoszulek", 24], ["nic", 34]],
  nizej: [["bezRekawow", 8], ["kompresyjna", 10], ["podkoszulek", 40], ["nic", 42]],
};
const u = (k: string) => (h32(k) % 10000) / 100;
/** `termo` — kolor widocznego termo; `dlugi` — długi rękaw koszulki (rękaw warstwy spodniej w jej barwie); `kobieta` — nigdy bez warstwy. */
export function podKoszulka(o: { dna: number; poziom?: number; temp?: number; termo?: string; dlugi?: boolean; koszulka: string; kobieta?: boolean }): PodKoszulka {
  if (o.termo) return { rodzaj: "termo", kolor: o.termo };
  if (o.dlugi) return { rodzaj: "termo", kolor: o.koszulka };
  const sz = (o.poziom ?? 1) <= 2 ? "centralny" : (o.poziom ?? 1) <= 4 ? "srodek" : "nizej", mroz = (o.temp ?? 15) < 6, k = `pod|${o.dna >>> 0}`;
  let L = UDZIALY_POD[sz].map(([r, w]) => [r, mroz && r === "nic" ? w * 0.4 : mroz && r === "kompresyjna" ? w * 2 : w] as [Exclude<RodzajPod, "termo">, number]); if (o.kobieta) L = L.filter(([r]) => r !== "nic");
  let x = (u(k) / 100) * L.reduce((s, [, w]) => s + w, 0), rodzaj = L[L.length - 1][0]; for (const [r, w] of L) { if (x < w) { rodzaj = r; break; } x -= w; }
  const q = u(k + "|k"), z = <T,>(...a: [number, T][]): T => { let s = 0; for (const [w, v] of a) { s += w; if (q < s) return v; } return a[a.length - 1][1]; };
  const kolor = rodzaj === "nic" ? "" : rodzaj === "kamizelkaGps" ? z([56, "#16181c"], [16, "#3a3f49"], [14, "#1d2a47"], [14, "#eceef0"]) : rodzaj === "podkoszulek" ? z([42, "#f3f3f0"], [24, "#a9adb3"], [10, "#1b1d22"], [8, "#1f2c4d"], [8, "#6f2a32"], [8, "#3d5a45"]) : z([34, "#15181e"], [24, "#f1f2f3"], [16, "#8d939b"], [10, "#1d2a47"], [16, o.koszulka]);
  return { rodzaj, kolor };
}
