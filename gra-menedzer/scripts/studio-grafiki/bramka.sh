#!/bin/bash
# BRAMKA JAKOŚCI GRAFIKI — jedno polecenie, oba studia, jeden raport.
#   bash scripts/studio-grafiki/bramka.sh <nazwa> [--porownaj <katalog poprzedniego audytu>] [--katalog <build strony>]
# 1) szybki build (esbuild) albo podany katalog wydania, 2) studio grafiki: audyt ekranów (iPhone + Pixel 7, różnice pikseli,
# kontrast, ucięte teksty, cele dotyku, płynność, CLS, budżet paczki, logo w menu), 3) studio silnika 3D: sceny tła (klatki,
# rysowania, trójkąty, pamięć, konteksty WebGL, utrata kontekstu, CPU ×4). Wynik: <studio>/<nazwa>/index.html; kod 1 = bramka nie przeszła.
set -u
GRA="$(cd "$(dirname "$0")/../.." && pwd)"
SCR=${DZ_SCRATCH:-/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad}
TMP="${STUDIO_TMP:-$( [ -d $SCR ] && echo $SCR/studio_grafiki || echo ${TMPDIR:-/tmp}/studio_grafiki )}"
N="${1:-bramka}"; shift || true
KAT=""; POR=""
while [ $# -gt 0 ]; do case "$1" in --katalog) KAT="$2"; shift 2;; --porownaj) POR="$2"; shift 2;; *) shift;; esac; done
cd "$GRA"
if [ -z "$KAT" ]; then KAT="$TMP/szybki"; bash scripts/studio-grafiki/szybki.sh "$KAT" >/dev/null || exit 2; fi
# wolny port od systemu — losowy 86xx potrafił trafić w serwer innego agenta (audyt oglądał wtedy cudzy build)
PORT=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])'); python3 -m http.server $PORT --bind 127.0.0.1 -d "$KAT" >/dev/null 2>&1 & SRV=$!; sleep 1
trap 'kill $SRV 2>/dev/null' EXIT
export STUDIO_TMP="$TMP"
node scripts/studio-grafiki/audyt.mjs "${N}_ekrany" --url "http://127.0.0.1:$PORT/" --katalog "$KAT" ${POR:+--porownaj "$POR"}; A=$?
STUDIO_TMP="$TMP" node scripts/studio-meczu/sceny.mjs "${N}_sceny" --url "http://127.0.0.1:$PORT/"; S=$?
mkdir -p "$TMP/$N"
cat > "$TMP/$N/index.html" <<H
<!doctype html><meta charset="utf-8"><title>Bramka $N</title><style>body{font:15px system-ui;background:#0b1018;color:#e8edf3;margin:24px}a{color:#ffce47}</style>
<h1>Bramka jakości grafiki — $N</h1>
<p>Studio grafiki (ekrany): <b>$([ $A = 0 ] && echo OK || echo NIE PRZESZŁO)</b> — <a href="../${N}_ekrany/raport.html">raport ekranów</a></p>
<p>Studio silnika 3D (sceny): <b>$([ $S = 0 ] && echo OK || echo NIE PRZESZŁO)</b> — <a href="../${N}_sceny/raport.html">raport scen</a></p>
H
echo "Raport zbiorczy: $TMP/$N/index.html"
[ $A = 0 ] && [ $S = 0 ]
