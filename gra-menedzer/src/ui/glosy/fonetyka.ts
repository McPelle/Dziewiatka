// Fonetyzacja polszczyzny dla neuronowych głosów gry (VITS/Piper): tekst → fonemy IPA w konwencji, na której modele
// były trenowane (espeak-ng „pl”), → identyfikatory fonemów. Własna implementacja reguł (bez espeak-ng w WASM:
// mniejsza paczka, brak zależności GPL), skalibrowana na ~9 tys. słów z danych gry (scripts/glosy/tester.fonetyka.ts).
//
// Reguły: dwuznaki (ch, cz, sz, rz, dz, dż, dź), zmiękczenia (ci/si/zi/ni/dzi + samogłoska), „i” niezgłoskotwórcze
// (Cj / Cʲ jak w espeak), samogłoski nosowe (ą/ę → ɔm/ɔn/ɔŋ/ɔɲ przed zwartymi, ɔ̃ przed szczelinowymi, ę na końcu → ɛ),
// n przed k/g → ŋ, udźwięcznienie/ubezdźwięcznienie wsteczne (także przez granicę wyrazów), postępowe
// ubezdźwięcznienie w/rz po bezdźwięcznej (kwiat → kfʲat, przy → pʃɨ), ubezdźwięcznienie wygłosowe, przyimki
// jednoliterowe (w, z) sklejone z wyrazem, akcent na przedostatniej (wyjątki: -liśmy/-yka…), akcent poboczny
// w wyrazach 4+ sylabowych, nieakcentowane słowa funkcyjne, „nie” + jednosylabowy czasownik.
import { normalizujTekst } from "./normalizacja";
import { KLASTRY, MAPA_FONEMOW } from "./mapaFonemow";

/** Cechy wymowy regionalnej (generator głosów: akcent osoby). */
export interface OpcjeWymowy {
  /** fonetyka międzywyrazowa krakowsko-poznańska: „brat ojca” → [brad ojca] (udźwięcznienie przed samogłoską/sonorną) */ sandhi?: boolean;
  /** mazurzenie (gwary podhalańskie, mazowieckie, część małopolskich): sz→s, ż/rz→z, cz→c, dż→dz */ mazurzenie?: boolean;
  /** akcent inicjalny (gwary podhalańskie): na pierwszej sylabie */ akcentInicjalny?: boolean;
}

type Typ = "V" | "S" | "O"; // samogłoska, sonorna (m n ɲ ŋ l r j w), obstruent (zwarta/szczelinowa/zwartoszczelinowa)
interface Gl { f: string; t: Typ; dz?: boolean; nos?: "ɔ" | "ɛ"; rz?: boolean; wz?: boolean; twardeDz?: boolean }

const DZW: Record<string, string> = { p: "b", t: "d", k: "ɡ", f: "v", s: "z", ʃ: "ʒ", ɕ: "ʑ", x: "ɣ", ts: "dʑ", tʃ: "dʒ", tɕ: "dʑ", "kʲ": "ɡʲ", "pʲ": "bʲ", "fʲ": "vʲ", "ʃʲ": "ʒʲ", "tʃʲ": "dʒʲ" };
const BEZ: Record<string, string> = {};
for (const [a, b] of Object.entries(DZW)) if (!BEZ[b]) BEZ[b] = a;
BEZ["dʑ"] = "tɕ"; BEZ["dz"] = "ts"; BEZ["vʲ"] = "fʲ"; BEZ["ɡʲ"] = "kʲ"; BEZ["bʲ"] = "pʲ"; BEZ["dʲ"] = "tʲ"; BEZ["ʒʲ"] = "ʃʲ"; BEZ["dʒʲ"] = "tʃʲ";
DZW["tʲ"] = "dʲ";
const dzwieczna = (f: string) => f in BEZ;
const OBS = (f: string) => f in BEZ || f in DZW;

const SAM = "aeiouyóąę";
// „i” niezgłoskotwórcze po spółgłosce przed samogłoską — jak w espeak-ng: Cj albo Cʲ
const I_J: Record<string, string> = { b: "bj", f: "fj", l: "lj", r: "rj", t: "tj", d: "dj", h: "xj", ch: "hj", v: "vj" };
const I_MIEKKIE: Record<string, string> = { p: "pʲ", w: "vʲ", m: "mʲ", k: "kʲ", g: "ɡʲ", "ł": "wʲ", sz: "ʃʲ", cz: "tʃʲ", "ż": "ʒʲ", j: "jʲ", n: "ɲʲ" };
// zapożyczenia z „-ia/-ią/-ię/-ii/-io” na końcu wyrazu (Legia, Olimpia, Lechia, Tarnovia): zawsze Cj
const I_J_KONCOWE: Record<string, string> = { p: "p", w: "v", m: "m", k: "k", g: "ɡ" };
// spółgłoska + „i” zgłoskotwórcze
const I_SYL: Record<string, string> = { b: "bʲ", g: "ɡʲ", t: "tʲ", d: "dʲ", h: "ç", ch: "ç", n: "ɲ" };
const PROSTE: Record<string, [string, Typ]> = {
  b: ["b", "O"], p: ["p", "O"], d: ["d", "O"], t: ["t", "O"], g: ["ɡ", "O"], k: ["k", "O"], f: ["f", "O"], w: ["v", "O"], v: ["v", "O"],
  "ł": ["w", "S"], l: ["l", "S"], r: ["r", "S"], m: ["m", "S"], n: ["n", "S"], s: ["s", "O"], z: ["z", "O"], "ż": ["ʒ", "O"], "ź": ["ʑ", "O"],
  "ś": ["ɕ", "O"], "ć": ["tɕ", "O"], "ń": ["ɲ", "S"], c: ["ts", "O"], h: ["x", "O"], j: ["j", "S"], q: ["k", "O"],
};
const SAMOG: Record<string, string> = { a: "a", e: "ɛ", o: "ɔ", u: "u", "ó": "u", y: "ɨ", i: "i" };

/** Polska pisownia jednego wyrazu (małe litery) → głoski. */
function gloski(w: string): Gl[] {
  const out: Gl[] = [];
  const sam = (c: string | undefined) => !!c && SAM.includes(c);
  let i = 0;
  const pushK = (f: string, t: Typ, x: Partial<Gl> = {}) => out.push({ f, t, ...x });
  while (i < w.length) {
    const c = w[i], d2 = w.slice(i, i + 2), d3 = w.slice(i, i + 3);
    // samogłoski
    if (sam(c)) {
      if (c === "ą") { out.push({ f: "ɔ", t: "V", nos: "ɔ" }); i++; continue; }
      if (c === "ę") { out.push({ f: "ɛ", t: "V", nos: "ɛ" }); i++; continue; }
      // au/eu → aw/ɛw (auto, Europa); wyjątki: na-uka, mu-zeum
      if ((c === "a" || c === "e") && w[i + 1] === "u" && !(c === "a" && /^nau/.test(w.slice(Math.max(0, i - 1)))) && !(c === "e" && w.slice(i + 2) === "m")) {
        out.push({ f: SAMOG[c], t: "V" }); out.push({ f: "w", t: "S" }); i += 2; continue;
      }
      out.push({ f: SAMOG[c], t: "V" }); i++; continue;
    }
    // dwuznaki i zmiękczenia
    let g = c, dl = 1;
    if (d3 === "dzi") { g = "dzi"; dl = 3; }
    else if (d2 === "ch" || d2 === "cz" || d2 === "sz" || d2 === "dż" || d2 === "dź" || d2 === "dz") { g = d2; dl = 2; }
    else if (d2 === "rz" && w[i + 2] !== "i") { g = "rz"; dl = 2; }
    else if (c === "x") { pushK("k", "O"); pushK("s", "O"); i++; continue; }
    else if (c === "c" && (w[i + 1] === "r" || w[i + 1] === "t" || (i === 0 && /^con[ckst]/.test(w)))) { pushK("k", "O"); i++; continue; } // Cracovia, Victoria, Concordia
    const po = w[i + dl], po2 = w[i + dl + 1];
    // ci/si/zi/ni/dzi
    if (g === "dzi" || ((g === "c" || g === "s" || g === "z" || g === "n") && po === "i")) {
      const mi: Record<string, [string, Typ]> = { c: ["tɕ", "O"], s: ["ɕ", "O"], z: ["ʑ", "O"], n: ["ɲ", "S"], dzi: ["dʑ", "O"] };
      const [f, t] = mi[g];
      const skok = g === "dzi" ? 3 : 2;
      pushK(sam(w[i + skok]) && g === "n" ? "ɲʲ" : f, t);
      if (!sam(w[i + skok])) out.push({ f: "i", t: "V" }); // przed spółgłoską/na końcu „i” jest samogłoską (cisza, siwy, dzik)
      i += skok; continue;
    }
    if (po === "i" && sam(po2)) {
      // spółgłoska + i + samogłoska: Cj albo Cʲ (konwencja espeak-ng)
      const koncowe = /^(a|ą|ę|i|o|om|ach|ami)$/.test(w.slice(i + dl + 1)) && i > 0;
      if (koncowe && I_J_KONCOWE[g]) { pushK(I_J_KONCOWE[g], g === "m" ? "S" : "O", { wz: g === "w" }); pushK("j", "S"); i += dl + 1; continue; }
      if (I_J[g]) { pushK(g === "ch" ? "h" : g === "h" ? "x" : PROSTE[g][0], g === "l" || g === "r" ? "S" : "O"); pushK("j", "S"); i += dl + 1; continue; }
      if (g === "m" && i > 0) { pushK("m", "S"); pushK("j", "S"); i += dl + 1; continue; } // Kamień, Sandomierz: mj; na początku: mʲ (miasto)
      const mm = I_MIEKKIE[g];
      if (mm) { pushK(mm, g === "ł" || g === "j" || g === "n" ? "S" : "O", { wz: g === "w" }); i += dl + 1; continue; }
    }
    if (po === "i" && I_SYL[g] && g !== "n") { pushK(I_SYL[g], "O"); i += dl; continue; }
    switch (g) {
      case "ch": pushK("x", "O"); break;
      case "cz": pushK("tʃ", "O"); break;
      case "sz": pushK("ʃ", "O"); break;
      case "rz": pushK("ʒ", "O", { rz: true }); break;
      case "dż": pushK("dʒ", "O"); break;
      case "dź": pushK("dʑ", "O"); break;
      case "dz": pushK("dʑ", "O", { twardeDz: true }); break; // espeak-ng „pl” zapisuje dz jako dʑ — model uczył się tej konwencji
      case "n": pushK(/^(k|g|ch)/.test(w.slice(i + 1)) && !/^(ki|gi)[aeouóąę]/.test(w.slice(i + 1)) ? "ŋ" : "n", "S"); break; // bank, ręka → ŋ
      default: { const p = PROSTE[g]; if (p) pushK(p[0], p[1], { wz: g === "w" || g === "v" }); }
    }
    i += dl;
  }
  return out;
}

/** Samogłoski nosowe zależnie od następnej głoski. */
function nosowe(g: Gl[]): Gl[] {
  const out: Gl[] = [];
  for (let k = 0; k < g.length; k++) {
    const u = g[k];
    if (!u.nos) { out.push(u); continue; }
    const n = g[k + 1];
    if (!n) { out.push({ f: u.nos === "ɔ" ? "ɔ̃" : "ɛ", t: "V" }); continue; }
    const f = n.f;
    let rez: string | null = null; let tilda = false;
    if (/^[pb]/.test(f)) rez = "m";
    else if (/^(t|d|ts|tʃ|dʒ)/.test(f) && !(f === "dʑ" && !n.twardeDz) && f !== "tɕ") rez = "n";
    else if (f === "tɕ" || f === "dʑ" || f === "ɕ") rez = "ɲ";
    else if (/^[kɡ]/.test(f)) rez = "ŋ";
    else if (f === "l" || f === "w" || f === "wʲ") rez = null;
    else tilda = true;
    out.push({ f: u.f + (tilda ? "̃" : ""), t: "V" });
    if (rez) out.push({ f: rez, t: "S" });
  }
  return out;
}

const SLOWA_BEZ_AKCENTU = new Set(["na", "do", "i", "a", "o", "u", "się", "sie", "to", "jest", "przy", "nie", "dla", "ten", "od", "nad", "pod", "czy", "mi", "ci", "go", "mu", "ze", "we", "po", "za", "przez", "bez", "jak", "by", "że", "ją", "je", "tej", "tym", "też", "już", "tak", "co", "kto", "im", "ich", "jej", "mnie", "się"]);
// Część z listy espeak akcentuje (przez, bez, że, już, tak, co, kto, jak…) — te zostawiamy z akcentem:
for (const w of ["przez", "bez", "że", "już", "tak", "co", "kto", "jak", "by", "ją", "je", "tej", "tym", "też"]) SLOWA_BEZ_AKCENTU.delete(w);
SLOWA_BEZ_AKCENTU.add("ja");
const POBOCZNE = new Set(["ale", "oraz", "między", "albo", "jeszcze"]);
const CZASOWNIKI_NIE = new Set(["wiem", "wie", "ma", "mam", "masz", "dam", "da", "był", "chciał", "mógł", "szedł", "wszedł", "grał", "gra", "chcę", "zna", "znam", "dał", "wziął", "brał", "jadł", "spał", "trzeba"]);

/** Indeks sylaby akcentowanej (od 0) dla wyrazu o n sylabach. */
function sylabaAkcentu(w: string, n: number): number {
  if (n <= 1) return 0;
  if (n >= 3 && /(liśmy|liście|łyśmy|łyście|libyśmy)$/.test(w)) return n - 3;
  if (n >= 4 && /(łbym|łabym|łbyś|łabyś|łby|łaby|łoby|liby|łyby)$/.test(w)) return n - 3;
  if (n >= 3 && /(tyka|mika|chnika|ryka|zyka)$/.test(w) && !/(ryzyka|języka)$/.test(w)) return n - 3; // matematyka, ceramika, technika, Ameryka
  return n - 2;
}

interface Wyraz { tekst: string; g: Gl[]; znak?: string; bezAkcentu?: boolean }

/** Ubezdźwięcznienie/udźwięcznienie w obrębie frazy (aż do znaku interpunkcyjnego). */
function dzwiecznosc(fraza: Wyraz[], sandhi = false) {
  // 1) postępowe: w / rz po bezdźwięcznej w obrębie wyrazu → f / ʃ
  for (const w of fraza) for (let k = 1; k < w.g.length; k++) {
    const u = w.g[k], p = w.g[k - 1];
    const pp = p.f === "r" && k > 1 ? w.g[k - 2] : p; // trwa → trfa
    if ((u.wz || u.rz) && OBS(pp.f) && !dzwieczna(pp.f)) u.f = BEZ[u.f] ?? u.f;
  }
  // 2) wsteczne (od końca frazy), także przez granicę wyrazu; w (v) przezroczyste wewnątrz wyrazu
  let stan: "d" | "b" | null = null; // dźwięczność następnego obstruenta
  for (let wi = fraza.length - 1; wi >= 0; wi--) {
    const g = fraza[wi].g;
    const koniecFrazy = wi === fraza.length - 1 || !!fraza[wi].znak;
    if (koniecFrazy) stan = null;
    // krakowsko-poznańskie: wygłos przed samogłoską/sonorną następnego wyrazu — dźwięczny
    else if (sandhi && stan === null && fraza[wi + 1]?.g[0] && !OBS(fraza[wi + 1].g[0].f)) stan = "d";
    for (let k = g.length - 1; k >= 0; k--) {
      const u = g[k];
      if (!OBS(u.f)) { stan = null; continue; }
      const wyglos = k === g.length - 1;
      const bezdz = (x: Gl) => (x.twardeDz && x.f === "dʑ" ? "ts" : BEZ[x.f] ?? x.f);
      if (stan === null) { if (wyglos) u.f = bezdz(u); }
      else if (stan === "d") { if (!u.wz || !wyglos) u.f = DZW[u.f] ?? u.f; }
      else u.f = bezdz(u);
      // w (v) w środku wyrazu nie udźwięcznia poprzedzającej (obwód, odwaga), ale na początku wyrazu tak (espeak: „Śląsk Wrocław”)
      if (u.wz && dzwieczna(u.f) && k > 0) continue;
      stan = dzwieczna(u.f) ? "d" : "b";
    }
  }
}

/** Fonemy (ciąg IPA jak z espeak-ng) dla jednego zdania już znormalizowanego (same słowa i interpunkcja). */
export function fonemyZdania(zdanie: string, op: OpcjeWymowy = {}): string {
  let tekst = zdanie.toLowerCase().replace(/pierwsz/g, "piersz");
  if (op.mazurzenie) tekst = tekst.replace(/dż/g, "dz").replace(/sz/g, "s").replace(/cz/g, "c").replace(/rz/g, "z").replace(/ż/g, "z");
  const tokeny = tekst.match(/[a-ząćęłńóśźżqvx]+|[,.!?;:]/g) ?? [];
  const wyrazy: Wyraz[] = [];
  for (let k = 0; k < tokeny.length; k++) {
    const t = tokeny[k];
    if (/^[,.!?;:]$/.test(t)) { if (wyrazy.length) wyrazy[wyrazy.length - 1].znak = (wyrazy[wyrazy.length - 1].znak ?? "") + t; continue; }
    wyrazy.push({ tekst: t, g: nosowe(gloski(t)) });
  }
  // przyimki jednoliterowe w/z (i „nie” przed jednosylabowym) — sklejone z następnym wyrazem
  const scal: Wyraz[] = [];
  for (let k = 0; k < wyrazy.length; k++) {
    const w = wyrazy[k], n = wyrazy[k + 1];
    if ((w.tekst === "w" || w.tekst === "z") && n && !w.znak) { scal.push({ tekst: w.tekst + "\u0002" + n.tekst, g: [...w.g, { f: " ", t: "S" }, ...n.g], znak: n.znak }); k++; continue; }
    scal.push(w);
  }
  dzwiecznoscZPrzerwami(scal, !!op.sandhi);
  const czesci: string[] = [];
  for (let k = 0; k < scal.length; k++) {
    const w = scal[k];
    const slowo = w.tekst.split("\u0002").pop() ?? w.tekst;
    const g = w.g;
    const v = g.map((u, i) => (u.t === "V" ? i : -1)).filter((i) => i >= 0);
    let s = "";
    const n = v.length;
    const nast = scal[k + 1];
    const nieJedno = slowo === "nie" && !w.znak && !!nast && CZASOWNIKI_NIE.has(nast.tekst) && nast.g.filter((u) => u.t === "V").length === 1;
    const akcent = op.akcentInicjalny && n > 1 && !SLOWA_BEZ_AKCENTU.has(slowo) ? 0 : n === 0 || (SLOWA_BEZ_AKCENTU.has(slowo) && !nieJedno && !((slowo === "go" || slowo === "jest") && w.znak)) || POBOCZNE.has(slowo) ? -1 : sylabaAkcentu(slowo, n);
    if (POBOCZNE.has(slowo)) s += "";
    const pob = (j: number) => n >= 4 && akcent > 1 && j % 2 === 0 && j <= akcent - 2; // akcent poboczny: 1., 3.… sylaba
    for (let i = 0; i < g.length; i++) {
      const j = v.indexOf(i);
      if (j >= 0 && j === akcent) s += "ˈ"; else if (j >= 0 && (pob(j) || (j === 0 && POBOCZNE.has(slowo)))) s += "ˌ";
      s += g[i].f;
    }
    if (nieJedno && nast) {
      // „nie wiem” → jedno słowo fonetyczne, akcent na „nie”
      const g2 = nast.g; let s2 = ""; for (const u of g2) s2 += u.f;
      s += s2; czesci.push(s + (nast.znak ? nast.znak : "")); k++; continue;
    }
    // przyimek „w” przed dźwięczną espeak zapisuje jako „w” (model tak się uczył)
    czesci.push((s + (w.znak ?? "")).replace(/^v (?=[bdɡvzʒʑmnɲlrjwaɛiɔuɨ]|dʑ|dʒ)/, "w "));
  }
  return czesci.join(" ").replace(/([,;:]) ?/g, "$1 ").replace(/\s+/g, " ").trim();
}
function dzwiecznoscZPrzerwami(fraza: Wyraz[], sandhi: boolean) {
  // spacja wewnątrz sklejonego „w Krakowie” — pomiń ją w regułach, a potem przywróć
  for (const w of fraza) w.g = w.g.filter((u) => u.f !== " ").map((u) => u);
  dzwiecznosc(fraza, sandhi);
  for (const w of fraza) if (w.tekst.includes("\u0002")) {
    const p = w.tekst.split("\u0002")[0].length; // w/z to jedna głoska
    w.g.splice(p, 0, { f: " ", t: "S" });
  }
}

/** Zdania tekstu (po normalizacji) — każde syntetyzowane osobno (szybszy start mowy, naturalne pauzy). */
export function zdaniaTekstu(tekst: string): string[] {
  const t = normalizujTekst(tekst);
  const z = t.match(/[^.!?…]+[.!?…]*/g) ?? [];
  return z.map((x) => x.replace(/…/g, ".").trim()).filter((x) => /[a-ząćęłńóśźż]/i.test(x));
}

/** Identyfikatory dla modelu: ^ _ (fonem _)* $ — jak piper.phonemes_to_ids (klastry samogłoskowe scalane). */
export function idsFonemow(ipa: string, mapa: Record<string, number> = MAPA_FONEMOW, klastry: string[] = KLASTRY): number[] {
  const zn = [...ipa.normalize("NFD")];
  const ids: number[] = [mapa["^"], mapa["_"]];
  for (let i = 0; i < zn.length; i++) {
    const para = zn[i] + (zn[i + 1] ?? "");
    let f = zn[i];
    if (klastry.includes(para)) { f = para; i++; }
    const id = mapa[f]; if (id === undefined) continue;
    ids.push(id, mapa["_"]);
  }
  ids.push(mapa["$"]);
  return ids;
}
