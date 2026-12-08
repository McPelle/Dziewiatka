# Ośrodek treningowy, siatki bramkowe i reklamy na stadionie

## Generatory (czysta logika, bez three.js)

* `src/engine/osrodek/siatki.ts` — **generator siatek bramkowych**: wzór oczek (kwadrat, romb, heks „plaster miodu”,
  gruba linka), kolor (biała, w barwach klubu, dwukolorowa, biało-czerwona, czarna, sprana szara), napięcie (box na stelażu,
  trapez na wysięgnikach, „chmurka”, na szpilkach), grubość linki, oczko, głębokość u góry i u dołu, zapasowy komplet
  (Ekstraklasa / I liga). `siatkaKlubu(klub, barwy, wybor?)` — z DNA obiektu i szczebla albo wybór gracza;
  `dostepneSiatki(poziom)`, `kosztSiatki`, `uwagiSiatki` (przepisy gry: bez reklam i herbów na siatce, reklamy ≥ 1 m od siatki).
* `src/engine/osrodek/plan.ts` — **generator ośrodka treningowego** `planOsrodka(s, klub, barwy)`: boiska (naturalne,
  hybryda podgrzewana, sztuczna z certyfikatem FIFA Quality / Quality Pro, małe gry, akademia, orlik), budynki (kontener,
  barak, szatnia, budynek klubowy, centrum, siłownia, odnowa, internat, wiata, trybunka, wieża z kamerą, portiernia),
  parking, ogrodzenie (do paneli z osłonami przy treningach zamkniętych), maszty, plac budowy z projektu bazy, sprzęt
  rozstawiony pod dzisiejsze zajęcia (`s.trening` gracza / DNA dnia), legenda i ciekawostki. Od klasy C (boisko gminne
  z kontenerem, bramki z rur, krowy sąsiada) do Ekstraklasy. `poziomBazy(klub)` — obiekt „Boiska treningowe” + minimum szczebla.
* `src/engine/osrodek/stan.ts` — `s.osrodek` (opcjonalne, bez migracji): `kupSiatki`, `siatkaNaStadionie(s, klubId)`.
* `src/engine/reklamyStadionu/` — **plan reklam stadionu** `planReklamStadionu(s, klub, mecz?)` z rozmieszczenia umów
  `generatorReklamStroju`: naming (dach/elewacja + pylon od IV ligi lub 3000 miejsc), trybuna, telebim, maty 3D (szczebel
  centralny), ścianka, tunel, ławki, bandy (`rodzajBand`: LED ≤ II liga lub telebim, statyczne do V ligi, niżej banery na
  barierce). Stadion „czysty”: UEFA od fazy ligowej, Puchar Polski od 1/4. Tylko aktywne umowy (po wygaśnięciu znika).

## 3D (src/ui/three)

* `siatkaBramki.ts` — `siatkaNaBramke(grupa, siatka, strona, W, H)` (tył „siatka” — wiatr i drganie po golu, boki i dach
  jedną siatką trójkątów, stelaż/wysięgniki, szpilki), `siatkaDlaStadionu(s, klub)`; hak w `stadion3d.ts → bramka()`.
  `grupa.userData.siatka` = kształt siatki (hak dla fizyki piłki).
* `sponsorzyStadionu3d.ts` — nośniki z planu silnika; banery/tunel/ławki: atlas logo + 1 scalona siatka;
  `sponsorzyBand(s, klub, lokalne)` (hak w `stadion3d.ts`), `ustawMeczReklam(mecz)` — hak dla sceny meczu (czysty stadion).
* `osrodek/scenaOsrodka.ts` + `osrodek/Osrodek3D.tsx` — ośrodek 3D (instancje sprzętu, drzew, aut, masztów, zawodników;
  LOD drobnego sprzętu; światło ze studia pogody; hala pneumatyczna tylko zimą). Klub → „Ośrodek treningowy”.
* `osrodek/PodgladSiatki3D.tsx` — podgląd bramki z siatką i strzałem; UI `src/ui/osrodek/WyborSiatki.tsx`
  (Murawa → Koszenie → „Siatki bramkowe”), legenda bez WebGL `src/ui/osrodek/LegendaOsrodka.tsx`.

## Testy i studio

```bash
npx tsx scripts/osrodek/tester.ts [--sezony 2] [--szczeble 1,4,9] [--pokaz]
node scripts/osrodek/zrzuty.mjs <wyjście> [--tylko osrodek,siatka,stadion] [--pomin-istniejace]
node scripts/osrodek/zrzuty.mjs <wyjście_przed> --przed <src z git archive HEAD>   # zrzuty „przed”
node scripts/studio-grafiki/generatory/porownanie.mjs <przed> <po> <wyjście>
```
