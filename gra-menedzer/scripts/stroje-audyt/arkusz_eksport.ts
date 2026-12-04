// Eksport kompletów N losowych klubów (stałe ziarno) do JSON — wejście dla arkusz.py (arkusz porównawczy strojów).
// npx tsx scripts/stroje-audyt/arkusz_eksport.ts [--n 40] [--ziarno 7] > kluby.json
import "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";
import { barwyKlubu, zrodloBarw } from "../../src/data/barwy";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const N = Number(arg("--n", "40")); let z = Number(arg("--ziarno", "7")) >>> 0;
const los = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) >>> 0; z = (z ^ (z >>> 13)) >>> 0; return z / 4294967296; };
const nazwy = new Map<string, string>();
for (const sc of SCIEZKI) sc.ligi.forEach((l) => l.kluby.forEach((k) => { if (!nazwy.has(k.nazwa)) nazwy.set(k.nazwa, l.nazwa); }));
const lista = [...nazwy.keys()].filter((n) => !/\s(II|III|IV)(\s|$)/.test(n)).sort();
const wyb: string[] = []; while (wyb.length < N && wyb.length < lista.length) { const n = lista[Math.floor(los() * lista.length)]; if (!wyb.includes(n)) wyb.push(n); }
process.stdout.write(JSON.stringify(wyb.map((n) => ({ klub: n, liga: nazwy.get(n), barwy: barwyKlubu(n), zrodlo: zrodloBarw(n), ...kity({ nazwa: n }) })), null, 1));
