#!/usr/bin/env node
// KLATKI RUCHU (łatka 1.7) — sekwencje kolejnych klatek meczu w stałym kroku czasu sceny (domyślnie 1/30 s), do oceny
// płynności animacji „przed/po” i do wideo. Kamera z przycisków meczu (Kamera zawodnika, Zbliżenie, TV); każda klatka to
// render z pętli meczu (__studio.zrzut), więc programowy render (SwiftShader) nie zmienia tempa: scena idzie krok po kroku.
//   node scripts/studio-meczu/klatki.mjs --strona <build> --wyjscie <katalog> [--klatek 90] [--dt 0.0333] [--kamery zawodnik,blisko,tv] [--wideo] [--cieszynka 1]
// Wynik: <wyjście>/<kamera>/k_000.png…, arkusz <kamera>.png (co 6. klatka) i — z --wideo — <kamera>.mp4 (ffmpeg, 30 kl./s).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer, szybkiMecz } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/klatki"))); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const N = +arg("--klatek", 90), DT = +arg("--dt", 1 / 30), KAM = arg("--kamery", "zawodnik,blisko,tv").split(","), WIDEO = process.argv.includes("--wideo");
const PR = arg("--profil", "desktop"), CIESZ = arg("--cieszynka", null) == null ? null : +arg("--cieszynka", "1"); // --cieszynka N: przed nagraniem gol i cieszynka typu N (__studio.cieszynka)
const PRZYCISK = { zawodnik: "Kamera zawodnika", blisko: "Zbliżenie", tv: "📺 TV", bramka: "Zza bramki" };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...PROFILE[PR].kontekst, viewport: { width: 960, height: 540 }, locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
// czas wirtualny: po włączeniu (__wirtualny = true) requestAnimationFrame i performance.now są sterowane z testu — każda klatka
// to dokładnie `dt` czasu sceny i animacji (render programowy nie gubi ani nie dubluje kroków)
await p.addInitScript(() => {
  const oR = window.requestAnimationFrame.bind(window), oNow = performance.now.bind(performance), q = []; let t = null;
  performance.now = () => (t == null ? oNow() : t);
  window.requestAnimationFrame = (cb) => (window.__wirtualny ? (q.push(cb), q.length) : oR(cb));
  window.__krok = (ms) => { t = (t ?? oNow()) + ms; for (const cb of q.splice(0)) { try { cb(t); } catch (e) { console.error(e); } } };
});
await p.goto(srv.url, { timeout: 180000 });
await p.evaluate((dt) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, dtMaks: dt, jakosc: 2 })); }, DT);
await p.reload({ timeout: 180000 });
const ok = await szybkiMecz(p, { log });
if (!ok) { log("brak sceny"); process.exit(2); }
// płótno meczu w widoku (IntersectionObserver: poza ekranem scena nie rysuje), mecz w tempie 1× (start jest pauzą)
await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); await p.waitForTimeout(800);
// obciążona maszyna: przycisk tempa bywa gotowy później, a pierwszy klik potrafi nie ruszyć meczu — sprawdzamy, czy zawodnicy się ruszają
const ruchMeczu = () => p.evaluate(() => window.__studio?.ruch?.()?.p ?? []);
for (let i = 0; i < 6; i++) {
  await p.getByText("1×").first().click({ timeout: 15000 }).catch(() => log("  ⚠ brak przycisku 1×"));
  await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
  const a = await ruchMeczu(); await p.waitForTimeout(4000); const b2 = await ruchMeczu();
  const ruch = a.reduce((s, q, j) => { const d = b2[j] ? Math.hypot(q[0] - b2[j][0], q[1] - b2[j][1]) : 0; return s + (d > 0.3 && d < 8 ? d : 0); }, 0);
  if (ruch > 3) { log(`  mecz w toku (ruch zawodników ${ruch.toFixed(1)} m / 4 s)`); break; }
  log("  ⚠ mecz stoi — ponawiam 1×");
}
await p.waitForTimeout(6000);
await p.evaluate(() => { window.__wirtualny = true; });
await p.waitForTimeout(500);
// jedna klatka: krok czasu i render (pauza/przerwa rysuje co 3. klatkę — wtedy kolejne kroki aż do renderu, maks. 6)
const zrzut = () => p.evaluate(async (ms) => { let w = null; window.__studio.zrzut().then((u) => { w = u; });
  for (let i = 0; i < 6 && w === null; i++) { window.__krok(ms); await new Promise((r) => setTimeout(r, 0)); } return w ?? ""; }, DT * 1000);
// klik w przycisk kamery: na chwilę zwykły czas (Playwright czeka na stabilne klatki rAF), potem znów czas wirtualny
const klik = async (t) => {
  await p.evaluate(() => { window.__wirtualny = false; window.__krok(0); });
  const ok = await p.getByText(t).first().click({ timeout: 15000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(300); await p.evaluate(() => { document.querySelector("canvas")?.scrollIntoView({ block: "start" }); window.__wirtualny = true; }); await p.waitForTimeout(300); return ok;
};
for (const k of KAM) {
  if (!(await klik(PRZYCISK[k] ?? k))) log("  brak przycisku", k);
  if (CIESZ != null) { const kto = await p.evaluate((t) => window.__studio?.cieszynka?.(t, "brak", true) ?? null, CIESZ); log(`  cieszynka ${CIESZ}: ${kto ?? "—"}`); }
  for (let i = 0; i < (CIESZ != null ? 4 : 20); i++) await zrzut(); // kamera dojeżdża
  const kat = path.join(WY, k); fs.mkdirSync(kat, { recursive: true });
  for (let i = 0; i < N; i++) {
    const url = await zrzut();
    if (typeof url === "string" && url.startsWith("data:image/png")) fs.writeFileSync(path.join(kat, `k_${String(i).padStart(3, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
  log(`  ${k}: ${N} klatek`);
  try { // arkusz co 6. klatki (PIL) i wideo (ffmpeg)
    execFileSync("python3", ["-I", "-c", `import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/k_*.png'))[::6][:15]
im=[Image.open(x).resize((480,270)) for x in f]
W=Image.new('RGB',(480*5,270*((len(im)+4)//5)))
for i,x in enumerate(im): W.paste(x,((i%5)*480,(i//5)*270))
W.save(sys.argv[2])`, kat, path.join(WY, `${k}.png`)]);
    if (WIDEO) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(kat, "k_%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", path.join(WY, `${k}.mp4`)]);
  } catch (e) { log("  arkusz/wideo:", String(e).slice(0, 160)); }
}
fs.writeFileSync(path.join(WY, "klatki.json"), JSON.stringify({ data: new Date().toISOString(), strona: STRONA, dt: DT, klatek: N, kamery: KAM, bledy }, null, 1));
await b.close(); srv.zamknij();
log("wynik:", WY, bledy.length ? `błędy: ${bledy.join(" | ")}` : "");
