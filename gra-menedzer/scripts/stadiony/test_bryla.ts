// Prawdziwe bryły stadionów (src/data/brylyStadionow.ts + brylaStadionu.ts): npx tsx scripts/stadiony/test_bryla.ts
import type { Klub } from "../../src/engine/types";
import * as THREE from "three";
import { BRYLY_STADIONOW } from "../../src/data/brylyStadionow";
import { stronaSektoraGosci } from "../../src/data/ksztaltyStadionow";
import { OBRYSY } from "../../src/data/obrysyStadionow";
import { SCIEZKI } from "../../src/data/sciezki";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { ksztaltRealny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { obrysMisy, szczytMuszli, uObrysu, yMuszli } from "../../src/ui/three/brylaStadionu";
import { objmijCieniemStadion } from "../../src/ui/three/stadion3d";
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
    if (b.powloka?.typ === "siatka") { // napięta powłoka: jeden ciągły pas dookoła (bez szczelin w narożnikach), światło zmienia się płynnie
      const dol = new Map<string, { k: number; x: number; z: number; n: [number, number] }>(); let skok = 0;
      t.grupa.updateMatrixWorld(true); t.grupa.traverse((x) => {
        const m = x as THREE.Mesh, r = m.isMesh ? m.geometry.attributes.rodzaj : undefined; if (!r) return; const p = m.geometry.attributes.position, n = m.geometry.attributes.normal;
        let yd = Infinity; for (let i = 0; i < r.count; i++) if (r.getX(i) < -9) yd = Math.min(yd, p.getY(i));
        for (let i = 0; i < r.count; i++) {
          if (r.getX(i) > -9 || (!b.powloka!.luk && p.getY(i) > yd + 0.05)) continue; const q = new THREE.Vector3().fromBufferAttribute(p, i), v = new THREE.Vector3().fromBufferAttribute(n, i), s = v.x * q.x + v.z * q.z < 0 ? -1 : 1, d = Math.hypot(v.x, v.z) || 1, w: [number, number] = [(v.x * s) / d, (v.z * s) / d];
          const kl = `${Math.round(q.x * 20)},${Math.round(q.z * 20)}`, jest = dol.get(kl); if (jest) { skok = Math.max(skok, Math.acos(Math.min(1, jest.n[0] * w[0] + jest.n[1] * w[1]))); continue; }
          dol.set(kl, { k: Math.atan2(q.z, q.x), x: q.x, z: q.z, n: w });
        }
      });
      if (!b.powloka.luk) { // dolna krawędź jest pozioma: kolejne punkty dookoła
        const L = [...dol.values()].sort((u, v) => u.k - v.k); let przerwa = 0, obrot = 0;
        L.forEach((u, i) => { const v = L[(i + 1) % L.length], d = Math.hypot(u.x - v.x, u.z - v.z); przerwa = Math.max(przerwa, d); obrot = Math.max(obrot, Math.acos(Math.min(1, u.n[0] * v.n[0] + u.n[1] * v.n[1]))); });
        ok(L.length > 60 && przerwa < 9, `${nazwa}: przerwa w powłoce ${przerwa.toFixed(1)} m`); ok(obrot < 0.35, `${nazwa}: światło na powłoce skacze o ${((obrot * 180) / Math.PI).toFixed(0)}°`);
      }
      ok(skok < 0.05, `${nazwa}: dwa kierunki światła w jednym punkcie powłoki (${((skok * 180) / Math.PI).toFixed(0)}°)`);
    }
    if (b.muszla) { // muszla (Lech): wysokość jak na mapie (56 m ± 5), nad krzesełkami zawsze 2 m luzu, za płaszczyzną ucięcia osobny, niższy dach
      const m = b.muszla; ok(pud.max.y > 51 && pud.max.y < 61, `${nazwa}: muszla ma ${pud.max.y.toFixed(1)} m`); let pod = 0, ile = 0; const q = new THREE.Vector3(), M = new THREE.Matrix4(); t.grupa.updateMatrixWorld(true);
      const H = pud.max.y; t.grupa.traverse((x) => { const k = x as THREE.InstancedMesh; if (!k.isInstancedMesh) return; for (let i = 0; i < k.count; i++) { k.getMatrixAt(i, M); q.setFromMatrixPosition(M).applyMatrix4(k.matrixWorld); if (q.x > m.koniec) continue; ile++; if (q.y + 2 > yMuszli(m, H, q.x, q.z)) pod++; } });
      ok(ile > 1000 && !pod, `${nazwa}: ${pod} z ${ile} miejsc wystaje przez muszlę`);
      let wysE = 0; t.grupa.traverse((x) => { const k = x as THREE.Mesh, r = k.isMesh ? k.geometry.attributes.rodzaj : undefined; if (!r) return; const P = k.geometry.attributes.position; for (let i = 0; i < r.count; i++) if (r.getX(i) === 4 && P.getX(i) > m.koniec + 2) wysE = Math.max(wysE, P.getY(i)); });
      ok(wysE > 20 && wysE < H - 6, `${nazwa}: dach starszej trybuny ${wysE.toFixed(1)} m przy muszli ${H.toFixed(1)} m`); ok(szczytMuszli(m, [[0, 200, 0]]) >= 203, "szczyt muszli nad najwyższym rzędem");
    }
    // obszar cienia słońca obejmuje całą budowlę o każdej porze (dawniej kończył się na dachu prostą granicą — trójkątne łaty o zmierzchu)
    if (!lekka) for (const [pora, x, y, z] of [["dzień", 92, 95, 93], ["zmierzch", 112, 24, -88], ["noc", 20, 90, 30]] as const) {
      const sl = new THREE.DirectionalLight(); sl.position.set(x, y, z); sl.shadow.mapSize.set(2048, 2048); const g = new THREE.Group(); g.userData.obrysBudynku = ob ?? undefined;
      objmijCieniemStadion(sl, { obrysy: [{ klucz: "S", min: new THREE.Vector3(Math.min(...(ob ?? [[pud.min.x, 0]]).map((q) => q[0])), 0, Math.min(...(ob ?? [[0, pud.min.z]]).map((q) => q[1]))), max: new THREE.Vector3(pud.max.x - 8, pud.max.y - 12, pud.max.z - 8), srX: 0, srZ: 0 }], grupa: g });
      const c = sl.shadow.camera as THREE.OrthographicCamera; c.position.copy(sl.position); c.lookAt(0, 0, 0); c.updateMatrixWorld(true); let poza = 0; const v = new THREE.Vector3();
      for (const X of [pud.min.x, pud.max.x]) for (const Y of [0, pud.max.y]) for (const Z of [pud.min.z, pud.max.z]) { v.set(X, Y, Z).project(c); if (Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > 1.0001) poza++; }
      ok(!poza, `${nazwa}: ${pora} — ${poza} narożników budowli poza obszarem cienia`);
    }
    console.log(nazwa, lekka ? "lekka" : "pełna", Math.round(tr), "trójkątów, wysokość", pud.max.y.toFixed(1));
  }
}
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK"); process.exit(bledy ? 1 : 0);
