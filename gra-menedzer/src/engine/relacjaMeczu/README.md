# relacjaMeczu — łatka 2.1.22 (lista 150: P47, P48, P50, P51)

Jeden kod dla 4 karier (menedżer symulowany/grany, zawodnik symulowany/grany). Wszystkie liczby pochodzą z przebiegu
silnika meczu na żywo (`MeczLive`: tor piłki, statystyki, kartki, zmiany). Źródła nie są pokazywane w grze.

| Punkt | Co | Pliki | Źródło |
|---|---|---|---|
| P47 | Protokół zawodów po każdym meczu klubu gracza: składy z numerami (bramkarz, kapitan), rezerwowi, osoby funkcyjne na ławce (limit regulaminu ławki), zmiany z minutą, kary z minutą, numerem i powodem, gole, kontuzje, sędziowie (asystenci, techniczny, VAR/AVAR), delegat, widzowie, uwagi (incydenty, przerwy na schłodzenie, krok 3 procedury) | `protokol.ts`, hak `statystykiMeczu/zapis.ts`, widok `ui/relacjaMeczu` → `Relacja.tsx` | Regulamin 1., 2. i 3. Ligi 2026/27 (uchwała PZPN VI/78) art. 6 ust. 5–6, 9, 11, 14 |
| P48 | Przerwa: co działa / co nie, strefy strat (z toru piłki), xG na tle stylu (taktyka gracza albo styl trenera AI), jedna rada asystenta (z przyciskiem „zastosuj”); kariera zawodnika — uwagi trenera AI do zawodnika z jego liczb | `przerwa.ts`, `MeczNaZywo.tsx` | — (analiza meczu) |
| P50 | Powtórka z zapisu zdarzeń: tor piłki każdej minuty, oś czasu (minuty z akcjami wyróżnione), boisko 2D; ziarno startowe meczu w zapisie (P43) — ponowne rozegranie daje ten sam tor | `powtorka.ts`, hak `statystykiMeczu/zbieranie.ts`, `meczNaZywo.ts` (`losM0`) | — |
| P51 | Wyniki z innych boisk z golami w trakcie i tabela na żywo w kolejce rozgrywanej jednocześnie | `inneBoiska.ts`, `hakInneBoiska.ts`, hak w `sezon.ts` (`zagrajKolejke`, `druzynaKolejki`) | regulaminy ZPN 2026/27 (obligatoryjny termin ostatniej kolejki, w uzasadnionych przypadkach dwóch ostatnich); 1.–3. Liga art. 16 ust. 3 (DRK może wyznaczyć obligatoryjny termin) |

## Jak liczone są inne boiska (P51)
Przed kolejką — w obu torach: przy starcie meczu oglądanego i na początku `zagrajKolejke` (gdy mecz jest symulowany) —
mecze ligi gracza w tej kolejce są rozgrywane raz silnikiem meczu na żywo (tryb tła). Każdy ma swoje ziarno (P43), skład
wybiera trener AI z ziarnem pary (bez ruszania losowania świata), a mecz działa na kopiach zawodników obu klubów. Kolejka
rozlicza dokładnie te mecze (`wynikInnegoBoiska`). Gracz widzi więc w trakcie swojego meczu te same gole, które wejdą do
tabeli. Przy trybie silnika tła „Szybki” inne boiska nie są pokazywane.

## Model gry (bez przepisu)
- Jednoczesne kolejki: ZPN — dwie ostatnie (jak komunikat realia5 #29), szczebel centralny — ostatnia (`pewne: false`:
  przepisu o jednym terminie ostatniej kolejki 1.–3. Ligi i Ekstraklasy nie znaleziono).
- Mecze innych boisk w kolejce jednoczesnej grają z domyślnym atutem boiska silnika na żywo (frekwencja meczu jest liczona
  później, w rozliczeniu kolejki).
- Progi oceny w przerwie (`PROG` w `przerwa.ts`) to reguły asystenta: straty we własnej tercji ≥ 35%, celność podań ≤ 72% /
  ≥ 84%, przewaga xG ≥ 0,35, posiadanie przy grze posiadaniem ≥ 52%, mało wejść w pole karne ≤ 3.
- Zapis: protokoły — 60 ostatnich meczów klubu gracza, powtórki — 10 ostatnich.
