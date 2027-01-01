// Łatka 1.6.6 — lajkry i termo pod strojem (zgłoszenie: Zenit Łęczyce, Chłód 8°, „lajkry do połowy uda” — biały pas spod nogawki).
// Sprawdza liczbowo:
//  (1) dół lajkr krótkich i „do połowy uda” = dół nogawki spodenek (0 mm wystawania) dla każdej osoby (DNA), każdej pogody
//      okna 360° (upał … mróz), zawodników z pola i bramkarzy; długie (kolano/łydka/spodnie bramkarza) — legginsy do kostki;
//  (2) geometria modelu (ten sam glb w oknie 360°, obrazach postaci i meczu 3D): dół siatki „Spodenki” = BRZEG_SPODENEK, brzeg
//      nogawki po przeróbkach gry jest równy, a lajkry kończą się równo z nim albo wyżej (nigdy niżej), 3 dyscypliny; pas uda
//      „Lajkry” sięga pod nogawkę (lajkry ciągną się pod spodenkami bez przerwy), dół nogawki odstaje od uda/lajkr 12–16 mm, brzeg
//      krótkiego rękawa odstaje od ramienia/termo 2–25 mm, termo przylega (0 mm na ramieniu pod rękawem);
// Budowa ciała (szczupły … masywny, bramkarz) skaluje kości — spodenki, pas uda, rękaw i termo są skinowane do tych samych kości,
// więc odstępy skalują się razem; wzrokowo: scripts/stroje3d/zrzuty360.mjs --tylko lajkry_udo,lajkry_krotkie,lajkry_kolano,
// lajkry_masywny,lajkry_br (README).
//   npx tsx scripts/latka166/test_lajkry.ts
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { BRZEG_NOGAWKI, LAJKRY_NAD_BRZEGIEM, LAJKRY_WYSTAJA_W_STANIU, BRZEG_SPODENEK, CIECIE_LAJKR, ODSTEP_NOGAWKI, ODSTEP_REKAWA, ciecieLajkr, ciecieWPunkcie, brzegRekawa } from "../../src/ui/three/bielizna3d";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { POGODY_360 } from "../../src/ui/stroj360/typy";
import { dluzszaNogawkaPunkt, krojSpodenekPunkt } from "../../src/ui/three/krojStroju"; // 2.1.11: współczesny krój spodenek — siatka po wydłużeniu (jak w grze)
const kroj4k = (v: V): V => { const q = { x: v[0], y: v[1], z: v[2] }; dluzszaNogawkaPunkt(q); return [q.x, q.y, q.z]; }; // 2.3.0: model 4K wydłużony do KROJ_SPODENEK.brzeg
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
    for (let i = 0; i < a.count; i++) { const v: V = [bin.readFloatLE(off + i * st), bin.readFloatLE(off + i * st + 4), bin.readFloatLE(off + i * st + 8)]; lista.push(nazwa === "Spodenki" ? (p.extras?.kroj2111 ? kroj4k(v) : kroj(v)) : v); }
  } }
  return out;
}
const S = siatki();
(async () => {
// LJ1 (2.2.0): spodenki i skóra uda PO przeróbkach gry (strojGladki4k: równy brzeg, podwinięcie, skóra pod nogawką, długość osoby) — surowy model ich nie ma
await import("../studio-grafiki/generatory/stadiony/atrapaDom");
{ const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class {}; }
const PM = await import("../../src/ui/three/pilkarzModel"), Z = await import("../../src/ui/three/zawodnik3d"); await PM.ladujModelPilkarza();
type Geo = import("three").BufferGeometry; interface Osoba { opis: string; nog: number; spod: [string, Geo][]; udo: Geo; skora: Geo }
const OSOBY: Osoba[] = [];
for (const [dys, o] of [["boisko", {}], ["hala", { korki: null }], ["plaża", { boso: true }]] as const) for (const dna of [777, 5, 1717171, 90210]) {
  const p = Z.stworzPostac({ osoba: `lj${dna}`, rola: "zawodnik", koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 9, seed: 7, model: true, dna, lajkry: "#ffffff", ...o } as never);
  const cz: Record<string, import("three").SkinnedMesh> = {}; p.rig!.korzen.traverse((x) => { const m = x as import("three").SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && m.userData.czesc) cz[m.userData.czesc as string] ??= m; });
  let bz: { nogawka?: number } | undefined; p.g.traverse((x) => { bz ??= x.userData.bielizna as typeof bz; });
  const sp = cz.Spodenki; OSOBY.push({ opis: `${dys} ${dna}`, nog: bz?.nogawka ?? 0, spod: [["zwykła", (sp.userData.geoBaza as Geo) ?? sp.geometry], ["gęsta", (sp.userData.geoHD as Geo) ?? sp.geometry]], udo: cz.Lajkry.geometry, skora: cz.Skora.geometry });
}
/** Rząd zewnętrzny brzegu (widoczny) i wewnętrzny (podwinięta tkanina 2,4 mm bliżej uda, strojGladki4k.rantNogawki): podział po promieniu w 72 kierunkach. */
function rzedy(pk: V[], strona: number): { zew: V[]; wew: V[] } {
  const cx = pk.reduce((a, v) => a + v[0], 0) / pk.length, cz = pk.reduce((a, v) => a + v[2], 0) / pk.length, R = Array(72).fill(0) as number[], kr = (v: V): [number, number] => [Math.floor(((Math.atan2(v[2] - cz, (v[0] - cx) * strona) + Math.PI) / (2 * Math.PI)) * 71.999), Math.hypot(v[0] - cx, v[2] - cz)];
  for (const v of pk) { const [k, q] = kr(v); R[k] = Math.max(R[k], q); } return { zew: pk.filter((v) => { const [k, q] = kr(v); return q > R[k] - 0.0012; }), wew: pk.filter((v) => { const [k, q] = kr(v); return q <= R[k] - 0.0012; }) };
}
/** Dolna krawędź nogawki: odcinki siatki z odległością od brzegu 0 (atrybut aBrzeg = 1), co 1/10 odcinka. */
function brzegGry(g: Geo): V[] {
  const P = g.getAttribute("position"), B = g.getAttribute("aBrzeg"), I = g.index!, out: V[] = [], byly = new Set<string>(); const pkt = (i: number): V => [P.getX(i), P.getY(i), P.getZ(i)], dol = (i: number) => Math.abs(B.getX(i) - 1) < 1e-4;
  for (let t = 0; t < I.count; t += 3) for (let j = 0; j < 3; j++) { const a = I.getX(t + j), b = I.getX(t + (j + 1) % 3); if (!dol(a) || !dol(b)) continue; const A = pkt(a), C = pkt(b); if (Math.abs(A[1] - C[1]) > 0.0012) continue; /* ścianka między rzędem zewnętrznym a podwinięciem */ const k = [A, C].map((v) => v.map((x) => x.toFixed(4)).join()).sort().join("|"); if (byly.has(k)) continue; byly.add(k); for (let q = 0; q <= 1.0001; q += 0.1) out.push([0, 1, 2].map((c) => A[c] + (C[c] - A[c]) * q) as V); }
  return out;
}
const wys = (g: Geo, war: (v: V) => boolean): number[] => { const P = g.getAttribute("position"), L: number[] = []; for (let i = 0; i < P.count; i++) { const v: V = [P.getX(i), P.getY(i), P.getZ(i)]; if (war(v)) L.push(v[1]); } return L; };
{
  const sp = S.Spodenki, lj = S.Lajkry;
  const minSp = Math.min(...sp.map((v) => v[1]));
  ok(Math.abs(minSp - BRZEG_SPODENEK) < 0.0015, `dół siatki „Spodenki” ${minSp.toFixed(4)} m = BRZEG_SPODENEK ${BRZEG_SPODENEK}`);
  void lj;
  // bez dziury: skóra uda i pas „Lajkry” stykają się, a pas sięga co najmniej 1 cm nad brzeg nogawki — przy każdej długości i w 3 dyscyplinach
  for (const o of OSOBY) {
    const L = wys(o.udo, () => true), maxLj = Math.max(...L), minLj = Math.min(...L), maxSk = Math.max(...wys(o.skora, (v) => Math.abs(v[0]) > 0.05 && Math.abs(v[0]) < 0.3 && v[1] < 0.8)), dol = Math.max(...brzegGry(o.spod[1][1]).map((v) => v[1]));
    ok(maxLj > dol + 0.01 && minLj <= maxSk + 0.002, `${o.opis}: pod nogawką bez przerwy — skóra uda do ${maxSk.toFixed(3)} m, pas „Lajkry” ${minLj.toFixed(3)}–${maxLj.toFixed(3)} m, brzeg nogawki ${dol.toFixed(3)} m`);
    // brzeg nogawki równy (≤ 1 mm) i lajkry o LAJKRY_NAD_BRZEGIEM (2.3.0, decyzja gracza 31.12: sięgają brzegu — 2 mm nad nim ± 3: długość nogawki idzie co 3 mm) wyżej, nigdy niżej — cały obwód, obie nogi, obie siatki; pierwsza osoba o krawędzi z zapasem 0 (bielizna3d)
    for (const [siatka, g] of o.spod) for (const strona of [1, -1]) {
      const cale = brzegGry(g).filter((v) => v[0] * strona > 0.02), { zew: pk, wew } = rzedy(cale, strona), hy = pk.map((v) => v[1]), r = pk.map((v) => ciecieWPunkcie(BRZEG_SPODENEK, v[0], v[2]) + o.nog - v[1]), mn = Math.min(...r), mx = Math.max(...r), fala = Math.max(...hy) - Math.min(...hy);
      ok(pk.length > 150 && fala <= 0.001 && mn >= Math.max(0, LAJKRY_NAD_BRZEGIEM - 0.003) - 5e-4 && mx <= LAJKRY_NAD_BRZEGIEM + 0.003, `${o.opis}, ${strona > 0 ? "lewa" : "prawa"} nogawka (${siatka}): brzeg ${Math.min(...hy).toFixed(4)}–${Math.max(...hy).toFixed(4)} m (fala ${(fala * 1000).toFixed(3)} mm), lajkry ${(mn * 1000).toFixed(2)}…${(mx * 1000).toFixed(2)} mm nad nim (${pk.length} punktów)`);
      ok(wew.every((v) => v[1] >= Math.min(...hy) - 1e-4 && v[1] <= Math.max(...hy) + 0.002), `${o.opis}, ${strona > 0 ? "lewa" : "prawa"} nogawka (${siatka}): podwinięcie od środka nie niżej niż brzeg i do 2 mm wyżej (${wew.length} punktów)`);
    }
  }
  ok(BRZEG_NOGAWKI.zapas >= 0 && LAJKRY_WYSTAJA_W_STANIU === 0 && LAJKRY_NAD_BRZEGIEM >= 0 && LAJKRY_NAD_BRZEGIEM <= 0.004, `krój: lajkry ${BRZEG_NOGAWKI.zapas * 1000} mm względem brzegu — nigdy niżej`);
  // odstęp nogawki od uda w 24 kierunkach: luźny otwór od 8 mm, średnio do 40 mm (dawniej mierzone 8 z 24 kierunków; z boku uda krój odstaje do 50 mm; 2.3.0: nogawka ma odstawać szerzej niż dotąd — decyzja gracza 31.12); z przodu i z boku (φ = +0,04 rad z góry) lajkr nie widać spod brzegu
  for (const o of OSOBY.filter((x) => /777|5$/.test(x.opis))) for (const strona of [1, -1]) {
    const pk = brzegGry(o.spod[1][1]).filter((v) => v[0] * strona > 0.02), cx = pk.reduce((a, v) => a + v[0], 0) / pk.length, cz = pk.reduce((a, v) => a + v[2], 0) / pk.length, N = 24, h = pk[0][1];
    const kat = (v: V) => Math.round(((Math.atan2(v[2] - cz, (v[0] - cx) * strona) + Math.PI) / (2 * Math.PI)) * N) % N, rad = (v: V) => Math.hypot(v[0] - cx, v[2] - cz), rS: number[] = Array(N).fill(0), rU: number[] = Array(N).fill(0);
    for (const v of pk) rS[kat(v)] = Math.max(rS[kat(v)], rad(v)); for (const g of [o.udo, o.skora]) { const P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const v: V = [P.getX(i), P.getY(i), P.getZ(i)]; if (v[0] * strona > 0.02 && Math.abs(v[0]) < 0.3 && Math.abs(v[1] - h) < 0.02) rU[kat(v)] = Math.max(rU[kat(v)], rad(v)); } }
    const g: number[] = [], wid: number[] = []; for (let k = 0; k < N; k++) if (rS[k] && rU[k]) { g.push(rS[k] + ODSTEP_NOGAWKI - rU[k]); wid.push(-o.nog + (h - BRZEG_SPODENEK) - g[g.length - 1] * Math.tan(0.04)); } const mm = (x: number[]) => `${(Math.min(...x) * 1000).toFixed(1)}–${(Math.max(...x) * 1000).toFixed(1)} mm`;
    ok(g.length >= 5 && Math.min(...g) >= 0.014 && g.reduce((a, b) => a + b, 0) / g.length <= 0.04 && Math.max(...g) <= 0.05, `${o.opis}, ${strona > 0 ? "lewa" : "prawa"} nogawka odstaje od uda/lajkr ${mm(g)} (${g.length} kierunków; przesunięcie w shaderze ${ODSTEP_NOGAWKI * 1000} mm)`);
    ok(wid.length >= 5 && Math.max(...wid) <= 0, `${o.opis}, ${strona > 0 ? "lewa" : "prawa"} noga: lajkry z przodu i z boku schowane (${mm(wid)} pod brzegiem)`);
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
  ok(/nazwa === "Lajkry"\) sm\.material = (?:c4k \? \(.*?\) : )?skora\(\);/.test(pm) && /czesc === "Lajkry"\) sm\.material = matSkory!/.test(src) && /vBzK\.y > bzC\) \{\$\{GLSL_LAJKRY/.test(src) && !/bielizna2"[\s\S]{0,400}vBzK.y < 0.8[^\n]*transformed/.test(src),
    "pas uda „Lajkry” ma materiał skóry: lajkry tylko nad cięciem (shader bielizny), niżej ta sama skóra co udo (także po twarzy — materiał zsynchronizowany w nalozBieliznePostaci) — bez szwu koloru, bez przesunięcia");
}
console.log(bledy ? `BŁĘDY: ${bledy} / ${testy}` : `OK — ${testy} testów`);
process.exit(bledy ? 1 : 0);
})();
