// H15 (sesja 3) — akademia: sekcja futsalu juniorów klubu z sekcją futsalu (wersja streszczona, ten sam kod w 4 karierach).
// Źródła: Przepisy Licencyjne dla klubów futsalu na sezon 2021/2022 i następne (uchwała Zarządu PZPN nr V/85 z 25.05.2021), kryterium S.01 —
// klub Futsal Ekstraklasy zgłasza drużyny do MMP w futsalu w co najmniej dwóch kategoriach wiekowych, w tym U-19 albo U-17; uchwała Zarządu PZPN
// nr VII/104 z 30.07.2024, art. 3 — klub z drużynami w piłce i w futsalu: zawodnik gra futsal tylko w sekcji własnego klubu;
// MMP w futsalu (uchwała II/28 z 11.08.2025): kategorie i wiek (art. 6), kadra na turniej do 14 (art. 3 ust. 3).
// Gra: juniorzy (kadra U-21 akademii i młodzi zawodnicy klubu) klubu z sekcją futsalu są przypisani do kategorii MMP wg art. 6; osoba-junior
// takiego klubu, która nie gra futsalu w innej drużynie, występuje w MMP w drużynie „<klub> Futsal <kategoria>” (mlodziez.ts).
// Model gry: które kluby mają sekcję futsalu (sekcjaFutsalu — bez zmian od 2.0.6), skład 14 najlepszych juniorów kategorii.
import type { StanGry, Zawodnik } from "../types";
import { sekcjaFutsalu } from "./zgoda";
import { KATEGORIE_MMP, MMP_ZASADY, kategoriaOsoby, type KatMMP } from "./mlodziez";
import { sezonDaty } from "./zgoda";
import { dataB } from "../smaczkiB/stan";
import { ocenaDyscypliny } from "./dzien";

export const AKADEMIA_FUTSAL = { minKategorii: 2, wymaganaJedna: ["U-19", "U-17"] as KatMMP[] };
export const nazwaSekcjiJuniorow = (nazwaKlubu: string, kat: KatMMP) => `${nazwaKlubu} Futsal ${kat}`;

/** Juniorzy klubu z sekcją futsalu wg kategorii MMP (sezon bieżący); kadra turniejowa = 14 najlepszych halowo. */
export function sekcjaJuniorowFutsalu(s: StanGry, klubId: string | null | undefined) {
  const k = klubId ? s.kluby[klubId] : undefined; if (!k || !sekcjaFutsalu(s, klubId)) return undefined;
  const R = sezonDaty(dataB(s));
  const ids = [...new Set([...(k.juniorzy ?? []), ...k.zawodnicy])];
  const kat: Record<string, Zawodnik[]> = {};
  for (const id of ids) { const z = s.zawodnicy[id]; if (!z) continue; const c = kategoriaOsoby(s, z, R); if (c) (kat[c] ??= []).push(z); }
  const druzyny = KATEGORIE_MMP.filter((c) => kat[c]?.length).map((c) => ({ kat: c, nazwa: nazwaSekcjiJuniorow(k.nazwa, c),
    kadra: kat[c].sort((a, b) => ocenaDyscypliny(b, "futsal") - ocenaDyscypliny(a, "futsal")).slice(0, MMP_ZASADY.kadra).map((z) => ({ id: z.id, imie: `${z.imie} ${z.nazwisko}`, wiek: z.wiek, ocena: ocenaDyscypliny(z, "futsal") })) }));
  const spelniaS01 = druzyny.length >= AKADEMIA_FUTSAL.minKategorii && druzyny.some((d) => AKADEMIA_FUTSAL.wymaganaJedna.includes(d.kat));
  return { klub: k.nazwa, sezon: R, druzyny, spelniaS01 };
}
/** Drużyna MMP osoby-juniora klubu z sekcją futsalu (bez gry futsalu w innej drużynie). */
export function druzynaAkademii(s: StanGry, z: Zawodnik, kat: KatMMP): string | undefined {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k || !sekcjaFutsalu(s, z.klubId)) return undefined;
  return nazwaSekcjiJuniorow(k.nazwa, kat);
}
