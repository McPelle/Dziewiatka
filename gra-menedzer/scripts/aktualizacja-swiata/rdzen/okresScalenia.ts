// Okres scalenia transferów po zamknięciu okna (program transfery-roszady): z konfiguracji sezonu, bez dat na sztywno.
//   lato: od dnia po końcu okna zimowego POPRZEDNIEGO sezonu (wszystko od ostatniego scalenia) do końca okna letniego,
//   zima: od dnia po końcu okna letniego do końca okna zimowego.
// E / I / II liga = okna zawodowe (konfig: okna.zawodowe). Scalenie przed zamknięciem okna wymaga świadomej flagi.
import { konfigSezonu, sezonPoprzedni, potwierdzone } from "./konfigSezonu";

export interface OkresScalenia { sezon: string; okno: "lato" | "zima"; od: string; do: string; zamkniete: boolean; oknoPewne: boolean; opis: string }

const dzienPo = (d: string) => new Date(Date.parse(d + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);

/** Które okno scalać, gdy nie podano: ostatnie zamknięte w danym sezonie (albo bieżące, jeśli żadne jeszcze nie zamknięte). */
export function okresScalenia(sezon: string, okno: "lato" | "zima" | undefined, dzis: string): OkresScalenia {
  const k = konfigSezonu(sezon);
  const z = k.okna.zawodowe;
  const o = okno ?? (dzis > z.zima[1] ? "zima" : "lato");
  const poprz = konfigSezonu(sezonPoprzedni(sezon), false);
  const od = o === "lato" ? dzienPo(poprz.okna.zawodowe.zima[1]) : dzienPo(z.lato[1]);
  const doD = o === "lato" ? z.lato[1] : z.zima[1];
  const zamkniete = dzis > doD;
  return {
    sezon: k.sezon, okno: o, od, do: doD, zamkniete, oknoPewne: potwierdzone(k, "okna"),
    opis: `okno ${o === "lato" ? "letnie" : "zimowe"} ${k.sezon} (zawodowe ${(o === "lato" ? z.lato : z.zima).join("–")}): scalenie faktów z okresu ${od} … ${doD}${zamkniete ? "" : " — OKNO JESZCZE OTWARTE"}${potwierdzone(k, "okna") ? "" : " — terminy okna NIEPOTWIERDZONE w konfiguracji sezonu"}`,
  };
}
