// Łatka 2.1.9 — rozkład wyników dominatora IV ligi (zgłoszenie: 13:0, 0:11, 7:0 mecz w mecz).
// Klub z IV ligi dostaje kadrę o `--plus` OVR (domyślnie 15 i 25) wyższą od średniej ligi; gra cały terminarz
// (mecz tła, mecz z raportem — zZdarzeniami, i mecz na żywo minuta po minucie — meczNaZywo/krokMinuty) przeciw drużynom ligi. Wypisuje rozkład różnic bramek i najwyższe wyniki.
//   npx tsx scripts/latka219/wyniki-dominatora.ts [--plus 15,25] [--ziarna 2026,7,42] [--prog]
// --prog: kod wyjścia 1, gdy ≥8 goli przewagi w >6% meczów, ≥10 w >1% albo średnio >5 goli przewagi (realia: 2–5, 8:0+ rzadko).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const log = console.log; console.log = () => {}; console.warn = () => {};

export async function rozkladDominatora(plus: number, ziarna: number[], tryb: "tlo" | "zdarzenia" | "live") {
  const zZdarzeniami = tryb === "zdarzenia";
  const G = "../../src";
  const { nowaGra } = await import(G + "/engine/swiat");
  const { autoSklad, zagrajMecz } = await import(G + "/engine/mecz");
  const { rozpocznijMeczNaZywo, dograjDoKonca } = await import(G + "/engine/meczNaZywo");
  const roznice: number[] = []; const wyniki: string[] = []; let gz = 0, gs = 0;
  for (const z of ziarna) {
    ustawZiarno(z);
    const s = nowaGra("T");
    const liga = s.ligi.find((l) => l.poziom === 5)!;
    const kl = liga.kluby[0];
    const sr = (id: string) => { const xs = s.kluby[id].zawodnicy.map((i) => s.zawodnicy[i]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 14); return xs.reduce((a, x) => a + x.umiej, 0) / Math.max(1, xs.length); };
    const srL = liga.kluby.filter((k) => k !== kl).reduce((a, k) => a + sr(k), 0) / (liga.kluby.length - 1);
    const d = srL + plus - sr(kl);
    for (const id of s.kluby[kl].zawodnicy) { const x = s.zawodnicy[id]; if (!x) continue; x.umiej = Math.min(95, x.umiej + d); x.potencjal = Math.max(x.potencjal, x.umiej);
      if (x.atrybuty) for (const k of Object.keys(x.atrybuty) as (keyof typeof x.atrybuty)[]) (x.atrybuty as Record<string, number>)[k] = Math.min(99, (x.atrybuty as Record<string, number>)[k] + d); }
    for (const r of liga.kluby) {
      if (r === kl) continue;
      for (const dom of [true, false]) {
        const A = { klubId: kl, sklad: autoSklad(s, kl, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" } as const;
        const B = { klubId: r, sklad: autoSklad(s, r, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" } as const;
        const w = tryb === "live" ? (() => { s.mojKlub = kl; s.taktyka = { ...s.taktyka, formacja: "4-4-2", sklad: autoSklad(s, kl, "4-4-2"), nastawienie: "zrownowazone" }; const m = dom ? rozpocznijMeczNaZywo(s, kl, r) : rozpocznijMeczNaZywo(s, r, kl); dograjDoKonca(s, m); return { gd: m.gd, gg: m.gg }; })()
          : dom ? zagrajMecz(s, A as never, B as never, zZdarzeniami, { mojaStrona: "dom" }) : zagrajMecz(s, B as never, A as never, zZdarzeniami, { mojaStrona: "gosc" });
        const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
        gz += my; gs += oni; roznice.push(my - oni); wyniki.push(`${my}:${oni}`);
        for (const id of s.kluby[kl].zawodnicy) { const x = s.zawodnicy[id]; if (x) { x.kondycja = 100; x.kontuzja = 0; x.zawieszenie = 0; } }
        for (const id of s.kluby[r].zawodnicy) { const x = s.zawodnicy[id]; if (x) { x.kondycja = 100; x.kontuzja = 0; x.zawieszenie = 0; } }
      }
    }
  }
  const n = roznice.length;
  const proc = (f: (r: number) => boolean) => (100 * roznice.filter(f).length / n);
  return { n, srZdobyte: gz / n, srStracone: gs / n, srRoznica: (gz - gs) / n, wygrane: proc((r) => r > 0), r2do5: proc((r) => r >= 2 && r <= 5), r6do7: proc((r) => r >= 6 && r <= 7), r8plus: proc((r) => r >= 8), r10plus: proc((r) => r >= 10),
    najwyzsze: [...wyniki].sort((a, b) => { const f = (x: string) => { const [p, q] = x.split(":").map(Number); return p - q; }; return f(b) - f(a); }).slice(0, 6) };
}

if (process.argv[1]?.includes("wyniki-dominatora")) (async () => {
  const pl = arg("--plus", "15,25").split(",").map(Number); const zi = arg("--ziarna", "2026,7,42").split(",").map(Number);
  let blad = 0;
  for (const p of pl) for (const live of ["tlo", "zdarzenia", "live"] as const) {
    const r = await rozkladDominatora(p, zi, live);
    log(`+${p} OVR (${live === "tlo" ? "mecz tła" : live === "zdarzenia" ? "z raportem" : "na żywo, minuta po minucie"}) n=${r.n} śr. ${r.srZdobyte.toFixed(2)}:${r.srStracone.toFixed(2)} (różnica ${r.srRoznica.toFixed(2)}) · wygrane ${r.wygrane.toFixed(0)}% · +2…5: ${r.r2do5.toFixed(0)}% · +6…7: ${r.r6do7.toFixed(1)}% · +8+: ${r.r8plus.toFixed(1)}% · +10+: ${r.r10plus.toFixed(1)}% · najwyższe: ${r.najwyzsze.join(", ")}`);
    if (r.r8plus > 6 || r.r10plus > 1 || r.srRoznica > 5) blad++;
  }
  if (process.argv.includes("--prog") && blad) { log(`BŁĄD: dwucyfrowe/za wysokie wyniki dominatora (${blad})`); process.exit(1); }
})();
