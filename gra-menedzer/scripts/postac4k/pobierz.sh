#!/usr/bin/env bash
# Pobiera zasoby MakeHuman / MPFB (CC0 — LICENSE.ASSETS.md w archiwach) do katalogu roboczego (NIE do repozytorium).
# Źródła: github.com/makehumancommunity/makehuman (oczy high-poly, tekstury oczu) i github.com/makehumancommunity/mpfb2
# (siatka bazowa base.obj, cele kształtu .target.gz, rig game_engine + wagi, grupy wierzchołków).
set -euo pipefail
T="${POSTAC4K_TMP:-/tmp/postac4k}/mh_dl"; mkdir -p "$T"; cd "$T"
[ -f mh.zip ] || curl -fsSL -o mh.zip https://codeload.github.com/makehumancommunity/makehuman/zip/refs/heads/master
[ -f mpfb.zip ] || curl -fsSL -o mpfb.zip https://codeload.github.com/makehumancommunity/mpfb2/zip/refs/heads/master
unzip -q -o mh.zip 'makehuman-master/makehuman/data/eyes/*' 'makehuman-master/LICENSE*'
unzip -q -o mpfb.zip 'mpfb2-master/src/mpfb/data/*' 'mpfb2-master/LICENSE*'
# kontrola licencji zasobów (CC0) — bez niej przerywamy
grep -q "CC0 1.0 Universal" makehuman-master/LICENSE.ASSETS.md && grep -q "CC0 1.0 Universal" mpfb2-master/LICENSE.ASSETS.md
grep -q "released as CC0" mpfb2-master/src/mpfb/data/3dobjs/base.obj
echo "zasoby MakeHuman/MPFB (CC0): $T"
