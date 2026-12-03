# Raport zgodności z przepisami PZPN/ZPN

Sprawdza, czy zasady zapisane w grze zgadzają się z regulaminami PZPN i wojewódzkich ZPN — dla każdego z 16 województw
(10 „ręcznych” w grze, wygenerowane przez `scripts/wojewodztwa` i te, które są dopiero w konfiguracji generatora).

```bash
cd gra-menedzer
# 1. struktura prawdziwych rozgrywek 2026/27 (liczba grup i drużyn) z regiowyniki.pl — raz, z pamięcią podręczną
python3 -I scripts/zgodnosc/struktura.py <katalog> [woj,woj…]
# 2. raport: macierz HTML/JSON + lista poprawek
npx tsx scripts/zgodnosc/sprawdz.ts <katalog> [--sezony 3] [--sciezek 3] [--woj kujawsko-pomorskie,dolnoslaskie] [--bez-symulacji]
```

Wynik w `<katalog>`: `zgodnosc.html` (macierz województwo × mechanizm, szczegóły, bilans lig, przebieg symulacji),
`zgodnosc.json` (to samo do dalszej obróbki), `poprawki.md` (lista poprawek i różnice dla generatora województw).

## Co jest sprawdzane

| mechanizm | skąd w grze | jak |
|---|---|---|
| rejestr ZPN, młodzieżowiec, spoza UE, dogrywka w barażach | `engine/zpn.ts` (i `wojewodztwaGen` / konfig generatora) | źródło w komentarzu wpisu albo w nagłówku; porównanie z dokumentami z `zrodla.ts` |
| zmiany w lidze | `engine/zmiany.ts` (mecz symulowany, asystent) **i** `zpn.ts` (mecz na żywo) | obie ścieżki muszą dać ten sam limit; porównanie ze źródłem |
| zmiany w pucharze, puchar ZPN | `zmiany.ts`, `engine/ppZpn.ts` | pole `zrodlo` |
| awanse/spadki | `engine/regulyZpn.ts` (`regulaGranicy`) | każda granica IV liga → najniższa klasa ma regułę; wartości (awans, minimum spadków, baraż) vs regulamin |
| łańcuch lig | struktura z `struktura.py` | bilans na prawdziwej liczbie grup: ile musi spaść, by IV liga/V liga/okręgówki zachowały liczebność przy 0–4 spadkowiczach z III ligi i awansie 1–2 drużyn |
| symulacja | silnik: `nowaGra` → sztuczne tabele → `nowySezon` | kilka ścieżek × N sezonów (kolejność: po renomie, odwrócona, losowa z ziarna); kontrola duplikatów, obcych województw, liczebności lig, bezpośrednich awansów i minimum spadków |
| kalendarz, nazwy oficjalne, nagrody | `kalendarz.ts`, `nazwyLigOficjalne.ts`, `data/nagrodyZpn.ts` | czy liga ma własny wpis, czy nagrody mają źródła |
| licencje trenerskie, kartki, okna transferowe, licencja klubowa | `licencje.ts`, `mecz.ts`/`puchar.ts`, `kalendarz.ts`, `licencjaKlubowa.ts` | przepisy ogólnopolskie + wyjątki ZPN |

Statusy: **OK** (zdefiniowane, ze źródłem, spójne), **bez źródła** (wartość przyjęta / bez dokumentu), **niezgodne**
(różnica z regulaminem albo między modułami gry, odstępstwo w symulacji), **brak** (mechanizm niezdefiniowany albo
województwo poza grą). ✔ = komórka sprawdzona z dokumentem źródłowym.

## Źródła (`zrodla.ts`)

`WERYFIKACJE` — wartości przepisane z dokumentów (URL, paragraf, data pobrania); skrypt porównuje je z silnikiem przy
każdym uruchomieniu, więc po zmianie w grze raport sam pokaże rozbieżność. `POPRAWKI` — co poprawiono w grze i co zostało
do zrobienia. Zasady: tylko publiczne strony bez logowania (PDF-y regulaminów; listy mediów WordPress
`/wp-json/wp/v2/media?search=regulamin`), bez Facebooka, bez obchodzenia Cloudflare/captchy, nic nie jest zgadywane.
Niedostępne w czasie tworzenia raportu: malopolskizpn.pl (wyzwanie Cloudflare — działają tylko bezpośrednie linki do PDF),
pilkaopolska.pl, pomorskizpn.pl, podlaski ZPN, 90minut.pl (brak połączenia), zzpn.pl (brak listy mediów).

Uwaga dla `scripts/wojewodztwa/regio.py`: katalogi regiowyniki z nazwą sponsora (np. `Superscore_IV_Liga` w W-M) nie są
w `KATEGORIE` — `struktura.py` dopisuje je wzorcem (`IV_Liga`, `5_Liga`, …).
