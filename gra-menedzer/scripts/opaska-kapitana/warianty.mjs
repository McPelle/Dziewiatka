#!/usr/bin/env node
// G59 (sesja 7): arkusz WARIANTÓW wykończenia opaski kapitana (A/B/C — opaskaZnaki.WARIANT_OPASKI) w 3D z gry: Lech i Cracovia
// (Ekstraklasa), Polska (el. MŚ), z bliska i z boku na ramieniu, profil 4K. Każdy wariant: render3d.mjs z INIT {__wariantOpaski}.
//   KAP3D=<plik> node scripts/opaska-kapitana/arkusz.mjs              (najpierw — opaski z gry)
//   node scripts/opaska-kapitana/warianty.mjs <kap3d.json> [wyjście.jpg]   (domyślnie scripts/regresja/zrzuty_sesja7/opaska_g59_warianty.jpg)
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const KAP = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || path.join(GRA, "scripts/regresja/zrzuty_sesja7/opaska_g59_warianty.jpg"));
const TMP = fs.mkdtempSync(path.join(process.env.STUDIO_TMP || os.tmpdir(), "warianty-"));
const OPIS = {
  A: "A — klasyczna: obecny układ (pasy 30/70, „C” Arial Black), poprawione: gładkie proste brzegi (zaokrąglony brzeg, morfy bez szumu), herb w tle mocniejszy",
  B: "B — dzianina premium: barwa główna + cienkie pasy akcentu i lamówka w drugiej barwie, przeszycie w barwie klubu, prążek dzianiny z połyskiem, sportowe „C” z cienką obwódką, nadruk z głębią, cień pod krawędzią",
  C: "C — żakard satynowy: pas środkowy z przejściem cienkich linii, splot skośny ton w ton, satyna z połyskiem, lamówka i przeszycie, sportowe „C”, nadruk z głębią, cień pod krawędzią",
};
const KADRY = JSON.stringify([["z bliska", -1.3, [0.2, 1.43, 0.015], 8.5], ["z boku", -1.4, [0.2, 1.40, 0.01], 5]]);
const TYLKO = process.env.TYLKO || "lech_ekstraklasa,cracovia_ekstraklasa,polska_elms";
const run = (w) => new Promise((ok, zle) => { const plik = path.join(TMP, `${w}.json`);
  const c = spawn("node", [path.join(TU, "render3d.mjs"), KAP, path.join(TMP, `${w}.jpg`)], { cwd: GRA, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, TYLKO, KADRY, ZRZUTY: plik, INIT: JSON.stringify({ __profil: "ultra", __wariantOpaski: w }) } });
  c.on("exit", (k) => (k ? zle(new Error(`render3d ${w}: ${k}`)) : ok(JSON.parse(fs.readFileSync(plik, "utf8"))))); });
const wyn = Object.fromEntries(await Promise.all(["A", "B", "C"].map(async (w) => [w, await run(w)])));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({ viewport: { width: 1800, height: 900 } });
  const id = TYLKO.split(","), tytul = Object.fromEntries(wyn.A.zdjecia.map((z) => [z.id, z.tytul]));
  const wiersze = ["A", "B", "C"].map((w) => `<h2>${OPIS[w]}</h2><div class="r">${id.map((i) => wyn[w].zdjecia.filter((z) => z.id === i).map((z) => `<figure><img src="${z.uri}"><figcaption><b>${w}</b> · ${tytul[i]} · ${z.kadr}</figcaption></figure>`).join("")).join("")}</div>`).join("");
  await p.setContent(`<html><head><meta charset="utf-8"><style>body{background:#11151c;color:#fff;font:14px Arial;margin:16px;width:${6 * 290 + 60}px}h1{font-size:22px;margin:0 0 4px}p{color:#aab;margin:0 0 8px}h2{font-size:15px;margin:16px 0 6px;color:#ffd54a}.r{display:flex;gap:8px}figure{margin:0}img{width:286px;height:auto;border:1px solid #333;display:block}figcaption{color:#9cf;font-size:12px;margin-top:3px}</style></head><body>
    <h1>Opaska kapitana G59 — warianty wykończenia A / B / C (układ G41 bez zmian) · render 3D z gry, profil 4K · 2.1.27</h1>
    <p>Przełącznik: src/ui/three/opaskaZnaki.ts — WARIANT_OPASKI (domyślnie A); podgląd window.__wariantOpaski. Lech Poznań i Cracovia (Ekstraklasa), Polska (el. MŚ 2030 — tabela przepisów: herb ostry, bez znaku wodnego). Kolumny: z bliska / z boku na ramieniu.</p>${wiersze}</body></html>`);
  await p.waitForTimeout(400);
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, await p.screenshot({ fullPage: true, type: "jpeg", quality: 86 }));
  console.log(`warianty: ${OUT}`); for (const w of ["A", "B", "C"]) for (const m of wyn[w].pamiec) console.log(`  ${w} ${m.id}: ${m.wierzcholki} wierzch., ${m.morfy} morfów, tekstury ${m.mapa}/${m.wypuklosci}, ${m.msBudowy} ms`);
} finally { await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
