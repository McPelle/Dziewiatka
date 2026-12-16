// Kamera TV meczu (Mecz3D: 30 m nad ziemią, 52 m za linią boczną) a trybuna przy kamerze: żadna część trybuny ani dachu
// (siatki „trybuna:*”, listwa reflektorów) nie zasłania murawy w kadrze — przed 1.16 dach niskiej trybuny przy kamerze
// (małe obiekty, np. 2–3 tys. miejsc) zakrywał dół kadru i bliższą linię boczną.
//   npx tsx scripts/latka116/kameraTV.ts ["Klub:pojemność" …]
import "../studio-grafiki/generatory/stadiony/atrapaDom";
import * as THREE from "three";
const KLUBY = process.argv.slice(2).length ? process.argv.slice(2) : ["Wigry Suwałki:2910", "Gryf Wejherowo:2500", "Stomil Olsztyn:2973", "Górnik Polkowice:3241", "Wisła Płock:15004", "Lech Poznań:42837", "Polonia Bytom:5500"];
(async () => {
  const { zbudujStadion, SZ, DL } = await import("../../src/ui/three/stadion3d");
  let zle = 0;
  for (const kp of KLUBY) {
    const [nazwa, poj] = kp.split(":");
    const klub = { id: 1, nazwa, miasto: "", poziom: 2, pojemnosc: +poj, obiekty: {}, murawa: "naturalna" } as never;
    const st = zbudujStadion(null, klub, { noc: false, wieczor: false, snieg: false, deszcz: false, widzowie: 0, lekka: false } as never);
    const cam = new THREE.PerspectiveCamera(34, 1 / 0.56, 0.5, 900); cam.position.set(0, 30, SZ / 2 + 52); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    st.grupa.updateMatrixWorld(true);
    const cele: THREE.Object3D[] = [];
    st.grupa.traverse((o: any) => { if (o.isMesh && !o.isInstancedMesh && o.visible) { if (o.onBeforeRender) try { o.onBeforeRender(null, null, cam, o.geometry, o.material, null); } catch { /* atrapa */ } if (!o.geometry.drawRange || o.geometry.drawRange.count !== 0) cele.push(o); } });
    const rc = new THREE.Raycaster(); const traf = new Set<string>();
    // promienie do punktów murawy (bliższa połowa, od linii bocznej) — co zasłania pierwsze
    for (let x = -DL / 2 + 2; x <= DL / 2 - 2; x += 8) for (let z = 0; z <= SZ / 2; z += 4) {
      const cel = new THREE.Vector3(x, 0.05, z), kier = cel.clone().sub(cam.position); const d = kier.length(); rc.set(cam.position, kier.normalize()); rc.far = d - 0.5;
      const h = rc.intersectObjects(cele, false).find((q: any) => /^trybun/.test(q.object.name ?? ""));
      if (h) traf.add(`${h.object.name}@x${x.toFixed(0)},z${z}`);
    }
    if (traf.size) zle++;
    console.log(`${traf.size ? "✗" : "✓"} ${nazwa} (${poj}): ${traf.size ? [...traf].slice(0, 4).join(" | ") : "murawa widoczna z kamery TV"}`);
  }
  console.log(`KAMERA TV: ${KLUBY.length} obiektów, z trybuną zasłaniającą murawę: ${zle}`);
  process.exit(zle ? 1 : 0);
})();
