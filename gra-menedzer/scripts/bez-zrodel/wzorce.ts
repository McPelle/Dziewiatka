// Wzorce „źródeł” zakazanych w tekście widocznym dla gracza — wspólne dla testera statycznego (tester.ts)
// i testu ekranów w przeglądarce (ekrany.ts). Polecenie użytkownika: w grze żadnych źródeł, URL-i, nazw serwisów,
// „infobox”, kodów technicznych, dopisków „potwierdzone” ani przypisów z numerami artykułów regulaminów.

// Zakazane wzorce w tekście widocznym dla gracza.
export const WZORCE: [string, RegExp][] = [
  ["URL", /https?:\/\/|\bwww\.|\b[a-z0-9-]+\.(pl|com|org|eu|net|de|uk)\/\S/i],
  ["domena", /\b[a-z0-9-]{3,}\.(com\.pl|org\.pl|pl|com|org|net|eu)\b(?!\s*[a-ząęółśżźćń])/i],
  ["źródło", /źródł|zrodl/i],
  ["skąd dane", /skąd (są )?dane/i],
  ["Wikipedia/Wikidane", /wiki(pedi|dan|dat|media)|\ben\.wiki|commons\b/i],
  ["infobox", /infobo[kx]/i],
  ["serwis danych", /90minut|regiowyniki|łączy ?nas ?piłka|laczynaspilka|kassiesa|transfermarkt|openstreetmap|\bOSM\b|rsssf|worldfootball|eu-football|national-football-teams|soccerway|flashscore|footballdatabase|uefa\.com|fifa\.com|pzpn\.pl/i],
  ["potwierdzone", /\bpotwierdzon[a-ząęółśżźćń]*\b(?!\s+(transfer|przez|oficjalnie))|\bniepotwierdzon/i],
  ["kod techniczny", /(^|[\s(])_[a-z]{2,}[0-9]+[a-z]*\b/i],
  ["przypis: art.", /\bart\.\s*\d/i],
  ["przypis: §", /§/],
  ["przypis: ust.", /\bust\.\s*\d/i],
  ["przypis: uchwała", /\b[IVXL]{1,6}\/\d{1,4}\b/],
  ["przypis: wg danych", /\bwg (infobox|danych|wikipedi|archiwum|oryginał|artykuł|strony|OSM|regulamin\w* (UEFA|FIFA|PZPN) art)/i],
  ["otwórz źródło", /otwórz (źródło|link|stronę)/i],
];

// Słowa z wzorców, które w grze znaczą coś innego (fikcja gry, nazwy własne, finanse) — plik + wzorzec tekstu.
export const WYJATKI: [RegExp, RegExp][] = [
  [/./, /LKS Źródło|Źródło (Krośnica|Kromołów)|Źródłowa \d/],                       // nazwy klubów, miejscowości i ulic
  [/./, /źródł\w* (finansowani|przychod|dochod|utrzymani|wpływ)|główne źródło:/i],  // finanse klubu
  [/./, /R-GOL\.com/],                                                               // oficjalna nazwa ligi (sponsor tytularny)
  [/generatorSpolecznosci\/teksty\.ts$/, /wróbelek z parkingu|dobrze poinformowanych źródeł|#zrodlo#/], // plotki kibiców w grze
  [/generatorRynku\/plotki\.ts$/, /Źródło nie podaje|Informacja niepotwierdzona/],   // dziennikarz w grze
  [/GieldaPlotek\.tsx$/, /potwierdzone/],                                           // status plotki transferowej w grze
  [/extranet\.ts$/, /potwierdzony w Extranecie/],                                   // procedura w grze
  [/pilkaWorkerKod\.ts$/, /^self\.DZ_WATEK_PILKI/],                                 // skompresowany kod wątku piłki („I/2” to dzielenie); źródła engine/pilkaRozgrywek sprawdzane osobno
];

/** Pierwszy zakazany wzorzec w tekście (z wyjątkami dla pliku `plik`) albo null. */
export function zakazany(t: string, plik = ""): string | null {
  if (WYJATKI.some(([f, re]) => f.test(plik) && re.test(t))) return null;
  for (const [rodzaj, re] of WZORCE) if (re.test(t)) return rodzaj;
  return null;
}
