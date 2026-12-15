// Tester silnika ruchu 1.7 (src/ui/three/ruch3d/sterowanie.ts) — bez przeglądarki: fizyka biegu zawodnika między celami z symulacji.
//   npx tsx scripts/silnik-ruchu/tester.ts
// Sprawdza: strefę martwą (drobne korekty celu nie wprawiają w ruch), dobieg bez przestrzelenia i bez pełzania, granice
// przyspieszenia/hamowania (człowiek ~6–9 m/s²), promień skrętu w sprincie, prędkość kątową ciała, bieg tyłem przodem do piłki
// bez migotania trybu, niezależność od kroku czasu (30 i 60 kl./s).
import { krokRuchu, kierunekLokalny, nowyStanRuchu, obrotCiala, type OpcjeRuchu } from "../../src/ui/three/ruch3d/sterowanie";

let bledy = 0;
const ok = (w: boolean, opis: string, x?: unknown) => { console.log(`${w ? "OK  " : "BŁĄD"} ${opis}${x !== undefined ? ` — ${typeof x === "number" ? x.toFixed(3) : JSON.stringify(x)}` : ""}`); if (!w) bledy++; };

/** Symulacja: zawodnik w (x,z) biegnie do celu (funkcja czasu), patrzy na piłkę w `pilka`. */
function symuluj(cel: (t: number) => [number, number], T: number, dt: number, o: Partial<OpcjeRuchu> = {}, pilka: [number, number] = [0, 30]) {
  const s = nowyStanRuchu(0); let x = 0, z = 0, vpx = 0, vpz = 0, maxA = 0, maxV = 0, maxOm = 0, droga = 0, zmianyTrybu = 0, tryb = 1;
  const slad: { t: number; x: number; z: number; v: number; kat: number; patrzy: number }[] = [];
  for (let t = 0; t < T; t += dt) {
    const [cx, cz] = cel(t);
    const op: OpcjeRuchu = { vmax: 8, patrz: Math.atan2(pilka[0] - x, pilka[1] - z), tylem: true, ...o };
    const d = krokRuchu(s, cx - x, cz - z, dt, op); x += d.x; z += d.z; droga += Math.hypot(d.x, d.z);
    const om = obrotCiala(s, dt, op);
    const a = Math.hypot(s.vx - vpx, s.vz - vpz) / dt; vpx = s.vx; vpz = s.vz;
    if (t > dt) maxA = Math.max(maxA, a); maxV = Math.max(maxV, Math.hypot(s.vx, s.vz)); maxOm = Math.max(maxOm, Math.abs(om));
    const tr = s.patrzy > 0.5 ? 1 : 0; if (tr !== tryb) { zmianyTrybu++; tryb = tr; }
    slad.push({ t, x, z, v: Math.hypot(s.vx, s.vz), kat: s.kat, patrzy: s.patrzy });
  }
  return { s, x, z, maxA, maxV, maxOm, droga, zmianyTrybu, slad };
}

// 1. strefa martwa: blok przesuwa cel o 0,3 m tam i z powrotem — zawodnik stoi (dawniej pełzał 0,2–0,5 m/s)
{ const r = symuluj((t) => [Math.sin(t * 0.8) * 0.3, 0], 10, 1 / 30); ok(r.droga < 0.05, "drobne korekty celu (±0,3 m) nie wprawiają w ruch, droga [m]", r.droga); }
// 2. dobieg 20 m: bez przestrzelenia, zatrzymanie blisko celu, czas realny (sprint ~3–4 s), przyspieszenie ludzkie
for (const fps of [30, 60]) {
  const r = symuluj(() => [0, 20], 6, 1 / fps);
  ok(Math.abs(r.z - 20) < 0.15 && r.z <= 20.02, `dobieg 20 m (${fps} kl./s): staje przy celu, pozycja`, r.z);
  ok(r.s.ruch === false && Math.hypot(r.s.vx, r.s.vz) < 0.05, `dobieg 20 m (${fps} kl./s): stoi po dobiegu, v`, Math.hypot(r.s.vx, r.s.vz));
  const t20 = r.slad.find((p) => p.z > 19.5)?.t ?? 99; ok(t20 > 2.6 && t20 < 4.6, `czas dobiegu 20 m (${fps} kl./s) [s]`, t20);
  ok(r.maxA < 9.5, `maks. przyspieszenie/hamowanie (${fps} kl./s) [m/s²]`, r.maxA);
}
// 3. wolne dojście 1,5 m: krótki trucht, bez pełzania (koniec ruchu w < 2 s)
{ const r = symuluj(() => [0, 1.5], 4, 1 / 30); const tStop = r.slad.find((p) => p.t > 0.3 && p.v < 0.05)?.t ?? 99; ok(tStop < 2.2, "dojście 1,5 m kończy się zdecydowanie [s]", tStop); }
// 4. zawrócenie w sprincie: cel nagle za plecami — hamowanie i łuk, bez skoku prędkości
{ const r = symuluj((t) => (t < 3 ? [0, 60] : [0, -20]), 7, 1 / 30); ok(r.maxA < 9.5, "zawrócenie w sprincie: przyspieszenie [m/s²]", r.maxA); ok(r.maxV <= 8.01, "prędkość ≤ vmax", r.maxV); }
// 5. skręt 90° w sprincie: przyspieszenie dośrodkowe v²/R ≤ ~8 m/s² (sprinter nie skręca w miejscu — hamuje i skręca łukiem)
{ const r = symuluj((t) => (t < 2.5 ? [0, 100] : [100, 12]), 5, 1 / 30);
  const sl = r.slad.filter((p) => p.t > 2.4 && p.t < 4); let maxAc = 0;
  for (let i = 1; i < sl.length - 1; i++) { const a = sl[i - 1], b = sl[i], c = sl[i + 1]; const k1 = Math.atan2(b.x - a.x, b.z - a.z), k2 = Math.atan2(c.x - b.x, c.z - b.z); const dk = Math.abs(Math.atan2(Math.sin(k2 - k1), Math.cos(k2 - k1))); const ds = Math.hypot(c.x - b.x, c.z - b.z); if (dk > 1e-4 && ds > 0.05) maxAc = Math.max(maxAc, b.v * b.v / (ds / dk)); }
  ok(maxAc < 8.5, "skręt 90° w sprincie: maks. przyspieszenie dośrodkowe [m/s²]", maxAc); }
// 6. prędkość kątowa ciała: stojący obraca się do piłki ≤ 7,5 rad/s, bez przestrzelenia
{ const s = nowyStanRuchu(0); let maxOm = 0, prz = 0; for (let i = 0; i < 90; i++) { const om = obrotCiala(s, 1 / 30, { vmax: 8, patrz: 2.5 }); maxOm = Math.max(maxOm, Math.abs(om)); prz = Math.max(prz, s.kat - 2.5); }
  ok(maxOm <= 7.51, "obrót w miejscu: maks. prędkość kątowa [rad/s]", maxOm); ok(prz < 0.05, "obrót bez przestrzelenia [rad]", prz); ok(Math.abs(s.kat - 2.5) < 0.01, "obrót dochodzi do celu", s.kat); }
// 7. obrońca cofa się (piłka przed nim, cel za plecami) — bieg tyłem przodem do piłki, tryb bez migotania
{ const r = symuluj((t) => [Math.sin(t * 1.7) * 0.4, -1 - t * 2.2], 4, 1 / 30, {}, [0, 25]);
  const k = kierunekLokalny(r.s); ok(r.s.patrzy > 0.9 && k.przod < -0.5, "cofanie: przodem do piłki, ruch do tyłu (przód)", k.przod); ok(r.zmianyTrybu <= 1, "cofanie: tryb ciała bez migotania (zmiany)", r.zmianyTrybu); }
// 8. sprint do przodu z piłką za plecami: przodem do kierunku biegu
{ const r = symuluj(() => [0, 40], 3, 1 / 30, {}, [0, -20]); ok(r.s.patrzy < 0.1 && kierunekLokalny(r.s).przod > 0.95, "sprint od piłki: przodem do biegu", r.s.patrzy); }
// 9. bezwładność: ciężki zawodnik rozpędza się wolniej
{ const a = symuluj(() => [0, 30], 1.2, 1 / 30), b = symuluj(() => [0, 30], 1.2, 1 / 30, { bezwl: 1.5 }); ok(b.z < a.z * 0.9, "ciężki (bezwł. 1,5) wolniej rusza: droga po 1,2 s [m]", b.z); }
// 10. akcja nogą w biegu (podanie): ciało zwalnia do ~1,6 m/s w < 0,45 s (bez „łyżew” pod stojącym klipem), hamowanie ≤ 14 m/s²
{ const s0 = nowyStanRuchu(0); s0.vz = 7; s0.ruch = true; let t = 0, z = 0;
  for (; t < 1; t += 1 / 30) { const d = krokRuchu(s0, 0, 40 - z, 1 / 30, { vmax: 8, patrz: 0, akcja: 1.6 }); z += d.z; if (Math.hypot(s0.vx, s0.vz) <= 1.65) break; }
  ok(t < 0.45, "podanie w biegu: zwolnienie 7 → 1,6 m/s [s]", t); }
// 11. pauza (dt = 0): brak ruchu
{ const s = nowyStanRuchu(0); s.vx = 3; const d = krokRuchu(s, 0, 10, 0, { vmax: 8, patrz: 0 }); ok(d.x === 0 && d.z === 0, "pauza: bez przesunięcia"); }

console.log(bledy ? `\n${bledy} błędów` : "\nwszystko OK");
process.exit(bledy ? 1 : 0);
