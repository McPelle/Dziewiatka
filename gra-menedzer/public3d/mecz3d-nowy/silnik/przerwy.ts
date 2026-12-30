// Przerwy w grze: kartka z bliska, zmiana przy linii (tablica, jeden schodzi — drugi wbiega), zejście po czerwonej, twarz strzelca po pudle.
// Gra stoi („stop”), a tu ustala się, kto gdzie idzie, jaką ma pozę i skąd patrzy kamera. Układ boiska silnika; scena odbija go w 2. połowie.
// Dotąd schodzący znikał z murawy, a zmiennik pojawiał się w środku akcji (Przepis 3: wchodzi po zejściu kolegi, przy linii środkowej, w przerwie w grze).
import { krokCiala, noweCialo, obrocKu, type Cialo } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { IntencjaSedziego } from "../../../src/engine/aiSedziow3d";
import { szczegolyDyscypliny3d } from "../../../src/ui/futsalPlaza/profilDyscypliny3d";
import type { Zaw } from "./gra/gra";
import { H, HX, HZ, kl, type P2 } from "./gra/model";
import { dlKroku, zerujRuch } from "./gra/ruch";
import { Krwawienie, type Krwawiacy } from "./krwawienie";
import type { Czlowiek } from "./ludzie";
import type { AkcjaObrazu, OdgrywaczGra } from "./odgrywaczGra";

type V = [number, number, number];
export interface KadrPrzerwy { poz: V; cel: V; fov: number }
interface Ujecie { od: number; do: number; kadr: () => KadrPrzerwy; wejscie?: () => void; weszlo?: boolean; /** wygładzanie celu 1/s */ szyb?: number }
export interface Pomocnik { c: Cialo; sd: 0 | 1; rola: "lekarz" | "fizjo"; /** dłonie na głowie leżącego (badanie po urazie głowy) */ bada?: boolean; poza?: string; faza: 0 | 1 | 2; cele: P2[]; /** opatruje krwawiącego przy linii (krwawienie.ts) */ krew?: Krwawiacy }
interface Idacy { z: Zaw; cele: P2[]; v: number; rusza: number; /** trener już podchodzi */ wita?: boolean }

export class Przerwy {
  private idacy = new Map<string, Idacy>(); private ujecia: Ujecie[] = []; private pozy = new Map<string, { poza: string; od: number; do: number }>(); private wyg: { u: Ujecie; poz: V; cel: V; t: number } | null = null;
  private zmiana: { schodzi: Zaw[]; wchodzi: Zaw[]; od: number; trwa: boolean } | null = null; /** sędziowie prowadzeni przez scenkę zamiast przez SI */ private sedzia = new Map<string, { i: IntencjaSedziego; do: number }>();
  /** leczony na murawie i chwila, w której wstaje */ private leczony: { z: Zaw; do: number } | null = null; /** lekarz i fizjoterapeuta na boisku (rysuje ich obraz/pomocMedyczna.ts) */ readonly pomoc = new Map<string, Pomocnik>();
  /** koniec połowy albo meczu: schodzenie do szatni, radość i podziękowania */ private koniecT = -1;
  /** przerywniki włączone (ustawienie gracza) */ wlaczone = true;
  /** krwawiący i opatrywani za linią boczną */ readonly krew: Krwawienie;
  constructor(private od: OdgrywaczGra) { this.krew = new Krwawienie(od, this); }
  prowadzSedziego(id: string, q: { i: IntencjaSedziego; do: number }) { this.sedzia.set(id, q); }
  dodajUjecie(u: Ujecie) { if (this.wlaczone && !this.ujecia.length) this.ujecia.push(u); }

  /** Klip całego ciała w scence (gest przy zejściu, protest) albo null. */
  poza(id: string): AkcjaObrazu | null { const q = this.pozy.get(id), t = this.od.t; if (!q || t < q.od) return null; if (t > q.do) { this.pozy.delete(id); return null; } return { poza: q.poza, zostalo: Math.min(0.3, q.do - t + 0.05) }; }
  /** dłonie prowadzone przez scenkę (układ boiska silnika) */ private chwyty = new Map<string, { od: number; do: number; cel: () => { l?: V; r?: V } | null }>();
  /** Seria karnych: drużyna czeka w rzędzie objęta — dłonie na łopatkach sąsiadów, skrajni mają jedną rękę wolną. Kto klaszcze albo łapie się za głowę, puszcza kolegów. */
  private wRzedzie(id: string): { l?: V; r?: V } | null {
    const g = this.od.g, stoi = (q: Zaw) => !q.poza && !q.br && !q.a && q !== g.wzn?.kto && Math.abs(q.c.p[0]) < 2.5 && H(q.c.v[0], q.c.v[1]) < 0.4 && !this.od.maGest(q.id), z = g.po.get(id); if (!z || !stoi(z)) return null;
    const c = z.c, w: { l?: V; r?: V } = {}; let dl = 0.95, dr = 0.95; for (const q of g.dr[z.sd].z) { if (q === z || !stoi(q)) continue; const dx = q.c.p[0] - c.p[0], dz = q.c.p[1] - c.p[1], d = H(dx, dz), pr = dz * c.h[0] - dx * c.h[1] > 0; if (d < 0.25 || d >= (pr ? dr : dl)) continue;
      const s = q.wzrost / 180, tyl = pr ? 0.1 : 0.15, p: V = [q.c.p[0] + (dx / d) * 0.06 - q.c.h[0] * tyl, (pr ? 1.44 : 1.29) * s, q.c.p[1] + (dz / d) * 0.06 - q.c.h[1] * tyl]; if (pr) { dr = d; w.r = p; } else { dl = d; w.l = p; } } // prawa ręka wyżej, lewa pod ramieniem sąsiada — ramiona się nie przecinają
    return w.l || w.r ? w : null;
  }
  dlonie(id: string): { l?: V; r?: V } | null { const kr = this.krew.dlonie(id); if (kr) return kr; if (this.od.g.seria && !this.chwyty.has(id)) return this.wRzedzie(id); const q = this.chwyty.get(id), t = this.od.t; if (!q || t < q.od) return null; if (t > q.do) { this.chwyty.delete(id); return null; } return q.cel(); }
  /** miejsce osoby w układzie boiska silnika (ludzie przy linii żyją w układzie obrazu) */ private gdzie(o: Zaw | Czlowiek): P2 { const p = o.c.p, f = "rola" in o ? this.od.f : 1; return [p[0] * f, p[1] * f]; }
  private chwyt(o: Zaw | Czlowiek, od: number, ile: number, cel: () => { l?: V; r?: V } | null) { const f = "rola" in o ? this.od.f : 1; this.chwyty.set(o.id, { od, do: od + ile, cel: f === 1 ? cel : () => { const q = cel(), z = (v?: V): V | undefined => v && [v[0] * f, v[1], v[2] * f]; return q && { l: z(q.l), r: z(q.r) }; } }); }
  /** Uścisk dłoni dwóch osób naprzeciw siebie: prawe dłonie spotykają się w połowie drogi. */
  private uscisk(a: Zaw | Czlowiek, b: Zaw | Czlowiek, od: number, ile: number) { const cel = () => { const p = this.gdzie(a), q = this.gdzie(b); if (H(p[0] - q[0], p[1] - q[1]) > 1.45) return null; const t = this.od.t - od; return { r: [(p[0] + q[0]) / 2, 1.08 + 0.035 * Math.sin(t * 15) * kl(1.6 - t, 0, 1), (p[1] + q[1]) / 2] as V }; }; this.chwyt(a, od, ile, cel); this.chwyt(b, od, ile, cel); }
  /** Objęcie: dłonie obu na plecach drugiej osoby, gdy są blisko. */
  private objecie(a: Zaw | Czlowiek, b: Zaw | Czlowiek, od: number, ile: number) { const rece = (x: Zaw | Czlowiek, y: Zaw | Czlowiek, h: number) => () => { const p = this.gdzie(x), q = this.gdzie(y), dx = q[0] - p[0], dz = q[1] - p[1], n = H(dx, dz) || 1; if (n > 1) return null; const ux = dx / n, uz = dz / n; return { l: [q[0] + ux * 0.1 + uz * 0.17, h, q[1] + uz * 0.1 - ux * 0.17] as V, r: [q[0] + ux * 0.1 - uz * 0.17, h + 0.1, q[1] + uz * 0.1 + ux * 0.17] as V }; }; this.chwyt(a, od, ile, rece(a, b, 1.22)); this.chwyt(b, od, ile, rece(b, a, 1.36)); }
  /** człowiek przy linii zajęty scenką zmiany */ zajety(id: string) { return !!this.zmiana && id.startsWith("trener|") && this.zmiana.wchodzi.some((z) => id === `trener|${z.sd}`); }
  get maChwyty() { return this.chwyty.size > 0 || this.krew.lista.size > 0; }
  /** Zawodnik w cięciu obrazu: stoi w `p`, patrzy w `patrz`, idzie do `cel`. */
  private przestawZ(z: Zaw, p: P2, patrz: P2, cel?: P2, v = 1.3) { const c = z.c, x = patrz[0] - p[0], y = patrz[1] - p[1], n = H(x, y) || 1; z.poza = false; z.a = null; z.bieg = null; z.stun = 0; c.p = [p[0], p[1]]; c.v = cel ? [(x / n) * v * 0.8, (y / n) * v * 0.8] : [0, 0]; c.h = [x / n, y / n]; c.cel = [p[0], p[1]]; c.celV = 0; c.y = c.vy = 0; zerujRuch(z); z.nrC = (z.nrC ?? 0) + 1; this.od.g.aktorzy.set(z.id, { x: cel?.[0] ?? p[0], y: cel?.[1] ?? p[1], v: cel ? v : 0, patrz }); }
  schodzi(id: string) { return this.idacy.has(id); }
  zawroc(id: string) { this.idacy.delete(id); }
  get wScence() { const t = this.od.t; return this.wlaczone && this.ujecia.some((u) => u.weszlo && t >= u.od && t < u.do); }
  czeka(id: string) { const Z = this.zmiana; return !!Z && (Z.wchodzi.some((z) => z.id === id) || (!Z.trwa && Z.schodzi.some((z) => z.id === id))); }
  /** Sędzia prowadzony przez scenkę: jego zamiar zamiast tego z SI. */
  zamiar(id: string): IntencjaSedziego | null { const q = this.sedzia.get(id); if (!q) return null; if (this.od.t > q.do) { this.sedzia.delete(id); return null; } return q.i; }
  pomin() { const g = this.od.g; if (this.cerem) { this.cerem.do = Math.min(this.cerem.do, this.od.t); this.napis = null; return; } if (this.koniecT >= 0) { this.koniecT = Math.min(this.koniecT, this.od.t); this.ujecia = []; return; } if (!this.ujecia.length) return; this.ujecia = []; this.wyg = null; if (this.poPiciu >= 0) this.wracajcie(); /* skrócona przerwa: wszyscy od razu na miejscach */ if (g.faza === "stop" && g.nast && !this.zmiana?.trwa) g.nast.czas = Math.min(g.nast.czas, g.tFazy + 0.3); }

  krok(dt: number) {
    const od = this.od, g = od.g, t = od.t; if (this.poMeczuT < 0 && od.nagrywaj && od.o.m.koniec && (od.koniecGotowy || od.o.m.karne)) this.poMeczu(); if (!this.ceremByla && od.nagrywaj && g.wzn?.typ === "srodek" && g.t < 2) { this.ceremByla = true; const q = od.o.m.min === 0 && this.wlaczone ? od.o.ceremonia?.() : null; if (q) this.ceremonia(q.typ, q.mistrz ?? 0); }
    if (this.cerem) { if (g.wzn) { g.wzn.od = g.t; g.wzn.gotowy = false; g.tFazy = 0; } if (t > this.cerem.do) { this.cerem = null; this.spuszczone = false; this.ujecia = []; g.aktorzy.clear(); if (g.wzn) g.rozpocznij(g.wzn.sd); } }
    this.roznyNisko();
    if (this.pozniej && t > this.pozniej.t) { const q = this.pozniej; this.pozniej = null; q.co(); } if (this.chcePic >= 0 && !this.ujecia.length && !this.zmiana?.trwa) { if (g.faza === "stop" && g.nast && !g.seria && g.nast.typ !== "karny") this.pijcie(); else if (g.faza === "gra" && t - this.chcePic > 25 && !g.strzal && Math.abs(g.b.p[0]) < 25) { g.zd.push({ r: "gwizdek" }); g.przerwa("sedziowski", g.posiada ?? 0, g.b.p[0], kl(g.b.p[2], -HZ + 2, HZ - 2), 1.5); } } if (this.poPiciu >= 0 && t > this.poPiciu) this.wracajcie(); if (this.pilkaPod) { const z = g.po.get(this.pilkaPod); if (z) { g.b.p = this.podPacha(z); g.b.v = [0, 0, 0]; g.b.w = [0, 0, 0]; } }
    for (const [id, q] of this.idacy) { const c = q.z.c, k = q.cele[0]; if (!k) { this.idacy.delete(id); od.zszedl(q.z); continue; } const poza = Math.abs(c.p[1]) > HZ + 0.3 || Math.abs(c.p[0]) > HX + 0.3; if (q.cele.length === 1 && !q.wita && H(c.p[0] - k[0], c.p[1] - k[1]) < 5) { q.wita = true; const T = od.ludzie.trener(q.z.sd), f = od.f; if (T && !this.zajety(T.id)) { T.stan = "scenka"; T.poza = null; T.po = undefined; T.v = 2; T.cele = [[k[0] * f - Math.sign(k[0] * f - c.p[0] * f || 1) * 0.55, HZ + 1.75]]; T.patrz = [c.p[0] * f, c.p[1] * f]; this.uscisk(q.z, T, t, 5); } } /* trener podaje rękę schodzącemu */ if (t < q.rusza) c.celV = 0; else { c.cel = [k[0], k[1]]; c.celV = poza ? 1.9 : q.v; } krokCiala(c, dt); const v = H(c.v[0], c.v[1]); q.z.fk = (q.z.fk + (v * dt) / dlKroku(v, q.z.wzrost)) % 1; if (H(c.p[0] - k[0], c.p[1] - k[1]) < 0.7) q.cele.shift(); }
    for (const u of this.ujecia) if (!u.weszlo && t >= u.od) { u.weszlo = true; u.wejscie?.(); } if (this.ujecia.length) this.ujecia = this.ujecia.filter((u) => t < u.do && !(u.weszlo && g.faza === "gra"));
    this.krew.krok(dt); this.krokPomocy(dt); if (this.leczony && t > this.leczony.do + 12) this.leczony = null; if (g.faza === "gra" && g.aktorzy.size) g.aktorzy.clear();
    const Z = this.zmiana; if (!Z) return;
    if (!Z.trwa) { if (g.faza === "stop" || (g.faza === "wznowienie" && !g.wzn?.rozb && !g.seria && !this.ujecia.length) || t - Z.od > 75 /* Przepis 3: zmiana tylko w przerwie w grze; zapas, gdyby piłka nie wyszła przez ponad minutę */) this.zacznijZmiane(); return; }
    const zeszli = Z.schodzi.every((z) => !this.idacy.has(z.id) || Math.abs(z.c.p[1]) > HZ || Math.abs(z.c.p[0]) > HX); if ((zeszli && t - Z.od > 1.8) || t - Math.max(Z.od, this.leczony?.do ?? 0) > (this.leczony ? 3 : 7)) { for (const z of Z.wchodzi) { z.poza = false; z.stun = 0; } this.zmiana = null; od.poZmianie(); }
    else if (g.faza === "stop" && g.nast) g.nast.czas = Math.max(g.nast.czas, g.tFazy + 0.4); else if (g.faza === "wznowienie" && g.wzn?.gotowy && !g.wzn.rozb) g.wzn.od = g.t; // Przepis 3: gra nie rusza, dopóki zmieniany nie zejdzie
  }

  /** Rożny, którego nie kopie gracz: kamera nisko za chorągiewką, wykonawca na pierwszym planie (kopiący palcem ma ujęcie z góry, żeby celować). */
  private rozny: Ujecie | null = null;
  private roznyNisko() {
    const g = this.od.g, t = this.od.t, w = g.wzn; if (this.rozny) { if (g.faza !== "wznowienie" || w?.typ !== "rozny") { this.rozny.do = Math.min(this.rozny.do, t + 0.45); this.rozny = null; } return; }
    if (!w || g.faza !== "wznowienie" || w.typ !== "rozny" || g.mala || g.czl === w.sd || g.seria || !this.wlaczone || this.ujecia.some((q) => t < q.do)) return; const sx = w.x >= 0 ? 1 : -1, sz = w.z >= 0 ? 1 : -1;
    this.rozny = { od: t, do: t + 30, szyb: 3, kadr: () => ({ poz: [sx * (HX + 0.95), 1.15, sz * (HZ + 2.5)], cel: [sx * (HX - 7), 1.35, sz * (HZ - 22)], fov: 44 }) }; this.ujecia.push(this.rozny);
  }
  /** Kamera scenki w układzie boiska silnika albo null — zwykła kamera meczu. */
  kamera(): KadrPrzerwy | null {
    const t = this.od.t, u = this.wlaczone ? this.ujecia.find((q) => q.weszlo && t >= q.od && t < q.do) : undefined; if (!u) { this.wyg = null; return null; } const k = u.kadr(); let w = this.wyg; if (!w || w.u !== u) w = this.wyg = { u, poz: [...k.poz], cel: [...k.cel], t };
    const a = 1 - Math.exp(-(t - w.t) * (u.szyb ?? 5)); w.t = t; for (let i = 0; i < 3; i++) { w.poz[i] += (k.poz[i] - w.poz[i]) * a; w.cel[i] += (k.cel[i] - w.cel[i]) * a; } return { poz: [...w.poz], cel: [...w.cel], fov: k.fov };
  }

  // ——— kto schodzi ———
  /** Zejście z boiska o własnych siłach: najbliższą linią, potem obok boiska do ławki (przy stronie ławek — prosto do niej). */
  /** Wyjmuje zawodnika z gry (ciało zostaje w scenie i idzie dalej samo). */
  wylacz(z: Zaw) { const g = this.od.g; z.poza = true; z.a = null; z.bieg = null; if (g.wl === z) g.wl = null; if (g.trzyma === z) g.trzyma = null; if (g.adresat === z) g.adresat = null; if (g.ster === z) g.ster = null; if (g.nast?.kto === z) g.nast.kto = undefined; if (g.wzn?.kto === z) g.przerwa(g.wzn.typ, g.wzn.sd, g.wzn.x, g.wzn.z, 0.3); }
  zejdz(z: Zaw, v: number, za: number) {
    const g = this.od.g, f = this.od.f, c = z.c, L = this.leczony?.z === z ? this.leczony : null; if (L) { v = 1.25; za = Math.max(za, L.do - this.od.t); } this.wylacz(z); const lawka: P2 = [f * (z.sd ? 8.5 : -8.5), f * (HZ + 2.4)], y = f * (HZ + 1.6);
    const cele: P2[] = Math.abs(y - c.p[1]) < 42 ? [[kl(c.p[0] * 0.55 + lawka[0] * 0.45, -30, 30), y], lawka] : (() => { const s = c.p[0] >= 0 ? 1 : -1, xk = s * (HX + 3.3); return [[kl(c.p[0], -HX + 1, HX - 1), -y], [xk, -y], [xk, y], lawka] as P2[]; })(); this.idacy.set(z.id, { z, cele, v, rusza: this.od.t + za });
  }
  /** Zmiana (albo kilka naraz): zmiennik staje przy linii środkowej i czeka na przerwę w grze. */
  zmien(schodzi: Zaw[], wchodzi: Zaw[]) {
    const f = this.od.f, Z = (this.zmiana ??= { schodzi: [], wchodzi: [], od: this.od.t, trwa: false }); if (Z.trwa) { Z.trwa = false; Z.schodzi = Z.schodzi.filter((z) => !this.idacy.has(z.id)); } for (const z of schodzi) if (!Z.schodzi.includes(z)) Z.schodzi.push(z);
    for (const z of wchodzi) { const i = Z.wchodzi.filter((q) => q.sd === z.sd).length, c = z.c; Z.wchodzi.push(z); z.poza = true; c.p = [f * (z.sd ? 1 : -1) * (1.1 + i * 0.85), f * (HZ + 0.9)]; c.v = [0, 0]; c.h = [0, -f]; c.cel = [...c.p]; c.celV = 0; }
    // trener daje wchodzącemu ostatnie wskazówki: staje obok, ręka na ramieniu
    for (const sd of [0, 1] as const) { const we = Z.wchodzi.filter((z) => z.sd === sd).at(-1), T = this.od.ludzie.trener(sd); if (!we || !T) continue; const x = we.c.p[0] * f, sx = sd ? 1 : -1; T.stan = "scenka"; T.po = undefined; T.poza = null; T.v = 2.6; T.cele = [[x + sx * 0.62, HZ + 1.35]]; T.patrz = [x, HZ + 0.7]; T.gest = null; this.chwyt(T, this.od.t + 1, 60, () => { const p = this.gdzie(T), q = we.c.p; return we.poza && H(p[0] - q[0], p[1] - q[1]) < 1.1 ? { [sd ? "r" : "l"]: [q[0] + (p[0] - q[0]) * 0.15, 1.5, q[1] + f * 0.05] as V } : null; }); }
  }
  /** ile razy gwizdnąć na koniec części gry (bierze scena: ludzie3d) */ gwizd = 0; /** podpis scenki (debiut, uraz głowy) */ napis: { tekst: string; od: number; do: number } | null = null;
  /** Bohater meczu schodzi: dwa gole, trzy udziały albo wyraźnie najlepsza ocena po 70. minucie. */
  private bohater(z: Zaw): boolean { const m = this.od.o.m, oc = (m.oceny ?? {}) as Record<string, number>, o = oc[z.id] ?? 0; return z.st.gole >= 2 || z.st.gole + z.st.as >= 3 || (m.min >= 70 && o >= 7.9 && o >= Math.max(...Object.values(oc), 0)); }
  /** Owacja: schodzi powoli, dziękuje trybunom, kamera idzie przed nim, w tle pełna trybuna. */
  private owacja(z: Zaw) { const t = this.od.t, c = z.c, f = this.od.f; this.od.ustawGest(z.id, "klaszcze", t + 0.6, t + 5); this.owacjaT = t; this.ujecia.push({ od: t + 0.5, do: t + 4.1, szyb: 2.5, kadr: () => ({ poz: [c.p[0] + 1.6 * f, 1.35, c.p[1] + 5 * f], cel: [c.p[0], 1.5, c.p[1]], fov: 27 }) }); if (this.zmiana) this.zmiana.od = Math.max(this.zmiana.od, t); }
  /** chwila ostatniej owacji (dźwięk braw) */ owacjaT = -9;
  private zacznijZmiane() {
    const od = this.od, g = od.g, t = od.t, f = od.f, Z = this.zmiana!; Z.trwa = true; Z.od = t; Z.schodzi.forEach((z, i) => { const boh = this.bohater(z); this.zejdz(z, boh ? 2.5 : 4.3, 0.25 + 0.3 * i); if (boh && this.wlaczone) this.owacja(z); }); const we = Z.wchodzi[0]; if (!we || g.faza === "gra") return;
    const T = od.sedziowie.get("T"), nr = (z?: Zaw) => (z ? od.o.dane(z.id).numer : ""), i0 = T && od.intencjeSedziow.get("T"), tablica = `${nr(we)} ↑  ${nr(Z.schodzi.find((z) => z.sd === we.sd))} ↓`, deb = Z.wchodzi.map((z) => ({ z, co: od.o.debiut?.(z.id) })).find((q) => q.co), start0 = Math.max(t, this.koniecUjec()) + 0.1, start = start0 + (deb ? 2.6 : 0); if (deb) { const d = deb.z; this.napis = { tekst: `${deb.co} · ${od.o.dane(d.id).nazwisko.toUpperCase()}`, od: start0 + 0.3, do: start0 + 4.6 }; this.ujecia.push({ od: start0, do: start, szyb: 2, kadr: () => ({ poz: [d.c.p[0] + 1.1 * f, 1.6, d.c.p[1] - 3.6 * f], cel: [d.c.p[0], 1.5, d.c.p[1]], fov: 21 }) }); }
    this.ujecia.push({ od: start, do: start + 2.3, szyb: 3, wejscie: () => { if (T) { this.przestaw("T", T, [0, f * (HZ + 1.3)], [0, -f]); this.sedzia.set("T", { do: this.od.t + 3.4, i: { ...(i0 ?? { id: "T", zadanie: "tablica zmian" }), ruch: { cel: [0, f * (HZ + 1.3)], v: 0, patrz: [0, 0], chod: "stoi" }, gest: { klip: "technicznyTablica", od: this.od.t, do: this.od.t + 3.4, tablica } } as IntencjaSedziego }); } },
      kadr: () => ({ poz: [we.c.p[0] * 0.55 + f * (we.sd ? -1 : 1) * 1.1, 1.55, f * (HZ - 4.6)], cel: [we.c.p[0] * 0.5, 1.45, f * (HZ + 1)], fov: 31 }) });
  }

  // ——— kartka ———
  kartka(z: Zaw, kolor: "zolta" | "czerwona") {
    const od = this.od, g = od.g, S = od.sedziowie.get("S"), c = z.c, t = od.t, t1 = t + 0.95, czerw = kolor === "czerwona"; z.stun = Math.max(z.stun, czerw ? 9 : 4.4); c.celV = 0; if (g.nast) g.nast.czas = Math.max(g.nast.czas, czerw ? 5.9 : 4.3); if (czerw) this.zejdz(z, 2.3, 3.9); if (!S) return; let ux = 1, uz = 0, s = 1;
    this.ujecia.push({ od: t1, do: t1 + 2, wejscie: () => { // sędzia staje dwa kroki od ukaranego, od strony środka boiska; kamera zza ramienia zawodnika
      const n = H(c.p[0], c.p[1]) || 1; ux = -c.p[0] / n; uz = -c.p[1] / n; c.v = [0, 0]; const cel: P2 = [c.p[0] + ux * 1.9, c.p[1] + uz * 1.9]; this.przestaw("S", S, [cel[0] + ux * 0.6, cel[1] + uz * 0.6], [-ux, -uz]); this.sedzia.set("S", { do: t1 + 3.2, i: { id: "S", ruch: { cel, v: 1.3, patrz: [c.p[0], c.p[1]], chod: "marsz" }, zadanie: "pokazuje kartkę", gest: { klip: "sedziaKartka", od: t1 + 0.05, do: t1 + 2.6, kartka: kolor } } as IntencjaSedziego }); c.h = [ux, uz]; z.nrC = (z.nrC ?? 0) + 1;
      const zasl = (k: number) => g.zaw.filter((q) => { if (q === z || q.poza) return false; const x = q.c.p[0] - c.p[0] - ux, y = q.c.p[1] - c.p[1] - uz, w = (-x * uz + y * ux) * k, b = Math.abs(x * ux + y * uz); return w > 0.3 && w < 5 && b < 2; }).length; s = zasl(1) > zasl(-1) ? -1 : 1; },
      kadr: () => ({ poz: [c.p[0] - ux * 0.75 - uz * s * 1.55, 1.52, c.p[1] - uz * 0.75 + ux * s * 1.55], cel: [c.p[0] + ux * 2.1 + uz * s * 0.1, 1.62, c.p[1] + uz * 2.1 - ux * s * 0.1], fov: 33 }) }); /* zza ramienia ukaranego: sędzia i kartka przodem do kamery (z boku było widać tylko jej krawędź) */
    // z sędzią rozmawia tylko kapitan (wytyczne IFAB): podchodzi po kartce, reszta zostaje z daleka
    const kap = this.rozmowca(z.sd); if (kap && kap !== z && !kap.poza && !kap.br && g.odl(kap, c.p[0], c.p[1]) < 45) { const n = H(c.p[0], c.p[1]) || 1; g.aktorzy.set(kap.id, { x: c.p[0] - (c.p[0] / n) * 3.4 + 1.1, y: c.p[1] - (c.p[1] / n) * 3.4, v: 3.4, patrz: [c.p[0] - (c.p[0] / n) * 1.9, c.p[1] - (c.p[1] / n) * 1.9] }); od.ustawGest(kap.id, "trenerZlosc", t + 3.4, t + 5); }
    this.pozy.set(z.id, { poza: "trenerZlosc", od: t1 + 1.4, do: t1 + 3.1 }); this.twarz(z, 2.95, czerw ? 2.7 : 1.3, 23);
  }

  // ——— kontuzja ———
  /** Uraz z silnika meczu: zawodnik pada, sędzia przerywa grę, podchodzi kolega, wbiegają lekarz i fizjoterapeuta. Potem wstaje: gra dalej albo powoli schodzi z nimi (zmiana, opatrzenie). */
  uraz(z: Zaw, glowa = false) {
    const od = this.od, g = od.g, t = od.t, c = z.c, f = od.f, T = glowa ? 11.5 : 8.8; this.badanie = glowa; this.glowaLez = null; if (z.poza || z.br || g.seria || g.faza === "gol" || g.faza === "koniec" || this.leczony || this.koniecT >= 0) return; g.upadek(z, T); this.leczony = { z, do: t + T };
    const w = g.wzn, sd = g.posiada ?? z.sd, b = g.b.p; if (g.faza === "gra") { g.zd.push({ r: "gwizdek" }); g.przerwa("sedziowski", sd, kl(b[0], -HX + 6, HX - 6), kl(b[2], -HZ + 2, HZ - 2), T + 0.7); } else if (g.faza === "stop" && g.nast) g.nast.czas = Math.max(g.nast.czas, g.tFazy + T + 0.7); else if (w) g.przerwa(w.typ, w.sd, w.x, w.z, T + 0.7);
    const kol = g.na(z.sd).filter((q) => q !== z && !q.br).sort((p, q) => g.odl(p, c.p[0], c.p[1]) - g.odl(q, c.p[0], c.p[1])); kol.slice(0, 2).forEach((q, i) => g.aktorzy.set(q.id, { x: c.p[0] - f * (1.3 + i * 0.5), y: c.p[1] - f * (0.9 - i * 1.9), v: 2.4, patrz: [c.p[0], c.p[1]] }));
    const n = H(-c.p[0] * 0.4, f * HZ - c.p[1]) || 1, ux = (-c.p[0] * 0.4) / n, uz = (f * HZ - c.p[1]) / n; (["fizjo", "lekarz"] as const).forEach((rola, i) => { const d = 11 + i * 1.6, p: P2 = [c.p[0] + ux * d + (i ? 0.7 : 0), c.p[1] + uz * d], q = noweCialo(rola, z.sd, false, { masa: 78, wzrost: 178, szyb: 55, przysp: 50, zwin: 50, sila: 55, rown: 55, wytrz: 60, skocz: 40 }, p); q.h = [-ux, -uz]; this.pomoc.set(rola, { c: q, sd: z.sd, rola, faza: 0, cele: [[c.p[0] + ux * 0.8 - uz * (i ? 0.75 : -0.35), c.p[1] + uz * 0.8 + ux * (i ? 0.75 : -0.35)]] }); });
    const kadr = (d: number, y: number, fov: number, cy: number, kat: number) => () => { const a = Math.atan2(ux, uz) + kat; return { poz: [c.p[0] + Math.sin(a) * d, y, c.p[1] + Math.cos(a) * d] as V, cel: [c.p[0] + ux * 0.35, cy, c.p[1] + uz * 0.35] as V, fov }; };
    this.ujecia.push({ od: t + 1.1, do: t + 3.2, szyb: 2, kadr: kadr(4.6, 1.05, 27, 0.4, 2.2) }, { od: t + 3.2, do: t + (glowa ? 9.6 : 7.2), szyb: 2, kadr: kadr(glowa ? 5.6 : 7.4, 1.6, 29, glowa ? 0.6 : 0.75, 1.15) });
  }
  /** uraz głowy: lekarz klęka przy głowie i ją bada (protokół wstrząśnienia mózgu) */ private badanie = false; /** gdzie leży głowa kontuzjowanego (układ silnika) — podaje obraz */ glowaLez: P2 | null = null; get leczonyId() { return this.leczony?.z.id ?? null; } get badaGlowe() { return this.badanie; }
  private krokPomocy(dt: number) {
    const t = this.od.t, f = this.od.f; for (const [id, q] of this.pomoc) { const kr = q.krew, L = kr ? (this.krew.ma(kr.z.id) && (kr.faza === "idzie" || kr.faza === "opatrunek") ? { z: kr.z, do: t + 1 } : null) : this.leczony, c = q.c, k = q.cele[0], d = k ? H(k[0] - c.p[0], k[1] - c.p[1]) : 0;
      q.bada = false; if (this.badanie && q.rola === "lekarz" && L && this.glowaLez && q.faza < 2) { const G = this.glowaLez, gx = G[0] - L.z.c.p[0], gz = G[1] - L.z.c.p[1], gn = H(gx, gz) || 1, m0: P2 = [G[0] + (gx / gn) * 0.5, G[1] + (gz / gn) * 0.5]; if (q.faza === 0) q.cele = [m0]; q.bada = q.faza === 1 && t < L.do - 2.4; }
      if (q.faza === 0) { if (d > 0.35) { c.cel = [k[0], k[1]]; c.celV = 4.6; q.poza = undefined; } else { q.faza = 1; q.cele = []; } } else if (q.faza === 1) { c.celV = 0; if (L) { const gl = q.bada ? this.glowaLez : null, x = (gl?.[0] ?? L.z.c.p[0]) - c.p[0], y = (gl?.[1] ?? L.z.c.p[1]) - c.p[1], n = H(x, y) || 1; obrocKu(c, x / n, y / n, Math.min(1, 8 * dt)); } q.poza = kr ? (kr.rana === "kolano" && kr.faza === "opatrunek" ? "trenerKucki" : undefined) : L && t < L.do - 2.3 ? "trenerKucki" : undefined; if (!L || t > L.do + 0.2) { q.faza = 2; q.cele = [[c.p[0] * 0.55 + f * (q.sd ? 8.5 : -8.5) * 0.45, f * (HZ + 1.8)], [f * (q.sd ? 11 : -7), f * (HZ + 2.4)]]; } }
      else { if (!k) { this.pomoc.delete(id); continue; } if (d < 0.6) q.cele.shift(); else { c.cel = [k[0], k[1]]; c.celV = L && L.z.poza ? 1.35 : 3.2; } } krokCiala(c, dt); }
  }

  // ——— koniec połowy i meczu ———
  /** Ostatni gwizdek połowy albo meczu: zawodnicy schodzą w stronę tunelu; po meczu zwycięzcy się cieszą, przegrani opuszczają głowy, przy remisie podają sobie ręce. Zwraca `true`, gdy scenka się skończyła. */
  koniecOkresu(mecz: boolean, zw?: 0 | 1, boh?: Zaw): boolean {
    const od = this.od, g = od.g, t = od.t, f = od.f; if (this.koniecT >= 0) return t > this.koniecT || !this.wlaczone;
    const dl = mecz ? 7.4 : 6; this.koniecT = t + dl; { const p = od.o.m.polowa; this.napis = { tekst: mecz ? "KONIEC MECZU" : p === 2 ? "KONIEC MECZU · BĘDZIE DOGRYWKA" : "PRZERWA", od: t + 0.3, do: t + dl - 0.3 }; this.gwizd = mecz ? 3 : 2; } /* gwizdek i napis od razu, nie po scence */ g.faza = "koniec"; g.tFazy = 0; g.wzn = g.nast = null; g.wl = g.trzyma = g.adresat = null; this.ujecia = []; const roz = zw !== undefined ? (zw ? -1 : 1) : od.przewagaGoli(), wyg = !mecz || !roz ? -1 : roz > 0 ? 0 : 1, na = g.zaw.filter((z) => !z.poza); g.aktorzy.clear();
    for (const [i, z] of na.entries()) { z.bieg = null; if (z.a && z.a.r !== "upadek") z.a = null; const kx = f * ((i % 5) - 2) * 1.5; if (!mecz || wyg < 0) { g.aktorzy.set(z.id, { x: kx, y: f * (HZ + 1), v: 1.45 + ((i * 7) % 5) * 0.13 }); if (mecz && i % 3 === 0) od.ustawGest(z.id, "klaszcze", t + 1 + (i % 4) * 0.6, t + 4 + (i % 4) * 0.6); } }
    if (mecz && wyg >= 0) { const W = na.filter((z) => z.sd === wyg), P = na.filter((z) => z.sd !== wyg), s = boh ?? W.filter((z) => !z.br).sort((a, b) => b.st.gole * 5 + b.st.as * 2 + b.linia - (a.st.gole * 5 + a.st.as * 2 + a.linia))[0] ?? W[0]; W.forEach((z, i) => { if (z === s) g.aktorzy.set(z.id, { x: z.c.p[0], y: z.c.p[1], v: 0, patrz: [z.c.p[0], f * HZ] }); else { const a = i * 0.7; g.aktorzy.set(z.id, { x: s.c.p[0] + Math.cos(a) * (1.1 + (i % 3) * 0.55), y: s.c.p[1] + Math.sin(a) * (1.1 + (i % 3) * 0.55), v: 5.4, patrz: [s.c.p[0], s.c.p[1]] }); } if (i % 2 === 0) this.pozy.set(z.id, { poza: "radosc", od: t + 1.6 + (i % 4) * 0.5, do: t + 5.6 + (i % 3) * 0.5 }); }); P.forEach((z, i) => { g.aktorzy.set(z.id, { x: z.c.p[0] * 0.8, y: z.c.p[1] + f * 5, v: i % 3 ? 0.9 : 0 }); if (i % 3 !== 1) od.ustawGest(z.id, "lawkaZaGlowe", t + 0.5 + (i % 4) * 0.4, t + 5 + (i % 3) * 0.6); });
      this.szeroko(s, t + 1.1, 3); const pr = P.filter((z) => !z.br).sort((a, b) => g.odl(a, 0, 0) - g.odl(b, 0, 0))[0]; if (pr) this.twarz(pr, 4.1, 2.4); return false; }
    if (!mecz) { const sd = (od.o.m.moja === "gosc" ? 1 : 0) as 0 | 1, L = od.ludzie, T = L.trener(sd), z = na.filter((q) => q.sd === sd && !q.br).sort((a, b) => a.c.zmecz - b.c.zmecz)[0], sx = sd ? 1 : -1, t0 = t + 3.3; if (T && z) this.ujecia.push({ od: t0, do: t0 + 2.6, szyb: 3, wejscie: () => { const B = (x: number, y: number): P2 => [x * f, y * f]; this.przestawZ(z, B(sx * 2, HZ - 5.5), B(sx * 0.6, HZ + 3), B(sx * 0.7, HZ + 1.6), 1.35); L.ustaw(T, [sx * 2.62, HZ - 5.5], [sx * 1.2, HZ + 3]); T.v = 1.35; T.cele = [[sx * 1.3, HZ + 1.6]]; T.gest = null; /* jedna ręka na ramieniu zawodnika, druga idzie zwyczajnie */ this.chwyt(T, t0, 4, () => { const p = this.gdzie(T), q = z.c.p; return H(p[0] - q[0], p[1] - q[1]) < 1.1 ? { [sd ? "r" : "l"]: [q[0] + (p[0] - q[0]) * 0.1 - f * 0, 1.46, q[1] - f * 0.12] as V } : null; }); }, kadr: () => ({ poz: [(sx * 0.9) * f, 1.55, (HZ + 1.4) * f], cel: [(z.c.p[0] * 0.5 + this.gdzie(T)[0] * 0.5), 1.38, z.c.p[1]], fov: 30 }) }); }
    const kto = na.filter((z) => !z.br).sort((a, b) => Math.abs(a.c.p[1] - f * 4) + Math.abs(a.c.p[0]) - Math.abs(b.c.p[1] - f * 4) - Math.abs(b.c.p[0])); if (kto[0]) this.twarz(kto[0], 1.3, 2, 22); if (mecz && kto[1]) this.twarz(kto[1], 3.4, 2, 22); return false;
  }
  nowyOkres() { if (this.od.o.mala && this.od.t > 1) this.syrena = 1; this.mowia = null; this.krew.wyczysc(); this.koniecT = -1; this.chcePic = this.poPiciu = -1; this.bidony.clear(); this.chwyty.clear(); this.ujecia = []; this.od.g.aktorzy.clear(); this.pozy.clear(); this.leczony = null; this.pomoc.clear(); }
  /** Szeroki kadr grupy (radość wokół bohatera). */
  private szeroko(z: Zaw, od: number, ile: number) { const c = z.c, f = this.od.f; this.ujecia.push({ od, do: od + ile, szyb: 2, kadr: () => { const kraj = Math.abs(c.p[0]) > HX - 6; /* przy bramce kamera staje od strony boiska, nie za siatką i słupem piłkochwytu */ return { poz: [c.p[0] + (kraj ? -Math.sign(c.p[0]) * 4.8 : -f * 3.4), 1.7, kl(c.p[1] + f * 7.6, -HZ - 1.5, HZ + 1.5)], cel: [c.p[0], 1.2, c.p[1]], fov: 34 }; } }); }

  // ——— przed pierwszym gwizdkiem: minuta ciszy, szpaler dla mistrza ———
  private cerem: { do: number } | null = null; private ceremByla = false; /** spuszczone głowy (minuta ciszy) */ spuszczone = false;
  private ceremonia(typ: "cisza" | "szpaler", mistrz: 0 | 1) {
    const od = this.od, g = od.g, f = od.f, t = od.t, B = (x: number, y: number): P2 => [x * f, y * f], sedzia = (id: string, p: P2, h: P2, T: number) => { const c = od.sedziowie.get(id); if (!c) return; this.przestaw(id, c, p, h); this.sedzia.set(id, { do: t + T, i: { ...(od.intencjeSedziow.get(id) ?? { id, zadanie: "stoi" }), ruch: { cel: p, v: 0, patrz: [p[0] + h[0] * 5, p[1] + h[1] * 5], chod: "stoi" }, gest: undefined } as unknown as IntencjaSedziego }); };
    if (typ === "cisza") { const T = 11.4; this.cerem = { do: t + T }; this.spuszczone = true; this.napis = { tekst: "MINUTA CISZY", od: t + 0.5, do: t + T - 0.4 }; for (const sd of [0, 1] as const) { const Z = g.na(sd); Z.forEach((z, i) => { const a = (g.dr[sd].kier > 0 ? Math.PI : 0) + ((i - (Z.length - 1) / 2) / Z.length) * Math.PI * 0.9; this.przestawZ(z, [Math.cos(a) * 9.15, Math.sin(a) * 9.15], [0, 0]); }); } sedzia("S", B(0, -0.6), [0, f], T); sedzia("A1", B(-1.5, -0.6), [0, f], T); sedzia("A2", B(1.5, -0.6), [0, f], T);
      const luk = (s: number, t0: number) => () => { const a = (s > 0 ? 0 : Math.PI) + (this.od.t - t0 - 1.6) * 0.16 * s; return { poz: [Math.cos(a) * 3.6, 1.6, Math.sin(a) * 3.6 + 0.4 * f] as V, cel: [Math.cos(a) * 9.15, 1.45, Math.sin(a) * 9.15] as V, fov: 30 }; };
      this.ujecia.push({ od: t + 0.05, do: t + 4.8, szyb: 6, kadr: () => { const u = this.od.t - t; return { poz: [0, 6.4 - u * 0.35, (25 - u * 0.7) * f], cel: [0, 0.9, 0], fov: 38 }; } }, { od: t + 4.8, do: t + 8.1, szyb: 6, kadr: luk(-1, t + 4.8) }, { od: t + 8.1, do: t + T, szyb: 6, kadr: luk(1, t + 8.1) }); return; }
    const T = 9.6, M = g.na(mistrz), R = g.na((1 - mistrz) as 0 | 1); this.cerem = { do: t + T }; this.napis = { tekst: "SZPALER DLA MISTRZA", od: t + 0.5, do: t + T - 0.5 };
    R.forEach((z, i) => { const s = i % 2 ? 1 : -1, y = 12 + Math.floor(i / 2) * 2.1; this.przestawZ(z, B(s * 1.75, y), B(0, y + 1.5)); od.ustawGest(z.id, "klaszcze", t + 0.2 + (i % 4) * 0.15, t + T); }); M.forEach((z, i) => this.przestawZ(z, B((i % 2 ? 0.35 : -0.35), HZ - 5.5 + i * 1.5), B(0, 0), B((i % 2 ? 1 : -1) * (1 + i * 0.5), 3 - (i % 3)), 1.75)); sedzia("S", B(4.6, 9), [-f, 0.3 * f], T);
    this.ujecia.push({ od: t + 0.05, do: t + 4.9, szyb: 4, kadr: () => ({ poz: [2.6 * f, 1.75, 5.4 * f], cel: [0, 1.3, 19 * f], fov: 36 }) }, { od: t + 4.9, do: t + T, szyb: 3, kadr: () => { const z = M[0].c.p; return { poz: [z[0] - 4.4 * f, 1.5, z[1] - 1.6 * f], cel: [z[0], 1.45, z[1] + 1.2 * f], fov: 34 }; } });
  }

  // ——— przerwa na nawodnienie, rozmowa z sędzią ———
  private chcePic = -1; private poPiciu = -1; private stali = new Map<string, [number, number, number, number]>(); /** kto trzyma bidon (rysuje obraz/ludzie3d.ts) */ readonly bidony = new Set<string>();
  /** Upał: sędzia zarządza przerwę przy najbliższym zatrzymaniu gry. */ nawodnienie() { this.chcePic = this.od.t; }
  /** Drużyny przy swoich ławkach: trener tłumaczy w środku koła, zawodnicy piją; potem wszyscy wracają na miejsca. */
  private pijcie() {
    const od = this.od, g = od.g, f = od.f, L = od.ludzie, t0 = od.t + 1.1, B = (x: number, y: number): P2 => [x * f, y * f], Y = HZ - 2.7, X = (sd: number) => (sd ? 8.8 : -8.8); this.chcePic = -1; this.stali.clear(); for (const z of g.zaw) if (!z.poza) this.stali.set(z.id, [z.c.p[0], z.c.p[1], z.c.h[0], z.c.h[1]]); g.nast!.czas = Math.max(g.nast!.czas, g.tFazy + 9.6); this.poPiciu = t0 + 8.1; const moj = od.o.m.moja === "gosc" ? 1 : 0;
    const kadr = (sd: number, dx: number, d: number, fov: number) => () => ({ poz: [(X(sd) + dx) * f, 1.95, (Y + d) * f] as V, cel: [(X(sd) - dx * 0.25) * f, 1.2, (Y - 0.9) * f] as V, fov });
    this.ujecia.push({ od: t0, do: t0 + 4.3, szyb: 2, wejscie: () => { for (const sd of [0, 1] as const) { const T = L.trener(sd), Z = g.na(sd); if (T) { L.ustaw(T, [X(sd), Y + 0.5], [X(sd), Y - 3]); T.gest = "trenerDyryguje"; T.gestDo = t0 + 7.8; } Z.forEach((z, i) => { const a = Math.PI * (0.92 + (1.16 * i) / Math.max(1, Z.length - 1)), c = z.c; this.przestawZ(z, B(X(sd) + Math.cos(a) * 2.3, Y + Math.sin(a) * 1.9 + 0.2), B(X(sd), Y + 0.5)); if (i % 3 === 2) return; this.bidony.add(z.id); const s0 = t0 + 0.5 + ((i * 7) % 5) * 0.8; this.chwyt(z, s0, 2.1, () => ({ r: [c.p[0] + c.h[0] * 0.17 - c.h[1] * 0.05, z.wzrost * 0.0088, c.p[1] + c.h[1] * 0.17 + c.h[0] * 0.05] })); }); } }, kadr: kadr(moj, moj ? -2.4 : 2.4, 3.3, 46) }, { od: t0 + 4.3, do: t0 + 8, szyb: 2, kadr: kadr(1 - moj, moj ? 2.6 : -2.6, 3, 44) });
  }
  /** futsal: od kiedy do kiedy trenerzy mówią do drużyn (gesty rysuje obraz/ludzie3d.ts) i ile razy ma zabrzmieć syrena stolika */ mowia: { od: number; do: number } | null = null; syrena = 0;
  /** Futsal, Przepis 7: minuta dla drużyny, która ma wznowić grę. Obie piątki schodzą do swoich ławek i stają wokół trenera za linią boczną (na boisku nie wolno mu mówić), potem wszyscy wracają na miejsca. */
  czasDruzyny(sd: 0 | 1, nazwa: string) {
    const od = this.od, g = od.g, f = od.f, t = od.t; this.syrena = 1; if (!this.wlaczone || !g.nast) return; const D = szczegolyDyscypliny3d("futsal", 2 * HX, 2 * HZ), B = (x: number, y: number): P2 => [x * f, y * f], M = (q: 0 | 1): P2 => { const l = q ? D.lawki.gosc : D.lawki.dom; return [q ? l.x0 + 0.5 : l.x1 - 0.5, l.z - 1.15]; }, t0 = t + 1.7, T = 8.4;
    this.napis = { tekst: `CZAS DLA DRUŻYNY · ${nazwa.toUpperCase()}`, od: t + 0.3, do: t + 4.4 }; this.stali.clear(); for (const z of g.zaw) if (!z.poza) { this.stali.set(z.id, [z.c.p[0], z.c.p[1], z.c.h[0], z.c.h[1]]); const [X, Y] = M(z.sd as 0 | 1); g.aktorzy.set(z.id, { x: X * f, y: (Y - 1.2) * f, v: 2.1 + (z.c.zmecz < 0.3 ? 0.5 : 0) }); }
    g.nast.czas = Math.max(g.nast.czas, g.tFazy + 1.7 + T + 0.5); this.poPiciu = t0 + T; this.mowia = { od: t0 - 0.4, do: t0 + T };
    const kolo = () => { for (const q of [0, 1] as const) { const [X, Y] = M(q); g.na(q).forEach((z, i, l) => { const a = Math.PI * (1.08 + (0.84 * i) / Math.max(1, l.length - 1)), c = z.c; this.przestawZ(z, B(X + Math.cos(a) * 1.5, Y + Math.sin(a) * 1.05), B(X, Y + 0.1)); if (i % 2 || Y + Math.sin(a) * 1.05 < HZ + 0.1) return; this.bidony.add(z.id); this.chwyt(z, t0 + 0.6 + i * 0.7, 2, () => ({ r: [c.p[0] + c.h[0] * 0.17 - c.h[1] * 0.05, z.wzrost * 0.0088, c.p[1] + c.h[1] * 0.17 + c.h[0] * 0.05] })); }); } };
    const przod = (q: 0 | 1, s: number) => () => { const [X, Y] = M(q), u = this.od.t - t0; return { poz: [(X + s * (2.1 - u * 0.09)) * f, 1.82, (Y - 4.3) * f] as V, cel: [(X - s * 0.1) * f, 1.34, (Y - 0.35) * f] as V, fov: 36 }; }, bok = (q: 0 | 1, s: number) => () => { const [X, Y] = M(q); return { poz: [(X + s * 3.3) * f, 1.66, (Y - 0.95) * f] as V, cel: [X * f, 1.4, (Y - 0.45) * f] as V, fov: 34 }; }, s = sd ? -1 : 1, r = (1 - sd) as 0 | 1; // druga kamera od strony środka boiska
    this.ujecia = []; this.ujecia.push({ od: t0, do: t0 + 3.6, szyb: 3, wejscie: kolo, kadr: przod(sd, s) }, { od: t0 + 3.6, do: t0 + 5.9, szyb: 3, kadr: bok(sd, s) }, { od: t0 + 5.9, do: t0 + T, szyb: 3, kadr: przod(r, -s) });
  }
  private wracajcie() { const g = this.od.g; this.poPiciu = -1; this.mowia = null; this.bidony.clear(); for (const z of g.zaw) { if (z.poza) continue; const c = g.cele.get(z.id), q = this.stali.get(z.id); if (c) this.przestawZ(z, c, [g.nast?.x ?? 0, g.nast?.z ?? 0]); else if (q) this.przestawZ(z, [q[0], q[1]], [q[0] + q[2] * 5, q[1] + q[3] * 5]); } g.aktorzy.clear(); for (const sd of [0, 1] as const) { const T = this.od.ludzie.trener(sd); if (T) this.od.ludzie.zwolnij(T); } }
  /** Kto rozmawia z sędzią: kapitan, a gdy jest nim bramkarz albo go nie ma — najbardziej doświadczony z pola. */
  private rozmowca(sd: 0 | 1): Zaw | undefined { const g = this.od.g, m = this.od.o.m, k = g.po.get((sd ? m.gosc : m.dom).opaska ?? ""); return k && !k.poza && !k.br ? k : g.na(sd).filter((z) => !z.br).sort((a, b) => b.u.przew - a.u.przew)[0]; }
  /** Sporna decyzja (karny bez kartki): z sędzią rozmawia tylko kapitan, reszta stoi co najmniej 4 m dalej (wytyczne IFAB). */
  kapitan(sd: 0 | 1) {
    const od = this.od, g = od.g, t = od.t, S = od.sedziowie.get("S"), kap = this.rozmowca(sd); if (!S || !kap || kap.poza || kap.br || g.odl(kap, S.p[0], S.p[1]) > 38 || !this.wlaczone) return; if (g.nast) g.nast.czas = Math.max(g.nast.czas, 4.9); const x = kap.c.p[0] - S.p[0], y = kap.c.p[1] - S.p[1], n = H(x, y) || 1, ux = x / n, uz = y / n; g.aktorzy.set(kap.id, { x: S.p[0] + ux * 1.35, y: S.p[1] + uz * 1.35, v: 5.4, patrz: [S.p[0], S.p[1]] });
    g.na(sd).filter((q) => q !== kap && !q.br && g.odl(q, S.p[0], S.p[1]) < 9).forEach((q, i) => { const a = Math.atan2(q.c.p[1] - S.p[1], q.c.p[0] - S.p[0]); g.aktorzy.set(q.id, { x: S.p[0] + Math.cos(a) * (4.6 + (i % 3) * 0.7), y: S.p[1] + Math.sin(a) * (4.6 + (i % 3) * 0.7), v: 2, patrz: [S.p[0], S.p[1]] }); if (i % 2 === 0) od.ustawGest(q.id, "lawkaZaGlowe", t + 0.4 + i * 0.2, t + 2.2 + i * 0.2); });
    this.ujecia.push({ od: t + 1.7, do: t + 4.6, szyb: 3, wejscie: () => { const k = kap.c; if (H(k.p[0] - S.p[0], k.p[1] - S.p[1]) > 2) this.przestawZ(kap, [S.p[0] + ux * 1.7, S.p[1] + uz * 1.7], [S.p[0], S.p[1]], [S.p[0] + ux * 1.35, S.p[1] + uz * 1.35], 1.2); od.ustawGest(kap.id, "trenerZlosc", od.t + 0.3, od.t + 2.4); this.sedzia.set("S", { do: od.t + 2.8, i: { ...(od.intencjeSedziow.get("S") ?? { id: "S", zadanie: "rozmowa z kapitanem" }), ruch: { cel: [S.p[0], S.p[1]], v: 0, patrz: [k.p[0], k.p[1]], chod: "stoi" } } as IntencjaSedziego }); }, kadr: () => { const mx = (S.p[0] + kap.c.p[0]) / 2, mz = (S.p[1] + kap.c.p[1]) / 2; return { poz: [mx - uz * 4.4, 1.5, mz + ux * 4.4], cel: [mx, 1.48, mz], fov: 27 }; } });
  }

  // ——— cieszynka przy ławce ———
  /** Strzelec wpada w ramiona trenera i rezerwowych, koledzy dobiegają (cieszynka „ławka” z profilu zawodnika). */
  doLawki(z: Zaw, za: number, ile: number) {
    const od = this.od, g = od.g, f = od.f, t = od.t, L = od.ludzie, T = L.trener(z.sd); if (!T || !this.wlaczone) return; const sx = z.sd ? 1 : -1, X = sx * 8.7, B = (x: number, y: number): P2 => [x * f, y * f];
    this.ujecia.push({ od: t + za, do: t + za + ile + 2, szyb: 2.5, wejscie: () => {
      this.przestawZ(z, B(X - sx * 1.2, HZ - 7), B(X, HZ + 1), B(X, HZ - 0.15), 6.6); L.ustaw(T, [X, HZ + 1.7], [X - sx * 1.2, HZ - 7]); T.v = 3.6; T.cele = [[X, HZ + 0.42]]; this.objecie(T, z, t + za + 0.75, ile - 0.8);
      L.rezerwowi(z.sd).slice(0, 6).forEach((q, i) => { const a = (0.12 + 0.76 * (i / 5)) * Math.PI; L.ustaw(q, [q.c.p[0], HZ + 2.05], [X, HZ - 4]); q.v = 4.2; q.cele = [[X + Math.cos(a) * 1.25, HZ + 0.35 + Math.sin(a) * 0.95]]; q.patrz = [X, HZ + 0.1]; q.po = i % 3 === 1 ? "lawkaRadosc" : "radosc"; });
      g.na(z.sd).filter((q) => q !== z && !q.br).sort((p, q) => g.odl(p, z.c.p[0], z.c.p[1]) - g.odl(q, z.c.p[0], z.c.p[1])).slice(0, 4).forEach((q, i) => { this.przestawZ(q, B(X - sx * (3.5 + i * 1.7), HZ - 9.5 - (i % 2) * 2), B(X, HZ), B(X + (i - 1.5) * 0.95, HZ - 1.25 - (i % 2) * 0.35), 6.8); this.pozy.set(q.id, { poza: "radosc", od: this.od.t + 1.7 + i * 0.2, do: this.od.t + ile }); }); },
      kadr: () => ({ poz: [(X - sx * 5.6) * f, 1.6, (HZ - 5.4) * f], cel: [(X + (z.c.p[0] * f - X) * 0.35) * f, 1.3, (HZ + 0.1) * f], fov: 34 }) });
  }

  // ——— po meczu ———
  private poMeczuT = -1; private pozniej: { t: number; co: () => void } | null = null;
  /** Po „KONIEC MECZU”: podziękowanie rywali, zawodnik meczu (piłka za hat-trick), ukłon pod trybuną, uścisk trenerów. Niczego nie wstrzymuje — z meczu można wyjść w każdej chwili. */
  poMeczu() {
    const od = this.od, g = od.g, f = od.f, t = od.t, L = od.ludzie, m = od.o.m; if (this.poMeczuT >= 0 || !this.wlaczone || !g.zaw.length) return; this.poMeczuT = t; g.faza = "koniec"; g.tFazy = 0; this.ujecia = []; this.pozy.clear(); this.chwyty.clear(); g.aktorzy.clear(); const B = (x: number, y: number): P2 => [x * f, y * f];
    const oc = (m.oceny ?? {}) as Record<string, number>, gole = (z: Zaw) => (m.gole ?? []).filter((q) => (q as { strzelec?: string }).strzelec === z.id && (q as { typ?: string }).typ !== "samoboj").length, naj = [...g.zaw].sort((a, b) => (oc[b.id] ?? 0) - (oc[a.id] ?? 0))[0], hat = g.zaw.find((z) => gole(z) >= 3), r = od.przewagaGoli(), wyg = od.wygralSerie ?? (r > 0 ? 0 : r < 0 ? 1 : -1);
    const para = ([0, 1] as const).map((sd) => g.zaw.filter((z) => z.sd === sd && !z.poza && !z.br && z !== naj).sort((a, b) => b.linia - a.linia || (oc[b.id] ?? 0) - (oc[a.id] ?? 0))[0]);
    g.zaw.filter((z) => !z.poza).forEach((z, i) => g.aktorzy.set(z.id, { x: z.c.p[0] * 0.9, y: z.c.p[1] + f * 6, v: 0.9 + (i % 4) * 0.12 }));
    if (para[0] && para[1]) { const [a, b] = para, t0 = t + 0.3; this.ujecia.push({ od: t0, do: t0 + 4.1, szyb: 2, wejscie: () => { this.przestawZ(a, B(-2.1, 5), B(2, 5), B(-0.46, 5)); this.przestawZ(b, B(2.1, 5), B(-2, 5), B(0.46, 5)); this.uscisk(a, b, t0 + 1.1, 1.5); this.objecie(a, b, t0 + 2.75, 1.2); this.pozniej = { t: t0 + 2.6, co: () => { for (const [z, x] of [[a, -0.31], [b, 0.31]] as const) g.aktorzy.set(z.id, { x: x * f, y: 5 * f, v: 0.8, patrz: [-x * f, 5 * f] }); } }; this.koszulki = { a: a.id, b: b.id, od: t0 + 2.6 }; g.zaw.filter((z) => !z.poza && z !== a && z !== b).forEach((z, i) => { if (H(z.c.p[0], z.c.p[1] - 5 * f) < 5) { const k = 7 + (i % 4); this.przestawZ(z, B((i % 2 ? 1 : -1) * k, 1 - (i % 5) * 2), B(0, 30)); } }); }, kadr: () => ({ poz: [0.9 * f, 1.5, 9.4 * f], cel: [0, 1.28, 5 * f], fov: 31 }) }); }
    const boh = hat ?? naj, t1 = t + 4.4; if (boh) this.ujecia.push({ od: t1, do: t1 + 5.4, szyb: 3, wejscie: () => { this.przestawZ(boh, B(0, -9), B(0.6, 4), B(0.5, -2.5), 1.05); this.pilkaPod = hat ? boh.id : null; if (hat) this.chwyt(boh, t1, 14, () => { const p = this.podPacha(boh); return { l: [p[0] + boh.c.h[1] * 0.1, p[1] - 0.05, p[2] - boh.c.h[0] * 0.1] }; }); else od.ustawGest(boh.id, "klaszcze", t1 + 0.6, t1 + 5.2); g.zaw.filter((z) => !z.poza && z !== boh && Math.abs(z.c.p[0]) < 4 && Math.abs(z.c.p[1] * f + 5) < 9).forEach((z, i) => this.przestawZ(z, B((i % 2 ? 1 : -1) * (6 + i), -14 - i), B(0, -30))); }, kadr: () => ({ poz: [boh.c.p[0] + 0.9 * f, 1.5, boh.c.p[1] + 4.3 * f], cel: [boh.c.p[0], 1.42, boh.c.p[1]], fov: 27 }) });
    const D = g.zaw.filter((z) => z.sd === (wyg < 0 ? 0 : wyg) && !z.poza), t2 = t1 + 5.4; this.ujecia.push({ od: t2, do: t2 + 3.8, szyb: 1.5, wejscie: () => { this.pilkaPod = null; D.forEach((z, i) => { const x = (i - (D.length - 1) / 2) * 1.12; this.przestawZ(z, B(x, -HZ + 3.2 + (i % 3) * 0.25), B(x * 0.9, -HZ - 12)); if (wyg >= 0 && i % 3 === 1) this.pozy.set(z.id, { poza: "radosc", od: t2 + 0.7 + (i % 4) * 0.3, do: t2 + 6.6 }); else od.ustawGest(z.id, "klaszcze", t2 + 0.2 + (i % 5) * 0.2, t2 + 7); }); }, kadr: () => { const u = this.od.t - t2; return { poz: [(-5.5 + u * 0.7) * f, 2.1, (-HZ + 10.5) * f], cel: [(0.5 + u * 0.3) * f, 2.6, (-HZ - 3) * f], fov: 44 }; } },
      { od: t2 + 3.8, do: t2 + 7, szyb: 2, kadr: () => { const u = this.od.t - t2 - 3.8; return { poz: [(6.4 - u * 0.5) * f, 1.6, (-HZ - 1.6) * f], cel: [(1.2 - u * 0.4) * f, 1.35, (-HZ + 3.3) * f], fov: 36 }; } });
    const A = L.trener(0), Z = L.trener(1), t3 = t2 + 7; if (A && Z) this.ujecia.push({ od: t3, do: t3 + 3.6, szyb: 2, wejscie: () => { L.ustaw(A, [1.4, HZ + 1.3], [6, HZ + 1.3]); L.ustaw(Z, [5.4, HZ + 1.3], [1, HZ + 1.3]); A.v = Z.v = 1.3; A.cele = [[2.96, HZ + 1.3]]; Z.cele = [[3.84, HZ + 1.3]]; this.uscisk(A, Z, t3 + 1.05, 1.9); g.zaw.filter((z) => !z.poza).forEach((z, i) => g.aktorzy.set(z.id, { x: f * ((i % 5) - 2) * 1.6, y: f * (HZ + 1), v: 1.4 + (i % 5) * 0.1 })); }, kadr: () => ({ poz: [5.2 * f, 1.6, (HZ - 3.2) * f], cel: [3.4 * f, 1.32, (HZ + 1.3) * f], fov: 28 }) });
  }
  /** piłka meczowa niesiona pod pachą (hat-trick) */ pilkaPod: string | null = null; private podPacha(z: Zaw): V { const c = z.c, h = c.h; return [c.p[0] + h[0] * 0.05 + h[1] * 0.27, 1.02 + c.y, c.p[1] + h[1] * 0.05 - h[0] * 0.27]; }
  /** wymiana koszulek: kto z kim i od kiedy każdy trzyma koszulkę rywala (rysuje ją obraz) */ koszulki: { a: string; b: string; od: number } | null = null;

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
