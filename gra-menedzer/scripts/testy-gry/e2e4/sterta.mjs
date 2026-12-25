// Sesja 2 (2.1.25, G24): różnica dwóch migawek sterty Chrome (.heapsnapshot) według konstruktorów / nazw węzłów — co przybyło.
//   node --max-old-space-size=6000 sterta.mjs <przed.heapsnapshot> <po.heapsnapshot> [ile=40]
import fs from "node:fs";
const czytaj = (f) => { const j = JSON.parse(fs.readFileSync(f, "utf8")); const m = j.snapshot.meta, nf = m.node_fields.length, ti = m.node_fields.indexOf("type"), ni = m.node_fields.indexOf("name"), si = m.node_fields.indexOf("self_size");
  const typy = m.node_types[0]; const agg = new Map(); const N = j.nodes;
  for (let i = 0; i < N.length; i += nf) { const typ = typy[N[i + ti]]; const nazwa = typ === "object" || typ === "closure" || typ === "native" ? j.strings[N[i + ni]] : `(${typ})`; const k = `${typ}:${nazwa}`.slice(0, 90); const a = agg.get(k) ?? [0, 0]; a[0]++; a[1] += N[i + si]; agg.set(k, a); }
  return agg; };
const [a, b] = [czytaj(process.argv[2]), czytaj(process.argv[3])]; const ile = Number(process.argv[4] || 40);
const roz = [...b].map(([k, [n, s]]) => { const p = a.get(k) ?? [0, 0]; return [k, n - p[0], s - p[1]]; }).sort((x, y) => y[2] - x[2]).slice(0, ile);
const suma = (m) => [...m.values()].reduce((x, y) => x + y[1], 0);
console.log(`sterta: ${(suma(a) / 1048576).toFixed(1)} → ${(suma(b) / 1048576).toFixed(1)} MB (self size)`);
for (const [k, dn, ds] of roz) console.log(`${(ds / 1048576).toFixed(2).padStart(8)} MB  ${String(dn).padStart(8)} szt.  ${k}`);
