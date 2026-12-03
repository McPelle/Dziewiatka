# Prawdziwe kariery zawodników — potok danych i tester spójności

Ścieżka klubowa, historia kariery (mecze, gole, czyste konta, rezerwy, sezon po sezonie) i kariera reprezentacyjna
zawodników Ekstraklasy, I i II ligi pochodzą z prawdziwych danych. Od III ligi w dół zawodnicy są generowani, a ich
kariery też (`src/engine/swiat.ts → generujKariere`). Obie drogi przechodzą przez te same reguły spójności
(`src/engine/generatorKarier/sciezka.ts`).

## Uruchomienie (kolejność)

```
python3 scripts/kariery/pobieranie/etap_90minut.py        # roster gry → profil 90minut (imię+nazwisko+data ur., klub)
python3 scripts/kariery/pobieranie/etap_wystepy.py [--czesc=0/2]   # mecz po meczu (tylko potrzebne sezony; wznawialne)
python3 scripts/kariery/pobieranie/etap_reprezentanci.py  # reprezentanci Polski A: mecze, gole, debiut (data, rywal)
python3 scripts/kariery/pobieranie/etap_wiki.py           # Wikidane (po dacie urodzenia) + infoboksy pl/en
python3 scripts/kariery/pobieranie/buduj.py               # scalenie → src/data/karieryRealne.ts + raport-pokrycia.txt
npx tsx scripts/kariery/tester.ts [--sezony=3] [--wszystkie-regiony] [--pokaz="Łukasz Bomba"] [--lista]
```

Każdy etap ma `--offline` (tylko pamięć podręczna). Pośrednie pliki są w `scripts/kariery/.dane/`, a pamięć podręczna
w `scripts/kariery/.cache/`. Oba katalogi są poza repozytorium (`.gitignore`).

## Zasady pobierania

- Uczciwy User-Agent, osobny odstęp dla każdego hosta, `Retry-After` przy 429/503 i pamięć podręczna (gzip) dla
  każdej strony.
- Odpowiedź 401/403/405 (logowanie, Cloudflare, WAF) blokuje host do końca przebiegu. Nie ma żadnego obchodzenia
  zabezpieczeń.
- Nie pobieramy składów III ligi i niższych.
- Dopasowanie zawodnika: imię i nazwisko (z normalizacją znaków), data urodzenia i klub z gry.
  - Przypadki niejednoznaczne trafiają do raportu (`.dane/m90-raport.txt`, `wiki.json` → `niejednoznaczne`) i nie są
    zgadywane.

## Model danych (`src/data/karieryRealneTypy.ts`)

Etap ma pola: klub `k`, lata `od`–`do` (`do: null` oznacza obecny klub), mecze `m`, gole `g`, czyste konta `ck`, rezerwy
`r=[m, g]`, wypożyczenie `w` z klubu `z`, dane niepełne `cz`, brak liczb `bez` oraz sezony
`s=[sezon, liga, m, g, ck, rez m, rez g]`. Do tego kluby juniorskie `j` i reprezentacje `n` (drużyna, lata, mecze, gole,
debiut, turnieje).

Liczby obejmują sezony do 2025/26. Sezon 2026/27 gra liczy sama, a w profilu dolicza go do otwartego etapu, więc nic
nie jest liczone podwójnie. Brak liczb to „–” albo „N+”, a nie zero.

## Reguły spójności (R1–R8, `sciezka.ts`)

- Lata rosną, a `od` nie jest większe niż `do`.
- Etapy własne się nie nakładają. Nakładać się mogą tylko wypożyczenia, które leżą w okresie klubu-właściciela.
- Wypożyczenie zawsze prowadzi z klubu-właściciela do innego klubu.
  - Gra w rezerwach własnego klubu to nie wypożyczenie ani osobny etap. Te mecze idą do `rez` w tym samym etapie.
  - Przejście w grze z pierwszego zespołu do rezerw (i odwrotnie) to ten sam etap.
- Otwarty jest tylko jeden etap: w obecnym klubie (albo wypożyczenie i otwarty właściciel).
- Statystyki nie są ujemne, gole są proporcjonalne do meczów, czystych kont jest nie więcej niż meczów, a dorobek nie
  jest zdublowany.
- Kariera seniorska zaczyna się najwcześniej w wieku 14 lat (tylu najmłodszych gra przyjmuje do kadr) i nie sięga w przyszłość.

`naprawKariere` doprowadza każdą karierę do zgodności. Używają jej dane prawdziwe, generator, stare zapisy (krok
„spójność karier” przy wczytaniu) i ruchy w grze. Tester sprawdza:

- świat startowy (także wszystkie regiony);
- świat po kilku zasymulowanych sezonach;
- fuzz naprawy;
- migrację dawnego błędnego wpisu.

Wymagane jest 0 naruszeń.
