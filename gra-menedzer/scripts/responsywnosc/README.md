# Responsywność — telefon, tablet, komputer

Gra jest aplikacją na telefon (PWA) i tak zostaje. Na tablecie i komputerze ten sam kod dostaje większą typografię,
boczne menu, kolumny i obsługę myszy/klawiatury — z JEDNEGO systemu, bez poprawek per ekran.

## Moduły (`src/ui/ds/`)

| plik | co robi |
|---|---|
| `responsywnoscProgi.ts` | czysta funkcja `obliczUklad(szer, wys, mysz, dotyk)` → `{ typ: telefon\|tablet\|desktop, skala, szer, wys (px efektywne), boczneMenu, szerMenu, kolumny, maxTresc, mysz, dotyk, poziomo }`, `wg(u, {telefon, tablet, desktop})` |
| `responsywnosc.ts` | `useUklad()` (hook), `uklad()` (poza Reactem), `zainstalujResponsywnosc()` (App.tsx): CSS `zoom` korzenia `#root` i okien Modal na komputerze (1,05 przy 1280×800, 1,2 przy 1440×900, 1,5 przy 1920×1080, maks. 1,6), `Dimensions`/`useWindowDimensions` w px efektywnych, `devicePixelRatio × skala` (ostre płótna 2D i sceny 3D), styl myszy (kursor, hover bez animacji i nie w trakcie przewijania, fokus z klawiatury, cienkie paski przewijania), kółko myszy nad poziomymi paskami, zmienne `--dz-skala`, `--dz-uklad`, `--dz-arkusz-max`, `html[data-dz-uklad]` |
| `uklad.tsx` | `KolumnyUkladu` (karty w 2–3 kolumnach jak w gazecie, karta nie jest cięta), `ObszarTresci` (maks. szerokość treści, wyśrodkowanie), `BocznyPasek` (stała nawigacja z ikonami 3D i skrótami) |
| `wstecz.ts` | jedna kolejka „wstecz”: Esc, przycisk/gest wstecz Androida (Chrome i PWA), gest Safari, przycisk przeglądarki. `useWstecz(f)`, `zarejestrujWstecz`, `ustawPodstaweWstecz` (App.tsx), `wstecz()` |
| `autoJakosc.ts` | auto-jakość 3D: lekka grafika na słabszych urządzeniach (programowy WebGL, ≤ 3 GB RAM, Android ≤ 4 rdzenie, wolny test CPU) i po spadku scen 3D poniżej ~35 kl./s; wybór gracza w Ustawieniach ma pierwszeństwo (`dz_lekka_auto`) |

Progi: telefon, gdy krótszy bok < 560 px (także telefon poziomo); komputer — mysz (`pointer: fine`) i szerokość ≥ 1024;
reszta — tablet. Boczne menu: komputer i tablet ≥ 1000 px szerokości (iPad poziomo). Telefon: skala 1, bez żadnych reguł CSS — jak dotąd.

## Jak używać w ekranach

* Rozmiary/kolumny: `const u = useUklad();` → `u.typ`, `u.kolumny`, `wg(u, { telefon: 14, desktop: 18 })`. Nie licz własnych progów z `Dimensions`.
* Lista kart → `<KolumnyUkladu maks={2}>…</KolumnyUkladu>` (Pulpit).
* Okna: `Okno` (ds) i arkusze `st.arkusz` są na szerokim ekranie wyśrodkowane i węższe — nic nie trzeba robić.
* Przycisk powrotu: `PrzyciskWstecz`, `BelkaEkranu onWstecz`, `NaglowekEkranu onWstecz` same rejestrują Esc/„wstecz”; własny przycisk → `useWstecz(onPress)`.
* Współrzędne wskaźnika (clientX/pageX, measureInWindow) są w px okna, układ w px efektywnych → podziel przez `uklad().skala`
  (zrobione: BoiskoEdytor, MapaWojewodztwa).

Podpięte: App.tsx (boczny pasek, nagłówek klubu ×1,3 tablet / ×1,5 komputer, dolne zakładki większe na tablecie, ekrany spoza
kariery w panelu ≤ 1100 px, skróty 1–6, podstawa „wstecz”), Pulpit (2 kolumny), Więcej (3–4 kafle w rzędzie), MenuGlowne
(przyciski w kolumnie ≤ 680 px), MeczNaZywo (boisko 16:10 mieści się w wysokości okna), ds/komponenty `Okno`, `st.arkusz`,
`build-strona.mjs` (`interactive-widget=resizes-content` — klawiatura Androida nie zasłania pól).

## Testy

```bash
npx tsx scripts/responsywnosc/tester.ts                       # progi na 19 profilach + niezmienniki
node scripts/responsywnosc/wstecz.mjs --katalog <szybki build> --zapis <zapis>   # Android wstecz, Esc, 1–6, boczne menu
node scripts/studio-grafiki/responsywnosc.mjs <nazwa> --katalog <szybki build> --profile wszystkie [--porownaj <przebieg przed>]
node scripts/studio-grafiki/audyt.mjs <nazwa> --profile desktop,fullhd,ipad,galaxy-s,android-slaby
```

Macierz (`studio-grafiki/responsywnosc.mjs`): menu, pulpit, kadra, taktyka, terminarz, tabela, transfery, stadion 3D, mecz
(Szybki mecz → przedmecz → Rozpocznij) × 11 profili (`studio-grafiki/profile.mjs`: iPhone SE/15/Pro Max, Pixel 7, Galaxy S24,
Galaxy A14 z CPU ×4, iPad pion/poziom, laptop 1280×800, MacBook 1440×900, Full HD). Pomiary: przewijanie (kółko myszy na
komputerze, przewijanie w rAF na telefonie) — kl./s i % klatek > 20 ms, długie zadania, sceny 3D — kl./s, p95, rozdzielczość
płótna względem rozmiaru na ekranie. Wynik: `raport.html`, `arkusz_<profil>.png` (z `--porownaj`: pary przed | po), `wynik.json`.
Uwaga: w kontenerze WebGL jest programowy (SwiftShader) — kl./s scen 3D są tu orientacyjne; płynność 2D jest miarodajna.
