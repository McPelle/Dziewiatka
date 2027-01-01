// BL6: krótkie lajkry pod spodenkami — ma je każdy zawodnik w trzech dyscyplinach, leżą na udzie, w staniu nie są dłuższe niż spodenki, nogawka odstaje dookoła, a w sprincie, strzale, wślizgu
// i siadzie podjeżdża i odsłania je; udo nie wychodzi przez nogawkę.   npx tsx scripts/ubior/tester.ts lajkryRuch
import * as THREE from "three";
import { poSkorowaniu } from "./test_przyleganie";
import { rekaWStroju } from "./test_rece";
export async function sprawdzLajkryRuch(ok: (w: boolean, opis: string) => void): Promise<string> {
  await rekaWStroju([], []); const Z = await import("../../src/ui/three/zawodnik3d"), B = await import("../../src/ui/three/bielizna3d"), G = await import("../../src/engine/generatorUbioru");
  let osob = 0, bez = 0, zlyKolor = 0; for (let i = 0; i < 3000; i++) for (const hala of [undefined, true] as const) for (const rola of ["pole", "bramkarz", "rezerwowy", "rezerwowyBramkarz"] as const) for (const temp of [-8, 8, 29]) { const st = { koszulka: "#1746a2", dodatek: "#ffffff", spodenki: ["#ffffff", "#111111", "#c8102e"][i % 3], getry: "#1746a2" }, u = G.ubiorZawodnika({ id: `lr${i}`, dna: i * 7919 + 3 }, { temp, hala } as never, st as never, rola); osob++; if (u.spodnieBramkarza) continue; if (!u.lajkry) bez++; else if (u.lajkry.kolor !== st.spodenki) zlyKolor++; }
  ok(bez === 0 && zlyKolor === 0, `lajkry ma każdy: bez lajkr ${bez}, inny kolor niż spodenki ${zlyKolor} z ${osob} ubiorów`);
  ok(B.podciagNogawki(0) === 0 && B.podciagNogawki(0.3) < 0.001 && B.podciagNogawki(1.2) > 0.03 && B.podciagNogawki(1.6) <= B.PODCIAG_NOGAWKI, "nogawka podjeżdża dopiero przy zgiętym biodrze");
  const odsl: Record<string, number> = {}; let przebicia = 0, punkty = 0, naj = 0, gdzie = "", szczelina = 9, katow = 0;
  for (const [dys, o] of [["boisko", {}], ["hala", { korki: null }], ["plaża", { boso: true }]] as const) for (const [dna, plec] of [[777, "M"], [5, "K"], [1717171, "M"]] as const) {
    const p = Z.stworzPostac({ osoba: `lr${dna}`, rola: "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: 7, model: true, dna, plec, kobieta: plec === "K", lajkry: "#ffffff", ...o } as never), M: Record<string, THREE.SkinnedMesh> = {};
    p.rig!.korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && m.userData.czesc) M[m.userData.czesc as string] ??= m; }); let nog = 0, skNog = 0; p.g.traverse((x) => { const b = x.userData.bielizna as { nogawka?: number } | undefined; if (b) skNog = b.nogawka ?? 0; }); nog = skNog - B.LAJKRY_NAD_BRZEGIEM;
    for (const m of [M.Spodenki, M.Skora, M.Lajkry]) for (const [n, i] of Object.entries(B.KOSCI_NOGAWKI)) if (m.skeleton.bones[i]?.name !== n) { ok(false, `kość ${n} nie ma numeru ${i} w siatce ${m.userData.czesc}`); }
    const N = M.Spodenki.geometry.getAttribute("normal"), nn = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const [poza, fazy] of [["stoi", [0.3]], ["chod", [0.2, 0.6]], ["sprint", [0.1, 0.3, 0.5, 0.7, 0.9]], ["strzal", [0.3, 0.45, 0.6, 0.75]], ["wslizg", [0.3, 0.5, 0.7]], ["siedzi", [0.3]]] as [string, number[]][]) for (const f of fazy) {
      Z.ustawPozeZdjecia(p, poza as never, f); p.g.updateMatrixWorld(true); p.rig!.korzen.traverse((x) => (x as THREE.SkinnedMesh).skeleton?.update?.());
      const kosc = (m: THREE.SkinnedMesh, i: number) => new THREE.Matrix4().multiplyMatrices(m.skeleton.bones[i].matrixWorld, m.skeleton.boneInverses[i]), os = (i: number, v: THREE.Vector3) => v.set(0, -1, 0).transformDirection(kosc(M.Spodenki, i));
      const pod = [B.KOSCI_NOGAWKI.thigh_l, B.KOSCI_NOGAWKI.thigh_r].map((i) => B.podciagNogawki(os(B.KOSCI_NOGAWKI.pelvis, a).angleTo(os(i, b)))); odsl[poza] = Math.max(odsl[poza] ?? 0, ...pod); if (poza === "siedzi") continue; // w siadzie spodenki mają osobną siatkę (spodenkiNaUdzie)
      const S = poSkorowaniu(M.Spodenki, (q, i) => B.punktNogawki(q, nn.fromBufferAttribute(N, i), nog, q.x > 0 ? pod[0] : pod[1])), PS = M.Spodenki.geometry.getAttribute("position");
      for (const [s, ko] of [[1, B.KOSCI_NOGAWKI.thigh_l], [-1, B.KOSCI_NOGAWKI.thigh_r]] as const) { // przekroje w układzie uda: promień nogawki i uda w 24 kierunkach
        const inv = M.Spodenki.bindMatrixInverse.clone().multiply(kosc(M.Spodenki, ko)).multiply(M.Spodenki.bindMatrix).invert(), pd = s > 0 ? pod[0] : pod[1], brz = B.BRZEG_SPODENEK + nog + pd, r = (Q: Float32Array, P: THREE.BufferAttribute, war: (i: number) => boolean, mx: boolean) => { const R = Array(24).fill(NaN) as number[]; for (let i = 0; i < P.count; i++) { if (P.getX(i) * s < 0.03 || Math.abs(P.getY(i) - B.BRZEG_SPODENEK - nog - 0.035) > 0.085 || !war(i)) continue; a.fromArray(Q, i * 3).applyMatrix4(inv); if (a.y < brz + 0.002 || a.y > brz + 0.03) continue; const t = B.osUda(a.y), dx = a.x * s - t.x, dz = a.z - t.z, k = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * 23.999), q = Math.hypot(dx, dz); R[k] = Number.isNaN(R[k]) ? q : mx ? Math.max(R[k], q) : Math.min(R[k], q); } return R; };
        const rs = r(S, PS as THREE.BufferAttribute, () => true, false), ru = [M.Skora, M.Lajkry].map((m) => r(poSkorowaniu(m), m.geometry.getAttribute("position") as THREE.BufferAttribute, (i) => Math.abs(m.geometry.getAttribute("position").getX(i)) < 0.3, true));
        for (let k = 0; k < 24; k++) { const u = Math.max(...ru.map((x) => (Number.isNaN(x[k]) ? -1 : x[k]))) - B.UDO_POD_NOGAWKA; if (Number.isNaN(rs[k]) || u < 0) continue; const g = rs[k] - u; katow++; if (poza === "stoi") szczelina = Math.min(szczelina, g); punkty++; if (g < -0.003) { przebicia++; if (g < naj) { naj = g; gdzie = `${dys} ${dna} ${poza} ${f} ${s > 0 ? "lewa" : "prawa"} ${k}`; } } } }
    }
    p.usun?.();
  }
  const mm = (x?: number) => ((x ?? 0) * 1000).toFixed(0);
  ok((odsl.stoi ?? 1) < 0.001 && (odsl.chod ?? 1) < 0.022, `w staniu lajkry nie wystają (stoi ${mm(odsl.stoi)} mm, chód ${mm(odsl.chod)} mm)`);
  ok(["sprint", "wslizg", "siedzi"].every((k) => odsl[k] >= 0.02) && odsl.strzal >= 0.015, `w ruchu nogawka odsłania lajkry: sprint ${mm(odsl.sprint)}, strzał ${mm(odsl.strzal)}, wślizg ${mm(odsl.wslizg)}, siad ${mm(odsl.siedzi)} mm`);
  ok(szczelina >= 0.006 && szczelina < 1, `szczelina wokół uda w staniu od ${(szczelina * 1000).toFixed(1)} mm`); ok(przebicia === 0, `udo przez nogawkę: ${przebicia} z ${punkty}, najgłębiej ${(naj * 1000).toFixed(1)} mm (${gdzie})`);
  return `LAJKRY W RUCHU: ${osob} ubiorów, ${katow} pomiarów szczeliny; odsłonięte sprint ${mm(odsl.sprint)}, strzał ${mm(odsl.strzal)}, wślizg ${mm(odsl.wslizg)}, siad ${mm(odsl.siedzi)} mm; szczelina w staniu od ${(szczelina * 1000).toFixed(1)} mm`;
}
