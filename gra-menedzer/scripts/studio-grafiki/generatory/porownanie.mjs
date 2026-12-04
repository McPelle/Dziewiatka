#!/usr/bin/env node
// Generator arkuszy porównawczych PRZED / PO: dla zrzutów o tych samych nazwach w dwóch katalogach (np. audyt starego
// i nowego buildu, albo przed_*.png / po_*.png w jednym katalogu) składa pary obok siebie z mapą różnic (piksele zmienione
// o > 48 w sumie RGB, na czerwono) i % zmian. Wynik: <wyjście>/porownanie.html + <nazwa>_porownanie.png (ImageMagick, jeśli jest).
//   node scripts/studio-grafiki/generatory/porownanie.mjs <katalog_przed> <katalog_po> <wyjście> [--prefiksy przed_,po_]
import { createRequire } from "node:module"; import { spawnSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { PNG } = require("pngjs");
const [A, B, WY] = process.argv.slice(2); if (!A || !B || !WY) { console.error("użycie: porownanie.mjs <przed> <po> <wyjście> [--prefiksy przed_,po_]"); process.exit(2); }
const i = process.argv.indexOf("--prefiksy"); const [pa, pb] = i > 0 ? process.argv[i + 1].split(",") : ["", ""];
fs.mkdirSync(WY, { recursive: true });
const klucz = (f, p) => (p && f.startsWith(p) ? f.slice(p.length) : p ? null : f);
const mapa = (kat, p) => new Map(fs.readdirSync(kat).filter((f) => f.endsWith(".png") && !f.includes("_roznica")).map((f) => [klucz(f, p), f]).filter(([k]) => k));
const ma = mapa(A, pa), mb = mapa(B, pb); const pary = [...ma.keys()].filter((k) => mb.has(k)).sort();
const jest = spawnSync("convert", ["-version"]).status === 0; const wiersze = [];
for (const k of pary) {
  const fa = path.join(A, ma.get(k)), fb = path.join(B, mb.get(k)); let proc = null; const fd = path.join(WY, k.replace(".png", "_roznica.png"));
  try {
    const X = PNG.sync.read(fs.readFileSync(fa)), Y = PNG.sync.read(fs.readFileSync(fb));
    if (X.width === Y.width && X.height === Y.height) { const D = new PNG({ width: X.width, height: X.height }); let n = 0;
      for (let j = 0; j < X.data.length; j += 4) { const d = Math.abs(X.data[j] - Y.data[j]) + Math.abs(X.data[j + 1] - Y.data[j + 1]) + Math.abs(X.data[j + 2] - Y.data[j + 2]); const z = d > 48; if (z) n++;
        D.data[j] = z ? 255 : Y.data[j] * 0.3; D.data[j + 1] = z ? 40 : Y.data[j + 1] * 0.3; D.data[j + 2] = z ? 90 : Y.data[j + 2] * 0.3; D.data[j + 3] = 255; }
      fs.writeFileSync(fd, PNG.sync.write(D)); proc = +((n / (X.width * X.height)) * 100).toFixed(1); }
  } catch { /* uszkodzony plik */ }
  if (jest) spawnSync("convert", [fa, fb, ...(fs.existsSync(fd) ? [fd] : []), "+append", "-resize", "50%", path.join(WY, k.replace(".png", "_porownanie.png"))]);
  wiersze.push({ k, fa, fb, fd: fs.existsSync(fd) ? fd : null, proc }); console.log(k, proc === null ? "(inny rozmiar)" : `${proc}% pikseli`);
}
fs.writeFileSync(path.join(WY, "porownanie.html"), `<!doctype html><meta charset="utf-8"><title>Przed / po</title><style>body{font:14px system-ui;background:#0b1018;color:#e8edf3}img{width:260px;margin-right:6px;border:1px solid #334}td{padding:6px;border-bottom:1px solid #223;vertical-align:top}</style>
<h1>Przed / po — ${pary.length} ekranów</h1><table><tr><th>ekran</th><th>przed</th><th>po</th><th>różnice</th></tr>${wiersze.map((w) => `<tr><td>${w.k}<br>${w.proc ?? "—"}%</td><td><img src="file://${w.fa}"></td><td><img src="file://${w.fb}"></td><td>${w.fd ? `<img src="file://${w.fd}">` : ""}</td></tr>`).join("")}</table>`);
console.log(`Raport: ${path.join(WY, "porownanie.html")}`);
