// Pomiar ms/tick AI 3D (zawodnicy 22 + sędziowie) w przeglądarce. Rozgrzewka 500 ticków (odrzucone: JIT, cache), potem 5 przebiegów,
// wynik = mediana (G6-66, prośba koordynatora: rozrzut pojedynczego przebiegu ±50–100%).
import { decyzjeTicku } from "../../../src/engine/aiZawodnika3d/decyzje";
import { decyzjeSedziow } from "../../../src/engine/aiSedziow3d/decyzje";
const ROZGRZEWKA = 500, PRZEBIEGI = 5, POWTORZ = 3;
const mediana = (x: number[]) => { const y = [...x].sort((a, b) => a - b); return y[Math.floor(y.length / 2)]; };
(globalThis as any).bench = (dane: any) => {
  const { s, mig, zes } = dane;
  const ms = mig.map((m: any) => ({ t: m.t, ziarno: "b", pilka: { p: [m.pilka.p[0], 0, m.pilka.p[1]] }, posiada: 0, druzyny: m.druzyny.map((d: any, i: number) => ({ sd: i, kier: d.kier, zawodnicy: d.zawodnicy.map((z: any) => ({ id: z.id, p: z.p, bramkarz: false })) })), zdarzenia: [], sedziowie: [{ id: "S", p: [0, 5] }, { id: "A1", p: [10, 35] }, { id: "A2", p: [-10, -35] }] }));
  for (let i = 0; i < ROZGRZEWKA; i++) { decyzjeTicku(s, mig[i % mig.length]); decyzjeSedziow(ms[i % ms.length], zes); }
  const zaw: number[] = [], sed: number[] = [];
  for (let r = 0; r < PRZEBIEGI; r++) {
    let t = performance.now(); for (let k = 0; k < POWTORZ; k++) for (const m of mig) decyzjeTicku(s, m); zaw.push((performance.now() - t) / (POWTORZ * mig.length));
    t = performance.now(); for (let k = 0; k < 20; k++) for (const m of ms) decyzjeSedziow(m, zes); sed.push((performance.now() - t) / (20 * ms.length));
  }
  return { msTickZawodnicy22: +mediana(zaw).toFixed(3), rozrzutZaw: [+Math.min(...zaw).toFixed(3), +Math.max(...zaw).toFixed(3)], msTickSedziowie: +mediana(sed).toFixed(4) };
};
