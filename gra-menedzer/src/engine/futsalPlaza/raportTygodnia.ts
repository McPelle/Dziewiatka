// P148 (sesja 3) — tygodniowy raport sekcji „Hala i plaża” (ten sam kod w 4 karierach). Dane wyłącznie z silnika: wpisy raportu dnia osoby
// z ostatnich 7 dni (punkt 31 — hala i plaża), drużyny, tabele, następne mecze. Raport w każdy poniedziałek trafia do raportu dnia osoby,
// która w tym tygodniu grała w drugiej dyscyplinie; zakładka pokazuje bieżący tydzień. MODEL GRY: podział wpisów na kategorie wg ikon.
// 2.1.27 (P148, uzupełnienie): wyniki drużyn osoby z tego tygodnia (L.wyniki z datą meczu w tygodniu), kartki drużyny w tych meczach
// (MeczFP.zolte — futsal, MeczFP.czerw), kartki i pauza osoby (udział: sezon, `pauza` — mecze do odpauzowania; kartki osoby w tygodniu —
// wpisy dziennika 🟨 / 🟥 z dnia meczu) i najbliższe mecze (terminarz bez wyniku od dziś). Czysty odczyt — bez losowania.
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, isoB, logB, odczytB, osobaB, pelne } from "../smaczkiB/stan";
import { odczytFP } from "./stan";
import { tabelaFP } from "./liga";
import type { LigaFP, MeczFP, OsobaFP } from "./typy";

const KAT: Record<string, string> = { "🥅": "mecz", "🏖": "mecz", "🏆": "puchar / tytuł", "🇵🇱": "kadra", "🚑": "uraz", "📰": "prasa", "🎓": "kurs", "🧪": "kontrola", "📅": "kolizja", "⛺": "okres przygotowawczy", "➡️": "awans", "📕": "odpadnięcie", "🟨": "żółta kartka", "🟥": "czerwona kartka" };
export function raportTygodniaFP(s: StanGry, zid: string) {
  const o = odczytB(s)?.osoby[zid]; const d0 = dzienB(s) - 7;
  const wpisy = (o?.log ?? []).filter((w) => w.punkt === 31 && w.d > d0);
  const licz: Record<string, number> = {}; for (const w of wpisy) { const k = KAT[w.ikona] ?? "inne"; licz[k] = (licz[k] ?? 0) + 1; }
  const F = odczytFP(s); const os = F?.osoby[zid];
  const druzyny = (["futsal", "plaza"] as const).flatMap((d) => { const u = os?.udzial[d]; const L = u ? F?.ligi[u.ligaKey] : undefined; if (!u || !L) return [];
    const t = tabelaFP(L); const poz = t.findIndex((w) => w.nazwa === u.druzyna) + 1; const tw = tydzienDruzyny(s, L, u.druzyna);
    return [{ dysc: d, druzyna: u.druzyna, liga: L.nazwa, miejsce: poz, mecze: u.mecze, gole: u.gole, ...tw,
      osoba: { zolte: u.zolte, czerwone: u.czerwone, pauza: u.pauza ?? 0 } }]; });
  return { od: d0 + 1, do: dzienB(s), wpisow: wpisy.length, kategorie: licz, druzyny, najwazniejsze: wpisy.filter((w) => w.waga >= 3).slice(0, 3).map((w) => w.tekst) };
}
export interface MeczTygodniaFP { data: string; rywal: string; dom: boolean; wynik?: string }
/** Mecze drużyny `nazwa` w lidze L z tego tygodnia (ostatnie 7 dni z dziś) i najbliższe (do 2, bez wyniku, od dziś) oraz kartki drużyny. */
export function tydzienDruzyny(s: StanGry, L: LigaFP, nazwa: string): { wyniki: MeczTygodniaFP[]; kartki: { zolte: number; czerwone: number }; nastepne: MeczTygodniaFP[] } {
  const i = L.druzyny.findIndex((d) => d.nazwa === nazwa); const dzis = isoB(dataB(s)); const od = (() => { const d = dataB(s); d.setDate(d.getDate() - 6); return isoB(d); })();
  const wyniki: MeczTygodniaFP[] = []; const kartki = { zolte: 0, czerwone: 0 }; const nastepne: MeczTygodniaFP[] = []; if (i < 0) return { wyniki, kartki, nastepne };
  const opis = (m: MeczFP, dom: boolean) => { const [n, o] = dom ? [m.ga, m.gb] : [m.gb, m.ga]; const kn = m.karne ? (dom ? m.karne : [m.karne[1], m.karne[0]]) : null;
    return `${n}:${o}${m.wo ? " (walkower)" : m.roz === "dogr" ? " po dogrywce" : kn ? `, karne ${kn[0]}:${kn[1]}` : ""}`; };
  L.terminarz.forEach((para, k) => { const w = L.wyniki[k];
    if (w) { for (const m of w) { if (m.a !== i && m.b !== i) continue; const data = m.data || L.terminy[k]; if (data < od || data > dzis) continue; const dom = m.a === i, j = dom ? 0 : 1;
      wyniki.push({ data, rywal: L.druzyny[dom ? m.b : m.a]?.nazwa ?? "", dom, wynik: opis(m, dom) }); kartki.zolte += m.zolte?.[j] ?? 0; kartki.czerwone += m.czerw?.[j] ?? 0; } return; }
    if ((L.terminy[k] ?? "") < dzis || nastepne.length >= 2) return;
    for (const [a, b] of para) if ((a === i || b === i) && a >= 0 && b >= 0) nastepne.push({ data: L.terminy[k], rywal: L.druzyny[a === i ? b : a]?.nazwa ?? "", dom: a === i }); });
  nastepne.sort((x, y) => (x.data < y.data ? -1 : x.data > y.data ? 1 : 0)); nastepne.length = Math.min(2, nastepne.length);
  return { wyniki, kartki, nastepne };
}
/** Poniedziałek: wpis „Tydzień w hali i na plaży” dla osoby, która w tym tygodniu grała. */
export function raportTygodniaDnia(s: StanGry, z: Zawodnik, o: OsobaFP): boolean {
  if (dataB(s).getDay() !== 1 || (!o.udzial.futsal && !o.udzial.plaza)) return false;
  const R = raportTygodniaFP(s, z.id); if (!R.kategorie["mecz"]) return false;
  const opis = R.druzyny.map((d) => `${d.druzyna}: ${d.wyniki.length ? `wyniki tygodnia ${d.wyniki.map((m) => `${m.wynik} z ${m.rywal}`).join(", ")}, ` : ""}${d.miejsce}. miejsce w tabeli (${d.liga}), ${d.mecze} m., ${d.gole} g. w sezonie${d.osoba.pauza ? `, pauza za kartki: ${d.osoba.pauza} ${d.osoba.pauza === 1 ? "mecz" : "mecze"}` : ""}${d.nastepne[0] ? `; następny mecz ${d.nastepne[0].data} ${d.nastepne[0].dom ? "z" : "u"} ${d.nastepne[0].rywal}` : ""}`).join("; ");
  logB(s, osobaB(s, z.id), 31, "🗞", `Tydzień w hali i na plaży — ${pelne(z)}: ${R.kategorie["mecz"]} ${R.kategorie["mecz"] === 1 ? "mecz" : "mecze"}${R.kategorie["uraz"] ? `, uraz` : ""}${R.kategorie["kadra"] ? `, kadra` : ""}. ${opis}.`, 1);
  return true;
}
