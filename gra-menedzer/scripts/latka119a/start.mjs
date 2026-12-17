#!/usr/bin/env node
// Pomiar czasu startu jak na iPhonie (łatka 1.19, punkt 35): Playwright (Chromium) z profilem iPhone 13 (ekran, DPR, dotyk,
// user agent) i spowolnionym procesorem (CDP, domyślnie 4× i 6×), gotowy folder strony (scripts/build-strona.mjs).
//  • zimny start — pierwsze otwarcie (bez service workera i pamięci): czas do menu głównego („Nowa kariera” w DOM),
//  • ciepły start — kolejne otwarcie z zainstalowanym service workerem (pliki z pamięci): to, co gracz widzi codziennie,
//  • czas skryptów (CDP Performance: ScriptDuration) i najdłuższe zadanie do pokazania menu,
//  • gotowość pierwszego przycisku: dotknięcie „Nowa kariera” → ekran kreatora (kod ekranu pobierany w tle po menu).
//   node scripts/latka119a/start.mjs --strona <folder strony> [--cpu 4,6] [--powtorz 3] [--json wynik.json] [--etykieta po]
import fs from "node:fs"; import path from "node:path";
import { serwer, playwright } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const STRONA = path.resolve(arg("--strona", "../strona"));
const CPU = arg("--cpu", "4,6").split(",").map(Number), N = +arg("--powtorz", 3);
const { chromium, devices } = playwright();
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const med = (t) => { const s = [...t].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

const INIT = () => {
  const W = (window.__wyd = { dlugie: [] });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) W.dlugie.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch { /* */ }
};

async function jedenStart(b, url, cpu, cieply) {
  const tel = devices["iPhone 13"];
  const ctx = await b.newContext({ viewport: tel.viewport, deviceScaleFactor: tel.deviceScaleFactor, isMobile: true, hasTouch: true, userAgent: tel.userAgent, serviceWorkers: "allow" });
  let p = await ctx.newPage(); p.on("dialog", (d) => d.dismiss());
  if (cieply) { // pierwsze otwarcie bez spowolnienia: instalacja service workera, potem nowa karta
    await p.goto(url); await p.waitForFunction(() => (document.body?.textContent || "").includes("Nowa kariera"), null, { timeout: 180000 });
    await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 180000 }).catch(() => {});
    await czekaj(4000); await p.close(); p = await ctx.newPage(); p.on("dialog", (d) => d.dismiss());
  }
  await p.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu }); await cdp.send("Performance.enable");
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "commit" });
  const menu = await p.waitForFunction(() => ((document.body?.textContent || "").includes("Nowa kariera") ? performance.now() : false), null, { polling: "raf", timeout: 300000 }).then((h) => h.jsonValue());
  const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));
  const dl = await p.evaluate((t) => window.__wyd.dlugie.filter((x) => x[0] <= t), menu);
  // pierwszy przycisk: chwila po menu (jak gracz), dotknięcie „Nowa kariera” → kreator
  await czekaj(2500);
  const t1 = await p.evaluate(() => performance.now());
  await p.getByText("Nowa kariera").first().click({ timeout: 60000 });
  const kreator = await p.waitForFunction(() => ((document.body?.textContent || "").match(/Śląskie|Wybierz|województw/i) ? performance.now() : false), null, { polling: "raf", timeout: 120000 }).then((h) => h.jsonValue()).catch(() => null);
  await ctx.close();
  return { menu_ms: Math.round(menu), sciana_ms: Date.now() - t0, skrypty_ms: Math.round((m.ScriptDuration || 0) * 1000), zadania_ms: Math.round((m.TaskDuration || 0) * 1000),
    najdluzsze_ms: Math.round(Math.max(0, ...dl.map((x) => x[1]))), przycisk_ms: kreator == null ? null : Math.round(kreator - t1) };
}

const { url, zamknij } = await serwer(STRONA);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wynik = { strona: STRONA, etykieta: arg("--etykieta", "pomiar"), data: new Date().toISOString(), pomiary: {} };
for (const cpu of CPU) for (const cieply of [false, true]) {
  const k = `cpu${cpu}_${cieply ? "cieply" : "zimny"}`; const t = [];
  for (let i = 0; i < N; i++) { const r = await jedenStart(b, url, cpu, cieply); t.push(r); console.log(`${k} #${i + 1}:`, JSON.stringify(r)); }
  wynik.pomiary[k] = Object.fromEntries(Object.keys(t[0]).map((x) => [x, med(t.map((r) => r[x]).filter((v) => v != null))]));
  console.log(`${k} (mediana):`, JSON.stringify(wynik.pomiary[k]));
}
await b.close(); await zamknij?.();
if (arg("--json")) fs.writeFileSync(arg("--json"), JSON.stringify(wynik, null, 2));

