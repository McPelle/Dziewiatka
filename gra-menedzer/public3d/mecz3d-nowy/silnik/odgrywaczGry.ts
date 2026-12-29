// Silnik grywalny pod naszą sceną: ten sam zestaw pól i metod, który MeczGrany3D czyta z rdzen/odgrywacz (ciała, piłka, zdarzenia,
// sędziowie, cieszynka, sterowanie), ale wynik powstaje na boisku — kopnięcie gracza i SI naprawdę kopie piłkę.
// Układ rdzenia: gospodarze zawsze atakują ku +x (stronę w 2. połowie odbija scena), z > 0 bliżej kamery.
// Zapis do meczu (gole, kartki, strzały…) idzie przez podlaczenie/hakBoiska.ts.
import type { MeczLive, PunktAkcji, ScenGol } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";
import type { DecyzjeSedziow, IntencjaSedziego, MigawkaSedziow, StanVar } from "../../../src/engine/aiSedziow3d";
import { krokCiala, noweCialo, obrocKu, type Cialo, type ProfilCiala, type Strona } from "../../../src/ui/mecz3d/rdzen/ciala";
import { nowaPilka, type StanPilki } from "../../../src/ui/mecz3d/rdzen/pilka";
import { BOISKO } from "../../../src/ui/mecz3d/rdzen/stale";
import type { SkladOdgrywacza, WejscieMinuty, Zdarzenie3D } from "../../../src/ui/mecz3d/rdzen/odgrywacz";
import type { ApiMinuty, Boisko } from "../podlaczenie/hakBoiska";
import { FORM, Mecz, type DaneDruzyny, type Gracz, type MeczJs, type PolecenieGracza, type ZdarzenieMeczu } from "./meczJs";

/** Dane zawodnika dla silnika. */
export interface DaneZawodnika { nazwisko: string; numer: number; wzrost: number; atrybuty: Record<string, number> }
export interface OpcjeGry {
  sklady: SkladOdgrywacza[]; ziarno: string; m: MeczLive; dane: (id: string) => DaneZawodnika;
  /** aktualne sloty (zmiana ustawienia w trakcie meczu) */ sloty: () => SkladOdgrywacza[];
  pogoda?: { mokro?: boolean; snieg?: boolean }; /** minuty prawdziwego czasu na połowę */ minuty?: number; /** 0 łatwy … 3 mistrz */ poziom?: number;
  /** gracz steruje tylko tym zawodnikiem (kariera zawodnika) */ zablokowany?: boolean;
  aiSedziow?: (m: MigawkaSedziow & { t0: number }) => DecyzjeSedziow; cieszynka?: (kto: string, klucz: string) => number;
}
/** Klip prowadzony przez silnik: `za` — sekundy do kontaktu z piłką (ujemne po kontakcie) albo `t` — chwila klipu. */
export interface AkcjaObrazu { poza: string; za?: number; t?: number; zostalo: number; kier?: 1 | -1; wysoka?: boolean; typStrzalu?: string }

const PROFIL_SEDZIEGO: ProfilCiala = { masa: 76, wzrost: 182, szyb: 62, przysp: 60, zwin: 55, sila: 50, rown: 60, wytrz: 80, skocz: 40 };
/** Ustawienie wyjściowe slotu: [wzdłuż −1..1, w poprzek −1..1 (− = lewa), linia]; środkowi rozstawiani wg liczby. */
const SLOTY: Record<string, [number, number, number]> = {
  BR: [-0.97, 0, 0], LO: [-0.56, -0.74, 1], SO: [-0.7, 0, 1], PO: [-0.56, 0.74, 1], LWA: [-0.3, -0.84, 2], PWA: [-0.3, 0.84, 2], DP: [-0.36, 0, 2], SP: [-0.18, 0, 2],
  LP: [-0.1, -0.76, 2], PP: [-0.1, 0.76, 2], OP: [0.1, 0, 2], LS: [0.28, -0.74, 3], PS: [0.28, 0.74, 3], NAP: [0.38, 0, 3], DN: [0.24, 0, 3],
};
const ROZSTAW: Record<number, number[]> = { 1: [0], 2: [-0.25, 0.25], 3: [-0.42, 0, 0.42], 4: [-0.5, -0.17, 0.17, 0.5] };
const HX = 52.5, hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const procX = (x: number) => kl((x / 105 + 0.5) * 100, 0, 100), procY = (z: number) => kl((z / 68 + 0.5) * 100, 0, 100);

/** Sloty drużyny → wpisy ustawienia mecz.js (w kolejności zawodników). */
function ustawienie(z: SkladOdgrywacza[]): [number, number, number, string][] {
  return z.map((q) => { const [x, w, l] = SLOTY[q.slot] ?? SLOTY.SP; if (w) return [x, w, l, q.slot];
    const tacy = z.filter((o) => o.slot === q.slot), r = ROZSTAW[Math.min(4, tacy.length)]; return [x, r[tacy.indexOf(q)] ?? 0, l, q.slot]; });
}

type DoZapisu = { r: string; sd: Strona; kto?: string; asysta?: string; ofiara?: string; x: number; z: number; xg?: number; dg?: number; kmh?: number; celny?: boolean; kartka?: "zolta" | "czerwona"; typ?: ScenGol["typ"]; glowa?: boolean };

export class OdgrywaczGry implements Boisko {
  readonly silnik2 = true as const;
  readonly M: MeczJs;
  readonly ciala = new Map<string, Cialo>();
  readonly sedziowie = new Map<string, Cialo>(); readonly intencjeSedziow = new Map<string, IntencjaSedziego>(); varSedziow: StanVar | undefined;
  readonly wolaPilke = new Map<string, number>(); readonly zeszli: Cialo[] = [];
  readonly glowka = null; readonly ostGlowka = null; readonly zamach = null;
  zdarzenia: Zdarzenie3D[] = []; t = 0; nr = 0; tMinuty = 0; private seriaWyn: { gol: boolean; obrona: boolean } | null = null; private seriaObr = false;
  cieszy: { kto: string; id3d: number; od: number; do: number } | null = null;
  sterowany: string | null = null; joy: [number, number] = [0, 0]; sprint = false;
  /** chwila ostatniego kroku [ms zegara] — scena odłączona (widok 2D, dogranie meczu) = silnik minutowy liczy sam */ zywy = 0;
  private gracze = new Map<string, Gracz>(); private zd2: PolecenieGracza[] = []; private odbiorDo = 0; private ostSter: string | null = null;
  private czekaja: Zdarzenie3D[] = []; private zapis: DoZapisu[] = []; private tor: PunktAkcji[] = []; private sedT = 0; private polowa: number; private pilneT = -1;
  private ostSt = [this.zero(), this.zero()]; private posOst: [number, number] = [0, 0]; private minutaDo: number; private pilkaPrzed: StanPilki | null = null; private strzal: DoZapisu | null = null;

  constructor(readonly o: OpcjeGry) {
    const { m } = o, z = [0, 1].map((sd) => o.sklady.filter((q) => q.sd === sd).sort((a, b) => Number(b.bramkarz) - Number(a.bramkarz)));
    const dr = (sd: number): DaneDruzyny => { const klucz = `s2-${sd}`, u = ustawienie(z[sd]); while (u.length < 11) u.push([-0.3, 0, 2, "SP"]); FORM[klucz] = u;
      return { ovr: 60, form: klucz, zew: true, sklad: z[sd].map((q, i) => { const d = o.dane(q.id); return [d.nazwisko, u[i][2], d.numer, d.wzrost, d.atrybuty, q.id]; }) }; };
    this.M = new Mecz({ ziarno: hash(o.ziarno), dom: dr(0), gosc: dr(1), gracz: -1, poziom: o.poziom ?? 1, minuty: o.minuty ?? 3, pogoda: o.pogoda?.snieg ? "snieg" : o.pogoda?.mokro ? "deszcz" : "", szczebel: m.poziom });
    for (const D of this.M.D) { D.zm = 99; // zmiany robi trener z silnika minutowego
      D.P.forEach((p, i) => { const q = z[D.t][i]; if (!q) { p.out = true; return; } this.podmien(p, q, p.c.p); }); }
    this.polowa = m.polowa; this.minutaDo = m.min; this.M.D[0].gole = m.gd; this.M.D[1].gole = m.gg;
    this.nowaPolowa(m.min > 0);
  }
  private zero() { return { strz: 0, cel: 0, rozne: 0, faule: 0, spal: 0, xg: 0 }; }
  /** Zawodnik `q` przejmuje miejsce `p` w silniku (start, zmiana, powrót po opatrzeniu). */
  private podmien(p: Gracz, q: SkladOdgrywacza, gdzie: [number, number]) {
    const d = this.o.dane(q.id); if (p.zid) { this.gracze.delete(p.zid); this.ciala.delete(p.zid); }
    p.c = noweCialo(q.id, q.sd, q.bramkarz, q.profil, [gdzie[0], gdzie[1]]); p.zid = q.id; p.nazw = d.nazwisko; p.nr = d.numer; p.wz = d.wzrost; p.at = { ...d.atrybuty }; p.gk = q.bramkarz; p.kart = 0; p.out = false; p.act = p.dive = p.sl = null; p.stun = 0;
    this.gracze.set(q.id, p); this.ciala.set(q.id, p.c);
  }

  // ——— to, co czyta scena ———
  get pilka(): StanPilki { return this.pilkaPrzed ?? this.M.b; }
  get przy(): string | null { return (this.M.owner ?? this.M.trzyma)?.zid ?? null; }
  get ostSd(): Strona | null { return this.M.pos < 0 ? null : this.M.pos as Strona; }
  get sd2() { return this.M.D; }
  sd(id?: string): Strona | undefined { return id ? this.gracze.get(id)?.t : undefined; }
  get rodzajSfgTeraz(): string | null { const w = this.M.stan === "wzn" ? this.M.wzn?.typ : null; return w ? ({ rog: "rozny", wolny: "wolny", karny: "karny", aut: "aut", bramka: "odBramki", srodek: "wznowienie" } as Record<string, string>)[w] ?? null : null; }
  get celSfg(): [number, number] | null { return null; }
  /** zawodnik wybrany przez silnik (odbiorca podania, najbliższy w obronie) — scena przenosi na niego znacznik */
  get sterujacy(): string | null { return this.M.czl >= 0 ? this.M.ctrl?.zid ?? null : null; }
  wyskokGlowki(): number { return 0; }
  odlozPilke(x: number, z: number): void { this.pilkaPrzed = nowaPilka(x, z); }
  /** Minuta zegara dobiegła końca (albo jest coś pilnego do zapisania) i scena może pobrać następną. */
  get gotowa(): boolean { this.zywy = Date.now(); if (this.o.m.karne) return !this.M.seria || !!this.seriaWyn; if (this.pilne()) return true; const M = this.M; if (M.stan === "koniec") return true; if (M.zegar < this.minutaDo * 60) return false;
    // ostatnia minuta połowy: sędzia nie kończy w trakcie ataku (najwyżej 25 s gry dłużej)
    const m = this.o.m, kon = m.polowa === 1 ? 45 + (m.dolicz?.[0] ?? 0) : m.polowa === 2 ? 90 + (m.dolicz?.[1] ?? 0) : 999, o = M.owner;
    return !(m.min >= kon - 1 && m.min >= 45 && o && M.b.p[0] * M.D[o.t].dir > 28 && M.zegar < this.minutaDo * 60 + 25); }
  pilne(): boolean { return this.pilneT >= 0; }

  /** Klip zawodnika prowadzony przez silnik (kopnięcie, parada, wślizg, przyjęcie, upadek) albo null — zwykła lokomocja. */
  akcjaObrazu(id: string): AkcjaObrazu | null {
    const p = this.gracze.get(id); if (!p) return null; const a = p.act;
    if (p.dive) return { poza: "rzut", t: p.dive.t, zostalo: 0.5, kier: p.dive.s * (p.c.h[0] >= 0 ? 1 : -1) >= 0 ? 1 : -1, wysoka: p.dive.y > 1.5 };
    if (p.sl) return { poza: "wslizg", t: p.sl.t, zostalo: 0.4 };
    if (!a) return null; const za = (a.kon - a.t) / a.tempo, zostalo = Math.max(0.05, (a.dl - a.t) / a.tempo), k = a.k;
    if (/^radosc|^klaszcze/.test(k)) return this.M.stan === "koniec" ? { poza: k === "klaszcze" ? "klaszcze" : "radosc", zostalo: 0.3 } : null; // po golu: cieszynka z `cieszy`
    if (/^strzal/.test(k)) return { poza: "strzal", za, zostalo, typStrzalu: k === "strzalWewnetrzna" ? "wewnetrzna" : k === "strzalWolej" ? "wolej" : "podbicie" };
    if (k === "upadekFaul") return { poza: "lezy", t: a.t / a.tempo, zostalo };
    if (k === "aut") return { poza: "aut", za, zostalo }; if (k === "glowka") return { poza: "glowka", za, zostalo };
    if (k === "bramkarzWykop") return { poza: "strzal", za, zostalo }; if (k === "bramkarzWyrzut") return { poza: "bramkarzWyrzut", za, zostalo };
    if (k === "podanieGorne" || k === "podanieDlugie") return { poza: "podanieDlugie", za, zostalo }; if (/^podanie/.test(k)) return { poza: "podanie", za, zostalo };
    if (k === "przyjecieKlatka") return { poza: "przyjecieKlatka", zostalo }; if (/^bramkarzChwyt/.test(k)) return { poza: k, zostalo };
    if (/^(zwodCialem|przekladanka)/.test(k)) return { poza: "zwod", zostalo, kier: k.endsWith("L") ? 1 : -1 };
    return null;
  }

  // ——— sterowanie ———
  zmienSterowanego() { this.zd2.push({ b: "zmiana", moc: 1 }); }
  akcjaGracza(a: string, sila = 1) {
    const d = (b: PolecenieGracza["b"], g?: PolecenieGracza["g"]) => this.zd2.push({ b, g, moc: sila });
    if (a === "podanieZiemia") d("podanie", "dol"); else if (a === "podanieGora") d("podanie", "gora"); else if (a === "prostopadle") d("prost"); else if (a === "strzal") d("strzal");
    else if (a === "zwod") d("zwod", this.M.rnd2() < 0.5 ? "lewo" : "prawo"); else if (a === "wslizg") d("wslizg");
    else if (a === "pressing" || a === "odbior" || a === "podwojenie") this.odbiorDo = this.t + 0.9 + 0.9 * sila;
  }

  krok(dt: number) {
    const M = this.M; this.t += dt; this.zywy = Date.now(); if (this.pilkaPrzed && this.t > dt * 2) this.pilkaPrzed = null;
    if (this.sterowany !== this.ostSter) { this.ostSter = this.sterowany; const g = this.sterowany ? this.gracze.get(this.sterowany) : undefined; M.czl = g ? g.t : -1; if (g) { if (this.o.zablokowany) M.tylko = g; else M.ctrl = g; } }
    const we = { x: this.joy[0], z: this.joy[1], sprint: this.sprint, odbior: this.t < this.odbiorDo, zd: this.zd2 }; this.zd2 = [];
    M.dolSet = true; M.dol = 99; // doliczony czas i koniec połowy ustala silnik minutowy
    M.krok(dt, we);
    if (M.stan === "gol" && M.stT > 5.4) M.poGolu(); // po radości i powtórce (scena) — wznowienie
    for (const z of M.ev) this.zdarzenie(z); M.ev.length = 0;
    if (this.pilneT >= 0 && this.t - this.pilneT > 3) { this.pilneT = -1; this.zdarzenia.push(...this.czekaja.splice(0)); } // nikt nie odebrał zapisu — nie wstrzymuj obrazu
    if (this.o.aiSedziow && (this.sedT -= dt) <= 0) { this.sedT = 0.1; this.tickSedziow(); }
    for (const [id, c] of this.sedziowie) { krokCiala(c, dt); const p = this.intencjeSedziow.get(id)?.ruch.patrz; if (p) { const x = p[0] - c.p[0], z = p[1] - c.p[1], n = Math.hypot(x, z); if (n > 0.5) obrocKu(c, x / n, z / n, Math.min(1, 6 * dt)); } }
  }

  // ——— zdarzenia silnika → scena i zapis meczu ———
  private zd(z: Omit<Zdarzenie3D, "t">) { this.zdarzenia.push({ t: this.t, ...z }); }
  private punkt(x: number, z: number, kto?: string, zdarzenie?: PunktAkcji["zdarzenie"], h?: number) { this.tor.push({ x: procX(x), y: procY(z), ...(kto ? { nosnik: kto } : {}), ...(zdarzenie ? { zdarzenie } : {}), ...(h ? { hk: h } : {}) }); if (this.tor.length > 60) this.tor.shift(); }
  private zdarzenie(e: ZdarzenieMeczu) {
    const M = this.M, p = e.p && "c" in e.p ? e.p : undefined, id = p?.zid, sd = p?.t, x = p ? p.c.p[0] : M.b.p[0], z = p ? p.c.p[1] : M.b.p[2], bx = M.b.p[0], bz = M.b.p[2];
    switch (e.r) {
      case "kop": { if (e.rodz === "strzal" || e.rodz === "glowa") return; const cel = M.recv ? Math.hypot(M.recv.c.p[0] - bx, M.recv.c.p[1] - bz) : e.rodz === "gora" ? 34 : 14; this.punkt(bx, bz, id);
        return this.zd({ typ: "podanie", kto: id, sd, kmh: (e.v ?? 0) * 3.6, x: bx, z: bz, dl: cel }); }
      case "strzal": { const xg = M.D[sd!].st.xg; this.strzal = { r: "strzal", sd: sd!, kto: id, x: bx, z: bz, dg: e.dg, kmh: M.vStrz, glowa: e.gl, xg: kl(xg - this.ostSt[sd!].xg, 0.01, 0.9) }; this.zapis.push(this.strzal); this.punkt(bx, bz, id, "strzal");
        return this.zd({ typ: "strzal", kto: id, sd, kmh: M.vStrz, x: bx, z: bz }); }
      case "przyjecie": this.punkt(bx, bz, id); return this.zd({ typ: e.zm ? "odbior" : "przyjecie", kto: id, sd, x: bx, z: bz });
      case "odbior": if (id) this.zapis.push({ r: "odbior", sd: sd!, kto: id, x, z }); return this.zd({ typ: "odbior", kto: id, sd, x: bx, z: bz });
      case "wslizg": case "zwod": return this.zd({ typ: e.r, kto: id, sd, x, z });
      case "blok": if (this.strzal) this.zapis.push({ r: "blok", sd: sd!, kto: id, x, z }); return this.zd({ typ: "mur", kto: id, sd, x: bx, z: bz });
      case "obrona": { if (!e.strz) return; if (M.seria) this.seriaObr = true; if (this.strzal) { this.strzal.celny = true; this.zapis.push({ r: "obrona", sd: sd!, kto: id, x: bx, z: bz, celny: e.chw }); this.punkt(bx, bz, id, "obrona", M.b.p[1]); } return this.zd({ typ: "obrona", kto: id, sd, x: bx, z: bz }); }
      case "slupek": { const s = this.strzal; if (s) { this.zapis.push({ ...s, r: "slupek" }); this.punkt(bx, bz, s.kto, "slupek", M.b.p[1]); } return this.zd({ typ: "slupek", kto: s?.kto, sd: s?.sd, x: bx, z: bz }); }
      case "pudlo": { const s = this.strzal; if (s) this.zapis.push({ ...s, r: "pudlo", x: bx, z: bz }); this.strzal = null; return this.zd({ typ: "obok", kto: id ?? s?.kto, sd: sd ?? s?.sd, x: bx, z: bz }); }
      case "odbramki": this.strzal = null; return this.zd({ typ: "obok", x: bx, z: bz });
      case "aut": return this.zd({ typ: "aut", sd: e.t, x: bx, z: bz });
      case "rog": this.zapis.push({ r: "rozny", sd: e.t!, x: bx, z: bz }); return;
      case "spalony": { this.zapis.push({ r: "spalony", sd: sd!, kto: id, x, z }); this.punkt(x, z, id, "spalony"); const d = M.D[sd!].dir, linia = Math.max(M.spal[sd!], 0) * d; return this.zd({ typ: "spalony", kto: id, sd, x, z, spal: { linia, nap: x, cm: Math.max(1, Math.round((x - linia) * d * 100)) } }); }
      case "faul": { const kartka = e.kartka === 2 ? "czerwona" as const : e.kartka === 1 ? "zolta" as const : undefined, of = e.o?.zid;
        this.zapis.push({ r: "faul", sd: sd!, kto: id, ofiara: of, x: e.o?.c.p[0] ?? x, z: e.o?.c.p[1] ?? z, kartka, typ: e.karny ? "karny" : undefined }); this.punkt(e.o?.c.p[0] ?? x, e.o?.c.p[1] ?? z, of, "faul"); if (kartka === "czerwona") this.pilneT = this.t;
        return this.zd({ typ: "faul", kto: id, sd, ofiara: of, kartka, x, z }); }
      case "seria": this.seriaWyn = { gol: !!e.ok, obrona: !e.ok && this.seriaObr }; this.seriaObr = false; if (e.ok) this.zd({ typ: "gol", kto: id, sd, x: bx, z: bz }); return;
      case "ciecie": {
        if (M.seria && M.wzn && this.o.m.karne) { const k = this.o.m.karne, l = M.wzn.t ? k.wykG : k.wykD, n = (M.wzn.t ? k.g : k.d).length, wyk = this.gracze.get(l[n % Math.max(1, l.length)]); if (wyk && wyk !== M.wzn.kto && !wyk.out) { const stary = M.wzn.kto, pp = wyk.c.p; wyk.c.p = stary.c.p; stary.c.p = pp; M.wzn.kto = wyk; M.last = wyk; } } /* strzela wykonawca z listy trenera */ const w = e.typ === "rog" ? "rozny" as const : e.typ === "wolny" || e.typ === "karny" ? e.typ : null; if (w && M.wzn) { this.zd({ typ: w, kto: M.wzn.kto.zid, sd: M.wzn.t, x: M.wzn.x, z: M.wzn.z }); } return; }
      case "gol": { const typ: ScenGol["typ"] = e.sam ? "samoboj" : M.wzn?.typ === "karny" && this.strzal && this.t > 0 && (this.strzal.dg ?? 0) > 10.5 && (this.strzal.dg ?? 0) < 11.5 ? "karny" : "gol"; if (this.strzal) this.strzal.celny = true;
        this.zapis.push({ r: "gol", sd: e.t!, kto: id, asysta: e.as?.zid, x: this.strzal?.x ?? bx, z: this.strzal?.z ?? bz, dg: this.strzal?.dg, kmh: this.strzal?.kmh, glowa: this.strzal?.glowa, typ }); this.punkt(bx, bz, id, "gol", M.b.p[1]);
        this.strzal = null; this.pilneT = this.t; if (id && !e.sam) this.cieszy = { kto: id, id3d: this.o.cieszynka?.(id, `${this.o.m.min}|${this.zdarzenia.length}`) ?? 0, od: this.t + 0.5, do: this.t + 5.2 };
        // scena dostaje gola po zapisaniu go w meczu (minuta()) — wynik i plansza odsłaniają się razem z obrazem
        this.czekaja.push({ t: this.t, typ: "gol", kto: id, sd: e.t, x: bx, z: bz }); return; }
      default: return;
    }
  }

  // ——— minuty silnika meczu ———
  minuta(w: WejscieMinuty) {
    const m = this.o.m; this.tMinuty = this.t; if (this.pilneT >= 0) { this.pilneT = -1; this.zdarzenia.push(...this.czekaja.splice(0)); }
    if (w.naBoisku) this.zgodnosc(w.naBoisku, w.nowi ?? []);
    if (m.karne && !this.M.seria && !m.karne.zwyciezca) { this.M.seriaStart(m.karne.pierwszy === "gosc" ? 1 : 0); return; }
    if (m.polowa !== this.polowa) { this.polowa = m.polowa; this.nowaPolowa(true); }
    this.minutaDo = m.min; if (this.M.zegar < (m.min - 1) * 60) this.M.zegar = (m.min - 1) * 60; // mecz dograny poza boiskiem (2D) — zegar dogania
  }
  /** Ustawienie do rozpoczęcia połowy: zegar z meczu, rozpoczyna drużyna z losowania (2. połowa — druga). */
  private nowaPolowa(zMeczu: boolean) {
    const m = this.o.m, M = this.M, los = (m as { losowanie?: { rozpoczyna?: "dom" | "gosc" } }).losowanie?.rozpoczyna, pierwszy = los ? (los === "dom" ? 0 : 1) : M.kick0;
    M.pol = m.polowa === 1 || m.polowa === 3 ? 1 : 2; if (zMeczu) M.zegar = m.min * 60; M.srodek(m.polowa % 2 ? pierwszy : 1 - pierwszy);
  }
  /** Skład na boisku = skład w meczu: czerwone, zmiany, zejście na opatrzenie i powrót. */
  private zgodnosc(na: ReadonlySet<string>, nowi: SkladOdgrywacza[]) {
    const wolni: Gracz[] = []; for (const D of this.M.D) for (const p of D.P) { if (!p.zid) continue; const jest = na.has(p.zid); if (!jest && !p.out) { p.out = true; if (p.c) this.zeszli.push(p.c); } if (!jest) { this.ciala.delete(p.zid); wolni.push(p); } else if (p.out) { p.out = false; this.ciala.set(p.zid, p.c); } }
    for (const q of nowi) { if (this.gracze.has(q.id) && na.has(q.id) && this.ciala.has(q.id)) continue; const i = wolni.findIndex((p) => p.t === q.sd && p.gk === q.bramkarz), j = i >= 0 ? i : wolni.findIndex((p) => p.t === q.sd); if (j < 0) continue; const p = wolni.splice(j, 1)[0]; const M = this.M; if (M.owner === p) M.owner = null; if (M.trzyma === p) M.trzyma = null;
      this.podmien(p, q, [0, BOISKO.sz / 2 - 0.5]); }
    const sl = this.o.sloty(); for (const sd of [0, 1]) { const z = sl.filter((q) => q.sd === sd), u = ustawienie(z); z.forEach((q, i) => { const p = this.gracze.get(q.id); if (p) { p.slot = [u[i][0], u[i][1]]; p.ro = u[i][2]; p.poz = q.slot; } }); }
  }

  // ——— Boisko (hakBoiska): zapis do MeczLive ———
  karny() { const w = this.seriaWyn; this.seriaWyn = null; this.nr++; return w; }
  posiadanie(): number { const a = this.M.D[0].st.pos - this.posOst[0], b = this.M.D[1].st.pos - this.posOst[1]; this.posOst = [this.M.D[0].st.pos, this.M.D[1].st.pos]; return a + b > 0.05 ? a / (a + b) : 0.5; }
  akcja(s: StanGry, m: MeczLive, api: ApiMinuty, min: number, minTxt: string) {
    this.nr++; let gol = false; const naz = (id?: string) => (id ? s.zawodnicy[id]?.nazwisko ?? "Zawodnik" : "Zawodnik"), z2 = (sd: Strona) => (sd ? m.gosc : m.dom), str = (sd: Strona) => (sd ? "gosc" as const : "dom" as const), w = <T,>(l: T[]) => l[Math.floor(this.M.rnd2() * l.length)];
    const kom = (typ: MeczLive["komentarz"][number]["typ"], sd: Strona, tekst: string) => m.komentarz.unshift({ min: minTxt, typ, strona: str(sd), tekst });
    const st = this.M.D.map((D) => D.st), S = m.staty; for (const j of [0, 1] as const) { const o = this.ostSt[j], n = st[j]; S.strz[j] += n.strz - o.strz; S.celne[j] += n.cel - o.cel; S.rozne[j] += n.rozne - o.rozne; S.faule[j] += n.faule - o.faule; S.spalone[j] += n.spal - o.spal; S.xg[j] += n.xg - o.xg; this.ostSt[j] = { strz: n.strz, cel: n.cel, rozne: n.rozne, faule: n.faule, spal: n.spal, xg: n.xg }; }
    for (const e of this.zapis) {
      m.pilka = { x: procX(e.x), y: procY(e.z), strona: str(e.sd) }; const dg = e.dg ? Math.round(e.dg) : 0;
      if (e.r === "gol" && e.kto) { gol = true; const n = naz(e.kto);
        api.zapiszGol(s, m, z2(e.sd), str(e.sd), e.kto, e.asysta, e.typ ?? "gol", min, minTxt, e.typ === "samoboj" ? `⚽ Samobój — ${n} pokonuje własnego bramkarza` : e.typ === "karny" ? `⚽ GOL! ${n} pewnie z rzutu karnego` : e.glowa ? `⚽ GOL! ${n} głową` : `⚽ GOL! ${n} ${dg > 18 ? `z ${dg} metrów` : w(["z bliska", "płaskim strzałem", "wykańcza akcję"])}${e.asysta ? `, podawał ${naz(e.asysta)}` : ""}`);
      } else if (e.r === "strzal") S.strzaly.push({ x: m.pilka.x, y: m.pilka.y, strona: str(e.sd), gol: false, xg: e.xg ?? 0.05, kto: e.kto, celny: !!e.celny });
      else if (e.r === "obrona") { S.obrony[e.sd]++; api.ocena(m, e.kto, 0.18, "obrona"); kom("akcja", e.sd, w([`🧤 ${naz(e.kto)} broni!`, `🧤 Pewna interwencja — ${naz(e.kto)}.`, `🧤 ${naz(e.kto)} na posterunku.`])); }
      else if (e.r === "slupek") { S.slupki[e.sd]++; kom("akcja", e.sd, `💥 Obramowanie bramki! ${naz(e.kto)} był o centymetry od gola.`); }
      else if (e.r === "pudlo") { api.ocena(m, e.kto, -0.04, "strzał niecelny"); kom("akcja", e.sd, w([`${naz(e.kto)} uderza obok bramki${dg ? ` z ${dg} metrów` : ""}.`, `Strzał ${dg ? `z ${dg} m ` : ""}niecelny — ${naz(e.kto)}.`])); }
      else if (e.r === "odbior") api.ocena(m, e.kto, 0.03, "odbiór");
      else if (e.r === "rozny") kom("stały", e.sd, `🚩 Rzut rożny — ${s.kluby[z2(e.sd).klubId]?.nazwa ?? ""}.`);
      else if (e.r === "spalony") kom("akcja", e.sd, `🚫 Spalony — ${naz(e.kto)}.`);
      else if (e.r === "faul" && e.kto) { api.ocena(m, e.kto, -0.05, "faul"); if (e.typ === "karny") kom("karny", (1 - e.sd) as Strona, `❗ RZUT KARNY! Faul w polu karnym — ${naz(e.kto)}.`); if (e.kartka) { const D = z2(e.sd); api.dajKartke(s, m, D, e.kto, min, minTxt, e.kartka === "czerwona" && !D.zolte.includes(e.kto) ? "czerwona" : "zolta", e.kartka === "czerwona" ? "faul na wychodzącym na czystą pozycję" : "faul"); } }
    }
    this.zapis = []; const sek = this.tor.length ? this.tor : [{ x: procX(this.M.b.p[0]), y: procY(this.M.b.p[2]), nosnik: this.przy ?? undefined }]; this.tor = []; this.pilneT = this.pilneT >= 0 ? this.pilneT : -1;
    const ost = sek[sek.length - 1]; m.pilka = { x: ost.x, y: ost.y, strona: str((this.ostSd ?? 0) as Strona) };
    return { sek, gol, strona: str((this.ostSd ?? 0) as Strona) };
  }

  // ——— zespół sędziowski (AI z engine/aiSedziow3d) ———
  private tickSedziow() {
    const M = this.M, zd = this.zdarzenia.filter((z) => this.t - z.t <= 15);
    const mig = { t: this.t, t0: this.tMinuty, ziarno: this.o.ziarno, boisko: { dl: BOISKO.dl, sz: BOISKO.sz }, tryb: "skrot", pilka: { p: [...M.b.p], v: [...M.b.v], wlasciciel: this.przy ?? undefined }, posiada: this.ostSd,
      druzyny: M.D.map((D) => ({ sd: D.t, kier: D.dir, zawodnicy: D.P.filter((p) => !p.out && p.zid).map((p) => ({ id: p.zid!, p: [...p.c.p], bramkarz: p.gk })) })), zdarzenia: zd,
      sedziowie: [...this.sedziowie.values()].map((c) => ({ id: c.id, p: [...c.p], v: [...c.v], kondycja: 1 - c.zmecz })) } as unknown as MigawkaSedziow & { t0: number };
    let d: DecyzjeSedziow; try { d = this.o.aiSedziow!(mig); } catch { return; }
    this.varSedziow = d.var;
    for (const i of d.intencje) { if (!Number.isFinite(i.ruch.cel[0]) || !Number.isFinite(i.ruch.cel[1])) continue; let c = this.sedziowie.get(i.id); if (!c) { c = noweCialo(i.id, 0, false, PROFIL_SEDZIEGO, [i.ruch.cel[0], i.ruch.cel[1]]); this.sedziowie.set(i.id, c); }
      c.cel = [kl(i.ruch.cel[0], -HX - 6, HX + 6), kl(i.ruch.cel[1], -42, 42)]; c.celV = kl(i.ruch.v, 0, c.vMax); this.intencjeSedziow.set(i.id, i); }
  }

  // ——— zapis w trakcie meczu: położenia i zegar (akcja w toku zaczyna się od nowa) ———
  migawkaStanu() { return { wersja: 1 as const, korzen: -2, wezly: [], silnik2: { t: this.t, zegar: this.M.zegar, pilka: [...this.M.b.p], ciala: [...this.ciala].map(([id, c]) => [id, c.p[0], c.p[1], c.zmecz]) } }; }
  przywrocStan(g: unknown) { const q = (g as { silnik2?: { zegar: number; ciala: [string, number, number, number][] } }).silnik2; if (!q) return; this.M.zegar = q.zegar; for (const [id, x, z, zm] of q.ciala) { const c = this.ciala.get(id); if (c) { c.p = [x, z]; c.v = [0, 0]; c.zmecz = zm; } } }
}
