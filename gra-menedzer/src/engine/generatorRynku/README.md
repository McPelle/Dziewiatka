# Generator rynku transferowego

Żywy rynek w całym świecie gry (Ekstraklasa → klasa B, wszystkie województwa — także przyszłe, bo wszystko liczone ze
stanu gry). Rozbudowuje istniejące moduły (`transfery.ts`, `rynekRealia.ts`, `rynekGracza.ts`, `rejestrTransferow.ts`,
`sezon.ts → rynekAI`) zamiast je dublować. Los deterministyczny: `rng("rynek|sezon|dzień|kontekst|licznik")`
(ten sam generator co reżyser wydarzeń).

| Plik | Co robi |
|---|---|
| `agenci.ts` | Wymyśleni agenci i agencje (kompozycyjnie, nielimitowanie): osobowość (rzetelny, szybki, twardy, przeciąga, medialny, rodzinny, handlarz, lokalny), interes (wyżej / zagranica / region / pieniądze / spokój), prowizja % od kontraktu i od kwoty odstępnego, chciwość, skłonność do przecieków. Centralni agenci obsługują szczebel centralny, regionalni — swoje województwo. |
| `amatorzy.ts` | Zmiana klubu amatora wg PZPN: deklaracja gry, zgoda klubu macierzystego, odejście bez zgody po wygaśnięciu, ekwiwalent za wyszkolenie (V/88), „porozumienie”, wypożyczenie amatora. |
| `umowy.ts` | Kwoty AI zgodne z kalibracją (`KALIBRACJA.cenaTransferuAI` × wartość × łagodzony efekt długości kontraktu), klauzule: % od następnego transferu, raty, bonusy (występy / awans), nowa klauzula odstępnego; wypożyczenia AI z opcją/obowiązkiem wykupu (rozliczane po sezonie). |
| `licytacje.ts` | Kilka klubów o jednego zawodnika: sondaż → oferty → rozstrzygnięcie (klub bierze najlepszą wartość, agent wybiera kierunek wg swojego interesu). O zawodnika gracza — oferty lądują w zakładce Transfery (z klauzulami). |
| `plotki.ts` | Plotki prawdziwe (z licytacji i wyjazdów) i fałszywe (przecieki agentów, „kaczki” mediów), źródła wymyślone z wiarygodnością 1–5, potwierdzenia i dementi. Aktywna plotka podnosi żądania przy przedłużeniu (presja agenta). |
| `zagranica.ts` | Wyjazdy najlepszych z Ekstraklasy/I ligi (prawdziwe kluby tylko z `data/europa-kluby.ts`, inaczej opis „klub z zaplecza ligi niemieckiej”), wkład solidarnościowy dla klubu-wychowawcy (także przy dalszych transferach za granicą — `dalszeTransferyZagranica`, RSTP zał. 5, dla klubu gracza i AI), cudzoziemcy na szczeblu centralnym, emigracja zarobkowa amatorów i powroty. |
| `okna.ts` | Okno transferowe wg daty kalendarza dla każdego szczebla (zawodowe: 1 VII–8 IX, 1–25 II; amatorskie: 1 VII–30 IX, 1 II–pocz. IV). |
| `stan.ts` | `s.rynekGen` (kilka KB), budżet wiadomości (tydzień: 3 o Twoim klubie, 2 o lidze, 1 ze świata), migracja zapisu. |

## Podpięcie (haki)
- `dzien.ts → dalejDzien`: `dzienRynku(s)` po `przetworzNegocjacje`.
- `sezon.ts → rynekAI`: `transferRynkuAI` (kwota + klauzule + zgoda amatora), wiadomość przez `wiescRynku`;
  `wypozyczenieAI`: `wypozyczenieRynkuAI` (opcja wykupu); `nowySezonWlasciwy`: `koniecSezonuRynku` (wykupy, bonusy);
  `negocjujTransfer`: prowizja wg profilu agenta.
- `transfery.ts`: `typAgenta` → profil agenta; amator z ważną deklaracją → etap „klub” = decyzja o zgodzie (PZPN);
  przedłużenie — prowizja wg agenta, presja plotek, chciwość agenta.
- `swiat.ts → losujAgenta`: tylko wymyśleni agenci (pula wg szczebla i województwa).
- `generatorKarier/biografia.ts`: agencja w biografii = agencja z rynku.
- `rejestrTransferow.ts`: nowy typ `zgoda` (amator za porozumieniem) — dopisany NA KOŃCU listy typów.
- `ui/Transfery.tsx`: oferty z klauzulami / zagraniczne (`przyjmijOferteRynku`, `kontrofertaRynku`, `odrzucOferteRynku`)
  + `ui/GieldaPlotek.tsx` (plotki, zagranica, zasady amatora).
- `ui/zapis.ts`: `krok("rynek", migrujRynek)` — stan rynku + zamiana prawdziwych agentów ze starych zapisów na wymyślonych.

## Klauzula sell-on (% od następnego transferu)
Jedna wypłata dla wszystkich transferów definitywnych — `sezon.wyplacOdsprzedaz` (AI↔AI, gracz kupuje / sprzedaje, odstępne,
wykup z wypożyczenia, odkup, pierwokup, wyjazd za granicę) i `zagranica.dalszeTransferyZagranica` (dalszy transfer zawodnika,
który wyjechał: `RuchZagr.ods`). Wpis w księdze (kategoria „transfery”) po obu stronach, wiadomość, gdy dotyczy klubu gracza.
Jednorazowa; transfer bez kwoty jej nie zużywa; powrót do klubu-beneficjenta ją wygasza bez wypłaty (MODEL). Kiedy klub
zastrzega sell-on: `umowy.odsprzedazAI` (szanse i stawki 5–25% — MODEL; praktyka umów: zwykle 10–30%). Źródło dopuszczalności:
FIFA RSTP art. 18ter zakazuje udziału w przyszłych kwotach transferowych osobom trzecim, a definicja „osoby trzeciej” w RSTP
wyłącza z niej poprzednie kluby zawodnika — udział klubu w następnym transferze jest więc dozwolony. Tester: `npx tsx scripts/klauzule-kontraktow/tester.ts`.

## Tester
```
npx tsx scripts/rynek/tester.ts [szczebel=1] [sezony=1] [probka=14]     # SCIEZKA=<indeks> — inny region
```

## Przepisy (źródła, stan wiedzy)
- Uchwała Zarządu PZPN nr VIII/124 z 14.07.2015 r. w sprawie statusu zawodników i zasad zmian przynależności klubowej
  (tekst jednolity z późn. zm., m.in. III/42 z 2025 r. — transfer czasowy).
- Uchwała PZPN nr V/88 z 23.05.2018 r. — ekwiwalent za wyszkolenie (karencja 18 miesięcy).
- RSTP FIFA zał. 5 — wkład solidarnościowy; FIFA Football Agent Regulations (limity prowizji zawieszone 2023–2024).
Treści uchwał nie udało się pobrać w tej sesji (sieć) — zasady oparte o wyniki wyszukiwania i komentarze prawne;
szczegóły (np. dokładne terminy okien ZPN) mogą się różnić między związkami wojewódzkimi.
