// JL1: ludzie przy boisku z bliska mają te same punkty, kształty i materiały co zawodnik, tylko krótszą listę trójkątów. Ten plik liczy listy głowy, dłoni i przedramion gęstsze niż u widzów (scripts/kibice3d/indeksy.ts):
// ich twarz bywa na cały ekran, więc czubki palców, czaszka i uszy muszą być okrągłe. Wynik: src/ui/three/zasoby/ludzieBliskoDane.ts.   node scripts/grafika4k/listyLudzi.mjs
import { MeshoptSimplifier as S } from "meshoptimizer"; import * as THREE from "three";
import { ladujModele } from "../../src/ui/three/pilkarzModel"; import { stworzPostac } from "../../src/ui/three/zawodnik3d"; import { ubiorPlazowy } from "../../src/ui/three/kibiceZBliska"; import { postacOsoby } from "../../src/ui/three/osoby3d";
/** ile trójkątów zostaje; głowa liczy się z 1,8 raza większą dokładnością niż szyja i ramiona */
const CEL: Record<string, number> = { Skora: 7200, SkoraPlaza: 8200, Dlonie: 2700, Przedramie: 1100, Oczy: 700 };
const GLOWA = 1.8, SR = new THREE.Vector3(0, 1.63, 0.06), sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** skóra bez części pod ubraniem; `szorty`: razem z nogami od połowy uda */
const odkryte = (g: THREE.BufferGeometry, szorty: boolean): number[] => { const P = g.getAttribute("position"), B = (g.userData.indeksBazowy as ArrayLike<number> | undefined) ?? g.index!.array, w: number[] = [], pod = (i: number) => (szorty ? P.getY(i) < 1.0 && P.getY(i) > 0.84 : P.getY(i) < 1.0) || (P.getY(i) >= 1.0 && P.getY(i) < 1.42 && Math.abs(P.getX(i)) < 0.15); for (let t = 0; t < B.length; t += 3) { const v = [B[t], B[t + 1], B[t + 2]]; if (!v.every(pod)) w.push(...v); } return w; };
const b64 = (r: ArrayLike<number>) => { let b = ""; for (const x of new Uint8Array(Uint16Array.from(Array.from(r)).buffer)) b += String.fromCharCode(x); return btoa(b); };
(async () => { await ladujModele(); await S.ready; const w: Record<string, string> = {}, opis: string[] = [];
  for (const plaza of [false, true]) for (let d = 1; d < 4; d++) {
    const p = plaza ? stworzPostac(ubiorPlazowy({ dna: 7919 * d + 13, osoba: `lb-${d}`, seed: d }) as never) : postacOsoby("kibic", `lb-${d}`, { temp: 22, grupa: "centralna", barwy: ["#ffffff", "#ffffff"] } as never, { dna: 7919 * d + 13, seed: d, lod: 0 } as never, false);
    p.g.traverse((o) => { const m = o as THREE.SkinnedMesh, c = plaza && m.userData.czesc === "Skora" ? "SkoraPlaza" : (m.userData.czesc as string); if (!m.isSkinnedMesh || !m.visible || !CEL[c] || m.userData.lod) return; const g = m.geometry, A = g.getAttribute("position"), N = g.getAttribute("normal"), n = A.count, k = `${c}|${n}`; if (w[k]) return;
      const skora = c.startsWith("Skora"), P = new Float32Array(n * 3), NR = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(A, i); if (skora) { const s = 1 + (GLOWA - 1) * sm(1.5, 1.6, v.y); v.sub(SR).multiplyScalar(s).add(SR); } v.toArray(P, i * 3); NR[i * 3] = N.getX(i); NR[i * 3 + 1] = N.getY(i); NR[i * 3 + 2] = N.getZ(i); }
      const I = Uint32Array.from(skora ? odkryte(g, plaza) : g.index!.array), X = (i: number) => A.getX(i), Y = (i: number) => A.getY(i), Z = (i: number) => A.getZ(i);
      const wargi = skora ? Uint8Array.from({ length: n }, (_, i) => (Math.abs(X(i)) < 0.029 && Y(i) > 1.6795 && Y(i) < 1.7065 && Z(i) > 0.14 ? 1 : 0)) : new Uint8Array(n); /* brzeg warg zostaje w całości, jak u widzów */
      const [r, blad] = S.simplifyWithAttributes(I, P, 3, NR, 3, c === "Dlonie" ? [0.4, 0.4, 0.4] : [0.25, 0.25, 0.25], wargi, CEL[c] * 3, 0.03, c === "Oczy" ? [] : ["LockBorder"]);
      w[k] = b64(r); opis.push(`${k}: ${I.length / 3} → ${r.length / 3} trójkątów, ${new Set(Array.from(r)).size} punktów (błąd ${blad.toFixed(5)})`); });
  }
  (window as unknown as { __gotowe: object }).__gotowe = { w, opis }; })().catch((e) => { console.error(String(e?.stack ?? e)); (window as unknown as { __gotowe: object }).__gotowe = { w: {}, opis: [String(e)] }; });
