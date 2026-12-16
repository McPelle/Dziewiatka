#!/usr/bin/env bash
# Lokalne budowanie APK gry „Dziewiątka: Piłkarski Świat” (bez Google Play, bez chmury Expo).
#
#   bash scripts/aplikacje/zbuduj-apk.sh --sprawdz        tylko sprawdza wymagania (nic nie pobiera, nic nie buduje)
#   bash scripts/aplikacje/zbuduj-apk.sh                  pełne budowanie: expo prebuild + gradle assembleRelease
#   bash scripts/aplikacje/zbuduj-apk.sh --wszystkie-abi  APK na wszystkie procesory (arm64, arm32, x86_64; ok. +40 MB)
#   bash scripts/aplikacje/zbuduj-apk.sh --splash         dodatkowo instaluje expo-splash-screen (ekran startowy z herbem)
#
# WYMAGANIA (sprawdza je --sprawdz):
#   • Node.js 20+ i zainstalowane node_modules (npm install),
#   • Java (JDK) 17 lub 21 — `java -version`, plus keytool,
#   • Android SDK: ANDROID_HOME (albo ANDROID_SDK_ROOT) z platform-tools, platforms;android-36, build-tools, NDK i CMake
#     (Gradle dociąga brakujące części SDK sam, jeśli licencje są zaakceptowane: `sdkmanager --licenses`),
#   • MIEJSCE: ok. 12 GB wolnego przy pierwszym budowaniu (SDK ~1,5 GB, NDK ~3 GB, cache Gradle i bibliotek ~4 GB,
#     katalog android/ z kompilacją C++ ~2–3 GB, APK ~0,2 GB). Kolejne budowania: ~1 GB.
#   • RAM: min. 6 GB (Gradle dostaje 3 GB), CZAS: pierwsze budowanie 25–45 min (kompilacja C++), kolejne 5–10 min.
#
# PODPIS: klucz generuje się lokalnie przy pierwszym budowaniu w ~/.dziewiatka-klucze (poza repozytorium, chmod 600).
#   ZACHOWAJ GO (kopia na pendrive): kolejne wersje APK muszą być podpisane TYM SAMYM kluczem, inaczej Android nie
#   zainstaluje aktualizacji na starej wersji (trzeba by odinstalować grę razem z zapisem kariery).
#   Inne miejsce: DZ_KLUCZE=/sciezka bash scripts/aplikacje/zbuduj-apk.sh
#
# WYNIK: build-aplikacji/Dziewiatka-<wersja>.apk (+ suma SHA-256). Katalogi android/, ios/ i build-aplikacji/ są w .gitignore.
set -euo pipefail

GRA="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$GRA"
SPRAWDZ=0; ABI="arm64-v8a"; SPLASH=0
for a in "$@"; do case "$a" in
  --sprawdz) SPRAWDZ=1 ;;
  --wszystkie-abi) ABI="arm64-v8a,armeabi-v7a,x86_64" ;;
  --splash) SPLASH=1 ;;
  -h|--help) sed -n '2,26p' "$0"; exit 0 ;;
  *) echo "Nieznana opcja: $a"; exit 2 ;;
esac; done

KLUCZE="${DZ_KLUCZE:-$HOME/.dziewiatka-klucze}"
KS="$KLUCZE/dziewiatka-release.jks"; HASLO_PLIK="$KLUCZE/haslo.txt"; ALIAS="dziewiatka"
WERSJA="$(node -p 'require("./src/data/wersja.json").numer')"
KOD="$(node -p 'require("./app.config.js").kodWersji(require("./src/data/wersja.json").numer)')"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[ -z "$SDK" ] && [ -d "$HOME/Android/Sdk" ] && SDK="$HOME/Android/Sdk"

braki=0
ok()  { echo "  ✓ $*"; }
zle() { echo "  ✗ $*"; braki=$((braki+1)); }
echo "Dziewiątka $WERSJA (versionCode $KOD) — sprawdzam wymagania"
command -v node >/dev/null && ok "Node $(node -v)" || zle "brak Node.js"
[ -d node_modules/expo ] && ok "node_modules (expo $(node -p 'require("expo/package.json").version'))" || zle "brak node_modules — uruchom: npm install"
if command -v java >/dev/null; then
  JV="$(java -version 2>&1 | grep -m1 " version ")"; JM="$(echo "$JV" | sed -E 's/.*"([0-9]+).*/\1/')"
  { [ "$JM" -ge 17 ] 2>/dev/null && ok "Java: $JV"; } || zle "Java $JM — potrzebna 17 albo 21"
else zle "brak Javy (JDK 17/21)"; fi
command -v keytool >/dev/null && ok "keytool" || zle "brak keytool (część JDK)"
if [ -n "$SDK" ] && [ -d "$SDK" ]; then
  ok "Android SDK: $SDK"
  [ -d "$SDK/platform-tools" ] && ok "platform-tools" || zle "brak platform-tools (sdkmanager \"platform-tools\")"
  ls -d "$SDK"/platforms/android-* >/dev/null 2>&1 && ok "platformy: $(ls "$SDK/platforms" | tr '\n' ' ')" || zle "brak platforms;android-XX"
  ls -d "$SDK"/ndk/* >/dev/null 2>&1 && ok "NDK: $(ls "$SDK/ndk" | tr '\n' ' ')" || echo "  • NDK nie ma — Gradle pobierze go sam (~3 GB)"
else zle "brak Android SDK (ustaw ANDROID_HOME) — https://developer.android.com/studio#command-line-tools-only"; fi
WOLNE_GB=$(( $(df -Pk "$GRA" | awk 'NR==2{print $4}') / 1048576 ))
[ "$WOLNE_GB" -ge 12 ] && ok "wolne miejsce: ${WOLNE_GB} GB" || zle "wolne miejsce: ${WOLNE_GB} GB — potrzeba ok. 12 GB przy pierwszym budowaniu"
[ -f "$KS" ] && ok "klucz podpisu: $KS" || echo "  • klucz podpisu zostanie utworzony: $KS"
case "$KS" in "$GRA"/*) zle "klucz podpisu wewnątrz repozytorium ($KS) — ustaw DZ_KLUCZE poza repo";; esac

if [ "$SPRAWDZ" = 1 ]; then echo; [ "$braki" = 0 ] && echo "Gotowe do budowania." || echo "Braki: $braki (szczegóły wyżej)."; exit 0; fi
[ "$braki" = 0 ] || { echo "Najpierw uzupełnij braki ($braki)."; exit 1; }
export ANDROID_HOME="$SDK" ANDROID_SDK_ROOT="$SDK" EXPO_NO_TELEMETRY=1

# 1) klucz podpisu (raz) — poza repozytorium, hasło losowe w pliku chmod 600
if [ ! -f "$KS" ]; then
  mkdir -p "$KLUCZE"; chmod 700 "$KLUCZE"
  umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$HASLO_PLIK"
  DZ_HASLO="$(cat "$HASLO_PLIK")" keytool -genkeypair -v -keystore "$KS" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 36500 \
    -storepass:env DZ_HASLO -keypass:env DZ_HASLO -dname "CN=Dziewiatka, O=Gracz, C=PL"
  chmod 600 "$KS"
  echo "Utworzono klucz: $KS (hasło w $HASLO_PLIK). ZRÓB KOPIĘ obu plików."
fi
export DZ_KS_PLIK="$KS" DZ_KS_HASLO="$(cat "$HASLO_PLIK")" DZ_KS_ALIAS="$ALIAS"

# 2) opcjonalnie ekran startowy
[ "$SPLASH" = 1 ] && npx expo install expo-splash-screen

# 3) projekt natywny z app.json + app.config.js (wersja, versionCode, ikony, uprawnienia)
npx expo prebuild --platform android --clean --no-install

# 4) podpis release kluczem z ~/.dziewiatka-klucze (zamiast klucza debug z szablonu); hasła tylko w zmiennych środowiska
node - <<'JS'
const fs = require("fs"); const p = "android/app/build.gradle"; let s = fs.readFileSync(p, "utf8");
if (!s.includes("DZ_KS_PLIK")) {
  s = s.replace(/signingConfigs\s*\{/, `signingConfigs {
        release {
            storeFile file(System.getenv("DZ_KS_PLIK"))
            storePassword System.getenv("DZ_KS_HASLO")
            keyAlias System.getenv("DZ_KS_ALIAS")
            keyPassword System.getenv("DZ_KS_HASLO")
        }`);
  s = s.replace(/(release\s*\{[^}]*?)signingConfig\s+signingConfigs\.debug/, "$1signingConfig signingConfigs.release");
  if (!/signingConfig signingConfigs\.release/.test(s)) throw new Error("Nie udało się ustawić podpisu release w android/app/build.gradle");
  fs.writeFileSync(p, s);
}
JS

# 5) budowanie (JS → Hermes, zasoby, kod natywny); tylko wybrane procesory = mniejszy APK i krótsza kompilacja
( cd android && ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures="$ABI" -Dorg.gradle.jvmargs="-Xmx3g -XX:+HeapDumpOnOutOfMemoryError" )

mkdir -p build-aplikacji
WYJ="build-aplikacji/Dziewiatka-$WERSJA.apk"
cp android/app/build/outputs/apk/release/app-release.apk "$WYJ"
( cd build-aplikacji && sha256sum "Dziewiatka-$WERSJA.apk" > "Dziewiatka-$WERSJA.apk.sha256" )
echo; echo "Gotowe: $GRA/$WYJ ($(du -h "$WYJ" | cut -f1)), SHA-256: $(cut -d' ' -f1 "$WYJ.sha256")"
echo "Instalacja na telefonie: docs/APLIKACJE.md"
