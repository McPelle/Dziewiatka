// Karty włosów (hair cards) generowane proceduralnie na skórze głowy portretowej (MakeHuman/MPFB, CC0) — własny generator gry,
// bez pobieranych zasobów: 0 bajtów w paczce, siatka liczona w kilka ms przy pierwszym portrecie danej fryzury.
// Każda karta to wstążka z alfą (atlas pasm z tekstura.ts) wyrastająca z punktu na skórze głowy wg pola kierunków fryzury
// (zaczesanie, przedziałek, grawitacja, związanie w kucyk/kok, skręt loków), z kolizją z głową i ramionami (mapa promieni).
// Linia włosów: korzenie przy linii (maska 0,15–0,7) dają krótsze, cieńsze i bardziej przejrzyste karty — miękkie przejście
// na czoło razem z włosami malowanymi na skórze (shader skóry, `uFr`/`uLin`), bez krawędzi „czepka”.
// Czysty TypeScript (bez three.js i DOM) — używany przez portret (twarz3d.ts), modele w scenach (wlosyModelu.ts) i tester.

import { pora, oddechKroku, poraP, miejsce, KONTEKSTY } from "../../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce(), kL39_ = miejsce(), kL40_ = miejsce(), kL41_ = miejsce(), kL42_ = miejsce(), kL43_ = miejsce(), kL44_ = miejsce(), kL45_ = miejsce(), kL46_ = miejsce(), kL47_ = miejsce(), kL48_ = miejsce(), kL49_ = miejsce(), kL50_ = miejsce(), kL51_ = miejsce(), kL52_ = miejsce(), kL53_ = miejsce(), kL54_ = miejsce(), kL55_ = miejsce(), kL56_ = miejsce(), kL57_ = miejsce(), kL58_ = miejsce(), kL59_ = miejsce(), kL60_ = miejsce(), kL61_ = miejsce(), kL62_ = miejsce(), kL63_ = miejsce(), kL64_ = miejsce(), kL65_ = miejsce(), kL66_ = miejsce(), kL67_ = miejsce(), kL68_ = miejsce(), kL69_ = miejsce(), kL70_ = miejsce(), kL71_ = miejsce(), kL72_ = miejsce(), kL73_ = miejsce(), kL74_ = miejsce(), kL75_ = miejsce(), kL76_ = miejsce(), kL77_ = miejsce(), kL78_ = miejsce(), kL79_ = miejsce(), kL80_ = miejsce(), kL81_ = miejsce(), kL82_ = miejsce(), kL83_ = miejsce(), kL84_ = miejsce(), kL85_ = miejsce(), kL86_ = miejsce(), kL87_ = miejsce(), kL88_ = miejsce(), kL89_ = miejsce(), kL90_ = miejsce(), kL91_ = miejsce(), kL92_ = miejsce(), kL93_ = miejsce(), kL94_ = miejsce(), kL95_ = miejsce(), kL96_ = miejsce(), kL97_ = miejsce(), kL98_ = miejsce(), kL99_ = miejsce(), kL100_ = miejsce(), kL101_ = miejsce(), kL102_ = miejsce(), kL103_ = miejsce(), kL104_ = miejsce(), kL105_ = miejsce(), kL106_ = miejsce(), kL107_ = miejsce(), kL108_ = miejsce(), kL109_ = miejsce(), kL110_ = miejsce(), kL111_ = miejsce(), kL112_ = miejsce(), kL113_ = miejsce(), kL114_ = miejsce(), kL115_ = miejsce(), kL116_ = miejsce(), kL117_ = miejsce(), kL118_ = miejsce(), kL119_ = miejsce(), kL120_ = miejsce(), kL121_ = miejsce(), kL122_ = miejsce(), kL123_ = miejsce(), kL124_ = miejsce(), kL125_ = miejsce(), kL126_ = miejsce(), kL127_ = miejsce(), kL128_ = miejsce(), kL129_ = miejsce(), kL130_ = miejsce(), kL131_ = miejsce(), kL132_ = miejsce(), kL133_ = miejsce(), kL134_ = miejsce(), kL135_ = miejsce(), kL136_ = miejsce(), kL137_ = miejsce(), kL138_ = miejsce(), kL139_ = miejsce(), kL140_ = miejsce(), kL141_ = miejsce(), kL142_ = miejsce(), kL143_ = miejsce(), kL144_ = miejsce(), kL145_ = miejsce(), kL146_ = miejsce(), kL147_ = miejsce(), kL148_ = miejsce(), kL149_ = miejsce(), kL150_ = miejsce(), kL151_ = miejsce(), kL152_ = miejsce(), kL153_ = miejsce(), kL154_ = miejsce(), kL155_ = miejsce(), kL156_ = miejsce(), kL157_ = miejsce(), kL158_ = miejsce(), kL159_ = miejsce(), kL160_ = miejsce(), kL161_ = miejsce(), kL162_ = miejsce(), kL163_ = miejsce(), kL164_ = miejsce(), kL165_ = miejsce(), kL166_ = miejsce(), kL167_ = miejsce(), kL168_ = miejsce(), kL169_ = miejsce(), kL170_ = miejsce(), kL171_ = miejsce();
import { najblizszyGlowy, najblizszyZListy } from "../../mecz2/silnik/obraz/szybkieWczytanie";
import { dlugoscWlosa, fryzKrotka, goraFryzury, jestKrotka, liniaKarku, type FryzKrotka } from "./fryzKrotka";

export type StylKart =
  | "krotkie" | "boki" | "undercut" | "zaczes" | "przedzialek" | "grzywka" | "kreconeM" | "afro" | "kokM" | "dredy" | "warkoczyki"
  | "dlugie" | "fale" | "krecone" | "kucyk" | "warkocz" | "bob" | "bobPodw" | "pixie" | "afroK" | "kok";

export const STYLE_KART: Record<StylKart, string> = {
  krotkie: "krótko (tekstura)", boki: "krótkie boki, dłuższa góra", undercut: "undercut", zaczes: "zaczesane do tyłu", przedzialek: "z przedziałkiem",
  grzywka: "grzywka (crop)", kreconeM: "kręcone", afro: "afro", kokM: "kok męski", dredy: "dredy", warkoczyki: "warkoczyki przy głowie",
  dlugie: "długie proste", fale: "długie fale", krecone: "długie kręcone", kucyk: "kucyk", warkocz: "warkocz", bob: "bob", bobPodw: "bob podwinięty",
  pixie: "krótka (pixie)", afroK: "afro", kok: "kok",
};

/** Dane głowy potrzebne generatorowi (z twarz3d.daneGlowy()). */
export interface GlowaKart { base: Float32Array; nBaza: Float32Array; idx: Uint16Array; nSk: number; /** 1 — wierzchołek małżowiny (z położenia spoczynkowego: duże i odstające uszy wychodzą poza elipsę wUchu i wchodziły do mapy czaszki — upięte pasma obchodziły ucho pętlą) */ ucho?: Uint8Array; /** ucho tej osoby w układzie portretu: środek y, z i połowa wysokości, głębokości — strefa bez włosów */ obrysUcha?: [number, number, number, number] }
export interface OpcjeKart {
  /** maska włosów 0..1 w punkcie spoczynkowym (linia włosów, zakola, łysina, uszy) — twarz3d.maskaWlosow */ maska: (x: number, y: number, z: number) => number; /** krótkie fryzury: o ile [rad] linia farby leży niżej na czole niż linia kart (maszynka ok. 0,19) */ pasPrzod?: number;
  ziarno: number;
  /** gęstość włosów 0.4..1 (przerzedzenie z wiekiem) */ gestosc?: number;
  /** mnożnik długości (np. dłuższa/krótsza wersja tej samej fryzury) */ dlugosc?: number;
  /** poziom szczegółu: 1 portret, ~0.35 modele w scenach (mniej i szersze karty) */ lod?: number;
  /** 2.1.13: opaska na włosy — włosy w pasie opaski dociśnięte pod materiał, wychodzą spod niej (bez „kolca” przez opaskę) */ opaska?: boolean;
  /** 2.1.20: kosmyki postaci 4K (długie fryzury): zewnętrzna warstwa szerszych kart na większym odstępie (masa, objętość),
   *  pasma ucinane przed strefą twarzy (bez kosmyka przez czoło, oczy i policzki) */ kosmyki?: boolean;
  /** 2.1.20: karty na czaszce postaci 4K (każda fryzura): gładki promień czaszki i korzenie bez odrzucania całych trójkątów */ czaszka4k?: boolean;
  /** grafika 4K: zbliżenie — wąskie kosmyki (wycinek atlasu proporcjonalny do szerokości, więc włos ma stałą grubość) */ kosmykiWaskie?: boolean; /** plan średni: wycinek atlasu też proporcjonalny do szerokości pasma */ waskieUV?: boolean; /** upięte włosy z bliska: linia włosów z cienkich włosków */ linia4k?: boolean;
  /** sesja 5 (tura 2): mnożnik szerokości kart (profil 4K: węższe i gęstsze pasma na czubku — bez płaskich „wstążek”) */ szerK?: number;
}
export interface KartyWlosow {
  nV: number; base: Float32Array; uv: Float32Array; idx: Uint16Array | Uint32Array;
  /** najbliższy wierzchołek skóry (karty podążają za morfami głowy) */ sk: Uint16Array;
  /** odległość od skóry (m) — cień kontaktowy */ dist: Float32Array;
  /** kierunek pasma (połysk anizotropowy) */ tan: Float32Array;
  /** krótkie fryzury 4K: los kępki 0–1 (różnica jasności między kępkami) i długość pasma [m] */ jas?: Float32Array; dlP?: Float32Array; /** własne normalne (dredy i warkoczyki: bryły, nie karty) */ nor?: Float32Array;
  /** 2.1.20: położenie wzdłuż pasma 0 (nasada) … 1 (końcówka) — ciemniejsze nasady, jaśniejsze końce na modelach 4K */ t?: Float32Array;
}

/** Kolumny atlasu pasm (tekstura.ts). */
export const KOL = { cienkie: 0, pasma: 1, fale: 2, loki: 3, warkocz: 4, dred: 5 } as const;
export const KOLUMNY = 6;

const C: V = [0, 0.012, -0.072];
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, s = 1): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const stycz = (v: V, u: V): V => sub(v, mul(u, dot(v, u))); // składowa styczna do sfery (u — kierunek radialny)
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function los(z: number) { let a = (z >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ——— mapa promieni głowy (kolizja): maks. odległość skóry od środka czaszki w kierunku (elewacja × azymut) ———
const NE = 40, NA = 80;
let mapa: Float32Array | null = null, mapaZ: Float32Array | null = null;
/** Sesja 5 (agent F): małżowina uszna (układ portretu) — poza mapą powierzchni pod opaską i czapką (mapaDokladna) — elipsoida ucha głowy 4K (ta sama co maska farby włosów w twarzModelu
 *  i korzeni kart w wlosyModelu) i głowy portretu (niżej, mniejsza), poza bokiem czaszki (|x| > 0,064). */
export function wUchu(x: number, y: number, z: number): boolean {
  const ax = Math.abs(x); if (ax < 0.064) return false;
  return Math.hypot((ax - 0.077) / 0.021, (y + 0.011) / 0.042, (z + 0.08) / 0.031) < 1.3 || Math.hypot((ax - 0.0753) / 0.017, (y + 0.0192) / 0.032, (z + 0.0801) / 0.024) < 1.3;
}
let mapaBez = false; // mapa bez małżowin (krótkie i upięte: włosy obok ucha leżą na głowie, nie są wypychane na zewnątrz ucha)
function mapaPromieni(g: GlowaKart, bezUcha = false): Float32Array {
  if (mapa && mapaZ === g.base && mapaBez === bezUcha) return mapa; mapaBez = bezUcha;
  const R = new Float32Array(NE * NA); const B = g.base; wys.fill(-1);
  const uzyte = new Uint8Array(B.length / 3); for (let t = 0; t < g.nSk; t++) uzyte[g.idx[t]] = 1;
  for (let v = 0; v < uzyte.length; v++) {
    if (!uzyte[v] || (bezUcha && g.ucho?.[v])) continue;
    if (B[v * 3 + 1] < -0.13) { // ramiona i klatka — osobna mapa wysokości (promień od środka czaszki wypychałby włosy w bok)
      const kx = Math.floor((B[v * 3] + 0.32) / 0.64 * HX), kz = Math.floor((B[v * 3 + 2] + 0.32) / 0.5 * HZ);
      if (kx >= 0 && kx < HX && kz >= 0 && kz < HZ) wys[kz * HX + kx] = Math.max(wys[kz * HX + kx], B[v * 3 + 1]);
      continue;
    }
    const q: V = [B[v * 3] - C[0], B[v * 3 + 1] - C[1], B[v * 3 + 2] - C[2]]; const r = len(q);
    const k = kosz(q, r); if (r > R[k]) R[k] = r;
  }
  for (let it = 0; it < 6; it++) { // puste kosze — z sąsiadów
    const S = R.slice();
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { const k = e * NA + a; if (S[k] > 0) continue; let m = 0;
      for (const [de, da] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = e + de; if (ee < 0 || ee >= NE) continue; const aa = (a + da + NA) % NA; m = Math.max(m, S[ee * NA + aa]); } R[k] = m; }
  }
  const S = R.slice(); // wygładzenie (maks → średnia 3×3 z maksem), bez schodków na kartach
  for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let s = 0, n = 0; for (let de = -1; de <= 1; de++) for (let da = -1; da <= 1; da++) { const ee = e + de; if (ee < 0 || ee >= NE) continue; s += S[ee * NA + (a + da + NA) % NA]; n++; } R[e * NA + a] = Math.max(S[e * NA + a], s / n); }
  doklCzeka.set(R, g); mapa = R; mapaZ = g.base; return R;
}
function kosz(q: V, r: number): number {
  const el = Math.asin(Math.max(-1, Math.min(1, q[1] / (r || 1)))), az = Math.atan2(q[0], q[2]);
  const e = Math.min(NE - 1, Math.max(0, Math.floor((el + Math.PI / 2) / Math.PI * NE))), a = Math.min(NA - 1, Math.max(0, Math.floor((az + Math.PI) / (2 * Math.PI) * NA)));
  return e * NA + a;
}
/** Promień skóry w kierunku punktu (względem środka czaszki). */
function promien(R: Float32Array, q: V): number { const r = len(q); return R[kosz(q, r)] || 0.1; }
const HX = 32, HZ = 25; const wys = new Float32Array(HX * HZ);
// 2.1.20 (E2): postać 4K — promień czaszki gładki (dylatacja 3×3 + interpolacja dwuliniowa, jak pod opaską): odczyt z najbliższej
// komórki siatki wys./azymutu wypychał pasma skokowo — część kart przy czole za skórą, część przed nią, brzeg grzywki w prostokątne schodki
let gladkiPromien = false, bezMalzowin = false; // włosy spięte: promień czaszki bez uszu (pasma nad uchem nie odstają jak rondo)
function wypchnij(R: Float32Array, p: V, odstep: number): V {
  let q = sub(p, C); const r = len(q), rr = (bezMalzowin ? promienBezUszu(R, q) : gladkiPromien ? promienOpaski(R, q) : promien(R, q)) + odstep;
  if (p[1] > -0.14 && r < rr) { q = mul(q, rr / (r || 1)); p = add(C, q); }
  // szyja (walec) i ramiona (mapa wysokości): włosy opadają na kark i barki, nie wchodzą w nie
  if (p[1] < -0.09 && p[1] > -0.26) { const dx = p[0], dz = p[2] + 0.07, rs = Math.hypot(dx, dz), min = 0.052 + odstep; if (rs < min) p = [dx / (rs || 1) * min, p[1], dz / (rs || 1) * min - 0.07]; }
  const kx = Math.floor((p[0] + 0.32) / 0.64 * HX), kz = Math.floor((p[2] + 0.32) / 0.5 * HZ);
  if (kx >= 0 && kx < HX && kz >= 0 && kz < HZ) { const h = wys[kz * HX + kx]; if (h > -1 && p[1] < h + odstep + 0.004) p = [p[0], h + odstep + 0.004, p[2]]; }
  return p;
}

// ——— plan fryzury ———
interface Pasmo { /** odstęp od skóry na końcu pasma [m] (warstwa w masie włosów) */ odst?: number; dl: number; seg: number; szer: number; kol: number; lift: number; skret: number; czest: number; grawit: number; krzyz?: boolean }
interface Plan {
  gestosc: number; // korzeni na m² skóry owłosionej
  /** parametry pasma z korzenia (null — bez karty) */ pasmo(q: V, u: V, r: () => number): Pasmo | null;
  /** kierunek docelowy w punkcie (styczny lub dowolny); i — postęp 0..1 */ pole(q: V, u: V, i: number, start: V): V;
  /** punkt związania (kucyk, kok, warkocz) */ wiaz?: V;
  ogon?: { n: number; dl: number; kol: number; szer: number; rozrzut: number; skret: number; czest: number; warkocz?: boolean };
  kok?: { srodek: V; r: number; n: number };
  odstep?: number; // odstęp od skóry (objętość)
  /** minimalna maska korzenia (krótkie fryzury: bez kart na samej linii włosów — tam wystarczą włosy malowane) */ minMaska?: number;
}
const GORA: V = [0, 1, 0], TYL: V = [0, 0, -1], PRZOD: V = [0, 0, 1];
const el = (u: V) => Math.asin(Math.max(-1, Math.min(1, u[1])));
const przodG = (u: V) => ss(-0.2, 0.6, u[2]); // przód głowy
/** Włosy spięte omijają małżowinę górą (punkt w układzie głowy). */
const nadUchem = (p: V): number => 0.16 * ss(0.055, 0.068, Math.abs(p[0])) * (1 - ss(0.030, 0.045, p[1])) * ss(-0.060, -0.040, p[1]) * ss(-0.135, -0.115, p[2]) * (1 - ss(-0.040, -0.015, p[2]));
/** Czesanie na boki od przedziałka tylko z przodu i na czubku; z tyłu pasma opadają prosto na kark i zakrywają szyję (grafika 4K). */
const odPrzedzialka = (s: V) => { const n = norm(s); return ss(-0.62, 0.05, n[2] - 0.35 * Math.max(0, -n[1])); };
const bokG = (u: V) => ss(0.35, 0.8, Math.abs(u[0])) * (1 - ss(0.5, 0.95, u[1]));

function plan(styl: StylKart, dl: number, /** punkt związania tej osoby (postać 4K) */ zw?: V): Plan {
  const prosto = (q: V, u: V, i: number, kier: V, graw: number): V => norm(add(stycz(kier, u), [0, -1, 0], graw * i));
  switch (styl) {
    case "krotkie": return { gestosc: 15000, odstep: 0.0012, minMaska: 0.6,
      pasmo: (q, u, r) => ({ dl: (0.01 + r() * 0.004) * dl * (1 - bokG(u) * 0.55), seg: 3, szer: 0.007, kol: KOL.cienkie, lift: 0.15, skret: 0.0004, czest: 2, grawit: 0 }),
      pole: (q, u) => norm(add(stycz(TYL, u), stycz(PRZOD, u), przodG(u) * 0.9)) };
    case "boki": return { gestosc: 15000, odstep: 0.0015,
      pasmo: (q, u, r) => { const g = ss(0.1, 0.55, el(u)) * (1 - ss(0.62, 0.9, Math.abs(u[0]))); if (g < 0.15) return null; return { dl: (0.03 + r() * 0.018) * dl * g, seg: 5, szer: 0.0075, kol: KOL.pasma, lift: 0.5, skret: 0.002, czest: 3, grawit: 0.05 }; },
      pole: (q, u) => norm(add(add(stycz(PRZOD, u), stycz(GORA, u), 0.6), stycz([Math.sign(u[0]) || 1, 0, 0], u), 0.3)) };
    case "undercut": return { gestosc: 14000, odstep: 0.0018,
      pasmo: (q, u, r) => { const g = ss(0.35, 0.6, el(u)) * (1 - ss(0.55, 0.75, Math.abs(u[0]))); if (g < 0.2) return null; return { dl: (0.06 + r() * 0.02) * dl * g, seg: 6, szer: 0.008, kol: KOL.pasma, lift: 0.55, skret: 0.0015, czest: 2, grawit: 0.08 }; },
      pole: (q, u) => norm(add(stycz(TYL, u), stycz([0.35, 0, 0], u))) };
    case "zaczes": return { gestosc: 15000, odstep: 0.002,
      pasmo: (q, u, r) => ({ dl: (0.04 + r() * 0.015) * dl * (1 - bokG(u) * 0.5), seg: 6, szer: 0.0085, kol: KOL.pasma, lift: 0.3, skret: 0.0015, czest: 2, grawit: 0.15 }),
      pole: (q, u, i) => prosto(q, u, i, TYL, 0.4) };
    case "przedzialek": { const xp = 0.028; return { gestosc: 15000, odstep: 0.002,
      pasmo: (q, u, r) => ({ dl: (0.045 + r() * 0.015) * dl * (1 - bokG(u) * 0.45), seg: 6, szer: 0.0085, kol: KOL.pasma, lift: 0.35, skret: 0.0018, czest: 2, grawit: 0.2 }),
      pole: (q, u, i, s) => { const bok = (s[0] - xp) >= 0 ? 1 : -1; return prosto(q, u, i, add([bok, 0, 0], TYL, 0.55), 0.6); } }; }
    case "grzywka": return { gestosc: 16000, odstep: 0.0018,
      pasmo: (q, u, r) => ({ dl: (0.035 + r() * 0.015) * dl * (1 - bokG(u) * 0.5), seg: 5, szer: 0.008, kol: KOL.pasma, lift: 0.4, skret: 0.003, czest: 3, grawit: 0.15 }),
      pole: (q, u, i) => prosto(q, u, i, add(PRZOD, [0, -0.3, 0]), 0.6) };
    case "kreconeM": return { gestosc: 17000, odstep: 0.004,
      pasmo: (q, u, r) => ({ dl: (0.05 + r() * 0.02) * dl * (1 - bokG(u) * 0.35), seg: 7, szer: 0.009, kol: KOL.loki, lift: 0.55, skret: 0.006, czest: 9, grawit: 0.25 }),
      pole: (q, u, i) => norm(add(mul(u, 0.6), stycz([0, -1, -0.4], u), 0.6 + i)) };
    case "afro": case "afroK": { const k = styl === "afroK" ? 1.45 : 1; return { gestosc: 19000, odstep: 0.006,
      pasmo: (q, u, r) => ({ dl: (0.04 + r() * 0.015) * k * dl * (1 - ss(0.3, 0.7, -u[1]) * 0.4), seg: 6, szer: 0.011, kol: KOL.loki, lift: 0.85, skret: 0.006, czest: 11, grawit: 0.05 }),
      pole: (q, u) => norm(add(u, [0, 0.25, 0])) }; }
    case "warkoczyki": return { gestosc: 0, odstep: 0.0045, pasmo: () => null, pole: (q, u, i, s) => norm(add(stycz(add([Math.sign(s[0]) * 0.12, 0, -0.35], [0, 0, 0]), u), [0, -1, 0], 0.7 + i * 2.5)) };
    case "dredy": return { gestosc: 4200, odstep: 0.003,
      pasmo: (q, u, r) => ({ dl: (0.12 + r() * 0.05) * dl, seg: 8, szer: 0.0055, kol: KOL.dred, lift: 0.35, skret: 0.001, czest: 2, grawit: 0.9, krzyz: true }),
      pole: (q, u, i, s) => norm(add(stycz(add([Math.sign(s[0]) * 0.6, 0, -0.5], [0, 0, 0]), u), [0, -1, 0], 0.4 + i * 2)) };
    case "dlugie": case "fale": case "krecone": { const fale = styl === "fale", kr = styl === "krecone"; return { gestosc: 16000, odstep: 0.0025,
      pasmo: (q, u, r) => ({ dl: Math.max(0.05, Math.min(kr ? 0.25 : 0.29, q[1] + C[1] + (kr ? 0.150 : 0.195) + 0.012 * ss(0.2, 0.9, -u[2]) + r() * (kr ? 0.035 : 0.022))) * (kr ? 1.0 : 1.08) * dl /* końce na jednej wysokości, z tyłu minimalnie dłużej */, seg: kr ? 12 : 11, szer: 0.012, kol: kr ? KOL.loki : fale ? KOL.fale : KOL.cienkie, lift: 0.25, skret: kr ? 0.009 : fale ? 0.006 : 0.0012, czest: kr ? 7 : fale ? 3 : 1, grawit: 1.1 }),
      // przedziałek na środku: każde pasmo zaczesane w swoją stronę (przód mocniej w bok — bez „grzebienia” na czole), grawitacja dopiero dalej od nasady
      pole: (q, u, i, s) => { const bok = s[0] >= 0 ? 1 : -1, pz = przodG(norm(s)); const bk = bok * odPrzedzialka(s) * (1 + 2.5 * pz) * (1 - ss(0.12, 0.45, i) * 0.9); return norm(add(stycz(add([bk, 0, 0], TYL, 0.35), u), [0, -1, 0], 0.15 + ss(0.1, 0.5, i) * 3.2)); } }; }
    case "bob": case "bobPodw": { const podw = styl === "bobPodw"; return { gestosc: 16000, odstep: 0.003,
      pasmo: (q, u, r) => ({ dl: Math.max(0.025, Math.min(0.16, q[1] + C[1] + 0.112 + r() * 0.012)) * 1.12 * dl, seg: 9, szer: 0.012, kol: podw ? KOL.fale : KOL.cienkie, lift: 0.25, skret: 0.001, czest: 1, grawit: 1.0 }),
      pole: (q, u, i, s) => { const bok = s[0] >= 0 ? 1 : -1, pz = przodG(norm(s)); const d = norm(add(stycz(add([bok * odPrzedzialka(s) * (1 + 2.5 * pz) * (1 - ss(0.12, 0.45, i) * 0.9), 0, 0], TYL, 0.2), u), [0, -1, 0], 0.12 + ss(0.1, 0.5, i) * 3));
        return podw && i > 0.75 ? norm(add(d, mul(u, -1), (i - 0.75) * 5)) : d; } }; }
    case "pixie": return { gestosc: 16000, odstep: 0.0022,
      pasmo: (q, u, r) => ({ dl: (0.035 + r() * 0.015) * dl * (1 - bokG(u) * 0.5), seg: 5, szer: 0.008, kol: KOL.pasma, lift: 0.3, skret: 0.002, czest: 2, grawit: 0.3 }),
      pole: (q, u, i) => prosto(q, u, i, add(add(PRZOD, [0.6, 0, 0]), [0, -0.3, 0]), 0.5) };
    case "kucyk": case "warkocz": { const W = styl === "warkocz"; const T: V = zw ?? (W ? [0, -0.03, -0.172] : [0, 0.045, -0.178]);
      return { gestosc: 16000, odstep: 0.0015, wiaz: T,
        pasmo: (q, u, r) => ({ dl: 0.26, seg: 18, szer: 0.011, kol: KOL.cienkie, lift: 0.05, skret: 0.0004, czest: 1, grawit: 0 }),
        pole: (q, u, i, s) => { const d = sub(T, add(C, q)); return len(d) < 0.035 ? norm(d) : norm(add(add(stycz(d, u), d, 0.15), stycz(GORA, u), nadUchem(add(C, q)))); },
        ogon: W ? { n: 3, dl: 0.26 * dl, kol: KOL.warkocz, szer: 0.016, rozrzut: 0.006, skret: 0.006, czest: 14, warkocz: true }
          : { n: 70, dl: 0.2 * dl, kol: KOL.cienkie, szer: 0.011, rozrzut: 0.012, skret: 0.002, czest: 2 } }; }
    case "kok": case "kokM": { const M = styl === "kokM"; const T: V = zw ?? (M ? [0, 0.085, -0.155] : [0, 0.07, -0.175]);
      return { gestosc: M ? 13000 : 16000, odstep: 0.0015, wiaz: T,
        pasmo: (q, u, r) => { if (!zw && M && Math.abs(u[0]) > 0.75 && u[1] < 0.2) return { dl: 0.008 * dl, seg: 2, szer: 0.006, kol: KOL.cienkie, lift: 0.3, skret: 0, czest: 1, grawit: 0 }; return { dl: 0.26, seg: 18, szer: 0.011, kol: KOL.cienkie, lift: 0.05, skret: 0.0004, czest: 1, grawit: 0 }; },
        pole: (q, u, i, s) => { const d = sub(T, add(C, q)); return len(d) < 0.035 ? norm(d) : norm(add(add(stycz(d, u), d, 0.15), stycz(GORA, u), nadUchem(add(C, q)))); },
        kok: { srodek: add(T, M ? [0, 0.012, -0.012] : [0, 0.008, -0.018]), r: M ? 0.021 : 0.029, n: M ? 70 : 110 } }; }
  }
}

/** Krótka albo średnia fryzura z cech osoby: długość płynnie rośnie od boków ku czubkowi, włosy rozchodzą się od wiru, góra idzie w stronę zaczesania. */
function planKrotki(F: FryzKrotka): Plan {
  const wir = norm([0.12 * F.wir, 0.80, -0.59]), ck = Math.cos(F.kat), sk = Math.sin(F.kat);
  return { gestosc: 15000, odstep: 0.0012,
    pasmo: (q, u, r) => { const dl = dlugoscWlosa(F, u) * (0.82 + 0.34 * r()); if (dl < 0.0028) return null; const g = goraFryzury(F, el(u), u[0]);
      return { dl, seg: dl < 0.0055 ? 2 : dl < 0.012 ? 3 : dl < 0.03 ? 5 : 7, szer: dl < 0.012 ? 0.0068 : 0.0088, kol: dl < 0.015 ? KOL.cienkie : F.loki ? KOL.loki : F.fala > 0.55 ? KOL.fale : KOL.pasma, lift: F.lift * (0.3 + 0.7 * g), skret: (0.0005 + 0.0032 * F.fala) * g, czest: 1.4 + F.fala, grawit: F.opad * g, odst: 0.0009 + F.masa * g * r() }; },
    pole: (q, u, i, s0) => { const s = norm(s0), kw = Math.acos(Math.max(-1, Math.min(1, dot(s, wir)))), wK = Math.exp(-((kw / 0.42) ** 2));
      let n = norm(add(stycz(sub(u, wir), u), cross(u, wir), 0.75 * F.wir * wK)); // od wiru na czubku na zewnątrz, przy nim skręt
      n = norm(add(n, stycz(F.bokiTyl > 0.5 ? [0, -0.45, -1] : [0, -1, -0.35], u), 1.6 * (1 - ss(0.15, 0.6, el(s))))); // boki i tył — w dół, zaczesane do tyłu tylko w długich
      const bok = F.xp == null ? sk : s0[0] - F.xp >= 0 ? Math.abs(sk) : -Math.abs(sk), t0 = norm(add(mul(stycz(PRZOD, u), F.xp == null ? ck : ck * 0.6), stycz([1, 0, 0], u), bok)),
        // czesane na bok i do tyłu: przy czole włos wyrasta w górę od linii włosów i dopiero dalej układa się na bok — od razu w bok pasma szły wzdłuż czoła i kończyły fryzurę prostą, niską linią jak czapka
        czolo = ss(0.3, 0.62, s[2]) * (1 - ss(0.5, 0.95, el(s))) * (1 - ss(0.15, 0.85, ck)) * (F.xp == null ? 0.85 : 0.5) * (1 - ss(0.12, 0.75, i)), t = czolo > 0.01 ? norm(add(mul(t0, 1 - czolo), stycz([0, 1, -0.5], u), czolo)) : t0,
        w = Math.max(F.styl * ss(0.22, 0.6, el(s)) * ss(-0.72, -0.2, s[2]), Math.min(1, F.styl * 1.6) * ss(0.3, 0.62, s[2]) * (1 - ss(0.15, 0.85, ck)) * ss(0.0, 0.2, el(s))); // cała linia czoła w jedną stronę: najniższy rząd opadał na czoło, a wyższy szedł w górę — nad czołem robił się jasny szew
      return norm(add(add(mul(n, 1 - w), t, w), [0, -1, 0], F.opad * i * (0.6 + 1.1 * przodG(s)))); } };
}
/** Odległość od małżowiny ucha w jej promieniach (1 — brzeg ucha). */
const odUcha = (p: V): number => Math.hypot((Math.abs(p[0]) - 0.077) / 0.021, (p[1] + 0.011) / 0.042, (p[2] + 0.08) / 0.031);
/** Środek kępki, do której należy korzeń: siatka 3D z rozrzutem (kępka ok. 7 mm). */
interface Kepka { c: V; kat: number; dl: number; lift: number; jas: number }
const obroc = (d: V, o: V, a: number): V => { const c = Math.cos(a), s = Math.sin(a), k = dot(o, d) * (1 - c); return add(add(mul(d, c), cross(o, d), s), o, k); };

/** Generuje karty fryzury (deterministycznie: styl + ziarno + maska). */
export function kartyWlosow(g: GlowaKart, styl: StylKart, o: OpcjeKart): KartyWlosow {
  const F = o.czaszka4k && jestKrotka(styl) ? fryzKrotka(styl, o.ziarno, o.dlugosc ?? 1) : null, krBok = !F || F.bok < 0.0095; /* krótkie boki; dłuższe omijają ucho po wierzchu */ const R = mapaPromieni(g, !!o.czaszka4k && !!g.ucho && ((!!F && krBok) || /^(kucyk|warkocz|kok|kokM)$/.test(styl))); /** punkt związania: u każdego na innej wysokości. WZÓR (16 zdjęć męskiego koka z boku): kok leży z tyłu, od środka potylicy po tył czubka (15–45° nad poziomem oczu; głowa stoi odchylona o ok. 12°), nie na szczycie głowy */ const zwEl = o.czaszka4k ? ({ kokM: [0.02, 0.5], kok: [-0.14, 0.55], kucyk: [-0.06, 0.5] } as Partial<Record<StylKart, [number, number]>>)[styl] : undefined, zwL = los(Math.floor(o.ziarno * 7919) ^ 0x51ab), zwE = zwEl ? zwEl[0] + zwEl[1] * zwL() : 0, zwD: V = [0, Math.sin(zwE), -Math.cos(zwE)];
  const P = F ? planKrotki(F) : plan(styl, o.dlugosc ?? 1, zwEl ? add(C, mul(zwD, promienBezUszu(R, zwD) + 0.007)) : undefined); const lod = Math.max(0.15, Math.min(1, o.lod ?? 1));
  gladkiPromien = !!(o.kosmyki || o.czaszka4k); bezMalzowin = !!P.wiaz && !!o.czaszka4k; if (bezMalzowin || o.opaska) przygotujMape(R);
  if (o.czaszka4k && P.wiaz) { // punkt związania na prawdziwej czaszce osoby (kok i kucyk nie stoją na „szypułce” za głową)
    const dT = norm(sub(P.wiaz, C)), T = add(C, mul(dT, promienBezUszu(R, dT) + 0.007)); if (P.kok) P.kok.srodek = add(T, dT, P.kok.r * 0.62); P.wiaz = T; }
  let los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl)); const r = (): number => los1();
  // upięte: wysokość linii włosów (rad) co stopień azymutu — z niej wiadomo, jak daleko od brzegu rośnie pasmo
  const kierU = (az: number, el: number): V => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], naGlowieU = (q: V): V => add(C, q, (P.wiaz && o.czaszka4k ? promienBezUszu(R, q) : promien(R, q)) + 0.0003), linieU: number[] = [];
  if (P.wiaz && o.czaszka4k) for (let i = 0; i <= 180; i++) { let a = i > 58 ? (i > 96 ? -0.98 : -0.35) : 0.1, b = i > 96 ? 0.2 : 1.25; for (let k = 0; k < 12; k++) { const s2 = (a + b) / 2, q = naGlowieU(kierU((i * Math.PI) / 180, s2)); if (o.maska(q[0], q[1], q[2]) > 0.5) b = s2; else a = s2; } linieU.push((a + b) / 2); }
  const pos: number[] = [], uv: number[] = [], dist: number[] = [], tan: number[] = [], sk: number[] = [], ind: number[] = [], tt: number[] = [], jj: number[] = [], dd: number[] = [], nn3: number[] = []; let jasK = 0.5, dlK = 0;
  const KB = F?.loki ? 0.0115 : 0.0075, kepki = new Map<number, Kepka>(), kepka = (p: V): Kepka => { const gx = Math.floor(p[0] / KB - 0.5), gy = Math.floor(p[1] / KB - 0.5), gz = Math.floor(p[2] / KB - 0.5); let naj: Kepka | null = null, bd = 9;
    for (let x = 0; x <= 1; x++) for (let y = 0; y <= 1; y++) for (let z = 0; z <= 1; z++) { const k = ((gx + x + 64) * 16384 + (gy + y + 64) * 128 + gz + z + 64) | 0; let e = kepki.get(k); if (!e) { const l = los(Math.imul(k, 2654435761) ^ Math.floor(o.ziarno * 1e6)); e = { c: [(gx + x + 0.1 + 0.8 * l()) * KB, (gy + y + 0.1 + 0.8 * l()) * KB, (gz + z + 0.1 + 0.8 * l()) * KB], kat: (l() - 0.5) * 2 * (F?.rozrzut ?? 0.16), dl: 0.8 + 0.4 * l(), lift: (l() - 0.5) * 0.3, jas: l() }; kepki.set(k, e); }
      const d = (e.c[0] - p[0]) ** 2 + (e.c[1] - p[1]) ** 2 + (e.c[2] - p[2]) ** 2; if (d < bd) { bd = d; naj = e; } } return naj!; };
  const B = g.base, N = g.nBaza;
  // włosy zaczesane do gumki: pasma zbiegają się promieniście, a grzebień zostawia rowki — każde pasmo ma swoją wysokość i jasność (stałą od czoła do gumki). Równa skorupa bez rowków wyglądała jak hełm
  const upD = P.wiaz && o.czaszka4k ? norm(sub(P.wiaz, C)) : null, up1 = upD ? norm(cross(upD, [1, 0, 0])) : null, up2 = upD && up1 ? cross(upD, up1) : null, szumR = (x: number, n: number, z: number) => { const i = Math.floor(x * n), t = x * n - i, h = (k: number) => { const v = Math.sin(((((k % n) + n) % n) + z * 57.31 + o.ziarno * 91.7) * 127.1) * 43758.5453; return v - Math.floor(v); }; return h(i) + (h(i + 1) - h(i)) * t * t * (3 - 2 * t); };
  /** pasmo przechodzi przez małżowinę (upięte włosy omijają ją górą i tyłem) */ const [ucY, ucZ, ucR, ucG] = g.obrysUcha ?? [-0.011, -0.08, 0.042, 0.031], przezUcho = (L: V[]) => L.some((q) => Math.abs(q[0]) > 0.05 && Math.hypot((q[1] - ucY) / ucR, (q[2] - ucZ) / ucG) < 1.04);
  const rowek = (q: V): { j: number; h: number } | null => { if (!upD || !up1 || !up2) return null; const a = Math.atan2(dot(q, up2), dot(q, up1)) / 6.28318 + 0.5, g1 = szumR(a, 34, 1), g2 = szumR(a, 88, 2), g3 = szumR(a, 210, 3); return { j: Math.min(1, Math.max(0, 0.5 + 0.55 * (g1 - 0.5) + 0.6 * (g2 - 0.5) + 0.45 * (g3 - 0.5))), h: Math.min(1, Math.max(0, 0.5 + 0.6 * (g1 - 0.5) + 0.75 * (g2 - 0.5))) }; };
  const szerL = (o.szerK ?? 1) / Math.sqrt(lod); // mniej kart w LOD — szersze; szerK — profil 4K (węższe)
  let waskie = !!o.kosmykiWaskie || !!o.waskieUV;
  // plan sceny (LOD 0,35): karty są prawie 2× szersze, więc skrajne rogi luźnych włosów wystawały nad uszami jak kolce — róg karty nie odchodzi od głowy dalej niż sama fryzura
  const zasieg = lod < 0.5 ? ({ dlugie: 0.064, fale: 0.064, krecone: 0.054 } as Partial<Record<StylKart, number>>)[styl] ?? 0 : 0;
  const wZasiegu = (q: V): V => { if (!zasieg || q[1] - C[1] < -0.035) return q; const e = sub(q, C), re = len(e), rm = promien(R, e) + zasieg; return re > rm ? add(C, mul(e, rm / re)) : q; };
  const dlugieK = !!o.czaszka4k && !F && !/^(afro|afroK|dredy|warkoczyki)$/.test(styl); // dłuższe włosy: pasmo zwęża się w cienki koniec — z tyłu i na barkach kończyły się prostokątnymi klockami
  const pasmoKarty = (pts: V[], szer: number, kol: number, skv: number, v0: number, ramie: V | null, krzyz = false, odlMin = 0, szpicK = 0) => {
    const n = pts.length; if (n < 2) return; const uc = !!(pts as V[] & { uciete?: boolean }).uciete;
    const du = waskie ? 0.42 * Math.min(1, Math.max(0.16, szer / 0.0088)) : 0.42, u0 = (kol + 0.08 + r() * (0.84 - du)) / KOLUMNY, u1 = u0 + du / KOLUMNY;
    // krótki włos bierze z atlasu tyle długości pasma, ile sam ma (dalej od nasady, bliżej końcówek): całe pasmo ściśnięte na 4 mm schodziło do najniższych mipmap i z kilku włosów robiła się pełna, prostokątna płytka
    let va = v0, vb = 1; if (F && !F.loki && o.czaszka4k) { let L = 0; for (let i = 1; i < n; i++) L += len(sub(pts[i], pts[i - 1])); const u = Math.min(1, Math.max(0.07, L / 0.055)); if (u < 1) { vb = 1 - 0.07 * (1 - u) * ((pos.length * 0.2060113) % 1); va = Math.max(v0 * (1 - u), vb - u); } }
    for (const obrot of krzyz ? [0, 1] : [0]) {
      const start = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const p = pts[i], d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
        const rad = norm(sub(p, C));
        let s = norm(cross(d, ramie ?? rad)); if (!Number.isFinite(s[0]) || len(cross(d, ramie ?? rad)) < 1e-6) s = norm(cross(d, GORA));
        if (obrot) s = norm(cross(d, s));
        const t = i / (n - 1), w = szer * (uc ? 1 - 0.9 * Math.pow(t, 1.25) : dlugieK ? 1 - 0.9 * Math.pow(t, 2.4) : 1 - 0.55 * Math.pow(t, 1.6)) * 0.5 * (1 - szpicK * 0.85 * (1 - Math.min(1, t / 0.3))); // szpicK: nasada w szpic (2.1.20, 4K: bez płaskich, ukośnych końców kart — „piła” nad czołem) // ucięte przed twarzą: końcówka w szpic (bez płaskiego, szerokiego końca karty)
        const odl = Math.max(odlMin, Math.min(0.04, len(sub(p, C)) - promien(R, sub(p, C)))); // odlMin: głębia (kolor nasady) jak warstwa wierzchnia
        for (const k of [-1, 1]) { const q = wZasiegu(add(p, s, k * w)); pos.push(q[0], q[1], q[2]); uv.push(k < 0 ? u0 : u1, 1 - (va + (vb - va) * t)); dist.push(odl); tan.push(d[0], d[1], d[2]); sk.push(skv); tt.push(t); jj.push(jasK); dd.push(dlK); }
      }
      for (let i = 0; i < n - 1; i++) { const a = start + i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  };
  /** Zwarta masa loków (postać 4K): rdzeń bez prześwitów (powłoka 0) i `n` powłok tej samej bryły coraz wyżej; które miejsca powłoki widać, rozstrzyga tekstura wysokości włosów
   *  (lokiMasa.ts, material4k). `wysokosc` — grubość masy [m] w kierunku u przy masce m; przy linii włosów schodzi do skóry, więc masa nie ma otwartego brzegu. */
  const masaLokow = (wysokosc: (u: V, m: number) => number, od: number, n: number, NK: number, NW: number, elMin: number) => {
    const W = NK + 1, U: V[] = [], r0: number[] = [], h0: number[] = [];
    for (let e = 0; e <= NW; e++) for (let a = 0; a <= NK; a++) { const ee = elMin + (e / NW) * (Math.PI / 2 - elMin), az = ((a % NK) / NK) * 6.283185, u: V = [Math.sin(az) * Math.cos(ee), Math.sin(ee), Math.cos(az) * Math.cos(ee)], rs = promienBezUszu(R, u), p = add(C, mul(u, rs)); U.push(u); r0.push(rs); h0.push(wysokosc(u, o.maska(p[0], p[1], p[2]))); }
    for (let s = 0; s <= n; s++) { const f = s / n, st = pos.length / 3;
      for (let i = 0; i < U.length; i++) { const u = U[i], h = h0[i], q = add(C, mul(u, r0[i] + (h > 0 ? h * (od + (1 - od) * f) : 0) - 0.0035 * (1 - ss(0.0005, 0.004, h)))); pos.push(q[0], q[1], q[2]); uv.push(0.5 / KOLUMNY, 0.5); dist.push(Math.max(0, h)); tan.push(u[2], 0, -u[0]); sk.push(0); tt.push(1); jj.push(0.5); dd.push(-2 - f); }
      for (let e = 0; e < NW; e++) for (let a = 0; a < NK; a++) { const w = e * W + a, i = st + w; if (Math.max(h0[w], h0[w + 1], h0[w + W], h0[w + W + 1]) < 0.0012) continue; ind.push(i, i + 1, i + W, i + 1, i + W + 1, i + W); } }
  };
  const sciezka = (start: V, u: V, ps: Pasmo, dlMn: number, cel?: V, kp?: { kat: number; v: V; sila: number }): V[] => {
    const pts: V[] = [start]; let p = start; const q0 = sub(start, C);
    const polK = (q: V, uu: V, t: number): V => (kp ? obroc(P.pole(q, uu, t, q0), uu, kp.kat) : P.pole(q, uu, t, q0));
    let d = norm(add(mul(u, ps.lift), polK(q0, u, 0), 1 - ps.lift));
    const krok = ps.dl * dlMn / ps.seg; const faza = r() * 6.283, os1 = norm(cross(d, u)), os2 = norm(cross(d, os1)), jitT = 0.92 + 0.16 * Math.abs(Math.sin(faza * 3.7));
    for (let i = 1; i <= ps.seg; i++) {
      const t = i / ps.seg, q = sub(p, C), uu = norm(q);
      const cel2 = norm(add(polK(q, uu, t), [0, -1, 0], ps.grawit * t));
      d = norm(add(mul(d, 0.55), cel2, 0.45));
      let np = add(p, d, krok);
      if (ps.skret > 0) { const a = faza + t * ps.czest * 6.283; np = add(add(np, os1, Math.cos(a) * ps.skret * (0.4 + t)), os2, Math.sin(a) * ps.skret * (0.4 + t)); }
      if (kp) np = add(np, kp.v, -kp.sila * (Math.pow(t, 1.4) - Math.pow(t - 1 / ps.seg, 1.4))); // włosy kępki zbiegają się ku końcom
      np = wypchnij(R, np, ps.odst != null ? 0.0009 + ps.odst * ss(0, 0.45, t) : (P.odstep ?? 0.002) * (0.6 + t * 1.6));
      if (F && !F.loki && o.czaszka4k) { const qs = sub(np, C), us = norm(qs), sb = ss(0.52, 0.72, Math.abs(us[0])) * (1 - ss(0.38, 0.72, el(us))); if (sb > 0) { const rn = len(qs), rm = promien(R, qs) + 0.0017 + 0.14 * ps.dl + 0.03 * (1 - sb); if (rn > rm) np = add(C, mul(qs, rm / rn)); } } // skronie i boki: krótki włos leży przy głowie (do ok. 3 mm) — sterczące w bok karty wyglądały z przodu jak grzebień
      if (bezMalzowin && P.wiaz && len(sub(np, P.wiaz)) > 0.04) { const qn = sub(np, C), rn = len(qn), rm = promienBezUszu(R, qn) + 0.0050 + 0.0035 * ss(0.3, 0.75, qn[1] / rn); if (rn > rm) np = add(C, mul(qn, rm / rn)); } // włosy spięte leżą na głowie
      // 2.1.11: związanie (kucyk, kok) — odległość celu od CAŁEGO odcinka p→np, nie tylko od końca: w planie sceny (LOD 0,35,
      // mniej segmentów, dłuższy krok) pasmo przeskakiwało punkt związania i leciało dalej w bok — „kolce” nad głową
      if (cel && odlOdOdcinka(cel, p, np) < 0.012) { pts.push(cel); if (o.czaszka4k) (pts as V[] & { uciete?: boolean }).uciete = true; /* przy gumce pasma zbiegają się w szpic, bez „pompona” */ break; }
      // strefa twarzy: kosmyk kończy się przed nią. 2.1.20: elipsa z rozrzutem na pasmo zamiast prostokąta — prostokąt ucinał karty
      // na jednej linii poziomej i dwóch pionowych (schodkowy, „kanciasty” brzeg grzywki nad czołem w zbliżeniu)
      if (o.kosmyki && np[2] > 0.02 && np[1] > -0.12 && (np[0] / (0.07 * jitT)) ** 2 + ((np[1] + 0.03) / (0.09 * jitT)) ** 2 < 1) { (pts as V[] & { uciete?: boolean }).uciete = true; break; }
      pts.push(np); p = np;
    }
    return pts;
  };
  // ——— korzenie na skórze głowy ———
  const bryly = styl === "dredy" || styl === "warkoczyki", afro4 = !!o.czaszka4k && (styl === "afro" || styl === "afroK"), gest = bryly || afro4 ? 0 : P.gestosc * lod * Math.max(0.35, o.gestosc ?? 1) * (F?.loki && lod > 0.5 && lod <= 0.9 ? 2.4 : 1) /* loki na planie średnim: więcej cieńszych sprężynek — szerokie karty wyglądały jak liście */;
  if (F?.loki && o.czaszka4k) { const f1 = r() * 6.28, bl = lod > 0.9; // kręcone: pod lokami zwarta masa na czubku (bez prześwitów skóry), ku bokom i linii włosów schodzi do skóry
    masaLokow((u, m) => { const e = el(u), az = Math.atan2(u[0], u[2]); return m < 0.12 ? 0 : goraFryzury(F, e, u[0]) * (F.masa * 0.95 + F.dl * 0.10) * Math.pow(ss(0.12, 0.95, m), 0.8) * (1 + 0.10 * Math.sin(az * 4 + e * 7 + f1) + 0.07 * Math.sin(az * 9 - e * 11)); }, 0.34, bl ? 7 : lod > 0.5 ? 4 : 2, bl ? 64 : lod > 0.5 ? 40 : 26, bl ? 24 : lod > 0.5 ? 14 : 9, 0.0); }
  for (let t = 0; t < g.nSk; t += 3) {
    const a = g.idx[t], b = g.idx[t + 1], c = g.idx[t + 2];
    const A: V = [B[a * 3], B[a * 3 + 1], B[a * 3 + 2]], Bv: V = [B[b * 3], B[b * 3 + 1], B[b * 3 + 2]], Cv: V = [B[c * 3], B[c * 3 + 1], B[c * 3 + 2]];
    const sr = mul(add(add(A, Bv), Cv), 1 / 3);
    if (sr[1] < -0.12) continue;
    // 2.1.20 (E2): postać 4K — bez odrzucania całych trójkątów czaszki po masce w ich środku (brzeg korzeni szedł po krawędziach
    // trójkątów: schodkowa linia włosów nad czołem); o korzeniu decyduje maska w jego punkcie (gładka). Trójkąty daleko poza włosami — pomijane
    const m0 = o.maska(sr[0], sr[1], sr[2]); if (m0 < (o.kosmyki || o.czaszka4k ? 0.001 : 0.12)) continue;
    const pole = len(cross(sub(Bv, A), sub(Cv, A))) / 2;
    let ile = pole * gest; const calk = Math.floor(ile); ile = calk + (r() < ile - calk ? 1 : 0);
    for (let k = 0; k < ile; k++) {
      let w1 = r(), w2 = r(); if (w1 + w2 > 1) { w1 = 1 - w1; w2 = 1 - w2; } const w0 = 1 - w1 - w2;
      const p = add(add(mul(A, w0), Bv, w1), Cv, w2);
      const m = o.maska(p[0], p[1], p[2]);
      // grafika 4K, zbliżenie: meszek na linii włosów — krótkie, cienkie, przylegające włoski przed właściwą fryzurą i między jej pierwszymi pasmami
      const uo = F ? odUcha(p) : 9; // odległość od małżowiny (1 — jej brzeg)
      if (o.kosmykiWaskie && o.czaszka4k && !o.opaska && m > 0.06 && m < 0.8 && uo > 1.75 && !(F && Math.abs(Math.atan2(p[0] - C[0], p[2] - C[2])) > 1.95) /* kark: brzeg z farby, nie pojedyncze włoski na szyi */) { const nm = norm([N[a * 3] * w0 + N[b * 3] * w1 + N[c * 3] * w2, N[a * 3 + 1] * w0 + N[b * 3 + 1] * w1 + N[c * 3 + 1] * w2, N[a * 3 + 2] * w0 + N[b * 3 + 2] * w1 + N[c * 3 + 2] * w2]), um = norm(add(norm(sub(p, C)), nm)), pm = P.pasmo(sub(p, C), um, r);
        dlK = 0; /* meszek i włoski linii czoła są krótkie — ruch głowy ich nie wygina (bez tego brały długość sąsiedniego pasma i w biegu chowały się w głowie) */
        if (pm && r() < (0.35 + 0.65 * m) * (F ? ss(0.007, 0.014, F.dl) : 1) /* maszynka: brzeg z farby */) pasmoKarty(sciezka(add(p, nm, 0.0003), um, { ...pm, dl: Math.min(pm.dl, 0.0045 + 0.0085 * r() * (0.4 + m)), szer: pm.szer, lift: 0.1 + 0.12 * r(), skret: 0, grawit: 0.05, seg: 2 }, 1), Math.min(0.0026, pm.szer * szerL * 0.42) * (F ? 0.4 + 0.6 * m : 1) /* przy samym brzegu pojedyncze włoski, nie grzebień z pięciu */, KOL.cienkie, w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c, 0.12, null, false, 0, 0);
        // włosy zaczesane do tyłu, w górę albo na bok: od linii czoła rosną od razu gęste, krótsze włosy uniesione u nasady — bez pasa gołej farby przed fryzurą (najlepiej widocznego w biegu, gdy długie pasma się cofają)
        // krótkie fryzury (do przodu, na jeża): ten sam pas dostaje gęste włoski 3–9 mm — bez bladego paska farby przed fryzurą
        // punktów nasady jest tu mało (losowane z całej głowy), więc z każdego wyrasta kilkanaście włosków rozsianych wokół, posadzonych na powierzchni głowy i rzedniejących z linią włosów
        if (pm && F && !F.loki) { const czolo = ss(0.25, 0.6, um[2]) * ss(0.05, 0.3, um[1]), dlugaG = F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))), krotkaG = pm.dl < 0.02 && dlugaG < 0.5, wst = (krotkaG ? (o.pasPrzod ? 0 : ss(0.007, 0.013, F.dl)) : dlugaG) * czolo, e1 = norm(cross(um, GORA)), e2 = cross(um, e1), skW = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c;
          for (let j = krotkaG ? 30 : 17; j > 0 && wst > 0.12; j--) { const fi = r() * 6.2832, ro = (krotkaG ? 0.0125 : 0.0122) * Math.sqrt(r()), p0 = add(add(p, e1, Math.cos(fi) * ro), e2, Math.sin(fi) * ro), kq = norm(sub(p0, C)), pj = add(C, kq, promien(R, sub(p0, C)) + 0.0003), mj = o.maska(pj[0], pj[1], pj[2]); if (r() > wst * ss(0.05, 0.95, mj)) continue; const kj = kepka(pj); jasK = 0.72 * kj.jas + 0.28 * r();
            pasmoKarty(sciezka(pj, kq, { ...pm, dl: krotkaG ? Math.max(0.0028, Math.min(pm.dl * 1.15, (0.0035 + 0.006 * r()) * (0.6 + 0.7 * mj))) : Math.min(pm.dl, (0.009 + 0.017 * r()) * (0.55 + 0.75 * mj) * kj.dl), lift: krotkaG ? 0.2 + 0.3 * r() : Math.min(0.85, 0.34 + 0.3 * r() + 0.3 * kj.lift), skret: 0, grawit: 0.04, seg: krotkaG ? 2 : 3, odst: 0.0006 }, 1, undefined, { kat: kj.kat, v: stycz(sub(pj, kj.c), kq), sila: 0.15 }), Math.min(0.0034, pm.szer * szerL * 0.5) * (0.35 + 0.65 * mj), KOL.cienkie, skW, 0.1, null, false, 0, 0.12); jasK = 0.5; } } }
      if (m < Math.max(0.12, o.czaszka4k ? (o.kosmyki || styl === "krotkie" ? Math.min(0.3, P.minMaska ?? 0) : 0.35) : P.minMaska ?? 0) || r() > 0.35 + m) continue; // 2.1.20: 4K — krótkie: przejrzyste karty też na brzegu; zaczes/boki/…: nasady za malowaną linią włosów (bez „zębów” nad czołem) // 2.1.20: 4K — krótkie, przejrzyste karty także na brzegu linii włosów
      const nn = norm([N[a * 3] * w0 + N[b * 3] * w1 + N[c * 3] * w2, N[a * 3 + 1] * w0 + N[b * 3 + 1] * w1 + N[c * 3 + 1] * w2, N[a * 3 + 2] * w0 + N[b * 3 + 2] * w1 + N[c * 3 + 2] * w2]);
      const u = norm(add(norm(sub(p, C)), nn)); const q = sub(p, C);
      const ps = P.pasmo(q, u, r); if (!ps || ps.dl < (F ? (lod < 0.6 ? 0.009 : 0.0028) : 0.003)) continue;
      if (F) { // krótkie i średnie fryzury 4K: kępki, warstwy masy włosów, rzednący brzeg, pojedyncze odstające włoski
        const kk = kepka(p), azK = Math.atan2(q[0], q[2]), kark = ss(1.95, 2.2, Math.abs(azK)), nadK = kark > 0 ? Math.asin(Math.max(-1, Math.min(1, q[1] / len(q)))) - liniaKarku(azK) + (kk.jas - 0.5) * 0.05 : 1; if (kark > 0.5 && nadK < -0.005) continue; // kark: nasady tam, gdzie kończy się farba, a włos wydłuża się w górę na ok. 3 cm (cieniowany kark, bez pojedynczych strąków na szyi)
        const brz = Math.min(ss(0.12, 0.8, m + (kk.jas - 0.5) * 0.22), 1 - kark * (1 - ss(-0.03, 0.27, nadK))), wskv = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c; if (brz < 0.04 || uo < (krBok ? 1.7 : 1.28 + 0.62 * r() * r()) /* dłuższe boki: pasma zaczynają się za uchem stopniowo, nie równym rzędem */ || r() < (1 - ss(0.007, 0.013, F.dl)) * (1 - ss(0.9, 1.02, F.dl < 0.013 ? Math.min(brz, ss(0.2, 0.95, o.maska(p[0], p[1] - 0.006, p[2]))) : brz)) /* maszynka: brzeg z farby, pierwsze karty 6 mm głębiej — na jasnym brzegu wyglądały jak rząd ptaszków */) continue; /* tuż nad uchem i za nim: krótkie włosy z farby — pojedyncze karty wyglądały tam jak czarne kreski na skórze */
        ps.dl *= kk.dl * (0.4 + 0.6 * brz); if (Math.cos(F.kat) < 0.3) ps.lift *= 1 - 0.38 * ss(0.35, 0.7, u[2]) * (1 - ss(0.45, 0.8, el(u))); /* pierwszy rząd za linią czoła leży niżej — bez jasnej szpary skóry za krótkimi włosami */ ps.lift = Math.max(0.06, Math.min(0.9, (ps.lift + kk.lift * goraFryzury(F, el(u), u[0])) * (0.35 + 0.65 * brz))); const skr = ss(0.5, 0.78, Math.abs(u[0])) * (1 - ss(0.0, 0.42, el(u))); if (skr > 0) { ps.lift *= 1 - 0.68 * skr; ps.grawit = Math.min(0.9, ps.grawit + 0.3 * skr); if (ps.odst != null) ps.odst *= 1 - 0.7 * skr; } /* skroń i bokobrody: włosy leżą na skórze — sterczące w bok wyglądały z przodu jak zęby grzebienia */ if (Math.abs(p[0]) > 0.054 && p[2] > -0.09) { const bb = (1 - ss(0.004, 0.034, p[1])) * (krBok ? 1 : 0.8); if (bb > 0) { if (r() < bb * 1.6) continue; ps.dl = Math.min(ps.dl, 0.0075 - 0.0035 * bb); ps.lift *= 1 - 0.75 * bb; if (ps.odst != null) ps.odst *= 1 - 0.8 * bb; if (ps.dl < 0.0028) continue; } } /* bokobrody przed uchem: tylko farba z włosków, wyżej coraz więcej krótkich, płaskich kart (z przodu widać je od krawędzi — wyglądały jak zęby grzebienia) */ if (lod < 0.6) ps.seg = Math.max(2, Math.round(ps.seg * 0.7)); jasK = 0.72 * kk.jas + 0.28 * r(); dlK = ps.dl;
        const luz = lod > 0.9 && ps.dl > 0.014 && r() < 0.07, v = stycz(sub(p, kk.c), u); if (luz) { ps.lift = Math.min(0.92, ps.lift + 0.28); ps.dl *= 1.2; if (ps.odst != null) ps.odst += 0.004; jasK = Math.min(1, jasK + 0.25); }
        if (F.loki && ps.kol === KOL.loki) { // loki: włosy jednej kępki idą razem i skręcają się w jednej fazie (pierścionek), z bliska prawdziwe zwoje, dalej karty z lokami
          { const bl = lod > 0.9, sr2 = lod > 0.5; if (r() > (bl ? 0.5 : sr2 ? 0.36 : 0.55)) continue; ps.seg = bl ? 6 : 4; const luzny = r() < 0.12, os = sciezka(add(p, nn, 0.0005), u, ps, 1.25, undefined, { kat: kk.kat, v, sila: luzny ? 0.4 : 0.9 }); dlK = 0.03;
            pasmoKarty(skrecPasmo(os, F.loki.r * (1.85 + 1.2 * kk.lift + (luzny ? 0.8 : 0.2) * (r() - 0.5)), F.loki.skok * (1.75 + 0.6 * kk.jas), kk.jas * 40 + r() * (luzny ? 2.5 : 0.5), bl ? 12 : sr2 ? 7 : 5, bl ? 6 : 4), bl ? ps.szer * szerL * 1.2 : sr2 ? 0.0036 : 0.0050, KOL.cienkie, wskv, 0.05, null, false, 0, 0.4); jasK = 0.5; continue; } }
        pasmoKarty(sciezka(add(p, nn, 0.0005), u, ps, 1, undefined, { kat: luz ? kk.kat * 2.2 : kk.kat, v, sila: luz ? 0 : F.kepki * 0.8 }), Math.min(lod > 0.9 ? Math.max(0.0007, ps.dl * 0.2 * (1 - 0.4 * (1 - ss(0.007, 0.013, F.dl)))) : 1 /* krótki włos to cienka kreska — szerokie i krótkie karty na linii włosów wyglądały jak klocki */, (luz ? 0.0024 : ps.szer) * szerL * (0.6 + 0.4 * brz) * (1 + 0.8 * ss(0.009, 0.013, F.bok) * brz * brz * (1 - goraFryzury(F, el(u), u[0]))) /* dłuższe boki: pasma szersze (więcej włosów w paśmie), bez prześwitów skóry nad uchem */), ps.kol, wskv, (1 - brz) * 0.35, null, false, 0, (F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))) > 0.5 ? 1.05 : 0.55) /* zaczesane do tyłu: nasady przy czole w szpic, nie w klocek */ * (1 - ss(0.4, 0.9, brz))); jasK = 0.5; continue; }
      // grafika 4K, zbliżenie: loki to sprężynki 3D (skrecPasmo niżej) — droga bez własnego skrętu; przy 7 odcinkach 9 skrętów dawało zygzak („makaron”)
      const sprez = !!o.kosmykiWaskie && ps.kol === KOL.loki; if (sprez) { if (r() > 0.55) continue; ps.skret = 0; ps.szer *= 0.85; ps.lift = Math.min(0.9, ps.lift * (0.7 + r() * 0.6)); }
      else if (o.czaszka4k && ps.kol === KOL.loki) { const dlg = styl === "krecone"; ps.dl *= dlg ? 0.94 : 0.6; ps.skret = dlg ? 0.006 : 0.003; ps.czest = dlg ? 4 : 2.5; ps.szer *= 1.35; ps.lift *= 0.78; } // plan średni: skręcone pasmo jest krótsze niż włos — bez tego loki sterczały jak kolce
      // głowa 4K (zgłoszenie: Kobayashi, widok z boku): krótkie końcówki na brzegu dłuższej góry (undercut, boki) — z bliska
      // pojedyncze, postrzępione ciemne „kropki” na malowanej skroni; pod opaską dociśnięte płasko do skóry. Tam wystarczą włosy
      // malowane; pod opaską zostają tylko pasma dość długie, by wyjść spod materiału
      // sesja 5 (24.12, zgłoszenie koordynatora: resztki kropek przy brzegu masy): próg na długości RZECZYWISTEJ karty — na brzegu maski
      // ścieżka jest skracana (×0,45…1 z `brzeg`), więc pasmo 3 cm na granicy undercutu dawało 1,4 cm wąski strzępek za uchem i na potylicy
      const kd = o.kosmyki ? kepka(p) : null; if (kd) { ps.dl *= 0.80 + 0.5 * (kd.dl - 0.8) + 0.06 * r(); jasK = 0.7 * kd.jas + 0.3 * r(); } // długie włosy: pasma różnej długości i jasności, zbiegające się ku końcom — nie gładka skorupa
      const kpD = kd ? { kat: kd.kat, v: stycz(sub(p, kd.c), u), sila: 0.5 } : undefined;
      if (P.wiaz && o.linia4k && !o.opaska) { const iaU = Math.abs(Math.atan2(q[0], q[2])) * 57.29578, dE = Math.asin(Math.max(-1, Math.min(1, q[1] / len(q)))) - linieU[Math.min(180, Math.round(iaU))], uch = ss(64, 74, iaU) * (1 - ss(112, 124, iaU)); if (r() > Math.max(uch * ss(0.3, 0.8, m), iaU > 110 ? ss(0.04, 0.26, dE) : ss(0.02, 0.15, dE)) || r() > ss(0.4, 0.9, m)) continue; } // upięte: przy linii włosów (czoło, skronie, kark) tylko cienkie włoski (pas niżej) — szerokie pasma kończyły się na karku ostrym daszkiem
      const rw = rowek(q); if (rw) { jasK = 0.8 * rw.j + 0.2 * r(); ps.odst = 0.0002 + (0.0026 + 0.0032 * ss(0.25, 0.7, q[1] / len(q))) * rw.h + 0.0006 * r(); ps.szer *= 0.82; }
      const brzeg = ss(0.12, 0.75, m); // linia włosów: krótsze, cieńsze, przejrzyste karty
      if (o.czaszka4k) ps.lift *= 0.32 + 0.68 * ss(0.3, 1, m); // przy krawędzi włosy leżą przy skórze — fryzura nie odstaje jak czapka
      const dlEf = ps.dl * (0.45 + 0.55 * brzeg);
      if (o.czaszka4k && !o.kosmyki && styl !== "krotkie" && (dlEf < (styl === "undercut" ? 0.03 : styl === "boki" ? 0.014 : 0.012) || (o.opaska && ps.dl < 0.04 && Number.isFinite(limitPodOpaska(R, q))))) continue;
      let skv = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c; if (g.ucho?.[skv]) skv = najblizszy(g, p);
      const pts = sciezka(add(p, nn, 0.0006), u, { ...ps, seg: Math.max(2, Math.round(ps.seg * (lod < 0.6 ? 0.7 : 1))) }, 0.45 + 0.55 * brzeg, P.wiaz, kpD); if (upD && przezUcho(pts)) continue;
      pasmoKarty(sprez ? (styl === "krecone" ? skrecPasmo(pts, 0.0052 + r() * 0.0036, 0.036 + r() * 0.016, (Math.floor(q[0] * 70) * 1.7 + Math.floor(q[1] * 70) * 2.9 + Math.floor(q[2] * 70) * 4.1) + r() * 1.1) /* długie loki: duży skręt, sąsiednie pasma razem — widać loki, nie sznurki */ : skrecPasmo(pts, styl.startsWith("afro") ? 0.0016 : 0.0028 + r() * 0.0014, styl.startsWith("afro") ? 0.0062 : 0.0105 + r() * 0.005, r() * 6.283)) : pts, ps.szer * szerL * (0.55 + 0.45 * brzeg), sprez ? KOL.cienkie : ps.kol, skv, (1 - brzeg) * 0.45, null, ps.krzyz, 0, o.czaszka4k && !o.kosmyki && styl !== "krotkie" ? (P.wiaz ? 0.85 : 0.4) + (P.wiaz ? 0.15 : 0.6) * (1 - ss(0.35, 0.8, m)) : 0);
      // przedziałek: włosy odchodzą od cienkiej linii na obie strony, płasko po czaszce (wcześniej jedno szerokie pasmo biegło wzdłuż przedziałka do tyłu i wyglądało jak naklejona wstążka)
      if (o.kosmyki && Math.abs(q[0]) < 0.0085 && q[1] > 0.0 && q[2] > -0.045) {
        const bok = q[0] >= 0 ? 1 : -1, q0: V = [bok * (0.0007 + 0.0016 * r()), q[1], q[2]], r0 = norm(q0); let pk = add(C, mul(r0, promienOpaski(R, q0) + 0.0008)), kier = norm(stycz([bok, 0, -0.45 - 0.3 * r()], r0)); const pp: V[] = [pk];
        for (let i = 1; i <= 5; i++) { const q2 = sub(add(pk, kier, 0.0095), C), rq = norm(q2); pk = add(C, mul(rq, promienOpaski(R, q2) + 0.0016 + 0.0005 * i)); kier = norm(stycz(add(kier, [0, -0.05 * i, 0]), rq)); pp.push(pk); }
        pasmoKarty(pp, ps.szer * szerL * 0.75, ps.kol, skv, 0.05, null, false, 0.014); // jasność jak pasma wierzchnie (przy skórze — ciemna łata na czubku)
      }
      // POWRÓT 1: obrys fryzury (boki i tył) gęściej kosmykami — mniej przerw między kartami na sylwetce (Gra B N10)
      if (o.kosmyki && brzeg > 0.6 && r() < (0.35 + 0.4 * ss(0.3, 0.8, Math.abs(u[0]) + Math.max(0, -u[2]) * 0.6)) * (1 - ss(0.2, 0.55, u[2]))) { // 2.1.20: bez szerokich, płaskich kosmyków nad czołem — ich boki wchodziły w zakrzywione czoło (prostokątne schodki brzegu grzywki) // kosmyk: ta sama droga na większym odstępie, 2,4× szerszy — miękka masa nad nitkami
        const P0 = P.odstep; P.odstep = (P0 ?? 0.002) * 2.2;
        const pk = sciezka(add(p, nn, 0.0012), u, { ...ps, seg: Math.max(2, Math.round(ps.seg * 0.8)) }, (0.45 + 0.55 * brzeg) * (0.9 + r() * 0.12), P.wiaz, kpD);
        P.odstep = P0; pasmoKarty(pk, ps.szer * szerL * 2.4, ps.kol, skv, 0.2, null);
      }
    }
  }
  // grafika 4K, zbliżenie: pas czoła krótkich fryzur. Farba linii włosów zaczyna się niżej niż karty (przy maszynce o ok. 2 cm), więc między nimi zostawał blady,
  // gładki pasek — tu rosną krótkie włoski sadzone wprost na głowie, rzadsze i krótsze ku linii włosów, z tym samym układem kępek co reszta
  // upięte (kok, kucyk, warkocz): linia włosów z cienkich, coraz dłuższych włosków zaczesanych do tyłu — same szerokie pasma dawały równą „grzywkę” z zębów
  const upiete = !!P.wiaz, pasC = upiete ? 0.085 : o.pasPrzod ?? 0;
  if ((upiete ? o.linia4k : F && !F.loki && o.kosmykiWaskie) && pasC && o.czaszka4k && !o.opaska) { waskie = true; const AZ = upiete ? 180 : 58, A0 = upiete ? 66 : 34, A1 = upiete ? 80 : 56; // upięte: także kark — zaczesany w górę od linii włosów, bez podgolonego pasa
    const kand: number[] = [], byl = new Set<number>(); for (let t = 0; t < g.nSk; t++) { const v = g.idx[t]; if (byl.has(v)) continue; byl.add(v); if (upiete ? B[v * 3 + 1] > -0.1 : B[v * 3 + 2] > -0.03 && B[v * 3 + 1] > 0.015) kand.push(v); }
    const kier = (az: number, el: number): V => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], naGlowie = (q: V): V => add(C, q, (upiete ? promienBezUszu(R, q) : promien(R, q)) + 0.0003), linie: number[] = upiete ? linieU : [];
    if (!upiete) for (let i = 0; i <= AZ; i++) { let a = upiete && i > 58 ? (i > 96 ? -0.98 : -0.35) : 0.1, b = i > 96 ? 0.2 : 1.25; for (let k = 0; k < 12; k++) { const s2 = (a + b) / 2, q = naGlowie(kier((i * Math.PI) / 180, s2)); if (o.maska(q[0], q[1], q[2]) > 0.5) b = s2; else a = s2; } linie.push((a + b) / 2); }
    for (let n = Math.round((upiete ? 84000 : 6800) * (pasC + 0.05)); n > 0 && kand.length; n--) { const az = (r() - 0.5) * 2 * AZ * (Math.PI / 180), ia = Math.abs(az) * (180 / Math.PI), lin = linie[Math.min(AZ, Math.round(ia))], tyl = ia > 90, d = tyl ? pasC * ss(100, 112, ia) : pasC * (1 - (upiete ? 0.55 : 1) * ss(A0, A1, ia)) * (upiete ? 1 - ss(80, 88, ia) : 1); if (d < 0.02) continue;
      const el = lin - d + r() * (d + (tyl ? 0.40 : upiete ? 0.22 : 0.05)), kq = kier(az, el), pj = naGlowie(kq), t2 = (el - (lin - d)) / Math.max(0.03, d), kj = kepka(pj); if (r() > (upiete ? (tyl ? Math.pow(ss(-0.1, 1.45, t2 + (kj.jas - 0.5) * 0.7), 1.35) : Math.pow(ss(-0.2, 1.05, t2 + (kj.jas - 0.5) * 0.6), 1.15)) * (1 - 0.6 * (tyl ? ss(4.4, 5.6, t2) : ss(2.4, 3.6, t2))) : Math.pow(ss(0.02, 1.3, t2 + (kj.jas - 0.5) * 0.55), 1.7) /* włosy gęstnieją na ok. 14 mm, razem z farbą pod nimi: pełna gęstość już po 3 mm robiła na czole równą linię w ząbki */)) continue; const pm = P.pasmo(sub(pj, C), kq, r); if (!pm) continue;
      const nv = najblizszyZListy(kand, B, pj);
      dlK = 0; jasK = 0.72 * kj.jas + 0.28 * r(); { const rw = rowek(sub(pj, C)); if (rw) jasK = 0.75 * rw.j + 0.25 * r(); } if (upiete || !F) { const drP = sciezka(pj, kq, { ...pm, dl: (0.010 + 0.030 * Math.min(1.4, t2)) * (0.6 + 0.8 * r()), lift: 0.03 + 0.09 * r(), skret: 0, grawit: 0, seg: tyl ? 3 : 4, odst: 0.0004 + 0.0012 * Math.min(1, t2) }, 1, undefined, { kat: kj.kat * (1.5 + 1.6 * (1 - Math.min(1, t2 * 1.2))) + (r() - 0.5) * 0.3 * (1 - Math.min(1, t2)), v: stycz(sub(pj, kj.c), kq), sila: 0.1 }); if (upD && przezUcho(drP)) { jasK = 0.5; continue; } pasmoKarty(drP, (0.0007 + 0.0012 * Math.min(1, t2)) * (tyl ? 1.45 : 1), KOL.cienkie, nv, 0.02, null, false, 0, 1.16 /* nasada w szpic: tępe końce kart robiły na czole równe ząbki */); jasK = 0.5; continue; }
      const maszynka = 1 - ss(0.007, 0.013, F.dl); if (r() < maszynka * 1.15) { jasK = 0.5; continue; } /* maszynka: cały pas przy czole to włoski z farby (gęste, miękkie) — osobne karty wyglądały tam jak czarne kreski */
      const doTylu = F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))), dl = Math.max(0.0028, Math.min(0.0095 + 0.016 * doTylu * Math.min(1, t2), F.dl * (0.4 + 0.45 * Math.min(1, t2)) * (0.75 + 0.5 * r())));
      pasmoKarty(sciezka(pj, kq, { ...pm, dl, lift: 0.2 + 0.32 * r(), skret: 0, grawit: 0.04, seg: 2, odst: 0.0006 }, 1, undefined, { kat: kj.kat, v: stycz(sub(pj, kj.c), kq), sila: 0.15 }), Math.min(0.0032 - 0.0017 * maszynka, pm.szer * szerL * 0.55) * (0.26 + 0.74 * ss(0.35, 1.25, t2)) /* na brzegu jeden–dwa włosy */, KOL.cienkie, nv, 0.1, null, false, 0, 0.12); jasK = 0.5; }
  }
  // ——— afro: chmura drobnych sprężynek na kilku głębokościach i pod różnymi kątami (dawniej długie karty promieniami — „szczotka”) ———
  if (afro4) { los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl) ^ 0x2f6e2b1); const L0 = (0.026 + 0.034 * r()) * (styl === "afroK" ? 1.4 : 1) * Math.min(1.4, o.dlugosc ?? 1), stoz = 0.25 + 0.55 * r(), blisko = lod > 0.9, ile = Math.round((blisko ? 1700 : lod > 0.5 ? 700 : 190) * Math.min(1, (o.gestosc ?? 1) > 1 ? 1 : 0.75 + 0.25 * (o.gestosc ?? 1)));
    const przyUchu = (u: V): number => { const q = add(C, mul(u, 0.085)); return Math.hypot((Math.abs(q[0]) - 0.077) / 0.021, (q[1] + 0.011) / 0.042, (q[2] + 0.08) / 0.031); }; // przy uchu i na karku włosy krótsze
    const dlA = (u: V, m: number) => L0 * (0.3 + 0.7 * ss(0.25, 0.95, m)) * (1 - stoz * ss(0.35, 0.85, Math.abs(u[0])) * (1 - ss(0.35, 0.8, u[1]))) * (1 - 0.8 * ss(-0.05, 0.5, -u[1])) * (0.25 + 0.75 * ss(1.0, 2.1, przyUchu(u)));
    { const f1 = r() * 6.28, f2 = r() * 6.28; // zwarta masa drobnych loków; sprężynki niżej tylko na jej brzegu
      masaLokow((u, m) => { const az = Math.atan2(u[0], u[2]), e = Math.asin(u[1]); return m < 0.1 ? 0 : dlA(u, 1) * Math.pow(ss(0.1, 0.95, m), 0.8) * 0.94 * (1 - 0.38 * ss(0.3, 0.9, u[2]) * (1 - ss(0.45, 0.95, u[1]))) * (1 + 0.05 * Math.sin(az * 3 + e * 4 + f1) + 0.035 * Math.sin(az * 7 - e * 6 + f2)); }, 0.52, blisko ? 9 : lod > 0.5 ? 5 : 3, blisko ? 64 : lod > 0.5 ? 40 : 26, blisko ? 30 : lod > 0.5 ? 18 : 12, -0.72); }
    for (let k = 0, prob = 0; k < ile && prob < ile * 5; prob++) { const y = -0.42 + 1.42 * r(), a = r() * 6.283, qq = Math.sqrt(Math.max(0, 1 - y * y)), u = norm([Math.cos(a) * qq, y, Math.sin(a) * qq]), p = add(C, mul(u, promienOpaski(R, u) + 0.0006)), m = o.maska(p[0], p[1], p[2]); if (m < 0.25 || r() > 0.3 + m) continue; k++;
      const L = dlA(u, m) * (1 - 0.38 * ss(0.3, 0.9, u[2]) * (1 - ss(0.45, 0.95, u[1]))), h = (blisko ? 0.62 : 0.72) + (blisko ? 0.42 : 0.30) * Math.pow(r(), 0.7), s0 = add(p, u, L * h * 0.82), bok = norm(stycz([r() - 0.5, r() - 0.5, r() - 0.5], u)), dl = (blisko ? 0.013 : 0.017) * (0.8 + 0.5 * r()), kier = norm(add(mul(u, 0.35 + 0.65 * r()), bok, 0.9)), os: V[] = [0, 0.34, 0.67, 1].map((t) => add(add(s0, kier, dl * t), u, -0.0025 * t * t)), sv = 0 /* karty modelu jadą z kością głowy, nie z wierzchołkiem skóry */;
      jasK = 0.25 + 0.6 * r(); dlK = 0.0075 + 0.016 * (1 - h); waskie = true; pasmoKarty(skrecPasmo(os, (blisko ? 0.0015 : 0.0022) + 0.0008 * r(), (blisko ? 0.0050 : 0.0082) + 0.0018 * r(), r() * 6.283, blisko ? 7 : 4, blisko ? 6 : 5), blisko ? 0.0021 : lod > 0.5 ? 0.0026 : 0.0036, KOL.cienkie, sv, 0, null, false, 0.022 * h); }
    jasK = 0.5; }
  // ——— dredy i warkoczyki: bryły 3D (rurki z fakturą splotu), nie płaskie karty ———
  if (styl === "dredy" || styl === "warkoczyki") { los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl) ^ 0x2f6e2b1); // ten sam ciąg losowy na każdym planie: długość i układ dredów nie zależą od liczby trójkątów głowy
    const nB = lod > 0.6 ? 7 : 5, rurka = (pts: V[], pr: (t: number) => number, kol: number, uS: number, uR: number, vS: number, skv: number, jas: number, splaszcz = 1, splot = 0) => { // przekrój okrągły (splaszcz < 1 — przytulony do skóry), faktura odbita na pół obwodu
      const n = pts.length, st = pos.length / 3; if (n < 2) return; let bok: V | null = null; const dlO = len(sub(pts[1], pts[0]));
      for (let i = 0; i < n; i++) { const p = pts[i], d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), rad = norm(sub(p, C)); let e = sub(rad, mul(d, dot(rad, d))); if (len(e) < 0.05) e = bok ? sub(bok, mul(d, dot(bok, d))) : cross(d, [1, 0, 0]); e = norm(e); bok = e; const f = cross(d, e), t = i / (n - 1), R0 = pr(t) * (i === n - 1 ? 0.35 : 1), faza = splot ? (i * dlO) / splot : 0;
        for (let k = 0; k <= nB; k++) { const a = (k / nB) * 6.283, ca = Math.cos(a), sa = Math.sin(a), w = splot ? 1 + 0.17 * Math.sin(faza * 6.283 + (sa > 0 ? 0 : 3.1416)) * Math.min(1, Math.abs(sa) * 1.6) + 0.10 * Math.cos(faza * 12.566) * Math.max(0, ca) : 1, q = add(add(p, e, ca * R0 * splaszcz * w), f, sa * R0 * w), nq = norm(add(add(mul(e, ca / splaszcz), f, sa), rad, 0.25)), tr = Math.abs(((k / nB) * 2) % 2 - 1);
          pos.push(q[0], q[1], q[2]); nn3.push(nq[0], nq[1], nq[2]); uv.push((kol + uS + (tr - 0.5) * uR) / KOLUMNY, 1 - ((t * vS) % 1)); dist.push(0.004 + 0.018 * Math.min(1, t * 2)); tan.push(d[0], d[1], d[2]); sk.push(skv); tt.push(t); jj.push(jas); dd.push(0.03); } }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < nB; k++) { const a = st + i * (nB + 1) + k, b = a + 1, c = a + nB + 1, e = c + 1; ind.push(a, c, b, b, c, e); } };
    const skora = (u: V, h: number): V => add(C, mul(u, (o.czaszka4k ? promienOpaski(R, u) : promien(R, u)) + h)), l0 = r();
    if (styl === "warkoczyki") { // rzędy od linii włosów po kark, dalej krótkie albo dłuższe końce
      const n = 10 + Math.floor(l0 * 6), A = norm([0, 0.10, 1]), G = norm(sub([0, 1, 0], mul(A, A[1]))), grub = 0.0054 - 0.00008 * n + 0.0004 * r(), ogon = r() < 0.3 ? 0 : 0.03 + 0.11 * r(), kosy = (r() - 0.5) * 0.5, IL = lod > 0.6 ? 104 : 26, PS = 0.0088;
      for (let i = 0; i < n; i++) { const fi = ((i / (n - 1)) * 2 - 1) * 1.30, os = norm(add(mul(G, Math.cos(fi)), [1, 0, 0], Math.sin(fi))), pts: V[] = []; let puste = 0; // południk od czoła po potylicę, z tyłu opada na kark
        for (let k = 0; k <= IL; k++) { const t = 0.05 + (k / IL) * 0.90, a = t * Math.PI, kr = 0.62 * ss(0.42, 1, t), u0 = norm(add(add(mul(A, Math.cos(a)), os, Math.sin(a)), [1, 0, 0], kosy * Math.sin(a) * ss(0.2, 0.8, t))), u: V = [u0[0], u0[1] * Math.cos(kr) + u0[2] * Math.sin(kr), u0[2] * Math.cos(kr) - u0[1] * Math.sin(kr)], p = skora(u, grub * 0.38), m = o.maska(p[0], p[1], p[2]);
          if (m < 0.45) { if (pts.length) puste++; if (puste * (90 / IL) > 6) break; continue; } puste = 0; pts.push(p); }
        if (pts.length < IL * 0.4) continue; const sv = najblizszy(g, pts[2]), jas = 0.35 + 0.3 * r(), dlR = pts.length * len(sub(pts[1], pts[0]));
        rurka(pts, (t) => grub * (0.5 + 0.5 * ss(0, 0.10, t)), KOL.warkocz, 0.5, 0.4, dlR / 0.11, sv, jas, 0.74, lod > 0.6 ? PS : 0);
        if (ogon && pts[pts.length - 1][2] < -0.13) { const k0 = pts[pts.length - 1], D = ogon * (0.8 + 0.4 * r()), tl = sciezka(k0, norm(sub(k0, C)), { dl: D, seg: lod > 0.6 ? Math.round(D / 0.0026) : 5, szer: 0, kol: 0, lift: 0.1, skret: 0, czest: 1, grawit: 1.6 }, 1); rurka(tl, (t) => grub * 0.84 * (1 - 0.3 * t), KOL.warkocz, 0.5, 0.4, D / 0.11, sv, jas, 1, lod > 0.6 ? PS : 0); } }
    } else { // dredy: korzenie co ok. 15 mm, każdy inny; krótsze odstają, dłuższe opadają na boki i kark
      const dlD = 0.055 + 0.17 * l0 * l0, prD = 0.0034 + 0.0014 * r(), K: V[] = [], odl = 0.0125 + prD, kier = (r() - 0.5) * 0.7;
      for (let k = 0; k < 1400 && K.length < 110; k++) { const y = -0.35 + 1.35 * r(), a = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - y * y)), u = norm([Math.cos(a) * q, y, Math.sin(a) * q]), p = skora(u, 0.0008); if (o.maska(p[0], p[1], p[2]) < 0.62 || K.some((e) => len(sub(e, p)) < odl)) continue; K.push(p); }
      for (const p of K) { const u = norm(sub(p, C)), dl = dlD * (0.72 + 0.5 * r()) * (1 - 0.25 * ss(0.3, 0.9, u[2])), sv = najblizszy(g, p), krot = 1 - ss(0.06, 0.12, dl), P0 = P.odstep; P.odstep = prD * 1.05 + 0.003 * r();
        const drS = sciezka(p, norm(add(u, [kier, 0, 0], 0.4)), { dl, seg: Math.max(4, Math.round(20 * Math.min(1, 0.4 + dl / 0.15))), szer: 0, kol: 0, lift: 0.55 + 0.25 * krot, skret: 0.0016 + 0.0018 * r(), czest: 1.5 + r(), grawit: 0.9 - 0.65 * krot }, 1), coK = lod > 0.9 ? 1 : lod > 0.5 ? 2 : 3, pts = drS.filter((_, i) => i % coK === 0 || i === drS.length - 1); P.odstep = P0; // ten sam kształt dreda na każdym planie — dalej tylko mniej odcinków
        const f1 = r() * 6.28, f2 = r() * 6.28; rurka(pts, (t) => prD * (0.86 + 0.12 * Math.sin(t * dl * 420 + f1) + 0.10 * Math.sin(t * dl * 730 + f2)) * (1 - 0.30 * t), KOL.dred, 0.5, 0.44 /* pół kolumny atlasu na pół obwodu: widać włókna, nie gładką rurkę */, dl / 0.16, sv, 0.25 + 0.5 * r()); }
    }
  }
  if (upD && o.linia4k && !o.opaska) { // upięte: pasma tuż nad małżowiną i za nią — bez nich nad uchem zostawał trójkąt gołej skóry między włosami idącymi od skroni i od karku
    const [uy, uz, ur, ug] = g.obrysUcha ?? [-0.011, -0.08, 0.042, 0.031]; for (const s of [-1, 1]) for (let k = 0; k < 150; k++) { const fi = zwE > 0.1 ? 0.1 + 2.9 * r() : 1.25 + 1.75 * r() /* gumka nisko: tylko za uchem */, ro = 1.08 + 0.55 * r(), kq = norm(sub([s * 0.076, uy + ur * ro * Math.sin(fi), uz + ug * ro * Math.cos(fi)], C)), p = add(C, mul(kq, promienBezUszu(R, kq) + 0.0003)); const rw = rowek(kq); jasK = rw ? 0.75 * rw.j + 0.25 * r() : 0.5; dlK = 0;
      const dr = sciezka(p, kq, { dl: 0.09 + 0.12 * r(), seg: 11, szer: 0.004, kol: KOL.cienkie, lift: 0.03, skret: 0.0002, czest: 1, grawit: 0, odst: 0.0003 + 0.0022 * (rw?.h ?? 0.5) }, 1, P.wiaz); if (przezUcho(dr)) continue;
      pasmoKarty(dr, 0.0022 + 0.0022 * r(), KOL.cienkie, najblizszy(g, p), 0.05, null, false, 0, 1.1); }
    // pojedyncze włosy, które wyszły spod gumki: łuk kilka milimetrów nad resztą — zarys głowy nie jest gładką kopułą czepka
    if (lod > 0.6) for (let k = 0, pr = 0; k < 80 && pr < 600; pr++) { const y = 0.12 + 0.88 * r(), a = r() * 6.283, qq = Math.sqrt(Math.max(0, 1 - y * y)), kq = norm([Math.cos(a) * qq, y, Math.sin(a) * qq]), p = add(C, mul(kq, promienBezUszu(R, kq) + 0.003)); if (o.maska(p[0], p[1], p[2]) < 0.8 || len(sub(p, P.wiaz!)) < 0.05) continue; k++;
      const d0 = P.pole(sub(p, C), kq, 0, sub(p, C)), bok = norm(cross(kq, d0)), L = 0.022 + 0.040 * r(), h = L * (0.05 + 0.11 * r()), sk0 = (r() - 0.5) * 0.7, os: V[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, w = add(p, add(mul(d0, L * t), bok, L * sk0 * t * t)), q = sub(w, C), rm = promienBezUszu(R, q) + 0.003 + h * Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.9 + 0.002 * t; os.push(add(C, mul(norm(q), rm))); }
      jasK = 0.42 + 0.2 * r(); pasmoKarty(os, 0.0006 + 0.0004 * r(), KOL.cienkie, najblizszy(g, p), 0.2, null, false, 0, 1.0); }
    jasK = 0.5; }
  const skT = najblizszy(g, P.wiaz ?? C);
  // ——— ogon (kucyk, warkocz) ———
  if (P.wiaz && P.ogon) {
    const O = P.ogon, T = P.wiaz;
    if (O.warkocz) { // warkocz: 3 pasma przeplatane (fazy co 120°), każde z 2 kart na krzyż, zwężające się ku dołowi
      for (let s = 0; s < 3; s++) for (let w = 0; w < 5; w++) { // każde z trzech pasem to kilka splotów obok siebie — pełny, okrągły warkocz
        const pts: V[] = []; const n = 20, fw = (w / 5) * 6.283, gr = 0.0042;
        for (let i = 0; i <= n; i++) { const t = i / n, a = s * 2.094 + t * O.czest, zw = (1 - 0.45 * t) * Math.min(1, 0.55 + t * 3);
          let p: V = add(T, [(Math.sin(a) * O.rozrzut * 1.25 + Math.cos(fw) * gr) * zw, -t * O.dl + Math.sin(fw) * gr * 0.5, (Math.sin(a * 2) * O.rozrzut * 0.6 + Math.sin(fw) * gr) * zw - 0.006 - t * 0.02]);
          p = wypchnij(R, p, 0.012); pts.push(p); }
        pasmoKarty(pts, O.szer * 0.62, O.kol, skT, 0, null, true);
      }
    } else {
      const n = Math.round(O.n * (o.czaszka4k ? 1.5 : 1) * lod);
      for (let s = 0; s < n; s++) {
        const a = r() * 6.283, rr = Math.sqrt(r()) * O.rozrzut; const start: V = add(T, o.czaszka4k ? [Math.cos(a) * rr * 0.7, Math.sin(a * 2.3) * 0.004, -0.004 + Math.sin(a) * rr * 0.7] : [Math.cos(a) * rr, Math.sin(a) * rr * 0.6, -0.004]);
        const pts: V[] = [start]; let p = start; const seg = 10; const dlS = O.dl * (0.75 + r() * 0.35); const faza = r() * 6.28;
        for (let i = 1; i <= seg; i++) { const t = i / seg;
          p = add(p, norm([Math.cos(a) * 0.12 * t + Math.sin(faza + t * O.czest * 6.28) * 0.05, -1, -0.25 + t * 0.15]), dlS / seg);
          p = wypchnij(R, p, 0.006 + t * 0.006); pts.push(p); }
        jasK = r(); const kat = r() * 3.1416; pasmoKarty(pts, O.szer * (o.czaszka4k ? Math.max(1.1, szerL * 1.7) : szerL), O.kol, skT, 0, o.czaszka4k ? [Math.cos(kat), 0, Math.sin(kat)] : [0, 0, 1]); // kitka pełna z każdej strony
      }
    }
  }
  // ——— kok ———
  if (P.kok && upD && up1 && up2) { // postać 4K: włosy nawinięte wokół gumki. WZÓR (te same zdjęcia): spłaszczona kula 4,5–6,5 cm z kilku splotów, pełna w środku, z krótkimi końcami sterczącymi na boki — dawniej pusty „kłębek z drutu”
    const K = P.kok, r2 = K.r * (0.9 + 0.3 * zwL()), hW = r2 * (0.66 + 0.16 * zwL()), sr = add(P.wiaz!, upD, hW * 0.72), kr = zwL() < 0.5 ? 1 : -1, bl = lod > 0.6, naK = (a: number, w: number, h: number): V => { const cw = Math.cos(w), sw = Math.sin(w); return add(add(add(sr, up1, Math.cos(a) * cw * r2 * h), up2, Math.sin(a) * cw * r2 * h), upD, sw * hW * h); }; // a — wokół osi, w — szerokość (−π/2 przy głowie … π/2 na wierzchu)
    const luk = (a0: number, dl: number, w0: number, w1: number, h0: number, h1: number, szer: number, n: number) => { const pts: V[] = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(naK(a0 + kr * dl * t, w0 + (w1 - w0) * t, h0 + (h1 - h0) * t)); } const sW = naK(a0 + kr * dl * 0.5, (w0 + w1) / 2, 1); pasmoKarty(pts, szer, KOL.pasma, skT, 0, norm(sub(sW, sr)), false, 0.004); };
    for (let w = -1.1; w < 1.45; w += bl ? 0.30 : 0.42) for (let k = 0; k < 3; k++) { jasK = 0.12 + 0.12 * r(); luk((k / 3) * 6.283 + w * 2, 2.6, w, w, 0.84, 0.84, r2 * 0.52, bl ? 8 : 5); } // rdzeń: ciemny, bez prześwitów
    const splotow = 3 + Math.floor(zwL() * 2.99); // sploty: grube pasma schodzące spiralą od wierzchu do podstawy, między nimi ciemniejsze rowki
    for (let q = 0; q < splotow; q++) { const f = (q / splotow) * 6.283 + zwL(), ile = Math.round((bl ? 26 : 11) * (0.9 + 0.2 * r())); for (let k = 0; k < ile; k++) { const x = (k + 0.5) / ile - 0.5, gar = 1 - 4 * x * x, w0 = 1.30 + 0.25 * r(), w1 = -0.75 - 0.35 * r(); jasK = 0.22 + 0.55 * gar + 0.2 * r(); luk(f + x * (5.6 / splotow) + 0.25 * r(), 3.4 + 1.2 * r(), w0, w1, 0.93 + 0.10 * gar, 0.95 + 0.11 * gar, (bl ? 0.0042 : 0.0085) * (0.8 + 0.4 * r()), bl ? 12 : 7); } }
    for (let k = Math.round((bl ? 16 : 6) * (0.6 + 0.8 * zwL())); k > 0; k--) { const a = r() * 6.283, w = -0.3 + 1.2 * r(), p0 = naK(a, w, 0.95), kier = norm(add(sub(p0, sr), add(mul(up1, (r() - 0.5) * 0.03), up2, (r() - 0.5) * 0.03))), dl = 0.012 + 0.020 * r() * r(), bok = norm(cross(kier, upD)); jasK = 0.5 + 0.5 * r(); pasmoKarty([0, 0.33, 0.66, 1].map((t) => add(add(add(p0, kier, dl * t), bok, dl * 0.5 * t * t * kr), GORA, -0.35 * dl * t * t)), 0.0028 + 0.002 * r(), KOL.cienkie, skT, 0.35, null, false, 0.006); } jasK = 0.5; // krótkie końce wystające z koka
  } else if (P.kok) {
    const K = P.kok; const n = Math.round(K.n * lod);
    for (let s = 0; s < n; s++) {
      const osA = norm([r() - 0.5, r() - 0.5, r() - 0.5]); const e1 = norm(cross(osA, Math.abs(osA[1]) < 0.9 ? GORA : [1, 0, 0])), e2 = cross(osA, e1);
      const rr = K.r * (0.75 + r() * 0.35), a0 = r() * 6.283, luk = 2.2 + r() * 1.6; const pts: V[] = [];
      for (let i = 0; i <= 10; i++) { const a = a0 + luk * i / 10; pts.push(add(add(K.srodek, e1, Math.cos(a) * rr), e2, Math.sin(a) * rr)); }
      pasmoKarty(pts, 0.012 * szerL, KOL.pasma, skT, 0, osA);
    }
  }
  if (o.opaska) for (let i = 0; i < pos.length; i += 3) { // 2.1.13: pod opaską — włosy dociśnięte, wychodzą spod materiału
    const q: V = [pos[i] - C[0], pos[i + 1] - C[1], pos[i + 2] - C[2]], rr = len(q), lim = limitPodOpaska(R, q);
    if (rr > lim) { pos[i] = C[0] + q[0] * lim / rr; pos[i + 1] = C[1] + q[1] * lim / rr; pos[i + 2] = C[2] + q[2] * lim / rr; }
  }
  const nV = pos.length / 3;
  return { nV, base: Float32Array.from(pos), uv: Float32Array.from(uv), idx: nV > 65535 ? Uint32Array.from(ind) : Uint16Array.from(ind), sk: Uint16Array.from(sk), dist: Float32Array.from(dist), tan: Float32Array.from(tan), t: Float32Array.from(tt), ...(F || bryly || afro4 || o.kosmyki || upD ? { jas: Float32Array.from(jj), ...(F || bryly || afro4 ? { dlP: Float32Array.from(dd) } : {}) } : {}), ...(bryly ? { nor: Float32Array.from(nn3) } : {}) };
}
/** kartyWlosow w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function kartyWlosowKroki(g: GlowaKart, styl: StylKart, o: OpcjeKart): Promise<KartyWlosow> {
  const F = o.czaszka4k && jestKrotka(styl) ? fryzKrotka(styl, o.ziarno, o.dlugosc ?? 1) : null, krBok = !F || F.bok < 0.0095; /* krótkie boki; dłuższe omijają ucho po wierzchu */ if (pora()) await oddechKroku(); const R = mapaPromieni(g, !!o.czaszka4k && !!g.ucho && ((!!F && krBok) || /^(kucyk|warkocz|kok|kokM)$/.test(styl))); /** punkt związania: u każdego na innej wysokości. WZÓR (16 zdjęć męskiego koka z boku): kok leży z tyłu, od środka potylicy po tył czubka (15–45° nad poziomem oczu; głowa stoi odchylona o ok. 12°), nie na szczycie głowy */ if (pora()) await oddechKroku(); const zwEl = o.czaszka4k ? ({ kokM: [0.02, 0.5], kok: [-0.14, 0.55], kucyk: [-0.06, 0.5] } as Partial<Record<StylKart, [number, number]>>)[styl] : undefined, zwL = los(Math.floor(o.ziarno * 7919) ^ 0x51ab), zwE = zwEl ? zwEl[0] + zwEl[1] * zwL() : 0, zwD: V = [0, Math.sin(zwE), -Math.cos(zwE)];
  if (pora()) await oddechKroku(); const P = F ? planKrotki(F) : plan(styl, o.dlugosc ?? 1, zwEl ? add(C, mul(zwD, promienBezUszu(R, zwD) + 0.007)) : undefined); if (pora()) await oddechKroku(); const lod = Math.max(0.15, Math.min(1, o.lod ?? 1));
  if (pora()) await oddechKroku(); gladkiPromien = !!(o.kosmyki || o.czaszka4k); if (pora()) await oddechKroku(); bezMalzowin = !!P.wiaz && !!o.czaszka4k; if (pora()) await oddechKroku(); if (bezMalzowin || o.opaska) (await przygotujMapeKroki(R));
  if (pora()) await oddechKroku(); if (o.czaszka4k && P.wiaz) { // punkt związania na prawdziwej czaszce osoby (kok i kucyk nie stoją na „szypułce” za głową)
    if (pora()) await oddechKroku(); const dT = norm(sub(P.wiaz, C)), T = add(C, mul(dT, promienBezUszu(R, dT) + 0.007)); if (pora()) await oddechKroku(); if (P.kok) P.kok.srodek = add(T, dT, P.kok.r * 0.62); if (pora()) await oddechKroku(); P.wiaz = T; }
  if (pora()) await oddechKroku(); let los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl)); if (pora()) await oddechKroku(); const r = (): number => los1();
  // upięte: wysokość linii włosów (rad) co stopień azymutu — z niej wiadomo, jak daleko od brzegu rośnie pasmo
  if (pora()) await oddechKroku(); const kierU = (az: number, el: number): V => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], naGlowieU = (q: V): V => add(C, q, (P.wiaz && o.czaszka4k ? promienBezUszu(R, q) : promien(R, q)) + 0.0003), linieU: number[] = [];
  if (pora()) await oddechKroku(); if (P.wiaz && o.czaszka4k) for (let i = 0; i <= 180; i++) { if (poraP(kL3_)) await oddechKroku();  let a = i > 58 ? (i > 96 ? -0.98 : -0.35) : 0.1, b = i > 96 ? 0.2 : 1.25; if (poraP(kL1_)) await oddechKroku(); for (let k = 0; k < 12; k++) { const s2 = (a + b) / 2, q = naGlowieU(kierU((i * Math.PI) / 180, s2)); if (poraP(kL0_)) await oddechKroku(); if (o.maska(q[0], q[1], q[2]) > 0.5) b = s2; else a = s2; } if (poraP(kL2_)) await oddechKroku(); linieU.push((a + b) / 2); }
  if (pora()) await oddechKroku(); const pos: number[] = [], uv: number[] = [], dist: number[] = [], tan: number[] = [], sk: number[] = [], ind: number[] = [], tt: number[] = [], jj: number[] = [], dd: number[] = [], nn3: number[] = []; if (pora()) await oddechKroku(); let jasK = 0.5, dlK = 0;
  if (pora()) await oddechKroku(); const KB = F?.loki ? 0.0115 : 0.0075, kepki = new Map<number, Kepka>(), kepka = (p: V): Kepka => { const gx = Math.floor(p[0] / KB - 0.5), gy = Math.floor(p[1] / KB - 0.5), gz = Math.floor(p[2] / KB - 0.5); let naj: Kepka | null = null, bd = 9;
    for (let x = 0; x <= 1; x++) for (let y = 0; y <= 1; y++) for (let z = 0; z <= 1; z++) { const k = ((gx + x + 64) * 16384 + (gy + y + 64) * 128 + gz + z + 64) | 0; let e = kepki.get(k); if (!e) { const l = los(Math.imul(k, 2654435761) ^ Math.floor(o.ziarno * 1e6)); e = { c: [(gx + x + 0.1 + 0.8 * l()) * KB, (gy + y + 0.1 + 0.8 * l()) * KB, (gz + z + 0.1 + 0.8 * l()) * KB], kat: (l() - 0.5) * 2 * (F?.rozrzut ?? 0.16), dl: 0.8 + 0.4 * l(), lift: (l() - 0.5) * 0.3, jas: l() }; kepki.set(k, e); }
      const d = (e.c[0] - p[0]) ** 2 + (e.c[1] - p[1]) ** 2 + (e.c[2] - p[2]) ** 2; if (d < bd) { bd = d; naj = e; } } return naj!; };
  if (pora()) await oddechKroku(); const B = g.base, N = g.nBaza;
  // włosy zaczesane do gumki: pasma zbiegają się promieniście, a grzebień zostawia rowki — każde pasmo ma swoją wysokość i jasność (stałą od czoła do gumki). Równa skorupa bez rowków wyglądała jak hełm
  if (pora()) await oddechKroku(); const upD = P.wiaz && o.czaszka4k ? norm(sub(P.wiaz, C)) : null, up1 = upD ? norm(cross(upD, [1, 0, 0])) : null, up2 = upD && up1 ? cross(upD, up1) : null, szumR = (x: number, n: number, z: number) => { const i = Math.floor(x * n), t = x * n - i, h = (k: number) => { const v = Math.sin(((((k % n) + n) % n) + z * 57.31 + o.ziarno * 91.7) * 127.1) * 43758.5453; return v - Math.floor(v); }; return h(i) + (h(i + 1) - h(i)) * t * t * (3 - 2 * t); };
  /** pasmo przechodzi przez małżowinę (upięte włosy omijają ją górą i tyłem) */ if (pora()) await oddechKroku(); const [ucY, ucZ, ucR, ucG] = g.obrysUcha ?? [-0.011, -0.08, 0.042, 0.031], przezUcho = (L: V[]) => L.some((q) => Math.abs(q[0]) > 0.05 && Math.hypot((q[1] - ucY) / ucR, (q[2] - ucZ) / ucG) < 1.04);
  if (pora()) await oddechKroku(); const rowek = (q: V): { j: number; h: number } | null => { if (!upD || !up1 || !up2) return null; const a = Math.atan2(dot(q, up2), dot(q, up1)) / 6.28318 + 0.5, g1 = szumR(a, 34, 1), g2 = szumR(a, 88, 2), g3 = szumR(a, 210, 3); return { j: Math.min(1, Math.max(0, 0.5 + 0.55 * (g1 - 0.5) + 0.6 * (g2 - 0.5) + 0.45 * (g3 - 0.5))), h: Math.min(1, Math.max(0, 0.5 + 0.6 * (g1 - 0.5) + 0.75 * (g2 - 0.5))) }; };
  if (pora()) await oddechKroku(); const szerL = (o.szerK ?? 1) / Math.sqrt(lod); // mniej kart w LOD — szersze; szerK — profil 4K (węższe)
  if (pora()) await oddechKroku(); let waskie = !!o.kosmykiWaskie || !!o.waskieUV;
  // plan sceny (LOD 0,35): karty są prawie 2× szersze, więc skrajne rogi luźnych włosów wystawały nad uszami jak kolce — róg karty nie odchodzi od głowy dalej niż sama fryzura
  if (pora()) await oddechKroku(); const zasieg = lod < 0.5 ? ({ dlugie: 0.064, fale: 0.064, krecone: 0.054 } as Partial<Record<StylKart, number>>)[styl] ?? 0 : 0;
  if (pora()) await oddechKroku(); const wZasiegu = (q: V): V => { if (!zasieg || q[1] - C[1] < -0.035) return q; const e = sub(q, C), re = len(e), rm = promien(R, e) + zasieg; return re > rm ? add(C, mul(e, rm / re)) : q; };
  if (pora()) await oddechKroku(); const dlugieK = !!o.czaszka4k && !F && !/^(afro|afroK|dredy|warkoczyki)$/.test(styl); // dłuższe włosy: pasmo zwęża się w cienki koniec — z tyłu i na barkach kończyły się prostokątnymi klockami
  if (pora()) await oddechKroku(); const pasmoKarty = (pts: V[], szer: number, kol: number, skv: number, v0: number, ramie: V | null, krzyz = false, odlMin = 0, szpicK = 0) => {
    const n = pts.length; if (n < 2) return; const uc = !!(pts as V[] & { uciete?: boolean }).uciete;
    const du = waskie ? 0.42 * Math.min(1, Math.max(0.16, szer / 0.0088)) : 0.42, u0 = (kol + 0.08 + r() * (0.84 - du)) / KOLUMNY, u1 = u0 + du / KOLUMNY;
    // krótki włos bierze z atlasu tyle długości pasma, ile sam ma (dalej od nasady, bliżej końcówek): całe pasmo ściśnięte na 4 mm schodziło do najniższych mipmap i z kilku włosów robiła się pełna, prostokątna płytka
    let va = v0, vb = 1; if (F && !F.loki && o.czaszka4k) { let L = 0; for (let i = 1; i < n; i++) L += len(sub(pts[i], pts[i - 1])); const u = Math.min(1, Math.max(0.07, L / 0.055)); if (u < 1) { vb = 1 - 0.07 * (1 - u) * ((pos.length * 0.2060113) % 1); va = Math.max(v0 * (1 - u), vb - u); } }
    for (const obrot of krzyz ? [0, 1] : [0]) {
      const start = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const p = pts[i], d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
        const rad = norm(sub(p, C));
        let s = norm(cross(d, ramie ?? rad)); if (!Number.isFinite(s[0]) || len(cross(d, ramie ?? rad)) < 1e-6) s = norm(cross(d, GORA));
        if (obrot) s = norm(cross(d, s));
        const t = i / (n - 1), w = szer * (uc ? 1 - 0.9 * Math.pow(t, 1.25) : dlugieK ? 1 - 0.9 * Math.pow(t, 2.4) : 1 - 0.55 * Math.pow(t, 1.6)) * 0.5 * (1 - szpicK * 0.85 * (1 - Math.min(1, t / 0.3))); // szpicK: nasada w szpic (2.1.20, 4K: bez płaskich, ukośnych końców kart — „piła” nad czołem) // ucięte przed twarzą: końcówka w szpic (bez płaskiego, szerokiego końca karty)
        const odl = Math.max(odlMin, Math.min(0.04, len(sub(p, C)) - promien(R, sub(p, C)))); // odlMin: głębia (kolor nasady) jak warstwa wierzchnia
        for (const k of [-1, 1]) { const q = wZasiegu(add(p, s, k * w)); pos.push(q[0], q[1], q[2]); uv.push(k < 0 ? u0 : u1, 1 - (va + (vb - va) * t)); dist.push(odl); tan.push(d[0], d[1], d[2]); sk.push(skv); tt.push(t); jj.push(jasK); dd.push(dlK); }
      }
      for (let i = 0; i < n - 1; i++) { const a = start + i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  };
  /** Zwarta masa loków (postać 4K): rdzeń bez prześwitów (powłoka 0) i `n` powłok tej samej bryły coraz wyżej; które miejsca powłoki widać, rozstrzyga tekstura wysokości włosów
   *  (lokiMasa.ts, material4k). `wysokosc` — grubość masy [m] w kierunku u przy masce m; przy linii włosów schodzi do skóry, więc masa nie ma otwartego brzegu. */
  if (pora()) await oddechKroku(); const masaLokow = (wysokosc: (u: V, m: number) => number, od: number, n: number, NK: number, NW: number, elMin: number) => {
    const W = NK + 1, U: V[] = [], r0: number[] = [], h0: number[] = [];
    for (let e = 0; e <= NW; e++) for (let a = 0; a <= NK; a++) { const ee = elMin + (e / NW) * (Math.PI / 2 - elMin), az = ((a % NK) / NK) * 6.283185, u: V = [Math.sin(az) * Math.cos(ee), Math.sin(ee), Math.cos(az) * Math.cos(ee)], rs = promienBezUszu(R, u), p = add(C, mul(u, rs)); U.push(u); r0.push(rs); h0.push(wysokosc(u, o.maska(p[0], p[1], p[2]))); }
    for (let s = 0; s <= n; s++) { const f = s / n, st = pos.length / 3;
      for (let i = 0; i < U.length; i++) { const u = U[i], h = h0[i], q = add(C, mul(u, r0[i] + (h > 0 ? h * (od + (1 - od) * f) : 0) - 0.0035 * (1 - ss(0.0005, 0.004, h)))); pos.push(q[0], q[1], q[2]); uv.push(0.5 / KOLUMNY, 0.5); dist.push(Math.max(0, h)); tan.push(u[2], 0, -u[0]); sk.push(0); tt.push(1); jj.push(0.5); dd.push(-2 - f); }
      for (let e = 0; e < NW; e++) for (let a = 0; a < NK; a++) { const w = e * W + a, i = st + w; if (Math.max(h0[w], h0[w + 1], h0[w + W], h0[w + W + 1]) < 0.0012) continue; ind.push(i, i + 1, i + W, i + 1, i + W + 1, i + W); } }
  };
  if (pora()) await oddechKroku(); const sciezka = (start: V, u: V, ps: Pasmo, dlMn: number, cel?: V, kp?: { kat: number; v: V; sila: number }): V[] => {
    const pts: V[] = [start]; let p = start; const q0 = sub(start, C);
    const polK = (q: V, uu: V, t: number): V => (kp ? obroc(P.pole(q, uu, t, q0), uu, kp.kat) : P.pole(q, uu, t, q0));
    let d = norm(add(mul(u, ps.lift), polK(q0, u, 0), 1 - ps.lift));
    const krok = ps.dl * dlMn / ps.seg; const faza = r() * 6.283, os1 = norm(cross(d, u)), os2 = norm(cross(d, os1)), jitT = 0.92 + 0.16 * Math.abs(Math.sin(faza * 3.7));
    for (let i = 1; i <= ps.seg; i++) {
      const t = i / ps.seg, q = sub(p, C), uu = norm(q);
      const cel2 = norm(add(polK(q, uu, t), [0, -1, 0], ps.grawit * t));
      d = norm(add(mul(d, 0.55), cel2, 0.45));
      let np = add(p, d, krok);
      if (ps.skret > 0) { const a = faza + t * ps.czest * 6.283; np = add(add(np, os1, Math.cos(a) * ps.skret * (0.4 + t)), os2, Math.sin(a) * ps.skret * (0.4 + t)); }
      if (kp) np = add(np, kp.v, -kp.sila * (Math.pow(t, 1.4) - Math.pow(t - 1 / ps.seg, 1.4))); // włosy kępki zbiegają się ku końcom
      np = wypchnij(R, np, ps.odst != null ? 0.0009 + ps.odst * ss(0, 0.45, t) : (P.odstep ?? 0.002) * (0.6 + t * 1.6));
      if (F && !F.loki && o.czaszka4k) { const qs = sub(np, C), us = norm(qs), sb = ss(0.52, 0.72, Math.abs(us[0])) * (1 - ss(0.38, 0.72, el(us))); if (sb > 0) { const rn = len(qs), rm = promien(R, qs) + 0.0017 + 0.14 * ps.dl + 0.03 * (1 - sb); if (rn > rm) np = add(C, mul(qs, rm / rn)); } } // skronie i boki: krótki włos leży przy głowie (do ok. 3 mm) — sterczące w bok karty wyglądały z przodu jak grzebień
      if (bezMalzowin && P.wiaz && len(sub(np, P.wiaz)) > 0.04) { const qn = sub(np, C), rn = len(qn), rm = promienBezUszu(R, qn) + 0.0050 + 0.0035 * ss(0.3, 0.75, qn[1] / rn); if (rn > rm) np = add(C, mul(qn, rm / rn)); } // włosy spięte leżą na głowie
      // 2.1.11: związanie (kucyk, kok) — odległość celu od CAŁEGO odcinka p→np, nie tylko od końca: w planie sceny (LOD 0,35,
      // mniej segmentów, dłuższy krok) pasmo przeskakiwało punkt związania i leciało dalej w bok — „kolce” nad głową
      if (cel && odlOdOdcinka(cel, p, np) < 0.012) { pts.push(cel); if (o.czaszka4k) (pts as V[] & { uciete?: boolean }).uciete = true; /* przy gumce pasma zbiegają się w szpic, bez „pompona” */ break; }
      // strefa twarzy: kosmyk kończy się przed nią. 2.1.20: elipsa z rozrzutem na pasmo zamiast prostokąta — prostokąt ucinał karty
      // na jednej linii poziomej i dwóch pionowych (schodkowy, „kanciasty” brzeg grzywki nad czołem w zbliżeniu)
      if (o.kosmyki && np[2] > 0.02 && np[1] > -0.12 && (np[0] / (0.07 * jitT)) ** 2 + ((np[1] + 0.03) / (0.09 * jitT)) ** 2 < 1) { (pts as V[] & { uciete?: boolean }).uciete = true; break; }
      pts.push(np); p = np;
    }
    return pts;
  };
  // ——— korzenie na skórze głowy ———
  if (pora()) await oddechKroku(); const bryly = styl === "dredy" || styl === "warkoczyki", afro4 = !!o.czaszka4k && (styl === "afro" || styl === "afroK"), gest = bryly || afro4 ? 0 : P.gestosc * lod * Math.max(0.35, o.gestosc ?? 1) * (F?.loki && lod > 0.5 && lod <= 0.9 ? 2.4 : 1) /* loki na planie średnim: więcej cieńszych sprężynek — szerokie karty wyglądały jak liście */;
  if (pora()) await oddechKroku(); if (F?.loki && o.czaszka4k) { if (pora()) await oddechKroku(); const f1 = r() * 6.28, bl = lod > 0.9; // kręcone: pod lokami zwarta masa na czubku (bez prześwitów skóry), ku bokom i linii włosów schodzi do skóry
    if (pora()) await oddechKroku(); masaLokow((u, m) => { const e = el(u), az = Math.atan2(u[0], u[2]); return m < 0.12 ? 0 : goraFryzury(F, e, u[0]) * (F.masa * 0.95 + F.dl * 0.10) * Math.pow(ss(0.12, 0.95, m), 0.8) * (1 + 0.10 * Math.sin(az * 4 + e * 7 + f1) + 0.07 * Math.sin(az * 9 - e * 11)); }, 0.34, bl ? 7 : lod > 0.5 ? 4 : 2, bl ? 64 : lod > 0.5 ? 40 : 26, bl ? 24 : lod > 0.5 ? 14 : 9, 0.0); }
  if (pora()) await oddechKroku(); for (let t = 0; t < g.nSk; t += 3) { if (poraP(kL69_)) await oddechKroku(); 
    const a = g.idx[t], b = g.idx[t + 1], c = g.idx[t + 2];
    const A: V = [B[a * 3], B[a * 3 + 1], B[a * 3 + 2]], Bv: V = [B[b * 3], B[b * 3 + 1], B[b * 3 + 2]], Cv: V = [B[c * 3], B[c * 3 + 1], B[c * 3 + 2]];
    if (poraP(kL4_)) await oddechKroku(); const sr = mul(add(add(A, Bv), Cv), 1 / 3);
    if (sr[1] < -0.12) continue;
    // 2.1.20 (E2): postać 4K — bez odrzucania całych trójkątów czaszki po masce w ich środku (brzeg korzeni szedł po krawędziach
    // trójkątów: schodkowa linia włosów nad czołem); o korzeniu decyduje maska w jego punkcie (gładka). Trójkąty daleko poza włosami — pomijane
    if (poraP(kL5_)) await oddechKroku(); const m0 = o.maska(sr[0], sr[1], sr[2]); if (m0 < (o.kosmyki || o.czaszka4k ? 0.001 : 0.12)) continue;
    if (poraP(kL6_)) await oddechKroku(); const pole = len(cross(sub(Bv, A), sub(Cv, A))) / 2;
    let ile = pole * gest; if (poraP(kL7_)) await oddechKroku(); const calk = Math.floor(ile); if (poraP(kL8_)) await oddechKroku(); ile = calk + (r() < ile - calk ? 1 : 0);
    if (poraP(kL68_)) await oddechKroku(); for (let k = 0; k < ile; k++) { if (poraP(kL67_)) await oddechKroku(); 
      let w1 = r(), w2 = r(); if (w1 + w2 > 1) { w1 = 1 - w1; w2 = 1 - w2; } const w0 = 1 - w1 - w2;
      if (poraP(kL9_)) await oddechKroku(); const p = add(add(mul(A, w0), Bv, w1), Cv, w2);
      if (poraP(kL10_)) await oddechKroku(); const m = o.maska(p[0], p[1], p[2]);
      // grafika 4K, zbliżenie: meszek na linii włosów — krótkie, cienkie, przylegające włoski przed właściwą fryzurą i między jej pierwszymi pasmami
      if (poraP(kL11_)) await oddechKroku(); const uo = F ? odUcha(p) : 9; // odległość od małżowiny (1 — jej brzeg)
      if (poraP(kL15_)) await oddechKroku(); if (o.kosmykiWaskie && o.czaszka4k && !o.opaska && m > 0.06 && m < 0.8 && uo > 1.75 && !(F && Math.abs(Math.atan2(p[0] - C[0], p[2] - C[2])) > 1.95) /* kark: brzeg z farby, nie pojedyncze włoski na szyi */) { const nm = norm([N[a * 3] * w0 + N[b * 3] * w1 + N[c * 3] * w2, N[a * 3 + 1] * w0 + N[b * 3 + 1] * w1 + N[c * 3 + 1] * w2, N[a * 3 + 2] * w0 + N[b * 3 + 2] * w1 + N[c * 3 + 2] * w2]), um = norm(add(norm(sub(p, C)), nm)), pm = P.pasmo(sub(p, C), um, r);
        dlK = 0; /* meszek i włoski linii czoła są krótkie — ruch głowy ich nie wygina (bez tego brały długość sąsiedniego pasma i w biegu chowały się w głowie) */
        if (poraP(kL12_)) await oddechKroku(); if (pm && r() < (0.35 + 0.65 * m) * (F ? ss(0.007, 0.014, F.dl) : 1) /* maszynka: brzeg z farby */) pasmoKarty(sciezka(add(p, nm, 0.0003), um, { ...pm, dl: Math.min(pm.dl, 0.0045 + 0.0085 * r() * (0.4 + m)), szer: pm.szer, lift: 0.1 + 0.12 * r(), skret: 0, grawit: 0.05, seg: 2 }, 1), Math.min(0.0026, pm.szer * szerL * 0.42) * (F ? 0.4 + 0.6 * m : 1) /* przy samym brzegu pojedyncze włoski, nie grzebień z pięciu */, KOL.cienkie, w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c, 0.12, null, false, 0, 0);
        // włosy zaczesane do tyłu, w górę albo na bok: od linii czoła rosną od razu gęste, krótsze włosy uniesione u nasady — bez pasa gołej farby przed fryzurą (najlepiej widocznego w biegu, gdy długie pasma się cofają)
        // krótkie fryzury (do przodu, na jeża): ten sam pas dostaje gęste włoski 3–9 mm — bez bladego paska farby przed fryzurą
        // punktów nasady jest tu mało (losowane z całej głowy), więc z każdego wyrasta kilkanaście włosków rozsianych wokół, posadzonych na powierzchni głowy i rzedniejących z linią włosów
        if (poraP(kL14_)) await oddechKroku(); if (pm && F && !F.loki) { const czolo = ss(0.25, 0.6, um[2]) * ss(0.05, 0.3, um[1]), dlugaG = F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))), krotkaG = pm.dl < 0.02 && dlugaG < 0.5, wst = (krotkaG ? (o.pasPrzod ? 0 : ss(0.007, 0.013, F.dl)) : dlugaG) * czolo, e1 = norm(cross(um, GORA)), e2 = cross(um, e1), skW = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c;
          if (poraP(kL13_)) await oddechKroku(); for (let j = krotkaG ? 30 : 17; j > 0 && wst > 0.12; j--) { const fi = r() * 6.2832, ro = (krotkaG ? 0.0125 : 0.0122) * Math.sqrt(r()), p0 = add(add(p, e1, Math.cos(fi) * ro), e2, Math.sin(fi) * ro), kq = norm(sub(p0, C)), pj = add(C, kq, promien(R, sub(p0, C)) + 0.0003), mj = o.maska(pj[0], pj[1], pj[2]); if (r() > wst * ss(0.05, 0.95, mj)) continue; const kj = kepka(pj); jasK = 0.72 * kj.jas + 0.28 * r();
            pasmoKarty(sciezka(pj, kq, { ...pm, dl: krotkaG ? Math.max(0.0028, Math.min(pm.dl * 1.15, (0.0035 + 0.006 * r()) * (0.6 + 0.7 * mj))) : Math.min(pm.dl, (0.009 + 0.017 * r()) * (0.55 + 0.75 * mj) * kj.dl), lift: krotkaG ? 0.2 + 0.3 * r() : Math.min(0.85, 0.34 + 0.3 * r() + 0.3 * kj.lift), skret: 0, grawit: 0.04, seg: krotkaG ? 2 : 3, odst: 0.0006 }, 1, undefined, { kat: kj.kat, v: stycz(sub(pj, kj.c), kq), sila: 0.15 }), Math.min(0.0034, pm.szer * szerL * 0.5) * (0.35 + 0.65 * mj), KOL.cienkie, skW, 0.1, null, false, 0, 0.12); jasK = 0.5; } } }
      if (poraP(kL16_)) await oddechKroku(); if (m < Math.max(0.12, o.czaszka4k ? (o.kosmyki || styl === "krotkie" ? Math.min(0.3, P.minMaska ?? 0) : 0.35) : P.minMaska ?? 0) || r() > 0.35 + m) continue; // 2.1.20: 4K — krótkie: przejrzyste karty też na brzegu; zaczes/boki/…: nasady za malowaną linią włosów (bez „zębów” nad czołem) // 2.1.20: 4K — krótkie, przejrzyste karty także na brzegu linii włosów
      if (poraP(kL17_)) await oddechKroku(); const nn = norm([N[a * 3] * w0 + N[b * 3] * w1 + N[c * 3] * w2, N[a * 3 + 1] * w0 + N[b * 3 + 1] * w1 + N[c * 3 + 1] * w2, N[a * 3 + 2] * w0 + N[b * 3 + 2] * w1 + N[c * 3 + 2] * w2]);
      if (poraP(kL18_)) await oddechKroku(); const u = norm(add(norm(sub(p, C)), nn)); if (poraP(kL19_)) await oddechKroku(); const q = sub(p, C);
      if (poraP(kL20_)) await oddechKroku(); const ps = P.pasmo(q, u, r); if (!ps || ps.dl < (F ? (lod < 0.6 ? 0.009 : 0.0028) : 0.003)) continue;
      if (poraP(kL41_)) await oddechKroku(); if (F) { // krótkie i średnie fryzury 4K: kępki, warstwy masy włosów, rzednący brzeg, pojedyncze odstające włoski
        const kk = kepka(p), azK = Math.atan2(q[0], q[2]), kark = ss(1.95, 2.2, Math.abs(azK)), nadK = kark > 0 ? Math.asin(Math.max(-1, Math.min(1, q[1] / len(q)))) - liniaKarku(azK) + (kk.jas - 0.5) * 0.05 : 1; if (kark > 0.5 && nadK < -0.005) continue; // kark: nasady tam, gdzie kończy się farba, a włos wydłuża się w górę na ok. 3 cm (cieniowany kark, bez pojedynczych strąków na szyi)
        if (poraP(kL21_)) await oddechKroku(); const brz = Math.min(ss(0.12, 0.8, m + (kk.jas - 0.5) * 0.22), 1 - kark * (1 - ss(-0.03, 0.27, nadK))), wskv = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c; if (poraP(kL22_)) await oddechKroku(); if (brz < 0.04 || uo < (krBok ? 1.7 : 1.28 + 0.62 * r() * r()) /* dłuższe boki: pasma zaczynają się za uchem stopniowo, nie równym rzędem */ || r() < (1 - ss(0.007, 0.013, F.dl)) * (1 - ss(0.9, 1.02, F.dl < 0.013 ? Math.min(brz, ss(0.2, 0.95, o.maska(p[0], p[1] - 0.006, p[2]))) : brz)) /* maszynka: brzeg z farby, pierwsze karty 6 mm głębiej — na jasnym brzegu wyglądały jak rząd ptaszków */) continue; /* tuż nad uchem i za nim: krótkie włosy z farby — pojedyncze karty wyglądały tam jak czarne kreski na skórze */
        ps.dl *= kk.dl * (0.4 + 0.6 * brz); if (poraP(kL23_)) await oddechKroku(); if (Math.cos(F.kat) < 0.3) ps.lift *= 1 - 0.38 * ss(0.35, 0.7, u[2]) * (1 - ss(0.45, 0.8, el(u))); /* pierwszy rząd za linią czoła leży niżej — bez jasnej szpary skóry za krótkimi włosami */ if (poraP(kL24_)) await oddechKroku(); ps.lift = Math.max(0.06, Math.min(0.9, (ps.lift + kk.lift * goraFryzury(F, el(u), u[0])) * (0.35 + 0.65 * brz))); if (poraP(kL25_)) await oddechKroku(); const skr = ss(0.5, 0.78, Math.abs(u[0])) * (1 - ss(0.0, 0.42, el(u))); if (poraP(kL27_)) await oddechKroku(); if (skr > 0) { ps.lift *= 1 - 0.68 * skr; if (poraP(kL26_)) await oddechKroku(); ps.grawit = Math.min(0.9, ps.grawit + 0.3 * skr); if (ps.odst != null) ps.odst *= 1 - 0.7 * skr; } /* skroń i bokobrody: włosy leżą na skórze — sterczące w bok wyglądały z przodu jak zęby grzebienia */ if (poraP(kL30_)) await oddechKroku(); if (Math.abs(p[0]) > 0.054 && p[2] > -0.09) { const bb = (1 - ss(0.004, 0.034, p[1])) * (krBok ? 1 : 0.8); if (poraP(kL29_)) await oddechKroku(); if (bb > 0) { if (r() < bb * 1.6) continue; if (poraP(kL28_)) await oddechKroku(); ps.dl = Math.min(ps.dl, 0.0075 - 0.0035 * bb); ps.lift *= 1 - 0.75 * bb; if (ps.odst != null) ps.odst *= 1 - 0.8 * bb; if (ps.dl < 0.0028) continue; } } /* bokobrody przed uchem: tylko farba z włosków, wyżej coraz więcej krótkich, płaskich kart (z przodu widać je od krawędzi — wyglądały jak zęby grzebienia) */ if (poraP(kL31_)) await oddechKroku(); if (lod < 0.6) ps.seg = Math.max(2, Math.round(ps.seg * 0.7)); if (poraP(kL32_)) await oddechKroku(); jasK = 0.72 * kk.jas + 0.28 * r(); dlK = ps.dl;
        if (poraP(kL33_)) await oddechKroku(); const luz = lod > 0.9 && ps.dl > 0.014 && r() < 0.07, v = stycz(sub(p, kk.c), u); if (poraP(kL35_)) await oddechKroku(); if (luz) { ps.lift = Math.min(0.92, ps.lift + 0.28); ps.dl *= 1.2; if (ps.odst != null) ps.odst += 0.004; if (poraP(kL34_)) await oddechKroku(); jasK = Math.min(1, jasK + 0.25); }
        if (poraP(kL39_)) await oddechKroku(); if (F.loki && ps.kol === KOL.loki) { // loki: włosy jednej kępki idą razem i skręcają się w jednej fazie (pierścionek), z bliska prawdziwe zwoje, dalej karty z lokami
          { const bl = lod > 0.9, sr2 = lod > 0.5; if (poraP(kL36_)) await oddechKroku(); if (r() > (bl ? 0.5 : sr2 ? 0.36 : 0.55)) continue; ps.seg = bl ? 6 : 4; if (poraP(kL37_)) await oddechKroku(); const luzny = r() < 0.12, os = sciezka(add(p, nn, 0.0005), u, ps, 1.25, undefined, { kat: kk.kat, v, sila: luzny ? 0.4 : 0.9 }); dlK = 0.03;
            if (poraP(kL38_)) await oddechKroku(); pasmoKarty(skrecPasmo(os, F.loki.r * (1.85 + 1.2 * kk.lift + (luzny ? 0.8 : 0.2) * (r() - 0.5)), F.loki.skok * (1.75 + 0.6 * kk.jas), kk.jas * 40 + r() * (luzny ? 2.5 : 0.5), bl ? 12 : sr2 ? 7 : 5, bl ? 6 : 4), bl ? ps.szer * szerL * 1.2 : sr2 ? 0.0036 : 0.0050, KOL.cienkie, wskv, 0.05, null, false, 0, 0.4); jasK = 0.5; continue; } }
        if (poraP(kL40_)) await oddechKroku(); pasmoKarty(sciezka(add(p, nn, 0.0005), u, ps, 1, undefined, { kat: luz ? kk.kat * 2.2 : kk.kat, v, sila: luz ? 0 : F.kepki * 0.8 }), Math.min(lod > 0.9 ? Math.max(0.0007, ps.dl * 0.2 * (1 - 0.4 * (1 - ss(0.007, 0.013, F.dl)))) : 1 /* krótki włos to cienka kreska — szerokie i krótkie karty na linii włosów wyglądały jak klocki */, (luz ? 0.0024 : ps.szer) * szerL * (0.6 + 0.4 * brz) * (1 + 0.8 * ss(0.009, 0.013, F.bok) * brz * brz * (1 - goraFryzury(F, el(u), u[0]))) /* dłuższe boki: pasma szersze (więcej włosów w paśmie), bez prześwitów skóry nad uchem */), ps.kol, wskv, (1 - brz) * 0.35, null, false, 0, (F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))) > 0.5 ? 1.05 : 0.55) /* zaczesane do tyłu: nasady przy czole w szpic, nie w klocek */ * (1 - ss(0.4, 0.9, brz))); jasK = 0.5; continue; }
      // grafika 4K, zbliżenie: loki to sprężynki 3D (skrecPasmo niżej) — droga bez własnego skrętu; przy 7 odcinkach 9 skrętów dawało zygzak („makaron”)
      const sprez = !!o.kosmykiWaskie && ps.kol === KOL.loki; if (poraP(kL43_)) await oddechKroku(); if (sprez) { if (r() > 0.55) continue; ps.skret = 0; ps.szer *= 0.85; if (poraP(kL42_)) await oddechKroku(); ps.lift = Math.min(0.9, ps.lift * (0.7 + r() * 0.6)); }
      else if (o.czaszka4k && ps.kol === KOL.loki) { const dlg = styl === "krecone"; ps.dl *= dlg ? 0.94 : 0.6; ps.skret = dlg ? 0.006 : 0.003; ps.czest = dlg ? 4 : 2.5; ps.szer *= 1.35; ps.lift *= 0.78; } // plan średni: skręcone pasmo jest krótsze niż włos — bez tego loki sterczały jak kolce
      // głowa 4K (zgłoszenie: Kobayashi, widok z boku): krótkie końcówki na brzegu dłuższej góry (undercut, boki) — z bliska
      // pojedyncze, postrzępione ciemne „kropki” na malowanej skroni; pod opaską dociśnięte płasko do skóry. Tam wystarczą włosy
      // malowane; pod opaską zostają tylko pasma dość długie, by wyjść spod materiału
      // sesja 5 (24.12, zgłoszenie koordynatora: resztki kropek przy brzegu masy): próg na długości RZECZYWISTEJ karty — na brzegu maski
      // ścieżka jest skracana (×0,45…1 z `brzeg`), więc pasmo 3 cm na granicy undercutu dawało 1,4 cm wąski strzępek za uchem i na potylicy
      if (poraP(kL44_)) await oddechKroku(); const kd = o.kosmyki ? kepka(p) : null; if (poraP(kL46_)) await oddechKroku(); if (kd) { ps.dl *= 0.80 + 0.5 * (kd.dl - 0.8) + 0.06 * r(); if (poraP(kL45_)) await oddechKroku(); jasK = 0.7 * kd.jas + 0.3 * r(); } // długie włosy: pasma różnej długości i jasności, zbiegające się ku końcom — nie gładka skorupa
      if (poraP(kL47_)) await oddechKroku(); const kpD = kd ? { kat: kd.kat, v: stycz(sub(p, kd.c), u), sila: 0.5 } : undefined;
      if (poraP(kL49_)) await oddechKroku(); if (P.wiaz && o.linia4k && !o.opaska) { const iaU = Math.abs(Math.atan2(q[0], q[2])) * 57.29578, dE = Math.asin(Math.max(-1, Math.min(1, q[1] / len(q)))) - linieU[Math.min(180, Math.round(iaU))], uch = ss(64, 74, iaU) * (1 - ss(112, 124, iaU)); if (poraP(kL48_)) await oddechKroku(); if (r() > Math.max(uch * ss(0.3, 0.8, m), iaU > 110 ? ss(0.04, 0.26, dE) : ss(0.02, 0.15, dE)) || r() > ss(0.4, 0.9, m)) continue; } // upięte: przy linii włosów (czoło, skronie, kark) tylko cienkie włoski (pas niżej) — szerokie pasma kończyły się na karku ostrym daszkiem
      if (poraP(kL50_)) await oddechKroku(); const rw = rowek(q); if (poraP(kL52_)) await oddechKroku(); if (rw) { jasK = 0.8 * rw.j + 0.2 * r(); if (poraP(kL51_)) await oddechKroku(); ps.odst = 0.0002 + (0.0026 + 0.0032 * ss(0.25, 0.7, q[1] / len(q))) * rw.h + 0.0006 * r(); ps.szer *= 0.82; }
      if (poraP(kL53_)) await oddechKroku(); const brzeg = ss(0.12, 0.75, m); // linia włosów: krótsze, cieńsze, przejrzyste karty
      if (poraP(kL54_)) await oddechKroku(); if (o.czaszka4k) ps.lift *= 0.32 + 0.68 * ss(0.3, 1, m); // przy krawędzi włosy leżą przy skórze — fryzura nie odstaje jak czapka
      const dlEf = ps.dl * (0.45 + 0.55 * brzeg);
      if (poraP(kL55_)) await oddechKroku(); if (o.czaszka4k && !o.kosmyki && styl !== "krotkie" && (dlEf < (styl === "undercut" ? 0.03 : styl === "boki" ? 0.014 : 0.012) || (o.opaska && ps.dl < 0.04 && Number.isFinite(limitPodOpaska(R, q))))) continue;
      let skv = w0 >= w1 && w0 >= w2 ? a : w1 >= w2 ? b : c; if (poraP(kL56_)) await oddechKroku(); if (g.ucho?.[skv]) skv = najblizszy(g, p);
      if (poraP(kL57_)) await oddechKroku(); const pts = sciezka(add(p, nn, 0.0006), u, { ...ps, seg: Math.max(2, Math.round(ps.seg * (lod < 0.6 ? 0.7 : 1))) }, 0.45 + 0.55 * brzeg, P.wiaz, kpD); if (poraP(kL58_)) await oddechKroku(); if (upD && przezUcho(pts)) continue;
      if (poraP(kL59_)) await oddechKroku(); pasmoKarty(sprez ? (styl === "krecone" ? skrecPasmo(pts, 0.0052 + r() * 0.0036, 0.036 + r() * 0.016, (Math.floor(q[0] * 70) * 1.7 + Math.floor(q[1] * 70) * 2.9 + Math.floor(q[2] * 70) * 4.1) + r() * 1.1) /* długie loki: duży skręt, sąsiednie pasma razem — widać loki, nie sznurki */ : skrecPasmo(pts, styl.startsWith("afro") ? 0.0016 : 0.0028 + r() * 0.0014, styl.startsWith("afro") ? 0.0062 : 0.0105 + r() * 0.005, r() * 6.283)) : pts, ps.szer * szerL * (0.55 + 0.45 * brzeg), sprez ? KOL.cienkie : ps.kol, skv, (1 - brzeg) * 0.45, null, ps.krzyz, 0, o.czaszka4k && !o.kosmyki && styl !== "krotkie" ? (P.wiaz ? 0.85 : 0.4) + (P.wiaz ? 0.15 : 0.6) * (1 - ss(0.35, 0.8, m)) : 0);
      // przedziałek: włosy odchodzą od cienkiej linii na obie strony, płasko po czaszce (wcześniej jedno szerokie pasmo biegło wzdłuż przedziałka do tyłu i wyglądało jak naklejona wstążka)
      if (poraP(kL63_)) await oddechKroku(); if (o.kosmyki && Math.abs(q[0]) < 0.0085 && q[1] > 0.0 && q[2] > -0.045) {
        const bok = q[0] >= 0 ? 1 : -1, q0: V = [bok * (0.0007 + 0.0016 * r()), q[1], q[2]], r0 = norm(q0); if (poraP(kL60_)) await oddechKroku(); let pk = add(C, mul(r0, promienOpaski(R, q0) + 0.0008)), kier = norm(stycz([bok, 0, -0.45 - 0.3 * r()], r0)); const pp: V[] = [pk];
        if (poraP(kL61_)) await oddechKroku(); for (let i = 1; i <= 5; i++) { const q2 = sub(add(pk, kier, 0.0095), C), rq = norm(q2); pk = add(C, mul(rq, promienOpaski(R, q2) + 0.0016 + 0.0005 * i)); kier = norm(stycz(add(kier, [0, -0.05 * i, 0]), rq)); pp.push(pk); }
        if (poraP(kL62_)) await oddechKroku(); pasmoKarty(pp, ps.szer * szerL * 0.75, ps.kol, skv, 0.05, null, false, 0.014); // jasność jak pasma wierzchnie (przy skórze — ciemna łata na czubku)
      }
      // POWRÓT 1: obrys fryzury (boki i tył) gęściej kosmykami — mniej przerw między kartami na sylwetce (Gra B N10)
      if (poraP(kL66_)) await oddechKroku(); if (o.kosmyki && brzeg > 0.6 && r() < (0.35 + 0.4 * ss(0.3, 0.8, Math.abs(u[0]) + Math.max(0, -u[2]) * 0.6)) * (1 - ss(0.2, 0.55, u[2]))) { // 2.1.20: bez szerokich, płaskich kosmyków nad czołem — ich boki wchodziły w zakrzywione czoło (prostokątne schodki brzegu grzywki) // kosmyk: ta sama droga na większym odstępie, 2,4× szerszy — miękka masa nad nitkami
        const P0 = P.odstep; P.odstep = (P0 ?? 0.002) * 2.2;
        if (poraP(kL64_)) await oddechKroku(); const pk = sciezka(add(p, nn, 0.0012), u, { ...ps, seg: Math.max(2, Math.round(ps.seg * 0.8)) }, (0.45 + 0.55 * brzeg) * (0.9 + r() * 0.12), P.wiaz, kpD);
        P.odstep = P0; if (poraP(kL65_)) await oddechKroku(); pasmoKarty(pk, ps.szer * szerL * 2.4, ps.kol, skv, 0.2, null);
      }
    }
  }
  // grafika 4K, zbliżenie: pas czoła krótkich fryzur. Farba linii włosów zaczyna się niżej niż karty (przy maszynce o ok. 2 cm), więc między nimi zostawał blady,
  // gładki pasek — tu rosną krótkie włoski sadzone wprost na głowie, rzadsze i krótsze ku linii włosów, z tym samym układem kępek co reszta
  // upięte (kok, kucyk, warkocz): linia włosów z cienkich, coraz dłuższych włosków zaczesanych do tyłu — same szerokie pasma dawały równą „grzywkę” z zębów
  if (pora()) await oddechKroku(); const upiete = !!P.wiaz, pasC = upiete ? 0.085 : o.pasPrzod ?? 0;
  if (pora()) await oddechKroku(); if ((upiete ? o.linia4k : F && !F.loki && o.kosmykiWaskie) && pasC && o.czaszka4k && !o.opaska) { if (pora()) await oddechKroku(); waskie = true; if (pora()) await oddechKroku(); const AZ = upiete ? 180 : 58, A0 = upiete ? 66 : 34, A1 = upiete ? 80 : 56; // upięte: także kark — zaczesany w górę od linii włosów, bez podgolonego pasa
    if (pora()) await oddechKroku(); const kand: number[] = [], byl = new Set<number>(); if (pora()) await oddechKroku(); for (let t = 0; t < g.nSk; t++) { if (poraP(kL73_)) await oddechKroku();  const v = g.idx[t]; if (poraP(kL70_)) await oddechKroku(); if (byl.has(v)) continue; if (poraP(kL71_)) await oddechKroku(); byl.add(v); if (poraP(kL72_)) await oddechKroku(); if (upiete ? B[v * 3 + 1] > -0.1 : B[v * 3 + 2] > -0.03 && B[v * 3 + 1] > 0.015) kand.push(v); }
    if (pora()) await oddechKroku(); const kier = (az: number, el: number): V => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], naGlowie = (q: V): V => add(C, q, (upiete ? promienBezUszu(R, q) : promien(R, q)) + 0.0003), linie: number[] = upiete ? linieU : [];
    if (pora()) await oddechKroku(); if (!upiete) for (let i = 0; i <= AZ; i++) { if (poraP(kL77_)) await oddechKroku();  let a = upiete && i > 58 ? (i > 96 ? -0.98 : -0.35) : 0.1, b = i > 96 ? 0.2 : 1.25; if (poraP(kL75_)) await oddechKroku(); for (let k = 0; k < 12; k++) { const s2 = (a + b) / 2, q = naGlowie(kier((i * Math.PI) / 180, s2)); if (poraP(kL74_)) await oddechKroku(); if (o.maska(q[0], q[1], q[2]) > 0.5) b = s2; else a = s2; } if (poraP(kL76_)) await oddechKroku(); linie.push((a + b) / 2); }
    if (pora()) await oddechKroku(); for (let n = Math.round((upiete ? 84000 : 6800) * (pasC + 0.05)); n > 0 && kand.length; n--) { if (poraP(kL92_)) await oddechKroku();  const az = (r() - 0.5) * 2 * AZ * (Math.PI / 180), ia = Math.abs(az) * (180 / Math.PI), lin = linie[Math.min(AZ, Math.round(ia))], tyl = ia > 90, d = tyl ? pasC * ss(100, 112, ia) : pasC * (1 - (upiete ? 0.55 : 1) * ss(A0, A1, ia)) * (upiete ? 1 - ss(80, 88, ia) : 1); if (d < 0.02) continue;
      if (poraP(kL78_)) await oddechKroku(); const el = lin - d + r() * (d + (tyl ? 0.40 : upiete ? 0.22 : 0.05)), kq = kier(az, el), pj = naGlowie(kq), t2 = (el - (lin - d)) / Math.max(0.03, d), kj = kepka(pj); if (poraP(kL79_)) await oddechKroku(); if (r() > (upiete ? (tyl ? Math.pow(ss(-0.1, 1.45, t2 + (kj.jas - 0.5) * 0.7), 1.35) : Math.pow(ss(-0.2, 1.05, t2 + (kj.jas - 0.5) * 0.6), 1.15)) * (1 - 0.6 * (tyl ? ss(4.4, 5.6, t2) : ss(2.4, 3.6, t2))) : Math.pow(ss(0.02, 1.3, t2 + (kj.jas - 0.5) * 0.55), 1.7) /* włosy gęstnieją na ok. 14 mm, razem z farbą pod nimi: pełna gęstość już po 3 mm robiła na czole równą linię w ząbki */)) continue; if (poraP(kL80_)) await oddechKroku(); const pm = P.pasmo(sub(pj, C), kq, r); if (!pm) continue;
      if (poraP(kL81_)) await oddechKroku(); const nv = najblizszyZListy(kand, B, pj);
      dlK = 0; if (poraP(kL82_)) await oddechKroku(); jasK = 0.72 * kj.jas + 0.28 * r(); if (poraP(kL84_)) await oddechKroku(); { const rw = rowek(sub(pj, C)); if (poraP(kL83_)) await oddechKroku(); if (rw) jasK = 0.75 * rw.j + 0.25 * r(); } if (poraP(kL87_)) await oddechKroku(); if (upiete || !F) { const drP = sciezka(pj, kq, { ...pm, dl: (0.010 + 0.030 * Math.min(1.4, t2)) * (0.6 + 0.8 * r()), lift: 0.03 + 0.09 * r(), skret: 0, grawit: 0, seg: tyl ? 3 : 4, odst: 0.0004 + 0.0012 * Math.min(1, t2) }, 1, undefined, { kat: kj.kat * (1.5 + 1.6 * (1 - Math.min(1, t2 * 1.2))) + (r() - 0.5) * 0.3 * (1 - Math.min(1, t2)), v: stycz(sub(pj, kj.c), kq), sila: 0.1 }); if (poraP(kL85_)) await oddechKroku(); if (upD && przezUcho(drP)) { jasK = 0.5; continue; } if (poraP(kL86_)) await oddechKroku(); pasmoKarty(drP, (0.0007 + 0.0012 * Math.min(1, t2)) * (tyl ? 1.45 : 1), KOL.cienkie, nv, 0.02, null, false, 0, 1.16 /* nasada w szpic: tępe końce kart robiły na czole równe ząbki */); jasK = 0.5; continue; }
      if (poraP(kL88_)) await oddechKroku(); const maszynka = 1 - ss(0.007, 0.013, F.dl); if (poraP(kL89_)) await oddechKroku(); if (r() < maszynka * 1.15) { jasK = 0.5; continue; } /* maszynka: cały pas przy czole to włoski z farby (gęste, miękkie) — osobne karty wyglądały tam jak czarne kreski */
      if (poraP(kL90_)) await oddechKroku(); const doTylu = F.styl * (1 - ss(-0.1, 0.55, Math.cos(F.kat))), dl = Math.max(0.0028, Math.min(0.0095 + 0.016 * doTylu * Math.min(1, t2), F.dl * (0.4 + 0.45 * Math.min(1, t2)) * (0.75 + 0.5 * r())));
      if (poraP(kL91_)) await oddechKroku(); pasmoKarty(sciezka(pj, kq, { ...pm, dl, lift: 0.2 + 0.32 * r(), skret: 0, grawit: 0.04, seg: 2, odst: 0.0006 }, 1, undefined, { kat: kj.kat, v: stycz(sub(pj, kj.c), kq), sila: 0.15 }), Math.min(0.0032 - 0.0017 * maszynka, pm.szer * szerL * 0.55) * (0.26 + 0.74 * ss(0.35, 1.25, t2)) /* na brzegu jeden–dwa włosy */, KOL.cienkie, nv, 0.1, null, false, 0, 0.12); jasK = 0.5; }
  }
  // ——— afro: chmura drobnych sprężynek na kilku głębokościach i pod różnymi kątami (dawniej długie karty promieniami — „szczotka”) ———
  if (pora()) await oddechKroku(); if (afro4) { if (pora()) await oddechKroku(); los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl) ^ 0x2f6e2b1); if (pora()) await oddechKroku(); const L0 = (0.026 + 0.034 * r()) * (styl === "afroK" ? 1.4 : 1) * Math.min(1.4, o.dlugosc ?? 1), stoz = 0.25 + 0.55 * r(), blisko = lod > 0.9, ile = Math.round((blisko ? 1700 : lod > 0.5 ? 700 : 190) * Math.min(1, (o.gestosc ?? 1) > 1 ? 1 : 0.75 + 0.25 * (o.gestosc ?? 1)));
    if (pora()) await oddechKroku(); const przyUchu = (u: V): number => { const q = add(C, mul(u, 0.085)); return Math.hypot((Math.abs(q[0]) - 0.077) / 0.021, (q[1] + 0.011) / 0.042, (q[2] + 0.08) / 0.031); }; // przy uchu i na karku włosy krótsze
    if (pora()) await oddechKroku(); const dlA = (u: V, m: number) => L0 * (0.3 + 0.7 * ss(0.25, 0.95, m)) * (1 - stoz * ss(0.35, 0.85, Math.abs(u[0])) * (1 - ss(0.35, 0.8, u[1]))) * (1 - 0.8 * ss(-0.05, 0.5, -u[1])) * (0.25 + 0.75 * ss(1.0, 2.1, przyUchu(u)));
    if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const f1 = r() * 6.28, f2 = r() * 6.28; // zwarta masa drobnych loków; sprężynki niżej tylko na jej brzegu
      if (pora()) await oddechKroku(); masaLokow((u, m) => { const az = Math.atan2(u[0], u[2]), e = Math.asin(u[1]); return m < 0.1 ? 0 : dlA(u, 1) * Math.pow(ss(0.1, 0.95, m), 0.8) * 0.94 * (1 - 0.38 * ss(0.3, 0.9, u[2]) * (1 - ss(0.45, 0.95, u[1]))) * (1 + 0.05 * Math.sin(az * 3 + e * 4 + f1) + 0.035 * Math.sin(az * 7 - e * 6 + f2)); }, 0.52, blisko ? 9 : lod > 0.5 ? 5 : 3, blisko ? 64 : lod > 0.5 ? 40 : 26, blisko ? 30 : lod > 0.5 ? 18 : 12, -0.72); }
    if (pora()) await oddechKroku(); for (let k = 0, prob = 0; k < ile && prob < ile * 5; prob++) { if (poraP(kL97_)) await oddechKroku();  const y = -0.42 + 1.42 * r(), a = r() * 6.283, qq = Math.sqrt(Math.max(0, 1 - y * y)), u = norm([Math.cos(a) * qq, y, Math.sin(a) * qq]), p = add(C, mul(u, promienOpaski(R, u) + 0.0006)), m = o.maska(p[0], p[1], p[2]); if (poraP(kL93_)) await oddechKroku(); if (m < 0.25 || r() > 0.3 + m) continue; k++;
      if (poraP(kL94_)) await oddechKroku(); const L = dlA(u, m) * (1 - 0.38 * ss(0.3, 0.9, u[2]) * (1 - ss(0.45, 0.95, u[1]))), h = (blisko ? 0.62 : 0.72) + (blisko ? 0.42 : 0.30) * Math.pow(r(), 0.7), s0 = add(p, u, L * h * 0.82), bok = norm(stycz([r() - 0.5, r() - 0.5, r() - 0.5], u)), dl = (blisko ? 0.013 : 0.017) * (0.8 + 0.5 * r()), kier = norm(add(mul(u, 0.35 + 0.65 * r()), bok, 0.9)), os: V[] = [0, 0.34, 0.67, 1].map((t) => add(add(s0, kier, dl * t), u, -0.0025 * t * t)), sv = 0 /* karty modelu jadą z kością głowy, nie z wierzchołkiem skóry */;
      if (poraP(kL95_)) await oddechKroku(); jasK = 0.25 + 0.6 * r(); dlK = 0.0075 + 0.016 * (1 - h); waskie = true; if (poraP(kL96_)) await oddechKroku(); pasmoKarty(skrecPasmo(os, (blisko ? 0.0015 : 0.0022) + 0.0008 * r(), (blisko ? 0.0050 : 0.0082) + 0.0018 * r(), r() * 6.283, blisko ? 7 : 4, blisko ? 6 : 5), blisko ? 0.0021 : lod > 0.5 ? 0.0026 : 0.0036, KOL.cienkie, sv, 0, null, false, 0.022 * h); }
    if (pora()) await oddechKroku(); jasK = 0.5; }
  // ——— dredy i warkoczyki: bryły 3D (rurki z fakturą splotu), nie płaskie karty ———
  if (pora()) await oddechKroku(); if (styl === "dredy" || styl === "warkoczyki") { if (pora()) await oddechKroku(); los1 = los(Math.floor(o.ziarno * 1e6) ^ hashStylu(styl) ^ 0x2f6e2b1); // ten sam ciąg losowy na każdym planie: długość i układ dredów nie zależą od liczby trójkątów głowy
    if (pora()) await oddechKroku(); const nB = lod > 0.6 ? 7 : 5, rurka = (pts: V[], pr: (t: number) => number, kol: number, uS: number, uR: number, vS: number, skv: number, jas: number, splaszcz = 1, splot = 0) => { // przekrój okrągły (splaszcz < 1 — przytulony do skóry), faktura odbita na pół obwodu
      const n = pts.length, st = pos.length / 3; if (n < 2) return; let bok: V | null = null; const dlO = len(sub(pts[1], pts[0]));
      for (let i = 0; i < n; i++) { const p = pts[i], d = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), rad = norm(sub(p, C)); let e = sub(rad, mul(d, dot(rad, d))); if (len(e) < 0.05) e = bok ? sub(bok, mul(d, dot(bok, d))) : cross(d, [1, 0, 0]); e = norm(e); bok = e; const f = cross(d, e), t = i / (n - 1), R0 = pr(t) * (i === n - 1 ? 0.35 : 1), faza = splot ? (i * dlO) / splot : 0;
        for (let k = 0; k <= nB; k++) { const a = (k / nB) * 6.283, ca = Math.cos(a), sa = Math.sin(a), w = splot ? 1 + 0.17 * Math.sin(faza * 6.283 + (sa > 0 ? 0 : 3.1416)) * Math.min(1, Math.abs(sa) * 1.6) + 0.10 * Math.cos(faza * 12.566) * Math.max(0, ca) : 1, q = add(add(p, e, ca * R0 * splaszcz * w), f, sa * R0 * w), nq = norm(add(add(mul(e, ca / splaszcz), f, sa), rad, 0.25)), tr = Math.abs(((k / nB) * 2) % 2 - 1);
          pos.push(q[0], q[1], q[2]); nn3.push(nq[0], nq[1], nq[2]); uv.push((kol + uS + (tr - 0.5) * uR) / KOLUMNY, 1 - ((t * vS) % 1)); dist.push(0.004 + 0.018 * Math.min(1, t * 2)); tan.push(d[0], d[1], d[2]); sk.push(skv); tt.push(t); jj.push(jas); dd.push(0.03); } }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < nB; k++) { const a = st + i * (nB + 1) + k, b = a + 1, c = a + nB + 1, e = c + 1; ind.push(a, c, b, b, c, e); } };
    if (pora()) await oddechKroku(); const skora = (u: V, h: number): V => add(C, mul(u, (o.czaszka4k ? promienOpaski(R, u) : promien(R, u)) + h)), l0 = r();
    if (pora()) await oddechKroku(); if (styl === "warkoczyki") { // rzędy od linii włosów po kark, dalej krótkie albo dłuższe końce
      if (pora()) await oddechKroku(); const n = 10 + Math.floor(l0 * 6), A = norm([0, 0.10, 1]), G = norm(sub([0, 1, 0], mul(A, A[1]))), grub = 0.0054 - 0.00008 * n + 0.0004 * r(), ogon = r() < 0.3 ? 0 : 0.03 + 0.11 * r(), kosy = (r() - 0.5) * 0.5, IL = lod > 0.6 ? 104 : 26, PS = 0.0088;
      if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL104_)) await oddechKroku();  const fi = ((i / (n - 1)) * 2 - 1) * 1.30, os = norm(add(mul(G, Math.cos(fi)), [1, 0, 0], Math.sin(fi))), pts: V[] = []; let puste = 0; // południk od czoła po potylicę, z tyłu opada na kark
        if (poraP(kL99_)) await oddechKroku(); for (let k = 0; k <= IL; k++) { const t = 0.05 + (k / IL) * 0.90, a = t * Math.PI, kr = 0.62 * ss(0.42, 1, t), u0 = norm(add(add(mul(A, Math.cos(a)), os, Math.sin(a)), [1, 0, 0], kosy * Math.sin(a) * ss(0.2, 0.8, t))), u: V = [u0[0], u0[1] * Math.cos(kr) + u0[2] * Math.sin(kr), u0[2] * Math.cos(kr) - u0[1] * Math.sin(kr)], p = skora(u, grub * 0.38), m = o.maska(p[0], p[1], p[2]);
          if (m < 0.45) { if (pts.length) puste++; if (puste * (90 / IL) > 6) break; continue; } puste = 0; if (poraP(kL98_)) await oddechKroku(); pts.push(p); }
        if (pts.length < IL * 0.4) continue; if (poraP(kL100_)) await oddechKroku(); const sv = najblizszy(g, pts[2]), jas = 0.35 + 0.3 * r(), dlR = pts.length * len(sub(pts[1], pts[0]));
        if (poraP(kL101_)) await oddechKroku(); rurka(pts, (t) => grub * (0.5 + 0.5 * ss(0, 0.10, t)), KOL.warkocz, 0.5, 0.4, dlR / 0.11, sv, jas, 0.74, lod > 0.6 ? PS : 0);
        if (poraP(kL103_)) await oddechKroku(); if (ogon && pts[pts.length - 1][2] < -0.13) { const k0 = pts[pts.length - 1], D = ogon * (0.8 + 0.4 * r()), tl = sciezka(k0, norm(sub(k0, C)), { dl: D, seg: lod > 0.6 ? Math.round(D / 0.0026) : 5, szer: 0, kol: 0, lift: 0.1, skret: 0, czest: 1, grawit: 1.6 }, 1); if (poraP(kL102_)) await oddechKroku(); rurka(tl, (t) => grub * 0.84 * (1 - 0.3 * t), KOL.warkocz, 0.5, 0.4, D / 0.11, sv, jas, 1, lod > 0.6 ? PS : 0); } }
    } else { // dredy: korzenie co ok. 15 mm, każdy inny; krótsze odstają, dłuższe opadają na boki i kark
      if (pora()) await oddechKroku(); const dlD = 0.055 + 0.17 * l0 * l0, prD = 0.0034 + 0.0014 * r(), K: V[] = [], odl = 0.0125 + prD, kier = (r() - 0.5) * 0.7;
      if (pora()) await oddechKroku(); for (let k = 0; k < 1400 && K.length < 110; k++) { if (poraP(kL107_)) await oddechKroku();  const y = -0.35 + 1.35 * r(), a = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - y * y)), u = norm([Math.cos(a) * q, y, Math.sin(a) * q]), p = skora(u, 0.0008); if (poraP(kL105_)) await oddechKroku(); if (o.maska(p[0], p[1], p[2]) < 0.62 || K.some((e) => len(sub(e, p)) < odl)) continue; if (poraP(kL106_)) await oddechKroku(); K.push(p); }
      if (pora()) await oddechKroku(); for (const p of K) { if (poraP(kL112_)) await oddechKroku();  const u = norm(sub(p, C)), dl = dlD * (0.72 + 0.5 * r()) * (1 - 0.25 * ss(0.3, 0.9, u[2])), sv = najblizszy(g, p), krot = 1 - ss(0.06, 0.12, dl), P0 = P.odstep; if (poraP(kL108_)) await oddechKroku(); P.odstep = prD * 1.05 + 0.003 * r();
        if (poraP(kL109_)) await oddechKroku(); const drS = sciezka(p, norm(add(u, [kier, 0, 0], 0.4)), { dl, seg: Math.max(4, Math.round(20 * Math.min(1, 0.4 + dl / 0.15))), szer: 0, kol: 0, lift: 0.55 + 0.25 * krot, skret: 0.0016 + 0.0018 * r(), czest: 1.5 + r(), grawit: 0.9 - 0.65 * krot }, 1), coK = lod > 0.9 ? 1 : lod > 0.5 ? 2 : 3, pts = drS.filter((_, i) => i % coK === 0 || i === drS.length - 1); P.odstep = P0; // ten sam kształt dreda na każdym planie — dalej tylko mniej odcinków
        if (poraP(kL110_)) await oddechKroku(); const f1 = r() * 6.28, f2 = r() * 6.28; if (poraP(kL111_)) await oddechKroku(); rurka(pts, (t) => prD * (0.86 + 0.12 * Math.sin(t * dl * 420 + f1) + 0.10 * Math.sin(t * dl * 730 + f2)) * (1 - 0.30 * t), KOL.dred, 0.5, 0.44 /* pół kolumny atlasu na pół obwodu: widać włókna, nie gładką rurkę */, dl / 0.16, sv, 0.25 + 0.5 * r()); }
    }
  }
  if (pora()) await oddechKroku(); if (upD && o.linia4k && !o.opaska) { // upięte: pasma tuż nad małżowiną i za nią — bez nich nad uchem zostawał trójkąt gołej skóry między włosami idącymi od skroni i od karku
    if (pora()) await oddechKroku(); const [uy, uz, ur, ug] = g.obrysUcha ?? [-0.011, -0.08, 0.042, 0.031]; if (pora()) await oddechKroku(); for (const s of [-1, 1]) { if (poraP(kL118_)) await oddechKroku(); for (let k = 0; k < 150; k++) { const fi = zwE > 0.1 ? 0.1 + 2.9 * r() : 1.25 + 1.75 * r() /* gumka nisko: tylko za uchem */, ro = 1.08 + 0.55 * r(), kq = norm(sub([s * 0.076, uy + ur * ro * Math.sin(fi), uz + ug * ro * Math.cos(fi)], C)), p = add(C, mul(kq, promienBezUszu(R, kq) + 0.0003)); if (poraP(kL113_)) await oddechKroku(); const rw = rowek(kq); if (poraP(kL114_)) await oddechKroku(); jasK = rw ? 0.75 * rw.j + 0.25 * r() : 0.5; dlK = 0;
      if (poraP(kL115_)) await oddechKroku(); const dr = sciezka(p, kq, { dl: 0.09 + 0.12 * r(), seg: 11, szer: 0.004, kol: KOL.cienkie, lift: 0.03, skret: 0.0002, czest: 1, grawit: 0, odst: 0.0003 + 0.0022 * (rw?.h ?? 0.5) }, 1, P.wiaz); if (poraP(kL116_)) await oddechKroku(); if (przezUcho(dr)) continue;
      if (poraP(kL117_)) await oddechKroku(); pasmoKarty(dr, 0.0022 + 0.0022 * r(), KOL.cienkie, najblizszy(g, p), 0.05, null, false, 0, 1.1); } }
    // pojedyncze włosy, które wyszły spod gumki: łuk kilka milimetrów nad resztą — zarys głowy nie jest gładką kopułą czepka
    if (pora()) await oddechKroku(); if (lod > 0.6) for (let k = 0, pr = 0; k < 80 && pr < 600; pr++) { if (poraP(kL125_)) await oddechKroku();  const y = 0.12 + 0.88 * r(), a = r() * 6.283, qq = Math.sqrt(Math.max(0, 1 - y * y)), kq = norm([Math.cos(a) * qq, y, Math.sin(a) * qq]), p = add(C, mul(kq, promienBezUszu(R, kq) + 0.003)); if (poraP(kL119_)) await oddechKroku(); if (o.maska(p[0], p[1], p[2]) < 0.8 || len(sub(p, P.wiaz!)) < 0.05) continue; k++;
      if (poraP(kL120_)) await oddechKroku(); const d0 = P.pole(sub(p, C), kq, 0, sub(p, C)), bok = norm(cross(kq, d0)), L = 0.022 + 0.040 * r(), h = L * (0.05 + 0.11 * r()), sk0 = (r() - 0.5) * 0.7, os: V[] = []; if (poraP(kL122_)) await oddechKroku(); for (let i = 0; i <= 6; i++) { const t = i / 6, w = add(p, add(mul(d0, L * t), bok, L * sk0 * t * t)), q = sub(w, C), rm = promienBezUszu(R, q) + 0.003 + h * Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.9 + 0.002 * t; if (poraP(kL121_)) await oddechKroku(); os.push(add(C, mul(norm(q), rm))); }
      if (poraP(kL123_)) await oddechKroku(); jasK = 0.42 + 0.2 * r(); if (poraP(kL124_)) await oddechKroku(); pasmoKarty(os, 0.0006 + 0.0004 * r(), KOL.cienkie, najblizszy(g, p), 0.2, null, false, 0, 1.0); }
    if (pora()) await oddechKroku(); jasK = 0.5; }
  if (pora()) await oddechKroku(); const skT = najblizszy(g, P.wiaz ?? C);
  // ——— ogon (kucyk, warkocz) ———
  if (pora()) await oddechKroku(); if (P.wiaz && P.ogon) {
    if (pora()) await oddechKroku(); const O = P.ogon, T = P.wiaz;
    if (pora()) await oddechKroku(); if (O.warkocz) { // warkocz: 3 pasma przeplatane (fazy co 120°), każde z 2 kart na krzyż, zwężające się ku dołowi
      if (pora()) await oddechKroku(); for (let s = 0; s < 3; s++) for (let w = 0; w < 5; w++) { // każde z trzech pasem to kilka splotów obok siebie — pełny, okrągły warkocz
        const pts: V[] = []; const n = 20, fw = (w / 5) * 6.283, gr = 0.0042;
        if (poraP(kL126_)) await oddechKroku(); for (let i = 0; i <= n; i++) { const t = i / n, a = s * 2.094 + t * O.czest, zw = (1 - 0.45 * t) * Math.min(1, 0.55 + t * 3);
          let p: V = add(T, [(Math.sin(a) * O.rozrzut * 1.25 + Math.cos(fw) * gr) * zw, -t * O.dl + Math.sin(fw) * gr * 0.5, (Math.sin(a * 2) * O.rozrzut * 0.6 + Math.sin(fw) * gr) * zw - 0.006 - t * 0.02]);
          p = wypchnij(R, p, 0.012); pts.push(p); }
        if (poraP(kL127_)) await oddechKroku(); pasmoKarty(pts, O.szer * 0.62, O.kol, skT, 0, null, true);
      }
    } else {
      if (pora()) await oddechKroku(); const n = Math.round(O.n * (o.czaszka4k ? 1.5 : 1) * lod);
      if (pora()) await oddechKroku(); for (let s = 0; s < n; s++) { if (poraP(kL138_)) await oddechKroku(); 
        const a = r() * 6.283, rr = Math.sqrt(r()) * O.rozrzut; if (poraP(kL128_)) await oddechKroku(); const start: V = add(T, o.czaszka4k ? [Math.cos(a) * rr * 0.7, Math.sin(a * 2.3) * 0.004, -0.004 + Math.sin(a) * rr * 0.7] : [Math.cos(a) * rr, Math.sin(a) * rr * 0.6, -0.004]);
        const pts: V[] = [start]; let p = start; const seg = 10; if (poraP(kL129_)) await oddechKroku(); const dlS = O.dl * (0.75 + r() * 0.35); if (poraP(kL130_)) await oddechKroku(); const faza = r() * 6.28;
        if (poraP(kL134_)) await oddechKroku(); for (let i = 1; i <= seg; i++) { const t = i / seg;
          if (poraP(kL131_)) await oddechKroku(); p = add(p, norm([Math.cos(a) * 0.12 * t + Math.sin(faza + t * O.czest * 6.28) * 0.05, -1, -0.25 + t * 0.15]), dlS / seg);
          if (poraP(kL132_)) await oddechKroku(); p = wypchnij(R, p, 0.006 + t * 0.006); if (poraP(kL133_)) await oddechKroku(); pts.push(p); }
        if (poraP(kL135_)) await oddechKroku(); jasK = r(); if (poraP(kL136_)) await oddechKroku(); const kat = r() * 3.1416; if (poraP(kL137_)) await oddechKroku(); pasmoKarty(pts, O.szer * (o.czaszka4k ? Math.max(1.1, szerL * 1.7) : szerL), O.kol, skT, 0, o.czaszka4k ? [Math.cos(kat), 0, Math.sin(kat)] : [0, 0, 1]); // kitka pełna z każdej strony
      }
    }
  }
  // ——— kok ———
  if (pora()) await oddechKroku(); if (P.kok && upD && up1 && up2) { // postać 4K: włosy nawinięte wokół gumki. WZÓR (te same zdjęcia): spłaszczona kula 4,5–6,5 cm z kilku splotów, pełna w środku, z krótkimi końcami sterczącymi na boki — dawniej pusty „kłębek z drutu”
    if (pora()) await oddechKroku(); const K = P.kok, r2 = K.r * (0.9 + 0.3 * zwL()), hW = r2 * (0.66 + 0.16 * zwL()), sr = add(P.wiaz!, upD, hW * 0.72), kr = zwL() < 0.5 ? 1 : -1, bl = lod > 0.6, naK = (a: number, w: number, h: number): V => { const cw = Math.cos(w), sw = Math.sin(w); return add(add(add(sr, up1, Math.cos(a) * cw * r2 * h), up2, Math.sin(a) * cw * r2 * h), upD, sw * hW * h); }; // a — wokół osi, w — szerokość (−π/2 przy głowie … π/2 na wierzchu)
    if (pora()) await oddechKroku(); const luk = (a0: number, dl: number, w0: number, w1: number, h0: number, h1: number, szer: number, n: number) => { const pts: V[] = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(naK(a0 + kr * dl * t, w0 + (w1 - w0) * t, h0 + (h1 - h0) * t)); } const sW = naK(a0 + kr * dl * 0.5, (w0 + w1) / 2, 1); pasmoKarty(pts, szer, KOL.pasma, skT, 0, norm(sub(sW, sr)), false, 0.004); };
    if (pora()) await oddechKroku(); for (let w = -1.1; w < 1.45; w += bl ? 0.30 : 0.42) for (let k = 0; k < 3; k++) { jasK = 0.12 + 0.12 * r(); if (poraP(kL139_)) await oddechKroku(); luk((k / 3) * 6.283 + w * 2, 2.6, w, w, 0.84, 0.84, r2 * 0.52, bl ? 8 : 5); } // rdzeń: ciemny, bez prześwitów
    if (pora()) await oddechKroku(); const splotow = 3 + Math.floor(zwL() * 2.99); // sploty: grube pasma schodzące spiralą od wierzchu do podstawy, między nimi ciemniejsze rowki
    if (pora()) await oddechKroku(); for (let q = 0; q < splotow; q++) { if (poraP(kL143_)) await oddechKroku();  const f = (q / splotow) * 6.283 + zwL(), ile = Math.round((bl ? 26 : 11) * (0.9 + 0.2 * r())); if (poraP(kL142_)) await oddechKroku(); for (let k = 0; k < ile; k++) { const x = (k + 0.5) / ile - 0.5, gar = 1 - 4 * x * x, w0 = 1.30 + 0.25 * r(), w1 = -0.75 - 0.35 * r(); if (poraP(kL140_)) await oddechKroku(); jasK = 0.22 + 0.55 * gar + 0.2 * r(); if (poraP(kL141_)) await oddechKroku(); luk(f + x * (5.6 / splotow) + 0.25 * r(), 3.4 + 1.2 * r(), w0, w1, 0.93 + 0.10 * gar, 0.95 + 0.11 * gar, (bl ? 0.0042 : 0.0085) * (0.8 + 0.4 * r()), bl ? 12 : 7); } }
    if (pora()) await oddechKroku(); for (let k = Math.round((bl ? 16 : 6) * (0.6 + 0.8 * zwL())); k > 0; k--) { const a = r() * 6.283, w = -0.3 + 1.2 * r(), p0 = naK(a, w, 0.95), kier = norm(add(sub(p0, sr), add(mul(up1, (r() - 0.5) * 0.03), up2, (r() - 0.5) * 0.03))), dl = 0.012 + 0.020 * r() * r(), bok = norm(cross(kier, upD)); if (poraP(kL144_)) await oddechKroku(); jasK = 0.5 + 0.5 * r(); if (poraP(kL145_)) await oddechKroku(); pasmoKarty([0, 0.33, 0.66, 1].map((t) => add(add(add(p0, kier, dl * t), bok, dl * 0.5 * t * t * kr), GORA, -0.35 * dl * t * t)), 0.0028 + 0.002 * r(), KOL.cienkie, skT, 0.35, null, false, 0.006); } if (pora()) await oddechKroku(); jasK = 0.5; // krótkie końce wystające z koka
  } else if (P.kok) {
    if (pora()) await oddechKroku(); const K = P.kok; if (pora()) await oddechKroku(); const n = Math.round(K.n * lod);
    if (pora()) await oddechKroku(); for (let s = 0; s < n; s++) { if (poraP(kL151_)) await oddechKroku(); 
      const osA = norm([r() - 0.5, r() - 0.5, r() - 0.5]); if (poraP(kL146_)) await oddechKroku(); const e1 = norm(cross(osA, Math.abs(osA[1]) < 0.9 ? GORA : [1, 0, 0])), e2 = cross(osA, e1);
      if (poraP(kL147_)) await oddechKroku(); const rr = K.r * (0.75 + r() * 0.35), a0 = r() * 6.283, luk = 2.2 + r() * 1.6; const pts: V[] = [];
      if (poraP(kL149_)) await oddechKroku(); for (let i = 0; i <= 10; i++) { const a = a0 + luk * i / 10; if (poraP(kL148_)) await oddechKroku(); pts.push(add(add(K.srodek, e1, Math.cos(a) * rr), e2, Math.sin(a) * rr)); }
      if (poraP(kL150_)) await oddechKroku(); pasmoKarty(pts, 0.012 * szerL, KOL.pasma, skT, 0, osA);
    }
  }
  if (pora()) await oddechKroku(); if (o.opaska) for (let i = 0; i < pos.length; i += 3) { if (poraP(kL152_)) await oddechKroku();  // 2.1.13: pod opaską — włosy dociśnięte, wychodzą spod materiału
    const q: V = [pos[i] - C[0], pos[i + 1] - C[1], pos[i + 2] - C[2]], rr = len(q), lim = limitPodOpaska(R, q);
    if (rr > lim) { pos[i] = C[0] + q[0] * lim / rr; pos[i + 1] = C[1] + q[1] * lim / rr; pos[i + 2] = C[2] + q[2] * lim / rr; }
  }
  if (pora()) await oddechKroku(); const nV = pos.length / 3;
  if (pora()) await oddechKroku(); return { nV, base: Float32Array.from(pos), uv: Float32Array.from(uv), idx: nV > 65535 ? Uint32Array.from(ind) : Uint16Array.from(ind), sk: Uint16Array.from(sk), dist: Float32Array.from(dist), tan: Float32Array.from(tan), t: Float32Array.from(tt), ...(F || bryly || afro4 || o.kosmyki || upD ? { jas: Float32Array.from(jj), ...(F || bryly || afro4 ? { dlP: Float32Array.from(dd) } : {}) } : {}), ...(bryly ? { nor: Float32Array.from(nn3) } : {}) };
}

/** Loki z bliska: pasmo owinięte wokół swojej drogi — promień R [m] rośnie od nasady, skok zwoju [m], faza; ok. 7 odcinków na zwój. */
function skrecPasmo(pts: V[], R: number, skok: number, faza: number, naZwoj = 7, min = 6): V[] {
  const dl: number[] = [0]; for (let i = 1; i < pts.length; i++) dl.push(dl[i - 1] + len(sub(pts[i], pts[i - 1]))); const L = dl[dl.length - 1]; if (L < skok * 0.6) return pts;
  const n = Math.min(30, Math.max(min, Math.round((L / skok) * naZwoj))), w: V[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = (L * i) / n; while (k < pts.length - 2 && dl[k + 1] < s) k++; const t = (s - dl[k]) / Math.max(1e-6, dl[k + 1] - dl[k]), p = add(mul(pts[k], 1 - t), pts[k + 1], t), d = norm(sub(pts[k + 1], pts[k]));
    let e1 = cross(d, norm(sub(p, C))); if (len(e1) < 1e-3) e1 = cross(d, GORA); e1 = norm(e1); const e2 = cross(d, e1), a = faza + (s / skok) * 6.283, Rs = R * ss(0, 0.35, i / n) * (1 - 0.25 * (i / n)); w.push(add(add(p, e1, Math.cos(a) * Rs), e2, Math.sin(a) * Rs)); }
  return w;
}
/** Odległość punktu od odcinka a→b (m). */
function odlOdOdcinka(c: V, a: V, b: V): number {
  const ab = sub(b, a), l2 = dot(ab, ab); const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(c, a), ab) / l2)) : 0;
  return len(sub(c, add(a, ab, t)));
}
function najblizszy(g: GlowaKart, p: V): number {
  return najblizszyGlowy(g, p);
}
function hashStylu(s: string): number { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; }

// ——— 2.1.13: opaska na włosy — JEDEN pas w układzie głowy portretu (farba w shaderze skóry twarz3d, siatka materiału na portrecie
// i w scenach przez wlosyModelu.przyczepDoGlowy, docisk kart włosów). Przód nad czołem (elewacja 0,52 rad), z tyłu niżej (0,12 rad). ———
export const OPASKA_GLOWY = { przod: 0.52, tyl: 0.12, pol: 0.07, docisk: 0.001, grub: 0.0032, rampa: 0.06 } as const;
/** Środek pasa opaski (elewacja, rad) dla azymutu (0 — przód). Ta sama krzywa co `mix(0.52, 0.12, smoothstep(0, π, az))` w shaderze. */
export function srodekOpaski(az: number): number { return OPASKA_GLOWY.przod + (OPASKA_GLOWY.tyl - OPASKA_GLOWY.przod) * ss(0, Math.PI, Math.abs(az)); }
// gładka powierzchnia pod opaską: mapa promieni poszerzona maksimum 3×3 i interpolowana dwuliniowo — ciągła (bez schodków
// koszy) i nigdy niżej niż skóra w danym koszu; ta sama dla docisku włosów i siatki opaski
let mapaOp: Float32Array | null = null, mapaOpZ: Float32Array | null = null;
function promienOpaski(R: Float32Array, q: V): number {
  if (mapaOpZ !== R) { const D = new Float32Array(NE * NA);
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let m = 0; for (let de = -1; de <= 1; de++) for (let da = -1; da <= 1; da++) { const ee = e + de; if (ee < 0 || ee >= NE) continue; m = Math.max(m, R[ee * NA + (a + da + NA) % NA]); } D[e * NA + a] = m; }
    mapaOp = D; mapaOpZ = R; }
  return probkaMapy(mapaOp!, q);
}
// ——— sesja 5 (agent F): DOKŁADNA powierzchnia czaszki bez uszu pod opaską i czapką zimową ———
// Mapa zgrubna (40 × 80 koszy po 4,5°, maks. w koszu, wygładzenie z maksem, poszerzenie 3×3) leży z zasady NAD skórą: na
// zakrzywionej potylicy i skroniach o 5–8 mm (maks. z sąsiednich koszy), a z uszami w mapie nad skronią i za uchem o ~2 cm —
// opaska z tyłu i z boku stała obręczą nad głową, otok czapki odstawał jak kask. Teraz: gęsta mapa 1,5° (120 × 240) z punktów
// próbkowanych na trójkątach skóry (każdy kosz trafiony), bez małżowin (wUchu), puste kosze ze średniej sąsiadów; odczyt
// dwuliniowy. Ta sama mapa dla pasa opaski, docisku włosów pod nią (limitPodOpaska) i kopuły czapki — spójne, bez przebić.
const NE2 = 120, NA2 = 240;
const doklCzeka = new WeakMap<Float32Array, GlowaKart>(), mapyDokl = new WeakMap<Float32Array, Float32Array>(), doklPam = new WeakMap<Float32Array, Float32Array>();
function przygotujMape(R: Float32Array): void { const g = doklCzeka.get(R); if (!g || mapyDokl.has(R)) return; mapyDokl.set(R, mapaDokladna(g)); doklCzeka.delete(R); }
/** przygotujMape w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function przygotujMapeKroki(R: Float32Array): Promise<void> { const g = doklCzeka.get(R); if (pora()) await oddechKroku(); if (!g || mapyDokl.has(R)) return; if (pora()) await oddechKroku(); mapyDokl.set(R, (await mapaDokladnaKroki(g))); if (pora()) await oddechKroku(); doklCzeka.delete(R); }
function mapaDokladna(g: GlowaKart): Float32Array {
  const z = doklPam.get(g.base); if (z) return z;
  const D = new Float32Array(NE2 * NA2), B = g.base, n = 5, p: V = [0, 0, 0];
  const wpisz = (x: number, y: number, zz: number) => { if (y < -0.13 || (!g.ucho && wUchu(x, y, zz))) return; const qx = x - C[0], qy = y - C[1], qz = zz - C[2], r = Math.hypot(qx, qy, qz); if (r < 1e-5) return;
    const e = Math.min(NE2 - 1, Math.max(0, Math.floor((Math.asin(Math.max(-1, Math.min(1, qy / r))) + Math.PI / 2) / Math.PI * NE2))), a = Math.min(NA2 - 1, Math.max(0, Math.floor((Math.atan2(qx, qz) + Math.PI) / (2 * Math.PI) * NA2)));
    const k = e * NA2 + a; if (r > D[k]) D[k] = r; };
  for (let t = 0; t + 2 < g.nSk; t += 3) { const i0 = g.idx[t] * 3, i1 = g.idx[t + 1] * 3, i2 = g.idx[t + 2] * 3; if (g.ucho && g.ucho[g.idx[t]] + g.ucho[g.idx[t + 1]] + g.ucho[g.idx[t + 2]] > 0) continue; /* także trójkąty u nasady ucha: jeden ich róg leży na małżowinie i przy dużych uszach wypychał pasma na zewnątrz jak kolce */
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const a = u / n, b = v / n, c = 1 - a - b;
      for (let j = 0; j < 3; j++) p[j] = B[i0 + j] * a + B[i1 + j] * b + B[i2 + j] * c; wpisz(p[0], p[1], p[2]); } }
  for (let it = 0; it < 80; it++) { const S = D.slice(); let puste = 0; // puste kosze (także całe miejsce po uchu) — średnia niepustych sąsiadów; przy 12 krokach środek zostawał z promieniem 10 cm i pasma tworzyły pętle przy skroni
    for (let e = 0; e < NE2; e++) for (let a = 0; a < NA2; a++) { const k = e * NA2 + a; if (S[k] > 0) continue; let s = 0, m = 0;
      for (const [de, da] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = e + de; if (ee < 0 || ee >= NE2) continue; const w = S[ee * NA2 + (a + da + NA2) % NA2]; if (w > 0) { s += w; m++; } }
      if (m) D[k] = s / m; else puste++; }
    if (!puste) break; }
  for (let k = 0; k < D.length; k++) if (!(D[k] > 0)) D[k] = 0.1;
  doklPam.set(g.base, D); return D;
}
/** mapaDokladna w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function mapaDokladnaKroki(g: GlowaKart): Promise<Float32Array> {
  const z = doklPam.get(g.base); if (pora()) await oddechKroku(); if (z) return z;
  if (pora()) await oddechKroku(); const D = new Float32Array(NE2 * NA2), B = g.base, n = 5, p: V = [0, 0, 0];
  if (pora()) await oddechKroku(); const wpisz = (x: number, y: number, zz: number) => { if (y < -0.13 || (!g.ucho && wUchu(x, y, zz))) return; const qx = x - C[0], qy = y - C[1], qz = zz - C[2], r = Math.hypot(qx, qy, qz); if (r < 1e-5) return;
    const e = Math.min(NE2 - 1, Math.max(0, Math.floor((Math.asin(Math.max(-1, Math.min(1, qy / r))) + Math.PI / 2) / Math.PI * NE2))), a = Math.min(NA2 - 1, Math.max(0, Math.floor((Math.atan2(qx, qz) + Math.PI) / (2 * Math.PI) * NA2)));
    const k = e * NA2 + a; if (r > D[k]) D[k] = r; };
  if (pora()) await oddechKroku(); for (let t = 0; t + 2 < g.nSk; t += 3) { if (poraP(kL156_)) await oddechKroku();  const i0 = g.idx[t] * 3, i1 = g.idx[t + 1] * 3, i2 = g.idx[t + 2] * 3; if (g.ucho && g.ucho[g.idx[t]] + g.ucho[g.idx[t + 1]] + g.ucho[g.idx[t + 2]] > 0) continue; /* także trójkąty u nasady ucha: jeden ich róg leży na małżowinie i przy dużych uszach wypychał pasma na zewnątrz jak kolce */
    if (poraP(kL155_)) await oddechKroku(); for (let u = 0; u <= n; u++) { if (poraP(kL154_)) await oddechKroku(); for (let v = 0; v <= n - u; v++) { if (poraP(kL153_)) await oddechKroku();  const a = u / n, b = v / n, c = 1 - a - b;
      for (let j = 0; j < 3; j++) p[j] = B[i0 + j] * a + B[i1 + j] * b + B[i2 + j] * c; wpisz(p[0], p[1], p[2]); } } }
  if (pora()) await oddechKroku(); for (let it = 0; it < 80; it++) { if (poraP(kL160_)) await oddechKroku();  const S = D.slice(); let puste = 0; // puste kosze (także całe miejsce po uchu) — średnia niepustych sąsiadów; przy 12 krokach środek zostawał z promieniem 10 cm i pasma tworzyły pętle przy skroni
    if (poraP(kL159_)) await oddechKroku(); for (let e = 0; e < NE2; e++) { if (poraP(kL158_)) await oddechKroku(); for (let a = 0; a < NA2; a++) { if (poraP(kL157_)) await oddechKroku();  const k = e * NA2 + a; if (S[k] > 0) continue; let s = 0, m = 0;
      for (const [de, da] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = e + de; if (ee < 0 || ee >= NE2) continue; const w = S[ee * NA2 + (a + da + NA2) % NA2]; if (w > 0) { s += w; m++; } }
      if (m) D[k] = s / m; else puste++; } }
    if (!puste) break; }
  if (pora()) await oddechKroku(); for (let k = 0; k < D.length; k++) { if (poraP(kL161_)) await oddechKroku(); if (!(D[k] > 0)) D[k] = 0.1; }
  if (pora()) await oddechKroku(); doklPam.set(g.base, D); if (pora()) await oddechKroku(); return D;
}
/** Odczyt dwuliniowy mapy NE2 × NA2 w kierunku q. */
function probkaDokl(D: Float32Array, q: V): number {
  const r = len(q) || 1, el = Math.asin(Math.max(-1, Math.min(1, q[1] / r))), az = Math.atan2(q[0], q[2]);
  const fe = Math.max(0, Math.min(NE2 - 1.001, (el + Math.PI / 2) / Math.PI * NE2 - 0.5)), fa = (az + Math.PI) / (2 * Math.PI) * NA2 - 0.5;
  const e0 = Math.floor(fe), te = fe - e0, a0 = Math.floor(fa), ta = fa - a0, A0 = (a0 + NA2) % NA2, A1 = (a0 + 1 + NA2) % NA2, e1 = Math.min(NE2 - 1, e0 + 1);
  return (D[e0 * NA2 + A0] * (1 - ta) + D[e0 * NA2 + A1] * ta) * (1 - te) + (D[e1 * NA2 + A0] * (1 - ta) + D[e1 * NA2 + A1] * ta) * te;
}
/** Promień skóry czaszki bez uszu (dokładny) w kierunku q — pas opaski, docisk włosów pod nią, kopuła czapki zimowej. */
function promienBezUszu(R: Float32Array, q: V): number { let D = mapyDokl.get(R); if (!D) { const gD = doklCzeka.get(R); if (gD) { D = mapaDokladna(gD); mapyDokl.set(R, D); doklCzeka.delete(R); } } return D ? probkaDokl(D, q) : promienOpaski(R, q); }
/** Ta sama powierzchnia w siatce zgrubnej (NE × NA, środki koszy) — mapa kopuły czapki. */
function mapaBezUszu(R: Float32Array): Float32Array {
  const M = new Float32Array(NE * NA);
  for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { const el = (e + 0.5) / NE * Math.PI - Math.PI / 2, az = (a + 0.5) / NA * 2 * Math.PI - Math.PI;
    M[e * NA + a] = promienBezUszu(R, [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]); }
  return M;
}
/** Odczyt mapy (elewacja × azymut) w kierunku q — interpolacja dwuliniowa (ciągła, bez schodków koszy). */
function probkaMapy(D: Float32Array, q: V): number {
  const r = len(q) || 1, el = Math.asin(Math.max(-1, Math.min(1, q[1] / r))), az = Math.atan2(q[0], q[2]);
  const fe = Math.max(0, Math.min(NE - 1.001, (el + Math.PI / 2) / Math.PI * NE - 0.5)), fa = (az + Math.PI) / (2 * Math.PI) * NA - 0.5;
  const e0 = Math.floor(fe), te = fe - e0, a0 = Math.floor(fa), ta = fa - a0, A0 = (a0 + NA) % NA, A1 = (a0 + 1 + NA) % NA, e1 = Math.min(NE - 1, e0 + 1);
  return (D[e0 * NA + A0] * (1 - ta) + D[e0 * NA + A1] * ta) * (1 - te) + (D[e1 * NA + A0] * (1 - ta) + D[e1 * NA + A1] * ta) * te;
}
/** Maks. promień włosów (od środka czaszki) w kierunku q przy założonej opasce; Infinity — poza pasem i rampą wyjścia spod opaski. */
function limitPodOpaska(R: Float32Array, q: V): number {
  const r = len(q) || 1, e = Math.asin(Math.max(-1, Math.min(1, q[1] / r))), az = Math.atan2(q[0], q[2]);
  const d = Math.abs(e - srodekOpaski(az)) - OPASKA_GLOWY.pol; if (d > OPASKA_GLOWY.rampa) return Infinity;
  return promienBezUszu(R, q) + OPASKA_GLOWY.docisk + Math.max(0, d) / OPASKA_GLOWY.rampa * 0.03; // poza pasem włosy stopniowo odzyskują objętość
}
/** Docisk jednego punktu (współrzędne portretu) pod opaskę. */
export function dociskOpaski(g: GlowaKart, p: [number, number, number]): [number, number, number] {
  const R = mapaPromieni(g), q = sub(p, C), r = len(q), lim = limitPodOpaska(R, q);
  return r > lim ? add(C, mul(q, lim / r)) : p;
}
export interface SiatkaOpaskiGlowy { nV: number; base: Float32Array; uv: Float32Array; idx: Uint16Array; sk: Uint16Array; /** promień skóry pod wierzchołkiem (test) */ skora: Float32Array }
const pamOpaski = new WeakMap<Float32Array, Map<string, SiatkaOpaskiGlowy>>(); // sesja 5: osobno dla każdej głowy (portret, postać 4K)
/** Siatka opaski na włosy: pas materiału opinający czaszkę (promień z mapy skóry + docisk włosów + grubość materiału), brzegi
 *  zaokrąglone. Wierzchołki z najbliższym wierzchołkiem skóry (podąża za morfami jak karty włosów). Rodzaj: frotka szersza i grubsza. */
export function siatkaOpaskiGlowy(g: GlowaKart, rodzaj: "frotka" | "opaska" = "opaska", lod = 1): SiatkaOpaskiGlowy {
  const k = `${rodzaj}|${lod}`; let pg = pamOpaski.get(g.base); if (!pg) { pg = new Map(); pamOpaski.set(g.base, pg); } const z = pg.get(k); if (z) return z;
  const R = mapaPromieni(g), NAZ = lod < 0.6 ? 48 : 96, rzedy = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1];
  const pol = OPASKA_GLOWY.pol * (rodzaj === "frotka" ? 1 : 0.7), grub = OPASKA_GLOWY.grub * (rodzaj === "frotka" ? 1.3 : 0.6); // agent F: opaska cieńsza (1,9 mm), docisk 1 mm — pas przy skórze
  const pos: number[] = [], uv: number[] = [], sk: number[] = [], skora: number[] = [], ind: number[] = [];
  for (const [w, t] of rzedy.entries()) {
    const kier = Array.from({ length: NAZ + 1 }, (_, a) => { const az = -Math.PI + (a / NAZ) * 2 * Math.PI, e = srodekOpaski(az) + t * pol; return [Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)] as V; });
    const gl = kier.map((k) => promienBezUszu(R, k)), raw = gl;
    for (let a = 0; a <= NAZ; a++) {
      const rs = raw[a], r = gl[a] + OPASKA_GLOWY.docisk + grub * Math.sqrt(Math.max(0, 1 - t * t * 0.85)); // brzeg dociśnięty, środek wypukły
      const p = add(C, kier[a], r); pos.push(p[0], p[1], p[2]); uv.push(a / NAZ, w / (rzedy.length - 1)); skora.push(rs);
      sk.push(najblizszy(g, p));
    }
  }
  const W = NAZ + 1;
  for (let w = 0; w < rzedy.length - 1; w++) for (let a = 0; a < NAZ; a++) { const i = w * W + a; ind.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); }
  const s: SiatkaOpaskiGlowy = { nV: pos.length / 3, base: Float32Array.from(pos), uv: Float32Array.from(uv), idx: Uint16Array.from(ind), sk: Uint16Array.from(sk), skora: Float32Array.from(skora) };
  pg.set(k, s); return s;
}
/** siatkaOpaskiGlowy w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function siatkaOpaskiGlowyKroki(g: GlowaKart, rodzaj: "frotka" | "opaska" = "opaska", lod = 1): Promise<SiatkaOpaskiGlowy> {
  const k = `${rodzaj}|${lod}`; if (pora()) await oddechKroku(); let pg = pamOpaski.get(g.base); if (pora()) await oddechKroku(); if (!pg) { if (pora()) await oddechKroku(); pg = new Map(); if (pora()) await oddechKroku(); pamOpaski.set(g.base, pg); } if (pora()) await oddechKroku(); const z = pg.get(k); if (pora()) await oddechKroku(); if (z) return z;
  if (pora()) await oddechKroku(); const R = mapaPromieni(g), NAZ = lod < 0.6 ? 48 : 96, rzedy = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1];
  if (pora()) await oddechKroku(); const pol = OPASKA_GLOWY.pol * (rodzaj === "frotka" ? 1 : 0.7), grub = OPASKA_GLOWY.grub * (rodzaj === "frotka" ? 1.3 : 0.6); // agent F: opaska cieńsza (1,9 mm), docisk 1 mm — pas przy skórze
  if (pora()) await oddechKroku(); const pos: number[] = [], uv: number[] = [], sk: number[] = [], skora: number[] = [], ind: number[] = [];
  if (pora()) await oddechKroku(); for (const [w, t] of rzedy.entries()) { if (poraP(kL169_)) await oddechKroku(); 
    const kier = Array.from({ length: NAZ + 1 }, (_, a) => { const az = -Math.PI + (a / NAZ) * 2 * Math.PI, e = srodekOpaski(az) + t * pol; return [Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)] as V; });
    if (poraP(kL162_)) await oddechKroku(); const gl = kier.map((k) => promienBezUszu(R, k)), raw = gl;
    if (poraP(kL168_)) await oddechKroku(); for (let a = 0; a <= NAZ; a++) {
      const rs = raw[a], r = gl[a] + OPASKA_GLOWY.docisk + grub * Math.sqrt(Math.max(0, 1 - t * t * 0.85)); // brzeg dociśnięty, środek wypukły
      if (poraP(kL163_)) await oddechKroku(); const p = add(C, kier[a], r); if (poraP(kL164_)) await oddechKroku(); pos.push(p[0], p[1], p[2]); if (poraP(kL165_)) await oddechKroku(); uv.push(a / NAZ, w / (rzedy.length - 1)); if (poraP(kL166_)) await oddechKroku(); skora.push(rs);
      if (poraP(kL167_)) await oddechKroku(); sk.push(najblizszy(g, p));
    }
  }
  if (pora()) await oddechKroku(); const W = NAZ + 1;
  if (pora()) await oddechKroku(); for (let w = 0; w < rzedy.length - 1; w++) { if (poraP(kL171_)) await oddechKroku(); for (let a = 0; a < NAZ; a++) { const i = w * W + a; if (poraP(kL170_)) await oddechKroku(); ind.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); } }
  if (pora()) await oddechKroku(); const s: SiatkaOpaskiGlowy = { nV: pos.length / 3, base: Float32Array.from(pos), uv: Float32Array.from(uv), idx: Uint16Array.from(ind), sk: Uint16Array.from(sk), skora: Float32Array.from(skora) };
  if (pora()) await oddechKroku(); pg.set(k, s); if (pora()) await oddechKroku(); return s;
}

// ——— sesja 5 (25.12): czapka zimowa (dzianina z wywiniętym otokiem) — JEDNA kopuła w układzie głowy portretu, z mapy czaszki
// (jak opaska), przyczepiana do kości głowy przez wlosyModelu.przyczepDoGlowy. Dolny brzeg: z przodu nad brwiami (elewacja
// 0,2 rad od środka czaszki ≈ 1,5 cm nad łukiem brwiowym), na górze uszu, z tyłu nisko na potylicy. Fryzura objętościowa (dredy, afro, długie)
// powiększa kopułę (część objętości włosów zostaje pod dzianiną, reszta dociśnięta), pasma spod brzegu wychodzą swobodnie. ———
// Agent F (sesja 5): brzeg nad uchem — z boku tuż nad małżowiną (szczyt ucha 4K: elewacja ≈ 0,24 rad przy azymucie 90–100°),
// kopuła z mapy czaszki BEZ uszu (karty.mapaBezUszu): otok przylega do skroni zamiast obchodzić ucho ~2 cm od głowy („kask”);
// cieńszy otok i mniejszy luz (podwójna dzianina ~6 mm, nie 1,5 cm nad skórą).
export const CZAPKA_ZIMOWA = { przod: 0.2, tyl: -0.3, ucho: 0.07, otok: 0.2, grub: 0.0045, otokGrub: 0.0065, luz: 0.004, wlosyK: 0.55, wlosyMax: 0.045, rampa: 0.14 } as const;
/** Elewacja dolnego brzegu czapki (rad, od środka czaszki) dla azymutu (0 — przód): przód nad brwiami, z boku nad uchem, z tyłu nisko. */
export function brzegCzapki(az: number): number {
  const a = Math.abs(az), o = CZAPKA_ZIMOWA;
  return o.przod + (o.tyl - o.przod) * ss(Math.PI * 100 / 180, Math.PI, a) + o.ucho * Math.exp(-(((a - Math.PI * 92 / 180) / (Math.PI * 14 / 180)) ** 2));
}
export interface CzapkaZimowaGlowy { base: Float32Array; idx: Uint16Array; /** liczba indeksów otoku (pierwsza grupa), reszta — kopuła */ nOtok: number; /** mapa promienia kopuły (NE × NA, od środka czaszki) */ promienie: Float32Array;
  /** UV dzianiny (postac4k/dzianina4k): u — obwód 0..1 (szew z tyłu, wierzchołki zdublowane), v — 0..0,25 otok, 0,25..1 korpus */ uv: Float32Array;
  /** pary wierzchołków szwu UV (to samo położenie) — wspólna normalna */ szew: Uint16Array }
function rozmyjMape(R: Float32Array, n: number): void {
  for (let it = 0; it < n; it++) { const S = R.slice();
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let s = 0, k = 0; for (let de = -1; de <= 1; de++) for (let da = -1; da <= 1; da++) { const ee = e + de; if (ee < 0 || ee >= NE) continue; s += S[ee * NA + (a + da + NA) % NA]; k++; } R[e * NA + a] = s / k; } }
}
/** Rozmycie mapy (NE × NA) po azymucie o stałej szerokości łuku (~2 kosze na równiku): okno ±2/cos(el) − 2 koszy, przy biegunie cały pierścień. */
function rozmyjBiegun(R: Float32Array): void {
  for (let e = 0; e < NE; e++) {
    const el = ((e + 0.5) / NE) * Math.PI - Math.PI / 2, h = Math.min(NA >> 1, Math.round(2 / Math.max(0.02, Math.cos(el))) - 2); if (el <= 0 || h < 1) continue;
    const S = R.slice(e * NA, e * NA + NA);
    for (let a = 0; a < NA; a++) { let s = 0, k = 0; for (let d = -h; d <= h; d++) { if (h === NA >> 1 && d === h) continue; s += S[(a + d + NA) % NA]; k++; } R[e * NA + a] = s / k; }
  }
}
/** Kopuła czapki zimowej na głowie `g` (współrzędne portretu). `wlosy` — pozycje wierzchołków kart włosów osoby (te same
 *  współrzędne) albo null (łysy, fryzura malowana): kopuła obejmuje część objętości fryzury. */
export function czapkaZimowaGlowy(g: GlowaKart, wlosy: ArrayLike<number> | null, lod = 1): CzapkaZimowaGlowy {
  const R = mapaPromieni(g), Ds = mapaBezUszu(R); // mapa skóry bez uszu poszerzona 3×3 (jak pod opaską) — brzeg przylega do skroni
  const Rh = new Float32Array(NE * NA);
  if (wlosy) for (let i = 0; i + 2 < wlosy.length; i += 3) { const q: V = [wlosy[i] - C[0], wlosy[i + 1] - C[1], wlosy[i + 2] - C[2]], r = len(q), k = kosz(q, r); if (r > Rh[k]) Rh[k] = r; }
  const Rc = new Float32Array(NE * NA);
  for (let k = 0; k < NE * NA; k++) Rc[k] = Ds[k] + CZAPKA_ZIMOWA.luz + Math.min(CZAPKA_ZIMOWA.wlosyMax, Math.max(0, (Rh[k] - Ds[k]) * CZAPKA_ZIMOWA.wlosyK));
  rozmyjMape(Rc, 5); // gładka bryła dzianiny (bez guzów po pojedynczych pasmach)
  // 2.1.26 [postac] (arkusz S5 25.12: 2–3 „kosmyki” z czubka) — przy biegunie kosze mapy mają kilka mm obwodu, więc rozmycie ±1
  // kosza po azymucie nie wygładzało pojedynczych pasm: kopuła dzianiny dostawała ostre szpice (to one sterczały z czubka, w kolorze
  // czapki). Rozmycie po azymucie o stałej szerokości w metrach (rośnie ku biegunowi, przy samym czubku — cały pierścień).
  const Dc = Ds.slice(); rozmyjBiegun(Rc); rozmyjBiegun(Dc);
  for (let k = 0; k < NE * NA; k++) Rc[k] = Math.max(Rc[k], Dc[k] + CZAPKA_ZIMOWA.luz);
  const NAZ = lod < 0.6 ? 48 : 112, PR = 28, W = NAZ + 1; // prążki otoku; W — wierzchołków w rzędzie (ostatni = pierwszy, szew UV)
  const pos: number[] = [], ind: number[] = [], uv: number[] = [], szew: number[] = [];
  const kier = (az: number, e: number): V => [Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)];
  // rzędy: [elewacja względem brzegu (0 — brzeg, 1 — czubek), dodatek promienia, otok?]
  const rzedy: [number, number, boolean][] = [];
  const o = CZAPKA_ZIMOWA, wR = 12;
  rzedy.push([0, o.grub - 0.004, true], [0, o.otokGrub, true]); // brzeg podwinięty pod spód (bez szczeliny przy czole) i dolna krawędź otoku
  for (const t of [0.35, 0.7, 1]) rzedy.push([t * o.otok, o.otokGrub, true]);
  rzedy.push([o.otok, o.grub, false]); // stopień nad otokiem
  for (let w = 1; w <= wR; w++) { const t = w / wR; rzedy.push([o.otok + t, o.grub, false]); } // >= otok: kopuła aż po czubek (ułamek drogi do bieguna)
  let nOtok = 0;
  for (const [ri, [dt, dr, ot]] of rzedy.entries()) {
    for (let a = 0; a <= NAZ; a++) {
      const az = -Math.PI + ((a % NAZ) / NAZ) * 2 * Math.PI, e0 = brzegCzapki(az);
      const e = dt <= o.otok ? e0 + dt : e0 + o.otok + (Math.PI / 2 - 0.035 - e0 - o.otok) * (dt - o.otok);
      const d = kier(az, e), r = probkaMapy(Rc, d) + dr + (ot && ri > 0 ? 0.0006 * (0.5 + 0.5 * Math.cos(az * PR)) : 0); // agent F: prążek drobny w mapie normalnych — w bryle tylko lekka fala
      const p = add(C, d, r); pos.push(p[0], p[1], p[2]);
      uv.push(a / NAZ, dt <= o.otok ? 0.25 * dt / o.otok : 0.25 + 0.75 * (dt - o.otok)); // agent F: UV dzianiny
    }
    szew.push(ri * W, ri * W + NAZ);
    if (ri > 0) for (let a = 0; a < NAZ; a++) { const i0 = (ri - 1) * W + a, i1 = i0 + 1; ind.push(i0, i1, i0 + W, i1, i1 + W, i0 + W); }
    if (ot) nOtok = ind.length;
  }
  // czubek: osobny wierzchołek na kolumnę (u środka kolumny) — oczka zbiegają się do jednego punktu bez skręconych trójkątów UV
  const top = pos.length / 3, pk = add(C, [0, 1, 0], probkaMapy(Rc, [0, 1, 0]) + o.grub);
  for (let a = 0; a < NAZ; a++) { pos.push(pk[0], pk[1], pk[2]); uv.push((a + 0.5) / NAZ, 1); }
  const ost = (rzedy.length - 1) * W; for (let a = 0; a < NAZ; a++) ind.push(ost + a, ost + a + 1, top + a);
  return { base: Float32Array.from(pos), idx: Uint16Array.from(ind), nOtok, promienie: Rc, uv: Float32Array.from(uv), szew: Uint16Array.from(szew) };
}
/** Docisk kart włosów pod czapkę: maks. promień (od środka czaszki) w kierunku q; Infinity — pasmo poniżej brzegu (wychodzi spod czapki). */
export function limitPodCzapka(cz: CzapkaZimowaGlowy, p: ArrayLike<number>): number {
  const q: V = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], r = len(q) || 1, e = Math.asin(Math.max(-1, Math.min(1, q[1] / r))), az = Math.atan2(q[0], q[2]);
  const d = brzegCzapki(az) - e; if (d > CZAPKA_ZIMOWA.rampa) return Infinity;
  return probkaMapy(cz.promienie, q) - 0.0025 + Math.max(0, d) / CZAPKA_ZIMOWA.rampa * 0.035;
}
/** Środek czaszki w układzie portretu (dla docisku). */
export const SRODEK_CZASZKI: readonly [number, number, number] = C;

/** Czy styl ma długie elementy (w scenach 3D z daleka krótkie fryzury wystarczą malowane). */
export function stylObjetosciowy(s: string | null | undefined): s is StylKart { return !!s && s in STYLE_KART && s !== "krotkie"; }
export function jestStylemKart(s: string | null | undefined): s is StylKart { return !!s && s in STYLE_KART; }

KONTEKSTY.push({ daj: () => [gladkiPromien, bezMalzowin] as const, wez: (w: never) => { [gladkiPromien, bezMalzowin] = w as unknown as [typeof gladkiPromien, typeof bezMalzowin]; } });
