// Naszywki KLUBÓW w pucharach i lista rozgrywek klubu do podglądu strojów (chipy): liga, baraż, STS Puchar Polski, Puchar Polski
// ZPN (znak związku województwa), Superpuchar, LM/LE/LK (eliminacje i faza ligowa), sparing. Odznaki obrońcy trofeum UEFA
// (z liczbą triumfów) i honorowa odznaka wielokrotnego zwycięzcy LM (5 triumfów albo 3 z rzędu) — UEFA Equipment Regulations
// (titleholder / multiple-winner badge); złota odznaka Klubowego Mistrza Świata FIFA (Chelsea — KMŚ 2025, noszona do 2029).
import type { StanGry } from "../types";
import type { MeczOpis, PucharUefa } from "./typy";
import { podzialWoj } from "../../data/przynaleznosc/podzial";
import { wojKlubu } from "../regiony";

/** Triumfy w Pucharze Europy / LM (stan po finale 2025: PSG pierwszy raz) — klucz: wzorzec nazwy klubu w danych gry. */
const TRIUMFY_LM: [RegExp, number][] = [[/^Real Madryt|^Real Madrid/i, 15], [/^(AC )?Milan\b/i, 7], [/^Bayern/i, 6], [/^Liverpool/i, 6], [/^(FC )?Barcelona/i, 5], [/^Ajax/i, 4],
  [/^Manchester United/i, 3], [/^Inter\b|Internazionale/i, 3], [/^Juventus/i, 2], [/^Benfica/i, 2], [/^(FC )?Porto/i, 2], [/^Chelsea/i, 2], [/^Nottingham/i, 2]];
/** Kluby z odznaką honorową LM (≥5 triumfów lub 3 z rzędu — Ajax 1971–73, Bayern 1974–76, Real). */
const HONOR_LM = /^(Real Madryt|Real Madrid|(AC )?Milan\b|Bayern|Liverpool|(FC )?Barcelona|Ajax)/i;
/** Klubowy mistrz świata FIFA (złota odznaka na piersi, noszona do finału następnej edycji). */
const KLUBOWY_MS: { wzor: RegExp; rok: number; do: number } = { wzor: /^Chelsea/i, rok: 2025, do: 2029 };

type S = Pick<StanGry, "kluby" | "sezon"> & { historia?: StanGry["historia"]; mojKlub?: string };
const NAZWA_UEFA: Record<PucharUefa, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };

/** Liczba triumfów klubu w danych rozgrywkach UEFA (baza historyczna + triumfy klubu gracza z historii kariery). */
export function triumfyUefa(s: S, klubId: string, u: PucharUefa): number {
  const k = s.kluby[klubId];
  const baza = u === "LM" ? TRIUMFY_LM.find(([w]) => w.test(k?.nazwa ?? ""))?.[1] ?? 0 : 0;
  const gra = klubId === s.mojKlub ? (s.historia ?? []).filter((h) => h.liga === NAZWA_UEFA[u] && h.miejsce === 1).length : 0;
  return baza + gra;
}
/** Klub jest obrońcą trofeum UEFA (triumf w poprzednim sezonie — z historii kariery klubu gracza). */
export function obroncaUefa(s: S, klubId: string, u: PucharUefa): boolean {
  return klubId === s.mojKlub && (s.historia ?? []).some((h) => h.liga === NAZWA_UEFA[u] && h.miejsce === 1 && h.sezon === s.sezon - 1);
}
export function honorowaLM(s: S, klubId: string): boolean { return HONOR_LM.test(s.kluby[klubId]?.nazwa ?? "") || triumfyUefa(s, klubId, "LM") >= 5; }
/** Klubowy mistrz świata (rok tytułu) albo null. */
export function klubowyMistrzSwiata(s: S, klubId: string): number | null {
  // klub zagraniczny spoza s.kluby (kluby europejskie, id „euro:ENG-chelsea”): nazwa ze sluga id
  const n = s.kluby[klubId]?.nazwa ?? (/^(?:euro:)?[A-Z]{3}-(.+)$/.exec(klubId)?.[1].replace(/-/g, " ") ?? "");
  return KLUBOWY_MS.wzor.test(n) && s.sezon < KLUBOWY_MS.do ? KLUBOWY_MS.rok : null;
}

/** Skrót związku województwa klubu (na odznakę Pucharu Polski ZPN), np. „WZPN”, „Śl. ZPN”. */
/** Sesja 7: województwo związku klubu (PP ZPN — organizator = wojewódzki ZPN): przynależność, pole woj, a dla klubów lig centralnych
 *  i III ligi (bez pola woj) — województwo z danych regionów (miasto / liga, regiony.wojKlubu). Wcześniej klub centralny bez woj
 *  dostawał w PP ZPN logo SWOJEJ ligi (Ekstraklasa, Betclic) albo znak obcego ZPN — u drużyn tych samych rozgrywek różne znaki. */
export function wojZwiazkuKlubu(s: Pick<StanGry, "kluby">, klubId: string): string | undefined {
  const k = s.kluby[klubId]; if (!k) return undefined;
  // klub ligi ZPN (poziom 5+) bez województwa w danych (ścieżka domyślna, region losowy) — bez zgadywania z nazwy miasta: jak jego
  // naszywka ligowa (znak PZPN), żeby drużyny tych samych rozgrywek nie dostawały różnych znaków
  return k.przynaleznosc?.woj ?? k.woj ?? ((k.poziom ?? 9) <= 4 ? wojKlubu(k) : undefined);
}
export function skrotZpnKlubu(s: Pick<StanGry, "kluby">, klubId: string): string | undefined {
  return podzialWoj(wojZwiazkuKlubu(s, klubId))?.skrot.replace(/ (Warszawa|Rzeszów|Zielona Góra)$/, "");
}

export interface RozgrywkiKlubu { klucz: string; etykieta: string; mecz: MeczOpis }
/** Rozgrywki, w których klub może zagrać w sezonie (chipy podglądu strojów). Szczebel z żywego stanu. */
export function rozgrywkiKlubu(s: Pick<StanGry, "kluby"> & Partial<Pick<StanGry, "karieraZawodnika" | "mojKlub" | "juniorRozgrywki">>, klubId: string): RozgrywkiKlubu[] {
  // 2.1.12: kariera zawodnika w akademii — stroje drużyny juniorów: rozgrywki juniorów (liga i puchar juniorów, sparing), bez
  // naszywek ligi seniorów (Ekstraklasa, I liga…) — ligi juniorów nie mają naszywki rękawa ani reklamy ligowej
  const d = s.karieraZawodnika?.druzyna;
  if ((d === "U17" || d === "U19") && klubId === s.mojKlub) {
    const lj = (s.juniorRozgrywki?.ligi ?? []).find((l) => l.kat === d && l.kluby.includes(klubId));
    const u = d === "U17" ? "U-17" : "U-19";
    return [{ klucz: "liga", etykieta: lj?.nazwa ?? `Liga juniorów ${u}`, mecz: { rodzaj: "sparing", nazwa: lj?.nazwa ?? `Liga juniorów ${u}` } },
      { klucz: "sparing", etykieta: "Sparing", mecz: { rodzaj: "sparing", nazwa: "Sparing" } }];
  }
  const p = s.kluby[klubId]?.poziom ?? 9;
  const out: RozgrywkiKlubu[] = [{ klucz: "liga", etykieta: "Liga", mecz: null }];
  if (p <= 4) out.push({ klucz: "pp", etykieta: "Puchar Polski", mecz: { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/16 finału" } });
  else {
    out.push({ klucz: "ppzpn", etykieta: "Puchar Polski ZPN", mecz: { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN) — I runda" } });
    out.push({ klucz: "pp", etykieta: "STS PP (szczebel centralny)", mecz: { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/32 finału" } });
  }
  if (p <= 2) out.push({ klucz: "sp", etykieta: "Superpuchar", mecz: { rodzaj: "superpuchar", nazwa: "Superpuchar Polski" } });
  if (p <= 1) out.push(
    { klucz: "lmel", etykieta: "LM — eliminacje", mecz: { rodzaj: "uefa", uefa: "LM", fazaUefa: "eliminacje", nazwa: "Liga Mistrzów — 2. runda eliminacji" } },
    { klucz: "lm", etykieta: "Liga Mistrzów", mecz: { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" } },
    { klucz: "le", etykieta: "Liga Europy", mecz: { rodzaj: "uefa", uefa: "LE", fazaUefa: "ligowa", nazwa: "Liga Europy — Faza ligowa" } },
    { klucz: "lk", etykieta: "Liga Konferencji", mecz: { rodzaj: "uefa", uefa: "LK", fazaUefa: "ligowa", nazwa: "Liga Konferencji — Faza ligowa" } });
  out.push({ klucz: "sparing", etykieta: "Sparing", mecz: { rodzaj: "sparing", nazwa: "Sparing" } });
  return out;
}
