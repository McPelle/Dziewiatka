#!/usr/bin/env node
// Generator studia grafiki — PRZEJŚCIA MIĘDZY EKRANAMI (kurtyna/wipe). Na szybkim buildzie (szybki.sh) nagrywa prawdziwe klatki
// (CDP Page.startScreencast) po każdej akcji gracza i składa z nich taśmę filmową (klatki co ~kilkadziesiąt ms z podpisem czasu):
//   menu → Nowa kariera, menu → Wczytaj, wybór klubu → kariera, zmiana zakładki, kariera → Menu.
// Równolegle mierzy płynność w stronie (odstępy requestAnimationFrame przy CPU ×N): średnia, p95, klatki > 34 ms i > 50 ms.
// Opcje: --profil iphone|android|oba (domyślnie oba), --cpu 1 (swiftshader już jest wolny; ×4 sensowne z --tlo-2d), --tlo-2d (bez scen 3D tła: dz_3d=0 — mierzy samo przejście, bez kosztu programowego WebGL), --ogranicz-ruch (prefers-reduced-motion: reduce),
//        --wolniej 4 (Web Animations / CSS zwolnione N× przez CDP Animation.setPlaybackRate — do oceny pojedynczych klatek).
// Wynik: <wyjście>/<profil>_<scena>_tasma.png, <wyjście>/przejscia.json, <wyjście>/index.html.
//   node scripts/studio-grafiki/generatory/przejscia.mjs <wyjście> [--katalog <build>] [--profil iphone] [--cpu 4] [--ogranicz-ruch]
import { createRequire } from "node:module"; import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: przejscia.mjs <wyjście> [--profil iphone|android|oba] [--cpu 4] [--ogranicz-ruch]"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const CPU = +arg("--cpu", "1"), WOLNIEJ = +arg("--wolniej", "1"), OGR = process.argv.includes("--ogranicz-ruch"), TLO2D = process.argv.includes("--tlo-2d");
const KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const wybrane = arg("--profil", "oba") === "oba" ? ["iphone", "android"] : [arg("--profil")];
// wolny port od systemu (losowy z zakresu 8xxx potrafił trafić w serwer innego agenta i zrzuty pokazywały CUDZY build)
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const p = n.address().port; n.close(() => r(p)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wynik = { cpu: CPU, wolniej: WOLNIEJ, ograniczRuch: OGR, profile: {} };

// licznik klatek w stronie: odstępy rAF od startu nagrania
const startPomiaru = () => { window.__kl = []; let o = performance.now(); const f = (n) => { if (!window.__kl) return; window.__kl.push(n - o); o = n; requestAnimationFrame(f); }; requestAnimationFrame(f); };
const stopPomiaru = () => { const t = (window.__kl || []).slice(1); window.__kl = null; const s = [...t].sort((a, b) => a - b);
  return { klatek: t.length, sredniaMs: t.length ? +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1) : 0, p95Ms: s.length ? +s[Math.floor(s.length * 0.95)].toFixed(1) : 0, ponad34: t.filter((x) => x > 34).length, ponad50: t.filter((x) => x > 50).length, maksMs: s.length ? +s[s.length - 1].toFixed(0) : 0 }; };

for (const prof of wybrane) {
  const P = PROFILE[prof]; const ctx = await b.newContext({ ...P.kontekst, deviceScaleFactor: 2, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block", reducedMotion: OGR ? "reduce" : "no-preference" });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const cdp = await ctx.newCDPSession(p);
  const sceny = []; wynik.profile[prof] = { sceny, bledy };
  const czekaj = (ms) => p.waitForTimeout(ms);
  const znajdz = async (t, dok) => { const el = typeof t === "string" ? p.getByText(t, { exact: !!dok }).last() : t; await el.waitFor({ state: "visible", timeout: 20000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); return el; };
  const klik = async (t, dok) => { try { await (await znajdz(t, dok)).click({ timeout: 6000 }); return true; } catch { console.log("  brak:", t); return false; } };

  // nagranie sceny: screencast + pomiar rAF, akcja = kliknięcie; klatki z czasem względem kliknięcia
  async function nagraj(nazwa, tekst, { dok = false, ms = 1600 } = {}) {
    let el; try { el = await znajdz(tekst, dok); } catch { console.log(prof, nazwa, "— brak przycisku", tekst); return; }
    const klatki = []; const h = (f) => { klatki.push({ t: f.metadata.timestamp * 1000, d: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); };
    cdp.on("Page.screencastFrame", h);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
    if (WOLNIEJ > 1) await cdp.send("Animation.enable").then(() => cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / WOLNIEJ })).catch(() => {});
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 82, everyNthFrame: 1 });
    await czekaj(250); await p.evaluate(startPomiaru);
    const t0 = Date.now(); await el.click({ timeout: 45000, noWaitAfter: true }).catch((e) => console.log("  klik nieudany:", String(e.message).slice(0, 80)));
    await czekaj(ms * WOLNIEJ);
    const plynnosc = await p.evaluate(stopPomiaru);
    await cdp.send("Page.stopScreencast"); cdp.off("Page.screencastFrame", h);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    if (WOLNIEJ > 1) await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 }).catch(() => {});
    // taśma: do 10 klatek rozłożonych równo w czasie (od kliknięcia), z podpisem „+N ms”
    const kat2 = path.join(WY, `${prof}_${nazwa}`); fs.rmSync(kat2, { recursive: true, force: true }); fs.mkdirSync(kat2, { recursive: true });
    const po = klatki.filter((k) => k.t >= t0 - 40); const wyb = [];
    const N = Math.min(10, po.length); for (let i = 0; i < N; i++) { const k = po[Math.round((i * (po.length - 1)) / Math.max(1, N - 1))]; if (!wyb.includes(k)) wyb.push(k); }
    const pliki = wyb.map((k, i) => { const f = path.join(kat2, `${String(i).padStart(2, "0")}.jpg`); fs.writeFileSync(f, Buffer.from(k.d, "base64")); return { f, ms: Math.round((k.t - t0) / WOLNIEJ) }; });
    const tasma = path.join(WY, `${prof}_${nazwa}_tasma.png`);
    if (pliki.length) spawnSync("montage", [...pliki.flatMap(({ f, ms }) => ["-label", `+${ms} ms`, f]), "-tile", `${pliki.length}x1`, "-geometry", "+4+4", "-resize", "390x", "-background", "#0b1018", "-fill", "#ffce47", "-pointsize", "22", tasma]);
    const s = { nazwa, klatekNagrania: klatki.length, plynnosc, tasma: path.basename(tasma) }; sceny.push(s);
    console.log(prof, nazwa, JSON.stringify(plynnosc), `klatek nagrania: ${klatki.length}`);
    await czekaj(600);
  }

  await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); }); if (TLO2D) await p.evaluate(() => localStorage.setItem("dz_3d", "0"));
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(3000);
  await nagraj("menu_wczytaj", "Wczytaj");
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(3000);
  await nagraj("menu_nowa", "Nowa kariera");
  await czekaj(1500); await klik(LIGA); await czekaj(1500);
  const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
  await nagraj("start_kariery", wiersz.getByText("Wybierz ›").last(), { ms: 2600 });
  await czekaj(5000); await klik("Pomiń samouczek"); await czekaj(1500);
  await nagraj("zakladka_sklad", "Skład", { dok: true, ms: 900 });
  await nagraj("kariera_menu", "Menu", { dok: true, ms: 1500 });
  await czekaj(2500);
  await nagraj("menu_kontynuuj", "Kontynuuj", { ms: 2200 });
  await ctx.close();
}
await b.close(); serwer.kill();
fs.writeFileSync(path.join(WY, "przejscia.json"), JSON.stringify(wynik, null, 1));
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
fs.writeFileSync(path.join(WY, "index.html"), `<!doctype html><meta charset="utf-8"><title>Przejścia</title><style>body{font:14px system-ui;background:#0b1018;color:#e8edf3;margin:20px}img{width:100%;border:1px solid #334}</style>
<h1>Przejścia między ekranami — CPU ×${CPU}${OGR ? " · ogranicz ruch" : ""}${WOLNIEJ > 1 ? ` · zwolnione ${WOLNIEJ}×` : ""}</h1>` +
  Object.entries(wynik.profile).map(([pr, w]) => `<h2>${pr}</h2>${w.bledy.length ? `<p style="color:#f66">błędy: ${esc(w.bledy.join(" | "))}</p>` : ""}` + w.sceny.map((s) => `<h3>${s.nazwa}</h3><p>${esc(JSON.stringify(s.plynnosc))}</p><img src="${s.tasma}">`).join("")).join(""));
console.log(`Raport: ${path.join(WY, "index.html")}`);
