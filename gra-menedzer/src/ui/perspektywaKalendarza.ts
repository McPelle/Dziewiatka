// Kalendarz 1:1 w obu trybach (JEDEN SILNIK A–Z): kariera menedżera i kariera zawodnika używają tych samych komponentów
// kalendarza — PanelDnia (dzień i pasek tygodnia), PanelOkresu (okres przygotowawczy), KalendarzMiesiac (miesiąc i rok),
// KartaDnia (dzień w szczegółach), PrzejscieDnia (kartka zmiany dnia), PrzyciskUefa / PrzyciskSuperpucharu / KartaBarazy
// (mecze na żywo). Kariera zawodnika podaje tylko „perspektywę”: co robi „Dalej” / „Do meczu” (dzień kariery zawodnika),
// kto jest oczami meczu na żywo, raport dnia i plan zajęć dodatkowych zawodnika zamiast planowania zajęć drużyny.
import type { ReactNode } from "react";
import type { MeczLive } from "../engine/meczNaZywo";
import type { MeczDniaZawodnika } from "../engine/karieraZawodnika/mecz";
import type { StanGry } from "../engine/types";
import { dzisiaj } from "../engine/dzien";
import { dataOkresu, nazwaDnia } from "../engine/okres";

/** Kartka dnia (PrzejscieDnia) — ta sama w obu trybach. */
export interface DzienKarty { data: Date; nazwa: string; ikona: string; tytul: string }

/** Raport dnia w panelu (menedżer: s.raportyDni[0]; zawodnik: raport dnia kariery). */
export interface RaportKalendarza { ikona: string; data: string; tytul: string; wpisy: string[] }

export interface PerspektywaZawodnika {
  /** zawodnik gracza — oczy meczu na żywo (decyzje, HUD, kamera); poza kadrą: mecz drużyny oglądany z trybun */
  zawodnikId: string;
  /** „Dalej”: jeden dzień kariery zawodnika (kartka PrzejscieDnia albo mecz dnia) */
  dalej: () => void;
  /** „Do meczu”: przewija dni i staje w dniu meczu (jak doMeczu menedżera) */
  doMeczu: () => void;
  /** mecz dnia zawodnika (karieraZawodnika/mecz: meczNaZywoDnia) — liga, puchar, sparing, liga juniorów */
  meczDnia: MeczDniaZawodnika | null;
  /** JEDNA droga do meczu na żywo zawodnika: „Zagraj mecz” kariery (MeczNaZywo oczami zawodnika → zakonczMeczZawodnika) */
  zagraj: () => void;
  /** mecz na żywo z przycisku wspólnego z menedżerem (UEFA) zakończony — wynik już w protokole, liczy się dzień kariery */
  poMeczu: (m: MeczLive, md?: MeczDniaZawodnika) => void;
  /** mecz poza kolejką (Superpuchar, baraże) → dziennik meczów zawodnika */
  zapiszMecz: (m: MeczLive, rozgrywki: string) => void;
  raport?: RaportKalendarza | null;
  /** zajęcia dodatkowe zawodnika na dany dzień (w karcie dnia zamiast planowania zajęć drużyny) */
  planDnia: (data: Date) => ReactNode;
  /** czy zawodnik ma własny plan na ten dzień (obwódka w pasku tygodnia, znak w miesiącu) */
  wlasnyPlan: (data: Date) => boolean;
  /** silnik liczy dzień — przyciski czekają */
  pracuje?: boolean;
  /** trening na żywo 3D dnia (seniorzy, dzień treningowy) — ten sam przycisk co u menedżera; zajęcia prowadzi trener AI */
  trening?: () => void;
}

/** Kartka bieżącego dnia (okres przygotowawczy albo dzień tygodnia rozgrywek). */
export function kartaDnia(s: StanGry): DzienKarty | null {
  try {
    if (s.okres) {
      const d = dataOkresu(s), u = s.okres.dzien < s.okres.dniUrlopu;
      return { data: d, nazwa: nazwaDnia(d), ikona: u ? "🏖" : "🏃", tytul: u ? `Urlop — dzień ${s.okres.dzien + 1}` : `Przygotowania — dzień ${s.okres.dzien - s.okres.dniUrlopu + 1}` };
    }
    if (s.koniecSezonu) return null;
    const n = dzisiaj(s); return n ? { data: n.data, nazwa: n.nazwa, ikona: n.ikona, tytul: n.tytul } : null;
  } catch { return null; }
}
