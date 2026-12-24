// G2-G (sesja 2): co rośnie w zapisie w 1. sezonie — przyrost JSON po kluczach stanu (i drugi poziom dla największych).
//   npx tsx scripts/zapis-migracje/rozrost.ts [menedzer|zawodnik] [raport.json] [sezony=1]
//   przy sezonach > 1 — dodatkowo przyrost w stanie ustalonym (ostatni sezon), czyli to, co rośnie bez końca (archiwa)
import fs from "fs";
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";
import { dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { nowySezon } from "../../src/engine/sezon";
const TRYB = (process.argv[2] ?? "menedzer") as "menedzer" | "zawodnik";
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const s = cisza(() => swiatKariery(4242, TRYB));
const rozm = (o: unknown) => (o === undefined ? 0 : JSON.stringify(o)?.length ?? 0);
const migawka = (x: Record<string, unknown>) => { const m: Record<string, { n: number; pod: Record<string, number> }> = {}; for (const [k, v] of Object.entries(x)) { const pod: Record<string, number> = {}; if (v && typeof v === "object" && !Array.isArray(v)) for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) pod[k2] = rozm(v2); m[k] = { n: rozm(v), pod }; } return m; };
const a = migawka(s as unknown as Record<string, unknown>), ca = rozm(s);
let d = 0; while (!s.koniecSezonu && d < 420) { cisza(() => (TRYB === "zawodnik" ? dalejDzienZawodnika(s) : dalejDzien(s))); d++; }
const b = migawka(s as unknown as Record<string, unknown>), cb = rozm(s);
const mb = (n: number) => (n / 1048576).toFixed(2);
const delty = Object.keys({ ...a, ...b }).map((k) => ({ k, d: (b[k]?.n ?? 0) - (a[k]?.n ?? 0), po: b[k]?.n ?? 0 })).sort((x, y) => y.d - x.d);
console.log(`${TRYB}: ${mb(ca)} → ${mb(cb)} MB po ${d} dniach (+${mb(cb - ca)} MB)`);
for (const x of delty.slice(0, 15)) {
  const pod = Object.keys({ ...(a[x.k]?.pod ?? {}), ...(b[x.k]?.pod ?? {}) }).map((k2) => ({ k2, d: (b[x.k]?.pod[k2] ?? 0) - (a[x.k]?.pod[k2] ?? 0) })).sort((p, q) => q.d - p.d).slice(0, 4).filter((p) => p.d > 20000);
  console.log(`  +${mb(x.d)} MB  ${x.k} (teraz ${mb(x.po)} MB)${pod.length ? "  ← " + pod.map((p) => `${p.k2} +${mb(p.d)}`).join(", ") : ""}`);
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify({ ca, cb, d, delty }, null, 1));

const SEZ = Number(process.argv[4] ?? 1);
if (SEZ > 1) {
  let prev = b;
  for (let n = 2; n <= SEZ; n++) {
    if (TRYB === "zawodnik") { s.koniecSezonu = true; cisza(() => dalejDzienZawodnika(s)); } else cisza(() => nowySezon(s));
    let dd = 0; while (!s.koniecSezonu && dd < 420) { cisza(() => (TRYB === "zawodnik" ? dalejDzienZawodnika(s) : dalejDzien(s))); dd++; }
    const c = migawka(s as unknown as Record<string, unknown>);
    const dl = Object.keys({ ...prev, ...c }).map((k) => ({ k, d: (c[k]?.n ?? 0) - (prev[k]?.n ?? 0), po: c[k]?.n ?? 0, pod: Object.keys({ ...(prev[k]?.pod ?? {}), ...(c[k]?.pod ?? {}) }).map((k2) => ({ k2, d: (c[k]?.pod[k2] ?? 0) - (prev[k]?.pod[k2] ?? 0) })).sort((p, q) => q.d - p.d).slice(0, 4).filter((p) => p.d > 15000) })).sort((x, y) => y.d - x.d);
    console.log(`sezon ${n}: ${mb(rozm(s))} MB (+${mb(dl.reduce((a2, x) => a2 + x.d, 0))} MB w sezonie)`);
    for (const x of dl.slice(0, 12)) console.log(`  ${x.d >= 0 ? "+" : ""}${mb(x.d)} MB  ${x.k} (teraz ${mb(x.po)} MB)${x.pod.length ? "  ← " + x.pod.map((p) => `${p.k2} +${mb(p.d)}`).join(", ") : ""}`);
    prev = c;
  }
}
