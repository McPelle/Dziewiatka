// Przerwy w grze: kartka z bliska, zmiana przy linii (tablica, jeden schodzi — drugi wbiega), zejście po czerwonej, twarz strzelca po pudle.
// Gra stoi („stop”), a tu ustala się, kto gdzie idzie, jaką ma pozę i skąd patrzy kamera. Układ boiska silnika; scena odbija go w 2. połowie.
// Dotąd schodzący znikał z murawy, a zmiennik pojawiał się w środku akcji (Przepis 3: wchodzi po zejściu kolegi, przy linii środkowej, w przerwie w grze).
import { krokCiala, type Cialo } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { IntencjaSedziego } from "../../../src/engine/aiSedziow3d";
import type { Zaw } from "./gra/gra";
import { H, HX, HZ, kl, type P2 } from "./gra/model";
import { dlKroku } from "./gra/ruch";
import type { AkcjaObrazu, OdgrywaczGra } from "./odgrywaczGra";

type V = [number, number, number];
export interface KadrPrzerwy { poz: V; cel: V; fov: number }
interface Ujecie { od: number; do: number; kadr: () => KadrPrzerwy; wejscie?: () => void; weszlo?: boolean; /** wygładzanie celu 1/s */ szyb?: number }
interface Idacy { z: Zaw; cele: P2[]; v: number; rusza: number }

export class Przerwy {
  private idacy = new Map<string, Idacy>(); private ujecia: Ujecie[] = []; private pozy = new Map<string, { poza: string; od: number; do: number }>(); private wyg: { u: Ujecie; poz: V; cel: V; t: number } | null = null;
  private zmiana: { schodzi: Zaw[]; wchodzi: Zaw[]; od: number; trwa: boolean } | null = null; /** sędziowie prowadzeni przez scenkę zamiast przez SI */ private sedzia = new Map<string, { i: IntencjaSedziego; do: number }>();
  /** przerywniki włączone (ustawienie gracza) */ wlaczone = true;
  constructor(private od: OdgrywaczGra) {}

  /** Klip całego ciała w scence (gest przy zejściu, protest) albo null. */
  poza(id: string): AkcjaObrazu | null { const q = this.pozy.get(id), t = this.od.t; if (!q || t < q.od) return null; if (t > q.do) { this.pozy.delete(id); return null; } return { poza: q.poza, zostalo: Math.min(0.3, q.do - t + 0.05) }; }
  schodzi(id: string) { return this.idacy.has(id); }
  zawroc(id: string) { this.idacy.delete(id); }
  get wScence() { const t = this.od.t; return this.wlaczone && this.ujecia.some((u) => u.weszlo && t >= u.od && t < u.do); }
  czeka(id: string) { const Z = this.zmiana; return !!Z && (Z.wchodzi.some((z) => z.id === id) || (!Z.trwa && Z.schodzi.some((z) => z.id === id))); }
  /** Sędzia prowadzony przez scenkę: jego zamiar zamiast tego z SI. */
  zamiar(id: string): IntencjaSedziego | null { const q = this.sedzia.get(id); if (!q) return null; if (this.od.t > q.do) { this.sedzia.delete(id); return null; } return q.i; }
  pomin() { const g = this.od.g; if (!this.ujecia.length) return; this.ujecia = []; this.wyg = null; if (g.faza === "stop" && g.nast && !this.zmiana?.trwa) g.nast.czas = Math.min(g.nast.czas, g.tFazy + 0.3); }

  krok(dt: number) {
    const od = this.od, g = od.g, t = od.t;
    for (const [id, q] of this.idacy) { const c = q.z.c, k = q.cele[0]; if (!k) { this.idacy.delete(id); od.zszedl(q.z); continue; } const poza = Math.abs(c.p[1]) > HZ + 0.3 || Math.abs(c.p[0]) > HX + 0.3; if (t < q.rusza) c.celV = 0; else { c.cel = [k[0], k[1]]; c.celV = poza ? 1.9 : q.v; } krokCiala(c, dt); const v = H(c.v[0], c.v[1]); q.z.fk = (q.z.fk + (v * dt) / dlKroku(v, q.z.wzrost)) % 1; if (H(c.p[0] - k[0], c.p[1] - k[1]) < 0.7) q.cele.shift(); }
    for (const u of this.ujecia) if (!u.weszlo && t >= u.od) { u.weszlo = true; u.wejscie?.(); } if (this.ujecia.length) this.ujecia = this.ujecia.filter((u) => t < u.do && !(u.weszlo && g.faza === "gra"));
    const Z = this.zmiana; if (!Z) return;
    if (!Z.trwa) { if (g.faza === "stop" || (g.faza === "wznowienie" && !g.wzn?.rozb && !g.seria && !this.ujecia.length) || t - Z.od > 15) this.zacznijZmiane(); return; }
    const zeszli = Z.schodzi.every((z) => !this.idacy.has(z.id) || Math.abs(z.c.p[1]) > HZ || Math.abs(z.c.p[0]) > HX); if ((zeszli && t - Z.od > 1.8) || t - Z.od > 7) { for (const z of Z.wchodzi) { z.poza = false; z.stun = 0; } this.zmiana = null; od.poZmianie(); }
    else if (g.faza === "stop" && g.nast) g.nast.czas = Math.max(g.nast.czas, g.tFazy + 0.4); else if (g.faza === "wznowienie" && g.wzn?.gotowy && !g.wzn.rozb) g.wzn.od = g.t; // Przepis 3: gra nie rusza, dopóki zmieniany nie zejdzie
  }

  /** Kamera scenki w układzie boiska silnika albo null — zwykła kamera meczu. */
  kamera(): KadrPrzerwy | null {
    const t = this.od.t, u = this.wlaczone ? this.ujecia.find((q) => q.weszlo && t >= q.od && t < q.do) : undefined; if (!u) { this.wyg = null; return null; } const k = u.kadr(); let w = this.wyg; if (!w || w.u !== u) w = this.wyg = { u, poz: [...k.poz], cel: [...k.cel], t };
    const a = 1 - Math.exp(-(t - w.t) * (u.szyb ?? 5)); w.t = t; for (let i = 0; i < 3; i++) { w.poz[i] += (k.poz[i] - w.poz[i]) * a; w.cel[i] += (k.cel[i] - w.cel[i]) * a; } return { poz: [...w.poz], cel: [...w.cel], fov: k.fov };
  }

  // ——— kto schodzi ———
  /** Zejście z boiska o własnych siłach: najbliższą linią, potem obok boiska do ławki (przy stronie ławek — prosto do niej). */
  zejdz(z: Zaw, v: number, za: number) {
    const g = this.od.g, f = this.od.f, c = z.c; z.poza = true; z.a = null; z.bieg = null; if (g.wl === z) g.wl = null; if (g.trzyma === z) g.trzyma = null; if (g.adresat === z) g.adresat = null; if (g.ster === z) g.ster = null; if (g.nast?.kto === z) g.nast.kto = undefined; if (g.wzn?.kto === z) g.przerwa(g.wzn.typ, g.wzn.sd, g.wzn.x, g.wzn.z, 0.3); const lawka: P2 = [f * (z.sd ? 8.5 : -8.5), f * (HZ + 2.4)], y = f * (HZ + 1.6);
    const cele: P2[] = Math.abs(y - c.p[1]) < 42 ? [[kl(c.p[0] * 0.55 + lawka[0] * 0.45, -30, 30), y], lawka] : (() => { const s = c.p[0] >= 0 ? 1 : -1, xk = s * (HX + 3.3); return [[kl(c.p[0], -HX + 1, HX - 1), -y], [xk, -y], [xk, y], lawka] as P2[]; })(); this.idacy.set(z.id, { z, cele, v, rusza: this.od.t + za });
  }
  /** Zmiana (albo kilka naraz): zmiennik staje przy linii środkowej i czeka na przerwę w grze. */
  zmien(schodzi: Zaw[], wchodzi: Zaw[]) {
    const f = this.od.f, Z = (this.zmiana ??= { schodzi: [], wchodzi: [], od: this.od.t, trwa: false }); if (Z.trwa) { Z.trwa = false; Z.schodzi = Z.schodzi.filter((z) => !this.idacy.has(z.id)); } for (const z of schodzi) if (!Z.schodzi.includes(z)) Z.schodzi.push(z);
    for (const z of wchodzi) { const i = Z.wchodzi.filter((q) => q.sd === z.sd).length, c = z.c; Z.wchodzi.push(z); z.poza = true; c.p = [f * (z.sd ? 1 : -1) * (1.1 + i * 0.85), f * (HZ + 0.9)]; c.v = [0, 0]; c.h = [0, -f]; c.cel = [...c.p]; c.celV = 0; }
  }
  private zacznijZmiane() {
    const od = this.od, g = od.g, t = od.t, f = od.f, Z = this.zmiana!; Z.trwa = true; Z.od = t; Z.schodzi.forEach((z, i) => this.zejdz(z, 4.3, 0.25 + 0.3 * i)); const we = Z.wchodzi[0]; if (!we || g.faza === "gra") return;
    const T = od.sedziowie.get("T"), nr = (z?: Zaw) => (z ? od.o.dane(z.id).numer : ""), i0 = T && od.intencjeSedziow.get("T"), tablica = `${nr(we)} ↑  ${nr(Z.schodzi.find((z) => z.sd === we.sd))} ↓`, start = Math.max(t, this.koniecUjec()) + 0.1;
    this.ujecia.push({ od: start, do: start + 2.3, szyb: 3, wejscie: () => { if (T) { this.przestaw("T", T, [0, f * (HZ + 1.3)], [0, -f]); this.sedzia.set("T", { do: this.od.t + 3.4, i: { ...(i0 ?? { id: "T", zadanie: "tablica zmian" }), ruch: { cel: [0, f * (HZ + 1.3)], v: 0, patrz: [0, 0], chod: "stoi" }, gest: { klip: "technicznyTablica", od: this.od.t, do: this.od.t + 3.4, tablica } } as IntencjaSedziego }); } },
      kadr: () => ({ poz: [we.c.p[0] * 0.55 + f * (we.sd ? -1 : 1) * 1.1, 1.55, f * (HZ - 4.6)], cel: [we.c.p[0] * 0.5, 1.45, f * (HZ + 1)], fov: 31 }) });
  }

  // ——— kartka ———
  kartka(z: Zaw, kolor: "zolta" | "czerwona") {
    const od = this.od, g = od.g, S = od.sedziowie.get("S"), c = z.c, t = od.t, t1 = t + 0.95, n = H(c.p[0], c.p[1]) || 1, ux = -c.p[0] / n, uz = -c.p[1] / n, sx = c.p[0] + ux * 2.1, sz = c.p[1] + uz * 2.1, czerw = kolor === "czerwona"; z.stun = Math.max(z.stun, czerw ? 9 : 4.2); c.celV = 0; if (g.nast) g.nast.czas = Math.max(g.nast.czas, czerw ? 5.7 : 4.1); if (czerw) this.zejdz(z, 2.3, 3.6); if (!S) return; const bok = uz * od.f >= 0 ? 1 : -1; // kamera od strony trybuny głównej
    const zam = (gest: boolean): IntencjaSedziego => ({ id: "S", ruch: { cel: [sx, sz], v: 1.3, patrz: [c.p[0], c.p[1]], chod: "marsz" }, zadanie: "pokazuje kartkę", ...(gest ? { gest: { klip: "sedziaKartka", od: t1 + 0.25, do: t1 + 2.3, kartka: kolor } } : {}) }) as IntencjaSedziego;
    this.ujecia.push({ od: t1, do: t1 + 1.75, wejscie: () => { this.przestaw("S", S, [sx + ux * 0.8, sz + uz * 0.8], [-ux, -uz]); this.sedzia.set("S", { i: zam(true), do: t1 + 2.9 }); c.h = [ux, uz]; z.nrC = (z.nrC ?? 0) + 1; od.ustawGest(z.id, "lawkaZaGlowe", t1 + 1.5, t1 + 3.3); }, kadr: () => ({ poz: [c.p[0] - ux * 1.7 - uz * bok * 1.05, 1.72, c.p[1] - uz * 1.7 + ux * bok * 1.05], cel: [S.p[0], 1.72, S.p[1]], fov: 31 }) },
      { od: t1 + 1.75, do: t1 + (czerw ? 4.6 : 3.1), szyb: 4, kadr: () => ({ poz: [c.p[0] + c.h[0] * 3.4 - uz * bok * 1.1, 1.62, c.p[1] + c.h[1] * 3.4 + ux * bok * 1.1], cel: [c.p[0], z.wzrost * 0.0088, c.p[1]], fov: 23 }) });
  }

  // ——— twarze ———
  /** Zbliżenie zawodnika od przodu, z kąta, z którego nikt go nie zasłania. */
  twarz(z: Zaw, za: number, ile: number, fov = 20) {
    const g = this.od.g, c = z.c; let kat = 0.35; this.ujecia.push({ od: Math.max(this.od.t + za, this.koniecUjec()), do: Math.max(this.od.t + za, this.koniecUjec()) + ile, szyb: 3.5, wejscie: () => { let naj = 1e9; for (const k of [0.35, -0.35, 0.9, -0.9, 1.5, -1.5]) { const [px, pz] = this.zPrzodu(c, k, 4.4); let q = Math.abs(k) * 0.4 + (Math.abs(px) > HX - 0.5 ? 3 : 0) + (Math.abs(pz) > HZ + 3 ? 1 : 0); for (const o of g.zaw) { if (o === z || o.poza) continue; const wx = c.p[0] - px, wz = c.p[1] - pz, L = H(wx, wz), ex = o.c.p[0] - px, ez = o.c.p[1] - pz, w = (ex * wx + ez * wz) / L; if (w > -0.5 && w < L - 0.4 && Math.abs(ex * wz - ez * wx) / L < 0.75) q += 2; } if (q < naj) { naj = q; kat = k; } } },
      kadr: () => { const [px, pz] = this.zPrzodu(c, kat, 4.4); return { poz: [px, 1.5, pz], cel: [c.p[0], z.wzrost * 0.0086 + c.y, c.p[1]], fov }; } });
  }
  private zPrzodu(c: Cialo, k: number, d: number): P2 { return [c.p[0] + (c.h[0] * Math.cos(k) + c.h[1] * Math.sin(k)) * d, c.p[1] + (c.h[1] * Math.cos(k) - c.h[0] * Math.sin(k)) * d]; }
  private koniecUjec() { return this.ujecia.reduce((a, u) => Math.max(a, u.do), -1); }
  private przestaw(id: string, c: Cialo, p: P2, h: P2) { c.p = [p[0], p[1]]; c.v = [0, 0]; c.h = [h[0], h[1]]; c.cel = [p[0], p[1]]; c.celV = 0; this.od.nrS[id] = (this.od.nrS[id] ?? 0) + 1; }
}

/** Kadr scenki w układzie obrazu (scena). */
export function kadrPrzerwy(od: { przerwy?: Przerwy }, f: number): KadrPrzerwy | null { const k = od.przerwy?.kamera(); if (!k) return null; for (const q of [k.poz, k.cel]) { q[0] *= f; q[2] *= f; } return k; }
