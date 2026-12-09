// Przygotowanie do meczu z tygodnia treningowego → mnożniki w silniku meczu (mecz.ts): przećwiczone stałe fragmenty
// (rożne, wolne, obrona SFG), przygotowanie pod rywala (wideo, gra 11 na 11 pod jego ustawienie) i świeżość
// wyjściowej jedenastki (wellness, ACWR — przetrenowani grają słabiej). Moduł CZYSTY (tylko stan) — bez cykli importów.
// Punkt odniesienia = typowy tydzień szczebla (domyślny mikrocykl sztabu daje ≈ 1,00): więcej pracy → lekka przewaga,
// zaniedbanie → lekka strata. Zakres celowo wąski (±3–4%) — trening nie wygrywa meczów sam.
import type { StanGry } from "../types";
import { acwr, stanTreninguOdczyt } from "./stan";

/** Typowe minuty tygodnia wg szczebla (domyślny mikrocykl — scripts/trening/balans.ts). */
export function bazaPrzygotowania(poziom: number): { sfg: number; rywal: number; well: number } {
  // średnie z balans.ts (domyślny mikrocykl, 3 kluby × 2 sezony): Ekstraklasa SFG ~18′ / rywal ~30′, III liga ~12′ / ~15′,
  // B klasa ~10′ / 0′; wellness typowy 72 / 67 / 65.
  return poziom <= 3 ? { sfg: 18, rywal: 30, well: 72 } : poziom <= 5 ? { sfg: 12, rywal: 15, well: 67 } : { sfg: 10, rywal: 0, well: 65 };
}

export interface Przygotowanie { atak: number; obrona: number; sfg: number; opis: string[] }
const klamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Mnożniki meczowe Twojej drużyny (atak: × szansa gola; obrona: × szansa gola rywala; sfg: skuteczność SFG). */
export function przygotowanieMeczu(s: StanGry): Przygotowanie {
  const st = stanTreninguOdczyt(s);
  const neutral: Przygotowanie = { atak: 1, obrona: 1, sfg: 1, opis: [] };
  if (!st || !st.tydz.sesje) return neutral;
  const poz = s.kluby[s.mojKlub]?.poziom ?? 9;
  const b = bazaPrzygotowania(poz);
  const t = st.tydz;
  const opis: string[] = [];
  const sfgF = klamp((t.sfg - b.sfg) / (b.sfg + 30), -0.6, 1);
  const rywF = klamp((t.rywal - b.rywal) / (b.rywal + 30), -0.5, 1);
  // świeżość wyjściowej jedenastki
  const xi = (s.taktyka?.sklad ?? []).filter((id) => st.obc[id]);
  let sw = 0;
  if (xi.length) {
    const w = xi.reduce((a, id) => a + st.obc[id].w, 0) / xi.length;
    const prz = xi.filter((id) => acwr(st.obc[id]) > 1.5).length / xi.length;
    sw = klamp((w - b.well) / 30 * 0.01 - prz * 0.04, -0.03, 0.012);
    if (prz >= 0.25) opis.push("część podstawowej jedenastki jest przeciążona");
    else if (w >= b.well + 7) opis.push("zawodnicy świeży i wypoczęci");
  }
  if (sfgF >= 0.4) opis.push("stałe fragmenty dobrze przećwiczone"); else if (sfgF <= -0.4) opis.push("mało czasu na stałe fragmenty");
  if (rywF >= 0.4) opis.push("drużyna dobrze przygotowana pod rywala"); else if (rywF <= -0.4 && poz <= 5) opis.push("słabe rozpoznanie rywala");
  const atak = klamp(1 + 0.012 * sfgF + 0.006 * rywF + sw, 0.95, 1.04);
  const obrona = klamp(1 - 0.008 * sfgF - 0.015 * rywF - sw * 0.8, 0.96, 1.05);
  const sfgSztab = s.personel?.klubId === s.mojKlub ? s.personel.efekty?.sfg ?? 0 : 0; // generatorSztabu (#1153): trener SFG i zadania asystentów — cache bez importu
  return { atak, obrona, sfg: klamp((1 + 0.15 * sfgF) * (1 + sfgSztab), 0.9, 1.25), opis };
}

/** Skuteczność stałych fragmentów (mnożnik szansy gola z rożnego/wolnego) — hak dla silnika meczu na żywo i realizmu. */
export function skutecznoscSfg(s: StanGry, klubId: string): number {
  return klubId === s.mojKlub ? przygotowanieMeczu(s).sfg : 1;
}
