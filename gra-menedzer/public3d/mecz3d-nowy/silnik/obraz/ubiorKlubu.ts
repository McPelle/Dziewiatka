// Ubiór sztabu przy boisku z generatora gry (2.2.0): kurtka albo bluza i spodnie jako osobne części, herb i marka klubu — zamiast jednolitego „kombinezonu”.
import type { StanGry } from "../../../../src/engine/types";
import { producentKlubu } from "../../../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import { herbKlubu } from "../../../../src/ui/three/otoczenieNowejSceny/ludzie";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { ubierzSztab, type opcjePostaciSztabu } from "../../../../src/ui/ubiorSztabu3d";
import { ubierzSztabKroki } from "./osobyKroki";

type Klub = NonNullable<StanGry["kluby"][string]>;
type Ubior = Parameters<typeof ubierzSztab>[1];
export const odziezKlubu = (s: StanGry, kl: Klub | undefined): Parameters<typeof opcjePostaciSztabu>[1] => { if (!kl) return undefined; try { return { marka: producentKlubu(s, kl), herb: herbKlubu(kl), nazwa: kl.nazwa } as never; } catch { return undefined; } };
/** Po stworzPostac, przed akcesoriami. */
export function ubierzOsobe(p: Postac, ub: Ubior, s: StanGry, kl: Klub | undefined, mroz = false) { try { ubierzSztab(p, ub, { ...(odziezKlubu(s, kl) as object | undefined), lekka: false, mroz }); } catch { /* zostaje strój z kolorów */ } }
/** To samo w krokach z oddechem dla ekranu. */
export async function ubierzOsobeKroki(p: Postac, ub: Ubior, s: StanGry, kl: Klub | undefined, mroz = false) { try { await ubierzSztabKroki(p, ub, { ...(odziezKlubu(s, kl) as object | undefined), lekka: false, mroz }); } catch { /* zostaje strój z kolorów */ } }
