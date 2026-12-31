// Sprawdzian: narysowana piłka toczy się bez poślizgu (trawa, hala, plaża), w locie ma rotację z rdzenia, w pauzie stoi.
//   npx tsx scripts/mecz3d/obrotPilki.ts
import * as THREE from "three"; import { readFileSync } from "node:fs"; import { join } from "node:path";
import { MAKS_KAT, ObrotPilki } from "../../src/ui/mecz3d/obrotPilki";
let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const styk = (vx: number, vz: number, r: number, hz = 60) => { // prędkość punktu styku względem podłoża / prędkość piłki
  const m = new THREE.Object3D(), o = new ObrotPilki(); m.position.set(0, r, 0); o.klatka(m, 0, r, r); let maks = 0;
  for (let i = 1; i <= 120; i++) { const q0 = m.quaternion.clone(); m.position.x += vx / hz; m.position.z += vz / hz; o.klatka(m, i / hz, r, r);
    const w = o.w, ux = vx + w.y * 0 - w.z * -r, uz = vz + w.x * -r; maks = Math.max(maks, Math.hypot(ux, uz) / Math.hypot(vx, vz));
    // obrót wykonany naprawdę: wierzch piłki idzie do przodu
    const top = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion.clone().multiply(q0.invert())); if (top.x * vx + top.z * vz <= 0) maks = 9; }
  return maks; };
for (const [n, R] of [["trawa (5)", 0.11], ["hala (4)", 0.1], ["plaża (5)", 0.11]] as const) for (const [vx, vz] of [[0.8, 0], [-3, 2], [0, -8], [6, 6]]) ok(styk(vx, vz, R * 1.6) < 0.02, `${n}: ${Math.hypot(vx, vz).toFixed(1)} m/s — toczenie bez poślizgu`);
{ const m = new THREE.Object3D(), o = new ObrotPilki(); m.position.set(0, 2, 0); o.klatka(m, 0, 0.176, 0.176); m.position.x = 0.3; o.klatka(m, 1 / 60, 0.176, 0.176, [0, 40, -10], -1); ok(Math.abs(o.w.y - 40) < 1e-6 && Math.abs(o.w.z - 10) < 1e-6 && o.kat > 0.5, "lot: rotacja z rdzenia, odbicie stron w 2. połowie");
  o.klatka(m, 1 / 60, 0.176, 0.176, [0, 40, 0]); ok(o.kat === 0, "pauza: piłka stoi"); m.position.x = 40; const q = m.quaternion.clone(); o.klatka(m, 2 / 60, 0.176, 0.176); ok(q.equals(m.quaternion), "cięcie kamery: bez skoku obrotu");
  m.position.x += 0.6; o.klatka(m, 3 / 60, 0.176, 0.176, [500, 0, 0]); ok(o.kat <= MAKS_KAT, "strzał: bez złudzenia kręcenia wstecz"); }
{ const t = readFileSync(join(__dirname, "../../src/ui/mecz3d/MeczGrany3D.tsx"), "utf8"); ok(/obrotP\.klatka\(pilka,/.test(t), "scena meczu (wszystkie dyscypliny) obraca piłkę w każdej klatce"); }
console.log(bl ? `${bl} BŁĘDÓW` : "OK — piłka się toczy"); process.exit(bl ? 1 : 0);
