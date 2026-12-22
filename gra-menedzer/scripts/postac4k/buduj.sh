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
node scripts/postac4k/osadz.mjs "$POSTAC4K_TMP/wy/postac.glb"
echo "gotowe: src/ui/three/modelPilkarza.ts (raport: $POSTAC4K_TMP/wy/raport.json)"
