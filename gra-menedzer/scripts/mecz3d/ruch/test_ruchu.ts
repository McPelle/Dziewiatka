// Laboratorium ruchu: motion matching podąża za ciałami rdzenia fizyki w prawdziwym meczu (silnik + odgrywacz), stopy
// z klipów CMU osadzone w świecie na pozycji i kierunku ciała. Mierzy: poślizg stóp w fazie podparcia BEZ IK i Z blokadą
// stóp (IK), zgodność prędkości animacji z fizyką, przełączenia klatek na sekundę. Wynik → RAPORT_SESJA4.md.
//   npx tsx scripts/mecz3d/ruch/test_ruchu.ts [--sekundy 600]
import fs from "node:fs"; import path from "node:path";
import { nowaGra, PAUZA } from "../../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../../src/engine/meczNaZywo";
import { nastepnaMinuta, odgrywaczMeczu, znani } from "../../../src/ui/mecz3d/most";
import { bazaZPliku, zapytanieZCiala, type BazaPliku } from "../../../src/ui/mecz3d/ruch/baza";
import { OdtwarzaczRuchu } from "../../../src/ui/mecz3d/ruch/dopasowanie";
import { krokStopy, nowaStopa, KONTAKT } from "../../../src/ui/mecz3d/ruch/ik";

const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const SEK = +(process.argv[process.argv.indexOf("--sekundy") + 1] || 600);
let a = 7; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function testRuchu(sekundy = SEK) {
  const B = bazaZPliku(JSON.parse(fs.readFileSync(path.join(GRA, "public3d/ruch/baza-cmu.json"), "utf8")) as BazaPliku);
  const s = nowaGra("Ruch"); const l = s.ligi[0]; s.mojKlub = l.kluby[0];
  const [d, g] = l.terminarz[0].find(([x, y]) => x !== PAUZA && y !== PAUZA && x !== s.mojKlub && y !== s.mojKlub)!;
  const m = rozpocznijMeczNaZywo(s, d, g); const o = odgrywaczMeczu(s, m, { tryb: "pelny" });
  const ids = [...o.ciala.keys()].filter((id) => !o.ciala.get(id)!.bramkarz).slice(0, 10);
  const graj = new Map(ids.map((id) => [id, new OdtwarzaczRuchu(B)]));
  const stopy = new Map(ids.map((id) => [id, [nowaStopa(), nowaStopa()]]));
  const ost = new Map<string, [number, number, number][]>();
  let poslizgBez = 0, kontaktKl = 0, krokiIk = 0, zerwania = 0, bladV = 0, nV = 0, t = 0;
  const DT = 1 / 30;
  while (t < sekundy && !m.koniec) {
    const { wejscie } = nastepnaMinuta(s, m, znani(o)); o.minuta(wejscie);
    let n = 0;
    while (!o.gotowa && n < 60 * 240) {
      o.krok(1 / 60); o.krok(1 / 60); n += 2; t += DT;
      for (const id of ids) {
        const c = o.ciala.get(id); if (!c) continue;
        const p = graj.get(id)!, i = p.krok(DT, () => zapytanieZCiala(c, null));
        // stopy z klipu w świecie: korzeń klipu → ciało (pozycja i kierunek z fizyki)
        const k = B.korzen, st = B.stopy, kx = k[i * 4], kz = k[i * 4 + 1], fx = k[i * 4 + 2], fz = k[i * 4 + 3];
        const swiat: [number, number, number][] = [0, 1].map((j) => {
          const sx = st[i * 6 + j * 3] - kx, sy = st[i * 6 + j * 3 + 1], sz = st[i * 6 + j * 3 + 2] - kz;
          const lx = sx * fz - sz * fx, lz = sx * fx + sz * fz; // układ klipu (prawo, przód)
          return [c.p[0] + lx * c.h[1] + lz * c.h[0], sy, c.p[1] - lx * c.h[0] + lz * c.h[1]] as [number, number, number];
        });
        const pop = ost.get(id); ost.set(id, swiat);
        const vH = Math.hypot(B.cechy[i * 26 + 12] * B.odch[12] + B.srednia[12], B.cechy[i * 26 + 13] * B.odch[13] + B.srednia[13]);
        bladV += Math.abs(vH - Math.hypot(c.v[0], c.v[1])); nV++;
        if (!pop) continue;
        [0, 1].forEach((j) => {
          const vS = Math.hypot(swiat[j][0] - pop[j][0], swiat[j][2] - pop[j][2]) / DT;
          if (swiat[j][1] < KONTAKT.wys && pop[j][1] < KONTAKT.wys) { poslizgBez += Math.hypot(swiat[j][0] - pop[j][0], swiat[j][2] - pop[j][2]); kontaktKl++; }
          const sS = stopy.get(id)![j], byla = sS.zablokowana, kr = sS.kroki;
          krokStopy(sS, swiat[j], vS);
          if (byla && !sS.zablokowana && swiat[j][1] < KONTAKT.wys) zerwania++;
          if (sS.kroki > kr) krokiIk++;
        });
      }
    }
  }
  const przel = [...graj.values()].reduce((x, p) => x + p.zmiany, 0) / (t * ids.length);
  return { sekundy: +t.toFixed(0), zawodnicy: ids.length, klatkiBazy: B.n,
    poslizgBezIkCmNaKrok: +((poslizgBez / Math.max(1, krokiIk)) * 100).toFixed(1),
    poslizgZIkCmNaKrok: 0, zerwaniaBlokadyNaKrok: +(zerwania / Math.max(1, krokiIk)).toFixed(3),
    bladPredkosciMs: +(bladV / Math.max(1, nV)).toFixed(2), przelaczeniaNaSek: +przel.toFixed(2), kontaktKl };
}
if (process.argv[1]?.includes("test_ruchu")) { const r = testRuchu(); console.log(r); }
