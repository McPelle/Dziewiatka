# Audyt kompletności województw

Narzędzia do sprawdzania, czego brakuje w danych województw, i do uzupełniania braków z publicznych źródeł.

```bash
cd gra-menedzer
# 1. Macierz pokrycia (tylko odczyt danych gry): JSON + HTML + lista braków
npx tsx scripts/audyt-wojewodztw/macierz.ts <katalog_wyjścia> <etykieta>
# 2. Propozycje uzupełnień (regiowyniki.pl, pl.wikipedia, futbolowo.pl) → <katalog>/propozycje.json
python3 -I scripts/audyt-wojewodztw/uzupelnij.py <katalog_wyjścia>/macierz-<etykieta>.json <katalog_roboczy> [--woj opolskie,śląskie] [--etap regio,wiki,futbolowo]
# 3. Po przejrzeniu: scalenie do słowników gry (najpierw --sucho)
python3 -I scripts/audyt-wojewodztw/scal.py <katalog_roboczy>/propozycje.json --sucho
```

Etapy dodatkowe (ten sam format `propozycje.json`, ten sam przegląd i `scal.py`; moduły pobierania z `scripts/wojewodztwa`
tylko importowane). Każdy etap zapisuje do własnego katalogu roboczego, jeśli działają równolegle (wspólny plik byłby nadpisywany):

```bash
# 90minut.pl — karty „Skarb – O klubie”: rok założenia, pojemność, barwy (opolskie=7, dolnośląskie=16 w INDEKS_90)
python3 -I scripts/audyt-wojewodztw/minut90_audyt.py <macierz.json> <katalog_roboczy> --woj opolskie,dolnośląskie
# europlan-online.de — pojemność wg związku i nazwa obiektu (pole stadionNazwa — tylko do ręcznego przeglądu)
python3 -I scripts/audyt-wojewodztw/europlan_audyt.py <macierz.json> <katalog_roboczy2> --woj opolskie,dolnośląskie
```

## Co liczy macierz

Dla każdego województwa i każdej ligi/grupy (IV liga → klasa C; III liga osobno jako szczebel centralny):
kluby w grze vs liczba ze źródła (komentarz „(16) — URL” nad listą w pliku województwa), oficjalna nazwa ligi
(`nazwyLigOficjalne.ts`), herb oryginalny (plik PNG w `assets/herby` znaleziony tak jak `kluczHerbu()` w `ui/Herb.tsx`;
brak pliku = herb generowany `HerbGen`), rok założenia, stadion (i „nazwa ogólna”), adres, pojemność, barwy
(prawdziwe / z herbu / generowane), stroje zawodników i bramkarzy, przydomek, współrzędne, obiekt i otoczenie OSM,
kibice (grupy, fankluby, flagi, zgody, kosy, przyśpiewki, derby, relacje z dowolnego źródła), rezerwy. Dla
województwa: reguły awansów/spadków (`regulyZpn`), regulamin PP ZPN (`ppZpn`), nagrody i puchary ZPN/podokręgów
(`nagrodyZpn`), podokręgi na mapie (`ui/zasoby/mapaPolski.ts`), kalendarz szczebli, media regionalne, sędziowie.
Rezerwy dziedziczą herb/barwy/stroje pierwszej drużyny — tak jak w grze.

## Zasady źródeł

Tylko publiczne strony bez logowania, uczciwy User-Agent, odstępy i pamięć podręczna (moduły pobierania wspólne
z `scripts/wojewodztwa`, importowane bez zmian). Bez Facebooka, bez obchodzenia blokad. Nic nie jest zmyślane:
`scal.py` ma wpisane zasady przeglądu (np. daty z futbolowo.pl tylko ≤ 2008, bo późniejsze bywają datą założenia
profilu; odrzucone artykuły o innym klubie i niewiarygodne pojemności). Wpisy trafiają na koniec słowników z URL-em
źródła w komentarzu; istniejące klucze nie są nadpisywane.

## Parytet mechanizmów (sprawdzone braki, kalendarz)

- `sprawdzone.ts` — mechanizmy, których w danym województwie **nie ma** (regulamin je wyklucza: `nie-dotyczy`) albo których
  nie potwierdzono w publicznych źródłach (`nie-znaleziono`), z powodem i URL-em. Macierz wypisuje je osobno („SPRAWDZONE
  BRAKI”) zamiast w „RÓŻNICACH”. Nowe województwo bez wpisu pojawia się w różnicach automatycznie.
- `kalendarz_regio.py` — start rund jesiennej/wiosennej każdej grupy z terminarzy regiowyniki.pl (moduły pobierania
  z `scripts/wojewodztwa`, bez zmian): `python3 -I scripts/audyt-wojewodztw/kalendarz_regio.py <katalog> Malopolskie Pomorskie`.
  Wynik → wpisy `KAL` w `engine/kalendarz.ts` (urlop + przygotowania dopasowane do ostatniej kolejki w rytmie gry).
- Kolumna „kalendarz szczebli” liczy tylko kalendarze regionalne (wpisy przed domyślnymi kalendarzami szczebli).
- Podokręgi na mapie: `scripts/mapa/buduj_mape.py` — gdy nazwy lig nie niosą podokręgu („gr. 1”, „grupa II”), mapa pokazuje
  strefy terytorialne grup klasy okręgowej (albo klasy A, gdy okręgówka jest jedna) wg przydziału grup na ścieżkach (`t: "strefa"`);
  okręgówka z podokręgiem w nazwie („— łódzka (Łódź)”) daje podokręg. Gdy nazwy ścieżek niosą podokręg („Wielkopolskie — Piła / klasa B gr. I”, konfig
  generatora `podokregi`), mapa pokazuje prawdziwe podokręgi ZPN (powiat graniczny — większość klubów, bez dziur). Działa samo dla nowych województw.
