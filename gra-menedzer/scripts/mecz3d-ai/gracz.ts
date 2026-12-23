// Laboratorium sesji 6 (G6-51): koledzy zawodnika gracza w meczu 3D na odgrywaczu sesji 4 — ile razy kolega woła o piłkę, gdy gracz
// ją ma, i jak blisko podchodzą koledzy (≥ 6 m poza wsparciem przy piłce). Sterowany = środkowy pomocnik drużyny gospodarzy.
// Wymaga rdzenia sesji 4. Uruchom: npx tsx scripts/mecz3d-ai/gracz.ts [--mecze 3]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { aiSesji6 } from "../../src/ui/mecz3d/most";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "3");
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(async () => {
  const most = await import("../../src/ui/mecz3d/most");
  const s = nowaGra("Laboratorium gracza"); const liga = s.ligi[0]; s.mojKlub = liga.kluby[0];
  let ticki = 0, tickiZPilka = 0, wolanie = 0, blisko = 0, prob = 0, n = 0;
  for (const [d, g] of liga.terminarz[0].filter(([x, y]) => x !== PAUZA && y !== PAUZA && x !== s.mojKlub && y !== s.mojKlub)) {
    if (n++ >= MECZE) break;
    const m = rozpocznijMeczNaZywo(s, d, g); m.tlo = true;
    const ster = m.dom.naBoisku.find((id) => s.zawodnicy[id]?.poz === "POM")!;
    const baza = aiSesji6(s, m, 0);
    const ai = (mig: Parameters<typeof baza>[0]) => { const out = baza(mig); ticki++;
      const mojPilka = mig.pilka.wlasciciel === ster; if (mojPilka) { tickiZPilka++; if (out.some((o) => (o.akcja as { typ?: string } | undefined)?.typ === "wolaPilke")) wolanie++; }
      const sp = mig.druzyny[0].zawodnicy.find((z) => z.id === ster)?.p;
      if (sp) for (const o of out) if (mig.druzyny[0].zawodnicy.some((z) => z.id === o.id) && (o.zadanie === "pozycja" || o.zadanie === "wsparcie")) { prob++; if (Math.hypot(o.ruch.cel[0] - sp[0], o.ruch.cel[1] - sp[1]) < 5.9) blisko++; }
      return out; };
    const o = most.odgrywaczMeczu(s, m, { tryb: "pelny", ai, graczSd: 0 }) as unknown as { sterowany: string | null; minuta: (w: unknown) => void; krok: (dt: number) => void; gotowa: boolean };
    o.sterowany = ster;
    while (!m.koniec) { const { wejscie } = most.nastepnaMinuta(s, m, most.znani(o as never)); o.minuta(wejscie); let k = 0; while (!o.gotowa && k < 60 * 240) { o.krok(1 / 60); k++; } }
    console.log(`mecz ${n} gotowy`);
  }
  console.log(`ZAWODNIK GRACZA: ticki AI ${ticki}, z piłką u gracza ${tickiZPilka}, kolega woła ${wolanie} (${(100 * wolanie / Math.max(1, tickiZPilka)).toFixed(0)}% ticków z piłką); cele kolegów < 6 m od gracza: ${blisko} z ${prob}`);
})();
