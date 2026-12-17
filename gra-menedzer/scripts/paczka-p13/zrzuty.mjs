#!/usr/bin/env node
// Paczka P13 — zrzuty profilu trenera (licencja, doszkalanie w punktach, formy szkoleń) w widoku iPhone i Android (DPR 2).
// Zapis: scripts/trener-kariera/zapis.ts (zatrudniony.json) wstrzyknięty do IndexedDB; Pulpit → „✏️ Edytuj” → przewinięcie do licencji.
//   bash scripts/studio-grafiki/szybki.sh <build>
//   node scripts/paczka-p13/zrzuty.mjs <wyjście> --katalog <build> --zapisy <katalog z zapis.ts> [--profil iphone,android]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: zrzuty.mjs <wyjście> --katalog <build> --zapisy <katalog>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const kat = arg("--katalog"); const zap = arg("--zapisy");
const profile = (arg("--profil", "iphone,android")).split(",");
const { kontekstProfilu } = await import("../studio-grafiki/profile.mjs");
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const wynik = {};
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const pomiar = (p) => p.evaluate(() => { const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = okna[okna.length - 1] || document.body;
  const uciete = [], male = [], wBok = [];
  for (const e of w.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue; const cs = getComputedStyle(e);
    const tekst = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (tekst && (cs.overflow === "hidden") && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !(cs.webkitLineClamp || "").match(/\d/)) uciete.push(e.textContent.trim().slice(0, 40));
    if (tekst && (r.right > innerWidth + 2 || r.left < -2)) wBok.push(e.textContent.trim().slice(0, 30));
    if (e.getAttribute("role") === "button" && (r.height < 43 || r.width < 43)) male.push(`${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
  return { uciete, male, wBok }; });
try {
  for (const prof of profile) {
    const zapis = fs.readFileSync(path.join(zap, "zatrudniony.json"), "utf8");
    const ctx = await b.newContext({ ...kontekstProfilu(prof), deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { try { localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_animDnia", "0"); } catch {} });
    const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
    const zrzut = async (n) => { await czekaj(700); await p.screenshot({ path: path.join(WY, `${prof}_${n}.png`) }); };
    await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000, waitUntil: "commit" });
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {});
    await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
      r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), zapis);
    await p.reload({ timeout: 120000 }); await p.getByText(/Kontynuuj karierę/i).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(1500);
    { const k = p.getByText(/Kontynuuj karierę/i); const ile = await k.count(); for (let i = ile - 1; i >= 0; i--) if (await k.nth(i).isVisible().catch(() => false)) { const bb = await k.nth(i).boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height + 20); break; } } }
    await czekaj(9000); if (process.env.P13_DEBUG) { await zrzut("debug_po_kliknieciu"); console.log((await p.evaluate(() => document.body.innerText)).slice(0, 600)); }
    for (let i = 0; i < 6; i++) { const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) break; await n.click().catch(() => {}); await czekaj(600); }
    wynik[prof] = {};
    await p.getByText(/Edytuj/).first().waitFor({ timeout: 60000 }).catch(() => {}); await p.getByText(/Edytuj/).first().click().catch(() => {}); await czekaj(1500);
    const lic = p.getByText(/Licencja trenerska UEFA/).first();
    await lic.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await czekaj(500);
    wynik[prof].licencja = await pomiar(p); await zrzut("licencja");
    const fo = p.getByText(/Webinar ·/).first();
    await fo.evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {}); await czekaj(400);
    await p.getByText(/Konferencja · 3 pkt/).first().click().catch(() => {}); await czekaj(800);
    wynik[prof].szkolenia = await pomiar(p); await zrzut("szkolenia");
    wynik[prof].bledy = bledy;
    await ctx.close();
  }
} finally { await b.close(); serwer.kill(); }
fs.writeFileSync(path.join(WY, "pomiar.json"), JSON.stringify(wynik, null, 1));
console.log(JSON.stringify(wynik, null, 1));
