# Naszywki wektorowe (Betclic, odznaki rozgrywek)

Generatory znaków naszywek używanych na strojach 2D i 3D (`src/ui/naszywkiWektorowe.ts`, `src/ui/odznakiOficjalne.ts`).

| skrypt | co robi | wynik |
|---|---|---|
| `wektoryzuj.py [--zasoby]` | wektoryzacja naszywek Betclic 1./2./3. Liga (kontury OpenCV) — cały znak z czerwonym polem, białym panelem i emblematem; układ `UKLAD`, śliniak `SLINIAK` | `src/data/naszywkiWektor.ts`, z `--zasoby` także `assets/ligi/{1,2,3}liga.png` |
| `znaki_rozgrywek.py` | starball LM (ścieżka z Commons) i warstwy pucharów LE/LK odrysowane z renderów 2000 px | `src/data/znakiRozgrywek.ts` |
| `pobierz_commons.py szukaj|pobierz "File:…"` | pobieranie z Wikimedia Commons: uczciwy UA, pamięć podręczna (klucz sha1), przerwy i ponowienia przy 429, zapis licencji (JSON obok pliku) | katalog roboczy w scratchpadzie |
| `kolory.py`, `tlo_emblematow.py` | kolory dominujące i usuwanie tła emblematów | pomocnicze |

## Źródła

- Betclic 1./2./3. Liga — Podręcznik marketingowy PZPN 2025/26 (śliniak ≤96 cm², logo ligi ≤81 cm², „nie dopuszcza się dokonywania zmian w logotypach rozgrywek oraz Sponsora”).
- STS Puchar Polski / Superpuchar — komunikat PZPN 19.08.2025 („rękawek oraz tzw. śliniak”); wzór logo nie jest publiczny — odznaka tekstowa.
- UEFA: Equipment Regulations 2026 art. 36–40; regulaminy UCL/UEL/UECL 2026/27 art. 43; UNL 2026/27 art. 38.
- Commons (domena publiczna): `UEFA_Champions_League_logo_no_text.svg`, `UEFA_Europa_League_logo_(2024_version).svg`, `UEFA_Conference_League_full_logo_(2024_version).svg`.

Licencje plików Commons zapisuje `pobierz_commons.py pobierz` (pole `licencja`).
