// Test przycisków powtórek w meczu na żywo z nową sceną (2.1.24 e): „🔁 Powtórka gola” (po golu), „↻ Jeszcze raz”,
// „▶ Wróć do meczu”, pominięcie powtórki gola dotykiem, „📽 Skróty meczu” (po końcu) i „✕ Zamknij powtórkę”. Po powrocie ten sam
// wynik i minuta co przed powtórką (tekst tabelki / belki), mecz idzie dalej. Wynik: lista ✓/✗.
//   node scripts/mecz3d/test_powtorki_nz.mjs   (TMPDIR — katalog paczki; jedna przeglądarka naraz)
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ETAP = arg("--etap", "B"), WYJ = path.resolve(GRA, arg("--wyj", "scripts/regresja/zrzuty_sesja4"));
fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", "mecz3d-harness-nz"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness_na_zywo.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: true, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright(); const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const UA = process.env.ANDROID ? "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" : "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const c = await b.newContext({ viewport: { width: 800, height: 370 }, deviceScaleFactor: 1, userAgent: UA, hasTouch: true }); const p = await c.newPage();
const bl = []; p.on("pageerror", (e) => bl.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bl.push(m.text().slice(0, 300)); });
const wyn = []; const ok = (w, t) => { wyn.push(`${w ? "✓" : "✗"} ${t}`); console.log(`${w ? "✓" : "✗"} ${t}`); };
const ZRZ = process.env.ZRZUTY; if (ZRZ) fs.mkdirSync(ZRZ, { recursive: true });
const zrzut = async (n) => { if (ZRZ) await p.screenshot({ path: path.join(ZRZ, n + ".jpg"), type: "jpeg", quality: 65 }); };
const klik = async (sel) => { const l = p.locator(sel).last(); if (!(await l.count())) return false; await l.click({ force: true, timeout: 15000 }).catch(() => l.evaluate((e) => e.click())); return true; };
const klikTekst = async (t) => { const l = p.getByText(t, { exact: false }); const n = await l.count(); for (let i = n - 1; i >= 0; i--) { const e = l.nth(i); if (await e.isVisible()) { await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click({ force: true, timeout: 15000 }).catch(() => e.evaluate((x) => x.click())); return true; } }
  if (n) { await l.last().evaluate((x) => (x.closest('[role="button"]') ?? x).click()); return true; } return false; };
const jestTekst = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
// wynik i minuta z tabelki sceny / belki oprawy (tekst w górnym pasie ekranu), bez warstwy powtórki
const stan = () => p.evaluate(() => { const pow = document.querySelector('[data-testid="powtorka-akcji-3d"]');
  const t = [...document.querySelectorAll("div")].filter((d) => !pow?.contains(d) && d.children.length === 0 && d.getBoundingClientRect().top < 70 && d.getBoundingClientRect().width > 0).map((d) => (d.textContent ?? "").trim()).filter(Boolean);
  const wynik = t.find((x) => /^\d+\s*[-–:]\s*\d+$/.test(x)) ?? (t.filter((x) => /^\d+$/.test(x)).slice(0, 2).join("-") || "?"), minuta = t.find((x) => /^\d+(\+\d+)?'$/.test(x)) ?? "?";
  return { wynik: wynik.replace(/\s/g, ""), minuta, tekst: t.slice(0, 14).join(" | ") }; });
// stan meczu MeczNaZywo (props sceny przez włókno Reacta): wynik, minuta, połowa — obok odczytu z belki
const mecz = () => p.evaluate(() => { const m = window.__mNZ ?? (() => { for (const el of document.querySelectorAll("div")) { const k = Object.keys(el).find((x) => x.startsWith("__reactFiber$")); if (!k) continue;
  for (let f = el[k]; f; f = f.return) { const pr = f.memoizedProps; if (pr && pr.m && pr.m.dom && pr.m.gosc && "gd" in pr.m) return (window.__mNZ = pr.m); } } return null; })();
  return m ? { gd: m.gd, gg: m.gg, min: m.min, polowa: m.polowa, koniec: m.koniec, skrotyGol: (m.skroty ?? []).filter((k) => k.gol).length } : null; });
const plansza = () => p.evaluate(() => [...document.querySelectorAll("div")].some((d) => d.textContent === "DOTKNIJ, ABY POMINĄĆ" && getComputedStyle(d).opacity === "1"));
await p.goto(URL0); await p.waitForTimeout(+(process.env.ODPRAWA_MS || 15000));
await p.getByText("Zasymuluj przedmecz", { exact: false }).first().click();
await p.waitForFunction(() => !!window.__startSceny?.pierwszaKlatka, null, { timeout: 600000 });
for (let i = 0; i < 30; i++) { const n = p.getByRole("button", { name: "Następna plansza" }); if (!(await n.count())) break; await n.first().click({ force: true }); await p.waitForTimeout(700); }
await p.waitForTimeout(1500); if (await p.locator('[data-testid="start-meczu"]').count()) await klik('[data-testid="start-meczu"]');
await p.waitForTimeout(8000); await zrzut("01_gra");
// do przerwy (silnik dogrywa minuty) — gol w pierwszej połowie potrzebny do „Powtórka gola”
await klik('[data-testid="panel-meczu"]'); await p.waitForTimeout(1500);
{ const m0 = await mecz(); console.log("  mecz po starcie:", JSON.stringify(m0));
  if (m0?.polowa === 1) { ok(await klikTekst("Do przerwy"), "„⏭ Do przerwy” — klik"); await p.waitForTimeout(3000); }
  else console.log("  („⏭ Do przerwy” nie dotyczy — mecz już w", m0?.polowa, "połowie, min.", m0?.min, ")"); }
console.log("  mecz po „Do przerwy”:", JSON.stringify(await mecz()));
// gole dograne w tle (m.tlo) nie trafiają do m.skroty — „Powtórka gola” jest tylko po golu rozegranym w scenie; test dokłada
// do skrótów jedną akcję zakończoną golem (dane skrótu, nie wynik: m.gd / m.gg bez zmian), jeśli w skrótach gola nie ma
const dolozony = await p.evaluate(() => { const m = window.__mNZ; if (!m || (m.skroty ?? []).some((k) => k.gol)) return false; const a = m.dom.naBoisku[9];
  (m.skroty ??= []).push({ min: `${m.min}'`, tekst: "Gol (test)", gol: true, sek: [{ x: 60, y: 46, nosnik: a }, { x: 74, y: 42, nosnik: a }, { x: 84, y: 52, nosnik: a }, { x: 100, y: 47, h: 1.2, nosnik: a, zdarzenie: "gol" }] }); return true; });
console.log("  skrót gola dołożony przez test:", dolozony);
await klik('[data-testid="wroc-do-meczu"]'); await p.waitForTimeout(1500); await klik('[data-testid="panel-meczu"]'); await p.waitForTimeout(1500); // odświeżenie panelu
const jestPowt = await jestTekst("🔁 Powtórka gola"); ok(jestPowt, "po golu jest „🔁 Powtórka gola”");
await klik('[data-testid="wroc-do-meczu"]'); await p.waitForTimeout(2500);
const przed = await stan(), mPrzed = await mecz(); console.log("  stan przed powtórką:", JSON.stringify(przed), JSON.stringify(mPrzed));
if (jestPowt) {
  await klik('[data-testid="panel-meczu"]'); await p.waitForTimeout(1200); await klikTekst("🔁 Powtórka gola"); await p.waitForTimeout(1500);
  ok(await p.locator('[data-testid="powtorka-akcji-3d"]').count() > 0, "„🔁 Powtórka gola” otwiera powtórkę akcji w nowej scenie");
  ok(await p.waitForFunction(() => !!document.querySelector('[data-testid="powtorka-akcji-3d"] canvas') && !document.querySelector('[data-testid="powtorka-akcji-3d"] [data-testid="kurtyna-meczu"]'), null, { timeout: 300000 }).then(() => true, () => false), "scena powtórki rysuje obraz (kurtyna zdjęta)");
  await p.waitForTimeout(4000); await zrzut("02_powtorka_akcji");
  { const d = await p.evaluate(() => window.__powtorkaAkcji3d?.() ?? null); console.log("  postacie w powtórce akcji:", JSON.stringify(d));
    ok(!!d && d.ciala[0] >= 10 && d.ciala[1] >= 10 && d.widoczne[0] >= 10 && d.widoczne[1] >= 10, `w powtórce akcji obie drużyny (ciała ${d?.ciala.join("/")}, widoczne ${d?.widoczne.join("/")})`);
    ok(!!d && d.bramkarze[0] === 1 && d.bramkarze[1] === 1, `w powtórce akcji obaj bramkarze (${d?.bramkarze.join("/")})`); }
  // gol w powtórce akcji → powtórka gola z planszą; dotknięcie ją pomija
  const pl = await p.waitForFunction(() => [...document.querySelectorAll("div")].some((d) => d.textContent === "DOTKNIJ, ABY POMINĄĆ" && getComputedStyle(d).opacity === "1"), null, { timeout: +(process.env.GOL_MS || 900000), polling: 500 }).then(() => true, () => false);
  ok(pl, "po golu w akcji: powtórka gola (napis „DOTKNIJ, ABY POMINĄĆ”)");
  if (pl) { await zrzut("03_powtorka_gola"); await p.mouse.click(400, 150); const pom = await p.waitForFunction(() => ![...document.querySelectorAll("div")].some((d) => d.textContent === "DOTKNIJ, ABY POMINĄĆ" && getComputedStyle(d).opacity === "1"), null, { timeout: 120000, polling: 300 }).then(() => true, () => false); ok(pom, "dotknięcie pomija powtórkę gola"); }
  const nKan = await p.evaluate(() => document.querySelectorAll("canvas").length);
  const blPrzed = bl.length; ok(await klik('[data-testid="powtorka-jeszcze-raz"]'), "„↻ Jeszcze raz” — klik"); await p.waitForTimeout(3000);
  console.log("  po „Jeszcze raz”: nakładka", await p.locator('[data-testid="powtorka-akcji-3d"]').count(), "· płócien", await p.evaluate(() => document.querySelectorAll("canvas").length), "· nowe błędy:", JSON.stringify(bl.slice(blPrzed).slice(0, 4))); await zrzut("03b_jeszcze_raz");
  ok(await p.locator('[data-testid="powtorka-akcji-3d"]').count() > 0 && (await p.evaluate(() => document.querySelectorAll("canvas").length)) >= nKan, "po „Jeszcze raz” powtórka od nowa (nowa scena, nakładka otwarta)");
  ok(await klik('[data-testid="zamknij-powtorke-3d"]'), "„▶ Wróć do meczu” — klik"); await p.waitForTimeout(2500);
  ok(!(await p.locator('[data-testid="powtorka-akcji-3d"]').count()), "nakładka powtórki zamknięta");
  const po = await stan(), mPo = await mecz(); console.log("  stan po powtórce:", JSON.stringify(po), JSON.stringify(mPo));
  ok(po.wynik === przed.wynik && po.minuta === przed.minuta, `belka: ten sam wynik i minuta/status co przed powtórką (${przed.wynik} ${przed.minuta} → ${po.wynik} ${po.minuta})`);
  ok(!!mPo && mPo.gd === mPrzed.gd && mPo.gg === mPrzed.gg && mPo.min === mPrzed.min && mPo.polowa === mPrzed.polowa, `mecz: ten sam wynik i minuta (${mPrzed?.gd}:${mPrzed?.gg} ${mPrzed?.min}' → ${mPo?.gd}:${mPo?.gg} ${mPo?.min}')`);
  // mecz idzie dalej: minuta / połowa zmienia się w ciągu MECZ_MS (przerwa: start 2. połowy przyciskiem, jeśli jest)
  for (let i = 0; i < 30; i++) { const n = p.getByRole("button", { name: "Następna plansza" }); if (!(await n.count())) break; await n.first().click({ force: true }); await p.waitForTimeout(700); }
  if (await p.locator('[data-testid="start-meczu"]').count()) await klik('[data-testid="start-meczu"]');
  await p.waitForTimeout(1500); if (await jestTekst("Wznów grę")) { await klikTekst("Wznów grę"); console.log("  klik „Wznów grę”"); }
  const dalej = await p.waitForFunction((m0) => { const m = window.__mNZ; return !!m && (m.min > m0.min || m.polowa !== m0.polowa); }, mPrzed, { timeout: +(process.env.MECZ_MS || 600000), polling: 1000 }).then(() => true, () => false);
  const po2 = await stan(), m2 = await mecz(); ok(dalej, `mecz idzie dalej po powrocie (${mPrzed?.min}' poł. ${mPrzed?.polowa} → ${m2?.min}' poł. ${m2?.polowa}; belka ${po2.tekst.slice(0, 80)})`); await zrzut("04_po_powrocie");
}
// do końca → „📽 Skróty meczu”
await klik('[data-testid="panel-meczu"]'); await p.waitForTimeout(1200); await klikTekst("Dograj do końca"); await p.waitForTimeout(4000);
const kon = await stan(); console.log("  stan po końcu:", JSON.stringify(kon));
let skrot = null; { const l = p.getByText(/^(⚽|🔥) \d+/); for (let i = 0; i < (await l.count()); i++) { const e = l.nth(i); if (await e.isVisible().catch(() => false)) { skrot = await e.textContent(); await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click({ force: true }).catch(() => e.evaluate((x) => x.click())); break; } } }
ok(!!skrot, `po końcu „📽 Skróty meczu” — klik skrótu (${skrot ?? "brak"})`); await p.waitForTimeout(2000);
if (skrot) { ok(await p.locator('[data-testid="powtorka-akcji-3d"]').count() > 0, "skrót otwiera powtórkę akcji w nowej scenie"); await p.waitForTimeout(6000); await zrzut("05_skrot");
  { const d = await p.evaluate(() => window.__powtorkaAkcji3d?.() ?? null); ok(!!d && d.widoczne[0] >= 10 && d.widoczne[1] >= 10 && d.bramkarze[0] === 1 && d.bramkarze[1] === 1, `skrót: obie drużyny i obaj bramkarze (ciała ${d?.ciala.join("/")}, widoczne ${d?.widoczne.join("/")}, bramkarze ${d?.bramkarze.join("/")})`); }
  ok(await klik('[data-testid="zamknij-powtorke-3d"]'), "„✕ Zamknij powtórkę” — klik"); await p.waitForTimeout(2000);
  const kon2 = await stan(); ok(!(await p.locator('[data-testid="powtorka-akcji-3d"]').count()) && kon2.wynik === kon.wynik, `po zamknięciu ten sam wynik końcowy (${kon.wynik} → ${kon2.wynik})`); }
const bledy = [...new Set(bl)].filter((x) => !/favicon|404/.test(x)); ok(!bledy.length, `bez błędów strony${bledy.length ? ": " + bledy.slice(0, 3).join(" ; ") : ""}`);
console.log("\nWYNIK:\n" + wyn.join("\n")); await b.close(); srv.close(); process.exit(wyn.some((x) => x.startsWith("✗")) ? 1 : 0);
