// Ludzie wokół boiska: trenerzy w strefie technicznej, rezerwowi (ławka i rozgrzewka), podający piłki. Układ OBRAZU (ławki stoją zawsze po stronie kamery TV),
// nie boiska silnika — w 2. połowie strony się nie zamieniają. Dotąd ławki były puste, a piłka na aut czy róg pojawiała się znikąd.
import { krokCiala, noweCialo, obrocKu, type Cialo } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { Zdarzenie } from "./gra/gra";
import { H, HX, HZ, kl, type P2, type Strona } from "./gra/model";
import { R } from "../../../src/ui/mecz3d/rdzen/pilka";
import type { OdgrywaczGra } from "./odgrywaczGra";
import { naObraz, type UsciskOsoby } from "./podanieReki";
import { sytuacjaMeczu } from "./ruch/czekanie";
import { CZAS_REKAMI, pilkaWRekach } from "./ruch/rekami";
import type { ZlecRuchu } from "./ruch/zlecenie";

type V = [number, number, number];
/** Ławka gospodarzy i gości: pierwszy fotel, rozstaw, rząd (three/lawkaRezerwowych3d: UKLAD_MECZ3D). */
const FOTEL = { x: [-12, 6], co: 0.62, z: HZ + 2.66, ile: 7 } as const;
export type StanLudzi = "stoi" | "siedzi" | "grzeje" | "scenka";
export interface Czlowiek { id: string; sd: Strona; rola: "trener" | "rezerwowy"; c: Cialo; stan: StanLudzi; /** klip całego ciała */ poza: string | null; /** gest górą ciała (nogi idą dalej) */ gest: string | null; gestDo: number; fotel: number; cele: P2[]; v: number; patrz: P2 | null; dl: { l?: V; r?: V } | null; /** uścisk dłoni (układ obrazu) */ us?: UsciskOsoby | null; /** co robi, gdy dojdzie na miejsce (scenka) */ po?: string; /** następna decyzja */ do: number; /** numer cięcia (przestawiony) */ nrC: number; /** miejsce na ławce albo przy niej (układ obrazu) */ dom?: P2; /** asystent, fizjoterapeuta: nie grzeje się z rezerwowymi */ sztab?: boolean; /** wstaje z krzesła: od kiedy i który raz */ wst?: { od: number; nr: number } | null; /** idzie na swoje miejsce, żeby usiąść */ wraca?: boolean }
/** Ktoś z ławki hali albo plaży: kto to i gdzie jest jego miejsce (z obiektu, układ obrazu). */
export interface NaLawce { id: string; sd: Strona; rola: "trener" | "rezerwowy"; sztab?: boolean; x: number; z: number; siedzi: boolean }
export interface Podajacy { x: number; z: number; kat: number; /** od kiedy znów ma piłkę */ od: number; /** chwila, w której piłka wychodzi mu z rąk (ostatni rzut) i jak rzuca */ rzut?: number; jak?: "dolny" | "oburacz" | "bark"; lewa?: boolean; /** dokąd rzuca */ cel?: readonly [number, number]; /** obok niego leży następna piłka: po której stronie ciała */ zapas?: 1 | -1 | 0; /** następną po rzucie podnosi sam */ podniesie?: boolean }
/** Gdzie przy nim leży zapasowa piłka: pół kroku przed nim i trochę w bok (MODEL: piłki rozłożone wokół boiska jak przy grze wieloma piłkami). */ export const zapasowa = (p: Podajacy, kat = p.kat): [number, number] => { const s = (p.zapas || 1) * 0.24, S = Math.sin(kat), C = Math.cos(kat); return [p.x + S * 0.4 + C * s, p.z + C * 0.4 - S * s]; };
/** ile trwa wstanie z krzesła [s] */ const WSTAJE = 0.85, /** stopy siedzącego są przed krzesłem: o tyle przesuwa się miejsce osoby, gdy wstaje i siada [m] */ STOPY = 0.48;
const CIALO = { masa: 78, wzrost: 180, szyb: 55, przysp: 50, zwin: 50, sila: 55, rown: 55, wytrz: 60, skocz: 40 };

/** Piłka od podającego: skąd, dokąd, kiedy. `nowa` — gra już się nią wznawia. */ export interface LotPodania { a: V; b: V; od: number; do: number; nowa?: boolean }
/** Gdzie jest w chwili `t`: do rąk leci łukiem, na ziemię — łuk, niskie odbicie i dotoczenie się na miejsce. */
export function pilkaPodana(L: LotPodania, t: number): V {
  const T = L.do - L.od, u = Math.min(1, Math.max(0, (t - L.od) / T)), { a, b } = L, luk = (x: number, y: number, s: number, k: number): number => x + (y - x) * k + 4.9 * s * s * k * (1 - k); if (b[1] > 0.5) return [a[0] + (b[0] - a[0]) * u, luk(a[1], b[1], T, u), a[2] + (b[2] - a[2]) * u];
  const k = u < 0.6 ? (u / 0.6) * 0.72 : u < 0.8 ? 0.72 + ((u - 0.6) / 0.2) * 0.17 : 1 - 0.11 * (1 - (u - 0.8) / 0.2) ** 2, y = u < 0.6 ? luk(a[1], R, T * 0.6, u / 0.6) : u < 0.8 ? luk(R, R, T * 0.2, (u - 0.6) / 0.2) : R; return [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k];
}

export class Ludzie {
  readonly osoby = new Map<string, Czlowiek>(); readonly podajacy: Podajacy[] = [];
  /** piłka rzucona przez podającego: skąd, dokąd, kiedy */ lot: LotPodania | null = null; /** piłka, która wypadła za boisko i jeszcze tam leży */ zgubiona: { p: V; do: number } | null = null;
  private ziarno = 1; private spis = -9; private juzRzucil = -1; private ost: V = [0, 0, 0];
  constructor(private od: OdgrywaczGra) {}
  private los() { this.ziarno = (this.ziarno * 16807) % 2147483647; return this.ziarno / 2147483647; }
  private ma(z: number) { return this.od.o.m[z ? "gosc" : "dom"]; }
  /** rezerwowi z ławki, najpierw siedzący */ rezerwowi(sd: Strona) { return [...this.osoby.values()].filter((q) => q.sd === sd && q.rola === "rezerwowy").sort((a, b) => Number(b.stan === "siedzi") - Number(a.stan === "siedzi") || a.fotel - b.fotel); }
  trener(sd: Strona) { return this.osoby.get(`trener|${sd}`); }
  /** punkt układu obrazu ↔ boiska silnika (ten sam obrót) */ naBoisko(p: P2): P2 { const f = this.od.f; return [p[0] * f, p[1] * f]; }

  /** Hala i plaża: ludzie z ławek stoją i siedzą tam, gdzie postawił ich obiekt. Od tej chwili żyją tak samo jak na dużym boisku. `grz` — gdzie się grzeją (od, do, z). */
  private spisMaly: NaLawce[] = []; private grz: (readonly [number, number, number] | null)[] = [null, null];
  zglos(L: readonly NaLawce[], grz: readonly (readonly [number, number, number] | null)[]): void { this.spisMaly = [...L]; this.grz = [...grz]; this.ziarno = 7 + [...String(this.od.o.ziarno)].reduce((h, q) => (h * 31 + q.charCodeAt(0)) % 2147483000, 7); this.przegladMaly(); }
  /** czy ktoś z ławek jest zgłoszony (w hali i na plaży dopiero, gdy scena ich zbuduje) */ get zywi(): boolean { return !this.od.o.mala || this.spisMaly.length > 0; }
  private przegladMaly(): void {
    const g = this.od.g, gra = (id: string): boolean => { const q = g.po.get(id); return !!q && !q.poza; }; for (const q of [...this.osoby.values()]) if (gra(q.id)) this.osoby.delete(q.id);
    for (const q of this.spisMaly) if (!this.osoby.has(q.id) && !gra(q.id) && !this.od.ciala.has(q.id) /* jeszcze schodzi */) { const c = noweCialo(q.id, q.sd, false, CIALO, [q.x, q.z]); c.h = [0, -1]; this.osoby.set(q.id, { id: q.id, sd: q.sd, rola: q.rola, c, stan: q.siedzi ? "siedzi" : "stoi", poza: null, gest: null, gestDo: -1, fotel: 0, cele: [], v: 1.3, patrz: null, dl: null, do: this.od.t + 1 + this.los() * 4, nrC: 0, dom: [q.x, q.z], sztab: q.sztab }); }
    /* od 8. minuty dwóch z drużyny grzeje się za końcem ławki i co kilka minut się zmienia (MODEL) */ for (const sd of [0, 1] as const) { const Z = this.grz[sd], R = [...this.osoby.values()].filter((q) => q.sd === sd && q.rola === "rezerwowy" && !q.sztab), grzeje = R.filter((q) => q.stan === "grzeje"), ile = !Z || this.od.o.m.min < 8 || this.od.o.m.koniec ? 0 : R.length > 4 ? 2 : R.length > 2 ? 1 : 0; if (grzeje.length < ile) { const S = R.filter((q) => q.stan === "siedzi" && !this.od.o.dane(q.id).br), q = S[Math.floor(this.los() * S.length)]; if (q) { this.wstan(q); q.stan = "grzeje"; q.v = 2.2; q.do = this.od.t + 2; this.zmianaGrz[sd] = this.od.t + 70 + this.los() * 60; } } else if (grzeje.length && (grzeje.length > ile || this.od.t > this.zmianaGrz[sd])) { this.wroc(grzeje[0]); this.zmianaGrz[sd] = this.od.t + 70 + this.los() * 60; } }
  }
  private zmianaGrz = [0, 0];
  /** Futsal: po zmianie stron drużyny siadają na drugich ławkach (art. 8: po przerwie ławka jest po stronie, której drużyna broni). Kamera i tak ma wtedy cięcie, więc nikt nie przechodzi przez boisko na oczach widza. */
  private poStronie: 1 | -1 = 1; private naSwoichLawkach(): void { const s = this.od.lawkaPo(1); if (s === this.poStronie) return; this.poStronie = s; for (const q of this.osoby.values()) { q.c.p[0] *= -1; if (q.dom) q.dom[0] *= -1; if (q.stan !== "siedzi") { q.c.p = q.dom ? [q.dom[0], q.dom[1]] : q.c.p; q.stan = q.rola === "trener" || q.sztab ? "stoi" : "siedzi"; q.cele = []; q.wraca = false; } q.c.v = [0, 0]; q.c.cel = [q.c.p[0], q.c.p[1]]; q.poza = q.gest = null; q.wst = null; q.nrC++; q.do = this.od.t + 1 + this.los() * 4; }
    this.spisMaly = this.spisMaly.map((q) => ({ ...q, x: -q.x })); this.grz = this.grz.map((z) => (z ? ([-z[1], -z[0], z[2]] as const) : null)); }
  /** Podnosi się z krzesła: miejsce osoby przechodzi nad stopy, a ciało wstaje tam, gdzie siedziało. */
  wstan(q: Czlowiek): void { if (q.stan !== "siedzi") return; q.stan = "scenka"; q.c.p[1] -= STOPY; q.c.v = [0, 0]; q.wst = { od: this.od.t, nr: (q.wst?.nr ?? 0) + 1 + q.nrC * 100 }; q.wraca = false; }
  /** Zlecenie ruchu dla obrazu, gdy osoba wstaje z krzesła (układ boiska jak w emocjach). */
  zlecenie(q: Czlowiek): ZlecRuchu | null { const w = q.wst, t = this.od.t, f = this.od.f, c = q.c; if (!w || t - w.od >= WSTAJE) return null; const M = sytuacjaMeczu; return { nr: `${q.id}|wstaje|${w.nr}|${Math.round(w.od * 60)}`, co: "emocja", rodzaj: "wstaje", noga: "r", tK: w.od, t: t - w.od, T: WSTAJE, x: c.p[0] * f, z: c.p[1] * f, hx: c.h[0] * f, hz: c.h[1] * f, pilka: [c.p[0] * f, 1, c.p[1] * f], kier: [c.h[0] * f, 0, c.h[1] * f], sila: 0.4, v: 0, zmecz: 0, emo: { znak: 0, p: {}, syt: { rola: q.rola, zmecz: 0, zimno: M.zimno, goraco: M.goraco, deszcz: M.deszcz, napiecie: M.napiecie, nastroj: 0, podloze: M.podloze, widzi: ["pilka"] }, odc: { od: 0, do: WSTAJE, nogi: { r: "stoi" }, postawa: "stoi", patrz: "pilka", mina: "", pochyl: 0, skret: 0, ruch: "wstaje" } } }; }
  /** Idzie na swoje miejsce: staje przed krzesłem, odwraca się do boiska i siada. */
  private wroc(q: Czlowiek): void { const [x, y] = q.dom ?? [q.c.p[0], q.c.p[1]]; q.stan = "scenka"; q.wraca = true; q.poza = q.gest = null; q.patrz = null; q.v = 1.5; q.cele = [[x, y - 0.95], [x, y - STOPY]]; }
  /** Wraca na swoje miejsce (odwołana zmiana). */ naMiejsce(q: Czlowiek): void { this.wroc(q); }
  /** Zmiana w locie: krzesło tego, kto wszedł, należy teraz do tego, kto zszedł. */ zamienMiejsce(kto: string, teraz: string): void { this.spisMaly = this.spisMaly.map((q) => (q.id === kto ? { ...q, id: teraz } : q)); }
  /** Ktoś prosto z boiska dosiada się na ławkę: dochodzi do krzesła i siada (`odRazu` — już siedzi). */
  dosiada(id: string, sd: Strona, dom: P2, p: P2, h: P2, v: P2, odRazu = false): void { const c = noweCialo(id, sd, false, CIALO, odRazu ? dom : p); c.h = odRazu ? [0, -1] : [h[0], h[1]]; c.v = [v[0], v[1]]; const q: Czlowiek = { id, sd, rola: "rezerwowy", c, stan: "siedzi", poza: null, gest: null, gestDo: -1, fotel: 0, cele: [], v: 1.9, patrz: null, dl: null, do: this.od.t + 2 + this.los() * 4, nrC: odRazu ? 1 : 0, dom: [dom[0], dom[1]] }; this.osoby.set(id, q); if (!odRazu) { this.wroc(q); q.v = 1.9; } }
  private siada(q: Czlowiek): boolean { const c = q.c, d = q.dom!; q.patrz = [c.p[0], c.p[1] - 8]; if (c.h[1] > -0.96 || H(c.v[0], c.v[1]) > 0.12) return false; q.stan = "siedzi"; q.wraca = false; q.c.p = [d[0], d[1]]; q.c.v = [0, 0]; q.c.h = [0, -1]; q.poza = q.gest = null; return true; }

  /** Spis osób przed pierwszym krokiem meczu: scena buduje je jeszcze pod ekranem składów. */
  przygotuj() { const t = this.od.t; if (this.od.o.mala) { if (this.spisMaly.length && this.od.g.faza !== "gol") this.naSwoichLawkach(); if (this.spisMaly.length && t - this.spis > 1.5) { this.spis = t; this.przegladMaly(); } return; } if (!this.podajacy.length) this.start(); if (t - this.spis > 1.5) { this.spis = t; this.przeglad(); } }
  krok(dt: number) {
    const od = this.od, g = od.g, t = od.t, f = od.f; this.przygotuj();
    const bx = g.b.p[0] * f, bz = g.b.p[2] * f;
    const ch = od.przerwy.maChwyty; for (const q of this.osoby.values()) {
      const c = q.c; q.us = ch ? naObraz(od.przerwy.podanie(q.id), f) : null; q.dl = ch ? od.przerwy.dlonie(q.id) : null; if (q.us?.lewa) q.dl = { ...(q.dl ?? {}), l: q.us.lewa }; if (q.wst && t - q.wst.od < WSTAJE) { c.celV = 0; c.v = [0, 0]; continue; } if (q.stan === "scenka" && !q.cele.length) { if (q.wraca) { if (this.siada(q)) continue; } else if (g.faza === "gra" && !od.przerwy.zajety(q.id) && !od.lotne.zajety(q.id)) this.zwolnij(q); } if (q.stan === "siedzi") { if (q.gest && t > q.gestDo) q.gest = null; continue; }
      if (t > q.do && q.stan !== "scenka") { if (q.rola === "trener") this.pomyslTrenera(q, bx); else this.pomyslRozgrzewki(q, bx); }
      if (q.gest && t > q.gestDo) q.gest = null; const k = q.cele[0]; if (k && !q.poza) { c.cel = [k[0], k[1]]; const d = H(k[0] - c.p[0], k[1] - c.p[1]); c.celV = d < 0.25 ? 0 : Math.min(q.v, 0.7 + d * 1.6); if (d < 0.35) { q.cele.shift(); if (!q.cele.length && q.po) { q.poza = q.po; q.po = undefined; } } } else c.celV = 0;
      krokCiala(c, dt); const v = H(c.v[0], c.v[1]); if (v < 0.6) { const p = q.patrz ?? [bx, bz], x = p[0] - c.p[0], y = p[1] - c.p[1], n = H(x, y); if (n > 0.3) obrocKu(c, x / n, y / n, Math.min(1, 5 * dt)); }
    }
    for (const p of this.podajacy) { if (p.rzut !== undefined && od.t < p.rzut + 0.7) continue; if (p.od > 1e8 && od.t > (p.rzut ?? 0) + 45) p.od = od.t; const w = Math.atan2(bx - p.x, bz - p.z), d = ((w - p.kat + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.kat += d * Math.min(1, 4 * dt); }
    if (this.podajacy.length) this.pilki();
  }

  // ——— podający piłki ———
  /** Piłka wraca od podającego: leci tak, żeby dotarła na wznowienie; stara leży za linią, aż ktoś ją zbierze. */
  private pilki() {
    const od = this.od, g = od.g, t = od.t, f = od.f, n = g.nast, L = this.lot, w = g.wzn; if (this.zgubiona && t > this.zgubiona.do) this.zgubiona = null;
    if (g.faza !== "stop" || !n) {
      if (L) { if (!L.nowa) { /* gra wznawia się tą piłką, a stara leży tam, gdzie wypadła */ L.nowa = true; const p = this.ost; if (Math.abs(p[0]) > HX || Math.abs(p[2]) > HZ) this.zgubiona = { p: [...p], do: t + 9 }; }
        if (g.faza === "wznowienie" && w && !w.gotowy && t < L.do) { /* wykonawca czeka, aż piłka do niego doleci; dopóki leci, na miejscu wznowienia nic nie leży */ w.czekaDo = g.t + (L.do - t); w.skad = [L.a[0] * f, L.a[2] * f]; if (w.typ === "aut") { const c = w.kto.c.p, dx = L.a[0] - c[0] * f, dz = L.a[2] - c[1] * f, d = H(dx, dz) || 1, k = t < L.od ? 1 : 0.16; L.b[0] += (c[0] * f + (dx / d) * 0.45 - L.b[0]) * k; L.b[2] += (c[1] * f + (dz / d) * 0.45 - L.b[2]) * k; L.b[1] = 1.2; } g.b.p[1] = -0.6; return; }
        if (g.b.p[1] < 0) g.b.p[1] = R; this.lot = null; }
      this.ost = [g.b.p[0] * f, g.b.p[1], g.b.p[2] * f]; return;
    }
    this.ost = [g.b.p[0] * f, g.b.p[1], g.b.p[2] * f]; if (this.lot || !/^(aut|rozny|odBramki)$/.test(n.typ)) return; const zost = n.czas - g.tFazy, x = n.x * f, z = n.z * f; if (zost > 3.2 || this.juzRzucil === g.nrDotk) return;
    let naj: Podajacy | null = null, d0 = 34; for (const p of this.podajacy) { if (t < p.od) continue; const d = H(p.x - x, p.z - z); if (d < d0) { d0 = d; naj = p; } } if (!naj) return; /* blisko oburącz od piersi, daleko znad barku; piłka leci 9–16 m/s, więc zamach zaczyna się tyle wcześniej, żeby doleciała na czas */ const jak = d0 < 10.5 ? "oburacz" : "bark", za = CZAS_REKAMI[jak][0], lot = Math.max(0.4, d0 / (8 + 0.28 * d0)), mam = zost - za + (n.typ === "aut" ? 0.5 /* tyle zwykle jeszcze dochodzi do linii */ : 0); if (mam > lot + 0.05) return; this.juzRzucil = g.nrDotk;
    const rz = t + za, kat = Math.atan2(x - naj.x, z - naj.z), S = Math.sin(kat), C = Math.cos(kat), [l, przed, h] = pilkaWRekach(jak, za, za, !!naj.lewa, 0.88); naj.rzut = rz; naj.jak = jak; naj.cel = [x, z]; naj.podniesie = !!naj.zapas; naj.kat = kat; naj.od = naj.zapas ? rz + 3.5 + 4 * this.los() : 1e9; /* bez zapasowej czeka, aż ktoś mu ją przyniesie */
    this.lot = { a: [naj.x + S * przed + C * l, h, naj.z + C * przed - S * l], b: [x, n.typ === "aut" ? 1.25 : 0.12, z], od: rz, do: rz + Math.max(lot * 0.72, mam) };
  }
  /** O ile dłużej albo krócej trwa wznowienie: podający są od gospodarzy, a prowadzący pod koniec się nie spieszą. */
  tempoWznowienia(sd: Strona): number { const od = this.od, m = od.o.m, r = od.przewagaGoli() * (sd ? -1 : 1), min = m.min; let d = sd === 0 ? -0.12 : 0.1; if (min > 60 && r < 0) d -= 0.22; if (min > 74 && r === 1) d += 0.5 + this.los() * 0.9; else if (min > 74 && r > 1) d += 0.3; if (sd === 1 && min > 70 && r <= 0 && od.przewagaGoli() > 0) d += 0.4; return d; }

  /** Zdarzenie z silnika: reakcje ławki i czas wznowienia. */
  zdarzenie(e: Zdarzenie) {
    const n = this.od.g.nast; if (e.r === "gol") this.reaguj("gol", e.sd); else if (e.r === "obrona") this.reaguj("pudlo", (1 - e.kto.sd) as Strona); else if (e.r === "slupek" && e.strzelec) this.reaguj("pudlo", e.strzelec.sd); else if (e.r === "faul") this.reaguj(e.kartka ? "kartka" : "faul", e.kartka ? e.kto.sd : e.ofiara.sd);
    if ((e.r === "aut" || e.r === "odBramki" || e.r === "roznyDany") && n) { if (e.r === "odBramki" && e.strzelec) this.reaguj("pudlo", e.strzelec.sd); n.czas = Math.max(0.5, n.czas + this.tempoWznowienia(e.sd)); }
  }

  // ——— spis: kto siedzi, kto się grzeje ———
  private start() {
    let h = 7; for (const z of String(this.od.o.m.dom.klubId + this.od.o.m.gosc.klubId)) h = (h * 31 + z.charCodeAt(0)) % 2147483000; this.ziarno = h + 1; for (let i = 0; i < 5; i++) this.los();
    for (const [x, z] of [[-34, -1], [-12, -1], [12, -1], [34, -1], [-17.5, 1], [17.5, 1]]) this.podajacy.push({ x: (x * HX) / 52.5, z: z * (HZ + 2.9), kat: z > 0 ? Math.PI : 0, od: 0 }); for (const s of [-1, 1]) for (const z of [-13, 13]) this.podajacy.push({ x: s * (HX + 4.6), z, kat: -s * Math.PI / 2, od: 0 }); this.podajacy.forEach((p, k) => { p.zapas = k % 2 ? 1 : -1; p.lewa = k % 5 === 3; });
    for (const sd of [0, 1] as const) { const p: P2 = [sd ? 8.6 : -8.6, HZ + 1.5], c = noweCialo(`trener${sd}`, sd, false, CIALO, p); c.h = [0, -1]; this.osoby.set(`trener|${sd}`, { id: `trener|${sd}`, sd, rola: "trener", c, stan: "stoi", poza: null, gest: null, gestDo: -1, fotel: -1, cele: [], v: 1.3, patrz: null, dl: null, do: 2 + sd, nrC: 0 }); }
  }
  /** Ilu rezerwowych się grzeje: od 12. minuty, więcej przy złym wyniku, nikt, gdy zmian już nie ma. */
  private ileGrzeje(sd: Strona): number { const od = this.od, m = od.o.m, min = m.min, r = od.przewagaGoli() * (sd ? -1 : 1), zost = (m.zasady?.limit ?? 5) - m.zmianyLog.filter((q) => q.klubId === this.ma(sd).klubId).length; if (min < (od.o.pogoda?.mokro ? 25 : 12) || !(zost > 0) || m.koniec) return 0; return Math.min(zost, min < 45 ? (r < 0 ? 3 : 2) : min < 80 ? (r < 0 ? 4 : 3) : r > 1 ? 1 : r < 0 ? 3 : 2); }
  private przeglad() {
    const od = this.od, g = od.g; for (const sd of [0, 1] as const) {
      const Z = this.ma(sd), na = new Set(Z.naBoisku), wolni = Z.lawka.filter((id) => !na.has(id) && !od.przerwy.czeka(id) && !(g.po.get(id) && !g.po.get(id)!.poza)); for (const q of [...this.osoby.values()]) if (q.rola === "rezerwowy" && q.sd === sd && !wolni.includes(q.id)) this.osoby.delete(q.id);
      wolni.slice(0, FOTEL.ile).forEach((id, i) => { if (this.osoby.has(id)) return; const zajete = new Set([...this.osoby.values()].filter((q) => q.sd === sd && q.rola === "rezerwowy").map((q) => q.fotel)); let fo = i; while (zajete.has(fo)) fo = (fo + 1) % FOTEL.ile; const p: P2 = [FOTEL.x[sd] + fo * FOTEL.co, FOTEL.z], c = noweCialo(id, sd, false, CIALO, p); c.h = [0, -1]; this.osoby.set(id, { id, sd, rola: "rezerwowy", c, stan: "siedzi", poza: null, gest: null, gestDo: -1, fotel: fo, cele: [], v: 2.6, patrz: null, dl: null, do: 0, nrC: 0, dom: [p[0], p[1]] }); });
      const ile = this.ileGrzeje(sd), R = [...this.osoby.values()].filter((q) => q.sd === sd && q.rola === "rezerwowy" && q.stan !== "scenka"), grz = R.filter((q) => q.stan === "grzeje"); if (grz.length < ile) { const q = R.filter((q) => q.stan === "siedzi" && !od.o.dane(q.id).br)[Math.floor(this.los() * 3)] ?? R.find((q) => q.stan === "siedzi"); if (q) { this.wstan(q); q.stan = "grzeje"; q.cele = [[q.c.p[0], HZ + 2], [(sd ? 1 : -1) * 21, HZ + 2.2]]; q.v = 2.4; q.do = od.t + 9; } } else if (grz.length > ile) { const q = grz[0]; this.wroc(q); q.v = 2.2; q.cele.unshift([(sd ? 1 : -1) * 16, HZ + 2.1]); }
    }
  }
  /** Ćwiczenia rozgrzewki: trucht tam i z powrotem, krążenia ramion w marszu, skręty w miejscu, przyspieszenia (gdy drużyna przegrywa — częściej); akcja blisko — stają i patrzą. */
  private pomyslRozgrzewki(q: Czlowiek, bx: number) {
    const Zm = this.od.o.mala ? this.grz[q.sd] : null; if (Zm) { /* wąski pas za ławką: trucht, krok dostawny, skręty, przyspieszenie na kilku metrach */ const t = this.od.t, r = this.los(), [a, b, z] = Zm, k = Math.abs(q.c.p[0] - a) < Math.abs(q.c.p[0] - b) ? b : a, j = [...this.osoby.values()].filter((o) => o.sd === q.sd && o.stan === "grzeje").indexOf(q), y = z - Math.max(0, j) * 0.55; q.gest = null; q.poza = null; q.patrz = null; if (r < 0.5) { q.cele = [[k, y]]; q.v = 2.1 + this.los() * 0.6; q.do = t + 3.4; } else if (r < 0.68) { q.cele = [[k, y]]; q.v = 1.5; q.gest = this.los() < 0.5 ? "sedziaRozgrzewkaKrazenia" : "sedziaRozgrzewkaWymachy"; q.gestDo = t + 4; q.do = t + 4.6; } else if (r < 0.84) { q.cele = []; q.gest = "sedziaRozgrzewkaSkrety"; q.gestDo = t + 3; q.do = t + 3.4; } else { q.cele = [[k, y]]; q.v = 4; q.do = t + 2.6; } return; }
    const sx = q.sd ? 1 : -1, t = this.od.t, i = [...this.osoby.values()].filter((o) => o.sd === q.sd && o.stan === "grzeje").indexOf(q), z = HZ + 1.9 + Math.max(0, i) * 0.8, x = q.c.p[0], r = this.los(), dalej = Math.abs(x) > 29 ? 20.5 : 37.5, zle = this.od.przewagaGoli() * -sx < 0; q.gest = null; q.poza = null; q.patrz = null;
    if (Math.abs(bx - x) < 14 && bx * sx > 12 && r < 0.6) { q.cele = [[x, z]]; q.v = 1.4; q.do = t + 2.5; return; }
    if (r < 0.45) { q.cele = [[sx * dalej, z]]; q.v = 2.7; q.do = t + 6.5; } else if (r < 0.65) { q.cele = [[sx * dalej, z]]; q.v = 1.7; q.gest = this.los() < 0.5 ? "sedziaRozgrzewkaKrazenia" : "sedziaRozgrzewkaWymachy"; q.gestDo = t + 6; q.do = t + 8; } else if (r < (zle ? 0.75 : 0.85)) { q.cele = []; q.gest = "sedziaRozgrzewkaSkrety"; q.gestDo = t + 3; q.do = t + 3.4; } else { q.cele = [[sx * dalej, z]]; q.v = 5.6; q.do = t + 4.2; }
  }

  // ——— trenerzy ———
  private pomyslTrenera(q: Czlowiek, bx: number) {
    const od = this.od, g = od.g, t = od.t, sx = q.sd ? 1 : -1, r = this.los(), wynik = od.przewagaGoli() * -sx, mala = !!od.o.mala, nerw = od.o.m.min > (mala ? 28 : 65) && wynik <= 0 ? 0.25 : 0, atak = g.posiada === q.sd; q.poza = q.gest = null; q.patrz = null; q.do = t + 3.2 + this.los() * 5;
    q.cele = mala ? [[q.dom![0] + kl(bx * 0.05 + (this.los() - 0.5) * 2, -1.6, 1.6), Math.max(HZ + 0.7, Math.min(q.dom![1] + 0.2, HZ + 0.85 + this.los() * 0.5))]] : [[kl(sx * 8.8 + bx * 0.07 + (this.los() - 0.5) * 2.4, sx > 0 ? 5.6 : -12.4, sx > 0 ? 12.4 : -5.6), HZ + 1.05 + this.los() * 0.75 + (od.o.pogoda?.mokro ? 0.7 : 0)]]; /* w deszczu trener stoi bliżej daszku */ q.v = 1.1 + nerw * 2;
    if (g.faza !== "gra") return; if (r < 0.26 + nerw) this.pokaz(q, atak ? "trenerDyryguje" : this.los() < 0.5 ? "wolaPilke" : "trenerDyryguje", 1.6 + this.los() * 1.4); else if (r < 0.34 + nerw) { q.cele = []; q.poza = "trenerKucki"; q.do = t + 4 + this.los() * 4; } else if (r < (od.o.pogoda?.mokro ? 0.78 : 0.6)) { q.cele = []; q.poza = "rekeSkrzyz"; q.do = t + 5 + this.los() * 4; } else if (nerw && r < 0.8) this.pokaz(q, "lawkaNerwy", 1.6);
  }
  pokaz(q: Czlowiek | undefined, gest: string, ile: number, za = 0) { if (!q) return; q.gest = gest; q.gestDo = this.od.t + za + ile; }
  /** Trener i ławka przeżywają mecz: gol, zmarnowana okazja, faul, kartka. */
  reaguj(co: "gol" | "pudlo" | "faul" | "kartka", sd: Strona) {
    if (co === "gol" && this.od.przerwy.emocjeNaZywo && this.od.przerwy.wlaczone && this.od.nagrywaj) return; /* gol: każdy dostaje własną partyturę (emocje/wykonanie.ts) */
    const t = this.od.t; let nrL = Math.floor(this.los() * 3); for (const q of this.osoby.values()) { if (q.stan === "scenka") continue; const moj = q.sd === sd, r = this.los(); if (co === "gol") { if (moj) { q.poza = q.rola === "trener" ? (r < 0.6 ? "radoscPiesc" : "radosc") : q.stan === "siedzi" ? "lawkaRadosc" : "radosc"; q.do = t + 3.4 + r; } /* stracony gol: na ławce sąsiedzi nie robią tego samego — ręce na głowie, nerwowe siedzenie, bez ruchu; trener łapie się za głowę, złości się albo kuca przy linii */ else if (q.rola === "trener") { q.poza = null; if (r < 0.45) { q.gest = "lawkaZaGlowe"; q.gestDo = t + 2.4; } else if (r < 0.75) { q.gest = "trenerZlosc"; q.gestDo = t + 2.6; } else { q.gest = null; q.cele = []; q.poza = "trenerKucki"; q.do = t + 4.5; } } else { const k = nrL++ % 3; if (k === 0) { q.gest = "lawkaZaGlowe"; q.gestDo = t + 1.9 + r; } else if (k === 1 && q.stan === "siedzi") { q.poza = "lawkaNerwy"; q.do = t + 3.2 + r * 2; } } } else if (moj && co === "pudlo") { if (q.rola === "trener" || r < 0.4) { q.gest = "lawkaZaGlowe"; q.gestDo = t + 1.7; } } else if (moj && q.rola === "trener" && r < 0.55) { q.poza = null; q.gest = "trenerZlosc"; q.gestDo = t + 2.6; q.cele = [[q.c.p[0], HZ + 0.9]]; q.do = t + 3; } }
  }
  /** Przestawienie w cięciu obrazu (scenka): stoi w danym miejscu, patrzy w dany punkt. */
  ustaw(q: Czlowiek, p: P2, patrz: P2) { q.stan = "scenka"; q.po = undefined; q.c.p = [p[0], p[1]]; q.c.v = [0, 0]; const x = patrz[0] - p[0], y = patrz[1] - p[1], n = H(x, y) || 1; q.c.h = [x / n, y / n]; q.c.cel = [p[0], p[1]]; q.c.celV = 0; q.cele = []; q.poza = q.gest = null; q.patrz = patrz; q.nrC++; }
  zwolnij(q: Czlowiek) { if (q.stan !== "scenka") return; q.dl = null; q.po = undefined; q.patrz = null; q.poza = q.gest = null; if (q.rola === "trener") { q.stan = "stoi"; q.do = this.od.t + 0.5; } else this.wroc(q); }
}
