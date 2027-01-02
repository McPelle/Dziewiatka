// PRZEWROTKA I NOŻYCE A RYWALE. Plaża (Beach Soccer Laws, art. 12): kto zaczął przewrotkę, tego nie wolno ruszyć ani dotknąć piłki, którą bierze; obrońcy stają, cofają się albo skaczą prosto w górę. Kto mimo to wejdzie, powoduje wolny albo karny.
// Trawa i hala (IFAB art. 12, Przepisy Gry w Futsal art. 12): wolno, dopóki noga nikomu nie zagraża; tuż przy głowie rywala to niebezpieczna gra i rzut wolny pośredni. Dlatego prawie nikt nie próbuje w tłoku. Jak często ktoś się spóźni: MODEL.
import { obrocKu, wyskok } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { H, kl, um } from "./model";
import type { StanMeczu, Zaw } from "./stan";

type Zachowanie = "stoi" | "cofa" | "skacze" | "wchodzi"; const role = new WeakMap<object, Map<string, Zachowanie>>();
/** ile metrów wokół bijącego jest jego */ const CHRONI = 2.1, DOTYK = 0.62, GROZI = 0.95;
export const robiPrzewrotke = (z: Zaw): boolean => z.a?.r === "kop" && z.a.plan?.styl === "przewrotka" && !z.a.zrobione;
/** Plaża, co krok przed ruchem ciał: co robią rywale obok bijącego przewrotkę. */
export function chronPrzewrotke(g: StanMeczu & { faul(z: Zaw, o: Zaw, zTylu?: boolean): void }): void {
  for (const z of g.zaw) { if (z.poza || !robiPrzewrotke(z) || z.a!.r !== "kop") continue; const a = z.a!, zost = (a as { kontakt: number }).kontakt - a.t; let R = role.get(a); if (!R) role.set(a, (R = new Map()));
    for (const q of g.dr[1 - z.sd].z) { if (q.poza || q.br || (q.a && q.a.r !== "glowka")) continue; const c = q.c, x = c.p[0] - z.c.p[0], y = c.p[1] - z.c.p[1], d = H(x, y); if (d > CHRONI + 0.9) continue; const gracz = g.czl === q.sd && q === g.ster, v = d > 0.05 ? -(c.v[0] * x + c.v[1] * y) / d : 0;
      if (d < DOTYK && zost > -0.1 && v > 0.7 && g.faza === "gra") { g.licz("~przewrotka zablokowana ciałem"); g.faul(q, z); return; } if (gracz) continue; let co = R.get(q.id); if (!co) { const n = g.los.n(); R.set(q.id, (co = n < 0.035 + 0.05 * um(q.u.agr) ? "wchodzi" : n < 0.4 ? "skacze" : n < 0.72 ? "stoi" : "cofa")); } if (q.a) { if (q.a.r === "glowka" && co !== "wchodzi" && d < 1.2) q.a = null; continue; }
      if (co === "wchodzi") { if (d < 2.4) { c.cel = [z.c.p[0], z.c.p[1]]; c.celV = Math.max(c.celV, 3.4); } continue; } if (d > CHRONI) { c.celV = Math.min(c.celV, 1.8); } else if (co === "cofa") { c.cel = [c.p[0] + (x / (d || 1)) * 1.4, c.p[1] + (y / (d || 1)) * 1.4]; c.celV = 1.7; } else { c.celV = 0; if (co === "skacze" && zost < 0.2 && zost > 0.02 && c.y <= 0 && c.vy <= 0 && d > 0.8) { wyskok(c, q.u.skocz, 2.5); g.zd.push({ r: "wyskok", kto: q }); } }
      if (d > 0.3) obrocKu(c, -x / d, -y / d, kl(0.14, 0, 1)); } }
}
/** Trawa i hala: czyja głowa jest tuż przy zamachu w chwili uderzenia (od strony, w którą idzie noga). */
export function grozna(g: StanMeczu, z: Zaw): Zaw | null { const b = g.b.p; if (b[1] < 1.15) return null; for (const q of g.dr[1 - z.sd].z) if (!q.poza && !(q.a && /^(upadek|wslizg|parada)$/.test(q.a.r)) && H(q.c.p[0] - b[0], q.c.p[1] - b[2]) < GROZI) return q; return null; }
/** Trawa i hala: czy jest dość miejsca, żeby w ogóle próbować. */
export const wolnoProbowac = (g: StanMeczu, z: Zaw): boolean => { for (const q of g.dr[1 - z.sd].z) if (!q.poza && H(q.c.p[0] - z.c.p[0], q.c.p[1] - z.c.p[1]) < 1.7) return g.los.szansa(0.12); return true; };
