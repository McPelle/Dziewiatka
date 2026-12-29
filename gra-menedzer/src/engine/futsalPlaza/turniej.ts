// Sesja 3 (2.1.19) — wspólny silnik rozgrywek w tle dla hali i plaży: grupy (każdy z każdym, jeden lub dwa mecze), mini-turnieje,
// mecze pucharowe (jeden mecz lub dwumecz), Final Four. Jedna funkcja dla wszystkich nowych rozgrywek (turnieje zimowe, ligi kobiet,
// MMP plażowe, puchary europejskie, turnieje reprezentacji) — zawsze symulowane, ten sam kod w 4 karierach. Każda rozgrywka ma własny
// tag losu (losFP(s, <tag>, …)); ligi, puchary, finały i młodzież z 2.1.17–2.1.18 nie są ruszane.
// Zasady punktów: futsal 3/1/0 (remis możliwy w grupie), plaża 3 / 2 po dogrywce / 1 po karnych (Przepisy Gry w Piłkę Nożną Plażową FIFA
// 2024/25, Law 10.2 — mecz zawsze z rozstrzygnięciem). Dogrywka: futsal 2×5 min (Futsal LotG 2025/26, Law 10.2), plaża 3 min.
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { isoB } from "../smaczkiB/stan";
import type { Dyscyplina } from "./typy";

export interface DruzynaT { nazwa: string; kraj: string; sila: number; polska?: boolean }
export interface MeczT { a: number; b: number; ga: number; gb: number; data: string; etap: string; dom: number; dogr?: boolean; karne?: [number, number] }
/** Definicja etapu (z katalogu — nie w zapisie). `dni` — przesunięcia meczów od daty etapu (kolejki grupy / mecze dwumeczu). */
export interface DefEtapu {
  kod: string; nazwa: string; data: string; typ: "grupy" | "ko" | "dwumecz" | "final4";
  grupa?: number; awans?: number; najlepsze?: { miejsce: number; ile: number }; rewanz?: boolean;
  wchodza?: number[];                 // indeksy drużyn, które dołączają w tym etapie (rozstawione)
  bezAwansu?: number[];               // etap równoległy: drużyny z wcześniejszego etapu, które tu NIE grają (np. Path A / Path B)
  zEtapu?: string[];                  // skąd awansują uczestnicy (domyślnie poprzedni etap)
  wycinek?: Partial<Record<string, [number, number]>>;
  reszta?: boolean;                   // uczestnicy = drużyny etapu źródłowego, które NIE awansowały (np. runda spadkowa) // tylko część awansu etapu źródłowego (np. zwycięzcy grup i najlepszy z drugich)
  neutralny?: boolean; pierwszyUSlabszego?: boolean; bezDogrywki?: boolean; dni?: number[];
  /** grupy z losowania organizatora: indeksy drużyn; liczba ≥ 1000 = (liczba − 1000)-ty uczestnik z etapów źródłowych (np. zwycięzca grupy rundy wstępnej) */
  grupyStale?: number[][]; grupaStala?: number[]; // grupy z regulaminu / jedna znana grupa (reszta losowana)            // grupy z regulaminu (regiony, miejsca z tabeli) zamiast losowania
  losuj?: boolean; gospodarzSlabszy?: boolean; // losowanie par (bez rozstawienia) i gospodarz — słabsza drużyna (niższa klasa)
  pary?: [[number, number], [number, number]][]; // pary z tabel etapu źródłowego: [[grupa, miejsce], [grupa, miejsce]] (gospodarz 1. meczu — pierwsza)
  /** 2.1.22: pary zakazane (kraje drużyn) — w grupach z losowania: zwycięzca etapu źródłowego (≥ 1000) wymieniany z drużyną na tej samej pozycji
   *  następnej pasującej grupy; w losowaniu par i drabince — drużyna przesuwana do następnej pasującej pary (regulaminy UEFA). */
  zakazane?: [string, string][];
  /** 2.1.22: losowanie par z dwóch koszyków — pierwsze `rozstawieni` uczestników to rozstawieni (druga pozycja pary, rewanż u siebie),
   *  reszta — nierozstawieni (pierwsza pozycja, 1. mecz u siebie); osobny los `tag`. */
  pule?: { tag: string; rozstawieni: number };
  /** 2.1.22: drabinka z poprzedniej rundy — zwycięzca pary 1 z 2, 3 z 4 … (bez nowego losowania). */
  drabinka?: boolean;
}
export interface EtapT { kod: string; grupy?: number[][]; mecze: MeczT[]; awans: number[]; tabele?: WierszT[][] }
export interface WierszT { i: number; m: number; pkt: number; bz: number; bs: number }
export interface EdycjaT {
  key: string; kod: string; nazwa: string; dysc: Dyscyplina; sezon: number; tag: string;
  druzyny: DruzynaT[]; etapy: EtapT[]; klasyfikacja?: number[]; koniec?: boolean; pokazane?: number;
  osoby: Record<string, number>;      // zid → indeks drużyny osoby
}

const poisson = (r: ReturnType<typeof losFP>, lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
export const dodajDni = (data: string, dni: number) => { const [y, m, d] = data.split("-").map(Number); return isoB(new Date(y, m - 1, d + dni)); };
export const wygranyT = (m: MeczT) => (m.karne ? (m.karne[0] > m.karne[1] ? m.a : m.b) : m.ga > m.gb ? m.a : m.ga < m.gb ? m.b : -1);

/** Mecz (model: Poisson, siła drużyn; futsal ok. 3 gole drużyny na 40 min, plaża ok. 4 na 36 min — jak w lidze gry). */
export function meczT(s: StanGry, E: EdycjaT, nr: string, a: number, b: number, o: { etap: string; data: string; dom: number; rozstrzygnij: boolean; doGoli?: [number, number]; bezDogrywki?: boolean }): MeczT {
  const r = losFP(s, E.tag, E.key, nr); const D = E.druzyny;
  const lam = E.dysc === "futsal" ? 3 : 4; const sa = D[a].sila + (o.dom === a ? 3 : 0), sb = D[b].sila + (o.dom === b ? 3 : 0);
  const m: MeczT = { a, b, ga: poisson(r, lam * Math.exp((sa - sb) / 45)), gb: poisson(r, lam * Math.exp((sb - sa) / 45)), data: o.data, etap: o.etap, dom: o.dom };
  const [ta, tb] = o.doGoli ?? [0, 0];
  const rozstrz = o.rozstrzygnij || E.dysc === "plaza";
  if (!rozstrz || m.ga + ta !== m.gb + tb) return m;
  if (!o.bezDogrywki) {
    const d = (E.dysc === "futsal" ? 10 / 40 : 3 / 36) * lam; m.dogr = true;
    m.ga += poisson(r, d * Math.exp((sa - sb) / 45)); m.gb += poisson(r, d * Math.exp((sb - sa) / 45));
    if (m.ga + ta !== m.gb + tb) return m;
  }
  const wa = r.szansa(Math.min(0.75, Math.max(0.25, 0.5 + (sa - sb) / 200)));
  const k = r.int(3, 5), kz = Math.max(0, k - 1 - (r.szansa(0.4) ? 1 : 0)); m.karne = wa ? [k, kz] : [kz, k];
  return m;
}

/** Tabela grupy: futsal 3/1/0, plaża 3/2/1; przy równej liczbie punktów — mecze bezpośrednie (punkty, bramki), bilans, gole, rozstawienie. */
/** Tabela grupy turnieju (międzynarodowe i klubowe w tle). Plaża: 3 pkt — zwycięstwo w czasie gry, 2 — po dogrywce, 1 — po karnych,
 *  0 — porażka (Beach Soccer Worldwide, zasady rozgrywek na beachsoccer.com — „Laws of the game”, sprawdzone 25.12.2026; ta sama
 *  punktacja co regulamin PZPN 2026 art. 8 ust. 1); futsal 3/1/0. */
export function tabelaT(E: EdycjaT, ids: number[], mecze: MeczT[]): WierszT[] {
  const licz = (zb: Set<number>) => {
    const t = new Map(ids.filter((i) => zb.has(i)).map((i) => [i, { i, m: 0, pkt: 0, bz: 0, bs: 0 }]));
    for (const x of mecze) { if (!t.has(x.a) || !t.has(x.b)) continue; const A = t.get(x.a)!, B = t.get(x.b)!; A.m++; B.m++; A.bz += x.ga; A.bs += x.gb; B.bz += x.gb; B.bs += x.ga;
      const w = wygranyT(x); if (w < 0) { A.pkt++; B.pkt++; } else (w === x.a ? A : B).pkt += E.dysc === "plaza" ? (x.karne ? 1 : x.dogr ? 2 : 3) : 3; }
    return t;
  };
  const all = [...licz(new Set(ids)).values()]; const out: WierszT[] = [];
  const pkty = [...new Set(all.map((w) => w.pkt))].sort((a, b) => b - a);
  for (const p of pkty) { const g = all.filter((w) => w.pkt === p); const h = licz(new Set(g.map((w) => w.i)));
    out.push(...g.sort((x, y) => { const hx = h.get(x.i)!, hy = h.get(y.i)!; return hy.pkt - hx.pkt || (hy.bz - hy.bs) - (hx.bz - hx.bs) || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || ids.indexOf(x.i) - ids.indexOf(y.i); })); }
  return out;
}
const kazdy = (n: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) p.push([i, j]); return p; };

/** Rozstawienie do grup „wężykiem” wg siły (koszyki — model); kolejność uczestników zachowana w obrębie koszyka losem. */
function doGrup(r: ReturnType<typeof losFP>, ucz: number[], D: DruzynaT[], wielkosc: number): number[][] {
  const n = Math.ceil(ucz.length / wielkosc); const sort = [...ucz].sort((a, b) => D[b].sila - D[a].sila);
  const grupy: number[][] = Array.from({ length: n }, () => []);
  for (let k = 0; k * n < sort.length; k++) { const koszyk = r.tasuj(sort.slice(k * n, k * n + n)); koszyk.forEach((x, i) => grupy[i].push(x)); }
  return grupy.filter((g) => g.length);
}

/** Uczestnicy etapu: awansujący ze wskazanych etapów + wchodzący w tym etapie. */
export function uczestnicy(E: EdycjaT, defs: DefEtapu[], i: number): number[] | null {
  const d = defs[i]; const zrodla = d.zEtapu ?? (i > 0 ? [defs[i - 1].kod] : []);
  const out: number[] = [];
  for (const k of zrodla) { const et = E.etapy.find((x) => x.kod === k); if (!et) return null; const w = d.wycinek?.[k];
    if (d.reszta) { const gr = et.tabele ? et.tabele.flat().map((x) => x.i) : et.mecze.flatMap((m) => [m.a, m.b]); out.push(...[...new Set(gr)].filter((x) => !et.awans.includes(x))); continue; } out.push(...(w ? et.awans.slice(w[0], w[1]) : et.awans).filter((x) => !(d.bezAwansu ?? []).includes(x))); }
  if (i === 0 && !d.wchodza && !d.zEtapu) return E.druzyny.map((_, k) => k); // pierwszy etap bez rozstawienia — wszystkie drużyny
  return [...out, ...(d.wchodza ?? [])];
}

const kraje = (E: EdycjaT, a: number, b: number, z: [string, string][]) => z.some(([x, y]) => (E.druzyny[a]?.kraj === x && E.druzyny[b]?.kraj === y) || (E.druzyny[a]?.kraj === y && E.druzyny[b]?.kraj === x));
/** Grupy z losowania: zwycięzca z etapu źródłowego w grupie z parą zakazaną — wymiana z drużyną na tej samej pozycji następnej pasującej grupy. */
function wymienZakazane(E: EdycjaT, z: [string, string][], grupy: number[][], stale: number[][]) {
  const zle = (g: number[], j: number, x: number) => g.some((y, k) => k !== j && kraje(E, x, y, z));
  for (let gi = 0; gi < grupy.length; gi++) for (let j = 0; j < grupy[gi].length; j++) {
    if ((stale[gi]?.[j] ?? 0) < 1000 || !zle(grupy[gi], j, grupy[gi][j])) continue;
    for (let k = 1; k < grupy.length; k++) { const h = (gi + k) % grupy.length; if ((stale[h]?.[j] ?? 0) < 1000) continue; const x = grupy[gi][j], y = grupy[h][j];
      if (!zle(grupy[h], j, x) && !zle(grupy[gi], j, y)) { grupy[gi][j] = y; grupy[h][j] = x; break; } }
  }
}
/** Losowanie par z dwóch koszyków (osobny los `pule.tag`); para zakazana — rozstawiony do następnej pasującej pary. */
function losujPule(s: StanGry, E: EdycjaT, d: DefEtapu, ucz: number[]): [number, number][] {
  const r = losFP(s, d.pule!.tag, E.key, d.kod, "pule"); const n = d.pule!.rozstawieni;
  const roz = r.tasuj(ucz.slice(0, n)), nie = r.tasuj(ucz.slice(n)); const druga: (number | undefined)[] = nie.map(() => undefined);
  for (const x of roz) { let p = druga.findIndex((v, i) => v === undefined && !(d.zakazane && kraje(E, nie[i], x, d.zakazane))); if (p < 0) p = druga.findIndex((v) => v === undefined); if (p >= 0) druga[p] = x; }
  return nie.map((a, i) => [a, druga[i]!] as [number, number]).filter(([, b]) => b !== undefined);
}
/** Drabinka: para zakazana — drużyna z drugiej pozycji wymieniana z drugą pozycją następnej pasującej pary. */
function popraw(E: EdycjaT, z: [string, string][], pary: [number, number][]) {
  for (let i = 0; i < pary.length; i++) { if (!kraje(E, pary[i][0], pary[i][1], z)) continue;
    for (let k = 1; k < pary.length; k++) { const j = (i + k) % pary.length; if (!kraje(E, pary[i][0], pary[j][1], z) && !kraje(E, pary[j][0], pary[i][1], z)) { const t = pary[i][1]; pary[i][1] = pary[j][1]; pary[j][1] = t; break; } } }
}

function zagrajEtap(s: StanGry, E: EdycjaT, d: DefEtapu, ucz: number[], zGrup = 0, zrodlo?: EtapT): EtapT {
  const r = losFP(s, E.tag, E.key, d.kod, "losowanie"); const D = E.druzyny; const mecze: MeczT[] = [];
  const dni = d.dni ?? [0, 1, 2, 3, 4, 5];
  if (d.typ === "grupy") {
    const grupy = d.grupyStale?.map((g) => g.map((x) => (x >= 1000 ? ucz[x - 1000] : x))) ?? (d.grupaStala ? [d.grupaStala, ...doGrup(r, ucz.filter((x) => !d.grupaStala!.includes(x)), D, d.grupa ?? 4)] : doGrup(r, ucz, D, d.grupa ?? 4)); const tabele: WierszT[][] = [];
    if (d.zakazane && d.grupyStale) wymienZakazane(E, d.zakazane, grupy, d.grupyStale);
    grupy.forEach((g, gi) => {
      const pary = kazdy(g.length); const mm: MeczT[] = [];
      const rund = g.length % 2 ? g.length : g.length - 1;
      pary.forEach(([x, y], k) => {
        const kol = Math.min(rund - 1, Math.floor(k / Math.max(1, Math.floor(g.length / 2))));
        const dom = d.neutralny ? -1 : g[x]; mm.push(meczT(s, E, `${d.kod}|${gi}|${k}`, g[x], g[y], { etap: `${d.nazwa} — grupa ${String.fromCharCode(65 + gi)}`, data: dodajDni(d.data, dni[Math.min(kol, dni.length - 1)]), dom, rozstrzygnij: false }));
        if (d.rewanz) mm.push(meczT(s, E, `${d.kod}|${gi}|${k}|r`, g[y], g[x], { etap: `${d.nazwa} — grupa ${String.fromCharCode(65 + gi)}`, data: dodajDni(d.data, dni[Math.min(kol + rund, dni.length - 1)] ?? 0), dom: d.neutralny ? -1 : g[y], rozstrzygnij: false }));
      });
      mecze.push(...mm); tabele.push(tabelaT(E, g, mm));
    });
    const aw = d.awans ?? 2; const awans: number[] = [];
    for (let p = 0; p < aw; p++) for (const t of tabele) if (t[p]) awans.push(t[p].i);
    if (d.najlepsze) { const w = tabele.map((t) => t[d.najlepsze!.miejsce - 1]).filter(Boolean).sort((a, b) => b.pkt / b.m - a.pkt / a.m || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz); awans.push(...w.slice(0, d.najlepsze.ile).map((x) => x.i)); }
    return { kod: d.kod, grupy, mecze, awans, tabele };
  }
  // pary pucharowe: po grupach (awans = [1. miejsca…, 2. miejsca…]) — 1. z grupy g z 2. z grupy sąsiedniej (A1–B2, B1–A2, …);
  // inaczej rozstawienie: najwyższy z najniższym (kolejność uczestników)
  if (d.losuj) ucz = r.tasuj([...ucz]);
  const n = ucz.length; const G = zGrup && n === 2 * zGrup && zGrup % 2 === 0 ? zGrup : 0; const pary: [number, number][] = [];
  if (d.pule) pary.push(...losujPule(s, E, d, ucz));
  else if (d.drabinka) { for (let i = 0; i + 1 < n; i += 2) pary.push([ucz[i], ucz[i + 1]]); if (d.zakazane) popraw(E, d.zakazane, pary); }
  else if (d.pary && zrodlo?.tabele) for (const [[g1, p1], [g2, p2]] of d.pary) pary.push([zrodlo.tabele[g1][p1 - 1].i, zrodlo.tabele[g2][p2 - 1].i]);
  else if (G) for (let g = 0; g < G; g++) pary.push([ucz[g], ucz[G + (g ^ 1)]]);
  else for (let i = 0; i < Math.floor(n / 2); i++) pary.push([ucz[i], ucz[n - 1 - i]]);
  const czyste = pary;
  const awans: number[] = []; const przegrani: number[] = [];
  czyste.forEach(([a, b], k) => {
    const [gosp, gosc] = d.gospodarzSlabszy ? (D[a].sila <= D[b].sila ? [a, b] : [b, a]) : d.pierwszyUSlabszego ? [b, a] : [a, b];
    if (d.typ === "dwumecz") {
      const m1 = meczT(s, E, `${d.kod}|${k}|1`, gosp, gosc, { etap: `${d.nazwa} — 1. mecz`, data: dodajDni(d.data, dni[0]), dom: gosp, rozstrzygnij: false });
      const m2 = meczT(s, E, `${d.kod}|${k}|2`, gosc, gosp, { etap: `${d.nazwa} — rewanż`, data: dodajDni(d.data, dni[1] ?? 7), dom: gosc, rozstrzygnij: true, doGoli: [m1.gb, m1.ga] });
      mecze.push(m1, m2); const w = m2.karne ? wygranyT(m2) : m1.ga + m2.gb > m1.gb + m2.ga ? gosp : gosc;
      awans.push(w); przegrani.push(w === gosp ? gosc : gosp);
    } else {
      const m = meczT(s, E, `${d.kod}|${k}`, gosp, gosc, { etap: d.typ === "final4" ? "półfinał" : d.nazwa, data: dodajDni(d.data, dni[0]), dom: d.neutralny ? -1 : gosp, rozstrzygnij: true, bezDogrywki: d.bezDogrywki });
      mecze.push(m); const w = wygranyT(m); awans.push(w); przegrani.push(w === gosp ? gosc : gosp);
    }
  });
  if (d.typ === "final4" && awans.length === 2) {
    const o3 = meczT(s, E, `${d.kod}|o3`, przegrani[0], przegrani[1], { etap: "mecz o 3. miejsce", data: dodajDni(d.data, dni[1] ?? 2), dom: -1, rozstrzygnij: true, bezDogrywki: d.bezDogrywki });
    const f = meczT(s, E, `${d.kod}|f`, awans[0], awans[1], { etap: "finał", data: dodajDni(d.data, dni[1] ?? 2), dom: -1, rozstrzygnij: true, bezDogrywki: d.bezDogrywki });
    mecze.push(o3, f); const fw = wygranyT(f), ow = wygranyT(o3);
    return { kod: d.kod, mecze, awans: [fw, fw === awans[0] ? awans[1] : awans[0], ow, ow === przegrani[0] ? przegrani[1] : przegrani[0]] };
  }
  return { kod: d.kod, mecze, awans: [...awans, ...(czyste.length === 1 && d.typ !== "final4" ? przegrani : [])] };
}

/** Postęp rozgrywki do dnia `dzis`: etap rozgrywany w całości, gdy minął jego ostatni dzień (wersja streszczona). */
export function postepT(s: StanGry, E: EdycjaT, defs: DefEtapu[], dzis: string): EtapT[] {
  const nowe: EtapT[] = [];
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i]; if (E.etapy.some((x) => x.kod === d.kod)) continue;
    const ost = dodajDni(d.data, Math.max(...(d.dni ?? [0]), d.typ === "dwumecz" ? (d.dni?.[1] ?? 7) : 0));
    if (ost > dzis) break;
    const ucz = uczestnicy(E, defs, i); if (!ucz) break;
    const zr = d.zEtapu ?? (i > 0 ? [defs[i - 1].kod] : []); const pop = zr.length === 1 && !d.wchodza?.length ? E.etapy.find((x) => x.kod === zr[0]) : undefined;
    const zrodlo = zr.length === 1 ? E.etapy.find((x) => x.kod === zr[0]) : undefined;
    const et = zagrajEtap(s, E, d, ucz, pop?.grupy && !d.bezAwansu?.length ? pop.grupy.length : 0, zrodlo); E.etapy.push(et); nowe.push(et);
  }
  if (!E.koniec && E.etapy.length === defs.length) { E.koniec = true; E.klasyfikacja = klasyfikacjaT(E, defs); }
  return nowe;
}

/** Klasyfikacja końcowa: ostatni etap (finał / tabela), potem odpadający od najpóźniejszego etapu. */
export function klasyfikacjaT(E: EdycjaT, defs: DefEtapu[]): number[] {
  const out: number[] = []; const dodaj = (x: number) => { if (x >= 0 && !out.includes(x)) out.push(x); };
  for (let i = E.etapy.length - 1; i >= 0; i--) {
    const et = E.etapy[i];
    if (i === E.etapy.length - 1) et.awans.forEach(dodaj);
    if (et.tabele) { const maks = Math.max(...et.tabele.map((t) => t.length)); for (let p = 0; p < maks; p++) for (const t of et.tabele) if (t[p]) dodaj(t[p].i); }
    else for (const m of [...et.mecze].reverse()) { dodaj(wygranyT(m)); dodaj(m.a); dodaj(m.b); }
  }
  void defs; E.druzyny.forEach((_, i) => dodaj(i));
  return out;
}

/** Magazyn rozgrywek sesji 3 (nowe pole opcjonalne zapisu `swiat` — stare zapisy bez zmian). */
export const rozgrywkiSwiata = (s: StanGry): Record<string, EdycjaT> => ((stanFP(s) as { swiat?: Record<string, EdycjaT> }).swiat ??= {});
export const odczytSwiata = (s: StanGry): Record<string, EdycjaT> | undefined => (stanFP(s) as { swiat?: Record<string, EdycjaT> }).swiat;

/** Wynik meczu z perspektywy drużyny `my`. */
export const wynikT = (m: MeczT, my: number) => { const ja = m.a === my; const g = ja ? m.ga : m.gb, h = ja ? m.gb : m.ga; const k = m.karne ? (ja ? m.karne : [m.karne[1], m.karne[0]]) : null; return `${g}:${h}${k ? ` (k. ${k[0]}:${k[1]})` : m.dogr ? " (dogr.)" : ""}`; };
