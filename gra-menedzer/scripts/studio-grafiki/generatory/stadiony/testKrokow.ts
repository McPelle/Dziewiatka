// TEST BUDOWY STADIONU W KROKACH (stadion3d: OpcjeStadionu.wKrokach → Stadion3D.kroki): ta sama scena co jednym ciągiem —
// hasz drzewa (nazwy, macierze, atrybuty geometrii, instancje i kolory instancji), te same pola obiektu; czasy działów (krokiMs).
//   npx tsx scripts/studio-grafiki/generatory/stadiony/testKrokow.ts   (KOD 0 — zgodne)
import "./atrapaDom";
import * as THREE from "three";
import { zbudujStadion } from "../../../../src/ui/three/stadion3d";
const s = null;
const hasz = (g: THREE.Object3D) => { let h = 0, n = 0; const dod = (v: number) => { h = (h * 31 + Math.round(v * 1000)) | 0; };
  g.updateMatrixWorld(true);
  g.traverse((x) => { n++; for (const c of x.name) dod(c.charCodeAt(0)); x.matrixWorld.elements.forEach(dod); const m = x as THREE.Mesh; const geo = m.geometry as THREE.BufferGeometry | undefined;
    if (geo?.attributes) for (const k of Object.keys(geo.attributes).sort()) { const a = geo.attributes[k].array as ArrayLike<number>; dod(a.length); for (let i = 0; i < a.length; i += 7) dod(a[i]); }
    const im = x as THREE.InstancedMesh; if (im.isInstancedMesh) { const a = im.instanceMatrix.array; for (let i = 0; i < a.length; i += 5) dod(a[i]); if (im.instanceColor) { const c = im.instanceColor.array; for (let i = 0; i < c.length; i += 5) dod(c[i]); } } });
  return `${n}:${h}`; };
const wyb = [{ id: 1, nazwa: "Lech Poznań", miasto: "Poznań", poziom: 1, pojemnosc: 42837, obiekty: {}, murawa: "podgrzewana" }, { id: 2, nazwa: "Wisła Puławy", miasto: "Puławy", poziom: 4, pojemnosc: 4000, obiekty: {}, murawa: "naturalna" }, { id: 3, nazwa: "LZS Dąbrowa", miasto: "Dąbrowa", poziom: 8, pojemnosc: 300, obiekty: {}, murawa: "naturalna" }];
let zle = 0;
for (const k of wyb) { const op = { noc: false, snieg: false, deszcz: false, widzowie: Math.round(k!.pojemnosc * 0.8), lekka: false };
  const a = zbudujStadion(s as never, k as never, op), b = zbudujStadion(s as never, k as never, op), c = zbudujStadion(s as never, k as never, { ...op, wKrokach: true });
  const przed = hasz(c.grupa); for (let i = 0; i < (c.kroki ?? []).length; i++) c.kroki![i]();
  const ok = hasz(a.grupa) === hasz(b.grupa) && hasz(a.grupa) === hasz(c.grupa) && Object.keys(a).sort().join(",") === Object.keys(c).filter((x) => x !== "kroki" && x !== "dokoncz").sort().join(",") && (c.kroki?.length ?? 0) > 1;
  if (!ok) zle++;
  console.log(ok ? "OK" : "BŁĄD", k!.nazwa, "zwykly", hasz(a.grupa), "zwykly2", hasz(b.grupa), "kroki", hasz(c.grupa), "po 1. dziale", przed, "kroków", c.kroki?.length, JSON.stringify(c.grupa.userData.krokiMs), "pola", Object.keys(a).sort().join(",") === Object.keys(c).filter((x) => x !== "kroki" && x !== "dokoncz").sort().join(","), !!c.kibice, !!c.tablica); }

console.log(zle ? `${zle} niezgodnych` : "OK — stadion w krokach identyczny ze zbudowanym jednym ciągiem"); process.exit(zle ? 1 : 0);
