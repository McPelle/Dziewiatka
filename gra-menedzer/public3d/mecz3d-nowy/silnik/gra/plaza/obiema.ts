// WOLNY PODRZUCONY OBIEMA STOPAMI (plaża): wykonawca staje nad piłką, ściska ją stopami i podrzuca koledze obok, a ten uderza z powietrza. Podbicie obiema stopami naraz jest dozwolone, a wykonawca nie dotyka piłki
// drugi raz, dopóki nie dotknie jej ktoś inny (Beach Soccer Laws 2024/25, art. 13). Na połowie rywali koledzy stoją za piłką i 5 m od niej, więc tak gra się tylko ze środka i z własnej połowy.
import { Los } from "../../ruch/skladacz";
import { planTriku, wysPodbicia } from "../../ruch/triki";
import { pilkaWTriku } from "../../ruch/zwody";
import { R } from "../../../../../src/ui/mecz3d/rdzen/pilka";
import { H, um } from "../model";
import { uderz } from "./mechanika";
import type { GraPlazy } from "./gra";
import type { Akcja, Zaw } from "../stan";

type Podrzut = Extract<Akcja, { r: "zwod" }>;
/** Jak często drużyna tak gra, gdy może. MODEL (realia: 1–2 razy w meczu). */ const ILE = 0.16;
/** Przy ustawianiu wolnego: czy tym razem będzie podrzut. Gracz prowadzący drużynę zawsze uderza sam. */
export function chceObiema(g: GraPlazy, sd: 0 | 1, kto: Zaw, x: number): boolean {
  return !g.scen && !g.seria && g.czl !== sd && !kto.br && x * g.dr[sd].kier < 0.6 && new Los(`obiema|${kto.id}|${g.nrDotk}|${Math.round(g.t)}`).szansa(ILE * (0.5 + um(kto.u.tech)) * ((globalThis as { __obiema?: number }).__obiema ?? 1));
}
/** Dochodzi na właściwą odległość (piłka ma być dokładnie między stopami) i zaczyna podrzut do najbliższego kolegi. Zwraca false, gdy nie ma do kogo — wtedy zwykłe rozegranie. */
export function podrzuca(g: GraPlazy, z: Zaw): boolean {
  const w = g.wzn!, c = z.c, k = g.dr[z.sd].kier, m = g.dr[z.sd].z.filter((q) => q !== z && !q.poza && !q.br && q.stun <= 0).sort((a, b) => g.odl(a, w.x, w.z) - g.odl(b, w.x, w.z))[0]; if (!m || g.odl(m, w.x, w.z) > 3.6) return false;
  const P = planTriku("obiema", 0, z.lewa ? -1 : 1, 0.95, new Los(`podrzut|${z.id}|${Math.round(w.od * 10)}`)), chwyt = P.pilka[1], hx = k, hz = 0, sx = w.x - hz * chwyt[1] - hx * chwyt[2], sz = w.z + hx * chwyt[1] - hz * chwyt[2], d = H(sx - c.p[0], sz - c.p[1]);
  if (d > 0.05 && g.t - w.od < 3) { g.idz(z, sx, sz, d > 0.4 ? 1.6 : 0.5, 0.35); g.patrz(z, 0.25); return true; }
  c.h = [hx, hz]; c.celV = 0; P.pilka[0] = [0, chwyt[1], chwyt[2]]; /* do chwytu stopami piłka leży nieruchomo */ g.licz("~wolny obiema stopami");
  z.a = { r: "zwod", t: 0, koniec: P.T, s: 1, dx: hx, dz: hz, plan: P, hx, hz, podaje: { typ: "gora", cel: [m.c.p[0], 0.95, m.c.p[1]], odbiorca: m.id, sila: 0.2, naStrzal: true } }; return true;
}
/** Co krok podrzutu: piłka leży, potem idzie w górę razem ze stopami, a w chwili odlotu leci do kolegi, który ma strzelać z powietrza. */
export function krokPodrzutu(g: GraPlazy, z: Zaw, a: Podrzut, dt: number): void {
  const P = a.plan!, b = g.b; if (!a.podaje) return; if (a.t < P.lot!.t) { pilkaWTriku(g, z, a, dt); b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt; b.p[1] = wysPodbicia(P, a.t) ?? R; b.v = [0, 0, 0]; return; }
  const p = a.podaje; a.podaje = undefined; uderz(g, z, p);
}
