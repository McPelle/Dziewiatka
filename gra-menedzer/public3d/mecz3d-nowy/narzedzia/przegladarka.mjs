// Wspólne dla testów w przeglądarce: Chromium na rysowaniu programowym, strona meczu, wejście w mecz (pominięty przedmecz).
import { createRequire } from "node:module"; import path from "node:path"; import { serwer } from "./serwer.mjs";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright")); }
export const UA = { iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1", android: "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" };
/** Rysowanie ograniczone nożyczkami do 4 × 4 pikseli: geometria, poziomy szczegółu i shadery są jak na pełnym ekranie telefonu, a udawana karta nie traci czasu na piksele. Do prób bez zdjęć. */
export const bezObrazu = () => { const P = WebGL2RenderingContext.prototype, dis = P.disable, sc = P.scissor, en = P.enable, gc = HTMLCanvasElement.prototype.getContext, bf = P.bindFramebuffer, ft = P.framebufferTexture2D, ti = P.texImage2D, ts = P.texStorage2D;
  // całe rysują się tylko cele kompresji obrazów (bloki RGBA32UI i mały wzorzec próby): ich treść idzie dalej do gry
  const znak = (g, c, f, w, h) => { if (c !== 0x0de1) return; const t = g.getParameter(0x8069); if (t) t.__caly = f === 0x8d70 || (w === 64 && h === 64); }; P.texImage2D = function (...a) { if (a.length >= 9) znak(this, a[0], a[2], a[3], a[4]); return ti.apply(this, a); }; P.texStorage2D = function (c, l, f, w, h) { znak(this, c, f, w, h); return ts.call(this, c, l, f, w, h); };
  P.bindFramebuffer = function (c, f) { bf.call(this, c, f); if (c === 0x8ca8) return; this.__fb = f; if (f?.__caly) sc.call(this, 0, 0, 8192, 8192); else sc.call(this, 0, 0, 4, 4); }; P.framebufferTexture2D = function (c, a, u, t, l) { ft.call(this, c, a, u, t, l); if (this.__fb && a === 0x8ce0) { this.__fb.__caly = !!t?.__caly; sc.call(this, 0, 0, ...(t?.__caly ? [8192, 8192] : [4, 4])); } };
  P.disable = function (c) { if (c !== 0x0c11) dis.call(this, c); }; P.scissor = function (x, y, w, h) { if (this.__fb?.__caly) sc.call(this, x, y, w, h); else sc.call(this, 0, 0, 4, 4); }; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const g = gc.call(this, t, ...a); if (g && /webgl2/.test(t) && !g.__noz) { g.__noz = true; en.call(g, 0x0c11); sc.call(g, 0, 0, 4, 4); } return g; }; };
/** Bezpieczny obszar iPhone'a z wyspą (pt): w poziomie 62 po bokach i 21 nad paskiem systemowym, w pionie 62 u góry i 34 u dołu. Przeglądarka na komputerze podaje same zera, więc przyciski stały na próbach inaczej niż na telefonie. */
export const strefyIphone = (w, h) => (Math.max(w, h) / Math.min(w, h) < 2 || Math.max(w, h) < 800 /* małe okno dla szybkości, nie telefon */ ? null : w > h ? { left: 62, right: 62, top: 0, bottom: 21 } : { left: 0, right: 0, top: 62, bottom: 34 });
export const ustawStrefy = async (c, p, insets) => { if (insets) await (await c.newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets }); };
export async function otworz({ hash = "", okno = { width: 956, height: 440 }, dpr = 1, ua = UA.iphone, przed, /** przed wejściem na stronę: dławienie procesora, profil */ start, /** inna strona niż próbna (np. cała gra) */ adres } = {}) {
  const srv = adres ? { url: "", zamknij() {} } : await serwer(), b = await pw.chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
  const c = await b.newContext({ viewport: okno, deviceScaleFactor: dpr, userAgent: ua, hasTouch: true }), p = await c.newPage(), bledy = [];
  if (ua === UA.iphone) { const cdp = await c.newCDPSession(p), strefy = (q) => cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: strefyIphone(q.width, q.height) ?? { left: 0, right: 0, top: 0, bottom: 0 } }), okna = p.setViewportSize.bind(p); await strefy(okno); /* zdjęcia zmieniają okno w trakcie */ p.setViewportSize = async (q) => { await strefy(q); await okna(q); await strefy(q); await p.evaluate(() => { window.dispatchEvent(new Event("orientationchange")); }).catch(() => undefined); }; }
  p.on("pageerror", (e) => bledy.push("wyjątek: " + (e.stack ?? String(e)).slice(0, 500))); p.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) bledy.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); }); if (przed) await (przed.f ? p.addInitScript(przed.f, przed.a) : p.addInitScript(przed)); if (start) await start(p, c);
  await p.goto(adres ?? srv.url + "nowa.html#" + hash);
  return { p, c, b, bledy, zamknij: async () => { await b.close(); srv.zamknij(); } };
}
/** Przejście przez ekran przedmeczowy do gry: symulacja przedmeczu, start, pominięcie wyjścia drużyn. */
export async function wejdz(p, { ms = 600000, pomin = true } = {}) {
  await p.getByText("Zasymuluj przedmecz", { exact: false }).first().click({ timeout: ms });
  const t0 = Date.now(); while (Date.now() - t0 < ms) { // przycisk startu bywa jeszcze pod kurtyną — ponawiaj, aż powstanie boisko
    if (await p.evaluate(() => !!window.__boisko && !document.querySelector('[data-testid="kurtyna-meczu"]'))) break;
    for (const l of [p.locator('[data-testid="graj-mecz"]:not([disabled])'), p.locator('[data-testid="start-meczu"]'), p.getByText("Rozpocznij mecz", { exact: false })]) if (await l.count()) { await l.first().click({ timeout: 1500, force: true }).catch(() => undefined); break; } await p.waitForTimeout(500);
  }
  if (pomin) for (let i = 0; i < 12; i++) { if (await p.evaluate(() => window.__boisko.t > 0.05)) break; await p.mouse.click(478, 120).catch(() => undefined); await p.waitForTimeout(400); }
}
/** Czeka, aż mecz ruszy; wyjście drużyn (hala, plaża, stadion) pomija dotknięciem. */
export async function pominWyjscie(p, ms = 90000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(() => (window.__boisko?.t ?? 0) > 1)) return true; await p.mouse.click(200, 60).catch(() => undefined); await p.waitForTimeout(500); } return false; }
/** Ilu ludzi na scenie jest bez modelu (proste bryły zamiast człowieka: zawodnik3d.ts bez wczytanego pliku): gra nie doczekała się modelu. Ma być zero w każdej próbie. */
export const bezModelu = (p) => p.evaluate(() => { let n = 0; window.__scena?.traverse((o) => { const q = o.geometry?.parameters; if (o.isMesh && o.geometry.type === "CapsuleGeometry" && q?.radius === 0.2 && (q.length === 0.42 || q.height === 0.42)) n++; }); return n; });
