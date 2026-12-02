// Zlecenia syntezy (dane bez funkcji — da się je wysłać do Web Workera). Ten sam kod wykonuje worker
// (poza głównym wątkiem) i — awaryjnie, gdy workera nie ma — główny wątek po kawałku.
import { Los, Praca, zapetl } from "./dsp";
import { deszczP, otoczenieP, wiatrP } from "./efekty";
import { wygenerujP, type ParametryZdarzenia, type TypZdarzenia } from "./generator";
import { odpowiedzImpulsowa } from "./poglos";
import type { ProfilStadionu } from "./profil";
import { gwarP } from "./tlum";

export type Zlecenie =
  | { r: "zdarzenie"; typ: TypZdarzenia; par: ParametryZdarzenia; p: ProfilStadionu; widzow: number; licznik: number; sr: number }
  | { r: "gwar"; p: ProfilStadionu; widzow: number; e: number; sek: number; ziarno: string; sr: number }
  | { r: "deszcz"; I: number; dach: number; sek: number; ziarno: string; sr: number }
  | { r: "wiatr"; W: number; sek: number; ziarno: string; sr: number }
  | { r: "otoczenie"; o: { ptaki: number; ruch: number; pies: number }; sek: number; ziarno: string; sr: number }
  | { r: "ir"; p: ProfilStadionu; zap: number; sr: number };
export interface Wynik { l: Float32Array; r: Float32Array; sr: number; poglos: number; trybuny: boolean }
/** Wiadomość do workera / z workera. */
export interface DoWorkera { id: number; epoka: number; prio: number; z: Zlecenie }
export interface ZWorkera { id: number; epoka: number; w?: Wynik; blad?: string }

export function* wykonajZlecenie(z: Zlecenie): Praca<Wynik> {
  const pętla = (s: { l: Float32Array; r: Float32Array; sr: number }): Wynik => { const q = zapetl(s, 0.6); return { l: q.l, r: q.r, sr: q.sr, poglos: 0, trybuny: true }; };
  switch (z.r) {
    case "zdarzenie": { const w = yield* wygenerujP(z.typ, z.par, z.p, z.widzow, z.licznik, z.sr); return { l: w.s.l, r: w.s.r, sr: w.s.sr, poglos: w.poglos, trybuny: w.trybuny }; }
    case "gwar": return pętla(yield* gwarP(z.p, z.widzow, z.e, z.sek, new Los(z.ziarno), z.sr));
    case "deszcz": return pętla(yield* deszczP(z.I, z.dach, z.sek, new Los(z.ziarno), z.sr));
    case "wiatr": return pętla(yield* wiatrP(z.W, z.sek, new Los(z.ziarno), z.sr));
    case "otoczenie": return pętla(yield* otoczenieP(z.o, z.sek, new Los(z.ziarno), z.sr));
    case "ir": { const s = odpowiedzImpulsowa(z.p, z.zap, z.sr); return { l: s.l, r: s.r, sr: s.sr, poglos: 0, trybuny: false }; }
  }
}
