// BL2: koszulka w pasie — równo wypuszczona na spodenki albo równo włożona, na każdej sylwetce i na każdym poziomie szczegółu (gęsta siatka z bliska, zwykła, tryb lekki).
// Żaden punkt koszulki włożonej nie wychodzi na zewnątrz spodenek poniżej pasa, żaden punkt spodenek nie wychodzi przez koszulkę wypuszczoną.
//   npx tsx scripts/ubior/test_pasKoszulki.ts [--ile 200] [--gadaj]
import * as THREE from "three";
import { poSkorowaniu } from "./test_przyleganie";
import { rekaWStroju } from "./test_rece";
const TOL = 0.0015; // m; tyle zostawia płaski trójkąt między wierzchołkami
const KATY = 90, SZ = 0.02, v = new THREE.Vector3();
/** Trójkąty w przegródkach kąta wokół osi ciała (pion przez x = 0, z = 0,02). */
const V3 = (P: Float32Array, i: number) => [0, 1, 2].map((c) => (P[i * 3 + c] * 1000).toFixed(2)).join("/");
type Pow = { P: Float32Array; I: ArrayLike<number>; kub: number[][] };
const ka = (x: number, z: number) => ((Math.atan2(x, z - SZ) / (2 * Math.PI) + 1) % 1) * KATY;
function pow(m: THREE.SkinnedMesh, P: Float32Array, y0: number, y1: number): Pow {
  const I = m.geometry.index!.array, kub: number[][] = Array.from({ length: KATY }, () => []);
  for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (Math.max(P[a + 1], P[b + 1], P[c + 1]) < y0 || Math.min(P[a + 1], P[b + 1], P[c + 1]) > y1 || Math.abs(P[a]) > 0.34) continue;
    const k = [ka(P[a], P[a + 2]), ka(P[b], P[b + 2]), ka(P[c], P[c + 2])]; let mn = Math.min(...k), mx = Math.max(...k); if (mx - mn > KATY / 2) { const w = k.map((x) => (x < KATY / 2 ? x + KATY : x)); mn = Math.min(...w); mx = Math.max(...w); } for (let q = Math.floor(mn); q <= Math.floor(mx); q++) kub[q % KATY].push(t); }
  return { P, I, kub };
}
/** O ile punkt wystaje poza powierzchnię: od osi ciała w poziomie przez punkt — najdalsza warstwa powierzchni na tej wysokości (ujemne: punkt w środku; NaN: brak powierzchni). */
function wystaje(p: THREE.Vector3, w: Pow): number {
  const r = Math.hypot(p.x, p.z - SZ), dx = p.x / r, dz = (p.z - SZ) / r, { P, I } = w; let naj = NaN;
  for (const t of w.kub[Math.floor(ka(p.x, p.z)) % KATY]) { // przecięcie promienia (0, y, SZ) + d·(dx, 0, dz) z trójkątem
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], ay = P[a + 1] - p.y, az = P[a + 2] - SZ, e1 = [P[b] - ax, P[b + 1] - p.y - ay, P[b + 2] - SZ - az], e2 = [P[c] - ax, P[c + 1] - p.y - ay, P[c + 2] - SZ - az];
    const px = -dz * e2[1], py = dz * e2[0] - dx * e2[2], pz = dx * e2[1], det = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(det) < 1e-12) continue;
    const tx = -ax, ty = -ay, tz = -az, u = (tx * px + ty * py + tz * pz) / det; if (u < -1e-3 || u > 1.001) continue; const qx = ty * e1[2] - tz * e1[1], qy = tz * e1[0] - tx * e1[2], qz = tx * e1[1] - ty * e1[0], v0 = (dx * qx + dz * qz) / det; if (v0 < -1e-3 || u + v0 > 1.001) continue; void qy;
    const d = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det; if (d > 0.03 && !(d <= naj)) naj = d; }
  return r - naj;
}

export async function sprawdzPasKoszulki(ok: (w: boolean, opis: string) => void, ile = 200, gadaj = false): Promise<string> {
  await rekaWStroju([], []); const Z = await import("../../src/ui/three/zawodnik3d"), { ustawKoszulke, sklejPunkty } = await import("../../src/ui/three/sprzet3d"), { budowaOsoby } = await import("../../src/engine/budowa");
  const wyn: Record<string, { max: number; punkty: number; osoby: number; opis: string }> = {}; let pomiarow = 0, otwory = 0; const wagiZle = new Map<string, number>(); let cofniecieZle = 0, bezWspolnych = 0;
  for (let i = 0; i < ile; i++) {
    const dna = (i * 2654435761 + 977) >>> 0, wiek = 16 + (i % 22), kob = i % 4 === 3, budowa = i % 10 === 0 ? { ...budowaOsoby({ id: `pa${dna}`, dna }, "zawodnik", { wiek }), waga: 98 + (i % 30) } : budowaOsoby({ id: `pa${dna}`, dna }, "zawodnik", { wiek }); // co dziesiąta sylwetka mocno zbudowana
    for (const lekka of [false, true]) { if (lekka && i % 4) continue; // tryb lekki: ta sama siatka zwykła — co czwarta osoba
      const p = Z.stworzPostac({ osoba: `pa${dna}`, rola: "zawodnik", koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e", nr: 8, seed: dna, model: true, dna, wiek, budowa, plec: kob ? "K" : "M", kobieta: kob, lekka } as never);
      Z.ustawPozeZdjecia(p, "stoi" as never, 0.3); p.g.updateMatrixWorld(true); const M = new Map<string, THREE.SkinnedMesh>(); p.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && !M.has(String(m.userData.czesc))) M.set(String(m.userData.czesc), m); });
      const ko = M.get("Koszulka"), sp = M.get("Spodenki"); if (!ko || !sp) continue;
      for (const wp of [true, false]) { ustawKoszulke(p.rig!, wp);
        // słaby telefon cofa pas spodenek tylko pod koszulką wypuszczoną; przy włożonej guma leży na koszulce (cofnięta dawała ząbkowany styk i wąską talię)
        if (lekka) { const pod = p.rig!.korzen.userData.pasPodKoszulka as { value: number } | undefined; if (!pod || pod.value !== (wp ? 0 : 1)) cofniecieZle++; }
        if (wp) for (const g of new Set([ko.geometry, ko.userData.geoHD, ko.userData.geoBaza, sp.geometry])) if (g && !(g as THREE.BufferGeometry).userData.kosciPasa) bezWspolnych++;
        // wagi kości każdej części stroju razem dokładnie 1: bez tego punkt ucieka tym dalej, im dalej od środka boiska stoi zawodnik (poszarpana guma pasa)
        p.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh, W = m.isSkinnedMesh ? m.geometry.getAttribute("skinWeight") : undefined; if (!W) return; const cz = String(m.userData.czesc); for (const q of new Set(m.geometry.index?.array ?? [])) if (Math.abs(W.getX(q) + W.getY(q) + W.getZ(q) + W.getW(q) - 1) > 1e-3) wagiZle.set(cz, (wagiZle.get(cz) ?? 0) + 1); });
        for (const lod of lekka ? ["lekki"] : ["gęsta", "zwykła"]) { // jak pilkarzModel.lodPostaci: kamera wybiera siatkę z userData
          const g = lod === "gęsta" ? ko.userData.geoHD : lod === "zwykła" ? ko.userData.geoBaza : undefined; if (lod !== "lekki" && !g) continue; if (g) { ko.geometry = g; if (g.morphAttributes.position?.length && !ko.morphTargetInfluences) ko.updateMorphTargets(); }
          const PK = poSkorowaniu(ko), PS = poSkorowaniu(sp), e = `${wp ? "włożona" : "wypuszczona"}, ${lod}`, w = (wyn[e] ??= { max: 0, punkty: 0, osoby: 0, opis: "" }); pomiarow++; let zle = 0, mx = 0, opisZ = "";
          let pasSr = -9; for (let j = 1; j < PS.length; j += 3) pasSr = Math.max(pasSr, PS[j]); // górny brzeg spodenek
          const P1 = wp ? PK : PS, W = pow(wp ? sp : ko, wp ? PS : PK, pasSr - 0.22, pasSr + 0.04); const rab = new Map<number, number>(), kat = (x: number, z: number) => Math.round(Math.atan2(x, z - 0.02) * 6); if (!wp) for (let j = 0; j < PK.length; j += 3) if (PK[j + 1] < pasSr + 0.05 && Math.abs(PK[j]) < 0.3) { const a = kat(PK[j], PK[j + 2]); rab.set(a, Math.min(rab.get(a) ?? 9, PK[j + 1])); }
          const rys = new Set(Array.from((wp ? ko : sp).geometry.index!.array)); /* tylko rysowane wierzchołki */ for (let j = 0; j < P1.length; j += 3) { if (!rys.has(j / 3) || (wp && ko.geometry.getAttribute("position").getY(j / 3) > 1.063)) continue; /* na samym brzegu gumki (1,066 m) i wyżej koszulka jest na zewnątrz — wysokość z siatki, bo pas ciężkiej osoby jest pochylony */ v.fromArray(P1, j); if (v.y > pasSr + (wp ? -0.025 : 0.01) || v.y < pasSr - 0.2 || Math.abs(v.x) > 0.32) continue; if (!wp && v.y < (rab.get(kat(v.x, v.z)) ?? 9) + 0.02) continue; const r = wystaje(v, W); if (r > TOL) { opisZ = `y ${(v.y - pasSr).toFixed(3)} x ${v.x.toFixed(3)} z ${v.z.toFixed(3)} poza ${rys.size}`; zle++; mx = Math.max(mx, r); } }
          if (wp && lod !== "zwykła") { // żadnych dziurek w spodenkach: poza brzegiem pasa i nogawek każda krawędź ma dwa trójkąty
            const I = sp.geometry.index!.array, W2 = sklejPunkty(PS.length / 3, (i) => PS[i * 3], (i) => PS[i * 3 + 1], (i) => PS[i * 3 + 2], 1.5e-4), kr = new Map<number, number>();
            { const N9 = sp.geometry.getAttribute("normal"); let b9 = 0; for (let i = 0; i < N9.count; i++) if (Math.abs(Math.hypot(N9.getX(i), N9.getY(i), N9.getZ(i)) - 1) > 0.1) b9++; if (b9) { console.log(`✗ guma pasa bez kierunku światła: ${b9} wierzchołków`); process.exitCode = 1; } }
            for (let t = 0; t + 2 < sp.geometry.userData.gumkaOd; t += 3) /* bez samej gumki */ for (let k = 0; k < 3; k++) { const a = W2[I[t + k]], b = W2[I[t + ((k + 1) % 3)]]; if (a !== b) { const q = Math.min(a, b) * 1e5 + Math.max(a, b); kr.set(q, (kr.get(q) ?? 0) + 1); } }
            for (const [q, n] of kr) { const a = Math.floor(q / 1e5); if (n === 1 && sp.geometry.getAttribute("position").getY(a) < 1.03 && sp.geometry.getAttribute("position").getY(a) > 0.85) { otwory++; if (gadaj) console.log("wolna", i, V3(PS, a), V3(PS, q % 1e5)); } } }
          if (zle && gadaj) console.log(i, e, opisZ); if (zle) { w.osoby++; w.punkty += zle; } if (mx > w.max) { w.max = mx; w.opis = `osoba ${i}, ${kob ? "K" : "M"}, ${Math.round((budowa as { waga?: number }).waga ?? 0)} kg`; }
        } }
      p.usun?.();
    }
  }
  for (const [e, w] of Object.entries(wyn)) { if (gadaj) console.log(e, `osób z przebiciem ${w.osoby}, punktów ${w.punkty}, najdalej ${(w.max * 1000).toFixed(1)} mm (${w.opis})`); ok(w.punkty === 0, `koszulka ${e}: bez przebić w pasie (${w.osoby} osób, ${w.punkty} punktów, do ${(w.max * 1000).toFixed(1)} mm — ${w.opis})`); }
  ok(cofniecieZle === 0, `pas cofnięty tylko pod koszulką wypuszczoną (złe: ${cofniecieZle})`); ok(bezWspolnych === 0, `koszulka włożona, guma i spodenki mają w pasie te same kości (siatki bez nich: ${bezWspolnych})`);
  ok(wagiZle.size === 0, `wagi kości dają razem 1 (złe punkty: ${[...wagiZle].map(([k, n]) => `${k} ${n}`).join(", ")})`);
  ok(otwory === 0, `spodenki bez dziurek (${otwory} wolnych krawędzi)`);
  return `KOSZULKA W PASIE: ${ile} sylwetek, ${pomiarow} pomiarów`;
}
if (process.argv[1]?.endsWith("test_pasKoszulki.ts")) { const i = process.argv.indexOf("--ile"); let bl = 0; sprawdzPasKoszulki((w, o) => { if (!w) { bl++; console.log("BŁĄD", o); } }, i > 0 ? +process.argv[i + 1] : 200, process.argv.includes("--gadaj")).then((t) => { console.log(t, bl ? `— BŁĘDY: ${bl}` : "— OK"); process.exit(bl ? 1 : 0); }); }
