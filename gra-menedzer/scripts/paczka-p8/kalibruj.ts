// Paczka P8 — uczenie korekty zdjęć prawdziwych („runda 3” skanera) → scripts/paczka-p8/kalibracja-zdjec.json.
//   npx tsx scripts/paczka-p8/kalibruj.ts <etykiety.json>
// Etykiety: ręczny przegląd próbki zdjęć-wzorów (fryzura, zarost, karnacja 0–7, kolor włosów) — plik poza repozytorium
// (scratchpad), bo opisuje wygląd konkretnych osób; do repozytorium trafiają tylko wagi modeli (liczby).
// Uczenie na cechach liczonych przez silnik skanera (pamięć skanów narzędzia twarze.ts), walidacja krzyżowa 5-częściowa.
import fs from "node:fs";
import path from "node:path";
import { rozwiazSPD } from "../../src/engine/skanerTwarzy/algebra";
import { rozklad } from "../../src/engine/skanerTwarzy/cechy";
import { uczSiec } from "../latka1171/runda2";
import { normNazwy } from "../../src/data/twarzeRealne";
import { SCR, krajeOsobGry, wczytajKatalog } from "./osoby";
import { cechyKarnacji, cechyKoloruWlosow, cechyZarostu, priorKraju, ZAROST_KLASY, type KalibracjaZdjec } from "./korekta";
import type { Skan } from "./twarze";

type Et = { fryz: string; zarost: number; skora: number; kolor: string };
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

function ridge(X: number[][], y: number[], lam: number) {
  const d = X[0].length; const mu = Array.from({ length: d }, (_, j) => sr(X.map((x) => x[j])));
  const sd = mu.map((m, j) => Math.sqrt(sr(X.map((x) => (x[j] - m) ** 2))) || 1);
  const Z = X.map((x) => x.map((v, j) => (v - mu[j]) / sd[j])); const b = sr(y);
  const H = new Float64Array(d * d), g = new Float64Array(d);
  Z.forEach((z, n) => { for (let a = 0; a < d; a++) { g[a] += z[a] * (y[n] - b); for (let c = 0; c < d; c++) H[a * d + c] += z[a] * z[c]; } });
  for (let a = 0; a < d; a++) H[a * d + a] += lam;
  const w = Array.from(rozwiazSPD(H, g, d) ?? new Float64Array(d)).map((x) => +x.toPrecision(5));
  return { mu: mu.map((x) => +x.toPrecision(5)), sd: sd.map((x) => +x.toPrecision(5)), w, b: +b.toPrecision(5) };
}
const przewidz = (x: number[], m: ReturnType<typeof ridge>) => m.b + x.reduce((a, v, i) => a + m.w[i] * ((v - m.mu[i]) / m.sd[i]), 0);
function cvRidge(X: number[][], y: number[], lam: number) {
  const e: number[] = [];
  for (let f = 0; f < 5; f++) { const tr = X.map((_, i) => i).filter((i) => i % 5 !== f); const m = ridge(tr.map((i) => X[i]), tr.map((i) => y[i]), lam); X.forEach((x, i) => { if (i % 5 === f) e.push(Math.abs(przewidz(x, m) - y[i])); }); }
  return sr(e);
}

/** Predykcje spoza próby (walidacja krzyżowa) — do rozciągnięcia skali (ridge ściąga skrajne karnacje do średniej). */
function oof(X: number[][], y: number[], lam: number) {
  const p = new Array<number>(X.length).fill(0);
  for (let f = 0; f < 5; f++) { const tr = X.map((_, i) => i).filter((i) => i % 5 !== f); const m = ridge(tr.map((i) => X[i]), tr.map((i) => y[i]), lam); X.forEach((x, i) => { if (i % 5 === f) p[i] = przewidz(x, m); }); }
  return p;
}
function main() {
  const plik = process.argv[2]; if (!plik) { console.error("podaj plik etykiet"); process.exit(1); }
  const et = JSON.parse(fs.readFileSync(plik, "utf8")) as Record<string, Et>;
  const cache = JSON.parse(fs.readFileSync(path.join(SCR, "p8_cache/skany.json"), "utf8")) as Record<string, Skan>;
  const kat = new Map(wczytajKatalog().map((k) => [k.id, k] as const)); const kraje = krajeOsobGry();
  const prior = (id: string) => { const k = kat.get(id)!; return priorKraju(kraje.get(normNazwy(`${k.imie} ${k.nazwisko}`)) ?? "Polska"); };
  const ids = Object.keys(et).filter((i) => cache[i]?.sur && kat.has(i)).sort();
  // karnacja
  const Xk = ids.map((i) => cechyKarnacji(cache[i].sur!, prior(i))), yk = ids.map((i) => et[i].skora);
  let best = { lam: 0, e: Infinity }; for (const lam of [1, 3, 10, 30]) { const e = cvRidge(Xk, yk, lam); if (e < best.e) best = { lam, e }; }
  const karnacja0 = ridge(Xk, yk, best.lam);
  // rozciągnięcie: y ≈ a + b·pred na predykcjach spoza próby (b ≥ 1) — ocena też spoza próby
  const pk = oof(Xk, yk, best.lam), mp = sr(pk), my = sr(yk);
  const bR = Math.max(1, Math.min(1.8, pk.reduce((a, p, i) => a + (p - mp) * (yk[i] - my), 0) / Math.max(1e-9, pk.reduce((a, p) => a + (p - mp) ** 2, 0))));
  const karnacja = { ...karnacja0, w: karnacja0.w.map((w) => +(w * bR).toPrecision(5)), b: +(my + bR * (karnacja0.b - mp)).toPrecision(5) };
  const maeR = sr(pk.map((p, i) => Math.abs(my + bR * (p - mp) - yk[i]))); const ocena: Record<string, number> = { n: ids.length, karnacjaMAE: +best.e.toFixed(3), karnacjaRozciag: +bR.toFixed(3), karnacjaMAErozciag: +maeR.toFixed(3), karnacjaMAEbazowa: +sr(yk.map((y) => Math.abs(y - sr(yk)))).toFixed(3), karnacjaMAEskaner: +sr(ids.map((i) => Math.abs((cache[i].v?.karnacja ?? 2) - et[i].skora))).toFixed(3) };
  // kolor włosów
  const KM: Record<string, number> = { c: 0, b: 1, j: 2, B: 3, r: 3 };
  const idw = ids.filter((i) => et[i].kolor in KM && (cache[i].sur!.wlosy || cache[i].sur!.wlosyPas));
  const Xw = idw.map((i) => cechyKoloruWlosow(cache[i].sur!, prior(i))), yw = idw.map((i) => KM[et[i].kolor]);
  best = { lam: 0, e: Infinity }; for (const lam of [1, 3, 10, 30]) { const e = cvRidge(Xw, yw, lam); if (e < best.e) best = { lam, e }; }
  const kolorWlosow = ridge(Xw, yw, best.lam); Object.assign(ocena, { kolorMAE: +best.e.toFixed(3), kolorMAEbazowa: +sr(yw.map((y) => Math.abs(y - 0))).toFixed(3) });
  // zarost (klasy ZAROST_KLASY: 0, 1, 2, 3, 4=bródka/wąsy)
  const ZM: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4 };
  const Xz = ids.map((i) => cechyZarostu(cache[i].sur!, prior(i))), yz = ids.map((i) => ZAROST_KLASY.indexOf(ZM[et[i].zarost] as 0));
  let bz = { H: 0, lam: 0, acc: -1 };
  for (const H of [2, 4, 8]) for (const lam of [0.05, 0.2, 0.5, 1]) {
    let ok = 0; for (let f = 0; f < 5; f++) { const tr = ids.map((_, i) => i).filter((i) => i % 5 !== f); const m = uczSiec(tr.map((i) => Xz[i]), tr.map((i) => yz[i]), H, lam, 3, 400); ids.forEach((_, i) => { if (i % 5 === f) { const p = rozklad(Xz[i], m, ZAROST_KLASY.length); if (p.indexOf(Math.max(...p)) === yz[i]) ok++; } }); }
    if (ok / ids.length > bz.acc) bz = { H, lam, acc: ok / ids.length };
  }
  const zarost = uczSiec(Xz, yz, bz.H, bz.lam, 3, 400);
  Object.assign(ocena, { zarostTrafnosc: +bz.acc.toFixed(3), zarostBazowa: +(yz.filter((y) => y === 0).length / yz.length).toFixed(3), zarostSkaner: +sr(ids.map((i) => ((ZM[cache[i].v?.zarost ?? 0] ?? 0) === ZM[et[i].zarost] ? 1 : 0))).toFixed(3) });
  const kal: KalibracjaZdjec = { wersja: 1, karnacja, kolorWlosow, zarost, ksztalt: 0.7, ocena };
  fs.writeFileSync(path.join(__dirname, "kalibracja-zdjec.json"), JSON.stringify(kal));
  console.log("ocena (walidacja krzyżowa):", JSON.stringify(ocena));
}
if (process.argv[1]?.includes("kalibruj")) main();
