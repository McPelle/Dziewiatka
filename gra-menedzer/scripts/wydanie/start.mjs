// Czy zbudowana strona startuje: menu z numerem wersji, bez błędów.  node scripts/wydanie/start.mjs ../strona
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { playwright } from "../studio-meczu/urzadzenia.mjs";
const K = path.resolve(process.argv[2] ?? "../strona"), T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm" };
const s = http.createServer((q, r) => { let p = path.join(K, decodeURIComponent(q.url.split("?")[0])); if (p.endsWith("/")) p += "index.html"; if (!p.startsWith(K) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(p)] ?? "application/octet-stream" }); fs.createReadStream(p).pipe(r); });
await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
const b = await playwright().chromium.launch({ headless: true }), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block" }), p = await c.newPage(), bl = [];
p.on("pageerror", (e) => bl.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bl.push(m.text().slice(0, 300)); });
const nr = JSON.parse(fs.readFileSync(path.join(K, "wersja-gry.json"), "utf8")).numer, t0 = Date.now(); await p.goto(`http://127.0.0.1:${s.address().port}/`);
const ok = await p.getByText(/Nowa kariera/i).first().waitFor({ timeout: 90000 }).then(() => true, () => false);
console.log(ok && !bl.length ? "START OK" : "START NIE", `wersja ${nr}, ${((Date.now() - t0) / 1000).toFixed(1)} s`, bl.slice(0, 5)); await b.close(); s.close(); process.exit(ok && !bl.length ? 0 : 1);
