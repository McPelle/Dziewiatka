// Prawdziwe bryły stadionów (src/data/brylyStadionow.ts + brylaStadionu.ts): npx tsx scripts/stadiony/test_bryla.ts
import type { Klub } from "../../src/engine/types";
import * as THREE from "three";
import { BRYLY_STADIONOW } from "../../src/data/brylyStadionow";
import { stronaSektoraGosci } from "../../src/data/ksztaltyStadionow";
import { OBRYSY } from "../../src/data/obrysyStadionow";
import { SCIEZKI } from "../../src/data/sciezki";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { ksztaltRealny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { obrysMisy, uObrysu } from "../../src/ui/three/brylaStadionu";
import { zbudujTrybuny } from "../../src/ui/three/trybuny3d";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) }; // bieżnia rysuje teksturę — liczymy tylko geometrię
let bledy = 0; const ok = (w: boolean, o: string) => { if (!w) { bledy++; console.log("BŁĄD", o); } };
ok(uObrysu({ map: (t, u, y) => [t, y, 40 + u], luk: false, r0: 0, t0: -5, t1: 5 }, [[-60, -60], [60, -60], [60, 80], [-60, 80]], 0, 1) === 40, "odległość obrysu od frontu");
ok(stronaSektoraGosci("Raków Częstochowa") === "W" && stronaSektoraGosci("Lech Poznań") === "E", "strona sektora gości");
for (const [nazwa, b] of Object.entries(BRYLY_STADIONOW)) {
  const naz = SCIEZKI.some((s) => s.ligi.some((l) => l.kluby.some((k) => k.nazwa === nazwa))); ok(naz, `${nazwa}: brak klubu`); if (!naz) continue;
  const klub = { nazwa, poziom: 1, pojemnosc: pojemnoscKlubu(nazwa, 1) } as Klub;
  ok(b.zrodla.length >= 1 && b.zrodla.every((z) => /^[\w.-]+\.\w+ — |^OpenStreetMap: |^Wikimedia Commons — /.test(z)), `${nazwa}: źródła`);
  const ks = ksztaltZDachami(ksztaltRealny(klub)!, klub), ob = obrysMisy(OBRYSY[nazwa]);
  for (const lekka of [false, true]) {
    const t = zbudujTrybuny(ks, klub.pojemnosc, new THREE.MeshStandardMaterial(), { lekka, snieg: false, kol1: "#ff0000", kol2: "#ffffff", y0: 1.2 }, 3);
    let tr = 0, zle = 0; const pud = new THREE.Box3();
    t.grupa.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return; const p = m.geometry.attributes.position.array; tr += p.length / 9; for (const v of p) if (!Number.isFinite(v)) zle++; pud.expandByObject(m); });
    ok(!zle, `${nazwa}: ${zle} złych współrzędnych`); ok(tr < (lekka ? (klub.pojemnosc > 40000 ? 110000 : 90000) : 130000), `${nazwa}: ${tr} trójkątów (lekka ${lekka})`);
    ok(pud.min.y > -0.5 && pud.max.y < 62, `${nazwa}: wysokość ${pud.min.y}–${pud.max.y}`);
    if (ob) { const mx = Math.max(...ob.map((p) => Math.abs(p[0]))), mz = Math.max(...ob.map((p) => Math.abs(p[1]))); ok(pud.max.x < mx + 14 && pud.max.z < mz + 14, `${nazwa}: bryła wychodzi poza obrys (${pud.max.x.toFixed(0)}, ${pud.max.z.toFixed(0)} przy ${mx}, ${mz})`); }
    console.log(nazwa, lekka ? "lekka" : "pełna", Math.round(tr), "trójkątów, wysokość", pud.max.y.toFixed(1));
  }
}
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK"); process.exit(bledy ? 1 : 0);
