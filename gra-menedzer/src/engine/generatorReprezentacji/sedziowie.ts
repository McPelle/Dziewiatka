// Paczka P5 (pkt 57): obsada sędziowska meczów kadr PZPN (A i młodzieżowe) — wspólna dla kariery menedżera (selekcjoner)
// i zawodnika (kadrowicz). Zespół ogłaszany na kilka dni przed meczem (zapowiedź), ten sam w meczu na żywo i w relacji.
// Reguły i źródła: generatorSedziow/reprezentacje.ts. Cały dzień meczów obsadzany naraz — ta sama osoba nie prowadzi dwóch meczów.
import { obsadaMeczuKadry, opisZespoluKadry, osobyZespolu } from "../generatorSedziow/reprezentacje";
import type { ObsadaUefa } from "../generatorSedziow/uefa";
import type { MeczR, StanReprezentacji } from "./typy";

/** Ile dni przed meczem znana jest obsada (zapowiedź). MODEL GRY — federacje ogłaszają obsadę kilka dni wcześniej. */
export const DNI_OGLOSZENIA_OBSADY = 3;

/** Pełna obsada meczu kadry (deterministyczna z id meczu); undefined — listy sędziów jeszcze niewczytane. */
export function obsadaMeczuR(st: StanReprezentacji, m: MeczR, zajeci?: Set<string>): ObsadaUefa | undefined {
  const roz = st.rozgrywki[m.roz];
  return obsadaMeczuKadry({ kat: m.kat, rodzaj: roz?.rodzaj ?? "TOW", faza: m.faza, nazwa: roz?.skrot ?? "mecz towarzyski", dom: m.dom, gosc: m.gosc, neutralny: m.neutralny, klucz: m.id, zajeci });
}

/** Obsady wszystkich meczów kadr dnia (kolejność id; ta sama osoba nie występuje w dwóch meczach). Pusta — listy niewczytane. */
export function obsadyDniaR(st: StanReprezentacji, dataIso: string): Map<string, ObsadaUefa> {
  const w = new Map<string, ObsadaUefa>();
  const dnia = Object.values(st.mecze).filter((m) => m.data === dataIso).sort((a, b) => a.id.localeCompare(b.id));
  const zajeci = new Set<string>();
  for (const m of dnia) {
    const o = obsadaMeczuR(st, m, zajeci);
    if (!o) return new Map();
    for (const x of osobyZespolu(o)) zajeci.add(x);
    w.set(m.id, o);
  }
  return w;
}

/** Obsadza mecze kadr z dnia `dataIso` (wszystkie naraz; bez nadpisywania już ogłoszonych). Zwraca liczbę nowo obsadzonych. */
export function obsadzDzienKadr(st: StanReprezentacji, dataIso: string): number {
  let n = 0;
  for (const [id, o] of obsadyDniaR(st, dataIso)) {
    const m = st.mecze[id];
    if (m.sedzia && m.sedziowie) continue;
    if (m.gd != null && !m.naZywo) continue; // mecz rozegrany przed startem gry — bez dopisywania obsady
    m.sedzia = o.wynik.glowny; m.sedziowie = opisZespoluKadry(o); m.sedziaKlasa = o.wynik.klasa; m.sedziaVar = o.var || undefined;
    n++;
  }
  return n;
}
