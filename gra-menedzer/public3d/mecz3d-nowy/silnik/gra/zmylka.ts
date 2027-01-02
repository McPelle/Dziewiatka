// UDAWANY STRZAŁ przy rzucie wolnym: wykonawca dobiega, robi pełny zamach i zatrzymuje nogę nad piłką; obrońcy drgną, a on cofa się o krok i uderza naprawdę. Zmylenie przy wolnym jest dozwolone
// (Beach Soccer Laws 2024/25, art. 13; tak samo IFAB 13 i FIFA Futsal 13), ale cały rzut i tak musi się zmieścić w czterech sekundach od sygnału sędziego.
import { planTriku } from "../ruch/triki";
import { Los } from "../ruch/skladacz";
import { H, um } from "./model";
import type { StanMeczu, Wzn, Zaw } from "./stan";

/** Jak często tak robi: częściej dobry technicznie, tylko przy strzale. MODEL (realia: 1–3 razy w meczu plażowym). */ const ILE = 0.14;
/** Przed rozbiegiem: czy tym razem będzie udawał. Zapisuje decyzję przy wznowieniu: 0 — nie, 1 — tak, 2 — właśnie udaje, 3 — już udawał. */
export function czyZmylka(g: StanMeczu, w: Wzn): boolean {
  if (w.zmylka === undefined) w.zmylka = new Los(`zmyłka|${w.kto.id}|${g.nrDotk}|${Math.round(w.od * 10)}`).szansa((ILE * (0.4 + 1.2 * um(w.kto.u.tech)) * ((globalThis as { __zmylka?: number }).__zmylka ?? 1))) ? 1 : 0; return w.zmylka > 0;
}
/** Dobiegł do piłki: zaczyna zamach bez kopnięcia. `ax, az` — kierunek rozbiegu. */
export function udaje(z: Zaw, w: Wzn, ax: number, az: number, lewa: boolean): void {
  const c = z.c, v = Math.max(1.6, H(c.v[0], c.v[1])), P = planTriku("zmylkaWolny", v, lewa ? -1 : 1, 1.02, new Los(`zmyłka|${z.id}|${Math.round(c.p[0] * 50)}`)); c.h = [ax, az]; w.zmylka = 2; z.a = { r: "zwod", t: 0, koniec: P.T, s: 1, dx: ax, dz: az, plan: P, hx: ax, hz: az };
}
