// 2.2.0: test kibiców z bliska — różnorodność sąsiadów, dłonie z palcami, liczba trójkątów. npx tsx scripts/kibice3d/test.ts   (kod 1 = błąd)
import { readFileSync } from "node:fs"; import { dnaTla, profilWygladu } from "../../src/engine/dna"; import { osobaTla } from "../../src/engine/budowaGra"; import { ubiorKibica, progKurtki } from "../../src/ui/three/zasoby/ubiorKibicow"; import { geometriaKibica3D } from "../../src/ui/three/zasoby/kibic3d";
(async () => { let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; }; const fr = (x: number) => x - Math.floor(x);
/** to, co widać z kilku metrów: góra, czapka i jej kolor, szalik, włosy, karnacja, spodnie, buty, wzrost co 4 cm (progi jak w shaderze kibic3d) */
function wyglad(i: number, x: number, z: number, zima: number, czapki: number): string {
  const dna = dnaTla("kibic", "Lech:N:0", i), pw = profilWygladu(dna, "kibic"), ind = ((dna >>> 2) % 9973) / 9973, w = (pw.zwyczaje.reakcja + pw.zwyczaje.cieszynka / 8) / 4;
  const vD = fr(Math.sin(Math.floor(x * 2) * 12.9898 + Math.floor(z * 2) * 78.233 + ind * 78.1 + w * 37.7) * 43758.5453), d2 = fr(vD * 7.13 + ind), d3 = fr(vD * 13.7 + 0.31), d4 = fr(ind * 5.9 + vD * 3.1);
  const u = ubiorKibica(dna, "#0d47a1", "#ffffff"), kurt = fr(ind * 11.17 + 0.37) <= progKurtki(zima), zim = fr(ind * 7.31 + 0.13) <= czapki, p = (v: number, ...g: number[]) => g.filter((q) => v >= q).length;
  return [kurt ? u.kurtka : u.koszulka, zim ? `z${p(fr(ind * 3.7), 0.34, 0.48, 0.8, 0.9)}` : d3 < 0.1 ? "d" : `w${p(d2, 0.28, 0.55, 0.7, 0.8, 0.9)}`, fr(ind * 5.71 + 0.11) <= 0.07 + 0.29 * zima, p(vD, 0.36, 0.74, 0.97), p(d4, 0.45, 0.75, 0.9), d2 > 0.6, Math.round(osobaTla("kibic", "Lech:N:0", i).budowa.wzrost / 4)].join("|"); }
for (const [n, zima, czapki] of [["lato", 0, 0], ["jesień", 0.6, 0.28], ["zima", 1, 0.78]] as const) { const S = 100, R = 40, m: string[] = []; for (let i = 0; i < S * R; i++) m.push(wyglad(i, (i % S) * 0.5, Math.floor(i / S) * 0.8, zima, czapki));
  let te = 0, par = 0; for (let i = 0; i < S * R; i++) { if (i % S < S - 1) { par++; if (m[i] === m[i + 1]) te++; } if (i + S < S * R) { par++; if (m[i] === m[i + S]) te++; } }
  ok(te === 0, `${n}: ${te} identycznych sąsiadów na ${par} par (obok i rząd wyżej), różnych wyglądów ${new Set(m).size} na ${m.length}`); }
const g = geometriaKibica3D(), A = g.getAttribute("aCzL"), I = g.getIndex()!; let dl = 0; for (let t = 0; t < I.count; t += 3) if (A.getX(I.getX(t)) > 4.9) dl++;
ok(!!g.userData.kibic4k && I.count / 3 <= 867 && dl >= 80, `model 4K: ${I.count / 3} trójkątów (przed: 867), wierzchołków ${A.count} (przed: 529), dłonie ${dl} trójkątów z palcami`);
for (const p of ["position", "aP1", "aP2"]) { const a = g.getAttribute(p); let zle = 0; for (let i = 0; i < a.count; i++) if (![a.getX(i), a.getY(i), a.getZ(i)].every(Number.isFinite)) zle++; if (zle) ok(false, `${p}: ${zle} błędnych wierzchołków`); }
const K = readFileSync(new URL("../../src/ui/three/zasoby/kibic3d.ts", import.meta.url), "utf8"); ok(/flat varying float vCz/.test(K) && /0\.013 \* zimV/.test(K), "czapka ma grubość i zakrywa włosy; kolory części bez przejść");
const O = readFileSync(new URL("../../src/ui/three/osoby3d.ts", import.meta.url), "utf8");
ok(/warstwy\.includes\("kamizelka"\)\) dolKamizelki/.test(O) && /if \(u\.napis\) napisNaMateriale\(p\)/.test(O) && /"czapkaZimowa", "szalikSztabu"/.test(O), "służby i media: gładki dół kamizelki, napis na materiale, czapka i szalik na każdym planie");
{ const THREE = await import("three"), { kolorWierzchuLod } = await import("../../src/ui/three/wierzchLod"); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.3, 0, 0.3, 1.3, 0, 0, 0.9, 0], 3)); geo.setAttribute("_czesc", new THREE.Float32BufferAttribute([4, 4, 5], 1)); geo.setAttribute("color", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 1], 3));
  const m = new THREE.Mesh(geo); m.userData.lod = 1; m.userData.czesc = "StrojLod"; const k = new THREE.Group(); k.add(m); const A = () => [...geo.getAttribute("color").array].map((x) => +x.toFixed(2)).join(); const przed = A(); kolorWierzchuLod(k, { tulow: "#ff0000", rekaw: "#00ff00", dlugi: true }); const w = A(); kolorWierzchuLod(k, { tulow: "#ffffff", rekaw: "#ffffff", dlugi: false }); kolorWierzchuLod(k, null);
  ok(w === "1,0,0,0,1,0,1,1,1" && A() === przed, "znacznik i kurtka rezerwowego także na planie średnim i dalekim; po zdjęciu wraca koszulka meczowa"); }
console.log(`${bl} błędów`); process.exit(bl ? 1 : 0);
})();
