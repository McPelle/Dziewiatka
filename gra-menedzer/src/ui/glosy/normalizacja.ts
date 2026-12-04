// Normalizacja tekstu przed syntezą: liczby słownie (główne, porządkowe z odmianą, wyniki „2:1”, godziny, lata,
// procenty, kwoty), skróty (PZPN, GKS, np., m.in., tys., zł…), cyfry rzymskie lig („III liga” → „trzecia liga”),
// znaki spoza polszczyzny (š → sz, č → cz, ć/ž/ř…), emoji i symbole usunięte. Wynik: zwykłe polskie słowa + interpunkcja.

const JEDN = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście"];
const DZIES = ["", "", "dwadzieścia", "trzydzieści", "czterdzieści", "pięćdziesiąt", "sześćdziesiąt", "siedemdziesiąt", "osiemdziesiąt", "dziewięćdziesiąt"];
const SETKI = ["", "sto", "dwieście", "trzysta", "czterysta", "pięćset", "sześćset", "siedemset", "osiemset", "dziewięćset"];
const RZEDY: [string, string, string][] = [["", "", ""], ["tysiąc", "tysiące", "tysięcy"], ["milion", "miliony", "milionów"], ["miliard", "miliardy", "miliardów"]];
const odm = (n: number, a: string, b: string, c: string) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);

function trojka(n: number): string[] {
  const o: string[] = [];
  if (n >= 100) o.push(SETKI[Math.floor(n / 100)]);
  const r = n % 100;
  if (r >= 20) { o.push(DZIES[Math.floor(r / 10)]); if (r % 10) o.push(JEDN[r % 10]); }
  else if (r > 0) o.push(JEDN[r]);
  return o;
}
/** Liczba główna słownie (rodzaj męski, mianownik). */
export function liczbaSlownie(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (n < 0) return "minus " + liczbaSlownie(-n);
  n = Math.floor(n);
  if (n === 0) return "zero";
  const o: string[] = [];
  let rzad = 0; const grupy: number[] = [];
  while (n > 0) { grupy.push(n % 1000); n = Math.floor(n / 1000); }
  for (rzad = grupy.length - 1; rzad >= 0; rzad--) {
    const g = grupy[rzad];
    if (!g) continue;
    if (rzad === 0) o.push(...trojka(g));
    else if (g === 1) o.push(RZEDY[rzad][0]);
    else o.push(...trojka(g), odm(g, RZEDY[rzad][0], RZEDY[rzad][1], RZEDY[rzad][2]));
  }
  return o.join(" ");
}

// dopełniacz liczebników (wynik „2:1” → „dwa do jednego”, „od pięciu meczów”)
const JEDN_D = ["zera", "jednego", "dwóch", "trzech", "czterech", "pięciu", "sześciu", "siedmiu", "ośmiu", "dziewięciu", "dziesięciu", "jedenastu", "dwunastu", "trzynastu", "czternastu", "piętnastu", "szesnastu", "siedemnastu", "osiemnastu", "dziewiętnastu"];
const DZIES_D = ["", "", "dwudziestu", "trzydziestu", "czterdziestu", "pięćdziesięciu", "sześćdziesięciu", "siedemdziesięciu", "osiemdziesięciu", "dziewięćdziesięciu"];
const SETKI_D = ["", "stu", "dwustu", "trzystu", "czterystu", "pięciuset", "sześciuset", "siedmiuset", "ośmiuset", "dziewięciuset"];
export function liczbaDopelniacz(n: number): string {
  if (n >= 1000) return liczbaSlownie(n);
  const o: string[] = [];
  if (n >= 100) o.push(SETKI_D[Math.floor(n / 100)]);
  const r = n % 100;
  if (r >= 20) { o.push(DZIES_D[Math.floor(r / 10)]); if (r % 10) o.push(JEDN_D[r % 10]); } else if (r > 0 || n === 0) o.push(JEDN_D[r]);
  return o.join(" ");
}

// liczebniki porządkowe: rdzeń + końcówka zależna od rodzaju i przypadku
const PORZ_J = ["zerow", "pierwsz", "drug", "trzec", "czwart", "piąt", "szóst", "siódm", "ósm", "dziewiąt", "dziesiąt", "jedenast", "dwunast", "trzynast", "czternast", "piętnast", "szesnast", "siedemnast", "osiemnast", "dziewiętnast"];
const PORZ_D = ["", "", "dwudziest", "trzydziest", "czterdziest", "pięćdziesiąt", "sześćdziesiąt", "siedemdziesiąt", "osiemdziesiąt", "dziewięćdziesiąt"];
const PORZ_S = ["", "setn", "dwusetn", "trzysetn", "czterysetn", "pięćsetn", "sześćsetn", "siedemsetn", "osiemsetn", "dziewięćsetn"];
/** Forma przymiotnikowa: m (pierwszy), z (pierwsza), n (pierwsze), zD (pierwszej), mMs (pierwszym), mD (pierwszego), zB (pierwszą). */
export type FormaPorz = "m" | "z" | "n" | "zD" | "mMs" | "mD" | "zB";
function konc(rdzen: string, f: FormaPorz): string {
  const miekki = /(drug|trzec)$/.test(rdzen);
  const y = rdzen.endsWith("drug") ? "i" : rdzen.endsWith("trzec") ? "i" : "y";
  switch (f) {
    case "m": return rdzen + y;
    case "z": return rdzen + "a";
    case "n": return rdzen + (miekki ? "ie" : "e");
    case "zD": return rdzen + (miekki ? "iej" : "ej");
    case "mMs": return rdzen + (miekki ? "im" : "ym");
    case "mD": return rdzen + (miekki ? "iego" : "ego");
    case "zB": return rdzen + "ą";
  }
}
export function porzadkowy(n: number, f: FormaPorz = "m"): string {
  if (n >= 1000) {
    const t = Math.floor(n / 1000), r = n % 1000;
    const pocz = t === 1 ? "tysiąc" : t === 2 ? "dwa tysiące" : liczbaSlownie(t * 1000);
    return r ? pocz + " " + porzadkowy(r, f) : (t === 1 ? "" : trojka(t).join(" ") + " ") + konc("tysięczn", f);
  }
  const o: string[] = [];
  const s = Math.floor(n / 100), r = n % 100;
  if (s && !r) return konc(PORZ_S[s], f);
  if (s) o.push(SETKI[s]);
  if (r >= 20) { o.push(konc(PORZ_D[Math.floor(r / 10)], f)); if (r % 10) o.push(konc(PORZ_J[r % 10], f)); }
  else o.push(konc(PORZ_J[r], f));
  return o.join(" ");
}

/** Forma liczebnika porządkowego z kontekstu: przyimek przed liczbą i rzeczownik po niej. */
function formaZKontekstu(przed: string, rzecz: string): FormaPorz {
  const p = przed.toLowerCase(), r = rzecz.toLowerCase();
  const zenski = /^(minut|minuc|kolejk|kolejc|rund|lig|lidz|klas|połow|dogryw|edycj|faz|seri|pozycj|drużyn|bramk|bramc|szans|zmian|kartk|kartc|kwart|dekad|grup|rocznic)/.test(r);
  const nijaki = /(miejsc|spotkani|kolejn|okienk)/.test(r);
  if (/^(w|we|na|po|o|przy)$/.test(p)) return zenski ? "zD" : "mMs"; // miejscownik: w 45. minucie, na 3. miejscu, w 5. kolejce
  if (/^(do|od|z|ze|bez|dla|u|od|około|koło|według|spod)$/.test(p)) return zenski ? "zD" : "mD";
  if (/^(przed|za|nad|pod|między)$/.test(p)) return zenski ? "zB" : "mMs";
  if (zenski) return /[eiy]$/.test(r) ? "zD" : /ę$/.test(r) ? "zB" : "z";
  if (nijaki) return /u$/.test(r) ? "mMs" : "n";
  return /(a|u)$/.test(r) ? "mD" : "m";
}

const RZYM: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
const LITERY: Record<string, string> = { A: "a", B: "be", C: "ce", D: "de", E: "e", F: "ef", G: "gie", H: "ha", I: "i", J: "jot", K: "ka", L: "el", "Ł": "eł", M: "em", N: "en", O: "o", P: "pe", Q: "ku", R: "er", S: "es", "Ś": "eś", T: "te", U: "u", V: "fau", W: "wu", X: "iks", Y: "igrek", Z: "zet", "Ż": "żet", "Ź": "ziet", "Ć": "cie", "Ń": "eń", "Ó": "o kreskowane" };
// skrótowce czytane jak słowa
const SKROTOWCE_SLOWA: Record<string, string> = { UEFA: "uefa", FIFA: "fifa", VAR: "war", NATO: "nato", PZPN: "pe zet pe en", AZS: "a zet es", PKO: "pe ka o", ŁKS: "eł ka es", MOSiR: "mosir", OSiR: "osir", KO: "ka o", TV: "te fau", MVP: "em wu pe", ESA: "esa", NBA: "en be a", UE: "u e", RP: "er pe", USA: "u es a", ME: "em e", MŚ: "em eś" };
const SKROTY: [RegExp, string][] = [
  [/\bm\.in\./g, "między innymi"], [/\bnp\./g, "na przykład"], [/\bitd\./g, "i tak dalej"], [/\bitp\./g, "i tym podobne"], [/\btzw\./g, "tak zwany"],
  [/\bok\.\s(?=\d)/g, "około "], [/\btys\./g, "tysięcy"], [/\bmln\b\.?/g, "milionów"], [/\bmld\b\.?/g, "miliardów"], [/\bzł\b/g, "złotych"], [/\bgr\b\./g, "groszy"],
  [/\bnr\b\.?/g, "numer"], [/\bul\./g, "ulica"], [/\bpl\./g, "plac"], [/\bal\./g, "aleja"], [/\bśw\./g, "święty"], [/\bks\./g, "ksiądz"], [/\bdr\b\.?/g, "doktor"], [/\bprof\./g, "profesor"],
  [/\bmgr\b\.?/g, "magister"], [/\binż\./g, "inżynier"], [/\bpkt\b\.?/g, "punktów"], [/\bmin\.(?=\s|$)/g, "minut"], [/\bgodz\./g, "godzina"], [/\bkm\b/g, "kilometrów"], [/\bm n\.p\.m\./g, "metrów nad poziomem morza"],
  [/\bpn\.\s/g, "północ "], [/\bwoj\./g, "województwo"], [/\bpow\./g, "powiat"], [/\bgm\./g, "gmina"], [/\bim\./g, "imienia"], [/\bjun\./g, "junior"], [/\bsen\./g, "senior"], [/\bwg\b/g, "według"],
  [/\bds\./g, "do spraw"], [/\bp\.o\./g, "pełniący obowiązki"], [/\bb\.r\./g, "bieżącego roku"], [/\bub\.\s?r\./g, "ubiegłego roku"], [/\br\.(?=\s|$|,)/g, "roku"], [/\bwł\./g, "właściwie"], [/\bok\.(?=\s|$)/g, "około"],
];

/** Litery spoza polskiego alfabetu → polska wymowa przybliżona (nazwiska obcokrajowców). */
function polszczyzna(t: string): string {
  const M: Record<string, string> = {
    "š": "sz", "Š": "Sz", "č": "cz", "Č": "Cz", "ž": "ż", "Ž": "Ż", "ř": "rz", "Ř": "Rz", "đ": "dź", "Đ": "Dź", "ď": "dź", "ť": "ć", "ň": "ń", "ľ": "l", "ĺ": "l", "ŕ": "r",
    "á": "a", "à": "a", "â": "a", "ã": "a", "ä": "e", "å": "o", "æ": "e", "é": "e", "è": "e", "ê": "e", "ë": "e", "ě": "ie", "í": "i", "ì": "i", "î": "i", "ï": "i", "ı": "y",
    "ö": "e", "ő": "e", "ø": "e", "ô": "o", "õ": "o", "ò": "o", "ú": "u", "ù": "u", "û": "u", "ü": "i", "ű": "i", "ů": "u", "ý": "y", "ÿ": "y", "ç": "s", "ğ": "", "ş": "sz", "ß": "ss", "ñ": "ń", "ţ": "c", "ț": "c", "ș": "sz", "ă": "a",
    "Á": "A", "É": "E", "Í": "I", "Ó": "Ó", "Ö": "E", "Ü": "I", "Ç": "S", "Ş": "Sz", "Ș": "Sz", "Ț": "C", "İ": "I",
  };
  return t.replace(/[^\u0000-\u007f ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (c) => (c in M ? M[c] : c));
}

// \b w JS nie zna polskich liter („zł”, „ŁKS”) — granice wyrazu jako lookaround z \p{L}
const POCZ = "(?<![\\p{L}\\d])", KON = "(?![\\p{L}\\d])";
function granice(re: RegExp): RegExp { return new RegExp(re.source.replace(/^\\b/, POCZ).replace(/\\b/g, KON), "gu"); }

/** Tekst gry → tekst do wymówienia (same słowa i interpunkcja). */
export function normalizujTekst(wej: string): string {
  let t = " " + wej + " ";
  // emoji, strzałki, symbole; cudzysłowy i nawiasy → pauzy
  t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, " ");
  t = t.replace(/[„”"«»‘’'`*_#~^|<>[\]{}]/g, " ").replace(/[()]/g, ", ").replace(/\s[–—-]\s/g, ", ").replace(/\s*\/\s*/g, " ");
  t = t.replace(/k\*+a\b/gi, "kurczę").replace(/\b\w\*+\w*\b/g, " "); // maskowane wulgaryzmy nie są czytane
  t = polszczyzna(t);
  for (const [re, z] of SKROTY) t = t.replace(granice(re), z);
  // cyfry rzymskie przy ligach/klasach: III liga, IV ligi, II lidze
  t = t.replace(/\b(I{1,3}|IV|V|VI{0,3}|IX|X)\s+(lig|lid|klas|rund|grup|edycj)(\p{L}*)/gu, (_m, r: string, rz: string, ko: string) => {
    const n = RZYM[r]; const slowo = rz + ko;
    const f: FormaPorz = /(a|asa|unda|upa|ycja)$/.test(slowo) ? "z" : /(ze|dzie|sie|pie|cji|i)$/.test(slowo) ? "zD" : /(ę|ą)$/.test(slowo) ? (slowo.endsWith("ą") ? "zB" : "zB") : "z";
    return porzadkowy(n, f) + " " + slowo;
  });
  // „2 mln zł”, „15 tys. kibiców”
  t = t.replace(/(\d+)\s*(tys\.|tysięcy|mln|mld)(?![\p{L}])/gu, (_m, a: string, j: string) => {
    const n = +a, k = j.startsWith("t") ? RZEDY[1] : j === "mln" ? RZEDY[2] : RZEDY[3];
    return `${n === 1 ? "" : liczbaSlownie(n) + " "}${odm(n, k[0], k[1], k[2])}`;
  });
  // wynik meczu 2:1 / 2-1 (nie godzina: „o 18:30”, „godz. 20:45”)
  t = t.replace(/(\b(?:o|od|do|godzina|około|na)\s+)(\d{1,2})[:.](\d{2})\b/gi, (_m, p: string, h: string, mi: string) => p + porzadkowy(+h, /^(o|od|do|około|na)\s/i.test(p) ? "zD" : "z") + (+mi ? " " + liczbaSlownie(+mi) : ""));
  t = t.replace(/\b(\d{1,2})\s?[:–-]\s?(\d{1,2})\b/g, (_m, a: string, b: string) => `${liczbaSlownie(+a)} do ${liczbaDopelniacz(+b)}`);
  // procenty, minuty doliczone 45+2
  t = t.replace(/(\d+)\s?%/g, (_m, a: string) => `${liczbaSlownie(+a)} procent`);
  t = t.replace(/\b(\d{1,3})\s?\+\s?(\d{1,2})\b/g, (_m, a: string, b: string) => `${liczbaSlownie(+a)} plus ${liczbaSlownie(+b)}`);
  // lata: „w 2026 roku”, „2026 r.” → porządkowy
  t = t.replace(/\b(w|we|od|do|z|po|przed)\s+(\d{4})\s+(roku|r\b\.?)/gi, (_m, p: string, r: string) => `${p} ${porzadkowy(+r, /^(w|we|po)$/i.test(p) ? "mMs" : "mD")} roku`);
  t = t.replace(/\b(\d{4})\s+(roku)\b/g, (_m, r: string) => `${porzadkowy(+r, "mD")} roku`);
  // liczebniki porządkowe: „45. minuta”, „w 3. kolejce”, „na 2. miejscu”
  t = t.replace(/(\p{L}+\s+)?\b(\d{1,4})\.\s+(?=\p{Ll})(\p{L}+)/gu, (_m, przed: string | undefined, n: string, rz: string) => `${przed ?? ""}${porzadkowy(+n, formaZKontekstu((przed ?? "").trim(), rz))} ${rz}`);
  // ułamki dziesiętne 1,5
  t = t.replace(/\b(\d+),(\d)\b/g, (_m, a: string, b: string) => `${liczbaSlownie(+a)} i ${liczbaSlownie(+b)} dziesiątych`);
  // liczby z odstępami tysięcy „12 500”
  t = t.replace(/\b(\d{1,3})(?:\s(\d{3}))+\b/g, (m) => m.replace(/\s/g, ""));
  t = t.replace(/\d+/g, (m) => " " + liczbaSlownie(+m) + " ");
  // skrótowce (wielkie litery)
  t = t.replace(new RegExp(POCZ + "[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻa-z]*[A-ZĄĆĘŁŃÓŚŹŻ]" + KON, "gu"), (m) => {
    if (SKROTOWCE_SLOWA[m]) return SKROTOWCE_SLOWA[m];
    if (/[a-z]/.test(m) && /^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+$/.test(m)) return m;
    if (m.length > 5 || (/[AEIOUY]/.test(m) && m.length >= 4 && /[AEIOUY][^AEIOUY]/.test(m) && !/[^AEIOUY]{3}/.test(m))) return m.toLowerCase(); // np. „POGOŃ”
    return [...m].map((c) => LITERY[c.toUpperCase()] ?? c).join(" ");
  });
  t = t.replace(/&/g, " i ").replace(/\+/g, " plus ").replace(/=/g, " równa się ").replace(/\u00a7/g, " paragraf ");
  t = t.replace(/[^\p{L}\s,.!?;:…]/gu, " ");
  t = t.replace(/\s+([,.!?;:])/g, "$1").replace(/([,.!?;:])(?=\p{L})/gu, "$1 ").replace(/([,;:])[,;:]+/g, "$1").replace(/\s+/g, " ").trim();
  return t;
}
