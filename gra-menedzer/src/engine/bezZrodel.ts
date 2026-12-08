// Teksty dla gracza BEZ ŹRÓDEŁ (polecenie użytkownika): w grze nie pokazujemy URL-i, nazw serwisów, z których brano dane,
// dopisków „źródło”, „wg infoboxu”, „potwierdzone”, kodów technicznych ani przypisów z numerami artykułów regulaminów
// („(UEFA art. 26.02)”, „§ 14 ust. 8”, „uchwała IX/140”). Źródła zostają w kodzie (komentarze, pola danych `zrodlo`/`zrodla`).
// `bezZrodel` czyści tekst pochodzący z danych (opisy, uwagi, notki regulaminowe) tuż przed wyświetleniem:
//  • nawiasy (…) / […] — usuwa tylko te fragmenty (rozdzielone „;”), które są przypisem albo źródłem; reszta zostaje,
//  • zdania-notatki z researchu („nie znaleziono w wyszukiwarce…”, „brak w źródłach…”) — usuwa całe,
//  • gołe przypisy („— art. 6 ust. 3”, „§ 13 ust. 1”, „wg pzpn.pl”, URL-e) — usuwa, porządkuje interpunkcję.
// Czysta funkcja bez importów (bezpieczna dla data/*, silnika i UI). Tester: scripts/bez-zrodel/tester.ts.

const SERWISY = "90minut|regiowyniki|łączy ?nas ?piłka|laczynaspilka|kassiesa|transfermarkt|openstreetmap|\\bOSM\\b|rsssf|worldfootball|eu-football|national-football-teams|soccerway|flashscore|footballdatabase|stadionowioprawcy|wikipedi\\w*|wikidan\\w*|wikidat\\w*|wikimedi\\w*|\\bCommons\\b|en\\.wiki\\w*|infobo[kx]\\w*";
const DOMENA = "(?:https?:\\/\\/\\S+|\\bwww\\.\\S+|\\b(?<!R-)(?!R-GOL\\.com)[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:com\\.pl|org\\.pl|pl|com|org|net|eu)\\b(?:\\/\\S*)?)";
const ARTYKUL = "(?:\\b(?:UEFA|FIFA|PZPN|RSTP|u\\.w\\.t\\.p\\.a\\.|ustawa \\w+)\\s+)?\\bart\\.\\s*\\d[\\w.¹²]*(?:\\/\\d+)?(?:\\s*(?:[IVX]+(?:\\s*[–-]\\s*[IVX]+)?\\b|§\\s*\\d[\\d.–-]*|ust\\.\\s*[\\d–-]+\\w*|pkt\\.?\\s*[\\d.]+\\w*|lit\\.\\s*\\w+)|\\s*[,–-]\\s*(?:\\d[\\w.]*|[IVX]+\\b))*(?:\\s+(?:RSTP(?:\\s+FIFA)?|Regulaminu[^,.;)]*|Podręcznika[^,.;)]*|FIFA|UEFA))?";
const PARAGRAF = "§\\s*\\d[\\d.–-]*\\w*(?:\\s*ust\\.\\s*[\\d–-]+\\w*)*(?:\\s+uchwały\\s+(?:PZPN\\s+)?[IVXL]{1,6}\\/\\d{1,4})?";
const NR_UEFA = "\\b(?:UEFA|FIFA)\\s+\\d{1,2}\\.\\d{2}\\w*(?:\\s*[–\\/-]\\s*\\d+(?:\\.\\d+)?)?";
const UCHWALA = "(?:\\b(?:uchwał[aąyi]|Uchwała)\\s+(?:nr\\s+)?(?:PZPN\\s+|Zarządu\\s+\\S+\\s+)?)?\\b(?:\\d+\\/)?[IVXL]{1,6}\\/\\d{1,4}(?:\\/\\d{4})?\\b";

/** Czy fragment jest przypisem / źródłem (do wycięcia w całości). */
const PRZYPIS = new RegExp([
  "źródł(?![a-ząęółśżźćń]*\\s+(?:finansowani|przychod|dochod|utrzymani|wpływ))|zrodl", "\\bwg\\s+(?:" + SERWISY + "|" + DOMENA + "|infoboxu|źródła|danych|oryginał\\w*|artykułu)", SERWISY, DOMENA,
  "\\bart\\.\\s*\\d", "§", NR_UEFA, "\\bust\\.\\s*\\d", "\\bpkt\\.?\\s*\\d", UCHWALA, "\\bAneks\\w*\\s+nr", "uchwał\\w*\\s+(?:nr\\s+\\S+\\s+)?Zarządu", "\\bzał\\.\\s*\\d",
  "\\b(?:nie)?potwierdzon[a-ząęółśżźćń]*\\b(?!\\s+w\\s+Extranecie)|brak potwierdzeni", "wyszukiwark", "nie znaleziono", "\\bRSTP\\b", "Podręcznik\\w*\\s+(?:PZPN|\\d)", "Regulamin\\w*\\s+(?:Rozgrywek\\s+)?\\S*ZPN\\s+\\d{4}", "(?:^|\\s)_[a-z]{2,}\\d+\\w*",
].join("|"), "i");

/** Zdania, które są notatką z researchu, a nie treścią gry — usuwane w całości. */
const NOTATKA = /źródł(?![a-ząęółśżźćń]*\s+(?:finansowani|przychod|dochod|utrzymani|wpływ))|zrodl|wyszukiwark|nie znaleziono|\b(?:nie)?potwierdzon\w*\b(?!\s+w\s+Extranecie)|infobo|wikipedi|wikidan|serwer nie wysyła|brak potwierdzeni|brak danych|nie podano|\bz haseł\s|certyfikat\w* pośredni/i;

/** Gołe przypisy w tekście (bez nawiasów): „— art. 6 ust. 3”, „§ 13 ust. 1”, „uchwała IX/140”, „wg pzpn.pl”, URL-e. */
function czyscPrzypisy(t: string): string {
  t = t.replace(new RegExp(`;\\s*[^;.()]*\\bwg\\s+(?:${SERWISY}|${DOMENA})(?=\\s*(?:[.;]|$))`, "gi"), "");
  t = t.replace(new RegExp(`\\s*[,;—–-]?\\s*\\bwg\\s+(?:${SERWISY}|${DOMENA})`, "gi"), "");
  t = t.replace(new RegExp(`\\s*[—–-]\\s*(?:${ARTYKUL}|${PARAGRAF}|${NR_UEFA})(?=\\s*[.;,)]|\\s*$)`, "gi"), "");
  t = t.replace(new RegExp(`(?:\\s*,)?\\s*(?:${ARTYKUL})(?:\\s*:)?`, "gi"), "");
  t = t.replace(new RegExp(`\\s*${PARAGRAF}`, "g"), "");
  t = t.replace(new RegExp(`(?:\\s*,)?\\s*${NR_UEFA}`, "g"), "");
  t = t.replace(new RegExp(`(?:\\s*,)?\\s*${UCHWALA}`, "g"), "");
  t = t.replace(new RegExp(`\\s*${DOMENA}`, "gi"), "");
  return t.replace(/^[\s,;:—–-]+|[\s,;:—–-]+$/g, "");
}

/** Co zostaje z nawiasu po wycięciu przypisu i nie niesie treści („(PZPN)”, „(Podręcznik)”, „(IV)”, „(jak)”). */
const RESZTKA = /^(?:[IVX]+(?:\s*[–-]\s*[IVX]+)?|lit\.\s*\w+|jak|i|w|\/\d+|PZPN|UEFA|FIFA|ZPN|PLP|RSTP|Podręcznik\w*(?:\s+PZPN)?|Regulamin\w*(?:\s+[\d./ ]+\w*(?:\s+Ligi)?)?|ustawa\s+\w+|u\.w\.t\.p\.a\.|nie reguluj\w*|Zarządu\s+\S+|zał\.?\s*\d*)$/i;

function czyscNawiasy(t: string): string {
  // od najbardziej zagnieżdżonych: (…) i […]
  let poprz = "";
  while (poprz !== t) {
    poprz = t;
    t = t.replace(/\s*([(\[])([^()[\]]*)([)\]])/g, (cale, o: string, w: string, z: string) => {
      const czesci = w.split(/\s*;\s*/);
      const zostaw = czesci.map((c) => (PRZYPIS.test(c) ? czyscPrzypisy(c) : c)).filter((c) => c && !PRZYPIS.test(c) && /[\p{L}\d]{2}/u.test(c) && !RESZTKA.test(c));
      if (zostaw.length === czesci.length && zostaw.every((c, i) => c === czesci[i])) return cale.replace(/[([]/, o === "(" ? "\u0001" : "\u0003").replace(/[)\]]$/, z === ")" ? "\u0002" : "\u0004");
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
  t = t.replace(/<ref[^>]*>[\s\S]*?<\/ref>|<ref[^>]*\/>/gi, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[https?:[^\]]*\]/g, "")
    .replace(/\s*\{\{[^}]*$/, "").replace(/\s*\[https?:[^\]]*$/, ""); // ucięte szablony/linki wiki na końcu
  t = czyscNawiasy(t);
  // zdania-notatki z researchu (po wycięciu nawiasów, żeby nie tracić zdań z przypisem w nawiasie)
  t = t.split(/(?<=[^\d\s.][.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"])/).map((z) => {
    if (!NOTATKA.test(z)) return z;
    const kropka = /[.!?]$/.test(z) ? z.slice(-1) : "";
    const cz = z.replace(/[.!?]$/, "").split(/\s*;\s*/).filter((c) => !NOTATKA.test(c));
    return cz.length ? cz.join("; ") + kropka : "";
  }).filter(Boolean).join(" ");
  // gołe przypisy poza nawiasami
  const zKropka = /\.\s*$/.test(t);
  t = czyscPrzypisy(t);
  t = t.replace(new RegExp(`\\s*\\b(?:${SERWISY})\\b`, "gi"), "");
  if (zKropka && t && !/[.!?…)"”]$/.test(t)) t += ".";
  if (/^[a-ząćęłńóśźż]/.test(t) && /^\s*(?:art\.|§)/i.test(tekst)) t = t[0].toUpperCase() + t.slice(1);
  // porządki po wycięciach
  return t
    .replace(/\s*„\s*”/g, "") // Audyt 2026 r6: puste cudzysłowy po wycięciu (nazwa sponsora ligi z domeną)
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
