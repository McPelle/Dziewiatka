// 2.1.19 (sesja 3) — generator setek unikalnych hal futsalowych i aren plażowych (decyzja gracza: każdy obiekt inny w KAŻDYM elemencie,
// stały przy każdym otwarciu, w granicach przepisów dla poziomu rozgrywek). Czyste dane (bez three.js) → budowa 3D: hala3d.ts / arena3d.ts.
// Ziarno: drużyna + miasto + dyscyplina (ObiektFP.ziarno). Każdy element ma WŁASNY strumień losowy (zmiana jednego parametru nie przesuwa
// pozostałych) i własny odcisk (strażnik parytetu: unikalność per element + zgodność z przepisami).
// Granice z przepisów / źródeł (README — „Generator obiektów”): wymiary boisk (PRZEPIS_1 — FIFA LotG futsal i beach soccer, PZPN ≥ 36 × 18 m
// w Ekstraklasie i I/II lidze), bramki 3 × 2 / 5,5 × 2,2 m, linie 8 / 10 cm, strefa ≥ 1,5 m (PZPN), nawierzchnia „najlepiej drewniana”,
// zakaz betonu / asfaltu / sztucznej trawy (PZPN), linie innych sportów w innym kolorze (Przepis 1), oświetlenie UEFA ≥ 1200 lx (rozgrywki UEFA),
// pojemność UEFA U-19 (500 / 1000 / 2500), piasek ≥ 40 cm, ziarno 0,2–0,3 mm (BSWW), reklamy ≥ 1 m od linii, siatki za bramkami (FIFA).
// Wszystko inne (kolory, układy, kształty dachu, otoczenie) — MODEL w granicach powyższych.
import { PRZEPIS_1 } from "../../engine/futsalPlaza/obiekty";
import { malowanieHali, type Malowanie } from "../mecz2/silnik/obraz/podlogiFP";

export interface ObiektWe { nazwa: string; ziarno?: string; poziom?: number; dysc: "futsal" | "plaza"; dl: number; szer: number; pojemnosc: number; piasekCm?: number }

const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Strumień losowy elementu: (ziarno obiektu, nazwa elementu) → niezależny generator. */
export function strumien(ziarno: string, element: string) {
  let z = fnv(`${ziarno}#${element}`) || 1;
  const f = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; z ^= z >>> 13; return ((z >>> 0) % 1000003) / 1000003; };
  return { f, z: () => fnv(`${ziarno}#${element}#z`), z0: z, z1: 0, int: (a: number, b: number) => a + Math.floor(f() * (b - a + 1)), wybierz: <T>(t: readonly T[]) => t[Math.floor(f() * t.length) % t.length], zakres: (a: number, b: number) => a + f() * (b - a) };
}
const r2 = (x: number) => Math.round(x * 100) / 100; const r4 = (x: number) => Math.round(x * 10000) / 10000;
const hex = (c: [number, number, number]) => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255);
const hsl = (h: number, s: number, l: number): number => { const a = s * Math.min(l, 1 - l); const k = (n: number) => (n + h * 12) % 12; const c = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return hex([c(0), c(8), c(4)]); };

// ——————————————————— HALA ———————————————————
export type Drewno = "klon" | "buk" | "dab";
export interface PodlogaHali { malowanie?: Malowanie;
  typ: "drewno" | "pu"; // PU / winyl sportowy (Taraflex i in.) — dopuszczalny (PZPN zakazuje tylko betonu, asfaltu, sztucznej trawy)
  drewno: Drewno; odcien: [number, number, number]; klepka: { szer: number; rzedy: number; dlDeski: number; dlKlepki: [number, number] };
  polysk: number; // 0..1 — lakier (Ultra Matt … połysk)
  zuzycie: number; // 0..1 — starcie lakieru przy bramkach i w środku
  puBoisko?: number; puObrzeze?: number; // kolory PU: boisko i strefa (różne)
  linieInne: { reczna: number; kosz: number; siatkowka: number } | null; // null — hala tylko do futsalu (rzadko; areny)
  liniaFutsal: number; // biała zwykle; dopuszczalny inny kolor odróżnialny od podłogi
}
export interface BramkaHali { /** starcie farby i rysy (0..1) */ zuzycie: number; profil: "kwadrat" | "zaokraglony" | "okragly"; pasy: [number, number] | null; kolor: number; podstawa: "rama-plyty" | "luki-torby" | "rama-piasek"; siatka: { wzor: "kwadrat" | "heks"; kolor: string; kolor2?: string; oczko: number } }
export interface TrybunyHali { /** wyblaknięcie barw od światła (0..0,4) */ wyblakniecie: number; boki: { strona: "N" | "S" | "E" | "W"; rzedy: number; typ: "teleskop" | "stala" }[]; siedzisko: "kubelek" | "lawka"; kolory: number[]; uklad: "jednolity" | "sektory" | "gora-dol" | "losowy" }
export interface BudynekHali {
  H: number; dach: "kratownica" | "dzwigar-klejony" | "lukowy"; krokDzwigara: number; scianaGora: number; scianaDol: number; okladzina: "pionowa" | "pozioma" | "kaseton";
  okna: "brak" | "pas-gorny" | "swietliki"; wentylacja: "brak" | "kanaly-okragle" | "kanaly-prostokatne"; oprawy: "panele" | "okragle" | "liniowe"; luxy: number;
  tablica: "scienna" | "kostka"; wejscia: number; banery: number; reklamyScienne: number; cokol: "mata" | "deska-odbojowa";
}
export interface ProjektHali { rodzaj: "hala"; ziarno: string; poziom: number; podloga: PodlogaHali; bramka: BramkaHali; trybuny: TrybunyHali; budynek: BudynekHali }

// paleta krzesełek producentów (Hussey: 15 barw standardowych) — wybór barw: MODEL
const KRZESELKA = [0x1f4e9c, 0xc8102e, 0x2e7d32, 0xf2a900, 0x5c6670, 0x0b6e8e, 0x7a1f3d, 0xe35205, 0x101820, 0x4a2c82, 0x00843d, 0x9b2335, 0x2a6ebb, 0xd0d3d4, 0x6d2077];

export function projektHali(o: ObiektWe): ProjektHali {
  const ziarno = o.ziarno ?? o.nazwa; const poziom = o.poziom ?? 3;
  // podłoga
  const P = strumien(ziarno, "podloga"); const typ = P.f() < (poziom <= 2 ? 0.12 : 0.3) ? "pu" : "drewno";
  const drewno = P.wybierz(["klon", "klon", "buk", "dab"] as const);
  const baza: Record<Drewno, [number, number, number]> = { klon: [0.9, 0.76, 0.56], buk: [0.86, 0.64, 0.46], dab: [0.8, 0.64, 0.44] };
  const odcien = baza[drewno].map((v) => Math.max(0, Math.min(1, v * P.zakres(0.93, 1.05)))) as [number, number, number];
  const ukladKl = P.wybierz([{ szer: 0.129, rzedy: 2, dlDeski: 3.7 }, { szer: 0.057, rzedy: 1, dlDeski: 2.4 }, { szer: 0.083, rzedy: 1, dlDeski: 2.4 }, { szer: 0.129, rzedy: 3, dlDeski: 3.7 }] as const);
  const klepka = { ...ukladKl, dlKlepki: [r2(P.zakres(0.5, 0.9)), r2(P.zakres(1.4, 2.4))] as [number, number] };
  const zestawy = [{ reczna: 0x2f6fd0, kosz: 0x3b3430, siatkowka: 0xe8b00c }, { reczna: 0xd62828, kosz: 0x1b4f9c, siatkowka: 0xf2b705 }, { reczna: 0x1b998b, kosz: 0x23272b, siatkowka: 0xf77f00 },
    { reczna: 0xf2b705, kosz: 0xc8102e, siatkowka: 0x2a6ebb }, { reczna: 0x6d2077, kosz: 0x101820, siatkowka: 0xe35205 }];
  const linieInne = poziom <= 1 && o.pojemnosc > 2000 && P.f() < 0.5 ? null : P.wybierz(zestawy);
  // PU / winyl sportowy: typowe zestawy barw boisko / strefa (niebieski, zielony, ceglasty, szary, piaskowy) — wybór i odcień: MODEL
  const ZESTAWY_PU: [number, number, number, number, number, number][] = [[0.6, 0.55, 0.36, 0.33, 0.35, 0.3], [0.6, 0.5, 0.33, 0.6, 0.15, 0.22], [0.36, 0.4, 0.32, 0.6, 0.45, 0.3], [0.03, 0.5, 0.38, 0.6, 0.5, 0.28],
    [0.58, 0.12, 0.42, 0.6, 0.45, 0.3], [0.08, 0.35, 0.5, 0.36, 0.3, 0.3], [0.36, 0.35, 0.3, 0.03, 0.45, 0.32], [0.58, 0.55, 0.32, 0.08, 0.35, 0.45]];
  const zp = P.wybierz(ZESTAWY_PU); const dh = () => (P.f() - 0.5) * 0.03, ds = () => (P.f() - 0.5) * 0.1, dl = () => (P.f() - 0.5) * 0.06;
  const puBoisko = hsl((zp[0] + dh() + 1) % 1, zp[1] + ds(), zp[2] + dl()); const puObrzeze = hsl((zp[3] + dh() + 1) % 1, zp[4] + ds(), zp[5] + dl());
  const podloga: PodlogaHali = { typ, drewno, odcien, klepka, polysk: r2(P.zakres(0.45, 1)), zuzycie: r2(P.zakres(0.05, poziom <= 2 ? 0.35 : 0.8)), puBoisko: typ === "pu" ? puBoisko : undefined, puObrzeze: typ === "pu" ? puObrzeze : undefined, linieInne, liniaFutsal: 0xf7f7f3 };
  podloga.malowanie = malowanieHali(strumien(ziarno, "malowanie"), typ === "drewno", !!linieInne);
  // bramka (producenci: Kübler / Stadia / FORZA / Sodex / Marty — README)
  const B = strumien(ziarno, "bramka"); const profil = B.wybierz(["kwadrat", "zaokraglony", "okragly"] as const);
  const PASY: ([number, number] | null)[] = [[0xd62828, 0xf4f4f2], [0x1b4f9c, 0xf4f4f2], [0x111111, 0xf4f4f2], null, null];
  const pasy = B.wybierz(PASY); const kolor = pasy ? pasy[0] : B.wybierz([0xd62828, 0x1b4f9c, 0x111111, 0xf4f4f2, 0xf2b705]);
  const siatkaKol = B.wybierz([["250,250,248"], ["250,250,248"], ["214,40,40", "250,250,248"], ["27,79,156", "250,250,248"], ["40,40,40"], ["0,132,61", "250,250,248"]]);
  const bramka: BramkaHali = { zuzycie: r4(B.zakres(0, 1)), profil, pasy, kolor, podstawa: B.wybierz(["rama-plyty", "luki-torby", "rama-piasek"] as const), siatka: { wzor: B.f() < 0.7 ? "kwadrat" : "heks", kolor: siatkaKol[0], kolor2: siatkaKol[1], oczko: B.wybierz([10, 10, 12]) } };
  // trybuny
  const T = strumien(ziarno, "trybuny"); const nK = T.int(1, 3); const kolory = Array.from({ length: nK }, () => T.wybierz(KRZESELKA));
  const trybuny: TrybunyHali = { wyblakniecie: r4(T.zakres(0, 0.4)), boki: [], siedzisko: o.pojemnosc < 400 && T.f() < 0.5 ? "lawka" : "kubelek", kolory, uklad: nK === 1 ? "jednolity" : T.wybierz(["sektory", "gora-dol", "losowy"] as const) };
  // budynek
  const G = strumien(ziarno, "budynek"); const Hmin = [[0, 8.5], [2000, 13], [3268, 15.5]] as [number, number][];
  const lerp = (x: number) => { for (let i = 1; i < Hmin.length; i++) if (x <= Hmin[i][0]) { const [a, va] = Hmin[i - 1], [b, vb] = Hmin[i]; return va + (vb - va) * (x - a) / (b - a); } return Hmin[Hmin.length - 1][1]; };
  const budynek: BudynekHali = {
    H: r2(lerp(o.pojemnosc) * G.zakres(1, 1.15)), dach: G.wybierz(["kratownica", "kratownica", "dzwigar-klejony", "lukowy"] as const), krokDzwigara: r2(G.zakres(5, 7.5)),
    scianaGora: hsl(G.zakres(0.05, 0.6), G.zakres(0.03, 0.18), G.zakres(0.45, 0.72)), scianaDol: hsl(G.f(), G.zakres(0.2, 0.55), G.zakres(0.18, 0.35)), okladzina: G.wybierz(["pionowa", "pozioma", "kaseton"] as const),
    okna: G.wybierz(["brak", "pas-gorny", "pas-gorny", "swietliki"] as const), wentylacja: G.wybierz(["brak", "kanaly-okragle", "kanaly-prostokatne"] as const), oprawy: G.wybierz(["panele", "okragle", "liniowe"] as const),
    luxy: Math.round(poziom <= 1 ? G.zakres(1200, 2000) : G.zakres(500, 1200)), tablica: o.pojemnosc > 1500 && G.f() < 0.6 ? "kostka" : "scienna", wejscia: G.int(2, 4), banery: G.int(0, 8), reklamyScienne: G.int(0, 12), cokol: G.wybierz(["mata", "deska-odbojowa"] as const) };
  return { rodzaj: "hala", ziarno, poziom, podloga, bramka, trybuny, budynek };
}

import { maMolo, miejsceAreny, miejscowoscAreny } from "../mecz2/silnik/obraz/miejsca";
// ——————————————————— ARENA PLAŻOWA ———————————————————
export interface PiasekAreny { odcien: [number, number, number]; ziarnoMm: number; grabienie: number; odciski: number; kopki: number; mokre: number; brzeg: "drewno" | "plaza" | "worki" }
export interface TrybunyAreny { wyblakniecie: number; boki: ("N" | "S" | "E" | "W")[]; rzedy: number[]; kolory: number[]; dach: boolean; baner: number }
export interface OtoczenieAreny { tlo: "morze" | "promenada" | "park" | "jezioro"; maszty: number; namioty: number; flagi: number; niebo: { chmury: number; slonce: number }; bandy: number[] }
export interface BramkaAreny { zuzycie: number; profil: "owal" | "okragly"; siatka: { kolor: string; oczko: number } }
export interface ProjektAreny { rodzaj: "arena"; ziarno: string; poziom: number; piasek: PiasekAreny; trybuny: TrybunyAreny; otoczenie: OtoczenieAreny; bramka: BramkaAreny }

export function projektAreny(o: ObiektWe): ProjektAreny {
  const ziarno = o.ziarno ?? o.nazwa; const poziom = o.poziom ?? 3;
  const P = strumien(ziarno, "piasek"); // ten sam materiał (piasek), różny rozkład i powierzchnia
  const piasek: PiasekAreny = { odcien: [r2(P.zakres(0.84, 0.92)), r2(P.zakres(0.72, 0.8)), r2(P.zakres(0.54, 0.62))], ziarnoMm: r2(P.zakres(0.2, 0.3)), grabienie: r2(P.zakres(0, 1)), odciski: Math.round(P.zakres(2500, 6500)), kopki: Math.round(P.zakres(300, 1000)), mokre: r2(P.zakres(0, 0.6)), brzeg: P.wybierz(["drewno", "plaza", "worki"] as const) };
  const T = strumien(ziarno, "trybuny"); const strony = (["N", "S", "E", "W"] as const).filter((_, i) => i === 0 || T.f() < [1, 0.55, 0.35, 0.35][i]);
  const trybuny: TrybunyAreny = { wyblakniecie: r4(T.zakres(0, 0.4)), boki: strony, rzedy: strony.map(() => T.int(4, 14)), kolory: Array.from({ length: T.int(1, 2) }, () => T.wybierz(KRZESELKA)), dach: T.f() < 0.3, baner: hsl(T.f(), T.zakres(0.4, 0.8), T.zakres(0.3, 0.5)) };
  const G = strumien(ziarno, "otoczenie");
  const otoczenie: OtoczenieAreny = { tlo: G.wybierz(["morze", "morze", "promenada", "park", "jezioro"] as const), maszty: G.wybierz([0, 4, 4, 6]), namioty: G.int(0, 5), flagi: G.int(0, 10), niebo: { chmury: r2(G.zakres(0, 0.8)), slonce: r2(G.zakres(0.25, 0.9)) },
    bandy: Array.from({ length: 4 }, () => hsl(G.f(), G.zakres(0.4, 0.85), G.zakres(0.3, 0.6))) };
  { const m = miejscowoscAreny(ziarno, o.nazwa), M = miejsceAreny(m); otoczenie.tlo = M.tlo === "morze" ? (maMolo(m, ziarno) ? "promenada" : "morze") : M.tlo; } // tło losowane z nazwy dawało morze w głębi kraju
  const B = strumien(ziarno, "bramka");
  const blak = B.zakres(0, 0.35); const kolS = B.wybierz([[245, 205, 60], [250, 250, 248], [245, 205, 60]]).map((c) => Math.round(c + (250 - c) * blak)).join(","); // siatka płowieje na słońcu (MODEL)
  const bramka: BramkaAreny = { zuzycie: r4(B.zakres(0, 1)), profil: B.f() < 0.75 ? "owal" : "okragly", siatka: { kolor: kolS, oczko: B.wybierz([10, 12, 12]) } };
  return { rodzaj: "arena", ziarno, poziom, piasek, trybuny, otoczenie, bramka };
}

// ——————————————————— strażnik: odciski i zgodność z przepisami ———————————————————
export function odciskiElementow(p: ProjektHali | ProjektAreny): Record<string, string> {
  const j = (x: unknown) => JSON.stringify(x);
  return p.rodzaj === "hala" ? { podloga: j(p.podloga), bramka: j(p.bramka), trybuny: j(p.trybuny), budynek: j(p.budynek) } : { piasek: j(p.piasek), trybuny: j(p.trybuny), otoczenie: j(p.otoczenie), bramka: j(p.bramka) };
}
/** Lista naruszeń przepisów (pusta = zgodny). Poziom 1–2: Futsal Ekstraklasa / I liga (PZPN ≥ 36 × 18 m). */
export function naruszeniaPrzepisow(o: ObiektWe, p: ProjektHali | ProjektAreny): string[] {
  const n: string[] = [];
  if (p.rodzaj === "hala") { const K = PRZEPIS_1.futsal.krajowe;
    if (o.dl < K.dl[0] || o.dl > K.dl[1] || o.szer < K.szer[0] || o.szer > K.szer[1]) n.push("wymiary boiska poza Przepisem 1");
    if ((o.poziom ?? 3) <= 2 && (o.dl < PRZEPIS_1.futsal.licencja.dl || o.szer < PRZEPIS_1.futsal.licencja.szer)) n.push("poniżej 36 × 18 m (PZPN) w lidze centralnej");
    if (p.podloga.linieInne && Object.values(p.podloga.linieInne).some((c) => c === p.podloga.liniaFutsal)) n.push("linie innych sportów w kolorze linii futsalu");
    if (p.podloga.typ === "pu" && p.podloga.puBoisko === p.podloga.puObrzeze) n.push("PU: boisko i strefa w tym samym kolorze");
    if (p.budynek.H < 8.5) n.push("wysokość hali poniżej wzorca");
  } else { const P = PRZEPIS_1.plaza;
    if (o.dl < P.dl[0] || o.dl > P.dl[1] || o.szer < P.szer[0] || o.szer > P.szer[1]) n.push("wymiary boiska poza Przepisem 1 plaży");
    if ((o.piasekCm ?? P.piasekCm) < P.piasekCm) n.push("piasek płytszy niż 40 cm");
    if (p.piasek.ziarnoMm < 0.2 || p.piasek.ziarnoMm > 0.3) n.push("ziarno poza 0,2–0,3 mm (BSWW)");
  }
  return n;
}
