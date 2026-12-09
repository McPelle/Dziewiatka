# Wspólna biblioteka aktualizacji świata — `scripts/aktualizacja-swiata`

Biblioteka dwóch **osobnych programów** (każdy ma własne polecenia, README, tester, raporty i historię):

| program | co robi | README | tester |
|---|---|---|---|
| `scripts/transfery-roszady/index.ts` | Ekstraklasa, I i II liga: zawodnicy, trenerzy, sztaby; codzienne migawki w oknie, raport różnic, scalenie po zamknięciu okna | `scripts/transfery-roszady/README.md` | `scripts/transfery-roszady/tester.ts` |
| `scripts/nowy-sezon/index.ts` | 2027/28 i każdy kolejny sezon: awanse, spadki, baraże wszystkich szczebli, nowe ligi i kluby z pełnymi danymi | `scripts/nowy-sezon/README.md` | `scripts/nowy-sezon/tester.ts` |

Ten katalog nie ma własnego programu (`index.ts` wskazuje tylko oba programy).

## Zawartość

| katalog / plik | rola |
|---|---|
| `rdzen/start.ts` | wspólny start programów: sieć przez pośrednika (`NODE_USE_ENV_PROXY`), `--gra`, `--wyjscie`, `--sezon`, `--bez-sieci`; polecenia wspólne `konfig`, `kopie`, `cofnij`, `walidacja`, `zrodla` |
| `rdzen/siec.ts`, `rdzen/robots.ts` | uczciwy klient z ogólną nazwą, robots.txt, limity tempa, pamięć podręczna `.pamiec/`; blokada/WAF/429 → wycofanie i zgłoszenie (nic nie obchodzimy) |
| `rdzen/konfigSezonu.ts` | konfiguracja sezonu `konfig/sezony/RRRR-RR.json`, szablon z poprzedniego sezonu, potwierdzanie pól; `konfig/fifa.json` |
| `rdzen/okresScalenia.ts` | okres scalenia okna (lato/zima) z konfiguracji sezonu |
| `rdzen/przepisy.ts` | PZPN (okna, rejestracja), FIFA RSTP art. 6.1 i 10, limity kadr |
| `rdzen/plikiLig.ts` | indeks i edycja lig w `src/data/*.ts` (tekstowo, działa na kopii) |
| `rdzen/dane.ts`, `rdzen/walidacja.ts` | odczyt/zapis kadr, trenerów, lig centralnych, nazw lig; walidacja przed/po |
| `rdzen/kopia.ts` | kopie zapasowe per program i sezon (`<dane programu>/<RRRR-RR>/kopie/`), `cofnij` |
| `rdzen/raport.ts`, `rdzen/testy.ts` | raporty MD + JSON; testy gry po zastosowaniu (przez kolejkę `flock`) |
| `zrodla/` | 90minut, Transfermarkt, regiowyniki (przez narzędzia audytu województw), Wikipedia, pliki gracza CSV |
| `tryby/transfery.ts` | silnik programu transferów (migawka, plan zmian, zastosowanie) |
| `tryby/sezon.ts`, `tryby/kompletnosc.ts` | silnik programu nowego sezonu i pakietów nowych klubów |
| `tryby/rozpoznanie.ts` | rozpoznanie źródeł → `zrodla.md` |
| `py/herby_nowych.py` | herby nowych klubów (pewny i bez tła albo brak) |
| `reczne/_wzor/` | wzory CSV obejścia ręcznego; pliki gracza w `reczne/<RRRR-RR>/` (albo `DZ_RECZNE`) |

## Haki w istniejących skryptach (zgodne wstecz — bez zmiennej działają jak dawniej)

* `wojewodztwa/regio.py`, `audyt-wojewodztw/zgodnosc_pobierz.py`, `audyt-wojewodztw/minut90_audyt.py` — `DZ_SEZON_REGIO`,
* `wojewodztwa/minut90.py` — `DZ_SEZON_90`, `audyt-wojewodztw/scal.py` — `DZ_GRA`, `kluby-europejskie/lista.py` — `DZ_SEZON_EN`.

## Zasady

Tylko źródła dozwolone w `wspolne_zasady.md`; uczciwy klient, robots.txt, limity tempa, pamięć podręczna; bez obchodzenia
blokad, captchy, Cloudflare/WAF, bez czytników i proxy, bez Facebooka, Instagrama i scrapowania Google; Wikipedia i
Wikidata tylko bez 429. Domyślnie na sucho; zapis tylko z `--zastosuj`, po kopii zapasowej. Źródła są wyłącznie w raportach
programów — nigdy w UI gry. Harmonogramy włączamy dopiero po zgodzie gracza.

Stan źródeł (rozpoznanie 2026-12-09): działają 90minut, regiowyniki, futbolowo, en/pl.wikipedia i Wikidata (bez 429);
Transfermarkt częściowo (AWS WAF — wycofanie); niedostępne legalnie: 1liga.org i sofascore (zapora), worldfootball
(Cloudflare), flashscore i łączynaspiłkę (JavaScript), Nominatim (robots.txt), pzpn.pl (PDF do ręcznej lektury).
