# Antydoping — wspólny moduł zasad (piłka 11-osobowa, futsal, piłka plażowa)

Właściciel: sesja 3 (utworzony w 2.1.19 przy P147). Czyste funkcje, bez losu i bez haków w silniku meczu 11-osobowego — do importu przez
każdy dział (jedno źródło zasad; nie tworzyć własnych wersji).

## Źródła
- Ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie (Dz.U. 2017 poz. 1051; t.j. Dz.U. 2022 poz. 1258) — Polska Agencja Antydopingowa (POLADA);
  przepisy obowiązują polskie związki sportowe i ich zawodników — bez odrębnych zasad dla futsalu i piłki plażowej.
- Przepisy Antydopingowe POLADA 2021 (wersja 1.3, na podstawie Światowego Kodeksu Antydopingowego WADA 2021): art. 10.2.1 — 4 lata (substancja
  niespecyficzna, chyba że zawodnik wykaże brak umyślności; substancja specyficzna — gdy POLADA wykaże umyślność), art. 10.2.2 — 2 lata;
  obniżenia — art. 10.5–10.7 (nie modelowane). Tekst Kodeksu WADA (źródło pierwotne) i zmiany Kodeksu 2027 — niezweryfikowane.

## API (`import { … } from "../antydoping"`)
| Eksport | Opis |
|---|---|
| `ANTYDOPING` | `{ organ, kara: { umyslnie: 4, pozostale: 2 }, dyscypliny: ["piłka nożna", "futsal", "piłka nożna plażowa"] }` |
| `type Substancja` | `"niespecyficzna" \| "specyficzna"` |
| `okresDyskwalifikacji(substancja, { zawodnikWykazalBrakUmyslnosci?, agencjaWykazalaUmyslnosc? }): number` | lata dyskwalifikacji wg art. 10.2 (bez obniżeń) |
| `dyskwalifikacjaObejmuje(): string[]` | dyskwalifikacja obejmuje wszystkie dyscypliny związku (jeden zawodnik — jedna kara) |

Użycie w hali i na plaży: `engine/futsalPlaza/antydopingFP.ts` (kontrole po meczach, los `antydopingFP`, wynik ujemny — gra nie wymyśla wpadek).
Piłka 11-osobowa: przy scaleniu sesja główna podepnie import (bez nowej wersji zasad).

---

# Antydoping (P61, 2.1.20) — `engine/antydoping`

KROK 0 — organy i źródła:
* **WADA — Światowy Kodeks Antydopingowy** (wydanie 2027, obowiązuje od 1.01.2027 — `smaczki/zasady.ts: ANTYDOPING`): kara
  4 lata przy stosowaniu umyślnym, 2 lata bez dowodu umyślności; substancja określona i skażony produkt — od nagany do 2 lat
  zależnie od stopnia winy.
* **WADA — Lista zabroniona**: grupy S1–S9 (część zabroniona tylko w zawodach: stymulanty S6 — m.in. pseudoefedryna z leków
  na przeziębienie powyżej progu, narkotyki S7, kannabinoidy S8, glukokortykoidy S9). Bez dawek i progów w grze.
* **Międzynarodowy Standard Wyłączeń dla Celów Terapeutycznych (TUE)** — wniosek przed użyciem leku.
* **Międzynarodowy Standard Ochrony Prywatności i Danych Osobowych (WADA)** — wynik i TUE widzą zawodnik i jego klub;
  publicznie — dopiero prawomocna kara.
* Polska: kontrole prowadzi krajowa agencja antydopingowa; ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie.

MODEL GRY: częstość kontroli po meczu wg szczebla (`SZANSA_KONTROLI`); poza zawodami — ta sama częstość raz w miesiącu tylko
dla grupy objętej kontrolami (reprezentanci, Ekstraklasa); prawdopodobieństwa skażenia odżywki i leku bez TUE — jak dotąd
(`smaczki/badania.ts`); długość kary w widełkach Kodeksu.

## API (dla sesji 3 — hala i plaża: parametr `dyscyplina`)

`szansaKontroli(poziom, "poMeczu" | "pozaZawodami", { reprezentant, dyscyplina })` · `wynikProby({ kategorie, tue, rodzaj })` ·
`sankcja("umyslne" | "nieumyslne" | "okreslona" | "skazonyProdukt")` · `widocznyWynik(s, z, prawomocny)` · `KATEGORIE_LISTY`.
Używa: `smaczki/badania.ts` (dzień zawodnika — obie kariery, mecz symulowany i grany), `smaczki/index.ts` (widok „Zdrowie”).
Parytet 131.
