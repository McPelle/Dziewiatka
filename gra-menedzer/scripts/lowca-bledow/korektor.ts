// Korektor tekstów gry (łowca błędów): puste wstawki (undefined/NaN/szablony), odmiana liczebnik + rzeczownik po polsku,
// przyimek + nazwa ligi w mianowniku, podwójne słowa, spacje przed przecinkiem, liczby bez separatorów tysięcy.
// Czysty moduł bez zależności — używany przez kariery.ts i (przez eksport reguł) w klikacz.mjs.
export interface Uwaga { kod: string; waga: "blad" | "ostrzezenie"; opis: string; fragment: string }

// [mianownik lp, mianownik lm (2–4), dopełniacz lm (5+)] — tylko rzeczowniki, których forma 2–4 nie pokrywa się z dopełniaczem lp
// (inaczej „do 90 minuty”, „od 5 kolejki” — liczebnik porządkowy bez kropki — dawałyby fałszywe alarmy)
export const RZECZOWNIKI: [string, string, string][] = [
  ["punkt", "punkty", "punktów"], ["gol", "gole", "goli"], ["mecz", "mecze", "meczów"], ["remis", "remisy", "remisów"],
  ["występ", "występy", "występów"], ["sezon", "sezony", "sezonów"], ["tytuł", "tytuły", "tytułów"], ["transfer", "transfery", "transferów"],
  ["miesiąc", "miesiące", "miesięcy"], ["tydzień", "tygodnie", "tygodni"], ["rok", "lata", "lat"], ["mecz", "mecze", "meczów"],
  ["trofeum", "trofea", "trofeów"], ["sparing", "sparingi", "sparingów"], ["trening", "treningi", "treningów"], ["awans", "awanse", "awansów"],
  ["spadek", "spadki", "spadków"], ["karny", "karne", "karnych"], ["rzut rożny", "rzuty rożne", "rzutów rożnych"], ["procent", "procenty", "procent"],
];
const kat = (n: number) => (n === 1 ? 1 : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 2 : 5);
const CZASOWNIKI_ILOSCI = /(?:zdoby[łl]\w*|ma|mają|mia[łl]\w*|strzeli[łl]\w*|straci[łl]\w*|zebra[łl]\w*|uzbiera[łl]\w*|zosta[łl]y|zostają|zostaną|brakuje|brakowało)\s+$/i;

export function sprawdzTekst(t: string): Uwaga[] {
  const out: Uwaga[] = [];
  if (!t || typeof t !== "string") return out;
  const frag = (i: number, d = 40) => t.slice(Math.max(0, i - d), i + d).replace(/\s+/g, " ");
  // 1. dziury w szablonach
  const dz = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|\bInfinity\b|\$\{|\{[a-ząćęłńóśźż_]+\}|%[sd]\b/.exec(t);
  if (dz) out.push({ kod: "dziura", waga: "blad", opis: "pusta wstawka w tekście", fragment: frag(dz.index) });
  // 2. liczebnik + rzeczownik
  for (const [lp, lm, dop] of RZECZOWNIKI) {
    const re = new RegExp(`(^|[^\\d,.:\\-–/])(\\d{1,7})\\s(${lp}|${lm}|${dop})(?![\\p{L}])`, "gu");
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const poz = m.index + m[1].length; const n = Number(m[2]); const forma = m[3];
      if (/\d[.,]$/.test(t.slice(Math.max(0, poz - 2), poz))) continue; // ułamek
      if (t[poz + m[2].length] === ".") continue; // liczebnik porządkowy „5. mecz”
      if (n >= 1900 && n <= 2100 && /(?:^|\s)(?:od|do|w|z|po|przed|roku|sezonie)\s$/i.test(t.slice(Math.max(0, poz - 10), poz))) continue; // rok: „od 2014 mecze …”
      if (forma === lp && t[m.index + m[0].length] === "." && /^\s*[(\d,;]/.test(t.slice(m.index + m[0].length + 1))) continue; // skrót „34 mecz. (14-7-13)”
      const k = kat(n);
      if (lm === dop && forma === lm) continue; // „5 procent” = „2 procent”? (procent: dop = procent)
      if (k === 1 && forma !== lp) out.push({ kod: "odmiana", waga: "blad", opis: `„1 ${forma}” zamiast „1 ${lp}”`, fragment: frag(poz) });
      else if (k === 5 && n !== 1 && forma === lm && lm !== dop) out.push({ kod: "odmiana", waga: "blad", opis: `„${n} ${forma}” zamiast „${n} ${dop}”`, fragment: frag(poz) });
      else if (k !== 1 && forma === lp && lp !== lm) out.push({ kod: "odmiana", waga: "blad", opis: `„${n} ${forma}” (liczba pojedyncza po ${n})`, fragment: frag(poz) });
      else if (k === 2 && forma === dop && CZASOWNIKI_ILOSCI.test(t.slice(Math.max(0, poz - 25), poz))) out.push({ kod: "odmiana", waga: "blad", opis: `„${n} ${forma}” zamiast „${n} ${lm}”`, fragment: frag(poz) });
    }
  }
  // 3. przyimek + nazwa ligi w mianowniku („w Ekstraklasa”, „do IV liga”)
  const pl = /(?:^|[\s(„])(w|we|do|z|ze|na|po|od|dla)\s+(Ekstraklasa|PKO BP Ekstraklasa|[IV]{1,3} liga|Betclic [123]\. Liga|[123]\. Liga|Klasa [ABC]|klasa [ABC]|Liga Mistrzów|Liga Europy|Liga Konferencji|Liga Narodów|okręgówka)(?=[\s,.;:!?)”]|$)/u.exec(t);
  if (pl) out.push({ kod: "przypadek-ligi", waga: "blad", opis: `przyimek „${pl[1]}” + nazwa ligi w mianowniku`, fragment: frag(pl.index) });
  // 4. podwójne słowo („w w”, „się się”)
  const pw = /(?:^|\s)(\p{L}{1,}) \1(?=[\s,.;:!?]|$)/iu.exec(t);
  if (pw && !/^(bardzo|nie|tak|hej|ole|la|no|gol|cyk)$/i.test(pw[1])) out.push({ kod: "podwojne-slowo", waga: "ostrzezenie", opis: `podwójne „${pw[1]}”`, fragment: frag(pw.index) });
  // 5. interpunkcja: spacja przed przecinkiem/kropką, pusty nawias, podwójny przecinek
  const ip = /\S \,|\( ?\)|,\s*,|\s\.(?=\s|$)/.exec(t);
  if (ip) out.push({ kod: "interpunkcja", waga: "ostrzezenie", opis: "interpunkcja (spacja przed znakiem, pusty nawias, „, ,”)", fragment: frag(ip.index) });
  if (/\S {2,}\S/.test(t.trim()) && !/\n/.test(t)) { const i = t.search(/\S {2,}\S/); out.push({ kod: "spacje", waga: "ostrzezenie", opis: "podwójna spacja", fragment: frag(i) }); }
  // 6. kwoty bez separatora tysięcy („1250000 zł”)
  const kw = /(?<![\d.,]|\d\s)\b\d{5,}\s?(?:zł|€|euro|PLN)/.exec(t);
  if (kw) out.push({ kod: "format-kwoty", waga: "ostrzezenie", opis: "kwota bez separatora tysięcy", fragment: frag(kw.index) });
  return out;
}
