// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
import type { Sciezka } from "./kluby";
import { LOD_REGIONY } from "./lodzkie";
import { LUBL_REGIONY } from "./lubelskie";
import { MAZ_REGIONY } from "./mazowieckie";
import { PKR_REGIONY } from "./podkarpackie";
import { SWK_REGIONY } from "./swietokrzyskie";
import { WLKP_REGIONY } from "./wielkopolskie";

export const SCIEZKI_GEN: Sciezka[] = [...LOD_REGIONY, ...LUBL_REGIONY, ...MAZ_REGIONY, ...PKR_REGIONY, ...SWK_REGIONY, ...WLKP_REGIONY];
