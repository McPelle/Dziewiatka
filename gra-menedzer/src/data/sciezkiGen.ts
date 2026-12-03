// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
import type { Sciezka } from "./kluby";
import { LOD_REGIONY } from "./lodzkie";
import { PKR_REGIONY } from "./podkarpackie";
import { SWK_REGIONY } from "./swietokrzyskie";

export const SCIEZKI_GEN: Sciezka[] = [...LOD_REGIONY, ...PKR_REGIONY, ...SWK_REGIONY];
