# Dziewiątka jako aplikacja na telefon (Android i iPhone)

Grę możesz mieć na telefonie na trzy sposoby:

| Telefon | Sposób | Koszt | Trudność |
|---|---|---|---|
| Android | **plik APK** — instalujesz jak zwykłą aplikację | za darmo | łatwo |
| iPhone | **gra z ekranu początkowego** (PWA, przez Safari) | za darmo | łatwo |
| iPhone | **plik IPA** — prawdziwa aplikacja | zależy od wariantu (niżej) | trudniej |

Gry nie ma w Google Play ani w App Store — to celowe. Plik instalacyjny pobierasz z linku podanego
przy wydaniu gry.

> Zapis kariery w aplikacji i zapis w przeglądarce to **dwa osobne zapisy**. Gra w aplikacji nie widzi
> kariery z przeglądarki (i odwrotnie).

---

## Android — instalacja pliku APK

1. Na telefonie otwórz link do pliku `Dziewiatka-<wersja>.apk` i pobierz go.
2. Otwórz pobrany plik (z powiadomienia albo w aplikacji **Pliki → Pobrane**).
3. Android zapyta o zgodę na **instalowanie nieznanych aplikacji** z tej przeglądarki lub z „Plików”.
   Wybierz **Ustawienia → Zezwalaj z tego źródła**, wróć i dotknij **Zainstaluj**.
   (Ręcznie: *Ustawienia → Aplikacje → Specjalny dostęp → Instalowanie nieznanych aplikacji*.)
4. Jeśli pojawi się ostrzeżenie Google Play Protect („aplikacja nieznanego dewelopera”), wybierz
   **Więcej szczegółów → Zainstaluj mimo to**. Ostrzeżenie pojawia się przy każdej aplikacji spoza sklepu.
5. Gotowe — ikona „Dziewiątka” jest na liście aplikacji. Gra działa bez internetu, zapis zostaje w telefonie.

Po instalacji możesz z powrotem wyłączyć zgodę na nieznane źródła.

**Nowa wersja:** pobierz nowy APK i zainstaluj go tak samo — **na starą wersję, bez odinstalowywania**.
Kariera zostaje. Odinstalowanie gry kasuje zapis!

**Wymagania:** Android 7.0 lub nowszy, ok. 400 MB wolnego miejsca (sama gra po instalacji ok. 250 MB).

**Sprawdzenie pliku (nieobowiązkowe):** obok pliku APK jest suma `.sha256`. Jeśli zgadza się z sumą
pobranego pliku, masz dokładnie ten plik, który zbudowaliśmy.

---

## iPhone — dlaczego nie ma prostego pliku do pobrania?

Apple pozwala zainstalować na iPhonie tylko aplikację **podpisaną certyfikatem Apple**. Taki podpis
robi się na komputerze Mac (program Xcode) albo w chmurze (Expo EAS), zawsze z **Apple ID osoby,
na której iPhonie gra ma działać**. Dlatego nie możemy po prostu wrzucić pliku IPA, który każdy
zainstaluje — iPhone go odrzuci. Masz cztery możliwości:

### 1. Najprościej: gra z ekranu początkowego (PWA) — za darmo, bez komputera

1. Otwórz stronę gry w **Safari** (nie w innej przeglądarce).
2. Dotknij **Udostępnij** (kwadrat ze strzałką) → **Do ekranu początkowego** → **Dodaj**.
3. Uruchamiaj grę z ikony „Dziewiątka”: pełny ekran, działa bez internetu (po pierwszym pobraniu),
   z pełną grafiką 3D i głosami.

Dla większości graczy na iPhonie to najlepszy wybór.

### 2. AltStore albo Sideloadly z własnym Apple ID — za darmo, potrzebny komputer

Potrzebujesz pliku `Dziewiatka-<wersja>.ipa`, komputera (Windows albo Mac) i kabla USB.
AltStore (altstore.io) lub Sideloadly (sideloadly.io) podpisują plik **Twoim** Apple ID
i wgrywają grę na Twojego iPhone'a.

- Z darmowym Apple ID aplikacja działa **7 dni**, potem trzeba ją odświeżyć (AltStore robi to sam,
  gdy komputer z AltServer jest w tej samej sieci Wi‑Fi). Limit: 3 takie aplikacje naraz.
- Na iPhonie włącz **Tryb dewelopera** (*Ustawienia → Prywatność i ochrona → Tryb dewelopera*)
  i zaufaj certyfikatowi (*Ustawienia → Ogólne → VPN i urządzenia*).
- Apple ID wpisujesz **wyłącznie** w programie AltStore/Sideloadly na własnym komputerze. Nigdy nie
  wysyłaj nikomu swojego hasła ani kodów — także nam.

### 3. Expo EAS Build z kontem gracza — płatne konto Apple Developer

Jeśli masz (albo założysz) **Apple Developer Program** (ok. 99 USD rocznie) i darmowe konto Expo:

1. Na komputerze, w folderze `gra-menedzer`: `npm install`.
2. `npx eas-cli@latest device:create` — rejestrujesz swojego iPhone'a (link otwierasz na telefonie).
3. `npx eas-cli@latest build -p ios --profile ios-preview` — EAS poprosi o zalogowanie do Twojego konta
   Apple i sam przygotuje podpis.
4. Po ok. 20–40 minutach dostaniesz link — otwórz go na iPhonie i zainstaluj grę. Działa przez rok.

Ten sam sposób zbuduje też APK na Androida bez instalowania czegokolwiek:
`npx eas-cli@latest build -p android --profile preview`.

### 4. Mac z Xcode — za darmo, dla osób z Makiem

`npx expo prebuild -p ios`, otwórz `ios/*.xcworkspace` w Xcode, w *Signing & Capabilities* wybierz
swoje Apple ID (Personal Team), podłącz iPhone'a i naciśnij ▶. Z darmowym Apple ID — 7 dni, jak w punkcie 2.

---

## Co działa w aplikacji (pierwsze wersje testowe)

Aplikacja to ta sama gra co w przeglądarce: kariera menedżera i zawodnika, mecze, transfery, tabele, zapis.
W pierwszych wersjach testowych aplikacji **na razie tylko w przeglądarce** (w aplikacji gra pokazuje
widoki 2D albo je pomija): grafika 3D (mecz, stadion, podgląd stroju 360°), głosy komentatora,
dźwięk stadionu i muzyka, wgrywanie własnego herbu i zdjęcia, eksport i import zapisu do pliku.
Kolejne wersje będą to uzupełniać.

---

## Dla budujących (skrót)

- APK lokalnie: `bash scripts/aplikacje/zbuduj-apk.sh --sprawdz`, potem bez `--sprawdz`.
  Potrzeba: Java 17/21, Android SDK, ok. 12 GB wolnego miejsca, 25–45 min przy pierwszym budowaniu.
- Klucz podpisu powstaje przy pierwszym budowaniu w `~/.dziewiatka-klucze` — **zrób kopię** i nie wrzucaj
  go do repozytorium. Każda kolejna wersja musi być podpisana tym samym kluczem, inaczej telefon nie
  zainstaluje aktualizacji.
- Wersja i numer kompilacji pochodzą z `src/data/wersja.json` (`app.config.js`).
