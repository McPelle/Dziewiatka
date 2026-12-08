// Obrazy 3D — odcisk wersji malowania strojów (kawałek leniwy). Obrazy w pamięci podręcznej muszą się odświeżyć same, gdy
// agent strojów zmieni nadruki (herb, sponsorzy, naszywki, numery, nazwiska — tekstury, atlas, decale), bez ręcznego podbijania
// wersji: odcisk to skrót kodu wszystkich funkcji publicznego API projektu stroju (wzorStroju, naszywki wektorowe, plan rękawów).
// Inna treść funkcji (także po minifikacji w wydaniu) = inny klucz obrazu. Jawna wersja: `export const WERSJA_PROJEKTU = n`
// w wzorStroju.ts — też wchodzi do odcisku.
import * as WZ from "../three/wzorStroju";
import * as NW from "../naszywkiWektorowe";
import * as RK from "../../engine/generatorNaszywek/rekawy";
import { haszKlucza } from "./kolejka";

let odc: string | null = null;
/** Skrót kodu malowania projektu stroju (stały w obrębie jednego wydania gry). */
export function odciskProjektu(): string {
  if (odc) return odc;
  let t = "";
  for (const m of [WZ, NW, RK] as unknown as Record<string, unknown>[]) {
    for (const k of Object.keys(m).sort()) {
      const v = m[k];
      if (typeof v === "function") t += k + ":" + Function.prototype.toString.call(v);
      else if (typeof v === "number" || typeof v === "string") t += k + "=" + v; // WERSJA_PROJEKTU, stałe układu
      else if (v && typeof v === "object") { try { t += k + "=" + JSON.stringify(v).slice(0, 4000); } catch { /* */ } }
    }
  }
  return (odc = haszKlucza(t));
}
