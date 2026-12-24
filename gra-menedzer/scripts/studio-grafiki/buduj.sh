#!/bin/bash
# Studio graficzne — build strony (folder PWA jak na gh-pages) do katalogu roboczego studia.
#   bash scripts/studio-grafiki/buduj.sh [katalog_wyjścia]   (domyślnie $STUDIO_TMP/strona)
set -e
GRA="$(cd "$(dirname "$0")/../.." && pwd)"
SCR=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
TMP="${STUDIO_TMP:-$( [ -d $SCR ] && echo $SCR/studio_grafiki || echo ${TMPDIR:-/tmp}/studio_grafiki )}"
OUT="${1:-$TMP/strona}"
mkdir -p "$TMP"
cd "$GRA"
rm -rf "$TMP/dist" "$OUT"
timeout 900 npx expo export --platform web --output-dir "$TMP/dist" >"$TMP/export.log" 2>&1 || { tail -30 "$TMP/export.log"; exit 1; }
node scripts/build-strona.mjs "$TMP/dist" "$OUT" | tail -1
echo "strona: $OUT"
