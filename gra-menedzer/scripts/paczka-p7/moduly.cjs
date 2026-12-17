// Punkt 35 — koszt wykonania modułów paczki przy starcie (do pierwszego interaktywnego menu): owija fabryki modułów Metro (__d)
// i mierzy czas WŁASNY każdej (bez zagnieżdżonych require). Pokazuje najdroższe moduły z początkiem ich kodu (do rozpoznania źródła).
// Użycie: node scripts/paczka-p7/moduly.cjs <katalog_strony> [--cpu 4] [--top 40]
const http = require("http"), fs = require("fs"), path = require("path");
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const KAT = path.resolve(args[0]); const CPU = Number(opt("--cpu", 4)), TOP = Number(opt("--top", 40));
const serwer = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split("?")[0]); const p = path.join(KAT, u.endsWith("/") ? u + "index.html" : u); if (!p.startsWith(KAT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { "Content-Type": p.endsWith(".js") ? "application/javascript" : p.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }); res.end(fs.readFileSync(p)); });
(async () => {
  await new Promise((ok) => serwer.listen(0, "127.0.0.1", ok));
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    const czas = new Map(); const stos = []; window.__dzModuly = czas;
    let d; Object.defineProperty(globalThis, "__d", { configurable: true, get: () => d, set: (orig) => { d = function (fab, id, mapa) { const w = function (...a) { const t = performance.now(); stos.push(0); try { return fab.apply(this, a); } finally { const cal = performance.now() - t; const zag = stos.pop(); if (stos.length) stos[stos.length - 1] += cal; const r = czas.get(id) || { wl: 0, kod: String(fab).slice(0, 220), t0: t }; r.wl += cal - zag; czas.set(id, r); } }; return orig.call(this, w, id, mapa); }; } });
  });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await p.goto(`http://127.0.0.1:${serwer.address().port}/`);
  await p.waitForFunction(() => /Nowa kariera/.test(document.body.innerText), null, { timeout: 300000 });
  const tMenu = await p.evaluate(() => performance.now());
  await p.waitForTimeout(8000);
  const w = await p.evaluate((tMenu) => [...window.__dzModuly].map(([id, r]) => ({ id, ms: Math.round(r.wl), przedMenu: r.t0 < tMenu, kod: r.kod })), tMenu);
  const suma = (f) => Math.round(w.filter(f).reduce((s, x) => s + x.ms, 0));
  console.log(`menu po ${Math.round(tMenu)} ms; modułów ${w.length} (przed menu ${w.filter((x) => x.przedMenu).length}); czas własny modułów: przed menu ${suma((x) => x.przedMenu)} ms, po menu ${suma((x) => !x.przedMenu)} ms`);
  const kat = (x) => /uri:"\.\/assets\//.test(x.kod) ? "obrazy (moduły assetów)" : /react-dom|react-native-web|@license/.test(x.kod) ? "React / RN-web" : /Object\.defineProperty\(\w+,"[A-Z_0-9]+"/.test(x.kod) ? "dane (stałe WIELKIMI)" : "kod gry i bibliotek";
  const kats = {}; for (const x of w.filter((x) => x.przedMenu)) { const k = kat(x); kats[k] = kats[k] || [0, 0]; kats[k][0] += x.ms; kats[k][1]++; }
  console.log("przed menu wg rodzaju:", Object.entries(kats).map(([k, [ms, n]]) => `${k}: ${Math.round(ms)} ms / ${n} modułów`).join(" · "));
  for (const x of w.sort((a, b) => b.ms - a.ms).slice(0, TOP)) console.log(`${String(x.ms).padStart(6)} ms ${x.przedMenu ? "PRZED" : "po   "} #${x.id}  ${x.kod.replace(/\s+/g, " ").slice(0, 170)}`);
  await b.close(); serwer.close(); process.exit(0);
})();
