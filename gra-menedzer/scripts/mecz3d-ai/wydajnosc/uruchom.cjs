// Uruchomienie: npx tsx scripts/mecz3d-ai/wydajnosc/przygotuj.mts SCENA.json && node scripts/mecz3d-ai/wydajnosc/uruchom.cjs SCENA.json
// Chromium z dławieniem CPU: komputer ×1, słaby iPhone ×4, słaby Android ×6 (Playwright, bez sieci).
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright"); const esbuild = require("esbuild");
(async () => {
  const scena = process.argv[2] ?? path.join(os.tmpdir(), "wydajnosc-ai3d.json"), out = path.join(os.tmpdir(), "lawka-ai3d.js");
  esbuild.buildSync({ entryPoints: [path.join(__dirname, "lawka.ts")], bundle: true, format: "iife", outfile: out, logLevel: "error" });
  const dane = JSON.parse(fs.readFileSync(scena, "utf8")), b = await chromium.launch(), wyn = {};
  for (const [nazwa, rate] of [["komputer ×1", 1], ["słaby iPhone ×4", 4], ["słaby Android ×6", 6]]) {
    const p = await b.newPage(); const c = await p.context().newCDPSession(p);
    await p.setContent("<html><body></body></html>"); await p.addScriptTag({ path: out });
    await c.send("Emulation.setCPUThrottlingRate", { rate });
    wyn[nazwa] = await p.evaluate((d) => globalThis.bench(d), dane); await p.close();
  }
  console.log(JSON.stringify(wyn, null, 1)); await b.close();
})();
