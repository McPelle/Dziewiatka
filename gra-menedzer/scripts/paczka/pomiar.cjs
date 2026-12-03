// Pomiar startu gry: rozmiar pobrany do pokazania menu i czas do menu (Playwright + Chromium, dławienie sieci i CPU przez CDP).
// Serwuje katalog lokalnie (gzip jak GitHub Pages) i otwiera stronę jak telefon (390×844).
// Użycie:  node scripts/paczka/pomiar.cjs <katalog> [plik=index.html] [--siec 3g|4g|brak] [--cpu 4] [--powtorki 1] [--cieply]
//   --cieply  → drugi start z pamięci Service Workera (jak ponowne otwarcie z ekranu początkowego)
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const KAT = path.resolve(args[0]); const PLIK = args[1] && !args[1].startsWith("--") ? args[1] : "index.html";
const SIEC = opt("--siec", "4g"), CPU = Number(opt("--cpu", 4)), POWT = Number(opt("--powtorki", 1)), CIEPLY = args.includes("--cieply");
// profile sieci jak w DevTools: „Fast 3G” i typowe 4G (LTE)
const PROFILE = { "3g": { latency: 562.5, downloadThroughput: (1.6 * 1e6) / 8, uploadThroughput: (0.75 * 1e6) / 8 }, "4g": { latency: 70, downloadThroughput: (12 * 1e6) / 8, uploadThroughput: (4 * 1e6) / 8 }, brak: null };
const TYPY = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".bin": "application/octet-stream" };
const gz = new Map();
const serwer = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]); let p = path.join(KAT, u.endsWith("/") ? u + PLIK : u);
  if (!p.startsWith(KAT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  const ext = path.extname(p); const typ = TYPY[ext] || "application/octet-stream";
  const h = { "Content-Type": typ, "Cache-Control": "max-age=600" }; // jak GitHub Pages
  if (/text|javascript|json|manifest/.test(typ) && /gzip/.test(req.headers["accept-encoding"] || "")) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    res.writeHead(200, { ...h, "Content-Encoding": "gzip", "Content-Length": gz.get(p).length }); return res.end(gz.get(p));
  }
  const b = fs.readFileSync(p); res.writeHead(200, { ...h, "Content-Length": b.length }); res.end(b);
});
(async () => {
  await new Promise((ok) => serwer.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${serwer.address().port}/${PLIK === "index.html" ? "" : PLIK}`;
  const wyniki = [];
  for (let r = 0; r < POWT; r++) {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
    const jeden = async (etap) => {
      const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
      await cdp.send("Network.enable");
      if (PROFILE[SIEC]) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...PROFILE[SIEC] });
      if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
      let bajty = 0, zadania = 0, zSw = 0; const bledy = [];
      cdp.on("Network.loadingFinished", (e) => { bajty += e.encodedDataLength; zadania++; });
      cdp.on("Network.responseReceived", (e) => { if (e.response.fromServiceWorker) zSw++; });
      p.on("pageerror", (e) => bledy.push(e.message));
      const t0 = Date.now();
      await p.goto(url, { waitUntil: "commit", timeout: 600000 });
      let menu = null;
      try { await p.waitForFunction(() => /Nowa kariera|Kontynuuj|Wczytaj/.test(document.body.innerText), null, { timeout: 600000, polling: 100 }); menu = (Date.now() - t0) / 1000; } catch {}
      const doMenu = bajty;
      // reakcja na pierwszy dotyk: klik „Nowa kariera” → ekran wyboru (sprawdza, czy wątek główny nie jest zablokowany)
      let klik = null; try { const t1 = Date.now(); await p.getByText("Nowa kariera").first().click({ timeout: 60000 }); await p.waitForFunction(() => /województw|Województwo|Wybierz/.test(document.body.innerText), null, { timeout: 120000, polling: 100 }); klik = (Date.now() - t1) / 1000; } catch {}
      await p.waitForTimeout(etap === "zimny" && CIEPLY ? 8000 : 1000);
      const sw = await p.evaluate(async () => { if (!("serviceWorker" in navigator)) return "brak"; const r = await navigator.serviceWorker.getRegistration(); return r ? (r.active ? "aktywny" : r.installing ? "instaluje" : "czeka") : "brak"; });
      await cdp.detach().catch(() => {}); await p.close();
      return { etap, menu_s: menu, klik_s: klik, pobrane_do_menu_MB: +(doMenu / 1048576).toFixed(2), pobrane_razem_MB: +(bajty / 1048576).toFixed(2), zadania, z_sw: zSw, sw, bledy: bledy.slice(0, 3) };
    };
    wyniki.push(await jeden("zimny"));
    if (CIEPLY) {
      // poczekaj na zainstalowanie Service Workera (pobiera rdzeń gry), potem drugi start
      const p = await ctx.newPage(); await p.goto(url); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 900000 }).catch(() => {}); await p.close();
      wyniki.push(await jeden("cieply"));
    }
    await b.close();
  }
  console.log(JSON.stringify({ katalog: KAT, plik: PLIK, siec: SIEC, cpu: CPU, wyniki }, null, 1));
  serwer.close(); process.exit(0);
})();
