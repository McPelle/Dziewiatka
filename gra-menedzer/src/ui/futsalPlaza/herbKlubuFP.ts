// Plik herbu klubu hali i plaży: herb z ligi futsalu, herb tego samego klubu 11-osobowego, rezerwy — herb pierwszej drużyny; brak → undefined.
import type { ImageSourcePropType } from "react-native";
import { HERBY } from "../../data/herby";
import { HERB_KLUBU_11, HERB_PIERWSZEJ_FP, HERBY_FUTSAL } from "../../data/herbyFutsal";
import { HERB_PO_NAZWIE } from "../../data/herbyNazwy";

export function zrodloHerbuFP(nazwa: string): ImageSourcePropType | undefined {
  const x = nazwa.trim(), n = HERB_PIERWSZEJ_FP[x] ?? x;
  return HERBY_FUTSAL[n] ?? (HERB_KLUBU_11.has(n) ? HERBY[HERB_PO_NAZWIE[n]] : undefined);
}
