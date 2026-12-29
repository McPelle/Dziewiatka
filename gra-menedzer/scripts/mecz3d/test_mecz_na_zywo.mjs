// Test przepływu meczu na żywo z nową sceną (sesja 4): przedmecz → plansze TV → start → minuty z MeczNaZywo.krok (silnik z zewnątrz).
// node scripts/mecz3d/test_mecz_na_zywo.mjs  (okno iPhone pionowo 440×956 → układ obrócony do poziomu)
// Zrzuty etapów nowego meczu 3D (sesja 4): harness.tsx (esbuild) + Chromium (Playwright, SwiftShader).
//   node scripts/mecz3d/zrzuty.mjs [--etap B] [--wyj scripts/regresja/zrzuty_sesja4]
// Każdy zrzut: 1600×1600 JPG (okno 800×800 przy DPR 2), plus sekwencja klatek jako jeden arkusz JPG (< 1 MB).
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ETAP = arg("--etap", "B"), WYJ = path.resolve(GRA, arg("--wyj", "scripts/regresja/zrzuty_sesja4"));
fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", "mecz3d-harness-nz"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness_na_zywo.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: true, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright(); const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const UA = process.env.ANDROID ? "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" : "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const c = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, userAgent: UA, hasTouch: true }); const p = await c.newPage();
if (process.env.STARA) await p.addInitScript(() => { localStorage.setItem("dz_scena_meczu", "stara"); });
if (process.env.NOC) await p.addInitScript(() => { localStorage.setItem("dz_zrzuty_warunki", JSON.stringify({ pogoda: "slonce", noc: true })); });
const bl = []; p.on("pageerror", (e) => bl.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bl.push(m.text().slice(0, 300)); });
await p.addInitScript(() => { window.__dlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dlugie.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch { /* */ } });
// DLAW=4: dławienie CPU jak telefon (bramka scen); ODPRAWA_MS: ile gracz siedzi na ekranie przedmeczowym przed GRAJ
if (process.env.FAZY) await p.addInitScript(() => { window.__diagStartu = true; });
const cdp = await c.newCDPSession(p); if (process.env.DLAW) await cdp.send("Emulation.setCPUThrottlingRate", { rate: +process.env.DLAW });
await p.goto(URL0); await p.waitForTimeout(+(process.env.ODPRAWA_MS || 15000));
console.log("przed GRAJ: scena zbudowana za kurtyną:", JSON.stringify(await p.evaluate(() => window.__startSceny ?? null)));
if (process.env.PROFIL) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); }
let tGraj = await p.evaluate(() => performance.now());
await p.getByText("Zasymuluj przedmecz", { exact: false }).first().click();
// 2.1.25: po odprawie ekran „▶ Rozpocznij mecz” (przedmecz 3D stoi do startu) — GRAJ to stuknięcie w niego
{ const stM = p.locator('[data-testid="start-meczu"]'); try { await stM.first().waitFor({ timeout: 4000 }); const tZ = tGraj; tGraj = await p.evaluate(() => performance.now()); for (let i = 0; i < 20 && (await stM.count()); i++) { if (i) { const n = p.getByRole("button", { name: "Następna plansza" }); if (await n.count()) await n.first().click({ force: true }).catch(() => undefined); } await p.mouse.click(220, 478); await p.waitForTimeout(250); if (await stM.count()) { await p.mouse.move(478, 220); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(250); } } console.log("start po kliknięciu:", await stM.count()); console.log("ekran startu po", Math.round(tGraj - tZ), "ms od odprawy — GRAJ = Rozpocznij mecz"); } catch { /* stary przebieg: bez ekranu startu */ } }
// od GRAJ do pierwszej widocznej klatki nowej sceny: kurtyna zdjęta, kontener widoczny, 2 klatki rAF
const poGraj = await p.evaluate(async (t0) => { const jest = () => !!window.__startSceny?.pierwszaKlatka && !document.querySelector('[data-testid="kurtyna-meczu"]') && [...document.querySelectorAll("canvas")].some((c) => { let e = c; while (e) { if (getComputedStyle(e).opacity === "0") return false; e = e.parentElement; } const r = c.getBoundingClientRect(); return r.width * r.height > 200 * 150; });
  for (;;) { if (jest()) { await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); return Math.round(performance.now() - t0); } await new Promise((ok) => setTimeout(ok, 20)); } }, tGraj);
const dl = await p.evaluate((t0) => window.__dlugie, tGraj);
if (process.env.FAZY) { await p.waitForTimeout(15000); console.log("przedmecz [wywołania, trójkąty] na klatkę:", JSON.stringify(await p.evaluate(() => (window.__infoPM ?? []).slice(0, 6)))); }
if (process.env.PROFIL) { const { profile: pr } = await cdp.send("Profiler.stop"); const self = new Map(); const dt = pr.timeDeltas; const byId = new Map(pr.nodes.map((n) => [n.id, n]));
  pr.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); });
  console.log("PROFIL po GRAJ (ms własne):", [...self].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(" | ")); }
console.log(`GRAJ → pierwsza klatka nowej sceny: ${poGraj} ms; długie zadania po GRAJ: ${JSON.stringify(dl.filter(([t]) => t >= tGraj).map(([, d]) => d))}; przed GRAJ maks: ${Math.max(0, ...dl.filter(([t]) => t < tGraj).map(([, d]) => d))} ms`);
await p.waitForTimeout(3000);
await p.screenshot({ path: (process.env.TMPDIR || "/tmp") + "/nz1.jpg", type: "jpeg", quality: 70, timeout: 120000 });
for (let i = 0; i < 30; i++) { const n = p.getByRole("button", { name: "Następna plansza" }); if (!(await n.count())) break; await n.first().click({ force: true }); await p.waitForTimeout(700); }
const st = p.locator('[data-testid="start-meczu"]'); console.log("start widoczny:", await st.count());
console.log("BUTTON:", await p.evaluate(() => { const e = document.elementFromPoint(478, 220); const b = e?.closest("button"); return b ? b.outerHTML.slice(0, 300) + " | testid przodków: " + [...(function* () { for (let x = b; x; x = x.parentElement) yield x.getAttribute("data-testid"); })()].filter(Boolean).join(",") : "brak"; }));
console.log("przed kliknięciem w środku:", await p.evaluate(() => { const e = document.elementFromPoint(220, 478); let s = ""; for (let x = e, i = 0; x && i < 6; x = x.parentElement, i++) s += (x.getAttribute("data-testid") || x.tagName) + " < "; return s; }));
if (await st.count()) { const bb = await st.first().boundingBox(); console.log("bbox", bb); await p.mouse.click(220, 478); await p.waitForTimeout(1500); console.log("po stuknięciu (mysz):", await st.count()); if (await st.count()) { await p.mouse.move(478, 220); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(1500); console.log("po myszy down/up:", await st.count()); } if (await st.count()) { await p.evaluate(() => document.querySelector('[data-testid="start-meczu"]').click()); await p.waitForTimeout(1500); console.log("po click():", await st.count()); } const el = await p.evaluate(() => { const r = document.querySelector('[data-testid="start-meczu"]')?.getBoundingClientRect(); if (!r) return null; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e ? (e.getAttribute("data-testid") || e.tagName + "." + (e.className || "").toString().slice(0, 40)) : null; }); console.log("element w środku:", el); }
if (process.env.TOZ) { await p.waitForTimeout(6000); // tożsamość w przedmeczu (2.1.27): postacie bez płaszczyzn cięcia korytarza tunelu
  const w = await p.evaluate(() => { let sc = null; for (const cv of document.querySelectorAll("canvas")) { void cv; } const r = window.__scenaTestu; if (!r) return null; let post = 0, cięte = 0, czapki = 0;
    r.traverse((x) => { if (x.userData?.lodAkt === undefined) return; post++; x.traverse((y) => { if (!y.isMesh) return; if (y.userData?.czesc === "CzapkaZimowa") czapki++; for (const m of [].concat(y.material)) if (m?.clippingPlanes?.length && !m.clipIntersection) cięte++; }); });
    const bez = []; let zWl = 0; r.traverse((x) => { if (x.userData?.lodAkt === undefined || x.parent?.userData?.lodAkt !== undefined) return; let wl = 0, wlW = 0, nm = ""; x.traverse((y) => { if (y.isMesh && (y.name === "wlosyKarty" || y.userData?.czesc === "WlosyKarty" || y.userData?.czesc === "Wlosy")) { wl++; let v = true; for (let e = y; e && e !== x.parent; e = e.parent) if (!e.visible) v = false; if (v) wlW++; } if (y.userData?.idPostaci && !nm) nm = y.userData.idPostaci; }); if (wlW) zWl++; else bez.push((x.name || nm || x.uuid.slice(0, 6)) + (wl ? " (włosy ukryte)" : " (brak siatki włosów)")); });
    return { postaci: post, materialyCiete: cięte, czapki, zWlosami: zWl, bezWlosow: bez.slice(0, 30) }; });
  console.log("TOŻSAMOŚĆ w przedmeczu:", JSON.stringify(w)); }
if (process.env.POMIN) { for (let i = 0; i < 4; i++) { await p.waitForTimeout(8000); await p.screenshot({ path: `${process.env.TMPDIR || "/tmp"}/pm${i}.jpg`, type: "jpeg", quality: 80, timeout: 120000 }).catch(() => undefined); } await p.mouse.click(220, 300); } // przedmecz: kadry, potem pominięcie
const kadr = async (n) => { await p.waitForTimeout(40000); await p.screenshot({ path: `${process.env.TMPDIR || "/tmp"}/nz${process.env.STARA ? "_stara" : ""}${process.env.NOC ? "_noc" : ""}${n}.jpg`, type: "jpeg", quality: 70, timeout: 120000 }); };

await kadr(2); await kadr(3);
console.log("minuta na tabelce:", await p.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent).find((x) => /^\d+'$/.test(x ?? "")) ?? "?"));
console.log("pora sceny:", await p.evaluate(() => { const c = [...document.querySelectorAll("*")]; return (window).__poraSceny ?? null; }));
console.log("komentarz3d:", await p.evaluate(() => JSON.stringify(window.__komentarz3d ?? null).slice(0, 300)));
console.log("canvas:", await p.evaluate(() => document.querySelectorAll("canvas").length), "błędy:", [...new Set(bl)].slice(0, 6));
console.log("nowe programy w 1. klatce:", JSON.stringify(await p.evaluate(() => { const ps = window.__programySceny; if (!ps?.poKl1) return null; const st = new Set(ps.poKompilacji.map((x) => x[1]));
  const nowe = ps.poKl1.filter((x) => !st.has(x[1])), pola = (k) => k.split(",");
  // dla każdego nowego: najbliższy program z kompilacji o tej samej nazwie — różniące się pola klucza (indeks:stara→nowa)
  return { przed: ps.poKompilacji.length, po1: ps.poKl1.length, po120: ps.poKl120?.length, nowe: nowe.map(([n, k]) => { const kand = ps.poKompilacji.filter((x) => x[0] === n); let naj = null, nd = 1e9;
    for (const [, k2] of kand) { const a = pola(k), b = pola(k2); let d = 0; const r = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { d++; if (r.length < 6) r.push(`${i}:${b[i]}→${a[i]}`); } if (d < nd) { nd = d; naj = r; } }
    return `${n || "?"}${naj ? " ≈ różnice " + nd + " [" + naj.join(" ") + "]" : " (nowa nazwa)"}`; }) }; })));
console.log("fazy sceny (programy, materiały):", JSON.stringify(await p.evaluate(() => window.__startSceny ?? null)));
if (process.env.FAZY) { // FAZY=1: rozpiska startu — fazy sceny (bezwzględne ms), długie zadania i zasoby na tej samej osi czasu
  const r = await p.evaluate((tG) => { const f = window.__startSceny ?? {}, t0 = f.t0abs ?? 0;
    const zas = performance.getEntriesByType("resource").map((e) => ({ n: e.name.split("/").pop().split("?")[0].slice(0, 60), s: Math.round(e.startTime), k: Math.round(e.responseEnd), sz: Math.round((e.encodedBodySize || e.transferSize || 0) / 1024) }));
    return { tGraj: Math.round(tG), t0, fazy: f, dlugie: window.__dlugie, zasoby: zas, czekaniePlanera: window.__czekaniePlanera ?? [], planer: window.__dzPlaner ?? null }; }, tGraj);
  fs.writeFileSync((process.env.TMPDIR || "/tmp") + "/fazy_" + (process.env.DLAW || "0") + "_" + Date.now() + ".json", JSON.stringify(r));
  console.log("FAZY zapisane, montaż sceny", r.t0, "GRAJ", r.tGraj); }
await b.close(); srv.close(); process.exit(0);
