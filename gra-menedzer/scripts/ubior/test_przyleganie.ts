// 2.2.0 UBIÓR (zasada gracza 29.12: „każdy element przylega do ciała tak jak w rzeczywistości”): odległość brzegu elementu od tego, co jest pod nim,
// na całym obwodzie, w pozach meczowych (kości ze szkieletu gry) i dla różnych budów.   npx tsx scripts/ubior/tester.ts przyleganie
import * as THREE from "three";
import { rekawiceAkcesoria } from "./pomocRekawice";

const v3 = () => new THREE.Vector3();
/** Pozycje siatki po skórowaniu (z kształtem osoby); `zmien` — przesunięcie w spoczynku takie samo jak w shaderze. */
export function poSkorowaniu(m: THREE.SkinnedMesh, zmien?: (p: THREE.Vector3, i: number) => void): Float32Array {
  const g = m.geometry, P = g.getAttribute("position"), mp = g.morphAttributes.position ?? [], w = (m.morphTargetInfluences ?? []).map((x, j) => [j, x] as const).filter(([j, x]) => Math.abs(x) > 1e-3 && mp[j]), rel = g.morphTargetsRelative, o = new Float32Array(P.count * 3), p = v3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const x = p.x, y = p.y, z = p.z; for (const [j, f] of w) { p.x += f * (mp[j].getX(i) - (rel ? 0 : x)); p.y += f * (mp[j].getY(i) - (rel ? 0 : y)); p.z += f * (mp[j].getZ(i) - (rel ? 0 : z)); } zmien?.(p, i); m.applyBoneTransform(i, p); o.set([p.x, p.y, p.z], i * 3); }
  return o;
}
const tr = new THREE.Triangle(), q = v3();
/** Odległość ze znakiem od powierzchni (dodatnia — na zewnątrz), tylko trójkąty w pobliżu punktu. */
export function odleglosc(p: THREE.Vector3, pow: { P: Float32Array; I: ArrayLike<number> }[]): number {
  let naj = 1e9, zn = 1; const n = v3(), d = v3();
  for (const { P, I } of pow) for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t] * 3; if (Math.abs(P[a] - p.x) + Math.abs(P[a + 1] - p.y) + Math.abs(P[a + 2] - p.z) > 0.09) continue; tr.a.fromArray(P, a); tr.b.fromArray(P, I[t + 1] * 3); tr.c.fromArray(P, I[t + 2] * 3); if (tr.getArea() < 1e-10) continue; tr.closestPointToPoint(p, q); const r = q.distanceTo(p); if (r < naj - 1e-6) { naj = r; tr.getNormal(n); zn = d.subVectors(p, q).dot(n) >= -1e-6 ? 1 : -1; } }
  return naj * zn;
}
export async function sprawdzPrzyleganie(ok: (w: boolean, opis: string) => void): Promise<string> {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class {}; }
  const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"); await PM.ladujModelPilkarza();
  let poz = 0, max = 0, maxG = 0, glab = 0; const zle: string[] = [];
  const OSOBY: [string, number, object][] = [["długi rękaw", 5, { dlugiRekaw: true }], ["krótki rękaw", 987654321, {}], ["termo", 1717171, { termo: "#1746a2" }], ["zimowe pole", 424242, { zimowe: true, termo: "#1746a2" }]];
  for (const [opis, dna, op] of OSOBY) { const zim = "zimowe" in op, p = Z.stworzPostac({ osoba: `pr${dna}`, rola: zim ? "zawodnik" : "bramkarz", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 1, seed: dna, model: true, dna, wiek: 27, ...(zim ? { rekawiczki: "#222222" } : rekawiceAkcesoria(dna)), ...op } as never), rig = p.rig!; const cz = (n: string) => { let w: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { if (!w && o.userData.czesc === n && !o.userData.lod) w = o as THREE.SkinnedMesh; }); return w!; };
    const mk = cz("MankietRekawic"), dl = cz("Dlonie"), pr = cz("Przedramie"), dd = cz("NadgarstekRekawic"); ok(!!mk, `${opis}: brak mankietu`); if (!mk) continue; const grub = (m: THREE.SkinnedMesh) => { const A = m.geometry.getAttribute("aRek"), No = m.geometry.getAttribute("normal"); return { P: poSkorowaniu(m, (q2, i) => { const v = A.getY(i), g = zim ? 0.0016 * THREE.MathUtils.smoothstep(v, 0.232, 0.25) : A.getW(i) * THREE.MathUtils.smoothstep(v, 0.236, 0.272); q2.x += No.getX(i) * g; q2.y += No.getY(i) * g; q2.z += No.getZ(i) * g; }), I: m.geometry.index!.array }; }; ok(!!dl.geometry.getAttribute("aRek") && !!dd, `${opis}: dłoń bez współrzędnych rękawicy`);
    // brzegi mankietu: podwinięcie przy przedramieniu (kolumny 0–1 profilu) i przy dłoni (ostatnia)
    const uv = mk.geometry.getAttribute("uv"), brz: [number, number][] = []; for (let i = 0; i < uv.count; i++) { const v = uv.getY(i); if (Math.abs(v - 0.502) < 5e-4) brz.push([i, 0]); else if (Math.abs(v - 0.898) < 5e-4) brz.push([i, 1]); }
    const klipy = Object.keys(rig.akcje).filter((k) => /bramk|obron|robin|wslizg|strzal|sprint|siedzi|radosc|gora|chwyt|piastk|wyrzut|rzut|parad|skok|stoi/i.test(k)).slice(0, 40); const ile = Math.max(1, Math.floor(klipy.length / 14));
    for (const [n, k] of klipy.filter((_, i) => i % ile === 0).slice(0, 14).entries()) { Z.ustawPozeZdjecia(p, k as never, 0.25 + (n % 3) * 0.25); p.g.updateMatrixWorld(true); rig.korzen.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.update?.()); poz++;
      const pow = [{ P: poSkorowaniu(pr), I: pr.geometry.index!.array }, grub(dl), grub(dd)], M = poSkorowaniu(mk), pt = v3(); let m0 = 0, g0 = 0, gdzie = 0, gG = 0;
      for (const [i, kon] of brz) { const d = odleglosc(pt.fromArray(M, i * 3), pow); if (d > m0) { m0 = d; gdzie = kon; } if (-d > g0) { g0 = -d; gG = kon; } } max = Math.max(max, m0); maxG = Math.max(maxG, g0); if (m0 > 0.003) zle.push(`${opis}/${k}: ${(m0 * 1000).toFixed(1)} mm ${gdzie ? "dłoń" : "ręka"}`); if (g0 > 0.002) { glab++; zle.push(`${opis}/${k}: brzeg ${(g0 * 1000).toFixed(1)} mm w głębi (${gG ? "dłoń" : "ręka"})`); } } }
  // ochraniacz kolana: na skórze i na górze getra, zgięte i proste nogi
  let mk2 = 0, gk2 = 0; const zk: string[] = [];
  for (const [opis, dna] of [["kolano A", 5], ["kolano B", 987654321]] as const) { const p = Z.stworzPostac({ osoba: `ko${dna}`, rola: "bramkarz", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 1, seed: dna, model: true, dna, wiek: 27, ochraniaczeKolan: "#111111" } as never), rig = p.rig!, L = new Map<string, THREE.SkinnedMesh>(); let oc: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.name === "ochraniaczKolana220") oc = m; else if (m.isSkinnedMesh && !L.has(m.userData.czesc as string)) L.set(m.userData.czesc as string, m); }); ok(!!oc, `${opis}: brak ochraniacza`); if (!oc) continue;
    const uv = oc.geometry.getAttribute("uv"), brz: [number, number][] = []; for (let i = 0; i < uv.count; i++) { const v = uv.getY(i); if (Math.abs(v - 0.002) < 5e-4) brz.push([i, 0]); else if (Math.abs(v - 0.998) < 5e-4) brz.push([i, 1]); }
    for (const [n, k] of ["stoi", "sprint", "strzal", "parada", "paradaL", "siedzi", "wslizg", "chod"].filter((x) => rig.akcje[x]).entries()) { Z.ustawPozeZdjecia(p, k as never, 0.25 + (n % 3) * 0.25); p.g.updateMatrixWorld(true); const pow = ["Skora", "Lajkry", "Getry"].flatMap((c) => { const m = L.get(c); return m?.visible ? [{ P: poSkorowaniu(m), I: m.geometry.index!.array }] : []; }), M = poSkorowaniu(oc), pt = v3(); let m0 = 0, g0 = 0; for (const [i] of brz) { const d = odleglosc(pt.fromArray(M, i * 3), pow); m0 = Math.max(m0, d); g0 = Math.max(g0, -d); } mk2 = Math.max(mk2, m0); gk2 = Math.max(gk2, g0); if (m0 > 0.003 || g0 > 0.003) zk.push(`${opis}/${k}: ${(m0 * 1000).toFixed(1)} mm / w głębi ${(g0 * 1000).toFixed(1)}`); } }
  ok(!zk.length, `ochraniacz kolana (${zk.length}): ${zk.join("; ")}`);
  ok(poz >= 48, `za mało póz: ${poz}`); ok(!zle.length, `mankiet nie przylega (${zle.length}): ${zle.slice(0, 12).join("; ")}`);
  return `PRZYLEGANIE: ${poz} póz × 4 osoby, brzeg mankietu najwyżej ${(max * 1000).toFixed(1)} mm od rękawa / dłoni, w głębi ${(maxG * 1000).toFixed(1)} mm (${glab}); ochraniacz kolana ${(mk2 * 1000).toFixed(1)} mm, w głębi ${(gk2 * 1000).toFixed(1)} mm`;
}
