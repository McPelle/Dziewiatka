// Migracja zapisu do księgi finansów (zapis.ts → krok „księga finansów”).
// Stary zapis nie ma księgi: zakładamy ją od dnia wczytania, a znane już wpływy bieżącego sezonu (księga sponsorów
// z poprawkiGracza, statystyki sklepu kibica) przenosimy do kategorii — kasa startowa sezonu jest wtedy odtworzona
// jako „kasa dziś − to, co już wiemy”. Reszta zmian sprzed wczytania jest nieznana (nie zgadujemy).
import type { StanGry } from "../types";
import { migrujKsiege, stanKsiegi, uzgodnij } from "./ksiega";
import type { Sumy } from "./typy";

export function migrujKsiegeFinansow(s: StanGry): void {
  const miala = !!(s as { ksiega?: unknown }).ksiega;
  migrujKsiege(s);
  if (miala || !s.mojKlub || !s.kluby?.[s.mojKlub]) return;
  const ks = stanKsiegi(s);
  uzgodnij(s, "inne"); // śledzone kluby z dzisiejszą kasą
  const kk = ks.kluby[s.mojKlub]; if (!kk) return;
  const sumy: Sumy = {};
  try {
    const l = s.poprawki?.ksiegaSponsorow ?? [];
    const sp = l.filter((w) => w.sezon === s.sezon).reduce((a, w) => a + (w.kwota > 0 ? w.kwota : 0), 0);
    if (sp > 0) sumy.sponsorzy = [Math.round(sp), 0];
  } catch { /* brak księgi sponsorów */ }
  try {
    const ss = s.sklepKibica?.sezony?.[String(s.sezon)];
    if (ss && (ss.przychod || ss.koszt)) sumy.sklep = [Math.round(ss.przychod), Math.round(ss.koszt + ss.stale + (ss.podatek ?? 0))];
  } catch { /* brak sklepu */ }
  let netto = 0;
  for (const t of Object.values(sumy)) if (t) netto += t[0] - t[1];
  kk.sumy = sumy; kk.start = Math.round(kk.ost - netto);
}
