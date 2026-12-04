// Pojemność trybun 3D a dane: liczy PRAWDZIWE miejsca w scenie (punkty miejsc z zbudujTrybuny — co 0,55 m w każdym rzędzie,
// boki + narożniki) dla klubów z pucharów UEFA (pojemność z danych) i polskich klubów (pojemnoscKlubu), tymi samymi
// funkcjami co stadion3d.ts (ksztaltStadionu → ksztaltOgolny, ksztaltZDachami, zbudujTrybuny). Cel: 3D = dane ±10%.
//   npx tsx scripts/stadiony-dane/pojemnosc3d.ts [--min 5000] [--lista] [--klub "Real Madryt"]
import "../testy-gry/srodowisko";
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { ksztaltOgolny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { zbudujTrybuny } from "../../src/ui/three/trybuny3d";
import type { Klub } from "../../src/engine/types";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const MIN = Number(arg("--min") ?? 3000), KLUB = arg("--klub");
const mat = new THREE.MeshBasicMaterial();
const kluby: { nazwa: string; poj: number; poziom: number; zr: string }[] = [];
for (const k of klubyEuropejskie()) if (k.pojemnosc) kluby.push({ nazwa: k.nazwa, poj: k.pojemnosc, poziom: 1, zr: "UEFA" });
const jest = new Set<string>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) { if (jest.has(k.nazwa)) continue; jest.add(k.nazwa); const p = pojemnoscKlubu(k.nazwa); if (p) kluby.push({ nazwa: k.nazwa, poj: p, poziom: i + 1, zr: "PL" }); } });
let n = 0, ok = 0, maxOdch = 0, maxPoj = 0, maxWys = 0;
const zle: string[] = [];
for (const k of kluby) {
  if (k.poj < MIN || (KLUB && k.nazwa !== KLUB)) continue;
  const klub = { nazwa: k.nazwa, miasto: "", poziom: k.poziom, pojemnosc: k.poj, obiekty: {} } as unknown as Klub;
  const ks = ksztaltZDachami(ksztaltStadionu(k.nazwa) ?? ksztaltOgolny(klub, "#ffffff", "#000000"), klub);
  const tr = zbudujTrybuny(ks, k.poj, mat, { lekka: true, snieg: false, kol1: "#fff", kol2: "#000", y0: 1.2 }, 1);
  const miejsca = tr.miejsca.reduce((a, m) => a + (m.dolne.length + m.gorne.length) / 3, 0);
  const odch = miejsca / k.poj - 1; n++;
  maxPoj = Math.max(maxPoj, miejsca); maxWys = Math.max(maxWys, tr.gora);
  if (Math.abs(odch) <= 0.1) ok++; else zle.push(`${k.zr} ${k.nazwa}: dane ${k.poj}, 3D ${Math.round(miejsca)} (${odch > 0 ? "+" : ""}${Math.round(odch * 100)}%)${ks.reczny ? " [ręczny]" : ""}`);
  maxOdch = Math.max(maxOdch, Math.abs(odch));
  if (KLUB || process.argv.includes("--szczegoly")) console.log(k.nazwa, k.poj, Math.round(miejsca), "gora", tr.gora.toFixed(1), Object.entries(tr.strony).map(([s, u]) => `${s}:${u!.toFixed(0)}m`).join(" "));
  tr.grupa.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
}
console.log(`kluby z pojemnością ≥ ${MIN}: ${n}; 3D = dane ±10%: ${ok}; poza: ${n - ok}; największe 3D: ${Math.round(maxPoj)} miejsc, najwyższa konstrukcja ${maxWys.toFixed(0)} m`);
if (process.argv.includes("--lista")) for (const z of zle) console.log("  ✗ " + z);
else for (const z of zle.slice(0, 25)) console.log("  ✗ " + z);
process.exit(n - ok ? 1 : 0);
