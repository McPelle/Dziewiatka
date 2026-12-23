// P148 (sesja 3) — tygodniowy raport sekcji „Hala i plaża” (ten sam kod w 4 karierach). Dane wyłącznie z silnika: wpisy raportu dnia osoby
// z ostatnich 7 dni (punkt 31 — hala i plaża), drużyny, tabele, następne mecze. Raport w każdy poniedziałek trafia do raportu dnia osoby,
// która w tym tygodniu grała w drugiej dyscyplinie; zakładka pokazuje bieżący tydzień. MODEL GRY: podział wpisów na kategorie wg ikon.
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, logB, odczytB, osobaB, pelne } from "../smaczkiB/stan";
import { odczytFP } from "./stan";
import { tabelaFP } from "./liga";
import type { OsobaFP } from "./typy";

const KAT: Record<string, string> = { "🥅": "mecz", "🏖": "mecz", "🏆": "puchar / tytuł", "🇵🇱": "kadra", "🚑": "uraz", "📰": "prasa", "🎓": "kurs", "🧪": "kontrola", "📅": "kolizja", "⛺": "okres przygotowawczy", "➡️": "awans", "📕": "odpadnięcie" };
export function raportTygodniaFP(s: StanGry, zid: string) {
  const o = odczytB(s)?.osoby[zid]; const d0 = dzienB(s) - 7;
  const wpisy = (o?.log ?? []).filter((w) => w.punkt === 31 && w.d > d0);
  const licz: Record<string, number> = {}; for (const w of wpisy) { const k = KAT[w.ikona] ?? "inne"; licz[k] = (licz[k] ?? 0) + 1; }
  const F = odczytFP(s); const os = F?.osoby[zid];
  const druzyny = (["futsal", "plaza"] as const).flatMap((d) => { const u = os?.udzial[d]; const L = u ? F?.ligi[u.ligaKey] : undefined; if (!u || !L) return [];
    const t = tabelaFP(L); const poz = t.findIndex((w) => w.nazwa === u.druzyna) + 1; return [{ dysc: d, druzyna: u.druzyna, liga: L.nazwa, miejsce: poz, mecze: u.mecze, gole: u.gole }]; });
  return { od: d0 + 1, do: dzienB(s), wpisow: wpisy.length, kategorie: licz, druzyny, najwazniejsze: wpisy.filter((w) => w.waga >= 3).slice(0, 3).map((w) => w.tekst) };
}
/** Poniedziałek: wpis „Tydzień w hali i na plaży” dla osoby, która w tym tygodniu grała. */
export function raportTygodniaDnia(s: StanGry, z: Zawodnik, o: OsobaFP): boolean {
  if (dataB(s).getDay() !== 1 || (!o.udzial.futsal && !o.udzial.plaza)) return false;
  const R = raportTygodniaFP(s, z.id); if (!R.kategorie["mecz"]) return false;
  const opis = R.druzyny.map((d) => `${d.druzyna}: ${d.miejsce}. miejsce w tabeli (${d.liga}), ${d.mecze} m., ${d.gole} g. w sezonie`).join("; ");
  logB(s, osobaB(s, z.id), 31, "🗞", `Tydzień w hali i na plaży — ${pelne(z)}: ${R.kategorie["mecz"]} ${R.kategorie["mecz"] === 1 ? "mecz" : "mecze"}${R.kategorie["uraz"] ? `, uraz` : ""}${R.kategorie["kadra"] ? `, kadra` : ""}. ${opis}.`, 1);
  return true;
}
