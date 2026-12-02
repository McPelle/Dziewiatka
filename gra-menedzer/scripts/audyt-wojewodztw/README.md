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
