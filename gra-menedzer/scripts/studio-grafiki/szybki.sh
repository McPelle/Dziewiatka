#!/bin/bash
# Studio graficzne — SZYBKI podgląd interfejsu: esbuild (kilka sekund, mało RAM) zamiast expo export.
#   bash scripts/studio-grafiki/szybki.sh [katalog]   → katalog/index.html (serwować http, np. python3 -m http.server)
set -e
GRA="$(cd "$(dirname "$0")/../.." && pwd)"
SCR=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
TMP="${STUDIO_TMP:-$( [ -d $SCR ] && echo $SCR/studio_grafiki || echo ${TMPDIR:-/tmp}/studio_grafiki )}"
OUT="${1:-$TMP/szybki}"
P=scripts/studio-grafiki/podglad
mkdir -p "$OUT"; rm -f "$OUT"/*.js "$OUT"/*.css
cd "$GRA"
node_modules/.bin/esbuild $P/wejscie.tsx --bundle --format=iife --outdir="$OUT" --asset-names=a/[name]-[hash] \
  --alias:react-native=./$P/react-native.ts --alias:expo-status-bar=./$P/expo-status-bar.tsx \
  --alias:@react-native/assets-registry/registry=./$P/assets-registry.ts \
  --loader:.png=file --loader:.jpg=file --loader:.webp=file --loader:.mp3=file --loader:.ogg=file --loader:.glb=file --loader:.ttf=file \
  --loader:.js=jsx --jsx=automatic --define:__DEV__=false --define:process.env.NODE_ENV=\"production\" --define:global=window \
  --resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json --log-level=error --minify
[ -d public3d ] && { rm -rf "$OUT/3d"; cp -r public3d "$OUT/3d"; } # pliki 3D poza kodem (np. paczka klipów studia ruchu) — jak scripts/build-strona.mjs
cat > "$OUT/index.html" <<'H'
<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<style>html,body,#root{height:100%;margin:0;background:#070c14}html,body{overscroll-behavior:none}body{overflow:hidden}#root{display:flex}</style></head>
<body><div id="root"></div><script src="wejscie.js"></script></body></html>
H
echo "$OUT/index.html"
