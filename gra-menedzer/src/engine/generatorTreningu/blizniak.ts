// Trening „bliźniaczy” z kartą zawodnika: rozwój dowolnej umiejętności z karty (też osobowość, słabsza noga,
// podatność na kontuzje), fokus drużyny na jedną umiejętność, „co jest teraz trenowane” i zmiana umiejętności
// z ostatnich tygodni (migawki tygodniowe) — dla karty zawodnika i Centrum treningowego.
import type { StanGry, Zawodnik } from "../types";
import { DEF_UM, KLUCZE_UM, KOMP, detale, type KluczUm } from "../umiejetnosci";
import { FOKUS_META } from "../trening";
import { KATALOG, PODAT, fokusDotyczy, nazwaCelu, type CelTreningu } from "./katalogUm";
import { stanTreningu, stanTreninguOdczyt } from "./stan";

/** Fokus drużyny na jedną umiejętność (opcjonalny — uzupełnia fokus tygodnia). */
export const fokusUmiejetnosci = (s: StanGry): CelTreningu | undefined => stanTreninguOdczyt(s)?.fokusUm;
export { rozwinCel, wartoscCelu, fokusDotyczy } from "./katalogUm";
export function ustawFokusUmiejetnosci(s: StanGry, k: CelTreningu | null): void {
  const st = stanTreningu(s);
  if (k) st.fokusUm = k; else delete st.fokusUm;
}
/** Rodziny ćwiczeń preferowane w planie dnia przy fokusie na umiejętność. */
export function rodzinyFokusu(s: StanGry): string[] { const k = fokusUmiejetnosci(s); return k ? KATALOG[k].rodziny : []; }

/** Tygodniowa migawka umiejętności (wołane w poniedziałek, przed nadpisaniem bieżącej migawki). Trzyma 5 tygodni. */
export function zapiszMigawkeTygodnia(s: StanGry, k: string): void {
  const st = stanTreningu(s);
  const at: Record<string, string> = {}, pod: Record<string, number> = {};
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z?.at) { at[id] = z.at; pod[id] = z.podatnosc ?? 1; } }
  const l = (st.snapy ??= []);
  if (l.length && l[l.length - 1].k === k) l.pop();
  l.push({ k, at, pod });
  if (l.length > 5) l.splice(0, l.length - 5);
}

/** Zmiany na karcie z ostatnich tygodni (od najstarszej migawki, maks. ~4 tygodnie): klucz → zmiana, + liczba tygodni. */
export function zmianyKarty(s: StanGry, z: Zawodnik): { tyg: number; d: Map<CelTreningu, number> } | null {
  const l = stanTreninguOdczyt(s)?.snapy;
  if (!l?.length) return null;
  const i0 = l.findIndex((m) => m.at[z.id]);
  if (i0 < 0) return null;
  const m = l[i0];
  const a0 = detale({ at: m.at[z.id] } as Zawodnik), a1 = detale(z);
  const d = new Map<CelTreningu, number>();
  for (let i = 0; i < KLUCZE_UM.length; i++) { const x = a1[i] - a0[i]; if (Math.abs(x) >= 0.05) d.set(KLUCZE_UM[i], x); }
  const p0 = m.pod?.[z.id];
  if (p0 != null) { const x = ((z.podatnosc ?? 1) - p0) / 0.0089; if (Math.abs(x) >= 0.05) d.set(PODAT, x); }
  return { tyg: l.length - i0, d };
}

/** Co jest teraz trenowane u zawodnika: cel → źródła (plan indywidualny, fokus drużyny, ćwiczenia tygodnia, mentor, psycholog). */
export function trenowaneTeraz(s: StanGry, z: Zawodnik): Map<CelTreningu, string[]> {
  const m = new Map<CelTreningu, string[]>();
  const dodaj = (k: CelTreningu, zr: string) => { const l = m.get(k) ?? []; if (!l.includes(zr)) l.push(zr); m.set(k, l); };
  const st = stanTreninguOdczyt(s);
  const pl = st?.indyw[z.id];
  if (pl) dodaj(pl.um, "plan indywidualny");
  const fu = st?.fokusUm;
  if (fu && fokusDotyczy(z, fu)) dodaj(fu, "fokus drużyny");
  else {
    // fokus tygodnia → umiejętności jego grup (atrybutów)
    const f = FOKUS_META[s.trening];
    const dot = f && (f.mlodziez ? z.wiek <= 21 : f.pozycje === "all" || f.pozycje.includes(z.poz));
    if (dot) for (const g of f.atrybuty) {
      const kl = Object.entries(KOMP[g] ?? {}).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 2).map(([k]) => k as KluczUm);
      for (const k of kl) if (fokusDotyczy(z, k)) dodaj(k, `fokus: ${f.etykieta.toLowerCase()}`);
    }
  }
  if (st?.tydz.um) {
    const br = z.poz === "BR";
    const top = Object.entries(st.tydz.um).filter(([k]) => (DEF_UM[k as KluczUm]?.grupa === "br") === br).sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [k, min] of top) if (min >= 20) dodaj(k as KluczUm, "ćwiczenia tygodnia");
  }
  if (st?.mentor[z.id]) for (const k of ["dec", "konc", "zesp", "prof"] as KluczUm[]) dodaj(k, "mentor");
  if (st?.psycholog) for (const k of ["presja", "temper"] as KluczUm[]) dodaj(k, "psycholog");
  if (st?.prewencja) dodaj(PODAT, "prewencja „11+”");
  if (z.naukaPozycji) dodaj("wszech", "nauka pozycji");
  return m;
}

/** Opis „co trenuje” jednym zdaniem (UI). */
export function opisTrenowania(k: CelTreningu, zr: string[]): string { return `${nazwaCelu(k)}: ${zr.join(", ")}`; }
