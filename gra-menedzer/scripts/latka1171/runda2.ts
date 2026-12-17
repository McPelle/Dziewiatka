// Skaner twarzy — runda 2 jakości: zbiory twarzy z pikselami (do pracy bez przeglądarki) i ocena silnika na nich.
//   npx tsx scripts/latka1171/runda2.ts zbior <nazwa> <n> <ziarno> <dna0>   — render (przód + bok) → detektor → TMP/r2_<nazwa>.json
//                                                                            + piksele przodu (gzip) TMP/r2px/<dna>.gz
//   npx tsx scripts/latka1171/runda2.ts ocen <nazwa> [--json plik]          — skan każdej twarzy (silnik z src/) i miary jakości
//   npx tsx scripts/latka1171/runda2.ts ucz [uczące] [walidacyjny]          — klasyfikatory fryzury/zarostu + regresja kształtu → kalibracja.ts
// Zbiory: „uczacy” (ziarno 777, dna0 90001) + „uczacy2” (ziarno 778, dna0 3000001) — strojenie i kalibracja i „walid” (ziarno 20261216, dna0 5000 — te
// same twarze co tester, tylko do sprawdzenia, nigdy do strojenia). Twarze = WYŁĄCZNIE rendery naszej głowy ze znanymi parametrami.
// Piksele zostają w katalogu tymczasowym (scratchpad), nie w repozytorium i nie w grze.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { KALIBRACJA, MORFY_SKANU, skanujTwarz, type ObrazRGBA, type WynikSkanu } from "../../src/engine/skanerTwarzy";
import { dE, hex, lab } from "../../src/engine/skanerTwarzy/kolory";
import { losujTwarzeR2, type Twarz } from "./ucz";
import { opcjeSkanu } from "../../src/ui/skaner/adapter";
import { wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { KOLORY_OCZU_EDYTOR, KOLORY_WLOSOW_EDYTOR } from "../../src/ui/three/twarzParametry";
import { TMP } from "./przegladarka";
import { rozklad, type Klasyfikator } from "../../src/engine/skanerTwarzy/cechy";
import { RODZINY_FRYZUR } from "../../src/engine/skanerTwarzy/wyglad";
import type { Kalibracja, RegresjaKsztaltu } from "../../src/engine/skanerTwarzy/kalibracja";
import { rozwiazSPD } from "../../src/engine/skanerTwarzy/algebra";
import { zakresMorfu } from "../../src/ui/three/twarzParametry";
const GRA = path.resolve(__dirname, "../..");

export type Det = { punkty: number[]; mimika: Record<string, number>; szer: number; wys: number };
export type Probka2 = Twarz & { przod: Det | null; detBok: Det | null };
export const POLE = (17 * Math.PI) / 180; // kamera portretu gry
const PX = path.join(TMP, "r2px");
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

/** Rodzina fryzury edytora (FRYZURY_EDYTORA): to, co da się rozróżnić na zdjęciu z przodu. Undercut i krótkie boki to
 *  krótkie włosy. Długie włosy naszej głowy są zaczesane do tyłu (zaczesane/przedziałek/grzywka z długością ≥ 2,6, kok,
 *  dredy) — z przodu wyglądają jak gładkie zaczesane, więc to jedna rodzina (długość gracz ustawia suwakiem). */
export function rodzinaFryzury(f: number, _dl = 1): string {
  if (f === 2) return "ogolona";
  if (f === 1) return "maszynka";
  if (f === 5 || f === 9) return "krecone";
  if (f === 6 || f === 7 || f === 8 || f === 10 || f === 11) return "gladkie";
  return "krotkie"; // 0 krótkie, 3 undercut, 4 krótkie boki
}

async function zbior(nazwa: string, n: number, ziarno: number, dna0: number) {
  const { otworz } = await import("./przegladarka");
  fs.mkdirSync(PX, { recursive: true });
  const p = await otworz(); await p.wywolaj("przygotuj"); const zb: Probka2[] = [];
  try {
    for (const t of losujTwarzeR2(n, ziarno, dna0)) {
      const osoba = { dna: t.dna, seed: `kz${t.dna}`, wiek: 24, rola: "zawodnik" };
      const det = async (w: object, px: boolean) => {
        const d = await p.wywolaj<(Det & { rgba: string }) | null>("wykryj", await p.wywolaj<string>("renderuj", osoba, t.v, { ...w, rozmiar: 640 }));
        if (!d) return null;
        if (px) fs.writeFileSync(path.join(PX, `${t.dna}.gz`), zlib.gzipSync(Buffer.from(d.rgba, "base64"), { level: 6 }));
        return { punkty: d.punkty.map((x) => Math.round(x * 100) / 100), mimika: d.mimika, szer: d.szer, wys: d.wys };
      };
      zb.push({ ...t, przod: await det({ obrot: 0.04, pochylenie: 0.03 }, true), detBok: await det({ obrot: t.bok, pochylenie: 0.02 }, false) });
      if (zb.length % 10 === 0) console.log(`  ${zb.length}/${n}`);
    }
  } finally { await p.zamknij(); }
  const plik = path.join(TMP, `r2_${nazwa}.json`); fs.writeFileSync(plik, JSON.stringify(zb)); console.log(`${plik}: ${zb.length} twarzy`);
}

/** Zbiór (albo kilka po przecinku, np. „uczacy,uczacy2”). */
export function wczytaj(nazwa: string): Probka2[] { return nazwa.split(",").flatMap((n) => JSON.parse(fs.readFileSync(path.join(TMP, `r2_${n}.json`), "utf8")) as Probka2[]); }
export function piksele(z: Probka2): ObrazRGBA { const d = zlib.gunzipSync(fs.readFileSync(path.join(PX, `${z.dna}.gz`))); return { szer: z.przod!.szer, wys: z.przod!.wys, dane: new Uint8Array(d.buffer, d.byteOffset, d.length) }; }
export const zdjecie = (d: Det, obraz?: ObrazRGBA) => ({ punkty: d.punkty, szer: d.szer, wys: d.wys, obraz, mimika: d.mimika, pole: POLE, ileTwarzy: 1 });
export function skan(z: Probka2, zBokiem: boolean, obraz?: ObrazRGBA): WynikSkanu {
  const baza = wartosciBazowe(z.dna, 180, 24);
  const opc = opcjeSkanu({ dna: z.dna, wiek: 24, rola: "zawodnik" }, baza, baza);
  return skanujTwarz(zdjecie(z.przod!, obraz ?? piksele(z)), zBokiem && z.detBok ? zdjecie(z.detBok) : null, opc);
}

/** Miary jakości (te same definicje co w testerze). */
export function miary(wyn: { z: Probka2; w1: WynikSkanu; w2: WynikSkanu | null }[], mierzone: string[]) {
  const sredniaPop = (m: string) => KALIBRACJA.ksztalt?.[m]?.[0] ?? 0;
  const mae = (w: WynikSkanu | null, z: Probka2, lista = MORFY_SKANU) => (w?.dopasowanie ? sr(lista.map((m) => Math.abs(w.dopasowanie!.morfy[m] - z.v["m_" + m]))) : NaN);
  const mae0 = (z: Probka2, lista: readonly string[]) => sr(lista.map((m) => Math.abs(sredniaPop(m) - z.v["m_" + m])));
  const z2 = wyn.filter((x) => x.w2);
  const blisko = (a: number | undefined, b: number, pal: string[]) => a != null && (a === b || dE(lab(hex(pal[a])), lab(hex(pal[b]))) < 14);
  const RODZINA = [0, 0, 0, 1, 1, 1, 2, 2, 2, 0];
  const SAS: Record<number, number[]> = { 0: [0], 1: [1, 2], 2: [2, 1, 3], 3: [3, 2], 4: [4], 5: [5, 6, 1], 6: [6, 5] };
  const wl = wyn.filter((x) => x.z.v.fryzura !== 2);
  const v = (x: { w1: WynikSkanu }) => x.w1.wyglad.v;
  const styl = wyn.map((x) => [rodzinaFryzury(x.z.v.fryzura, x.z.v.dlugosc), rodzinaFryzury(v(x).fryzura ?? -1, v(x).dlugosc ?? 1)] as const);
  const naMorf: Record<string, [number, number, number]> = {};
  for (const m of MORFY_SKANU) naMorf[m] = [sr(wyn.map((x) => Math.abs(x.w1.dopasowanie!.morfy[m] - x.z.v["m_" + m]))), sr(z2.map((x) => Math.abs(x.w2!.dopasowanie!.morfy[m] - x.z.v["m_" + m]))), sr(wyn.map((x) => Math.abs(sredniaPop(m) - x.z.v["m_" + m])))];
  return {
    n: wyn.length,
    mae0: sr(wyn.map((x) => mae0(x.z, MORFY_SKANU))), maePrzod: sr(wyn.map((x) => mae(x.w1, x.z))), maeDwa: sr(z2.map((x) => mae(x.w2, x.z))),
    ileMierzonych: mierzone.length,
    mierz0: sr(wyn.map((x) => mae0(x.z, mierzone))), mierzPrzod: sr(wyn.map((x) => mae(x.w1, x.z, mierzone))), mierzDwa: sr(z2.map((x) => mae(x.w2, x.z, mierzone))),
    rmsMm: sr(wyn.map((x) => x.w1.dopasowanie?.rmsMm ?? 99)),
    karnacja: sr(wyn.map((x) => Math.abs((v(x).karnacja ?? 99) - x.z.v.karnacja))),
    oczyRodzina: sr(wyn.map((x) => (RODZINA[v(x).kolorOczu ?? -1] === RODZINA[x.z.v.kolorOczu] ? 1 : 0))),
    oczy: sr(wyn.map((x) => (blisko(v(x).kolorOczu, x.z.v.kolorOczu, KOLORY_OCZU_EDYTOR) ? 1 : 0))),
    wlosy: sr(wl.map((x) => (blisko(v(x).kolorWlosow, x.z.v.kolorWlosow, KOLORY_WLOSOW_EDYTOR) ? 1 : 0))),
    zarost: sr(wyn.map((x) => ((SAS[x.z.v.zarost] ?? []).includes(v(x).zarost ?? -1) ? 1 : 0))),
    zarostDokladnie: sr(wyn.map((x) => (x.z.v.zarost === v(x).zarost ? 1 : 0))),
    falszywyZarost: wyn.filter((x) => x.z.v.zarost === 0 && (v(x).zarost ?? 0) !== 0).length,
    brakZarostu: wyn.filter((x) => x.z.v.zarost !== 0 && (v(x).zarost ?? 0) === 0).length,
    bezZarostu: wyn.filter((x) => x.z.v.zarost === 0).length,
    styl: sr(styl.map(([a, b]) => (a === b ? 1 : 0))),
    /** trafienie wśród 2–3 wariantów do wyboru po skanie (bez wariantów = pierwszy wybór) */
    stylTop3: sr(wyn.map((x, i) => { const w = x.w1.wyglad.warianty?.fryzura; return (w?.length ? w.some((q) => rodzinaFryzury(q.v.fryzura, q.v.dlugosc) === styl[i][0]) : styl[i][0] === styl[i][1]) ? 1 : 0; })),
    zarostTop3: sr(wyn.map((x) => { const w = x.w1.wyglad.warianty?.zarost; return (w?.length ? w.some((q) => q.v.zarost === x.z.v.zarost) : v(x).zarost === x.z.v.zarost) ? 1 : 0; })),
    falszywaOgolona: styl.filter(([a, b]) => b === "ogolona" && a !== "ogolona").length,
    ogolonaRozpoznana: sr(styl.filter(([a]) => a === "ogolona").map(([, b]) => (b === "ogolona" || b === "maszynka" ? 1 : 0))),
    linia: sr(wl.map((x) => Math.abs((v(x).linia ?? 0) - (x.z.v.linia ?? 0)))),
    naMorf,
    pomylkiStylu: styl.map(([a, b], i) => [a, b, wyn[i].z.dna] as const).filter(([a, b]) => a !== b).map(([a, b, d]) => `${a}→${b}#${d}`),
    pomylkiZarostu: wyn.filter((x) => x.z.v.zarost !== v(x).zarost).map((x) => `${x.z.dna}:${x.z.v.zarost}→${v(x).zarost}`),
  };
}

export function ocen(nazwa: string, log = true) {
  const zb = wczytaj(nazwa).filter((z) => z.przod);
  const wyn = zb.map((z) => { const o = piksele(z); return { z, w1: skan(z, false, o), w2: z.detBok ? skan(z, true, o) : null }; });
  const mierzone = MORFY_SKANU.filter((m) => (KALIBRACJA.ksztalt?.[m]?.[2] ?? 1) > 0 || !!KALIBRACJA.regresja?.przod?.[m]);
  const r = miary(wyn, mierzone);
  if (log) {
    const { naMorf, pomylkiStylu, pomylkiZarostu, ...reszta } = r;
    console.log(JSON.stringify(reszta, (_, x) => (typeof x === "number" ? +x.toFixed(3) : x)));
    console.log("pomyłki stylu:", pomylkiStylu.join(" ")); console.log("pomyłki zarostu:", pomylkiZarostu.join(" "));
    console.log("na morf (przód | przód+bok | przeciętna):", Object.entries(naMorf).map(([m, [a, b, c]]) => `${m} ${a.toFixed(2)}|${b.toFixed(2)}|${c.toFixed(2)}`).join(", "));
  }
  return { r, wyn };
}

// ——— uczenie: klasyfikatory fryzury i zarostu, regresja kształtu → kalibracja.ts ———
type K = Klasyfikator;
function standaryzuj(X: number[][]) { const d = X[0].length; const mu = Array.from({ length: d }, (_, j) => sr(X.map((x) => x[j]))); const sd = mu.map((m, j) => Math.sqrt(sr(X.map((x) => (x[j] - m) ** 2))) || 1); return { mu, sd }; }
/** Klasyfikator: zespół małych sieci (1 warstwa ukryta tanh, softmax), L2, Adam, wagi klas wyrównane. */
export function uczSiec(X: number[][], y: number[], H: number, lam: number, ile = 3, iter = 500): K {
  const klasy = [...new Set(y)].sort((a, b) => a - b); const C = klasy.length; const { mu, sd } = standaryzuj(X); const d = mu.length;
  const Z = X.map((x) => x.map((v, j) => (v - mu[j]) / sd[j])); const yi = y.map((c) => klasy.indexOf(c));
  const licz = klasy.map((_, c) => yi.filter((q) => q === c).length); const wk = yi.map((c) => X.length / (C * licz[c]));
  const r4 = (v: number) => +v.toPrecision(4);
  const sieci = Array.from({ length: ile }, (_, e) => {
    let s = e + 1; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296 - 0.5; };
    const W1 = Array.from({ length: H }, () => Array.from({ length: d + 1 }, () => (r() * 2) / Math.sqrt(d)));
    const W2 = Array.from({ length: C }, () => Array.from({ length: H + 1 }, () => (r() * 2) / Math.sqrt(H)));
    const P = [W1, W2]; const m1 = P.map((W) => W.map((w) => w.map(() => 0))), v1 = P.map((W) => W.map((w) => w.map(() => 0)));
    for (let it = 1; it <= iter; it++) {
      const G = P.map((W) => W.map((w) => w.map(() => 0)));
      Z.forEach((z, n) => {
        const h = W1.map((w) => Math.tanh(w[0] + z.reduce((a, v, j) => a + v * w[j + 1], 0)));
        const o = W2.map((w) => w[0] + h.reduce((a, v, j) => a + v * w[j + 1], 0)); const mx = Math.max(...o); const ex = o.map((v) => Math.exp(v - mx)); const S = ex.reduce((a, v) => a + v, 0);
        const go = ex.map((v, c) => ((v / S - (yi[n] === c ? 1 : 0)) * wk[n]) / X.length); const gh = h.map(() => 0);
        for (let c = 0; c < C; c++) { G[1][c][0] += go[c]; for (let j = 0; j < H; j++) { G[1][c][j + 1] += go[c] * h[j]; gh[j] += go[c] * W2[c][j + 1]; } }
        for (let j = 0; j < H; j++) { const g = gh[j] * (1 - h[j] * h[j]); G[0][j][0] += g; for (let q = 0; q < d; q++) G[0][j][q + 1] += g * z[q]; }
      });
      P.forEach((W, a) => W.forEach((w, i) => w.forEach((_, j) => { const g = G[a][i][j] + (j ? lam * w[j] : 0); m1[a][i][j] = 0.9 * m1[a][i][j] + 0.1 * g; v1[a][i][j] = 0.999 * v1[a][i][j] + 0.001 * g * g; w[j] -= (0.01 * (m1[a][i][j] / (1 - 0.9 ** it))) / (Math.sqrt(v1[a][i][j] / (1 - 0.999 ** it)) + 1e-8); })));
    }
    return { W1: W1.map((w) => w.map(r4)), W2: W2.map((w) => w.map(r4)) };
  });
  return { klasy, mu: mu.map(r4), sd: sd.map(r4), sieci };
}
const prob = (x: number[], k: K, C: number) => rozklad(x, k, C);
/** Przewidywania z walidacji krzyżowej (5 części) — do doboru progów bez oszukiwania na zbiorze uczącym. */
function cvProb(X: number[][], y: number[], H: number, lam: number, C: number): number[][] {
  const out: number[][] = new Array(X.length);
  for (let f = 0; f < 5; f++) { const tr = X.map((_, i) => i).filter((i) => i % 5 !== f); const k = uczSiec(tr.map((i) => X[i]), tr.map((i) => y[i]), H, lam, 1); X.forEach((x, i) => { if (i % 5 === f) out[i] = prob(x, k, C); }); }
  return out;
}
const decWlosy = (p: number[], prog: number) => { let r = p.indexOf(Math.max(...p)); if (r === 2 && p[r] < prog) { const q = p.slice(); q[2] = -1; r = q.indexOf(Math.max(...q)); } return r; };
const decZarost = (p: number[], prog: number) => { if (1 - p[0] < prog) return 0; const q = p.slice(); q[0] = -1; return q.indexOf(Math.max(...q)); };
const SAS: Record<number, number[]> = { 0: [0], 1: [1, 2], 2: [2, 1, 3], 3: [3, 2], 4: [4], 5: [5, 6, 1], 6: [6, 5] };

/** Grzbietowa regresja liniowa z wyrazem wolnym (cechy standaryzowane). */
function ridge(X: number[][], y: number[], lam: number) {
  const d = X[0].length; const my = sr(y); const mx = Array.from({ length: d }, (_, j) => sr(X.map((x) => x[j])));
  const H = new Float64Array(d * d), g = new Float64Array(d);
  X.forEach((x, n) => { for (let a = 0; a < d; a++) { const xa = x[a] - mx[a]; g[a] += xa * (y[n] - my); for (let b = 0; b < d; b++) H[a * d + b] += xa * (x[b] - mx[b]); } });
  for (let a = 0; a < d; a++) H[a * d + a] += lam;
  const w = rozwiazSPD(H, g, d) ?? new Float64Array(d); const b = my - mx.reduce((s, m, j) => s + m * w[j], 0);
  return { b, w: Array.from(w) };
}
const przewidz = (x: number[], r: { b: number; w: number[] }) => r.b + x.reduce((s, v, j) => s + v * r.w[j], 0);

function ucz(nUcz: string, nWal: string) {
  const kal = KALIBRACJA as Kalibracja; delete kal.klasyWlosow; delete kal.klasyZarostu; delete kal.regresja; // surowy punkt wyjścia
  const licz = (nazwa: string) => wczytaj(nazwa).filter((z) => z.przod).map((z) => { const o = piksele(z); return { z, w1: skan(z, false, o), w2: z.detBok ? skan(z, true, o) : null }; });
  const U = licz(nUcz), V = licz(nWal); console.log(`uczący ${U.length}, walidacyjny ${V.length}`);
  const RODZ = RODZINY_FRYZUR.map((r) => r.nazwa);
  // —— fryzura ——
  const XW = U.map((x) => x.w1.cechy!.wlosy), yW = U.map((x) => RODZ.indexOf(rodzinaFryzury(x.z.v.fryzura, x.z.v.dlugosc)));
  let best = { H: 0, lam: 0, prog: 0, acc: -1 };
  for (const H of [8, 16]) for (const lam of [0.01]) { const P = cvProb(XW, yW, H, lam, RODZ.length); for (const prog of [0.4, 0.5, 0.6, 0.7, 0.8]) { const d = P.map((p) => decWlosy(p, prog)); const fp = d.filter((c, i) => c === 2 && yW[i] !== 2).length; const acc = sr(d.map((c, i) => (c === yW[i] ? 1 : 0))) - fp * 0.05; if (acc > best.acc) best = { H, lam, prog, acc }; } }
  kal.klasyWlosow = uczSiec(XW, yW, best.H, best.lam); kal.progOgolonej = best.prog;
  const walW = V.map((x) => { const p = prob(x.w1.cechy!.wlosy, kal.klasyWlosow!, RODZ.length); const y = RODZ.indexOf(rodzinaFryzury(x.z.v.fryzura, x.z.v.dlugosc)); const kol = p.map((_, i) => i).sort((a, b) => p[b] - p[a]); return [y, decWlosy(p, best.prog), kol.slice(0, 3).includes(y) ? 1 : 0]; });
  console.log(`fryzura: sieć ${best.H}, λ ${best.lam}, próg ogolonej ${best.prog}, CV ${best.acc.toFixed(3)}; walidacja ${sr(walW.map(([a, b]) => (a === b ? 1 : 0))).toFixed(3)} (top-3 ${sr(walW.map((x) => x[2])).toFixed(3)}), fałszywe „ogolona” ${walW.filter(([a, b]) => b === 2 && a !== 2).length}`);
  // —— zarost ——
  const XZ = U.map((x) => x.w1.cechy!.zarost), yZ = U.map((x) => x.z.v.zarost);
  let bz = { H: 0, lam: 0, prog: 0, acc: -1 };
  for (const H of [8, 16]) for (const lam of [0.01]) { const P = cvProb(XZ, yZ, H, lam, 7); for (const prog of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) { const d = P.map((p) => decZarost(p, prog)); const fp = d.filter((c, i) => c !== 0 && yZ[i] === 0).length; const acc = sr(d.map((c, i) => (c === yZ[i] ? 1 : 0))) - fp * 0.05; if (acc > bz.acc) bz = { H, lam, prog, acc }; } }
  kal.klasyZarostu = uczSiec(XZ, yZ, bz.H, bz.lam); kal.progZarostu = bz.prog;
  const walZ = V.map((x) => { const p = prob(x.w1.cechy!.zarost, kal.klasyZarostu!, 7); const y = x.z.v.zarost; const t = decZarost(p, bz.prog); const kol = [t, ...p.map((_, i) => i).filter((i) => i !== t).sort((a, b) => p[b] - p[a])]; return [y, t, kol.slice(0, 3).includes(y) ? 1 : 0]; });
  console.log(`zarost: sieć ${bz.H}, λ ${bz.lam}, próg ${bz.prog}, CV (dokładnie) ${bz.acc.toFixed(3)}; walidacja dokładnie ${sr(walZ.map(([a, b]) => (a === b ? 1 : 0))).toFixed(3)}, z sąsiednią ${sr(walZ.map(([a, b]) => ((SAS[a] ?? []).includes(b) ? 1 : 0))).toFixed(3)} (top-3 ${sr(walZ.map((x) => x[2])).toFixed(3)}), fałszywe ${walZ.filter(([a, b]) => a === 0 && b !== 0).length}`);
  // —— kształt: regresja z surowych odczytów i reszt ——
  const kk = kal.ksztalt!; const pm = (m: string) => kk[m][0];
  const cechyRaw = (w: WynikSkanu) => [...MORFY_SKANU.map((m) => w.cechy!.morfySurowe[m] - pm(m)), ...w.cechy!.ksztalt];
  const reg: RegresjaKsztaltu = { mu: [], sd: [], przod: {}, dwa: {} };
  const wszystkie = [...U.map((x) => x.w1.cechy!.ksztalt), ...U.filter((x) => x.w2).map((x) => x.w2!.cechy!.ksztalt)];
  const st = standaryzuj(wszystkie); reg.mu = st.mu.map((v) => +v.toPrecision(4)); reg.sd = st.sd.map((v) => +v.toPrecision(4));
  const nM = MORFY_SKANU.length; const sdM = MORFY_SKANU.map((m) => Math.sqrt(sr(U.map((x) => (x.w1.cechy!.morfySurowe[m] - pm(m)) ** 2))) || 1);
  const zst = (c: number[]) => c.map((v, j) => (j < nM ? v / sdM[j] : (v - reg.mu[j - nM]) / (reg.sd[j - nM] || 1)));
  const tabela: string[] = [];
  for (const tryb of ["przod", "dwa"] as const) {
    const wyb = (L: typeof U) => L.filter((x) => tryb === "przod" || x.w2).map((x) => { const w = tryb === "przod" ? x.w1 : x.w2!; return { x: zst(cechyRaw(w)), t: x.z.v, stare: w.dopasowanie!.morfy }; });
    const u = wyb(U), v = wyb(V);
    for (const m of MORFY_SKANU) {
      const y = u.map((q) => q.t["m_" + m] - pm(m));
      let bl = { lam: 0, e: Infinity };
      for (const lam of [3, 10, 30, 100, 300, 1000]) { const e: number[] = []; for (let f = 0; f < 5; f++) { const tr = u.map((_, i) => i).filter((i) => i % 5 !== f); const r = ridge(tr.map((i) => u[i].x), tr.map((i) => y[i]), lam); u.forEach((q, i) => { if (i % 5 === f) e.push(Math.abs(przewidz(q.x, r) - y[i])); }); } if (sr(e) < bl.e) bl = { lam, e: sr(e) }; }
      const stareU = sr(u.map((q) => Math.abs(q.stare[m] - q.t["m_" + m])));
      const r = ridge(u.map((q) => q.x), y, bl.lam);
      const zakres = zakresMorfu(m) ?? [-1, 1.2]; const kl = (x: number) => Math.max(Math.min(0, zakres[0]), Math.min(zakres[1], x));
      const nowyV = sr(v.map((q) => Math.abs(kl(pm(m) + przewidz(q.x, r)) - q.t["m_" + m]))), staryV = sr(v.map((q) => Math.abs(q.stare[m] - q.t["m_" + m])));
      const zero = sr(v.map((q) => Math.abs(pm(m) - q.t["m_" + m])));
      const bierz = bl.e < stareU * 0.97 && nowyV < staryV * 0.97;
      tabela.push(`${tryb} ${m}: przeciętna ${zero.toFixed(3)} | było ${staryV.toFixed(3)} | regresja ${nowyV.toFixed(3)} (CV ${bl.e.toFixed(3)} vs ${stareU.toFixed(3)}, λ ${bl.lam})${bierz ? " ✓" : ""}`);
      if (!bierz) continue;
      // przeliczenie na wzór silnika: surowe odczyty bez standaryzacji, cechy reszt standaryzowane
      const w = [r.b, ...r.w.slice(0, nM).map((x, j) => x / sdM[j]), ...r.w.slice(nM)].map((x) => +x.toPrecision(4));
      reg[tryb][m] = { w, zysk: +Math.max(0.15, Math.min(1, 1 - nowyV / Math.max(1e-6, zero))).toFixed(2) };
    }
  }
  console.log(tabela.join("\n"));
  kal.regresja = reg;
  const plik = path.join(GRA, "src/engine/skanerTwarzy/kalibracja.ts"); const txt = fs.readFileSync(plik, "utf8");
  const i0 = txt.indexOf("export const KALIBRACJA: Kalibracja = "); const i1 = txt.indexOf("; //", i0);
  fs.writeFileSync(plik, txt.slice(0, i0) + `export const KALIBRACJA: Kalibracja = ${JSON.stringify(kal)}` + txt.slice(i1));
  console.log("zapisano", plik, `— regresja: przód ${Object.keys(reg.przod).join(", ") || "—"}; przód + bok ${Object.keys(reg.dwa).join(", ") || "—"}`);
}

const [tryb, ...a] = process.argv[1]?.includes("runda2") ? process.argv.slice(2) : [];
if (tryb === "zbior") zbior(a[0], +a[1], +a[2], +a[3]).catch((e) => { console.error(e); process.exit(1); });
else if (tryb === "ocen") { const { r } = ocen(a[0]); const i = a.indexOf("--json"); if (i >= 0) fs.writeFileSync(a[i + 1], JSON.stringify(r)); }
else if (tryb === "ucz") ucz(a[0] ?? "uczacy,uczacy2", a[1] ?? "walid");
else if (tryb) { console.error("tryb: zbior | ocen | ucz"); process.exit(1); }
