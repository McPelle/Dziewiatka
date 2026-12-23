#!/usr/bin/env bash
# Dziewiątka — darmowy APK Androida z gry PWA (Capacitor: pliki gry w APK → działa bez internetu od pierwszego uruchomienia).
# Bez Google Play, bez płatnych kont, bez hostingu. Instalacja: przeniesienie pliku na telefon („instaluj z nieznanych źródeł”).
# Wymagania: Node ≥ 24 (Capacitor 9), JDK 17+ (sprawdzone: OpenJDK 21), unzip, curl, ~2 GB miejsca. Pobiera tylko z oficjalnych źródeł:
# dl.google.com (Android SDK — licencje akceptowane nieinteraktywnie), rejestr npm, Gradle (services.gradle.org), Maven Central, Google Maven.
#
# Użycie:  KS_PASS='twoje-haslo' scripts/apk/buduj-apk.sh            → $W/dziewiatka.apk
#   W       katalog roboczy (domyślnie ~/dziewiatka-apk) — SDK, kopia gry, powłoka Capacitora; NIE w repozytorium
#   KS      klucz podpisu (domyślnie ~/.dziewiatka-apk/dziewiatka.jks) — tworzony przy pierwszym budowaniu, NIGDY nie trafia do repo;
#           zrób kopię zapasową (klucz + hasło): każda aktualizacja APK musi być podpisana tym samym kluczem
#   KS_PASS hasło klucza (wymagane)
#   MAVEN_MIRROR=1 — tylko gdy Maven Central jest niedostępny (np. awaria): oficjalny mirror Google Maven Central. Domyślnie WYŁĄCZONE
#           (nie służy do omijania limitów — przy HTTP 429 odczekaj i spróbuj ponownie).
set -euo pipefail
REPO=$(cd "$(dirname "$0")/../.." && pwd)
W=${W:-$HOME/dziewiatka-apk}; mkdir -p "$W"
KS=${KS:-$HOME/.dziewiatka-apk/dziewiatka.jks}; : "${KS_PASS:?ustaw KS_PASS (hasło klucza podpisu)}"
node -e 'process.exit(+process.versions.node.split(".")[0] >= 24 ? 0 : 1)' || { echo "Potrzebny Node ≥ 24 (Capacitor 9)"; exit 1; }
export ANDROID_HOME=$W/sdk GRADLE_USER_HOME=$W/gradle
SDKM=$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager; BT=$ANDROID_HOME/build-tools/36.0.0

# 1) Android SDK (raz) — narzędzia wiersza poleceń z developer.android.com
if [ ! -x "$SDKM" ]; then
  curl -fL -o "$W/clt.zip" https://dl.google.com/android/repository/commandlinetools-linux-17093898_latest.zip
  mkdir -p "$ANDROID_HOME/cmdline-tools" && unzip -q -o "$W/clt.zip" -d "$ANDROID_HOME/cmdline-tools" && mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
  yes | "$SDKM" --licenses >/dev/null || true
  "$SDKM" "platform-tools" "platforms;android-37.0" "build-tools;36.0.0"
fi
if [ "${MAVEN_MIRROR:-0}" = 1 ]; then mkdir -p "$GRADLE_USER_HOME/init.d"; cp "$REPO/scripts/apk/mirror-maven.gradle" "$GRADLE_USER_HOME/init.d/"; else rm -f "$GRADLE_USER_HOME/init.d/mirror-maven.gradle"; fi

# 2) Kopia gry poza repozytorium (expo export zapisuje .expo/ i pamięci podręczne) → ta sama strona co PWA (sw.js, manifest, 3d/…)
mkdir -p "$W/gra"; tar -C "$REPO" --exclude=./node_modules --exclude=./.git --exclude=./dist -cf - . | tar -C "$W/gra" -xf -
[ -e "$W/gra/node_modules" ] || ln -s "$REPO/node_modules" "$W/gra/node_modules"
rm -rf "$W/dist" "$W/www"
(cd "$W/gra" && CI=1 npx expo export --platform web --output-dir "$W/dist" && node scripts/build-strona.mjs "$W/dist" "$W/www")

# 3) Powłoka Capacitora (raz) + orientacja: pion jak w app.json, mecz obraca wtyczka (src/ui/apk/orientacja.ts)
if [ ! -d "$W/cap/android" ]; then
  mkdir -p "$W/cap" && cd "$W/cap" && npm init -y >/dev/null
  npm i --no-audit --no-fund @capacitor/core@9 @capacitor/cli@9 @capacitor/android@9 @capacitor/screen-orientation@9
  npx cap init "Dziewiątka" pl.dziewiatka.gra --web-dir "$W/www"
  npx cap add android
  sed -i 's/<activity /<activity android:screenOrientation="portrait" /' android/app/src/main/AndroidManifest.xml
fi
cd "$W/cap" && npx cap sync android

# 4) Wydanie + podpis lokalnym kluczem (keytool z JDK)
[ -f "$KS" ] || { mkdir -p "$(dirname "$KS")"; chmod 700 "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -alias dziewiatka -keyalg RSA -keysize 2048 -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" -dname "CN=Dziewiatka, C=PL"; }
(cd android && ./gradlew assembleRelease --no-daemon -q)
"$BT/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release-unsigned.apk "$W/wyrownany.apk"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias dziewiatka --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --out "$W/dziewiatka.apk" "$W/wyrownany.apk"
"$BT/apksigner" verify "$W/dziewiatka.apk" && ls -la "$W/dziewiatka.apk"
