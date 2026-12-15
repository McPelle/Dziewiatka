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
- STS Puchar Polski / Superpuchar — komunikat PZPN 19.08.2025 („rękawek oraz tzw. śliniak”). Od #1161 (9.12.2026) PRAWDZIWE logotypy
  (wcześniej wymyślona odznaka tekstowa), pliki `assets/naszywki/*.png` — patrz „Logotypy z publikacji PZPN”.

## Logotypy z publikacji PZPN (#1161)
| plik | źródło 1 | źródło 2 | wycięcie |
|---|---|---|---|
| `sts_puchar_polski.png` (229×400) | pzpn.pl, komunikat 19.08.2025 „STS sponsorem tytularnym Pucharu i Superpucharu Polski” — grafika artykułu 13050/17818 | Księga znaku / manual PP PZPN (site_content/903/4204) — ten sam sygnet (piłka z wstęgami) i kształt tarczy; LogoLigi `assets/ligi/pucharpolski.png` | białe tło połączone z krawędzią usunięte, miękka krawędź |
| `superpuchar_polski.png` (351×400) | Księga znaku Superpuchar Polski PZPN 2021 (site_content/903/4221), „Forma podstawowa — pion” (wektor, 600 dpi) | pzpn.pl 23.06.2026 „Superpuchar Polski 2026 w Poznaniu” — ten sam znak na paterze | jw. |
| `sts_znak.png` (256×256) | znak STS z logo STS PP (pzpn.pl 19.08.2025, grafika 17818) | ten sam znak na banerach i oprawie STS PP w publikacjach PZPN | maska zaokrąglonego kwadratu (r 27 px) |
| `pzpn_znak.png` (265×400) | pzpn.pl → Materiały do pobrania → Logotypy PZPN („LOGO PZPN Bordowe”, PDF wektor, 900 dpi) | Księga znaku PZPN 2023 (site_content/903/5733) | alfa z odległości od bieli, kolor #8d181c |
| `uefa_foundation.png` (442×178) | uefafoundation.org — logo w nagłówku (plik fondationuefa.org/…/uefa_foundation_logo_en205_73…png) | regulaminy LM/LE/LK 2026/27 art. 43.04 (kampania UEFA na prawym rękawie od play-offów) + kit LM 2025/26 | logo na białym polu naszywki (r 14 px) |

**Przód koszulki (łatka 1.6, zgłoszenie gracza):** PZPN 19.08.2025 — „odświeżone logotypy, które trafią na koszulki każdego z
klubów (rękawek oraz tzw. śliniak)”, wersja angielska pzpn.pl/en: „updated logos … (on the sleeve and front of the shirt)”. Na
przodzie pod kołnierzykiem jest więc logo ROZGRYWEK (`sts_puchar_polski.png`; Superpuchar — `superpuchar_polski.png`), a nie sam
znak STS (`sts_znak.png` zostaje tylko jako zapas dla emblematu „sponsor STS”). Poziomej wersji logo STS PP (jeśli istnieje dla
śliniaka) nie ma w publikacjach PZPN ani na Commons (sprawdzone 10.12.2026: pzpn.pl art. 13050, pl/en; Commons „STS Puchar Polski
logo.png” — brak pliku), więc gra używa jedynej oficjalnej formy — pionowej tarczy.

### Audyt naszywek na sezon 2026/27 (15.12.2026, łatka 1.6.6)
| rozgrywki | naszywka i miejsce w grze | źródło 2026/27 | wynik |
|---|---|---|---|
| PKO BP Ekstraklasa | piłka + „PKO Bank Polski EKSTRAKLASA”, prawy rękaw, tylko mecze ligowe; mistrz — złota | PKO BP 5.11.2026 (partner tytularny w 2026/27); Regulamin Ekstraklasy 2026/27 art. 33–35 (Regulamin Strojów niepubliczny) | zgodne (V2); jubileuszowe logo „100” (ekstraklasa.org, plik `media.cms.ekstraklasa.org/images/originals/019f1d29-…png`) — brak oficjalnej informacji, że trafiło na naszywkę rękawa → niezweryfikowane, bez zmian |
| Betclic 1./2./3. Liga | znak ligi na prawym rękawie + śliniak Betclic | Regulamin 1–3 Ligi 2026/27 (Uchwała VI/78) art. 20 → Podręcznik marketingowy (ostatni opublikowany: 2025/26); nazwa „Betclic 1. Liga 2026/27” w zapowiedziach sezonu | zgodne (podręcznik 2026/27 nieopublikowany) |
| IV liga i niżej, rezerwy, juniorzy | logo ligi albo wojewódzkiego ZPN, prawy rękaw | Uchwała IX/140 (brak przepisów o naszywkach) + publikacje ZPN (#1162) | zgodne (zwyczaj ZPN, V2) |
| STS Puchar Polski | logo STS PP: prawy rękaw + przód pod kołnierzykiem (nie u niepełnoletnich) | pzpn.pl 19.08.2025 (umowa na 3 sezony: 2025/26–2027/28, „rękawek oraz śliniak”), Regulamin PP 2026/27 (Uchwała VI/79); Księga znaku PP (site_content/903/6711) — ten sam sygnet | zgodne; który rękaw — niezweryfikowane (PZPN: „rękawek”) |
| STS Superpuchar Polski | logo Superpucharu (forma podstawowa) — prawy rękaw + przód | Księga znaku Superpuchar (903/4221) — jedyna na pzpn.pl/federacja/ksiega-znakow-pzpn; patera 2026 | zgodne (wersja z nazwą STS nieopublikowana) |
| PP ZPN / podokręgów | odznaka PP ZPN ze skrótem związku | regulaminy PP ZPN 2026/27 (np. WZPN, LZPN) — bez przepisów o naszywkach | niezweryfikowane (konwencja gry) |
| LM / LE / LK | LM od play-offów, LE/LK od fazy ligowej; prawy rękaw ≤50 cm² + UEFA Foundation pod spodem; obrońca LM — odznaka z liczbą triumfów | regulaminy UCL/UEL/UECL 2026/27 art. 43; Footy Headlines: odznaki 26/27 (starball, UEFA Foundation) bez zmian materiału | zgodne; nowa „debut patch” LM 2026/27 (uefa.com, tylko debiutant w jednym meczu) — nieodtworzona |
| Reprezentacje (LN, el. MŚ/EURO, EURO, MŚ, U-21/19/17) | odznaka rozgrywek prawy rękaw, kampania lewy | UNL 2026/27 art. 38, U-19 2026/27 art. 39, Equipment Regulations 2026 | zgodne (napisy, bez logotypów nieodtwarzalnych) |

Logo „STS Superpuchar Polski” z nazwą sponsora nie zostało znalezione w oficjalnych źródłach (na paterze 2026 — „SUPERPUCHAR POLSKI”), więc gra używa formy podstawowej z księgi znaku. Wycinanie: `python3 -I <skrypt> obraz wynik x0,y0,x1,y1 H` (biel połączona z krawędzią → alfa).
- UEFA: Equipment Regulations 2026 art. 36–40; regulaminy UCL/UEL/UECL 2026/27 art. 43; UNL 2026/27 art. 38.
- Commons (domena publiczna): `UEFA_Champions_League_logo_no_text.svg`, `UEFA_Europa_League_logo_(2024_version).svg`, `UEFA_Conference_League_full_logo_(2024_version).svg`.

Licencje plików Commons zapisuje `pobierz_commons.py pobierz` (pole `licencja`).
