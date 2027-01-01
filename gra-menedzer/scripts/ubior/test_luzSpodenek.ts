// Luźny krój spodenek (src/ui/three/luznySpodenki.ts): krok wisi nisko, przód między udami bez rowków w pachwinach, żadna ściana przodu nie stoi tyłem — na siatce z bliska i z daleka.
//   npx tsx scripts/ubior/test_luzSpodenek.ts
import * as THREE from "three";
import { rekaWStroju } from "./test_rece";

export async function sprawdzLuzSpodenek(ok: (w: boolean, opis: string) => void): Promise<string> {
  await rekaWStroju([], []); const Z = await import("../../src/ui/three/zawodnik3d"), { przodUd, LUZ_SPODENEK } = await import("../../src/ui/three/luznySpodenki"); let ile = 0;
  const p = Z.stworzPostac({ osoba: "luz1", rola: "zawodnik", koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e", nr: 8, seed: 5, model: true, dna: 5, wiek: 25, plec: "M", lekka: true } as never), G = new Map<string, [THREE.BufferGeometry, number]>();
  p.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const g0 = m.geometry, g = (g0.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? g0; if (m.userData.czesc === "Spodenki") G.set("spodenki", [g, -1]); if (m.userData.czesc === "StrojLod") G.set(`plan ${g.userData.lod}`, [g, 5]); });
  ok(G.size === 3, `siatki spodenek: ${[...G.keys()].join(", ")}`);
  for (const [n, [g, cz]] of G) { ile++; const P = g.getAttribute("position"), C = g.getAttribute("_czesc"), I = g.index!.array, nasz = (i: number) => cz < 0 || Math.round(C.getX(i)) === cz; ok(!!g.userData.luzneSpodenki, `${n}: luźny krój nałożony`);
    let krok = 9; for (const i of new Set(Array.from(I))) if (nasz(i) && Math.abs(P.getX(i)) < 0.012 && P.getZ(i) > 0.02) krok = Math.min(krok, P.getY(i)); ok(krok < 0.805 && krok > 0.74, `${n}: krok na ${krok.toFixed(3)} m (20 cm nad brzegiem było jak legginsy)`);
    const U = przodUd(g); let row = 0, tyl = 0; for (const i of new Set(Array.from(I))) if (nasz(i) && Math.abs(P.getX(i)) < 0.05 && P.getY(i) > 0.86 && P.getY(i) < 0.93 && P.getZ(i) > 0.07) { const b = Math.round((P.getY(i) - 0.7) / 0.01); row = Math.max(row, U.z[b] - P.getZ(i)); } ok(row < LUZ_SPODENEK.wciecie + 0.012, `${n}: przód między udami cofnięty o ${(row * 1000).toFixed(0)} mm`);
    const v = [0, 1, 2].map(() => new THREE.Vector3()); for (let t = 0; t + 2 < I.length; t += 3) { if (![0, 1, 2].every((k) => nasz(I[t + k]))) continue; for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I[t + k]); if (!v.every((q) => q.z > 0.09 && q.y > 0.68 && q.y < 0.95 && Math.abs(q.x) < 0.15) || v.every((q) => Math.abs(q.x) < 0.002) /* ścianka zamkniętego klina w osi ciała — między nogawkami, niewidoczna */) continue; const nz = (v[1].x - v[0].x) * (v[2].y - v[0].y) - (v[1].y - v[0].y) * (v[2].x - v[0].x); if (nz < -2e-6) tyl++; } ok(tyl === 0, `${n}: ściany przodu obrócone tyłem: ${tyl}`); }
  p.usun?.(); return `LUŹNE SPODENKI: ${ile} siatki`;
}
if (process.argv[1]?.endsWith("test_luzSpodenek.ts")) { let bl = 0; sprawdzLuzSpodenek((w, o) => { if (!w) { bl++; console.log("BŁĄD", o); } }).then((t) => { console.log(t, bl ? `— BŁĘDY: ${bl}` : "— OK"); process.exit(bl ? 1 : 0); }); }
