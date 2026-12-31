#!/bin/bash
# Koń policji konnej: rzeźba (SDF) → Blender headless (siatka gry, mapy 4096, szkielet, klipy, rząd) → gltfpack (KTX2 + meshopt)
# → public3d/kon-<hasz>.glb (4K) i kon2k-<hasz>.glb (2048) + src/ui/three/zasoby/konModel.ts (nazwy plików).
# Wymaga: python3 + numpy + scikit-image, blender 4.x (z numpy dla jego Pythona — KON_NUMPY=<katalog site-packages cp312>),
# gltfpack 0.24 natywny (meshoptimizer z wbudowanym BasisU — wersja npm/wasm nie ma BasisU): GLTFPACK=<ścieżka>, domyślnie
# pobierany z wydań github.com/zeux/meshoptimizer (gltfpack-ubuntu.zip). Wynik powtarzalny (stałe ziarna).
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); T=${KON_TMP:-$(mktemp -d)}
nice -n 19 python3 "$R/scripts/kon3d/rzezba.py" "$T/kon_hi.obj" "${KON_KROK:-0.005}"
PYTHONPATH="${KON_NUMPY:-}" nice -n 19 blender -b -P "$R/scripts/kon3d/kon.py" -- "$T" "$T/kon_hi.obj" 2>&1 | grep -E "POLY|WYPAL|WAGI|PRZYLEG|EKSPORT|Error|Traceback" | grep -v Draco || true
test -f "$T/kon_src.glb"
GP=${GLTFPACK:-}
if [ -z "$GP" ]; then (cd "$T" && curl -sSL -o gp.zip https://github.com/zeux/meshoptimizer/releases/download/v0.24/gltfpack-ubuntu.zip && unzip -o gp.zip gltfpack >/dev/null && chmod +x gltfpack); GP="$T/gltfpack"; fi
nice -n 19 "$GP" -i "$T/kon_src.glb" -o "$T/kon4k.glb" -cc -tc -tu normal -kn -km -ke -kv -vp 14 -vt 12
nice -n 19 "$GP" -i "$T/kon_src.glb" -o "$T/kon2k.glb" -cc -tc -tu normal -tl 2048 -kn -km -ke -kv -vp 14 -vt 12
H4=$(sha256sum "$T/kon4k.glb" | cut -c1-10); H2=$(sha256sum "$T/kon2k.glb" | cut -c1-10)
rm -f "$R"/public3d/kon4k-*.glb "$R"/public3d/kon2k-*.glb
cp "$T/kon4k.glb" "$R/public3d/kon4k-$H4.glb"; cp "$T/kon2k.glb" "$R/public3d/kon2k-$H2.glb"
mkdir -p "$R/public3d/basis"; cp "$R/node_modules/three/examples/jsm/libs/basis/basis_transcoder."* "$R/public3d/basis/"
cat > "$R/src/ui/three/zasoby/konModel.ts" <<TS
// Wygenerowane przez scripts/kon3d/buduj.sh — nie edytować ręcznie. Model konia policji konnej (glb: KTX2 + meshopt) w public3d/.
/** źródło 4096 (najwyższy profil jakości) */ export const KON_4K = "3d/kon4k-$H4.glb";
/** 2048 (pozostałe profile) */ export const KON_2K = "3d/kon2k-$H2.glb";
/** transkoder BasisU (KTX2) */ export const BASIS_SCIEZKA = "3d/basis/";
TS
ls -la "$R"/public3d/kon*.glb
