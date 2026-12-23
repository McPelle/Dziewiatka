// Taktyka zespołu (sesja 6) — jeden plan drużyny na mecz (instrukcje P31, krycie indywidualne, SFG P32, zgranie P38)
// dla KAŻDEGO klubu tą samą drogą: klub gracza — z jego ustawień (gracz w karierze menedżera, trener AI/AUTO w karierze
// zawodnika: ten sam s.taktyka), klub AI — dobór tymi samymi regułami co asystent AUTO. Efekt liczy jedna funkcja
// (`efektPlanu`) dla obu silników (mecz.ts — symulacja, meczNaZywo.ts — mecz na żywo / tła).
import { jakoscWykonania, poziomOpcji } from "../taktyka";
import type { StanGry, Zawodnik } from "../types";
import { detale, IDX } from "../umiejetnosci";
import { dobierzInstrukcje, efektInstrukcji, KODY_ZESPOLU } from "./instrukcje";
import { efektSfg, planSfgAuto, planSfgGracza } from "./sfg";
import { zgranieInstrukcji } from "./znajomosc";
import type { EfektZespolu, PlanZespolu } from "./typy";

/** Poziom narzędzi trenera klubu 1–3: klub gracza — poziomOpcji (licencja + sztab), klub AI — licencja trenera klubu
 *  (Klub.trenerLicencja), a bez niej typowa dla szczebla (model gry: centralne ligi — pełne, regionalne — rozszerzone). */
export function narzedziaKlubu(s: StanGry, klubId: string): 1 | 2 | 3 {
  if (klubId === s.mojKlub) return poziomOpcji(s);
  const k = s.kluby[klubId]; const lic = k?.trenerLicencja ?? ((k?.poziom ?? 9) <= 3 ? "A" : (k?.poziom ?? 9) <= 6 ? "B" : "C");
  return lic === "PRO" || lic === "A" ? 3 : lic === "B" ? 2 : 1;
}

/** Jakość wykonania 0,3–1: klub gracza — jakoscWykonania (bez zmian); AI — ta sama postać wzoru z licencją trenera klubu. */
export function jakoscKlubu(s: StanGry, klubId: string, xi: Zawodnik[]): number {
  if (klubId === s.mojKlub) return jakoscWykonania(s, xi);
  const k = s.kluby[klubId];
  const lic = ({ C: 0.55, B: 0.66, A: 0.76, PRO: 0.84 } as const)[k?.trenerLicencja ?? ((k?.poziom ?? 9) <= 3 ? "A" : (k?.poziom ?? 9) <= 6 ? "B" : "C")];
  const ment = xi.length ? (xi.reduce((a, z) => { const d = detale(z); return a + (d[IDX.zesp] + d[IDX.dec] + d[IDX.konc]) / 3; }, 0) / xi.length - 50) / 160 : 0;
  return Math.max(0.3, Math.min(1, lic + ment));
}

/** Plan drużyny na mecz (deterministyczny; bez losowania). */
export function planZespolu(s: StanGry, klubId: string, xi: Zawodnik[], rywalXi: Zawodnik[]): PlanZespolu {
  const jakosc = jakoscKlubu(s, klubId, xi), zgranie = zgranieInstrukcji(s, klubId);
  if (klubId === s.mojKlub && s.taktyka) {
    const P = poziomOpcji(s);
    const instr: Record<string, string[]> = {};
    if (P >= 2) for (const z of xi) { const k = (s.taktyka.instrukcjeZaw?.[z.id] ?? []).filter((x) => KODY_ZESPOLU.has(x)); if (k.length) instr[z.id] = k; }
    const kryj = P >= 3 ? { ...(s.taktyka.zespol?.kryj ?? {}) } : {};
    return { klubId, instr, kryj, sfg: planSfgGracza(s, xi, rywalXi), jakosc, zgranie };
  }
  const n = narzedziaKlubu(s, klubId);
  const { instr, kryj } = dobierzInstrukcje(xi, rywalXi, n);
  return { klubId, instr, kryj, sfg: planSfgAuto(s, xi, rywalXi, s.kluby[klubId]?.poziom ?? 6), jakosc, zgranie };
}

/** Efekt planu A przeciw planowi B (mnożniki ≈1; to samo w obu silnikach). */
export function efektPlanu(A: PlanZespolu, B: PlanZespolu, xiA: Zawodnik[], xiB: Zawodnik[]): EfektZespolu {
  const J = A.jakosc * (0.6 + 0.4 * A.zgranie);
  const ins = efektInstrukcji(xiA, xiB, A.instr, A.kryj, J, A.sfg.auty.dlugie);
  const sf = efektSfg(A.sfg, B.sfg, J);
  return { atak: ins.atak, przeciek: ins.przeciek, kartki: ins.kartki, zmeczenie: ins.zmeczenie, rozny: ins.rozny * sf.rozny, wolny: sf.wolny, waga: ins.waga, opis: [...ins.opis, ...sf.opis] };
}
