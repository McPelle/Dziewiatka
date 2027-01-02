// SĘDZIA PRZY MURZE: rzut wolny blisko bramki, mur co najmniej dwóch osób. W wyższych ligach sędzia znaczy pianą miejsce piłki (łuk) i kreskę 9,15 m od niej; po cięciu na ustawione drużyny łuk i początek kreski już są,
// resztę dorysowuje pochylony, idąc wzdłuż muru, chowa puszkę i odchodzi na swoje miejsce. Piana opada i znika po niecałej minucie. Gdzie sprayu nie ma, idzie od piłki długimi krokami, a mur, który stanął za blisko, cofa dłońmi.
// Odległość: Przepisy Gry IFAB, art. 13; spray: zgoda IFAB (3.03.2012), UEFA. Kto go używa i jak szybko rysuje: MODEL.
import type { IntencjaSedziego } from "../../../../src/engine/aiSedziow3d/typy";
import { Los } from "../ruch/skladacz";
import { BZ, H, HX, KOLO, type Cialo, type P2, type Strona } from "./model";
import type { StanMeczu, Wzn, Zaw } from "./stan";

/** ile za kreską stoi środek ciała osoby w murze (buty tuż za nią) */ export const ZA_KRESKA = 0.28;
/** o ile za blisko staje mur, zanim sędzia go cofnie */ const ZA_BLISKO = 0.62, KROK = 0.85, PRZED = 0.46, DLON = 0.34;
/** Piana na murawie (układ silnika): łuk przy piłce i kreska od `a` do `b`, narysowana w części `ile`. `u` — od piłki do bramki. */
export interface Piana { nr: number; x: number; z: number; u: P2; a: P2; b: P2; od: number; ile: number; /** rysuje jeszcze; lewą ręką */ rysuje: boolean; lewa: boolean; /** kiedy zaczyna i kończy znikać [s] */ znika: [number, number] }
interface Od { g: StanMeczu & { bramkarz(sd: Strona): Zaw | undefined }; t: number; sedziowie: Map<string, Cialo>; ustawGest(id: string, co: string, od: number, do_: number): void; przerwy: { prowadzSedziego(id: string, q: { i: IntencjaSedziego; do: number }): void; postawSedziego(id: string, p: P2, h: P2): void } }

/** Piana w ręku sędziego: ekstraklasa, I liga i mecze z VAR (puchary, kadry). Niżej mur ustawia się krokami i dłońmi. MODEL. */
export const sprayWRozgrywkach = (m: { poziom?: number; var?: boolean }): boolean => !!m.var || (m.poziom ?? 9) <= 2;

export class SedziaPrzyMurze {
  piana: Piana | null = null; private w: Wzn | null = null; private nr = 0; private cofa: { od: number; u: P2; ruszyl: boolean } | null = null;
  /** `spray` — w tych rozgrywkach sędziowie mają pianę. Co krok silnika. */
  krok(od: Od, spray: boolean): void {
    const g = od.g, t = od.t, w = g.faza === "wznowienie" ? g.wzn : null, S = od.sedziowie.get("S"); if (w !== this.w) { this.w = w; this.cofa = null; if (w && S && w.typ === "wolny" && g.mur.length >= 2 && g.tFazy < 0.1) this.zacznij(od, w, S, spray); }
    { const q = this.slupek; if (q && (t > q.do || g.wzn !== q.w || g.faza !== "wznowienie")) { this.slupek = null; if (g.wzn === q.w) g.cele.set(q.id, q.cel); } }
    const c = this.cofa; if (c && S) { /* mur robi krok do tyłu dopiero, gdy sędzia przed nim stoi i pokazuje */ const q = g.mur[g.mur.length >> 1], blisko = !!q && H(q.c.p[0] - S.p[0], q.c.p[1] - S.p[1]) < 2.1; if ((c.ruszyl ||= blisko && t - c.od > 0.5)) { let koniec = true; g.mur.forEach((z, i) => { const d = this.cel.get(z.id); if (!d || z.a) return; const x = d[0] - z.c.p[0], y = d[1] - z.c.p[1], r = H(x, y); if (r < 0.06 || (i % 3) * 0.16 > t - c.od - 0.5) { z.c.celV = 0; if (r >= 0.06) koniec = false; return; } koniec = false; z.c.cel = [d[0], d[1]]; z.c.celV = 0.75; }); if (koniec || t - c.od > 5) this.cofa = null; } else for (const z of g.mur) z.c.celV = 0; }
    const p = this.piana; if (!p) return; if (p.rysuje) { if (S) { const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], L = H(dx, dz) || 1, s = ((S.p[0] - p.a[0]) * dx + (S.p[1] - p.a[1]) * dz) / L + DLON; p.ile = Math.max(p.ile, Math.min(1, s / L)); } if (p.ile >= 0.99 || t - p.od > 5) { p.ile = 1; p.rysuje = false; } } if (t - p.od > p.znika[1]) this.piana = null;
  }
  private cel = new Map<string, P2>(); /** bramkarz przy słupku: do kiedy i dokąd potem wraca */ private slupek: { id: string; w: Wzn; do: number; cel: P2 } | null = null;
  /** Bramkarz ustawia mur: od bliższego słupka patrzy wzdłuż piłki, pokazuje palcami ilu i w którą stronę, potem wraca na swoje miejsce. Gdy strzela gracz, pokazuje ze swojego miejsca, bo strzał może paść od razu. */
  private bramkarz(od: Od, w: Wzn, k: number, los: Los): void {
    const g = od.g, z = g.bramkarz((1 - w.sd) as Strona), cel = z && g.cele.get(z.id); if (!z || !cel || z.poza) return; const t = od.t, gracz = g.czl === w.sd, T = gracz ? los.od(1.3, 1.7) : los.od(2, 2.5);
    if (!gracz) { const p: P2 = [HX * k - k * 0.35, g.bokMuru * (BZ - 0.28)], dx = w.x - p[0], dz = w.z - p[1], d = H(dx, dz) || 1; z.c.p = [p[0], p[1]]; z.c.v = [0, 0]; z.c.cel = [p[0], p[1]]; z.c.celV = 0; z.c.h = [dx / d, dz / d]; this.slupek = { id: z.id, w, do: t + T, cel: [cel[0], cel[1]] }; g.cele.set(z.id, p); }
    od.ustawGest(z.id, `bramkarzMur${Math.max(2, Math.min(5, g.mur.length))}`, t, t + T); }
  private zacznij(od: Od, w: Wzn, S: Cialo, spray: boolean): void {
    const g = od.g, los = new Los(`${g.nrDotk}|mur|${Math.round(w.x * 10)}|${Math.round(w.z * 10)}|${this.nr}`), k = g.dr[w.sd].kier, dx = HX * k - w.x, dz = -w.z, d = H(dx, dz) || 1, u: P2 = [dx / d, dz / d], b: P2 = [-u[1], u[0]]; this.nr++;
    let s0 = 1e9, s1 = -1e9; for (const z of g.mur) { const s = (z.c.p[0] - w.x) * b[0] + (z.c.p[1] - w.z) * b[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); } const str = (S.p[0] - w.x) * b[0] + (S.p[1] - w.z) * b[1] > (s0 + s1) / 2 ? 1 : -1, P = (r: number, s: number): P2 => [w.x + u[0] * r + b[0] * s, w.z + u[1] * r + b[1] * s], t = od.t; this.bramkarz(od, w, k, los);
    if (spray) { const A = str > 0 ? s0 - 0.34 : s1 + 0.34, B = str > 0 ? s1 + 0.34 : s0 - 0.34, L = Math.abs(B - A), ile = los.od(0.32, 0.5), T = (L * (1 - ile)) / KROK + 0.35, lewa = str > 0, h: P2 = [b[0] * str, b[1] * str], stoi = (s: number): P2 => P(KOLO - PRZED, s - str * DLON);
      this.piana = { nr: this.nr, x: w.x, z: w.z, u, a: P(KOLO, A), b: P(KOLO, B), od: t, ile, rysuje: true, lewa, znika: [los.od(26, 34), los.od(46, 57)] }; const cel = stoi(B + str * 0.1); od.przerwy.postawSedziego("S", stoi(A + (B - A) * ile), h);
      od.przerwy.prowadzSedziego("S", { do: t + T, i: { id: "S", zadanie: "znaczy pianą miejsce muru", ruch: { cel, v: KROK, patrz: [cel[0] + h[0] * 4, cel[1] + h[1] * 4], chod: "marsz" }, gest: { klip: lewa ? "sedziaPiankaL" : "sedziaPianka", od: t, do: t + T } } as unknown as IntencjaSedziego }); return; }
    /* bez sprayu: odmierza krokami i cofa mur */ const s = (s0 + s1) / 2 + los.kolo(0, 0.4), cel = P(KOLO - ZA_BLISKO - 0.95, s), T = los.od(2.9, 3.6); this.cel.clear(); for (const z of g.mur) { this.cel.set(z.id, [z.c.p[0], z.c.p[1]]); z.c.p = [z.c.p[0] - u[0] * ZA_BLISKO * los.od(0.8, 1.15), z.c.p[1] - u[1] * ZA_BLISKO * los.od(0.8, 1.15)]; z.c.cel = [z.c.p[0], z.c.p[1]]; z.c.celV = 0; }
    this.cofa = { od: t, u, ruszyl: false }; od.przerwy.postawSedziego("S", P(KOLO - ZA_BLISKO - 0.95 - 2.5, s), u); od.przerwy.prowadzSedziego("S", { do: t + T, i: { id: "S", zadanie: "cofa mur na 9,15 m", ruch: { cel, v: 1.75, patrz: P(KOLO + 3, s), chod: "marsz" }, gest: { klip: "sedziaCofaMur", od: t + 0.75, do: t + T } } as unknown as IntencjaSedziego });
  }
}
