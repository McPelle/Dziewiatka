import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
const s: any = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
for (let i = 0; i < Number(process.argv[2] ?? 30) && !s.koniecSezonu; i++) dalejDzien(s);
let wiz = 0; const odw = (x: any, gl: number): void => { if (!x || typeof x !== "object" || gl > 4) return; wiz++; if (Array.isArray(x)) { for (const e of x) odw(e, gl + 1); return; } for (const v of Object.values(x)) if (v && typeof v === "object") odw(v, gl + 1); };
for (const k of ["juniorzy", "kadraSedziow", "dyscyplina", "zycieKlubu"]) { wiz = 0; odw(k === "dyscyplina" || k === "zycieKlubu" ? s[k]?.osoby : s[k], 0); console.log(k, "węzłów", wiz); }
const t = performance.now(); let n = 0; for (let i = 0; i < 20; i++) n += zapewnijDna(s); console.log("zapewnijDna ms", ((performance.now() - t) / 20).toFixed(2), "zmian", n);
ustawZiarno(0);
{
  const sz = Object.values(s.sedziowie ?? {}).reduce((a: number, g: any) => a + (Array.isArray(g) ? g.length : 0), 0);
  console.log("sedziowie puli", sz, "zawodnicy", Object.keys(s.zawodnicy).length, "sztab", Object.values(s.kluby).reduce((a: number, k: any) => a + Object.keys(k.sztab ?? {}).length, 0));
  const dna = new Set<number>(); let dup = 0; for (const z of Object.values(s.zawodnicy) as any[]) { if (dna.has(z.dna)) dup++; dna.add(z.dna); } console.log("dup", dup);
}
{
  for (let i = 0; i < 5; i++) { const t = performance.now(); zapewnijDna(s); console.log("wywołanie", i, (performance.now() - t).toFixed(2)); }
  // ile obiektów w strukturach orzekających / ludzi
  console.log("zycie osoby", JSON.stringify(s.zycieKlubu?.osoby)?.length, "kadra", typeof s.kadraSedziow, "dyscyplina", JSON.stringify(s.dyscyplina?.osoby)?.length);
}
