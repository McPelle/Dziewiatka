// LABORATORIUM MECZU 3D — rozgrywa tysiące meczów przez PRAWDZIWY silnik (engine/meczNaZywo) i nowy rdzeń 3D
// (src/ui/mecz3d: fizyka piłki i ciał, AI bez piłki, odgrywacz minuty) w trybie „pelny” (minuta silnika = 60 s gry).
// Porównuje statystyki z oficjalnymi wzorcami (wzorce3d.ts) i sprawdza PARYTET: gole i strzały w 3D = silnik (co do sztuki),
// posiadanie w 3D ≈ posiadanie silnika. Do kalibracji fizyki, AI i ruchu.
//   npx tsx scripts/mecz3d/laboratorium.ts [--mecze 200] [--poziom 1] [--ziarno 42] [--tryb pelny|skrot] [--json plik]
import { writeFileSync } from "node:fs";
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import type { StanGry } from "../../src/engine/types";
import { nastepnaMinuta, odgrywaczMeczu, znani } from "../../src/ui/mecz3d/most";
import { krokPilki, nowaPilka, R } from "../../src/ui/mecz3d/rdzen/pilka";
import { nawierzchnia } from "../../src/ui/mecz3d/rdzen/stale";
import { WZORCE_MECZ, WZORCE_NAWIERZCHNI } from "./wzorce3d";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +(arg("mecze", "60")!), POZIOM = +(arg("poziom", "1")!), TRYB = (arg("tryb", "pelny") as "pelny" | "skrot");
const ZIARNO = arg("ziarno", "42")!;
/** AI zawodnika sesji 6 (engine/aiZawodnika3d) zamiast AI rdzenia dla ruchu bez piłki */
const AI6 = !process.argv.includes("--ai-rdzen"); // domyślnie AI zawodnika sesji 6; --ai-rdzen — samo AI rdzenia (porównanie)
/** --sedziowie: AI zespołu sędziowskiego sesji 6 (engine/aiSedziow3d) — dystans sędziego i asystentów */
const SEDZ = process.argv.includes("--sedziowie");
let a = +ZIARNO || 42; // mulberry32 — silnik losuje przez Math.random (jak scripts/laboratorium)
Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface WynikMeczu3D {
  gole: number; strzaly: number; celne: number; podania: number; podCelne: number; faule: number; rozne: number; spalone: number; zolte: number; czerwone: number; karne: number;
  posSilnik: number; pos3D: number; /** sprinty z pola w 0–15′ i 75′–koniec */ sprintyOkna?: [number, number]; /** km sędziów (S, A1, A2, T) na 90 min */ sedziowieKm?: Record<string, number>; dystans: number[]; dystWys: number[]; sprinty: number[]; vSzczyt: number[]; strzalyKmh: number[]; /** długości podań bramkarzy [m] */ podaniaBramkarzy: number[];
  parytet: { gole: number; strzaly: number }; zawieszone: number; ms: number; wGrzeMin: number;
}

export function rozegrajMecz3D(s: StanGry, d: string, g: string, tryb: "pelny" | "skrot"): WynikMeczu3D {
  const t0 = performance.now();
  const m = rozpocznijMeczNaZywo(s, d, g);
  const o = odgrywaczMeczu(s, m, { tryb, aiSesji6: AI6, sedziowie: SEDZ });
  let zawis = 0, bladGoli = 0, bladStrz = 0;
  // sprinty > 25 km/h zawodników z pola w 0–15′ i 75–90′ (Bradley i in. 2009: spadek w końcówce 15–30%)
  const sumaSpr = () => [...o.ciala.values(), ...o.zeszli].filter((c) => !c.bramkarz).reduce((a, c) => a + c.sprinty, 0);
  let s15 = -1, s75 = -1, min75 = 0;
  while (!m.koniec) {
    const { wejscie } = nastepnaMinuta(s, m, znani(o));
    const g0 = o.zdarzenia.length;
    o.minuta(wejscie);
    let n = 0; while (!o.gotowa && n < 60 * 240) { o.krok(1 / 60); n++; }
    if (n >= 60 * 240) zawis++;
    if (s15 < 0 && m.min >= 15) s15 = sumaSpr(); if (s75 < 0 && m.min >= 75) s75 = sumaSpr(); if (s75 >= 0) min75++;
    const nowe = o.zdarzenia.slice(g0);
    const gole3 = nowe.filter((z) => z.typ === "gol").length, strz3 = nowe.filter((z) => z.typ === "strzal").length;
    if (gole3 !== wejscie.delta.gole[0] + wejscie.delta.gole[1]) bladGoli++;
    if (strz3 !== wejscie.delta.strz[0] + wejscie.delta.strz[1]) bladStrz++;
  }
  // zawodnicy z pola, którzy zagrali pełny mecz (nie schodzili, nie wchodzili): dystans jak raporty FIFA
  const pelni = [...o.ciala.values()].filter((c) => !c.bramkarz && !(m.zmianyLog.some((z) => z.wchodzi === c.id)));
  const pos = o.posiadanie[0] / Math.max(1, o.posiadanie[0] + o.posiadanie[1]);
  const skala = 90 * 60 / Math.max(1, o.t); // dystans normalizowany do 90 min (FIFA-F)
  return {
    gole: m.gd + m.gg, strzaly: m.staty.strz[0] + m.staty.strz[1], celne: m.staty.celne[0] + m.staty.celne[1],
    podania: o.podania[0][0] + o.podania[1][0], podCelne: o.podania[0][1] + o.podania[1][1],
    faule: m.staty.faule[0] + m.staty.faule[1], rozne: m.staty.rozne[0] + m.staty.rozne[1], spalone: m.staty.spalone[0] + m.staty.spalone[1],
    zolte: m.kartki.filter((k) => k.typ === "zolta").length, czerwone: m.kartki.filter((k) => k.typ === "czerwona").length,
    karne: m.komentarz.filter((c) => c.typ === "karny" && c.tekst.includes("RZUT KARNY")).length,
    posSilnik: m.staty.posN ? m.staty.posD / m.staty.posN : 0.5, pos3D: pos,
    dystans: pelni.map((c) => (c.dystans * skala) / 1000), dystWys: pelni.map((c) => c.dystWys * skala), sprinty: pelni.map((c) => c.sprinty * skala), vSzczyt: pelni.map((c) => c.vSzczyt * 3.6),
    // na 15 minut gry (75′ → koniec ma doliczony czas — normalizacja do 15 min)
    sprintyOkna: [Math.max(0, s15), (Math.max(0, sumaSpr() - Math.max(0, s75)) * 15) / Math.max(1, min75 - 1)] as [number, number],
    strzalyKmh: o.zdarzenia.filter((z) => z.typ === "strzal").map((z) => z.kmh ?? 0),
    podaniaBramkarzy: o.zdarzenia.filter((z) => z.typ === "podanie" && !!z.kto && (o.ciala.get(z.kto) ?? o.zeszli.find((c) => c.id === z.kto))?.bramkarz).map((z) => z.dl ?? 0),
    sedziowieKm: o.sedziowie.size ? Object.fromEntries([...o.sedziowie].map(([id, c]) => [id, (c.dystans * skala) / 1000])) : undefined,
    parytet: { gole: bladGoli, strzaly: bladStrz }, zawieszone: zawis, ms: performance.now() - t0, wGrzeMin: o.wGrze / 60,
  };
}

/** Testy nawierzchni FIFA na modelu piłki: odbicie z 2 m i toczenie z rampy 45° (1 m) — trawa naturalna i sztuczna, sucho. */
export function testyNawierzchni() {
  const out: { nawierzchnia: string; odbicie: number; toczenie: number }[] = [];
  for (const sztuczna of [false, true]) {
    const naw = nawierzchnia({ sztuczna });
    let s = nowaPilka(); s.p[1] = 2 + R; let odb = false, h = 0;
    for (let i = 0; i < 2000; i++) { const k = krokPilki(s, 1 / 480, { naw, bramki: false }); if (k === "murawa") odb = true; if (odb) h = Math.max(h, s.p[1] - R); if (odb && s.v[1] < 0) break; }
    // rampa 45°, 1 m: toczenie bez poślizgu powłoki (I = 2/3 mR²) → v = √(2gh / (1 + 2/3)); dystans od końca rampy
    const v0 = Math.sqrt((2 * 9.80665 * 1) / (1 + 2 / 3));
    s = nowaPilka(); s.v = [v0, 0, 0]; for (let i = 0; i < 60 * 60; i++) krokPilki(s, 1 / 120, { naw, bramki: false });
    out.push({ nawierzchnia: sztuczna ? "sztuczna" : "naturalna", odbicie: h, toczenie: s.p[0] });
  }
  return out;
}

const sr = (x: number[]) => (x.length ? x.reduce((p, q) => p + q, 0) / x.length : 0);
const pct = (x: number[], p: number) => { const v = [...x].sort((q, w) => q - w); return v[Math.min(v.length - 1, Math.floor(v.length * p))] ?? 0; };

async function main() {
  const s0 = nowaGra("Laboratorium 3D"); const liga = s0.ligi[POZIOM - 1]; s0.mojKlub = liga.kluby[0];
  const wyniki: WynikMeczu3D[] = [];
  let s = s0, kol = 0;
  const tStart = performance.now();
  while (wyniki.length < MECZE) {
    if (kol > 0 && kol % liga.terminarz.length === 0) { s = nowaGra("Laboratorium 3D"); s.mojKlub = s.ligi[POZIOM - 1].kluby[0]; }
    const pary = s.ligi[POZIOM - 1].terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) { if (wyniki.length >= MECZE) break; wyniki.push(rozegrajMecz3D(s, d, g, TRYB)); if (wyniki.length % 10 === 0) process.stderr.write(`  ${wyniki.length}/${MECZE} meczów…\n`); }
    for (const z of Object.values(s.zawodnicy)) { (z as { kondycja?: number }).kondycja = 100; }
  }
  const W = wyniki, n = W.length;
  const wart: Record<string, number> = {
    gole: sr(W.map((w) => w.gole)), strzaly: sr(W.map((w) => w.strzaly)), celne: sr(W.map((w) => w.celne)),
    podania: sr(W.map((w) => w.podania)), celnoscPodan: (100 * W.reduce((p, w) => p + w.podCelne, 0)) / Math.max(1, W.reduce((p, w) => p + w.podania, 0)),
    faule: sr(W.map((w) => w.faule)), rozne: sr(W.map((w) => w.rozne)), spalone: sr(W.map((w) => w.spalone)), zolte: sr(W.map((w) => w.zolte)), czerwone: sr(W.map((w) => w.czerwone)), karne: sr(W.map((w) => w.karne)),
    posiadanie60: (100 * W.filter((w) => Math.max(w.pos3D, 1 - w.pos3D) > 0.6).length) / n,
    dystans: sr(W.flatMap((w) => w.dystans)), dystWys: sr(W.flatMap((w) => w.dystWys)), sprinty: sr(W.flatMap((w) => w.sprinty)), vSzczyt: sr(W.flatMap((w) => w.vSzczyt)),
    vSzczytMax: Math.max(...W.flatMap((w) => w.vSzczyt)), strzalP95: pct(W.flatMap((w) => w.strzalyKmh), 0.95),
    bramkarzDlugie: (() => { const d = W.flatMap((w) => w.podaniaBramkarzy); return d.length ? (100 * d.filter((x) => x >= 32).length) / d.length : 0; })(),
  };
  { const a = W.reduce((p, w) => p + (w.sprintyOkna?.[0] ?? 0), 0), b = W.reduce((p, w) => p + (w.sprintyOkna?.[1] ?? 0), 0);
    console.log(`  sprinty > 25 km/h: 0–15′ ${a}, 75′–koniec (na 15 min) ${b.toFixed(0)} → zmiana ${a ? ((100 * (b - a)) / a).toFixed(0) : "—"}% (Bradley 2009: −15…−30%; cel −15…−25%)`); }
  console.log(`  posiadanie > 60%: 3D ${wart.posiadanie60.toFixed(0)}% meczów, silnik ${((100 * W.filter((w) => Math.max(w.posSilnik, 1 - w.posSilnik) > 0.6).length) / n).toFixed(0)}% (śr. |3D − silnik| ${(100 * sr(W.map((w) => Math.abs(w.pos3D - w.posSilnik)))).toFixed(1)} pp)`);
  const wiersze = WZORCE_MECZ.map((z) => {
    const v = wart[z.klucz]; const st = z.max ? (v <= z.wartosc ? "OK" : "ZA_DUŻO") : z.min ? (v >= z.wartosc ? "OK" : "ZA_MAŁO") : Math.abs(v - z.wartosc) <= z.tol ? "OK" : v > z.wartosc ? "ZA_DUŻO" : "ZA_MAŁO";
    return { metryka: z.nazwa, gra: +v.toFixed(2), wzorzec: z.max ? `≤ ${z.wartosc}` : `${z.wartosc} ± ${z.tol}`, status: st, zrodlo: z.zrodlo };
  });
  const naw = testyNawierzchni().map((x) => ({ ...x, odbicieOk: x.odbicie >= WZORCE_NAWIERZCHNI.odbicie[0] && x.odbicie <= WZORCE_NAWIERZCHNI.odbicie[1], toczenieOk: x.toczenie >= WZORCE_NAWIERZCHNI.toczenie[0] && x.toczenie <= WZORCE_NAWIERZCHNI.toczenie[1] }));
  const parytet = {
    minutyBezZgodnosciGoli: W.reduce((p, w) => p + w.parytet.gole, 0), minutyBezZgodnosciStrzalow: W.reduce((p, w) => p + w.parytet.strzaly, 0),
    roznicaPosiadania: sr(W.map((w) => Math.abs(w.pos3D - w.posSilnik) * 100)), zawieszoneMinuty: W.reduce((p, w) => p + w.zawieszone, 0),
  };
  const raport = { mecze: n, poziom: POZIOM, tryb: TRYB, ai: AI6 ? "sesja6" : "rdzen", ziarno: ZIARNO, msNaMecz: Math.round(sr(W.map((w) => w.ms))), czasCalkowityS: Math.round((performance.now() - tStart) / 1000), pilkaWGrzeMin: +sr(W.map((w) => w.wGrzeMin)).toFixed(1), wiersze, nawierzchnia: naw, parytet };
  if (SEDZ) { const sr = (id: string) => { const v = wyniki.map((w) => w.sedziowieKm?.[id]).filter((x): x is number => x !== undefined); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : "—"; };
    console.log(`SĘDZIOWIE (km / 90 min): sędzia ${sr("S")} (FIFA: 9–12) · asystent 1 ${sr("A1")} · asystent 2 ${sr("A2")} (5–7) · techniczny ${sr("T")}`); }
  console.log(`\nLABORATORIUM MECZU 3D — ${n} meczów, szczebel ${POZIOM}, tryb ${TRYB}${AI6 ? ", AI sesji 6" : ""}, ${raport.msNaMecz} ms/mecz, piłka w grze ${raport.pilkaWGrzeMin} min`);
  console.table(wiersze);
  console.table(naw.map((x) => ({ ...x, odbicie: +x.odbicie.toFixed(3), toczenie: +x.toczenie.toFixed(2) })));
  console.log("PARYTET z silnikiem:", parytet);
  const j = arg("json"); if (j) writeFileSync(j, JSON.stringify(raport, null, 1));
  const ok = parytet.minutyBezZgodnosciGoli === 0 && parytet.minutyBezZgodnosciStrzalow === 0 && parytet.zawieszoneMinuty === 0 && naw.every((x) => x.odbicieOk && x.toczenieOk);
  console.log(ok ? "OK — parytet 3D = silnik, nawierzchnia w normie FIFA" : "BŁĄD — parytet albo nawierzchnia poza normą");
  process.exit(ok ? 0 : 1);
}
if (process.argv[1]?.includes("laboratorium")) void main();
