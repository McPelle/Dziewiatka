// Kamera TV meczu (Mecz3D) a to, co stoi między nią a murawą:
//  • trybuna i dach przy kamerze (siatki „trybuna:*”, listwa reflektorów) — przed 1.16 dach niskiej trybuny przy kamerze
//    (małe obiekty, np. 2–3 tys. miejsc) zakrywał dół kadru i bliższą linię boczną;
//  • otoczenie za schowaną trybuną (drzewa, domy, płoty, lampy) — przed klinem kamery TV (src/ui/three/klinKameryTV.ts)
//    pasek drzew i dachów wchodził w dół kadru (Wigry Suwałki, Stal II Brzeg). Promień, który trafia w otoczenie, liczy się
//    tylko wtedy, gdy punkt trafienia NIE jest wycięty klinem (tak jak shader w grze); osobno dolny pas kadru (pod linią
//    boczną) — żadnych drzew, domów ani aut wyżej niż 1 m nad ziemią.
// Kamera jak w grze: obiekt < 1500 miejsc — rusztowanie tuż za linią (0, 9, SZ/2+13), większy — trybuna główna (0, 24, SZ/2+46);
// lista domyślna sprawdza też start meczu (0, 30, SZ/2+52).
//   npx tsx scripts/latka116/kameraTV.ts ["Klub:pojemność" …]       — wybrane obiekty
//   npx tsx scripts/latka116/kameraTV.ts --bez-klina                   — kontrola: bez klina otoczenie ma wejść w kadr
//   npx tsx scripts/latka116/kameraTV.ts --wszystkie [--co N]         — szybki skan wszystkich klubów gry (+ areny UEFA > 20 tys.)
import "../studio-grafiki/generatory/stadiony/atrapaDom";
import * as THREE from "three";
const argv = process.argv.slice(2);
const WSZYSTKIE = argv.includes("--wszystkie");
const CO = argv.includes("--co") ? Math.max(1, +argv[argv.indexOf("--co") + 1]) : 1;
const DOMYSLNE = ["Wigry Suwałki:2910", "Stal II Brzeg:0", "Gryf Wejherowo:2500", "Stomil Olsztyn:2973", "Górnik Polkowice:3241", "Wisła Płock:15004", "Lech Poznań:42837", "Polonia Bytom:5500"];
(async () => {
  const { zbudujStadion, SZ, DL } = await import("../../src/ui/three/stadion3d");
  const { klinKameryTV } = await import("../../src/ui/three/klinKameryTV");
  const { pojemnoscKlubu } = await import("../../src/data/pojemnosci");
  type Obiekt = { nazwa: string; poj: number; poziom: number; stadion?: string };
  let lista: Obiekt[];
  if (WSZYSTKIE) {
    const { SCIEZKI } = await import("../../src/data/sciezki");
    const { klubyEuropejskie } = await import("../../src/data/kluby-europejskie");
    const kl = new Map<string, Obiekt>();
    SCIEZKI.forEach((sc) => sc.ligi.forEach((l, i) => l.kluby.forEach((k) => { const p = pojemnoscKlubu(k.nazwa); if (p && !kl.has(k.nazwa)) kl.set(k.nazwa, { nazwa: k.nazwa, poj: p, poziom: i + 1 }); })));
    for (const k of klubyEuropejskie()) if (k.stadion && (k.pojemnosc ?? 0) > 20000 && !kl.has(k.nazwa)) kl.set(k.nazwa, { nazwa: k.nazwa, poj: k.pojemnosc!, poziom: 1, stadion: k.stadion });
    lista = [...kl.values()].filter((_, i) => i % CO === 0);
  } else {
    lista = (argv.filter((a) => a.includes(":")).length ? argv.filter((a) => a.includes(":")) : DOMYSLNE).map((kp) => { const [nazwa, p] = kp.split(":"); return { nazwa, poj: +p || pojemnoscKlubu(nazwa) || 2000, poziom: 2 }; });
  }
  const rc = new THREE.Raycaster(); const cam = new THREE.PerspectiveCamera(34, 1 / 0.56, 0.5, 900);
  const cel = new THREE.Vector3(), kier = new THREE.Vector3();
  // promienie do punktów murawy (bliższa połowa, od linii bocznej); skan wszystkich — rzadsza siatka (ten sam zasięg)
  const punkty: THREE.Vector3[] = [];
  const dx = WSZYSTKIE ? 13 : 8, dz = WSZYSTKIE ? 8.5 : 4;
  for (let x = -DL / 2 + 2; x <= DL / 2 - 2; x += dx) for (let z = 0; z <= SZ / 2 + 0.01; z += dz) punkty.push(new THREE.Vector3(x, 0.05, z));
  let zleT = 0, zleO = 0, n = 0; const t0 = Date.now();
  for (const k of lista) {
    const klub = { id: 1, nazwa: k.nazwa, miasto: "", poziom: k.poziom, pojemnosc: k.poj, ...(k.stadion ? { stadion: k.stadion } : {}), obiekty: {}, murawa: "naturalna" } as never;
    let st: ReturnType<typeof zbudujStadion>;
    try { st = zbudujStadion(null, klub, { noc: false, wieczor: false, snieg: false, deszcz: false, widzowie: 0, lekka: false } as never); } catch { continue; }
    n++;
    const klin = st.otoczenie ? klinKameryTV(st.otoczenie, st.grupa, SZ / 2) : null;
    const wOt = new Set<THREE.Object3D>(); st.otoczenie?.traverse((o) => wOt.add(o));
    const pozycje = k.poj < 1500 ? [new THREE.Vector3(0, 9, SZ / 2 + 13)] : WSZYSTKIE ? [new THREE.Vector3(0, 24, SZ / 2 + 46)] : [new THREE.Vector3(0, 24, SZ / 2 + 46), new THREE.Vector3(0, 30, SZ / 2 + 52)];
    const trafT = new Set<string>(), trafO = new Set<string>();
    for (const poz of pozycje) {
      cam.position.copy(poz); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      st.grupa.updateMatrixWorld(true);
      st.grupa.traverse((o: any) => { if (o.isLOD) o.update(cam); });
      klin?.ustaw(argv.includes("--bez-klina") ? null : poz); // --bez-klina: kontrola (stan sprzed klina)
      const cele: THREE.Object3D[] = [];
      const zbierz = (o: any) => { if (!o.visible) return; if (o.isMesh) { if (o.onBeforeRender) try { o.onBeforeRender(null, null, cam, o.geometry, o.material, null); } catch { /* atrapa */ } if ((!o.geometry.drawRange || o.geometry.drawRange.count !== 0) && !(o.isInstancedMesh && o.count === 0)) cele.push(o); } for (const c of o.children) zbierz(c); };
      zbierz(st.grupa);
      for (const p of punkty) {
        cel.copy(p); kier.copy(cel).sub(poz); const d = kier.length(); rc.set(poz, kier.normalize()); rc.far = d - 0.5;
        const hits = rc.intersectObjects(cele, false);
        const h = hits.find((q: any) => /^trybun/.test(q.object.name ?? "") || (wOt.has(q.object) && !(q.object.material?.clippingPlanes && klin?.wyciety(q.point))));
        if (!h) continue;
        const opis = `${h.object.name || h.object.parent?.name || "?"}@x${p.x.toFixed(0)},z${p.z.toFixed(0)} (y ${h.point.y.toFixed(1)}, z ${h.point.z.toFixed(0)})`;
        if (wOt.has(h.object)) trafO.add(opis); else trafT.add(opis);
      }
      // dolny pas kadru (pod bliższą linią boczną): nic z otoczenia wyżej niż 1 m nad ziemią, co nie jest wycięte klinem
      const ndc = new THREE.Vector2();
      for (let yy = -0.98; yy <= -0.5; yy += WSZYSTKIE ? 0.16 : 0.08) for (let xx = -0.95; xx <= 0.95; xx += WSZYSTKIE ? 0.19 : 0.095) {
        rc.setFromCamera(ndc.set(xx, yy), cam); rc.far = 900;
        const h = rc.intersectObjects(cele, false).find((q: any) => /^trybun/.test(q.object.name ?? "") || (wOt.has(q.object) && !(q.object.material?.clippingPlanes && klin?.wyciety(q.point))));
        if (h && wOt.has(h.object) && h.point.y > 1 && h.point.z > SZ / 2 + 3) trafO.add(`dół kadru: ${h.object.name || h.object.parent?.name || "?"} (y ${h.point.y.toFixed(1)}, z ${h.point.z.toFixed(0)})`);
      }
    }
    klin?.ustaw(null);
    if (trafT.size) zleT++; if (trafO.size) zleO++;
    if (!WSZYSTKIE || trafT.size || trafO.size) console.log(`${trafT.size || trafO.size ? "✗" : "✓"} ${k.nazwa} (${k.poj}): ${trafT.size || trafO.size ? [...trafT, ...trafO].slice(0, 4).join(" | ") : `murawa widoczna z kamery TV (klin otoczenia: ${klin?.materialy ?? 0} mat.)`}`);
    st.grupa.traverse((o: any) => { o.geometry?.dispose?.(); });
  }
  console.log(`KAMERA TV: ${n} obiektów, z trybuną zasłaniającą murawę: ${zleT}, z otoczeniem w kadrze: ${zleO} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exit(zleT || zleO ? 1 : 0);
})();
