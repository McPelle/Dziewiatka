#!/usr/bin/env node
// STUDIO SILNIKA 3D — bramka jakości scen tła (menu: kinowe ujęcia gabinetu i stadionu; kolejne ekrany 3D dopisuje się do UJECIA).
// Na profilach iPhone 390×844 i Pixel 7 412×915, dla każdego ujęcia (wymuszanego przez localStorage dz_ujecie + dz_test_godz):
//   • zrzuty 3 klatek, czasy klatek rAF (mediana, p95) bez i z dławieniem CPU (CDP, ×4 jak telefon),
//   • liczba wywołań rysowania i trójkątów na klatkę (licznik na WebGL drawArrays/drawElements[Instanced]),
//   • liczba utworzonych kontekstów WebGL (wymóg: jeden wspólny dla sceny tła), pamięć JS (performance.memory),
//   • utrata kontekstu (WEBGL_lose_context) → strona bez błędów i scena gaśnie albo wraca, a nie zawiesza menu.
// Progi (domyślne, zmienialne flagami) → kod wyjścia 1. Raport: <wyjście>/raport.html + wynik.json.
//   node scripts/studio-meczu/sceny.mjs <nazwa> --url http://localhost:8731/ [--klub "Górnik Zabrze" --liga "PKO BP Ekstraklasa"]
//        [--ujecia "biurko@11,przelot@11,jupitery@17"] [--maks-rysowan 600] [--maks-trojkatow 2000000] [--maks-pamiec-mb 600]
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_meczu") : path.join(os.tmpdir(), "studio_meczu"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "sceny";
const WY = path.join(TMP, nazwa); fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true });
const url = arg("--url"); if (!url) { console.error("Podaj --url (np. szybki build: scripts/studio-grafiki/szybki.sh + python3 -m http.server)"); process.exit(2); }
const KLUB = arg("--klub", "Górnik Zabrze"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const UJECIA = arg("--ujecia", "biurko@11,okno@21,przelot@11,trybuny@11,tunel@11,greenkeeper@8,kibice@14,jupitery@17,nocneBoisko@21,wschod@7").split(",");
const PROGI = { rysowan: +arg("--maks-rysowan", "600"), trojkatow: +arg("--maks-trojkatow", "2000000"), pamiecMB: +arg("--maks-pamiec-mb", "600"), kontekstow: 2 };
const PROFILE = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
};
// licznik WebGL: wywołania rysowania i trójkąty w bieżącej klatce (zerowane w rAF), liczba kontekstów
const LICZNIK = () => {
  window.__gl = { konteksty: 0, rys: 0, troj: 0, klatki: [] };
  const opakuj = (g) => {
    if (!g || g.__dz) return g; g.__dz = true; window.__gl.konteksty++; (window.__gl.lista ||= []).push(g);
    const tr = (mode, n, inst = 1) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0) * inst;
    const dA = g.drawArrays.bind(g), dE = g.drawElements.bind(g);
    g.drawArrays = (m, f, c) => { window.__gl.rys++; window.__gl.troj += tr(m, c); return dA(m, f, c); };
    g.drawElements = (m, c, t, o) => { window.__gl.rys++; window.__gl.troj += tr(m, c); return dE(m, c, t, o); };
    if (g.drawElementsInstanced) { const dI = g.drawElementsInstanced.bind(g); g.drawElementsInstanced = (m, c, t, o, n) => { window.__gl.rys++; window.__gl.troj += tr(m, c, n); return dI(m, c, t, o, n); }; }
    if (g.drawArraysInstanced) { const dJ = g.drawArraysInstanced.bind(g); g.drawArraysInstanced = (m, f, c, n) => { window.__gl.rys++; window.__gl.troj += tr(m, c, n); return dJ(m, f, c, n); }; }
    return g;
  };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, o) { const g = gc.call(this, t, o); return /webgl/.test(t) ? opakuj(g) : g; };
  const petla = () => { const G = window.__gl; if (G.rys) G.klatki.push([G.rys, G.troj]); if (G.klatki.length > 240) G.klatki.shift(); G.rys = 0; G.troj = 0; requestAnimationFrame(petla); };
  requestAnimationFrame(petla);
};
const mierzKlatki = (p, n = 90) => p.evaluate(async (n) => { const t = []; let o = performance.now(); await new Promise((r) => { const f = (x) => { t.push(x - o); o = x; if (t.length < n) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); t.shift(); t.sort((a, b) => a - b); return { medianaMs: +t[Math.floor(t.length / 2)].toFixed(1), p95Ms: +t[Math.floor(t.length * 0.95)].toFixed(1) }; }, n);

const wynik = { url, klub: KLUB, progi: PROGI, profile: {}, porazki: [] };
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"] });
for (const [prof, opcje] of Object.entries(PROFILE)) {
  const ctx = await b.newContext({ ...opcje, timezoneId: "Europe/Warsaw", locale: "pl-PL", serviceWorkers: "block" });
  await ctx.addInitScript(LICZNIK);
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const cdp = await ctx.newCDPSession(p);
  const klik = async (t, ex = false) => { try { const l = ex ? p.getByText(t, { exact: true }) : p.getByText(t); await l.last().click({ timeout: 8000 }); await p.waitForTimeout(1200); return true; } catch { return false; } };
  await p.goto(url, { timeout: 120000 });
  for (let i = 0; i < 40; i++) { if (/Nowa kariera/.test(await p.textContent("body").catch(() => "") || "")) break; await p.waitForTimeout(2000); }
  await klik("Nowa kariera"); await p.waitForTimeout(2000);
  if (!/Ekstraklasa|Liga/.test(LIGA)) await klik("Śląskie", true);
  await klik(LIGA); await klik(KLUB); await klik("Wybierz ›");
  // samouczek pojawia się dopiero po zamontowaniu kariery (dane ładowane w tle) — czekamy na niego i zamykamy, inaczej zasłania każdą scenę
  await p.getByText("Pomiń samouczek").first().waitFor({ state: "visible", timeout: 60000 }).catch(() => {}); await p.waitForTimeout(600);
  for (let i = 0; i < 4 && await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false); i++) { await p.getByText("Pomiń samouczek").first().click({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); }
  await p.evaluate(() => { try { localStorage.setItem("dz_samouczek", "1"); } catch { /* */ } });
  const sceny = []; wynik.profile[prof] = { sceny, bledy };
  for (const wpis of UJECIA) {
    const [uj, godz = "11"] = wpis.split("@");
    await p.evaluate(([u, g]) => { localStorage.setItem("dz_ujecie", u); localStorage.setItem("dz_test_godz", g); localStorage.setItem("dz_biuro", "1"); }, [uj, godz]);
    await p.goto(url); let gotowe = false;
    // gra wznawia karierę od razu (od 2.1.x) — sceny tła są w menu głównym, więc wracamy do menu
    for (let i = 0; i < 20 && !(await p.locator("[data-ujecie]").count().catch(() => 0)); i++) { if (await p.getByText(/^\W*Menu$/).first().isVisible().catch(() => false)) { await p.getByText(/^\W*Menu$/).first().click({ timeout: 5000 }).catch(() => {}); } await p.waitForTimeout(1500); }
    for (let i = 0; i < 40 && !gotowe; i++) { gotowe = await p.evaluate(() => { const e = document.querySelector("[data-ujecie]"); return !!e && (e.dataset.plener === "1" || /^(biurko|okno|deszczNaSzybie|sniegZaOknem|telefonOkna|programMeczowy)$/.test(e.dataset.ujecie || "")); }); if (!gotowe) await p.waitForTimeout(1500); }
    await p.waitForTimeout(1500);
    const pliki = []; for (let i = 0; i < 3; i++) { const f = `${prof}_${uj}_${godz}_${i}.png`; await p.screenshot({ path: path.join(WY, f) }); pliki.push(f); await p.waitForTimeout(2500); }
    const kl = await mierzKlatki(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); const kl4 = await mierzKlatki(p, 45); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const gl = await p.evaluate(() => { const k = window.__gl.klatki.slice(-60); const sr = (i) => Math.round(k.reduce((a, x) => a + x[i], 0) / Math.max(1, k.length)); return { konteksty: window.__gl.konteksty, zywe: (window.__gl.lista || []).filter((g) => { try { return !g.isContextLost(); } catch { return false; } }).length, rysowan: sr(0), trojkatow: sr(1), pamiecMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, diag: document.querySelector("[data-ujecie]")?.dataset.diag }; });
    const s = { uj, godz, gotowe, pliki, klatki: kl, klatkiCPUx4: kl4, ...gl };
    sceny.push(s); console.log(prof, uj, godz, JSON.stringify({ ...kl, cpu4: kl4, rys: gl.rysowan, troj: gl.trojkatow, ctx: gl.konteksty, zywe: gl.zywe, mb: gl.pamiecMB }));
    if (gl.rysowan > PROGI.rysowan) wynik.porazki.push(`${prof}/${uj}: ${gl.rysowan} wywołań rysowania na klatkę > ${PROGI.rysowan}`);
    if (gl.trojkatow > PROGI.trojkatow) wynik.porazki.push(`${prof}/${uj}: ${gl.trojkatow} trójkątów > ${PROGI.trojkatow}`);
    if (gl.pamiecMB && gl.pamiecMB > PROGI.pamiecMB) wynik.porazki.push(`${prof}/${uj}: pamięć JS ${gl.pamiecMB} MB > ${PROGI.pamiecMB}`);
    if (!gotowe) wynik.porazki.push(`${prof}/${uj}: scena nie była gotowa w 60 s`);
  }
  // utrata kontekstu WebGL sceny tła → bez błędów strony, menu dalej reaguje
  const przed = bledy.length;
  const utrata = await p.evaluate(async () => { const c = document.querySelector("[data-ujecie] canvas"); const g = c?.getContext("webgl2") || c?.getContext("webgl"); const ext = g?.getExtension("WEBGL_lose_context"); if (!ext) return { test: "brak" }; ext.loseContext(); await new Promise((r) => setTimeout(r, 1500)); return { test: "ok", menu: /Kontynuuj|Nowa kariera/.test(document.body.innerText) }; });
  wynik.profile[prof].utrataKontekstu = { ...utrata, noweBledy: bledy.length - przed };
  if (utrata.test === "ok" && (!utrata.menu || bledy.length > przed)) wynik.porazki.push(`${prof}: po utracie kontekstu WebGL menu nie działa albo są błędy`);
  // Liczy się to, ile kontekstów żyje NARAZ (limit iOS/Android): scena tła + portrety ≤ 3. Łącznie utworzonych dopuszczamy
  // o jeden więcej — wspólny renderer obrazów 3D (herby-odznaki, trofea) rysuje i sam się zwalnia po 2,5 s (2.1.8: na iPhonie
  // w menu powstaje go 1, żywy jest wtedy już tylko 1 kontekst). Próba WebGL (sondaWebgl) jest oddawana od razu.
  const maxCtx = Math.max(0, ...sceny.map((s) => s.konteksty));
  const maxZywe = Math.max(0, ...sceny.map((s) => s.zywe ?? s.konteksty));
  if (maxZywe > PROGI.kontekstow + 1) wynik.porazki.push(`${prof}: naraz żyje ${maxZywe} kontekstów WebGL (scena tła + portrety ≤ ${PROGI.kontekstow + 1})`);
  if (maxCtx > PROGI.kontekstow + 2) wynik.porazki.push(`${prof}: utworzono ${maxCtx} kontekstów WebGL (≤ ${PROGI.kontekstow + 2}: scena, portrety i samozwalniający się renderer obrazów)`);
  if (bledy.length) wynik.porazki.push(`${prof}: błędy strony: ${bledy[0]}`);
  await p.evaluate(() => { localStorage.removeItem("dz_ujecie"); localStorage.removeItem("dz_test_godz"); });
  await ctx.close();
}
await b.close();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
let html = `<!doctype html><meta charset="utf-8"><title>Sceny 3D ${esc(nazwa)}</title><style>body{font:14px system-ui;background:#0b1018;color:#e8edf3;margin:20px}img{width:180px;border:1px solid #334;margin-right:4px}td{vertical-align:top;padding:6px;border-bottom:1px solid #223}.zle{color:#ff6b6b}.ok{color:#7ddc8a}</style>
<h1>Studio silnika 3D — ${esc(nazwa)}</h1><h2 class="${wynik.porazki.length ? "zle" : "ok"}">${wynik.porazki.length ? `Bramka: ${wynik.porazki.length} przekroczeń` : "Bramka: OK"}</h2><ul>${wynik.porazki.map((x) => `<li class="zle">${esc(x)}</li>`).join("")}</ul>`;
for (const [prof, w] of Object.entries(wynik.profile)) {
  html += `<h2>${prof}</h2><p>Utrata kontekstu: ${esc(JSON.stringify(w.utrataKontekstu))}</p><table>`;
  for (const s of w.sceny) html += `<tr><td><b>${esc(s.uj)}</b> @${s.godz}<br>klatka ${s.klatki.medianaMs} ms (p95 ${s.klatki.p95Ms})<br>CPU×4: ${s.klatkiCPUx4.medianaMs} ms<br>rysowań ${s.rysowan} · trójkątów ${s.trojkatow}<br>konteksty WebGL ${s.konteksty} · JS ${s.pamiecMB ?? "?"} MB<br><small>${esc(s.diag)}</small></td><td>${s.pliki.map((f) => `<img src="${esc(f)}">`).join("")}</td></tr>`;
  html += `</table>`;
}
fs.writeFileSync(path.join(WY, "raport.html"), html);
console.log(`\nRaport: ${path.join(WY, "raport.html")}\n${wynik.porazki.length ? `BRAMKA: ${wynik.porazki.length} przekroczeń` : "BRAMKA: OK"}`);
process.exit(wynik.porazki.length ? 1 : 0);
