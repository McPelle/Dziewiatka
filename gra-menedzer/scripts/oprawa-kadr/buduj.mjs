#!/usr/bin/env node
// Bundel arkusza grafik TV meczów kadr (scripts/oprawa-kadr/podglad.tsx) — esbuild + react-native-web, bez builda gry. Te same
// ustawienia co scripts/oprawa-tv/buduj_podglad.mjs (zaślepki studia grafiki), inny punkt wejścia. Zrzuty robi WSPÓLNY
// scripts/oprawa-tv/zrzuty.mjs (pion 390×844 i poziom 844×390, DPR 2), zestawienie — scripts/oprawa-tv/arkusz.py.
//   node scripts/oprawa-kadr/buduj.mjs <katalog_wyjścia>
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
const WY = path.resolve(process.argv[2] ?? "podglad-oprawy-kadr"); fs.mkdirSync(WY, { recursive: true });
await build({
  entryPoints: ["scripts/oprawa-kadr/podglad.tsx"], bundle: true, plugins: [stub], outfile: path.join(WY, "podglad.js"), format: "iife", platform: "browser",
  jsx: "automatic", alias: { "react-native": "./scripts/studio-grafiki/podglad/react-native.ts" }, resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".jsx", ".json"],
  loader: { ".png": "file", ".jpg": "file", ".jpeg": "file", ".webp": "file", ".glb": "file", ".ttf": "file", ".mp3": "file", ".wav": "file", ".ogg": "file" },
  assetNames: "a/[name]-[hash]", define: { __DEV__: "false", "process.env.NODE_ENV": '"production"', "process.env.EXPO_OS": '"web"', global: "window" },
  minify: true, logLevel: "warning", mainFields: ["browser", "module", "main"],
});
fs.writeFileSync(path.join(WY, "podglad.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;height:100%;background:#0b1420;font-family:system-ui,sans-serif}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
console.log("ok", WY);
