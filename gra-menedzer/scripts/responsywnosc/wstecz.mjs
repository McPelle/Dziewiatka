#!/usr/bin/env node
// Test nawigacji WSTECZ (src/ui/ds/wstecz.ts) w przeglądarce: Android „wstecz” (history.back → popstate), Esc na komputerze,
// skróty 1–6, kółko myszy, układ (boczne menu na komputerze, dolne zakładki na telefonie).
//   node scripts/responsywnosc/wstecz.mjs --katalog <szybki build> --zapis <plik zapisu z responsywnosc.mjs>
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { createRequire } from "node:module";
import { kontekstProfilu } from "../studio-grafiki/profile.mjs";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const K = path.resolve(arg("--katalog")); const ZAPIS = fs.readFileSync(arg("--zapis"), "utf8");
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(K, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "application/javascript" : "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const url = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bledy = 0; const ok = (w, t) => { console.log(`  ${w ? "✔" : "✘"} ${t}`); if (!w) bledy++; };

async function start(prof) {
  const ctx = await b.newContext({ ...kontekstProfilu(prof), locale: "pl-PL", serviceWorkers: "block" }); const p = await ctx.newPage(); p.on("dialog", (d) => d.accept());
  await p.goto(url); await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
  await p.evaluate((t) => new Promise((ok) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = ok; }; }), ZAPIS);
  await p.reload(); await p.getByText("Kontynuuj karierę").first().click({ timeout: 120000 }); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 });
  for (let i = 0; i < 4; i++) { const s = p.getByText("Pomiń samouczek").first(); if (await s.isVisible().catch(() => false)) await s.click(); await p.waitForTimeout(400); }
  return { ctx, p };
}
const aktywna = (p) => p.evaluate(() => document.querySelector('[aria-selected="true"]')?.getAttribute("aria-label") ?? null);
const naMenu = async (p) => (await p.getByText("Kontynuuj karierę").first().isVisible().catch(() => false));

// ——— Android: systemowe „wstecz” ———
console.log("Android (Pixel 7): przycisk wstecz systemu");
{ const { ctx, p } = await start("android");
  const uk = await p.evaluate(() => document.documentElement.dataset.dzUklad); ok(uk === "telefon", `układ telefon (${uk})`);
  await p.getByText(/^Tabela$/).last().click(); await p.waitForTimeout(1200);
  await p.goBack().catch(() => {}); await p.waitForTimeout(1500);
  ok(!(await naMenu(p)) && /Klub|FINANSE|Finanse/.test(await p.innerText("body")), "Tabela → wstecz → zakładka Klub (zostajemy w grze)");
  await p.getByText(/^Więcej$/).last().click(); await p.waitForTimeout(1000); await p.getByText(/^Mój klub$/).first().click(); await p.waitForTimeout(2500);
  const podstrona = async () => (await p.evaluate(() => !!document.querySelector('[aria-modal="true"][role="dialog"]'))) || (await p.getByText(/^Wstecz$/).first().isVisible().catch(() => false));
  const przed = await podstrona();
  await p.goBack().catch(() => {}); await p.waitForTimeout(1500);
  ok(przed && !(await podstrona()), `„Mój klub” (podstrona/okno: ${przed}) zamknięty przez wstecz → lista Więcej`);
  await p.goBack().catch(() => {}); await p.waitForTimeout(1500); // Więcej → Klub
  await p.goBack().catch(() => {}); await p.waitForTimeout(2500); // Klub → menu główne
  ok(await naMenu(p), "Klub → wstecz → menu główne");
  await ctx.close(); }

// ——— komputer: Esc, 1–6, boczne menu ———
console.log("Komputer (1440×900): Esc, skróty, boczne menu");
{ const { ctx, p } = await start("desktop");
  const st = await p.evaluate(() => ({ uk: document.documentElement.dataset.dzUklad, skala: getComputedStyle(document.documentElement).getPropertyValue("--dz-skala"), nav: !!document.querySelector('[role="navigation"]') }));
  ok(st.uk === "desktop" && +st.skala > 1 && st.nav, `układ desktop, skala ${st.skala}, boczne menu ${st.nav}`);
  await p.keyboard.press("3"); await p.waitForTimeout(1200); ok((await aktywna(p)) === "Tabela", `klawisz 3 → Tabela (${await aktywna(p)})`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(1200); ok((await aktywna(p)) === "Klub", `Esc → Klub (${await aktywna(p)})`);
  await p.keyboard.press("6"); await p.waitForTimeout(1000); await p.getByText(/^Mój klub$/).first().click(); await p.waitForTimeout(2500);
  const otwarte = async () => (await p.evaluate(() => !!document.querySelector('[aria-modal="true"][role="dialog"]'))) || (await p.getByText(/^Wstecz$/).first().isVisible().catch(() => false));
  const o1 = await otwarte(); await p.keyboard.press("Escape"); await p.waitForTimeout(1200);
  ok(o1 && !(await otwarte()), "Esc zamyka podstronę „Mój klub”");
  const kursor = await p.evaluate(() => { const e = document.querySelector('[role="button"]'); return e ? getComputedStyle(e).cursor : null; }); ok(kursor === "pointer", `kursor nad przyciskiem: ${kursor}`);
  await ctx.close(); }
await b.close(); srv.close();
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK"); process.exit(bledy ? 1 : 0);
