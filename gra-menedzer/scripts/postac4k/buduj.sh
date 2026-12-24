#!/usr/bin/env bash
# Cały potok postaci 4K: zasoby (CC0) → tekstury proceduralne → generator GLB → osadzenie w grze → zrzuty kontrolne.
#   bash scripts/postac4k/buduj.sh            (z katalogu gra-menedzer)
# Wymaga: python3 + numpy + Pillow, node (esbuild/playwright z node_modules), dostęp do github.com (codeload).
set -euo pipefail
cd "$(dirname "$0")/../.."
export POSTAC4K_TMP="${POSTAC4K_TMP:-/tmp/postac4k}"
bash scripts/postac4k/pobierz.sh
# szablon szkieletu i klipów (orientacje kości + animacje) — z bieżącego modelu gry (ten sam szkielet od 2.1.19)
mkdir -p "$POSTAC4K_TMP/stary"
node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const m=s.split(String.fromCharCode(34)).reduce((a,x)=>x.length>a.length?x:a,"");require("fs").writeFileSync(process.argv[2],Buffer.from(m,"base64"))' src/ui/three/modelPilkarza.ts "$POSTAC4K_TMP/stary/pilkarz.glb"
python3 -I scripts/postac4k/tekstury.py "$POSTAC4K_TMP/tex"
python3 -I scripts/postac4k/generuj.py "$POSTAC4K_TMP/wy/postac.glb" --raport "$POSTAC4K_TMP/wy/raport.json"
# poziomy szczegółu (słabe urządzenia): meshoptimizer ≥ 1.0 z npm (flagi Permissive/Prune), indeksy LOD 1/2 dopisane do GLB
MESHOPT_DIR="$POSTAC4K_TMP/meshopt"; [ -f "$MESHOPT_DIR/node_modules/meshoptimizer/index.js" ] || npm install --prefix "$MESHOPT_DIR" meshoptimizer@1.2.0 >/dev/null
MESHOPT_JS="$MESHOPT_DIR/node_modules/meshoptimizer/index.js" node scripts/postac4k/lod.mjs "$POSTAC4K_TMP/wy/postac.glb" "$POSTAC4K_TMP/wy/postac_lod.glb"
node scripts/postac4k/osadz.mjs "$POSTAC4K_TMP/wy/postac_lod.glb"
# kibic z bliska (trybuny, plener menu) wypieczony z nowego modelu: 3 pozy, ~900 trójkątów → src/ui/three/zasoby/kibic4kDane.ts
MESHOPT_JS="$MESHOPT_DIR/node_modules/meshoptimizer/index.js" npx tsx scripts/postac4k/kibic4k.mts
echo "gotowe: src/ui/three/modelPilkarza.ts (raport: $POSTAC4K_TMP/wy/raport.json)"
