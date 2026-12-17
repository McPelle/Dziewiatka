// Paczka P11 — uczenie modeli rundy 5 (kolor włosów, zarost) → scripts/paczka-p11/kalibracja-p11.json (same wagi).
//   npx tsx scripts/paczka-p11/kalibruj.ts <etykiety.json> [<etykiety2.json> …]
// Etykiety (przegląd ręczny, poza repozytorium — opisują wygląd konkretnych osób): { id: { zarost, kolor, … } } jak w P8.
// Ocena: walidacja krzyżowa 5-częściowa na tych samych osobach co P8 (porównanie przed/po w README).
import fs from "node:fs";
import path from "node:path";
import { rozwiazSPD } from "../../src/engine/skanerTwarzy/algebra";
import { normNazwy } from "../../src/data/twarzeRealne";
import { krajeOsobGry, wczytajKatalog, SCR } from "../paczka-p8/osoby";
import { priorKraju } from "../paczka-p8/korekta";
import type { Skan } from "../paczka-p8/twarze";
import { PLIK_CECH, type CechyP11 } from "./cechy";
import { cechyKoloruP11, cechyZarostuP11, softmax, type KalibracjaP11 } from "./korekta";

type Et = { zarost: number; kolor: string };
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
function standard(X: number[][]) { const d = X[0].length; const mu = Array.from({ length: d }, (_, j) => sr(X.map((x) => x[j]))); const sd = mu.map((m, j) => Math.sqrt(sr(X.map((x) => (x[j] - m) ** 2))) || 1); return { mu, sd }; }
function ridge(X: number[][], y: number[], lam: number) {
  const { mu, sd } = standard(X); const d = mu.length; const Z = X.map((x) => x.map((v, j) => (v - mu[j]) / sd[j])); const b = sr(y);
  const H = new Float64Array(d * d), g = new Float64Array(d);
  Z.forEach((z, n) => { for (let a = 0; a < d; a++) { g[a] += z[a] * (y[n] - b); for (let c = 0; c < d; c++) H[a * d + c] += z[a] * z[c]; } });
  for (let a = 0; a < d; a++) H[a * d + a] += lam;
  return { mu, sd, w: Array.from(rozwiazSPD(H, g, d) ?? new Float64Array(d)), b };
}
const przew = (x: number[], m: ReturnType<typeof ridge>) => m.b + x.reduce((a, v, i) => a + m.w[i] * ((v - m.mu[i]) / m.sd[i]), 0);
function uczSoftmax(X: number[][], y: number[], lam: number, K = 4): KalibracjaP11["zarost"] {
  const { mu, sd } = standard(X); const Z = X.map((x) => [...x.map((v, j) => (v - mu[j]) / sd[j]), 1]); const d = Z[0].length;
  const W = Array.from({ length: d }, () => new Array<number>(K).fill(0));
  for (let it = 0; it < 1500; it++) {
    const G = Array.from({ length: d }, () => new Array<number>(K).fill(0));
    Z.forEach((z, n) => { const l = W[0].map((_, k) => z.reduce((a, v, i) => a + v * W[i][k], 0)); const mx = Math.max(...l); const e = l.map((q) => Math.exp(q - mx)); const s = e.reduce((a, b) => a + b, 0);
      for (let k = 0; k < K; k++) { const r = e[k] / s - (y[n] === k ? 1 : 0); for (let i = 0; i < d; i++) G[i][k] += (z[i] * r) / Z.length; } });
    for (let i = 0; i < d; i++) for (let k = 0; k < K; k++) W[i][k] -= 0.5 * (G[i][k] + (i < d - 1 ? lam * W[i][k] : 0));
  }
  return { mu, sd, W: W.map((r) => r.map((x) => +x.toPrecision(5))) };
}

function main() {
  const pl = process.argv.slice(2); if (!pl.length) { console.error("podaj plik(i) etykiet"); process.exit(1); }
  const et: Record<string, Et> = Object.assign({}, ...pl.map((p) => JSON.parse(fs.readFileSync(p, "utf8"))));
  const cache = JSON.parse(fs.readFileSync(path.join(SCR, "p8_cache/skany.json"), "utf8")) as Record<string, Skan>;
  const cech = JSON.parse(fs.readFileSync(PLIK_CECH, "utf8")) as Record<string, CechyP11>;
  const kat = new Map(wczytajKatalog().map((k) => [k.id, k] as const)); const kraje = krajeOsobGry();
  const prior = (id: string) => { const k = kat.get(id)!; return priorKraju(kraje.get(normNazwy(`${k.imie} ${k.nazwisko}`)) ?? "Polska"); };
  const ids = Object.keys(et).filter((i) => cache[i]?.sur && cech[i] && kat.has(i)).sort();
  const ocena: Record<string, number> = { n: ids.length };
  // kolor włosów (0 czarne, 1 ciemny brąz, 2 jasny brąz, 3 blond/rude) — regresja + rozciągnięcie skali jak P8
  const KM: Record<string, number> = { c: 0, b: 1, j: 2, B: 3, r: 3 };
  const idw = ids.filter((i) => et[i].kolor in KM && (cache[i].sur!.wlosy || cache[i].sur!.wlosyPas) && cech[i].wl[0] > 0);
  const Xw = idw.map((i) => cechyKoloruP11(cache[i].sur!, cech[i], prior(i))), yw = idw.map((i) => KM[et[i].kolor]);
  let best = { lam: 3, e: Infinity }; let oofB: number[] = [];
  for (const lam of [3, 10, 30]) { const p = idw.map(() => 0); for (let f = 0; f < 5; f++) { const tr = idw.map((_, i) => i).filter((i) => i % 5 !== f); const m = ridge(tr.map((i) => Xw[i]), tr.map((i) => yw[i]), lam); idw.forEach((_, i) => { if (i % 5 === f) p[i] = przew(Xw[i], m); }); }
    const e = sr(p.map((q, i) => Math.abs(q - yw[i]))); if (e < best.e) { best = { lam, e }; oofB = p; } }
  const mp = sr(oofB), my = sr(yw);
  const bW = Math.max(1, Math.min(1.8, oofB.reduce((a, p, i) => a + (p - mp) * (yw[i] - my), 0) / Math.max(1e-9, oofB.reduce((a, p) => a + (p - mp) ** 2, 0))));
  const m0 = ridge(Xw, yw, best.lam);
  const kolorWlosow = { mu: m0.mu.map((x) => +x.toPrecision(5)), sd: m0.sd.map((x) => +x.toPrecision(5)), w: m0.w.map((w) => +(w * bW).toPrecision(5)), b: +(my + bW * (m0.b - mp)).toPrecision(5) };
  Object.assign(ocena, { kolorN: idw.length, kolorMAE: +best.e.toFixed(3), kolorMAErozciag: +sr(oofB.map((p, i) => Math.abs(my + bW * (p - mp) - yw[i]))).toFixed(3), kolorRozciag: +bW.toFixed(3) });
  // zarost (klasy jak P8: 0 brak, 1 kilkudniowy, 2 broda, 3 bródka/wąsy)
  const ZM: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 2, 4: 3, 5: 3, 6: 3 };
  const Xz = ids.map((i) => cechyZarostuP11(cache[i].sur!, cech[i])), yz = ids.map((i) => ZM[et[i].zarost] ?? 0);
  let bz = { lam: 0.003, acc: -1 };
  for (const lam of [0.003, 0.01, 0.03]) { let ok = 0; for (let f = 0; f < 5; f++) { const tr = ids.map((_, i) => i).filter((i) => i % 5 !== f); const m = uczSoftmax(tr.map((i) => Xz[i]), tr.map((i) => yz[i]), lam); ids.forEach((_, i) => { if (i % 5 === f) { const p = softmax(Xz[i], m); if (p.indexOf(Math.max(...p)) === yz[i]) ok++; } }); }
    if (ok / ids.length > bz.acc) bz = { lam, acc: ok / ids.length }; }
  const zarost = uczSoftmax(Xz, yz, bz.lam);
  Object.assign(ocena, { zarostTrafnosc: +bz.acc.toFixed(3), zarostBazowa: +(yz.filter((y) => y === 0).length / yz.length).toFixed(3) });
  const kal: KalibracjaP11 = { wersja: 1, kolorWlosow, zarost: { ...zarost, mu: zarost.mu.map((x) => +x.toPrecision(5)), sd: zarost.sd.map((x) => +x.toPrecision(5)) }, ocena };
  fs.writeFileSync(path.join(__dirname, "kalibracja-p11.json"), JSON.stringify(kal));
  console.log("ocena (walidacja krzyżowa):", JSON.stringify(ocena));
}
main();
