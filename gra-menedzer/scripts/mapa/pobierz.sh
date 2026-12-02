#!/bin/bash
# Pobiera dane źródłowe mapy do katalogu roboczego (poza repozytorium, ~120 MB) i buduje zasoby gry:
#   src/ui/zasoby/mapaPolski.ts, mapaRelief.ts, mapaStadiony.ts
# Użycie (z katalogu gra-menedzer):  bash scripts/mapa/pobierz.sh /tmp/mapa-dane
# Wymagania: curl, Python 3 + numpy, pillow, shapely (pip install numpy pillow shapely), Node (npx tsx).
# Źródła i licencje:
#   PRG © GUGiK (dane otwarte, bez opłat) — przez github.com/ppatrzyk/polska-geojson (województwa, powiaty)
#   Natural Earth 10m (domena publiczna) — rzeki, jeziora, kraje
#   OpenStreetMap (ODbL) — autostrady (Overpass API)
#   Terrain Tiles na AWS Open Data (SRTM — domena publiczna; EU-DEM — Copernicus) — rzeźba terenu
set -e
D=${1:?katalog roboczy}; mkdir -p "$D/dem"
R=$(cd "$(dirname "$0")/../.." && pwd)
PG=https://raw.githubusercontent.com/ppatrzyk/polska-geojson/master
for f in wojewodztwa/wojewodztwa-medium.geojson powiaty/powiaty-medium.geojson; do [ -s "$D/$(basename $f)" ] || curl -sL -o "$D/$(basename $f)" "$PG/$f"; done
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for f in ne_10m_rivers_lake_centerlines ne_10m_rivers_europe ne_10m_lakes ne_10m_lakes_europe ne_10m_admin_0_countries; do [ -s "$D/$f.geojson" ] || curl -sL -o "$D/$f.geojson" "$NE/$f.geojson"; done
OV=${OVERPASS:-https://maps.mail.ru/osm/tools/overpass/api/interpreter}
for r in A1 A2 A4 A6 A8 A18; do
  [ -s "$D/aut_$r.json" ] && continue
  for i in 1 2 3 4 5; do
    curl -s -m 110 -A "dziewiatka-mapa/1.0" --data-urlencode "data=[out:json][timeout:100];way(49.0,14.0,55.0,24.2)[highway=motorway][ref~\"(^|;)$r(;|\$)\"];out tags geom;" "$OV" -o "$D/tmp_$r.json" || true
    if python3 -c "import json,sys;json.load(open(sys.argv[1]))" "$D/tmp_$r.json" 2>/dev/null; then mv "$D/tmp_$r.json" "$D/aut_$r.json"; break; fi; sleep 10
  done
done
for x in $(seq 135 147); do for y in $(seq 78 90); do [ -s "$D/dem/t_${x}_${y}.png" ] || curl -s -m 60 -o "$D/dem/t_${x}_${y}.png" "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/$x/$y.png"; done; done
(cd "$R" && npx tsx scripts/mapa/zrzut-klubow.ts "$D/kluby.json" "$D/ligi.txt")
python3 -I "$R/scripts/mapa/buduj_mape.py" "$D" "$R/src/ui/zasoby" "$R" "$D/kluby.json"
