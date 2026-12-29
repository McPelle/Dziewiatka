// Podgląd odzieży wierzchniej (three/odziez3d) bez meczu: osoby w dziennym świetle. Uruchamia scripts/stroje3d/odziezPodglad.mjs.
import * as THREE from "three";
import { ladujModele, ustawLod } from "../../src/ui/three/pilkarzModel";
import { stworzPostac, ustawPozeZdjecia } from "../../src/ui/three/zawodnik3d";
import { zalozOdziez, type KrojOdziezy } from "../../src/ui/three/odziez3d";
const w = window as unknown as Record<string, unknown>;
void (async () => {
  await ladujModele(); await new Promise((k) => setTimeout(k, 500));
  const rd = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rd.setSize(innerWidth, innerHeight); rd.toneMapping = THREE.ACESFilmicToneMapping; rd.outputColorSpace = THREE.SRGBColorSpace; rd.shadowMap.enabled = true; document.body.appendChild(rd.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color("#a9c4dc"); sc.add(new THREE.HemisphereLight("#e8f1ff", "#6f8a5a", 1.7)); const sl = new THREE.DirectionalLight("#fff4e0", 2.6); sl.position.set(3, 6, 5); sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); sl.shadow.bias = -0.0006; sl.shadow.normalBias = 0.02; sc.add(sl);
  const zi = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: "#5d8a47", roughness: 1 })); zi.rotation.x = -Math.PI / 2; zi.receiveShadow = true; sc.add(zi);
  const cam = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 0.1, 60);
  w.pokaz = async (L: { kroje: [KrojOdziezy, string[]][]; dna: number; poza?: string; faza?: number; obrot?: number; budowa?: unknown; cywil?: boolean; lod?: 0 | 1 | 2; op?: object }[], o: { odl?: number; y?: number; fov?: number; roz?: number } = {}) => {
    for (const x of sc.children.filter((q) => q.userData.osoba)) sc.remove(x); const roz = o.roz ?? 0.95, cz: string[] = [];
    L.forEach((e, i) => { const p = stworzPostac({ osoba: `p${e.dna}`, rola: e.cywil === false ? "zawodnik" : "sztab", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: e.dna, model: true, dna: e.dna, wiek: 34, ...(e.cywil === false ? {} : { cywil: true, dlugiRekaw: true }), ...(e.budowa ? { budowa: e.budowa } : {}), ...(e.op ?? {}) } as never);
      p.g.userData.osoba = true; p.g.position.x = (i - (L.length - 1) / 2) * roz; p.g.rotation.y = e.obrot ?? 0; sc.add(p.g); const t = performance.now(); for (const [k, kol] of e.kroje) cz.push(`${k}:${zalozOdziez(p.rig, k, kol)}`); cz.push(`${Math.round(performance.now() - t)}ms`);
      p.g.traverse((m) => { if ((m as THREE.Mesh).isMesh && !m.userData.lod) m.castShadow = true; }); if (e.poza) ustawPozeZdjecia(p, e.poza as never, e.faza ?? 0.3); if (e.lod) ustawLod(p.g, e.lod); });
    cam.fov = o.fov ?? 26; cam.position.set(0, (o.y ?? 0.95) + 0.25, o.odl ?? 6); cam.lookAt(0, o.y ?? 0.95, 0); cam.updateProjectionMatrix(); rd.render(sc, cam); rd.render(sc, cam); return cz.join(" ");
  }; w.gotowe = true;
})();
