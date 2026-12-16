// Konfiguracja aplikacji natywnej (Android APK / iOS IPA) — łatka 1.18.
// Podstawa to app.json; tutaj tylko to, co musi być wyliczone:
//  • wersja aplikacji z JEDNEGO źródła — src/data/wersja.json (to samo, co widzi gracz w grze i na stronie),
//  • android.versionCode / ios.buildNumber z numeru wersji: A.B.C → A*1 000 000 + B*1 000 + C (2.0.5 → 2000005),
//    rośnie z każdą wersją, więc nowy APK instaluje się NA starym (zapis kariery zostaje),
//  • minimum uprawnień (gra nie potrzebuje aparatu, mikrofonu, lokalizacji ani pamięci zewnętrznej),
//  • ekran startowy, jeśli zainstalowano expo-splash-screen (skrypt scripts/aplikacje/zbuduj-apk.sh to robi).
const fs = require("node:fs");
const path = require("node:path");

const WERSJA = JSON.parse(fs.readFileSync(path.join(__dirname, "src/data/wersja.json"), "utf8")).numer;

/** "2.0.5" → 2000005; "1.16" → 1016000. Każda część < 1000. */
function kodWersji(numer) {
  const [a = 0, b = 0, c = 0] = String(numer).split(".").map((x) => parseInt(x, 10) || 0);
  if (a > 2000 || b > 999 || c > 999) throw new Error(`Numer wersji poza zakresem versionCode: ${numer}`);
  return a * 1000000 + b * 1000 + c;
}

const jestPakiet = (n) => { try { require.resolve(`${n}/package.json`, { paths: [__dirname] }); return true; } catch { return false; } };

/** Uprawnienia, które biblioteki dopisują same, a gra ich nie używa. */
const ZABLOKOWANE = [
  "android.permission.RECORD_AUDIO",
  "android.permission.CAMERA",
  "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.READ_PHONE_STATE",
];

module.exports = ({ config }) => {
  const kod = kodWersji(WERSJA);
  const plugins = [...(config.plugins || [])];
  if (jestPakiet("expo-splash-screen")) {
    plugins.push(["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 200, resizeMode: "contain", backgroundColor: "#0B1626" }]);
  }
  return {
    ...config,
    version: WERSJA,
    runtimeVersion: WERSJA,
    plugins,
    ios: {
      ...config.ios,
      buildNumber: String(kod),
      infoPlist: { ...(config.ios && config.ios.infoPlist), CFBundleDisplayName: "Dziewiątka", ITSAppUsesNonExemptEncryption: false },
    },
    android: {
      ...config.android,
      versionCode: kod,
      permissions: ["android.permission.INTERNET"],
      blockedPermissions: ZABLOKOWANE,
    },
  };
};
module.exports.kodWersji = kodWersji;
module.exports.ZABLOKOWANE = ZABLOKOWANE;
