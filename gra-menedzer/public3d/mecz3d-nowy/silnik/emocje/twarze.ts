// TWARZE W MECZU: co widać na twarzy osoby w tej chwili — zawodnika, rezerwowego, trenera, sztabu, medyka, sędziego. Wynika z tego, co się właśnie stało (gol, słupek, pudło, obrona, faul, kartka), z wyniku i minuty oraz z charakteru osoby:
// jedni krzyczą z radości, inni tylko się uśmiechają. Każdy reaguje w swojej chwili i po swoim czasie wraca do siebie, a między zdarzeniami wyraz lekko się zmienia. Liczby są ciągłe, więc dwie osoby nie robią tej samej miny.
// Mruganie, ruch oczu i morfy robi twarz postaci (src/ui/three/twarzMeczu); tu wybiera się wyraz. Funkcja chwili: powtórka tej samej sekundy pokaże to samo. Nie zna three. Siły i czasy: MODEL.
import type { EmocjaZywa } from "../../../../src/ui/three/twarzMeczu/emocjeMeczu";
import { sytuacjaMeczu } from "../ruch/czekanie";
import { Los } from "../ruch/skladacz";

export interface OsobaZTwarza { id: string; rola: "zawodnik" | "bramkarz" | "rezerwowy" | "trener" | "sztab" | "sedzia"; /** drużyna; −1 — żadna */ sd: -1 | 0 | 1; /** 0..1 */ zmecz: number }
interface Zdarzenie { t: number; typ: string; sd?: 0 | 1; kto?: string; ofiara?: string; kartka?: string }
/** Zegar i zdarzenia meczu dla twarzy; uzupełnia je odgrywacz. Same dane, bez obiektów silnika: zamknięty mecz tu nie zostaje. */
export const chwilaMeczu: { t: number; zd: readonly Zdarzenie[]; koniec: -1 | 0 | 1 | 2 } = { t: 0, zd: [], koniec: -1 };

const kl = (x: number): number => Math.min(1, Math.max(0, x));
/** jak długo najdłużej trwa reakcja na to zdarzenie [s] */ const TRWA: Record<string, number> = { gol: 11.5, slupek: 3.2, obok: 2.9, obrona: 2.7, faul: 4, karny: 6, spalony: 2.6 };
interface Reakcja { e: EmocjaZywa; /** po ilu sekundach od zdarzenia zaczyna i kończy, jak szybko narasta */ od: number; do: number; czas: number }
/** temperament osoby: 0 opanowana … 1 wybuchowa (ta sama cecha co w ruchu: skladacz.cechy) */ const temper = new Map<string, number>(), ogien = (id: string): number => { let x = temper.get(id); if (x === undefined) { if (temper.size > 400) temper.clear(); temper.set(id, (x = new Los(`cechy|${id}`).n())); } return x; };

function reakcja(o: OsobaZTwarza, z: Zdarzenie): Reakcja | null {
  if (o.sd < 0) return null; const l = new Los(`mina|${o.id}|${z.typ}|${z.t.toFixed(2)}`), g = ogien(o.id), moj = z.sd === o.sd, sam = z.kto === o.id, blisko = o.rola === "trener" ? 1.15 : o.rola === "sztab" ? 0.7 : o.rola === "rezerwowy" ? 0.85 : 1, od = (sam ? 0.06 : l.od(0.14, 0.62)) * (1.25 - 0.5 * g), s = (a: number, b: number): number => kl(l.od(a, b) * blisko * (0.72 + 0.56 * g)), M = sytuacjaMeczu;
  switch (z.typ) {
    case "gol": {
      if (moj) { const krzyczy = sam || l.szansa(0.16 + 0.6 * g); return { od, do: od + l.od(5, 11), czas: 0.18, e: krzyczy ? { radosc: s(0.9, 1.15), krzyk: s(0.5, 0.95), rumieniec: l.od(0.3, 0.6), bezPilki: true, przebieg: "gol" } : { radosc: s(0.65, 1.1), zdziwienie: l.szansa(0.25) ? l.od(0.1, 0.35) : 0, rumieniec: l.od(0.05, 0.25) } }; }
      const n = l.n(), zle = M.czesc > 0.7 ? 1.15 : 1; if (n < 0.42) return { od: od + 0.1, do: od + l.od(5, 10), czas: 0.45, e: { smutek: s(0.6, 1) * zle, zmeczenie: l.od(0.1, 0.4), wzrokDol: l.od(0.3, 0.9), bezPilki: l.szansa(0.5), ...(l.szansa(0.3) ? { przebieg: "rozpacz" } : {}) } };
      if (n < 0.42 + 0.34 * (0.5 + g)) return { od, do: od + l.od(3, 7), czas: 0.25, e: { zlosc: s(0.55, 0.95) * zle, krzyk: g > 0.6 && l.szansa(0.5) ? l.od(0.25, 0.7) : 0, rumieniec: l.od(0.2, 0.45) } };
      return { od, do: od + l.od(4, 9), czas: 0.5, e: { zdziwienie: l.od(0.1, 0.4), smutek: s(0.25, 0.55), skupienie: l.od(0, 0.4) } };
    }
    case "slupek": case "obok": case "obrona": {
      /* obok i słupek niosą drużynę strzelającą, obrona — bramkarza */ const strzelal = z.typ === "obrona" ? !moj : moj, strzelec = z.typ === "obrona" ? z.ofiara === o.id : sam; if (strzelal) { if (!strzelec && !l.szansa(0.45 + 0.35 * g)) return null; return { od, do: od + l.od(1.2, 2.5) * (strzelec ? 1.25 : 1), czas: 0.16, e: strzelec ? { zlosc: s(0.45, 0.7), smutek: l.od(0.3, 0.6), zdziwienie: l.od(0.1, 0.3), rumieniec: 0.3, bezPilki: true, przebieg: "frustracja" } : l.szansa(0.5) ? { zlosc: s(0.3, 0.6), smutek: l.od(0.2, 0.5) } : { zdziwienie: s(0.45, 0.9), krzyk: l.od(0, 0.3) } }; }
      if (z.typ === "obrona" && sam) return { od: od + 0.3, do: od + l.od(1.5, 2.8), czas: 0.3, e: g > 0.55 ? { zlosc: l.od(0.3, 0.6), krzyk: l.od(0.3, 0.8), rumieniec: 0.3 } : { skupienie: l.od(0.5, 0.9) } }; return l.szansa(0.4) ? { od: od + 0.2, do: od + l.od(1, 2.2), czas: 0.3, e: z.typ === "obrona" ? { radosc: s(0.2, 0.55) } : { zdziwienie: l.od(0.15, 0.4), wydech: l.od(0.3, 0.8) } } : null;
    }
    case "faul": {
      const ofiara = z.ofiara === o.id; if (ofiara) return { od: 0.05, do: l.od(1.6, 3.4), czas: 0.12, e: l.szansa(0.55) ? { bol: l.od(0.35, 0.8), zlosc: 0.3, smutek: l.od(0.2, 0.45), bezPilki: true } : { zlosc: s(0.5, 0.9) } }; if (sam) return z.kartka ? { od: od + 0.4, do: od + l.od(2.4, 4), czas: 0.25, e: { zlosc: s(0.6, 1), zdziwienie: l.od(0, 0.5), krzyk: l.od(0, 0.3), rumieniec: 0.4 } } : { od, do: od + l.od(1, 2), czas: 0.25, e: l.szansa(0.5) ? { zdziwienie: s(0.3, 0.7) } : { zlosc: s(0.2, 0.5) } };
      const p = (o.rola === "trener" ? 0.6 : 0.22) * (0.6 + 0.8 * g) * (moj && !z.kartka ? 0.4 : 1); return l.szansa(p) ? { od, do: od + l.od(1.4, 3.4), czas: 0.25, e: { zlosc: s(0.4, 0.9), krzyk: o.rola === "trener" ? l.od(0.1, 0.6) : 0, rumieniec: l.od(0.1, 0.4) } } : null;
    }
    case "karny": return moj ? { od, do: od + l.od(2, 4), czas: 0.25, e: { radosc: s(0.3, 0.7), skupienie: 0.3 } } : { od, do: od + l.od(2.5, 5.5), czas: 0.2, e: { zlosc: s(0.5, 0.95), zdziwienie: l.od(0.1, 0.5), rumieniec: 0.3 } };
    case "spalony": return moj && (sam || l.szansa(0.2)) ? { od: od + 0.3, do: od + l.od(1.2, 2.4), czas: 0.25, e: { zlosc: s(0.25, 0.6), smutek: l.od(0.1, 0.4) } } : null;
  } return null;
}
/** Co widać, gdy nic się nie dzieje: skupienie tym większe, im ważniejsza chwila, zmęczenie, cień uśmiechu przy prowadzeniu, ściągnięte brwi przy przegranej. `nr` — które to z kolei kilka–kilkanaście sekund tej osoby. */
function tlo(o: OsobaZTwarza, nr: number): { e: EmocjaZywa; czas: number } {
  const l = new Los(`tlo|${o.id}|${nr}`), g = ogien(o.id), M = sytuacjaMeczu, N = M.napiecie, r = o.sd < 0 ? 0 : Math.max(-1, Math.min(1, (o.sd ? -M.roznica : M.roznica) * 0.5)) * (0.4 + 0.6 * M.czesc), gra = o.rola === "zawodnik" || o.rola === "bramkarz", skup = { zawodnik: 0.22, bramkarz: 0.3, rezerwowy: 0.08, trener: 0.26, sztab: 0.14, sedzia: 0.34 }[o.rola] + N * 0.34, e: EmocjaZywa = { skupienie: kl(skup * l.od(0.5, 1.5)) };
  if (o.zmecz > 0.15) e.zmeczenie = kl(o.zmecz * l.od(0.6, 1.05)); if (chwilaMeczu.koniec >= 0 && o.sd >= 0) { const k = chwilaMeczu.koniec; if (k === o.sd) e.radosc = l.od(0.35, 0.95); else if (k !== 2) { e.smutek = l.od(0.4, 0.9); e.wzrokDol = l.od(0, 0.6); } else if (l.szansa(0.4)) e.smutek = l.od(0.15, 0.4); e.skupienie = 0; return { e, czas: l.od(0.8, 1.8) }; }
  if (!gra && o.sd >= 0 && l.szansa(0.3 * (1 - N) * (1 + 0.5 * r))) { e.radosc = l.od(0.2, 0.6); e.skupienie = 0; } /* żart z kimś obok */ else if (r > 0 && l.szansa(0.2 + 0.25 * r)) e.radosc = l.od(0.06, 0.28) * (1 - 0.6 * N); else if (r < 0 && l.szansa(0.3 - 0.35 * r)) { if (l.szansa(0.35 + 0.4 * g)) e.zlosc = l.od(0.08, 0.34) * (0.5 - r); else e.smutek = l.od(0.08, 0.36) * (0.5 - r); } else if (l.szansa(0.1)) e.zdziwienie = l.od(0.08, 0.22);
  if (M.deszcz > 0.3 || M.goraco > 0.4) e.zlosc = kl((e.zlosc ?? 0) + l.od(0, 0.08)); return { e, czas: l.od(0.7, 2) };
}
/** Jak długo trwa jedno „tło” tej osoby [s] i od której chwili je liczy. */ const rytm = new Map<string, readonly [number, number]>(), rytmOsoby = (id: string): readonly [number, number] => { let q = rytm.get(id); if (!q) { const l = new Los(`rytm|${id}`); if (rytm.size > 400) rytm.clear(); rytm.set(id, (q = [l.od(6, 15), l.od(0, 15)])); } return q; };
/** Wyraz w chwili `t`: klucz zmienia się tylko wtedy, gdy wyraz ma się zmienić, więc twarz dostaje nowy cel raz, a nie co klatkę. */
export function wyrazTwarzy(o: OsobaZTwarza, t: number, byl: string): { klucz: string; e: EmocjaZywa; czas: number } | null {
  const Z = chwilaMeczu.zd; for (let i = Z.length - 1, n = 0; i >= 0 && n < 24; i--, n++) { const z = Z[i], T = TRWA[z.typ]; if (!T || z.t > t) continue; if (t - z.t > 12) break; if (t - z.t > T + 0.9) continue; const r = reakcja(o, z); if (!r || t - z.t < r.od || t - z.t > r.do) continue; const klucz = `${z.typ}|${z.t.toFixed(2)}`; return klucz === byl ? null : { klucz, e: r.e, czas: r.czas }; }
  const [dl, faza] = rytmOsoby(o.id), nr = Math.floor((t + faza) / dl), klucz = `tlo|${nr}|${chwilaMeczu.koniec}`; if (klucz === byl) return null; const w = tlo(o, nr); return { klucz, ...w };
}
