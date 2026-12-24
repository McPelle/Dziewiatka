# Menu pauzy meczu na żywo — zrzuty do porównania ze wzorcem (2.1.22, sesja 2)

Zrzuty z gry (build ddcb71440, Playwright `scripts/testy-gry/e2e4/pauza.js`, iPhone 17 Pro Max: pion 440×956, poziom 956×440,
deviceScaleFactor 2). Klatki wzorca NIE są w repozytorium (zasada D7) — leżą w prywatnym artefakcie „Wzorzec Gra B — klatki
N1–N14” (a54bd1f8-…); obok każdego zrzutu podana klatka, z którą go porównano.

| zrzut | ekran | klatka wzorca |
|---|---|---|
| `poziom_staty.png`, `pion_staty.png` | Statystyki: wynik z herbami, paski dwustronne | N9 — 00:02, 00:04, 00:08 |
| `poziom_sklad.png`, `pion_sklad.png` | Skład: boisko, karty z notą, rozstawienie wg formacji | N5 — 00:10; N9 — 00:06 |
| `poziom_formacja.png`, `pion_formacja.png` | Formacja: podgląd ustawień, AKTUALNA, ZASTOSUJ | N5 — 00:10 (lista po prawej); N9 — 00:06 |
| `poziom_dzwiek.png`, `pion_dzwiek.png` | Dźwięk: suwaki z −/+ i wartością | N9 — 00:22 |

Różnice świadome: zakładki HUD i Sterowanie (mecz grany — sesja 4) jeszcze nie istnieją w grze; brak suwaka komentatorów
(komentarz nie ma ustawienia głośności — zgłoszone właścicielowi); „Odbiory” → rożne / faule / spalone (protokół meczu nie
liczy odbiorów). Portrety 3D na kartach doczytują się z opóźnieniem (w pionie chwilowo sylwetki).
