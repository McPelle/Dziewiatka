// Zgody, układy i kosy na konkretnym meczu — z danych (relacjeKibicow.ts, derby.ts) i z relacji zmienionych w grze
// (s.relacjeDyn). Wpływ: napięcie (ryzyko, eskorta, głośność), wspólny doping (zgody), liczba wyjazdowiczów.
// Incydenty NIGDY nie są przypisywane realnym grupom — generator mówi zawsze o „kibicach klubu”.
import { RELACJE_BYLE, RELACJE_ZAGRANICZNE, bylaRelacja, pierwszaDruzynaKibicow, type RelacjaSieci } from "../../data/kibiceSiec";
import { jestDerby, jestPrzyjazn } from "../derby";
import type { Klub, StanGry } from "../types";
import type { RelacjaMeczu } from "./typy";
import { druzynaKibicow } from "../kibiceRelacje/druzyna";
import { relacjaKlubow } from "../kibiceRelacje/siec";
import { relacjaKibicow, relacjeNazw } from "../kibiceRelacje/wsparcie";

export function relacjaMeczu(s: StanGry, kd: Klub, kg: Klub): RelacjaMeczu {
  const dyn = relacjaKlubow(s, kd.id, kg.id)?.dynamiczna; // rezerwy = kibice pierwszej drużyny
  const przyjazn = jestPrzyjazn(s, kd.id, kg.id);
  if (przyjazn) {
    const uklad = /układ/i.test(przyjazn) || relacjaKibicow(s, kd, kg) === "uklad";
    return { typ: uklad ? "uklad" : "zgoda", nazwa: przyjazn, napiecie: uklad ? 0.08 : 0.03, wspolnyDoping: !uklad, dynamiczna: !!dyn };
  }
  const derby = jestDerby(s, kd.id, kg.id);
  if (derby) {
    const kosa = !!dyn || /kosa|ryzyka|zerwana/i.test(derby);
    const sila = Math.max(kd.poziom <= 2 ? 1 : 0.7, kg.poziom <= 2 ? 1 : 0.7);
    return { typ: kosa ? "kosa" : "derby", nazwa: derby, napiecie: Math.min(1, (kosa ? 0.85 : 0.7) * sila + (dyn ? 0.1 : 0)), wspolnyDoping: false, dynamiczna: !!dyn };
  }
  const byla = bylaRelacja(kd.nazwa, kg.nazwa); // zerwana zgoda / wygasła kosa (dane z całego kraju, scripts/kibice)
  if (byla) return { typ: "neutralna", nazwa: opisBylej(byla), napiecie: byla.typ === "kosa" ? 0.25 : 0.2, wspolnyDoping: false };
  return { typ: "neutralna", napiecie: kd.poziom >= 6 ? 0.05 : 0.15, wspolnyDoping: false };
}

const opisBylej = (r: RelacjaSieci) => r.niepotwierdzona ? `Dawne sympatie kibiców ${r.a} i ${r.b} (dziś bez zgody)`
  : `${r.typ === "kosa" ? "Dawna kosa" : r.typ === "uklad" ? "Były układ" : "Była zgoda"} ${r.a} – ${r.b}${r.do ? ` (zerwana ${r.do})` : ""}`;
const ZNAK: Record<string, string> = { zgoda: "zgoda", uklad: "układ", kosa: "kosa" };
/** Relacje kibicowskie klubu do opisu (widok klubu): aktualne wg typu, byłe, z klubami zagranicznymi; rezerwy wg 1. drużyny
 *  (przywrócone sprzed łatki 1.9 — kibiceRelacje/druzyna.ts). */
export function relacjeKlubuOpis(s: StanGry, k0: Klub): { zgody: string[]; uklady: string[]; kosy: string[]; byle: string[]; zagraniczne: string[] } {
  const k = druzynaKibicow(s, k0);
  const p = pierwszaDruzynaKibicow(k.nazwa), R = relacjeNazw(s, k), zgody = new Set(R.zgody), uklady = new Set(R.uklady), kosy = new Set(R.kosy);
  const byle = RELACJE_BYLE.filter((r) => (r.a === p || r.b === p) && !zgody.has(r.a === p ? r.b : r.a) && !uklady.has(r.a === p ? r.b : r.a) && !kosy.has(r.a === p ? r.b : r.a))
    .map((r) => `${r.a === p ? r.b : r.a} (${r.niepotwierdzona ? "dawniej " + ZNAK[r.typ] + ", dziś pod znakiem zapytania" : r.typ === "kosa" ? "dawna kosa" : (r.typ === "uklad" ? "były " : "była ") + ZNAK[r.typ]}${r.do ? `, koniec ${r.do}` : ""})`);
  const zagraniczne = (RELACJE_ZAGRANICZNE[p] ?? []).map((z) => `${z.klub}${z.kraj ? ` (${z.kraj})` : ""} — ${ZNAK[z.typ]}`);
  return { zgody: [...zgody], uklady: [...uklady], kosy: [...kosy], byle, zagraniczne };
}

/** Kluby w zgodzie/układzie z danym klubem (dane + relacje z gry). */
export function zgodyKlubu(s: StanGry, k: Klub): string[] { const r = relacjeNazw(s, k); return [...r.zgody, ...r.uklady]; }
export function kosyKlubu(s: StanGry, k: Klub): string[] { return relacjeNazw(s, k).kosy; }
