// Rdzeń symulacji świata: los z ziarna, wynik meczu z siły (Elo — ta sama skala co ranking FIFA), terminarze, tabele z kryteriami
// UEFA/FIFA, losowanie grup z koszyków z ograniczeniem konfederacji, drabinki. Bez stanu gry — czyste funkcje.
import { rng, type Rng } from "../generatorWydarzen/los";
import { kolejkiKolowe, ziarno } from "../generatorReprezentacji/rozgrywki";
import type { StanGry } from "../types";
import { PO_KODZIE } from "./kraje";
import type { GrupaS, MeczS } from "./typy";

export type { Rng };
export const losS = (s: StanGry, klucz: string): Rng => rng(`swiat|${ziarno(s)}|${klucz}`);
export { kolejkiKolowe };

/** Wynik z różnicy siły w punktach Elo (atut gospodarza ~ +90 pkt; teren neutralny — bez atutu).
 *  Suma goli rośnie z różnicą klas (mecze z „kopciuszkami” kończą się wyżej), udział — z oczekiwanego wyniku. */
export function symuluj(r: Rng, pA: number, pB: number, o: { neutralny?: boolean; ko?: boolean } = {}): { ga: number; gb: number; k?: [number, number]; dg?: 1 } {
  const d = pA - pB + (o.neutralny ? 0 : 90);
  const we = 1 / (10 ** (-d / 600) + 1);
  const total = 2.45 + Math.min(2.2, Math.abs(d) / 650);
  const udz = 0.5 + (we - 0.5) * 0.92;
  const pois = (l: number) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r.f(); } while (p > L); return Math.min(10, k - 1); };
  let ga = pois(total * udz), gb = pois(total * (1 - udz));
  if (!o.ko || ga !== gb) return { ga, gb };
  ga += pois(total * udz / 3.2); gb += pois(total * (1 - udz) / 3.2);
  if (ga !== gb) return { ga, gb, dg: 1 };
  let a = 0, b = 0; for (let i = 0; i < 5; i++) { if (r.szansa(0.76)) a++; if (r.szansa(0.76)) b++; }
  while (a === b) { a += r.szansa(0.74) ? 1 : 0; b += r.szansa(0.74) ? 1 : 0; }
  return { ga, gb, k: [a, b], dg: 1 };
}

// ——— tabele ———
export interface Wiersz { d: string; m: number; w: number; r: number; p: number; bz: number; bs: number; pkt: number; wyj: number }
function zlicz(druzyny: string[], mecze: MeczS[]): Record<string, Wiersz> {
  const w: Record<string, Wiersz> = Object.fromEntries(druzyny.map((d) => [d, { d, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0, wyj: 0 }]));
  for (const m of mecze) {
    if (m.ga == null || m.ko || m.dw || !w[m.a] || !w[m.b]) continue;
    const A = w[m.a], B = w[m.b]; A.m++; B.m++; A.bz += m.ga; A.bs += m.gb!; B.bz += m.gb!; B.bs += m.ga; B.wyj += m.gb!;
    if (m.ga > m.gb!) { A.w++; B.p++; A.pkt += 3; } else if (m.ga < m.gb!) { B.w++; A.p++; B.pkt += 3; } else { A.r++; B.r++; A.pkt++; B.pkt++; }
  }
  return w;
}
/** Tabela grupy: punkty → mecze bezpośrednie (punkty, bilans, gole) → bilans → gole → gole na wyjeździe → zwycięstwa
 *  (kryteria UEFA dla LN i eliminacji; w turniejach FIFA kolejność kryteriów podobna — różnice opisane w zasadach). */
export function tabela(g: GrupaS, mecze: MeczS[]): Wiersz[] {
  const wg = mecze.filter((m) => g.d.includes(m.a) && g.d.includes(m.b) && (!g.f || m.f.startsWith(g.f)));
  const w = zlicz(g.d, wg);
  const lista = Object.values(w);
  const klucz = (x: Wiersz, h: Record<string, Wiersz>) => [x.pkt, h[x.d].pkt, h[x.d].bz - h[x.d].bs, h[x.d].bz, x.bz - x.bs, x.bz, x.wyj, x.w];
  const grupyPkt = new Map<number, string[]>(); for (const x of lista) grupyPkt.set(x.pkt, [...(grupyPkt.get(x.pkt) ?? []), x.d]);
  const h2h: Record<string, Wiersz> = {};
  for (const [, ds] of grupyPkt) { const z = zlicz(ds, wg.filter((m) => ds.includes(m.a) && ds.includes(m.b))); for (const d of ds) h2h[d] = z[d]; }
  return lista.sort((a, b) => { const ka = klucz(a, h2h), kb = klucz(b, h2h); for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i] - ka[i]; return a.d.localeCompare(b.d); });
}
/** Ranking drużyn z tego samego miejsca w różnych grupach (najlepsze trzecie / drugie): punkty → bilans → gole → zwycięstwa.
 *  `bezOstatnich` — w grupach większych niż najmniejsza wyniki z ostatnią drużyną odrzucane (zasada UEFA dla nierównych grup). */
export function rankingMiejsca(grupy: GrupaS[], mecze: MeczS[], miejsce: number, bezOstatnich = false): Wiersz[] {
  const min = Math.min(...grupy.map((g) => g.d.length));
  const out: Wiersz[] = [];
  for (const g of grupy) {
    const t = tabela(g, mecze); const x = t[miejsce - 1]; if (!x) continue;
    if (bezOstatnich && g.d.length > min) { const ost = t.slice(min).map((y) => y.d); const z = zlicz(g.d.filter((d) => !ost.includes(d)), mecze.filter((m) => g.d.includes(m.a) && g.d.includes(m.b) && !ost.includes(m.a) && !ost.includes(m.b))); out.push(z[x.d]); }
    else out.push(x);
  }
  return out.sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || b.w - a.w || a.d.localeCompare(b.d));
}

// ——— losowanie ———
/** Losowanie grup z koszyków (z każdego koszyka po jednej drużynie do grupy, kolejno). Ograniczenie konfederacji:
 *  w grupie najwyżej jedna drużyna z konfederacji, UEFA — najwyżej dwie (MŚ 2026); `rozdziel` — pary, które nie mogą trafić razem
 *  (gospodarze EURO, kraje z zakazem wspólnej grupy). Gdy ograniczeń nie da się spełnić — losowanie ponawiane (≤ 200 prób). */
export function losujGrupy(r: Rng, koszyki: string[][], nGrup: number, o: { konf?: boolean; rozdziel?: string[][]; stale?: Record<number, string[]>; maks?: number } = {}): string[][] {
  for (let proba = 0; proba < 200; proba++) {
    const g: string[][] = Array.from({ length: nGrup }, (_, i) => [...(o.stale?.[i] ?? [])]);
    const wzial: Set<number>[] = g.map(() => new Set());
    const uzyte = new Set(g.flat()); let ok = true;
    koszyki.forEach((k, ki) => {
      if (!ok) return;
      for (const d of r.tasuj(k.filter((x) => !uzyte.has(x)))) {
        const mozna = g.map((_, i) => i).filter((i) => !o.stale?.[i] && !wzial[i].has(ki) && g[i].length < (o.maks ?? 99) && dopuszczalna(g[i], d, o));
        if (!mozna.length) { ok = false; return; }
        const min = Math.min(...mozna.map((j) => g[j].length));
        const i = r.wybierz(mozna.filter((j) => g[j].length === min)); g[i].push(d); wzial[i].add(ki); uzyte.add(d);
      }
    });
    if (ok) return g;
  }
  const g: string[][] = Array.from({ length: nGrup }, (_, i) => [...(o.stale?.[i] ?? [])]); const uz = new Set(g.flat());
  let i = 0; for (const k of koszyki) for (const d of r.tasuj(k)) { if (uz.has(d)) continue; while (o.stale?.[i % nGrup]) i++; g[i % nGrup].push(d); i++; }
  return g;
}
function dopuszczalna(grupa: string[], d: string, o: { konf?: boolean; rozdziel?: string[][] }): boolean {
  if (o.rozdziel?.some((para) => para.includes(d) && grupa.some((x) => para.includes(x)))) return false;
  if (!o.konf) return true;
  const kd = PO_KODZIE[d]?.konf; const ile = grupa.filter((x) => PO_KODZIE[x]?.konf === kd).length;
  return kd === "UEFA" ? ile < 2 : ile < 1;
}
/** Podział listy (posortowanej wg siły) na koszyki po `n`. */
export const koszyki = (lista: string[], n: number) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));

/** Zwycięzca meczu pucharowego / dwumeczu. */
export function zwyciezca(m: MeczS, pierwszy?: MeczS): string | undefined {
  if (m.ga == null) return undefined;
  if (pierwszy) { // dwumecz: m — rewanż (gospodarz = gość pierwszego meczu)
    const a = (pierwszy.ga ?? 0) + (m.gb ?? 0), b = (pierwszy.gb ?? 0) + (m.ga ?? 0); // a — gospodarz 1. meczu
    if (a !== b) return a > b ? pierwszy.a : pierwszy.b;
    return m.k ? (m.k[0] > m.k[1] ? m.a : m.b) : undefined;
  }
  if (m.ga !== m.gb) return m.ga > m.gb! ? m.a : m.b;
  return m.k ? (m.k[0] > m.k[1] ? m.a : m.b) : undefined;
}
export const przegrany = (m: MeczS, pierwszy?: MeczS) => { const w = zwyciezca(m, pierwszy); const p = pierwszy ?? m; return w === undefined ? undefined : w === p.a ? p.b : p.a; };
