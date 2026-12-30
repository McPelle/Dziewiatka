// 2.2.0 UBIÓR: odzież wierzchnia jako bryła (three/odziez3d) — kształt, luz od ciała, przyleganie do osoby, zdejmowanie; kolor sztabu z barw klubu.
//   npx tsx scripts/ubior/tester.ts odziez
import * as THREE from "three";
import { kolorSztabu } from "../../src/engine/generatorUbioru";

export async function sprawdzOdziez(ok: (w: boolean, opis: string) => void): Promise<string> {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class {}; }
  const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"), O = await import("../../src/ui/three/odziez3d"); await PM.ladujModelPilkarza();
  const osoba = (dna: number, cywil = true) => Z.stworzPostac({ osoba: `od${dna}`, rola: cywil ? "sztab" : "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 0, seed: dna, model: true, dna, wiek: 40, ...(cywil ? { cywil: true, dlugiRekaw: true } : {}) } as never);
  const A = osoba(11), B = osoba(987654321), k = O.koloryOdziezy("#1746a2", "#ffffff"); let tr = 0, n = 0;
  const pud = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute("position") as THREE.BufferAttribute);
  const DOL: Record<string, [number, number]> = { kurtka: [0.86, 1], plaszcz: [0.56, 0.76], palto: [0.56, 0.72], bluza: [0.86, 1], bezrekawnik: [0.86, 1], znacznik: [0.83, 1.02], spodnie: [0.02, 0.12], koc: [0.2, 0.4], polo: [0.83, 1.02], spodenki: [0.4, 0.66], kurtkaKaptur: [0.86, 1], bluzaKaptur: [0.86, 1], kapturNaGlowie: [1.2, 1.62] };
  for (const kr of ["kurtka", "plaszcz", "palto", "bluza", "bezrekawnik", "znacznik", "spodnie", "koc", "polo", "spodenki", "kurtkaKaptur", "bluzaKaptur", "kapturNaGlowie"] as const) { n++;
    const g = O.geometriaOdziezy(A.rig!, kr, k), h = O.geometriaOdziezy(B.rig!, kr, k); ok(!!g && !!h, `${kr}: brak bryły`); if (!g || !h) continue; tr += g.index!.count / 3; const b = pud(g), P = g.getAttribute("position"), W = g.getAttribute("skinWeight");
    ok(g.index!.count / 3 < 10000, `${kr}: ${g.index!.count / 3} trójkątów`); ok(b.min.y > DOL[kr][0] && b.min.y < DOL[kr][1], `${kr}: dół na ${b.min.y.toFixed(2)} m`);
    const reka = b.max.x > 0.55; ok(reka === ["kurtka", "plaszcz", "palto", "bluza", "kurtkaKaptur", "bluzaKaptur"].includes(kr), `${kr}: rękawy (szerokość ${b.max.x.toFixed(2)} m)`);
    let zle = 0; for (let i = 0; i < P.count; i++) if (![P.getX(i), P.getY(i), P.getZ(i)].every(Number.isFinite) || Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1) > 0.02) zle++; ok(!zle, `${kr}: ${zle} złych wierzchołków`);
    let r = 0; const Q = h.getAttribute("position"); for (let i = 0; i < P.count; i++) r = Math.max(r, Math.abs(P.getX(i) - Q.getX(i)) + Math.abs(P.getZ(i) - Q.getZ(i))); ok(r > 0.004, `${kr}: dwie osoby mają tę samą sylwetkę`); }
  ok(O.zalozOdziez(A.rig, "kurtka", k) && !!O.wierzchniaOdziez(A.rig!)?.userData.wszystkieLod, "kurtka: nie widać jej na każdym planie"); O.zdejmijOdziez(A.rig); ok(!O.wierzchniaOdziez(A.rig!), "kurtka: nie zdjęta");
  let ukryte = 0; A.rig!.korzen.traverse((o) => { if (!(o.layers.mask & 1)) ukryte++; }); ok(ukryte === 0, `po zdjęciu kurtki ukryte części stroju: ${ukryte}`);
  // luz koszulki: talia nie wcina się pod tkaniną (obwód pasa ≥ 90% klatki), nic nie idzie do środka, ta sama reguła blisko i z daleka
  { const obw = (P: THREE.BufferAttribute, y: number) => { let x = 0, z0 = 9, z1 = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.012 && Math.abs(P.getX(i)) < 0.235) { x = Math.max(x, Math.abs(P.getX(i))); if (Math.abs(P.getX(i)) < 0.05) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } } return 2 * x + (z1 - z0); };
    let k: THREE.SkinnedMesh | undefined, lod = 0; A.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.userData.czesc === "Koszulka") k ??= m; if (m.userData.czesc === "StrojLod" && m.geometry.userData.luz220) lod++; }); const g = k!.geometry, P = g.getAttribute("position") as THREE.BufferAttribute, S = g.userData.przedLuzem as THREE.BufferAttribute | undefined; ok(!!S && lod >= 1, `koszulka bez luzu (plany dalekie: ${lod})`);
    if (S) { const po = obw(P, 1.15) / obw(P, 1.335), przed = obw(S, 1.15) / obw(S, 1.335); ok(po > 0.93 && po > przed + 0.05, `pas koszulki ${(po * 100).toFixed(0)}% klatki (przed ${(przed * 100).toFixed(0)}%)`); let w = 0, m = 0; for (let i = 0; i < P.count; i++) { const d = Math.hypot(P.getX(i) - S.getX(i), P.getY(i) - S.getY(i), P.getZ(i) - S.getZ(i)); m = Math.max(m, d); if (S.getY(i) > 1.55 && d > 1e-4 && Math.abs(S.getX(i)) < 0.2) w++; } ok(m < 0.075 && !w, `przesunięcie ${(m * 1000).toFixed(0)} mm, ruszony dekolt: ${w}`); } }
  const szary = (h: string) => { const c = new THREE.Color(h), m = c.getHexString(), v = [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) < 16 && v[0] > 70 && v[0] < 200; };
  for (const [bw, z] of [[["#003b8e", "#ffffff"], ["#01499c", "#1a1a1a", "#1f9e4a", "#d81b60"]], [["#c8102e", "#ffffff"], ["#c8102e", "#ffffff", "#16a34a", "#f1c40f"]], [["#ffd400", "#111111"], ["#ffd400", "#1d4ed8", "#16a34a", "#e0246a"]]] as [[string, string], string[]][]) { const c = kolorSztabu(bw, z, ["#141414"]).kolor; ok(!szary(c), `sztab ${bw}: szary ${c}`); }
  return `ODZIEŻ JAKO BRYŁA: ${n} krojów, śr. ${Math.round(tr / n)} trójkątów`;
}
