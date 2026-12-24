#!/usr/bin/env node
// Zrzuty ekranu aktualizacji (poprawka „ekran aktualizacji” — wygląd w stylu gry): prawdziwy mechanizm punktu 44 w Chromium
// (Playwright), wydania 2.1.2 → 2.1.3 złożone przez scripts/paczka/wydanie.mjs, serwer z dławieniem łącza.
//   ekran_start_postep.png (iPhone 13, ~40%), ekran_start_poziomo.png, ekran_start_tablet.png, ekran_wolne_lacze.png,
//   ekran_pasek_postep.png, ekran_pasek_gotowa.png (pasek w trakcie gry). Do tego sprawdzenia nowych elementów ekranu.
//   node scripts/latka-aktualizacja/zrzuty-ekranu.mjs [--wyjscie <katalog>]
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

const IKONA = fs.readFileSync(path.join(GRA, "assets/ikona/ikona9-180.png"));
const CO = ["Nowy ekran aktualizacji w stylu gry: noc meczowa, murawa i piłka tocząca się po pasku postępu",
  "Pasek nowej wersji w trakcie gry wygląda jak menu gry — procenty, megabajty i jeden przycisk",
  "Przy wolnym łączu widać szacowany czas, a gra może wystartować w obecnej wersji"];
const wyd = new Map();
function wydanie(k) {
  if (wyd.has(k)) return wyd.get(k);
  const numer = `2.1.${k}`, pliki = new Map();
  const js = (n, b) => { const f = `${n}-${sha(b)}.js`; pliki.set("./_expo/static/js/web/" + f, b); return f; };
  // atrapa gry: tło i karty jak w menu (żeby zrzut paska pokazywał go na tle „gry”)
  const gra = `(function(){var r=document.getElementById("root"),d=document.createElement("div");d.id="gra";
d.setAttribute("style","flex:1;display:flex;flex-direction:column;gap:12px;padding:calc(env(safe-area-inset-top) + 140px) 14px 20px;background:var(--dzm-g-tlo);font:700 15px var(--dzm-font);color:var(--dzm-k-tekst)");
d.innerHTML='<div id="graNapis" style="font:900 22px var(--dzm-font);color:var(--dzm-k-akcent)">Gra ${numer}</div>'+["Następny mecz","Tabela ligi","Skład","Transfery"].map(function(t){return '<div style="padding:18px 16px;border-radius:var(--dzm-r-karta);background:var(--dzm-g-karta),var(--dzm-k-karta);box-shadow:var(--dzm-c-karta);border:1px solid rgba(255,255,255,.1)">'+t+'</div>'}).join("");
r.appendChild(d);window.__dzEkranGry="menu";window.__dzPrzedPrzeladowaniem=function(){return Promise.resolve();};})();\n`;
  const start = js("index", Buffer.from(gra + "/*" + randomBytes(220_000).toString("base64") + "*/"));
  const wspolna = js("wspolna", Buffer.from("/*" + Buffer.alloc(1_100_000, 7).toString("base64") + "*/"));
  const czesc = js("czesc", Buffer.from(`/* część ${numer} */` + "/*" + randomBytes(2_200_000).toString("base64") + "*/"));
  pliki.set("./manifest.webmanifest", Buffer.from(JSON.stringify({ name: "Dziewiątka", start_url: "./", display: "standalone" })));
  pliki.set("./ikona-180.png", IKONA); pliki.set("./index.html", Buffer.alloc(0));
  const w = zlozWersje({ pliki: [...pliki.keys()], czytaj: (p) => pliki.get(p), rozmiar: (p) => pliki.get(p).length, startowe: [start], leniwe: [wspolna, czesc], paczki: [],
    hash: sha(start + czesc, 10), numer, wIk: "1", ikonaStartu: "data:image/png;base64," + IKONA.toString("base64"), coNowego: k === 3 ? CO : [] });
  pliki.set("./index.html", Buffer.from(w.html)); pliki.set("./sw.js", Buffer.from(w.sw)); pliki.set("./wersja-gry.json", Buffer.from(w.json));
  const W = { k, numer, wersja: w.wersja, pliki, html: w.html, json: w.json }; wyd.set(k, W); return W;
}
const S = { k: 2, kbs: 0 };
let wiadro = 0; setInterval(() => { if (S.kbs) wiadro = Math.min(wiadro + (S.kbs * 1024) / 20, (S.kbs * 1024) / 4); }, 50).unref();
const TYP = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const srv = http.createServer(async (q, r) => {
  let p = "." + decodeURIComponent(q.url.split("?")[0]); if (p === "./") p = "./index.html";
  const b = wydanie(S.k).pliki.get(p); if (!b) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYP[path.extname(p)] || "application/octet-stream", "Content-Length": b.length, "Cache-Control": "max-age=600" });
  if (!S.kbs || p === "./wersja-gry.json" || p === "./index.html") return r.end(b);
  for (let i = 0; i < b.length;) {
    if (r.destroyed) return;
    const n = S.kbs ? Math.min(16384, b.length - i, Math.floor(wiadro)) : b.length - i; if (n <= 0) { await spij(25); continue; }
    if (S.kbs) wiadro -= n; const k = b.subarray(i, i + n); i += n;
    if (!r.write(k)) await new Promise((ok) => r.once("drain", ok));
  }
  r.end();
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const URL_GRY = `http://127.0.0.1:${srv.address().port}/`;
const przegl = await chromium.launch();
const tel = devices["iPhone 13"];
const PROFILE = {
  pion: { viewport: tel.viewport, isMobile: true, hasTouch: true, userAgent: tel.userAgent },
  poziom: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, userAgent: tel.userAgent },
  tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, userAgent: devices["iPad (gen 7)"].userAgent },
};
const zrzut = async (p, n) => { const f = path.join(WY, `ekran_${n}.png`); await p.screenshot({ path: f }); zrzuty.push(f); console.log(`    zrzut: ${f}`); };
const graNapis = (p) => p.evaluate(() => document.getElementById("graNapis")?.textContent || null).catch(() => null);
const czekaj = async (f, ms, co) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const x = await f(); if (x) return x; await spij(80); } throw new Error("nie doczekano: " + co); };
const stan = (p) => p.evaluate(() => { const g = (id) => document.getElementById(id); const w = (id) => { const e = g(id); return e && getComputedStyle(e).display !== "none" ? e.textContent : null; };
  return { szczegol: g("aktSzczegol")?.textContent || null, wersja: w("aktWersja"), proc: w("aktProc"), mb: w("aktMB"), czas: w("aktCzas"), z: w("aktZ"), co: [...document.querySelectorAll("#aktCoLista li")].map((x) => x.textContent), coWidac: w("aktCo") !== null,
    wolno: g("aktWolno")?.style.display === "block", stara: g("aktStara")?.style.display === "inline-block", tlo: getComputedStyle(g("start") || g("akt-ekran")).backgroundImage.slice(0, 40), font: getComputedStyle(g("aktWersja")).fontFamily,
    kartaW: g("aktKarta")?.getBoundingClientRect().width, nachodzi: (() => { const a = g("aktKarta")?.getBoundingClientRect(), b = document.querySelector(".dz-marka")?.getBoundingClientRect(); return !!(a && b && a.top < b.bottom - 1 && a.left < b.right - 1); })(),
    wyjezdza: (() => { const a = g("aktKarta")?.getBoundingClientRect(); return !!a && (a.right > innerWidth + 0.5 || a.left < -0.5); })() }; }).catch(() => null);

async function zainstaluj(profil, cfg) {
  const kontekst = await przegl.newContext({ ...PROFILE[profil], deviceScaleFactor: 2, locale: "pl-PL", serviceWorkers: "allow" });
  if (cfg) await kontekst.addInitScript((c) => { window.__dzAktCfg = c; }, cfg);
  S.k = 2; S.kbs = 0;
  const p = await kontekst.newPage(); await p.goto(URL_GRY);
  await czekaj(async () => (await graNapis(p)) === "Gra 2.1.2", 30000, "gra 2.1.2");
  await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return r && r.active && r.active.state === "activated" && !r.installing; }, null, { timeout: 30000 });
  return { kontekst, p };
}
async function startPostep(profil, nazwa) {
  console.log(`\n${nazwa}: start z aktualizacją 2.1.2 → 2.1.3 (${profil})`);
  const { kontekst, p: p0 } = await zainstaluj(profil); await p0.close();
  S.k = 3; S.kbs = 450;
  const p = await kontekst.newPage(); p.goto(URL_GRY).catch(() => {});
  const s = await czekaj(async () => { const x = await stan(p); const m = x && /— (\d+)%$/.exec(x.szczegol || ""); return m && +m[1] >= 40 && x.czas ? x : null; }, 40000, "40%");
  S.kbs = 1; await spij(500); await zrzut(p, nazwa);
  ok(s.wersja === "2.1.3" && s.z === "z wersji 2.1.2" && /^\d+%$/.test(s.proc) && /^\d+,\d \/ \d+,\d MB$/.test(s.mb) && /^zostało ok\. \d+ (s|min)$/.test(s.czas),
    `wersja „${s.wersja}” (${s.z}), ${s.proc}, ${s.mb}, ${s.czas}`);
  ok(s.coWidac && s.co.length === 3 && s.co[0] === CO[0], `„Co nowego” z wersja-gry.json: ${s.co.length} punkty`);
  ok(/gradient/.test(s.tlo) && /SF Pro Display/.test(s.font), "tło i czcionka z motywu gry (zmienne --dzm-*)");
  ok(!s.nachodzi && !s.wyjezdza, `układ: karta (${Math.round(s.kartaW)} px) nie nachodzi na logo i mieści się w szerokości`);
  await kontekst.close();
}
const TYLKO = arg("--tylko", "");
try {
  if (!TYLKO || TYLKO === "start") { await startPostep("pion", "start_postep");
  await startPostep("poziom", "start_poziomo");
  await startPostep("tablet", "start_tablet"); }

  console.log("\nPierwsze uruchomienie (zwykłe ładowanie z postępem)");
  if (!TYLKO || TYLKO === "ladowanie") { const kontekst = await przegl.newContext({ ...PROFILE.pion, deviceScaleFactor: 2, locale: "pl-PL", serviceWorkers: "allow" });
    S.k = 2; S.kbs = 60; const p = await kontekst.newPage(); p.goto(URL_GRY).catch(() => {});
    const t = await czekaj(async () => { const x = await p.evaluate(() => { const e = document.getElementById("postep"); return e && e.style.display === "block" && parseFloat(document.getElementById("postepPasek").style.width) > 30 ? document.getElementById("startNapis").textContent : null; }).catch(() => null); return x; }, 30000, "postęp ładowania");
    S.kbs = 1; await spij(400); await zrzut(p, "ladowanie");
    ok(/^Pobieranie gry \d+,\d \/ \d+,\d MB$/.test(t), `ładowanie: „${t}” + pasek`);
    S.kbs = 0; await kontekst.close(); }

  console.log("\nWolne łącze");
  if (!TYLKO || TYLKO === "wolne") { const { kontekst, p: p0 } = await zainstaluj("pion", { przycisk: 7000 }); await p0.close();
    S.k = 3; S.kbs = 60; const p = await kontekst.newPage(); p.goto(URL_GRY).catch(() => {});
    const s = await czekaj(async () => { const x = await stan(p); return x && x.wolno && x.stara ? x : null; }, 30000, "wolne łącze");
    await spij(300); await zrzut(p, "wolne_lacze");
    ok(s.wolno && s.stara, "„Wolne połączenie…” + „Zagraj w obecnej wersji”");
    await p.tap("#aktStara"); await czekaj(async () => (await graNapis(p)) === "Gra 2.1.2", 10000, "gra po „Zagraj”");
    ok(true, "„Zagraj w obecnej wersji” → gra 2.1.2");
    await kontekst.close(); }

  console.log("\nPasek w trakcie gry");
  if (!TYLKO || TYLKO === "pasek") { const { kontekst, p: p0 } = await zainstaluj("pion"); await p0.close();
    let p = null;
    for (let i = 0; i < 6; i++) { // strona, którą od startu kontroluje service worker 2.1.2 (jak u gracza, który już grał)
      p = await kontekst.newPage(); await p.goto(URL_GRY); await czekaj(async () => (await graNapis(p)) === "Gra 2.1.2", 30000, "gra 2.1.2 (kontrolowana)");
      if (await p.evaluate(() => !window.__dzAktualizacja.zdarzenia.some((z) => /bez service workera/.test(z[1])))) break;
      await p.close(); await spij(1000);
    }
    await spij(1500);
    await p.evaluate(() => { window.__dzEkranGry = "gra"; });
    S.k = 3; S.kbs = 260;
    await p.evaluate(() => window.__dzAktualizacja.sprawdzTeraz("okresowo"));
    await czekaj(async () => { const x = await p.evaluate(() => ({ s: window.__dzPasekAktualizacji.stan(), w: document.getElementById("nw-proc").textContent })); return x.s.widoczny && x.s.tryb === "postep" && /^(\d+)%$/.test(x.w) && parseInt(x.w) >= 35 ? x : null; }, 40000, "pasek postępu");
    S.kbs = 1; await spij(700);
    const v = await p.evaluate(() => ({ t: document.getElementById("nw-tytul").textContent, o: document.getElementById("nw-opis").textContent, pr: document.getElementById("nw-proc").textContent, pelny: document.getElementById("nw-tekst").textContent }));
    await zrzut(p, "pasek_postep");
    ok(v.t === "Pobieranie nowej wersji 2.1.3" && /^\d+,\d \/ \d+,\d MB$/.test(v.o) && /^\d+%$/.test(v.pr) && /— \d+%$/.test(v.pelny), `pasek postępu: „${v.t}” | „${v.o}” | „${v.pr}”`);
    S.kbs = 0;
    await czekaj(async () => { const x = await p.evaluate(() => window.__dzPasekAktualizacji.stan()); return x.widoczny && x.tryb === "gotowa" ? x : null; }, 60000, "gotowa");
    await spij(1700);
    const g = await p.evaluate(() => ({ t: document.getElementById("nw-tytul").textContent, o: document.getElementById("nw-opis").textContent }));
    await zrzut(p, "pasek_gotowa");
    ok(g.t === "Nowa wersja gry 2.1.3 jest gotowa" && /^Kariera zapisze się/.test(g.o), `pasek gotowa: „${g.t}” | „${g.o}”`);
    await kontekst.close(); }
} catch (e) { bledy++; console.log("  ✗ wyjątek: " + String(e?.message || e).split("\n")[0]); }
const html = wydanie(3).html; const css = /<style id="expo-reset">([\s\S]*?)<\/style>/.exec(html)[1];
const bajtyEkranu = Buffer.byteLength(css) + Buffer.byteLength(/<div id="start"[\s\S]*?<div id="root">/.exec(html)[0].replace(/data:image\/png;base64,[^"]+/, ""));
console.log(`\nekran (CSS + znaczniki, bez ikony gry): ${(bajtyEkranu / 1024).toFixed(1)} KB; wersja-gry.json: ${Buffer.byteLength(wydanie(3).json)} B`);
ok(bajtyEkranu < 30 * 1024, "ekran lekki (< 30 KB)");
await przegl.close(); srv.close();
console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : `✓ zrzuty ekranu: ${testow}/${testow} OK`}; ${zrzuty.join(", ")}`);
process.exit(bledy ? 1 : 0);
