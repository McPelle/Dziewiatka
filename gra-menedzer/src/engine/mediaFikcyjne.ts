// Łatka 1.19 (pkt 39): media w grze są WYMYŚLONE (gazety, portale, radia, telewizje regionalne, redakcje dziennikarzy).
// Jeden strażnik dla całej puli mediów: lista prawdziwych tytułów i marek medialnych, których pula nie może zawierać.
// Wyjątek świadomy: realne nagrody i plebiscyty (nagrody.ts) — to realia rozgrywek, nie pula redakcji.
// Moduł-liść (bez importów) — używa go generatorSpolecznosci/kanal.ts i tester scripts/latka119.

/** Prawdziwe tytuły i marki medialne (fragment nazwy, bez rozróżniania wielkości liter). */
const PRAWDZIWE_FRAGMENTY = [
  "przegląd sportowy", "piłka nożna", "sport.pl", "weszło", "meczyki", "sportowefakty", "sportowe fakty", "wp.pl", "interia", "onet",
  "gazeta wyborcza", "rzeczpospolita", "super express", "dziennik zachodni", "gazeta krakowska", "dziennik polski", "głos wielkopolski",
  "dziennik bałtycki", "kurier szczeciński", "głos szczeciński", "gazeta pomorska", "express bydgoski", "dziennik łódzki",
  "express ilustrowany", "gazeta wrocławska", "trybuna opolska", "gazeta lubuska", "kurier lubelski", "dziennik wschodni",
  "gazeta olsztyńska", "kurier poranny", "gazeta współczesna", "echo dnia", "super nowości", "tygodnik podhalański", "trybuna śląska",
  "gazeta codzienna", "canal+", "polsat", "tvp", "eleven sports", "viaplay", "kanał sportowy", "radio zet", "rmf", "tok fm", "radio eska",
  "goal.pl", "transfermarkt", "90minut", "facebook", "twitter", "youtube", "instagram", "tiktok",
];
/** Prawdziwe tytuły jednowyrazowe — tylko jako cała nazwa (wymyślone „Nowiny spod Poprzeczki” są w porządku). */
const PRAWDZIWE_CALE = ["fakt", "nowiny", "nowości", "naszemiasto", "echo"];

/** Czy nazwa medium (redakcji, gazety, stacji) to prawdziwy tytuł / marka. */
export function prawdziweMedium(nazwa: string): boolean {
  const n = nazwa.toLowerCase().replace(/[„”"']/g, "").replace(/\s+/g, " ").trim();
  if (PRAWDZIWE_CALE.includes(n)) return true;
  return WZORZEC.test(n);
}
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Fragmenty jako osobne słowa (granice liter Unicode) — „onet” nie łapie „monety”. */
const WZORZEC = new RegExp(`(?<![\\p{L}\\p{N}])(?:${PRAWDZIWE_FRAGMENTY.map(esc).join("|")})(?![\\p{L}\\p{N}])`, "u");
