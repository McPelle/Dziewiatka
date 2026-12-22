// P106 (2.1.21) — szanse na powołanie: ta sama ocena i te same limity pozycji, którymi sztab (selekcjoner AI) wybiera kadrę
// (generatorReprezentacji/powolania.ts → wybierzKadre: umiejętności, forma, minuty w klubie, szczebel ligi, występy w kadrze,
// potencjał w kadrach młodzieżowych). Zawodnik kariery dostaje po ogłoszeniu powołań informację, które jest miejsce na
// swojej pozycji i czego brakuje; menedżer widzi to samo dla swoich zawodników (ranking). Bez progów spoza modelu sztabu.
import type { StanGry } from "../types";
import { KADRY } from "../generatorReprezentacji/dane";
import { kandydaci, ocenaKandydata, type Poz } from "../generatorReprezentacji/pula";
import { limity } from "../generatorReprezentacji/powolania";
import type { Kat, StanReprezentacji } from "../generatorReprezentacji/typy";

export interface SzansaPowolania { kat: Kat; poz: Poz; miejsce: number; limit: number; braki: string[] }
/** Miejsce zawodnika w hierarchii sztabu na jego pozycji (null — poza pulą kategorii). */
export function szansePowolania(s: StanGry, st: StanReprezentacji, kat: Kat, rJ: number, dzien: string, zid: string): SzansaPowolania | null {
  const def = KADRY[kat]; const odR = def.rocznik(rJ);
  const pula = kandydaci(s, st, kat, rJ, dzien).filter((k) => (odR == null || k.rokUr >= odR) && !k.kontuzja);
  const ja = pula.find((k) => k.id === zid); if (!ja) return null;
  const naPoz = pula.filter((k) => k.poz === ja.poz).sort((a, b) => ocenaKandydata(b, kat) - ocenaKandydata(a, kat));
  const braki: string[] = [];
  if (ja.zrodlo === "liga" && ja.mecze * 0.12 < 1) braki.push("więcej minut w klubie");
  if (ja.poziom >= 3) braki.push("gra na wyższym szczeblu");
  if (ja.forma < 0) braki.push("lepsza forma");
  return { kat, poz: ja.poz, miejsce: naPoz.indexOf(ja) + 1, limit: limity(def.kadra)[ja.poz], braki };
}
const NAZWA_POZ: Record<Poz, string> = { BR: "bramkarzy", OBR: "obrońców", POM: "pomocników", NAP: "napastników" };
/** Tekst dla zawodnika (kariera zawodnika: po ogłoszeniu powołań, gdy nie jest powołany). */
export function tekstSzansy(x: SzansaPowolania): string {
  const kadra = KADRY[x.kat].nazwa;
  return `Hierarchia sztabu (${kadra}): jesteś ${x.miejsce}. wśród ${NAZWA_POZ[x.poz]} — powołanych jest ${x.limit}.${x.braki.length ? ` Żeby awansować w hierarchii: ${x.braki.join(", ")}.` : ""}`;
}
