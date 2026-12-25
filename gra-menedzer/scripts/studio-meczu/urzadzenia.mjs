// Wspólne narzędzia studiów (studio-meczu, studio-grafiki): profile urządzeń zgodne z zasadami „Platformy”
// (iPhone 390×844 dotyk + UA iOS, Android Pixel 7 412×915 dotyk, komputer 1366×768 mysz) i licznik rysowania WebGL
// (wywołania i trójkąty na wyrenderowaną klatkę — ze wszystkich kontekstów strony, niezależnie od three.js).
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import net from "node:net";

const require = createRequire(import.meta.url);
export function playwright() {
  try { return require("playwright"); } catch { return require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright")); }
}

/** Profile urządzeń. `cpu` — spowolnienie procesora w CDP (budżet procesora telefonu na komputerze testowym). */
export const PROFILE = {
  iphone: { nazwa: "iPhone (Safari)", kontekst: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" }, cpu: 4, budzetMs: 33.3 },
  android: { nazwa: "Android (Pixel 7, Chrome)", kontekst: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" }, cpu: 6, budzetMs: 33.3 },
  iphonePM: { nazwa: "iPhone Pro Max poziomo (Safari)", kontekst: { viewport: { width: 956, height: 440 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" }, cpu: 4, budzetMs: 33.3 },
  desktop: { nazwa: "Komputer (Chrome)", kontekst: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }, cpu: 1, budzetMs: 16.7 },
};
export const profil = (n) => { const p = PROFILE[n]; if (!p) throw new Error(`nieznany profil ${n} (iphone | iphonePM | android | desktop)`); return p; };

export const ARGUMENTY_GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

/** Skrypt startowy strony: licznik wywołań rysowania i trójkątów (opakowane draw* WebGL1/2) + liczba klatek z rysowaniem. */
export function licznikRysowania() {
  const L = (window.__licz = { w: 0, t: 0, kl: 0 });
  const tri = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0);
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const de = P.drawElements, da = P.drawArrays;
    P.drawElements = function (m, n, ...r) { L.w++; L.t += tri(m, n); return de.call(this, m, n, ...r); };
    P.drawArrays = function (m, f, n) { L.w++; L.t += tri(m, n); return da.call(this, m, f, n); };
    if (P.drawElementsInstanced) { const di = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, k) { L.w++; L.t += tri(m, n) * k; return di.call(this, m, n, ty, o, k); }; }
    if (P.drawArraysInstanced) { const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, k) { L.w++; L.t += tri(m, n) * k; return dai.call(this, m, f, n, k); }; }
  }
  let ost = 0; const raf = () => { if (L.w !== ost) { L.kl++; ost = L.w; } requestAnimationFrame(raf); }; requestAnimationFrame(raf);
}
/** Pomiar licznika przez `ms`: klatki z rysowaniem na sekundę, wywołania i trójkąty na klatkę. */
export async function odczytRysowania(p, ms = 4000) {
  const a = await p.evaluate(() => ({ ...(window.__licz ?? { w: 0, t: 0, kl: 0 }), ts: performance.now() }));
  await p.waitForTimeout(ms);
  const z = await p.evaluate(() => ({ ...(window.__licz ?? { w: 0, t: 0, kl: 0 }), ts: performance.now() }));
  const kl = Math.max(1, z.kl - a.kl);
  return { klatkiNaS: +((kl * 1000) / (z.ts - a.ts)).toFixed(1), wywolania: Math.round((z.w - a.w) / kl), trojkaty: Math.round((z.t - a.t) / kl) };
}

/** Statystyki czasów klatek [ms] względem budżetu urządzenia (33,3 ms telefon z limitem 30 kl./s, 16,7 ms komputer). */
export function statyKlatek(czasy, budzetMs) {
  const v = czasy.filter((x) => x > 0 && x < 5000).sort((a, b) => a - b); if (!v.length) return null;
  const q = (p) => +v[Math.min(v.length - 1, Math.floor(v.length * p))].toFixed(1), sr = v.reduce((a, b) => a + b, 0) / v.length;
  const zaciecia = czasy.filter((x) => x > budzetMs * 1.5).length, dlugie = czasy.filter((x) => x > 100).length;
  return { klatek: v.length, fps: +(1000 / sr).toFixed(1), ms_p50: q(0.5), ms_p95: q(0.95), ms_p99: q(0.99), fps_1proc_low: +(1000 / q(0.99)).toFixed(1), zaciecia_proc: +((zaciecia * 100) / czasy.length).toFixed(1), klatki_ponad_100ms: dlugie };
}

/** Lokalny serwer HTTP katalogu strony (build expo albo szybki build studia grafiki). */
/** wolny port (próba nasłuchu): losowy z 8800–8949 bywał zajęty przez serwer innego przebiegu (skrypty bez zamknięcia) —
 *  python nie wstawał, a strona szła ze STAREGO katalogu (zrzuty z nieaktualnego buildu) */
const portWolny = (port) => new Promise((r) => { const t = net.createServer(); t.once("error", () => r(false)); t.listen(port, "127.0.0.1", () => t.close(() => r(true))); });
export async function serwer(katalog, port) {
  if (port == null) for (let i = 0; i < 200; i++) { const k = 8800 + Math.floor(Math.random() * 1000); if (await portWolny(k)) { port = k; break; } }
  port ??= 8800;
  const s = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: katalog, stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 1200));
  const zamknij = () => s.kill();
  process.once("exit", zamknij); // serwer nie zostaje po skrypcie (część skryptów wołała nieistniejące srv.close)
  return { url: `http://127.0.0.1:${port}/`, zamknij, close: zamknij };
}

export const katalogRoboczy = (pod) => {
  const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
  const k = path.join(process.env.STUDIO_TMP || (fs.existsSync(SCR) ? SCR : os.tmpdir()), pod); fs.mkdirSync(k, { recursive: true }); return k;
};

/** Wejście w „Szybki mecz” (gospodarz – gość z Ekstraklasy) aż do sceny 3D z uchwytem __studio. */
export async function szybkiMecz(p, { dom = "Lech Poznań", gosc = "Legia Warszawa", liga = "", log = console.log } = {}) {
  const klik = async (t, limit = 8000) => { try { await p.getByText(t).first().click({ timeout: limit }); await p.waitForTimeout(1500); return true; } catch { return false; } };
  await p.getByText("Szybki mecz").first().waitFor({ timeout: 180000 }); await klik("Szybki mecz");
  if (liga) { await p.getByText(liga).first().waitFor({ timeout: 180000 }).catch(() => {}); await klik(liga); } // drużyny spoza Ekstraklasy: najpierw liga
  await p.getByText(dom).first().waitFor({ timeout: 180000 }); await klik(dom); await klik(gosc); (await klik("Graj mecz", 3000)) || (await klik("▶ Graj mecz")); await p.waitForTimeout(6000); // przycisk menu: tytuł „Graj mecz”, strzałka osobno
  // obciążona maszyna (kilka buildów i przeglądarek naraz): przycisk bywa gotowy dopiero po kilkudziesięciu sekundach
  await p.getByText("Zasymuluj przedmecz").first().waitFor({ timeout: 120000 }).catch(() => {});
  for (let i = 0; i < 10 && !(await klik("Zasymuluj przedmecz", 15000)); i++) await p.waitForTimeout(5000);
  // 2.1.22: po przedmeczu plansze TV (składy, sędziowie…) z przyciskiem „Pomiń” — w zrzutach pomijamy
  for (let i = 0; i < 3 && (await klik("Pomiń", 8000)); i++) await p.waitForTimeout(1500);
  await p.getByText("Rozpocznij mecz").first().waitFor({ timeout: 120000 }).catch(() => {});
  await klik("Rozpocznij mecz", 30000);
  await p.waitForTimeout(3000);
  const c = await p.$("canvas"); const bb = c && await c.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.waitForFunction(() => !!window.__studio, null, { timeout: 180000 }).catch(() => log("  ⚠ brak uchwytu __studio"));
  return p.evaluate(() => !!window.__studio);
}

/** Zrzut płótna meczu (klatka z pętli po renderze — __studio.zrzut), awaryjnie zrzut elementu canvas. */
export async function zrzutPlotna(p, plik) {
  const url = await p.evaluate(() => window.__studio ? Promise.race([window.__studio.zrzut(), new Promise((r) => setTimeout(() => r(""), 20000))]) : "").catch(() => "");
  if (url && url.startsWith("data:image/png")) { fs.writeFileSync(plik, Buffer.from(url.split(",")[1], "base64")); return plik; }
  const c = await p.$("canvas"); if (c) { await c.screenshot({ path: plik }).catch(() => {}); return plik; }
  return null;
}
