// Statystyki „telewizyjne” (plansze w trakcie transmisji) — styl zależny od medium.
import type { MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import { krotka } from "./kontekst";
import type { Losownik } from "./los";
import type { Medium } from "./typy";

const PREFIKS: Record<Medium, string> = { tv: "📊 Grafika:", region: "📊 Plansza:", stream: "📊 Nasza plansza:", radio: "Statystyki dla słuchaczy —", tekst: "📊", kibic: "" };

/** Jedna plansza statystyk (inna przy każdym wywołaniu; xG tylko w telewizji). */
export function statystykiTV(s: StanGry, m: MeczLive, medium: Medium, L: Losownik): string | null {
  const st = m.staty;
  const d = krotka(s, m, m.dom.klubId), g = krotka(s, m, m.gosc.klubId);
  const pos = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  const kart = (k: string, t: "zolta" | "czerwona") => m.kartki.filter((x) => x.klubId === k && x.typ === t).length;
  if (st.strz[0] + st.strz[1] < 4) return null;
  const plansze: [string, string][] = [
    ["pos", `posiadanie piłki ${d} ${pos}% – ${100 - pos}% ${g}`],
    ["strz", `strzały ${st.strz[0]}–${st.strz[1]}, celne ${st.celne[0]}–${st.celne[1]}`],
    ["rozne", `rzuty rożne ${st.rozne[0]}–${st.rozne[1]}, spalone ${st.spalone[0]}–${st.spalone[1]}`],
    ["faule", `faule ${st.faule[0]}–${st.faule[1]}, żółte kartki ${kart(m.dom.klubId, "zolta")}–${kart(m.gosc.klubId, "zolta")}`],
    ["obrony", `obrony bramkarzy ${st.obrony[0]}–${st.obrony[1]}`],
  ];
  if (medium === "tv" || medium === "region") plansze.push(["xg", `gole oczekiwane (xG) ${st.xg[0].toFixed(1).replace(".", ",")} – ${st.xg[1].toFixed(1).replace(".", ",")}`]);
  const wolne = plansze.filter(([k]) => !L.uzyty(`st:${k}:${Math.floor(m.min / 30)}`));
  if (!wolne.length) return null;
  const [k, tekst] = wolne[Math.floor(L.los() * wolne.length)];
  L.zapamietaj(`st:${k}:${Math.floor(m.min / 30)}`);
  return `${PREFIKS[medium]} ${tekst}.`.trim();
}

/** Pełny zestaw statystyk do zakładki (bez losowania). */
export function tabelaStatystyk(m: MeczLive): [string, string, string][] {
  const st = m.staty; const pos = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  const k = (i: 0 | 1, t: "zolta" | "czerwona") => m.kartki.filter((x) => x.klubId === (i ? m.gosc : m.dom).klubId && x.typ === t).length;
  return [
    ["Posiadanie", `${pos}%`, `${100 - pos}%`], ["Strzały", `${st.strz[0]}`, `${st.strz[1]}`], ["Celne", `${st.celne[0]}`, `${st.celne[1]}`],
    ["xG", st.xg[0].toFixed(2).replace(".", ","), st.xg[1].toFixed(2).replace(".", ",")], ["Rożne", `${st.rozne[0]}`, `${st.rozne[1]}`],
    ["Faule", `${st.faule[0]}`, `${st.faule[1]}`], ["Żółte / czerwone", `${k(0, "zolta")} / ${k(0, "czerwona")}`, `${k(1, "zolta")} / ${k(1, "czerwona")}`],
  ];
}
