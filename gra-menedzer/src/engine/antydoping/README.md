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
