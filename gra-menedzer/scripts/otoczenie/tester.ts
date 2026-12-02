// Tester CLI generatora otoczenia 3D (plan bez three.js): npx tsx scripts/otoczenie/tester.ts ["Klub" …] [--miesiac 10] [--pogoda deszcz] [--losowe 8]
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { dekodujOtoczenie } from "../../src/ui/three/otoczenieDane";
import { zbudujPlan } from "../../src/ui/three/otoczenie/plan";
import { warunki, kolorUprawy, type Pogoda } from "../../src/ui/three/otoczenie/pora";
import { szyld } from "../../src/ui/three/otoczenie/szyldy";
import { cechyRegionu } from "../../src/ui/three/regiony3d";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojKlubu } from "../../src/engine/regiony";

const KLUBY: Record<string, { miasto: string; woj?: string }> = {};
for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby) KLUBY[k.nazwa] ??= { miasto: k.miasto, woj: wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? undefined };

const arg = process.argv.slice(2), opt = (n: string) => { const i = arg.indexOf("--" + n); return i >= 0 ? arg[i + 1] : undefined; };
const nazwy = arg.filter((a, i) => !a.startsWith("--") && !(i > 0 && arg[i - 1].startsWith("--")));
const wszystkie = Object.keys(OTOCZENIE_OSM);
const ile = Number(opt("losowe") ?? (nazwy.length ? 0 : 6));
for (let i = 0; i < ile; i++) nazwy.push(wszystkie[(i * 7919 + 13) % wszystkie.length]);
if (arg.includes("--wszystkie")) { // test odporności: plan dla KAŻDEGO klubu z danymi OSM
  const w0 = warunki({ miesiac: 7 }); let ok = 0, maks = 0, mk = "", suma = 0; const bledy: string[] = [];
  for (const n of wszystkie) { try { const t0 = performance.now(); const d = dekodujOtoczenie(OTOCZENIE_OSM[n]); if (!d) { bledy.push(n + ": dekodowanie"); continue; } const p = zbudujPlan({ d, strefa: { hx: 75, hz: 55 }, klucz: n, w: w0 }); const ms = performance.now() - t0; suma += ms; if (ms > maks) { maks = ms; mk = n; } if (p.budynki.some((b) => !Number.isFinite(b.h) || b.p.some(([x, z]) => !Number.isFinite(x + z)))) bledy.push(n + ": NaN"); ok++; } catch (e) { bledy.push(n + ": " + (e as Error).message); } }
  console.log(`Plan zbudowany dla ${ok}/${wszystkie.length} klubów; średnio ${(suma / ok).toFixed(0)} ms, najdłużej ${maks.toFixed(0)} ms (${mk}).`); if (bledy.length) console.log("Błędy:\n " + bledy.slice(0, 20).join("\n ")); process.exit(bledy.length ? 1 : 0);
}
const w = warunki({ miesiac: Number(opt("miesiac") ?? 9), pogoda: (opt("pogoda") as Pogoda) ?? "slonce", wieczor: arg.includes("--wieczor") });
console.log(`Kluby z danymi OSM: ${wszystkie.length}. Warunki: ${JSON.stringify(w)}\n`);
let suma = 0;
for (const n of nazwy) {
  const s = OTOCZENIE_OSM[n]; if (!s) { console.log(`✗ ${n}: brak danych OSM`); continue; }
  const d = dekodujOtoczenie(s)!; const k = KLUBY[n];
  const t0 = performance.now();
  const p = zbudujPlan({ d, strefa: { hx: 75, hz: 55 }, klucz: n, w, region: k ? cechyRegionu({ miasto: k.miasto ?? "", woj: k.woj }) : undefined });
  const ms = performance.now() - t0; suma += ms;
  console.log(`■ ${n}${k ? ` (${k.miasto}, ${k.woj})` : ""} — ${p.wies ? "wieś" : "miasto"}, miejskość ${p.miejskosc.toFixed(2)}, plan ${ms.toFixed(0)} ms`);
  console.log("  " + Object.entries(p.stat).map(([a, b]) => `${a}:${b}`).join("  "));
  const sz = p.budynki.filter((b) => b.szyld).map((b) => `[${b.szyld!.tekst}${b.szyld!.pod ? " " + b.szyld!.pod : ""}]`);
  if (sz.length) console.log("  szyldy: " + sz.join(" "));
  const upr = new Set<string>(); for (const pl of p.pola) for (const ps of pl.pasy.slice(0, 12)) upr.add(`${ps.uprawa}=${kolorUprawy(ps.uprawa, w, ps.h)}`);
  if (upr.size) console.log("  pola: " + [...upr].slice(0, 8).join(" "));
}
console.log(`\nŚrednio ${(suma / Math.max(1, nazwy.length)).toFixed(0)} ms na plan.`);
console.log("\nPrzykładowe szyldy:"); for (let i = 0; i < 14; i++) { const s = szyld(i * 977 + 5, { wies: i % 2 === 0 }); console.log(`  ${s.tekst}${s.pod ? " — " + s.pod : ""}`); }
