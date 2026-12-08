// KOLIZJE OTOCZENIA Z BOISKIEM: dla każdego klubu z danymi OSM buduje plan otoczenia (src/ui/three/otoczenie/plan.ts, ta sama
// funkcja co w grze) i sprawdza, czy żadna bryła ani powierzchnia nie wchodzi na murawę (prostokąt boiska z marginesem):
// budynki (wielokąty), płoty, żywopłoty, drzewa, latarnie, słupy, auta, POI, parkingi, utwardzenia, inne boiska (bramki,
// piłkochwyty). Lasy, wody i pola to warstwy gruntu pod murawą — tylko zliczane.
//   npx tsx scripts/studio-grafiki/generatory/stadiony/kolizjeOtoczenia.ts [--json plik] [--klub nazwa] [--max N]
import { writeFileSync } from "fs";
import { OTOCZENIE_OSM } from "../../../../src/data/otoczenieOsm";
import { otoczenieKlubu } from "../../../../src/ui/three/otoczenieDane";
import { zbudujPlan } from "../../../../src/ui/three/otoczenie/plan";
import { warunki } from "../../../../src/ui/three/otoczenie/pora";
import { DL, SZ } from "../../../../src/ui/three/trybuny3d";
type P2 = [number, number];
(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const HX = DL / 2 + 2, HZ = SZ / 2 + 2; // murawa + 2 m (linie, chorągiewki)
const wRect = (x: number, z: number) => Math.abs(x) < HX && Math.abs(z) < HZ;
const wPoly = (x: number, z: number, p: P2[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const odcinek = ([x0, z0]: P2, [x1, z1]: P2) => { const dx = x1 - x0, dz = z1 - z0; let t0 = 0, t1 = 1;
  for (const [pp, qq] of [[-dx, x0 + HX], [dx, HX - x0], [-dz, z0 + HZ], [dz, HZ - z0]] as const) { if (pp === 0) { if (qq < 0) return false; continue; } const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } } return t0 <= t1; };
const polyNaBoisku = (p: P2[], zamk = true) => p.some(([x, z]) => wRect(x, z)) || (zamk && [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]].some(([x, z]) => wPoly(x, z, p))) || p.some((q, i) => (zamk || i < p.length - 1) && odcinek(q, p[(i + 1) % p.length]));
const KL = arg("--klub"), MAX = +(arg("--max") ?? 1e9);
const kluby = Object.keys(OTOCZENIE_OSM).filter((k) => !KL || k === KL).slice(0, MAX);
const strefa = { hx: DL / 2 + 20, hz: SZ / 2 + 22 }; // najmniejsza strefa stadionu (bez trybun) — najostrzejszy test
const grunt = { las: 0, woda: 0, pole: 0 };
const wyn: { klub: string; kolizje: Record<string, number>; przyklad: string[] }[] = []; const suma: Record<string, number> = {};
for (const k of kluby) {
  const d = otoczenieKlubu(k); if (!d) continue;
  const plan = zbudujPlan({ d, strefa, klucz: k, w: warunki({ miesiac: 9 }, k), lekka: false });
  const kol: Record<string, number> = {}, prz: string[] = [];
  const dodaj = (t: string, opis: string) => { kol[t] = (kol[t] ?? 0) + 1; suma[t] = (suma[t] ?? 0) + 1; if (prz.length < 4) prz.push(`${t}: ${opis}`); };
  for (const b of plan.budynki) if (polyNaBoisku(b.p)) dodaj("budynek", `${b.rodzaj} ${Math.round(b.A)} m² @${b.o.cx.toFixed(0)},${b.o.cz.toFixed(0)}`);
  for (const p of plan.ploty) if (polyNaBoisku(p.p, false)) dodaj("plot", p.styl);
  for (const p of plan.zywoploty) if (polyNaBoisku(p.p, false)) dodaj("zywoplot", "");
  for (const t of plan.drzewa) if (wRect(t.x, t.z)) dodaj("drzewo", t.g);
  for (const t of plan.lampy) if (wRect(t.x, t.z)) dodaj("lampa", t.typ);
  for (const t of plan.slupy) if (wRect(t.x, t.z)) dodaj("slup", "");
  for (const t of plan.auta) if (wRect(t.x, t.z)) dodaj("auto", "");
  for (const t of plan.poi) if (wRect(t.x, t.z)) dodaj("poi", String(t.k));
  for (const p of plan.parkingi) if (polyNaBoisku(p)) dodaj("parking", "");
  for (const p of plan.utwardzenia) if (polyNaBoisku(p.p)) dodaj("utwardzenie", p.rodzaj);
  // las, woda, pola uprawne to warstwy GRUNTU (bez zapisu głębi, pod murawą) — liczone osobno, nie są błędem
  for (const l of plan.lasy) if (polyNaBoisku(l.p)) grunt.las++;
  for (const w of plan.wody) if (polyNaBoisku(w)) grunt.woda++;
  for (const b of plan.boiska) { const ux = Math.cos(b.kat), uz = Math.sin(b.kat), vx = -uz, vz = ux, L = b.dl / 2, W = b.sz / 2; const r: P2[] = [[b.x - ux * L - vx * W, b.z - uz * L - vz * W], [b.x + ux * L - vx * W, b.z + uz * L - vz * W], [b.x + ux * L + vx * W, b.z + uz * L + vz * W], [b.x - ux * L + vx * W, b.z - uz * L + vz * W]]; if (polyNaBoisku(r)) dodaj("boisko", `${b.dl}×${b.sz}`); }
  for (const p of plan.pola) if (p.wiel && polyNaBoisku(p.wiel)) grunt.pole++;
  if (Object.keys(kol).length) wyn.push({ klub: k, kolizje: kol, przyklad: prz });
}
console.log(`klubów z OSM: ${kluby.length}, z kolizjami na murawie: ${wyn.length}`);
console.log("rodzaje:", JSON.stringify(suma), "· warstwy gruntu pod murawą (nie błąd):", JSON.stringify(grunt));
for (const w of wyn.slice(0, 25)) console.log(` • ${w.klub}: ${w.przyklad.join(" | ")}`);
if (arg("--json")) writeFileSync(arg("--json")!, JSON.stringify({ kluby: kluby.length, zle: wyn.length, suma, wyn }, null, 1));
process.exitCode = wyn.length ? 1 : 0;
