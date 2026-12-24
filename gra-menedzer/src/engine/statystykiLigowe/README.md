# statystykiLigowe — minuty, oceny, kartki, liga w liczbach, terminy, raport DS, plany rozwoju

Punkty audytu r9: 34 (minuty sezonu i kariery wg rozgrywek), 35 (średnia ocen i forma 5 meczów), 39 (kartki i pauzy
drużyny, osobne ewidencje PP i UEFA), 42 (indywidualny plan rozwoju), 43 (liga w liczbach), 44 (pasek terminów),
45 (raport dyrektora sportowego „mój klub na tle ligi”).

## Przepływ danych

```
engine/mecz.ts  zagrajMecz ─────────────► statystykiSzybkiegoMeczu ─┐
                meczZeScenariusza ──────► statystykiMeczuNaZywo ────┴► zarejestrujMecz (rejestr.ts)
engine/sezon.ts (mecze ligi gracza) ────► zapiszWidzow
engine/dzien.ts ────────────────────────► dzienStatystykLigowych (codzienne.ts): rozliczenie planów, przypomnienie, raport DS
src/ui/zapis.ts (migracja) ─────────────► migrujStatystykiLigowe
```

* **Minuty** liczone z przebiegu meczu (`minutyDruzyny`, czysta funkcja): wyjściowa XI od 0', zmiana = zejście/wejście
  w minucie zmiany (zmiana „46.” = w przerwie), czerwona kartka = zejście, uraz bez zmiany = zejście w minucie urazu,
  dogrywka = 120'. Minimum 1 minuta dla każdego, kto wszedł.
* **Rozgrywki**: `L` liga, `PP` Puchar Polski, `PW` puchar ZPN, `UE` puchary UEFA, `REZ` mecz w innym zespole klubu
  (rezerwy/II zespół — jak `z.meczeRezerwy`).
* **Zapis lekki**: śledzone są tylko kluby ligi gracza i zespoły rezerw gracza. Zawodnik: `z.stL` (segment sezon×klub,
  liczniki-tablice `LZ`), `z.stLH` (maks. 30 zamkniętych segmentów). Kluby: `s.statyLigowe.kluby` (tablice `LK`),
  poprzedni sezon w `poprz`. Hat-tricki maks. 40, rekord frekwencji, najszybszy gol.
* **Kartki**: ewidencję prowadzi silnik (`z.kartki`, `z.zawieszenie`, `s.puchar.kartki`, `s.uefa.kartki`); tu tylko
  plan pauz (które mecze), „jedna od pauzy”, kary w klasach bez pauz (generatorDyscypliny/przepisy), fair play
  (engine/fairPlay). Nic nie liczymy od nowa.

## API (index.ts)

| Funkcja | Do czego |
|---|---|
| `statySezonu(s, z, tylkoKlub?)`, `statyKariery(z)`, `wierszeKariery(z)` | liczniki wg rozgrywek |
| `minutySezonu(s, z, kod?)` | minuty — dla Młodzieżowca 2.0 (pkt 12), obietnic minut, planów |
| `wskazniki(l, meczeDruzyny)` | per 90, minut na gola, % od 1. minuty, % pełnych, bilans |
| `formaOcen(z)`, `opisFormy(z)`, `trendFormy(z)`, `sredniaOcen(l)` | forma i oceny |
| `zestawienieKartek(s)`, `najblizszeMecze(s, klub, n)` | zakładka Kartki |
| `ligaWLiczbach(s, liga)` | zakładka Liczby w Tabeli |
| `terminy(s)`, `zaIle(dni)` | pasek terminów na Pulpicie |
| `raportDyrektora(s)` | raport DS (Sztab → Personel → Raport) |
| `propozycjeCelow`, `ustalPlan`, `postepPlanu`, `usunPlan`, `ostatnieRozliczenie` | plan rozwoju |
| `minutyDruzyny(d, zmiany, zdarzenia, dlugosc)` | minuty z przebiegu (np. dla rezerwyKlubu/minuty.ts — reguła 450 minut) |
| `sluchaczeStatystyk` | haczyk na każdy zarejestrowany mecz (tester, Młodzieżowiec 2.0) |
| `klasyfikacjaStrzelcow(lista, ile)`, `krolStrzelcow(klasyfikacja, golePozaZapisem?)`, `dopiszDoHistorii(lista, wpis, limit)` | klasyfikacje.ts (2.1.23 c): ranking strzelców z zapisanych zdarzeń, korona przy rozgrywkach w tle (lider spoza zapisu — tylko liczba goli, bez nazwiska), lekka historia mistrzów; czyste funkcje bez losowania — korzysta hala i plaża (futsalPlaza/statystykiFP.ts) |

UI: `src/ui/statystykiLigowe/*` (system ds). Tester: `scripts/statystyki-r9/` (README tam).
