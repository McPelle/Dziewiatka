import fs from "node:fs"; import path from "node:path"; import { buduj, serwer } from "../zrzuty.mjs"; import { playwright } from "../../studio-meczu/urzadzenia.mjs";
const [,, STR, OBR, WYJ, ...wyb] = process.argv; const H = path.join(process.env.TMPDIR, "ew1-str"); fs.mkdirSync(H, { recursive: true }); fs.mkdirSync(WYJ, { recursive: true });
await buduj(path.join(path.dirname(new URL(import.meta.url).pathname), "strona.tsx"), H + "/harness.js");
const wagi = [500, 600, 700, 800, 900].flatMap((w) => ["latin", "latin-ext"].map((z) => `@font-face{font-family:"Barlow Condensed";font-weight:${w};src:url(str/barlow-condensed-${z}-${w}-normal.woff2) format("woff2");unicode-range:${z === "latin" ? "U+0000-00FF,U+2013-2014,U+2018-201D" : "U+0100-02AF"}}`)).join("");
fs.writeFileSync(H + "/index.html", `<!doctype html><html><head><meta charset="utf-8"><style>${wagi}body{margin:0;background:#060b13}.bc{font-family:"Barlow Condensed"}*{box-sizing:border-box}</style></head><body><div id="root"></div><script src="harness.js"></script></body></html>`);
for (const [n, c] of [["str", STR], ["obr", OBR]]) { try { fs.unlinkSync(H + "/" + n); } catch { /* */ } fs.symlinkSync(c, H + "/" + n); }
const srv = await serwer(H), b = await playwright().chromium.launch({ headless: true });
for (const w of wyb.length ? wyb : ["A1k", "A1t", "A2k", "A2t", "B1k", "B1t", "B2k", "B2t"]) { const tel = w.endsWith("t"), c = await b.newContext({ viewport: tel ? { width: 430, height: 932 } : { width: 1920, height: 1080 }, deviceScaleFactor: tel ? 3 : 1 }), p = await c.newPage(); p.on("pageerror", (e) => console.log("BŁĄD", String(e).slice(0, 300)));
  await p.goto(srv.url + "#w=" + w); await p.waitForTimeout(1200); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(WYJ, w + ".png") }); console.log(w); await c.close(); }
await b.close(); srv.zamknij(); process.exit(0);
