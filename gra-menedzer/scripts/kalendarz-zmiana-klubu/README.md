# Kalendarz przy zmianie klubu w trakcie sezonu (test regresji)

Błąd z testów gry (8.12.2026, kariera Miedzi Legnica): trener przyjął ofertę klubu Ekstraklasy w tygodniu 19. kolejki I ligi
(pon. 15.02.2027). Numer kolejki jest wspólny dla wszystkich lig, a daty kolejek każda liga ma własne. Data „dziś” była więc
od razu liczona z terminarza Ekstraklasy (19. kolejka w tygodniu od 8.02) i kalendarz cofał się o tydzień. Przejście do
II ligi przeskakiwało z kolei dwa tygodnie, a do ligi o krótszym terminarzu nawet kilka miesięcy.

Naprawa: `src/engine/dzien.ts` → `wyrownajKalendarzPoZmianieKlubu`, wołane hakiem z `sezon.ts → rozpocznijKariere`
(`ustawHakKalendarzaZmianyKlubu`, bez cyklu importów). Nowy klub przejmujesz w tym samym dniu:

* tydzień kolejki nowej ligi jeszcze przed Tobą: tygodnie treningowe do jego startu (`tydzienPrzerwy` z flagą
  `przerwaPoZmianieKlubu`, opisy dni bez „przerwy reprezentacyjnej”);
* liga nowego klubu jest już po zimie, a Ty jeszcze nie: przerwa zimowa (urlop i przygotowania) od dziś do jej najbliższej kolejki;
* jesteś w środku tygodnia kolejki: ten sam dzień tygodnia;
* mecz nowej drużyny w tej kolejce był w jej terminarzu przed dniem przejęcia: rozgrywa go asystent, a Ty prowadzisz zespół
  od następnej kolejki (to samo dla kilku kolejek, gdy ligi różnej długości się rozjechały; trwająca albo minięta przerwa
  zimowa nowego klubu jest skracana albo pomijana);
* liga nowego klubu rozegrała już wszystkie kolejki: koniec sezonu.

## Uruchomienie

```bash
npx tsx scripts/kalendarz-zmiana-klubu/tester.ts                  # Ekstraklasa, III liga, klasa B × 1 sezon
npx tsx scripts/kalendarz-zmiana-klubu/tester.ts --sezony 3
npx tsx scripts/kalendarz-zmiana-klubu/tester.ts --tylko klasa-b
```

W punktach kontrolnych sezonu (początek jesieni, koniec jesieni, wiosna, finisz; poniedziałek i piątek) na kopii stanu
trener przechodzi do klubu z każdego szczebla (Ekstraklasa, I i II liga, własny ± 1, najniższy), na przemian przez
`przejmijKlub` i `przyjmijOferte`. Błędy: data po zmianie różna od daty sprzed zmiany, cofnięcie kalendarza albo dziura > 3 dni
w kolejnych dniach, spadek numeru kolejki, brak meczu ligowego nowej drużyny przez 9 tygodni (poza zaplanowaną przerwą).
Kod wyjścia 1 przy błędach.
