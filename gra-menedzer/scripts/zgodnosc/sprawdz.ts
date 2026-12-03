// Generator raportu zgodności z przepisami PZPN/ZPN: zbiera z kodu gry wszystkie zasady (rejestr ZPN, młodzieżowiec,
// cudzoziemcy, zmiany, puchary ZPN, baraże, awanse/spadki, kalendarz, nazwy lig, nagrody, licencje, kartki, okna
// transferowe) i dla każdego z 16 województw sprawdza: czy mechanizm jest zdefiniowany, czy ma źródło, czy zgadza się
// z dokumentami zweryfikowanymi w zrodla.ts, czy jest spójny między modułami gry, czy struktura lig daje spójny łańcuch
// od IV ligi do najniższej klasy (bilans awansów i spadków na prawdziwej liczbie grup) i jak zachowuje się silnik
// przez kilka sezonów na sztucznych tabelach.
//
//   npx tsx scripts/zgodnosc/sprawdz.ts [katalog_wyjścia] [--sezony N] [--sciezek N] [--woj klucz,klucz] [--bez-symulacji]
//
// Struktura prawdziwych rozgrywek (liczba grup i drużyn) — z <katalog>/struktura/<woj>.json (struktura.py, regiowyniki.pl).
// Wynik: <katalog>/zgodnosc.json, <katalog>/zgodnosc.html, <katalog>/poprawki.md.
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import type { Sciezka } from "../../src/data/kluby";
import { ZPN, zpnZnany, type DaneZpn } from "../../src/engine/zpn";
import { regulaGranicy, typLigi, type RegulaGranicy, type TypLigi } from "../../src/engine/regulyZpn";
import { regulaZmian } from "../../src/engine/zmiany";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { kalendarzSzczebla } from "../../src/engine/kalendarz";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
import { NAGRODY_ZPN } from "../../src/data/nagrodyZpn";
import { wymaganaLicencja } from "../../src/engine/licencje";
import { wojKlubu, wojSciezki } from "../../src/engine/regiony";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { zasadyZmian } from "../../src/engine/meczNaZywo";
import type { StanGry } from "../../src/engine/types";
import { POPRAWKI, WERYFIKACJE, type Mechanizm, type Szczebel, type Weryfikacja, type Zm } from "./zrodla";

// ——— argumenty ———
const argv = process.argv.slice(2);
const opcja = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const Z_WARTOSCIA = new Set(["--sezony", "--sciezek", "--woj"]);
const WYJ = path.resolve(argv.find((a, i) => !a.startsWith("--") && !Z_WARTOSCIA.has(argv[i - 1])) ?? "zgodnosc-wynik");
const SEZONY = Number(opcja("--sezony") ?? 3);
const SCIEZEK = Number(opcja("--sciezek") ?? 3);
const TYLKO = opcja("--woj")?.split(",");
const BEZ_SYM = argv.includes("--bez-symulacji");
const GRA = path.resolve(__dirname, "../..");
fs.mkdirSync(WYJ, { recursive: true });

// ——— 16 województw ———
interface Woj { klucz: string; woj: string; prefiks: string; kod: string }
const WOJ16: Woj[] = [
  { klucz: "malopolskie", woj: "małopolskie", prefiks: "Małopolska", kod: "MZPN" },
  { klucz: "pomorskie", woj: "pomorskie", prefiks: "Pomorskie", kod: "POM" },
  { klucz: "zachodniopomorskie", woj: "zachodniopomorskie", prefiks: "Zachodniopomorskie", kod: "ZZPN" },
  { klucz: "kujawsko-pomorskie", woj: "kujawsko-pomorskie", prefiks: "Kujawsko-Pomorskie", kod: "KP" },
  { klucz: "warminsko-mazurskie", woj: "warmińsko-mazurskie", prefiks: "Warmińsko-Mazurskie", kod: "WM" },
  { klucz: "podlaskie", woj: "podlaskie", prefiks: "Podlaskie", kod: "POD" },
  { klucz: "lubuskie", woj: "lubuskie", prefiks: "Lubuskie", kod: "LUB" },
  { klucz: "opolskie", woj: "opolskie", prefiks: "Opolskie", kod: "OPO" },
  { klucz: "dolnoslaskie", woj: "dolnośląskie", prefiks: "Dolnośląskie", kod: "DOL" },
  { klucz: "slaskie", woj: "śląskie", prefiks: "Śląskie", kod: "SLA" },
  { klucz: "swietokrzyskie", woj: "świętokrzyskie", prefiks: "Świętokrzyskie", kod: "SWK" },
  { klucz: "lodzkie", woj: "łódzkie", prefiks: "Łódzkie", kod: "LOD" },
  { klucz: "lubelskie", woj: "lubelskie", prefiks: "Lubelskie", kod: "LUBL" },
  { klucz: "mazowieckie", woj: "mazowieckie", prefiks: "Mazowieckie", kod: "MAZ" },
  { klucz: "podkarpackie", woj: "podkarpackie", prefiks: "Podkarpackie", kod: "PKR" },
  { klucz: "wielkopolskie", woj: "wielkopolskie", prefiks: "Wielkopolskie", kod: "WLKP" },
];
const RECZNE = new Set(["MZPN", "POM", "ZZPN", "KP", "WM", "POD", "LUB", "OPO", "DOL", "SLA"]);

// ——— konfiguracje generatora (województwa niewpięte albo wygenerowane) ———
interface Konfig { zpn?: Partial<DaneZpn> & { zrodlo?: string }; reguly?: Record<string, KReg>; pp?: { zrodlo?: string }; zmianyTab?: Record<string, Zm | string> & { zrodlo?: string }; zmianyPuchar?: { limit: number; zrodlo?: string }; braki?: string[]; wpiete?: boolean; wymiana?: number[] }
interface KReg { awans: number; spadekMin: number; opis: string; baraz?: RegulaGranicy["baraz"]; podokregi?: (KReg & { wzor: string })[] }
const konfig = (k: string): Konfig | null => { const p = path.join(GRA, "scripts/wojewodztwa/konfig", `${k}.json`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };

// ——— teksty źródeł z kodu (komentarze) ———
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
const TXT = { zpn: czytaj("src/engine/zpn.ts"), reguly: czytaj("src/engine/regulyZpn.ts"), mecz: czytaj("src/engine/mecz.ts"), puchar: czytaj("src/engine/puchar.ts"), kal: czytaj("src/engine/kalendarz.ts"), gen: czytaj("src/data/wojewodztwaGen.ts") };
const PRZYJETE = /przyj[eę]to|PRZYJĘTO|niedostępn|nieustalon|typowy układ/i;
/** Blok wpisu ZPN w zpn.ts (od „  KOD: {” do „  },”) i komentarze nagłówka. */
function blokZpn(kod: string): string {
  const i = TXT.zpn.indexOf(`  ${kod}: {`); if (i < 0) return "";
  return TXT.zpn.slice(i, TXT.zpn.indexOf("\n  },", i));
}
const NAGLOWEK_ZPN = TXT.zpn.slice(0, TXT.zpn.indexOf("import"));
const NAGLOWEK_REG = TXT.reguly.slice(0, TXT.reguly.indexOf("import"));
const SKROTY: Record<string, RegExp> = { POM: /POM\b|Pomorsk/, KP: /K-PZPN/, ZZPN: /ZZPN/, MZPN: /MZPN/, WM: /WMZPN/, POD: /Podlaski/, LUB: /LZPN/, OPO: /OZPN/, DOL: /DZPN/, SLA: /Śl\. ZPN/ };
const genKomentarz = (kod: string): string => { const i = TXT.gen.indexOf(`  ${kod}: { kod:`); if (i < 0) return ""; const j = TXT.gen.lastIndexOf("\n", i - 1); const k = TXT.gen.lastIndexOf("\n", j - 1); return TXT.gen.slice(k, j); };

// ——— atrapy stanu gry (silnik pytany przez publiczne funkcje, tak jak w meczu) ———
const NAZWA_TYPU: Record<Szczebel, string> = { IV: "IV liga", V: "V liga", OKR: "Klasa okręgowa", A: "Klasa A", B: "Klasa B", C: "Klasa C" };
const atrapa = (sciezka: string, nazwy: string[], extra: Partial<StanGry> = {}): StanGry => ({ sciezka, ligi: [..."1234"].map((x) => ({ nazwa: `${x}. poziom` })).concat(nazwy.map((n) => ({ nazwa: n }))), ...extra } as unknown as StanGry);
function regula(w: Woj, g: Szczebel, d: Szczebel, podokreg = ""): RegulaGranicy | null {
  const sc = `${w.prefiks} — ${podokreg || "test"}`;
  if (ZPN[w.kod as keyof typeof ZPN]) return regulaGranicy(atrapa(sc, [NAZWA_TYPU[g], NAZWA_TYPU[d]]), 4);
  const kr = konfig(w.klucz)?.reguly?.[`${g}>${d}`]; if (!kr) return null;
  const pod = kr.podokregi?.find((p) => new RegExp(p.wzor).test(sc));
  const r = pod ?? kr; return { awans: r.awans, spadekMin: r.spadekMin, opis: r.opis, baraz: r.baraz };
}
const ZPN_W = (w: Woj): (Partial<DaneZpn> & { zrodlo?: string }) | null => (ZPN as Record<string, DaneZpn>)[w.kod] ?? konfig(w.klucz)?.zpn ?? null;
function zmianyGry(w: Woj, t: Szczebel): { v: Zm; zrodlo: string } | null {
  if (ZPN[w.kod as keyof typeof ZPN]) { const r = regulaZmian(atrapa(`${w.prefiks} — test`, [NAZWA_TYPU[t]]), 5); return { v: r.powrotne ? "P" : r.limit, zrodlo: r.zrodlo }; }
  const z = konfig(w.klucz)?.zmianyTab; if (!z) return null; const v = (z[t] ?? z.OKR) as Zm; return { v, zrodlo: String(z.zrodlo ?? "") };
}
function zmianyLive(w: Woj, t: Szczebel): Zm | null {
  if (!ZPN[w.kod as keyof typeof ZPN]) return null;
  const p = t === "IV" ? 5 : 6; // szczebelRegionalny: poziom 5 = zawsze IV liga, niżej — po nazwie
  const s = atrapa(`${w.prefiks} — test`, p === 5 ? [NAZWA_TYPU[t]] : ["IV liga", NAZWA_TYPU[t]], { mojKlub: "x", kluby: { x: { poziom: p } } } as unknown as Partial<StanGry>);
  const z = zasadyZmian(s); return z.powrotne ? "P" : z.limit;
}

// ——— komórki macierzy ———
type Status = "OK" | "brak" | "niezgodne" | "bez źródła";
interface Komorka { status: Status; opis: string; zrodlo?: string; weryfikacja?: { url: string; dokument: string; zgodne: boolean; szczegoly: string }[]; uwagi?: string[] }
const MECH: { id: Mechanizm; nazwa: string }[] = [
  { id: "rejestr", nazwa: "Rejestr ZPN" }, { id: "mlodziezowiec", nazwa: "Młodzieżowiec" }, { id: "spozaUE", nazwa: "Spoza UE" },
  { id: "zmianyLiga", nazwa: "Zmiany (liga)" }, { id: "zmianyPuchar", nazwa: "Zmiany (puchar)" }, { id: "pucharZpn", nazwa: "Puchar ZPN" },
  { id: "baraze", nazwa: "Baraże (dogrywka)" }, { id: "awanseSpadki", nazwa: "Awanse/spadki" }, { id: "lancuch", nazwa: "Łańcuch lig (bilans)" },
  { id: "symulacja", nazwa: "Symulacja sezonów" }, { id: "kalendarz", nazwa: "Kalendarz szczebli" }, { id: "nazwyOficjalne", nazwa: "Nazwy oficjalne" },
  { id: "nagrody", nazwa: "Nagrody ZPN" }, { id: "licencjeTrenerskie", nazwa: "Licencje trenerskie" }, { id: "kartki", nazwa: "Kartki/pauzy" },
  { id: "oknaTransferowe", nazwa: "Okna transferowe" }, { id: "licencjaKlubowa", nazwa: "Licencja klubowa" }, { id: "asystentPrzepisow", nazwa: "Asystent przepisów" },
];
const kom = (status: Status, opis: string, zrodlo?: string, uwagi?: string[]): Komorka => ({ status, opis, zrodlo, uwagi: uwagi?.length ? uwagi : undefined });
const fmtSz = (o: Partial<Record<string, unknown>>, kl: string[] = ["IV", "V", "OKR", "A", "B", "C"]) => kl.filter((k) => o[k] !== undefined).map((k) => `${k} ${o[k] === 99 ? "P" : o[k]}`).join(", ");
/** Weryfikacje zewnętrzne dla mechanizmu: porównanie i doklejenie do komórki (niezgodność zmienia status). */
function zweryfikuj(c: Komorka, wer: Weryfikacja[], porownaj: (v: Weryfikacja) => string | null) {
  for (const v of wer) {
    const roz = porownaj(v);
    (c.weryfikacja ??= []).push({ url: v.url, dokument: `${v.dokument}, ${v.paragraf}`, zgodne: !roz, szczegoly: roz ?? "zgodne" + (v.uwagi ? ` — ${v.uwagi}` : "") });
    if (roz) { c.status = "niezgodne"; c.opis += ` ✗ ${roz}`; }
    else if (c.status === "bez źródła") { c.status = "OK"; c.zrodlo = `${v.dokument}, ${v.paragraf}`; }
  }
}
const werDla = (w: Woj, m: Mechanizm) => (WERYFIKACJE[w.klucz] ?? []).filter((v) => v.mech === m);

// ——— struktura prawdziwych rozgrywek ———
interface GrupaStr { kat: string; grupa: string; etykieta: string; liczba: number; url: string }
const struktura = (w: Woj): GrupaStr[] | null => { const p = path.join(WYJ, "struktura", `${w.klucz}.json`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")).ligi : null; };
const KOL: Szczebel[] = ["IV", "V", "OKR", "A", "B", "C"];
/** Szczeble województwa wg reguł gry: V liga Pomorskiego ZPN to w grze klasa okręgowa. */
function szczebleWoj(w: Woj, gr: GrupaStr[]): Szczebel[] {
  const ma = new Set(gr.map((g) => g.kat as Szczebel));
  const vJakoOkr = ma.has("V") && !ma.has("OKR") && !regula(w, "IV", "V") && !!regula(w, "IV", "OKR");
  return KOL.filter((k) => (k === "V" ? ma.has("V") && !vJakoOkr : k === "OKR" ? ma.has("OKR") || vJakoOkr : ma.has(k)));
}
const katGrupy = (s: Szczebel, szcz: Szczebel[], g: GrupaStr): boolean => g.kat === s || (s === "OKR" && g.kat === "V" && !szcz.includes("V"));

interface Bilans { szczebel: Szczebel; grup: number; druzyn: number; awansZNizej: number; spadekMin: number; spadekWymagany: [number, number]; ocena: string; status: Status }
/** Bilans awansów/spadków na realnej liczbie grup: ile musi spaść, by stałe szczeble (IV, V, okręgowa) zachowały liczebność,
 *  przy skrajnych scenariuszach III ligi (0–4 spadkowiczów do województwa, awans 1–2 drużyn z każdej grupy IV ligi). */
function bilans(w: Woj, gr: GrupaStr[]): { szczeble: Szczebel[]; bilans: Bilans[]; braki: string[] } {
  const szcz = szczebleWoj(w, gr); const out: Bilans[] = []; const braki: string[] = [];
  const grupy = (s: Szczebel) => gr.filter((g) => katGrupy(s, szcz, g));
  const pod = (g: GrupaStr) => g.etykieta.replace(/^(Klasa|Liga) \w+ ?/i, "");
  const awansZ = (s: Szczebel, i: number): number => { // ilu awansuje z szczebla s do wyższego (wszystkie grupy)
    if (i === 0) return 0; const g = szcz[i - 1]; let sum = 0;
    const gs = grupy(s); const bz = new Map<string, number>();
    for (const x of gs) {
      const r = regula(w, g, s, pod(x)); if (!r) continue; sum += r.awans;
      if (r.baraz && !r.baraz.vsWyzsza) { const k = `${r.baraz.format}|${r.baraz.uczestnikow}|${r.baraz.awansuje}`; bz.set(k, (bz.get(k) ?? 0) + (r.baraz.do - r.baraz.od + 1)); }
    }
    for (const [k, sloty] of bz) { const [, ucz, aw] = k.split("|").map(Number); sum += Math.round((sloty / Math.max(1, ucz)) * aw); }
    return sum;
  };
  let spadZGory: [number, number] = [0, 4]; // III liga → województwo (min/max)
  let awansWyzej: [number, number] = [0, 0];
  for (let i = 0; i < szcz.length; i++) {
    const s = szcz[i]; const gs = grupy(s); const dol = szcz[i + 1];
    if (i === 0) awansWyzej = [gs.length * 2, gs.length]; // min-scenariusz: mistrz + wicemistrz z baraży; max: tylko mistrz
    const zNizej = dol ? awansZ(dol, i + 1) : 0;
    let min = 0; for (const x of gs) { const r = dol ? regula(w, s, dol, pod(x)) : null; if (dol && !r) { braki.push(`${s}>${dol}`); break; } min += r?.spadekMin ?? 0; }
    const wym: [number, number] = [zNizej + spadZGory[0] - awansWyzej[0], zNizej + spadZGory[1] - awansWyzej[1]];
    const zmienna = s === "A" || s === "B" || s === "C";
    let ocena = "", status: Status = "OK";
    if (!dol) ocena = "najniższa klasa — bez spadków";
    else if (zmienna) ocena = `klasa o zmiennej liczebności grup — bilans orientacyjny (wymagane ${wym[0]}…${wym[1]}, minimum regulaminowe ${min})`;
    else if (wym[1] < min) { ocena = `NIESPÓJNE: nawet przy ${spadZGory[1]} spadkowiczach z góry spada tylko ${wym[1]}, a minimum regulaminowe to ${min} — liga musiałaby się kurczyć (gra dopycha wtedy awanse z ligi niżej)`; status = "niezgodne"; }
    else if (wym[0] < min) { ocena = `uwaga: w roku bez spadkowiczów z góry (i z awansem wicemistrza) wystarczy ${Math.max(0, wym[0])} spadków, a minimum to ${min} — regulamin musi przewidywać zmniejszenie spadków albo gra dopycha awanse`; }
    else ocena = `spójne: spada ${wym[0]}…${wym[1]} (minimum ${min})`;
    out.push({ szczebel: s, grup: gs.length, druzyn: gs.reduce((a, b) => a + b.liczba, 0), awansZNizej: zNizej, spadekMin: min, spadekWymagany: wym, ocena, status });
    // na szczebel niżej spada od min do max, a awansujących w górę z niższego = zNizej
    spadZGory = [Math.max(min, wym[0]), Math.max(min, wym[1])]; awansWyzej = [zNizej, zNizej];
  }
  return { szczeble: szcz, bilans: out, braki };
}

// ——— symulacja: sztuczne tabele + przejście sezonu silnikiem ———
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
interface ZapisGranicy { sezon: number; granica: string; awansBezp: number; awansFakt: number; spadekMin: number; spadloFakt: number; zGory: number; uwaga?: string }
interface WynikSym { sciezka: string; sezony: number; bledy: string[]; ostrzezenia: string[]; granice: ZapisGranicy[]; rozmiary: string[] }
const kolejnosc = (s: StanGry, ids: string[], sezon: number, rnd: () => number): string[] => {
  const r = [...ids];
  if (sezon % 3 === 0) return r.sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0)); // „po renomie”
  if (sezon % 3 === 1) return r.sort((a, b) => (s.kluby[a]?.renoma ?? 0) - (s.kluby[b]?.renoma ?? 0)); // „odwrócona” — faworyci spadają
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; // losowa (ziarno)
};
/** Śledzenie zmiany liczebności ligi `i`: kto odszedł i dokąd (awans, spadek, wycofanie, fuzja, rezerwy, poza piramidę), kto przyszedł. */
function sledz(s: StanGry, i: number, przed: string[][], po: Set<string>[], wiad: string[]): string {
  const nm = (id: string) => s.kluby[id]?.nazwa ?? id;
  const powod = (id: string): string => {
    const n = nm(id); const w = wiad.find((x) => x.includes(n) && /wycofa|fuzj|przesunięty|dwa zespoły|spada do rozgrywek swojego|trafiają do lig swoich/i.test(x));
    if (po[i - 1]?.has(id)) return "awans"; if (po[i + 1]?.has(id)) return "spadek";
    const gdzie = po.findIndex((x) => x.has(id)); if (gdzie >= 0) return `inna liga (${gdzie + 1}. poziom)`;
    if (s.kluby[id]?.wycofany) return "wycofanie z rozgrywek";
    if (w) return /fuzj/i.test(w) ? "fuzja" : /przesunięty|dwa zespoły/i.test(w) ? "rezerwy przesunięte (IX/140)" : /wycofa/i.test(w) ? "wycofanie" : "spadek do ligi innego podokręgu/województwa (poza symulacją)";
    return "poza piramidą (spadek do innej grupy regionu)";
  };
  const odeszli = przed[i].filter((id) => !po[i].has(id)); const przyszli = [...po[i]].filter((id) => !przed[i].includes(id));
  const skad = (id: string) => (przed[i + 1]?.includes(id) ? "z ligi niżej" : przed[i - 1]?.includes(id) ? "z ligi wyżej" : "spoza symulacji/rodzeństwo");
  return `odeszli: ${odeszli.map((id) => `${nm(id)} [${powod(id)}]`).join(", ") || "—"}; przyszli: ${przyszli.map((id) => `${nm(id)} [${skad(id)}]`).join(", ") || "—"}`;
}
function symuluj(sc: Sciezka, ziarno: number): WynikSym {
  const orygRandom = Math.random; const rnd = mulberry32(ziarno); Math.random = rnd;
  const wyn: WynikSym = { sciezka: sc.nazwa, sezony: 0, bledy: [], ostrzezenia: [], granice: [], rozmiary: [] };
  const logi = { log: console.log, warn: console.warn }; console.log = () => {}; console.warn = () => {};
  try {
    const s = nowaGra("Raport zgodności", sc);
    const dol = s.ligi[s.ligi.length - 1]; rozpocznijKariere(s, dol.kluby[0]);
    const wojS = wojSciezki(sc.nazwa);
    for (let se = 0; se < SEZONY; se++) {
      // sztuczne wyniki: drużyna wyżej w zadanej kolejności wygrywa każdy mecz 2:0 (tabela = kolejność)
      const porz = s.ligi.map((l) => kolejnosc(s, l.kluby, se, rnd));
      s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((kol) => kol.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
      s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
      const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
      const rozmPrzed = s.ligi.map((l) => l.kluby.length);
      const reg = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? regulaGranicy(s, i) : null));
      const poziomPrzed = new Map(Object.values(s.kluby).map((k) => [k.id, k.poziom]));
      const wiadPrzed = s.wiadomosci.length; const wiad0 = s.wiadomosci[0];
      nowySezon(s); wyn.sezony++;
      const noweWiad = (() => { const k = wiad0 ? s.wiadomosci.indexOf(wiad0) : -1; return (k >= 0 ? s.wiadomosci.slice(0, k) : s.wiadomosci.slice(0, Math.max(0, s.wiadomosci.length - wiadPrzed + 40))).map((w) => w.tekst); })();
      const po = s.ligi.map((l) => new Set(l.kluby));
      // 1) duplikaty i obce województwa
      const wszystkie = s.ligi.flatMap((l) => l.kluby); const dup = wszystkie.filter((x, i) => wszystkie.indexOf(x) !== i);
      if (dup.length) wyn.bledy.push(`sezon ${se + 1}: klub w dwóch ligach naraz (${dup.slice(0, 3).map((x) => s.kluby[x]?.nazwa).join(", ")})`);
      for (const l of s.ligi) if (l.poziom >= 5) for (const id of l.kluby) { const wk = wojKlubu(s.kluby[id]); if (wojS && wk && wk !== wojS) wyn.bledy.push(`sezon ${se + 1}: ${s.kluby[id].nazwa} (woj. ${wk}) w ${l.nazwa}`); }
      // 2) liczebność
      s.ligi.forEach((l, i) => {
        const t = typLigi(l.nazwa); const zm = t === "A" || t === "B" || t === "C";
        const d = l.kluby.length - rozmPrzed[i];
        if (i === 0 || !rozmPrzed[i]) return;
        if (!zm && d !== 0) wyn.ostrzezenia.push(`sezon ${se + 1}: ${l.nazwa} ${rozmPrzed[i]} → ${l.kluby.length} drużyn (liga o stałej liczebności) — ${sledz(s, i, przed, po, noweWiad)}`);
        // grupa < 8 tylko gdy SKURCZYŁA się poniżej — prawdziwe grupy 6-drużynowe (np. klasa B Biała Podlaska I, ZZPN gr. VI) są regulaminowe
        if (zm && (Math.abs(d) > 3 || l.kluby.length < Math.min(8, rozmPrzed[i]))) wyn.ostrzezenia.push(`sezon ${se + 1}: ${l.nazwa} ${rozmPrzed[i]} → ${l.kluby.length} drużyn`);
      });
      wyn.rozmiary.push(s.ligi.slice(4).map((l) => l.kluby.length).join("/"));
      // 3) granice z regulaminem ZPN: bezpośredni awans i minimum spadków
      for (let i = 4; i + 1 < s.ligi.length; i++) {
        const r = reg[i]; if (!r) continue;
        // jak silnik (PZPN IX/140): rezerwy awansują najwyżej do ligi niżej niż pierwszy zespół (i nie wyżej niż II liga)
        // poziom I zespołu w chwili rozstrzygania granicy i (silnik idzie od góry: awans z poziomu L rozstrzyga granica L-2, spadek L-1)
        const poziomWChwili = (id: string, gr: number): number => { const b = s.kluby[id]?.poziom ?? 99, a = poziomPrzed.get(id) ?? b; return (b < a && a - 2 < gr) || (b > a && a - 1 < gr) ? b : a; };
        const dolnaT = przed[i + 1].filter((id) => { const k = s.kluby[id]; return !(k?.rezerwaDla && ((i + 1) <= poziomWChwili(k.rezerwaDla, i) || i + 1 <= 2)); }); // także gdy I zespół właśnie spadł do tej ligi
        const bezp = dolnaT.slice(0, r.awans);
        const awF = przed[i + 1].filter((id) => po[i].has(id)).length;
        const wszedzie = new Set(s.ligi.flatMap((l) => l.kluby));
        // wycofanie z rozgrywek albo fuzja (klub zniknął z piramidy) — regulaminowe uzupełnienie, nie odstępstwo
        // … albo rezerwy przesunięte niżej, bo pierwszy zespół spadł do tej samej ligi (PZPN IX/140 § 2)
        const poza = bezp.filter((id) => !po[i].has(id) && (!wszedzie.has(id) || s.kluby[id]?.wycofany || s.kluby[id]?.pozaPiramida || (!!s.kluby[id]?.rezerwaDla && po[i].has(s.kluby[id].rezerwaDla!))));
        const ok = bezp.filter((id) => po[i].has(id)).length + poza.length;
        const spadli = przed[i].filter((id) => !po[i].has(id) && !(i > 0 && po[i - 1]?.has(id))).length;
        const zGory = i > 0 ? przed[i - 1].filter((id) => po[i].has(id)).length : 0;
        const z: ZapisGranicy = { sezon: se + 1, granica: `${s.ligi[i].nazwa} ↔ ${s.ligi[i + 1].nazwa}`, awansBezp: r.awans, awansFakt: awF, spadekMin: r.spadekMin, spadloFakt: spadli, zGory };
        if (ok < bezp.length) z.uwaga = `tylko ${ok}/${bezp.length} drużyn z miejsc premiowanych bezpośrednim awansem awansowało (${bezp.filter((id) => !po[i].has(id) && !poza.includes(id)).map((id) => `${s.kluby[id]?.nazwa} → ${s.ligi.findIndex((l) => l.kluby.includes(id)) + 1}. poziom`).join(", ")})`;
        if (poza.length) z.uwaga = (z.uwaga ? z.uwaga + "; " : "") + `${poza.map((id) => s.kluby[id]?.nazwa).join(", ")} — wycofanie/fuzja albo rezerwy przesunięte za I zespołem (miejsce uzupełnione)`;
        if (spadli < r.spadekMin && !(r.baraz?.vsWyzsza === "pierwszySpadkowy")) z.uwaga = (z.uwaga ? z.uwaga + "; " : "") + `spadło ${spadli} < minimum ${r.spadekMin}`;
        if (awF > r.awans + (r.baraz?.awansuje ?? 0) && spadli > r.spadekMin) z.uwaga = (z.uwaga ? z.uwaga + "; " : "") + `dodatkowe awanse (${awF}) — spadki zależne od ligi wyżej`;
        if (z.uwaga && /tylko|< minimum/.test(z.uwaga)) wyn.ostrzezenia.push(`sezon ${se + 1}, ${z.granica}: ${z.uwaga}`);
        wyn.granice.push(z);
      }
    }
  } catch (e) { wyn.bledy.push(`wyjątek silnika: ${(e as Error).message?.slice(0, 200)}`); }
  finally { Math.random = orygRandom; console.log = logi.log; console.warn = logi.warn; }
  return wyn;
}

// ——— ocena mechanizmów województwa ———
interface RaportWoj { klucz: string; woj: string; kod: string; stan: string; komorki: Record<string, Komorka>; bilans?: ReturnType<typeof bilans>; grupyGra?: string; symulacje: WynikSym[] }
const WERYF_PZPN = WERYFIKACJE.PZPN ?? [];
function ocen(w: Woj): RaportWoj {
  const wGrze = !!(ZPN as Record<string, DaneZpn>)[w.kod]; const kf = konfig(w.klucz);
  const stan = !wGrze ? (kf ? "konfiguracja generatora — niewpięte do gry" : "brak danych") : RECZNE.has(w.kod) ? "w grze (dane ręczne)" : "w grze (generator)";
  const K: Record<string, Komorka> = {};
  const z = ZPN_W(w); const sc = SCIEZKI.filter((x) => wojSciezki(x.nazwa) === w.woj);
  const blok = wGrze ? blokZpn(w.kod) : ""; const genK = wGrze && !RECZNE.has(w.kod) ? genKomentarz(w.kod) : "";
  const zrodloPola = (re: RegExp): { z?: string; przyjete: boolean } => {
    if (!wGrze) { const t = z?.zrodlo ?? ""; return { z: t || undefined, przyjete: !t || PRZYJETE.test(t) }; }
    if (genK) return { z: genK.replace(/^\s*\/\/\s*/, "").slice(0, 300), przyjete: PRZYJETE.test(genK) };
    const kom = blok.split("\n").filter((l) => l.trim().startsWith("//")).join(" ");
    if (re.test(kom)) return { z: kom.replace(/\s*\/\/\s*/g, " ").trim().slice(0, 300), przyjete: PRZYJETE.test(kom) };
    if (SKROTY[w.kod]?.test(NAGLOWEK_ZPN.split("\n").filter((l) => /Przepisy meczowe|regulaminy rozgrywek seniorów|§/.test(l)).join(" "))) return { z: "zpn.ts — nagłówek: regulaminy rozgrywek seniorów ZPN 2026/27", przyjete: false };
    return { przyjete: true };
  };
  // Rejestr
  K.rejestr = !z ? kom("brak", "brak wpisu ZPN (gra użyłaby Małopolskiego ZPN jako domyślnego)")
    : kom(wGrze ? "OK" : "brak", `${z.mian ?? "?"} (${z.skrot ?? "?"}); podokręgi: ${(z.okregi ?? []).join(", ")}${wGrze ? `; ścieżek w grze: ${sc.length}` : "; nie wpięte do gry"}`, wGrze ? "engine/zpn.ts" : "konfig generatora");
  // Młodzieżowiec / spoza UE
  for (const [m, pole, re] of [["mlodziezowiec", "mlodziezowcy", /młodzie/i], ["spozaUE", "spozaUE", /spoza UE|cudzoziem/i]] as const) {
    const v = z?.[pole] as Record<string, number> | undefined;
    if (!v) { K[m] = kom("brak", "nie zdefiniowano"); continue; }
    const zr = zrodloPola(re);
    const c = kom(!wGrze ? "brak" : zr.przyjete ? "bez źródła" : "OK", `${fmtSz(v)}${m === "mlodziezowiec" && z?.mlodziezowiecPolak ? " (tylko obywatel polski)" : ""}`, zr.z);
    if (!wGrze) c.uwagi = [`wartości z konfiguracji generatora${zr.przyjete ? " — PRZYJĘTE, bez potwierdzonego regulaminu" : ""}`];
    if (m === "mlodziezowiec" && /V = 0 TYMCZASOWO/.test(blok)) { c.uwagi = [...(c.uwagi ?? []), "V liga: wartość TYMCZASOWA, bez źródła (regulamin V ligi — skan nieodczytany)"]; }
    zweryfikuj(c, werDla(w, m), (x) => { if (x.mech !== m) return null; const r = Object.entries(x.wartosci).filter(([k, val]) => v[k] !== val).map(([k, val]) => `${k}: gra ${v[k]}, regulamin ${val}`); return r.length ? r.join("; ") : null; });
    if (m === "mlodziezowiec" && /V = 0 TYMCZASOWO/.test(blok) && c.status === "OK") { c.status = "bez źródła"; c.opis += " (V liga — tymczasowo)"; }
    K[m] = c;
  }
  // Zmiany w lidze: zmiany.ts (mecze symulowane, asystent) vs zpn.ts (mecz na żywo) vs źródło
  {
    const typy: Szczebel[] = ["IV", "OKR", "A", "B"];
    const sym = Object.fromEntries(typy.map((t) => [t, zmianyGry(w, t)]));
    const live = Object.fromEntries(typy.map((t) => [t, zmianyLive(w, t)]));
    if (!sym.IV) K.zmianyLiga = kom("brak", "brak tabeli zmian (gra użyłaby wartości Opolskiego ZPN — domyślnych)", undefined);
    else {
      const zr = sym.IV.zrodlo; const rozb = wGrze ? typy.filter((t) => live[t] !== null && String(live[t]) !== String(sym[t]!.v)) : [];
      const c = kom(!wGrze ? "brak" : PRZYJETE.test(zr) ? "bez źródła" : "OK", typy.map((t) => `${t} ${sym[t]!.v}`).join(", "), zr);
      if (rozb.length) { c.status = "niezgodne"; c.opis += ` ✗ mecz na żywo (zpn.ts) ≠ symulacja (zmiany.ts): ${rozb.map((t) => `${t} ${live[t]} vs ${sym[t]!.v}`).join(", ")}`; }
      if (/2025\/26/.test(zr)) (c.uwagi ??= []).push("źródło z sezonu 2025/26 — do potwierdzenia regulaminem 2026/27");
      zweryfikuj(c, werDla(w, "zmianyLiga"), (x) => { if (x.mech !== "zmianyLiga") return null; const r = Object.entries(x.wartosci).filter(([k, val]) => sym[k] && String(sym[k]!.v) !== String(val)).map(([k, val]) => `${k}: gra ${sym[k]!.v}, regulamin ${val}`); return r.length ? r.join("; ") : null; });
      K.zmianyLiga = c;
    }
  }
  // Zmiany w pucharze
  if (wGrze) {
    const r = regulaZmian(atrapa(`${w.prefiks} — test`, ["Klasa okręgowa"], { puchar: { faza: "regionalny" } } as unknown as Partial<StanGry>), 5, true);
    K.zmianyPuchar = /PZPN — Regulamin|Opolski ZPN — przyjęto/.test(r.zrodlo) && !/OZPN|Opolski ZPN, §/.test(r.zrodlo) ? kom("brak", `brak wpisu — używane ${r.opis}`, r.zrodlo) : kom(PRZYJETE.test(r.zrodlo) ? "bez źródła" : "OK", r.opis, r.zrodlo);
  } else { const p = kf?.zmianyPuchar; K.zmianyPuchar = kom("brak", p ? `konfig: ${p.limit} (${p.zrodlo ?? "bez źródła"})` : "nie zdefiniowano"); }
  // Puchar ZPN
  { const p = (PP_ZPN as Record<string, { zrodlo: string; obow: string[] }>)[w.kod];
    K.pucharZpn = p ? kom(PRZYJETE.test(p.zrodlo) ? "bez źródła" : "OK", `obowiązkowo: ${p.obow.join(", ")}`, p.zrodlo) : kom("brak", kf?.pp ? `tylko konfig (${kf.pp.zrodlo ?? "bez źródła"})` : "brak regulaminu pucharu ZPN — gra używa drabinki ogólnej"); }
  // Baraże — dogrywka
  if (z && typeof z.dogrywkaBaraz === "boolean") {
    const c = kom(wGrze ? (zrodloPola(/baraż/i).przyjete ? "bez źródła" : "OK") : "brak", `remis w barażu: ${z.dogrywkaBaraz ? "dogrywka i karne" : "od razu karne"}${z.barazDwumecz ? "; dwumecze" : ""}`, zrodloPola(/baraż/i).z);
    zweryfikuj(c, werDla(w, "baraze"), (x) => (x.mech === "baraze" && x.dogrywka !== z.dogrywkaBaraz ? `gra: ${z.dogrywkaBaraz ? "dogrywka" : "karne"}, regulamin: ${x.dogrywka ? "dogrywka" : "karne"}` : null));
    K.baraze = c;
  } else K.baraze = kom("brak", "nie zdefiniowano");
  // Awanse/spadki: kompletność granic na ścieżkach gry + weryfikacje
  const gr = struktura(w); const b = gr ? bilans(w, gr) : undefined;
  {
    const szcz = b?.szczeble ?? (["IV", "OKR", "A", "B"] as Szczebel[]);
    const granice = szcz.slice(0, -1).map((g, i) => `${g}>${szcz[i + 1]}`);
    const zdef = granice.filter((gg) => { const [g, d] = gg.split(">") as Szczebel[]; return !!regula(w, g, d); });
    const brak = granice.filter((x) => !zdef.includes(x));
    const zrodloReg = wGrze ? (RECZNE.has(w.kod) ? (SKROTY[w.kod]?.test(NAGLOWEK_REG) ? "regulyZpn.ts — nagłówek (regulaminy ZPN 2026/27)" : "") : (kf?.zpn?.zrodlo ?? "")) : (kf?.zpn?.zrodlo ?? "");
    const c = kom(!zdef.length ? "brak" : !wGrze ? "brak" : brak.length ? "brak" : !zrodloReg || PRZYJETE.test(zrodloReg) && !RECZNE.has(w.kod) ? "bez źródła" : "OK",
      `granice z regulaminem: ${zdef.join(", ") || "—"}${brak.length ? `; bez reguły (zasady domyślne „wymiana”): ${brak.join(", ")}` : ""}`, zrodloReg.slice(0, 300) || undefined);
    if (!wGrze && zdef.length) c.uwagi = ["reguły tylko w konfiguracji generatora"];
    zweryfikuj(c, werDla(w, "awanseSpadki"), (x) => {
      if (x.mech !== "awanseSpadki") return null; const [g, d] = x.granica.split(">") as Szczebel[]; const r = regula(w, g, d, x.podokreg ?? "");
      if (!r) return `${x.granica}${x.podokreg ? ` (${x.podokreg})` : ""}: brak reguły w grze`;
      const roz: string[] = []; const pref = `${x.granica}${x.podokreg ? ` ${x.podokreg}` : ""}`;
      if (x.awans !== undefined && r.awans !== x.awans) roz.push(`${pref}: awans bezpośredni gra ${r.awans}, regulamin ${x.awans}`);
      if (x.spadekMin !== undefined && r.spadekMin !== x.spadekMin) roz.push(`${pref}: minimum spadków gra ${r.spadekMin}, regulamin ${x.spadekMin}`);
      if (x.baraz === false && r.baraz) roz.push(`${pref}: gra ma baraż (${r.baraz.format}), regulamin go nie przewiduje`);
      if (x.baraz && !r.baraz) roz.push(`${pref}: regulamin przewiduje baraż, gra nie`);
      if (x.baraz && r.baraz) { if (x.baraz.format && x.baraz.format !== r.baraz.format) roz.push(`${pref}: format baraży gra ${r.baraz.format}, regulamin ${x.baraz.format}`); if (x.baraz.dogrywka !== undefined && x.baraz.dogrywka !== r.baraz.dogrywka) roz.push(`${pref}: dogrywka w barażu gra ${r.baraz.dogrywka}, regulamin ${x.baraz.dogrywka}`); }
      return roz.length ? roz.join("; ") : null;
    });
    K.awanseSpadki = c;
  }
  // Łańcuch (bilans na realnej strukturze)
  if (!gr) K.lancuch = kom("brak", "brak struktury rozgrywek (uruchom struktura.py)");
  else {
    const zle = b!.bilans.filter((x) => x.status === "niezgodne"); const uw = b!.bilans.filter((x) => /^uwaga/.test(x.ocena));
    const grupyGra = new Set(sc.flatMap((x) => x.ligi.slice(4).map((l) => l.nazwa)));
    const c = kom(zle.length ? "niezgodne" : b!.braki.length ? "brak" : "OK",
      `${b!.szczeble.map((s) => `${s}: ${b!.bilans.find((x) => x.szczebel === s)?.grup ?? 0} gr.`).join(" → ")}; w grze ${grupyGra.size} z ${gr.length} grup`, "regiowyniki.pl (tabele 2026/27)",
      [...zle.map((x) => `${x.szczebel}: ${x.ocena}`), ...uw.map((x) => `${x.szczebel}: ${x.ocena}`), ...b!.braki.map((x) => `granica ${x} bez reguły`)]);
    K.lancuch = c;
  }
  // Kalendarz
  if (wGrze && sc[0]) {
    const ogolne = new Set((["IV liga", "V liga", "Klasa okręgowa", "Klasa A", "Klasa B", "Klasa C", "zzz"]).flatMap((n) => [5, 6, 7, 8, 9].map((p) => kalendarzSzczebla(n, p))));
    const nazwy = [...new Set(sc.flatMap((x) => x.ligi.slice(4).map((l, i) => `${i + 5}|${l.nazwa}`)))];
    const og = nazwy.filter((n) => { const [p, nz] = n.split("|"); return ogolne.has(kalendarzSzczebla(nz, Number(p))); });
    K.kalendarz = og.length === nazwy.length ? kom("brak", "wszystkie ligi na kalendarzu ogólnym (szacunkowym)") : og.length ? kom("OK", `${nazwy.length - og.length}/${nazwy.length} lig z kalendarzem ZPN`, "kalendarz.ts / KAL_GEN", [`kalendarz ogólny: ${og.slice(0, 4).map((x) => x.split("|")[1]).join(", ")}${og.length > 4 ? "…" : ""}`]) : kom("OK", `wszystkie ${nazwy.length} lig z kalendarzem ZPN`, "kalendarz.ts / KAL_GEN");
  } else K.kalendarz = kom("brak", "województwo poza grą");
  // Nazwy oficjalne
  if (wGrze && sc[0]) { const n = [...new Set(sc.flatMap((x) => x.ligi.slice(4).map((l) => l.nazwa)))]; const bez = n.filter((x) => nazwaLigi(x) === x); K.nazwyOficjalne = bez.length === n.length ? kom("brak", "brak nazw oficjalnych") : kom("OK", `${n.length - bez.length}/${n.length} lig z nazwą oficjalną`, "nazwyLigOficjalne.ts", bez.length ? [`bez nazwy: ${bez.slice(0, 3).join(", ")}${bez.length > 3 ? "…" : ""}`] : undefined); }
  else K.nazwyOficjalne = kom("brak", "województwo poza grą");
  // Nagrody
  { const n = Object.values(NAGRODY_ZPN).find((x) => x.woj === w.woj); const zr = n ? [...n.ligi.flatMap((l) => l.zrodla), ...(n.pucharWoj?.zrodla ?? [])].map((x) => x.url) : [];
    K.nagrody = !n || n.status === "do-uzupelnienia" ? kom("brak", n ? `status: do uzupełnienia${n.uwagi ? ` — ${n.uwagi.slice(0, 120)}` : ""}` : "brak wpisu") : kom(zr.length ? "OK" : "bez źródła", `status: ${n.status}; nagród lig: ${n.ligi.length}${n.pucharWoj ? "; puchar wojewódzki" : ""}`, zr[0]); }
  // Licencje trenerskie
  { const sc0 = `${w.prefiks} — test`; const v = Object.fromEntries((["IV", "OKR", "A", "B"] as Szczebel[]).map((t) => [t, wymaganaLicencja(5, NAZWA_TYPU[t], sc0)]));
    const wer = werDla(w, "licencjeTrenerskie");
    const c = kom(wer.length ? "OK" : "bez źródła", fmtSz(v), wer.length ? undefined : "licencje.ts — wartości ogólne („uchwały PZPN/ZPN” bez numeru)");
    zweryfikuj(c, wer, (x) => { if (x.mech !== "licencjeTrenerskie") return null; const r = Object.entries(x.wartosci).filter(([k, val]) => v[k] !== val).map(([k, val]) => `${k}: gra UEFA ${v[k]}, regulamin UEFA ${val}`); return r.length ? r.join("; ") : null; });
    if (!wGrze) c.status = c.status === "niezgodne" ? "niezgodne" : "brak";
    K.licencjeTrenerskie = c; }
  // Kartki — przepis ogólnopolski (mecz.ts, puchar.ts) vs Regulamin Dyscyplinarny PZPN
  { const ligaOk = /kartki % 4 === 0\) \{ const pauza = z\.kartki >= 12 \? 2 : 1/.test(TXT.mecz); const pucharOk = /n === 2 \? 1 : n === 4 \? \(wm \? 1 : 2\) : n >= 6 && n % 2 === 0 \? 2 : 0/.test(TXT.puchar);
    const c = kom(ligaOk && pucharOk ? "OK" : "niezgodne", "liga: 4./8. żółta — 1 mecz, 12. i co 4. — 2 mecze; puchar: 2. — 1 mecz, 4. i co 2. — 2 mecze (osobna ewidencja)", "Regulamin Dyscyplinarny PZPN art. 58, 60");
    if (w.kod === "WM") (c.uwagi ??= []).push("WMZPN: 4. żółta w pucharze — 1 mecz (wyjątek w puchar.ts)");
    zweryfikuj(c, WERYF_PZPN.filter((x) => x.mech === "kartki"), () => (ligaOk && pucharOk ? null : "progi w silniku różne od Regulaminu Dyscyplinarnego"));
    K.kartki = c; }
  // Okna transferowe — przepis ogólnopolski
  K.oknaTransferowe = kom("bez źródła", "amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II", "kalendarz.ts — „uchwała PZPN o statusie zawodników” (bez numeru i paragrafu)", ["nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu"]);
  // Licencja klubowa — szczebel centralny
  K.licencjaKlubowa = kom("OK", "pojemność: ESA 4500, 1. Liga 2000, 2. Liga 900, 3. Liga 500; IV liga i niżej — bez kryterium pojemności w grze", "licencjaKlubowa.ts — podręczniki licencyjne PZPN 2025/26–2026/27",
    RECZNE.has(w.kod) || wGrze ? ["licencje ZPN dla IV ligi i niższych (np. Śl. ZPN — uchwała 32/24/Z) nie są modelowane"] : undefined);
  // Asystent przepisów — spójność z silnikiem
  K.asystentPrzepisow = !wGrze ? kom("brak", "województwo poza grą") : K.zmianyLiga.opis.includes("mecz na żywo") ? kom("niezgodne", "asystent (regulaZmian) pokazuje inne limity zmian niż mecz na żywo (zpn.zmiany)", "asystentPrzepisow.ts") : kom("OK", "wymogi przed meczem z regulaZmian — zgodne z meczem na żywo", "asystentPrzepisow.ts");
  // Symulacja
  const symulacje: WynikSym[] = [];
  if (wGrze && sc.length && !BEZ_SYM) {
    const wyb = SCIEZEK >= sc.length ? sc : [...new Set([0, Math.floor(sc.length / 2), sc.length - 1].slice(0, SCIEZEK))].map((i) => sc[i]);
    wyb.forEach((x, i) => { process.stderr.write(`  symulacja ${x.nazwa}…\n`); symulacje.push(symuluj(x, 1000 + i * 17 + w.kod.length)); });
    const bl = symulacje.flatMap((x) => x.bledy), os = symulacje.flatMap((x) => x.ostrzezenia);
    const dodatkowe = symulacje.flatMap((x) => x.granice.filter((g) => /dodatkowe awanse/.test(g.uwaga ?? ""))).length;
    K.symulacja = kom(bl.length ? "niezgodne" : os.length ? "niezgodne" : "OK", `${symulacje.length} ścieżek × ${SEZONY} sezonów: błędów ${bl.length}, odstępstw od regulaminu ${os.length}${dodatkowe ? `, sezonów z dodatkowymi awansami (spadki zależne) ${dodatkowe}` : ""}`, "silnik gry: nowySezon() na sztucznych tabelach", [...bl, ...os].slice(0, 8));
  } else K.symulacja = kom("brak", BEZ_SYM ? "pominięto (--bez-symulacji)" : "województwo poza grą — brak ścieżek do symulacji");
  return { klucz: w.klucz, woj: w.woj, kod: w.kod, stan, komorki: K, bilans: b, grupyGra: `${new Set(sc.flatMap((x) => x.ligi.slice(4).map((l) => l.nazwa))).size}`, symulacje };
}

// ——— różnice dla nowych województw (konfig generatora vs źródła / struktura) ———
function roznicePozaGra(r: RaportWoj): string[] {
  if (r.stan.startsWith("w grze (dane ręczne)")) return [];
  const out: string[] = [];
  for (const m of MECH) { const c = r.komorki[m.id]; if (c.status !== "OK" && m.id !== "kalendarz" && m.id !== "nazwyOficjalne" && m.id !== "symulacja" && m.id !== "asystentPrzepisow") out.push(`${m.nazwa}: ${c.status} — ${c.opis}${c.uwagi ? ` (${c.uwagi.join("; ")})` : ""}`); }
  for (const x of r.bilans?.bilans ?? []) if (x.status !== "OK" || /^uwaga/.test(x.ocena)) out.push(`Bilans ${x.szczebel} (${x.grup} gr.): ${x.ocena}`);
  const kf = konfig(r.klucz); for (const b of kf?.braki ?? []) out.push(`Brak w konfiguracji: ${b}`);
  return out;
}

// ——— HTML ———
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const KOLOR: Record<Status, string> = { OK: "#d9f2df", brak: "#eeeeee", niezgodne: "#f8d3cf", "bez źródła": "#fbecc2" };
function html(rap: RaportWoj[], poprawki: string[]): string {
  const naglowek = `<tr><th>Województwo</th>${MECH.map((m) => `<th>${esc(m.nazwa)}</th>`).join("")}</tr>`;
  const wiersze = rap.map((r) => `<tr><th title="${esc(r.stan)}">${esc(r.woj)}<br><small>${esc(r.kod)} · ${esc(r.stan)}</small></th>${MECH.map((m) => { const c = r.komorki[m.id]; return `<td style="background:${KOLOR[c.status]}" title="${esc(`${c.opis}${c.zrodlo ? `\nŹródło: ${c.zrodlo}` : ""}${c.uwagi ? `\n${c.uwagi.join("\n")}` : ""}`)}"><a href="#${r.klucz}-${m.id}">${esc(c.status)}${c.weryfikacja?.length ? " ✔" : ""}</a></td>`; }).join("")}</tr>`).join("\n");
  const szczegoly = rap.map((r) => `<section id="${r.klucz}"><h2>${esc(r.woj)} — ${esc(r.kod)} (${esc(r.stan)})</h2>
<table class="det"><tr><th>Mechanizm</th><th>Stan</th><th>Gra</th><th>Źródło w kodzie / konfiguracji</th><th>Weryfikacja zewnętrzna</th></tr>
${MECH.map((m) => { const c = r.komorki[m.id]; return `<tr id="${r.klucz}-${m.id}"><td>${esc(m.nazwa)}</td><td style="background:${KOLOR[c.status]}">${esc(c.status)}</td><td>${esc(c.opis)}${c.uwagi ? `<ul>${c.uwagi.map((u) => `<li>${esc(u)}</li>`).join("")}</ul>` : ""}</td><td>${esc(c.zrodlo ?? "—")}</td><td>${(c.weryfikacja ?? []).map((v) => `<div>${v.zgodne ? "✔" : "✗"} <a href="${esc(v.url)}">${esc(v.dokument)}</a>: ${esc(v.szczegoly)}</div>`).join("") || "—"}</td></tr>`; }).join("\n")}</table>
${r.bilans ? `<h3>Bilans łańcucha lig (realna liczba grup 2026/27)</h3><table class="det"><tr><th>Szczebel</th><th>Grup</th><th>Drużyn</th><th>Awansuje z niżej</th><th>Min. spadków</th><th>Wymagane spadki (min…max)</th><th>Ocena</th></tr>${r.bilans.bilans.map((x) => `<tr><td>${x.szczebel}</td><td>${x.grup}</td><td>${x.druzyn}</td><td>${x.awansZNizej}</td><td>${x.spadekMin}</td><td>${x.spadekWymagany.join("…")}</td><td style="background:${KOLOR[x.status]}">${esc(x.ocena)}</td></tr>`).join("")}</table>` : ""}
${r.symulacje.length ? `<h3>Symulacja (sztuczne tabele, ${SEZONY} sezony)</h3>${r.symulacje.map((s) => `<details><summary>${esc(s.sciezka)} — błędy ${s.bledy.length}, odstępstwa ${s.ostrzezenia.length}; liczebność IV→dół: ${esc(s.rozmiary.join(" | "))}</summary><table class="det"><tr><th>Sezon</th><th>Granica</th><th>Awans bezp. (reg.)</th><th>Awansowało</th><th>Min. spadków</th><th>Spadło</th><th>Przyszło z góry</th><th>Uwagi</th></tr>${s.granice.map((g) => `<tr><td>${g.sezon}</td><td>${esc(g.granica)}</td><td>${g.awansBezp}</td><td>${g.awansFakt}</td><td>${g.spadekMin}</td><td>${g.spadloFakt}</td><td>${g.zGory}</td><td>${esc(g.uwaga ?? "")}</td></tr>`).join("")}</table>${[...s.bledy, ...s.ostrzezenia].map((x) => `<div>• ${esc(x)}</div>`).join("")}</details>`).join("")}` : ""}
${roznicePozaGra(r).length ? `<h3>Różnice do przekazania generatorowi województw</h3><ul>${roznicePozaGra(r).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
</section>`).join("\n");
  const licz = (st: Status) => rap.reduce((a, r) => a + MECH.filter((m) => r.komorki[m.id].status === st).length, 0);
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Zgodność z przepisami PZPN/ZPN — Dziewiątka</title>
<style>body{font:13px/1.4 system-ui,sans-serif;margin:16px;color:#222}table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:3px 5px;vertical-align:top}
.mac th{font-size:11px}.mac td{text-align:center;font-size:11px;white-space:nowrap}.mac a{color:#222;text-decoration:none}.det td{font-size:12px}h2{margin-top:32px}small{color:#666;font-weight:normal}
.leg span{display:inline-block;padding:2px 8px;margin-right:6px;border:1px solid #ccc}</style></head><body>
<h1>Macierz zgodności z przepisami PZPN/ZPN</h1>
<p>Wygenerowano: ${new Date().toISOString().slice(0, 16).replace("T", " ")} · komenda <code>npx tsx scripts/zgodnosc/sprawdz.ts</code> · ✔ = sprawdzone z dokumentem źródłowym (zrodla.ts).</p>
<p class="leg">${(["OK", "bez źródła", "niezgodne", "brak"] as Status[]).map((s) => `<span style="background:${KOLOR[s]}">${s}: ${licz(s)}</span>`).join("")}</p>
<table class="mac">${naglowek}${wiersze}</table>
<h2>Lista poprawek</h2><ul>${poprawki.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
${szczegoly}</body></html>`;
}

// ——— główny przebieg ———
const rap: RaportWoj[] = [];
for (const w of WOJ16) {
  if (TYLKO && !TYLKO.includes(w.klucz)) continue;
  process.stderr.write(`${w.woj}…\n`);
  rap.push(ocen(w));
}
const poprawki = [
  ...POPRAWKI.map((p) => `[${p.stan}] ${p.woj} — ${p.opis} (${p.plik}; źródło: ${p.zrodlo})`),
  ...rap.filter((r) => RECZNE.has(r.kod)).flatMap((r) => MECH.filter((m) => r.komorki[m.id].status === "niezgodne").map((m) => `[do sprawdzenia] ${r.woj} — ${m.nazwa}: ${r.komorki[m.id].opis}`)),
  ...rap.filter((r) => RECZNE.has(r.kod)).flatMap((r) => MECH.filter((m) => r.komorki[m.id].status === "bez źródła" && !["oknaTransferowe", "licencjeTrenerskie"].includes(m.id)).map((m) => `[bez źródła] ${r.woj} — ${m.nazwa}: ${r.komorki[m.id].opis}`)),
];
const json = { wygenerowano: new Date().toISOString(), sezonySymulacji: SEZONY, mechanizmy: MECH, wojewodztwa: rap, poprawki: POPRAWKI, doSprawdzenia: poprawki, dlaGeneratora: Object.fromEntries(rap.map((r) => [r.klucz, roznicePozaGra(r)]).filter(([, v]) => (v as string[]).length)) };
fs.writeFileSync(path.join(WYJ, "zgodnosc.json"), JSON.stringify(json, null, 1));
fs.writeFileSync(path.join(WYJ, "zgodnosc.html"), html(rap, poprawki));
fs.writeFileSync(path.join(WYJ, "poprawki.md"), `# Lista poprawek (raport zgodności)\n\n${poprawki.map((p) => `- ${p}`).join("\n")}\n\n## Różnice dla województw z generatora (scripts/wojewodztwa)\n\n${Object.entries(json.dlaGeneratora).map(([k, v]) => `### ${k}\n${(v as string[]).map((x) => `- ${x}`).join("\n")}`).join("\n\n")}\n`);
// podsumowanie w konsoli
const pad = (t: string, n: number) => (t + " ".repeat(n)).slice(0, n);
console.log(pad("województwo", 22) + MECH.map((m) => pad(m.id.slice(0, 6), 7)).join(""));
const skrot: Record<Status, string> = { OK: "OK", brak: "--", niezgodne: "XX", "bez źródła": "?" };
for (const r of rap) console.log(pad(r.woj, 22) + MECH.map((m) => pad(skrot[r.komorki[m.id].status] + (r.komorki[m.id].weryfikacja?.length ? "✔" : ""), 7)).join(""));
console.log(`\nWynik: ${path.join(WYJ, "zgodnosc.html")} (+ zgodnosc.json, poprawki.md)`);
