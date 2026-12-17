# 3D wszędzie (#33) — przedmioty jako obrazy z 3D

Wytyczna hybrydy: rzeczy statyczne = **prerender** (obraz z 3D raz, potem zwykła grafika), 3D na żywo tylko tam, gdzie jest
ruch kamery lub interakcja. Inwentaryzacja całego `src/ui`: `$S/3d_wszedzie/lista.md`.

## Moduły (`src/ui/obraz3d`)
| plik | co robi |
|---|---|
| `przedmiot.ts` (leniwy, three.js) | `renderujPrzedmiot(o)` — trofeum/medal z Blendera (`zasobyBlender.trofeum/medal`, prosty puchar toczony gdy brak modelu) albo herb jako emaliowana odznaka (przód: obraz + mapa normalnych z jasności — wytłoczenie; krawędź: 7 warstw sylwetki herbu w metalu barwy klubu; połysk z RoomEnvironment). Render na WSPÓLNYM rendererze offscreen (`renderer.ts`) — żadnego nowego kontekstu WebGL. |
| `obrazPrzedmiotu.ts` | klucz, kolejka w bezczynności, pamięć RAM + IndexedDB `dziewiatka-obrazy3d-przedmioty`, `przedmioty3dWlaczone()` (auto-jakość: wyłączone bez WebGL, przy `dz_3d=0` i przy `dz_lekka=1` — wybór gracza lub auto-jakość na słabym urządzeniu) |
| `Przedmiot3D.tsx` | `Trofeum3D`, `Medal3D`, `Herb3D`, `useObrazPrzedmiotu`, `opcjeTrofeum(wpis, px)`, `PROG_HERBU_3D` (40 px) |

Podpięte: `Herb.tsx` (każdy herb ≥ 40 px w grze — nagłówek kariery, karty meczu, klub, podsumowanie…; mniejsze zostają 2D),
`Trofea.tsx` (lista trofeów — Muzeum, kariera trenera, historia klubu; medale w liście nagród i profilu zawodnika).
UŻYWAJ: `<Trofeum3D t={wpis} rozmiar={n} zapas="🏆" />` zamiast emoji pucharów, `<Medal3D medal="zloty" … />` zamiast 🥇.

## Pomiar
```bash
node scripts/3d-wszedzie/pomiar.mjs [--profile iphone,android,desktop] [--wyj <katalog>] [--bez-przed]
```
Profile z `scripts/studio-meczu/urzadzenia.mjs` (iPhone CPU ×4, Pixel 7 CPU ×6, komputer). PRZED = ten sam kod z `dz_3d=0`.
Mierzy czas do obrazów (1. wejście i 2. z IndexedDB), konteksty WebGL (żywe po 8 s), stertę po 3 wyjściach/wejściach,
płynność przewijania. Zrzuty `<profil>_<wariant>.png`. Uruchamiaj przez kolejkę `flock $S/ciezkie.lock`.
