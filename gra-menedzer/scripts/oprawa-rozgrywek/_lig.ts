import { SCIEZKI } from "../../src/data/sciezki";
const all = new Map<string, number>();
for (const sc of SCIEZKI as any[]) sc.ligi.forEach((l: any, i: number) => all.set(l.nazwa, i + 1));
console.log(SCIEZKI.length, all.size);
const byP = new Map<number, string[]>(); for (const [n, p] of all) { if (!byP.has(p)) byP.set(p, []); byP.get(p)!.push(n); }
for (const [p, l] of [...byP].sort((a,b)=>a[0]-b[0])) console.log(p, l.length, "\n  " + [...new Set(l.map(n=>n.replace(/\b(gr(upa|\.)?|grupa)\b.*$/i,"").replace(/ [IVX]+$/,"").trim()))].slice(0,80).join("\n  "));
