// Koszulka zawodnika na grafice transmisji (karta strzelca, plansze zdarzeń) — JEDYNE miejsce, decyzja gracza 22.12.2026:
// zawsze PLECY prawdziwej koszulki zawodnika z TEGO meczu:
//  • komplet: dobierzStroje (ui/strojeDane — ta sama funkcja co Mecz3D, plansza składu i podgląd; bramkarz — komplet bramkarski),
//  • napis na plecach: napisZawodnika (engine/napisKoszulki — to samo co na koszulce 3D; regulamin szczebla: gdzie nazwisk
//    się nie nadrukowuje, napisu nie ma),
//  • numer: z protokołu meczu (osoba planszy).
// Rysunek: StrojSvgPlaski (wektor, synchroniczny — zawsze gotowy, ostry w 4K, bez zastępczych kształtów).
// Pilnuje tester parytetu (sekcja 205): karty zawodników w oprawie TV biorą koszulkę wyłącznie stąd.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import type { OsobaPlanszy } from "../../engine/realizmMeczu/planszeTV";
import { koszulkaZawodnikaTV } from "./koszulkaZawodnikaDane";
export { koszulkaZawodnikaTV, kompletZawodnikaTV } from "./koszulkaZawodnikaDane";
import { StrojSvgPlaski } from "../StrojSvg";

export function KoszulkaZawodnikaTV({ s, m, osoba, szer, uefa }: { s: StanGry; m: Pick<MeczLive, "dom" | "gosc" | "moja">; osoba: OsobaPlanszy; szer: number; uefa?: boolean }) {
  const k = koszulkaZawodnikaTV(s, m, osoba, uefa); if (!k) return null;
  return <StrojSvgPlaski kit={k.kit} szer={szer} tylkoKoszulka tyl numer={k.numer ?? ""} nazwisko={k.napis} bramkarz={k.bramkarz} />;
}
