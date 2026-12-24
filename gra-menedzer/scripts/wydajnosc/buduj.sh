#!/bin/bash
# Build PRODUKCYJNY do pomiaru wydajności — migawka bieżącego drzewa roboczego (także niezacommitowanych zmian agentów)
# w osobnym worktree git, `expo export` + scripts/build-strona.mjs, w kolejce buildów (flock build.lock, jak bramka_strona.sh).
# Wspólny katalog gra-menedzer nie jest dotykany (żadnego dist/ ani cache w repo).
#   bash scripts/wydajnosc/buduj.sh [KATALOG_WYNIKU]       (domyślnie $S/wydajnosc/strona)
#   bash scripts/wydajnosc/buduj.sh --sprzataj             (usuwa worktree, dist i stronę)
# Wynik: KATALOG_WYNIKU/index.html (folder PWA jak na gh-pages) + KATALOG_WYNIKU.meta (commit, czas budowy).
set -e
S=${WYDAJNOSC_TMP:-${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}}
GRA=$(cd "$(dirname "$0")/../.." && pwd)
REPO=$(git -C "$GRA" rev-parse --show-toplevel)
W=$S/wydajnosc/wt
DIST=$S/wydajnosc/dist
OUT=${1:-$S/wydajnosc/strona}
if [ "$1" = "--sprzataj" ]; then
  git -C "$REPO" worktree remove --force "$W" 2>/dev/null || rm -rf "$W"
  git -C "$REPO" worktree prune
  rm -rf "$DIST" "$S/wydajnosc/strona" "$S/wydajnosc/strona.meta"
  echo "posprzątane: worktree, dist, strona"; exit 0
fi
mkdir -p "$S/wydajnosc"
WOLNE=$(df --output=avail -BM / | tail -1 | tr -dc 0-9)
[ "$WOLNE" -lt 2500 ] && { echo "za mało miejsca na dysku (${WOLNE} MB < 2,5 GB) — najpierw posprzątaj buildy" >&2; exit 2; }

exec 9>"$S/build.lock"
echo "czekam na kolejkę buildów (build.lock)…" >&2
flock 9
# pierwszeństwo wydania koordynatora (jak bramka_strona.sh)
while [ -e "$S/wydanie.prio" ]; do flock -u 9; sleep 20; flock 9; done
T0=$(date +%s)

# 1) worktree bez pełnego checkoutu (scripts/ ma ~3 GB) + migawka plików potrzebnych do builda z drzewa roboczego
if [ ! -e "$W/.git" ]; then rm -rf "$W"; git -C "$REPO" worktree add --detach --no-checkout "$W" HEAD >/dev/null; fi
G=$W/gra-menedzer; mkdir -p "$G/scripts"
for x in src assets public3d glosy-modele; do rm -rf "${G:?}/$x"; cp -a "$GRA/$x" "$G/$x"; done
for x in App.tsx index.ts app.json package.json tsconfig.json babel.config.js metro.config.js; do if [ -e "$GRA/$x" ]; then cp -p "$GRA/$x" "$G/"; fi; done
cp -p "$GRA/scripts/build-strona.mjs" "$G/scripts/"; rm -rf "$G/scripts/paczka"; cp -a "$GRA/scripts/paczka" "$G/scripts/paczka"
ln -sfn "$GRA/node_modules" "$G/node_modules"

# 2) expo export (minifikacja jak w wydaniu) + folder strony
rm -rf "$DIST"
( cd "$G" && timeout 1500 npx expo export --platform web --output-dir "$DIST" >"$S/wydajnosc/expo.log" 2>&1 ) || { echo "expo export nie powiódł się — $S/wydajnosc/expo.log" >&2; tail -20 "$S/wydajnosc/expo.log" >&2; exit 1; }
( cd "$G" && node scripts/build-strona.mjs "$DIST" "$OUT" | tail -2 )
rm -rf "$DIST"
echo "{\"commit\":\"$(git -C "$REPO" rev-parse --short HEAD)\",\"zmienione_pliki\":$(git -C "$REPO" status --short | wc -l),\"data\":\"$(date -Is)\",\"czas_budowy_s\":$(( $(date +%s) - T0 ))}" > "$OUT.meta"
echo "strona: $OUT ($(( $(date +%s) - T0 )) s)"
