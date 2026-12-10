// PLAN otoczenia stadionu (bez three.js — czyste dane, testowalne w CLI): z danych OpenStreetMap (budynki, drogi, użytki…)
// i z klucza klubu wyprowadza, CO i GDZIE stoi: style domów (kostka PRL, stary dwuspadowy, nowy z kopertowym dachem,
// drewniany, szeregowiec), bloki z wielkiej płyty, kamienice/familoki, kościoły, remizy OSP, sklepy z szyldami, garaże,
// komórki, stodoły; ogrodzenia posesji z bramą i furtką, żywopłoty z tui, sady i drzewa w ogrodach, aleje przydrożne,
// ulice z krawężnikami i chodnikami, latarnie, linie energetyczne z przyłączami, auta (parkingi, podjazdy, pobocza
// w dzień meczu), pola w pasy (szachownica upraw zależna od miesiąca), kałuże. Zabudowa dogęszczana proceduralnie tam,
// gdzie OSM ma tylko część budynków (limit 90 na klub) — wzdłuż ulic osiedli i wsi.
import type { OtoczenieOsm } from "../otoczenieDane";
import { hp, wybierz, wazony, ziarno } from "./los";
import { type P2, type Obb, obb, pole, rogi, srodek, wSrodku, wypukly, najblizszy, dlugosc, naLamanej } from "./geom";
import { type Warunki, type Uprawa, UPRAWY } from "./pora";
import { type Szyld, szyld, szyldRemizy } from "./szyldy";

export type RodzajBud = "dom" | "blok" | "kamienica" | "kosciol" | "remiza" | "sklep" | "hala" | "garaze" | "komorka" | "publiczny" | "stodola" | "altana";
export type StylDomu = "kostka" | "dwuspad" | "nowy" | "drewniany" | "szeregowy";
export type Dach = "plaski" | "dwu" | "cztero" | "namiot" | "jedno";
/** Wzór elewacji (numer rysowany w shaderze — patrz materialy.ts). */
export const FAS = { gladka: 0, dom: 1, blok: 2, kamienica: 3, sklep: 4, hala: 5, kosciol: 6, garaze: 7, remiza: 8, drewno: 9, cegla: 10, publ: 11, stodola: 12, kostka: 13 } as const;

export interface Budynek {
  id: number; rodzaj: RodzajBud; styl?: StylDomu; p: P2[]; o: Obb; prost: boolean; A: number;
  /** wysokość ścian do okapu */ h: number; /** wysokość kondygnacji */ pietro: number;
  dach: Dach; /** tangens nachylenia połaci */ nach: number; kalenicaWzdluz: boolean;
  sciana: string; dachK: string; akcent?: string; cokol: string; fasada: number;
  szyld?: Szyld; /** kierunek do ulicy (jednostkowy) */ front?: P2; proc: boolean; z: number;
  komin: number; antena: boolean; sat: boolean; solary: boolean; garazDo?: boolean;
}
export type StylPlotu = "siatka" | "sztachety" | "przesla" | "panel" | "deski" | "mur" | "poziome";
export interface Plot { p: P2[]; h: number; styl: StylPlotu; kolor: string; slupki?: string; podmurowka: boolean }
export interface Zywoplot { p: P2[]; h: number; gr: number; kolor: string }
export type Gatunek = "brzoza" | "klon" | "lipa" | "dab" | "topola" | "wierzba" | "glowiasta" | "sosna" | "swierk" | "owocowe" | "tuja";
export interface Drzewo { x: number; z: number; g: Gatunek; s: number }
export interface Lampa { x: number; z: number; rot: number; typ: "pastoral" | "led" | "park" | "slupowa" }
export interface Slup { x: number; z: number; rot: number; lampa: boolean; sn: boolean }
export interface Przewod { a: [number, number, number]; b: [number, number, number]; zwis: number }
export interface Auto { x: number; z: number; rot: number; typ: number; kolor: string }
export interface Droga { k: number; p: P2[]; szer: number; miejska: boolean; chodnik: 0 | 1 | 2; stronaChodnika: number; kraw: boolean; nawierzchnia: "asfalt" | "kostka" | "szuter" | "grunt" | "plyty" }
export interface Utwardzenie { p: P2[]; rodzaj: "kostka" | "beton" | "szuter" }
export interface Kaluza { x: number; z: number; rx: number; rz: number; rot: number }
export interface PasPola { od: number; do: number; uprawa: Uprawa; h: number; ciecia: number[] }
export interface Pole { wiel?: P2[]; ux: number; uz: number; pasy: PasPola[]; ox: number; oz: number }
export interface Poi { k: number; x: number; z: number; h: number; rot?: number; tyl?: [number, number] }

export const FL = { BUD: 1, DROGA: 2, WODA: 4, LAS: 8, SPORT: 16, STREFA: 32, MIESZK: 64, ROLNE: 128, ZIELEN: 256, PRZEM: 512, TOR: 1024, PODWORKO: 2048, LAKA: 4096 } as const;
/** Siatka zajętości 2 m × 2 m na obszarze ±R — kolizje przy dogęszczaniu, kolor terenu. */
export class Siatka {
  readonly R = 300; readonly c = 2; readonly n = 300; readonly f = new Uint16Array(300 * 300);
  i(x: number, z: number) { const a = Math.floor((x + this.R) / this.c), b = Math.floor((z + this.R) / this.c); return a < 0 || b < 0 || a >= this.n || b >= this.n ? -1 : b * this.n + a; }
  get(x: number, z: number) { const i = this.i(x, z); return i < 0 ? 0 : this.f[i]; }
  ustaw(x: number, z: number, fl: number) { const i = this.i(x, z); if (i >= 0) this.f[i] |= fl; }
  /** wypełnienie wielokąta (scanline po środkach komórek) */
  wielokat(p: P2[], fl: number) {
    const n = p.length; if (n < 3) return;
    let z0 = Infinity, z1 = -Infinity; for (const q of p) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    const j0 = Math.max(0, Math.floor((z0 + this.R) / this.c)), j1 = Math.min(this.n - 1, Math.floor((z1 + this.R) / this.c)), xs: number[] = [];
    for (let j = j0; j <= j1; j++) {
      const z = -this.R + (j + 0.5) * this.c; xs.length = 0;
      for (let i = 0, k = n - 1; i < n; k = i++) { const [xi, zi] = p[i], [xk, zk] = p[k]; if ((zi > z) !== (zk > z)) xs.push(xi + ((z - zi) * (xk - xi)) / (zk - zi)); }
      xs.sort((a2, b2) => a2 - b2);
      for (let q = 0; q + 1 < xs.length; q += 2) {
        const i0 = Math.max(0, Math.ceil((xs[q] + this.R) / this.c - 0.5)), i1 = Math.min(this.n - 1, Math.floor((xs[q + 1] + this.R) / this.c - 0.5));
        for (let i = i0; i <= i1; i++) this.f[j * this.n + i] |= fl;
      }
    }
  }
  pas(p: P2[], w: number, fl: number) {
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s <= l; s += 1) { const x = ax + ((bx - ax) * s) / Math.max(l, 1e-6), z = az + ((bz - az) * s) / Math.max(l, 1e-6);
        for (let dx = -w / 2; dx <= w / 2; dx += 1) for (let dz = -w / 2; dz <= w / 2; dz += 1) if (dx * dx + dz * dz <= (w * w) / 4) this.ustaw(x + dx, z + dz, fl); }
    }
  }
  /** czy prostokąt jest wolny od flag `zak` */
  wolny(r: P2[], zak: number): boolean {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x0 < -this.R + 4 || z0 < -this.R + 4 || x1 > this.R - 4 || z1 > this.R - 4) return false;
    for (let x = x0; x <= x1 + 0.01; x += 1.5) for (let z = z0; z <= z1 + 0.01; z += 1.5) if (wSrodku(x, z, r) && this.get(x, z) & zak) return false;
    return true;
  }
}

export interface WejsciePlanu {
  d: OtoczenieOsm; strefa: { hx: number; hz: number }; klucz: string; w: Warunki;
  wies?: boolean; lekka?: boolean; region?: { familoki: boolean; drewniane: boolean };
}
export interface Plan {
  klucz: string; wies: boolean; miejskosc: number; w: Warunki; siatka: Siatka; strefa: { hx: number; hz: number };
  budynki: Budynek[]; ploty: Plot[]; zywoploty: Zywoplot[]; drzewa: Drzewo[]; lampy: Lampa[]; slupy: Slup[]; przewody: Przewod[];
  auta: Auto[]; drogi: Droga[]; utwardzenia: Utwardzenie[]; kaluze: Kaluza[]; pola: Pole[]; poi: Poi[];
  parkingi: P2[][]; tory: P2[][]; wody: P2[][]; cieki: { p: P2[]; w: number }[]; boiska: OtoczenieOsm["boiska"];
  uzytki: { k: number; p: P2[] }[]; lasy: { k: number; p: P2[] }[];
  stat: Record<string, number>;
}

const SZER_DROGI = [10, 7.5, 6, 4.5, 3.2, 6, 2];
const KOL = {
  kostka: ["#b9b2a5", "#a9a296", "#c9b79a", "#e3cf8f", "#d9a98a", "#cdd5b0", "#e8e0cf", "#c4b8a8", "#d8c9a8", "#bfc4b8"],
  dwuspad: ["#e8e2d4", "#d8d0c0", "#efe6c6", "#cbc3b3", "#e9d9b4", "#bfb6a6", "#d4c3a0", "#f0ece2"],
  nowy: ["#f3f1ec", "#ecebe6", "#e8e2d6", "#dcdad4", "#f1e9d8", "#d8d4cc", "#e9e4da", "#efe9dd"],
  drewniany: ["#7a5236", "#8a6040", "#6a4a30", "#5f7a8a", "#7f8f6a", "#a07850", "#4f6a7f", "#8a6a4a"],
  dachStary: ["#8f9290", "#7d807e", "#5a3a2e", "#9a4a32", "#8a3b2a", "#6b2a2a", "#3d3d3d", "#7a4a2a"],
  dachNowy: ["#3b3e42", "#45484c", "#2f3134", "#a0482e", "#8e3f2a", "#5a3e30", "#3b3e42", "#6a2a26"],
  dachPlaski: ["#5e6164", "#6a6e72", "#4a4d52", "#55585c"],
  dachDrewn: ["#7d807e", "#4f6b50", "#8a3b2a", "#5a5d60"],
  blok: ["#e8e2d2", "#d5d9dc", "#e6d6b8", "#efe6c8", "#d9e2e6", "#e3cdb5", "#dfe8d0", "#f0e2c8", "#e9e6e0"],
  akcent: ["#e0773a", "#3f86b8", "#7bb04a", "#d9b43a", "#b85a8a", "#4aa8a0", "#c94a3a", "#8a6ab0", "#5f8f3a"],
  kamienica: ["#d9b98a", "#cfa77a", "#e5d2a8", "#b9a48a", "#d8c4a0", "#c4b49c", "#e2c9b0", "#c9b8a2", "#a8b0a0"],
  cegla: ["#9a4a36", "#a8563e", "#8a3f2e", "#b0603f"],
  publ: ["#efe6cf", "#e9dcc4", "#f2efe6", "#dfd2b8", "#e8d39a", "#dfe6e0"],
  hala: ["#c9cdd2", "#aab4bf", "#d4d4cc", "#9fb0a0", "#7f97b5", "#e6e6e2", "#b8bcc0"],
  sklep: ["#e8e4da", "#d8d4cc", "#f0ead8", "#cfd8dc", "#efe2c0"],
  garaz: ["#b9b4aa", "#9a948a", "#c8c2b6", "#a8a296"],
  stodola: ["#6e5038", "#7d5a3c", "#5d4630", "#9a4a36", "#8a6a4a", "#a8a49a"],
  auto: ["#c8102e", "#1d3f94", "#e8e8e8", "#222222", "#8a8f96", "#2f6b3a", "#c9c9c9", "#5a3a2a", "#f2f2f2", "#3a4a6a", "#9a9da0", "#6a1a1a", "#b8b8b0", "#304050"],
};

export function zbudujPlan(we: WejsciePlanu): Plan {
  const { d, strefa, klucz, w } = we, Z = ziarno(klucz) % 1000003;
  const H = (a: number, b: number, s: number) => hp(a, b, s * 7919 + Z);
  const S = new Siatka(), lek = !!we.lekka;
  const stat: Record<string, number> = {};
  const licz = (k: string, n = 1) => { stat[k] = (stat[k] ?? 0) + n; };
  const wStrefie = (x: number, z: number, m = 0) => Math.abs(x) < strefa.hx + m && Math.abs(z) < strefa.hz + m;
  // odcinek przecina strefę (Liang–Barsky) — obrys przechodzący przez boisko bez wierzchołka w środku
  const odcinekWStrefie = ([x0, z0]: P2, [x1, z1]: P2) => {
    const hx = strefa.hx - 1, hz = strefa.hz - 1, dx = x1 - x0, dz = z1 - z0; let t0 = 0, t1 = 1;
    for (const [pp, qq] of [[-dx, x0 + hx], [dx, hx - x0], [-dz, z0 + hz], [dz, hz - z0]] as const) {
      if (pp === 0) { if (qq < 0) return false; continue; }
      const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t0 <= t1;
  };
  S.wielokat([[-strefa.hx, -strefa.hz], [strefa.hx, -strefa.hz], [strefa.hx, strefa.hz], [-strefa.hx, strefa.hz]], FL.STREFA);
  // ——— użytki, lasy, wody, sport ———
  const FL_UZ = [FL.ROLNE, FL.LAKA, FL.MIESZK, FL.PRZEM, FL.ZIELEN, FL.ZIELEN, FL.ZIELEN, FL.ZIELEN, FL.LAKA, FL.PODWORKO, FL.ZIELEN, FL.SPORT, FL.LAKA];
  const uzytki = d.uzytki.filter((u) => u.p.length >= 3);
  for (const u of uzytki) S.wielokat(u.p, FL_UZ[u.k] ?? FL.LAKA);
  for (const l of d.lasy) S.wielokat(l.p, FL.LAS);
  for (const wd of d.wody) S.wielokat(wd.p, FL.WODA);
  for (const c of d.cieki) S.pas(c.p, c.k === 0 ? 12 : c.k === 1 ? 4 : 2, FL.WODA);
  for (const pk of d.parkingi) S.wielokat(pk.p, FL.SPORT);
  const boiska = d.boiska.filter((b) => !wStrefie(b.x, b.z) && b.dl >= 12);
  for (const b of boiska) { const ux = Math.cos(b.kat), uz = Math.sin(b.kat); S.wielokat(rogi({ cx: b.x, cz: b.z, ux, uz, L: b.dl, W: b.sz }, 2, 2), FL.SPORT); }
  for (const t of d.tory) S.pas(t.p, 6, FL.TOR);
  // ——— budynki z OSM: klasyfikacja ———
  // poza strefą stadionu: żaden wierzchołek w strefie ORAZ obrys nie obejmuje środka boiska (np. obrys całego kompleksu
  // sportowego z typem ≠ 9 ma wszystkie wierzchołki poza strefą, a stanąłby bryłą na murawie)
  const surowe = d.budynki.filter((b) => b.typ !== 9 && b.p.length >= 3 && !b.p.some(([x, z]) => wStrefie(x, z, -1)) && !wSrodku(0, 0, b.p) && !b.p.some((q, i) => odcinekWStrefie(q, b.p[(i + 1) % b.p.length]))
    // zdegenerowane (przycięte do brzegu danych) i pierścienie wokół obiektu, których prostokąt wypada na boisku
    && Math.abs(pole(b.p)) >= 2 && !wStrefie(obb(b.p).cx, obb(b.p).cz));
  const n = (t: number) => surowe.filter((b) => b.typ === t).length;
  const miejskosc = Math.max(0, Math.min(1, (n(1) * 3 + n(7) * 2 + n(5) * 1 + n(3) * 0.5) / (surowe.length + 4) * 1.6 + (d.drogi.filter((r) => r.k <= 1).length > 10 ? 0.1 : 0)));
  const wies = we.wies ?? miejskosc < 0.2;
  const reg = we.region ?? { familoki: false, drewniane: false };
  const budynki: Budynek[] = [];
  let id = 0;
  const domStyl = (o: Obb, A: number, prost: boolean, h0: number, h1: number, proc: boolean): StylDomu => {
    if (reg.drewniane && wies && h0 < 0.4) return "drewniany";
    const r = o.L / Math.max(1, o.W);
    if (!prost) return A > 110 ? (h1 < 0.5 ? "nowy" : "kostka") : "dwuspad";
    if (!wies && o.L > 19 && o.W < 12.5 && !proc) return "szeregowy";
    if (r < 1.3 && A >= 70 && A <= 210) return h0 < (wies ? 0.5 : 0.62) ? "kostka" : "nowy";
    return h1 < (wies ? 0.58 : 0.45) ? "dwuspad" : "nowy";
  };
  const dodajBud = (p: P2[], typ: number, hOsm: number, proc: boolean, styl?: StylDomu): Budynek | null => {
    if (pole(p) < 0) p = p.slice().reverse();
    let A = pole(p), o = obb(p), prost = A / Math.max(1, o.L * o.W) > 0.8 && p.length <= 8;
    // prawie prostokątne domy, kościoły, remizy, stodoły (dobudówki, absydy, ganki) → prostokąt, żeby dostały spadzisty dach
    if (!prost && A / Math.max(1, o.L * o.W) > 0.66 && (typ === 0 || typ === 2 || typ === 6 || typ === 8 || (typ === 7 && A < 400)) && o.W < 30) { p = rogi(o); A = o.L * o.W; o = obb(p); prost = true; }
    const c = srodek(p), h0 = H(c[0], c[1], 1), h1 = H(c[1], c[0], 2), h2 = H(c[0] + 3, c[1], 3), h3 = H(c[0], c[1] + 5, 4);
    let rodzaj: RodzajBud = "dom";
    if (typ === 0) rodzaj = A < 38 ? "komorka" : hOsm > 11.5 ? "kamienica" : "dom";
    else if (typ === 1) rodzaj = A < 160 ? "dom" : "blok";
    else if (typ === 2) rodzaj = "kosciol";
    else if (typ === 3) rodzaj = A < 420 && o.W < 22 ? "sklep" : "hala";
    else if (typ === 4) rodzaj = o.L > 11 && o.W < 7.5 && !wies ? "garaze" : "komorka";
    else if (typ === 5) rodzaj = A < 90 ? "dom" : "publiczny";
    else if (typ === 6) rodzaj = A < 40 ? "komorka" : "stodola";
    else if (typ === 7) rodzaj = A < 70 ? "dom" : "kamienica";
    else if (typ === 8) rodzaj = "remiza";
    else if (typ === 100) rodzaj = "altana";
    const b: Budynek = { id: id++, rodzaj, p, o, prost, A, h: 3, pietro: 2.9, dach: "plaski", nach: 0, kalenicaWzdluz: true, sciana: "#e0dcd0", dachK: "#5e6164", cokol: "#8a867c", fasada: FAS.gladka, proc, z: Math.floor(h3 * 1e6), komin: 0, antena: false, sat: false, solary: false };
    switch (rodzaj) {
      case "dom": {
        const st = styl ?? domStyl(o, A, prost, h0, h1, proc); b.styl = st; licz("dom_" + st);
        if (st === "kostka") { b.h = hOsm > 4 ? hOsm : 6.2 + h2 * 0.6; b.pietro = b.h / 2; b.dach = prost && h1 < 0.55 ? "namiot" : "plaski"; b.nach = 0.22 + h2 * 0.08; b.sciana = wybierz(KOL.kostka, h0); b.dachK = wybierz(KOL.dachPlaski, h1); b.fasada = FAS.kostka; b.komin = 1; b.antena = h2 < 0.4; b.sat = h3 < 0.45; }
        else if (st === "dwuspad") { b.h = hOsm > 4 ? Math.min(hOsm, 6.5) : h2 < 0.3 ? 5.8 : 3.1 + h2 * 0.4; b.pietro = b.h > 5 ? b.h / 2 : b.h; b.dach = prost ? "dwu" : "namiot"; b.nach = 0.85 + h2 * 0.3; b.sciana = wybierz(KOL.dwuspad, h0); b.dachK = wybierz(KOL.dachStary, h1); b.fasada = FAS.dom; b.komin = 1 + (h3 < 0.3 ? 1 : 0); b.antena = h2 < 0.6; b.sat = h3 < 0.35; b.solary = h3 > 0.85; }
        else if (st === "nowy") { b.h = hOsm > 4 ? Math.min(hOsm, 6.5) : h2 < 0.45 ? 3.2 : 5.9; b.pietro = b.h > 5 ? b.h / 2 : b.h; b.dach = prost ? (h1 < 0.68 ? "cztero" : "dwu") : wypukly(p) ? "namiot" : "plaski"; b.nach = 0.55 + h2 * 0.2; b.sciana = wybierz(KOL.nowy, h0); b.dachK = wybierz(KOL.dachNowy, h1); b.akcent = h3 < 0.5 ? "#6b5a48" : "#4a4d50"; b.fasada = FAS.dom; b.komin = 1; b.sat = h3 < 0.3; b.solary = h3 > 0.45; b.garazDo = prost && o.L < 15 && h0 < 0.35; }
        else if (st === "drewniany") { b.h = 3.0 + h2 * 0.3; b.pietro = b.h; b.dach = prost ? "dwu" : "namiot"; b.nach = 0.95 + h2 * 0.2; b.sciana = wybierz(KOL.drewniany, h0); b.dachK = wybierz(KOL.dachDrewn, h1); b.fasada = FAS.drewno; b.komin = 1; b.antena = h2 < 0.5; }
        else { b.h = hOsm > 4 ? hOsm : 5.9; b.pietro = b.h / 2; b.dach = "dwu"; b.nach = 0.7; b.sciana = wybierz(KOL.nowy, h0); b.dachK = wybierz(KOL.dachNowy, h1); b.fasada = FAS.dom; b.komin = 2; b.sat = true; }
        b.cokol = st === "nowy" ? "#5a5c5e" : "#7d7a72";
        break;
      }
      case "blok": {
        b.h = hOsm > 5 ? hOsm : o.L > 55 && h1 < 0.3 ? 30.8 : h1 < 0.3 ? 11.5 : 14.3; b.pietro = 2.8; b.dach = "plaski"; b.sciana = wybierz(KOL.blok, h0); b.akcent = wybierz(KOL.akcent, h2);
        b.dachK = wybierz(KOL.dachPlaski, h1); b.fasada = FAS.blok; b.sat = true; b.antena = h3 < 0.5; licz("blok"); break;
      }
      case "kamienica": {
        const fam = reg.familoki && h0 < 0.7;
        b.h = hOsm > 6 ? hOsm : 10.5 + Math.floor(h1 * 2) * 3.4; b.pietro = 3.5; b.dach = prost && o.W < 16 ? "dwu" : "plaski"; b.nach = 0.75; b.sciana = fam ? wybierz(KOL.cegla, h2) : wybierz(KOL.kamienica, h0);
        b.dachK = h1 < 0.5 ? "#4a4d52" : "#8a3b2a"; b.fasada = fam ? FAS.cegla : FAS.kamienica; b.komin = 2; b.sat = h3 < 0.5; licz(fam ? "familok" : "kamienica"); break;
      }
      case "kosciol": {
        b.h = hOsm > 6 ? Math.min(hOsm, 16) : Math.min(14, 8 + o.W * 0.35); b.pietro = b.h; b.dach = prost || o.W < 25 ? "dwu" : "plaski"; b.nach = 1.0;
        const cegla = h0 < 0.45; b.sciana = cegla ? wybierz(["#b0603f", "#a8563e", "#b86a48"], h2) : h2 < 0.5 ? "#f2eee4" : "#efe3c0"; b.fasada = cegla ? FAS.cegla : FAS.kosciol;
        b.dachK = h1 < 0.5 ? "#8a3b2a" : h1 < 0.75 ? "#3e7a66" : "#4a4d52"; licz("kosciol"); break;
      }
      case "remiza": {
        b.h = hOsm > 4 ? Math.min(hOsm, 8) : 6.5; b.pietro = b.h; b.dach = prost ? "dwu" : "plaski"; b.nach = 0.5; b.sciana = h0 < 0.3 ? wybierz(KOL.cegla, h2) : wybierz(["#f1ece0", "#efe2c8", "#e8d8a8", "#f4f0e6"], h2);
        b.dachK = h1 < 0.5 ? "#6a6e72" : "#8a3b2a"; b.fasada = FAS.remiza; b.szyld = szyldRemizy(b.z); licz("remiza"); break;
      }
      case "sklep": {
        b.h = hOsm > 3 ? Math.min(hOsm, 7) : 3.8; b.pietro = b.h; b.dach = "plaski"; b.sciana = wybierz(KOL.sklep, h0); b.dachK = wybierz(KOL.dachPlaski, h1); b.fasada = FAS.sklep; b.szyld = szyld(b.z, { wies }); licz("sklep"); break;
      }
      case "hala": {
        b.h = hOsm > 3 ? Math.min(hOsm, 14) : 6 + h1 * 4; b.pietro = b.h; b.dach = "plaski"; b.sciana = wybierz(KOL.hala, h0); b.dachK = "#7a7d80"; b.fasada = FAS.hala;
        if (A < 2500 && h2 < 0.45) b.szyld = szyld(b.z, { rodzaj: h3 < 0.5 ? "hurtownia" : "budowlany" }); licz("hala"); break;
      }
      case "garaze": { b.h = 2.5; b.pietro = 2.5; b.dach = "plaski"; b.sciana = wybierz(KOL.garaz, h0); b.dachK = "#4a4a48"; b.fasada = FAS.garaze; licz("garaze"); break; }
      case "komorka": case "altana": {
        b.h = rodzaj === "altana" ? 2.3 : hOsm > 2 ? Math.min(hOsm, 4) : 2.4 + h1 * 0.4; b.pietro = b.h; b.dach = prost ? (h0 < 0.5 ? "jedno" : "dwu") : "plaski"; b.nach = 0.35;
        b.sciana = rodzaj === "altana" ? wybierz(["#8a6a4a", "#6a8a5a", "#b8a07a", "#7a5a3a", "#c9c2b0"], h2) : wybierz(KOL.garaz.concat(["#7a5a3a", "#b0a898"]), h2); b.dachK = wybierz(["#4a4a48", "#7d807e", "#6a3a2a", "#3d4a3a"], h1); b.fasada = h2 < 0.4 ? FAS.drewno : FAS.gladka; licz(rodzaj); break;
      }
      case "publiczny": {
        b.h = hOsm > 4 ? hOsm : 7 + Math.floor(h1 * 2) * 3.5; b.pietro = 3.5; b.dach = prost && o.W < 18 && h0 < 0.5 ? "cztero" : "plaski"; b.nach = 0.5; b.sciana = wybierz(KOL.publ, h0);
        b.dachK = b.dach === "plaski" ? wybierz(KOL.dachPlaski, h1) : "#8a3b2a"; b.fasada = FAS.publ; licz("publiczny"); break;
      }
      case "stodola": {
        b.h = hOsm > 3 ? Math.min(hOsm, 7) : 4.2 + h1 * 1.5; b.pietro = b.h; b.dach = prost ? "dwu" : "plaski"; b.nach = 0.7 + h2 * 0.2; b.sciana = wybierz(KOL.stodola, h0);
        b.fasada = b.sciana === "#9a4a36" ? FAS.cegla : b.sciana === "#a8a49a" ? FAS.hala : FAS.stodola; b.dachK = wybierz(["#8f9290", "#7d807e", "#7a4a2a", "#8a5a3a", "#6a6e72"], h1); licz("stodola"); break;
      }
    }
    if (b.dach !== "plaski" && b.dach !== "namiot" && !prost) b.dach = "plaski";
    budynki.push(b); S.wielokat(rogi(o, 0.8, 0.8).length && prost ? rogi(o, 0.8, 0.8) : p, FL.BUD);
    return b;
  };
  for (const b of surowe) dodajBud(b.p, b.typ, b.h, false);
  // ——— drogi ———
  const drogi: Droga[] = [];
  const blisko = (x: number, z: number, r: number, f: (b: Budynek) => boolean) => budynki.some((b) => f(b) && Math.abs(b.o.cx - x) < r + b.o.L / 2 && Math.abs(b.o.cz - z) < r + b.o.L / 2);
  for (const r of d.drogi) {
    if (r.p.length < 2) continue;
    const szer = SZER_DROGI[r.k] ?? 4, mid = naLamanej(r.p, dlugosc(r.p) / 2);
    const miejska = !wies && r.k <= 3 && (r.k <= 2 || miejskosc > 0.45) && blisko(mid.x, mid.z, 70, (b) => b.rodzaj === "blok" || b.rodzaj === "kamienica" || b.rodzaj === "publiczny" || b.rodzaj === "sklep" || (miejskosc > 0.3 && b.rodzaj === "dom"));
    let chodnik: 0 | 1 | 2 = 0, strona = 1;
    if (miejska && r.k <= 2) chodnik = 2;
    else if (r.k <= 1 && blisko(mid.x, mid.z, 50, (b) => b.rodzaj === "dom")) { chodnik = 1; strona = H(mid.x, mid.z, 61) < 0.5 ? 1 : -1; }
    else if (r.k === 5) chodnik = 0;
    const nawierzchnia = r.k === 4 ? (H(mid.x, mid.z, 62) < 0.3 ? "plyty" : "grunt") : r.k === 5 ? "kostka" : r.k === 3 && H(mid.x, mid.z, 63) < (wies ? 0.5 : 0.2) ? "szuter" : r.k === 6 ? (wies ? "grunt" : "kostka") : "asfalt";
    drogi.push({ k: r.k, p: r.p, szer, miejska, chodnik, stronaChodnika: strona, kraw: miejska || chodnik > 0, nawierzchnia });
    S.pas(r.p, szer + (chodnik ? 4 : 1.5), FL.DROGA);
  }
  // ——— dogęszczanie zabudowy wzdłuż ulic ———
  const domyOsm = budynki.filter((b) => b.rodzaj === "dom");
  const LIM_PROC = lek ? 30 : 100;
  let proc = 0;
  const ZAK = FL.BUD | FL.DROGA | FL.WODA | FL.LAS | FL.SPORT | FL.STREFA | FL.TOR | FL.ZIELEN | FL.PRZEM | FL.ROLNE;
  for (const r of drogi) {
    if (proc >= LIM_PROC) break;
    if (r.k < 1 || r.k > 3 || (r.k === 3 && wies)) continue;
    const L = dlugosc(r.p);
    for (let s = 6 + H(r.p[0][0], r.p[0][1], 70) * 10; s < L - 6 && proc < LIM_PROC; s += 17 + H(s, r.p[0][0], 71) * 11) {
      const q = naLamanej(r.p, s);
      for (const side of [1, -1]) {
        const nx = -q.tz * side, nz = q.tx * side;
        const c0x = q.x + nx * 20, c0z = q.z + nz * 20, fl = S.get(c0x, c0z);
        const mieszk = !!(fl & FL.MIESZK);
        const przyWsi = wies && !(fl & (FL.ROLNE | FL.LAKA)) && domyOsm.some((b) => Math.hypot(b.o.cx - c0x, b.o.cz - c0z) < 75);
        if (!mieszk && !przyWsi) continue;
        if (Math.hypot(c0x, c0z) > 285 || H(c0x, c0z, 72) < (mieszk ? 0.12 : 0.3)) continue;
        const hh = H(c0x, c0z, 73), styl: StylDomu = reg.drewniane && wies && hh < 0.35 ? "drewniany" : hh < 0.33 ? "kostka" : hh < (wies ? 0.72 : 0.6) ? "dwuspad" : "nowy";
        const [dl, gl] = styl === "kostka" ? [9.5 + hh * 2, 9 + hh * 1.5] : styl === "nowy" ? [12 + hh * 3, 9.5 + hh * 2] : styl === "drewniany" ? [10, 6.8] : [11 + hh * 3, 7.8 + hh];
        const szczytem = styl === "dwuspad" && H(c0x, c0z, 74) < (wies ? 0.45 : 0.25); // stary dom szczytem do drogi
        const along = szczytem ? gl : dl, deep = szczytem ? dl : gl;
        const odsun = r.szer / 2 + (r.chodnik ? 3 : 1) + 4 + H(c0x, c0z, 75) * 5 + deep / 2;
        const cx = q.x + nx * odsun, cz = q.z + nz * odsun;
        const o: Obb = { cx, cz, ux: q.tx, uz: q.tz, L: along, W: deep };
        const pr = rogi(o);
        if (!S.wolny(rogi(o, 3, 3), ZAK)) continue;
        const b = dodajBud(pr, 0, 0, true, styl);
        if (b) { proc++; if (szczytem) b.kalenicaWzdluz = false; b.front = [-nx, -nz]; }
      }
    }
  }
  licz("domy_dogeszczone", proc);
  // działki (ROD): altanki w siatce
  for (const u of uzytki) if (u.k === 6) {
    const o = obb(u.p); let ile = 0;
    for (let a = -o.L / 2 + 8; a < o.L / 2 - 4; a += 16) for (let c = -o.W / 2 + 7; c < o.W / 2 - 4; c += 14) {
      if (ile > (lek ? 6 : 24)) break;
      const x = o.cx + o.ux * a - o.uz * c, z = o.cz + o.uz * a + o.ux * c; if (!wSrodku(x, z, u.p) || H(x, z, 76) < 0.35) continue;
      const r = rogi({ cx: x, cz: z, ux: o.ux, uz: o.uz, L: 3 + H(x, z, 77) * 1.5, W: 2.6 });
      if (S.wolny(r, FL.BUD | FL.DROGA | FL.STREFA | FL.SPORT)) { dodajBud(r, 100, 0, true); ile++; }
    }
  }
  // ——— front domu: najbliższa droga ———
  const drogiDoFrontu = drogi.filter((r) => r.k <= 4);
  const najblizszaDroga = (x: number, z: number) => { let best: { r: Droga; q: ReturnType<typeof najblizszy> } | null = null; for (const r of drogiDoFrontu) { const q = najblizszy(x, z, r.p); if (!best || q.d < best.q.d) best = { r, q }; } return best; };
  for (const b of budynki) {
    if (b.front) continue;
    const nd = najblizszaDroga(b.o.cx, b.o.cz);
    if (nd && nd.q.d < 60) { const l = Math.max(0.01, nd.q.d); b.front = [(nd.q.px - b.o.cx) / l, (nd.q.pz - b.o.cz) / l]; }
  }
  // ——— sklepy w wiosce: jeśli nie ma żadnego, parter jednego z domów przy głównej drodze ———
  const sklepy = budynki.filter((b) => b.rodzaj === "sklep");
  if (sklepy.length === 0) {
    const domy = budynki.filter((b) => b.rodzaj === "dom" && b.A > 70 && b.front);
    if (domy.length >= 6) {
      const sx = domy.reduce((a, b) => a + b.o.cx, 0) / domy.length, sz = domy.reduce((a, b) => a + b.o.cz, 0) / domy.length;
      const c = domy.map((b) => ({ b, d: Math.hypot(b.o.cx - sx, b.o.cz - sz) + (najblizszaDroga(b.o.cx, b.o.cz)?.q.d ?? 99) * 2 })).sort((a, b) => a.d - b.d)[0];
      if (c) { c.b.szyld = szyld(c.b.z, { wies }); c.b.fasada = FAS.sklep; licz("sklep_w_domu"); }
    }
  }
  // kamienice przy głównych ulicach: lokale usługowe w parterze
  for (const b of budynki) if (b.rodzaj === "kamienica" && b.front && H(b.o.cx, b.o.cz, 80) < 0.45) { const nd = najblizszaDroga(b.o.cx, b.o.cz); if (nd && nd.q.d < 25 && nd.r.k <= 2) { b.szyld = szyld(b.z + 5, { wies: false }); licz("lokal_w_kamienicy"); } }
  // ——— ogrodzenia, bramy, podjazdy, ogrody ———
  const ploty: Plot[] = [], zywoploty: Zywoplot[] = [], drzewa: Drzewo[] = [], utwardzenia: Utwardzenie[] = [], auta: Auto[] = [];
  const KOL_SZTACHET = ["#7a5a3a", "#6a4a30", "#3f5f3a", "#5a6a7a", "#8a6a4a", "#d8d4c8"], KOL_PRZESEL = ["#2a2a2a", "#2f3a2f", "#3a2a22", "#4a4d50"], SLUPKI = ["#8a3f2e", "#a8563e", "#b0aca2", "#9a948a", "#6a3a2a"];
  const dodajDrzewo = (x: number, z: number, g: Gatunek, s: number) => { const f = S.get(x, z); if (f & (FL.BUD | FL.DROGA | FL.WODA | FL.STREFA | FL.SPORT | FL.TOR)) return false; drzewa.push({ x, z, g, s }); return true; };
  for (const b of budynki) {
    if (b.rodzaj !== "dom" || !b.front) continue;
    const nd = najblizszaDroga(b.o.cx, b.o.cz); if (!nd || nd.q.d > 42) continue;
    const tx = nd.q.tx, tz = nd.q.tz; let nx = -tz, nz = tx; // normalna od drogi do domu
    if ((b.o.cx - nd.q.px) * nx + (b.o.cz - nd.q.pz) * nz < 0) { nx = -nx; nz = -nz; }
    const pr = nd.q, rel = (x: number, z: number) => [(x - pr.px) * tx + (z - pr.pz) * tz, (x - pr.px) * nx + (z - pr.pz) * nz];
    let s0 = Infinity, s1 = -Infinity, n0 = Infinity, n1 = -Infinity; for (const [x, z] of b.p) { const [s, nn] = rel(x, z); s0 = Math.min(s0, s); s1 = Math.max(s1, s); n0 = Math.min(n0, nn); n1 = Math.max(n1, nn); }
    const front = nd.r.szer / 2 + (nd.r.chodnik ? 2.6 : 1.2);
    if (n0 - front < 2.5) continue; // dom przy samej ulicy — bez płotu od frontu
    let zaslonieta = false; // inny budynek między ulicą a domem → to nie jego front
    for (let s = s0; s <= s1 && !zaslonieta; s += 2) for (let nn = front + 1; nn < n0 - 1.5; nn += 1.5) { const x = pr.px + tx * s + nx * nn, zz = pr.pz + tz * s + nz * nn; if (S.get(x, zz) & FL.BUD) { zaslonieta = true; break; } }
    if (zaslonieta) continue;
    const h = H(b.o.cx, b.o.cz, 90), h2 = H(b.o.cz, b.o.cx, 91);
    const sL = s0 - 2 - h * 3, sR = s1 + 4 + h2 * 3, tyl = n1 + 8 + h * 14;
    const P = (s: number, nn: number): P2 => [pr.px + tx * s + nx * nn, pr.pz + tz * s + nz * nn];
    const st: StylPlotu = b.styl === "nowy" ? wazony<StylPlotu>([["panel", 3], ["przesla", 2], ["poziome", 2], ["mur", 0.6]], h2) : b.styl === "drewniany" ? "sztachety" : wazony<StylPlotu>([["siatka", 3], ["sztachety", 2.5], ["przesla", 2.5], ["panel", 0.8]], h2);
    const kol = st === "sztachety" ? wybierz(KOL_SZTACHET, h) : st === "siatka" ? (h < 0.5 ? "#4f6b52" : "#7a7d78") : st === "panel" ? (h < 0.55 ? "#3a3d40" : "#2f5a35") : st === "poziome" ? (h < 0.5 ? "#3a3d40" : "#7a5a3a") : st === "mur" ? "#c9c2b6" : wybierz(KOL_PRZESEL, h);
    const plot: Omit<Plot, "p"> = { h: st === "mur" ? 1.6 : st === "siatka" ? 1.5 : 1.45, styl: st, kolor: kol, slupki: st === "przesla" || st === "poziome" || st === "mur" ? wybierz(SLUPKI, h2) : undefined, podmurowka: st !== "siatka" || h < 0.4 };
    // brama (4 m) i furtka (1,1 m) od strony podjazdu
    const bramaS = s1 + 0.5 + h2 * 1.5; // podjazd z boku domu
    const zywo = b.styl === "nowy" && h < 0.35;
    if (zywo) zywoploty.push({ p: [P(sL, front), P(bramaS - 1.5, front)], h: 1.8 + h2 * 0.8, gr: 0.9, kolor: "#3d6a36" });
    else ploty.push({ ...plot, p: [P(sL, front), P(bramaS - 1.6, front)] });
    ploty.push({ ...plot, p: [P(bramaS - 0.5, front), P(bramaS, front)] }); // słupek furtki
    ploty.push({ ...plot, p: [P(bramaS + 4, front), P(sR, front)] });
    // boki (do pierwszej przeszkody)
    for (const sb of [sL, sR]) {
      let kon = front; for (let nn = front + 1; nn <= tyl; nn += 1) { const [x, z] = P(sb, nn); if (S.get(x, z) & (FL.BUD | FL.DROGA | FL.WODA)) break; kon = nn; }
      if (kon - front > 3) { if (b.styl === "nowy" && h2 < 0.5) zywoploty.push({ p: [P(sb, front + 0.6), P(sb, kon)], h: 2 + h * 0.6, gr: 0.8, kolor: "#3d6a36" }); else ploty.push({ ...plot, styl: st === "mur" ? "panel" : st === "przesla" && h < 0.5 ? "siatka" : st, kolor: st === "przesla" && h < 0.5 ? "#4f6b52" : kol, slupki: undefined, p: [P(sb, front), P(sb, kon)] }); }
    }
    if (!wies && h < 0.5) ploty.push({ ...plot, styl: "siatka", kolor: "#4f6b52", slupki: undefined, podmurowka: false, p: [P(sL, tyl), P(sR, tyl)] });
    // podjazd z kostki do garażu/domu, auto na podjeździe
    utwardzenia.push({ p: [P(bramaS + 0.2, front - 0.3), P(bramaS + 3.8, front - 0.3), P(bramaS + 3.8, n1 - 1), P(bramaS + 0.2, n1 - 1)], rodzaj: b.styl === "nowy" ? "kostka" : h < 0.5 ? "beton" : "szuter" });
    if (h2 < 0.55 && n1 - front > 7) { const [x, z] = P(bramaS + 2, front + 3.5); auta.push({ x, z, rot: Math.atan2(nx, nz), typ: Math.floor(H(x, z, 92) * 3), kolor: wybierz(KOL.auto, H(x, z, 93)) }); }
    // ogród: drzewa owocowe, czasem wysoka brzoza/świerk/lipa, tuje
    const ile = Math.floor(H(b.o.cx, b.o.cz, 94) * (wies ? 4 : 2.5));
    for (let i = 0; i < ile; i++) { const [x, z] = P(sL + 2 + H(i, b.z, 95) * (sR - sL - 4), n1 + 3 + H(b.z, i, 96) * (tyl - n1 - 3)); dodajDrzewo(x, z, "owocowe", 0.8 + H(x, z, 97) * 0.5); }
    if (h < 0.3) { const [x, z] = P(sL + 1.5, n1 + 2); dodajDrzewo(x, z, wybierz<Gatunek>(["brzoza", "swierk", "lipa", "klon", "swierk"], h2), 0.75 + h * 0.6); }
    if (b.styl === "nowy" && h2 > 0.6) for (let s = sL + 1; s < bramaS - 2; s += 1.6) { const [x, z] = P(s, front + 1.1); dodajDrzewo(x, z, "tuja", 0.8 + H(x, z, 98) * 0.3); }
  }
  licz("ploty", ploty.length); licz("zywoploty", zywoploty.length);
  // ——— drzewa: OSM, lasy, parki, cmentarze, sady, osiedla ———
  const LIM = lek ? 750 : 2300;
  for (const t of d.drzewa) if (!wStrefie(t.x, t.z)) dodajDrzewo(t.x, t.z, t.rodzaj === 1 ? (H(t.x, t.z, 100) < 0.6 ? "swierk" : "sosna") : wazony<Gatunek>([["lipa", 3], ["klon", 3], ["brzoza", 2], ["dab", 1.5], ["topola", 1], ["wierzba", 0.6]], H(t.x, t.z, 101)), 0.75 + H(t.x, t.z, 102) * 0.5);
  const wypelnij = (p: P2[], krok: number, f: (x: number, z: number) => Gatunek | null) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let x = Math.max(-298, x0 + krok / 2); x < Math.min(298, x1); x += krok) for (let z = Math.max(-298, z0 + krok / 2); z < Math.min(298, z1); z += krok) {
      if (drzewa.length >= LIM) return;
      const jx = x + (H(x, z, 103) - 0.5) * krok * 0.8, jz = z + (H(z, x, 104) - 0.5) * krok * 0.8;
      if (!wSrodku(jx, jz, p)) continue; const g = f(jx, jz); if (g) dodajDrzewo(jx, jz, g, 0.75 + H(jx, jz, 105) * 0.55);
    }
  };
  const lasy = d.lasy.slice().sort((a, b) => Math.abs(pole(a.p)) - Math.abs(pole(b.p)));
  for (const l of lasy) wypelnij(l.p, lek ? 9 : 6.5, (x, z) => { const h = H(x, z, 106); return l.k === 1 ? (h < 0.7 ? "sosna" : h < 0.9 ? "swierk" : "brzoza") : l.k === 0 ? wazony<Gatunek>([["dab", 2], ["lipa", 1], ["klon", 1.5], ["brzoza", 1.5], ["sosna", 0.4]], h) : wazony<Gatunek>([["sosna", 3], ["brzoza", 2], ["swierk", 1.5], ["dab", 1]], h); });
  for (const u of uzytki) {
    if (u.k === 7) wypelnij(u.p, 14, (x, z) => (H(x, z, 107) < 0.75 ? wazony<Gatunek>([["lipa", 3], ["klon", 3], ["kasztan" as Gatunek, 0], ["brzoza", 1], ["dab", 1], ["swierk", 1]], H(z, x, 108)) : null));
    else if (u.k === 4) wypelnij(u.p, 9, (x, z) => wazony<Gatunek>([["tuja", 3], ["lipa", 2], ["brzoza", 1], ["swierk", 1]], H(x, z, 109)));
    else if (u.k === 5) wypelnij(u.p, 6, () => "owocowe");
    else if (u.k === 6) wypelnij(u.p, 10, (x, z) => (H(x, z, 110) < 0.6 ? "owocowe" : null));
    else if (u.k === 8) wypelnij(u.p, 12, (x, z) => (H(x, z, 111) < 0.5 ? wazony<Gatunek>([["brzoza", 2], ["wierzba", 1], ["sosna", 1]], H(z, x, 112)) : null));
  }
  // zieleń osiedlowa przy blokach i drzewa przy kościele
  for (const b of budynki) {
    if (b.rodzaj === "blok") for (let i = 0; i < 7; i++) { const a = H(b.z, i, 113) * Math.PI * 2, r = Math.max(b.o.L, b.o.W) / 2 + 7 + H(i, b.z, 114) * 10; dodajDrzewo(b.o.cx + Math.cos(a) * r, b.o.cz + Math.sin(a) * r, wazony<Gatunek>([["lipa", 2], ["klon", 2], ["brzoza", 2], ["topola", 1], ["swierk", 1]], H(a, r, 115)), 0.8 + H(r, a, 116) * 0.4); }
    if (b.rodzaj === "kosciol") for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + H(b.z, 1, 117), r = b.o.L / 2 + 9; dodajDrzewo(b.o.cx + Math.cos(a) * r, b.o.cz + Math.sin(a) * r, i % 3 ? "lipa" : "klon", 1 + H(i, 2, 118) * 0.3); }
  }
  // aleje przydrożne na wsi (lipy, klony, topole, wierzby głowiaste nad rowami) i szpalery drzew w mieście
  for (const r of drogi) {
    if (r.k > 2 || drzewa.length >= LIM) continue;
    const h = H(r.p[0][0], r.p[0][1], 120);
    if (h > (wies ? 0.5 : 0.35)) continue;
    const g: Gatunek = wies ? wazony<Gatunek>([["lipa", 2], ["klon", 1.5], ["topola", 1], ["glowiasta", 1.2], ["brzoza", 0.8], ["dab", 0.5]], H(h, 1, 121)) : wazony<Gatunek>([["lipa", 3], ["klon", 2], ["dab", 0.5]], H(h, 2, 122));
    const L = dlugosc(r.p), krok = g === "topola" ? 9 : 11 + H(h, 3, 123) * 4, off = r.szer / 2 + (r.chodnik ? 2.8 : 2.4);
    for (let s = 4; s < L; s += krok) { const q = naLamanej(r.p, s); for (const side of r.chodnik === 1 ? [-r.stronaChodnika] : [1, -1]) { const x = q.x - q.tz * side * off, z = q.z + q.tx * side * off; if (Math.hypot(x, z) > 295 || wStrefie(x, z, 3)) continue; if (S.get(x, z) & FL.MIESZK && wies) continue; dodajDrzewo(x, z, g, 0.9 + H(x, z, 124) * 0.3); } }
  }
  // zadrzewienia na niezmapowanych terenach: OSM rzadko ma drzewa poza miastami i parkami — bez tego tereny przemysłowe,
  // nieużytki i łąki wokół wielu obiektów były gołą, jednolitą zielenią. Kępy (samosiejki brzóz, topole, wierzby, sosny)
  // na siatce ~36 m tam, gdzie nic nie stoi, i szpaler drzew za ogrodzeniem obiektu (typowy dla gminnych stadionów).
  { const zajete = FL.BUD | FL.DROGA | FL.WODA | FL.LAS | FL.SPORT | FL.STREFA | FL.TOR | FL.MIESZK | FL.ROLNE | FL.PODWORKO;
    const gatunekKepy = (h: number): Gatunek => wazony<Gatunek>(wies ? [["brzoza", 2], ["wierzba", 1.2], ["glowiasta", 0.6], ["sosna", 1.2], ["dab", 0.6], ["topola", 0.6]] : [["brzoza", 2.5], ["topola", 1.2], ["klon", 1], ["wierzba", 0.8], ["sosna", 0.6], ["lipa", 0.6]], h);
    let kepy = 0;
    for (let gx = -282; gx <= 282; gx += 36) for (let gz = -282; gz <= 282; gz += 36) {
      if (drzewa.length >= LIM) break;
      const x = gx + (H(gx, gz, 130) - 0.5) * 24, z = gz + (H(gz, gx, 131) - 0.5) * 24;
      if (S.get(x, z) & zajete || wStrefie(x, z, 22) || Math.hypot(x, z) > 290) continue;
      if (H(x, z, 132) > (S.get(x, z) & FL.PRZEM ? 0.22 : 0.4)) continue;
      const g = gatunekKepy(H(x, z, 133)), n = 3 + Math.floor(H(x, z, 134) * (lek ? 6 : 11)), rr = 5 + H(x, z, 135) * 9;
      for (let i = 0; i < n; i++) { const a = H(i, x, 136) * Math.PI * 2, r = Math.sqrt(H(z, i, 137)) * rr; if (dodajDrzewo(x + Math.cos(a) * r, z + Math.sin(a) * r, H(i, z, 138) < 0.2 ? gatunekKepy(H(z, i, 139)) : g, 0.6 + H(x + i, z, 140) * 0.6)) kepy++; }
    }
    if (H(1, 2, 141) < 0.7) { // szpaler za ogrodzeniem obiektu (od strony bez zabudowy)
      const g: Gatunek = wazony<Gatunek>([["topola", 2], ["lipa", 2], ["klon", 1.5], ["brzoza", 1], ["swierk", 0.8]], H(3, 4, 142)), krok = g === "topola" ? 7 : 9, m = 9;
      const obw: P2[] = [[-strefa.hx - m, -strefa.hz - m], [strefa.hx + m, -strefa.hz - m], [strefa.hx + m, strefa.hz + m], [-strefa.hx - m, strefa.hz + m]];
      for (let i = 0; i < 4; i++) { const [ax, az] = obw[i], [bx, bz] = obw[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az); for (let s2 = krok / 2; s2 < L; s2 += krok) { const x = ax + ((bx - ax) * s2) / L, z = az + ((bz - az) * s2) / L; if (!(S.get(x, z) & (FL.MIESZK | FL.PRZEM | FL.PODWORKO)) && dodajDrzewo(x, z, g, 0.9 + H(x, z, 143) * 0.25)) kepy++; } }
    }
    licz("drzewa_kepy", kepy); }
  licz("drzewa", drzewa.length);
  // ——— latarnie, słupy, linie energetyczne ———
  const lampy: Lampa[] = [], slupy: Slup[] = [], przewody: Przewod[] = [];
  for (const t of d.poi) if (t.k === 8 && !wStrefie(t.x, t.z)) lampy.push({ x: t.x, z: t.z, rot: H(t.x, t.z, 130) * 6.28, typ: wies ? "led" : "pastoral" });
  for (const r of drogi) {
    if (r.k > 2 && !(r.k === 5 && !wies)) continue;
    const L = dlugosc(r.p), hR = H(r.p[0][0], r.p[0][1], 131);
    if (!wies || miejskosc > 0.15) {
      if (!r.miejska && r.k > 1) continue;
      const typ: Lampa["typ"] = r.k === 5 ? "park" : hR < 0.55 ? "pastoral" : "led", off = r.szer / 2 + (r.chodnik ? 0.6 : 1.2), krok = 30 + hR * 6;
      for (let s = 6 + hR * 10, i = 0; s < L; s += krok, i++) {
        const q = naLamanej(r.p, s), side = r.k <= 1 && r.k !== 5 && i % 2 ? -1 : 1, nx = -q.tz * side, nz = q.tx * side, x = q.x + nx * off, z = q.z + nz * off;
        if (wStrefie(x, z, 2) || S.get(x, z) & FL.BUD || Math.hypot(x, z) > 290) continue;
        lampy.push({ x, z, rot: Math.atan2(-nx, -nz), typ });
      }
    }
  }
  // wieś: linia niskiego napięcia wzdłuż drogi z domami (słupy betonowe, lampy na słupach, przyłącza do domów)
  if (wies || miejskosc < 0.35) for (const r of drogi) {
    if (r.k < 1 || r.k > 3) continue;
    const L = dlugosc(r.p); if (L < 70) continue;
    const domy = budynki.filter((b) => b.rodzaj === "dom" && najblizszy(b.o.cx, b.o.cz, r.p).d < 40);
    if (domy.length < 2) continue;
    let lewo = 0; for (const b of domy) { const q = najblizszy(b.o.cx, b.o.cz, r.p); lewo += (b.o.cx - q.px) * -q.tz + (b.o.cz - q.pz) * q.tx > 0 ? 1 : -1; }
    const side = lewo >= 0 ? 1 : -1, off = r.szer / 2 + (r.chodnik && r.stronaChodnika === side ? 3.4 : 1.8), krok = 36 + H(L, 1, 132) * 8;
    let poprz: Slup | null = null;
    for (let s = 3; s < L; s += krok) {
      const q = naLamanej(r.p, s), nx = -q.tz * side, nz = q.tx * side; let x = q.x + nx * off, z = q.z + nz * off;
      if (Math.hypot(x, z) > 292 || wStrefie(x, z, 2)) { poprz = null; continue; }
      if (S.get(x, z) & FL.BUD) { x -= q.tx * 4; z -= q.tz * 4; if (S.get(x, z) & FL.BUD) { poprz = null; continue; } }
      const blDom = domy.some((b) => Math.hypot(b.o.cx - x, b.o.cz - z) < 45);
      const sl: Slup = { x, z, rot: Math.atan2(q.tx, q.tz), lampa: blDom && H(x, z, 133) < 0.7, sn: false };
      slupy.push(sl);
      if (sl.lampa) lampy.push({ x, z, rot: Math.atan2(-nx, -nz), typ: "slupowa" }); // oprawa na wysięgniku słupa energetycznego
      if (poprz) for (const dy of [0, 1]) for (const dd of [-0.55, 0.55]) przewody.push({ a: [poprz.x + Math.cos(poprz.rot) * dd, 8.2 - dy * 0.45, poprz.z - Math.sin(poprz.rot) * dd], b: [x + Math.cos(sl.rot) * dd, 8.2 - dy * 0.45, z - Math.sin(sl.rot) * dd], zwis: 0.55 });
      poprz = sl;
      // przyłącza: od słupa do najbliższego domu
      for (const b of domy) { const dd = Math.hypot(b.o.cx - x, b.o.cz - z); if (dd < 28 && H(b.z, s, 134) < 0.8) { const k = najblizszy(x, z, [...b.p, b.p[0]]); przewody.push({ a: [x, 7.6, z], b: [k.px, Math.min(b.h - 0.3, 5.2), k.pz], zwis: 0.35 }); } }
    }
  }
  // wieś: linia średniego napięcia przez pola
  if (wies && H(1, 2, 135) < 0.65) {
    const a = H(3, 4, 136) * Math.PI, ux = Math.cos(a), uz = Math.sin(a), off = (H(5, 6, 137) < 0.5 ? -1 : 1) * (130 + H(7, 8, 138) * 100);
    let poprz: Slup | null = null;
    for (let s = -300; s <= 300; s += 72) {
      let x = ux * s - uz * off, z = uz * s + ux * off, ok = false;
      for (let t = 0; t < 4 && !ok; t++) { if (!(S.get(x, z) & (FL.BUD | FL.DROGA | FL.WODA | FL.STREFA | FL.SPORT)) && Math.hypot(x, z) < 292) ok = true; else { x += ux * 5; z += uz * 5; } }
      if (!ok) { poprz = null; continue; }
      const sl: Slup = { x, z, rot: Math.atan2(ux, uz), lampa: false, sn: true }; slupy.push(sl);
      if (poprz) for (const dd of [-1.4, 0, 1.4]) przewody.push({ a: [poprz.x + Math.cos(poprz.rot) * dd, dd === 0 ? 12.2 : 11.6, poprz.z - Math.sin(poprz.rot) * dd], b: [x + Math.cos(sl.rot) * dd, dd === 0 ? 12.2 : 11.6, z - Math.sin(sl.rot) * dd], zwis: 0.9 });
      poprz = sl;
    }
  }
  licz("lampy", lampy.length); licz("slupy", slupy.length);
  // ——— auta: parkingi (dzień meczowy — tłoczno przy stadionie), ulice osiedlowe, sklepy, pobocza przy boisku ———
  const LIM_AUT = lek ? 60 : 170;
  for (const pk of d.parkingi) {
    const p = pk.p, b = obb(p); if (wStrefie(b.cx, b.cz, -2)) continue;
    const zap = Math.hypot(b.cx, b.cz) < 170 ? 0.7 + H(b.cx, b.cz, 140) * 0.25 : 0.35 + H(b.cx, b.cz, 141) * 0.45;
    for (let v = -b.W / 2 + 2.6; v <= b.W / 2 - 2.4; v += 5.4) for (let u = -b.L / 2 + 1.4; u <= b.L / 2 - 1.2; u += 2.6) {
      if (auta.length >= LIM_AUT) break;
      const x = b.cx + b.ux * u - b.uz * v, z = b.cz + b.uz * u + b.ux * v;
      if (H(x, z, 142) > zap || !wSrodku(x, z, p) || wStrefie(x, z)) continue;
      auta.push({ x, z, rot: Math.atan2(b.ux, b.uz) + Math.PI / 2 + (H(z, x, 143) < 0.5 ? Math.PI : 0), typ: wazony([[0, 4], [1, 4], [2, 2], [3, 0.7]] as const, H(x, z, 144)), kolor: wybierz(KOL.auto, H(x, z, 145)) });
    }
  }
  for (const r of drogi) {
    if (auta.length >= LIM_AUT) break;
    if (!(r.k === 2 || r.k === 3) || !r.miejska) continue;
    const L = dlugosc(r.p), off = r.szer / 2 - 1.1;
    for (let s = 5; s < L; s += 5.6) { const q = naLamanej(r.p, s); const side = H(q.x, q.z, 146) < 0.5 ? 1 : -1, x = q.x - q.tz * side * off, z = q.z + q.tx * side * off;
      if (H(x, z, 147) > 0.38 || wStrefie(x, z, 3) || auta.length >= LIM_AUT) continue; auta.push({ x, z, rot: Math.atan2(q.tx, q.tz) + (side > 0 ? 0 : Math.PI), typ: Math.floor(H(x, z, 148) * 3), kolor: wybierz(KOL.auto, H(x, z, 149)) }); }
  }
  for (const b of budynki) if ((b.rodzaj === "sklep" || b.szyld) && b.front && b.rodzaj !== "remiza") {
    const ile = 1 + Math.floor(H(b.z, 1, 150) * 3), [fx, fz] = b.front, d0 = Math.max(b.o.L, b.o.W) / 2 + 3;
    for (let i = 0; i < ile; i++) { const x = b.o.cx + fx * d0 + -fz * (i - 1) * 2.7, z = b.o.cz + fz * d0 + fx * (i - 1) * 2.7; if (!(S.get(x, z) & (FL.BUD | FL.STREFA))) auta.push({ x, z, rot: Math.atan2(fx, fz), typ: Math.floor(H(x, z, 151) * 4), kolor: wybierz(KOL.auto, H(x, z, 152)) }); }
  }
  { // dzień meczowy: auta kibiców na poboczu najbliższej drogi przy boisku (niższe ligi, wieś, małe miasta)
    let best: { r: Droga; d: number } | null = null; for (const r of drogi) if (r.k <= 3) { const q = najblizszy(0, 0, r.p); if (!best || q.d < best.d) best = { r, d: q.d }; }
    if (best && best.d < 200 && miejskosc < 0.5) {
      const r = best.r, L = dlugosc(r.p), q0 = najblizszy(0, 0, r.p), ile = 8 + Math.floor(H(2, 3, 153) * 18), off = r.szer / 2 + 1.6;
      let k = 0; for (let s = Math.max(2, q0.s - ile * 2.7); s < Math.min(L - 2, q0.s + ile * 2.7) && k < ile; s += 2.7 + H(s, 1, 154) * 0.8) {
        const q = naLamanej(r.p, s), side = H(s, 2, 155) < 0.75 ? 1 : -1, x = q.x - q.tz * side * off, z = q.z + q.tx * side * off;
        if (S.get(x, z) & (FL.BUD | FL.WODA) || wStrefie(x, z, 1) || H(s, 3, 156) < 0.2) continue;
        auta.push({ x, z, rot: Math.atan2(-q.tz, q.tx) * 0 + Math.atan2(q.tx, q.tz) + Math.PI / 2 + (H(s, 4, 157) - 0.5) * 0.5, typ: Math.floor(H(s, 5, 158) * 3), kolor: wybierz(KOL.auto, H(s, 6, 159)) }); k++;
      }
      licz("auta_kibicow", k);
    }
  }
  // ciągnik przy stodole
  { const st = budynki.find((b) => b.rodzaj === "stodola"); if (st) { const x = st.o.cx + st.o.uz * (st.o.W / 2 + 4), z = st.o.cz - st.o.ux * (st.o.W / 2 + 4); if (!(S.get(x, z) & FL.BUD)) auta.push({ x, z, rot: Math.atan2(st.o.ux, st.o.uz), typ: 4, kolor: H(x, z, 160) < 0.6 ? "#c8202a" : "#3f7a3a" }); } }
  licz("auta", auta.length);
  // ——— kałuże ———
  const kaluze: Kaluza[] = [];
  if (w.mokro >= 0.5 || w.bloto >= 0.6) for (const r of drogi) {
    if (r.nawierzchnia === "asfalt" && w.mokro < 0.9) continue;
    const L = dlugosc(r.p), krok = r.nawierzchnia === "asfalt" ? 40 : 11;
    for (let s = 3; s < L; s += krok) { const h = H(s, r.p[0][0], 170); if (h > (r.nawierzchnia === "asfalt" ? 0.35 : 0.55)) continue; const q = naLamanej(r.p, s), off = (H(s, 2, 171) - 0.5) * r.szer * 0.6, x = q.x - q.tz * off, z = q.z + q.tx * off;
      if (wStrefie(x, z, 1)) continue; kaluze.push({ x, z, rx: 0.6 + h * 2.5, rz: 0.4 + H(s, 3, 172) * 1.2, rot: Math.atan2(q.tx, q.tz) + (h - 0.3) }); }
  }
  // ——— pola w pasy (OSM farmland) + pola „wirtualne” wokół wsi ———
  const pola: Pole[] = [];
  const pasy = (szer: number, ziar: number): PasPola[] => { const out: PasPola[] = []; let v = -szer / 2; let i = 0; while (v < szer / 2) { const h = hp(ziar, i, 180), w0 = 12 + h * 30; out.push({ od: v, do: v + w0, uprawa: wazony(UPRAWY, hp(ziar, i, 181)), h: hp(ziar, i, 182), ciecia: [hp(ziar, i, 183) * 400 - 200] }); v += w0; i++; } return out; };
  for (const u of uzytki) if (u.k === 0) { const o = obb(u.p); pola.push({ wiel: u.p, ux: o.ux, uz: o.uz, ox: o.cx, oz: o.cz, pasy: pasy(o.W + 4, Math.floor(o.cx * 13 + o.cz * 7) + Z) }); }
  if (wies) {
    let gl: Droga | null = null, gL = 0; for (const r of drogi) if (r.k <= 2) { const L = dlugosc(r.p); if (L > gL) { gL = L; gl = r; } }
    const kier = gl ? naLamanej(gl.p, gL / 2) : { tx: 1, tz: 0, x: 0, z: 0 };
    // długi bok pasów prostopadle do głównej drogi (wieś łanowa / ulicówka)
    pola.push({ ux: -kier.tz, uz: kier.tx, ox: kier.x, oz: kier.z, pasy: pasy(1300, Z + 999) });
  }
  // ——— POI ———
  // POI (bez masztów/wież tuż przy stadionie — to zwykle jego oświetlenie); przystanki, ławki i kapliczki frontem do drogi
  const poi: Poi[] = [];
  for (const t of d.poi) {
    if (t.k === 8 || t.k === 6 || t.k === 7 || wStrefie(t.x, t.z, t.k === 2 || t.k === 1 ? 45 : 0)) continue;
    const e: Poi = { k: t.k, x: t.x, z: t.z, h: H(t.x, t.z, 190) };
    if (t.k === 9 || t.k === 5 || t.k === 4) { const nd = najblizszaDroga(t.x, t.z); if (nd && nd.q.d < 25) { const o = nd.r.szer / 2 + (nd.r.chodnik ? 3.2 : 1.6); let nx = -nd.q.tz, nz = nd.q.tx; if ((t.x - nd.q.px) * nx + (t.z - nd.q.pz) * nz < 0) { nx = -nx; nz = -nz; } if (nd.q.d < o + 0.8) { e.x = nd.q.px + nx * (o + 0.8); e.z = nd.q.pz + nz * (o + 0.8); } e.rot = -Math.atan2(nd.q.tz, nd.q.tx); e.tyl = [nx, nz]; } }
    poi.push(e);
  }
  licz("budynki", budynki.length);
  // ——— OSTATNIE SITO: nic stojącego nie wchodzi na murawę ani trybuny (strefa stadionu) ———
  // Płoty i żywopłoty posesji (tylna siatka, boki działki), auta z podjazdów, utwardzenia, przewody i „boiska obok” z OSM
  // (całe kompleksy sportowe: środek poza strefą, a prostokąt z bramkami i piłkochwytami na naszym boisku) bywały w strefie.
  // Test: npx tsx scripts/studio-grafiki/generatory/stadiony/kolizjeOtoczenia.ts (wszystkie kluby z OSM, 0 kolizji).
  const wielWStrefie = (p: P2[], zamk = true) => p.some(([x, z]) => wStrefie(x, z, -1)) || (zamk && p.length >= 3 && wSrodku(0, 0, p)) || p.some((q, i) => (zamk || i < p.length - 1) && odcinekWStrefie(q, p[(i + 1) % p.length]));
  const linieBezStrefy = <T extends { p: P2[] }>(l: T): T[] => { const out: T[] = []; let cur: P2[] = [];
    for (let i = 0; i < l.p.length; i++) { const q = l.p[i]; if (wStrefie(q[0], q[1], -1)) { if (cur.length > 1) out.push({ ...l, p: cur }); cur = []; continue; }
      if (cur.length && odcinekWStrefie(cur[cur.length - 1], q)) { if (cur.length > 1) out.push({ ...l, p: cur }); cur = []; } cur.push(q); }
    if (cur.length > 1) out.push({ ...l, p: cur }); return out; };
  const pr = { ploty: ploty.length, zyw: zywoploty.length, auta: auta.length, utw: utwardzenia.length, boiska: boiska.length };
  const plotyOk = ploty.flatMap(linieBezStrefy), zywoOk = zywoploty.flatMap(linieBezStrefy);
  const punktOk = (t: { x: number; z: number }) => !wStrefie(t.x, t.z, 0.5);
  const autaOk = auta.filter(punktOk), drzewaOk = drzewa.filter(punktOk), lampyOk = lampy.filter(punktOk), slupyOk = slupy.filter(punktOk), poiOk = poi.filter((t) => !wStrefie(t.x, t.z, t.k === 3 ? 42 : 0.5)) /* wiatrak: łopaty 40 m nad murawą */, kaluzeOk = kaluze.filter(punktOk);
  const przewodyOk = przewody.filter((q) => !odcinekWStrefie([q.a[0], q.a[2]], [q.b[0], q.b[2]]));
  const utwOk = utwardzenia.filter((u) => !wielWStrefie(u.p));
  const boiskaOk = boiska.filter((b) => { const ux = Math.cos(b.kat), uz = Math.sin(b.kat); return !wielWStrefie(rogi({ cx: b.x, cz: b.z, ux, uz, L: b.dl, W: b.sz })); });
  licz("sito_ploty", pr.ploty - plotyOk.length); licz("sito_auta", pr.auta - autaOk.length); licz("sito_boiska", pr.boiska - boiskaOk.length); licz("sito_utwardzenia", pr.utw - utwOk.length);
  return {
    klucz, wies, miejskosc, w, siatka: S, strefa, budynki, ploty: plotyOk, zywoploty: zywoOk, drzewa: drzewaOk, lampy: lampyOk, slupy: slupyOk, przewody: przewodyOk, auta: autaOk, drogi, utwardzenia: utwOk, kaluze: kaluzeOk, pola, poi: poiOk,
    parkingi: d.parkingi.map((p) => p.p).filter((p) => !wielWStrefie(p)), tory: d.tory.map((t) => t.p), wody: d.wody.map((w2) => w2.p), cieki: d.cieki.map((c) => ({ p: c.p, w: c.k === 0 ? 12 : c.k === 1 ? 3.5 : 1.6 })),
    boiska: boiskaOk, uzytki, lasy: d.lasy, stat,
  };
}

/** Pas uprawy w punkcie (x, z) dla pola `p` (albo null poza polem / na miedzy). */
export function uprawaW(p: Pole, x: number, z: number): PasPola | null {
  const dx = x - p.ox, dz = z - p.oz, u = dx * p.ux + dz * p.uz, v = -dx * p.uz + dz * p.ux;
  let lo = 0, hi = p.pasy.length - 1;
  if (v < p.pasy[0].od || v > p.pasy[hi].do) return null;
  while (lo < hi) { const m = (lo + hi) >> 1; if (p.pasy[m].do < v) lo = m + 1; else hi = m; }
  const pas = p.pasy[lo];
  if (v - pas.od < 0.8) return null; // miedza
  if (Math.abs(u - pas.ciecia[0]) < 1) return null;
  return u > pas.ciecia[0] ? { ...pas, uprawa: UPRAWY[Math.floor(pas.h * 7) % UPRAWY.length][0], h: (pas.h * 3.7) % 1 } : pas;
}
