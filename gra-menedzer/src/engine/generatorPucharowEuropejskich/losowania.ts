// Losowania UEFA: eliminacje (rozstawieni/nierozstawieni wg współczynnika, bez par z jednej federacji i par zakazanych),
// faza ligowa (LM/LE: 4 koszyki po 9, po 2 rywali z każdego koszyka — 1 u siebie, 1 na wyjeździe; LK: 6 koszyków po 6,
// po 1 rywalu z koszyka, 3 mecze u siebie i 3 na wyjeździe; bez rywali z własnej federacji, maks. 2 z jednej federacji),
// terminarz kolejek (każda drużyna gra raz w kolejce — kolorowanie krawędzi łańcuchami Kempego), drabinka fazy pucharowej.
// ŹRÓDŁA: REG_LM art. 13–19 (losowania, koszyki, drabinka: 9/10–23/24, 11/12–21/22, 13/14–19/20, 15/16–17/18; 1/8: 1/2 z
// parami 15–18, 3/4 z 13–14/19–20, 5/6 z 11–12/21–22, 7/8 z 9–10/23–24), ZAKAZANE_PARY (decyzje Komitetu Wykonawczego UEFA).
import { tasuj, type Rng } from "./los";
import { porownajWsp } from "./wspolczynniki";

export interface DoLosowania { k: string; kraj: string; wsp: number; tb?: number[] }
/** Pary federacji, które UEFA rozdziela w losowaniach (ZAKAZANE_PARY). */
export const ZAKAZANE: [string, string][] = [["UKR", "RUS"], ["UKR", "BLR"], ["ARM", "AZE"], ["KOS", "SRB"], ["KOS", "BIH"], ["KOS", "RUS"], ["GIB", "ESP"]];
const zakazana = (a: string, b: string) => a === b || ZAKAZANE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Losowanie par eliminacji: połowa z najwyższym współczynnikiem rozstawiona; [gospodarz 1. meczu, gość]. */
export function losujEliminacje(t: DoLosowania[], r: Rng): [string, string][] {
  const s = [...t].sort((a, b) => porownajWsp(a, b) || a.k.localeCompare(b.k));
  const n = Math.floor(s.length / 2);
  const roz = s.slice(0, n), nie = s.slice(n, 2 * n);
  for (let proba = 0; proba < 300; proba++) {
    const ok = proba < 299;
    const wolni = tasuj(nie, r); const pary: [DoLosowania, DoLosowania][] = []; let blad = false;
    for (const a of tasuj(roz, r)) {
      const i = wolni.findIndex((b) => !ok || !zakazana(a.kraj, b.kraj));
      if (i < 0) { blad = true; break; }
      pary.push([a, wolni.splice(i, 1)[0]]);
    }
    if (!blad) return pary.map(([a, b]) => (r() < 0.5 ? [a.k, b.k] : [b.k, a.k]));
  }
  return [];
}

/** Koszyki fazy ligowej: `pierwsi` (obrońca tytułu) na początku koszyka 1, reszta wg współczynnika. */
export function koszyki(t: DoLosowania[], ile: number, pierwsi: string[] = []): string[][] {
  const s = [...t].sort((a, b) => (pierwsi.includes(b.k) ? 1 : 0) - (pierwsi.includes(a.k) ? 1 : 0) || porownajWsp(a, b) || a.k.localeCompare(b.k));
  const w = Math.ceil(s.length / ile);
  return Array.from({ length: ile }, (_, i) => s.slice(i * w, (i + 1) * w).map((x) => x.k));
}

type Mecz = [string, string]; // [gospodarz, gość]
/** Losowanie rywali fazy ligowej (LM/LE — 8 meczów, LK — 6). Zwraca listę meczów [gospodarz, gość]. */
export function losujFazeLigowa(kosz: string[][], kraj: Record<string, string>, lk: boolean, r: Rng): Mecz[] | null {
  for (let proba = 0; proba < 400; proba++) {
    const licz: Record<string, Record<string, number>> = {}; // drużyna → federacja → liczba rywali
    const mozna = (a: string, b: string) => !zakazana(kraj[a], kraj[b]) && (licz[a]?.[kraj[b]] ?? 0) < 2 && (licz[b]?.[kraj[a]] ?? 0) < 2;
    const dodaj = (a: string, b: string) => { (licz[a] ??= {})[kraj[b]] = (licz[a][kraj[b]] ?? 0) + 1; (licz[b] ??= {})[kraj[a]] = (licz[b][kraj[a]] ?? 0) + 1; };
    // limit 2 rywali z federacji także wewnątrz dobieranej grupy (np. dwaj rywale z koszyka + wcześniejsi)
    const grupa = (m: Mecz[]) => { const x: Record<string, Record<string, number>> = {}; const ile = (a: string, b: string) => (x[a] ??= {})[kraj[b]] = (x[a][kraj[b]] ?? licz[a]?.[kraj[b]] ?? 0) + 1;
      return m.every(([a, b]) => ile(a, b) <= 2 && ile(b, a) <= 2); };
    const mecze: Mecz[] = []; let ok = true;
    const kp = kosz.length;
    for (let i = 0; i < kp && ok; i++) for (let j = i; j < kp && ok; j++) {
      const A = kosz[i], B = kosz[j];
      const wynik = lk ? parujLK(A, B, i === j, mozna, r, grupa) : parujLM(A, B, i === j, mozna, r, grupa);
      if (!wynik) { ok = false; break; }
      for (const [a, b] of wynik) { dodaj(a, b); mecze.push([a, b]); }
    }
    if (ok) return lk ? orientujEuler(mecze, r) : mecze;
  }
  return null;
}
/** LM/LE: koszyki i≠j — dwie permutacje σ1 (u siebie), σ2 (na wyjeździe), σ1(x)≠σ2(x); i=j — permutacja bez punktów stałych i 2-cykli. */
function parujLM(A: string[], B: string[], ten: boolean, mozna: (a: string, b: string) => boolean, r: Rng, grupa: (m: Mecz[]) => boolean): Mecz[] | null {
  for (let p = 0; p < 300; p++) {
    if (ten) {
      const s = tasuj(A, r); const out: Mecz[] = []; let ok = true;
      // cykl Hamiltona w losowej kolejności: x_i gości x_{i+1} — brak 2-cykli dla n ≥ 3
      for (let i = 0; i < s.length && ok; i++) { const a = s[i], b = s[(i + 1) % s.length]; if (!mozna(a, b)) ok = false; else out.push([a, b]); }
      if (ok && pary(out) && grupa(out)) return out;
      continue;
    }
    const s1 = tasuj(B, r), s2 = tasuj(B, r); let ok = true; const out: Mecz[] = [];
    for (let i = 0; i < A.length && ok; i++) { if (s1[i] === s2[i] || !mozna(A[i], s1[i]) || !mozna(A[i], s2[i])) ok = false; else out.push([A[i], s1[i]], [s2[i], A[i]]); }
    if (ok && pary(out) && grupa(out)) return out;
  }
  return null;
}
/** LK: koszyki i≠j — permutacja; i=j — skojarzenie doskonałe w koszyku (3 pary). Strony meczu ustala orientacja Eulera. */
function parujLK(A: string[], B: string[], ten: boolean, mozna: (a: string, b: string) => boolean, r: Rng, grupa: (m: Mecz[]) => boolean): Mecz[] | null {
  for (let p = 0; p < 300; p++) {
    const out: Mecz[] = []; let ok = true;
    if (ten) { const s = tasuj(A, r); for (let i = 0; i + 1 < s.length && ok; i += 2) { if (!mozna(s[i], s[i + 1])) ok = false; else out.push([s[i], s[i + 1]]); } }
    else { const s = tasuj(B, r); for (let i = 0; i < A.length && ok; i++) { if (!mozna(A[i], s[i])) ok = false; else out.push([A[i], s[i]]); } }
    if (ok && pary(out) && grupa(out)) return out;
  }
  return null;
}
/** Bez meczów z samym sobą i powtórzonych par. */
function pary(m: Mecz[]): boolean {
  const k: Record<string, Set<string>> = {};
  for (const [a, b] of m) { if (a === b) return false; const x = `${a}|${b}`, y = `${b}|${a}`; if (k[x] || k[y]) return false; k[x] = new Set(); }
  return true;
}
/** Orientacja Eulera (graf 6-regularny): każda drużyna 3 mecze u siebie i 3 na wyjeździe. */
function orientujEuler(m: Mecz[], r: Rng): Mecz[] {
  const adj: Record<string, number[]> = {}; for (let i = 0; i < m.length; i++) { (adj[m[i][0]] ??= []).push(i); (adj[m[i][1]] ??= []).push(i); }
  for (const k of Object.keys(adj)) adj[k] = tasuj(adj[k], r);
  const uzyta = new Array(m.length).fill(false); const out: Mecz[] = [];
  for (const start of Object.keys(adj)) {
    const stos: string[] = [start];
    while (stos.length) {
      const v = stos[stos.length - 1]; const lista = adj[v];
      while (lista.length && uzyta[lista[lista.length - 1]]) lista.pop();
      if (!lista.length) { stos.pop(); continue; }
      const e = lista.pop()!; uzyta[e] = true; const w = m[e][0] === v ? m[e][1] : m[e][0];
      out.push([v, w]); stos.push(w);
    }
  }
  return out;
}

/** Terminarz: przydział meczów do kolejek 0..k-1 (każda drużyna raz w kolejce). Kolorowanie krawędzi z łańcuchami Kempego. */
export function kolejkiMeczow(m: Mecz[], k: number, r: Rng): number[] | null {
  for (let proba = 0; proba < 60; proba++) {
    const kol = new Array<number>(m.length).fill(-1);
    const przy: Record<string, number[]> = {}; // drużyna → kolor → indeks meczu
    const at = (v: string) => (przy[v] ??= new Array(k).fill(-1));
    let blad = false;
    for (const e of tasuj(m.map((_, i) => i), r)) {
      const [u, v] = m[e]; const U = at(u), V = at(v);
      let c = -1; for (const x of tasuj([...Array(k).keys()], r)) if (U[x] < 0 && V[x] < 0) { c = x; break; }
      if (c < 0) {
        const a = U.findIndex((x) => x < 0), b = V.findIndex((x) => x < 0);
        if (a < 0 || b < 0) { blad = true; break; }
        // łańcuch a/b od v: zamiana kolorów — po niej a jest wolne w v (o ile łańcuch nie kończy się w u)
        const sciezka: number[] = []; let w = v, kolor = a, dotarl = false;
        for (let g = 0; g < m.length; g++) { const f = at(w)[kolor]; if (f < 0) break; sciezka.push(f); const [p, q] = m[f]; w = p === w ? q : p; if (w === u) { dotarl = true; break; } kolor = kolor === a ? b : a; }
        if (dotarl) { blad = true; break; }
        for (const f of sciezka) { const [p, q] = m[f]; at(p)[kol[f]] = -1; at(q)[kol[f]] = -1; }
        for (const f of sciezka) { kol[f] = kol[f] === a ? b : a; const [p, q] = m[f]; at(p)[kol[f]] = f; at(q)[kol[f]] = f; }
        c = a; if (U[c] >= 0 || V[c] >= 0) { blad = true; break; }
      }
      kol[e] = c; U[c] = e; V[c] = e;
    }
    if (!blad) { const perm = tasuj([...Array(k).keys()], r); return kol.map((c) => perm[c]); }
  }
  return null;
}

/** Pary play-off fazy pucharowej: [rozstawiony (9–16, rewanż u siebie), nierozstawiony]. Kolejność bloków: 9/10, 11/12, 13/14, 15/16. */
export function paryKPO(ranking: string[], r: Rng): [string, string][] {
  const out: [string, string][] = [];
  for (let b = 0; b < 4; b++) {
    const roz = tasuj([ranking[8 + 2 * b], ranking[9 + 2 * b]], r); // 9/10, 11/12, 13/14, 15/16
    const nie = tasuj([ranking[22 - 2 * b], ranking[23 - 2 * b]], r); // 23/24, 21/22, 19/20, 17/18
    out.push([roz[0], nie[0]], [roz[1], nie[1]]);
  }
  return out; // bloki: [0,1] — 9/10, [2,3] — 11/12, [4,5] — 13/14, [6,7] — 15/16
}
/** Drabinka 1/8: rozstawieni 1–8 z rankingu fazy ligowej, zwycięzcy par KPO (kolejność jak w paryKPO).
 *  Kolejność par 1/8 = kolejność drabinki (ćwierćfinał: 0–1, 2–3, 4–5, 6–7; półfinał: zw. QF 0–1, 2–3) — 1 i 2 mogą się spotkać dopiero w finale. */
export function paryR16(ranking: string[], zwKPO: string[], r: Rng): [string, string][] {
  // zwKPO[i] — zwycięzca pary i z paryKPO; blok b = pary 2b, 2b+1
  const blok = (b: number) => tasuj([zwKPO[2 * b], zwKPO[2 * b + 1]], r);
  const s12 = tasuj([ranking[0], ranking[1]], r), s34 = tasuj([ranking[2], ranking[3]], r), s56 = tasuj([ranking[4], ranking[5]], r), s78 = tasuj([ranking[6], ranking[7]], r);
  const b15 = blok(3), b13 = blok(2), b11 = blok(1), b9 = blok(0);
  // [rozstawiony — rewanż u siebie, rywal]
  return [
    [s12[0], b15[0]], [s78[0], b9[0]], [s34[0], b13[0]], [s56[0], b11[0]],
    [s12[1], b15[1]], [s78[1], b9[1]], [s34[1], b13[1]], [s56[1], b11[1]],
  ];
}
