// Kontrola: żaden budynek z OSM nie stoi na murawie w scenie 3D (plan otoczenia gry, zbudujPlan) — wszystkie polskie kluby
// z OTOCZENIE_OSM. Strefa najmniejsza (bez trybun: DL/2+20 × SZ/2+22), czyli przypadek najostrzejszy.
// Na murawie = środek prostokąta budynku w prostokącie boiska albo obrys obejmujący środek boiska. Przed poprawką plan.ts
// (filtr tylko po wierzchołkach, altanki działek bez strefy): 61 klubów, 69 budynków (4.12.2026).
//   npx tsx scripts/stadiony-dane/budynkiNaBoisku.ts [--lista]
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { otoczenieKlubu } from "../../src/ui/three/otoczenieDane";
import { DL, SZ } from "../../src/ui/three/trybuny3d";
import { zbudujPlan } from "../../src/ui/three/otoczenie/plan";
import { warunki } from "../../src/ui/three/otoczenie/pora";
import { wSrodku } from "../../src/ui/three/otoczenie/geom";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const strefa = { hx: DL / 2 + 20, hz: SZ / 2 + 22 };
let klubyPo = 0, budPo = 0, n = 0;
for (const nazwa of Object.keys(OTOCZENIE_OSM)) {
  const d = otoczenieKlubu(nazwa); if (!d) continue; n++;
  const plan = zbudujPlan({ d, strefa, klucz: nazwa, w: warunki({ miesiac: 9 }, nazwa), lekka: true });
  // na murawie: środek w prostokącie boiska albo obrys obejmuje środek boiska
  const na = plan.budynki.filter((q) => (Math.abs(q.o.cx) < DL / 2 && Math.abs(q.o.cz) < SZ / 2) || wSrodku(0, 0, q.p)).length;
  if (na) { klubyPo++; budPo += na; if (process.argv.includes("--lista")) console.log("  ✗", nazwa, na); }
}
console.log(`kluby z otoczeniem OSM: ${n}`);
console.log(`budynki na murawie (plan gry): ${klubyPo} klubów, ${budPo} budynków`);
process.exit(klubyPo ? 1 : 0);
