// RZUT Z AUTU na dużym boisku: rywal, który z przepisowych 2 m macha rękami i podskakuje przed rzucającym, i zły wrzut w niższych ligach (noga w górze, piłka nie zza głowy), po którym wrzuca rywal.
// Przepisy Gry IFAB, art. 15. Jak często: MODEL (im niższa liga, tym częściej zły wrzut; w ekstraklasie prawie nigdy). Piłki gracza nikt w ten sposób nie zabiera.
import { wyskok } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { Los } from "../ruch/skladacz";
import { H, znak, type P2, type Strona } from "./model";
import type { StanMeczu, Zaw } from "./stan";

export interface ZlyWrzut { kto: Zaw; sd: Strona; x: number; z: number; t: number }
/** Kto przeszkadza przy tym wrzucie: wybrany raz, najbliższy obrońca; częściej pod jego własną bramką. */
export function przeszkadza(g: StanMeczu, pola: Zaw[], k: number, bx: number, bz: number): Zaw | null {
  const nr = g.nrDotk; if (g.zastawia?.nr === nr) return g.zastawia.z; const los = new Los(`${nr}|przy aucie|${Math.round(bx)}`); let z: Zaw | null = null, d0 = 13; if (los.szansa(bx * k < 0 ? 0.5 : 0.2)) for (const q of pola) { const d = H(q.c.p[0] - bx, q.c.p[1] - bz); if (d < d0 && !q.poza && !q.a && q !== g.ster) { d0 = d; z = q; } } g.zastawia = { nr, z, skok: false }; return z;
}
/** 2 m od miejsca wrzutu, trochę od strony własnej bramki */ export const przedRzucajacym = (k: number, bx: number, bz: number): P2 => [bx - k * 0.7, bz - znak(bz) * 2.2];
/** Podskok w chwili, gdy piłka opuszcza dłonie. Co krok. */
export function krokPrzyAucie(g: StanMeczu): void {
  const q = g.zastawia, w = g.wzn; if (q?.z && !q.skok && w?.typ === "aut" && w.kto.a?.r === "kop" && w.kto.a.rekami === "aut" && w.kto.a.kontakt - w.kto.a.t < 0.2) { q.skok = true; if (!q.z.a && H(q.z.c.p[0] - w.x, q.z.c.p[1] - w.z) < 3.4) wyskok(q.z.c, q.z.u.skocz, 1.9); }
  const y = g.zlyAut; if (!y || g.t < y.t) return; g.zlyAut = null; if (g.faza !== "gra") return; const r = (1 - y.sd) as Strona; g.zd.push({ r: "zlyWrzut", kto: y.kto }, { r: "gwizdek" }, { r: "aut", sd: r, strzelec: null }); g.przerwa("aut", r, y.x, y.z, 1.6);
}
