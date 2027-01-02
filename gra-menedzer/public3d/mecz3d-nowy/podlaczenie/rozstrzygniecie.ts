// Dogrywka i rzuty karne w meczu hali i plaży. Wynik jest już zapisany w rozgrywkach (gole razem z dogrywką, seria karnych) — tu powstaje z niego
// przebieg: ile goli padło w czasie gry, ile w dogrywce, i kolejność karnych, która kończy się dokładnie zapisanym wynikiem i dokładnie wtedy,
// kiedy każą przepisy. Scena dostaje te same minuty co zawsze, tylko dłuższe: minuty dogrywki i po jednej „minucie” na rzut karny.
// Przepisy: Futsal Laws 2025/26, 7.4 i 10 (dogrywka 2 × 5 minut, bez przerw na żądanie, faule akumulowane liczą się dalej), Beach Soccer Laws
// 2024/25, 10 (dogrywka 3 minuty); karne w obu: pięć rzutów na zmianę, potem do pierwszej różnicy. Długości — engine/futsalPlaza/przepisyMeczu.
// MODEL: podział goli na czas gry i dogrywkę (silnik ligi zapisuje sumę) oraz to, czy karny obronił bramkarz, czy piłka minęła bramkę.
import type { StanGry } from "../../../src/engine/types";
import type { Dyscyplina, LigaFP, MeczFP } from "../../../src/engine/futsalPlaza/typy";
import type { MinutaFP } from "../../../src/engine/futsalPlaza/minutaFP";
import { STRZALY_FP } from "../../../src/engine/futsalPlaza/minutaFP";
import { kolejnoscKarnych, ROZSTRZYGNIECIE } from "../../../src/engine/futsalPlaza/przepisyMeczu";
import { protokolMeczuFP } from "../../../src/engine/futsalPlaza/skladyFP";
import { ocenaDyscypliny } from "../../../src/engine/futsalPlaza/kategorieMMP";
import type { HalaSceny } from "../../../src/ui/mecz3d/mostFP";
import type { LosKarnego } from "../silnik/gra/stan";
import { krotszyMecz } from "./krotszyMecz";
import { poOstatniejScenie } from "../silnik/obraz/koniecSceny";

export interface RzutSerii { sd: 0 | 1; los: LosKarnego; kto?: string }
export interface Rozstrzygniecie {
  /** wynik po czasie gry */ czas: [number, number]; /** minuty czasu gry i liczba jego okresów */ minut: number; okresy: number;
  /** części dogrywki [min] i gole w niej: chwila [s od początku dogrywki] i drużyna */ dogrywka: { czesci: number[]; gole: { t: number; sd: 0 | 1 }[] } | null;
  karne: RzutSerii[]; /** wynik pierwszego meczu pary, od strony gospodarzy tego meczu */ pierwszy?: [number, number];
}
export type MeczZRozstrzygnieciem = MeczFP & { roz3d?: Rozstrzygniecie; /** krótszy mecz młodzieży w hali: ile minut ma czas gry (krotszyMecz.ts) */ minut3d?: number };
/** Minuta z rzutem karnym serii. */
export type MinutaRozstrzygniecia = MinutaFP & { karny?: RzutSerii & { nr: number; pierwszy: boolean; /** po tym rzucie jest po meczu: kto wygrał */ ostatni: 0 | 1 | null } };

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Losy stałe dla klucza meczu — ten sam mecz oglądany drugi raz wygląda tak samo. */
export const losyMeczu = (klucz: string) => { let n = 0; return () => h32(`${klucz}|${n++}`) / 4294967296; };

/** Czy seria jest skończona po `n` rzutach i `g` golach obu drużyn. */
const koniecSerii = (n: number[], g: number[]) => n[0] >= 5 && n[1] >= 5 ? n[0] === n[1] && g[0] !== g[1] : g[0] > g[1] + Math.max(0, 5 - n[1]) || g[1] > g[0] + Math.max(0, 5 - n[0]);
/** Kolejność karnych z wynikiem x : y — różne możliwości, każda zgodna z przepisem o końcu serii. */
export function seriaKarnych(x: number, y: number, los: () => number, p = los() < 0.5 ? 0 : 1, drugi = false): RzutSerii[] {
  if (x === y) return []; const G = [x, y], dobre: boolean[][] = [];
  for (let T = 2 * Math.max(x, y) - 1; T <= 2 * (Math.max(x, y) + 7); T++) {
    if (T > 10 && dobre.length) break; const n = [0, 1].map((i) => (i === p ? Math.ceil(T / 2) : Math.floor(T / 2))); if (n[0] < x || n[1] < y) continue;
    for (let proba = 0; proba < 60; proba++) {
      const gole = [0, 1].map((i) => { const l = Array.from({ length: n[i] }, (_, k) => k < G[i]); for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(los() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } return l; });
      const r = [0, 0], g = [0, 0], ciag: boolean[] = []; let ok = true; for (let k = 0; k < T; k++) { const i = k % 2 ? 1 - p : p, gol = gole[i][r[i]++]; ciag.push(gol); if (gol) g[i]++; if (koniecSerii(r, g) !== (k === T - 1)) { ok = false; break; } }
      if (ok) { dobre.push(ciag); break; }
    }
  }
  if (!dobre.length && !drugi) return seriaKarnych(x, y, los, 1 - p, true); /* np. 4:1 da się uzyskać tylko, gdy zwycięzca zaczyna */ const ciag = dobre[Math.floor(los() * dobre.length)] ?? Array.from({ length: 2 * Math.max(5, x, y) }, (_, k) => k >> 1 < G[k % 2 ? 1 - p : p]); /* wynik niemożliwy według przepisu (stary zapis): po tyle samo rzutów, suma się zgadza */ return ciag.map((gol, k) => ({ sd: (k % 2 ? 1 - p : p) as 0 | 1, los: gol ? "gol" : los() < 0.64 ? "obrona" : "pudlo" }));
}

/** Przebieg meczu z zapisanego wyniku; null — mecz bez dogrywki i karnych. `pierwszy` — wynik pierwszego meczu pary od strony gospodarzy tego meczu. */
export function rozstrzygnij(klucz: string, dysc: Dyscyplina, m: { ga: number; gb: number; dogr?: boolean; karne?: [number, number] }, pierwszy?: [number, number], minut = dysc === "futsal" ? 40 : 36): Rozstrzygniecie | null {
  if (!m.dogr && !m.karne) return null; const fut = dysc === "futsal", los = losyMeczu(`roz|${klucz}`), okresy = fut ? 2 : 3; let czas: [number, number] = [m.ga, m.gb], dogrywka: Rozstrzygniecie["dogrywka"] = null;
  if (m.dogr) {
    const czesci = ROZSTRZYGNIECIE[dysc].dogrywka, dl = czesci.reduce((a, b) => a + b, 0), d = pierwszy ? pierwszy[1] - pierwszy[0] : 0; // dogrywka jest po remisie w parze meczów
    let b = Math.max(0, Math.min(m.gb, m.ga - d)), a = Math.max(0, b + d); const lam = ((fut ? 3 : 4) * dl) / minut; if (a > 0 && b > 0 && a <= m.ga && los() < (m.karne ? (lam * lam) / (1 + lam * lam) : (lam * lam) / 2)) { a--; b--; } a = Math.min(a, m.ga); czas = [a, b];
    const gole = ([0, 1] as const).flatMap((sd) => Array.from({ length: (sd ? m.gb - b : m.ga - a) }, () => ({ sd, t: Math.round(15 + los() * (dl * 60 - 30)) }))).sort((p, q) => p.t - q.t); dogrywka = { czesci: [...czesci], gole };
  }
  return { czas, minut, okresy, dogrywka, karne: m.karne ? seriaKarnych(m.karne[0], m.karne[1], los) : [], ...(pierwszy ? { pierwszy } : {}) };
}

/** Wykonawcy serii: z protokołu, najlepsi najpierw, bramkarz na końcu, nikt drugi raz przed kolejką wszystkich (engine/futsalPlaza/przepisyMeczu). */
function wykonawcy(s: StanGry, L: LigaFP, m: MeczFP, R: Rozstrzygniecie) {
  if (!R.karne.length) return; const n = [0, 1].map((sd) => R.karne.filter((r) => r.sd === sd).length), prot = ([m.a, m.b] as const).map((i) => { const p = protokolMeczuFP(s, L, i); return [...p.piatka, ...p.lawka].flatMap((id) => { const z = s.zawodnicy[id]; return z ? [{ id, ocena: ocenaDyscypliny(z, L.dysc), ...(z.poz === "BR" ? { bramkarz: true } : {}) }] : []; }); });
  if (!prot[0].length || !prot[1].length) return; const K = kolejnoscKarnych(prot[0], prot[1], Math.max(...n)), i = [0, 0]; for (const r of R.karne) r.kto = (r.sd ? K.b : K.a)[i[r.sd]++] || undefined;
}
/** Mecz do sceny: gole tylko z czasu gry (tyle rozkłada relacja), a dogrywka i karne w `roz3d`. Mecz bez rozstrzygnięcia wraca bez zmian. */
export function zRozstrzygnieciem(s: StanGry, L: LigaFP, kol: number, m: MeczFP): MeczZRozstrzygnieciem {
  const q = m as MeczZRozstrzygnieciem & { dogr?: boolean; pierwszy?: [number, number] }; if (q.roz3d || m.wo) return q; const roz = rozstrzygnij(`${L.key}|${kol}|${m.a}|${m.b}`, L.dysc, { ga: m.ga, gb: m.gb, dogr: q.dogr ?? (m.roz === "dogr" || (m.roz === "karne" && L.dysc === "plaza")), karne: m.karne }, q.pierwszy, q.minut3d); if (!roz) return q;
  try { wykonawcy(s, L, m, roz); } catch { /* bez protokołu strzelają zawodnicy z boiska */ } return { ...m, ga: roz.czas[0], gb: roz.czas[1], roz: m.karne ? "karne" : "dogr", roz3d: roz };
}

const minutDogrywki = (R: Rozstrzygniecie) => R.dogrywka?.czesci.reduce((a, b) => a + b, 0) ?? 0;
/** Ile „minut” ma cały mecz dla sceny. */
export const dlugoscMeczu = (R: Rozstrzygniecie) => R.minut + minutDogrywki(R) + R.karne.length;
/** Gdzie jesteśmy w minucie `min`: czas gry, część dogrywki (ile minut jej zostało) albo rzut karny nr. */
export function chwilaMeczu(R: Rozstrzygniecie, min: number): { co: "gra" } | { co: "dogrywka"; czesc: number; zostalo: number } | { co: "karne"; nr: number } {
  let m = min - R.minut; if (m < 0) return { co: "gra" }; for (const [i, c] of (R.dogrywka?.czesci ?? []).entries()) { if (m < c) return { co: "dogrywka", czesc: i, zostalo: c - m }; m -= c; } return { co: "karne", nr: Math.max(0, Math.min(R.karne.length - 1, m)) };
}

/** Minuta po czasie gry w kształcie minut ligi: dogrywka z golami zapisanego wyniku i seria karnych. */
function minutaDodatkowa(R: Rozstrzygniecie, z: HalaSceny["zrodlo"], min: number, przed: MinutaFP): MinutaRozstrzygniecia {
  const C = chwilaMeczu(R, min), K = `${z.klucz}|dod|${min}`, u = (t: string) => h32(`${K}|${t}`) / 4294967296, fut = z.dyscyplina === "futsal", bez = { kartki: [], fauleAkum: przed.fauleAkum, lotny: [false, false] as [boolean, boolean], ...(przed.naBoisku ? { naBoisku: przed.naBoisku } : {}) };
  if (C.co === "karne") {
    const r = R.karne[C.nr], X = (v: number) => (r.sd ? 100 - v : v), kto = r.kto ?? z.sklady[r.sd][1 + (Math.floor(C.nr / 2) % 4)], g = [0, 1].map((sd) => R.karne.filter((q) => q.sd === sd && q.los === "gol").length), ost = C.nr === R.karne.length - 1;
    return { ...bez, okres: R.okresy + (R.dogrywka?.czesci.length ?? 0), delta: { strz: [0, 0], faule: [0, 0], gole: [0, 0] }, karny: { ...r, kto, nr: C.nr, pierwszy: C.nr === 0, ostatni: ost ? (g[0] > g[1] ? 0 : 1) : null },
      sek: [{ x: X(fut ? 85 : 75), y: 50, nosnik: kto, zdarzenie: "karny" }, r.los === "gol" ? { x: X(100), y: 47, h: 0.4, nosnik: kto, zdarzenie: "gol" } : { x: X(99), y: 47, h: 0.8, nosnik: r.los === "obrona" ? z.sklady[1 - r.sd][0] : kto, zdarzenie: r.los === "obrona" ? "obrona" : "strzal" }] };
  }
  const D = R.dogrywka!, m = min - R.minut, gole = D.gole.filter((g) => Math.floor(g.t / 60) === m), dG: [number, number] = [gole.filter((g) => !g.sd).length, gole.filter((g) => g.sd).length], str = ([0, 1] as const).map((j) => dG[j] + (u(`s${j}`) < STRZALY_FP[z.dyscyplina] / R.minut ? 1 : 0)) as [number, number], kto: 0 | 1 = dG[0] !== dG[1] ? (dG[0] > dG[1] ? 0 : 1) : str[0] !== str[1] ? (str[0] > str[1] ? 0 : 1) : u("p") < 0.5 ? 0 : 1;
  const X = (v: number) => (kto ? 100 - v : v), sk = z.sklady[kto], pole = sk.slice(1), n = 3 + (h32(`${K}|n`) % 3), sek: MinutaFP["sek"] = [{ x: X(8), y: 50, nosnik: sk[0] }]; for (let k = 1; k <= n; k++) sek.push({ x: X(15 + (k / n) * (str[kto] ? 70 : 50)), y: 15 + u(`y${k}`) * 70, nosnik: pole[h32(`${K}|z${k}`) % pole.length] });
  const ost = sek[sek.length - 1].nosnik; if (dG[kto]) sek.push({ x: X(100), y: 44 + u("g") * 12, h: 0.4, nosnik: ost, zdarzenie: "gol" }); else if (str[kto]) { const br = u("c") < 0.45; sek.push({ x: X(99), y: 44 + u("o") * 12, h: 0.8, nosnik: br ? z.sklady[1 - kto][0] : ost, zdarzenie: br ? "obrona" : "strzal" }); }
  return { ...bez, okres: R.okresy + 1 + (C as { czesc: number }).czesc, delta: { strz: str, faule: [0, 0], gole: dG }, sek };
}

/** Źródło sceny przedłużone o dogrywkę i karne; mecz bez rozstrzygnięcia — bez zmian. */
export function halaZRozstrzygnieciem(m: MeczFP, h: HalaSceny): HalaSceny {
  h = krotszyMecz(h, (m as MeczZRozstrzygnieciem).minut3d); const R = (m as MeczZRozstrzygnieciem).roz3d, z = { ...h.zrodlo, zolte: m.zolte, fauleLigi: m.fa }; if (!R) return { ...h, zrodlo: z }; let przed: MinutaFP | null = null;
  return { ...h, zrodlo: { ...z, dlugosc: dlugoscMeczu(R), roz3d: R, minuta: (min: number) => { const w = min < R.minut ? (z.minuta(min) as MinutaFP) : minutaDodatkowa(R, z, min, (przed ??= z.minuta(R.minut - 1) as MinutaFP)); if (min < R.minut) przed = w; return w; } } as HalaSceny["zrodlo"] };
}
export const rozstrzygniecieZrodla = (z: unknown): Rozstrzygniecie | undefined => (z as { roz3d?: Rozstrzygniecie } | undefined)?.roz3d;

// ——— napisy i belka ———
/** Seria na żywo: ile rzutów już trafiono na boisku (belka rośnie po rzucie, nie przed nim). */
export const seriaNaZywo = { w: [0, 0] as [number, number], trwa: false };
/** Napis po okresie `okres` meczu, który ma dogrywkę albo karne. */
export function napisPoOkresie(m: MeczFP, okres: number): string | null {
  const R = (m as MeczZRozstrzygnieciem).roz3d; if (!R?.dogrywka || okres < R.okresy) return null; const n = okres - R.okresy, C = R.dogrywka.czesci; return n === 0 ? `KONIEC CZASU GRY · DOGRYWKA ${C.length > 1 ? `${C.length} × ${C[0]}` : C[0]} MIN` : `KONIEC ${n}. CZĘŚCI DOGRYWKI`;
}
/** Liczby z boiska trwającego meczu; `s` — czysty czas gry [s] (null — nie ma meczu na nowym silniku). Belka i plansza statystyk pokazują to, co było widać. */
export interface StatyBoiska { strz: [number, number]; cel: [number, number]; rozne: [number, number]; faule: [number, number]; bloki: [number, number]; slupki: [number, number]; zolte: [number, number]; czerwone: [number, number]; /** posiadanie gospodarzy 0..1 */ pos: number }
export const zegarBoiska: { s: (() => number) | null; /** faule akumulowane w tym okresie (hala) */ akum?: () => [number, number]; staty?: () => StatyBoiska } = { s: null };
poOstatniejScenie(() => { zegarBoiska.s = null; zegarBoiska.akum = zegarBoiska.staty = undefined; seriaNaZywo.trwa = false; }); // po meczu belka i lista wyników nie czytają zamkniętego boiska
/** Wiersze planszy statystyk z boiska (etykieta, gospodarze, goście, udział gospodarzy na pasku); null — mecz na dotychczasowym silniku. */
export function statystykiZBoiska(dysc: Dyscyplina, etap: "przerwa" | "koniec", okres: number): { naglowek: string; wiersze: { etykieta: string; dom: string; gosc: string; udzial: number }[] } | null {
  const S = zegarBoiska.s && zegarBoiska.staty?.(); if (!S) return null; const w = (etykieta: string, [a, b]: [number, number]) => ({ etykieta, dom: String(a), gosc: String(b), udzial: a + b > 0 ? a / (a + b) : 0.5 }), p = Math.round(S.pos * 100);
  return { naglowek: etap === "koniec" ? "STATYSTYKI MECZU" : dysc === "futsal" ? "STATYSTYKI · 1. POŁOWA" : `STATYSTYKI · PO ${okres}. TERCJI`, wiersze: [{ etykieta: "POSIADANIE PIŁKI", dom: `${p}%`, gosc: `${100 - p}%`, udzial: S.pos }, w("STRZAŁY", S.strz), w("STRZAŁY CELNE", S.cel), w("STRZAŁY ZABLOKOWANE", S.bloki), w("SŁUPKI I POPRZECZKI", S.slupki), w("RZUTY ROŻNE", S.rozne), w("FAULE", S.faule), ...(S.zolte[0] + S.zolte[1] ? [w("ŻÓŁTE KARTKI", S.zolte)] : []), ...(S.czerwone[0] + S.czerwone[1] ? [w("CZERWONE KARTKI", S.czerwone)] : [])] };
}
/** Okres i zegar na belce w minucie `min` meczu: czas do końca okresu odliczany co sekundę, jak na tablicy hali; w serii karnych wynik rzutów. */
/** Okresy krótszego meczu w kształcie okresyFP; null — zwykły mecz. */ export const okresyMeczu = (m: MeczFP): { dl: number; n: number } | null => { const q = (m as MeczZRozstrzygnieciem).minut3d; return q ? { dl: q / 2, n: 2 } : null; };
export function belkaMeczu(dysc: Dyscyplina, R: Rozstrzygniecie | undefined, min: number, okr = dysc === "futsal" ? 20 : 12): { okres: string; czas: string } | null {
  const m = Math.max(0, min), C = R ? chwilaMeczu(R, m) : ({ co: "gra" } as const); if (C.co === "karne") return { okres: "karne", czas: `${seriaNaZywo.w[0]}:${seriaNaZywo.w[1]}` };
  const nr = C.co === "gra" ? Math.min(dysc === "futsal" ? 1 : 2, Math.floor(m / okr)) : C.czesc, dl = C.co === "gra" ? okr : R!.dogrywka!.czesci[C.czesc], od = C.co === "gra" ? nr * okr : R!.minut + R!.dogrywka!.czesci.slice(0, C.czesc).reduce((a, b) => a + b, 0), zg = zegarBoiska.s?.(); if (zg === undefined) return C.co === "gra" ? null : { okres: "dogrywka", czas: `${C.zostalo}:00` };
  const zost = Math.ceil(Math.max(1, Math.min(dl * 60, dl * 60 - (zg - od * 60)))); return { okres: C.co === "gra" ? `${nr + 1}. ${dysc === "futsal" ? "połowa" : "tercja"}` : R!.dogrywka!.czesci.length > 1 ? `dogrywka ${nr + 1}` : "dogrywka", czas: `${Math.floor(zost / 60)}:${String(zost % 60).padStart(2, "0")}` };
}
export const wSerii = (m: MeczFP, min: number) => { const R = (m as MeczZRozstrzygnieciem).roz3d; return !!R && chwilaMeczu(R, min).co === "karne"; };
export const belkaTV = <T extends { okres: string; czas: string }>(dysc: Dyscyplina, m: MeczFP, min: number, t: T): T => ({ ...t, ...(dysc === "futsal" && zegarBoiska.s && zegarBoiska.akum ? { faule: zegarBoiska.akum() } : {}), ...(belkaMeczu(dysc, (m as MeczZRozstrzygnieciem).roz3d, min, okresyMeczu(m)?.dl) ?? {}) });
