// 2.3.0 UBIÓR (G43): getr przy kostce — fałdy tuż nad butem w obu odmianach (cięta i klasyczna), klasyczny getr bez uskoku na wysokości cięcia.   npx tsx scripts/ubior/tester.ts kostka
import * as THREE from "three";
import { LINIA_CIECIA } from "../../src/ui/three/skarpety3d";
export async function sprawdzKostke(ok: (w: boolean, opis: string) => void): Promise<string> {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }
  const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"); await PM.ladujModelPilkarza();
  const osoba = (dna: number, skarpetyStyl: string) => Z.stworzPostac({ osoba: `k${dna}`, rola: "zawodnik", koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e", nr: 9, seed: dna, model: true, dna, wiek: 25, skarpetyStyl } as never);
  const czesc = (p: { rig?: { korzen: THREE.Object3D } | null }, n: string) => { let m: THREE.Mesh | undefined; p.rig!.korzen.traverse((o) => { if (o.userData.czesc === n && !o.userData.lod) m ??= o as THREE.Mesh; }); return m!; };
  const kod = (m: THREE.Mesh) => { const sh = { uniforms: {} as Record<string, unknown>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; (m.material as THREE.Material).onBeforeCompile(sh as never, null as never); return sh; };
  const ziarna = new Set<number>();
  for (const styl of ["ciete", "klasyczne"]) for (const dna of [7, 21, 33]) { const p = osoba(dna, styl), s = kod(czesc(p, "Skarpety")); ziarna.add((s.uniforms.uZiarnoK as { value: number }).value);
    ok(/vZgK = min/.test(s.vertexShader) && (s.fragmentShader.match(/faldyKostki\(/g) ?? []).length >= 4, `${styl}: brak fałd przy kostce`); }
  ok(ziarna.size === 3, "układ fałd nie zależy od osoby");
  // góra części ze stopą chowa się tylko w klasycznym getrze (w ciętym widać skarpetę)
  const a = czesc(osoba(7, "ciete"), "Skarpety").geometry.getAttribute("position"), b = czesc(osoba(7, "klasyczne"), "Skarpety").geometry.getAttribute("position"); let gora = 0, dol = 0;
  for (let i = 0; i < a.count; i++) { const d = Math.hypot(a.getX(i) - b.getX(i), a.getZ(i) - b.getZ(i)); if (a.getY(i) > LINIA_CIECIA + 0.005) gora = Math.max(gora, d); else if (a.getY(i) < LINIA_CIECIA - 0.03) dol = Math.max(dol, d); }
  ok(gora > 0.003 && gora < 0.006 && dol < 1e-6, `klasyczny getr: góra ${(gora * 1000).toFixed(1)} mm, dół ${(dol * 1000).toFixed(1)} mm`);
  { // spodenki z bliska: szew na środku bez szpar (obie połówki łączą się w tych samych punktach), a kierunek fałd z osi kości, nie z pochodnych pojedynczego trójkąta
    const m = czesc(osoba(33, "ciete"), "Spodenki"); let szpar = 0; for (const g of [m.userData.geoBaza ?? m.geometry, m.userData.geoHD] as (THREE.BufferGeometry | undefined)[]) { if (!g) continue; const P = g.getAttribute("position"), I = g.index!, k = (i: number) => `${Math.round(P.getX(i) * 5e3)},${Math.round(P.getY(i) * 5e3)},${Math.round(P.getZ(i) * 5e3)}`, E = new Map<string, number>(); const war = (i: number) => Math.abs(P.getX(i)) < 0.004 && P.getY(i) > 0.885 && P.getY(i) < 0.99 && P.getZ(i) > 0.05;
      for (let t = 0; t < I.count; t += 3) for (let e = 0; e < 3; e++) { const x = I.getX(t + e), y = I.getX(t + ((e + 1) % 3)), A = k(x), B = k(y); if (A === B || !war(x) || !war(y)) continue; const q = A < B ? `${A}|${B}` : `${B}|${A}`; E.set(q, (E.get(q) ?? 0) + 1); } for (const n of E.values()) if (n === 1) szpar++; }
    ok(szpar === 0, `szew z przodu spodenek: ${szpar} otwartych krawędzi`);
    const F = await import("../../src/ui/three/strojFaldy4k"), G = await import("../../src/ui/three/strojGladki4k"); ok(!/dFdx/.test(F.GLSL_FALDY_4K) && !/dFdx\(-vViewPosition/.test(G.GLSL_SPLOT_NORMALNA_4K) && /vTkOx/.test(F.GLSL_FALDY_4K), "fałdy liczone osobno w każdym trójkącie"); }
  return "KOSTKA: fałdy getra w 2 odmianach × 3 osoby, klasyczny bez uskoku";
}
