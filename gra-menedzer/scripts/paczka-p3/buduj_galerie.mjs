#!/usr/bin/env node
// Bundel galerii P3 (esbuild + react-native-web, jak scripts/oprawa-tv/buduj_podglad.mjs) — BEZ expo export.
//   node scripts/paczka-p3/buduj_galerie.mjs <katalog_wyjścia>
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
const WY = path.resolve(process.argv[2] ?? "galeria-p3"); fs.mkdirSync(WY, { recursive: true });
await build({
  entryPoints: ["scripts/paczka-p3/galeria.ts"], bundle: true, plugins: [stub], outfile: path.join(WY, "galeria.js"), format: "iife", platform: "browser",
  jsx: "automatic", alias: { "react-native": "./scripts/studio-grafiki/podglad/react-native.ts" }, resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".jsx", ".json"],
  loader: { ".png": "file", ".jpg": "file", ".jpeg": "file", ".webp": "file", ".glb": "file", ".ttf": "file", ".mp3": "file", ".wav": "file", ".ogg": "file" },
  assetNames: "a/[name]-[hash]", define: { __DEV__: "false", "process.env.NODE_ENV": '"production"', "process.env.EXPO_OS": '"web"', global: "window" },
  minify: true, logLevel: "warning", mainFields: ["browser", "module", "main"],
});
fs.writeFileSync(path.join(WY, "galeria.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"></head><body><div id="root"></div><script src="galeria.js"></script></body></html>`);
console.log("ok", WY);
