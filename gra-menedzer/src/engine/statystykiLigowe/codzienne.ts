// Dzienny krok statystyk ligowych (hak w engine/dzien.ts) i migracja starych zapisów (hak w ui/zapis.ts).
import type { StanGry } from "../types";
import { DL_LZ, LZ } from "./typy";
import { segment, sledzone, stanStatystyk } from "./rejestr";
import { przypomnieniePlanow, rozliczPlany } from "./plan";
import { raportDSDnia } from "./raportDS";

const wiad = (s: StanGry, tekst: string) => s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });

/** Raz dziennie: rozliczenie planów rozwoju po sezonie, przypomnienie o planach, raport dyrektora sportowego (raz na rundę). */
export function dzienStatystykLigowych(s: StanGry): void {
  if (!s.mojKlub || !s.kluby[s.mojKlub] || s.zwolniony) return;
  stanStatystyk(s);
  for (const t of rozliczPlany(s)) wiad(s, t);
  const p = przypomnieniePlanow(s); if (p) wiad(s, p);
  const r = raportDSDnia(s); if (r) wiad(s, r);
}

/** Stary zapis: dorobek sezonu zawodników ligi gracza (mecze, gole, asysty, czyste konta, kartki) przechodzi do agregatu
 *  jako „bez minut” (`bd` = mecze sprzed aktualizacji) — minuty i oceny liczą się od pierwszego meczu po aktualizacji. */
export function migrujStatystykiLigowe(s: StanGry): void {
  if (!s.mojKlub || !s.kluby?.[s.mojKlub] || !s.ligi?.length) return;
  const st = stanStatystyk(s);
  if ((st.migr ?? 0) >= 1) return;
  st.migr = 1;
  const T = sledzone(s);
  for (const id of T) for (const zid of s.kluby[id]?.zawodnicy ?? []) {
    const z = s.zawodnicy[zid]; if (!z || z.stL || !((z.mecze ?? 0) > 0 || (z.kartki ?? 0) > 0 || (z.meczeRezerwy ?? 0) > 0)) continue;
    const seg = segment(s, z);
    const l = new Array(DL_LZ).fill(0);
    l[LZ.mecze] = z.mecze ?? 0; l[LZ.gole] = z.gole ?? 0; l[LZ.asysty] = z.asysty ?? 0; l[LZ.czysteKonta] = z.czysteKonta ?? 0; l[LZ.zolte] = z.kartki ?? 0;
    seg.r.L = l;
    if ((z.meczeRezerwy ?? 0) > 0) { const r = new Array(DL_LZ).fill(0); r[LZ.mecze] = z.meczeRezerwy ?? 0; r[LZ.gole] = z.goleRezerwy ?? 0; seg.r.REZ = r; }
    seg.bd = (z.mecze ?? 0) + (z.meczeRezerwy ?? 0);
    if (typeof z.ocenaMeczu === "number") seg.f = [Math.round(z.ocenaMeczu * 10)];
  }
}
