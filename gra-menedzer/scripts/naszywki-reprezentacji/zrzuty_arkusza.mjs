#!/usr/bin/env node
// Zrzuty arkuszy naszywek (iPhone 390×844, DPR 2, pełna wysokość): node scripts/naszywki-reprezentacji/zrzuty_arkusza.mjs [katalog]
import { createRequire } from "node:module"; import path from "node:path"; import fs from "node:fs";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const KAT = process.argv[2] || (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki-reprezentacji";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
for (const f of fs.readdirSync(KAT).filter((x) => /^arkusz_.*\.html$/.test(x))) {
  await p.goto("file://" + path.join(KAT, f)); await p.waitForTimeout(600);
  const out = path.join(KAT, f.replace(/\.html$/, ".png")); await p.screenshot({ path: out, fullPage: true }); console.log(out);
}
await b.close();
