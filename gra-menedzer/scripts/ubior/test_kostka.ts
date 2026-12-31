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
  return "KOSTKA: fałdy getra w 2 odmianach × 3 osoby, klasyczny bez uskoku";
}
