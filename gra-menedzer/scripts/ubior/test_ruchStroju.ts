// Ruch stroju: bieg, skręt tułowia, wyskok i lądowanie, leżenie, głową w dół, cięcie obrazu. Liczy prawdziwe krokStroju na szkielecie z kilku kości i sprawdza kierunki oraz granice przesunięć.
//   npx tsx scripts/ubior/test_ruchStroju.ts
import * as THREE from "three";
import fs from "node:fs";
import { FALDY_RUCHU, krokStroju, krokStrojuPodglad, nowyRuchStroju, ruchStroju } from "../../src/ui/mecz2/silnik/obraz/ruchStroju";

const KOSCI: Record<string, [number, number, number]> = { pelvis: [0, 0.98, 0], neck_01: [0, 1.5, 0], upperarm_l: [0.18, 1.42, 0], upperarm_r: [-0.18, 1.42, 0], hand_l: [0.3, 0.9, 0], hand_r: [-0.3, 0.9, 0], thigh_l: [0.1, 0.92, 0], thigh_r: [-0.1, 0.92, 0], calf_l: [0.1, 0.5, 0], calf_r: [-0.1, 0.5, 0] };
function osoba() {
  const g = new THREE.Object3D(), cialo = new THREE.Object3D(), gora = new THREE.Object3D(), kosci: Record<string, THREE.Object3D> = {}; g.add(cialo); cialo.add(gora);
  for (const [n, p] of Object.entries(KOSCI)) { const o = new THREE.Object3D(); o.position.set(...p); (/arm|hand|neck/.test(n) ? gora : cialo).add(o); kosci[n] = o; }
  const u = nowyRuchStroju(); g.userData.ruchStroju = u; g.updateMatrixWorld(true); return { g, cialo, gora, kosci, u, p: { g, rig: { kosci } } as never };
}
export function sprawdzRuchStroju(ok: (w: boolean, opis: string) => void): void {
  const pn = performance.now; let t = 1000; performance.now = () => t;
  const idz = (o: ReturnType<typeof osoba>, s: number, co: (x: number) => void, kazda?: () => void) => { for (let i = 0; i <= s * 60; i++) { co(i / 60); o.g.updateMatrixWorld(true); krokStroju(o.p); kazda?.(); t += 1000 / 60; } };
  try {
    { const o = osoba(); idz(o, 1, () => {}); const w = [...o.u.a.value.toArray().slice(0, 1), o.u.a.value.z, ...o.u.c.value.toArray(), ...o.u.n.value.toArray(), o.u.r.value.y]; ok(Math.max(...w.map(Math.abs)) < 1e-3, `stoi prosto: strój nieruchomy (${Math.max(...w.map(Math.abs)).toFixed(4)})`); }
    for (const zn of [1, -1]) { const o = osoba(); idz(o, 0.6, (x) => { o.gora.rotation.y = -zn * 0.45 * Math.min(1, x / 0.15); }); ok(o.u.a.value.w * zn > 0.5, `skręt barków w ${zn > 0 ? "prawo" : "lewo"}: znak i siła (${o.u.a.value.w.toFixed(2)})`); }
    { const o = osoba(); let mn = 9, mx = -9; idz(o, 1.5, (x) => { o.g.position.y = x < 0.5 ? 4.9 * x * (0.5 - x) * 1.2 : 0; }, () => { mn = Math.min(mn, o.u.c.value.y); mx = Math.max(mx, o.u.c.value.y); }); ok(mx > 0.008 && mx <= 0.06 && mn < 0 && mn >= -0.03, `wyskok: tkanina podlatuje ${(mx * 100).toFixed(1)} cm i opada ${(mn * 100).toFixed(1)} cm`); ok(Math.abs(o.u.c.value.y) < 0.002, "po lądowaniu uspokaja się w sekundę"); }
    { const o = osoba(); o.cialo.rotation.x = -Math.PI / 2; o.cialo.position.y = 0.7; idz(o, 1, () => {}); const c = o.u.c.value; ok(c.y < -0.008 && Math.abs(c.x) < 0.004 && Math.abs(c.z) < 0.004, `leży: tkanina zwisa do ziemi (${c.y.toFixed(3)} m), nie do stóp`); }
    { const o = osoba(); o.cialo.rotation.x = Math.PI; o.cialo.position.y = 2.6; idz(o, 1, () => {}); ok(o.u.c.value.y < -0.015, `głową w dół: koszulka zsuwa się do barków (${o.u.c.value.y.toFixed(3)} m)`); }
    { const o = osoba(); let mx = 0; idz(o, 1, (x) => { o.g.rotation.y = x * 6; }, () => { mx = Math.max(mx, Math.abs(o.u.c.value.w)); }); ok(mx > 0.005 && mx <= 0.03 && o.u.c.value.w < 0, `obrót: dół koszulki zostaje w tyle (${(mx * 100).toFixed(1)} cm)`); }
    { const o = osoba(); idz(o, 0.5, (x) => { o.g.position.z = x * 8; }); ok(o.u.a.value.z < -0.004 && o.u.w.value.y < -0.9, `bieg: materiał i pęd powietrza do tyłu (${o.u.a.value.z.toFixed(3)} m)`); o.g.position.x = 40; idz(o, 0.02, () => {}); ok(Math.hypot(o.u.a.value.x, o.u.a.value.z) < 0.01, "cięcie obrazu: bez szarpnięcia"); ok(Object.values(o.u).every((v) => [v.value].flatMap((w) => (typeof w === "number" ? w : w.toArray())).every(Number.isFinite)), "liczby skończone"); }
    { const sila = (mokro: number, pot: number) => { const o = osoba(); (o.p as { rig: { stroj?: unknown } }).rig.stroj = { kosz: { userData: { tkanina: { mokro: { value: mokro }, pot: { value: pot } } } } }; idz(o, 0.5, (x) => { o.g.position.z = x * 7; }); return [Math.abs(o.u.a.value.z), o.u.w.value.z]; }, s = sila(0, 0), p = sila(0, 1), m = sila(1, 0); ok(s[0] > p[0] && p[0] > m[0] && s[1] === 0 && p[1] > 0.3 && m[1] === 1, `materiał: suchy rusza się najmocniej, spocony mniej, mokry najmniej (${[s, p, m].map((x) => (x[0] * 100).toFixed(1)).join(" / ")} cm)`); }
    { const o = osoba(); const q = (n: number, w: (p: never) => void) => { for (let i = 0; i < n; i++) { o.g.position.z += 0.13; o.g.updateMatrixWorld(true); w(o.p); t += 1000 / 60; } }; q(30, krokStrojuPodglad); ok(o.u.a.value.z < -0.004, "poza meczem strój też się rusza"); krokStroju(o.p); const z = o.u.a.value.z; t += 50; krokStrojuPodglad(o.p); ok(o.u.a.value.z === z, "w meczu jeden krok na klatkę"); }
  } finally { performance.now = pn; }
  // shader: fałdy w obu częściach i zamknięte na plecach (całkowite wielokrotności kąta)
  const sh = { uniforms: {} as Record<string, unknown>, vertexShader: "#include <skinning_vertex>", fragmentShader: "#include <clearcoat_normal_fragment_begin>\n#include <emissivemap_fragment>" }, m = new THREE.MeshStandardMaterial(); ruchStroju(m, "koszulka", nowyRuchStroju()); m.onBeforeCompile(sh as never, undefined as never);
  ok(sh.vertexShader.includes("strH(position)") && sh.fragmentShader.includes("strH(vStr)"), "te same fałdy w bryle i w świetle"); ok(["uStrA", "uStrN", "uStrR", "uStrC", "uStrW", "uStrP"].every((n) => n in sh.uniforms), "wszystkie wartości podane do shadera");
  const kat = [...FALDY_RUCHU.matchAll(/([\d.]+) \* k\b/g)].map((q) => Number(q[1])); ok(kat.length >= 4 && kat.every((q) => Number.isInteger(q)), `fałdy bez szwu na plecach (${kat.join(", ")})`);
  const tresc = (f: string) => fs.readFileSync(f, "utf8").replace(/^import type .*$/m, ""); ok(tresc("src/ui/mecz2/silnik/obraz/ruchStroju.ts") === tresc("public3d/mecz3d-nowy/silnik/obraz/ruchStroju.ts"), "obie kopie ruchu stroju takie same");
}
if (/test_ruchStroju/.test(process.argv[1] ?? "")) { let n = 0, z = 0; sprawdzRuchStroju((w, o) => { n++; if (!w) { z++; process.exitCode = 1; } console.log(w ? "✓" : "✗", o); }); console.log(`ruch stroju: ${n - z} dobrze, ${z} źle`); }
