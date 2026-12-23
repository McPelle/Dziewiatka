# relacjaMeczu — łatki 2.1.22–2.1.23 (lista 150: P47, P48, P50, P51)

Jeden kod dla 4 karier (menedżer symulowany/grany, zawodnik symulowany/grany). Wszystkie liczby pochodzą z przebiegu
silnika meczu na żywo (`MeczLive`: tor piłki, statystyki, kartki, zmiany). Źródła nie są pokazywane w grze.

| Punkt | Co | Pliki | Źródło |
|---|---|---|---|
| P47 | Protokół zawodów po każdym meczu klubu gracza: składy z numerami (bramkarz, kapitan), rezerwowi, osoby funkcyjne na ławce (limit regulaminu ławki), zmiany z minutą, kary z minutą, numerem i powodem, gole, kontuzje, sędziowie (asystenci, techniczny, VAR/AVAR), delegat, widzowie, uwagi (incydenty, przerwy na schłodzenie, krok 3 procedury) | `protokol.ts`, hak `statystykiMeczu/zapis.ts`, widok `ui/relacjaMeczu` → `Relacja.tsx` | Regulamin 1., 2. i 3. Ligi 2026/27 (uchwała PZPN VI/78) art. 6 ust. 5–6, 9, 11, 14 |
| P48 | Przerwa: co działa / co nie, strefy strat (z toru piłki), xG na tle stylu (taktyka gracza albo styl trenera AI), jedna rada asystenta (z przyciskiem „zastosuj”); kariera zawodnika — uwagi trenera AI do zawodnika z jego liczb | `przerwa.ts`, `MeczNaZywo.tsx` | — (analiza meczu) |
| P50 | Powtórka z zapisu zdarzeń: tor piłki każdej minuty, oś czasu (minuty z akcjami wyróżnione), boisko 2D; ziarno startowe meczu w zapisie (P43) — ponowne rozegranie daje ten sam tor | `powtorka.ts`, hak `statystykiMeczu/zbieranie.ts`, `meczNaZywo.ts` (`losM0`) | — |
| P51 | Wyniki z innych boisk z golami w trakcie i tabela na żywo w kolejce rozgrywanej jednocześnie | `inneBoiska.ts`, `hakInneBoiska.ts`, hak w `sezon.ts` (`zagrajKolejke`, `druzynaKolejki`) | regulaminy ZPN 2026/27 (obligatoryjny termin ostatniej kolejki, w uzasadnionych przypadkach dwóch ostatnich); 1.–3. Liga art. 16 ust. 3 (DRK może wyznaczyć obligatoryjny termin) |

## Jak liczone są inne boiska (P51) — 2.1.23 „jeden organizm”
W KAŻDEJ kolejce ligi gracza (nie tylko jednoczesnej) jej mecze bez klubu gracza są rozgrywane raz — na początku dnia
meczowego (`dzien.ts` → `przygotujInneBoiska`) albo na starcie meczu oglądanego na żywo, co nastąpi pierwsze — tym samym
silnikiem meczu na żywo (tryb tła), z tym samym wejściem, co pętla kolejki w `sezon.ts`:
- przygotowanie kolejki (`przedKolejka`: wpisowe, rezerwy, powołania w klubach AI, powroty po urazach) — raz na kolejkę;
- widownia i atut boiska z frekwencji (`widowniaMeczuKolejki` → `atutBoiska(widzowie, pojemność, derby) × atut sektora gości`);
- skład trenera AI (`druzynaKolejki`).
Losowanie wejścia (widownia, skład) i meczu idzie z ziarna pary (`losPary`: P43, „widownia|”, „sklad|”, „mecz|”), a nie
z kolejności meczów w pętli — dlatego kolejka rozlicza dokładnie te mecze (`wynikInnegoBoiska`), a kolejka jednoczesna
(oglądana albo symulowana) daje te same wyniki, co zwykła kolejka z tym samym ziarnem (parytet 88). Jednoczesność zmienia
tylko to, czy gracz widzi te mecze na żywo. Mecze drugich zespołów klubów są liczone w kolejce (ich skład zależy od składu
pierwszego zespołu w tej samej kolejce) — w relacji „wynik po kolejce”. Przy silniku tła „Szybki” podglądu nie ma.

## Powtórka dla sceny 3D (2.1.23) — API dla sesji 4
`powtorkaMeczu(s, idMeczu)` (id: `idPowtorki(p)` = „sezon|kolejka|gospodarz|gość”, lista: `listaPowtorek(s)`) zwraca:
- `ziarno` — ziarno startowe meczu (P43, `m.losM0`);
- `zdarzenia` — `{ i, min, polowa, typ, kto }` z toru piłki (strzał, gol, obrona, słupek, rożny, wolny, karny, faul, aut, spalony);
- `tory` — minuta po minucie: `{ i, min, polowa, wynik, pilka: PunktAkcji[], naBoisku: { dom, gosc }, formacja }`.
`pilka` to te same punkty, które scena meczu na żywo czyta z `m.sekwencja`: x/y, nośnik, zdarzenie, wysokość piłki
(`h`, `hk`), fizyka zagrania (`fiz`: rodzaj, prędkość, podkręcenie, rotacja) i linia spalonego (`spal`). Silnik nie liczy
pozycji pozostałych zawodników — scena 3D ustawia je z toru piłki, nośników i ustawienia (planMinuty), więc ten zapis
wystarcza, żeby odtworzyć dowolną minutę w tej samej scenie i kamerach. `punktyAkcji(p, i)` daje tor jednej minuty,
`skladWMinucie(p, i)` — kto był na boisku. W UI: „🎥 Zobacz w 3D” przy podświetlonej minucie otwiera scenę 3D
(`ui/three/realizm3d/PowtorkaSkrotu3D` → `Mecz3D` z `powtorkaAkcji`); boisko 2D zostaje jako mini-mapa.

## Model gry (bez przepisu)
- Jednoczesne kolejki: ZPN — dwie ostatnie (jak komunikat realia5 #29), szczebel centralny — ostatnia (`pewne: false`:
  przepisu o jednym terminie ostatniej kolejki 1.–3. Ligi i Ekstraklasy nie znaleziono).
- Progi oceny w przerwie (`PROG` w `przerwa.ts`) to reguły asystenta: straty we własnej tercji ≥ 35%, celność podań ≤ 72% /
  ≥ 84%, przewaga xG ≥ 0,35, posiadanie przy grze posiadaniem ≥ 52%, mało wejść w pole karne ≤ 3.
- Zapis: protokoły — 60 ostatnich meczów klubu gracza, powtórki — 10 ostatnich.
