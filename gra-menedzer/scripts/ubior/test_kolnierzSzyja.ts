// 2.4.0: kołnierz zawsze przy szyi — górny brzeg ściągacza (zewnętrzna krawędź, grubość 3,5 mm) najwyżej 9 mm od skóry w każdym kierunku, u różnych osób, stojąc i w biegu
// (dawniej po bokach szyi 12–16 mm i widoczna skóra pod kołnierzem).   npx tsx scripts/ubior/tester.ts kolnierzSzyja
import * as THREE from "three";
import { rekaWStroju } from "./test_rece";
export async function sprawdzKolnierzSzyja(ok: (w: boolean, opis: string) => void): Promise<string> {
  await rekaWStroju([], []); const Z = await import("../../src/ui/three/zawodnik3d"); let naj = 0, szpic = 0, gdzie = "", ile = 0;
  const t = new THREE.Triangle(), q = new THREE.Vector3();
  for (const [dna, plec] of [[41, "M"], [5, "K"], [777, "M"], [1717171, "M"]] as const) for (const poza of ["stoi", "sprint", "strzal"]) {
    const p = Z.stworzPostac({ osoba: `ks${dna}`, rola: "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "pasy", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: 7, model: true, dna, plec, kobieta: plec === "K" } as never);
    Z.ustawPozeZdjecia(p, poza as never, 0.3); p.g.updateMatrixWorld(true); let S: THREE.SkinnedMesh | undefined, k: THREE.SkinnedMesh | undefined;
    p.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; if (m.userData.czesc === "Skora") S ??= m; if (m.name === "kolnierzSzyi2118") k ??= m; }); ok(!!S && !!k, `kołnierz i skóra osoby ${dna}`); if (!S || !k) continue;
    (k.userData.krokZywy as (() => void) | undefined)?.(); S.skeleton.update(); k.skeleton.update();
    const w = (m: THREE.SkinnedMesh, i: number) => m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld), U = k.geometry.getAttribute("uv"); let NR = 1; while (Math.abs(U.getX(NR) - U.getX(0)) < 1e-6) NR++;
    const gora: THREE.Vector3[] = []; for (let i = NR - 3; i < U.count; i += NR) gora.push(w(k, i)); const sr = gora.reduce((s, x) => s.add(x), new THREE.Vector3()).multiplyScalar(1 / gora.length);
    const IX = S.geometry.getIndex()!, pam = new Map<number, THREE.Vector3>(), wv = (i: number) => { let r = pam.get(i); if (!r) pam.set(i, (r = w(S!, i))); return r; }, T: THREE.Vector3[][] = [];
    for (let i = 0; i < IX.count; i += 3) { const A = wv(IX.getX(i)); if (A.distanceTo(sr) < 0.12) T.push([A, wv(IX.getX(i + 1)), wv(IX.getX(i + 2))]); }
    // górny brzeg zaokrąglony: środek najwyżej 2 mm nad krawędzią zewnętrzną (dawniej 4,5 mm = ostry szpic w sylwetce karku)
    for (let i = 0; i < U.count; i += NR) szpic = Math.max(szpic, w(k, i + NR - 3).y - w(k, i + NR - 4).y);
    gora.forEach((x, i) => { let d = 9; for (const f of T) { t.set(f[0], f[1], f[2]); t.closestPointToPoint(x, q); d = Math.min(d, q.distanceTo(x)); } ile++; if (d > naj) { naj = d; gdzie = `osoba ${dna}, ${poza}, kierunek ${Math.round((360 * i) / gora.length) - 180}°`; } });
    // dolny brzeg (rząd 1–2) nie chowa się pod tkaninę koszulki (w sprincie i przy strzale wystawał „ząbek” koszulki)
    let K: THREE.SkinnedMesh | undefined; p.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m !== k && /kosz/i.test(String(m.userData.czesc))) K ??= m; }); ok(!!K, `koszulka osoby ${dna}`);
    if (K) { K.skeleton.update(); const KI = K.geometry.getIndex()!, pk = new Map<number, THREE.Vector3>(), kv = (i: number) => { let r = pk.get(i); if (!r) pk.set(i, (r = w(K!, i))); return r; }, F: THREE.Vector3[][] = [], n = new THREE.Vector3(), b = new THREE.Vector3(); let pod = 0;
      for (let i = 0; i < KI.count; i += 3) { const A = kv(KI.getX(i)); if (A.distanceTo(sr) < 0.16) F.push([A, kv(KI.getX(i + 1)), kv(KI.getX(i + 2))]); }
      for (let i = 0; i < U.count; i += NR) for (const j of [1, 2]) { const x = w(k, i + j); let d = 9, z = 1; for (const f of F) { t.set(f[0], f[1], f[2]); t.closestPointToPoint(x, q); const e = q.distanceTo(x); if (e < d) { d = e; t.getNormal(n); z = b.copy(x).sub(q).dot(n) < 0 ? -1 : 1; } } if (z < 0) pod = Math.max(pod, d); }
      ok(pod < 0.0002, `osoba ${dna}, ${poza}: koszulka przebija dolny brzeg kołnierza o ${(pod * 1000).toFixed(1)} mm`); }
    p.usun?.();
  }
  ok(ile > 1000 && naj < 0.009, `kołnierz odstaje od szyi na ${(naj * 1000).toFixed(1)} mm (${gdzie})`);
  ok(szpic < 0.002, `górny brzeg kołnierza ostry: środek ${(szpic * 1000).toFixed(1)} mm nad krawędzią`);
  return `KOŁNIERZ PRZY SZYI: ${ile} punktów, najdalej ${(naj * 1000).toFixed(1)} mm (${gdzie}); brzeg ${(szpic * 1000).toFixed(1)} mm`;
}
