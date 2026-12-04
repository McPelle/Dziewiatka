// Moduł „Przepisy PZPN” — hak cyklu: po kolejce gracza (wołany z pzpnCykl.pzpnPoKolejce, gdy s.kolejka wskazuje już
// następną kolejkę). Procedura licencyjna, ostrzeżenia kartkowe, mecz przerwany, rozliczenie cennika dnia meczowego.
import type { StanGry } from "../types";
import { cyklLicencyjny } from "./licencjaCykl";
import { ostrzezeniaKartkowe } from "./kartki";
import { meczPrzerwanyPoKolejce } from "./przerwany";
import { rozliczCennik } from "./ekonomia";
import { przepisyStan } from "./typy";

export function przepisyPoKolejce(s: StanGry, wiad: (t: string) => void) {
  if (s.zwolniony || !s.kluby[s.mojKlub]) return;
  const st = przepisyStan(s);
  const r = s.kolejka - 1;
  const klucz = s.sezon * 100 + r;
  if (st.ostatniaKolejka === klucz) return;
  st.ostatniaKolejka = klucz;
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  const w = liga?.wyniki[r]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
  for (const t of [...cyklLicencyjny(s), ...meczPrzerwanyPoKolejce(s, w, r), ...rozliczCennik(s, w), ...ostrzezeniaKartkowe(s)]) wiad(t);
}
