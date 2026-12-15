// Łatka 1.6.6 — lajkry i termo pod strojem (zgłoszenie: Zenit Łęczyce, Chłód 8°, „lajkry do połowy uda” — biały pas spod nogawki).
// Sprawdza liczbowo:
//  (1) dół lajkr krótkich i „do połowy uda” = dół nogawki spodenek (0 mm wystawania) dla każdej osoby (DNA), każdej pogody
//      okna 360° (upał … mróz), zawodników z pola i bramkarzy; długie (kolano/łydka/spodnie bramkarza) — legginsy do kostki;
//  (2) geometria modelu (ten sam glb w oknie 360°, obrazach postaci i meczu 3D): dół siatki „Spodenki” = BRZEG_SPODENEK, dół nogawki
//      jest skośny (0,774–0,794 m) — cięcie krótkich lajkr idzie za nim w każdym kierunku wokół uda (0–4 mm nad brzegiem, pod
//      nogawką, nigdy niżej); pas uda
//      „Lajkry” sięga pod nogawkę (lajkry ciągną się pod spodenkami bez przerwy), nogawka odstaje od uda/lajkr 3–25 mm, brzeg
//      krótkiego rękawa odstaje od ramienia/termo 2–25 mm, termo przylega (0 mm na ramieniu pod rękawem);
// Budowa ciała (szczupły … masywny, bramkarz) skaluje kości — spodenki, pas uda, rękaw i termo są skinowane do tych samych kości,
// więc odstępy skalują się razem; wzrokowo: scripts/stroje3d/zrzuty360.mjs --tylko lajkry_udo,lajkry_krotkie,lajkry_kolano,
// lajkry_masywny,lajkry_br (README).
//   npx tsx scripts/latka166/test_lajkry.ts
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { BRZEG_SPODENEK, CIECIE_LAJKR, ODSTEP_NOGAWKI, ODSTEP_REKAWA, ciecieLajkr, ciecieWPunkcie } from "../../src/ui/three/bielizna3d";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { POGODY_360 } from "../../src/ui/stroj360/typy";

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
    if (dl === "krotkie" || dl === "udo") { const mm = Math.round((BRZEG_SPODENEK - c) * 1000); if (mm !== 0) { wystaje++; if (przyk.length < 3) przyk.push(`${dl} ${mm} mm`); } }
    else if (c > 0.19 || c < 0.113) { dlugieZle++; if (przyk.length < 3) przyk.push(`${dl} ${c.toFixed(3)}`); }
  }
  ok(wystaje === 0, `krótkie i do połowy uda: dół lajkr = dół nogawki (${(licz.krotkie ?? 0) + (licz.udo ?? 0)} ubiorów, wystaje: ${wystaje}) ${przyk.join(", ")}`);
  ok(dlugieZle === 0 && (licz.kolano ?? 0) + (licz.lydka ?? 0) + (licz.spodnie ?? 0) > 1000, `długie (kolano ${licz.kolano ?? 0}, łydka ${licz.lydka ?? 0}, spodnie BR ${licz.spodnie ?? 0}): legginsy do kostki pod skarpetą (0,113–0,19 m), złych ${dlugieZle}`);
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
    for (let i = 0; i < a.count; i++) lista.push([bin.readFloatLE(off + i * st), bin.readFloatLE(off + i * st + 4), bin.readFloatLE(off + i * st + 8)]);
  } }
  return out;
}
const S = siatki();
{
  const sp = S.Spodenki, lj = S.Lajkry;
  const minSp = Math.min(...sp.map((v) => v[1]));
  ok(Math.abs(minSp - BRZEG_SPODENEK) < 0.0015, `dół siatki „Spodenki” ${minSp.toFixed(4)} m = BRZEG_SPODENEK ${BRZEG_SPODENEK}`);
  const maxLj = Math.max(...lj.map((v) => v[1])), minLj = Math.min(...lj.map((v) => v[1]));
  ok(maxLj > BRZEG_SPODENEK + 0.01 && minLj < BRZEG_SPODENEK, `pas uda „Lajkry” ${minLj.toFixed(3)}–${maxLj.toFixed(3)} m: sięga ${((maxLj - BRZEG_SPODENEK) * 100).toFixed(1)} cm pod nogawkę — lajkry ciągną się pod spodenkami`);
  // skośny dół nogawki: najniższy wierzchołek „Spodenek” w każdym z 16 kierunków wokół uda vs cięcie lajkr w tym punkcie
  for (const strona of [1, -1]) {
    const N = 16, dol: (V | null)[] = Array(N).fill(null);
    for (const v of sp) { if (v[0] * strona < 0.02 || v[1] > 0.8) continue; const k = Math.round(((Math.atan2(v[2] - 0.03, Math.abs(v[0]) - 0.124) + Math.PI) / (2 * Math.PI)) * N) % N; if (!dol[k] || v[1] < dol[k]![1]) dol[k] = v; }
    const pk = dol.filter((v): v is V => !!v), r = pk.map((v) => ciecieWPunkcie(BRZEG_SPODENEK, v[0], v[2]) - v[1]);
    const hy = pk.map((v) => v[1]), mn = Math.min(...r), mx = Math.max(...r);
    ok(pk.length === N && mn >= 0 && mx <= 0.004, `${strona > 0 ? "lewa" : "prawa"} nogawka: dół ${Math.min(...hy).toFixed(3)}–${Math.max(...hy).toFixed(3)} m, krótkie lajkry kończą się ${(mn * 1000).toFixed(1)}–${(mx * 1000).toFixed(1)} mm nad nim (${pk.length} kierunków, wystaje 0 mm)`);
  }
  // odstęp nogawki: wierzchołki dołu nogawki (do 1,6 cm nad brzegiem) vs promień uda w tym samym kierunku i na tej samej wysokości
  for (const strona of [1, -1]) {
    const noga = (v: V) => v[0] * strona > 0.02 && v[1] < 1.0;
    const udo = lj.filter((v) => noga(v) && v[1] > BRZEG_SPODENEK - 0.02 && v[1] < BRZEG_SPODENEK + 0.02);
    const cx = udo.reduce((s, v) => s + v[0], 0) / udo.length, cz = udo.reduce((s, v) => s + v[2], 0) / udo.length;
    const sektor = (v: V) => Math.round(((Math.atan2(v[2] - cz, v[0] - cx) + Math.PI) / (2 * Math.PI)) * 12) % 12;
    const rU: number[] = Array(12).fill(0), rS: number[] = Array(12).fill(0);
    for (const v of udo) { const k = sektor(v); rU[k] = Math.max(rU[k], Math.hypot(v[0] - cx, v[2] - cz)); }
    for (const v of sp.filter((v) => noga(v) && v[1] < BRZEG_SPODENEK + 0.016)) { const k = sektor(v); rS[k] = Math.max(rS[k], Math.hypot(v[0] - cx, v[2] - cz)); }
    const odst = rS.map((r, k) => (r && rU[k] ? r + ODSTEP_NOGAWKI - rU[k] : NaN)).filter((x) => !Number.isNaN(x));
    const mn = Math.min(...odst), mx = Math.max(...odst);
    ok(odst.length >= 8 && mn >= 0.003 && mx <= 0.025, `${strona > 0 ? "lewa" : "prawa"} nogawka odstaje od uda/lajkr ${(mn * 1000).toFixed(1)}–${(mx * 1000).toFixed(1)} mm (${odst.length} kierunków; przesunięcie w shaderze ${ODSTEP_NOGAWKI * 1000} mm)`);
  }
  // rękaw: oś ramienia jak GLSL_RAMIE (bielizna3d), brzeg krótkiego rękawa bzBrzeg(a)
  const ramie = (q: V) => { const d: V = [Math.abs(q[0]) - 0.417, q[1] - 1.278, q[2] - 0.088]; const t = d[0] * 0.587 - d[1] * 0.567 + d[2] * 0.578;
    const x1 = d[0] * 0.404 + d[1] * 0.824 + d[2] * 0.398, x2 = -d[0] * 0.702 + d[2] * 0.713; return { t, r: Math.hypot(x1, x2), a: Math.atan2(x2, x1) }; };
  const brzeg = (a: number) => -0.203 + 0.045 * Math.cos(a - 0.785);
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
  const m = /export function materialTermo[\s\S]*?objectNormal \* ([0-9.]+) \* smoothstep\(([0-9.]+), ([0-9.]+), tt\)/.exec(src);
  ok(!!m && +m[1] <= 0.002 && +m[2] >= 0.1, `termo przylega do ramienia: przesunięcie ${m ? +m[1] * 1000 : "?"} mm dopiero od t = ${m?.[2]} (nadgarstek) — pod rękawem 0 mm`);
  const pm = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/ui/three/pilkarzModel.ts"), "utf8") as string;
  ok(/nazwa === "Lajkry"\) sm\.material = skora\(\);/.test(pm) && /czesc === "Lajkry"\) sm\.material = matSkory!/.test(src) && /vBzK\.y > bzC\) \{\$\{GLSL_LAJKRY/.test(src) && !/bielizna2"[\s\S]{0,400}vBzK.y < 0.8[^\n]*transformed/.test(src),
    "pas uda „Lajkry” ma materiał skóry: lajkry tylko nad cięciem (shader bielizny), niżej ta sama skóra co udo (także po twarzy — materiał zsynchronizowany w nalozBieliznePostaci) — bez szwu koloru, bez przesunięcia");
}
console.log(bledy ? `BŁĘDY: ${bledy} / ${testy}` : `OK — ${testy} testów`);
process.exit(bledy ? 1 : 0);
