// Rdzeń sezonu pucharów europejskich (bez StanGry): graf etapów LM → LE → LK, przesunięcia listy dostępu (obrońcy tytułów,
// nieparzyste liczby drużyn), przetwarzanie dzień po dniu (losowania, mecze, rozstrzygnięcia), tabela fazy ligowej 1–36
// z kryteriami UEFA, faza pucharowa, punkty współczynników i premie. Deterministyczne (ziarno + id meczu).
// ŹRÓDŁA: REG_LM art. 3–4 (lista dostępu, przesunięcia), 13–19 (losowania, faza ligowa), 18 (kryteria tabeli), 19–22 (faza pucharowa),
// ANNEX_D (współczynniki), OKOLNIK_PREMIE (premie). Szczegóły w README.md.
import type { Etap, MeczU, ParaU, Rozg, SezonUefa, StanRozg, Uczestnik, WierszLP } from "./typy";
import { dodajDni, hasz, poisson, rng } from "./los";
import { dataKolejkiLP, datyEtapu, dzienDwumeczu, godzinaEliminacji, godzinaPucharowa } from "./terminy";
import { koszyki, kolejkiMeczow, losujEliminacje, losujFazeLigowa, paryKPO, paryR16 } from "./losowania";
import { MINIMUM_FAZY, bonusFazyLigowej, bonusRundy, czyElim, doTysiecznych, porownajWsp, punktyMeczu, punktyOdpadnieciaLK } from "./wspolczynniki";
import { PREMIA_ETAPU, PREMIE, premiaFilaru, premiaMiejsca, rundaElim } from "./premie";
import { NAZWA_R, nazwaEtapu } from "./dostep";

export const ROZG: Rozg[] = ["LM", "LE", "LK"];
/** Dokąd idą zwycięzcy etapu eliminacji. */
export const ZW: Record<Rozg, Partial<Record<Etap, Etap>>> = {
  LM: { Q1: "Q2M", Q2M: "Q3M", Q2L: "Q3L", Q3M: "POM", Q3L: "POL", POM: "LP", POL: "LP" },
  LE: { Q1: "Q2M", Q2M: "Q3L", Q3M: "POM", Q3L: "POM", POM: "LP" },
  LK: { Q1: "Q2L", Q2M: "Q3M", Q2L: "Q3L", Q3M: "POM", Q3L: "POL", POM: "LP", POL: "LP" },
};
/** Dokąd spadają przegrani (LM → LE → LK); brak wpisu = koniec rozgrywek. */
export const PR: Record<Rozg, Partial<Record<Etap, [Rozg, Etap]>>> = {
  LM: { Q1: ["LK", "Q2M"], Q2M: ["LE", "Q3M"], Q2L: ["LE", "Q3L"], Q3M: ["LE", "POM"], Q3L: ["LE", "LP"], POM: ["LE", "LP"], POL: ["LE", "LP"] },
  LE: { Q1: ["LK", "Q2L"], Q2M: ["LK", "Q3L"], Q3M: ["LK", "POM"], Q3L: ["LK", "POL"], POM: ["LK", "LP"] },
  LK: {},
};
/** Kolejność etapów eliminacji wg terminów (przepływy idą tylko „w przód”). */
export const KOLEJNOSC: [Rozg, Etap][] = [
  ["LM", "Q1"], ["LE", "Q1"], ["LK", "Q1"],
  ["LM", "Q2M"], ["LM", "Q2L"], ["LE", "Q2M"], ["LK", "Q2M"], ["LK", "Q2L"],
  ["LM", "Q3M"], ["LM", "Q3L"], ["LE", "Q3M"], ["LE", "Q3L"], ["LK", "Q3M"], ["LK", "Q3L"],
  ["LM", "POM"], ["LM", "POL"], ["LE", "POM"], ["LK", "POM"], ["LK", "POL"],
  ["LM", "LP"], ["LE", "LP"], ["LK", "LP"],
];
export const KO: Etap[] = ["KPO", "R16", "QF", "SF", "F"];
const ROZMIAR_LP = 36;

// ——————————————————————— PLAN SEZONU: przesunięcia listy dostępu ———————————————————————
type Bezp = Record<Rozg, Partial<Record<Etap, string[]>>>;
/** Liczby drużyn w etapach dla danych wejść bezpośrednich (przepływy zwycięzców i przegranych). */
export function policzEtapy(b: Bezp): Record<Rozg, Partial<Record<Etap, number>>> {
  const c: Record<Rozg, Partial<Record<Etap, number>>> = { LM: {}, LE: {}, LK: {} };
  for (const [r, e] of KOLEJNOSC) c[r][e] = (c[r][e] ?? 0) + (b[r][e]?.length ?? 0);
  for (const [r, e] of KOLEJNOSC) {
    if (e === "LP") continue;
    const n = c[r][e] ?? 0; const pol = Math.floor(n / 2);
    const z = ZW[r][e]; if (z) c[r][z] = (c[r][z] ?? 0) + Math.ceil(n / 2); // nieparzysta liczba: najwyżej notowany ma wolny los
    const p = PR[r][e]; if (p) c[p[0]][p[1]] = (c[p[0]][p[1]] ?? 0) + pol;
  }
  return c;
}
/** Przesunięcia: parzyste liczby w eliminacjach (najlepszy wg współczynnika awansuje o etap), faza ligowa = 36 (wolne miejsce
 *  — dwie najwyżej notowane drużyny bezpośrednio z rundy play-off; nadmiar — dwie najniżej notowane do play-off). */
export function zbalansuj(b: Bezp, wsp: (k: string) => number, chronione: Set<string>, nazwa: (k: string) => string = (k) => k): string[] {
  const log: string[] = [];
  // przesunięcia listy dostępu: współczynnik klubowy (przy równym — klucz)
  const najlepszy = (l: string[]) => [...l].sort((x, y) => wsp(y) - wsp(x) || x.localeCompare(y))[0];
  const najgorszy = (l: string[]) => [...l].filter((x) => !chronione.has(x)).sort((x, y) => wsp(x) - wsp(y) || x.localeCompare(y))[0];
  const przenies = (k: string, z: [Rozg, Etap], na: [Rozg, Etap], powod: string) => {
    b[z[0]][z[1]] = (b[z[0]][z[1]] ?? []).filter((x) => x !== k); (b[na[0]][na[1]] ??= []).push(k);
    log.push(`${nazwa(k)}: ${z[0]} ${z[1]} → ${na[0]} ${na[1]} (${powod})`);
  };
  const pominiete = new Set<string>();
  // etapy, z których przepływ (zwycięzcy lub przegrani) trafia do etapu [r, e]
  const zasilajace = (r: Rozg, e: Etap): [Rozg, Etap][] => KOLEJNOSC.filter(([fr, fe]) => (fr === r && ZW[fr][fe] === e) || (PR[fr][fe]?.[0] === r && PR[fr][fe]?.[1] === e));
  const naprzod = (r: Rozg, f: Etap, powod: string) => { for (let i = 0; i < 2; i++) przenies(najlepszy(b[r][f]!), [r, f], [r, ZW[r][f]!], powod); };
  for (let it = 0; it < 400; it++) {
    const c = policzEtapy(b);
    // 1) parzystość eliminacji (w kolejności terminów)
    const odd = KOLEJNOSC.find(([r, e]) => e !== "LP" && (c[r][e] ?? 0) % 2 === 1 && !pominiete.has(r + e));
    if (odd) {
      const [r, e] = odd; const z = ZW[r][e]!;
      // a) najwyżej notowana drużyna bezpośrednia awansuje o etap („wolny los”)
      if (b[r][e]?.length) { przenies(najlepszy(b[r][e]!), [r, e], [r, z], "nieparzysta liczba drużyn — awans najwyżej notowanej"); continue; }
      // b) najniżej notowana drużyna etapu następnego schodzi o etap
      if (z !== "LP" && b[r][z]?.length) { const k = najgorszy(b[r][z]!); if (k) { przenies(k, [r, z], [r, e], "nieparzysta liczba drużyn — najniżej notowana o etap niżej"); continue; } }
      // c) etap złożony tylko z przepływów: dwie najwyżej notowane drużyny etapu zasilającego przechodzą o etap wyżej (−1 przepływ)
      const f = zasilajace(r, e).find(([fr, fe]) => (b[fr][fe]?.length ?? 0) >= 2 && ZW[fr][fe] !== "LP");
      if (f) { naprzod(f[0], f[1], "nieparzysta liczba drużyn w etapie zasilanym — przesunięcie w etapie wcześniejszym"); continue; }
      pominiete.add(r + e); continue;
    }
    // 2) faza ligowa = 36
    const r = ROZG.find((x) => (c[x].LP ?? 0) !== ROZMIAR_LP); if (!r) break;
    const d = ROZMIAR_LP - (c[r].LP ?? 0);
    const doLP = (Object.entries(ZW[r]) as [Etap, Etap][]).filter(([, t]) => t === "LP").map(([f]) => f);
    if (d > 0) {
      const f = doLP.filter((x) => (b[r][x]?.length ?? 0) >= 2).sort((x, y) => (b[r][y]?.length ?? 0) - (b[r][x]?.length ?? 0))[0];
      if (f) { naprzod(r, f, "wolne miejsce w fazie ligowej (obrońca tytułu z miejsca krajowego / przesunięcie)"); continue; }
      const i = ROZG.indexOf(r); const nast = ROZG[i + 1];
      if (nast && b[nast].LP?.length) { przenies(najlepszy(b[nast].LP!), [nast, "LP"], [r, "LP"], "wolne miejsce w fazie ligowej"); continue; }
      break;
    } else {
      const f = doLP[0]; const lp = (b[r].LP ?? []).filter((x) => !chronione.has(x));
      if (f && lp.length >= 2) { for (let i = 0; i < 2; i++) przenies(najgorszy(b[r].LP!)!, [r, "LP"], [r, f], "nadmiar drużyn w fazie ligowej"); continue; }
      break;
    }
  }
  // Awaryjnie (układ samych przepływów, np. nieparzysty etap bez drużyn bezpośrednich → nadmiar w fazie ligowej LK): pojedyncze
  // przesunięcie drużyny bezpośredniej o etap (najniżej notowane wstecz, najwyżej notowane naprzód), które zbliża fazy ligowe do 36.
  const odchyl = () => { const c = policzEtapy(b); return ROZG.reduce((a2, x) => a2 + Math.abs((c[x].LP ?? 0) - ROZMIAR_LP), 0); };
  for (let it = 0; it < 12 && odchyl() > 0; it++) {
    const przed = odchyl(); let ruch: { ks: string[]; z: [Rozg, Etap]; na: [Rozg, Etap]; po: number } | null = null;
    for (const [r, e] of KOLEJNOSC) {
      if (e === "LP") continue;
      const poprz = (Object.entries(ZW[r]) as [Etap, Etap][]).find(([, t]) => t === e)?.[0];
      const kand = [...(b[r][e] ?? [])].filter((k) => !chronione.has(k)).sort((x, y) => wsp(x) - wsp(y) || x.localeCompare(y));
      for (const ile of [1, 2, 3, 4]) for (const [ks, na] of [[kand.slice(0, ile), poprz], [kand.slice(-ile).reverse(), ZW[r][e]]] as [string[], Etap | undefined][]) {
        if (ks.length < ile || !na) continue;
        b[r][e] = b[r][e]!.filter((x) => !ks.includes(x)); (b[r][na] ??= []).push(...ks);
        const po = odchyl(); if (po < przed && (!ruch || po < ruch.po || (po === ruch.po && ks.length < ruch.ks.length))) ruch = { ks, z: [r, e], na: [r, na], po };
        b[r][na] = b[r][na]!.filter((x) => !ks.includes(x)); b[r][e]!.push(...ks);
      }
    }
    if (!ruch) break;
    for (const k of ruch.ks) przenies(k, ruch.z, ruch.na, "wyrównanie faz ligowych do 36 drużyn");
  }
  return log;
}

export interface WejscieSezonu { rok: number; ziarno: number; ranking: string[]; rankingZrodlo: string; obroncy: SezonUefa["obroncy"]; uczestnicy: Uczestnik[] }
/** Tworzy sezon: wejścia bezpośrednie (po przesunięciach), planowane liczby drużyn. */
export function utworzSezon(w: WejscieSezonu): SezonUefa {
  const uczestnicy: Record<string, Uczestnik> = {};
  const b: Bezp = { LM: {}, LE: {}, LK: {} };
  for (const u of w.uczestnicy) { if (!u.start || uczestnicy[u.k]) continue; uczestnicy[u.k] = u; (b[u.start.r][u.start.e] ??= []).push(u.k); }
  const chronione = new Set(Object.values(w.obroncy).filter(Boolean) as string[]);
  const przesuniecia = zbalansuj(b, (k) => uczestnicy[k]?.wsp ?? 0, chronione, (k) => uczestnicy[k]?.nazwa ?? k);
  const c = policzEtapy(b);
  const rozg = {} as Record<Rozg, StanRozg>;
  for (const r of ROZG) rozg[r] = { r, wejscia: Object.fromEntries(Object.entries(b[r]).map(([e, l]) => [e, [...(l ?? [])]])), pary: {}, losowano: {}, liczby: c[r] };
  for (const k of Object.keys(uczestnicy)) { const u = uczestnicy[k]; const st = (Object.entries(b) as [Rozg, Partial<Record<Etap, string[]>>][]).flatMap(([r, x]) => (Object.entries(x) as [Etap, string[]][]).filter(([, l]) => l.includes(k)).map(([e]) => ({ r, e }))); if (st[0]) u.start = st[0]; }
  const klubyKraju: Record<string, number> = {};
  for (const u of Object.values(uczestnicy)) klubyKraju[u.kraj] = (klubyKraju[u.kraj] ?? 0) + 1;
  return { wersja: 1, rok: w.rok, ziarno: w.ziarno, ranking: w.ranking, rankingZrodlo: w.rankingZrodlo, obroncy: w.obroncy, uczestnicy, mecze: {}, rozg,
    przydzialPL: [], pktKlub: {}, pktKraj: {}, klubyKraju, odpadl: {}, premie: {}, dziennik: [], przetworzono: dodajDni(`${w.rok}-06-01`, -1), przesuniecia };
}

// ——————————————————————— PRZETWARZANIE DZIEŃ PO DNIU ———————————————————————
export interface WynikU { strz?: [number, 0 | 1, string][]; gd: number; gg: number; dg?: boolean; k?: [number, number]; zolte?: [number, number]; czerwone?: [number, number]; widzowie?: number; sedzia?: string; obiekt?: string; pirotechnika?: number; zt?: string; ids?: [string, string] }
export interface Kontekst { para?: ParaU; decydujacy: boolean; agregat?: [number, number]; neutralny: boolean } // agregat — przed meczem: [gospodarz, gość]
export interface Silnik {
  /** Mecz klubu gracza (lub inny wymagający świata gry) — zwraca wynik albo undefined (symulacja modelem). */
  graj?: (m: MeczU, sz: SezonUefa, k: Kontekst) => WynikU | undefined;
  /** Po każdym meczu (np. obsada sędziowska, widzowie, pirotechnika dla polskich klubów). */
  poMeczu?: (m: MeczU, sz: SezonUefa) => void;
  /** Siła drużyny w dniu meczu (polskie kluby — z kadry gry). */
  sila?: (k: string, sz: SezonUefa) => number | undefined;
  /** Kadra drużyny do składu meczowego i strzelców (polskie — zawodnicy gry, zagraniczne — prawdziwe kadry; brak — bez strzelców). */
  kadra?: (k: string, sz: SezonUefa) => ZawodnikSkladu[] | undefined;
}
export interface ZawodnikSkladu { n: string; poz: "BR" | "OBR" | "POM" | "NAP"; nr?: number }
/** Statystyka strzelców (jak oficjalna UEFA — od fazy ligowej; eliminacje osobno): klucz „klub|nazwisko” → gole. */
const WAGA_GOLA: Record<ZawodnikSkladu["poz"], number> = { BR: 0.01, OBR: 0.7, POM: 2.2, NAP: 5 };
/** Skład wyjściowy z kadry (deterministycznie z ziarna meczu): 1 BR, 4 OBR, 3–4 POM, 2–3 NAP; rotacja wg kolejności kadry. */
export function skladMeczu(kadra: ZawodnikSkladu[], R: () => number): ZawodnikSkladu[] {
  const po = (p: ZawodnikSkladu["poz"]) => kadra.filter((z) => z.poz === p);
  const wybierz = (l: ZawodnikSkladu[], n: number) => { const pula = l.slice(0, Math.max(n, Math.min(l.length, n + 2))); const out: ZawodnikSkladu[] = []; const kop = [...pula];
    while (out.length < n && kop.length) { const i = Math.floor(R() * R() * kop.length); out.push(kop.splice(i, 1)[0]); } return out; }
  const nap = R() < 0.5 ? 2 : 3;
  return [...wybierz(po("BR"), 1), ...wybierz(po("OBR"), 4), ...wybierz(po("POM"), 10 - 4 - nap), ...wybierz(po("NAP"), nap)];
}
function przypiszStrzelcow(sz: SezonUefa, m: MeczU, s: Silnik) {
  if (!s.kadra || m.gd == null) return;
  const R = rng(sz.ziarno, m.id, "strzelcy"); // osobny strumień — wyniki nie zależą od dostępności kadr
  const strz: [number, 0 | 1, string][] = [];
  const minuty = (n: number, dg: boolean) => Array.from({ length: n }, () => 1 + Math.floor(R() * (dg ? 120 : 93))).sort((a, b) => a - b);
  for (const [strona, k, gole] of [[0, m.d, m.gd], [1, m.g, m.gg!]] as [0 | 1, string, number][]) {
    if (!gole) continue;
    const kad = s.kadra(k, sz); if (!kad?.length) continue;
    const xi = skladMeczu(kad, R); if (!xi.length) continue;
    const suma = xi.reduce((a, z) => a + WAGA_GOLA[z.poz], 0);
    for (const min of minuty(gole, !!m.dg)) {
      if (R() < 0.04) { strz.push([min, strona, "samobójczy"]); continue; }
      let x = R() * suma; const z = xi.find((y) => (x -= WAGA_GOLA[y.poz]) <= 0) ?? xi[xi.length - 1];
      strz.push([min, strona, z.n]);
      if (!czyElim(m.e)) { const kl = `${k}|${z.n}`; const t = ((sz.strzelcy ??= {})[m.r] ??= {}); t[kl] = (t[kl] ?? 0) + 1; }
    }
  }
  if (strz.length) m.strz = strz.sort((a, b) => a[0] - b[0]);
}
/** Najlepsi strzelcy rozgrywek (od fazy ligowej, jak statystyki UEFA). */
export function krolowieStrzelcow(sz: SezonUefa, r: Rozg, ile = 20): { k: string; nazwa: string; klub: string; gole: number }[] {
  return Object.entries(sz.strzelcy?.[r] ?? {}).map(([kl, g]) => { const i = kl.lastIndexOf("|"); const k = kl.slice(0, i); return { k, nazwa: kl.slice(i + 1), klub: sz.uczestnicy[k]?.nazwa ?? k, gole: g }; })
    .sort((a, b) => b.gole - a.gole || a.nazwa.localeCompare(b.nazwa)).slice(0, ile);
}
const sledzony = (k: string, sz: SezonUefa) => k.startsWith("pl:") || k === sz.mojKlub;
function premia(sz: SezonUefa, k: string, za: string, eur: number, data: string) {
  if (!sledzony(k, sz) || eur <= 0) return;
  (sz.premie[k] ??= []).push({ za, eur: Math.round(eur), data });
}
function pkt(sz: SezonUefa, k: string, klub: number, kraj: number) {
  if (klub) sz.pktKlub[k] = Math.round(((sz.pktKlub[k] ?? 0) + klub) * 1000) / 1000;
  const kr = sz.uczestnicy[k]?.kraj; if (kr && kraj) sz.pktKraj[kr] = Math.round(((sz.pktKraj[kr] ?? 0) + kraj) * 1000) / 1000;
}
function wpis(sz: SezonUefa, data: string, tekst: string, r?: Rozg, pl?: boolean) { sz.dziennik.push({ data, tekst, r, pl }); if (sz.dziennik.length > 400) sz.dziennik.splice(0, sz.dziennik.length - 400); }
const nz = (sz: SezonUefa, k: string) => sz.uczestnicy[k]?.nazwa ?? k;
const polski = (k: string) => k.startsWith("pl:");

/** Przetwarza sezon do dnia `data` włącznie (idempotentne; nadrabia pominięte dni). */
export function przetworzDo(sz: SezonUefa, data: string, s: Silnik = {}) {
  let d = dodajDni(sz.przetworzono ?? `${sz.rok}-05-31`, 1);
  const koniec = data < `${sz.rok + 1}-06-30` ? data : `${sz.rok + 1}-06-30`;
  let poDniach: Map<string, MeczU[]> | null = null;
  const indeks = () => { poDniach = new Map(); for (const m of Object.values(sz.mecze)) if (m.gd == null) { const l = poDniach.get(m.data) ?? []; l.push(m); poDniach.set(m.data, l); } return poDniach; };
  while (d <= koniec && !sz.gotowy) {
    let nowe = false;
    for (const r of ROZG) nowe = losujGotowe(sz, r, d) || nowe;
    const mapa: Map<string, MeczU[]> = nowe || !poDniach ? indeks() : poDniach;
    const dzis = (mapa.get(d) ?? []).sort((a, b) => a.id.localeCompare(b.id));
    for (const m of dzis) if (m.gd == null) zagraj(sz, m, s);
    for (const r of ROZG) zamknijFazeLigowa(sz, r, d);
    if (ROZG.every((r) => sz.rozg[r].mistrz)) { sz.gotowy = true; zakonczSezon(sz, d); }
    sz.przetworzono = d; d = dodajDni(d, 1);
  }
}

function dodajMecz(sz: SezonUefa, m: MeczU) { sz.mecze[m.id] = m; }
function nowaPara(sz: SezonUefa, r: Rozg, e: Etap, i: number, a: string, b: string, daty: string[], godz: string, rew?: string): ParaU {
  const id = `${r}-${e}-${i}`;
  const p: ParaU = { id, r, e, a, b, mecze: [] };
  if (e === "F") {
    dodajMecz(sz, { id: `${id}-0`, r, e, n: 0, data: daty[0], godz: "21:00", d: a, g: b, para: id, neutr: true }); p.mecze.push(`${id}-0`);
  } else {
    dodajMecz(sz, { id: `${id}-1`, r, e, n: 1, data: daty[0], godz, d: a, g: b, para: id }); dodajMecz(sz, { id: `${id}-2`, r, e, n: 2, data: rew ?? daty[1], godz, d: b, g: a, para: id });
    p.mecze.push(`${id}-1`, `${id}-2`);
  }
  return p;
}

/** Losowania etapów, których wszyscy uczestnicy są znani. Zwraca true, jeśli powstały nowe mecze. */
function losujGotowe(sz: SezonUefa, r: Rozg, d: string): boolean {
  const st = sz.rozg[r]; let nowe = false;
  const R = (e: string) => rng(sz.ziarno, sz.rok, "losowanie", r, e);
  for (const e of ["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL"] as Etap[]) {
    const n = st.liczby[e] ?? 0; if (!n || st.losowano[e]) continue;
    let w = st.wejscia[e] ?? []; if (w.length < n) continue;
    if (w.length % 2 === 1) { // wolny los dla najwyżej notowanej drużyny (etap złożony z przepływów, bez możliwości przesunięcia)
      const naj = [...w].sort((a, b) => porownajWsp(sz.uczestnicy[a], sz.uczestnicy[b]) || a.localeCompare(b))[0];
      w = w.filter((x) => x !== naj); (st.wejscia[ZW[r][e]!] ??= []).push(naj);
      wpis(sz, d, `🎟 ${nz(sz, naj)} — wolny los w ${NAZWA_R_DOP_[r]} (${nazwaEtapu(r, e)}): nieparzysta liczba drużyn, awans najwyżej notowanej.`, r, polski(naj));
    }
    const pary = losujEliminacje(w.map((k) => ({ k, kraj: sz.uczestnicy[k].kraj, wsp: sz.uczestnicy[k].wsp, tb: sz.uczestnicy[k].tb })), R(e));
    const daty = datyEtapu(r, e, sz.rok)!;
    st.pary[e] = pary.map(([a, b], i) => nowaPara(sz, r, e, i, a, b, daty, godzinaEliminacji(hasz(`${a}|${b}`))));
    st.losowano[e] = d; nowe = true;
    const pl = pary.filter(([a, b]) => polski(a) || polski(b));
    for (const [a, b] of pl) wpis(sz, d, `🎱 Losowanie — ${NAZWA_R[r]}, ${nazwaEtapu(r, e)}: ${nz(sz, a)} — ${nz(sz, b)} (1. mecz ${daty[0].slice(8)}.${daty[0].slice(5, 7)}).`, r, true);
  }
  // faza ligowa
  if (!st.losowano.LP && (st.wejscia.LP?.length ?? 0) >= ROZMIAR_LP) {
    const lp = st.wejscia.LP!.slice(0, ROZMIAR_LP);
    const pierwsi = r === "LM" ? [sz.obroncy.LM].filter((x): x is string => !!x && lp.includes(x)) : [];
    const kraje = Object.fromEntries(lp.map((k) => [k, sz.uczestnicy[k].kraj]));
    const lk = r === "LK";
    for (let proba = 0; proba < 30; proba++) {
      const rr = rng(sz.ziarno, sz.rok, "faza-ligowa", r, proba);
      const kosz = koszyki(lp.map((k) => ({ k, kraj: kraje[k], wsp: sz.uczestnicy[k].wsp, tb: sz.uczestnicy[k].tb })), lk ? 6 : 4, pierwsi);
      const mecze = losujFazeLigowa(kosz, kraje, lk, rr); if (!mecze) continue;
      const kol = kolejkiMeczow(mecze, lk ? 6 : 8, rr); if (!kol) continue;
      st.koszyki = kosz; st.lpMecze = [];
      const wKolejce: number[] = new Array(lk ? 6 : 8).fill(0);
      const kolejnosc = mecze.map((m, i) => ({ m, i, md: kol[i] + 1 })).sort((a, b) => a.md - b.md || a.i - b.i);
      for (const { m, md } of kolejnosc) {
        const slot = wKolejce[md - 1]++;
        const { data, godz } = dataKolejkiLP(r, md, sz.rok, slot);
        const id = `${r}-LP-${md}-${slot}`;
        dodajMecz(sz, { id, r, e: "LP", n: 0, md, data, godz, d: m[0], g: m[1] }); st.lpMecze.push(id);
      }
      break;
    }
    st.losowano.LP = d; nowe = true;
    // premie: start w fazie ligowej + filar wartości (pozycja wg współczynnika wśród 36)
    const wgWsp = [...lp].sort((a, b) => porownajWsp(sz.uczestnicy[a], sz.uczestnicy[b]));
    for (const k of lp) { premia(sz, k, `${NAZWA_R[r]} — udział w fazie ligowej`, PREMIE.start[r], d); premia(sz, k, `${NAZWA_R[r]} — filar wartości (${wgWsp.indexOf(k) + 1}. wg współczynnika)`, premiaFilaru(r, wgWsp.indexOf(k) + 1), d); }
    for (const k of lp.filter(polski)) wpis(sz, d, `🎱 Faza ligowa ${NAZWA_R_DOP_[r]}: ${nz(sz, k)} w koszyku ${(st.koszyki?.findIndex((x) => x.includes(k)) ?? 0) + 1} — rywale: ${rywaleLP(sz, r, k).map((x) => nz(sz, x)).join(", ")}.`, r, true);
    if (r === "LK") for (const u of Object.values(sz.uczestnicy)) if (u.mistrz && !ROZG.some((x) => sz.rozg[x].wejscia.LP?.includes(u.k))) premia(sz, u.k, "Premia solidarnościowa dla mistrza kraju (bez fazy ligowej)", PREMIE.mistrzBezFazy, d);
  }
  // faza pucharowa
  if (st.ranking && !st.losowano.KPO) {
    const p = paryKPO(st.ranking, R("KPO")); const daty = datyEtapu(r, "KPO", sz.rok)!;
    st.pary.KPO = p.map(([roz, nie], i) => nowaPara(sz, r, "KPO", i, nie, roz, [dzienDwumeczu(r, "KPO", daty[0], i), dzienDwumeczu(r, "KPO", daty[1], i)], godzinaPucharowa(r, "KPO", i)));
    st.losowano.KPO = d; nowe = true;
  }
  const gotowe = (e: Etap) => (st.pary[e]?.length ?? 0) > 0 && st.pary[e]!.every((p) => p.zw);
  if (st.losowano.KPO && !st.losowano.R16 && gotowe("KPO")) {
    const p = paryR16(st.ranking!, st.pary.KPO!.map((x) => x.zw!), R("R16")); const daty = datyEtapu(r, "R16", sz.rok)!;
    st.pary.R16 = p.map(([roz, ryw], i) => nowaPara(sz, r, "R16", i, ryw, roz, [dzienDwumeczu(r, "R16", daty[0], i), dzienDwumeczu(r, "R16", daty[1], i)], godzinaPucharowa(r, "R16", i)));
    st.losowano.R16 = d; nowe = true;
  }
  for (const [e, poprz] of [["QF", "R16"], ["SF", "QF"], ["F", "SF"]] as [Etap, Etap][]) {
    if (st.losowano[e] || !gotowe(poprz)) continue;
    const zw = st.pary[poprz]!.map((x) => x.zw!); const daty = datyEtapu(r, e, sz.rok)!; const rr = R(e);
    const out: ParaU[] = [];
    for (let i = 0; i + 1 < zw.length; i += 2) { const [a, b] = rr() < 0.5 ? [zw[i], zw[i + 1]] : [zw[i + 1], zw[i]]; out.push(nowaPara(sz, r, e, i / 2, a, b, [dzienDwumeczu(r, e, daty[0], i / 2), dzienDwumeczu(r, e, daty[1] ?? daty[0], i / 2)], godzinaPucharowa(r, e, i / 2))); }
    st.pary[e] = out; st.losowano[e] = d; nowe = true;
  }
  return nowe;
}
const NAZWA_R_DOP_: Record<Rozg, string> = { LM: "Ligi Mistrzów", LE: "Ligi Europy", LK: "Ligi Konferencji" };
export function rywaleLP(sz: SezonUefa, r: Rozg, k: string): string[] {
  return (sz.rozg[r].lpMecze ?? []).map((id) => sz.mecze[id]).filter((m) => m && (m.d === k || m.g === k)).sort((a, b) => (a.md ?? 0) - (b.md ?? 0)).map((m) => (m.d === k ? m.g : m.d));
}

/** Model meczu AI: Poisson, λ = 1,3·e^(0,03·Δsiły) × atut gospodarza 1,12 (zrodla MODEL_SILY). */
export function lambdy(sd: number, sg: number, neutralny: boolean): [number, number] {
  const h = neutralny ? 1 : 1.12; const d = Math.max(-40, Math.min(40, sd - sg));
  const kl = (x: number) => Math.max(0.15, Math.min(4.5, x));
  return [kl(1.3 * Math.exp(0.03 * d) * h), kl(1.3 * Math.exp(-0.03 * d) / h)];
}
function symuluj(sz: SezonUefa, m: MeczU, k: Kontekst, s: Silnik): WynikU {
  const R = rng(sz.ziarno, sz.rok, "mecz", m.id);
  const sd = s.sila?.(m.d, sz) ?? sz.uczestnicy[m.d].sila, sg = s.sila?.(m.g, sz) ?? sz.uczestnicy[m.g].sila;
  const [ld, lg] = lambdy(sd, sg, k.neutralny);
  const w: WynikU = { gd: poisson(ld, R), gg: poisson(lg, R) };
  if (k.decydujacy) {
    const [ad, ag] = k.agregat ?? [0, 0];
    if (ad + w.gd === ag + w.gg) {
      w.dg = true; w.gd += poisson(ld / 3, R); w.gg += poisson(lg / 3, R);
      if (ad + w.gd === ag + w.gg) {
        const p = Math.max(0.35, Math.min(0.65, 0.5 + 0.008 * (sd - sg)));
        const wyg = 3 + Math.floor(R() * 3), prz = Math.max(1, wyg - 1 - (R() < 0.35 ? 1 : 0));
        w.k = R() < p ? [wyg, prz] : [prz, wyg];
      }
    }
  }
  // kartki: mecze polskich klubów i (P94) cała faza ligowa — punkty dyscyplinarne są kryterium tabeli (art. 18.01 j); losowane
  // na końcu, więc wyniki meczów się nie zmieniają
  if (polski(m.d) || polski(m.g) || m.e === "LP") { w.zolte = [poisson(1.9, R), poisson(2.1, R)]; w.czerwone = [R() < 0.05 ? 1 : 0, R() < 0.06 ? 1 : 0]; }
  return w;
}

function zagraj(sz: SezonUefa, m: MeczU, s: Silnik) {
  const st = sz.rozg[m.r];
  const para = m.para ? st.pary[m.e]?.find((p) => p.id === m.para) : undefined;
  let agregat: [number, number] | undefined;
  if (m.n === 2 && para) { const m1 = sz.mecze[para.mecze[0]]; agregat = [m1.gg ?? 0, m1.gd ?? 0]; } // gospodarz rewanżu = gość 1. meczu
  const k: Kontekst = { para, decydujacy: m.n === 2 || m.e === "F", agregat: m.n === 2 ? agregat : m.e === "F" ? [0, 0] : undefined, neutralny: !!m.neutr };
  const w = s.graj?.(m, sz, k) ?? symuluj(sz, m, k, s);
  Object.assign(m, { gd: w.gd, gg: w.gg }, w.dg ? { dg: true } : {}, w.k ? { k: w.k } : {}, w.zolte ? { zolte: w.zolte } : {}, w.czerwone ? { czerwone: w.czerwone } : {},
    w.widzowie ? { widzowie: w.widzowie } : {}, w.sedzia ? { sedzia: w.sedzia } : {}, w.obiekt ? { obiekt: w.obiekt } : {}, w.pirotechnika ? { pirotechnika: w.pirotechnika } : {}, w.zt ? { zt: w.zt } : {}, w.ids ? { ids: w.ids } : {});
  if (sz.mojKlub && (m.d === sz.mojKlub || m.g === sz.mojKlub)) m.gracz = true;
  if (w.strz) { m.strz = w.strz; if (!czyElim(m.e)) for (const [, st0, n] of w.strz) if (n !== "samobójczy") { const kk = st0 ? m.g : m.d; const t0 = ((sz.strzelcy ??= {})[m.r] ??= {}); t0[`${kk}|${n}`] = (t0[`${kk}|${n}`] ?? 0) + 1; } }
  else przypiszStrzelcow(sz, m, s);
  s.poMeczu?.(m, sz);
  // punkty (rzuty karne nie zmieniają wyniku dla współczynnika — mecz kończy się remisem)
  const wd: 0 | 0.5 | 1 = m.gd! > m.gg! ? 1 : m.gd === m.gg ? 0.5 : 0; const wg = (1 - wd) as 0 | 0.5 | 1;
  const [kd, cd] = punktyMeczu(m.e, wd), [kg, cg] = punktyMeczu(m.e, wg);
  pkt(sz, m.d, kd, cd); pkt(sz, m.g, kg, cg);
  if (m.e === "LP") {
    for (const [kk, ww] of [[m.d, wd], [m.g, wg]] as [string, number][]) if (ww > 0) premia(sz, kk, `${NAZWA_R[m.r]} — ${ww === 1 ? "zwycięstwo" : "remis"} w fazie ligowej (${nz(sz, kk === m.d ? m.g : m.d)})`, ww === 1 ? PREMIE.wygrana[m.r] : PREMIE.remis[m.r], m.data);
  }
  if (polski(m.d) || polski(m.g)) wpis(sz, m.data, `⚽ ${NAZWA_R[m.r]}, ${m.e === "LP" ? `faza ligowa (${m.md}. kolejka)` : nazwaEtapu(m.r, m.e)}${m.n ? (m.n === 1 ? ", 1. mecz" : ", rewanż") : ""}: ${nz(sz, m.d)} — ${nz(sz, m.g)} ${tekstWyniku(m)}.`, m.r, true);
  if (para && (m.n === 2 || m.e === "F")) rozstrzygnij(sz, para, m.data);
}
export function tekstWyniku(m: MeczU): string {
  if (m.gd == null) return "–";
  return `${m.gd}:${m.gg}${m.dg ? " po dogr." : ""}${m.k ? ` (k. ${m.k[0]}:${m.k[1]})` : ""}`;
}
/** Wynik dwumeczu z perspektywy drużyny `a` (np. „3:2 (2:1, 1:1 po dogr.)”). */
export function wynikPary(sz: SezonUefa, p: ParaU): string {
  if (!p.mecze.length) return p.w ?? "–";
  const ms = p.mecze.map((id) => sz.mecze[id]).filter(Boolean); let a = 0, b = 0;
  for (const m of ms) { if (m.gd == null) continue; if (m.d === p.a) { a += m.gd; b += m.gg!; } else { a += m.gg!; b += m.gd; } }
  const ost = ms[ms.length - 1];
  return ms.length === 1 ? tekstWyniku(ms[0]) : `${a}:${b} (${ms.map((m) => `${m.gd ?? "–"}:${m.gg ?? "–"}`).join(", ")}${ost?.dg ? ", po dogr." : ""}${ost?.k ? `, k. ${ost.k[0]}:${ost.k[1]}` : ""})`;
}
/** Zwycięzca pary (suma bramek, dogrywka, karne). */
export function zwyciezcaPary(sz: SezonUefa, p: ParaU): string | undefined {
  const ms = p.mecze.map((id) => sz.mecze[id]); if (ms.some((m) => m.gd == null)) return undefined;
  let a = 0, b = 0; for (const m of ms) { if (m.d === p.a) { a += m.gd!; b += m.gg!; } else { a += m.gg!; b += m.gd!; } }
  if (a !== b) return a > b ? p.a : p.b;
  const ost = ms[ms.length - 1]; if (!ost.k) return ost.d; // awaryjnie
  return ost.k[0] > ost.k[1] ? ost.d : ost.g;
}

function rozstrzygnij(sz: SezonUefa, p: ParaU, d: string) {
  const zw = zwyciezcaPary(sz, p)!; const pr = zw === p.a ? p.b : p.a; p.zw = zw; p.pr = pr;
  const { r, e } = p; const st = sz.rozg[r];
  p.w = wynikPary(sz, p);
  // zapis gry: mecze eliminacji bez polskich klubów zostają tylko jako wynik dwumeczu (oszczędność miejsca)
  if (czyElim(e) && !sledzony(p.a, sz) && !sledzony(p.b, sz)) { for (const id of p.mecze) delete sz.mecze[id]; p.mecze = []; }
  if (czyElim(e)) {
    // premie za rozegrane rundy eliminacji LM/LE (I–III)
    if (r !== "LK" && !e.startsWith("PO")) for (const k of [zw, pr]) premia(sz, k, `${NAZWA_R[r]} — ${nazwaEtapu(r, e)}`, PREMIE.rundaElim, d);
    if (r === "LM" && e.startsWith("PO")) premia(sz, pr, "Liga Mistrzów — przegrany play-off", PREMIE.przegranyPOLM, d);
    const z = ZW[r][e]!; (st.wejscia[z] ??= []).push(zw);
    const dok = PR[r][e];
    if (dok) { (sz.rozg[dok[0]].wejscia[dok[1]] ??= []).push(pr); if (polski(pr)) wpis(sz, d, `↘ ${nz(sz, pr)} odpada z ${NAZWA_R_DOP_[r]} i gra dalej w ${NAZWA_R[dok[0]] === "Liga Europy" ? "Lidze Europy" : "Lidze Konferencji"} (${nazwaEtapu(dok[0], dok[1])}).`, r, true); }
    else {
      sz.odpadl[pr] = { r, e }; pkt(sz, pr, punktyOdpadnieciaLK(e), 0);
      premia(sz, pr, `Liga Konferencji — odpadnięcie w eliminacjach (${rundaElim(e)})`, PREMIE.odpadLK[rundaElim(e)] ?? 0, d);
      if (polski(pr)) wpis(sz, d, `✖ ${nz(sz, pr)} kończy europejskie puchary (${NAZWA_R[r]}, ${nazwaEtapu(r, e)}).`, r, true);
    }
    if (polski(zw)) wpis(sz, d, `✔ ${nz(sz, zw)} awansuje: ${NAZWA_R[r]} — ${z === "LP" ? "FAZA LIGOWA!" : nazwaEtapu(r, z)}.`, r, true);
    return;
  }
  // faza pucharowa
  sz.odpadl[pr] = { r, e };
  if (e === "F") {
    st.mistrz = zw; st.finalista = pr;
    premia(sz, zw, `${NAZWA_R[r]} — zwycięstwo w finale`, PREMIE.zwyciezca[r], d);
    wpis(sz, d, `🏆 ${nz(sz, zw)} zdobywa ${r === "LM" ? "Ligę Mistrzów" : r === "LE" ? "Ligę Europy" : "Ligę Konferencji"}! Finał z ${nz(sz, pr)}: ${tekstWyniku(sz.mecze[p.mecze[0]])}.`, r, polski(zw) || polski(pr));
    return;
  }
  const nast: Etap = e === "KPO" ? "R16" : e === "R16" ? "QF" : e === "QF" ? "SF" : "F";
  osiagnieto(sz, r, zw, nast, d);
  if (polski(zw) || polski(pr)) wpis(sz, d, `${polski(zw) ? "✔" : "✖"} ${NAZWA_R[r]}, ${nazwaEtapu(r, e)}: ${nz(sz, zw)} lepszy od ${nz(sz, pr)}.`, r, true);
}
/** Drużyna dotarła do etapu fazy pucharowej: premia i bonus współczynnika (od 1/8 finału). */
function osiagnieto(sz: SezonUefa, r: Rozg, k: string, e: Etap, d: string) {
  const pr = PREMIA_ETAPU[e]?.[r]; if (pr) premia(sz, k, `${NAZWA_R[r]} — ${nazwaEtapu(r, e)}`, pr, d);
  if (e !== "KPO") pkt(sz, k, bonusRundy(r), bonusRundy(r));
}

/** Tabela fazy ligowej z kryteriami UEFA (art. 18): punkty, różnica bramek, bramki, bramki na wyjeździe, zwycięstwa, zwycięstwa
 *  na wyjeździe, punkty rywali, różnica bramek rywali, bramki rywali, punkty dyscyplinarne (P94: żółta 1, czerwona 3 — mniej wyżej),
 *  współczynnik klubowy; przy pełnej równości — kolejność alfabetyczna nazw (UEFA: ta sama pozycja, alfabetycznie). Źródła: README. */
export function tabelaLP(sz: SezonUefa, r: Rozg): WierszLP[] {
  const st = sz.rozg[r]; const t: Record<string, WierszLP> = {};
  const w = (k: string) => (t[k] ??= { k, m: 0, z: 0, r: 0, p: 0, bz: 0, bs: 0, bw: 0, zw: 0, pkt: 0 });
  for (const k of st.wejscia.LP?.slice(0, ROZMIAR_LP) ?? []) w(k);
  for (const id of st.lpMecze ?? []) {
    const m = sz.mecze[id]; if (!m || m.gd == null) continue;
    const D = w(m.d), G = w(m.g); D.m++; G.m++; D.bz += m.gd; D.bs += m.gg!; G.bz += m.gg!; G.bs += m.gd; G.bw += m.gg!;
    if (m.gd > m.gg!) { D.z++; D.pkt += 3; G.p++; } else if (m.gd < m.gg!) { G.z++; G.zw++; G.pkt += 3; D.p++; } else { D.r++; G.r++; D.pkt++; G.pkt++; }
    D.dys = (D.dys ?? 0) + punktyDyscyplinarneUefa(m, 0); G.dys = (G.dys ?? 0) + punktyDyscyplinarneUefa(m, 1);
  }
  const ryw = (k: string) => rywaleLP(sz, r, k).map((x) => t[x]).filter(Boolean);
  const sum = (k: string, f: (x: WierszLP) => number) => ryw(k).reduce((a, x) => a + f(x), 0);
  return Object.values(t).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || b.bw - a.bw || b.z - a.z || b.zw - a.zw
    || sum(b.k, (x) => x.pkt) - sum(a.k, (x) => x.pkt) || sum(b.k, (x) => x.bz - x.bs) - sum(a.k, (x) => x.bz - x.bs) || sum(b.k, (x) => x.bz) - sum(a.k, (x) => x.bz)
    || (a.dys ?? 0) - (b.dys ?? 0)
    || porownajWsp(sz.uczestnicy[a.k], sz.uczestnicy[b.k]) || (sz.uczestnicy[a.k]?.nazwa ?? a.k).localeCompare(sz.uczestnicy[b.k]?.nazwa ?? b.k, "pl") || a.k.localeCompare(b.k));
}
/** P94 — punkty dyscyplinarne UEFA (art. 18.01 j regulaminów LM/LE/LK): żółta 1, czerwona 3 (strona 0 gospodarz, 1 gość). */
export function punktyDyscyplinarneUefa(m: Pick<MeczU, "zolte" | "czerwone">, strona: 0 | 1): number { return (m.zolte?.[strona] ?? 0) + 3 * (m.czerwone?.[strona] ?? 0); }
function zamknijFazeLigowa(sz: SezonUefa, r: Rozg, d: string) {
  const st = sz.rozg[r]; if (st.ranking || !st.lpMecze?.length) return;
  if (st.lpMecze.some((id) => sz.mecze[id]?.gd == null)) return;
  const t = tabelaLP(sz, r); st.tabela = t; st.ranking = t.map((x) => x.k);
  // zapis gry: po fazie ligowej zostają mecze polskich klubów (tabela 1–36 jest zapisana)
  st.lpMecze = st.lpMecze.filter((id) => { const m = sz.mecze[id]; if (m && (sledzony(m.d, sz) || sledzony(m.g, sz))) return true; delete sz.mecze[id]; return false; });
  t.forEach((x, i) => {
    const miejsce = i + 1; const b = bonusFazyLigowej(r, miejsce); pkt(sz, x.k, b, b);
    premia(sz, x.k, `${NAZWA_R[r]} — ${miejsce}. miejsce w fazie ligowej`, premiaMiejsca(r, miejsce), d);
    if (miejsce <= 8) osiagnieto(sz, r, x.k, "R16", d); else if (miejsce <= 24) osiagnieto(sz, r, x.k, "KPO", d); else sz.odpadl[x.k] = { r, e: "LP" };
    if (polski(x.k)) wpis(sz, d, `📊 ${NAZWA_R[r]} — koniec fazy ligowej: ${nz(sz, x.k)} na ${miejsce}. miejscu (${x.pkt} pkt) — ${miejsce <= 8 ? "prosto do 1/8 finału!" : miejsce <= 24 ? "play-off fazy pucharowej" : "koniec gry w Europie"}.`, r, true);
  });
}
function zakonczSezon(sz: SezonUefa, d: string) {
  // minimum punktów klubowych dla uczestników fazy ligowej LE/LK (nie wlicza się do kraju)
  for (const r of ["LE", "LK"] as Rozg[]) for (const k of sz.rozg[r].wejscia.LP?.slice(0, ROZMIAR_LP) ?? []) if ((sz.pktKlub[k] ?? 0) < MINIMUM_FAZY[r]) sz.pktKlub[k] = MINIMUM_FAZY[r];
  wpis(sz, d, `🏁 Sezon ${sz.rok}/${String(sz.rok + 1).slice(2)} w pucharach europejskich zakończony: LM — ${nz(sz, sz.rozg.LM.mistrz!)}, LE — ${nz(sz, sz.rozg.LE.mistrz!)}, LK — ${nz(sz, sz.rozg.LK.mistrz!)}.`);
}

/** Współczynnik sezonowy federacji (suma punktów / liczba klubów). */
export function wspSezonuKraju(sz: SezonUefa, kraj: string): number {
  const n = sz.klubyKraju[kraj] ?? 0; return n ? doTysiecznych((sz.pktKraj[kraj] ?? 0) / n) : 0; // Annex D.3 / D.7
}
/** Najdalszy etap drużyny w sezonie (do archiwum/UI). */
export function doszedl(sz: SezonUefa, k: string): { r: Rozg; e: Etap; opis: string } {
  for (const r of ROZG) {
    const st = sz.rozg[r];
    if (st.mistrz === k) return { r, e: "F", opis: `${NAZWA_R[r]} — zwycięzca` };
    if (st.finalista === k) return { r, e: "F", opis: `${NAZWA_R[r]} — finał` };
  }
  for (const r of ROZG) {
    const st = sz.rozg[r];
    for (const e of ["SF", "QF", "R16", "KPO"] as Etap[]) if (st.pary[e]?.some((p) => p.a === k || p.b === k)) return { r, e, opis: `${NAZWA_R[r]} — ${nazwaEtapu(r, e)}` };
    if (st.wejscia.LP?.includes(k)) return { r, e: "LP", opis: `${NAZWA_R[r]} — faza ligowa${st.ranking ? ` (${st.ranking.indexOf(k) + 1}. miejsce)` : ""}` };
  }
  const o = sz.odpadl[k]; if (o) return { ...o, opis: `${NAZWA_R[o.r]} — ${nazwaEtapu(o.r, o.e)}` };
  const u = sz.uczestnicy[k]; return u?.start ? { ...u.start, opis: `${NAZWA_R[u.start.r]} — ${nazwaEtapu(u.start.r, u.start.e)}` } : { r: "LK", e: "Q1", opis: "—" };
}
