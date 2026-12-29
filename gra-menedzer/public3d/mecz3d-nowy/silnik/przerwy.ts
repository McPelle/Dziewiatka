// Przerwy w grze: kartka z bliska, zmiana przy linii (tablica, jeden schodzi — drugi wbiega), zejście po czerwonej, twarz strzelca po pudle.
// Gra stoi („stop”), a tu ustala się, kto gdzie idzie, jaką ma pozę i skąd patrzy kamera. Układ boiska silnika; scena odbija go w 2. połowie.
// Dotąd schodzący znikał z murawy, a zmiennik pojawiał się w środku akcji (Przepis 3: wchodzi po zejściu kolegi, przy linii środkowej, w przerwie w grze).
import { krokCiala, noweCialo, obrocKu, type Cialo } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { IntencjaSedziego } from "../../../src/engine/aiSedziow3d";
import type { Zaw } from "./gra/gra";
import { H, HX, HZ, kl, type P2 } from "./gra/model";
import { dlKroku } from "./gra/ruch";
import type { AkcjaObrazu, OdgrywaczGra } from "./odgrywaczGra";

type V = [number, number, number];
export interface KadrPrzerwy { poz: V; cel: V; fov: number }
interface Ujecie { od: number; do: number; kadr: () => KadrPrzerwy; wejscie?: () => void; weszlo?: boolean; /** wygładzanie celu 1/s */ szyb?: number }
export interface Pomocnik { c: Cialo; sd: 0 | 1; rola: "lekarz" | "fizjo"; poza?: string; faza: 0 | 1 | 2; cele: P2[] }
interface Idacy { z: Zaw; cele: P2[]; v: number; rusza: number }

export class Przerwy {
  private idacy = new Map<string, Idacy>(); private ujecia: Ujecie[] = []; private pozy = new Map<string, { poza: string; od: number; do: number }>(); private wyg: { u: Ujecie; poz: V; cel: V; t: number } | null = null;
  private zmiana: { schodzi: Zaw[]; wchodzi: Zaw[]; od: number; trwa: boolean } | null = null; /** sędziowie prowadzeni przez scenkę zamiast przez SI */ private sedzia = new Map<string, { i: IntencjaSedziego; do: number }>();
  /** leczony na murawie i chwila, w której wstaje */ private leczony: { z: Zaw; do: number } | null = null; /** lekarz i fizjoterapeuta na boisku (rysuje ich obraz/pomocMedyczna.ts) */ readonly pomoc = new Map<string, Pomocnik>();
  /** koniec połowy albo meczu: schodzenie do szatni, radość i podziękowania */ private koniecT = -1;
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
  pomin() { const g = this.od.g; if (this.koniecT >= 0) { this.koniecT = Math.min(this.koniecT, this.od.t); this.ujecia = []; return; } if (!this.ujecia.length) return; this.ujecia = []; this.wyg = null; if (g.faza === "stop" && g.nast && !this.zmiana?.trwa) g.nast.czas = Math.min(g.nast.czas, g.tFazy + 0.3); }

  krok(dt: number) {
    const od = this.od, g = od.g, t = od.t;
    for (const [id, q] of this.idacy) { const c = q.z.c, k = q.cele[0]; if (!k) { this.idacy.delete(id); od.zszedl(q.z); continue; } const poza = Math.abs(c.p[1]) > HZ + 0.3 || Math.abs(c.p[0]) > HX + 0.3; if (t < q.rusza) c.celV = 0; else { c.cel = [k[0], k[1]]; c.celV = poza ? 1.9 : q.v; } krokCiala(c, dt); const v = H(c.v[0], c.v[1]); q.z.fk = (q.z.fk + (v * dt) / dlKroku(v, q.z.wzrost)) % 1; if (H(c.p[0] - k[0], c.p[1] - k[1]) < 0.7) q.cele.shift(); }
    for (const u of this.ujecia) if (!u.weszlo && t >= u.od) { u.weszlo = true; u.wejscie?.(); } if (this.ujecia.length) this.ujecia = this.ujecia.filter((u) => t < u.do && !(u.weszlo && g.faza === "gra"));
    this.krokPomocy(dt); if (this.leczony && t > this.leczony.do + 12) this.leczony = null; if (g.faza === "gra" && g.aktorzy.size) g.aktorzy.clear();
    const Z = this.zmiana; if (!Z) return;
    if (!Z.trwa) { if (g.faza === "stop" || (g.faza === "wznowienie" && !g.wzn?.rozb && !g.seria && !this.ujecia.length) || t - Z.od > 15) this.zacznijZmiane(); return; }
    const zeszli = Z.schodzi.every((z) => !this.idacy.has(z.id) || Math.abs(z.c.p[1]) > HZ || Math.abs(z.c.p[0]) > HX); if ((zeszli && t - Z.od > 1.8) || t - Math.max(Z.od, this.leczony?.do ?? 0) > (this.leczony ? 3 : 7)) { for (const z of Z.wchodzi) { z.poza = false; z.stun = 0; } this.zmiana = null; od.poZmianie(); }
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
    const g = this.od.g, f = this.od.f, c = z.c, L = this.leczony?.z === z ? this.leczony : null; if (L) { v = 1.25; za = Math.max(za, L.do - this.od.t); } z.poza = true; z.a = null; z.bieg = null; if (g.wl === z) g.wl = null; if (g.trzyma === z) g.trzyma = null; if (g.adresat === z) g.adresat = null; if (g.ster === z) g.ster = null; if (g.nast?.kto === z) g.nast.kto = undefined; if (g.wzn?.kto === z) g.przerwa(g.wzn.typ, g.wzn.sd, g.wzn.x, g.wzn.z, 0.3); const lawka: P2 = [f * (z.sd ? 8.5 : -8.5), f * (HZ + 2.4)], y = f * (HZ + 1.6);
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
    const od = this.od, g = od.g, S = od.sedziowie.get("S"), c = z.c, t = od.t, t1 = t + 0.95, czerw = kolor === "czerwona"; z.stun = Math.max(z.stun, czerw ? 9 : 4.4); c.celV = 0; if (g.nast) g.nast.czas = Math.max(g.nast.czas, czerw ? 5.9 : 4.3); if (czerw) this.zejdz(z, 2.3, 3.9); if (!S) return; let ux = 1, uz = 0, s = 1;
    this.ujecia.push({ od: t1, do: t1 + 2, wejscie: () => { // sędzia staje dwa kroki od ukaranego, od strony środka boiska; kamera z boku widzi obu
      const n = H(c.p[0], c.p[1]) || 1; ux = -c.p[0] / n; uz = -c.p[1] / n; c.v = [0, 0]; const cel: P2 = [c.p[0] + ux * 1.9, c.p[1] + uz * 1.9]; this.przestaw("S", S, [cel[0] + ux * 0.6, cel[1] + uz * 0.6], [-ux, -uz]); this.sedzia.set("S", { do: t1 + 3.2, i: { id: "S", ruch: { cel, v: 1.3, patrz: [c.p[0], c.p[1]], chod: "marsz" }, zadanie: "pokazuje kartkę", gest: { klip: "sedziaKartka", od: t1 + 0.05, do: t1 + 2.6, kartka: kolor } } as IntencjaSedziego }); c.h = [ux, uz]; z.nrC = (z.nrC ?? 0) + 1;
      const zasl = (k: number) => g.zaw.filter((q) => { if (q === z || q.poza) return false; const x = q.c.p[0] - c.p[0] - ux, y = q.c.p[1] - c.p[1] - uz, w = (-x * uz + y * ux) * k, b = Math.abs(x * ux + y * uz); return w > 0.3 && w < 5 && b < 2; }).length; s = zasl(1) > zasl(-1) ? -1 : 1; },
      kadr: () => ({ poz: [c.p[0] + ux * 0.95 - uz * s * 4.3, 1.5, c.p[1] + uz * 0.95 + ux * s * 4.3], cel: [c.p[0] + ux * 0.95, 1.5, c.p[1] + uz * 0.95], fov: 29 }) });
    // z sędzią rozmawia tylko kapitan (wytyczne IFAB): podchodzi po kartce, reszta zostaje z daleka
    const kap = g.po.get((z.sd ? od.o.m.gosc : od.o.m.dom).opaska ?? ""); if (kap && kap !== z && !kap.poza && !kap.br && g.odl(kap, c.p[0], c.p[1]) < 45) { const n = H(c.p[0], c.p[1]) || 1; g.aktorzy.set(kap.id, { x: c.p[0] - (c.p[0] / n) * 3.4 + 1.1, y: c.p[1] - (c.p[1] / n) * 3.4, v: 3.4, patrz: [c.p[0] - (c.p[0] / n) * 1.9, c.p[1] - (c.p[1] / n) * 1.9] }); od.ustawGest(kap.id, "trenerZlosc", t + 3.4, t + 5); }
    this.pozy.set(z.id, { poza: "trenerZlosc", od: t1 + 1.4, do: t1 + 3.1 }); this.twarz(z, 2.95, czerw ? 2.7 : 1.3, 23);
  }

  // ——— kontuzja ———
  /** Uraz z silnika meczu: zawodnik pada, sędzia przerywa grę, podchodzi kolega, wbiegają lekarz i fizjoterapeuta. Potem wstaje: gra dalej albo powoli schodzi z nimi (zmiana, opatrzenie). */
  uraz(z: Zaw) {
    const od = this.od, g = od.g, t = od.t, c = z.c, f = od.f, T = 8.8; if (z.poza || z.br || g.seria || g.faza === "gol" || g.faza === "koniec" || this.leczony || this.koniecT >= 0) return; g.upadek(z, T); this.leczony = { z, do: t + T };
    this.pozy.set(z.id, { poza: "lezyBol", od: t + 0.55, do: t + T - 2.7 }); const w = g.wzn, sd = g.posiada ?? z.sd, b = g.b.p; if (g.faza === "gra") { g.zd.push({ r: "gwizdek" }); g.przerwa("sedziowski", sd, kl(b[0], -HX + 6, HX - 6), kl(b[2], -HZ + 2, HZ - 2), T + 0.7); } else if (g.faza === "stop" && g.nast) g.nast.czas = Math.max(g.nast.czas, g.tFazy + T + 0.7); else if (w) g.przerwa(w.typ, w.sd, w.x, w.z, T + 0.7);
    const kol = g.na(z.sd).filter((q) => q !== z && !q.br).sort((p, q) => g.odl(p, c.p[0], c.p[1]) - g.odl(q, c.p[0], c.p[1])); kol.slice(0, 2).forEach((q, i) => g.aktorzy.set(q.id, { x: c.p[0] - f * (1.3 + i * 0.5), y: c.p[1] - f * (0.9 - i * 1.9), v: 2.4, patrz: [c.p[0], c.p[1]] }));
    const n = H(-c.p[0] * 0.4, f * HZ - c.p[1]) || 1, ux = (-c.p[0] * 0.4) / n, uz = (f * HZ - c.p[1]) / n; (["fizjo", "lekarz"] as const).forEach((rola, i) => { const d = 11 + i * 1.6, p: P2 = [c.p[0] + ux * d + (i ? 0.7 : 0), c.p[1] + uz * d], q = noweCialo(rola, z.sd, false, { masa: 78, wzrost: 178, szyb: 55, przysp: 50, zwin: 50, sila: 55, rown: 55, wytrz: 60, skocz: 40 }, p); q.h = [-ux, -uz]; this.pomoc.set(rola, { c: q, sd: z.sd, rola, faza: 0, cele: [[c.p[0] + ux * 0.8 - uz * (i ? 0.75 : -0.35), c.p[1] + uz * 0.8 + ux * (i ? 0.75 : -0.35)]] }); });
    const kadr = (d: number, y: number, fov: number, cy: number, kat: number) => () => { const a = Math.atan2(ux, uz) + kat; return { poz: [c.p[0] + Math.sin(a) * d, y, c.p[1] + Math.cos(a) * d] as V, cel: [c.p[0] + ux * 0.35, cy, c.p[1] + uz * 0.35] as V, fov }; };
    this.ujecia.push({ od: t + 1.1, do: t + 3.2, szyb: 2, kadr: kadr(4.6, 1.05, 27, 0.4, 2.2) }, { od: t + 3.2, do: t + 7.2, szyb: 2, kadr: kadr(7.4, 1.6, 29, 0.75, 1.15) });
  }
  private krokPomocy(dt: number) {
    const L = this.leczony, t = this.od.t, f = this.od.f; for (const [id, q] of this.pomoc) { const c = q.c, k = q.cele[0], d = k ? H(k[0] - c.p[0], k[1] - c.p[1]) : 0;
      if (q.faza === 0) { if (d > 0.35) { c.cel = [k[0], k[1]]; c.celV = 4.6; q.poza = undefined; } else { q.faza = 1; q.cele = []; } } else if (q.faza === 1) { c.celV = 0; if (L) { const x = L.z.c.p[0] - c.p[0], y = L.z.c.p[1] - c.p[1], n = H(x, y) || 1; obrocKu(c, x / n, y / n, Math.min(1, 8 * dt)); } q.poza = L && t < L.do - 2.3 ? "trenerKucki" : undefined; if (!L || t > L.do + 0.2) { q.faza = 2; q.cele = [[c.p[0] * 0.55 + f * (q.sd ? 8.5 : -8.5) * 0.45, f * (HZ + 1.8)], [f * (q.sd ? 11 : -7), f * (HZ + 2.4)]]; } }
      else { if (!k) { this.pomoc.delete(id); continue; } if (d < 0.6) q.cele.shift(); else { c.cel = [k[0], k[1]]; c.celV = L && L.z.poza ? 1.35 : 3.2; } } krokCiala(c, dt); }
  }

  // ——— koniec połowy i meczu ———
  /** Ostatni gwizdek połowy albo meczu: zawodnicy schodzą w stronę tunelu; po meczu zwycięzcy się cieszą, przegrani opuszczają głowy, przy remisie podają sobie ręce. Zwraca `true`, gdy scenka się skończyła. */
  koniecOkresu(mecz: boolean, zw?: 0 | 1, boh?: Zaw): boolean {
    const od = this.od, g = od.g, t = od.t, f = od.f; if (this.koniecT >= 0) return t > this.koniecT || !this.wlaczone;
    const dl = mecz ? 7.4 : 5.2; this.koniecT = t + dl; g.faza = "koniec"; g.tFazy = 0; g.wzn = g.nast = null; g.wl = g.trzyma = g.adresat = null; this.ujecia = []; const roz = zw !== undefined ? (zw ? -1 : 1) : od.przewagaGoli(), wyg = !mecz || !roz ? -1 : roz > 0 ? 0 : 1, na = g.zaw.filter((z) => !z.poza); g.aktorzy.clear();
    for (const [i, z] of na.entries()) { z.bieg = null; if (z.a && z.a.r !== "upadek") z.a = null; const kx = f * ((i % 5) - 2) * 1.5; if (!mecz || wyg < 0) { g.aktorzy.set(z.id, { x: kx, y: f * (HZ + 1), v: 1.45 + ((i * 7) % 5) * 0.13 }); if (mecz && i % 3 === 0) od.ustawGest(z.id, "klaszcze", t + 1 + (i % 4) * 0.6, t + 4 + (i % 4) * 0.6); } }
    if (mecz && wyg >= 0) { const W = na.filter((z) => z.sd === wyg), P = na.filter((z) => z.sd !== wyg), s = boh ?? W.filter((z) => !z.br).sort((a, b) => b.st.gole * 5 + b.st.as * 2 + b.linia - (a.st.gole * 5 + a.st.as * 2 + a.linia))[0] ?? W[0]; W.forEach((z, i) => { if (z === s) g.aktorzy.set(z.id, { x: z.c.p[0], y: z.c.p[1], v: 0, patrz: [z.c.p[0], f * HZ] }); else { const a = i * 0.7; g.aktorzy.set(z.id, { x: s.c.p[0] + Math.cos(a) * (1.1 + (i % 3) * 0.55), y: s.c.p[1] + Math.sin(a) * (1.1 + (i % 3) * 0.55), v: 5.4, patrz: [s.c.p[0], s.c.p[1]] }); } if (i % 2 === 0) this.pozy.set(z.id, { poza: "radosc", od: t + 1.6 + (i % 4) * 0.5, do: t + 5.6 + (i % 3) * 0.5 }); }); P.forEach((z, i) => { g.aktorzy.set(z.id, { x: z.c.p[0] * 0.8, y: z.c.p[1] + f * 5, v: i % 3 ? 0.9 : 0 }); if (i % 3 !== 1) od.ustawGest(z.id, "lawkaZaGlowe", t + 0.5 + (i % 4) * 0.4, t + 5 + (i % 3) * 0.6); });
      this.szeroko(s, t + 1.1, 3); const pr = P.filter((z) => !z.br).sort((a, b) => g.odl(a, 0, 0) - g.odl(b, 0, 0))[0]; if (pr) this.twarz(pr, 4.1, 2.4); return false; }
    const kto = na.filter((z) => !z.br).sort((a, b) => Math.abs(a.c.p[1] - f * 4) + Math.abs(a.c.p[0]) - Math.abs(b.c.p[1] - f * 4) - Math.abs(b.c.p[0])); if (kto[0]) this.twarz(kto[0], 1.3, 2, 22); if (mecz && kto[1]) this.twarz(kto[1], 3.4, 2, 22); return false;
  }
  nowyOkres() { this.koniecT = -1; this.ujecia = []; this.od.g.aktorzy.clear(); this.pozy.clear(); this.leczony = null; this.pomoc.clear(); }
  /** Szeroki kadr grupy (radość wokół bohatera). */
  private szeroko(z: Zaw, od: number, ile: number) { const c = z.c, f = this.od.f; this.ujecia.push({ od, do: od + ile, szyb: 2, kadr: () => ({ poz: [c.p[0] - f * 3.4, 1.7, c.p[1] + f * 7.6], cel: [c.p[0], 1.2, c.p[1]], fov: 34 }) }); }

  // ——— twarze ———
  /** Zbliżenie zawodnika od przodu, z kąta, z którego nikt go nie zasłania. */
  twarz(z: Zaw, za: number, ile: number, fov = 20) {
    const g = this.od.g, c = z.c; let kat = 0.35; this.ujecia.push({ od: Math.max(this.od.t + za, this.koniecUjec()), do: Math.max(this.od.t + za, this.koniecUjec()) + ile, szyb: 3.5, wejscie: () => { let naj = 1e9; for (const k of [0.35, -0.35, 0.75, -0.75, 1.15, -1.15, 1.6, -1.6]) { const [px, pz] = this.zPrzodu(c, k, 4.4); let q = Math.abs(k) * 0.4 + (Math.abs(px) > HX - 0.5 ? 3 : 0) + (Math.abs(pz) > HZ + 3 ? 1 : 0); for (const o of [...g.zaw.filter((o) => o !== z && !o.poza).map((o) => o.c), ...this.od.sedziowie.values()]) { const wx = c.p[0] - px, wz = c.p[1] - pz, L = H(wx, wz), ex = o.p[0] - px, ez = o.p[1] - pz, w = (ex * wx + ez * wz) / L; if (w > -0.5 && w < L - 0.4 && Math.abs(ex * wz - ez * wx) / L < 0.75) q += 2; } if (q < naj) { naj = q; kat = k; } } },
      kadr: () => { const [px, pz] = this.zPrzodu(c, kat, 4.4); return { poz: [px, 1.5, pz], cel: [c.p[0], z.wzrost * 0.0086 + c.y, c.p[1]], fov }; } });
  }
  private zPrzodu(c: Cialo, k: number, d: number): P2 { return [c.p[0] + (c.h[0] * Math.cos(k) + c.h[1] * Math.sin(k)) * d, c.p[1] + (c.h[1] * Math.cos(k) - c.h[0] * Math.sin(k)) * d]; }
  private koniecUjec() { return this.ujecia.reduce((a, u) => Math.max(a, u.do), -1); }
  private przestaw(id: string, c: Cialo, p: P2, h: P2) { c.p = [p[0], p[1]]; c.v = [0, 0]; c.h = [h[0], h[1]]; c.cel = [p[0], p[1]]; c.celV = 0; this.od.nrS[id] = (this.od.nrS[id] ?? 0) + 1; }
}

/** Kadr scenki w układzie obrazu (scena). */
export function kadrPrzerwy(od: { przerwy?: Przerwy }, f: number): KadrPrzerwy | null { const k = od.przerwy?.kamera(); if (!k) return null; for (const q of [k.poz, k.cel]) { q[0] *= f; q[2] *= f; } return k; }
