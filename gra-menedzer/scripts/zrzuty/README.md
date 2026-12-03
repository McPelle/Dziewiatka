# Zrzuty do kontroli wizualnej

Automat, który przechodzi całą grę w Chromium (Playwright, WebGL przez SwiftShader) w rozmiarach iPhone'a
**390×844** i **430×932** (DPR 2, dotyk, `pl-PL`), robi zrzut każdego ekranu, sprawdza go automatycznie
i składa galerię HTML z porównaniem do poprzedniego przebiegu.

```bash
cd gra-menedzer
node scripts/zrzuty/fotografuj.mjs                          # pełny przebieg (ok. 25–40 min)
node scripts/zrzuty/fotografuj.mjs --porownaj <katalog>     # + różnice pikseli względem poprzedniego przebiegu
node scripts/zrzuty/fotografuj.mjs --porownaj "$(readlink -f <baza>/zrzuty/ostatni)"   # względem ostatniego
```

Gdy `playwright` nie jest w `node_modules` gry, skrypt sięga do `$NODE_PATH` (domyślnie `/opt/node22/lib/node_modules`).

## Opcje

| opcja | znaczenie |
|---|---|
| `--html plik.html` | kompilacja testowa (jeden plik). Domyślnie `<tmp>/zrzuty/test_zrzuty.html`, potem `<tmp>/test_u.html` |
| `--buduj` | najpierw `expo export` + `scripts/build-html.mjs` → `<tmp>/zrzuty/test_zrzuty.html` |
| `--porownaj katalog` | katalog poprzedniego przebiegu: obrazy różnic `*.diff.png`, % zmienionych pikseli, lista zrzutów, które zniknęły |
| `--wyjscie katalog` | gdzie zapisać (domyślnie `<tmp>/zrzuty/przebieg-RRRR-MM-DD-GG-MM`; dowiązanie `<tmp>/zrzuty/ostatni`) |
| `--rozmiary 390x844,430x932` | rozmiary ekranu |
| `--tylko menu,kariera,mecz3d` | wybrane sekcje |
| `--scenariusze ekstraklasa_dzien,ekstraklasa_noc,klasaB_deszcz` | wybrane scenariusze meczu 3D |
| `--wiecej finanse,moj_klub,…` | tylko wybrane podekrany „Więcej” |
| `--szybko` | krótsze czekanie i tylko 3 kamery (próba nawigacji) |
| `--dpr 2` | gęstość pikseli |

`<tmp>` = katalog roboczy sesji (scratchpad), albo `$ZRZUTY_TMP`, albo `os.tmpdir()/dziewiatka`.

## Co fotografuje

* **menu** — menu główne, nowa kariera (tryb, ligi, województwa), wybór regionu (śląskie) → ligi (klasa B → grupy),
  wybór klubu (Ekstraklasa), kreator własnego klubu, szybki mecz, wyzwania.
* **kariera** (Lech Poznań) — samouczek, Klub (pulpit, przewijany), Skład: kadra/boisko, taktyka, ustawienia;
  profil zawodnika, rozmowa 3D; Tabela (+ strzelcy, XI kolejki), Terminarz, Transfery (4 źródła); „Więcej” i każdy
  kafelek (trening, akademia, sztab → skauting, stroje, finanse, muzyka, historia transferów, sponsorzy, sklep,
  album kart, dziennik, muzeum/trofea, zdjęcia, mój klub → kronika i stadion, kariera trenera, puchar, wszystkie ligi,
  encyklopedia, autorzy), widżety (osiągnięcia, mapa województwa, ustawienia grafiki); potem start rozgrywek,
  wiadomości, scouting rywala, konferencja, mecz symulowany, decyzje, tabela po kolejce, mecz na żywo w karierze
  (przedmecz, 3D, **widok 2D**, statystyki/składy).
* **mecz3d** — szybki mecz w trzech scenariuszach: Ekstraklasa w dzień, Ekstraklasa w nocy (reflektory),
  klasa B w deszczu; przedmecz, prezentacja i wszystkie kamery (Reżyser, TV, Zza bramki, Z góry, Zbliżenie,
  Kamera zawodnika, Obrotowa), na końcu widok 2D.

Pora i pogoda meczu są wymuszane przez `localStorage["dz_zrzuty_warunki"]` (JSON z polami `Ustawienia3D`,
np. `{"noc":true,"pogoda":"deszcz"}`) — hak w `warunki()` w `src/ui/MeczNaZywo.tsx`; w normalnej grze klucza nie ma.

## Automatyczne kontrole (po każdym zrzucie, `kontrole.mjs`)

* `obciety` — tekst ucięty wielokropkiem / `numberOfLines` / `overflow: hidden`,
* `poza_ekranem`, `poziomy_scroll` — tekst lub przycisk wystaje poza ekran (poza poziomymi przewijakami),
* `nachodzace` — dwa przyciski w tej samej warstwie nachodzą na siebie (≥ 25% mniejszego),
* `pusty_obraz` — obraz niewczytany, przezroczysty albo jednolity; pusty SVG (portret); canvas bez bufora,
* `biale_tlo` — herb/logo z nieprzezroczystym białym tłem w rogach,
* `kontrast` — napis prawie w kolorze jednolitego tła (np. biały tekst na białej fladze),
* `jednolity`, `pusta_scena` — (analiza pikseli zrzutu) prawie jednolity ekran / pusta scena 3D,
* `konsola` — błędy konsoli i wyjątki strony od poprzedniego zrzutu,
* problemy nawigacji (brakujący przycisk, wyjątek) — na górze galerii.

Kontrole sprawdzają tylko wierzchnią warstwę (otwarte okno `Modal`, jeśli jest).

## Wynik

`<wyjscie>/index.html` (galeria z filtrami po typie uwagi i „zmienione > 0,5%”), `<wyjscie>/raport.json`,
`<wyjscie>/<rozmiar>/NNN_sekcja_ekran.png` (+ `*.diff.png` przy porównaniu). Nazwy plików są stałe między
przebiegami — dlatego porównanie działa plik do pliku.

## Nawigacja

Klik po tekście: czekanie na widoczność, przewinięcie do elementu, zwykły klik, a gdy element jest niestabilny
(mecz 3D obciąża wątek główny) — klik współrzędnymi; ponowienia. Okna zamykane Escape (`onRequestClose`), potem
✕ / Zamknij / Wstecz. Brak przycisku nie przerywa przebiegu — trafia do listy problemów nawigacji.
Mecz 3D na SwiftShaderze ma kilka klatek na sekundę: zrzuty kamer pokazują stan po kilku sekundach od przełączenia.
