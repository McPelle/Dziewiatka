#!/usr/bin/env node
// Łatka „punkt 44” w PRAWDZIWEJ przeglądarce (Chromium z Playwright, profil telefonu): mała sztuczna gra złożona dokładnie jak
// wydanie (scripts/paczka/wydanie.mjs → index.html z ładowaniem i paskiem, sw.js, wersja-gry.json), serwer w Node z kolejnymi
// wydaniami, dławieniem łącza i nagłówkami jak GitHub Pages (Cache-Control: max-age=600 dla WSZYSTKIEGO — także index.html i sw.js).
//  A. pierwsze uruchomienie 1.0.1; gracz zamyka grę, wychodzi 10 łatek; rano jedno otwarcie → ekran „Aktualizacja do wersji
//     1.0.11 — pobieranie a / b MB — n%” (zrzut), sama zmiana wersji, 0 kliknięć, stara wersja nie startuje;
//  B. łatka w trakcie gry → pasek postępu u góry (zrzut), potem „Uruchom ponownie” (zrzut) → jedno tapnięcie → 1.0.12, zapis kariery;
//  C. wolne łącze → „Wolne połączenie…” i „Zagraj w obecnej wersji” (zrzut) → gra od razu;
//  D. serwer nie odpowiada (lie-fi) → start zapamiętanej wersji po limicie sprawdzenia; brak sieci → start od razu.
//   node scripts/latka-aktualizacja/przegladarka.mjs [--wyjscie <katalog zrzutów>]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createHash, randomBytes } from "node:crypto";
import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { zlozWersje } = await import(pathToFileURL(path.join(GRA, "scripts/paczka/wydanie.mjs")).href);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad"))); fs.mkdirSync(WY, { recursive: true });
const sha = (b, n = 16) => createHash("sha1").update(b).digest("hex").slice(0, n);
const spij = (ms) => new Promise((r) => setTimeout(r, ms));
let bledy = 0, testow = 0; const zrzuty = [];
const ok = (w, t) => { testow++; if (w) console.log(`  ✓ ${t}`); else { bledy++; console.log(`  ✗ ${t}`); } };

// ───── sztuczne wydania ─────
const IKONA = fs.readFileSync(path.join(GRA, "assets/ikona/ikona9-180.png"));
const ikonaStartu = "data:image/png;base64," + IKONA.toString("base64");
const wyd = new Map();
function wydanie(k) {
  if (wyd.has(k)) return wyd.get(k);
  const numer = `1.0.${k}`, pliki = new Map();
  const js = (n, b) => { const f = `${n}-${sha(b)}.js`; pliki.set("./_expo/static/js/web/" + f, b); return f; };
  const gra = `(function(){var r=document.getElementById("root"),d=document.createElement("div");d.id="gra";d.textContent="Gra ${numer}";
d.setAttribute("style","color:#ffce47;background:#0b1626;font:800 26px -apple-system,system-ui,sans-serif;padding:120px 24px;flex:1;text-align:center");r.appendChild(d);
window.__dzEkranGry="menu";window.__dzPrzedPrzeladowaniem=function(){localStorage.setItem("dz_zapisy",String(+(localStorage.getItem("dz_zapisy")||0)+1));return Promise.resolve();};})();\n`;
  const start = js("index", Buffer.from(gra + "/*" + randomBytes(220_000).toString("base64") + "*/"));
  const wspolna = js("wspolna", Buffer.from("/*" + Buffer.alloc(1_100_000, 7).toString("base64") + "*/"));
  const czesc = js("czesc", Buffer.from(`/* część ${numer} */` + "/*" + randomBytes(2_200_000).toString("base64") + "*/"));
  pliki.set("./manifest.webmanifest", Buffer.from(JSON.stringify({ name: "Dziewiątka", start_url: "./", display: "standalone" })));
  pliki.set("./ikona-180.png", IKONA);
  pliki.set("./index.html", Buffer.alloc(0));
  const w = zlozWersje({ pliki: [...pliki.keys()], czytaj: (p) => pliki.get(p), rozmiar: (p) => pliki.get(p).length, startowe: [start], leniwe: [wspolna, czesc], paczki: [],
    hash: sha(start + czesc, 10), numer, wIk: "1", ikonaStartu });
  pliki.set("./index.html", Buffer.from(w.html)); pliki.set("./sw.js", Buffer.from(w.sw)); pliki.set("./wersja-gry.json", Buffer.from(w.json));
  const W = { k, numer, wersja: w.wersja, pliki }; wyd.set(k, W); return W;
}

// ───── serwer (jak GitHub Pages: max-age=600 dla wszystkiego) z dławieniem łącza ─────
const S = { k: 1, kbs: 0, tryb: "ok", bajty: 0, zapytania: [] };
let wiadro = 0; setInterval(() => { if (S.kbs) wiadro = Math.min(wiadro + (S.kbs * 1024) / 20, (S.kbs * 1024) / 4); }, 50).unref();
const TYP = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const srv = http.createServer(async (q, r) => {
  if (S.tryb === "offline") { q.socket.destroy(); return; }
  if (S.tryb === "wisi") return; // lie-fi: połączenie jest, odpowiedzi brak
  let p = "." + decodeURIComponent(q.url.split("?")[0]); if (p === "./") p = "./index.html";
  S.zapytania.push(q.url);
  const b = wydanie(S.k).pliki.get(p);
  if (!b) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYP[path.extname(p)] || "application/octet-stream", "Content-Length": b.length, "Cache-Control": "max-age=600" });
  if (!S.kbs) { S.bajty += b.length; return r.end(b); }
  await spij(60);
  for (let i = 0; i < b.length;) {
    if (r.destroyed) return;
    if (S.tryb !== "ok") { r.destroy(); return; }
    const n = Math.min(16384, b.length - i, Math.floor(wiadro)); if (n <= 0) { await spij(25); continue; }
    wiadro -= n; const k = b.subarray(i, i + n); i += n; S.bajty += n;
    if (!r.write(k)) await new Promise((ok) => r.once("drain", ok));
  }
  r.end();
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const URL_GRY = `http://127.0.0.1:${srv.address().port}/`;

const przegl = await chromium.launch();
const tel = devices["iPhone 13"];
const kontekst = await przegl.newContext({ viewport: tel.viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: tel.userAgent, locale: "pl-PL", serviceWorkers: "allow" });

const zrzut = async (p, n) => { const f = path.join(WY, `akt44_${n}.png`); await p.screenshot({ path: f }); zrzuty.push(f); console.log(`    zrzut: ${f}`); };
const tekstGry = (p) => p.evaluate(() => document.getElementById("gra")?.textContent || null).catch(() => null);
const czekajGre = async (p, numer, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await tekstGry(p)) === "Gra " + numer) return Date.now() - t0; await spij(50); } return -1; };
const stanEkranu = (p) => p.evaluate(() => { const g = (id) => document.getElementById(id); return { napis: g("aktNapis")?.textContent || null, szczegol: g("aktSzczegol")?.textContent || null, pasek: g("aktPasek")?.style.width || null, wolno: g("aktWolno")?.style.display === "block" ? g("aktWolno").textContent : null, stara: g("aktStara")?.style.display === "inline-block", gra: g("gra")?.textContent || null }; }).catch(() => null);
const pasek = (p) => p.evaluate(() => { const e = document.getElementById("nowa-wersja"); const s = window.__dzPasekAktualizacji?.stan(); const r = e.getBoundingClientRect(); return { ...s, widac: getComputedStyle(e).display !== "none" && e.classList.contains("widoczny"), y: Math.round(r.top), dol: Math.round(r.bottom), h: innerHeight, pe: getComputedStyle(e).pointerEvents }; }).catch(() => null);

try {
  // ───── A ─────
  console.log("\nA. 10 łatek przespanych — jedno otwarcie gry");
  S.k = 1;
  let p = await kontekst.newPage();
  await p.goto(URL_GRY); const t1 = await czekajGre(p, "1.0.1", 30000);
  await p.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.ready, null, { timeout: 30000 });
  await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return r && r.active && r.active.state === "activated" && !r.installing; }, null, { timeout: 30000 });
  ok(t1 >= 0, `pierwsze uruchomienie: gra 1.0.1 (${t1} ms), service worker zainstalowany`);
  await p.evaluate(() => { localStorage.setItem("dz_kariera", "Legia 2027"); return caches.open("dz-glosy-1").then((c) => c.put("/glosy/pl.onnx", new Response("glos"))); });
  await p.close();
  S.k = 11; S.kbs = 1100; S.bajty = 0; S.zapytania = [];
  p = await kontekst.newPage();
  let nawigacji = 0; p.on("framenavigated", (f) => { if (f === p.mainFrame()) nawigacji++; });
  const proby = []; let staraGra = false, zrobiony = false, wyglad = null;
  const tA = Date.now();
  await p.goto(URL_GRY);
  while (Date.now() - tA < 90000) {
    const s = await stanEkranu(p);
    if (s?.gra === "Gra 1.0.1") staraGra = true;
    if (s?.gra === "Gra 1.0.11") break;
    if (s?.szczegol) { proby.push(s); const m = /— (\d+)%$/.exec(s.szczegol); if (!zrobiony && m && +m[1] >= 35) { zrobiony = true; await zrzut(p, "start_pobieranie"); wyglad = await p.evaluate(() => { const g = (id) => document.getElementById(id)?.textContent || ""; return { w: g("aktWersja"), pr: g("aktProc"), mb: g("aktMB"), st: g("aktStan"), kl: document.getElementById("start")?.className, zm: getComputedStyle(document.documentElement).getPropertyValue("--dzm-k-akcent").trim() }; }).catch(() => null); } }
    await spij(80);
  }
  const czas = Date.now() - tA, koniec = await tekstGry(p);
  console.log(`  ${proby.length} próbek; np. ${[...new Set(proby.map((x) => `„${x.napis} — ${x.szczegol}”`))].filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 5)) === 0).join(", ")}`);
  ok(koniec === "Gra 1.0.11", `gra w najnowszej wersji 1.0.11 po ${(czas / 1000).toFixed(1)} s, pobrano ${(S.bajty / 1048576).toFixed(1)} MB`);
  ok(!staraGra, "stara wersja 1.0.1 nie wystartowała");
  ok(nawigacji === 2, `jedno przejście: ${nawigacji} wczytania strony (otwarcie + przejście na nową), 0 kliknięć`);
  const pr = proby.map((x) => /— (\d+)%$/.exec(x.szczegol)).filter(Boolean).map((m) => +m[1]);
  ok(pr.length >= 5 && pr.every((x, i) => i === 0 || x >= pr[i - 1]), `procent rośnie monotonicznie: ${[...new Set(pr)].join(" → ")}`);
  ok(proby.some((x) => /^Pobieranie \d+,\d \/ \d+,\d MB — \d+%$/.test(x.szczegol)) && proby.every((x) => x.napis === "Aktualizacja do wersji 1.0.11"), "ekran: „Aktualizacja do wersji 1.0.11” + „Pobieranie a / b MB — n%”");
  // wygląd (poprawka „ekran aktualizacji”): numer wersji, % i MB osobno, ekran w stylu gry, kolory z motywu (src/ui/motywGry.json)
  ok(wyglad && wyglad.w === "1.0.11" && /^\d+%$/.test(wyglad.pr) && /^\d+,\d \/ \d+,\d MB$/.test(wyglad.mb) && wyglad.st === "Pobieranie" && /dz-ekran/.test(wyglad.kl) && wyglad.zm === "#ffce47",
    `ekran w stylu gry: wersja „${wyglad?.w}”, „${wyglad?.pr}”, „${wyglad?.mb}”, akcent motywu ${wyglad?.zm}`);
  ok(!S.zapytania.some((u) => /\/(manifest\.webmanifest|ikona-180\.png)(\?|$)/.test(u)), "manifest i ikona nie pobrane ponownie (ten sam skrót — kopia z poprzedniej wersji)");
  const dane = await p.evaluate(async () => ({ k: localStorage.getItem("dz_kariera"), g: await (await (await caches.open("dz-glosy-1")).match("/glosy/pl.onnx"))?.text(), rdzenie: (await caches.keys()).filter((k) => k.startsWith("dz-rdzen-")) }));
  ok(dane.k === "Legia 2027" && dane.g === "glos", "zapis kariery i pamięć głosów nietknięte");
  ok(dane.rdzenie.length === 1 && dane.rdzenie[0] === "dz-rdzen-" + wydanie(11).wersja, `w pamięci tylko rdzeń 1.0.11 (${dane.rdzenie.join(", ")})`);

  // ───── B ─────
  console.log("\nB. Łatka w trakcie gry — pasek postępu, potem jedno „Uruchom ponownie”");
  await p.evaluate(() => { window.__dzEkranGry = "gra"; });
  S.k = 12; S.kbs = 350;
  await p.evaluate(() => window.__dzAktualizacja.sprawdzTeraz("okresowo"));
  let pp = null; const tB = Date.now();
  while (Date.now() - tB < 30000) { pp = await pasek(p); if (pp?.widac && pp.tryb === "postep" && /— \d+%/.test(pp.tekst) && !/— 0%/.test(pp.tekst)) break; await spij(100); }
  await spij(400); pp = await pasek(p); await zrzut(p, "pasek_postep");
  ok(pp?.widac && pp.tryb === "postep" && pp.pe === "none" && pp.dol < pp.h * 0.25, `pasek postępu u góry, nie przyjmuje dotyku: „${pp?.tekst}”`);
  const tB2 = Date.now(); while (Date.now() - tB2 < 60000) { pp = await pasek(p); if (pp?.widac && pp.tryb === "gotowa") break; await spij(100); }
  await spij(1700); await zrzut(p, "pasek_gotowa");
  ok(pp?.tryb === "gotowa" && /1\.0\.12/.test(pp.tekst), `przy 100%: „${pp?.tekst}” + „Uruchom ponownie”`);
  const nawB = nawigacji;
  await p.tap("#nw-ok");
  const tB3 = await czekajGre(p, "1.0.12", 30000);
  ok(tB3 >= 0 && nawigacji === nawB + 1, `jedno tapnięcie → gra 1.0.12 (${tB3} ms)`);
  ok((await p.evaluate(() => localStorage.getItem("dz_zapisy"))) === "1", "kariera zapisana przed przeładowaniem");
  await p.close();

  // ───── C ─────
  console.log("\nC. Wolne łącze — „Wolne połączenie…” i „Zagraj w obecnej wersji”");
  S.k = 13; S.kbs = 60;
  await kontekst.addInitScript(() => { window.__dzAktCfg = { przycisk: 9000 }; }); // przycisk po 9 s zamiast 20 s (czas testu)
  p = await kontekst.newPage(); const tC = Date.now();
  await p.goto(URL_GRY);
  let sc = null; while (Date.now() - tC < 30000) { sc = await stanEkranu(p); if (sc?.stara && sc.wolno) break; await spij(150); }
  await zrzut(p, "wolne_lacze");
  ok(sc?.stara && /^Wolne połączenie — to może potrwać/.test(sc.wolno || ""), `po ${((Date.now() - tC) / 1000).toFixed(0)} s: „${sc?.wolno}” + przycisk „Zagraj w obecnej wersji”`);
  await p.tap("#aktStara");
  const tC2 = await czekajGre(p, "1.0.12", 10000);
  ok(tC2 >= 0, `„Zagraj w obecnej wersji” → gra 1.0.12 od razu (${tC2} ms), 1.0.13 pobiera się w tle`);
  await p.close();

  // ───── D ─────
  console.log("\nD. Serwer nie odpowiada / brak sieci");
  S.kbs = 0; S.tryb = "wisi";
  p = await kontekst.newPage(); let tD = Date.now();
  p.goto(URL_GRY).catch(() => {});
  let tD1 = -1; while (Date.now() - tD < 15000) { const g = await tekstGry(p); if (g) { tD1 = Date.now() - tD; console.log(`    ${g}`); break; } await spij(50); }
  ok(tD1 >= 0 && tD1 <= 3500 + 1500, `lie-fi: gra startuje w zapamiętanej wersji po ${tD1} ms (limit sprawdzenia 3,5 s)`);
  await p.close();
  S.tryb = "offline";
  p = await kontekst.newPage(); tD = Date.now();
  p.goto(URL_GRY).catch(() => {});
  tD1 = -1; while (Date.now() - tD < 15000) { const g = await tekstGry(p); if (g) { tD1 = Date.now() - tD; console.log(`    ${g}`); break; } await spij(50); }
  ok(tD1 >= 0 && tD1 < 2500, `brak sieci: gra startuje od razu (${tD1} ms)`);
  await p.close();
} catch (e) { bledy++; console.log("  ✗ wyjątek: " + String(e?.message || e).split("\n")[0]); }
await przegl.close(); srv.close();
console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : `✓ Chromium: ${testow}/${testow} OK`}; zrzuty: ${zrzuty.join(", ")}`);
process.exit(bledy ? 1 : 0);
