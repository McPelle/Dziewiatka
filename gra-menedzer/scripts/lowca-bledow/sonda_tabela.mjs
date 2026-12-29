// Sonda łatki 1.3 (naprawy): przyciski zakładki Tabela tą samą procedurą co klikacz.mjs (klik → 900 ms → sygnatura DOM),
// na zapisie z łowcy i profilu słabego Androida; wypisuje MARTWY/ok i stan warstw (okna aria-modal) przed i po kliknięciu.
//   node scripts/lowca-bledow/sonda_tabela.mjs --katalog <strona> --zapis plik.json [--profil android-slaby] [--wiersze-najpierw]
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import fs from "node:fs"; import http from "node:http"; import path from "node:path";
import { PROFILE, kontekstProfilu } from "../studio-grafiki/profile.mjs";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const K = path.resolve(arg("--katalog", path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../strona"))), ZAP = arg("--zapis"), PROF = arg("--profil", "android-slaby");
const srv = http.createServer((q, r) => { let p = decodeURIComponent((q.url ?? "/").split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(K, p);
  if (!f.startsWith(K) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { "content-type": { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".css": "text/css" }[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const url = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ args: ["--disable-dev-shm-usage", "--renderer-process-limit=1", "--disable-gpu"] });
try {
  const ctx = await b.newContext({ ...kontekstProfilu(PROF), locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  await ctx.addInitScript(() => { try { localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_animDnia", "0"); } catch {} });
  const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("PAGEERR", e.message));
  const tekst = () => p.evaluate(() => document.body.innerText);
  await p.goto(url, { timeout: 180000 }); for (let i = 0; i < 120 && !/Nowa kariera/.test(await tekst()); i++) await p.waitForTimeout(1000);
  const t = fs.readFileSync(ZAP, "utf8");
  await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error); r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); }; }), t);
  await p.reload(); for (let i = 0; i < 120 && !/Kontynuuj/.test(await tekst()); i++) await p.waitForTimeout(1000);
  const cdp = await ctx.newCDPSession(p); if (PROFILE[PROF]?.cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: PROFILE[PROF].cpu });
  await p.getByText(/^Kontynuuj karierę/).first().click(); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 180000 }); await p.waitForTimeout(2000);
  const zamknij = async () => { for (let i = 0; i < 5; i++) { const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500); } };
  await zamknij(); await p.getByText(/^Tabela$/).last().click({ force: true }); await p.waitForTimeout(3000); await zamknij(); await p.waitForTimeout(5000);
  const stan = () => p.evaluate(() => ({ modale: [...document.querySelectorAll('[aria-modal="true"]')].map((e) => Math.round(e.getBoundingClientRect().height) + ":" + (e.innerText || "").slice(0, 40).replace(/\s+/g, " ")), dl: document.getElementById("root").innerHTML.length, txt: document.body.innerText.length, ma: /OVR/.test(document.body.innerText) }));
  console.log("po wejściu", JSON.stringify(await stan()));
  const pkt = async (re) => p.evaluate((src) => { const re = new RegExp(src); const el = [...document.querySelectorAll('[role="button"],[tabindex="0"]')].find((e) => re.test((e.innerText || "").trim())); if (!el) return null; const r = el.getBoundingClientRect(); const naw = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, trafia: !!naw && (el === naw || el.contains(naw)), naw: naw?.outerHTML.slice(0, 160) }; }, re.source);
  // ta sama procedura co klikacz.mjs (badajPrzyciski): kandydaci-liście w najwyższej warstwie, klik, 900 ms, sygnatura
  const sygnatura = () => p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root");
    let h = 0; const s = (w?.outerHTML ?? "") + "|" + o.length + "|" + location.href; for (let i = 0; i < s.length; i += 7) h = (h * 31 + s.charCodeAt(i)) | 0; return `${h}:${s.length}`; });
  const kand = await p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root"); const H = innerHeight, out = [];
    for (const e of w.querySelectorAll('[role="button"],[tabindex="0"],button,a[href]')) { if (e.querySelector('[role="button"],[tabindex="0"],button')) continue; if (e.getAttribute("aria-disabled") === "true" || e.getAttribute("role") === "tab") continue;
      const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.top < 60 || r.bottom > H - 70) continue; const t = (e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 60) continue;
      if (getComputedStyle(e).cursor !== "pointer" && !e.getAttribute("role")) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; const naw = document.elementFromPoint(x, y); if (!naw || !(e === naw || e.contains(naw))) continue; out.push({ t, x, y }); }
    return out.slice(0, 12); });
  // jak klikacz po łatce 1.3: zakładki (role="tab") pomijane — tu dodatkowo kolejność: wiersze tabeli, potem reszta
  if (process.argv.includes("--wiersze-najpierw")) kand.sort((a, b) => Number(/^\d/.test(b.t)) - Number(/^\d/.test(a.t)));
  for (const k of kand) {
    const s0 = await sygnatura(); const st0 = await stan(); await p.mouse.click(k.x, k.y); await p.waitForTimeout(900); const s1 = await sygnatura(); const st1 = await stan();
    console.log(s0 === s1 ? "MARTWY" : "ok    ", JSON.stringify(k.t), s0, s1, JSON.stringify(st0), "→", JSON.stringify(st1));
    if (st1.modale.length) { await p.keyboard.press("Escape"); await p.waitForTimeout(1500); }
  }
} finally { await b.close(); srv.close(); }
