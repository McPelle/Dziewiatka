// Wulgarne przyśpiewki kibiców (decyzja gracza z 29.12, zmienia zasadę 40 tylko w części o wulgaryzmach): prawdziwe teksty
// ze źródeł, usunięte z data/przyspiewki.ts w paczce P2. Tu trzymane WYŁĄCZNIE z gwiazdkami. Dalej zakazane: rasizm, pochodzenie,
// orientacja, groźby i przemoc, narkotyki, alkohol, polityka, religia (pilnuje tego scripts/kibice/wulgarne.ts).
// Osobny plik: filtr treści dla flag, opraw, gadżetów i zwykłych przyśpiewek zostaje bez zmian. Dobór: generatorKibicow/doping.ts.
import type { Przyspiewka } from "./przyspiewki";
export const PRZYSPIEWKI_WULGARNE: Record<string, Przyspiewka[]> = {
  "Arka Gdynia": [
    {"tekst": "Zielone jabłuszko przekrojone na krzyż, czemu ty Lechisto krzywo na mnie patrzysz. Bum tarara bum, mówi Arka Lechii: pocałuj mnie w c***j", "typ": "rywal", "rywal": "Lechia Gdańsk"},
    {"tekst": "Burza na morzu szalała, piorun p***ł w szalupę, Lechia się burty trzymała, a Śląsk p***i ją w d***ę", "typ": "rywal", "rywal": "Lechia Gdańsk"},
    {"tekst": "Żółto-niebieskie barwy w naszym herbie mienią się, to Areczki kibice z***e bawią się", "typ": "doping"},
  ],
  "Cracovia": [
    {"tekst": "Wisła szmato, co ty na to?!", "typ": "rywal", "rywal": "Wisła Kraków"},
  ],
  "GKS Katowice": [
    {"tekst": "Tyskie k***y jazda!", "typ": "rywal", "rywal": "GKS Tychy"},
  ],
  "GKS Tychy": [
    {"tekst": "Cała Polska j***e Śląska!", "typ": "rywal", "rywal": "Śląsk Wrocław"},
  ],
  "Górnik Zabrze": [
    {"tekst": "Górnika wspieramy i j***y WKS", "typ": "rywal", "rywal": "Śląsk Wrocław"},
  ],
  "Legia Warszawa": [
    {"tekst": "Widzew to k***a, j***ć ŁKS / Spadnie GKS na sezonów sześć", "typ": "rywal", "rywal": "Widzew Łódź"},
    {"tekst": "Lech poszedł się gdzieś j***ć! / Korona gdzieś d***ę myje", "typ": "rywal", "rywal": "Lech Poznań"},
  ],
  "Motor Lublin": [
    {"tekst": "Banda frajerów!", "typ": "rywal", "rywal": "Wisła Kraków"},
  ],
  "Piast Gliwice": [
    {"tekst": "Szlachta to my! A nie k***y wy!", "typ": "rywal", "rywal": "Górnik Zabrze"},
    {"tekst": "Jazda z k***i!", "typ": "rywal", "rywal": "GKS Katowice"},
  ],
  "Pogoń Szczecin": [
    {"tekst": "Pogoń szczecińska to najlepszy klub, kto nie wierzy, to c***j mu w dziób", "typ": "doping"},
    {"tekst": "Cracovia k***y!", "typ": "rywal", "rywal": "Cracovia"},
  ],
  "Polonia Bytom": [
    {"tekst": "K***y pokonamy!", "typ": "doping"},
  ],
  "Stal Mielec": [
    {"tekst": "Coście tak cicho, hej k***y!", "typ": "rywal", "rywal": "Podbeskidzie Bielsko-Biała"},
  ],
  "Wisła Kraków": [
    {"tekst": "Na Pasy s***y, Wisłę w sercu mamy", "typ": "rywal", "rywal": "Cracovia"},
    {"tekst": "Przegrywacie z frajerami!", "typ": "doping"},
  ],
  "Zagłębie Lubin": [
    {"tekst": "Cała Polska j***e Śląska!", "typ": "rywal", "rywal": "Śląsk Wrocław"},
  ],
  "Śląsk Wrocław": [
    {"tekst": "Ściągać te szmaty i w***ć do chaty", "typ": "rywal", "rywal": "Odra Opole"},
  ],
  "WTS Odra Wodzisław Śląski": [
    {"tekst": "Walczyć, grać, z***ć!", "typ": "doping"},
  ],
  "ROW 1964 Rybnik": [
    {"tekst": "J***ć Zagłębie Sosnowiec!", "typ": "rywal", "rywal": "Zagłębie Sosnowiec"},
    {"tekst": "ROW Rybnik, jazda z k***i!", "typ": "doping"},
  ],
  "Wisła Płock": [ // źródło: https://www.sskwp.net/kibice/spiewnik/
    {"tekst": "Wisła wygra, nie ma c***a!", "typ": "doping"},
  ],
  "Stal Stalowa Wola": [ // źródło: http://stalstalowawola.pl/spiewnik.html
    {"tekst": "Mielec k***a, tak jest!", "typ": "rywal", "rywal": "Stal Mielec"},
  ],
};
