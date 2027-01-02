// RZUT SĘDZIOWSKI: sędzia idzie na miejsce, w którym gra stanęła, podnosi piłkę z podłoża, czeka wyprostowany, aż wszyscy poza wykonawcą odejdą na przepisową odległość, i upuszcza ją przed siebie. Piłka jest w grze,
// gdy dotknie podłoża: dopiero wtedy wykonawca może zagrać. Tak samo na trawie, w hali i na plaży (Przepisy Gry IFAB, art. 8; Przepisy Gry w Futsal i w Piłkę Nożną Plażową, art. 8: pozostali 4 m, w hali i na plaży 2 m).
// Bez sędziego na boisku (mecz liczony bez obrazu) wznowienie idzie jak dotąd, z piłką leżącą na miejscu. Ile trwa podniesienie i czekanie, z jakiej wysokości spada: MODEL.
import type { IntencjaSedziego } from "../../../../src/engine/aiSedziow3d/typy";
import { R } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { CZAS_REKAMI } from "../ruch/rekami";
import { Los } from "../ruch/skladacz";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { H, type Cialo, type P2 } from "./model";
import { odstepSedziowski } from "./przepisyGry";
import type { StanMeczu, Wzn, Zaw } from "./stan";

type Nast = NonNullable<StanMeczu["nast"]>;

/** ile przed sędzią leży i spada piłka, na jakiej wysokości puszczają ją dłonie [m] */ const PRZED = 0.42, DLONIE = 1.0, G = 9.81;
/** wykonawca czeka tyle od piłki, żeby sędzia miał przed sobą miejsce; podchodzi, gdy piłka spada [m] */ const CZEKA_OD_PILKI = 1.45;
/** jaką część prędkości oddaje podłoże po upuszczeniu piłki */ const ODBIJA = { "11": 0.58, futsal: 0.46, plaza: 0.06 } as const;
interface Plan { nr: number; /** schyla się, dłonie mają piłkę, stoi prosto, wysuwa piłkę przed siebie, puszcza, piłka na podłożu, koniec ruchu [czas gry] */ od: number; ma: number; stoi: number; rusza: number; pusc: number; ziemia: number; koniec: number; /** najpóźniej tak długo czeka, aż inni się odsuną */ granica: number; m: P2; h: P2; lewa: boolean; x: number; z: number; w: Wzn }
interface Od { g: StanMeczu; t: number; sedziowie: Map<string, Cialo>; intencjeSedziow: Map<string, unknown>; przerwy: { prowadzSedziego(id: string, q: { i: IntencjaSedziego; do: number }): void; napis: { tekst: string; od: number; do: number } | null } }
const gladko = (u: number): number => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
/** Wysokość środka piłki `u` sekund po puszczeniu z dłoni: spada, potem coraz niższe odbicia. */
export function poUpuszczeniu(u: number, e: number, h = DLONIE): number { const T = Math.sqrt((2 * (h - R)) / G); if (u < T) return h - (G * u * u) / 2; let t = u - T, v = e * G * T; for (let i = 0; i < 6 && v > 0.3; i++) { const c = (2 * v) / G; if (t < c) return R + v * t - (G * t * t) / 2; t -= c; v *= e; } return R; }

export class RzutSedziego {
  private w: Wzn | null = null; private p: Plan | null = null; private nr = 0; /** miejsce sędziego dla tej przerwy */ private cel: { n: Nast | Wzn; m: P2; h: P2; /** miejsce wykonawcy z ustawienia silnika: tu kopie */ w: P2 | null } | null = null;
  constructor(private readonly dys: "11" | "futsal" | "plaza", /** na jaką odległość odsuwają się pozostali [m] */ private readonly odstep: number) {}
  /** Co krok silnika, po jego ruchu: prowadzi sędziego i piłkę, dopóki nie dotknie podłoża. */
  krok(od: Od, dt: number): void {
    const g = od.g, S = od.sedziowie.get("S"), t = od.t, n = g.faza === "wznowienie" ? null : g.nast, w = g.faza === "wznowienie" && g.wzn?.typ === "sedziowski" ? g.wzn : null; if (!S) return;
    if (n?.typ === "sedziowski") { /* przerwa: dochodzi na miejsce; piłka wraca tam dopiero, gdy on już jest */ const c = this.miejsce(g, n, n.kto, S), d = H(S.p[0] - c.m[0], S.p[1] - c.m[1]), ile = g.tFazy + (d - 0.3) / 4.6 + 0.3; if (d > 0.5 && ile > n.czas && n.czas < 7) n.czas = Math.min(7, ile); /* gra czeka tylko na jego dojście */ this.idzie(od, c, d, [n.x, n.z]); this.odsun(g, n, false); }
    if (w !== this.w) { this.w = w; if (w) this.zacznij(od, w, S); else this.cel = null; }
    if (w) this.odsun(g, w, !this.p || t >= this.p.pusc); const p = this.p; if (!p) return; if (t > p.koniec) { this.p = null; return; } { /* stoi na miejscu, aż skończy; gdy gra już ruszyła, odchodzi dopiero po wyprostowaniu */ const d = H(S.p[0] - p.m[0], S.p[1] - p.m[1]); if (t < p.ziemia + 0.7) od.przerwy.prowadzSedziego("S", { do: t + 0.3, i: { id: "S", zadanie: "rzut sędziowski", ruch: { cel: p.m, v: d > 1.2 ? 3 : d > 0.15 ? 1.2 : 0, patrz: [p.x + p.h[0] * 4, p.z + p.h[1] * 4], chod: d > 0.15 ? "marsz" : "stoi" } } as unknown as IntencjaSedziego }); }
    if (!w) return; if (g.n % 10 === 0 && t < p.ziemia) odstepSedziowski(g);
    /* nie schyla się, dopóki nie dojdzie */ if (t < p.od + dt && H(S.p[0] - p.m[0], S.p[1] - p.m[1]) > 0.22 && g.tFazy < 4) this.przesun(p, w, dt, true);
    /* ktoś stoi jeszcze za blisko: trzyma piłkę, aż odejdzie */ if (t >= p.rusza && t - dt < p.rusza && t < p.granica && g.zaw.some((q) => !q.poza && q !== w.kto && H(q.c.p[0] - p.x, q.c.p[1] - p.z) < this.odstep - 0.35)) this.przesun(p, w, dt, false);
    const b = g.b, k: P2 = [p.m[0] + p.h[0] * 0.33, p.m[1] + p.h[1] * 0.33]; b.v = [0, 0, 0]; b.w = [0, 0, 0];
    if (t < p.ma) b.p = [p.x, R, p.z]; else if (t < p.pusc) { const a = gladko((t - p.ma) / (p.stoi - p.ma)), c = gladko((t - p.rusza) / (p.pusc - p.rusza)), x = p.x + (k[0] - p.x) * a, z = p.z + (k[1] - p.z) * a, y = R + 0.02 + (1.06 - R) * a; b.p = [x + (p.x - x) * c, y + (DLONIE - y) * c, z + (p.z - z) * c]; } else b.p = [p.x, poUpuszczeniu(t - p.pusc, ODBIJA[this.dys]), p.z];
    b.ziemia = b.p[1] < R + 0.01;
  }
  /** Wykonawca czeka krok dalej od piłki, żeby sędzia miał przed sobą miejsce; gdy piłka spada, podchodzi tam, skąd zagra. */
  private odsun(g: StanMeczu, q: Nast | Wzn, blisko: boolean): void { const c = this.cel?.w; if (!c || !q.kto) return; const dx = c[0] - q.x, dz = c[1] - q.z, d = H(dx, dz) || 1, r = blisko ? d : Math.max(d, CZEKA_OD_PILKI); g.cele.set(q.kto.id, [q.x + (dx / d) * r, q.z + (dz / d) * r]); }
  private przesun(p: Plan, w: Wzn, dt: number, calosc: boolean): void { if (calosc) { p.od += dt; p.ma += dt; p.stoi += dt; p.granica += dt; } p.rusza += dt; p.pusc += dt; p.ziemia += dt; p.koniec += dt; w.czekaDo = p.ziemia; }
  /** Ruch rąk i ciała sędziego dla obrazu: podnosi, trzyma, upuszcza. `ma` — piłka jest w jego dłoniach. */
  zlec(t: number): (ZlecRuchu & { ma: boolean }) | null {
    const p = this.p; if (!p || t < p.od || t > p.koniec) return null; const co = t < p.stoi ? "podnosi" : t < p.rusza ? "czeka" : "upuszcza", od = co === "podnosi" ? p.od : co === "czeka" ? p.stoi : p.rusza, C = co === "czeka" ? ([0, 14] as const) : CZAS_REKAMI[co];
    return { nr: `sedzia|${p.nr}|${co}`, co: "rekami", rodzaj: co, rola: "sedzia", noga: p.lewa ? "l" : "r", tK: C[0], t: t - od, T: C[1], x: p.m[0], z: p.m[1], hx: p.h[0], hz: p.h[1], pilka: [p.x, co === "podnosi" ? R : DLONIE, p.z], kier: [p.h[0], 0.1, p.h[1]], sila: 0.5, v: 0, zmecz: 0, ma: t >= p.ma && t < p.pusc };
  }
  /** Staje z boku piłki, z tej strony, z której przyszedł: nie na drodze wykonawcy ani podania. */
  private miejsce(g: StanMeczu, n: Nast | Wzn, kto: Zaw | undefined, S: Cialo): NonNullable<RzutSedziego["cel"]> {
    if (this.cel?.n === n) return this.cel; const c = kto && g.cele.get(kto.id), dx = c ? c[0] - n.x : -g.dr[n.sd].kier, dz = c ? c[1] - n.z : 0, d = H(dx, dz), u: P2 = d > 0.3 ? [dx / d, dz / d] : [-g.dr[n.sd].kier, 0], s = (S.p[0] - n.x) * -u[1] + (S.p[1] - n.z) * u[0] >= 0 ? 1 : -1, h: P2 = [u[1] * s, -u[0] * s];
    const q = { n, m: [n.x - h[0] * PRZED, n.z - h[1] * PRZED] as P2, h, w: kto ? [n.x + u[0] * Math.max(0.5, Math.min(d, 1.1)), n.z + u[1] * Math.max(0.5, Math.min(d, 1.1))] as P2 : null }; this.cel = q; return q;
  }
  private idzie(od: Od, c: { m: P2; h: P2 }, d: number, patrz: P2): void { od.przerwy.prowadzSedziego("S", { do: od.t + 0.3, i: { id: "S", zadanie: "idzie na miejsce rzutu sędziowskiego", ruch: { cel: c.m, v: d > 4 ? 4.8 : d > 1.2 ? 2.6 : d > 0.15 ? 1.2 : 0, patrz, chod: d > 4 ? "bieg" : d > 0.15 ? "marsz" : "stoi" } } as unknown as IntencjaSedziego }); }
  private zacznij(od: Od, w: Wzn, S: Cialo): void {
    for (const [id, a] of od.g.aktorzy) if (id !== w.kto.id && H(a.x - w.x, a.y - w.z) < 6) od.g.aktorzy.delete(id); /* koledzy stojący przy poszkodowanym też się odsuwają */
    const g = od.g, t = od.t, c = this.cel ?? this.miejsce(g, w, w.kto, S), d = H(S.p[0] - c.m[0], S.p[1] - c.m[1]), los = new Los(`${g.nrDotk}|sedziowski|${Math.round(w.x * 10)}|${Math.round(w.z * 10)}|${this.nr}`), P = CZAS_REKAMI.podnosi, od0 = t + 0.08, ma = od0 + P[0], stoi = od0 + P[1], rusza = stoi + los.od(0.3, 1.1), pusc = rusza + CZAS_REKAMI.upuszcza[0], ziemia = pusc + Math.sqrt((2 * (DLONIE - R)) / G);
    this.p = { nr: ++this.nr, od: od0, ma, stoi, rusza, pusc, ziemia, koniec: rusza + CZAS_REKAMI.upuszcza[1], granica: rusza + 2.5, m: c.m, h: c.h, lewa: los.szansa(0.3), x: w.x, z: w.z, w }; w.czekaDo = ziemia; w.skad = [w.x, w.z]; od.przerwy.napis = { tekst: "RZUT SĘDZIOWSKI", od: t + 0.1, do: Math.max(t + 2.4, ziemia) };
  }
}
