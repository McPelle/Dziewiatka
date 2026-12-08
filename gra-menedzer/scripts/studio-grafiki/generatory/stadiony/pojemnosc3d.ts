// POJEMNOŚĆ 3D: ile miejsc NAPRAWDĘ stoi w scenie (punkty krzesełek z zbudujTrybuny — te same, na których siadają kibice)
// względem pojemności klubu. Typowy kształt (ksztaltOgolny) dla 2–100 tys. + prawdziwe kształty (Narodowy, Śląski…).
// Błąd, gdy w 3D jest < 90% pojemności (dawniej sufit ≈ 36 tys. — duże stadiony: Real, Bayern, Narodowy wyglądały na pół pełne).
//   npx tsx scripts/studio-grafiki/generatory/stadiony/pojemnosc3d.ts [--json plik]
import { writeFileSync } from "fs";
import * as THREE from "three";
import { ksztaltOgolny, ksztaltZDachami } from "../../../../src/ui/three/ksztaltTrybun";
import { zbudujTrybuny } from "../../../../src/ui/three/trybuny3d";
import { ksztaltStadionu, KSZTALTY_STADIONOW } from "../../../../src/data/ksztaltyStadionow";
import type { Klub } from "../../../../src/engine/types";
(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const mat = new THREE.MeshBasicMaterial();
const miejsca3d = (ks: any, poj: number) => { const tr = zbudujTrybuny(ks, poj, mat, { lekka: true, snieg: false, kol1: "#c00", kol2: "#fff", y0: 1.2 }, 1);
  const n = tr.miejsca.reduce((a, m) => a + (m.dolne.length + m.gorne.length) / 3, 0); const box = new THREE.Box3().setFromObject(tr.grupa); tr.grupa.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  return { n: Math.round(n), wys: +box.max.y.toFixed(1), zasieg: Math.round(tr.zasieg) }; };
const wyn: any[] = []; let zle = 0;
const ocen = (opis: string, ks: any, poj: number) => { const m = miejsca3d(ks, poj); const r = m.n / poj; const ok = r >= 0.9 && r <= 1.25; if (!ok) zle++;
  wyn.push({ opis, poj, ...m, proc: Math.round(r * 100), ok }); console.log(`${ok ? "ok  " : "BŁĄD"} ${opis.padEnd(34)} ${String(poj).padStart(6)} → w 3D ${String(m.n).padStart(6)} (${Math.round(r * 100)}%) wys. ${m.wys} m, zasięg ${m.zasieg} m`); };
for (const poj of [2000, 8000, 15000, 25000, 36000, 42000, 50000, 58000, 66000, 75000, 81000, 90000, 99000]) {
  const klub = { nazwa: "Typowy", poziom: 1, pojemnosc: poj, obiekty: {} } as unknown as Klub;
  ocen("typowy (ksztaltOgolny)", ksztaltZDachami(ksztaltOgolny(klub, "#c00", "#fff"), klub), poj);
}
for (const [nazwa, poj] of [["PGE Narodowy", 58580], ["Legia Warszawa", 31103], ["Lech Poznań", 42837], ["Śląsk Wrocław", 42771], ["Lechia Gdańsk", 41620]] as [string, number][]) {
  const ks = ksztaltStadionu(nazwa); if (!ks) { console.log(`(brak kształtu: ${nazwa})`); continue; }
  const klub = { nazwa, poziom: 1, pojemnosc: poj, obiekty: {} } as unknown as Klub; ocen(nazwa, ksztaltZDachami(ks, klub), poj);
}
console.log(`\nPOJEMNOŚĆ 3D: ${wyn.length} przypadków, poniżej 90%: ${zle}`); void KSZTALTY_STADIONOW;
const i = process.argv.indexOf("--json"); if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(wyn, null, 1));
process.exitCode = zle ? 1 : 0;
