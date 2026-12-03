// Teksty dla gracza BEZ ŹRÓDEŁ (polecenie użytkownika): w grze nie pokazujemy URL-i, nazw serwisów, z których brano dane,
// dopisków „źródło”, „wg infoboxu”, „potwierdzone”, kodów technicznych ani przypisów z numerami artykułów regulaminów
// („(UEFA art. 26.02)”, „§ 14 ust. 8”, „uchwała IX/140”). Źródła zostają w kodzie (komentarze, pola danych `zrodlo`/`zrodla`).
// `bezZrodel` czyści tekst pochodzący z danych (opisy, uwagi, notki regulaminowe) tuż przed wyświetleniem:
//  • nawiasy (…) / […] — usuwa tylko te fragmenty (rozdzielone „;”), które są przypisem albo źródłem; reszta zostaje,
//  • zdania-notatki z researchu („nie znaleziono w wyszukiwarce…”, „brak w źródłach…”) — usuwa całe,
//  • gołe przypisy („— art. 6 ust. 3”, „§ 13 ust. 1”, „wg pzpn.pl”, URL-e) — usuwa, porządkuje interpunkcję.
// Czysta funkcja bez importów (bezpieczna dla data/*, silnika i UI). Tester: scripts/bez-zrodel/tester.ts.

const SERWISY = "90minut|regiowyniki|łączy ?nas ?piłka|laczynaspilka|kassiesa|transfermarkt|openstreetmap|\\bOSM\\b|rsssf|worldfootball|eu-football|national-football-teams|soccerway|flashscore|footballdatabase|stadionowioprawcy|wikipedi\\w*|wikidan\\w*|wikidat\\w*|wikimedi\\w*|\\bCommons\\b|en\\.wiki\\w*|infobo[kx]\\w*";
const DOMENA = "(?:https?:\\/\\/\\S+|\\bwww\\.\\S+|\\b(?!R-GOL\\.com)[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:com\\.pl|org\\.pl|pl|com|org|net|eu)\\b(?:\\/\\S*)?)";
const ARTYKUL = "(?:\\b(?:UEFA|FIFA|PZPN|RSTP)\\s+)?\\bart\\.\\s*\\d[\\w.¹²]*(?:\\s*(?:[IVX]+|§\\s*\\d[\\d.–-]*|ust\\.\\s*[\\d–-]+\\w*|pkt\\.?\\s*[\\d.]+\\w*|lit\\.\\s*\\w+)|\\s*[,–-]\\s*\\d[\\w.]*)*(?:\\s+(?:RSTP(?:\\s+FIFA)?|Regulaminu[^,.;)]*|Podręcznika[^,.;)]*|FIFA|UEFA))?";
const PARAGRAF = "§\\s*\\d[\\d.–-]*\\w*(?:\\s*ust\\.\\s*[\\d–-]+\\w*)*(?:\\s+uchwały\\s+(?:PZPN\\s+)?[IVXL]{1,6}\\/\\d{1,4})?";
const UCHWALA = "(?:\\b(?:uchwał[aąyi]|Uchwała)\\s+(?:nr\\s+)?(?:PZPN\\s+|Zarządu\\s+\\S+\\s+)?)?\\b(?:\\d+\\/)?[IVXL]{1,6}\\/\\d{1,4}(?:\\/\\d{4})?\\b";

/** Czy fragment jest przypisem / źródłem (do wycięcia w całości). */
const PRZYPIS = new RegExp([
  "źródł|zrodl", "\\bwg\\s+(?:" + SERWISY + "|" + DOMENA + "|infoboxu|źródła|danych|oryginał\\w*|artykułu)", SERWISY, DOMENA,
  "\\bart\\.\\s*\\d", "§", "\\bust\\.\\s*\\d", "\\bpkt\\.?\\s*\\d", UCHWALA, "\\bAneks\\w*\\s+nr", "\\bzał\\.\\s*\\d",
  "potwierdz", "wyszukiwark", "nie znaleziono", "\\bRSTP\\b", "Podręcznik\\w*\\s+(?:PZPN|\\d)", "Regulamin\\w*\\s+(?:Rozgrywek\\s+)?\\S*ZPN\\s+\\d{4}", "(?:^|\\s)_[a-z]{2,}\\d+\\w*",
].join("|"), "i");

/** Zdania, które są notatką z researchu, a nie treścią gry — usuwane w całości. */
const NOTATKA = /źródł|zrodl|wyszukiwark|nie znaleziono|\bpotwierdzon|infobo|wikipedi|wikidan|serwer nie wysyła|certyfikat\w* pośredni/i;

function czyscNawiasy(t: string): string {
  // od najbardziej zagnieżdżonych: (…) i […]
  let poprz = "";
  while (poprz !== t) {
    poprz = t;
    t = t.replace(/\s*([(\[])([^()[\]]*)([)\]])/g, (cale, o: string, w: string, z: string) => {
      const czesci = w.split(/\s*;\s*/);
      const zostaw = czesci.filter((c) => !PRZYPIS.test(c));
      if (zostaw.length === czesci.length) return cale.replace(/[([]/, o === "(" ? "\u0001" : "\u0003").replace(/[)\]]$/, z === ")" ? "\u0002" : "\u0004");
      const s = zostaw.join("; ").trim();
      return s ? ` ${o === "(" ? "\u0001" : "\u0003"}${s}${z === ")" ? "\u0002" : "\u0004"}` : "";
    });
  }
  return t.replace(/\u0001/g, "(").replace(/\u0002/g, ")").replace(/\u0003/g, "[").replace(/\u0004/g, "]");
}

/** Tekst dla gracza bez źródeł, URL-i i przypisów regulaminowych. */
export function bezZrodel(tekst: string | undefined | null): string {
  if (!tekst) return "";
  let t = String(tekst);
  if (!PRZYPIS.test(t) && !/\{\{|<ref/i.test(t)) return t;
  t = t.replace(/<ref[^>]*>[\s\S]*?<\/ref>|<ref[^>]*\/>/gi, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[https?:[^\]]*\]/g, "");
  t = czyscNawiasy(t);
  // gołe przypisy poza nawiasami
  t = t.replace(new RegExp(`\\s*[,;—–-]?\\s*\\bwg\\s+(?:${SERWISY}|${DOMENA})(?:\\s*\\([^)]*\\))?`, "gi"), "");
  t = t.replace(new RegExp(`\\s*[—–-]\\s*(?:${ARTYKUL}|${PARAGRAF})(?=\\s*[.;,)]|\\s*$)`, "g"), "");
  t = t.replace(new RegExp(`(?:\\s*,)?\\s*(?:${ARTYKUL})`, "g"), "");
  t = t.replace(new RegExp(`\\s*${PARAGRAF}`, "g"), "");
  t = t.replace(new RegExp(`(?:\\s*,)?\\s*${UCHWALA}`, "g"), "");
  t = t.replace(new RegExp(`\\s*${DOMENA}`, "gi"), "");
  t = t.replace(new RegExp(`\\s*\\b(?:${SERWISY})\\b`, "gi"), "");
  // zdania-notatki z researchu
  t = t.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"])/).filter((z) => !NOTATKA.test(z)).join(" ");
  // porządki po wycięciach
  return t
    .replace(/\(\s*[,;:—–-]?\s*\)|\[\s*\]/g, "")
    .replace(/\(\s*[,;]\s*/g, "(").replace(/\s*[,;]\s*\)/g, ")")
    .replace(/\s+([.,;:!?)])/g, "$1")
    .replace(/([,;:])(?=[.;,])/g, "")
    .replace(/[—–-]\s*([.;,])/g, "$1")
    .replace(/:\s*([.;])/g, "$1")
    .replace(/\s*[—–]\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/^[\s,;:—–-]+/, "")
    .trim();
}

/** Czy tekst zawiera jeszcze ślad źródła/przypisu (dla testów). */
export function maZrodlo(tekst: string): boolean {
  return PRZYPIS.test(tekst) || /\{\{|<ref/i.test(tekst);
}
