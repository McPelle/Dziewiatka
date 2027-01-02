// WYKONANIE EMOCJI w meczu: partytury z układacza (ukladacz.ts) zamienia na drogę ciała w silniku i zlecenia ruchu dla obrazu (ruch/emocje.ts). Nikt nie jest przestawiany w cięciu: strzelec naprawdę biegnie tam, dokąd chce,
// koledzy naprawdę do niego dobiegają, a pokonani zostają tam, gdzie zastał ich gol. Kamera (przerwy.ts) idzie za tym, co się dzieje. Wspólne dla 11, hali i plaży. Czasy i promienie: MODEL.
import { Los } from "../ruch/skladacz";
import { sytuacjaMeczu, type Sytuacja } from "../ruch/czekanie";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { HX, HZ, kl, type P2, type Strona } from "../gra/model";
import type { Zaw } from "../gra/gra";
import type { OdgrywaczGra } from "../odgrywaczGra";
import { ulozScene, type Odcinek, type OsobaE, type Partytura, type Scena, type ZdarzenieE } from "./ukladacz";

type V3 = [number, number, number]; const H = Math.hypot, NISKO = /slizg|naKolana|klek|siad|lezy|naPlecach|padW|przysiad/;
/** Co układ ma wiedzieć o osobie poza boiskiem: gole w karierze (talia ruchów), były klub, charakter. */ export interface DaneEmocji { nrGola?: number; ulubiony?: string; bylyKlub?: boolean; lider?: boolean }
interface Stan { i: number; od: number; zl: ZlecRuchu | null; /** prędkość wejścia w ślizg */ v0: number; /** skąd ruszył na tym odcinku i w którą stronę */ a: P2; /** ostatnio na ziemi: zanim pobiegnie, wstaje */ nisko: boolean; wstaje: number; p: Record<string, V3>; odsw: number; nr: number }
export interface WDrodze { /** zmienia się z każdym odcinkiem */ nr: string; odc: Odcinek; T: number; p: Record<string, V3> }

/** Ktoś, kto gra w scenie, w układzie boiska silnika: zawodnik albo człowiek przy linii (ten żyje w układzie obrazu). */
interface Os { id: string; sd: Strona; c: { p: readonly number[]; v: readonly number[]; h: readonly number[] }; zmecz: number; wzrost: number; br: boolean; rola: Sytuacja["rola"]; zajety: boolean; idz(x: number, y: number, v: number, patrz?: P2 | null): void }
export class WykonanieEmocji {
  scena: Scena | null = null; private z: ZdarzenieE | null = null; private t0 = 0; private nr = 0; private stany = new Map<string, Stan>(); private naKroki = new Map<string, WDrodze>(); private strzelone = new Map<string, number>();
  constructor(private od: OdgrywaczGra) {}
  /** Zdarzenie na boisku: każdy dostaje swoją partyturę. `czas` — ile trwa cała scena [s]. */
  start(co: ZdarzenieE["co"], sd: Strona, czas: number, kto?: string, podal?: string, winny?: string): Scena {
    const od = this.od, g = od.g, m = od.o.m, mala = od.o.mala?.dysc, dl = HX * 2, sz = HZ * 2, po: [number, number] = [g.dr[0].gole, g.dr[1].gole], przed: [number, number] = [...po]; if (co === "gol") przed[sd] = Math.max(0, przed[sd] - 1); if (kto && co === "gol") this.strzelone.set(kto, (this.strzelone.get(kto) ?? 0) + 1);
    const osoby: OsobaE[] = g.zaw.filter((q) => !q.poza).map((q) => { const l = new Los(`cechy|${q.id}`), D = od.o.emocje?.(q.id) ?? null, t = l.n(), opaska = m.dom.opaska === q.id || m.gosc.opaska === q.id; return { id: q.id, sd: q.sd as 0 | 1, rola: q.id === kto ? "strzelec" : q.id === podal ? "podajacy" : q.id === winny ? "winny" : q.br ? "bramkarz" : opaska ? "kapitan" : "pole", p: [q.c.p[0], q.c.p[1]], ekspresja: kl(0.25 + 0.75 * t, 0, 1), opanowanie: kl(1 - t + l.kolo(0, 0.25), 0, 1), przywodca: kl((opaska ? 0.6 : 0.2) + (D?.lider ? 0.3 : 0) + l.kolo(0.1, 0.2), 0, 1), nrGola: (D?.nrGola ?? 0) + (this.strzelone.get(q.id) ?? 1) - 1, ...(D?.ulubiony ? { ulubiony: D.ulubiony } : {}), ...(D?.bylyKlub ? { bylyKlub: true } : {}) }; });
    if (!mala) for (const q of od.ludzie.osoby.values()) { const t = new Los(`cechy|${q.id}`).n(); osoby.push({ id: q.id, sd: q.sd, rola: q.rola, p: [q.c.p[0] * od.f, q.c.p[1] * od.f], ekspresja: kl(0.2 + 0.8 * t, 0, 1), opanowanie: 1 - t, przywodca: q.rola === "trener" ? 0.8 : 0.3 }); }
    const lawki = mala ? undefined : ([0, 1] as const).map((s): P2 => { const T = od.ludzie.trener(s)?.c.p ?? [s ? 8.6 : -8.6, HZ + 1.5]; return [T[0] * od.f, T[1] * od.f]; }) as unknown as readonly [P2, P2], min = mala === "plaza" ? 36 : mala === "futsal" ? 40 : m.polowa > 2 ? 120 : 90, puchar = !!m.puchar;
    this.z = { co, sd, przed, po, minuta: m.min, minut: min, stawka: kl((puchar ? 0.6 : 0.38) + (m.derby ? 0.25 : 0), 0, 1), klucz: `${od.o.ziarno}|${this.nr}`, podloze: mala === "futsal" ? "parkiet" : mala === "plaza" ? "piasek" : "trawa", boisko: { dl, sz }, kier: g.dr[sd].kier as 1 | -1, osoby, strzelec: kto, podajacy: podal, winny, lawki, zaBramka: true, czas };
    this.scena = ulozScene(this.z); this.t0 = od.t; this.nr++; this.stany.clear(); this.naKroki.clear(); return this.scena;
  }
  stop(): void { if (!this.scena) return; const g = this.od.g; for (const id of this.scena.partytury.keys()) { if (g.po.has(id)) g.aktorzy.delete(id); else { const q = this.od.ludzie.osoby.get(id); if (q) this.od.ludzie.zwolnij(q); } } this.scena = null; this.z = null; this.stany.clear(); this.naKroki.clear(); }
  partytura(id: string): Partytura | null { return this.scena?.partytury.get(id) ?? null; }
  /** chwila sceny [s] */ get t(): number { return this.od.t - this.t0; }
  /** który odcinek trwa u tej osoby i od kiedy naprawdę go wykonuje */ teraz(id: string): { o: Odcinek; od: number } | null { const s = this.stany.get(id), q = this.scena?.partytury.get(id); return s && q?.odcinki[s.i] ? { o: q.odcinki[s.i], od: s.od } : null; }

  private os(id: string): Os | null {
    const g = this.od.g, z = g.po.get(id); if (z) return z.poza ? null : { id, sd: z.sd, c: z.c, zmecz: kl((z.c.zmecz - 0.4) / 0.35, 0, 1), wzrost: z.wzrost, br: z.br, rola: z.br ? "bramkarz" : "zawodnik", zajety: !!z.a, idz: (x, y, v, patrz) => { g.aktorzy.set(id, { x, y, v, ...(patrz ? { patrz } : {}) }); } };
    const q = this.od.g.mala ? undefined : this.od.ludzie.osoby.get(id), f = this.od.f; if (!q) return null; const c = q.c; return { id, sd: q.sd, c: { p: [c.p[0] * f, c.p[1] * f], v: [c.v[0] * f, c.v[1] * f], h: [c.h[0] * f, c.h[1] * f] }, zmecz: 0, wzrost: 180, br: false, rola: q.rola, zajety: false, idz: (x, y, v, patrz) => { q.stan = "scenka"; q.poza = q.gest = null; q.po = undefined; q.v = v; q.cele = v > 0.05 && H(x * f - c.p[0], y * f - c.p[1]) > 0.35 ? [[x * f, y * f]] : []; q.patrz = patrz ? [patrz[0] * f, patrz[1] * f] : [c.p[0] + c.h[0] * 4, c.p[1] + c.h[1] * 4]; } };
  }
  /** Siedzi na ławce i ma coś zrobić na stojąco: wstaje z krzesła (miejsce przesuwa się nad stopy, obraz liczy to jako ten sam ruch). */
  private zKrzesla(id: string): boolean { const q = this.od.ludzie.osoby.get(id); if (!q || q.stan !== "siedzi") return false; q.stan = "scenka"; q.c.p[1] -= 0.48; return true; }

  /** Co krok silnika: kto zaczyna następny odcinek, dokąd biegnie, kto już stoi na miejscu i robi swoje. */
  krok(): void {
    const S = this.scena, g = this.od.g; if (!S) return; const t = this.t; for (const [id, P] of S.partytury) {
      const z = this.os(id); if (!z || z.zajety) continue; let s = this.stany.get(id); if (!s) this.stany.set(id, (s = { i: -1, od: 0, zl: null, v0: 0, a: [0, 0], nisko: false, wstaje: -1, p: {}, odsw: 0, nr: 0 })); let i = s.i; while (i + 1 < P.odcinki.length && t >= P.odcinki[i + 1].od) i++; if (i < 0) { if (g.po.has(id)) z.idz(z.c.p[0] + z.c.v[0] * 0.35, z.c.p[1] + z.c.v[1] * 0.35, 0); continue; }
      if (!g.po.has(id) && this.od.ludzie.osoby.get(id)?.stan === "siedzi") { if (P.odcinki[i].postawa === "siedzi") { s.i = i; continue; } /* zostaje na ławce */ if (this.zKrzesla(id)) { s.nisko = true; s.wstaje = t; s.i = i; s.od = t; s.zl = null; s.a = [z.c.p[0], z.c.p[1]]; this.naKroki.delete(id); continue; } }
      if (i !== s.i) { s.i = i; s.od = t; s.zl = null; s.v0 = H(z.c.v[0], z.c.v[1]); s.a = [z.c.p[0], z.c.p[1]]; this.naKroki.delete(id); if (s.nisko && P.odcinki[i].nogi.r === "droga") s.wstaje = t; }
      const o = P.odcinki[i], c = z.c; if (--s.odsw <= 0) { s.odsw = 7; this.punkty(z, s.p, P); } if (P.z) this.bark(z, s.p, P.z);
      if (s.wstaje >= 0) { /* był na ziemi: najpierw wstaje */ const T = g.po.has(id) ? 1.05 : 0.75; if (t - s.wstaje < T) { z.idz(c.p[0], c.p[1], 0, [c.p[0] + c.h[0] * 4, c.p[1] + c.h[1] * 4]); if (!s.zl) s.zl = this.zlec(z, s, { ...o, nogi: { r: "stoi" }, ruch: "wstaje", l: undefined, pr: undefined }, T); continue; } s.wstaje = -1; s.nisko = false; s.zl = null; s.a = [c.p[0], c.p[1]]; }
      if (o.nogi.r === "droga") { const q = o.nogi, dx = q.cel[0] - c.p[0], dy = q.cel[1] - c.p[1], d = H(dx, dy), D = H(q.cel[0] - s.a[0], q.cel[1] - s.a[1]) || 1, nx = -(q.cel[1] - s.a[1]) / D, ny = (q.cel[0] - s.a[0]) / D, L = q.luk * d * 0.55; z.idz(q.cel[0] + nx * L, q.cel[1] + ny * L, q.v * (d < 2.2 ? 0.45 + 0.25 * d : 1), P.z ? this.doKogo(P.z, c.p) ?? [c.p[0] + dx * 2, c.p[1] + dy * 2] : [q.cel[0] + (q.cel[0] - s.a[0]), q.cel[1] + (q.cel[1] - s.a[1])]); if (!this.naKroki.has(id)) this.naKroki.set(id, { nr: `${id}|${this.nr}|${i}`, odc: o, T: o.do - t, p: s.p }); continue; }
      const v = H(c.v[0], c.v[1]), slizg = o.ruch.startsWith("slizg"), cz = t - s.od; if (slizg) { /* na kolanach sunie i wytraca prędkość */ const v1 = Math.max(0, s.v0 - (this.z!.podloze === "trawa" ? 3.1 : 4.6) * Math.max(0, cz - 0.25)); if (v1 > 0.05) z.idz(c.p[0] + c.h[0] * 3, c.p[1] + c.h[1] * 3, v1); else z.idz(c.p[0], c.p[1], 0); }
      else z.idz(c.p[0], c.p[1], 0, P.z && !s.zl ? this.doKogo(P.z, c.p) : null);
      /* stoi: zaczyna, gdy wyhamował; w ślizg, pad i gwiazdę wchodzi z biegu */ if (!s.zl && (slizg || /^(gwiazda|padWPiasek|uklon|wyskok)/.test(o.ruch) || v < 0.55 || cz > 0.6)) { s.zl = this.zlec(z, s, o.nogi.r === "klip" && o.ruch === "wstaje" ? { ...o, l: undefined, pr: undefined } : o, Math.max(0.6, o.do - t)); s.nisko = NISKO.test(o.ruch); if (o.ruch === "wstaje") s.nisko = false; }
    }
  }
  private zlec(z: Os, s: Stan, o: Odcinek, T: number): ZlecRuchu { const c = z.c; return { nr: `${z.id}|emo|${this.nr}|${s.i}|${s.nr++}`, co: "emocja", rodzaj: o.ruch, noga: "r", tK: this.t, t: 0, T, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1], pilka: [c.p[0] + c.h[0], 1, c.p[1] + c.h[1]], kier: [c.h[0], 0, c.h[1]], sila: this.scena!.sila, v: H(c.v[0], c.v[1]), zmecz: z.zmecz, emo: { odc: o, znak: this.scena!.partytury.get(z.id)!.znak, syt: this.sytuacja(z), p: s.p } }; }
  private sytuacja(z: Os): Sytuacja { const M = sytuacjaMeczu; return { rola: z.rola, zmecz: z.zmecz, zimno: M.zimno, goraco: M.goraco, deszcz: M.deszcz, napiecie: M.napiecie, nastroj: 0, podloze: M.podloze, widzi: ["pilka", "kolega", "trybuny"] }; }
  /** Zlecenie dla obrazu w tej chwili: osoba stoi w miejscu i coś robi całym ciałem. */ zlecenie(id: string): ZlecRuchu | null { const s = this.stany.get(id); if (!s?.zl) return null; const c = this.os(id)?.c; if (!c) return null; return { ...s.zl, t: this.t - s.zl.tK, x: c.p[0], z: c.p[1], hx: c.h[0], hz: c.h[1] }; }
  /** Idzie albo biegnie: ręce i wzrok na ten odcinek. */ wDrodze(id: string): WDrodze | null { return this.naKroki.get(id) ?? null; }
  private doKogo(id: string, p: readonly number[]): P2 | null { const q = this.os(id); return q && H(q.c.p[0] - p[0], q.c.p[1] - p[1]) > 0.2 ? [q.c.p[0], q.c.p[1]] : null; }
  /** Barki tej osoby, przy której stoi: gdzie kłaść dłonie. Lewa na bliższy lewej. */
  private bark(z: Os, p: Record<string, V3>, kto: string): void { const q = this.os(kto); if (!q) return; const c = q.c, sk = q.wzrost / 180, n = NISKO.test(this.teraz(kto)?.o.ruch ?? "") ? 0.95 : 1.44, L: V3 = [c.p[0] + c.h[1] * 0.17 - c.h[0] * 0.04, n * sk, c.p[1] - c.h[0] * 0.17 - c.h[1] * 0.04], R: V3 = [c.p[0] - c.h[1] * 0.17 - c.h[0] * 0.04, n * sk, c.p[1] + c.h[0] * 0.17 - c.h[1] * 0.04], lewo = (v: V3): number => (v[0] - z.c.p[0]) * z.c.h[1] - (v[2] - z.c.p[1]) * z.c.h[0]; if (lewo(L) >= lewo(R)) { p.barkL = L; p.barkP = R; } else { p.barkL = R; p.barkP = L; } }
  /** Na co patrzy i co pokazuje (układ boiska); kilka razy na sekundę. */
  private punkty(z: Os, p: Record<string, V3>, P: Partytura): void {
    const od = this.od, g = od.g, Z = this.z!, x = z.c.p[0], y = z.c.p[1], mala = !!od.o.mala, oczy = (id?: string): V3 | null => { const q = id && id !== z.id ? this.os(id) : null; return q ? [q.c.p[0], (NISKO.test(this.teraz(q.id)?.o.ruch ?? "") ? 1.05 : 1.62) * (q.wzrost / 180), q.c.p[1]] : null; }, X = HX, Y = HZ;
    let kol: Zaw | null = null, d0 = 1e9; for (const q of g.dr[z.sd].z) if (q.id !== z.id && !q.poza) { const d = H(q.c.p[0] - x, q.c.p[1] - y); if (d < d0) { d0 = d; kol = q; } } const zaBr = X - Math.abs(x) < (Y - Math.abs(y)) * 1.2; p.trybuny = zaBr ? [Math.sign(x || 1) * (X + (mala ? 9 : 22)), mala ? 4 : 9, y * 1.3] : [x * 1.1, mala ? 4 : 9, Math.sign(y || 1) * (Y + (mala ? 9 : 22))]; p.kolega = oczy(P.z) ?? oczy(kol?.id) ?? [x + z.c.h[0] * 5, 1.5, y + z.c.h[1] * 5]; const po = oczy(Z.podajacy), wi = oczy(Z.winny); if (po) p.podajacy = po; else p.podajacy = p.kolega; if (wi) p.winny = wi; p.pilka = [g.b.p[0], g.b.p[1], g.b.p[2]]; p.siatka = [Z.kier * (X + 1), 0.6, 0]; p.tablica = [x >= 0 ? X + 9 : -X - 9, mala ? 5 : 14, 0]; p.srodek = [0, 1, 0]; const s = od.sedziowie.get("S"); if (s) p.sedzia = [s.p[0], 1.6, s.p[1]]; const l = Z.lawki?.[z.sd]; p.lawka = l ? [l[0], 1.4, l[1]] : [x * 0.3, 1.2, od.f * Y]; const k = od.przerwy.miejsceKamery; p.kamera = k ? [k[0], k[1], k[2]] : [x * 0.6, mala ? 4 : 9, od.f * (Y + 18)];
  }
}
