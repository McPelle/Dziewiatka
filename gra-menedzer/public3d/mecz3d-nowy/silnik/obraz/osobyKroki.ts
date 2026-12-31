// Budowa osób z generatora gry w krokach z oddechem dla ekranu (wersje dopisuje podlaczenie/kroki.mjs); bez nich — zwykła budowa.
import { postacOsoby, postacZUbioru } from "../../../../src/ui/three/osoby3d";
import { stworzPostac, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { geometriaOdziezy } from "../../../../src/ui/three/odziez3d";
import { ubierzSztab } from "../../../../src/ui/ubiorSztabu3d";
import { ubierzPodKoszulke } from "../../../../src/ui/three/podKoszulka3d";
import { KROKOWE } from "./szybkieWczytanie";

const w = <F extends (...a: never[]) => unknown>(nazwa: keyof typeof KROKOWE, f: F) => async (...a: Parameters<F>): Promise<Awaited<ReturnType<F>>> => { const k = KROKOWE[nazwa] as ((...a: Parameters<F>) => Promise<Awaited<ReturnType<F>>>) | undefined; return k ? k(...a) : ((await f(...a)) as Awaited<ReturnType<F>>); };
export const stworzPostacKroki: (...a: Parameters<typeof stworzPostac>) => Promise<Postac> = w("stworzPostac", stworzPostac);
export const postacZUbioruKroki: (...a: Parameters<typeof postacZUbioru>) => Promise<Postac> = w("postacZUbioru", postacZUbioru);
export const postacOsobyKroki: (...a: Parameters<typeof postacOsoby>) => Promise<Postac> = w("postacOsoby", postacOsoby);
export const ubierzSztabKroki: (...a: Parameters<typeof ubierzSztab>) => Promise<ReturnType<typeof ubierzSztab>> = w("ubierzSztab", ubierzSztab);
export const geometriaOdziezyKroki: (...a: Parameters<typeof geometriaOdziezy>) => Promise<ReturnType<typeof geometriaOdziezy>> = w("geometriaOdziezy", geometriaOdziezy);
export const ubierzPodKoszulkeKroki: (...a: Parameters<typeof ubierzPodKoszulke>) => Promise<boolean> = w("ubierzPodKoszulke", ubierzPodKoszulke);
