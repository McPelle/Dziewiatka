// Portrety 3D ładowane leniwie: silnik twarzy (three.js + siatka głowy + fryzury, ok. 2 MB) pobiera się przy pierwszym portrecie,
// a do tego czasu Twarz.tsx pokazuje portret z puli dobrany do DNA. Interfejs jak w src/ui/three/twarz3d.ts.
import type * as T3 from "../three/twarz3d";
export type { OsobaTwarzy } from "../three/twarz3d";

let modul: typeof T3 | null = null;
let obietnica: Promise<typeof T3> | null = null;
export const zaladujTwarz3d = () => (obietnica ??= import("../three/twarz3d").then((m) => (modul = m), (e) => { obietnica = null; throw e; }));
/** P10: silnik portretów już wczytany (bez wczytywania na zapas) */
export const twarz3dWczytany = () => modul;

export function portret3d(o: T3.OsobaTwarzy): Promise<string | null> {
  return modul ? modul.portret3d(o) : zaladujTwarz3d().then((m) => m.portret3d(o), () => null);
}
export function portret3dZPamieci(o: T3.OsobaTwarzy): string | null { return modul ? modul.portret3dZPamieci(o) : null; }

let webgl: boolean | null = null; // ta sama próba co twarz3d.webglDostepny (kontekst WebGL2), zapamiętana
export function webglDostepny(): boolean {
  if (modul) return modul.webglDostepny();
  if (webgl != null) return webgl;
  if (typeof document === "undefined" || typeof window === "undefined") return (webgl = false);
  try { const c = document.createElement("canvas"); const g = c.getContext("webgl2"); webgl = !!g; (g?.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.(); } catch { webgl = false; }
  return webgl;
}
