// Narzędzia tekstowe generatora kibiców: filtr treści (zasada 40 — na trybunach w grze NIE ma treści wulgarnych, także
// zamaskowanych gwiazdkami/kropkami, obraźliwych, o przemocy, narkotykach, polityce i religii; rasizm, antysemityzm,
// homofobia i nawoływanie do przemocy odrzucane zawsze), maskowanie wulgaryzmów (siatka bezpieczeństwa dla tekstów
// spoza danych), rodzaj gramatyczny klubu, dopełniacz miasta, nazwy barw z kolorów HEX i krótka „trybunowa" nazwa klubu.
// Filtr jest czystym TS (bez DOM) — ten sam w karierze menedżera, karierze zawodnika i w meczach kadr.
import { dopKlubu, narzKlubu } from "../odmiana";
import { przydomek, przydomekGlowny } from "../../data/przydomki";
import type { Klub } from "../types";

// ——— wulgaryzmy ———
const WULGARNE = /(?<![\p{L}])(s?kurw\p{L}*|chuj\p{L}*|huj\p{L}*|\p{L}{0,4}pierd\p{L}*|\p{L}{0,4}jeb\p{L}*|jebi\p{L}*|pizd\p{L}*|cip[aeyiouk]\p{L}*|dziwk\p{L}*|kutas\p{L}*|fiut\p{L}*|dup(?!l)\p{L}*|szmat\p{L}*|gówn\p{L}*|gown\p{L}*|(?:o|po|ze|wy|za|na|ob)?sra[ćcłlnjkm]\p{L}*|kurew\p{L}*|skurwysyn\p{L}*|prostytut\p{L}*)(?![\p{L}])/giu;
// słowo już częściowo zamaskowane w źródle: „ku**y”, „k…wa”, „je..ć”, „k....”, „p….”
const ZAMASKOWANE = /\p{L}[\p{L}]*(?:\*+|…+|\.{2,})[\p{L}*….]*/gu;
const maska = (w: string) => { const litery = [...w].filter((c) => /\p{L}/u.test(c)); const ost = /\p{L}$/u.test(w) ? w[w.length - 1] : ""; return `${litery[0] ?? ""}***${ost && litery.length > 1 ? ost : ""}`; };
/** Wulgaryzmy zawsze maskowane: „kurwa” → „k***a”, „ku**y” → „k***y” (siatka bezpieczeństwa — filtr i tak ich nie wpuszcza). */
export function maskuj(t: string): string {
  return t.replace(ZAMASKOWANE, (w) => {
    if (!w.includes("*") && !/[.…]+\p{L}/u.test(w) && !/^(k|ku|kur|ch|hu|je|jeb|p|pi|pie|pier|sp|spi|wyp|zaj|cw|sz|dz|sk)$/iu.test(w.match(/^\p{L}+/u)?.[0] ?? "")) return w; // zwykły wielokropek („cię...”, „la la la…”)
    return maska(w.replace(/[.…]+$/u, (x) => (x.length >= 2 ? "" : x)));
  }).replace(WULGARNE, (w) => maska(w));
}

// ——— normalizacja do filtra: małe litery, bez polskich znaków, cyfry „leet” w słowach na litery, powtórzone litery skrócone ———
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
/** „KUUURWA”, „ku®wa”, „p1zda”, „Bóg” → postać porównywana z rdzeniami filtra („kurwa”, „pizda”, „bog”). */
export function normalizujDoFiltra(t: string): string {
  return t.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/(?<=\p{L})[013457@$]|[013457@$](?=\p{L})/gu, (c) => LEET[c] ?? c)
    .replace(/(\p{L})\1{2,}/gu, "$1");
}
/** Litery rozstrzelone separatorami („k u r w a”, „k.u.r.w.a”, „j-e-b-a-ć”) sklejone w jedno słowo (tylko ciągi ≥ 3 pojedynczych liter). */
const sklejRozstrzelone = (n: string) => n.replace(/(?<!\p{L})\p{L}(?=[\s.\-_|/])(?:[\s.\-_|/]+\p{L}(?!\p{L})){2,}/gu, (w) => w.replace(/[^\p{L}]/gu, ""));
/** Słowo z gwiazdką, krzyżykiem albo kropkami wewnątrz („ku**a”, „k#rwa”, „je..ć”, „s***”, „p…a”) — w źródłach to zawsze wulgaryzm. */
const MASKA_W_SLOWIE = /\p{L}[*#%]+|[*#%]{2,}\p{L}|\p{L}(?:\.{2,}|…)\p{L}/u;
// rdzenie na postaci znormalizowanej (bez ogonków): w dowolnym miejscu słowa — z przedrostkami i odmianą („wypierdalac”, „najebiemy”)
const WULG_W_SLOWIE = /kurw|kurew|chuj|pierd|jeb|pizd|kutas|cwel|dziwk|gown|skurw|ciul|szmaci|kurd(?:e|el)/u;
// rdzenie od początku słowa (żeby „srebro”, „podupadac”, „cipolla”… nie wpadały)
const WULG_POCZ = /(?<!\p{L})(?:dup(?!l)|cip[aeyiouk]|fiut|szmat|(?:o|po|ze|wy|za|na|ob)?sra[clnjkm]|huj|debil|kretyn|idiot|frajer|pedal|pedzi|ciot|kurde|zjeb|spadaj|ssij|ssac)/u;
/** Wulgaryzm w dowolnej postaci: pełny, zamaskowany gwiazdkami/kropkami, „leet”, rozstrzelony, z przedrostkiem lub w odmianie. */
export const maWulgaryzm = (t: string): boolean => {
  if (!t) return false;
  WULGARNE.lastIndex = 0; const a = WULGARNE.test(t); WULGARNE.lastIndex = 0;
  if (a || MASKA_W_SLOWIE.test(t)) return true;
  const n = normalizujDoFiltra(t), r = sklejRozstrzelone(n);
  return WULG_W_SLOWIE.test(n) || WULG_POCZ.test(n) || (r !== n && (WULG_W_SLOWIE.test(r) || WULG_POCZ.test(r)));
};

// ——— treści niedozwolone (przyśpiewki z danych, które NIE trafiają do gry) ———
const NIEDOZWOLONE: RegExp[] = [
  // rasizm, antysemityzm, ksenofobia, wyzwiska etniczne i regionalne
  /\bżyd|(?<!\p{L})żyd|\bzyd|cygan|murzyn|czarnuch|małp|szwab|rusk|hanys|gorol|ukrai|banderow|ciapat|arab|turas/iu,
  // homofobia i seksizm w roli obelgi
  /pedał|pedal|ciot|\bgej|lesb|zbocz|cwel|homo|dziwk|prostytut|burdel|siostr\p{L}* w|twoja stara|stara \p{L}*\s*$|matk\p{L}* tw/iu,
  // polityka i historia polityczna
  /ubek|ubecj|zomo|milicj|komun|komuch|marszał|śmigły|rydz|józef|josef|stalin|hitler|bolszew|partia|(?<!\p{L})rząd\b|premier|prezydent|sejm|tusk|kaczy|pis\b|po\b.*pis|solidarn|lewac|faszy|nazi|\bss\b|gestapo|wołyń|katyń|smoleńsk/iu,
  // przemoc, ustawki, broń, podpalenia, groźby
  /\bno(?:że|żem|żami|żyk|żownik)|pałk|maczet|kastet|siekier|kos[aąy] w|zabij|zabić|morduj|morder|śmierć|smierc|krew na|krwi umocz|krwaw|(?<!żyłach )płynie krew(?!\s+w)|krew się leje|przelej\p{L}* krew|do krwi|wpierd|wpi\*|wpi\.|utop|spal|podpal|płon|pali się|zgliszcz|do lasu|bijcie|bić się|bitk|bitew|ustawk|zadym|rozrób|po głowie|dopadniemy|w mordę|leję|pohyb|wojn|armia to potęg|(?<!o)broń|zarepet|na strychu|łowcy|pogotowie|wedle rozkazu|wróg|wrog|wrogi|wrogów|nienawi|zemst|zemść|zmiażdż|zgniecie|zdepcz|rozwal|rozniesiem|łomot|wpieprz|piekł|piekło|terror|hooligan|chulig/iu,
  // policja i służby jako cel (każda wzmianka — na trybunie w grze o policji się nie śpiewa)
  /polic|psiarni|psiarz|smerf|(?<!\p{L})psy(?!\p{L})|mundurow|hwdp|jp\s*100|\bjp\b/iu,
];
// narkotyki i upijanie się (na postaci znormalizowanej)
const NARKOTYKI = /(?<!\p{L})(?:joint|jointa|jointy|blant|lufk|skret[ay]?(?!\p{L})|marihuan|haszysz|hasz(?!\p{L})|kokain|amfetamin|amf[aey](?!\p{L})|heroin|mefedron|dopalacz|cpa[cjlmn]|cpun|narkot|dragi|dragow|trawk[aei]|ziol[oa](?!\p{L})|zielsk|ecstasy|extasy|lsd(?!\p{L}))/u;
const UPIJANIE = /wódk|wód[aęy](?!\p{L})|gorzał|chla[ćcjlł]|nachla|schla|najeb|pijan|bimber|spirytus|denaturat|nawalen|zalan[iy] w trupa|flaszk|półlitr/iu;
// religia (na postaci znormalizowanej — „Bóg”, „Boże”, „Maryja”, „alleluja”, „święta wojna”, „modlić się”…)
const RELIGIA = /(?<!\p{L})(?:bog|boga|bogu|bogiem|bogow|bozk\p{L}*|boz[eyaą]|bozego|bozej|bozym|bosk\p{L}*|bostw\p{L}*|jezus\p{L}*|chryst\p{L}*|maryj\p{L}*|madonn\p{L}*|allel\p{L}*|alel\p{L}*|amen|modl(?!nic)\p{L}*|pacierz\p{L}*|kosci[oe]l\p{L}*|papiez\p{L}*|papiesk\p{L}*|ksiad\p{L}*|ksiez\p{L}*|biskup\p{L}*|zakonn\p{L}*|aniol\p{L}*|aniel\p{L}*|diab[e]?l\p{L}*|szatan\p{L}*|apostol\p{L}*|zbawi\p{L}*|zbawc\p{L}*|blogoslaw\p{L}*|kaplic\p{L}*|parafi\p{L}*|mesjasz\p{L}*|swiatyn\p{L}*|grzeszn\p{L}*|niebios\p{L}*|swiet(?:y|ego|emu|ym|ych|ymi|a|ej|e)|krucjat\p{L}*|wiary swietej)(?!\p{L})/u;
const NIEPELNE = /(\.\.\.|…)\s*$/u; // urwane w źródle fragmenty („Lechia to...”) — nie śpiewa się połowy zwrotki
/** Powód odrzucenia TREŚCI (zasada 40) albo null, gdy treść dozwolona. Kategorie: wulgaryzm, obelga/dyskryminacja/polityka/przemoc/policja, narkotyki, alkohol, religia. */
export function powodOdrzucenia(t: string): "wulgaryzm" | "tresc" | "narkotyki" | "alkohol" | "religia" | null {
  if (!t) return null;
  if (maWulgaryzm(t)) return "wulgaryzm";
  const n = normalizujDoFiltra(t), r = sklejRozstrzelone(n), ts = sklejRozstrzelone(t); // „p o l i c j a” → „policja”
  if (NIEDOZWOLONE.some((x) => x.test(t) || x.test(ts))) return "tresc";
  if (NARKOTYKI.test(n) || NARKOTYKI.test(r)) return "narkotyki";
  if (UPIJANIE.test(t) || UPIJANIE.test(ts)) return "alkohol";
  if (RELIGIA.test(n) || RELIGIA.test(r)) return "religia";
  return null;
}
/** Czy TREŚĆ tekstu jest zgodna z zasadą 40 (bez względu na formę — do czyszczenia danych i napisów na flagach/gadżetach). */
export const trescDozwolona = (t: string): boolean => powodOdrzucenia(t) === null;
/** Czy tekst z danych może trafić na trybunę w grze: treść (zasada 40) + forma (bez urwanych zwrotek i opisów w nawiasach). */
export function dozwolony(t: string): boolean {
  if (!t || t.length < 6) return false;
  if (NIEPELNE.test(t.trim()) && t.length < 60 && !t.includes("!")) return false;
  if (/\((?!bis\))[^)]*\)/iu.test(t)) return false; // opisy w nawiasach („bluzgi Lecha w Warszawie”)
  return trescDozwolona(t);
}

// ——— rodzaj gramatyczny klubu (do „ukochany/ukochana/ukochane/ukochani”) ———
export type Rodzaj = "m" | "z" | "n" | "mn";
const NIEODMIENNE = /^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|UKS|GLKS|MLKS|KKS|RKS|OKS|BKS|WKS|AKS|CKS|PKS|SKP|AP|ULKS|GTS|MKP|MGKS|RTS|ZKS)$/;
/** Krótka nazwa z trybun: „Wisła”, „Arka”, „Stomil”; dla „GKS Tychy” — „GKS”. */
export function krotka(k: Pick<Klub, "nazwa" | "miasto">): string {
  const sl = k.nazwa.replace(/\s+(II|III|IV)$/, "").split(/\s+/);
  const rdzen = sl.find((w) => w.length > 2 && !NIEODMIENNE.test(w) && !/^\d/.test(w) && !k.miasto.split(/[\s-]+/).includes(w));
  if (rdzen) return rdzen.replace(/[„”"]/g, "");
  const skrot = sl.find((w) => NIEODMIENNE.test(w));
  return skrot ?? k.miasto;
}
export function rodzajNazwy(n: string): Rodzaj {
  if (NIEODMIENNE.test(n) || /^[A-ZŁŚŻ]{2,}$/.test(n)) return "m"; // „GKS gra”, „ten GKS”
  if (/(i|y)$/.test(n) && /(ni|cy|rzy|ci|li|si|ki|gi|dzy)$/.test(n)) return "mn"; // Czarni, Błękitni, Zieloni, Górale?
  if (/(ie|e|o)$/.test(n)) return "n"; // Zagłębie, Podbeskidzie, Pogórze
  if (/a$/.test(n)) return "z"; // Wisła, Arka, Legia
  if (/ń$/.test(n) && /Pogoń|Toruń/.test(n)) return "z"; // Pogoń
  if (/(Stal|Sól|Odrzańska|Iskra)$/.test(n)) return "z";
  return "m";
}
/** Forma przymiotnika/czasownika wg rodzaju: f(rodzaj, "ukochany", "ukochana", "ukochane", "ukochani"). */
export const wg = (r: Rodzaj, m: string, z: string, n: string, mn: string) => (r === "m" ? m : r === "z" ? z : r === "n" ? n : mn);

// ——— miasto w dopełniaczu (tylko pewne wzorce; inaczej null — szablon z dopełniaczem jest wtedy pomijany) ———
const MIASTA_D: Record<string, string> = {
  Warszawa: "Warszawy", Kraków: "Krakowa", Łódź: "Łodzi", Wrocław: "Wrocławia", Poznań: "Poznania", Gdańsk: "Gdańska", Szczecin: "Szczecina", Bydgoszcz: "Bydgoszczy",
  Lublin: "Lublina", Białystok: "Białegostoku", Katowice: "Katowic", Gdynia: "Gdyni", Częstochowa: "Częstochowy", Radom: "Radomia", Toruń: "Torunia", Kielce: "Kielc",
  Rzeszów: "Rzeszowa", Gliwice: "Gliwic", Zabrze: "Zabrza", Olsztyn: "Olsztyna", Bytom: "Bytomia", Opole: "Opola", Tychy: "Tychów", Płock: "Płocka", Elbląg: "Elbląga",
  Wałbrzych: "Wałbrzycha", Tarnów: "Tarnowa", Chorzów: "Chorzowa", Koszalin: "Koszalina", Kalisz: "Kalisza", Legnica: "Legnicy", Grudziądz: "Grudziądza", Słupsk: "Słupska",
  Jaworzno: "Jaworzna", Głogów: "Głogowa", Łomża: "Łomży", Suwałki: "Suwałk", Lubin: "Lubina", Sosnowiec: "Sosnowca", Rybnik: "Rybnika", Mielec: "Mielca", Stalowa: "Stalowej",
  "Nowy Sącz": "Nowego Sącza", "Zielona Góra": "Zielonej Góry", "Gorzów Wielkopolski": "Gorzowa", "Bielsko-Biała": "Bielska-Białej", "Jelenia Góra": "Jeleniej Góry",
  "Ostrowiec Świętokrzyski": "Ostrowca", "Stalowa Wola": "Stalowej Woli", "Ruda Śląska": "Rudy Śląskiej", "Wodzisław Śląski": "Wodzisławia", "Kędzierzyn-Koźle": "Kędzierzyna-Koźla",
  "Dąbrowa Górnicza": "Dąbrowy Górniczej", "Nowa Huta": "Nowej Huty", "Biała Podlaska": "Białej Podlaskiej", "Piotrków Trybunalski": "Piotrkowa", "Starogard Gdański": "Starogardu",
  Niepołomice: "Niepołomic", Puławy: "Puław", Siedlce: "Siedlec", Ełk: "Ełku", Iława: "Iławy", Nysa: "Nysy", Kluczbork: "Kluczborka", Chełm: "Chełma", Zamość: "Zamościa",
  Przemyśl: "Przemyśla", Krosno: "Krosna", Sanok: "Sanoka", Jasło: "Jasła", Dębica: "Dębicy", Wadowice: "Wadowic", Myślenice: "Myślenic", Bochnia: "Bochni", Limanowa: "Limanowej",
  Gorlice: "Gorlic", Zakopane: "Zakopanego", Oświęcim: "Oświęcimia", Chrzanów: "Chrzanowa", Olkusz: "Olkusza", Brzesko: "Brzeska", Świdnica: "Świdnicy", Kłodzko: "Kłodzka",
  Włocławek: "Włocławka", Inowrocław: "Inowrocławia", Gniezno: "Gniezna", Konin: "Konina", Leszno: "Leszna", Piła: "Piły", Ostrów: "Ostrowa", Lębork: "Lęborka", Wejherowo: "Wejherowa",
  Kołobrzeg: "Kołobrzegu", Świnoujście: "Świnoujścia", Stargard: "Stargardu", Police: "Polic", Kutno: "Kutna", Bełchatów: "Bełchatowa", Pabianice: "Pabianic", Zgierz: "Zgierza",
  Sieradz: "Sieradza", Skierniewice: "Skierniewic", Ostrołęka: "Ostrołęki", Ciechanów: "Ciechanowa", Pruszków: "Pruszkowa", Legionowo: "Legionowa", Grodzisk: "Grodziska",
};
export function dopMiasta(m: string): string | null {
  if (MIASTA_D[m]) return MIASTA_D[m];
  if (/\s|-/.test(m)) { // wielowyrazowe: tylko gdy każda część ma pewny wzorzec
    const cz = m.split(/(\s|-)/); const out = cz.map((c) => (/^(\s|-)$/.test(c) ? c : dop1(c)));
    if (out.some((x) => x == null)) return null;
    // przymiotnik przed rzeczownikiem („Nowy Targ”) — nie umiemy pewnie; „Ruda Śląska” w słowniku
    if (/^(Nowy|Nowa|Nowe|Stary|Stara|Stare|Wielki|Wielka|Mały|Mała|Biały|Biała|Czarny|Czarna|Zielona|Złota|Górny|Dolny)$/.test(cz[0])) return null;
    return null;
  }
  return dop1(m);
}
function dop1(w: string): string | null {
  if (/ów$/.test(w)) return w.slice(0, -2) + "owa";            // Tarnów → Tarnowa
  if (/(ice|yce)$/.test(w)) return w.slice(0, -1);               // Gliwice → Gliwic
  if (/(sk|ck|źk)$/.test(w)) return w + "a";                     // Gdańsk → Gdańska
  if (/(tyn|cin|nin|lin)$/.test(w)) return w + "a";              // Olsztyn, Szczecin, Konin, Lublin
  if (/(zno|sło|sko|wno)$/.test(w)) return w.slice(0, -1) + "a"; // Gniezno → Gniezna, Krosno → Krosna
  if (/[^i]a$/.test(w) && !/(owa|ewa|ska|cka|zka|na|ma|ia|ja)$/.test(w)) { // rzeczowniki żeńskie: Nysa, Iława, Piła, Dukla
    const r = w.slice(0, -1);
    return /[kg]$/.test(r) || /l$/.test(r) ? r + "i" : r + "y";
  }
  return null;
}

// ——— barwy ———
const PALETA: [string, number, number, number, string, string][] = [
  // nazwa-przedrostek, r, g, b, przymiotnik (l.mn. „barwy …e”), forma mianownika („biel”)
  ["biało", 245, 245, 245, "białe", "biel"], ["czarno", 15, 15, 15, "czarne", "czerń"], ["czerwono", 210, 25, 35, "czerwone", "czerwień"],
  ["niebiesko", 30, 90, 200, "niebieskie", "błękit"], ["granatowo", 20, 30, 90, "granatowe", "granat"], ["błękitno", 110, 175, 235, "błękitne", "błękit"],
  ["zielono", 20, 140, 60, "zielone", "zieleń"], ["zielono", 20, 75, 45, "zielone", "zieleń"], ["żółto", 250, 215, 20, "żółte", "żółć"], ["pomarańczowo", 245, 130, 25, "pomarańczowe", "pomarańcz"],
  ["bordowo", 120, 20, 40, "bordowe", "bordo"], ["fioletowo", 110, 40, 140, "fioletowe", "fiolet"], ["szaro", 140, 140, 140, "szare", "szarość"],
  ["złoto", 200, 160, 50, "złote", "złoto"], ["brązowo", 120, 75, 35, "brązowe", "brąz"], ["różowo", 235, 120, 170, "różowe", "róż"],
];
function kolor(hex: string): typeof PALETA[number] {
  const h = hex.replace("#", ""); const p = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  const r = parseInt(p.slice(0, 2), 16), g = parseInt(p.slice(2, 4), 16), b = parseInt(p.slice(4, 6), 16);
  let best = PALETA[0], d0 = Infinity;
  for (const x of PALETA) { const d = (x[1] - r) ** 2 * 0.3 + (x[2] - g) ** 2 * 0.59 + (x[3] - b) ** 2 * 0.11; if (d < d0) { d0 = d; best = x; } }
  return best;
}
/** „biało-niebieskie” z pary kolorów HEX. */
export function nazwaBarw(kol: [string, string] | string[]): string {
  const a = kolor(kol[0]), b = kolor(kol[1] ?? kol[0]);
  if (a[0] === b[0]) return a[4];
  return `${a[0]}-${b[4]}`;
}
export const nazwaKoloru = (hex: string) => kolor(hex)[4];
/** Przymiotnik w rodzaju męskim l.poj. („złoty dym”). */
export const kolorM = (hex: string) => { const a = kolor(hex)[4]; return a.endsWith("kie") ? a.slice(0, -1) : a.slice(0, -1) + "y"; };
/** „w bordowo-złotych barwach” — miejscownik l.mn. */
export function barwyMsc(kol: string[]): string {
  const a = kolor(kol[0]), b = kolor(kol[1] ?? kol[0]);
  const msc = (adj: string) => (adj.endsWith("kie") ? adj.slice(0, -1) + "ch" : adj.slice(0, -1) + "ych");
  return a[0] === b[0] ? msc(a[4]) : `${a[0]}-${msc(b[4])}`;
}
/** Liczebnik w narzędniku (do 10 słownie): „dwoma busami”. */
export function liczNarz(n: number): string { return (["", "jednym", "dwoma", "trzema", "czterema", "pięcioma", "sześcioma", "siedmioma", "ośmioma", "dziewięcioma", "dziesięcioma"])[n] ?? String(n); }

// ——— inne ———
export const duza = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
export const D = (k: Klub) => dopKlubu(k.nazwa);
export const N = (k: Klub) => narzKlubu(k.nazwa);
export const przydomekKlubu = (k: Klub) => k.tozsamosc?.przydomek ?? przydomekGlowny(przydomek(k.nazwa)); // jeden przydomek do haseł i opraw
/** Liczebnik z rzeczownikiem: 1 kibic, 3 kibiców? — tu tylko formy dla „lat”: 1 rok, 2–4 lata, 5+ lat. */
export function lat(n: number): string { const j = n % 10, d = n % 100; return n === 1 ? "rok" : j >= 2 && j <= 4 && (d < 12 || d > 14) ? "lata" : "lat"; }
export function lp(n: number, f1: string, f2: string, f5: string): string { const a = Math.abs(n), j = a % 10, d = a % 100; return a === 1 ? f1 : j >= 2 && j <= 4 && (d < 12 || d > 14) ? f2 : f5; }
/** Rzymskie dla rocznic („L lat”) — rzadko, dla ozdoby. */
export function rzymskie(n: number): string { const t: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let o = ""; for (const [v, s] of t) while (n >= v) { o += s; n -= v; } return o; }
export const czysc = (t: string) => t.replace(/\s+/g, " ").replace(/\s([!?.,:;])/g, "$1").trim();
