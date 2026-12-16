#!/usr/bin/env node
// TRYBY WSPÓLNEGO SILNIKA RUCHU (łatka 1.7) — ten sam mecz 3D w dwóch trybach, jak w karierze menedżera i karierze zawodnika:
//   • menedżer: nikt nie jest śledzony, wszyscy biegają do celów z symulacji, szkielety wg LOD;
//   • zawodnik: wybrany zawodnik śledzony (ruch3d/sledzenie), gracz podaje mu cel ruchu (sterowanieZewnetrzne) — zawodnik
//     dobiega tą samą fizyką biegu, kamera „Kamera zawodnika” trzyma się jego, szkielet ma pełną jakość (priorytet);
//     po oddaniu sterowania zawodnik wraca do gry z symulacji.
// Wynik: <wyjście>/tryby.json, zrzuty tryb_menedzer.png i tryb_zawodnik.png; kod 1 przy niespełnionym warunku.
//   node scripts/studio-meczu/tryby.mjs --strona <build> [--wyjscie <kat>]
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer, szybkiMecz } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/tryby"))); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...PROFILE.desktop.kontekst, viewport: { width: 960, height: 540 }, locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
await p.goto(srv.url, { timeout: 180000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, jakosc: 1 })); });
await p.reload({ timeout: 180000 });
if (!(await szybkiMecz(p, { log }))) { log("brak sceny"); process.exit(2); }
const plotno = () => p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
await plotno(); await p.waitForTimeout(800);
const ruchMeczu = () => p.evaluate(() => window.__studio?.ruch?.()?.p ?? []);
for (let i = 0; i < 6; i++) {
  await p.getByText("1×").first().click({ timeout: 15000 }).catch(() => log("  ⚠ brak 1×")); await plotno();
  const a = await ruchMeczu(); await p.waitForTimeout(4000); const b2 = await ruchMeczu();
  if (a.reduce((s, q, j) => { const d = b2[j] ? Math.hypot(q[0] - b2[j][0], q[1] - b2[j][1]) : 0; return s + (d > 0.3 && d < 8 ? d : 0); }, 0) > 3) break;
  log("  ⚠ mecz stoi — ponawiam 1×");
}
const st = (id) => p.evaluate((id) => window.__studio.sledzenie.stan(id), id);
const wynik = { bledy, warunki: [] }; let zle = 0;
const ok = (w, opis, x) => { wynik.warunki.push({ ok: !!w, opis, x }); log(`${w ? "OK  " : "BŁĄD"} ${opis}${x !== undefined ? " — " + JSON.stringify(x) : ""}`); if (!w) zle++; };
if (!(await p.evaluate(() => !!window.__studio?.sledzenie))) { log("brak __studio.sledzenie — stary build?"); process.exit(2); }
const ids = await p.evaluate(() => window.__studio.sledzenie.zawodnicy()); const id = ids[Math.min(4, ids.length - 1)];
// —— tryb menedżera
await p.evaluate(() => window.__studio.sledzenie.ustaw(null));
await p.waitForTimeout(3000); await plotno();
const m0 = await st(id); await p.waitForTimeout(3000); const m1 = await st(id);
ok(m0 && m1 && !m1.priorytet, "menedżer: nikt nie śledzony (szkielet wg LOD)", m1?.priorytet);
ok(m0 && m1 && (m0.x !== m1.x || m0.z !== m1.z), "menedżer: zawodnik gra z symulacji (ruch)", m1 && [+(m1.x - m0.x).toFixed(2), +(m1.z - m0.z).toFixed(2)]);
fs.writeFileSync(path.join(WY, "tryb_menedzer.png"), await p.locator("canvas").first().screenshot());
// —— tryb zawodnika: śledzony, kamera zawodnika, cel od gracza 12 m w stronę środka boiska
await p.evaluate((id) => window.__studio.sledzenie.ustaw(id), id);
await p.getByText("Kamera zawodnika").first().click({ timeout: 15000 }).catch(() => log("  ⚠ brak przycisku kamery zawodnika")); await plotno();
const z0 = await st(id); const cx = z0.x - Math.sign(z0.x || 1) * Math.min(12, Math.abs(z0.x)), cz = z0.z * 0.5;
await p.evaluate(([id, x, z]) => window.__studio.sledzenie.steruj(id, x, z), [id, cx, cz]);
let z1 = z0, t0 = Date.now();
while (Date.now() - t0 < 60000) { await p.waitForTimeout(1500); z1 = await st(id); if (Math.hypot(z1.x - cx, z1.z - cz) < 1.2 && z1.v < 0.3) break; }
ok(Math.hypot(z1.x - cx, z1.z - cz) < 1.5, "zawodnik: dobiega do celu gracza [m]", +Math.hypot(z1.x - cx, z1.z - cz).toFixed(2));
ok(z1.priorytet, "zawodnik: śledzony ma pełną jakość szkieletu (priorytet)");
await p.waitForTimeout(2500); z1 = await st(id);
ok(Math.hypot(z1.kamera[0] - z1.x, z1.kamera[1] - z1.z) < 8, "zawodnik: kamera zawodnika tuż za śledzonym (odległość w poziomie [m])", +Math.hypot(z1.kamera[0] - z1.x, z1.kamera[1] - z1.z).toFixed(2));
fs.writeFileSync(path.join(WY, "tryb_zawodnik.png"), await p.locator("canvas").first().screenshot());
// —— oddanie sterowania: z powrotem symulacja
await p.evaluate((id) => { window.__studio.sledzenie.steruj(id, null); window.__studio.sledzenie.ustaw(null); }, id);
await p.waitForTimeout(4000); const k1 = await st(id);
ok(!k1.priorytet, "po oddaniu: zawodnik znów zwykły (bez priorytetu)");
ok(bledy.length === 0, "bez błędów strony", bledy.slice(0, 3));
fs.writeFileSync(path.join(WY, "tryby.json"), JSON.stringify({ data: new Date().toISOString(), strona: STRONA, zawodnik: id, ...wynik }, null, 1));
await b.close(); srv.zamknij();
log(zle ? `BŁĘDY: ${zle}` : "tryby OK", WY);
process.exit(zle ? 1 : 0);
