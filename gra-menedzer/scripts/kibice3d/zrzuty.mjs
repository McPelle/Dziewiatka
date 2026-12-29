#!/usr/bin/env node
// 2.2.0: zdjęcia kibiców z bliska (przed/po). node scripts/kibice3d/zrzuty.mjs <wyjście.jpg>   — arkusz 2 × 3 kadry; liczby rysowania na konsoli
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import * as esbuild from "esbuild"; import { fileURLToPath } from "node:url"; import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(fileURLToPath(import.meta.url)), H = fs.mkdtempSync(path.join(os.tmpdir(), "kib-")), OUT = path.resolve(process.argv[2]);
await esbuild.build({ entryPoints: [path.join(TU, "harness.ts")], bundle: true, outfile: H + "/h.js", format: "iife", loader: { ".png": "dataurl" }, logLevel: "error", define: { global: "window", __DEV__: "false" } });
fs.writeFileSync(H + "/i.html", '<!doctype html><meta charset="utf-8"><body style="margin:0"><script src="h.js"></script>');
const K = [["lato, dłonie", "kam=dlonie&lato=1"], ["ręce w górze", "kam=blisko&em=1"], ["zima, czapki z bliska", "kam=glowy&zima=1&czapki=0.8"], ["zima, tył", "kam=tyl&zima=1&czapki=0.8"], ["zima, dłonie", "kam=dlonie&zima=1&czapki=0.8"], ["sektor z daleka", "kam=sektor&zima=0.4&czapki=0.2"]];
const b = await playwright().chromium.launch({ headless: true, args: [...ARGUMENTY_GL, "--allow-file-access-from-files"] }); const zd = [];
await Promise.all(K.map(async ([n, h], i) => { const p = await b.newPage({ viewport: { width: 760, height: 560 } }); p.on("pageerror", (e) => console.log("BŁĄD", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("konsola", m.text().slice(0, 600)); });
  await p.goto("file://" + H + "/i.html#" + h); await p.waitForFunction(() => window.__gotowe, null, { timeout: 60000 }); if (!i) console.log("rysowanie:", JSON.stringify(await p.evaluate(() => window.__gotowe))); zd[i] = [n, (await p.screenshot()).toString("base64")]; }));
const p = await b.newPage({ viewport: { width: 1560, height: 800 } }); await p.setContent(`<body style="margin:8px;background:#111;color:#fff;font:15px Arial;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${zd.map(([n, d]) => `<div>${n}<br><img style="width:100%" src="data:image/png;base64,${d}"></div>`).join("")}`);
await p.waitForTimeout(400); fs.writeFileSync(OUT, await p.screenshot({ type: "jpeg", quality: 88, fullPage: true })); await b.close(); fs.rmSync(H, { recursive: true }); console.log(OUT);
