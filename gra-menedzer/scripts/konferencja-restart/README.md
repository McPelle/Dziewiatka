# Restart w trakcie konferencji (zgłoszenie z iPhone’a, PWA)

Objaw: w trakcie konferencji pomeczowej gracz klikał odpowiedzi i nagle zobaczył ekran startowy z ikoną „9”
(„Ładowanie gry…”). Potem gra sama wczytała karierę i wróciła do tej samej konferencji.

Ekran „9” oznacza zawsze nowe wczytanie strony. Możliwe przyczyny:

- **A: pasek „Nowa wersja gry jest gotowa”.** Pasek wyskakiwał na dole ekranu, nad przyciskami odpowiedzi, w chwili gdy
  service worker zainstalował w tle nową łatkę. Tapnięcie w odpowiedź trafiało wtedy w „Uruchom ponownie”.
  `pasek.mjs --stara` odtwarza to 1:1.
- **B: iOS ubił kartę.** Przyczyną mógł być brak pamięci albo utrata kontekstu WebGL. `pamiec.mjs` nie wykazał wycieków
  między konferencjami. Koszt sceny na telefonie został zmniejszony.

## Narzędzia

| polecenie | co sprawdza |
|---|---|
| `npx tsx scripts/konferencja-restart/tester.ts [--sezony 2]` | Kariery w Ekstraklasie, III lidze i klasie B. Przy każdej konferencji symuluje restart po każdym pytaniu (zapis → `zapisZTekstu` → dokończenie). Skutki muszą być identyczne jak bez restartu: morale, zarząd, kibice, motywacja, wiadomości 🎙, prasa, pamięć dziennikarzy. Sprawdza też podwójny restart i klasyfikację przyczyn w czarnej skrzynce. |
| `node scripts/konferencja-restart/pamiec.mjs [--cykle 6] [--lekka 1\|0] [--profil iphone\|android]` | Kilka konferencji i rozmów 3D z rzędu, bez kariery. Po każdej mierzy stertę JS, węzły DOM, RSS karty i GPU oraz żywe obiekty WebGL (tekstury, bufory, programy, FBO) w nieutraconych kontekstach. Liczy też konteksty ze strażnika, workery, AudioContext i adresy `blob:`. Kod 1 oznacza wyciek. |
| `node scripts/konferencja-restart/pasek.mjs [--strona ../strona] [--stara]` | Prawdziwa gra i prawdziwy service worker: łatka wychodzi w trakcie konferencji (podmiana `sw.js` i `reg.update()`). Wariant `--stara` odtwarza objaw. Wariant domyślny sprawdza, że pasek nie pojawia się w konferencji, pojawia się po niej u góry i przez 1,5 s ignoruje tapnięcia, a „Uruchom ponownie” zapisuje przyczynę w czarnej skrzynce. Sprawdza też awarię karty w konferencji (CDP `Page.crash`): skrzynka zapisuje „awaria” z ekranem „konferencja”, a wznowienie wraca do tego samego pytania. |

Wyniki i zrzuty trafiają do `<scratchpad>/konferencja-restart/`.

## Czarna skrzynka

Moduł: `src/ui/stabilnosc/czarnaSkrzynka.ts`.

- `localStorage.dz_skrzynka` przechowuje próbkę zapisywaną co 4 s i przy zmianie ekranu: ekran, zakładka, otwarte okna,
  sterta, konteksty WebGL, węzły DOM, płótna i wersja.
- `dz_ostatni_restart` przechowuje ocenę poprzedniej sesji, a `dz_restarty` ostatnie 6 ocen. Możliwe przyczyny:
  - `aktualizacja`: gracz nacisnął „Uruchom ponownie”;
  - `tlo`: aplikacja zeszła w tło, a system mógł ją potem ubić;
  - `zamkniecie`: zamknięcie albo przeładowanie strony;
  - `naprawa`: gracz użył przycisku naprawy na ekranie ładowania;
  - `awaria`: strona zginęła na ekranie, np. z braku pamięci albo przez awarię WebGL.
- Odczyt: `window.__dzSkrzynka.ostatniRestart()`. Robi to też `scripts/test-wydania/e2e.mjs`, który zgłasza błąd, gdy
  zwykłe przeładowanie zostanie zapisane jako „awaria”.
- Ekrany oznaczają się przez `oznaczEkran("konferencja" | "rozmowa" | "mecz")`. Te oznaczenia wstrzymują też pasek
  nowej wersji.
