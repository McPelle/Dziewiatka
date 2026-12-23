import { wplywProjektu } from "./projektTrybuny";
import { elastycznosc, mnoznikPopytu, type KontekstPopytu } from "./finanseRealia/bilety";
import { AFILIACJE, DERBY, PRZYJAZNIE, RYWALE_PATRONOW } from "../data/derby";
import type { StanGry } from "./types";
import { RELACJE_KIBICOW } from "../data/relacjeKibicow";
import { druzynaKibicowId } from "./kibiceRelacje/druzyna";
import { AFILIACJE_DODATKOWE, WROGIE_OBOZY, ZGODNE_OBOZY } from "../data/obozy";
// Wydajność (scripts/wydajnosc): jestDerby/jestPrzyjazn są wołane tysiące razy na kolejkę (kronika świata, rywalizacje,
// frekwencja) — zamiast przeglądać za każdym razem całe listy relacji (~1000 par) i Object.values(AFILIACJE), trzymamy
// indeksy par. Odbudowa, gdy listy urosną (np. DERBY.push przy własnym klubie) — wynik identyczny z dawnym przeglądem.
const parA = (a: string, b: string) => (a < b ? a + "\n" + b : b + "\n" + a);
let _patroni: { n: number; zbior: Set<string> } | null = null;
const afil = (n: string): string | undefined => {
  const p = AFILIACJE_DODATKOWE[n] ?? AFILIACJE[n]; if (p !== undefined) return p;
  const ile = Object.keys(AFILIACJE).length + Object.keys(AFILIACJE_DODATKOWE).length;
  if (!_patroni || _patroni.n !== ile) _patroni = { n: ile, zbior: new Set([...Object.values(AFILIACJE_DODATKOWE), ...Object.values(AFILIACJE)]) };
  return _patroni.zbior.has(n) ? n : undefined; // patron sam dla siebie
};
type IndeksPar = { klucz: string; dl: number[]; derby: Map<string, string>; przyjaznie: Map<string, string>; zgoda: Map<string, { nazwa?: string; typ: string }>; kosa: Map<string, { nazwa?: string }>; wrogie: Set<string>; zgodne: Set<string> };
let _ix: IndeksPar | null = null;
function indeks(): IndeksPar {
  // szybki test długości list (bez składania tekstu klucza przy każdym z tysięcy wywołań na kolejkę)
  if (_ix && _ix.dl[0] === DERBY.length && _ix.dl[1] === PRZYJAZNIE.length && _ix.dl[2] === RELACJE_KIBICOW.length && _ix.dl[3] === RYWALE_PATRONOW.length && _ix.dl[4] === WROGIE_OBOZY.length && _ix.dl[5] === ZGODNE_OBOZY.length) return _ix;
  const dl = [DERBY.length, PRZYJAZNIE.length, RELACJE_KIBICOW.length, RYWALE_PATRONOW.length, WROGIE_OBOZY.length, ZGODNE_OBOZY.length];
  const klucz = dl.join("|");
  const ix: IndeksPar = { klucz, dl, derby: new Map(), przyjaznie: new Map(), zgoda: new Map(), kosa: new Map(), wrogie: new Set(), zgodne: new Set() };
  const pierwszy = <T>(m: Map<string, T>, k: string, v: T) => { if (!m.has(k)) m.set(k, v); };
  for (const d of DERBY) pierwszy(ix.derby, parA(d.a, d.b), d.nazwa);
  for (const p of PRZYJAZNIE) pierwszy(ix.przyjaznie, parA(p.a, p.b), p.nazwa);
  for (const r of RELACJE_KIBICOW) {
    if (r.typ === "kosa") pierwszy(ix.kosa, parA(r.a, r.b), { nazwa: r.nazwa });
    else pierwszy(ix.zgoda, parA(r.a, r.b), { nazwa: r.nazwa, typ: r.typ });
  }
  for (const [p, q] of [...RYWALE_PATRONOW, ...WROGIE_OBOZY]) ix.wrogie.add(parA(p, q));
  for (const [p, q] of ZGODNE_OBOZY) ix.zgodne.add(parA(p, q));
  return (_ix = ix);
}
/** Ostatnia dynamiczna relacja kibiców pary (zerwana zgoda / nowy układ) — bez kopiowania listy. */
function relacjaDyn(s: StanGry, a: string, b: string) {
  const t = s.relacjeDyn; if (!t) return undefined;
  for (let i = t.length - 1; i >= 0; i--) { const r = t[i]; if ((r.a === a && r.b === b) || (r.a === b && r.b === a)) return r; }
  return undefined;
}
import { los, rnd, zLosem, ziarnoZ } from "./losuj";
import { tabelaLigi, WIDZOWIE } from "./swiat";

/** Czy dwaj patroni (np. Arka vs Lechia) to wrogie obozy kibicowskie. */
function wrogiePatrony(x: string, y: string): boolean {
  return indeks().wrogie.has(parA(x, y));
}

/** Zwraca nazwę derbów, jeśli mecz dwóch klubów to mecz podwyższonego ryzyka (albo null). */
export function jestDerby(s: StanGry, domId: string, goscId: string): string | null {
  // rezerwy (II, III) = kibice pierwszej drużyny (kibiceRelacje/druzyna.ts, sprzed łatki 1.9); własne rezerwy — nie derby
  const fa = druzynaKibicowId(s, domId), fb = druzynaKibicowId(s, goscId);
  if (!fa || !fb || fa.id === fb.id) return null;
  const a = fa.nazwa, b = fb.nazwa;
  const dyn = relacjaDyn(s, a, b);
  if (dyn) return dyn.typ === "kosa" ? `Mecz podwyższonego ryzyka (zerwana zgoda ${a} – ${b})` : null;
  // zgoda / układ wg potwierdzonych relacji ma pierwszeństwo — taki mecz nie jest meczem podwyższonego ryzyka
  const ix = indeks(), para = parA(a, b);
  if (ix.zgoda.has(para)) return null;
  const d = ix.derby.get(para); if (d != null) return d;
  const kosa = ix.kosa.get(para); if (kosa) return kosa.nazwa ?? `Mecz podwyższonego ryzyka (kosa kibicowska ${a} – ${b})`;
  // Patronat kibicowski: wrogie obozy (np. Arka vs Lechia, Wisła vs Cracovia) = mecz podwyższonego ryzyka.
  const pa = afil(a), pb = afil(b);
  if (pa && pb && pa !== pb && wrogiePatrony(pa, pb)) return `Mecz podwyższonego ryzyka (kibice: ${pa} vs ${pb})`;
  // Niższe ligi: ten sam ośrodek = lokalne derby (ale nie klub ze swoimi rezerwami).
  const kd = s.kluby[domId], kg = s.kluby[goscId];
  if (!kd.miasto || !kg.miasto || kd.miasto !== kg.miasto) return null;
  // Rezerwy/ten sam klub: połączone polem albo dzielą rdzeń nazwy (poza nazwą miasta).
  const rdzen = (nazwa: string, miasto: string) =>
    nazwa.replace(miasto, "").replace(/\bI{1,3}\b/g, "").toLowerCase().split(/[\s-]+/).filter((w) => w.length >= 3);
  const r1 = rdzen(kd.nazwa, kd.miasto), r2 = rdzen(kg.nazwa, kg.miasto);
  const tenSamKlub = kd.rezerwaId === goscId || kg.rezerwaId === domId || kd.rezerwaDla === goscId || kg.rezerwaDla === domId
    || (!!kd.rezerwaDla && kd.rezerwaDla === kg.rezerwaDla) || r1.some((w) => r2.includes(w));
  if (tenSamKlub) return null;
  return `Derby miasta ${kd.miasto}`;
}

/** Zwraca nazwę meczu przyjaźni (zgoda kibicowska), jeśli to taki mecz — inaczej null. */
export function jestPrzyjazn(s: StanGry, domId: string, goscId: string): string | null {
  const fa = druzynaKibicowId(s, domId), fb = druzynaKibicowId(s, goscId); // rezerwy = pierwsza drużyna (jak jestDerby)
  if (!fa || !fb || fa.id === fb.id) return null;
  const a = fa.nazwa, b = fb.nazwa;
  const dyn = relacjaDyn(s, a, b);
  if (dyn) return dyn.typ === "kosa" ? null : dyn.typ === "zgoda" ? `Nowa zgoda kibicowska ${a} – ${b}` : `Nowy układ kibicowski ${a} – ${b}`;
  const ix = indeks(), para = parA(a, b);
  const p = ix.przyjaznie.get(para); if (p != null) return p;
  const z = ix.zgoda.get(para); if (z) return z.nazwa ?? (z.typ === "zgoda" ? `Zgoda kibicowska ${a} – ${b}` : `Układ kibicowski ${a} – ${b}`);
  // Patronat kibicowski: ten sam obóz (np. oba kluby kibicują Arce) = zgoda kibicowska.
  const pa = afil(a), pb = afil(b);
  if (pa && pb && pa === pb && a !== pb && b !== pa) return `Mecz przyjaźni (wspólny patronat: ${pa})`;
  if (pa && pb && pa !== pb && ix.zgodne.has(parA(pa, pb))) return `Mecz zgodowych obozów (${pa} & ${pb})`;
  return null;
}

// SIL-022: tabela ligi liczona raz na stan rozgrywek (wcześniej pełna tabela z małymi tabelami H2H dla KAŻDEGO meczu).
const _tabele = new WeakMap<object, { klucz: string; tab: ReturnType<typeof tabelaLigi> }>();
function tabelaZPamieci(s: StanGry, liga: StanGry["ligi"][number] | undefined): ReturnType<typeof tabelaLigi> {
  if (!liga) return tabelaLigi(s, liga as never);
  let zagrane = 0; for (const w of liga.wyniki) if (w) zagrane++;
  const klucz = `${s.sezon}|${s.kolejka}|${zagrane}|${liga.kluby.length}`;
  const c = _tabele.get(liga);
  if (c && c.klucz === klucz) return c.tab;
  const tab = tabelaLigi(s, liga);
  _tabele.set(liga, { klucz, tab });
  return tab;
}
/** Frekwencja na meczu domowym: im lepiej drużyna gra i wyżej jest, tym więcej kibiców; derby/przyjaźń = komplet.
 * `bonus` dolicza się do mnożnika (derby ~0.45, mecz przyjaźni ~0.4). */
export function frekwencja(s: StanGry, domId: string, goscId: string, bonus = 0, kont: KontekstPopytu = {}): number {
  // 2.1.19 (zgłoszenie sesji 2): rozrzut frekwencji z ziarna meczu (sezon, kolejka, gospodarz, gość), nie z globalnego strumienia —
  // kariera zawodnika i menedżera zużywają losowania w innej kolejności, a ten sam mecz ma mieć tę samą frekwencję (jak kara w bezpieczenstwo).
  // Jedno losowanie ze strumienia zużyte jak dotąd (dawny los(0.9, 1.12)) — reszta gry losuje dalej bez przesunięcia.
  rnd();
  const rozrzut = zLosem({ ziarno: ziarnoZ(`frekwencja|${s.sezon}|${s.kolejka}|${domId}|${goscId}`) }, () => los(0.9, 1.12));
  return frekwencjaZLosem(s, domId, goscId, bonus, rozrzut, undefined, kont);
}
/** P86: prognoza frekwencji bez losowania (środek przedziału ×1,01) — ekran cen biletów; `cena` — rozważana cena (×bazowa). */
export function frekwencjaOczekiwana(s: StanGry, domId: string, goscId: string, bonus = 0, cena?: number, kont: KontekstPopytu = {}): number {
  return frekwencjaZLosem(s, domId, goscId, bonus, 1.01, cena, kont);
}
function frekwencjaZLosem(s: StanGry, domId: string, goscId: string, bonus: number, rozrzut: number, cenaTestowa?: number, kont: KontekstPopytu = {}): number {
  const k = s.kluby[domId];
  const liga = s.ligi[k.poziom - 1];
  const tab = tabelaZPamieci(s, liga);
  const idx = tab.findIndex((w) => w.klubId === domId);
  const row = idx >= 0 ? tab[idx] : undefined;
  const n = Math.max(2, tab.length);
  const posF = idx >= 0 ? 1 - idx / (n - 1) : 0.5; // 1 = lider tabeli
  const ppg = row && row.m > 0 ? row.pkt / (row.m * 3) : 0.45; // forma punktowa 0..1
  // Atrakcyjność rywala: słynny (wysoka renoma) albo z wyższej ligi gość ściąga więcej kibiców.
  const g = s.kluby[goscId];
  const przeciwnikF = g ? g.renoma * 0.3 + Math.max(0, k.poziom - g.poziom) * 0.18 : 0;
  const base = WIDZOWIE[k.poziom - 1] * (0.5 + k.renoma * 0.7);
  const trybF = (k.trybuny ?? []).reduce((a, t) => a + wplywProjektu(t).frek * Math.min(1, t.miejsca / Math.max(1, k.pojemnosc)) * 2, 0); // zadaszenie, sektor rodzinny, komfort
  const mult = 0.55 + posF * 0.35 + ppg * 0.35 + bonus + przeciwnikF + Math.min(0.08, trybF);
  // B3 (tylko klub gracza): cena biletu wpływa na frekwencję „z bramki" (elastyczność), karnety dają próg obecności.
  const moj = domId === s.mojKlub;
  const cena = moj ? (cenaTestowa ?? s.cenaBiletu ?? 1) : 1;
  // 2.1.19 P86: elastyczność wg meczu (derby, forma, pogoda, pora) — jedna reguła (finanseRealia/bilety) dla rozliczenia i prognozy
  const elast = moj ? mnoznikPopytu(cena, elastycznosc({ forma: ppg, derby: !!jestDerby(s, domId, goscId), ...kont })) : 1; // drożej → mniej kibiców
  const w = Math.round(base * mult * rozrzut * elast);
  const karnF = moj ? Math.round((s.karnety ?? 0) * k.pojemnosc) : 0; // posiadacze karnetów przychodzą zawsze
  return Math.min(k.pojemnosc, Math.max(karnF, Math.max(30, w)));
}

/** P86 (MODEL, bez przepisu): mnożnik elastyczności cenowej biletów — derby ×0,5, rywal z wyższej ligi albo o dużo wyższej
 *  renomie ×0,75, forma punktowa: dobra (≥ 0,6 pkt możliwych) ×0,85, słaba (≤ 0,3) ×1,2. 1 = jak dotąd (0,4 na jednostkę ceny). */
export function elastycznoscMeczu(s: StanGry, domId: string, goscId: string, ppg?: number): number {
  const k = s.kluby[domId], g = s.kluby[goscId]; if (!k || !g) return 1;
  let e = 1;
  if (jestDerby(s, domId, goscId)) e *= 0.5;
  else if (g.poziom < k.poziom || g.renoma - k.renoma >= 0.25) e *= 0.75;
  if (ppg != null) { if (ppg >= 0.6) e *= 0.85; else if (ppg <= 0.3) e *= 1.2; }
  return e;
}

/** Atut własnego boiska wg wypełnienia stadionu (pusty ~1.05, komplet ~1.17) + bonus derbowy. */
export function atutBoiska(widzowie: number, pojemnosc: number, derby: boolean): number {
  const fill = pojemnosc > 0 ? Math.min(1, widzowie / pojemnosc) : 0.5;
  return 1.05 + fill * 0.12 + (derby ? 0.04 : 0);
}
