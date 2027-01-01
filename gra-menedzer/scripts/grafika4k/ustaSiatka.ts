// Siatka okolic ust wybranych osób: położenia modelu, po stałej poprawce i po cechach osoby. Użycie: npx tsx scripts/grafika4k/ustaSiatka.ts osoby.json 2,6,7 wynik.json
import * as THREE from "three"; import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { morfyMimiki, parametryTwarzy, wyrazistaTwarz } from "../../src/ui/three/twarzParametry";
import { asymetriaUst, kacikSpoczynku } from "../../src/ui/three/twarzMeczu/twarzZywa"; import { DOMKNIECIE, domkniecieUst, poprawMorfyTwarzy } from "../../src/ui/three/twarzMeczu/ksztaltTwarzy4k"; import { wczytajGlb } from "../silnik-ruchu/glbNode"; import fs from "node:fs";
void (async () => {
  const D22 = JSON.parse(fs.readFileSync(process.argv[2], "utf8")) as { os: Record<string, unknown> }[], NR = process.argv[3].split(",").map(Number), g = await wczytajGlb(PILKARZ_GLB); poprawMorfyTwarzy(g.scene); let sk: THREE.Mesh | undefined; g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!sk && m.isMesh && (m.material as THREE.Material).name === "Skora") sk = m; });
  const P = sk!.geometry.getAttribute("position"), M = sk!.geometry.morphAttributes.position!, D = sk!.morphTargetDictionary!, I = sk!.geometry.getIndex()!, uz: number[] = [], nr = new Map<number, number>(), T: number[] = [];
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!v.every((i) => P.getZ(i) > 0.095 && P.getY(i) > 1.635 && P.getY(i) < 1.745 && Math.abs(P.getX(i)) < 0.055)) continue; for (const i of v) { if (!nr.has(i)) { nr.set(i, uz.length); uz.push(i); } T.push(nr.get(i)!); } }
  const jed = uz.map((i) => [P.getX(i) * 1000, P.getY(i) * 1000, P.getZ(i) * 1000]), k4 = M[D.korekta4k], kor = uz.map((i) => [k4.getX(i) * 1000, k4.getY(i) * 1000, k4.getZ(i) * 1000]), os: unknown[] = [];
  for (const n of NR) { const o = D22[n - 1].os as never, p = wyrazistaTwarz(parametryTwarzy(o), false), as = asymetriaUst(p.ziarno), mm = morfyMimiki(p.mimika, {});
    const mina: Record<string, number> = { e_usmL: kacikSpoczynku(mm.e_usmL ?? 0, as), e_usmP: kacikSpoczynku(mm.e_usmP ?? 0, -as) }, w: Record<string, number> = { powieki4k: 1, ...Object.fromEntries(Object.entries(p.morfy).filter(([k]) => !k.startsWith("e_"))), korekta4k: 1 }, wagi = M.map(() => 0); for (const [k, v] of Object.entries(w)) if (D[k] != null) wagi[D[k]] = v;
    domkniecieUst(sk!, wagi, mina).forEach((v, q) => { w[DOMKNIECIE[q]] = v; }); Object.assign(w, mina, { e_smutek: (mm.e_smutek ?? 0) * 0.45 });
    const akt = Object.entries(w).filter(([k, v]) => D[k] != null && Math.abs(v) > 1e-4).map(([k, v]) => [M[D[k]], v] as const);
    os.push({ n, wagi: Object.fromEntries(Object.entries(w).filter(([k, v]) => D[k] != null && Math.abs(v) > 0.02)), poz: uz.map((i) => { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); for (const [a, v] of akt) { x += a.getX(i) * v; y += a.getY(i) * v; z += a.getZ(i) * v; } return [x * 1000, y * 1000, z * 1000]; }) }); }
  fs.writeFileSync(process.argv[4], JSON.stringify({ uz, T, baza: jed, kor, os })); console.log("wierzchołków", uz.length, "trójkątów", T.length / 3, "osób", os.length); process.exit(0);
})();
