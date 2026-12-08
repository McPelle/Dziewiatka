// Karnacja awatara 2D (twarz wektorowa, ręce na zdjęciu drużyny) = karnacja portretu 3D tej osoby (DNA + kraj + pochodzenie):
// jedno źródło prawdy — engine/karnacja.ts przez ui/three/twarzParametry.ts. Czysty TypeScript (bez three.js).
import { indeksKarnacji } from "../engine/karnacja";
import { parametryTwarzy, type OsobaTwarzy } from "./three/twarzParametry";

const pamiec = new Map<string, number>();
/** Indeks palety SKORY (0–7) dla osoby — ten sam odcień co na portrecie 3D i w modelu 3D. */
export function indeksSkoryOsoby(o: OsobaTwarzy): number {
  const k = `${o.dna ?? ""}|${o.seed}|${o.kraj ?? ""}|${o.rola ?? ""}|${Math.round(o.wiek ?? -1)}|${o.plec ?? ""}|${o.cechy?.skora ?? ""}`;
  const z = pamiec.get(k); if (z != null) return z;
  let i = 1;
  try { i = indeksKarnacji(parametryTwarzy(o).skora); } catch { /* brak danych — jasna karnacja */ }
  pamiec.set(k, i); if (pamiec.size > 4000) pamiec.delete(pamiec.keys().next().value as string);
  return i;
}
