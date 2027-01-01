// Łatka 1.10 — wsparcie zgód w meczu wyjazdowym: przyjaciele gości przyjeżdżają do sektora gości, najchętniej gdy gospodarz to ich kosa („wróg przyjaciela”).
// Od ZG1 (31.12.2026) kto ma zgodę albo układ z obiema drużynami, nie przyjeżdża wcale — także trzeci klub sojuszu. Wołane dla każdego meczu świata w obu trybach (engine/sezon.ts).
import { wsparcieMeczu } from "../kibiceRelacje/wsparcie";
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry } from "../types";

export interface MeczRelacji {
  /** kluby (nazwy), których kibice wspierają gości w sektorze gości */
  wsparcie: string[];
  /** mnożnik liczby kibiców gości (wsparcie zgody) */
  mnoznikGosci: number;
  /** ilu przyjechało z każdej ekipy (kolejność jak `wsparcie`) */ osob: number[];
  /** wspólny doping zgód w sektorze gości */
  wspolnyDopingWyjazd: boolean;
}

/** Relacje na meczu gospodarz–gość: kto wspiera gości (ta sama lista co w 3D i w komunikatach — kibiceRelacje/wsparcie.ts) i o ile więcej ich przez to jest. */
export function meczRelacji(s: StanGry, kd: Klub, kg: Klub, derby = false): MeczRelacji {
  const wyb = wsparcieMeczu(s, kd, kg, { derby }).gosc; // pełna lista, ta sama co w 3D
  return { wsparcie: wyb.map((x) => x.klub.nazwa), osob: wyb.map((x) => x.osob), mnoznikGosci: 1 + Math.min(0.4, wyb.reduce((a, x) => a + 0.01 + x.osob / 600, 0)), wspolnyDopingWyjazd: wyb.some((x) => x.typ === "zgoda") };
}

/** Wpis dla klubu gracza (oba tryby): wsparcie zgody na wyjeździe, wspólny doping. */
export function opisMeczuRelacji(kd: Klub, kg: Klub, m: MeczRelacji, gosci: number): string | null {
  const cz: string[] = [];
  if (m.wsparcie.length && gosci > 0) cz.push(`w sektorze gości obok kibiców ${dopKlubu(kg.nazwa)} stanęli kibice ${m.wsparcie.length === 1 ? "zaprzyjaźnionego klubu" : "zaprzyjaźnionych klubów"} (${m.wsparcie.slice(0, 6).join(", ")}${m.wsparcie.length > 6 ? ` i inni, razem ${m.wsparcie.length}` : ""})${m.wspolnyDopingWyjazd ? " — wspólny doping przez cały mecz" : ""}`);
  return cz.length ? `🤝 ${kd.nazwa} — ${kg.nazwa}: ${cz.join("; ")}.` : null;
}
