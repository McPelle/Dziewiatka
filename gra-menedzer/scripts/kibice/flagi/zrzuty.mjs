// Zrzuty flag kibiców (3D płot młyna i 2D pas flag) dla wybranych klubów — do obejrzenia.
// node scripts/kibice/flagi/zrzuty.mjs <katalog_wyjścia> "Lech Poznań;Stal Gorzyce;…"
// Buduje scripts/kibice/flagi/podglad.ts esbuildem (bez expo export) i robi zrzuty Playwrightem (chromium, SwiftShader).
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TU = dirname(fileURLToPath(import.meta.url));
const [kat, kluby] = [process.argv[2], process.argv[3] ?? "Lech Poznań"];
mkdirSync(kat, { recursive: true });
await build({ entryPoints: [join(TU, "podglad.ts")], bundle: true, outfile: join(kat, "podglad.js"), format: "iife", platform: "browser", logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".glb": "dataurl" }, define: { "process.env.NODE_ENV": '"production"' } });
writeFileSync(join(kat, "podglad.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#222"><script src="podglad.js"></script>`);
const req = createRequire("/opt/node22/lib/node_modules/");
const { chromium } = req("playwright");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const tryb of ["3d", "2d"]) {
  const p = await b.newPage({ viewport: { width: 1200, height: 260 * kluby.split(";").length } });
  const bl = []; p.on("pageerror", (e) => bl.push(e.message));
  await p.goto(`file://${join(kat, "podglad.html")}?tryb=${tryb}&kluby=${encodeURIComponent(kluby)}`);
  await p.waitForFunction(() => window.__gotowe, null, { timeout: 60000 }).catch(() => bl.push("brak gotowości"));
  await p.screenshot({ path: join(kat, `flagi_${tryb}.png`) });
  console.log(tryb, bl.length ? "BŁĘDY: " + bl.join(" | ") : "ok", join(kat, `flagi_${tryb}.png`));
}
await b.close();
