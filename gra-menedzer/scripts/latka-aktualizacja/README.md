# Łatka „punkt 44” — aktualizacja gry jednym zamachem

Opis mechanizmu i przyczyn dawnego wielokrotnego klikania: `scripts/paczka/README.md` („Aktualizacja jednym kliknięciem”).

- `tester.ts` — atrapa przeglądarki (`atrapa.ts`): serwer z wydaniami (tylko bieżące), CacheStorage, rejestracja service workera
  (installing / waiting / active, kolejka update, skipWaiting, controllerchange, claim), karty uruchamiające skrypty z index.html
  danej wersji; prawdziwy sw.js. Scenariusze: 10 przespanych łatek, łatka w trakcie pobierania, offline / lie-fi / stary sw.js,
  przerwane pobieranie i wznowienie, łatka w trakcie meczu, dwie łatki w trakcie gry, powrót do aplikacji w menu, wolne łącze.
  `npx tsx scripts/latka-aktualizacja/tester.ts` (ok. 1–1,5 min)
- `przegladarka.mjs` — Chromium (Playwright, profil iPhone, DPR 2), sztuczna gra z wydaniami 1.0.1–1.0.13, serwer z dławieniem
  i nagłówkami jak GitHub Pages; zrzuty `akt44_*.png`. `node scripts/latka-aktualizacja/przegladarka.mjs [--wyjscie katalog]`
- Prawdziwa gra (gotowy folder strony): `node scripts/konferencja-restart/pasek.mjs --strona ../strona` — składa index.html,
  sw.js i wersja-gry.json bieżącym kodem i wydaje łatkę w trakcie konferencji.
