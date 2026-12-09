// OTOCZENIE MECZU 3D — ławka wg szczebla (czysty moduł). Nakłada się na generator ubioru (engine/generatorUbioru.wierzchRezerwowego):
//  • ligi centralne i regionalne — klubowe parki/kurtki/bluzy z herbem, tak jak w generatorze;
//  • A/B/C klasa — rezerwowi siedzą we WŁASNYCH kurtkach (ciemne, sportowe, czasem w barwach), bez herbu, i ubierają się
//    już przy chłodnym dniu (siedzą na otwartej drewnianej ławce, często bez wiaty); w upale — sama koszulka meczowa.
import type { Wierzch } from "../../../engine/generatorUbioru";
import type { PlanOtoczenia } from "./plan";

const KURTKI_WLASNE = ["#1b1e24", "#23262d", "#2d3340", "#1d2a3f", "#3a3f47", "#263b2a", "#4a1f24", "#11161f", "#5a5f66", "#2a2a2a"];
const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Wierzch rezerwowego na ławce wg szczebla. `w` — wynik generatora ubioru (null = sama koszulka), `temp` — temperatura meczu. */
export function wierzchLawki(w: Wierzch | null, plan: PlanOtoczenia, idZawodnika: string, temp: number, barwy?: [string, string]): Wierzch | null {
  if (!plan.lawka.kurtkiWlasne) return w;
  if (temp >= 24) return w; // upał — sama koszulka
  const h = h32("lawka:" + idZawodnika);
  if (!w && temp >= plan.lawka.progKurtki) return null;
  const wBarwach = barwy && h % 5 === 0; // co piąty w kurtce w barwach klubu (kupionej w sklepiku albo z dawnych lat)
  const kolor = wBarwach ? barwy[0] : KURTKI_WLASNE[h % KURTKI_WLASNE.length];
  const rodzaj: Wierzch["rodzaj"] = temp < 6 ? ((h >> 3) % 3 === 0 ? "parka" : "kurtka") : w?.rodzaj === "przeciwdeszczowa" ? "przeciwdeszczowa" : (h >> 3) % 4 === 0 ? "bluza" : "kurtka";
  return { rodzaj, kolor, dodatek: (h >> 5) % 3 === 0 ? "#d8d8d8" : "#111111", herb: !!wBarwach && (h >> 7) % 2 === 0, dlugi: rodzaj === "parka", rekaw: "dlugi" };
}
