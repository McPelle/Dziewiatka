// Barwy kibiców gości w sektorze gości — JEDNA funkcja dla obu scen meczu (MeczGrany3D i stara Mecz3D), decyzja koordynatora 25.12.
// Kibice noszą barwy KLUBU (szaliki, koszulki klubowe), nie strój meczowy dnia — komplet wyjazdowy (np. czarny Cracovii) ubierał
// sektor gości na czarno. Barwy klubu tylko, gdy są w danych (data/barwy.zrodloBarw: dane / herb / stroje); bez nich — barwy z
// paletki nazwy byłyby zmyślone (np. kluby zagraniczne z pucharów, kadry narodowe), więc wtedy strój meczu, a na końcu paletka.
import { barwyKlubu, zrodloBarw } from "../../data/barwy";
import { ubiorKadry } from "./ubiorKadry";

export function barwyKibicowGosci(nazwa: string, stroj?: { baza?: string; dodatek?: string } | null): [string, string] {
  const kadra = ubiorKadry(nazwa); if (kadra) return kadra.k; // kibice reprezentacji: barwy kraju, nie komplet dnia
  if (zrodloBarw(nazwa) !== "inne") return barwyKlubu(nazwa);
  if (stroj?.baza) return [stroj.baza, stroj.dodatek ?? "#ffffff"];
  return barwyKlubu(nazwa);
}
