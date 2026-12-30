// Podeszwa buta jako dane (czysty TS): obrys płyty, układ i kształt kołków, bieżnik halówek oraz kolory spodu.
//  • UKŁAD i obrys wynikają z MODELU (marka + linia + generacja): dwaj zawodnicy w tym samym modelu mają te same kołki, każdy inny model — własne.
//  • KOLORY wynikają z PARY: ten sam model u kolegi ma inny spód.
// Wzór z natury (docs/GRAFIKA_4K_WZORY.md): FG 10–14 stożków i ostrzy, SG 6–8 długich wkrętów (także z krótkimi lanymi), AG 16–26 krótkich stożków,
// MG pośrednio, TF kilkadziesiąt gumowych ząbków, IC płaska guma z bieżnikiem, kołem obrotu i rowkami zgięcia. Kołki stoją pod przodem stopy i pod piętą.
// Bez wzorów prawdziwych producentów: wszystko liczone z ziarna.
import { h32, u01, hsl, doHsl, jasnosc, komorkaKoloru } from "./kolory";
import type { Podeszwa } from "./typy";

export type KsztaltKolka = "stozek" | "ostrze" | "trojkat" | "lezka" | "szesciokat" | "wkret" | "krotki" | "zabek" | "listwa";
/** Kołek: z — od pięty do noska, x — bok zewnętrzny (+) / wewnętrzny (−), obrót w stopniach, wymiary u podstawy i wysokość (metry). */
export interface Kolek { z: number; x: number; obrot: number; k: KsztaltKolka; dl: number; szer: number; wys: number }
export type RodzajBieznika = "jodelka" | "fale" | "szesciokaty" | "strefy" | "luki" | "romby";
export const BIEZNIKI: RodzajBieznika[] = ["jodelka", "fale", "szesciokaty", "strefy", "luki", "romby"];
export interface Bieznik { typ: RodzajBieznika; /** podziałka [m] */ okres: number; /** szerokość pasa albo długość fali [m] */ pas: number; /** nachylenie (0–1) */ kat: number;
  /** koła obrotu: z, x, promień, podziałka */ kola: [number, number, number, number][]; /** rowki zgięcia w poprzek (z) */ rowki: number[] }
export interface ModelPodeszwy {
  rodzaj: Podeszwa;
  /** talia pod łukiem (mnożnik), pięta (mnożnik), wcięcie od wewnątrz 0–1, przesunięcie czubka do środka [m] */ obrys: { talia: number; pieta: number; wciecie: number; czubek: number };
  /** żebra płyty: 0 gładka, 1 grzbiet, 2 litera V, 3 rama, 4 dwie szyny; liczba i siła */ plyta: { zebra: number; ile: number; sila: number };
  kolki: Kolek[]; bieznik: Bieznik | null;
}

// Połowa szerokości płyty od osi buta [mm] w funkcji odległości od pięty [mm]: okrągła pięta 64, talia 60 (65% przodu), przód 93. Bok zewnętrzny biegnie prawie prosto, od wewnątrz wyraźne wcięcie pod łukiem;
// czubek przesunięty ku dużemu palcowi.
const OB: [number, number, number][] = [[0, 0.5, 0.5], [2, 10.5, 10.5], [5, 16.2, 16.2], [10, 22.3, 22], [18, 27.6, 27], [30, 31.2, 30.5], [44, 32.2, 31.5], [60, 32.4, 30.4], [80, 33.2, 27], [98, 34.8, 24.6], [116, 36.4, 24.4], [134, 38.6, 27.4], [152, 41.6, 32.8],
  [170, 44.4, 38.8], [190, 46.4, 43.8], [210, 46.6, 46.2], [232, 44.6, 46], [252, 40.8, 45], [268, 35.6, 43.2], [281, 28.8, 39], [290, 21.8, 33.8], [296, 14.6, 28.2], [299.4, 7.4, 22.4], [301.5, -4.5, 12]];
const gl = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Połowa szerokości płyty [m] w `z` [m] po stronie zewnętrznej (1) albo wewnętrznej (−1) — tabela × cechy modelu. */
export function polPlyty(m: Pick<ModelPodeszwy, "obrys">, z: number, strona: 1 | -1): number {
  const q = z * 1000, s = strona > 0 ? 1 : 2; let i = 1; while (i < OB.length - 1 && OB[i][0] < q) i++; const a = OB[i - 1], b = OB[i], t = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0]))), t2 = t * t * (3 - 2 * t), w = a[s] + (b[s] - a[s]) * (0.6 * t + 0.4 * t2);
  const talia = Math.exp(-(((q - 112) / 34) ** 2)), pieta = 1 - gl(62, 92, q); return (w * (1 + (m.obrys.talia - 1) * talia + (m.obrys.pieta - 1) * pieta) - (strona < 0 ? 3 * (m.obrys.wciecie - 0.5) * talia : -2 * (m.obrys.wciecie - 0.5) * talia)) / 1000;
}

/** Model podeszwy z ziarna modelu buta (np. „Verta Blitz 7 Pro”) i rodzaju nawierzchni. Deterministyczny, bez pamięci. */
export function modelPodeszwy(ziarno: string, rodzaj: Podeszwa): ModelPodeszwy {
  const z0 = `${ziarno}|spod`, zr = `${ziarno}|spod|${rodzaj}`, r = (n: string) => u01(`${zr}|${n}`), k = (n: string, ile: number) => h32(`${zr}|${n}`) % ile, mm = (a: number, b: number, n: string) => Math.round((a + (b - a) * r(n)) * 2) / 2;
  const obrys = { talia: 1 + 0.05 * u01(z0 + "|talia"), pieta: 0.97 + 0.06 * u01(z0 + "|pieta"), wciecie: u01(z0 + "|wciecie"), czubek: 0.005 + 0.005 * u01(z0 + "|czubek") }, L: Kolek[] = [], m: ModelPodeszwy = { rodzaj, obrys, plyta: { zebra: k("zebra", 5), ile: 3 + k("ileZ", 5), sila: 0.5 + 0.5 * r("silaZ") }, kolki: L, bieznik: null };
  /** kołek w milimetrach; przy brzegu dosuwany do środka tak, by cały leżał na płycie; nakładające się pomijane */
  const daj = (z: number, x: number, obrot: number, kszt: KsztaltKolka, dl: number, szer: number, wys: number) => { const a = (obrot * Math.PI) / 180, pol = (Math.abs(Math.cos(a)) * szer + Math.abs(Math.sin(a)) * dl) / 2 + 3, gr = (s: 1 | -1) => polPlyty(m, z / 1000, s) * 1000 - pol; const xx = Math.max(-gr(-1), Math.min(gr(1), x)); if (L.some((q) => Math.hypot(q.z * 1000 - z, q.x * 1000 - xx) < (Math.min(q.dl, q.szer) * 1000 + Math.min(dl, szer)) / 2 + 1.6)) return; L.push({ z: z / 1000, x: xx / 1000, obrot: Math.round(obrot), k: kszt, dl: dl / 1000, szer: szer / 1000, wys: wys / 1000 }); };
  if (rodzaj === "IC") {
    const typ = BIEZNIKI[k("typ", BIEZNIKI.length)], kola: Bieznik["kola"] = k("kolo", 5) ? [[mm(206, 226, "kz") / 1000, mm(-6, 8, "kx") / 1000, mm(17, 27, "kr") / 1000, mm(3.5, 6, "ko") / 1000]] : []; if (k("kolo2", 3) === 0) kola.push([mm(32, 44, "pz") / 1000, mm(-3, 3, "px") / 1000, mm(11, 17, "pr") / 1000, mm(3.5, 5.5, "po") / 1000]);
    m.bieznik = { typ, okres: mm(4, 7.5, "okres") / 1000, pas: mm(8, 17, "pas") / 1000, kat: Math.round((0.35 + 0.65 * r("kat")) * 20) / 20, kola, rowki: Array.from({ length: k("rowki", 4) }, (_, i) => (188 + i * mm(11, 17, "rs") + mm(0, 8, "r0")) / 1000) };
    return m;
  }
  if (rodzaj === "TF") { // gumowe ząbki: siatka, szachownica albo łuki; środek stopy wolny
    const zy = 0.35 + 0.3 * r("zy"), oz2 = mm(10.5, 14.5, "oz2"), ox2 = mm(10.5, 14, "ox2"), pa = mm(84, 98, "pa"), pb = mm(136, 152, "pb"), kszt = (["zabek", "szesciokat", "listwa"] as const)[k("kszt", 3)], uk = k("uklad", 3), oz = mm(11.5, 15, "oz"), ox = mm(11, 14.5, "ox"), d = mm(5.6, 8, "d"), wys = mm(3, 4.2, "w"), kat = mm(15, 40, "kat"), przes = mm(0, 6, "p0"); let rz = 0;
    for (let z = 10 + przes; z < 292; z += z < pa ? oz2 : oz, rz++) { if (z > pa && z < pb) continue; for (let i = -5; i <= 5; i++) { const x = (i + (uk === 1 && rz % 2 ? zy : 0)) * (z < pa ? ox2 : ox), zz = z + (uk === 2 ? -(x * x) / 95 : 0), g = (s: 1 | -1) => polPlyty(m, zz / 1000, s) * 1000 - d / 2 - 3.2; if (zz < 9 || zz > 291 || x > g(1) || x < -g(-1)) continue; daj(zz, x, kszt === "listwa" ? (x >= 0 ? kat : -kat) : 0, kszt, kszt === "listwa" ? d * 1.5 : d, kszt === "listwa" ? d * 0.62 : d, wys); } }
    return m;
  }
  if (rodzaj === "AG") { // krótkie, liczne stożki w rzędach; pięta osobno
    const rz0 = k("wz", 5), rzedy = rz0 === 0 || rz0 === 3 ? 5 : 5 + k("rzedy", 2), gora = mm(264, 272, "g"), dol = mm(170, 182, "d"), wz = [[4, 4], [4, 3], [3, 4], [4, 4], [3, 3]][rz0], luk = mm(-6, 9, "luk"), dl = mm(8.6, 10.2, "dl"), wys = mm(7, 8.5, "wy"), kszt = (["krotki", "krotki", "szesciokat", "lezka"] as const)[k("kszt", 4)], ob = mm(-12, 12, "ob");
    for (let i = 0; i < rzedy; i++) { const z = gora - ((gora - dol) * i) / (rzedy - 1), n = i === 0 ? 3 : wz[i % 2]; for (let j = 0; j < n; j++) { const u = n === 1 ? 0 : (j / (n - 1)) * 2 - 1, zz = z - luk * u * u, a = polPlyty(m, zz / 1000, 1) * 1000 - 8.5, b = polPlyty(m, zz / 1000, -1) * 1000 - 8.5; daj(zz, u >= 0 ? u * a : u * b, u * ob, kszt, dl, dl * (kszt === "lezka" ? 0.78 : 1), wys); } }
    const pi = [[2, 3, 2], [3, 3], [2, 2, 2], [2, 3], [3, 2, 2]][k("pi", 5)], p0 = mm(17, 23, "pz"), dp = mm(15, 20, "pd"); pi.forEach((n, i) => { const z = p0 + i * dp; for (let j = 0; j < n; j++) daj(z, ((n === 1 ? 0 : (j / (n - 1)) * 2 - 1) * (polPlyty(m, z / 1000, 1) * 1000 - 8.5)), 0, kszt, dl, dl * (kszt === "lezka" ? 0.78 : 1), wys); });
    return m;
  }
  if (rodzaj === "SG") { // 6 albo 8 metalowych wkrętów, zwykle z krótszymi lanymi między nimi
    const s = mm(12, 13.5, "s"), w = mm(13, 15, "w"), z1 = mm(246, 262, "z1"), z2 = mm(184, 200, "z2"), zp = mm(30, 42, "zp"), d1 = mm(-5, 7, "d1"), d2 = mm(-5, 7, "d2"), wk = (z: number, x: number) => daj(z, x, 0, "wkret", s, s, w);
    wk(z1, mm(18, 30, "x1")); wk(z1 + d1, -mm(20, 32, "x1m")); wk(z2, mm(28, 38, "x2")); wk(z2 + d2, -mm(26, 36, "x2m")); wk(zp, mm(13, 19, "xp")); wk(zp, -mm(13, 19, "xp"));
    const od = k("odmiana", 4); if (od === 1) { const zs = (z1 + z2) / 2 + mm(-5, 5, "zs"); wk(zs, mm(34, 40, "xs")); wk(zs + d1, -mm(32, 40, "xsm")); }
    const lk = (["ostrze", "stozek", "trojkat"] as const)[k("lane", 3)], ld = mm(11, 14, "ld"), ls = lk === "stozek" ? ld * 0.85 : mm(6, 7.6, "ls"), lw = mm(7, 8.5, "lw"), a = mm(4, 24, "la");
    if (od >= 2) { const zs = (z1 + z2) / 2 + mm(-4, 4, "ls1"); daj(zs, 40, a, lk, ld, ls, lw); daj(zs + mm(-6, 6, "ls2"), -40, -a, lk, ld, ls, lw); if (od === 3) { daj(zs + mm(8, 14, "ls3"), mm(-4, 4, "lx"), 0, lk, ld, ls, lw); daj(zp + mm(24, 30, "ls4"), 0, 90, lk, ld, ls, lw); } if (k("czub", 2)) daj(mm(276, 282, "lc"), -mm(4, 9, "lcx"), 90, lk, ld * 0.9, ls, lw * 0.9); }
    return m;
  }
  // FG i MG: pary przy brzegach (3 albo 4), kołki środkowe i pięta; rodzina kształtu, kąt i rozstaw z ziarna
  const mg = rodzaj === "MG", rodzina = k("rodzina", 6), skala = mg ? 0.84 : 1, pary = 3 + (k("pary", 3) ? 1 : 0), g = mm(262, 272, "g"), d = mm(176, 189, "d"), a0 = mm(-6, 30, "a0"), da = mm(-14, 10, "da"), zam = k("zam", 2), wys = mm(mg ? 7.5 : 9.5, mg ? 9 : 12, "wys");
  const ksz = (bok: 1 | -1, rzad: number, tyl: boolean): [KsztaltKolka, number, number] => { const o = mm(14.5, 18.5, "o"), os = mm(6.4, 8.4, "os"), s = mm(11, 13.2, "sd"), p = (v: number) => v * skala; switch (rodzina) {
    case 0: return ["ostrze", p(o), p(os)]; case 1: return ["stozek", p(s), p(s)]; case 2: return (bok > 0) === !!zam ? ["ostrze", p(o), p(os)] : ["stozek", p(s), p(s)];
    case 3: return ["trojkat", p(s + 1.5), p(s)]; case 4: return ["lezka", p(o - 0.5), p(os + 2)]; default: return rzad === 0 || tyl ? ["ostrze", p(o), p(os)] : ["szesciokat", p(s), p(s)]; } };
  for (let i = 0; i < pary; i++) { const z = g - ((g - d) * i) / (pary - 1), pr = mm(-6, 7, `pr${i}`), a = a0 + da * i, zw = i === 0 ? mm(2, 8, "zw") : 0; for (const b of [1, -1] as const) { const [q, dl, sz] = ksz(b, i, false), zz = z + (b < 0 ? pr : 0); daj(zz, b * (60 - zw), (q === "trojkat" ? (i < pary - 1 ? 0 : 180) : 0) + b * a, q, dl, sz, wys * (q === "stozek" || q === "szesciokat" ? 0.96 : 1)); } }
  const sr = mg ? 2 + k("sr", 4) : k("sr", pary === 4 ? 3 : 4), sk = (["stozek", "szesciokat", "trojkat", "stozek"] as const)[k("sk", 4)], ss = mm(9.5, 11.5, "ss") * skala; for (let i = 0; i < sr; i++) daj(g - ((g - d) * (i + 0.5)) / Math.max(1, Math.max(sr, pary - 1)), mm(-6, 6, `sx${i}`) + (sr > 3 ? (i % 2 ? 9 : -9) : 0), 0, sk, ss, ss, wys * 0.9);
  const pz = mm(21, 31, "pz"), pd = mm(31, 42, "pd"), px = mm(12, 18, "px"), ap = mm(-10, 32, "ap"), pt = k("pieta", 4);
  for (const b of [1, -1] as const) { const [q, dl, sz] = ksz(b, 1, true); if (pt === 2) daj(pz + pd / 2, b * 40, b * mm(-6, 10, "a2"), q === "stozek" || q === "szesciokat" ? "ostrze" : q, 17 * skala, 6.5 * skala, wys); else { daj(pz, b * px, (q === "trojkat" ? 180 : 0) + b * ap, q, dl, sz, wys); daj(pz + pd, b * (pt === 1 ? 40 : px + 4), (q === "trojkat" ? 180 : 0) - b * ap * 0.4, q, dl, sz, wys); } }
  if (pt >= 2) daj(pt === 2 ? pz - 5 : pz + pd / 2, 0, 90, sk, ss, ss, wys * 0.95);
  if (L.length < 10) daj(g - (g - d) * 0.5, mm(-5, 5, "dod"), 0, sk, ss, ss, wys * 0.9);
  return m;
}
/** Podpis układu: obrys, żebra, wysokość, kształt i miejsce kołków, bieżnik (test: żadne dwa modele nie mają tej samej podeszwy). */
export function podpisPodeszwy(m: ModelPodeszwy): string {
  const b = m.bieznik, q = (v: number) => Math.round(v * 1000); return `${m.rodzaj}|${Math.round(m.obrys.talia * 50)}.${Math.round(m.obrys.wciecie * 10)}|${m.plyta.zebra}.${Math.round((m.kolki[0]?.wys ?? 0) * 2000)}|${m.kolki.map((x) => `${x.k[0]}${q(x.z)},${q(x.x)},${Math.round(x.obrot / 5)},${q(x.dl)}`).join(";")}|${b ? `${b.typ}${(b.okres * 1e4).toFixed(0)},${(b.pas * 1e4).toFixed(0)},${b.kat}|${b.kola.map((c) => c.map((v) => (v * 1e4).toFixed(0)).join(",")).join(";")}|${b.rowki.map(q).join(",")}` : ""}`;
}
/** Nazwa układu na kartę „Strój i sprzęt”. */
export function opisUkladu(m: ModelPodeszwy): string {
  if (m.bieznik) return `bieżnik: ${{ jodelka: "jodełka", fale: "fale", szesciokaty: "sześciokąty", strefy: "strefy", luki: "łuki", romby: "romby" }[m.bieznik.typ]}${m.bieznik.kola.length ? ", koło obrotu" : ""}`;
  const n = new Map<KsztaltKolka, number>(); for (const k of m.kolki) n.set(k.k, (n.get(k.k) ?? 0) + 1); const NZ: Record<KsztaltKolka, string> = { stozek: "okrągłe", ostrze: "podłużne", trojkat: "trójkątne", lezka: "w łezkę", szesciokat: "sześciokątne", wkret: "metalowe wkręty", krotki: "krótkie okrągłe", zabek: "gumowe ząbki", listwa: "gumowe listewki" };
  const il = m.kolki.length, d = il % 10; return `${il} ${d > 1 && d < 5 && (il % 100 < 12 || il % 100 > 14) ? "kołki" : "kołków"}: ${[...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => NZ[k]).join(" i ")}`;
}

/** Kolory spodu pary. */
export interface KoloryPodeszwy { /** 0 jednolita, 1 dwukolorowa, 2 przejście, 3 półprzezroczysta */ tryb: 0 | 1 | 2 | 3; plyta: string; druga: string; kolki: string; koncowki: string }
const rozne = (a: string, b: string) => { const n = [a, b].map((h) => parseInt(h.slice(1), 16)); return Math.abs((n[0] >> 16) - (n[1] >> 16)) + Math.abs(((n[0] >> 8) & 255) - ((n[1] >> 8) & 255)) + Math.abs((n[0] & 255) - (n[1] & 255)); };
/** Kolory z danych pary (cholewka, akcent, spód z generatora) i jej ziarna: spód zawsze odcina się od cholewki, kołki bywają w innym kolorze niż płyta. */
export function koloryPodeszwy(o: { ziarno: string; baza: string; akcent: string; podeszwa: string; rodzaj: Podeszwa; stonowana?: boolean }): KoloryPodeszwy {
  const z = `${o.ziarno}|ks|${o.rodzaj}`, r = (n: string) => u01(`${z}|${n}`), hex = (c: string, d: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d), baza = hex(o.baza, "#111111"), ak = hex(o.akcent, "#f0f0f0"), dane = hex(o.podeszwa, "#f0f0f0"), [hh] = doHsl(ak), hal = o.rodzaj === "IC";
  const kand = hal ? ["#b37a45", "#c79a63", "#a9713f", "#f1eee6", "#e9e4d6", "#1b1b1d", "#dfe7e8", dane, ak] : [dane, dane, ak, "#f0f0f0", "#161616", "#c9ced4", hsl((hh + 25 + r("h") * 70) % 360, 0.7, 0.46), hsl((hh + 170 + r("h2") * 50) % 360, 0.55, 0.34)];
  const wyb = (n: string, od: string[], prog: number) => { const l = kand.filter((c) => od.every((x) => rozne(c, x) > prog)); return l.length ? l[h32(`${z}|${n}`) % l.length] : jasnosc(od[0]) > 0.5 ? "#17181b" : "#eceef0"; };
  const plyta = wyb("p", hal ? [] : [baza], 90) , los = r("t"), tryb = (o.stonowana ? (los < 0.7 ? 0 : 1) : los < 0.36 ? 0 : los < 0.66 ? 1 : los < 0.84 ? 2 : 3) as KoloryPodeszwy["tryb"], druga = tryb ? wyb("d", [plyta], 110) : plyta;
  const lk = r("k"), kolki = o.rodzaj === "SG" ? "#c9cdd3" : lk < 0.34 ? plyta : lk < 0.62 ? (rozne(ak, plyta) > 90 ? ak : wyb("k", [plyta], 90)) : lk < 0.82 ? druga : jasnosc(plyta) > 0.5 ? "#1a1b1e" : "#f2f2f2";
  return { tryb, plyta, druga, kolki, koncowki: o.rodzaj === "SG" ? "#d9dce0" : r("c") < 0.28 ? wyb("c", [kolki], 110) : kolki };
}
/** Komórka koloru spodu do odcisku wizualnego pary. */
export const komorkaPodeszwy = (k: KoloryPodeszwy): string => `${k.tryb}${komorkaKoloru(k.plyta)}${k.tryb ? "/" + komorkaKoloru(k.druga) : ""}|${komorkaKoloru(k.kolki)}`;
