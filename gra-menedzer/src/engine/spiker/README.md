# Spiker stadionowy (S1–S2, łatka 2.1.18)

Silnik: `osoba.ts` (S1 — kto mówi), `przebieg.ts` (S2 — co mówi), stare kwestie w `index.ts` (przerwa, rzuty karne,
pirotechnika). Głos i napisy: `src/ui/spiker` (API mowy `ui/three/glos → mow` tylko używane). Hak: `Mecz3D` (przed meczem,
zmiany, doliczony czas, frekwencja, koniec) i `MeczNaZywo` (gol gospodarzy). Te same komponenty meczu w karierze menedżera
i zawodnika; kwestie deterministyczne (ziarno: spiker + mecz), więc 4 kariery mówią 1:1. Źródeł nie pokazujemy w grze.

## KROK 0 — wymogi i zwyczaje (źródła)
- UEFA Stadium Infrastructure Regulations (obowiązują od 1.06.2025), art. 23: stadion musi mieć elektroniczny system
  nagłośnienia, który natychmiast przekazuje komunikaty słowne do wszystkich części stadionu; zasilanie awaryjne; słyszalny
  wewnątrz i na zewnątrz stadionu.
- UEFA Safety and Security Regulations (ed. 2019), art. 46: decyzję o zatrzymaniu grupy kibiców w stadionie ogłasza się przez
  nagłośnienie w języku tej grupy i powtarza krótko przed końcem meczu. W grze: komunikat dla sektora gości w pożegnaniu.
- Regulamin rozgrywek 1., 2. i 3. Ligi PZPN 2026/27 (uchwała VI/78), art. 19 ust. 2: spiker wśród obowiązków organizatora
  zawodów (por. `przepisyPzpn/delegat.ts`).
- Ustawa o bezpieczeństwie imprez masowych, art. 54 (pirotechnika) — komunikat porządkowy (bez zmian, `index.ts`).
- Zwyczaj polskich stadionów (nie przepis): przy składzie i golu gospodarzy spiker podaje numer i imię, trybuny odkrzykują
  nazwisko; frekwencję podaje się w drugiej połowie; na końcu wynik i komunikat dla sektora gości.

## Model gry (brak przepisu)
- Warunki wg szczebla (`warunkiNaglosnienia`): Ekstraklasa i duże puchary — pełne nagłośnienie i telebim; I–III liga — pełne
  nagłośnienie; IV liga – klasa B — skromne głośniki; klasa C — wolontariusz z megafonem. Spiker jest na każdym meczu z widzami.
- Osoba: spiker z rejestru ludzi świata (funkcja „spiker”, stała dla klubu, wiek +1 co sezon, następcy); brak — generator osób.
  Filtr prawdziwych nazwisk: imię i nazwisko nie może się pokryć z prawdziwą osobą w danych gry (realni zawodnicy, trenerzy,
  sędziowie i obserwatorzy ZPN) — wtedy wymyślony zastępca. Publicznej, oficjalnej listy spikerów klubów nie ma, więc nie
  używamy żadnych nazwisk prawdziwych spikerów.
- Unikalność 100% w całym świecie: imię i nazwisko różne od wszystkich innych spikerów i od prawdziwych osób; charakter (6 cech
  1–20) w odległości ≥ 4 (suma różnic cech) od każdego innego spikera. Profil przydzielany raz i zapisywany (`s.spikerzy.profile`),
  zmiana nazwiska trafia tylko do wpisu tego spikera w rejestrze ludzi świata. Test: 150/150 i świat 600 klubów 600/600.
- Unikalność (KOMENTATORZY_PLAN §9): DNA osoby → cechy 1–20 (temperament, humor, gadatliwość, dokładność, patos, lokalność),
  styl (showman, klasyczny, rzeczowy, swojski, kibic z mikrofonem), własne zwroty (gol, doping, brawa, pożegnanie), stałe
  przesunięcie tonu i tempa głosu. Niska dokładność — czasem pomyli numer i od razu się poprawi.
- Pamięć z danych gry: od kiedy przy mikrofonie (sezon objęcia funkcji), ostatni mecz z rywalem (archiwum meczów klubu gracza),
  frekwencja wobec średniej sezonu, druga/trzecia bramka zawodnika w meczu.
- Zawodnik meczu: najwyższa ocena silnika (organizatorzy wybierają go różnie — model).
- Głos: rola „spiker” generatora głosów = nagłośnienie z pogłosem stadionu (akustyka „stadion”), inna niż studio komentatorów;
  odzew trybun — chór kibiców. Napisy spikera: u góry ekranu, osobny przełącznik w Ustawieniach dźwięku.

## Luki
- Akustyka megafonu i małych głośników (szczebel) — ten sam pogłos „stadion” (zmiana DSP poza zakresem); różni się tekst.
- S3–S8 (bezpieczeństwo, procedura UEFA przeciw rasizmowi, życie klubu, oprawy, puchary za granicą, hala i plaża) — kolejne łatki.
- Pamięć z archiwum dotyczy meczów klubu gracza; innych par klubów spiker nie wspomina.
