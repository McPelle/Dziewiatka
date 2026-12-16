// Tester łatki 1.18 „Aplikacje Android i iOS (APK/IPA), etap 1 — przygotowanie”.
//  A. Konfiguracja natywna spójna z src/data/wersja.json (app.config.js: version, versionCode, buildNumber), identyfikatory,
//     ikony, uprawnienia (minimum), orientacja; eas.json z profilami „preview” (APK) i „ios-preview”.
//  B. Klucz podpisu NIGDY w repozytorium: brak plików kluczy w git, wzorce w .gitignore, skrypt trzyma klucz poza repo.
//  C. API tylko-web: w plikach ścieżki startowej (statyczne importy od index.ts) żadnego nieosłoniętego użycia przy ładowaniu
//     modułu (document, localStorage, window.addEventListener…); osłona `typeof window` nie wystarcza (w RN window istnieje).
//  D. Instrukcja dla gracza (docs/APLIKACJE.md) i skrypt budowania.
//   npx tsx scripts/latka118/tester.ts
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { GRA, lukiPliku, sciezkaStartowa } from "./apiWeb";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const istnieje = (f: string) => fs.existsSync(path.join(GRA, f));
/** Szerokość i wysokość PNG z nagłówka IHDR. */
const rozmiarPng = (f: string) => { const b = fs.readFileSync(path.join(GRA, f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

console.log("A. Konfiguracja aplikacji natywnej");
const wersja = JSON.parse(czytaj("src/data/wersja.json")).numer as string;
const appJson = JSON.parse(czytaj("app.json")).expo;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const konf = require(path.join(GRA, "app.config.js"));
const cfg = konf({ config: appJson });
const kod = konf.kodWersji(wersja);
ok(cfg.version === wersja, `wersja aplikacji = wersja.json (${cfg.version} / ${wersja})`);
ok(cfg.android.versionCode === kod && cfg.ios.buildNumber === String(kod), `versionCode ${cfg.android.versionCode} i buildNumber ${cfg.ios.buildNumber} z numeru ${wersja}`);
ok(konf.kodWersji("2.0.10") > konf.kodWersji("2.0.9") && konf.kodWersji("2.1.0") > konf.kodWersji("2.0.999") && konf.kodWersji("3.0") > konf.kodWersji("2.99.99"), "versionCode rośnie z każdą wersją (2.0.9 < 2.0.10 < 2.1.0 < 3.0)");
ok(Number.isInteger(kod) && kod > 0 && kod <= 2100000000, "versionCode w zakresie Androida (≤ 2 100 000 000)");
const idOk = (s: string) => /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(s);
ok(idOk(cfg.android.package) && idOk(cfg.ios.bundleIdentifier) && cfg.android.package === cfg.ios.bundleIdentifier, `identyfikator pakietu Android/iOS: ${cfg.android.package}`);
ok(!!cfg.name && !!cfg.slug && cfg.ios.infoPlist?.CFBundleDisplayName === "Dziewiątka", `nazwa „${cfg.name}”, pod ikoną na iPhonie „${cfg.ios.infoPlist?.CFBundleDisplayName}”`);
const ai = cfg.android.adaptiveIcon;
for (const [n, f, min] of [["ikona", cfg.icon, 1024], ["ikona adaptacyjna — pierwszy plan", ai.foregroundImage, 432], ["ikona adaptacyjna — tło", ai.backgroundImage, 432], ["ikona monochromatyczna (Android 13+)", ai.monochromeImage, 432]] as const) {
  const e = istnieje(f); const r = e ? rozmiarPng(f) : { w: 0, h: 0 };
  ok(e && r.w === r.h && r.w >= min, `${n}: ${f} ${r.w}×${r.h}`);
}
ok(istnieje("assets/splash-icon.png") && /expo-splash-screen/.test(czytaj("app.config.js")), "ekran startowy: assets/splash-icon.png, wtyczka expo-splash-screen dołączana, gdy pakiet jest zainstalowany");
ok(JSON.stringify(cfg.android.permissions) === JSON.stringify(["android.permission.INTERNET"]), `uprawnienia Androida: tylko INTERNET (${cfg.android.permissions})`);
ok(["RECORD_AUDIO", "CAMERA", "ACCESS_FINE_LOCATION", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", "SYSTEM_ALERT_WINDOW"].every((p) => cfg.android.blockedPermissions.includes(`android.permission.${p}`)), "zablokowane uprawnienia dopisywane przez biblioteki (mikrofon, aparat, lokalizacja, pamięć, nakładka)");
ok(cfg.orientation === "portrait" && cfg.userInterfaceStyle === "dark", `orientacja ${cfg.orientation}, motyw ${cfg.userInterfaceStyle}`);
const eas = JSON.parse(czytaj("eas.json"));
ok(eas.cli.appVersionSource === "local", "eas.json: wersja z projektu (appVersionSource local → app.config.js/wersja.json), nie z serwera");
ok(eas.build.preview?.android?.buildType === "apk" && eas.build.preview?.distribution === "internal", "eas.json: profil „preview” buduje APK do instalacji poza sklepem");
ok(!!eas.build["ios-preview"] && eas.build["ios-preview"].distribution === "internal" && eas.build["ios-preview"].ios?.simulator === false, "eas.json: profil „ios-preview” (IPA ad hoc na zarejestrowane iPhone'y)");
ok(!Object.values(eas.build).some((p: any) => p.autoIncrement), "eas.json: bez autoIncrement (numer pochodzi z wersja.json)");

console.log("\nB. Klucz podpisu poza repozytorium");
const repo = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: GRA, encoding: "utf8" }).trim();
const sledzone = execFileSync("git", ["ls-files"], { cwd: repo, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).split("\n");
const klucze = sledzone.filter((f) => /\.(jks|keystore|p12|p8|mobileprovision|pem)$|keystore\.properties$|(^|\/)haslo\.txt$/i.test(f));
ok(klucze.length === 0, `brak kluczy i haseł w git${klucze.length ? `: ${klucze.join(", ")}` : ""}`);
const ign = (f: string) => { try { execFileSync("git", ["check-ignore", "-q", f], { cwd: GRA }); return true; } catch { return false; } };
ok(["x.jks", "x.keystore", "keystore.properties", "android/app/x", "ios/x", "klucze-aplikacji/a", "build-aplikacji/a.apk", "a.ipa"].every(ign), ".gitignore: *.jks, *.keystore, keystore.properties, android/, ios/, build-aplikacji/, *.apk, *.ipa");
const sk = czytaj("scripts/aplikacje/zbuduj-apk.sh");
ok(/DZ_KLUCZE:-\$HOME\/\.dziewiatka-klucze/.test(sk) && /klucz podpisu wewnątrz repozytorium/.test(sk), "zbuduj-apk.sh: klucz w ~/.dziewiatka-klucze, odmowa, gdy wskazano katalog w repo");
ok(/-storepass:env/.test(sk) && !/-storepass\s+["']?[A-Za-z0-9]/.test(sk) && /System\.getenv\("DZ_KS_HASLO"\)/.test(sk), "zbuduj-apk.sh: hasło tylko w zmiennej środowiska (nie w poleceniu ani w build.gradle)");
ok(/expo prebuild --platform android/.test(sk) && /assembleRelease/.test(sk) && /--sprawdz/.test(sk), "zbuduj-apk.sh: prebuild + gradle assembleRelease, tryb --sprawdz bez pobierania");

console.log("\nC. API tylko-web na ścieżce startowej (aplikacja natywna)");
const start = sciezkaStartowa();
ok(start.length > 100 && start.some((f) => f.endsWith("App.tsx")), `graf startowy: ${start.length} plików od index.ts`);
const luki = start.flatMap(lukiPliku);
const przyLadowaniu = luki.filter((l) => l.modul);
ok(przyLadowaniu.length === 0, `brak nieosłoniętych API web przy ładowaniu modułów${przyLadowaniu.length ? ": " + przyLadowaniu.map((l) => `${l.plik}:${l.linia} ${l.api}`).join("; ") : ""}`);
// w funkcjach — lista znanych miejsc (wołane tylko na webie albo za osłoną wywołującego); nowe miejsca = do przejrzenia
const ZNANE_W_FUNKCJACH = 24;
const wFunkcjach = luki.filter((l) => !l.modul);
ok(wFunkcjach.length <= ZNANE_W_FUNKCJACH, `API web w funkcjach plików startowych: ${wFunkcjach.length} (znane: ${ZNANE_W_FUNKCJACH}, osłonięte przez wywołującego — przegląd w raporcie łatki)`);
const app = czytaj("App.tsx");
ok(/if \(Platform\.OS === "web"\) zainstalujStrazWebgl\(\)/.test(app) && /if \(Platform\.OS === "web"\) \{ zainstalujResponsywnosc\(\); zainstalujWstecz\(\); zainstalujAutoJakosc\(\); \}/.test(app), "App.tsx: strażnik WebGL, responsywność, „wstecz” i auto-jakość instalowane tylko na webie");
ok(/WEB = Platform\.OS === "web" && typeof indexedDB !== "undefined"/.test(czytaj("src/ui/zapis.ts")) && /AsyncStorage\.setItem/.test(czytaj("src/ui/zapis.ts")), "zapis kariery: IndexedDB na webie, AsyncStorage w aplikacji");
ok(/window\.WebGLRenderingContext/.test(czytaj("src/ui/leniwe/grafika.ts")), "grafika 3D wyłącza się sama bez WebGL przeglądarki (w aplikacji widoki 2D zamiast 3D)");

console.log("\nD. Instrukcja dla gracza");
const doc = istnieje("docs/APLIKACJE.md") ? czytaj("docs/APLIKACJE.md") : "";
ok(/APK/.test(doc) && /nieznanych źródeł|Nieznane źródła|instalowanie nieznanych/i.test(doc), "APLIKACJE.md: instalacja APK na Androidzie");
ok(/IPA/.test(doc) && /Xcode/.test(doc) && /EAS/.test(doc) && /AltStore/.test(doc) && /Sideloadly/.test(doc) && /PWA|ekranu początkowego/.test(doc), "APLIKACJE.md: opcje iPhone (Mac/Xcode, EAS z Apple ID gracza, AltStore/Sideloadly, PWA)");
ok(!/(hasło|password)\s*[:=]\s*\S{4,}/i.test(doc) && !/@[a-z0-9-]+\.[a-z]{2,}/i.test(doc), "APLIKACJE.md: bez haseł i adresów e-mail");

console.log(`\n${bledy.length ? `BŁĘDY: ${bledy.length}` : "OK — wszystkie testy łatki 1.18 przeszły"}`);
process.exit(bledy.length ? 1 : 0);
