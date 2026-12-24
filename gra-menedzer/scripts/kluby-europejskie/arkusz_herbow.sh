#!/bin/bash
# Zrzut arkusza dowodowego herbów klubów obcych (arkuszHerbow.tsx) — esbuild jak studio-grafiki/szybki.sh, bez kolejki build.lock
# (mały build, mało RAM), Playwright: iPhone 390×844 i Pixel 7 412×915, deviceScaleFactor 2.
#   bash scripts/kluby-europejskie/arkusz_herbow.sh [katalog_wyjścia]
set -e
GRA="$(cd "$(dirname "$0")/../.." && pwd)"
SCR=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
OUT="${1:-$SCR/herby_euro}"; B="$OUT/arkusz_build"
P=scripts/studio-grafiki/podglad
mkdir -p "$B"; rm -f "$B"/*.js
cd "$GRA"
node_modules/.bin/esbuild scripts/kluby-europejskie/arkuszHerbow.tsx --bundle --format=iife --outdir="$B" --asset-names=a/[name]-[hash] \
  --alias:react-native=./$P/react-native.ts --alias:expo-status-bar=./$P/expo-status-bar.tsx \
  --alias:@react-native/assets-registry/registry=./$P/assets-registry.ts \
  --loader:.png=file --loader:.jpg=file --loader:.webp=file --loader:.mp3=file --loader:.ogg=file --loader:.glb=file --loader:.ttf=file \
  --loader:.js=jsx --jsx=automatic --define:__DEV__=false --define:process.env.NODE_ENV=\"production\" --define:global=window \
  --resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json --log-level=error
cat > "$B/index.html" <<'H'
<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,#root{height:100%;margin:0;background:#0f1a2e}#root{display:flex}</style></head>
<body><div id="root"></div><script src="arkuszHerbow.js"></script></body></html>
H
PORT=$((21000 + $$ % 9000))
(cd "$B" && python3 -m http.server $PORT >/dev/null 2>&1 & echo $! > "$B/srv.pid"); sleep 1.5
OUT="$OUT" PORT=$PORT node --input-type=module -e '
import { createRequire } from "node:module"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const b = await chromium.launch();
for (const [n, w, h, ua] of [["iphone", 390, 844, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"], ["android", 412, 915, "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua });
  const p = await c.newPage(); const bl = []; p.on("pageerror", (e) => bl.push(String(e)));
  await p.goto(`http://localhost:${process.env.PORT}/index.html`); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(process.env.OUT, `arkusz_herbow_${n}.png`), fullPage: true });
  console.log(n, bl.length ? "BŁĘDY: " + bl.join(" | ") : "ok");
}
await b.close();'
kill $(cat "$B/srv.pid") 2>/dev/null || true
echo "$OUT/arkusz_herbow_iphone.png"
