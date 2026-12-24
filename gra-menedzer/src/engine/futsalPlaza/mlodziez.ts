// Młodzież w futsalu (2.1.18, wersja STRESZCZONA — w tle, raport dnia, zakładka, gablota; bez 3D). Jeden silnik dla obu trybów
// (wołany z futsalPlazaDnia), zawsze symulowany. Osobny los: losFP „mmpFP” (MMP) i „cljFP” (CLJ) — ligi, puchary i finały bez zmian.
//  • H11 — Młodzieżowe Mistrzostwa Polski w futsalu U-19, U-17, U-15, U-13 (mężczyźni): Regulamin Rozgrywek Młodzieżowych Mistrzostw
//    Polski w Futsalu na sezon 2025/2026 i następne (uchwała Zarządu PZPN nr II/28 z 11.08.2025): eliminacje (system i liczbę awansów
//    ustala Komisja ds. Futsalu i Piłki Plażowej PZPN) → turniej finałowy 16 drużyn (gospodarz, obrońca tytułu, 14 z eliminacji; w U-19
//    miejsca 1–2 grup CLJ), 4 grupy, ćwierćfinały A1–B2, B1–A2, C1–D2, D1–C2, półfinały 25–26 i 27–28, finał i mecz o 3. miejsce; od
//    ćwierćfinałów remis → od razu rzuty karne; czas gry 2×10 (eliminacje, U-13), 2×12 w fazie pucharowej turnieju finałowego; 3/1/0 i
//    kryteria art. 13 (mecze bezpośrednie, bramki, losowanie); wiek — art. 6.
//  • H12 — Centralna Liga Juniorów Futsalu U-19: regulamin na sezon 2025/2026 (uchwała Zarządu PZPN nr II/27 z 11.08.2025): maks. 24 drużyny
//    w 4 grupach po maks. 6 (podział ZPN — art. 1 ust. 1), mecz i rewanż, 3/1/0 (art. 7), 6. miejsce spada (art. 1 ust. 5), miejsca 1–2 →
//    turniej finałowy MMP U-19, 3–6 → III faza eliminacji MMP U-19 (art. 8), kluby CLJ nie grają eliminacji MMP U-19 (art. 1 ust. 4).
// Model gry (README): przebieg eliminacji (fazy, wielkość turniejów, awanse), terminy, drużyny (fikcyjne), siła, gospodarz finału.
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, isoB, logB, osobaB, pelne } from "../smaczkiB/stan";
import { losFP, stanFP } from "./stan";
import { sezonDaty } from "./zgoda";
import { tekstFP } from "./rozmowy";
import { MIASTA, MAKROREGIONY } from "./puchar";
import { GRUPY_II_LIGI, normWoj } from "./piramida";
import type { OsobaFP } from "./typy";
import { druzynaAkademii, nazwaSekcjiJuniorow } from "./akademia";
import { sekcjaFutsalu } from "./zgoda";
import { wojKlubu } from "../regiony";
import { ocenaDyscypliny } from "./dzien";
import { silaJun } from "../ligaJuniorow";

export type KatMMP = "U-19" | "U-17" | "U-15" | "U-13";
export const KATEGORIE_MMP: KatMMP[] = ["U-19", "U-17", "U-15", "U-13"];
/** Art. 6: wiek ukończony w roku kalendarzowym startu sezonu (najstarszy — najmłodszy). */
export const WIEK_MMP: Record<KatMMP, { max: number; min: number }> = { "U-19": { max: 18, min: 16 }, "U-17": { max: 16, min: 14 }, "U-15": { max: 14, min: 12 }, "U-13": { max: 12, min: 11 } };
/** Regulamin MMP: 16 drużyn w finale (4 grupy po 4), 2 z grupy do ćwierćfinałów, kadra 14, czas gry w minutach. */
export const MMP_ZASADY = { finalDruzyn: 16, grup: 4, zGrupy: 2, kadra: 14, minuty: { eliminacje: 20, finalGrupy: 20, finalPuchar: 24, u13: 20 }, pary: { cf: [["A", 1, "B", 2], ["B", 1, "A", 2], ["C", 1, "D", 2], ["D", 1, "C", 2]] } };
/** Regulamin CLJ Futsalu U-19: 4 grupy po 6, mecz i rewanż, 1–2 → finał MMP U-19, 3–6 → III faza eliminacji, 6. spada. */
export const CLJ_ZASADY = { grup: 4, druzyn: 6, doFinalu: 2, doIIIFazy: [3, 6] as [number, number], spadek: 6, rocznikiStarszych: 4 };
/** Grupy CLJ — art. 1 ust. 1 (te same ZPN co grupy II ligi futsalu). */
export const GRUPY_CLJ = GRUPY_II_LIGI.map((g, i) => ({ nazwa: `Grupa ${["I", "II", "III", "IV"][i]}`, woj: g.woj }));
/** Model gry: terminy (miesiąc, dzień — pierwsza sobota od) i struktura eliminacji. */
export const TERMINY_MLODZIEZ = {
  clj: { od: [10, 3] as [number, number], coDni: 14 }, fazaI: [11, 14] as [number, number], fazaII: [1, 23] as [number, number], fazaIII: [3, 13] as [number, number],
  final: { "U-19": [5, 8], "U-17": [5, 22], "U-15": [6, 5], "U-13": [6, 12] } as Record<KatMMP, [number, number]>, tworzenie: "09-15",
};

export interface DruzynaM { nazwa: string; miasto: string; woj: string; sila: number }
export interface MeczM { a: number; b: number; ga: number; gb: number; karne?: [number, number]; etap?: string; data?: string }
export interface TurniejM { nazwa: string; data: string; druzyny: number[]; mecze: MeczM[]; klasyfikacja: number[] }
export interface FazaM { kod: "I" | "II" | "III"; nazwa: string; data: string; turnieje?: TurniejM[]; awans?: number[] }
export interface FinalM { data: string; grupy?: number[][]; mecze?: MeczM[]; klasyfikacja?: number[] }
export interface EdycjaMMP { key: string; kat: KatMMP; sezon: number; nazwa: string; druzyny: DruzynaM[]; gospodarz: number; obronca: number; fazy: FazaM[]; final: FinalM; osoby: Record<string, number>; koniec?: boolean }
export interface GrupaCLJ { nazwa: string; woj: string[]; druzyny: number[]; terminarz: [number, number][][]; wyniki: (MeczM[] | null)[] }
export interface LigaCLJ { key: string; sezon: number; nazwa: string; druzyny: DruzynaM[]; grupy: GrupaCLJ[]; terminy: string[]; koniec?: boolean }
export interface StanMlodziezy { clj: Record<string, LigaCLJ>; mmp: Record<string, EdycjaMMP> }

export const NAZWA_CLJ = "Centralna Liga Juniorów U-19 w futsalu";
export const nazwaMMP = (kat: KatMMP) => `Młodzieżowe Mistrzostwa Polski ${kat} w futsalu`;
const RDZEN_M = ["Akademia Futsalu", "Młodzi", "Talent", "Iskierka", "Szkółka Hali", "Junior", "Orlęta Hali", "Parkiecik", "Młoda Kometa", "Futsal Kids"];
const WOJ = Object.keys(MAKROREGIONY);
const iso = (d: Date) => isoB(d);
const sobota = (r: number, [m, d]: [number, number], plus = 0) => { const x = new Date(r, m - 1, d); while (x.getDay() !== 6) x.setDate(x.getDate() + 1); x.setDate(x.getDate() + plus); return iso(x); };
const dodaj = (data: string, dni: number) => { const [y, m, d] = data.split("-").map(Number); return iso(new Date(y, m - 1, d + dni)); };
const sezTxt = (R: number) => `${R}/${String(R + 1).slice(2)}`;
const poisson = (r: ReturnType<typeof losFP>, lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
export const stanMlodziezy = (s: StanGry): StanMlodziezy => (stanFP(s).mlodziez ??= { clj: {}, mmp: {} });

/** Mecz młodzieżowy: Poisson (ok. 3 gole na 40 min drużyny, skalowane czasem gry); `karne` — remis rozstrzygają rzuty karne (bez dogrywki). */
export function meczM(s: StanGry, tag: "mmpFP" | "cljFP", key: string, nr: number, D: DruzynaM[], a: number, b: number, minuty: number, karne: boolean, dom = -1): MeczM {
  const r = losFP(s, tag, key, nr); const lam = 3 * minuty / 40;
  const sa = D[a].sila + (dom === a ? 3 : 0), sb = D[b].sila + (dom === b ? 3 : 0);
  const m: MeczM = { a, b, ga: poisson(r, lam * Math.exp((sa - sb) / 45)), gb: poisson(r, lam * Math.exp((sb - sa) / 45)) };
  if (karne && m.ga === m.gb) { const wa = r.szansa(Math.min(0.75, Math.max(0.25, 0.5 + (sa - sb) / 200))); const k = r.int(3, 5), kz = Math.max(0, k - 1 - (r.szansa(0.4) ? 1 : 0)); m.karne = wa ? [k, kz] : [kz, k]; }
  return m;
}
export const wygranyM = (m: MeczM) => (m.karne ? (m.karne[0] > m.karne[1] ? m.a : m.b) : m.ga > m.gb ? m.a : m.ga < m.gb ? m.b : -1);

export interface WierszM { i: number; m: number; pkt: number; bz: number; bs: number }
/** Tabela (art. 13 MMP): punkty; przy równej liczbie — punkty i bramki w meczach tych drużyn, różnica i liczba bramek ogółem, losowanie
 *  (model: kolejność rozstawienia). Karne nie zmieniają punktów (mecze grupowe kończą się remisem). */
export function tabelaM(ids: number[], mecze: MeczM[]): WierszM[] {
  const licz = (zb: Set<number>) => { const t = new Map(ids.map((i) => [i, { i, m: 0, pkt: 0, bz: 0, bs: 0 }])); for (const x of mecze) { if (!zb.has(x.a) || !zb.has(x.b)) continue; const A = t.get(x.a)!, B = t.get(x.b)!; A.m++; B.m++; A.bz += x.ga; A.bs += x.gb; B.bz += x.gb; B.bs += x.ga; if (x.ga > x.gb) A.pkt += 3; else if (x.ga < x.gb) B.pkt += 3; else { A.pkt++; B.pkt++; } } return t; };
  const all = licz(new Set(ids)); const w = [...all.values()];
  const grupy = new Map<number, WierszM[]>(); for (const x of w) grupy.set(x.pkt, [...(grupy.get(x.pkt) ?? []), x]);
  const out: WierszM[] = [];
  for (const pkt of [...grupy.keys()].sort((a, b) => b - a)) {
    const g = grupy.get(pkt)!; const h = licz(new Set(g.map((x) => x.i)));
    out.push(...g.sort((x, y) => { const hx = h.get(x.i)!, hy = h.get(y.i)!; return hy.pkt - hx.pkt || (hy.bz - hy.bs) - (hx.bz - hx.bs) || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || ids.indexOf(x.i) - ids.indexOf(y.i); }));
  }
  return out;
}
const kazdy = (n: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) p.push([i, j]); return p; };
/** Turniej eliminacyjny „każdy z każdym” jednego dnia (obiekt gospodarza turnieju — dla meczów neutralny). */
function turniej(s: StanGry, key: string, nazwa: string, data: string, D: DruzynaM[], druzyny: number[], minuty: number): TurniejM {
  const mecze = kazdy(druzyny.length).map(([x, y], k) => ({ ...meczM(s, "mmpFP", key, k, D, druzyny[x], druzyny[y], minuty, false), data }));
  return { nazwa, data, druzyny, mecze, klasyfikacja: tabelaM(druzyny, mecze).map((w) => w.i) };
}
function nowaDruzyna(r: ReturnType<typeof losFP>, woj: string, uzyte: Set<string>, sila = 0): DruzynaM {
  const miasta = MIASTA[woj] ?? ["Warszawa"]; let nazwa = "", miasto = "";
  for (let p = 0; p < 40 && (!nazwa || uzyte.has(nazwa)); p++) { miasto = r.wybierz(miasta); nazwa = `${r.wybierz(RDZEN_M)} ${miasto}`; }
  if (uzyte.has(nazwa)) nazwa = `${nazwa} II`; uzyte.add(nazwa);
  return { nazwa, miasto, woj, sila: Math.round(sila || 35 + r.f() * 45) };
}
function okrezny(n: number): [number, number][][] {
  const ids = Array.from({ length: n % 2 ? n + 1 : n }, (_, i) => i); const N = ids.length; const out: [number, number][][] = [];
  for (let r = 0; r < N - 1; r++) { const k: [number, number][] = []; for (let i = 0; i < N / 2; i++) { const a = ids[i], b = ids[N - 1 - i]; if (a < n && b < n) k.push(r % 2 ? [b, a] : [a, b]); } out.push(k); ids.splice(1, 0, ids.pop()!); }
  return [...out, ...out.map((k) => k.map(([a, b]) => [b, a] as [number, number]))];
}
function terminyCLJ(R: number, n: number): string[] {
  const out: string[] = []; let d = sobota(R, TERMINY_MLODZIEZ.clj.od);
  while (out.length < n) { const [, m, dd] = d.split("-").map(Number); if (!((m === 12 && dd >= 14) || (m === 1 && dd <= 10))) out.push(d); d = dodaj(d, TERMINY_MLODZIEZ.clj.coDni); }
  return out;
}

/** CLJ U-19 (H12): skład z poprzedniego sezonu (miejsca 1–5), w miejsce spadkowicza — nowa drużyna z tych samych ZPN (decyzja Komisji — model). */
export function ligaCLJ(s: StanGry, R: number): LigaCLJ {
  const M = stanMlodziezy(s); const key = `clj|${R}`; if (M.clj[key]) return M.clj[key];
  const r = losFP(s, "cljFP", key, "druzyny"); const prev = M.clj[`clj|${R - 1}`]; const uzyte = new Set<string>(); const druzyny: DruzynaM[] = [];
  const grupy: GrupaCLJ[] = GRUPY_CLJ.map((g, gi) => {
    const ids: number[] = [];
    const pg = prev?.koniec ? prev.grupy[gi] : undefined;
    if (pg) for (const w of tabelaCLJ(prev!, gi).slice(0, CLJ_ZASADY.spadek - 1)) { const d = prev!.druzyny[w.i]; uzyte.add(d.nazwa); ids.push(druzyny.push({ ...d, sila: Math.round(Math.max(25, Math.min(85, d.sila + (r.f() - 0.5) * 10))) }) - 1); }
    while (ids.length < CLJ_ZASADY.druzyn) ids.push(druzyny.push(nowaDruzyna(r, g.woj[ids.length % g.woj.length], uzyte, 45 + r.f() * 35)) - 1);
    const terminarz = okrezny(ids.length);
    return { nazwa: g.nazwa, woj: g.woj, druzyny: ids, terminarz, wyniki: terminarz.map(() => null) };
  });
  return (M.clj[key] = { key, sezon: R, nazwa: NAZWA_CLJ, druzyny, grupy, terminy: terminyCLJ(R, grupy[0].terminarz.length) });
}
export function tabelaCLJ(L: LigaCLJ, g: number): WierszM[] { const G = L.grupy[g]; return tabelaM(G.druzyny, G.wyniki.flatMap((k) => k ?? [])); }
function postepCLJ(s: StanGry, L: LigaCLJ, dzis: string) {
  if (L.koniec) return;
  L.grupy.forEach((G, gi) => G.terminarz.forEach((k, ki) => {
    if (G.wyniki[ki] || L.terminy[ki] > dzis) return;
    G.wyniki[ki] = k.map(([a, b], j) => ({ ...meczM(s, "cljFP", L.key, gi * 100 + ki * 10 + j, L.druzyny, G.druzyny[a], G.druzyny[b], 40, false, G.druzyny[a]), data: L.terminy[ki] }));
  }));
  if (L.grupy.every((G) => G.wyniki.every(Boolean))) L.koniec = true;
}

/** 2.1.20 (poziom podstawowy, akademia klubu 11 × 11): drużyny juniorów klubów z sekcją futsalu w kategorii `kat` (sezon R), wg województwa —
 *  nazwa „<klub> Futsal <kat>” (akademia.nazwaSekcjiJuniorow), siła z ocen halowych najlepszych juniorów kategorii (kadra turniejowa 14). */
function druzynyAkademii(s: StanGry, kat: KatMMP, R: number): Map<string, DruzynaM[]> {
  const out = new Map<string, DruzynaM[]>();
  for (const k of Object.values(s.kluby)) {
    if (!sekcjaFutsalu(s, k.id)) continue; const w = normWoj(wojKlubu(k) ?? (k as { woj?: string }).woj); if (!WOJ.includes(w)) continue;
    const kadra = [...new Set([...(k.juniorzy ?? []), ...k.zawodnicy])].map((id) => s.zawodnicy[id]).filter((z) => z && kategoriaOsoby(s, z, R) === kat)
      .map((z) => ocenaDyscypliny(z, "futsal")).sort((a, b) => b - a).slice(0, MMP_ZASADY.kadra);
    // prawdziwi juniorzy (klub gracza, akademia w stanie) — ocena halowa; kluby AI bez zapisanej akademii — siła drużyny juniorów z ligi
    // juniorów 11 × 11 (ligaJuniorow.silaJun, U-19 / U-17 — ta sama co w symulacji ligi juniorów); U-15 i U-13 tylko z prawdziwych juniorów
    const zLigi = kadra.length < 8 && (kat === "U-19" || kat === "U-17") ? silaJun(s, k.id, kat === "U-19" ? "U19" : "U17") : undefined;
    if (kadra.length < 8 && zLigi === undefined) continue; // pełny skład na turniej — inaczej klub nie zgłasza drużyny w tej kategorii (MODEL)
    const sila = Math.round(Math.max(25, Math.min(85, zLigi ?? kadra.reduce((a, b) => a + b, 0) / kadra.length)));
    const L = out.get(w) ?? []; L.push({ nazwa: nazwaSekcjiJuniorow(k.nazwa, kat), miasto: k.miasto ?? "", woj: w, sila }); out.set(w, L);
  }
  return out;
}

/** MMP (H11): drużyny eliminacji z 16 ZPN (po 4 — turnieje I fazy), gospodarz finału i obrońca tytułu (poza eliminacjami). */
export function edycjaMMP(s: StanGry, kat: KatMMP, R: number): EdycjaMMP {
  const M = stanMlodziezy(s); const key = `mmp|${kat}|${R}`; if (M.mmp[key]) return M.mmp[key];
  const r = losFP(s, "mmpFP", key, "druzyny"); const uzyte = new Set<string>(); const druzyny: DruzynaM[] = [];
  // 2.1.20: najpierw drużyny akademii klubów z sekcją futsalu w ZPN; losowanie drużyny z modelu zużywane jak dotąd (te same dalsze losy)
  const akad = druzynyAkademii(s, kat, R);
  for (const w of WOJ) for (let i = 0; i < 4; i++) { const d = nowaDruzyna(r, w, uzyte); const a = akad.get(w)?.[i]; if (a && !uzyte.has(a.nazwa)) { uzyte.add(a.nazwa); druzyny.push(a); } else druzyny.push(d); }
  const gospodarz = druzyny.push(nowaDruzyna(r, r.wybierz(WOJ), uzyte)) - 1;
  const prev = M.mmp[`mmp|${kat}|${R - 1}`]; const pw = prev?.final.klasyfikacja?.[0];
  const obronca = druzyny.push(pw !== undefined && !uzyte.has(prev!.druzyny[pw].nazwa) ? { ...prev!.druzyny[pw] } : nowaDruzyna(r, r.wybierz(WOJ), uzyte, 70)) - 1;
  const fazy: FazaM[] = [
    { kod: "I", nazwa: "I faza eliminacji (turnieje w ZPN)", data: sobota(R, TERMINY_MLODZIEZ.fazaI) },
    { kod: "II", nazwa: "II faza eliminacji (makroregiony)", data: sobota(R + 1, TERMINY_MLODZIEZ.fazaII) },
    ...(kat === "U-19" ? [{ kod: "III" as const, nazwa: "III faza eliminacji (z drużynami CLJ z miejsc 3–6)", data: sobota(R + 1, TERMINY_MLODZIEZ.fazaIII) }] : []),
  ];
  return (M.mmp[key] = { key, kat, sezon: R, nazwa: nazwaMMP(kat), druzyny, gospodarz, obronca, fazy, final: { data: dodaj(sobota(R + 1, TERMINY_MLODZIEZ.final[kat]), -1) }, osoby: {} });
}

/** Kategoria osoby (art. 6): wiek ukończony w roku startu sezonu. */
export function kategoriaOsoby(s: StanGry, z: Zawodnik, R: number): KatMMP | undefined {
  const ur = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : dataB(s).getFullYear() - z.wiek;
  const w = R - ur; return (["U-13", "U-15", "U-17", "U-19"] as KatMMP[]).find((k) => w <= WIEK_MMP[k].max && w >= WIEK_MMP[k].min);
}
const kolejnoscMakro = (D: DruzynaM[], ids: number[]) => [...ids].sort((a, b) => (MAKROREGIONY[D[a].woj] ?? 1) - (MAKROREGIONY[D[b].woj] ?? 1));
const kawalki = (ids: number[], n: number) => Array.from({ length: Math.ceil(ids.length / n) }, (_, i) => ids.slice(i * n, i * n + n));

function zagrajFaze(s: StanGry, E: EdycjaMMP, fi: number, clj?: LigaCLJ): boolean {
  const F = E.fazy[fi]; const r = losFP(s, "mmpFP", E.key, "faza", F.kod); const min = MMP_ZASADY.minuty.eliminacje;
  const U19 = E.kat === "U-19"; let grupy: number[][];
  if (F.kod === "I") grupy = WOJ.map((_, w) => [0, 1, 2, 3].map((i) => w * 4 + i));
  else if (F.kod === "II") grupy = kawalki(kolejnoscMakro(E.druzyny, r.tasuj([...E.fazy[fi - 1].awans!])), 4);
  else {
    if (!clj?.koniec) return false;
    const z3 = clj.grupy.flatMap((_, gi) => tabelaCLJ(clj, gi).slice(CLJ_ZASADY.doIIIFazy[0] - 1, CLJ_ZASADY.doIIIFazy[1]).map((w) => E.druzyny.push({ ...clj.druzyny[w.i] }) - 1));
    grupy = kawalki(r.tasuj([...E.fazy[fi - 1].awans!, ...z3]), 4);
  }
  F.turnieje = grupy.map((g, i) => turniej(s, `${E.key}|${F.kod}|${i}`, `${F.nazwa} — turniej ${i + 1}`, F.data, E.druzyny, g, min));
  const T = F.turnieje;
  if (F.kod === "I") F.awans = T.flatMap((t) => t.klasyfikacja.slice(0, U19 ? 1 : 2));
  else if (F.kod === "II" && U19) F.awans = T.flatMap((t) => t.klasyfikacja.slice(0, 2));
  else if (F.kod === "II") { // 8 zwycięzców + 6 najlepszych drugich drużyn = 14 (model)
    const drudzy = T.map((t) => tabelaM(t.druzyny, t.mecze)[1]).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz).slice(0, 6).map((w) => w.i);
    F.awans = [...T.map((t) => t.klasyfikacja[0]), ...drudzy];
  } else F.awans = T.map((t) => t.klasyfikacja[0]); // III faza U-19: 6 zwycięzców
  return true;
}

function zagrajFinal(s: StanGry, E: EdycjaMMP, clj?: LigaCLJ): boolean {
  const last = E.fazy[E.fazy.length - 1]; if (!last.awans) return false;
  let ucz = [E.gospodarz, E.obronca, ...last.awans];
  if (E.kat === "U-19") { if (!clj?.koniec) return false; ucz = [...ucz, ...clj.grupy.flatMap((_, gi) => tabelaCLJ(clj, gi).slice(0, CLJ_ZASADY.doFinalu).map((w) => E.druzyny.push({ ...clj.druzyny[w.i] }) - 1))]; }
  const r = losFP(s, "mmpFP", E.key, "losowanie"); ucz = r.tasuj(ucz).slice(0, MMP_ZASADY.finalDruzyn);
  const grupy = kawalki(ucz, 4); const mecze: MeczM[] = []; const D = E.druzyny; const d0 = E.final.data; let nr = 0;
  const u13 = E.kat === "U-13"; const minG = u13 ? MMP_ZASADY.minuty.u13 : MMP_ZASADY.minuty.finalGrupy, minP = u13 ? MMP_ZASADY.minuty.u13 : MMP_ZASADY.minuty.finalPuchar;
  const L = ["A", "B", "C", "D"];
  grupy.forEach((g, gi) => kazdy(4).forEach(([x, y], k) => mecze.push({ ...meczM(s, "mmpFP", `${E.key}|final`, nr++, D, g[x], g[y], minG, false), etap: `grupa ${L[gi]}`, data: dodaj(d0, k < 4 ? 0 : 1) })));
  const tab = grupy.map((g) => tabelaM(g, mecze.filter((m) => g.includes(m.a) && g.includes(m.b))));
  const poz = (lit: string, p: number) => tab[L.indexOf(lit)][p - 1].i;
  const ko = (etap: string, a: number, b: number, dzien: number) => { const m = { ...meczM(s, "mmpFP", `${E.key}|final`, nr++, D, a, b, minP, true), etap, data: dodaj(d0, dzien) }; mecze.push(m); return m; };
  const cf = MMP_ZASADY.pary.cf.map(([l1, p1, l2, p2], i) => ko(`ćwierćfinał (mecz nr ${[25, 27, 26, 28][i]})`, poz(l1 as string, p1 as number), poz(l2 as string, p2 as number), 1));
  const w = (m: MeczM) => wygranyM(m), p = (m: MeczM) => (wygranyM(m) === m.a ? m.b : m.a);
  const pf = [ko("półfinał", w(cf[0]), w(cf[2]), 2), ko("półfinał", w(cf[1]), w(cf[3]), 2)];
  const o3 = ko("mecz o 3. miejsce", p(pf[0]), p(pf[1]), 2); const f = ko("finał", w(pf[0]), w(pf[1]), 2);
  const piaty = cf.map(p).sort((a, b) => { const ta = tab.flat().find((x) => x.i === a)!, tb = tab.flat().find((x) => x.i === b)!; return tb.pkt - ta.pkt || (tb.bz - tb.bs) - (ta.bz - ta.bs); });
  const dalsze = [2, 3].flatMap((pp) => tab.map((t) => t[pp]).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs)).map((x) => x.i));
  E.final = { ...E.final, grupy, mecze, klasyfikacja: [w(f), p(f), w(o3), p(o3), ...piaty, ...dalsze] };
  return true;
}

/** Drużyny osób (H11): czynny junior (wiek z art. 6), który w tym sezonie gra w futsal — jego drużyna wystawia zespół w kategorii;
 *  zastępuje drużynę z turnieju I fazy w jego ZPN (model). Kluby CLJ — zamknięte grono (bez osób). */
function wstawOsoby(s: StanGry, E: EdycjaMMP, osoby: { z: Zawodnik; o: OsobaFP }[]) {
  for (const { z, o } of osoby) {
    const u = o.udzial.futsal; if (E.osoby[z.id] !== undefined || kategoriaOsoby(s, z, E.sezon) !== E.kat) continue;
    // 2.1.19 (H15): junior klubu z sekcją futsalu gra MMP w sekcji juniorów własnego klubu (akademia.ts), gdy nie gra futsalu gdzie indziej
    const nazwa = u && u.sezon === E.sezon ? `${u.druzyna} ${E.kat}` : druzynaAkademii(s, z, E.kat); if (!nazwa) continue;
    const ist = E.druzyny.findIndex((d) => d.nazwa === nazwa); if (ist >= 0) { E.osoby[z.id] = ist; continue; }
    const k = z.klubId ? s.kluby[z.klubId] : undefined; const woj = WOJ.includes(normWoj(k?.woj)) ? normWoj(k?.woj) : "mazowieckie";
    const w = WOJ.indexOf(woj); const wolne = [0, 1, 2, 3].map((i) => w * 4 + i).filter((i) => !Object.values(E.osoby).includes(i));
    if (!wolne.length) continue; const zModelu = wolne.filter((i) => !E.druzyny[i].nazwa.endsWith(` Futsal ${E.kat}`)); const i = (zModelu.length ? zModelu : wolne)[(zModelu.length ? zModelu : wolne).length - 1]; // 2.1.20: nie wypieraj drużyny akademii innego klubu
    E.druzyny[i] = { nazwa, miasto: E.druzyny[i].miasto, woj, sila: E.druzyny[i].sila }; E.osoby[z.id] = i;
  }
}

function wpisyOsob(s: StanGry, E: EdycjaMMP, osoby: { z: Zawodnik; o: OsobaFP }[], co: { faza?: FazaM; final?: boolean }) {
  for (const { z, o } of osoby) {
    const my = E.osoby[z.id]; if (my === undefined) continue; const druzyna = E.druzyny[my].nazwa;
    if (co.faza) {
      const t = co.faza.turnieje!.find((x) => x.druzyny.includes(my)); if (!t) continue;
      const miejsce = t.klasyfikacja.indexOf(my) + 1; const dalej = co.faza.awans!.includes(my);
      logB(s, osobaB(s, z.id), 31, dalej ? "🧒" : "📕", tekstFP(s, dalej ? "mmp_awans" : "mmp_odpada", `mmp|${z.id}|${E.key}|${co.faza.kod}`, { imie: pelne(z), druzyna, rozgrywki: E.nazwa, faza: co.faza.nazwa, miejsce }), 2);
    } else if (co.final) {
      const miejsce = E.final.klasyfikacja!.indexOf(my) + 1; if (!miejsce) continue;
      o.turnieje.unshift({ d: dzienB(s), nazwa: `${E.nazwa} ${sezTxt(E.sezon)}`, miejsce, dysc: "futsal" }); if (o.turnieje.length > 20) o.turnieje.length = 20;
      logB(s, osobaB(s, z.id), 31, miejsce === 1 ? "🏆" : miejsce <= 3 ? "🏅" : "📊", tekstFP(s, miejsce === 1 ? "mmp_tytul" : "mmp_final", `mmpf|${z.id}|${E.key}`, { imie: pelne(z), druzyna, rozgrywki: E.nazwa, miejsce }), miejsce <= 3 ? 3 : 2);
    }
  }
}

/** Dzień gry: CLJ (kolejki z datą ≤ dziś), fazy MMP i turnieje finałowe; nowe edycje od połowy września; stare (sprzed 2 sezonów) — usuwane. */
export function mlodziezDnia(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[]): void {
  const dt = dataB(s); const dzis = isoB(dt); const R = sezonDaty(dt); const M = stanMlodziezy(s);
  if (dzis >= `${R}-${TERMINY_MLODZIEZ.tworzenie}`) { ligaCLJ(s, R); for (const k of KATEGORIE_MMP) edycjaMMP(s, k, R); }
  for (const L of Object.values(M.clj)) postepCLJ(s, L, dzis);
  for (const E of Object.values(M.mmp)) {
    if (E.koniec) continue; const clj = M.clj[`clj|${E.sezon}`];
    for (let fi = 0; fi < E.fazy.length; fi++) {
      const F = E.fazy[fi]; if (F.awans) continue; if (F.data > dzis || (fi > 0 && !E.fazy[fi - 1].awans)) break;
      if (fi === 0) wstawOsoby(s, E, osoby);
      if (!zagrajFaze(s, E, fi, clj)) break; wpisyOsob(s, E, osoby, { faza: F });
    }
    if (!E.final.klasyfikacja && E.final.data <= dzis && zagrajFinal(s, E, clj)) { E.koniec = true; wpisyOsob(s, E, osoby, { final: true }); }
  }
  for (const [k, L] of Object.entries(M.clj)) if (L.sezon < R - 1) delete M.clj[k];
  for (const [k, E] of Object.entries(M.mmp)) if (E.sezon < R - 1) delete M.mmp[k];
}

/** Widok (zakładka „Hala i plaża”): CLJ — tabele grup ze strefami; MMP — etap, drużyna osoby, podium i ścieżka w finale. */
export function widokMlodziezy(M: StanMlodziezy | undefined, zid: string) {
  if (!M) return undefined;
  const L = Object.values(M.clj).sort((a, b) => b.sezon - a.sezon)[0];
  const strefaCLJ = (p: number) => (p <= CLJ_ZASADY.doFinalu ? "finał MMP" : p === CLJ_ZASADY.spadek ? "spadek" : "III faza MMP");
  const clj = L ? { nazwa: `${L.nazwa} ${sezTxt(L.sezon)}`, rozegrane: L.grupy[0].wyniki.filter(Boolean).length, kolejek: L.terminy.length, koniec: !!L.koniec,
    grupy: L.grupy.map((G, gi) => ({ nazwa: G.nazwa, tabela: tabelaCLJ(L, gi).map((w, i) => ({ poz: i + 1, nazwa: L.druzyny[w.i].nazwa, pkt: w.pkt, m: w.m, bz: w.bz, bs: w.bs, strefa: strefaCLJ(i + 1) })) })) } : undefined;
  const mmp = KATEGORIE_MMP.map((kat) => {
    const E = Object.values(M.mmp).filter((x) => x.kat === kat).sort((a, b) => b.sezon - a.sezon)[0]; if (!E) return undefined;
    const my = E.osoby[zid]; const nast = E.fazy.find((f) => !f.awans);
    const etap = E.koniec ? "zakończone" : nast ? `${nast.nazwa} · ${nast.data}` : `turniej finałowy · ${E.final.data}`;
    const kl = E.final.klasyfikacja; const odpadla = my !== undefined && !kl && E.fazy.some((f) => f.awans && f.turnieje?.some((t) => t.druzyny.includes(my)) && !f.awans.includes(my));
    const sciezka = my !== undefined ? (E.final.mecze ?? []).filter((m) => m.a === my || m.b === my).map((m) => { const ja = m.a === my; const g = ja ? m.ga : m.gb, h = ja ? m.gb : m.ga; return { etap: m.etap ?? "", rywal: E.druzyny[ja ? m.b : m.a].nazwa, wynik: `${g}:${h}${m.karne ? ` (k. ${ja ? m.karne[0] : m.karne[1]}:${ja ? m.karne[1] : m.karne[0]})` : ""}` }; }) : [];
    return { kat, nazwa: `${E.nazwa} ${sezTxt(E.sezon)}`, etap, druzyna: my !== undefined ? E.druzyny[my].nazwa : undefined, status: my === undefined ? undefined : kl ? `${kl.indexOf(my) + 1 || "—"}. miejsce` : odpadla ? "odpadła w eliminacjach" : "w grze",
      podium: kl ? kl.slice(0, 3).map((i) => E.druzyny[i].nazwa) : [], sciezka };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  return { clj, mmp };
}
