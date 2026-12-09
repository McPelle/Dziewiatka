#!/usr/bin/env node
// Zrzuty ekranu „Rezerwy” (Skład → Rezerwy) i widoków sekcji rezerw na iPhonie 390×844 i Pixelu 7 412×915 (DPR 2).
// Zapisy z scripts/rezerwy/zapis.ts wstrzyknięte do IndexedDB (jak studio-grafiki/generatory/ekranyEtap5.mjs):
//   • --zapis-e   (trener klubu z rezerwami): zakładki „Najbliższy mecz” (tryb, plan, kandydaci ze statusem przepisów),
//                 „Kadry” (przesunięcia), „Liga rezerw” (tabela, mecze), rozwinięte „Zasady” — każda strona po stronie;
//   • --zapis-rez (trener drużyny rezerw): panel sekcji (klub-matka, budżet, cel, powołania z wyższej drużyny),
//                 Więcej → Sponsorzy i Sklep kibica (karta sekcji zamiast własnych umów).
// Pomiar: ucięte teksty, cele dotyku < 44 px, tekst poza ekranem, błędy strony → pomiar.json.
//   bash scripts/studio-grafiki/szybki.sh <build>
//   node scripts/rezerwy/zrzuty.mjs <wyjście> --katalog <build> [--zapis-e e.json] [--zapis-rez rez.json] [--profil iphone,android]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: zrzuty.mjs <wyjście> --katalog <build> --zapis-e <e.json> --zapis-rez <rez.json>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const kat = arg("--katalog");
const zapisy = [["e", arg("--zapis-e")], ["rez", arg("--zapis-rez")]].filter(([, p]) => p && fs.existsSync(p)).map(([n, p]) => [n, fs.readFileSync(p, "utf8")]);
const profile = arg("--profil", "iphone,android").split(",");
const { kontekstProfilu } = await import("../studio-grafiki/profile.mjs");
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const wynik = {};
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const [nz, zapis] of zapisy) for (const prof of profile) {
    const ctx = await b.newContext({ ...kontekstProfilu(prof), deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { try { localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_animDnia", "0"); } catch {} window.__dzPomiar = true; });
    const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
    const W = (wynik[`${nz}_${prof}`] = { ekrany: {}, bledy });
    const pomiar = () => p.evaluate(() => { const uciete = [], male = [], wBok = [];
      for (const e of document.body.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue; const cs = getComputedStyle(e);
        const tekst = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (tekst && cs.overflow === "hidden" && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !(cs.webkitLineClamp || "").match(/\d/)) uciete.push(e.textContent.trim().slice(0, 40));
        if (tekst && (r.right > innerWidth + 2 || r.left < -2)) wBok.push(e.textContent.trim().slice(0, 30));
        if (e.getAttribute("role") === "button" && (r.height < 43 || r.width < 43)) male.push(`${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
      return { uciete, male, wBok }; });
    const zrzut = async (n) => { await czekaj(700); await p.screenshot({ path: path.join(WY, `${nz}_${prof}_${n}.png`) }); W.ekrany[n] = await pomiar(); };
    // przewija największy przewijalny kontener strona po stronie
    const strony = async (n, maks = 5) => { await zrzut(`${n}_s1`); for (let i = 2; i <= maks; i++) {
      const d = await p.evaluate(() => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1 && r.height > 300; }).sort((a, b) => b.clientHeight - a.clientHeight)[0];
        if (!s || s.scrollTop + s.clientHeight >= s.scrollHeight - 2) return false; s.scrollTop += s.clientHeight * 0.8; return true; });
      if (!d) break; await zrzut(`${n}_s${i}`); } };
    const doGory = () => p.evaluate(() => { for (const e of document.querySelectorAll("div")) if (e.scrollTop > 0) e.scrollTop = 0; });
    const klik = async (re) => { const l = p.getByText(re).last(); if (!(await l.count().catch(() => 0))) return false; await l.click().catch(() => {}); await czekaj(1200); return true; };

    await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000, waitUntil: "commit" });
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {});
    await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
      r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), zapis);
    await p.reload({ timeout: 120000 }); await p.getByText(/^Kontynuuj karierę/).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(1500);
    await p.getByText(/^Kontynuuj karierę/).first().click().catch(() => {}); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }).catch(() => {}); await czekaj(3000);
    for (let i = 0; i < 6; i++) { const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) break; await n.click().catch(() => {}); await czekaj(600); }
    for (let i = 0; i < 4; i++) { await p.keyboard.press("Escape").catch(() => {}); await czekaj(300); }
    // zaległa konferencja / okna z zapisu zasłaniają ekran — hak pomiaru __dz (jak ekranyEtap5)
    await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (s) { s.konferencja = undefined; s.samouczekZrobiony = true; d.odswiez(); } }).catch(() => {}); await czekaj(1200);
    for (let i = 0; i < 6; i++) { const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) break; await n.click().catch(() => {}); await czekaj(600); }

    await klik(/^Skład$/); await klik(/Rezerwy$/);
    if (nz === "e") {
      await strony("najblizszy_mecz", 6);
      await doGory(); if (await klik(/^Kadry$/)) await strony("kadry", 6);
      await doGory(); if (await klik(/^Liga$/)) await strony("liga", 4);
      await doGory(); await klik(/^Na mecz$/);
      if (await klik(/Zasady gry w drużynach klubu/)) { await p.getByText(/Zasady gry w drużynach klubu/).last().evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut("zasady"); }
    } else {
      await strony("sekcja", 6);
      // Więcej → kafle (jak studio-grafiki/generatory/ekranyEtap5.mjs: chowany pasek, kafel po aria-label, „Wstecz”)
      const wiecej = async () => { await p.evaluate(() => dispatchEvent(new Event("dz-pokaz-pasek"))).catch(() => {}); await czekaj(300); await klik(/^Więcej$/); };
      const kafel = async (t) => { const el = p.locator(`[role="button"][aria-label^="${t}:"]`).first(); try { await el.scrollIntoViewIfNeeded(); await el.click({ timeout: 8000 }); await czekaj(2000); return true; } catch { return false; } };
      const wstecz = async () => { for (let i = 0; i < 2; i++) { const w = p.getByRole("button", { name: /^Wstecz$/ }).last(); if (await w.isVisible().catch(() => false)) { await w.click().catch(() => {}); await czekaj(700); } } };
      await wiecej(); if (await kafel("Sponsorzy")) await zrzut("sponsorzy");
      await wstecz(); await wiecej(); if (await kafel("Sklep kibica")) await zrzut("sklep");
    }
    await ctx.close();
  }
} finally { await b.close(); serwer.kill(); }
fs.writeFileSync(path.join(WY, "pomiar.json"), JSON.stringify(wynik, null, 1));
for (const [k, v] of Object.entries(wynik)) {
  const u = Object.values(v.ekrany).flatMap((e) => e.uciete), m = Object.values(v.ekrany).flatMap((e) => e.male), w = Object.values(v.ekrany).flatMap((e) => e.wBok);
  console.log(`${k}: ekranów ${Object.keys(v.ekrany).length}, ucięte ${new Set(u).size}, małe cele ${new Set(m).size}, poza ekranem ${new Set(w).size}, błędy strony ${v.bledy.length}`);
  for (const x of [...new Set(m)].slice(0, 8)) console.log("   mały cel:", x);
  for (const x of [...new Set(u)].slice(0, 8)) console.log("   ucięte:", x);
  for (const x of v.bledy.slice(0, 3)) console.log("   błąd:", x);
}
