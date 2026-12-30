// 2.2.0: jak ubierają się kibice REPREZENTACJI — jedna reguła dla stadionu, hali i plaży. Na trybunie kadry dominuje koszulka tej kadry
// (gładka, jak na boisku), a nie wzory koszulek klubowych: czescy kibice w Hamburgu w 2024 r. to „kocioł” w czerwieni z szalikami i flagami
// (cnn.iprima.cz, relacja z Hamburga, 22.06.2024). Barwy: komplet domowy kraju z danych strojów (barwyNarodowe), trzecia barwa — spodenki
// albo getry tego kompletu, gdy wyraźnie inne (Czechy: granat) — na szalikach i czapkach. Udziały — MODEL.
import { barwyNarodowe } from "../../engine/generatorBrandinguLig/opaskaKlubowa";
import { rozniceBarw, strojeRywala } from "../../engine/generatorReprezentacji/stroje";
import { kodKadry } from "../reprezentacje/herbFederacji";
import type { BarwyKadryKibicow } from "../three/zasoby/ubiorKibicow";

/** koszulki kadr ze stałym wzorem, którego komplety w danych nie mają (tam tylko kolor tła) */
const WZORY: Record<string, { k: [string, string]; wzor: 2 | 3 }> = { CRO: { k: ["#ffffff", "#e01a22"], wzor: 3 }, ARG: { k: ["#ffffff", "#74acdf"], wzor: 2 }, PAR: { k: ["#ffffff", "#d52b1e"], wzor: 2 } };

/** Barwy kibiców kadry po nazwie drużyny („Czechy”, „Polska U-21”, „Anglia (kobiety)”); undefined — to nie kadra albo brak danych. */
export function ubiorKadry(nazwa: string): BarwyKadryKibicow | undefined {
  const kod = kodKadry(nazwa); if (!kod) return undefined;
  const w = WZORY[kod], k = w?.k ?? barwyNarodowe(kod); if (!k) return undefined;
  const kraj = nazwa.trim().replace(/\s*\((kobiety|K)\)$/i, "").replace(/\s+U-?\d{2}$/i, "").trim(), d = kod === "POL" ? null : strojeRywala(kraj, "A");
  const trzecia = d?.zrodlo === "modul" ? [d.dom.spodenki, d.dom.getry].find((c) => !!c && k.every((x) => rozniceBarw(x, c) > 150)) : undefined;
  return { k: [k[0], k[1]], ...(trzecia ? { trzecia } : {}), wzor: w?.wzor ?? 1 };
}
