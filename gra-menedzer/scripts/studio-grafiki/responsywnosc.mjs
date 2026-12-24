#!/usr/bin/env node
// STUDIO GRAFICZNE — MACIERZ RESPONSYWNOŚCI: kluczowe ekrany gry × profile urządzeń (telefony iOS/Android, słaby Android CPU ×4,
// iPad pion/poziom, laptop 1280×800, MacBook 1440×900, Full HD 1920×1080) + pomiar płynności na każdym ekranie.
//   node scripts/studio-grafiki/responsywnosc.mjs <nazwa> [--katalog <szybki build>] [--profile wszystkie|telefony|…|a,b]
//        [--ekrany menu,pulpit,kadra,taktyka,terminarz,tabela,transfery,stadion3d,mecz] [--zapis <plik zapisu>] [--porownaj <katalog przebiegu „przed”>]
//        [--dopisz] (ponów wybrane profile, resztę zostaw) [--tylko-raport] (raport/arkusze z wynik.json)
// Ekrany kariery startują z JEDNEGO zapisu (Górnik Zabrze, Ekstraklasa), wstrzykiwanego do IndexedDB przed startem gry — każdy profil
// widzi ten sam stan. Bez --zapis zapis tworzy się raz przez UI (Nowa kariera) i trafia do <studio>/responsywnosc_zapis.txt.
// Mecz: menu → Szybki mecz → dwie drużyny → przedmecz asystenta → Rozpocznij mecz (3D na żywo).
// Pomiary (na ekran): długie zadania (liczba, najdłuższe), przewijanie kółkiem/dotykiem — średni czas klatki i % klatek > 20 ms (60 fps ≈ 16,7 ms),
// sceny 3D — klatki/s z requestAnimationFrame przez 4 s, rozdzielczość płótna (px urządzenia) względem rozmiaru na ekranie, układ (useUklad: telefon/tablet/desktop + skala).
// Wynik: <wyjście>/<profil>_<ekran>.png, wynik.json, raport.html, arkusz.png (macierz miniatur; z --porownaj: pary przed | po).
import { createRequire } from "node:module";
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import os from "node:os";
import { PROFILE, kontekstProfilu, wybierzProfile } from "./profile.mjs";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "responsywnosc";
const WY = path.resolve(arg("--wyjscie", path.join(TMP, nazwa))); fs.mkdirSync(WY, { recursive: true });
const KATALOG = path.resolve(arg("--katalog", path.join(TMP, "szybki")));
const PROF = wybierzProfile(arg("--profile"), Object.keys(PROFILE));
const EKRANY = (arg("--ekrany", "menu,pulpit,kadra,taktyka,terminarz,tabela,transfery,stadion3d,mecz")).split(",");
const POR = arg("--porownaj") ? path.resolve(arg("--porownaj")) : null;
const PLIK_ZAPISU = arg("--zapis", path.join(TMP, "responsywnosc_zapis.txt"));

function serwuj(k) {
  const typy = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".ttf": "font/ttf", ".wasm": "application/wasm", ".svg": "image/svg+xml" };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent((q.url ?? "/").split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(k, p);
    if (!f.startsWith(k) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": typy[path.extname(f).toLowerCase()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, zamknij: () => srv.close() })));
}

const serwer = await serwuj(KATALOG);
// przeglądarka uruchamiana od nowa dla każdego profilu — awaria karty/przeglądarki (mało pamięci) psuje tylko jeden profil
const uruchom = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"] });
let b = await uruchom();

async function nowaStrona(prof) {
  const ctx = await b.newContext({ ...kontekstProfilu(prof), locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    window.__lt = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: "longtask", buffered: true }); } catch {}
    try { localStorage.setItem("dz_samouczek", "1"); } catch {}
  });
  const p = await ctx.newPage(); const bledy = [];
  p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200))); p.on("dialog", (d) => d.accept().catch(() => {}));
  const cdp = await ctx.newCDPSession(p); if (PROFILE[prof].cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: PROFILE[prof].cpu });
  return { ctx, p, bledy };
}
const czekajMenu = async (p) => { for (let i = 0; i < 90; i++) { if (/Nowa kariera/.test((await p.textContent("body").catch(() => "")) || "")) return true; await p.waitForTimeout(1000); } return false; };
const zamknijNakladki = async (p) => {
  for (let i = 0; i < 6; i++) {
    const sam = p.getByText("Pomiń samouczek").first(); if (await sam.isVisible().catch(() => false)) { await sam.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300); continue; }
    const n = p.getByText(/^(Zamknij|Rozumiem|OK|✕|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) return;
    await n.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
  }
};
const klik = async (p, re, { ostatni = false, timeout = 15000 } = {}) => { await zamknijNakladki(p); const l = ostatni ? p.getByText(re).last() : p.getByText(re).first(); await l.waitFor({ state: "visible", timeout }); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout }); await p.waitForTimeout(500); };
const zakladka = (p, z) => klik(p, new RegExp(`^${z}$`), { ostatni: true });

// ——— zapis kariery (raz) ———
async function przygotujZapis() {
  if (fs.existsSync(PLIK_ZAPISU)) return fs.readFileSync(PLIK_ZAPISU, "utf8");
  const { ctx, p } = await nowaStrona("iphone");
  await p.goto(serwer.url, { timeout: 120000 }); await czekajMenu(p);
  try {
    await klik(p, "Nowa kariera", { ostatni: true }); await klik(p, "PKO BP Ekstraklasa", { ostatni: true });
    await klik(p, "Górnik Zabrze", { ostatni: true });
    const wyb = p.getByText("Wybierz ›").last(); if (await wyb.isVisible().catch(() => false)) await wyb.click().catch(() => {}); // niektóre wersje startują od razu po dotknięciu klubu
  } catch (e) { await p.screenshot({ path: path.join(WY, "zapis_blad.png") }); throw e; }
  await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }); await zamknijNakladki(p); await p.waitForTimeout(5000);
  const z = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open("dziewiatka", 1); r.onsuccess = () => { const q = r.result.transaction("kv", "readonly").objectStore("kv").get("menedzer-zapis-1"); q.onsuccess = () => { const v = q.result ?? null; /* G2-F: gzip (ui/zapisGzip.ts) */ (v && v.f === "gz1" ? new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : Promise.resolve(v)).then(ok, () => ok(null)); }; q.onerror = () => ok(null); }; r.onerror = () => ok(null); }));
  await ctx.close();
  if (typeof z !== "string") throw new Error("nie udało się odczytać zapisu kariery z IndexedDB");
  fs.writeFileSync(PLIK_ZAPISU, z); return z;
}
const wstrzyknijZapis = (p, z) => p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
  r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), z);

// ——— pomiary ———
async function pomiar(p, prof, { trzyD = false } = {}) {
  const desktop = PROFILE[prof].rodzaj === "desktop";
  const uklad = await p.evaluate(() => { const r = getComputedStyle(document.documentElement); return { typ: r.getPropertyValue("--dz-uklad").trim() || "(brak)", skala: +(r.getPropertyValue("--dz-skala").trim() || 1) }; });
  // przewijanie: największy przewijany kontener; komputer — kółko myszy (prawdziwe zdarzenia wheel), telefon — scrollTop w rAF
  const sc = await p.evaluate(() => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 80 && e.clientHeight > 200; }).sort((x, y) => y.clientWidth * y.clientHeight - x.clientWidth * x.clientHeight)[0];
    if (!s) return null; s.setAttribute("data-dz-pomiar", "1"); const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 300) }; });
  let przewijanie = null;
  if (sc) {
    await p.evaluate(() => { window.__kl = []; let o = performance.now(); window.__klStop = false; const f = (n) => { window.__kl.push(n - o); o = n; if (!window.__klStop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    if (desktop) { await p.mouse.move(sc.x, sc.y); for (let i = 0; i < 24; i++) { await p.mouse.wheel(0, i < 12 ? 120 : -120); await p.waitForTimeout(32); } }
    else await p.evaluate(async () => { const s = document.querySelector("[data-dz-pomiar]"); for (let k = 0; k < 40; k++) { s.scrollTop += 60 * (k < 20 ? 1 : -1); await new Promise((r) => requestAnimationFrame(r)); } });
    await p.waitForTimeout(300);
    przewijanie = await p.evaluate(() => { window.__klStop = true; const t = window.__kl.slice(2); const sr = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length); return { klatek: t.length, sredniaMs: +sr.toFixed(1), fps: +(1000 / sr).toFixed(0), ponad20: +((t.filter((x) => x > 20).length / Math.max(1, t.length)) * 100).toFixed(0) }; });
  }
  let scena = null;
  if (trzyD) scena = await p.evaluate(async () => {
    const c = [...document.querySelectorAll("canvas")].map((x) => ({ x, r: x.getBoundingClientRect() })).filter((o) => o.r.width > 100 && o.r.height > 80).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    const t = []; let o = performance.now(); await new Promise((r) => { const t0 = o; const f = (n) => { t.push(n - o); o = n; if (n - t0 < 4000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
    t.shift(); const sr = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
    return { fps: +(1000 / sr).toFixed(0), p95Ms: +[...t].sort((a, b) => a - b)[Math.floor(t.length * 0.95)]?.toFixed(1), plotno: c ? `${c.x.width}×${c.x.height}` : null, naEkranie: c ? `${Math.round(c.r.width)}×${Math.round(c.r.height)}` : null,
      gestosc: c ? +(c.x.width / c.r.width).toFixed(2) : null, dpr: devicePixelRatio, ekran: `${innerWidth}×${innerHeight}`, wypelnienie: c ? +((c.r.width * c.r.height) / (innerWidth * innerHeight) * 100).toFixed(0) : null };
  });
  const lt = await p.evaluate(() => { const l = window.__lt || []; window.__lt = []; return { dlugie: l.length, najdluzszeMs: Math.round(Math.max(0, ...l)) }; });
  return { uklad, przewijanie, scena, ...lt };
}

// --dopisz: wyniki innych profili z poprzedniego przebiegu w tym katalogu zostają (ponowienie wybranych profili)
const STARY = (process.argv.includes("--dopisz") || process.argv.includes("--tylko-raport")) && fs.existsSync(path.join(WY, "wynik.json")) ? JSON.parse(fs.readFileSync(path.join(WY, "wynik.json"), "utf8")) : null;
const wynik = { katalog: KATALOG, profile: { ...(STARY?.profile ?? {}) }, czas: new Date().toISOString() };
const TYLKO_RAPORT = process.argv.includes("--tylko-raport"); // raport i arkusze z istniejącego wynik.json (np. po dopisaniu „przed”)
const zapis = !TYLKO_RAPORT && EKRANY.some((e) => e !== "menu" && e !== "mecz") ? await przygotujZapis() : null;
for (const prof of TYLKO_RAPORT ? [] : PROF) {
  try { await b.close(); } catch {} b = await uruchom();
  let st; try { st = await nowaStrona(prof); } catch (e) { wynik.profile[prof] = { opis: PROFILE[prof].opis, ekrany: {}, bledy: [`start: ${String(e.message).slice(0, 120)}`] }; continue; }
  const { ctx, p, bledy } = st; const ekr = {}; wynik.profile[prof] = { opis: PROFILE[prof].opis, ekrany: ekr, bledy };
  const zrob = async (n, akcja, opc = {}) => {
    if (!EKRANY.includes(n)) return; const t0 = Date.now();
    try { await akcja(); await p.waitForTimeout(opc.czekaj ?? 1800);
      // ekrany zakładek od góry (zakładka pamięta przewinięcie z poprzedniej wizyty) — porównywalne zrzuty przed/po
      if (!opc.trzyD) await p.evaluate(() => { for (const e of document.querySelectorAll("div")) { if (e.scrollTop > 0 && e.scrollHeight > e.clientHeight) e.scrollTop = 0; } });
      await p.waitForTimeout(300); await p.evaluate(() => { window.__lt = []; });
      const f = path.join(WY, `${prof}_${n}.png`); await p.screenshot({ path: f, timeout: 20000 });
      ekr[n] = { ok: true, plik: path.basename(f), ms: Date.now() - t0, ...(await pomiar(p, prof, opc)) };
    } catch (e) { const f = path.join(WY, `${prof}_${n}.png`); await p.screenshot({ path: f, timeout: 20000 }).catch(() => {}); ekr[n] = { ok: false, plik: path.basename(f), blad: String(e.message).split("\n")[0].slice(0, 200) }; }
    console.log(prof, n, JSON.stringify(ekr[n]));
  };
  try {
    await p.goto(serwer.url, { timeout: 120000 }); await czekajMenu(p);
    if (zapis) { await wstrzyknijZapis(p, zapis); await p.reload({ timeout: 120000 }); await czekajMenu(p); }
    await zrob("menu", async () => { await p.waitForTimeout(2500); });
    if (zapis) {
      await klik(p, "Kontynuuj karierę", { timeout: 60000 }); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }); await zamknijNakladki(p);
      await zrob("pulpit", async () => { await zakladka(p, "Klub"); });
      await zrob("kadra", async () => { await zakladka(p, "Skład"); await klik(p, /👥 Kadra$/); });
      await zrob("taktyka", async () => { await zakladka(p, "Skład"); await klik(p, /📋 Taktyka$/); });
      await zrob("terminarz", async () => { await zakladka(p, "Mecze"); });
      await zrob("tabela", async () => { await zakladka(p, "Tabela"); });
      await zrob("transfery", async () => { await zakladka(p, "Transfery"); });
      await zrob("stadion3d", async () => {
        await zakladka(p, "Więcej"); for (let i = 0; i < 3; i++) { const w = p.getByText(/^‹?\s*Wstecz$/).first(); if (!(await w.isVisible().catch(() => false))) break; await w.click().catch(() => {}); await p.waitForTimeout(400); }
        await klik(p, /^Mój klub$/); const nag = p.getByText("🏟 Stadion z lotu ptaka").first(); await nag.waitFor({ state: "attached", timeout: 60000 });
        await nag.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); // nagłówek sekcji u góry → scena 3D na ekranie
      }, { trzyD: true, czekaj: 9000 });
    }
    if (EKRANY.includes("mecz")) {
      if (zapis) { // Esc zamyka okna (ds/wstecz), potem „Menu” (nagłówek na telefonie, „Menu główne” w bocznym pasku na komputerze)
        for (let i = 0; i < 3; i++) { await p.keyboard.press("Escape").catch(() => {}); await p.waitForTimeout(500); }
        await zakladka(p, "Klub").catch(() => {}); await klik(p, /^Menu( główne)?$/, { ostatni: true }).catch(() => {}); await czekajMenu(p); await p.waitForTimeout(2500); }
      await zrob("mecz", async () => {
        await klik(p, /^Szybki mecz/, { ostatni: true }); await p.waitForTimeout(2500);
        const wiersze = p.getByText("›", { exact: true }); await wiersze.nth(1).waitFor({ timeout: 30000 });
        await wiersze.nth(0).click(); await p.waitForTimeout(300); await wiersze.nth(1).click(); await p.waitForTimeout(300);
        await klik(p, "▶ Graj mecz"); await klik(p, /Zasymuluj przedmecz/, { timeout: 60000 });
        await klik(p, "▶ Rozpocznij mecz", { timeout: 90000 });
      }, { trzyD: true, czekaj: 9000 });
    }
  } catch (e) { bledy.push(`przebieg: ${String(e.message).split("\n")[0].slice(0, 200)}`); }
  await p.goto("about:blank").catch(() => {}); await ctx.close().catch(() => {});
  fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
}

// ——— raport i arkusz (macierz miniatur: wiersze = ekrany, kolumny = profile; z --porownaj pary przed | po) ———
const WSZ = Object.keys(PROFILE).filter((x) => wynik.profile[x]); // wszystkie profile w wynik.json (także dopisane wcześniej)
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const opisPomiaru = (e) => !e ? "—" : !e.ok ? `<span class=z>✘ ${esc(e.blad)}</span>` : [
  `${esc(e.uklad?.typ)} ×${e.uklad?.skala}`, e.przewijanie ? `przewijanie ${e.przewijanie.fps} kl./s, ${e.przewijanie.ponad20}% > 20 ms` : "", e.scena ? `3D ${e.scena.fps} kl./s (p95 ${e.scena.p95Ms} ms), płótno ${e.scena.plotno} na ${e.scena.naEkranie} (${e.scena.wypelnienie}% ekranu, gęstość ${e.scena.gestosc}/dpr ${e.scena.dpr})` : "",
  `długie zadania ${e.dlugie} (max ${e.najdluzszeMs} ms)`].filter(Boolean).join("<br>");
const PRZED = POR && fs.existsSync(path.join(POR, "wynik.json")) ? JSON.parse(fs.readFileSync(path.join(POR, "wynik.json"), "utf8")) : null;
const img = (kat, plik, h) => plik && fs.existsSync(path.join(kat, plik)) ? `<img src="file://${esc(path.join(kat, plik))}" style="height:${h}px">` : `<div class=brak style="height:${h}px">—</div>`;
const H = 300;
let html = `<!doctype html><meta charset="utf-8"><title>Responsywność ${esc(nazwa)}</title><style>body{font:13px system-ui;background:#0b1018;color:#e8edf3;margin:16px}table{border-collapse:collapse}td,th{vertical-align:top;padding:6px;border:1px solid #223;text-align:center}img{display:block;margin:auto;border:1px solid #334;max-width:520px;object-fit:contain}small{color:#9fb0c4;display:block;max-width:300px;margin:auto}.z{color:#ff6b6b}.brak{width:140px;display:flex;align-items:center;justify-content:center;color:#556}.para{display:flex;gap:4px;justify-content:center}.para b{font-size:10px;color:#9fb0c4}</style>
<h1>Macierz responsywności — ${esc(nazwa)}${PRZED ? " (przed | po)" : ""}</h1><table><tr><th>ekran</th>${WSZ.map((pr) => `<th>${esc(pr)}<br><small>${esc(PROFILE[pr].opis)}</small></th>`).join("")}</tr>`;
for (const n of EKRANY) {
  html += `<tr><th>${esc(n)}</th>`;
  for (const pr of WSZ) { const e = wynik.profile[pr]?.ekrany[n]; const ep = PRZED?.profile[pr]?.ekrany?.[n];
    html += `<td>${PRZED ? `<div class=para><div><b>przed</b>${img(POR, ep?.plik, H)}<small>${opisPomiaru(ep)}</small></div><div><b>po</b>${img(WY, e?.plik, H)}<small>${opisPomiaru(e)}</small></div></div>` : `${img(WY, e?.plik, H)}<small>${opisPomiaru(e)}</small>`}</td>`; }
  html += `</tr>`;
}
html += `</table>`;
fs.writeFileSync(path.join(WY, "raport.html"), html);
// arkusz PNG: ta sama macierz wyrenderowana do jednego obrazu (osobny arkusz na profil — duże obrazy z wszystkich profili przekraczają limity)
try { await b.close(); } catch {} b = await uruchom();
const ark = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }); const pa = await ark.newPage();
for (const pr of WSZ) {
  const kom = EKRANY.map((n) => { const e = wynik.profile[pr]?.ekrany[n]; const ep = PRZED?.profile[pr]?.ekrany?.[n];
    return `<div class=k><h3>${esc(n)}</h3>${PRZED ? `<div class=para><div><b>przed</b>${img(POR, ep?.plik, H)}</div><div><b>po</b>${img(WY, e?.plik, H)}</div></div>` : img(WY, e?.plik, H)}<small>${opisPomiaru(e)}</small></div>`; }).join("");
  const plikArk = path.join(WY, `arkusz_${pr}.html`);
  fs.writeFileSync(plikArk, `<!doctype html><meta charset="utf-8"><style>body{font:12px system-ui;background:#0b1018;color:#e8edf3;margin:10px;width:max-content}h2{margin:4px 0 8px}.siatka{display:grid;grid-template-columns:repeat(3,auto);gap:10px}.k{background:#121a26;padding:6px;border-radius:8px}h3{margin:2px 0 4px;font-size:13px}img{display:block;border:1px solid #334;max-width:${PRZED ? 380 : 560}px;object-fit:contain}small{color:#9fb0c4;display:block;max-width:${PRZED ? 760 : 560}px}.z{color:#ff6b6b}.brak{width:120px;display:flex;align-items:center;justify-content:center;color:#556}.para{display:flex;gap:4px}.para b{font-size:10px;color:#9fb0c4}</style>
<h2>${esc(pr)} — ${esc(PROFILE[pr].opis)}${PRZED ? " · przed | po" : ""}</h2><div class=siatka>${kom}</div>`);
  try { await pa.goto(`file://${plikArk}`, { waitUntil: "load" }); await pa.screenshot({ path: path.join(WY, `arkusz_${pr}.png`), fullPage: true }); }
  catch (e) { console.log(`arkusz ${pr}: ${String(e.message).split("\n")[0]} (HTML: ${plikArk})`); }
}
await ark.close(); await b.close(); serwer.zamknij();
console.log(`\nRaport: ${path.join(WY, "raport.html")}\nArkusze: ${path.join(WY, "arkusz_<profil>.png")}`);
