#!/usr/bin/env node
// Bundel podglądu oprawy (esbuild + react-native-web) — BEZ expo export (nie zajmuje kolejki build.lock).
//   node scripts/oprawa-rozgrywek/buduj_podglad.mjs <katalog_wyjścia>
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const WY = path.resolve(process.argv[2] ?? "podglad-oprawy"); fs.mkdirSync(WY, { recursive: true });
await build({
  entryPoints: ["scripts/oprawa-rozgrywek/podglad.tsx"], bundle: true, outfile: path.join(WY, "podglad.js"), format: "iife", platform: "browser",
  jsx: "automatic", alias: { "react-native": "react-native-web" }, resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".jsx", ".json"],
  loader: { ".png": "file", ".jpg": "file", ".jpeg": "file", ".webp": "file", ".glb": "file", ".ttf": "file", ".mp3": "file", ".wav": "file", ".ogg": "file" },
  assetNames: "a/[name]-[hash]", define: { __DEV__: "false", "process.env.NODE_ENV": '"production"', "process.env.EXPO_OS": '"web"', global: "window" },
  minify: true, logLevel: "warning", mainFields: ["browser", "module", "main"],
});
fs.writeFileSync(path.join(WY, "podglad.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;height:100%;background:#0b1420;font-family:system-ui,sans-serif}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
console.log("ok", WY);
