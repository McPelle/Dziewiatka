// E2E (sesja 5, 2.1.20): przełączniki „Prowadzę sztab sam” (Sztab) i „Nabór prowadzę sam” (Akademia → Nabór) — widać je i
// działają (opis zmienia się po kliknięciu i wraca po drugim), profile iPhone i Android, na ZBUDOWANEJ stronie (expo export).
//   node scripts/audyt-szkolenia/e2e_przelaczniki.mjs --katalog <dist> [--wyjscie K] [--profile iphone,android]
// Zrzuty tylko do sprawdzenia (nie do repo). Kod 1 przy błędzie.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const KAT = path.resolve(arg("katalog", "dist"));
const WYJ = path.resolve(arg("wyjscie", path.join(process.env.TMPDIR || "/tmp", "e2e-przelaczniki")));
const PROFILE = arg("profile", "iphone,android").split(",");
fs.mkdirSync(WYJ, { recursive: true });
const DEF = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
};
const TYPY = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".ktx2": "image/ktx2" };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? "/").split("?")[0]); if (p.endsWith("/")) p += "index.html";
  let f = path.join(KAT, p); if (!f.startsWith(KAT)) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (path.extname(p)) { res.writeHead(404); res.end(); return; } f = path.join(KAT, "index.html"); }
  res.writeHead(200, { "content-type": TYPY[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => srv.listen(0, ok));
const url = `http://127.0.0.1:${srv.address().port}/`;
const przegl = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = [];
for (const profil of PROFILE) {
  const w = { profil, kroki: [], bledy: [] }; wyniki.push(w);
  const ktx = await przegl.newContext({ ...DEF[profil], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  const st = await ktx.newPage();
  st.on("pageerror", (e) => w.bledy.push(`wyjątek: ${e.message}`));
  let nr = 0; const zrzut = (n) => st.screenshot({ path: path.join(WYJ, `${profil}-${String(++nr).padStart(2, "0")}-${n}.png`) }).catch(() => {});
  const zamknij = async () => { for (let i = 0; i < 6; i++) {
    const sam = st.getByText("Pomiń samouczek").first(); if (await sam.isVisible().catch(() => false)) { await sam.click().catch(() => {}); await st.waitForTimeout(300); continue; }
    const n = st.getByText(/^(Zamknij|Rozumiem|OK|✕|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click().catch(() => {}); await st.waitForTimeout(300); } };
  const klik = async (re) => { await zamknij(); const l = st.getByText(re).first(); await l.waitFor({ state: "visible", timeout: 30000 }); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 15000 }); await st.waitForTimeout(600); };
  const krok = async (nazwa, f) => { try { const u = await f(); w.kroki.push({ nazwa, ok: true, uwagi: u }); await zrzut(nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 30)); return true; }
    catch (e) { w.kroki.push({ nazwa, ok: false, uwagi: String(e.message).split("\n")[0].slice(0, 300) }); await zrzut("BLAD"); return false; } };
  const opisPrzelacznika = async (etyk) => { const l = st.getByText(etyk, { exact: true }).first(); await l.waitFor({ state: "visible", timeout: 20000 }); await l.scrollIntoViewIfNeeded(); return (await l.locator("xpath=..").innerText()).replace(etyk, "").trim(); };
  const przelacz = async (etyk) => {
    const o1 = await opisPrzelacznika(etyk); await st.getByText(etyk, { exact: true }).first().click(); await st.waitForTimeout(500);
    const o2 = await opisPrzelacznika(etyk); await st.getByText(etyk, { exact: true }).first().click(); await st.waitForTimeout(500);
    const o3 = await opisPrzelacznika(etyk);
    if (o1 === o2) throw new Error(`opis bez zmiany po kliknięciu: „${o1}”`);
    if (o3 !== o1) throw new Error(`drugie kliknięcie nie wraca: „${o3}” ≠ „${o1}”`);
    return `„${o1.slice(0, 50)}…” → „${o2.slice(0, 50)}…” → z powrotem`;
  };
  if (!(await krok("menu", async () => { await st.goto(url, { waitUntil: "load", timeout: 120000 }); await st.getByText("Nowa kariera").first().waitFor({ timeout: 120000 }); }))) { await ktx.close(); continue; }
  if (!(await krok("nowa kariera", async () => { await klik("Nowa kariera"); await klik("PKO BP Ekstraklasa"); const wb = st.getByText("Wybierz ›"); await wb.first().waitFor({ timeout: 60000 }); await wb.nth(2).click(); await st.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }); await zamknij(); }))) { await ktx.close(); continue; }
  const wiecej = async (re) => { await zamknij(); await st.getByText(/^Więcej$/).last().click(); await st.waitForTimeout(600); for (let i = 0; i < 3; i++) { const b = st.getByText(/^Wstecz$/).first(); if (!(await b.isVisible().catch(() => false))) break; await b.click().catch(() => {}); await st.waitForTimeout(400); } await klik(re); };
  await krok("Sztab: „Prowadzę sztab sam”", async () => { await wiecej(/^Sztab$/); return przelacz("Prowadzę sztab sam"); });
  await st.keyboard.press("Escape").catch(() => {}); await zamknij();
  await krok("Akademia → Nabór: „Nabór prowadzę sam”", async () => { await wiecej(/^Akademia$/); await klik(/^Nabór$/); return przelacz("Nabór prowadzę sam"); });
  await ktx.close();
}
await przegl.close(); srv.close();
fs.writeFileSync(path.join(WYJ, "raport.json"), JSON.stringify(wyniki, null, 1));
for (const w of wyniki) { console.log(`== ${w.profil}`); for (const k of w.kroki) console.log(`${k.ok ? "✓" : "✗"} ${k.nazwa}${k.uwagi ? ": " + k.uwagi : ""}`); for (const b of w.bledy.slice(0, 5)) console.log(`  błąd strony: ${b.slice(0, 200)}`); }
const ok = wyniki.every((w) => w.kroki.length >= 4 && w.kroki.every((k) => k.ok));
console.log(ok ? "OK — przełączniki e2e" : "BŁĘDY — przełączniki e2e"); process.exit(ok ? 0 : 1);
