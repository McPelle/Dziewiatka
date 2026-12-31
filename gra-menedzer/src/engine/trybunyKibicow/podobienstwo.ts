// OP1 (2.4.0) — STRAŻNIK PODOBIEŃSTWA: żadna oprawa nie wraca, także w wersji „prawie takiej samej”. Porównuje to, co widać z trybuny naprzeciwko: rodzaj, styl rysunku, obraz, ustawienie i obsadę sceny, tło, słowa hasła, barwy.
// Podpis oprawy: rodzaj|motyw|hasło|układ|barwy|pas|wygląd (wygląd od 2.4.0; starsze zapisy bez niego nadal działają). Wagi i progi — MODEL.
interface Cechy { rodzaj: string; motyw: string; slowa: Set<string>; uklad: string; kol: string; pas: string; wyg: string[]; obsada: Set<string> }
const PAM = new Map<string, Cechy>(), POMIN = new Set(["i", "a", "w", "z", "na", "do", "po", "to", "za", "od", "nie", "się", "ten", "ta", "jest", "o", "dla", "u"]);
const slowa = (t: string) => new Set(t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9 ]/g, " ").split(/\s+/).filter((x) => x && !POMIN.has(x)).map((x) => x.slice(0, 5)));
function cechy(p: string): Cechy { let c = PAM.get(p); if (!c) { const [rodzaj = "", motyw = "", h = "", uklad = "", kol = "", pas = "", w = ""] = p.split("|"), wyg = w.split("~"); c = { rodzaj, motyw, slowa: slowa(h), uklad, kol, pas, wyg, obsada: new Set((wyg[wyg.length > 5 ? 3 : 2] ?? "").split("+").filter(Boolean)) }; if (PAM.size > 40000) PAM.clear(); PAM.set(p, c); } return c; }
const wspolne = (a: Set<string>, b: Set<string>) => { if (!a.size && !b.size) return 0.5; let n = 0; a.forEach((x) => b.has(x) && n++); return n / (a.size + b.size - n); };
const Z_OBRAZEM = new Set(["sektorowka", "dwupoziomowa"]);
/** Podobieństwo dwóch opraw 0…1 (1 = ta sama). */
export function podobienstwoOpraw(p: string, q: string): number {
  if (p === q) return 1; const a = cechy(p), b = cechy(q), ob = Z_OBRAZEM.has(a.rodzaj), h = wspolne(a.slowa, b.slowa), kol = a.kol === b.kol ? 1 : 0; if (ob !== Z_OBRAZEM.has(b.rodzaj)) return 0.35 * h; if (!ob && a.rodzaj !== b.rodzaj) return 0.35 * h + 0.1 * kol;
  if (ob) { const sa = a.wyg.length > 2, sb = b.wyg.length > 2; if (sa !== sb) return 0.3 * h + (a.motyw === b.motyw ? 0.2 : 0) + 0.05 * kol; if (sa) { // wygląd: styl~układ albo główna postać~tło~obsada~światło~napis (zapisy sprzed stylów: układ~tło~obsada…)
      const [A, B] = [a, b].map((x) => (x.wyg.length > 5 ? x.wyg : ["gromada", ...x.wyg])); return 0.2 * h + (a.motyw === b.motyw ? 0.1 : 0) + (A[0] === B[0] ? 0.24 : 0) + (A[1] === B[1] ? 0.14 : 0) + (A[2] === B[2] ? 0.06 : 0) + 0.18 * wspolne(a.obsada, b.obsada) + (A[4] === B[4] ? 0.05 : 0) + 0.03 * kol; } return 0.38 * h + (a.motyw === b.motyw ? 0.34 : 0) + (a.wyg[0] === b.wyg[0] ? 0.12 : 0) + (a.uklad === b.uklad ? 0.08 : 0) + 0.08 * kol; }
  return 0.6 * h + (a.wyg[0] === b.wyg[0] ? 0.22 : 0) + (a.uklad === b.uklad ? 0.06 : 0) + 0.12 * kol; // transparent, flagi, kartony, folie, szaliki, pokaz pirotechniczny
}
/** Najwyższe dozwolone podobieństwo: do wszystkich dawnych opraw klubu, do dziesięciu ostatnich (ostrzej) i do pokazywanych niedawno przez innych. */
export const PROG_ZAWSZE = 0.72, PROG_OSTATNIE = 0.52, PROG_INNI = 0.6;
/** Czy oprawa jest zbyt podobna do którejś z pokazanych (`swoje` — wszystkie podpisy klubu od najstarszej). `luz` — dodatek do progu ostatnich, gdy wybór jest mały. */
export function zaPodobna(p: string, swoje: readonly string[], inne: readonly string[] = [], luz = 0): boolean {
  const n = swoje.length; for (let i = n - 1; i >= 0; i--) { if (!swoje[i].includes("|")) continue; if (podobienstwoOpraw(p, swoje[i]) > (i >= n - 10 ? Math.min(PROG_ZAWSZE, PROG_OSTATNIE + luz) : PROG_ZAWSZE)) return true; } for (const q of inne) if (podobienstwoOpraw(p, q) > PROG_INNI) return true; return false;
}
