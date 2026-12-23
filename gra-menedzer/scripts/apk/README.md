# APK Androida — darmowo, bez Google Play (sesja 3)

**Droga: Capacitor 9** (powłoka WebView, pliki gry spakowane w APK). Wzór / źródło: dokumentacja Capacitor (capacitorjs.com/docs/android,
/docs/apis/screen-orientation), Android: developer.android.com/tools (cmdline-tools, sdkmanager, zipalign, apksigner), JDK keytool.

| Wymaganie | Jak spełnione |
|---|---|
| Za darmo, bez Google Play / płatnych kont | Android SDK cmdline-tools (licencje bezpłatne), Gradle, npm — wszystko lokalnie; instalacja z pliku |
| Bez hostingu | gra w `assets/public` w APK, serwowana z `https://localhost` w WebView |
| Offline | działa od pierwszego uruchomienia (wszystkie pliki w APK) |
| Mecz w poziomie | `@capacitor/screen-orientation` + `src/ui/apk/orientacja.ts` (`orientacjaMeczu()` / `orientacjaMenu()`); AndroidManifest: pion (jak app.json) |
| Odtwarzalnie | `scripts/apk/buduj-apk.sh` |
| Klucz podpisu | tworzony lokalnie (`keytool`) w `~/.dziewiatka-apk/dziewiatka.jks` — **nigdy w repozytorium**; kopia zapasowa klucza i hasła u użytkownika (każda aktualizacja musi mieć ten sam podpis) |

Odrzucone: **TWA / Bubblewrap** — wymaga hostingu HTTPS i `/.well-known/assetlinks.json` (bez nich pasek adresu), offline dopiero po
pierwszej wizycie online, zależność od Chrome w telefonie. **EAS Build** — konto Expo. **expo prebuild** (natywny RN) — gra 3D działa na DOM/WebGL
przeglądarki, przeniesienie byłoby osobnym projektem.

## Co sprawdzono w kontenerze sesji (22–23.12.2026)
- JDK 21, Gradle (wrapper 9.x), Node 24, Android SDK: platform-tools, platforms;android-37.0, build-tools;36.0.0 — instalacja nieinteraktywna działa.
- Projekt próbny Capacitora: APK debug 4,7 MB, release podpisany i `apksigner verify` OK.
- **Prawdziwa gra:** `expo export --platform web` (≈ 5 min) → `build-strona.mjs` → powłoka → `assembleRelease` → zipalign → apksigner:
  **APK 271 MB, podpis zweryfikowany**. NIE uruchomiony na telefonie ani emulatorze (brak urządzenia w kontenerze) — wydajność WebGL,
  pamięć i dźwięk w WebView niesprawdzone.
- Maven Central zwrócił w kontenerze HTTP 429 — budowę dokończono oficjalnym mirrorem Google Maven Central. W skrypcie mirror jest
  **domyślnie wyłączony** (`MAVEN_MIRROR=1` tylko przy awarii Maven Central; nie do omijania limitów).

## Do podpięcia przy scaleniu (poza obszarem sesji 3)
- Mecz (Mecz3D, sesja 4): `orientacjaMeczu()` na starcie meczu, `orientacjaMenu()` po meczu.
- W APK pominąć rejestrację `sw.js` i sprawdzanie `wersja-gry.json` (`wAplikacji()`): pliki są w APK, aktualizacja = nowy APK; inaczej
  service worker skopiowałby ~300 MB drugi raz do pamięci podręcznej.
- Rozmiar: `glosy/` (31 MB) i `skaner/` (8 MB) można pobierać na żądanie zamiast pakować.
- Ikona: domyślna Capacitora — do podmiany na ikonę gry (generator ikony Androida jest w gałęzi studia grafiki).
