// Łatka 1.6.6 — lajkry i termo pod strojem (zgłoszenie: Zenit Łęczyce, Chłód 8°, „lajkry do połowy uda” — biały pas spod nogawki).
// Sprawdza liczbowo:
//  (1) dół lajkr krótkich i „do połowy uda” = dół nogawki spodenek (0 mm wystawania) dla każdej osoby (DNA), każdej pogody
//      okna 360° (upał … mróz), zawodników z pola i bramkarzy; długie (kolano/łydka/spodnie bramkarza) — legginsy do kostki;
//  (2) geometria modelu (ten sam glb w oknie 360°, obrazach postaci i meczu 3D): dół siatki „Spodenki” = BRZEG_SPODENEK, dół nogawki
//      jest skośny (0,774–0,794 m) — dół krótkich lajkr idzie za nim wzdłuż całej krawędzi nogawki (3–4 mm pod brzegiem — dla oka
//      równo, z boku ≥ 6 px), a lajkry są widoczne w szparze odstającej nogawki (z przodu/z boku i z dołu); pas uda
//      „Lajkry” sięga pod nogawkę (lajkry ciągną się pod spodenkami bez przerwy), dół nogawki odstaje od uda/lajkr 12–16 mm, brzeg
//      krótkiego rękawa odstaje od ramienia/termo 2–25 mm, termo przylega (0 mm na ramieniu pod rękawem);
// Budowa ciała (szczupły … masywny, bramkarz) skaluje kości — spodenki, pas uda, rękaw i termo są skinowane do tych samych kości,
// więc odstępy skalują się razem; wzrokowo: scripts/stroje3d/zrzuty360.mjs --tylko lajkry_udo,lajkry_krotkie,lajkry_kolano,
// lajkry_masywny,lajkry_br (README).
//   npx tsx scripts/latka166/test_lajkry.ts
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { BRZEG_SPODENEK, CIECIE_LAJKR, ODSTEP_NOGAWKI, ODSTEP_REKAWA, ciecieLajkr, ciecieWPunkcie, brzegRekawa } from "../../src/ui/three/bielizna3d";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { POGODY_360 } from "../../src/ui/stroj360/typy";
import { krojSpodenekPunkt } from "../../src/ui/three/krojStroju"; // 2.1.11: współczesny krój spodenek — siatka po wydłużeniu (jak w grze)
const kroj = (v: V): V => { const q = { x: v[0], y: v[1], z: v[2] }; krojSpodenekPunkt(q); return [q.x, q.y, q.z]; };

let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };

// (1) cięcie lajkr dla wszystkich osób i pogód
{
  const licz: Record<string, number> = {}; let wystaje = 0, dlugieZle = 0; const przyk: string[] = [];
  for (let i = 0; i < 6000; i++) for (const pg of POGODY_360) {
    const br = i % 7 === 0;
    const u = ubiorZawodnika({ id: `L${i}`, dna: i * 7919 + 13 }, { temp: pg.temp }, { koszulka: "#1e5bff", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#1e5bff" }, br ? "bramkarz" : "pole");
    const dl = u.spodnieBramkarza ? "spodnie" : u.lajkry?.dlugosc; if (!dl) continue;
    licz[dl] = (licz[dl] ?? 0) + 1;
    const c = ciecieLajkr(dl, i * 104729);
    if (dl !== "spodnie") { /* 2.1.18: lajkry każdej długości (też kolano/łydka z DNA) = dół nogawki — decyzja gracza 22.12 */ const mm = Math.round((BRZEG_SPODENEK - c) * 1000); if (mm !== 0) { wystaje++; if (przyk.length < 3) przyk.push(`${dl} ${mm} mm`); } }
    else if (c > 0.19 || c < 0.113) { dlugieZle++; if (przyk.length < 3) przyk.push(`${dl} ${c.toFixed(3)}`); }
  }
  ok(wystaje === 0, `lajkry każdej długości: dół = dół nogawki (${(licz.krotkie ?? 0) + (licz.udo ?? 0) + (licz.kolano ?? 0) + (licz.lydka ?? 0)} ubiorów, wystaje: ${wystaje}) ${przyk.join(", ")}`);
  ok(dlugieZle === 0 && (licz.spodnie ?? 0) > 100, `spodnie bramkarza ${licz.spodnie ?? 0}: do kostki pod skarpetą (0,113–0,19 m), złych ${dlugieZle}`);
  ok(CIECIE_LAJKR.udo === BRZEG_SPODENEK, `CIECIE_LAJKR.udo = BRZEG_SPODENEK (${CIECIE_LAJKR.udo})`);
}

// (2) geometria glb (bez three.js: JSON + bufor binarny, pozycje wierzchołków wg materiału)
type V = [number, number, number];
function siatki(): Record<string, V[]> {
  const b = Buffer.from(PILKARZ_GLB, "base64"); const L = b.readUInt32LE(12); const js = JSON.parse(b.subarray(20, 20 + L).toString("utf8"));
  const o = 20 + L, bl = b.readUInt32LE(o), bin = b.subarray(o + 8, o + 8 + bl); const out: Record<string, V[]> = {};
  for (const n of js.nodes) { if (n.mesh == null) continue; for (const p of js.meshes[n.mesh].primitives) {
    const a = js.accessors[p.attributes.POSITION], bv = js.bufferViews[a.bufferView], st = bv.byteStride ?? 12, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const nazwa = p.material != null ? js.materials[p.material].name : n.name; const lista = (out[nazwa] ??= []);
    for (let i = 0; i < a.count; i++) { const v: V = [bin.readFloatLE(off + i * st), bin.readFloatLE(off + i * st + 4), bin.readFloatLE(off + i * st + 8)]; lista.push(nazwa === "Spodenki" && !p.extras?.kroj2111 ? kroj(v) : v); }
  } }
  return out;
}
const S = siatki();
/** Punkty dolnej krawędzi brzegowej siatki „Spodenki” (krawędzie jednego trójkąta, y < 0,81 m), co 1/10 krawędzi. */
function brzegSpodenek(): V[] {
  const b = Buffer.from(PILKARZ_GLB, "base64"); const L = b.readUInt32LE(12); const js = JSON.parse(b.subarray(20, 20 + L).toString("utf8"));
  const o = 20 + L, bl = b.readUInt32LE(o), bin = b.subarray(o + 8, o + 8 + bl); const P: V[] = [], T: number[] = [];
  for (const n of js.nodes) { if (n.mesh == null) continue; for (const p of js.meshes[n.mesh].primitives) {
    if (js.materials[p.material]?.name !== "Spodenki") continue;
    const a = js.accessors[p.attributes.POSITION], bv = js.bufferViews[a.bufferView], st = bv.byteStride ?? 12, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), baza = P.length;
    for (let i = 0; i < a.count; i++) { const v: V = [bin.readFloatLE(off + i * st), bin.readFloatLE(off + i * st + 4), bin.readFloatLE(off + i * st + 8)]; P.push(p.extras?.kroj2111 ? v : kroj(v)); } // 2.2.0: model ma już współczesny krój (znacznik kroj2111 — jak w grze)
    const ia = js.accessors[p.indices], ib = js.bufferViews[ia.bufferView], io = (ib.byteOffset ?? 0) + (ia.byteOffset ?? 0), c4 = ia.componentType === 5125;
    for (let i = 0; i < ia.count; i++) T.push(baza + (c4 ? bin.readUInt32LE(io + i * 4) : bin.readUInt16LE(io + i * 2)));
  } }
  const id = new Map<string, number>(), U: V[] = [], m = P.map((v) => { const k = v.map((x) => x.toFixed(5)).join(); if (!id.has(k)) { id.set(k, U.length); U.push(v); } return id.get(k)!; });
  const kr = new Map<string, number>();
  for (let i = 0; i < T.length; i += 3) for (let j = 0; j < 3; j++) { const a = m[T[i + j]], c = m[T[i + (j + 1) % 3]], k = a < c ? `${a}_${c}` : `${c}_${a}`; kr.set(k, (kr.get(k) ?? 0) + 1); }
  const out: V[] = [];
  for (const [k, n] of kr) { if (n !== 1) continue; const [a, c] = k.split("_").map(Number); if (U[a][1] > BRZEG_SPODENEK + 0.036 || U[c][1] > BRZEG_SPODENEK + 0.036) continue;
    for (let t = 0; t <= 1.0001; t += 0.1) out.push([U[a][0] + (U[c][0] - U[a][0]) * t, U[a][1] + (U[c][1] - U[a][1]) * t, U[a][2] + (U[c][2] - U[a][2]) * t]); }
  return out;
}
{
  const sp = S.Spodenki, lj = S.Lajkry;
  const minSp = Math.min(...sp.map((v) => v[1]));
  ok(Math.abs(minSp - BRZEG_SPODENEK) < 0.0015, `dół siatki „Spodenki” ${minSp.toFixed(4)} m = BRZEG_SPODENEK ${BRZEG_SPODENEK}`);
  const maxLj = Math.max(...lj.map((v) => v[1])), minLj = Math.min(...lj.map((v) => v[1]));
  // 2.1.11: dłuższa nogawka — pas „Lajkry” (0,726–0,795) jest cały pod spodenkami, pod brzegiem lajkry rysuje skóra uda (bez dziury)
  const maxSkUda = Math.max(...S.Skora.filter((v) => Math.abs(v[0]) > 0.05 && v[1] < 0.8).map((v) => v[1]));
  ok(maxLj > BRZEG_SPODENEK + 0.01 && minLj <= maxSkUda + 0.002 && maxSkUda > BRZEG_SPODENEK + 0.01, `pod nogawką bez przerwy: skóra uda do ${maxSkUda.toFixed(3)} m, pas „Lajkry” ${minLj.toFixed(3)}–${maxLj.toFixed(3)} m, dół spodenek ${BRZEG_SPODENEK} — lajkry ciągną się pod spodenkami`);
  // 1.6.6 (poprawka koordynatora): dół krótkich lajkr RÓWNO z dołem nogawki (|Δ| ≤ 1 mm, bez pasa pod spodem) — wzdłuż całej
  // krawędzi brzegowej siatki „Spodenki” (krawędzie należące do jednego trójkąta, y < 0,81 m), próbki co 1/10 krawędzi
  const krawedz = brzegSpodenek();
  for (const strona of [1, -1]) {
    const pk = krawedz.filter((v) => v[0] * strona > 0.02), r = pk.map((v) => ciecieWPunkcie(BRZEG_SPODENEK, v[0], v[2]) - v[1]);
    const hy = pk.map((v) => v[1]), mn = Math.min(...r), mx = Math.max(...r);
    ok(pk.length > 150 && mn >= -0.004 && mx <= -0.003, `${strona > 0 ? "lewa" : "prawa"} nogawka: dół ${Math.min(...hy).toFixed(3)}–${Math.max(...hy).toFixed(3)} m (2.1.11: prosty brzeg), dół krótkich lajkr ${(mn * 1000).toFixed(2)}…${(mx * 1000).toFixed(2)} mm od niego (${pk.length} punktów krawędzi; 3–4 mm pod brzegiem — dla oka ta sama wysokość, nigdy niżej)`);
  }
  // odstęp nogawki i widoczność lajkr w szparze: w 24 kierunkach wokół uda — promień dołu nogawki (+ przesunięcie w shaderze,
  // liczone od skośnego brzegu) minus promień uda na tej wysokości = szpara g. Lajkry sięgają −Δ pod brzeg, więc z kamery
  // pochylonej o φ (okno 360°: przód/bok φ = +0,04 rad z góry, nisko φ = −0,18) widać pas lajkr wysokości −Δ − g·tan φ.
  for (const strona of [1, -1]) {
    const pk = krawedz.filter((v) => v[0] * strona > 0.02);
    const cx = (strona > 0 ? 1 : -1) * (strona > 0 ? 0.12534 : 0.12685), cz = strona > 0 ? 0.02963 : 0.02687, N = 24;
    const kat = (v: V) => Math.round(((Math.atan2(v[2] - cz, v[0] * strona - Math.abs(cx)) + Math.PI) / (2 * Math.PI)) * N) % N;
    const rad = (v: V) => Math.hypot(v[0] - cx, v[2] - cz);
    const rS: number[] = Array(N).fill(0), hS: number[] = Array(N).fill(0), rU: number[] = Array(N).fill(0);
    for (const v of pk) { const k = kat(v); if (rad(v) > rS[k]) { rS[k] = rad(v); hS[k] = v[1]; } }
    for (const v of [...lj, ...S.Skora]) { if (v[0] * strona < 0.02) continue; const h = ciecieWPunkcie(BRZEG_SPODENEK, v[0], v[2]); if (Math.abs(v[1] - h) > 0.008) continue; const k = kat(v); rU[k] = Math.max(rU[k], rad(v)); }
    const g: number[] = [], wid: number[] = [], nisko: number[] = [];
    for (let k = 0; k < N; k++) { if (!rS[k] || !rU[k]) continue; const gg = rS[k] + ODSTEP_NOGAWKI - rU[k]; g.push(gg);
      const p0 = pk.filter((v) => kat(v) === k); const d = Math.min(...p0.map((v) => ciecieWPunkcie(BRZEG_SPODENEK, v[0], v[2]) - v[1]));
      wid.push(-d - gg * Math.tan(0.04)); nisko.push(-d + gg * Math.tan(0.18)); }
    const mm = (x: number[]) => `${(Math.min(...x) * 1000).toFixed(1)}–${(Math.max(...x) * 1000).toFixed(1)} mm`;
    ok(g.length >= 5 && Math.min(...g) >= 0.008 && Math.max(...g) <= 0.032, `${strona > 0 ? "lewa" : "prawa"} nogawka odstaje od uda/lajkr ${mm(g)} (${g.length} kierunków; przesunięcie w shaderze ${ODSTEP_NOGAWKI * 1000} mm; 2.1.11: luźny współczesny otwór nogawki 8–32 mm)`);
    ok(Math.min(...wid) >= 0.002 && Math.min(...nisko) >= 0.003, `${strona > 0 ? "lewa" : "prawa"} noga: lajkry widoczne w szparze — z przodu/z boku pas ${mm(wid)} (≥ 2,5 mm ≈ 6 px w kadrze udo_bok), z dołu ${mm(nisko)}`);
  }
  // rękaw: oś ramienia jak GLSL_RAMIE (bielizna3d), brzeg krótkiego rękawa bzBrzeg(a)
  const ramie = (q: V) => { const d: V = [Math.abs(q[0]) - 0.417, q[1] - 1.278, q[2] - 0.088]; const t = d[0] * 0.587 - d[1] * 0.567 + d[2] * 0.578;
    const x1 = d[0] * 0.404 + d[1] * 0.824 + d[2] * 0.398, x2 = -d[0] * 0.702 + d[2] * 0.713; return { t, r: Math.hypot(x1, x2), a: Math.atan2(x2, x1) }; };
  const brzeg = brzegRekawa; // 2.1.11: brzeg dopasowany do siatki (bielizna3d.BRZEG_REKAWA)
  for (const strona of [1, -1]) {
    const rK: number[] = Array(12).fill(0), rP: number[] = Array(12).fill(0);
    const sek = (a: number) => Math.round(((a + Math.PI) / (2 * Math.PI)) * 12) % 12;
    for (const v of S.Koszulka) { if (v[0] * strona < 0.2) continue; const g = ramie(v); if (g.r < 0.11 && g.t < brzeg(g.a) && g.t > brzeg(g.a) - 0.02) { const k = sek(g.a); rK[k] = Math.max(rK[k], g.r); } }
    for (const v of S.Przedramie) { if (v[0] * strona < 0.2) continue; const g = ramie(v); if (g.t < brzeg(g.a) && g.t > brzeg(g.a) - 0.03) { const k = sek(g.a); rP[k] = Math.max(rP[k], g.r); } }
    const odst = rK.map((r, k) => (r && rP[k] ? r + ODSTEP_REKAWA - rP[k] : NaN)).filter((x) => !Number.isNaN(x));
    const mn = Math.min(...odst), mx = Math.max(...odst);
    ok(odst.length >= 6 && mn >= 0.002 && mx <= 0.025, `${strona > 0 ? "lewy" : "prawy"} rękaw koszulki odstaje od ramienia/termo ${(mn * 1000).toFixed(1)}–${(mx * 1000).toFixed(1)} mm (${odst.length} kierunków)`);
  }
}
// termo przylega: przesunięcie siatki „Przedramie” w shaderze termo tylko przy nadgarstku (t > 0,15), pod rękawem 0 mm
{
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/ui/three/bielizna3d.ts"), "utf8") as string;
  const m = /export function materialTermo[\s\S]*?(?:objectN|n)ormal \* ([0-9.]+) \* smoothstep\(([0-9.]+), ([0-9.]+), tt\)/.exec(src);
  ok(!!m && +m[1] <= 0.002 && +m[2] >= 0.1, `termo przylega do ramienia: przesunięcie ${m ? +m[1] * 1000 : "?"} mm dopiero od t = ${m?.[2]} (nadgarstek) — pod rękawem 0 mm`);
  const pm = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/ui/three/pilkarzModel.ts"), "utf8") as string;
  ok(/nazwa === "Lajkry"\) sm\.material = skora\(\);/.test(pm) && /czesc === "Lajkry"\) sm\.material = matSkory!/.test(src) && /vBzK\.y > bzC\) \{\$\{GLSL_LAJKRY/.test(src) && !/bielizna2"[\s\S]{0,400}vBzK.y < 0.8[^\n]*transformed/.test(src),
    "pas uda „Lajkry” ma materiał skóry: lajkry tylko nad cięciem (shader bielizny), niżej ta sama skóra co udo (także po twarzy — materiał zsynchronizowany w nalozBieliznePostaci) — bez szwu koloru, bez przesunięcia");
}
console.log(bledy ? `BŁĘDY: ${bledy} / ${testy}` : `OK — ${testy} testów`);
process.exit(bledy ? 1 : 0);
