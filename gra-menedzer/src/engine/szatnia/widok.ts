// Szatnia (2.0.1) — jeden selektor dla ekranów obu trybów (profil zawodnika u menedżera, zakładka „Szatnia” w karierze zawodnika).
import type { StanGry } from "../types";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { pozycjeZawodnika, tempoNauki } from "../trening";
import { decyzjaSkladu } from "./decyzja";
import { nastrojZawodnika } from "./nastroj";
import { relacjeZawodnika } from "./relacje";
import { statusKapitanski } from "./kapitan";
import { rolaSfgZawodnika } from "./sfg";
import { kartkiZawodnika } from "./kartki";
import { cieszynkiZawodnika } from "./cieszynki";
import { daneGps } from "./gps";
import { dniDoRozmowy } from "./prosby";

export function widokSzatni(s: StanGry, zid: string) {
  const z = s.zawodnicy[zid];
  const wKlubie = !!z?.klubId && z.klubId === s.mojKlub && s.kluby[s.mojKlub]?.zawodnicy.includes(zid);
  const nauka = z.naukaPozycji ? { pozycja: ETYKIETA_POZ[z.naukaPozycji.poz], postep: Math.min(100, Math.round(z.naukaPozycji.postep)), tempo: Math.round(tempoNauki(s, z) * 10) / 10 } : null;
  return {
    wKlubie,
    decyzja: wKlubie ? decyzjaSkladu(s, zid) : null,
    nastroj: nastrojZawodnika(s, zid),
    relacje: relacjeZawodnika(s, zid),
    kapitan: statusKapitanski(s, zid),
    sfg: rolaSfgZawodnika(s, zid),
    kartki: wKlubie ? kartkiZawodnika(s, zid) : null,
    cieszynki: cieszynkiZawodnika(s, zid),
    gps: daneGps(s, zid),
    pozycje: { znane: pozycjeZawodnika(z).map((p) => ETYKIETA_POZ[p]), nauka },
    rozmowy: s.szatnia?.rozmowy[zid] ?? [],
    dniDoRozmowy: dniDoRozmowy(s, zid),
  };
}
export type WidokSzatni = ReturnType<typeof widokSzatni>;
