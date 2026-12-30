// Kibice na meczach kadr: goście w barwach SWOJEJ reprezentacji, koszulki kadry bez wzorów klubowych — stadion, hala i plaża (jedna reguła ui/kibice/ubiorKadry).
// Uruchom: npx tsx scripts/kibice/ubiorKadry.ts
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import { rozniceBarw } from "../../src/engine/generatorReprezentacji/stroje";
import { wczytajStrojeRywali } from "../../src/engine/reprezentacjeZagraniczne/stroje";
import { barwyKibicowGosci } from "../../src/ui/kibice/barwyKibicowGosci";
import { ubiorKadry } from "../../src/ui/kibice/ubiorKadry";
import { tlumFP, type MiejsceKibica } from "../../src/ui/futsalPlaza/tlumFP";
import { ubiorKibica, uniformyBarw, warstwyKibica } from "../../src/ui/three/zasoby/ubiorKibicow";

(async () => {
  await wczytajStrojeRywali(); const bledy: string[] = [], ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
  let ile = 0; for (const kraj of Object.keys(STROJE_RYWALI)) { const u = ubiorKadry(kraj); if (!u) continue; ile++; ok(rozniceBarw(u.k[0], u.k[1]) > 30, `${kraj}: dwie barwy nie do odróżnienia`); ok(barwyKibicowGosci(kraj, { baza: "#123456" }).join() === u.k.join(), `${kraj}: sektor gości w stroju dnia, nie w barwach kraju`); }
  ok(ile > 150, `tylko ${ile} kadr z ubiorem kibiców`); ok(!ubiorKadry("Lech Poznań") && !ubiorKadry("Legia Warszawa"), "klub uznany za kadrę");
  const cz = ubiorKadry("Czechy")!, pl = ubiorKadry("Polska")!; ok(!!cz.trzecia && !pl.trzecia, "Czechy bez granatu albo Polska z trzecią barwą"); ok(ubiorKadry("Polska U-21")?.k.join() === pl.k.join(), "młodzieżówka w innych barwach");
  // wzory koszulek: gładkie u kadr w gładkich strojach, pasy tylko u grających w pasach
  const wz = (k: number) => { const s = new Set<string>(); for (let i = 0; i < 4000; i++) s.add(warstwyKibica((i * 0.61803) % 1, (i * 0.377) % 1, k).koszulka); return [...s].sort().join(); };
  ok(wz(1) === "gladka,karczek", `kadra w gładkich: ${wz(1)}`); ok(wz(2) === "gladka,pasy", `kadra w pasach: ${wz(2)}`); ok(wz(0).includes("obrecze"), "kluby straciły wzory");
  const U = uniformyBarw(...pl.k, cz.k, [pl, cz]); ok((U.uTrz2.value as THREE.Color).getHexString() === cz.trzecia!.slice(1) && (U.uWzorK.value as THREE.Vector2).y === 1, "shader bez barw gości"); ok((uniformyBarw("#ff0000", "#ffffff").uTrz1.value as THREE.Color).r < 0, "klub dostał trzecią barwę");
  const cz1 = Array.from({ length: 3000 }, (_, i) => ubiorKibica(Math.imul(i + 1, 2654435761) >>> 0, ...cz.k, { gosc: true, kadra: true }).koszulka).filter((c) => c === cz.k[0]).length / 3000; ok(cz1 > 0.4, `koszulka kadry tylko u ${Math.round(cz1 * 100)}% gości`);
  // hala / plaża: gospodarze i zwarta grupa gości, każdy w swoich barwach
  const m: MiejsceKibica[] = []; for (let r = 0; r < 8; r++) for (let i = 0; i < 80; i++) m.push({ p: new THREE.Vector3(i * 0.5 - 20, r * 0.4, -12 - r * 0.8), yaw: 0 });
  const t = tlumFP(m, "test|kadra", "#00aa00", "#0000ff", 0.8, false, 0.12, [pl, ubiorKadry("Holandia")]).siatka!; let g = 0, zle = 0, xG = 0, xD = 0, d = 0; const c = new THREE.Color(), zie = new THREE.Color("#00aa00"), pom = new THREE.Color(ubiorKadry("Holandia")!.k[0]); let pomG = 0, pomD = 0;
  t.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh) return; const pg = im.geometry.getAttribute("aPG"); for (let i = 0; i < im.count; i++) { im.getColorAt(i, c); if (Math.hypot(c.r - zie.r, c.g - zie.g, c.b - zie.b) < 0.02) zle++; const jp = Math.hypot(c.r - pom.r, c.g - pom.g, c.b - pom.b) < 0.02, x = im.instanceMatrix.array[i * 16 + 12]; if (pg.getY(i) % 2) { g++; xG += x; if (jp) pomG++; } else { d++; xD += x; if (jp) pomD++; } } });
  ok(!zle, `${zle} osób w przypadkowych barwach hali`); ok(g > 40 && Math.abs(xG / g - xD / d) > 10, `goście nie siedzą razem (${g})`); ok(pomG / g > 0.35 && !pomD, `pomarańcz: goście ${pomG}/${g}, gospodarze ${pomD}`);
  for (const [f, w] of [["src/ui/mecz3d/MeczGrany3D.tsx", "kadry: [ubiorKadry("], ["src/ui/futsalPlaza/Mecz3DFP.tsx", "kadry: [ubiorKadry("], ["src/ui/futsalPlaza/hala3d.ts", "o.kadry"], ["src/ui/futsalPlaza/arena3d.ts", "o.kadry"]]) ok(readFileSync(f, "utf8").includes(w), `${f}: ubiór kadry niepodpięty`);
  console.log(`ubiór kibiców kadr: ${ile} krajów, koszulka kadry u ${Math.round(cz1 * 100)}% gości; hala: ${g} gości, ${d} gospodarzy`); for (const b of bledy) console.log("✗", b); console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "✓ OK"); process.exit(bledy.length ? 1 : 0);
})();
