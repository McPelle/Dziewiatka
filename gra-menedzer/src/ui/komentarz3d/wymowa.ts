// K9: słownik wymowy obcych nazwisk — TYLKO dla głosu (napis zostaje w oryginalnej pisowni). Polski syntezator czyta
// „Schweinsteiger” po polsku; tu zamieniamy pisownię na zapis zbliżony do wymowy w języku kraju zawodnika. To reguły
// fonetyczne (przybliżenie czytania), nie fakty — nie dotyczą liczb ani przepisów. Kolejność: dłuższe grupy liter najpierw.
type Regula = [RegExp, string];
const r = (a: [string, string][]): Regula[] => a.map(([z, na]) => [new RegExp(z, "g"), na]);

const NIEMIECKI = r([["stei", "sztaj"], ["stadt", "sztat"], ["sch", "sz"], ["tsch", "cz"], ["ei", "aj"], ["eu", "oj"], ["äu", "oj"], ["ie", "i"], ["ß", "s"], ["ä", "e"], ["ö", "e"], ["ü", "i"], ["tz", "c"], ["z", "c"], ["v", "f"], ["w", "w"], ["ck", "k"], ["th", "t"], ["ch", "ch"]]);
const HISZPANSKI = r([["ll", "j"], ["ñ", "ni"], ["j", "ch"], ["ge", "che"], ["gi", "chi"], ["que", "ke"], ["qui", "ki"], ["gue", "ge"], ["gui", "gi"], ["ce", "se"], ["ci", "si"], ["z", "s"], ["h", ""], ["v", "b"], ["y$", "i"], ["á", "a"], ["é", "e"], ["í", "i"], ["ó", "o"], ["ú", "u"]]);
const PORTUGALSKI = r([["nh", "ni"], ["lh", "li"], ["ção", "san"], ["ão", "an"], ["ões", "ojsz"], ["ch", "sz"], ["j", "ż"], ["ge", "że"], ["gi", "żi"], ["que", "ke"], ["qui", "ki"], ["ce", "se"], ["ci", "si"], ["ç", "s"], ["h", ""], ["s$", "sz"], ["á", "a"], ["â", "a"], ["ã", "an"], ["é", "e"], ["ê", "e"], ["í", "i"], ["ó", "o"], ["ô", "o"], ["õ", "on"], ["ú", "u"]]);
const FRANCUSKI = r([["eau", "o"], ["aux", "o"], ["ou", "u"], ["oi", "ła"], ["ai", "e"], ["au", "o"], ["ch", "sz"], ["gn", "ni"], ["qu", "k"], ["j", "ż"], ["ge", "że"], ["gi", "żi"], ["ce", "se"], ["ci", "si"], ["ç", "s"], ["é", "e"], ["è", "e"], ["ê", "e"], ["ë", "e"], ["h", ""], ["(e|s|t|d|x)$", ""], ["ll", "l"]]);
const WLOSKI = r([["gli", "li"], ["gn", "ni"], ["sce", "sze"], ["sci", "szi"], ["chi", "ki"], ["che", "ke"], ["ghi", "gi"], ["ghe", "ge"], ["cci", "czi"], ["cce", "cze"], ["ci", "czi"], ["ce", "cze"], ["gi", "dżi"], ["ge", "dże"], ["zz", "c"], ["z", "c"], ["h", ""], ["à", "a"], ["è", "e"], ["ì", "i"], ["ò", "o"], ["ù", "u"]]);
const ANGIELSKI = r([["ough", "ał"], ["igh", "aj"], ["sh", "sz"], ["ch", "cz"], ["th", "t"], ["ee", "i"], ["oo", "u"], ["ea", "i"], ["ay", "ej"], ["w", "ł"], ["j", "dż"], ["y$", "i"], ["ck", "k"], ["ph", "f"]]);
const SKANDYNAWSKI = r([["sj", "sz"], ["kj", "ś"], ["å", "o"], ["ø", "e"], ["æ", "e"], ["ä", "e"], ["ö", "e"], ["j", "j"], ["ss", "s"], ["sen$", "sen"]]);
const HOLENDERSKI = r([["ij", "ej"], ["oe", "u"], ["ui", "ej"], ["sch", "sch"], ["aa", "a"], ["ee", "e"], ["oo", "o"], ["uu", "u"], ["v", "f"], ["w", "w"], ["g", "ch"]]);
const WEGIERSKI = r([["sz", "s"], ["cs", "cz"], ["zs", "ż"], ["gy", "dź"], ["ny", "ń"], ["ly", "j"], ["ty", "ć"], ["s", "sz"], ["á", "a"], ["é", "e"], ["ó", "o"], ["ö", "e"], ["ő", "e"], ["ú", "u"], ["ü", "i"], ["ű", "i"], ["í", "i"]]);
// słowiańskie z alfabetem łacińskim — znaki diakrytyczne na polskie odpowiedniki
const POLUDNIOWOSLOWIANSKI = r([["č", "cz"], ["ć", "ć"], ["š", "sz"], ["ž", "ż"], ["đ", "dź"], ["dž", "dż"], ["lj", "li"], ["nj", "ni"], ["j", "j"]]);
const CZESKI = r([["ch", "ch"], ["č", "cz"], ["š", "sz"], ["ž", "ż"], ["ř", "rż"], ["ě", "ie"], ["ů", "u"], ["ý", "y"], ["á", "a"], ["é", "e"], ["í", "i"], ["ó", "o"], ["ú", "u"], ["ň", "ń"], ["ť", "ć"], ["ď", "dź"], ["v", "w"]]);

const JEZYK: Record<string, Regula[]> = {
  Niemcy: NIEMIECKI, Austria: NIEMIECKI, Szwajcaria: NIEMIECKI,
  Hiszpania: HISZPANSKI, Argentyna: HISZPANSKI, Urugwaj: HISZPANSKI, Kolumbia: HISZPANSKI, Meksyk: HISZPANSKI, Chile: HISZPANSKI, Wenezuela: HISZPANSKI, Ekwador: HISZPANSKI, Paragwaj: HISZPANSKI, Peru: HISZPANSKI,
  Portugalia: PORTUGALSKI, Brazylia: PORTUGALSKI, "Republika Zielonego Przylądka": PORTUGALSKI, Angola: PORTUGALSKI,
  Francja: FRANCUSKI, Belgia: FRANCUSKI, Senegal: FRANCUSKI, "Wybrzeże Kości Słoniowej": FRANCUSKI, Kamerun: FRANCUSKI, Mali: FRANCUSKI, Gwinea: FRANCUSKI,
  "Włochy": WLOSKI,
  Anglia: ANGIELSKI, Szkocja: ANGIELSKI, Walia: ANGIELSKI, Irlandia: ANGIELSKI, "Irlandia Północna": ANGIELSKI, USA: ANGIELSKI, Kanada: ANGIELSKI, Australia: ANGIELSKI, Nigeria: ANGIELSKI, Ghana: ANGIELSKI, Jamajka: ANGIELSKI,
  Szwecja: SKANDYNAWSKI, Norwegia: SKANDYNAWSKI, Dania: SKANDYNAWSKI,
  Holandia: HOLENDERSKI, "Węgry": WEGIERSKI,
  Chorwacja: POLUDNIOWOSLOWIANSKI, Serbia: POLUDNIOWOSLOWIANSKI, "Bośnia i Hercegowina": POLUDNIOWOSLOWIANSKI, "Słowenia": POLUDNIOWOSLOWIANSKI, "Czarnogóra": POLUDNIOWOSLOWIANSKI, "Macedonia Północna": POLUDNIOWOSLOWIANSKI,
  Czechy: CZESKI, "Słowacja": CZESKI,
};

/** Jedno przejście po tekście: najdłuższa pasująca grupa liter (reguły nie przepisują wyniku poprzednich). */
const SKOMPILOWANE = new Map<Regula[], { re: RegExp; mapa: Map<string, string>; koncowe: Regula[] }>();
function kompiluj(reg: Regula[]) {
  let k = SKOMPILOWANE.get(reg); if (k) return k;
  const zwykle = reg.filter(([z]) => !z.source.endsWith("$")), koncowe = reg.filter(([z]) => z.source.endsWith("$"));
  const mapa = new Map(zwykle.map(([z, na]) => [z.source, na]));
  const re = new RegExp([...mapa.keys()].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  k = { re, mapa, koncowe }; SKOMPILOWANE.set(reg, k); return k;
}
/** Zapis wymowy nazwiska (dla syntezatora) wg kraju; kraj nieznany albo Polska — bez zmian. */
export function wymowaNazwiska(nazwisko: string, kraj?: string): string {
  const reg = kraj ? JEZYK[kraj] : undefined; if (!reg || !nazwisko) return nazwisko;
  const duza = nazwisko[0] === nazwisko[0].toUpperCase();
  const { re, mapa, koncowe } = kompiluj(reg);
  let w = nazwisko.toLowerCase();
  // końcówki (np. „-y” → „i”, francuskie nieme „-e/-s/-t”) przed resztą, na oryginalnej pisowni
  let ogon = "";
  for (const [z, na] of koncowe) { const m = z.exec(w); if (m && m.index > 0) { w = w.slice(0, m.index); ogon = na; break; } }
  w = w.replace(re, (x) => mapa.get(x) ?? x) + ogon;
  return duza && w ? w[0].toUpperCase() + w.slice(1) : w;
}
/** Tekst dla głosu: obce nazwiska z wypowiedzi zamienione na zapis wymowy (tylko pełne słowa). */
export function tekstDoWymowy(tekst: string, osoby: readonly { nazwisko: string; kraj?: string }[]): string {
  let t = tekst;
  for (const o of osoby) {
    const w = wymowaNazwiska(o.nazwisko, o.kraj); if (w === o.nazwisko) continue;
    // także formy odmienione („Müllera”): końcówka po nazwisku zostaje
    t = t.replace(new RegExp(`(?<![\\p{L}])${o.nazwisko.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\p{L}{0,3})(?![\\p{L}])`, "gu"), (_, k: string) => w + k);
  }
  return t;
}
/** Kraje ze słownikiem wymowy (tester, README). */
export const KRAJE_WYMOWY = Object.keys(JEZYK);
