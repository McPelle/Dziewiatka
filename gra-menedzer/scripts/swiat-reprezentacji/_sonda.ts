import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
console.warn = () => {};
const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
const kr: Record<string, number> = {}; const poz: Record<number, number[]> = {};
for (const l of s.ligi) for (const kid of l.kluby) for (const id of s.kluby[kid]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; (poz[l.poziom] ??= []).push(z.umiej); if (z.kraj && z.kraj !== "Polska") kr[`${z.kraj}`] = (kr[z.kraj] ?? 0) + 1; }
console.log(Object.entries(kr).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(", "));
for (const [p, a] of Object.entries(poz)) { a.sort((x, y) => y - x); console.log(p, a.length, "top", a[0], "p10", a[Math.floor(a.length * 0.1)], "med", a[Math.floor(a.length / 2)]); }
console.log(Object.keys(s.zawodnicy).length, s.ligi.length, s.data ?? "", (s as any).dzien);
