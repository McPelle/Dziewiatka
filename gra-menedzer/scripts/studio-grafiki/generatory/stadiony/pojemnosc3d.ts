// POJEMNOŚĆ 3D: ile miejsc NAPRAWDĘ stoi w scenie (punkty krzesełek z zbudujTrybuny — te same, na których siadają kibice)
// względem pojemności klubu. Typowy kształt (ksztaltOgolny) dla 2–100 tys. + prawdziwe kształty (Narodowy, Śląski…).
// Błąd, gdy w 3D jest < 90% pojemności (dawniej sufit ≈ 36 tys. — duże stadiony: Real, Bayern, Narodowy wyglądały na pół pełne).
// DUŻE STADIONY (≥ 36 tys., data/ksztaltyDuzychStadionow.ts): pojemność w 3D ±5% ORAZ zgodny typ obiektu — liczba pierścieni
// każdej trybuny, narożniki (misa / otwarte), dach, bieżnia — po dopasowaniu do pojemności (trybuny3d.dopasujDoPojemnosci).
//   npx tsx scripts/studio-grafiki/generatory/stadiony/pojemnosc3d.ts [--json plik]
import { writeFileSync } from "fs";
import * as THREE from "three";
import { ksztaltOgolny, ksztaltRealny, ksztaltZDachami } from "../../../../src/ui/three/ksztaltTrybun";
import { SCIEZKI } from "../../../../src/data/sciezki";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
import { klubyEuropejskie } from "../../../../src/data/kluby-europejskie";
import { dopasujDoPojemnosci, planTrybun, zbudujTrybuny } from "../../../../src/ui/three/trybuny3d";
import { DUZE_STADIONY, ksztaltDuzegoStadionu } from "../../../../src/data/ksztaltyDuzychStadionow";
import { UZUPELNIENIA } from "../../../../src/data/kluby-europejskie/uzupelnienia";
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
// ——— duże stadiony: ±5% i typ obiektu ———
const POJ_ARENY: Record<string, number[]> = { "Stadion Śląski": [54378], "Stadion Narodowy": [58580], "Stadion Wembley": [90000], "Hampden Park": [51800], "Estadio de La Cartuja": [57600],
  "Ernst-Happel-Stadion": [50800], "Puskás Aréna": [67200], "Camp Nou": [105000], "Allianz Arena": [66000], "Stadion Rajko Mitić": [51000] }; // areny finałów i reprezentacji (gra: terminy.ts, gospodarzeTurniejow)
let zleDuze = 0; const duze: any[] = [];
console.log("\nDUŻE STADIONY (pojemność ±5%, pierścienie, narożniki, dach):");
for (const { nazwa, ksztalt } of DUZE_STADIONY) {
  const poj = new Set<number>(POJ_ARENY[nazwa] ?? []);
  for (const u of UZUPELNIENIA as { stadion?: string; pojemnosc?: number }[]) if (u.stadion && u.pojemnosc && ksztaltDuzegoStadionu(u.stadion) === ksztalt) poj.add(u.pojemnosc);
  if (!poj.size) { console.log(`(brak pojemności: ${nazwa})`); continue; }
  for (const p of poj) {
    const k = dopasujDoPojemnosci(ksztalt, p), plan = planTrybun(k, p); const m = miejsca3d(ksztalt, p), r = m.n / p;
    const pierscienie = plan.map((b) => `${b.st}${b.n3 > 0 ? 3 : b.n2 > 0 ? 2 : 1}`).join(" "), wzor = (Object.keys(ksztalt.trybuny) as string[]).map((st) => `${st}${(ksztalt.trybuny as any)[st].p ?? 1}`).join(" ");
    const bledy: string[] = [];
    if (Math.abs(r - 1) > 0.05) bledy.push(`pojemność ${Math.round(r * 100)}%`);
    if (pierscienie !== wzor) bledy.push(`pierścienie ${pierscienie} ≠ ${wzor}`);
    if (!!k.narozniki !== !!ksztalt.narozniki) bledy.push("narożniki zmienione");
    if (Object.keys(k.trybuny).join() !== Object.keys(ksztalt.trybuny).join()) bledy.push(`boki ${Object.keys(k.trybuny).join("")} ≠ ${Object.keys(ksztalt.trybuny).join("")}`);
    if (bledy.length) zleDuze++;
    duze.push({ nazwa, poj: p, w3d: m.n, proc: Math.round(r * 100), pierscienie, narozniki: !!k.narozniki, wys: m.wys, zasieg: m.zasieg, bledy });
    console.log(`${bledy.length ? "BŁĄD" : "ok  "} ${nazwa.padEnd(34)} ${String(p).padStart(6)} → ${String(m.n).padStart(6)} (${Math.round(r * 100)}%) ${pierscienie.padEnd(12)} ${k.narozniki ? "misa" : "otwarte"} wys. ${m.wys} m, zasięg ${m.zasieg} m ${bledy.join("; ")}`);
  }
}
// ——— WSZYSTKIE kluby gry > 36 tys. (Polska + UEFA): ten sam wybór kształtu co scena (ksztaltRealny → ksztaltOgolny), ±15% ———
const graKluby = new Map<string, { nazwa: string; stadion?: string; poj: number; zrodlo: string }>();
for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby) { const p = pojemnoscKlubu(k.nazwa); if (p && p > 36000) graKluby.set(k.nazwa, { nazwa: k.nazwa, poj: p, zrodlo: "PL" }); }
for (const k of klubyEuropejskie()) if ((k.pojemnosc ?? 0) > 36000) graKluby.set(k.nazwa, { nazwa: k.nazwa, stadion: k.stadion, poj: k.pojemnosc!, zrodlo: k.kraj });
let zleGra = 0, typowe = 0; const gra: any[] = [];
console.log(`\nKLUBY GRY > 36 tys. (${graKluby.size}): pojemność 3D ±15%`);
for (const g of [...graKluby.values()].sort((a, b) => b.poj - a.poj)) {
  const klub = { nazwa: g.nazwa, stadion: g.stadion, poziom: 1, pojemnosc: g.poj, obiekty: {} } as unknown as Klub;
  const real = ksztaltRealny(klub); if (!real) typowe++;
  const ks = ksztaltZDachami(real ?? ksztaltOgolny(klub, "#c00", "#fff"), klub);
  const m = miejsca3d(ks, g.poj), r = m.n / g.poj, ok = Math.abs(r - 1) <= 0.15;
  if (!ok) zleGra++;
  gra.push({ ...g, w3d: m.n, proc: Math.round(r * 100), ksztalt: real ? (real.typ ? "duży" : "ręczny/OSM") : "typowy", ok });
  if (!ok || process.argv.includes("-v")) console.log(`${ok ? "ok  " : "BŁĄD"} ${(g.nazwa + " (" + g.zrodlo + ")").padEnd(40)} ${String(g.poj).padStart(6)} → ${String(m.n).padStart(6)} (${Math.round(r * 100)}%) ${real ? (real.typ ? "duży" : "ręczny/OSM") : "typowy"} wys. ${m.wys} m`);
}
const proc = gra.map((x) => x.proc).sort((a, b) => a - b);
console.log(`kluby gry > 36 tys.: ${gra.length}, z kształtem dużej areny/ręcznym: ${gra.length - typowe}, typowa misa: ${typowe}, poza ±15%: ${zleGra}; zakres ${proc[0]}–${proc[proc.length - 1]}%`);
zle += zleGra;
zle += zleDuze;
console.log(`\nPOJEMNOŚĆ 3D: ${wyn.length} przypadków, poniżej 90%: ${zle - zleDuze}; duże stadiony: ${duze.length}, z błędem: ${zleDuze}`); void KSZTALTY_STADIONOW;
const i = process.argv.indexOf("--json"); if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify({ wyn, duze, gra }, null, 1));
process.exitCode = zle ? 1 : 0;
