// Stroje 3D ładowane leniwie: silnik (three.js + siatka piłkarza + tkaniny) pobiera się przy pierwszym stroju, a do tego
// czasu StrojSvg pokazuje grafikę wektorową. Interfejs jak w src/ui/three/stroj3d.ts.
import type * as T3 from "../three/stroj3d";
import { webgl2Dostepny } from "../sondaWebgl";
export type { OpcjeStroju3D } from "../three/stroj3d";

let modul: typeof T3 | null = null;
let obietnica: Promise<typeof T3> | null = null;
export const zaladujStroj3d = () => (obietnica ??= import("../three/stroj3d").then((m) => (modul = m), (e) => { obietnica = null; throw e; }));

export function stroj3d(o: T3.OpcjeStroju3D, czeka?: () => boolean): Promise<string | null> {
  return modul ? modul.stroj3d(o, czeka) : zaladujStroj3d().then((m) => m.stroj3d(o, czeka), () => null);
}
export function stroj3dZPamieci(o: T3.OpcjeStroju3D): string | null { return modul ? modul.stroj3dZPamieci(o) : null; }

let webgl: boolean | null = null;
export function webglDostepny(): boolean {
  if (modul) return modul.webglDostepny();
  if (webgl != null) return webgl;
  if (typeof document === "undefined" || typeof window === "undefined") return (webgl = false);
  webgl = webgl2Dostepny(); // wspólna próba (sondaWebgl.ts)
  return webgl;
}
