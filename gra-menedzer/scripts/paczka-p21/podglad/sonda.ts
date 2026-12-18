import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac } from "../../../src/ui/three/zawodnik3d";
async function start() {
  await ladujModele();
  const p = stworzPostac({ koszulka: "#c00", spodenki: "#fff", getry: "#c00", nr: 8, seed: 7, model: true, dna: 12345, osoba: "x" } as Parameters<typeof stworzPostac>[0]);
  const out: Record<string, unknown> = {};
  const ramie = (q: THREE.Vector3) => { const d = new THREE.Vector3(Math.abs(q.x), q.y, q.z).sub(new THREE.Vector3(0.417, 1.278, 0.088)); const t = d.dot(new THREE.Vector3(0.587, -0.567, 0.578)); const x1 = d.dot(new THREE.Vector3(0.404, 0.824, 0.398)), x2 = d.dot(new THREE.Vector3(-0.702, 0, 0.713)); return [t, Math.hypot(x1, x2)]; };
  p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const g = m.geometry; g.computeBoundingBox(); const cz = String(m.userData.czesc);
    const e: Record<string, unknown> = { n: m.name, bb: [g.boundingBox!.min.toArray().map((x) => +x.toFixed(3)), g.boundingBox!.max.toArray().map((x) => +x.toFixed(3))], v: g.getAttribute("position").count, sk: !!m.isSkinnedMesh };
    if (cz === "Dlonie" || cz === "Przedramie") { const pa = g.getAttribute("position"); const h: Record<string, number> = {}; const v = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); if (v.x < 0.2) continue; const [t, r] = ramie(v); const k = (Math.round(t * 50) / 50).toFixed(2); h[k] = Math.max(h[k] ?? 0, +r.toFixed(3)); } e.t = h; }
    if (cz === "Koszulka" || cz === "Spodenki") { const pa = g.getAttribute("position"); const v = new THREE.Vector3(); const h: Record<string, number> = {}; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const k = (Math.round(v.y * 50) / 50).toFixed(2); h[k] = Math.max(h[k] ?? 0, +Math.hypot(v.x, v.z).toFixed(3)); } e.y = h; }
    out[cz + "_" + m.name] = e; });
  (window as unknown as { wynik: unknown }).wynik = out; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { (window as unknown as { wynik: unknown }).wynik = String(e?.stack ?? e); (window as unknown as { gotowe: boolean }).gotowe = true; });
