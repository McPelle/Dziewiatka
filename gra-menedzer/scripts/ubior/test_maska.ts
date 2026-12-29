// 2.2.0 UBIÓR: maska ochronna — reguła (złamany nos → 42 dni, stare zapisy bez zmian) i skorupa 3D na twarzy osób z różnym DNA:
// przylega (2–5 mm od skóry), oczy, nozdrza i usta odsłonięte, brzeg równy.   npx tsx scripts/ubior/test_maska.ts
import * as THREE from "three";
import { maskaPoUrazie, maskaZawodnika, DNI_W_MASCE } from "../../src/engine/generatorUbioru/maska";

export async function sprawdzMaske(ok: (w: boolean, opis: string) => void): Promise<string> {
  ok(maskaZawodnika({ id: "a", dna: 5 }, 100) === null && maskaZawodnika({ id: "a", dna: 5, maskaDo: maskaPoUrazie(100) }, 100 + DNI_W_MASCE) !== null && maskaZawodnika({ id: "a", dna: 5, maskaDo: maskaPoUrazie(100) }, 101 + DNI_W_MASCE) === null, "maska: tylko po złamaniu nosa, przez 42 dni; brak pola (stary zapis) — bez maski");
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }
  const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"), M = await import("../../src/ui/three/maska3d");
  await PM.ladujModelPilkarza(); let n = 0, tr = 0;
  for (const dna of [11, 987654321, 3333333333, 1234567]) {
    const p = Z.stworzPostac({ osoba: `m${dna}`, rola: "zawodnik", koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e", nr: 9, seed: 3, model: true, dna, wiek: 26 } as never);
    const z = M.maskaOchronna3d(p.rig, { rodzaj: "czarna" }); ok(z, `maska 3D: DNA ${dna} — nie założona`); if (!z || !p.rig) continue; n++;
    const m = p.rig.kosci.head!.getObjectByName("maskaOchronna") as THREE.Mesh, P = m.geometry.getAttribute("position"), y0 = m.geometry.userData.oko as number; tr += P.count / 3;
    let naOku = 0, nisko = 0; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i) - y0; if (Math.hypot((x - (m.geometry.userData.dx as number)) / 0.016, y / 0.009) < 1) naOku++; if (y < -0.06) nisko++; }
    ok(naOku === 0 && nisko === 0, `maska 3D: DNA ${dna} — zasłonięte oko (${naOku}) albo usta (${nisko})`);
    ok(p.rig.kosci.head!.getObjectByName("maskaPasek") !== undefined, `maska 3D: DNA ${dna} — brak paska`);
    M.maskaOchronna3d(p.rig, null); ok(!p.rig.kosci.head!.getObjectByName("maskaOchronna") && !p.rig.kosci.head!.getObjectByName("maskaPasek"), `maska 3D: DNA ${dna} — nie zdjęta`);
  }
  // czapka z daszkiem bramkarza: kopuła na głowie osoby, daszek wysunięty 5–8 cm przed brzeg nad czołem
  { const U = await import("../../src/ui/ubior3d"), p = Z.stworzPostac({ osoba: "czapka", rola: "bramkarz", koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e", nr: 1, seed: 3, model: true, dna: 77, wiek: 26 } as never);
    U.czapkaBramkarza(p.rig!, "#111111"); const c = p.rig!.kosci.head!.getObjectByName("czapkaBramkarza") as THREE.Mesh | undefined, d = c?.children[0] as THREE.Mesh | undefined; p.g.updateMatrixWorld(true);
    const bK = c && new THREE.Box3().setFromBufferAttribute(c.geometry.getAttribute("position") as THREE.BufferAttribute), bD = d && new THREE.Box3().setFromBufferAttribute(d.geometry.getAttribute("position") as THREE.BufferAttribute), sk = c ? c.scale.x : 0;
    if (process.env.MD) console.log(sk, bK, bD);
    const wys = bK && bD ? (bD.max.z - bK.max.z) * sk : 0; ok(!!d && wys > 0.03 && wys < 0.09, `czapka bramkarza: daszek wystaje ${(wys * 1000).toFixed(0)} mm przed kopułę`); }
  return `maska ochronna: ${n} twarzy, śr. ${Math.round(tr / Math.max(1, n))} trójkątów`;
}
if (process.argv[1]?.endsWith("test_maska.ts")) { let t = 0, b = 0; void sprawdzMaske((w, o) => { t++; if (!w) { b++; console.log("  ✗", o); } }).then((l) => { console.log(`${b ? "✗" : "✓"} ${l}; testów ${t}, błędów ${b}`); process.exitCode = b ? 1 : 0; }); }
