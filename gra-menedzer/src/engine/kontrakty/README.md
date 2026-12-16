# engine/kontrakty — kontrakty i transfery zawodnika (łatka 2.0.2)

Wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Nie zna trybu gry: kariera zawodnika podpina się hakiem
(`haki.ts: ustawHakZmianyKlubu`, rejestruje go `karieraZawodnika/rynek.ts`), kariera menedżera woła te same funkcje
z `transfery.ts`, `wydzialGier.ts`, `rynekTransferowy/sezonowe.ts` i `szatnia/prosby.ts`.

| plik | co robi |
|---|---|
| `przepisy.ts` | rodzaje umów (amator / kontraktowy / zawodowy), `walidujWarunki` (od 16 lat, maks. 5 lat, niepełnoletni 3, amator bez pensji i odstępnego, udział w transferze 0–20%), okna (`oknoKlubu`, `moznaZarejestrowac`), ekwiwalent (`ekwiwalentDla` → `sezon.ts: ekwiwalentPZPN`), rozliczenie FIFA (`rozliczenieSzkoleniowe`: rekompensata + 5% solidarności), art. 19, młodzieżowiec; `ZASADY_KONTRAKTOW` (UI, bez źródeł) i `PRZEPISY_KONTRAKTOW` (źródła i stan weryfikacji — tylko kod) |
| `warunki.ts` | `ocenaWarunkow` (ta sama ocena co w negocjacjach menedżera), `warunkiKlubu` (start i ukryty limit klubu), `ocenaZadanKlubu` |
| `agent.ts` | agent z licencją FIFA albo bez, prowizja, skuteczność; umowa o reprezentację najwyżej 2 lata (`podpiszMandat`, `wygasanieMandatow`) |
| `oferty.ts` | oferty dla zawodnika: rynek (`chetniNaZawodnika`, `s.oferty`), wypożyczenia (`klubyDoWypozyczenia`), testy, nowa umowa w obecnym klubie, wolny zawodnik; etapy: negocjacje (3 rundy) → zgoda klubu (`kwotaAI`, `zgodaNaZmiane` + ekwiwalent, odstępne) → badania → rejestracja w oknie (`czekaNaOkno`); przejście `wykonajTransferAI` / `wypozyczDoKlubu`; plotki (`generatorRynku/plotki`), prezentacja; `brakOfert` (2.0.5) — czy rynek jeszcze chce weterana, bez zmiany stanu (czynnik końca kariery, `koniecKariery/rynek.ts`) |
| `portfel.ts` | pensja za kolejkę, premie za gole i mecze, premia za podpis, zaległości (klub w kłopotach — próg jak w `wydzialGier.ts`) |
| `spory.ts` | wniosek do izby (zaległości, premie, rozwiązanie z winy klubu po 8 kolejkach zaległości), decyzja w 14–28 dni; u menedżera: wnioski zawodników klubu i zakaz transferów po przegranej |
| `rozmowy.ts` | prośba o zgodę na transfer / nowy kontrakt — przez rozmowę z trenerem i zarządem (`szatnia/prosby.ts`) |
| (teksty) | wszystkie wiadomości i dzienniki rozmów składa `generatorRozmow/kontrakty.ts` (`rozmowaKontraktowa`, przez rejestr rozmów) |
| `stan.ts` | `s.kontrakty` (leniwie), los deterministyczny z (sezon, dzień, kontekst), wiadomości dla zawodnika |

Przepisy i stan weryfikacji: `PRZEPISY_KONTRAKTOW` w `przepisy.ts`. Niezweryfikowane (reguły gry): kontrakt od 16 lat
(przepisy PZPN o statusie dopuszczają kontrakt małoletniego od 15 lat), aktualne stawki ekwiwalentu (podstawa: uchwała
PZPN V/88 z 23.05.2018, tekst jednolity — istnienie potwierdzone, stawki nie), limity udziału zawodnika w transferze,
terminy decyzji izby. Umowa z agentem najwyżej 2 lata — przepisy FIFA o agentach (FFAR) potwierdzone.

Nie w 2.0.2: transfer zagraniczny zawodnika kariery (jest plotka, ocena art. 19 i rozliczenie FIFA przy wyjazdach AI).
