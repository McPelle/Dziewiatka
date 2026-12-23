// P144 (sesja 3) — kolizja gry w hali / na plaży z okresem przygotowawczym klubu piłki 11-osobowej (ten sam kod w 4 karierach).
// Źródło: uchwała Zarządu PZPN nr VII/104 z 30.07.2024 — prawo gry w drugiej dyscyplinie zależy od klubu macierzystego (zgoda zawodnika z
// kontraktem w Extranecie, cofnięcie — utrata prawa po 7 dniach; art. 5); umowa z klubem (zapis o hali i plaży — kontrakty/zapisy.ts).
// MODEL GRY (README): terminy okresów przygotowawczych (lato 25.06–31.07, zima 10.01–28.02), decyzja klubu AI (odmowa częstsza na wyższym
// szczeblu; amator — klub nie zatrzymuje), wybór gracza (drużyna albo obóz), decyzja menedżera dla zawodników własnego klubu. Los: losFP "obozFP".
import type { StanGry, Zawodnik } from "../types";
import { czyKarieraZawodnika, dataB, decydujeGracz, maKontrakt } from "../smaczkiB/stan";
import { losFP, osobaFP } from "./stan";
import { sezonDaty } from "./zgoda";
import type { OsobaFP } from "./typy";

export const OKRES_PRZYGOTOWAWCZY = [{ od: "06-25", do: "07-31", nazwa: "letni okres przygotowawczy" }, { od: "01-10", do: "02-28", nazwa: "zimowy okres przygotowawczy" }];
export const okresPrzygotowawczy = (data: string) => OKRES_PRZYGOTOWAWCZY.find((o) => data.slice(5) >= o.od && data.slice(5) <= o.do);
type Os = OsobaFP & { oboz?: { wybor?: "druzyna" | "oboz"; zakazKlubu?: boolean } };
/** Wybór zawodnika (gracz): grać w drużynie hali / plaży czy jechać z klubem na obóz. */
export function wyborOboz(s: StanGry, zid: string, wybor: "druzyna" | "oboz"): string { const o = osobaFP(s, zid) as Os; (o.oboz ??= {}).wybor = wybor; return wybor === "oboz" ? "W okresie przygotowawczym jedziesz z klubem — mecze hali i plaży odpuszczasz." : "W okresie przygotowawczym chcesz grać w hali / na plaży — zdecyduje też klub."; }
/** Menedżer (klub macierzysty) zabrania gry w okresie przygotowawczym. */
export function zakazOboz(s: StanGry, zid: string, zakaz: boolean): string { const o = osobaFP(s, zid) as Os; (o.oboz ??= {}).zakazKlubu = zakaz; return zakaz ? "Klub nie puszcza zawodnika na mecze hali i plaży w okresie przygotowawczym." : "Klub pozwala grać w okresie przygotowawczym."; }
/** Czy osoba może zagrać mecz drugiej dyscypliny w dniu `data`. */
export function graWOkresiePrzygotowawczym(s: StanGry, z: Zawodnik, o: OsobaFP, data: string): { moze: boolean; powod?: string } {
  const okr = okresPrzygotowawczy(data); if (!okr || !z.klubId || !s.kluby[z.klubId]) return { moze: true };
  const x = (o as Os).oboz;
  if (decydujeGracz(s, z.id) && x?.wybor === "oboz") return { moze: false, powod: `${okr.nazwa} — wybór: obóz z klubem` };
  const menedzer = !czyKarieraZawodnika(s) && z.klubId === s.mojKlub;
  if (menedzer) return x?.zakazKlubu ? { moze: false, powod: `${okr.nazwa} — klub (menedżer) nie puszcza` } : { moze: true };
  if (!maKontrakt(z)) return { moze: true };
  const p = Math.max(0.1, 0.65 - (s.kluby[z.klubId].poziom - 1) * 0.1); const odm = losFP(s, "obozFP", z.id, sezonDaty(dataB(s)), okr.od).szansa(p);
  return odm ? { moze: false, powod: `${okr.nazwa} — klub zabiera zawodnika na obóz` } : { moze: true };
}
export const obozDoUI = (o: OsobaFP | undefined) => ({ wybor: (o as Os | undefined)?.oboz?.wybor, zakaz: !!(o as Os | undefined)?.oboz?.zakazKlubu, okresy: OKRES_PRZYGOTOWAWCZY });
