// 2.2.0 UBIÓR (SE1): przód koszulki to napięta tkanina (między mięśniami klatki nie ma wklęsłości, tkanina nigdzie nie cofa się pod siatkę z modelu), a skóra uda na linii cięcia
// modelu (0,62 m) ma ciągłe normalne — bez prostokątnych stopni światła pod uniesioną nogawką.   npx tsx scripts/ubior/tester.ts przodStroju
import * as THREE from "three";

export async function sprawdzPrzodStroju(ok: (w: boolean, opis: string) => void): Promise<string> {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  const K = await import("../../src/ui/three/klatkaKoszulki"), U = await import("../../src/ui/three/skoraUda");
  // klatka: walec z dwoma wzgórkami (jak mięśnie) i rowkiem w środku
  const g = new THREE.PlaneGeometry(0.6, 0.7, 60, 70), P = g.getAttribute("position") as THREE.BufferAttribute; g.translate(0, 1.32, 0);
  const gora = (x: number, y: number) => 0.14 - x * x * 0.9 + 0.02 * [-1, 1].reduce((s, z) => s + Math.exp(-((x - z * 0.075) ** 2 + (y - 1.33) ** 2) / 0.0016), 0);
  for (let i = 0; i < P.count; i++) P.setZ(i, gora(P.getX(i), P.getY(i))); g.computeVertexNormals();
  const pole = K.przodKoszulki(g); ok(!!pole, "przód koszulki: brak powierzchni"); if (!pole) return "PRZÓD STROJU: brak";
  const przed = (P.array as Float32Array).slice(); K.ulozPrzod(g, pole); const Q = g.getAttribute("position"); let row = 0, wglab = 0, wzor = 0;
  for (let i = 0; i < Q.count; i++) wglab = Math.max(wglab, przed[i * 3 + 2] - Q.getZ(i));
  for (let y = 1.25; y < 1.4; y += 0.01) row = Math.max(row, (pole(-0.06, y).z + pole(0.06, y).z) / 2 - pole(0, y).z), wzor = Math.max(wzor, (gora(-0.06, y) + gora(0.06, y)) / 2 - gora(0, y));
  ok(wglab < 1e-6, `przód koszulki cofnięty pod siatkę o ${(wglab * 1000).toFixed(1)} mm`); ok(wzor > 0.01 && row < wzor * 0.25, `rowek między mięśniami ${(row * 1000).toFixed(1)} mm (ciało ${(wzor * 1000).toFixed(1)} mm)`);
  // udo: dwa walce stykające się na 0,62 m, z rozjechanymi normalnymi na styku
  const walec = (y0: number, y1: number, nazwa: string) => { const w = new THREE.CylinderGeometry(0.08, 0.08, y1 - y0, 40, 8, true); w.translate(0.1, (y0 + y1) / 2, 0); const l = w.clone(); l.translate(-0.2, 0, 0); const n = w.getAttribute("position").count, geo = new THREE.BufferGeometry();
    for (const a of ["position", "normal"]) geo.setAttribute(a, new THREE.BufferAttribute(new Float32Array([...w.getAttribute(a).array, ...l.getAttribute(a).array]), 3)); geo.setIndex([...w.index!.array, ...[...l.index!.array].map((i) => i + n)]);
    const N = geo.getAttribute("normal") as THREE.BufferAttribute, Y = geo.getAttribute("position"); for (let i = 0; i < N.count; i++) if (Math.abs(Y.getY(i) - 0.62) < 1e-4) N.setXYZ(i, 0, 1, 0); return new THREE.Mesh(geo, Object.assign(new THREE.MeshBasicMaterial(), { name: nazwa })); };
  const sc = new THREE.Group(), dol = walec(0.3, 0.62, "Skora"), gr = walec(0.62, 0.9, "Lajkry"); sc.add(dol, gr); U.skoraUda(sc); let kat = 0;
  for (const m of [dol, gr]) { const p = m.geometry.getAttribute("position"), n = m.geometry.getAttribute("normal"); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - 0.62) < 1e-4) { const w = new THREE.Vector3(p.getX(i) - Math.sign(p.getX(i)) * 0.1, 0, p.getZ(i)).normalize(); kat = Math.max(kat, w.angleTo(new THREE.Vector3().fromBufferAttribute(n, i).normalize())); } }
  ok(kat < 0.15, `udo: normalne na linii cięcia odchylone o ${(kat * 57.3).toFixed(0)}°`);
  // prawdziwy model: pas uda ma pełny obwód, ściany na zewnątrz i te same punkty oraz teksturę co skóra na styku
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class {}; const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"); await PM.ladujModelPilkarza();
    const p = Z.stworzPostac({ osoba: "u", rola: "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: 7, model: true, dna: 777 } as never); let ud: THREE.Mesh | undefined; p.rig!.korzen.traverse((o) => { if (o.userData.czesc === "Lajkry" && (o as THREE.Mesh).isMesh && !o.userData.lod) ud ??= o as THREE.Mesh; }); const g = ud!.geometry, G = g.getAttribute("position"), I = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let doSrodka = 0; const sekt = new Set<number>();
    for (let t = 0; t < I.count; t += 3) { a.fromBufferAttribute(G, I.getX(t)); b.fromBufferAttribute(G, I.getX(t + 1)).sub(a); c.fromBufferAttribute(G, I.getX(t + 2)).sub(a); const n = b.cross(c), zn = Math.sign(a.x), sx = 0.098 * zn; if (n.x * (a.x - sx) + n.z * (a.z - 0.02) < 0) doSrodka++; if (Math.abs(a.y - 0.69) < 0.01) sekt.add(zn * (1 + Math.round(((Math.atan2(a.z - 0.02, a.x - sx) + Math.PI) / Math.PI) * 4) % 8)); }
    ok(doSrodka === 0, `pas uda: ${doSrodka} ścian z ${I.count / 3} patrzy do środka`); ok(sekt.size === 16, `pas uda: obwód ${sekt.size}/16`); }
  // kreator: suwaki proporcji (ręce, tułów, talia, dłonie) i długość włosów bez wybranej fryzury zmieniają postać
  { const Wy = await import("../../src/engine/wygladOsoby"), Z = await import("../../src/ui/three/zawodnik3d"), T = await import("../../src/ui/three/twarzParametry"), dna = 555123, v3 = () => new THREE.Vector3();
    const miary = (v: Record<string, number> | null) => { Wy.ustawWygladOsoby(dna, v ? ({ wersja: 1, v } as never) : null); const p = Z.stworzPostac({ osoba: "kr", rola: "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: 7, model: true, dna, wiek: 24 } as never), k = p.rig!.kosci; p.g.updateMatrixWorld(true); const w = (n: string) => k[n]!.getWorldPosition(v3());
      return { rece: w("upperarm_l").distanceTo(w("hand_l")), tulow: w("spine_03").y - w("pelvis").y, talia: v3().setFromMatrixScale(k.spine_01!.matrixWorld).x, dlonie: v3().setFromMatrixScale(k.hand_l!.matrixWorld).x, dlugosc: T.parametryTwarzy({ dna, seed: "kr", rola: "zawodnik", wiek: 24 } as never).dlugosc }; };
    const b = miary(null); for (const [n, x] of [["rece", 1.06], ["tulow", 1.05], ["talia", 1.12], ["dlonie", 1.08], ["dlugosc", 2.9]] as const) { const m = miary({ [n]: x }); ok(m[n] > b[n] * 1.02, `kreator „${n}”: ${b[n].toFixed(3)} → ${m[n].toFixed(3)}`); } Wy.ustawWygladOsoby(dna, null); }
  return `PRZÓD STROJU: rowek ${(row * 1000).toFixed(1)} mm, w głąb ${(wglab * 1000).toFixed(1)} mm; udo na styku ${(kat * 57.3).toFixed(1)}°`;
}
