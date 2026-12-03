// Generator talentów i akademii — publiczne API.
import type { StanGry } from "../types";
import { profilujTalent } from "./profil";

export { profilujTalent, mnoznikRozwojuTalentu, cechyMentalne, opisProfilu, prognozaTrenera, mozliwaZmianaPozycji } from "./profil";
export { tydzienTalentow, rocznyPrzegladTalentow, komunikatOdkrycia, opisWpisu, nazwaTurnieju } from "./wydarzenia";
export { historiaTalentu, sekcjaTalentu, rocznikiAkademii, kartaTalentu, type WierszRocznika } from "./opis";
export { kategoriaRocznika, kategoriaZawodnika, etykietaKategorii, statusMlodego, rocznikZawodnika, uRocznika, KATEGORIE } from "./kategorie";
export { rocznikKlubu, pobierzZRocznika, licznoscRocznika, zostaloWRoczniku, szansaPerelki } from "./roczniki";
export type { KotwicaTalentu, StanTalentow, ProfilRozwoju, KanalTalentu, DzieckoRocznika, KategoriaWiekowa } from "./typy";

/**
 * Migracja / strażnik: juniorzy akademii klubu gracza bez kotwicy talentu (stare zapisy) dostają profil, pochodzenie
 * i szkółkę — BEZ zmiany statystyk, imienia i nazwiska. Zwraca liczbę uzupełnionych.
 */
export function zapewnijTalenty(s: StanGry): number {
  const k = s.kluby?.[s.mojKlub]; if (!k) return 0;
  s.talenty ??= { w: {} };
  let n = 0;
  for (const id of k.juniorzy ?? []) {
    const z = s.zawodnicy[id];
    if (!z || z.tal) continue;
    profilujTalent(s, z, k, "migracja"); n++;
  }
  return n;
}
