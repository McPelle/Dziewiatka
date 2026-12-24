// Grafika transmisji wg szczebla — dane dla UI (belka wyniku, plansza składów, plansza statystyk). Oryginalny wygląd gry:
// bez chronionych logotypów rozgrywek i bez nazw prawdziwych stacji (stacje z generatorTransmisji są wymyślone).
// • pełna (Ekstraklasa): belka z herbami, skrótami, zegarem i rozgrywkami; plansze składów z ustawieniem, numerami,
//   kapitanem i rezerwowymi; statystyki z xG; plansza VAR;
// • regionalna (I liga): belka i składy, statystyki bez xG;
// • stream (II–III liga): prosta belka z wynikiem i minutą, skład tekstem;
// • amatorska (klasa B/C, sparingi niższych lig): znaczek nagrywania z telefonu, brak belki;
// • brak (radio / relacja tekstowa): obraz poglądowy bez grafiki.
import type { MeczLive } from "../meczNaZywo";
import { przerwa, tekstMinuty } from "../meczNaZywo";
import type { StanGry } from "../types";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";
import type { PoziomGrafiki } from "./typy";

export interface ProfilGrafikiTV {
  poziom: PoziomGrafiki; stacja?: string;
  belka: boolean; herby: boolean; zegar: boolean; xg: boolean; planszaSkladow: boolean; planszaStatystyk: boolean; var: boolean;
  /** kolory belki (stała, własna paleta gry — zależna od poziomu, nie od prawdziwych stacji) */
  tlo: string; akcent: string; tekst: string;
}

const PALETA: Record<PoziomGrafiki, [string, string, string]> = {
  pelna: ["#0d1624", "#f2c230", "#ffffff"], regionalna: ["#14213a", "#4fb3ff", "#ffffff"], stream: ["#1b1b1b", "#e8483b", "#f2f2f2"], amatorska: ["#000000", "#ff3b30", "#ffffff"], brak: ["#000000", "#888888", "#ffffff"],
};

export function profilGrafikiTV(poziom: PoziomGrafiki, stacja?: string, varJest = false): ProfilGrafikiTV {
  const [tlo, akcent, tekst] = PALETA[poziom];
  const p = poziom === "pelna" ? 3 : poziom === "regionalna" ? 2 : poziom === "stream" ? 1 : 0;
  return { poziom, stacja, belka: p >= 1, herby: p >= 2, zegar: p >= 1, xg: p >= 3, planszaSkladow: p >= 1, planszaStatystyk: p >= 2, var: varJest && p >= 2, tlo, akcent, tekst };
}

export interface PozycjaSkladu { id: string; nr: number; nazwisko: string; poz: string; kapitan: boolean; mlodziezowiec?: boolean }
export interface PlanszaSkladu { klub: string; skrot: string; formacja: string; xi: PozycjaSkladu[]; lawka: PozycjaSkladu[]; trener: string }

const KOLEJNOSC: Record<string, number> = { BR: 0, OBR: 1, POM: 2, NAP: 3 };
export function planszaSkladu(s: StanGry, m: MeczLive, strona: "dom" | "gosc"): PlanszaSkladu {
  const z = strona === "dom" ? m.dom : m.gosc; const k = s.kluby[z.klubId];
  const poz = (id: string): PozycjaSkladu => { const p = s.zawodnicy[id]; return { id, nr: p?.numer ?? 0, nazwisko: p?.nazwisko ?? "?", poz: p?.poz ?? "", kapitan: z.opaska === id }; };
  const xi = z.start.map(poz).sort((a, b) => (KOLEJNOSC[a.poz] ?? 9) - (KOLEJNOSC[b.poz] ?? 9) || a.nr - b.nr);
  const trener = z.klubId === s.mojKlub && s.trener && s.trener !== "Trener" ? s.trener : [k?.trenerImie, k?.trenerNazwisko].filter(Boolean).join(" "); // „Trener” = imię zastępcze szybkiego meczu
  return { klub: nazwaWyswietlana(k?.nazwa ?? ""), skrot: (k?.skrot ?? k?.nazwa ?? "").slice(0, 3).toUpperCase(), formacja: z.formacja, xi, lawka: z.lawka.map(poz), trener };
}

/** Tekst zegara na belce: „23'”, „45+2'”, „PRZERWA”, „KONIEC”. */
export function zegarBelki(m: MeczLive): string {
  if (m.koniec) return "KONIEC";
  if (m.karne) return "KARNE";
  if (przerwa(m)) return "PRZERWA";
  return tekstMinuty(m);
}

/** Wiersze planszy statystyk (xG tylko przy pełnej grafice). */
export function planszaStatystyk(m: MeczLive, prof: ProfilGrafikiTV): [string, string, string][] {
  const st = m.staty, posD = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  const w: [string, string, string][] = [["Posiadanie piłki", `${posD}%`, `${100 - posD}%`], ["Strzały", `${st.strz[0]}`, `${st.strz[1]}`], ["Celne", `${st.celne[0]}`, `${st.celne[1]}`]];
  if (prof.xg) w.push(["Gole oczekiwane (xG)", st.xg[0].toFixed(2).replace(".", ","), st.xg[1].toFixed(2).replace(".", ",")]);
  w.push(["Rzuty rożne", `${st.rozne[0]}`, `${st.rozne[1]}`], ["Faule", `${st.faule[0]}`, `${st.faule[1]}`], ["Spalone", `${st.spalone[0]}`, `${st.spalone[1]}`]);
  return w;
}
