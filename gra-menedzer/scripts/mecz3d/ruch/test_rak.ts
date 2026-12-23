// Ręce vs strój na ŻYWYM wyjściu animacji meczu 3D (sesja 4): miara strażnika sesji 5 (scripts/parytet-trybow/straznikStroju.ts,
// zmierz → receWStroju) w pozach strażnika + pełnych cyklach biegu/truchtu/sprintu, przed i po korekcie ruch/korektaRak.ts.
// Hak: strażnik wywołuje globalThis.__korektaRak(poz) po złożeniu macierzy kości (prośba do sesji 5 — patrz RAPORT_SESJA4).
// Uruchomienie: npx tsx scripts/mecz3d/ruch/test_rak.ts  (bez haka w strażniku: komunikat i kod 0 — pomiar tylko „przed”).
import * as THREE from "three";
import { korektyRak } from "../../../src/ui/mecz3d/ruch/korektaRak";

(async () => {
  let S: any;
  try { S = await import("../../parytet-trybow/straznikStroju" as string); } catch { console.log("brak strażnika sesji 5 w drzewie — pomiar po scaleniu"); return; }
  const { PILKARZ_GLB } = await import("../../../src/ui/three/modelPilkarza");
  const m = S.wczytajModel(PILKARZ_GLB), klipy = m.J.animations.map((a: { name: string }) => a.name);
  const pozy: [string | null, number][] = [...S.POZY];
  for (const k of ["sprint", "bieg", "trucht"]) if (klipy.includes(k)) for (let t = 0; t < 0.8; t += 0.05) pozy.push([k, +t.toFixed(2)]);
  const wynik: Record<string, number> = {};
  for (const tryb of ["przed", "po"]) {
    (globalThis as any).__korektaRak = tryb === "po" ? (poz: (n: string) => THREE.Vector3 | undefined) => korektyRak(poz, new THREE.Vector3(0, 0, 1)) : undefined;
    let maks = 0, gdzie = "";
    for (const [nazwa, morfy] of S.CIALA) for (const [k, t] of pozy) { if (k && !klipy.includes(k)) continue; const w = S.zmierz(m, k, t, morfy, nazwa, 0.1); if (w.receWStroju.maksMm > maks) { maks = w.receWStroju.maksMm; gdzie = `${w.poza} / ${nazwa}`; } }
    wynik[tryb] = maks; console.log(`${tryb}: ręce w stroju maks. ${maks} mm (${gdzie})`);
  }
  process.exit(wynik.po <= 30 ? 0 : 1); // próg strażnika ≤ 30 mm; cel 0
})();
