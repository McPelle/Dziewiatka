#!/usr/bin/env node
// STUDIO GRAFICZNE — pętla render → ocena wzrokowa → poprawka → render dla ekranów poza meczem.
//   node scripts/studio-grafiki/studio.mjs <nazwa_przebiegu> [--url http://localhost:8765/] [--katalog dir] [--dpr 1]
//        [--tylko menu,kariera,sceny3d] [--klub "Lech Poznań"] [--profil iphone|android|desktop]
// sceny3d — Rozmowa, Biuro trenera, Konferencja (sceny3d_kroki.mjs) z wywołaniami rysowania i trójkątami na klatkę.
// Domyślnie serwuje szybki build (scripts/studio-grafiki/szybki.sh → <studio>/szybki) na lokalnym porcie; z --katalog
// dowolny folder strony (np. build wydania z buduj.sh). Zrzuty: <studio>/<nazwa>/NN_ekran.png + arkusz.png (miniatury).
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url));
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const WY = path.join(TMP, nazwa); fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true });
const TYLKO = arg("--tylko") ? new Set(arg("--tylko").split(",")) : null;
const KLUB = arg("--klub", "Lech Poznań");
let url = arg("--url"), serwer = null;
if (!url) {
  const kat = arg("--katalog", path.join(TMP, "szybki")); const port = 8790 + Math.floor(Math.random() * 100);
  serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: kat, stdio: "ignore" });
  url = `http://localhost:${port}/`; await new Promise((r) => setTimeout(r, 1200));
}
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const { PROFILE, licznikRysowania } = await import("../studio-meczu/urzadzenia.mjs");
const PROF = arg("--profil") ? PROFILE[arg("--profil")] : null; // profil urządzenia (zasady „Platformy”): iphone | android | desktop
const p = await b.newPage(PROF ? { ...PROF.kontekst, ...(arg("--dpr") ? { deviceScaleFactor: +arg("--dpr") } : {}), locale: "pl-PL" } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: +arg("--dpr", "1"), isMobile: true, hasTouch: true, locale: "pl-PL" });
await p.addInitScript(licznikRysowania); await p.addInitScript(() => { window.__dzPomiar = true; }); // licznik rysowania + hak __dz (sceny 3D)
const bledy = []; p.on("pageerror", (e) => bledy.push("pageerror: " + e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
let nr = 0; const pliki = [];
const czekaj = (ms) => p.waitForTimeout(ms);
async function zrzut(n) { await czekaj(700); const f = path.join(WY, `${String(++nr).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f }); pliki.push(f); console.log("📸", path.basename(f)); }
async function klik(t, { dokladnie = false, limit = 8000 } = {}) {
  const loc = typeof t === "string" ? (dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t;
  try { const el = loc.first(); await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1200); return true; }
  catch { console.log("  ⚠ brak:", typeof t === "string" ? t : "lokator"); return false; }
}
async function przewin(n, ile = 2) {
  await zrzut(n);
  for (let i = 1; i < ile; i++) {
    const ok = await p.evaluate(() => { const k = [...document.querySelectorAll("div")].filter((e) => { const cs = getComputedStyle(e); return (cs.overflowY === "auto" || cs.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200; });
      const okna = [...document.querySelectorAll('[aria-modal="true"]')]; const kor = okna[okna.length - 1];
      const w = (kor ? k.filter((e) => kor.contains(e)) : k).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
      if (!w) return false; const s = w.scrollTop; w.scrollTop = s + w.clientHeight * 0.85; return w.scrollTop > s + 5; });
    if (!ok) break; await zrzut(`${n}_${i + 1}`);
  }
  await p.evaluate(() => document.querySelectorAll("div").forEach((e) => { if (e.scrollTop > 0) e.scrollTop = 0; })).catch(() => {});
}
const zamknij = async () => { await p.keyboard.press("Escape"); await czekaj(800); };
const chce = (s) => !TYLKO || TYLKO.has(s);

await p.goto(url, { timeout: 120000 });
await p.evaluate(async () => { localStorage.clear(); try { for (const d of (await indexedDB.databases?.()) ?? []) indexedDB.deleteDatabase(d.name); } catch { /* */ } localStorage.setItem("muzyka", "0"); });
await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2500);
if (chce("menu")) await zrzut("menu");
await klik("Nowa kariera");
if (chce("menu")) await przewin("nowa_kariera", 2);
await klik("PKO BP Ekstraklasa"); await czekaj(800);
if (chce("menu")) await przewin("wybor_klubu", 1);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›")))) await klik("Wybierz ›");
await czekaj(5000);
if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
if (chce("kariera")) {
  await przewin("klub", 3);
  await klik("Skład", { dokladnie: true }); await przewin("sklad", 2);
  const cel = await p.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((e) => { const t = e.innerText || ""; const r = e.getBoundingClientRect(); return r.top > 120 && r.height > 30 && r.height < 120 && /\b(BR|ŚO|LO|PO|ŚP|ŚPD|ŚPO|LP|PP|N|LS|PS)\b/.test(t); });
    if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 }; });
  if (cel) { await p.mouse.click(cel.x, cel.y); await czekaj(3500); await przewin("profil", 3); await zamknij(); }
  await klik("Tabela", { dokladnie: true }); await przewin("tabela", 1);
  await klik("Mecze", { dokladnie: true }); await przewin("terminarz", 2);
  await klik("Transfery", { dokladnie: true }); await przewin("transfery", 2);
  await klik("Więcej", { dokladnie: true }); await przewin("wiecej", 2);
  if (await klik("Stroje", { dokladnie: true })) { await czekaj(1500); await przewin("stroje", 2); }
}
if (TYLKO?.has("sceny3d")) { // sceny 3D poza meczem — tylko na żądanie (dłuższe: przeładowanie strony)
  const { krokiScen3d } = await import("./sceny3d_kroki.mjs");
  const pom = await krokiScen3d(p, { zrzut: (n) => zrzut(n) });
  fs.writeFileSync(path.join(WY, "sceny3d.json"), JSON.stringify(pom, null, 1));
}
// arkusz miniatur do szybkiej oceny wzrokowej (6 w rzędzie)
const kol = 6, sz = 195, wy = 422;
const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;width:${kol * sz}px">${pliki.map((f) => `<div style="width:${sz}px;height:${wy + 14}px;font:10px sans-serif;color:#ccc;overflow:hidden"><img src="file://${f}" style="width:${sz}px;height:${wy}px">${path.basename(f)}</div>`).join("")}</body>`;
fs.writeFileSync(path.join(WY, "arkusz.html"), html);
const a = await b.newPage({ viewport: { width: kol * sz, height: 400 } }); await a.goto("file://" + path.join(WY, "arkusz.html")); await a.waitForTimeout(500);
await a.screenshot({ path: path.join(WY, "arkusz.png"), fullPage: true });
await b.close(); serwer?.kill();
console.log(`✔ ${pliki.length} zrzutów → ${WY}` + (bledy.length ? `\nBŁĘDY STRONY (${bledy.length}): ` + bledy.slice(0, 5).join(" | ") : "\nbez błędów strony"));
