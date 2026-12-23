// Zrzuty postaci 4K bez gry: node scripts/postac4k/podglad.mjs <model.glb> <katalog> <ujecia.json>
// ujecia.json: [{ plik: "twarz.jpg", ujecie, osoby: [...], kamera, cel, fov }] (patrz podglad.ts). JPG 1600×1600, jakość dobierana < 1 MB.
import { build } from "esbuild";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const [glbPlik, katalog, ujeciaPlik] = process.argv.slice(2);
const tu = path.dirname(new URL(import.meta.url).pathname);
const tmp = fs.mkdtempSync(path.join(process.env.POSTAC4K_TMP ?? "/tmp", "podglad-"));
await build({ entryPoints: [path.join(tu, "podglad.ts")], bundle: true, outfile: path.join(tmp, "p.js"), format: "iife", logLevel: "error" });
fs.writeFileSync(path.join(tmp, "p.html"), `<!doctype html><html><body><script src="p.js"></script></body></html>`);
fs.mkdirSync(katalog, { recursive: true });
const przegl = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const s = await przegl.newPage({ viewport: { width: 1600, height: 1600 } });
s.on("pageerror", (e) => console.error("BŁĄD strony:", e.message));
s.on("console", (m) => { if (m.type() === "error") console.error("konsola:", m.text()); });
await s.goto("file://" + path.join(tmp, "p.html"));
await s.waitForFunction(() => window.__gotowe);
await s.evaluate((b) => window.__wczytaj(b), fs.readFileSync(glbPlik).toString("base64"));
for (const u of JSON.parse(fs.readFileSync(ujeciaPlik, "utf8"))) {
  await s.evaluate((z) => window.__render(z), u);
  let q = 90, buf;
  for (;;) { buf = await s.locator("canvas").screenshot({ type: "jpeg", quality: q }); if (buf.length < 1_000_000 || q <= 50) break; q -= 6; }
  fs.writeFileSync(path.join(katalog, u.plik), buf); console.log(u.plik, (buf.length / 1024).toFixed(0) + " kB", "q" + q);
}
await przegl.close();
