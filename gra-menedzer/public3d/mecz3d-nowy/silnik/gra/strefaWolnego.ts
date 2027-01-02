// PLAŻA: WOLNY Z WŁASNEJ POŁOWY ALBO ZE ŚRODKA (Beach Soccer Laws of the Game 2024/25, Przepis 13.3–13.5).
// Między piłką a chorągiewkami rożnymi po stronie broniących nie stoi nikt poza ich bramkarzem. Lecącą tam piłkę może dotknąć tylko on — dopóki nie spadnie na piasek, nie trafi w słupek, poprzeczkę albo bramkarza i nie opuści tej strefy.
// Kto dotknie za wcześnie: broniący — wolny z tego miejsca, a we własnym polu karnym rzut karny; kolega strzelca — wolny z tego miejsca na połowie rywali, na własnej połowie ze środka. Bez kartki.
import { R } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { HX, HZ, kl, type P2, type Strona } from "./model";
import type { StanMeczu, Zaw } from "./stan";

export interface StrefaWolnego { /** kto wykonuje */ sd: Strona; x: number; z: number; /** kierunek ataku wykonujących */ k: number; t: number }
/** MODEL: SI się zapomina i gra lecącą piłkę (na jedną okazję) */ const ZAPOMNI = 0.03;
/** Czy ten wolny ma wolną strefę: z własnej połowy albo ze środka. */
export const zeStrefa = (x: number, k: number): boolean => x * k < 0.3;
/** Brzegi strefy na wysokości `px`: od strony −z i +z; null — za piłką albo za linią bramkową. */
function brzegi(q: { x: number; z: number; k: number }, px: number): P2 | null { const t = ((px - q.x) * q.k) / (HX - q.x * q.k); return t <= 0 || t > 1.02 ? null : [q.z + (-HZ - q.z) * t, q.z + (HZ - q.z) * t]; }
/** Czy punkt leży między piłką a chorągiewkami; `zapas` [m] poszerza strefę na boki. */
export function wStrefie(q: { x: number; z: number; k: number }, px: number, pz: number, zapas = 0): boolean { const b = brzegi(q, px); return !!b && pz > b[0] - zapas && pz < b[1] + zapas; }
/** Miejsce przed piłką, ale z boku strefy (`str` −1 albo 1, `t` 0..1 drogi do linii bramkowej); null — za mało miejsca do linii bocznej. */
export function zBoku(q: { x: number; z: number; k: number }, str: -1 | 1, t: number, zapas: number): P2 | null { const px = q.x + q.k * (HX - q.x * q.k) * t, b = brzegi(q, px)!, y = (str < 0 ? b[0] : b[1]) + str * zapas; return Math.abs(y) > HZ - 0.7 ? null : [px, y]; }

const broniBr = (g: StanMeczu, z: Zaw): boolean => z.br && z.sd !== g.strefa!.sd;
const los01 = (a: number, b: number): number => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Piłka leci nad wolną strefą: ten zawodnik jej nie zagra. SI zapomina się rzadko i nigdy we własnym polu karnym; graczowi gra pomaga zawsze. */
export function czekaNaPiasek(g: StanMeczu, z: Zaw): boolean { return !!g.strefa && !broniBr(g, z) && (g.palec(z) || g.wPolu(z.c.p[0], z.c.p[1], z.sd) || los01(g.nrDotk, z.c.p[0] > 0 ? z.wzrost : -z.wzrost) >= ZAPOMNI); }
/** Co krok silnika: czy ograniczenie jeszcze trwa. */
export function krokStrefy(g: StanMeczu): void {
  const q = g.strefa!, b = g.b; if (g.faza !== "gra" || g.zd.some((e) => e.r === "slupek")) { g.strefa = null; return; } if (g.t - q.t < 0.05) return;
  const dx = (b.p[0] - q.x) * q.k; if (b.ziemia || b.p[1] < R + 0.012 || dx < -0.3 || (dx < 0.7 ? Math.abs(b.p[2] - q.z) > 1 : !wStrefie(q, b.p[0], b.p[2], 0.1))) g.strefa = null;
}
/** Ktoś dotknął piłki (woła `dotknal`, zanim zapisze dotknięcie). */
export function dotknietaWStrefie(g: StanMeczu, z: Zaw): void { const q = g.strefa!; if (g.t - q.t > 0.05 && !broniBr(g, z)) g.zleStrefa = { z, sd: q.sd }; g.strefa = null; }
/** Gwizdek za dotknięcie lecącej piłki. Woła `krokPrzepisow`. */
export function gwizdekStrefy(g: StanMeczu): boolean {
  const q = g.zleStrefa; g.zleStrefa = null; if (!q || g.faza !== "gra") return false; const z = q.z, r = (1 - z.sd) as Strona, [bx, , by] = g.b.p, o = g.najblizszy(bx, by, r).z ?? g.na(r)[0]; if (!o) return false;
  const broni = z.sd !== q.sd, karny = broni && g.wPolu(bx, by, z.sd), srodek = !broni && bx * g.dr[z.sd].kier <= 0, x = karny ? -g.dr[z.sd].kier * (HX - 9) : srodek ? 0 : kl(bx, -HX + 0.6, HX - 0.6), y = karny || srodek ? 0 : kl(by, -HZ + 0.6, HZ - 0.6);
  g.licz("~piłka z wolnego dotknięta w locie"); g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: 0, karny, x, z: y, rodzaj: "strefa", ...(srodek ? { zeSrodka: true } : {}) }, { r: "gwizdek" }); g.przerwa(karny ? "karny" : "wolny", r, x, y, 1.7); return true;
}
