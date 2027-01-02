// ROZMOWA RĘKĄ W GRZE: bramkarz ustawia obronę („wyżej!”, „w lewo!”, „spokojnie”), obrońcy przed rożnym, wolnym i autem pokazują sobie, kogo kto bierze, a po zablokowanym strzale i pudle koledzy klaszczą.
// Nikt nie macha bez powodu ani cały czas: każda osoba ma własne przerwy, a im bliżej piłka, tym mniej gestów. Gesty rysuje ruch/gesty.ts na żywych nogach. Podręczniki FIFA (futsal, plaża): bramkarz kieruje grą obrony. Jak często: MODEL.
import { Los } from "../ruch/skladacz";
import type { Strona } from "../gra/model";
import type { StanMeczu, Zaw } from "../gra/stan";

interface Od { g: StanMeczu; t: number; ustawGest(id: string, co: string, od: number, do_: number): void; gestTrwa(id: string): boolean }
export class Dyryguje {
  private nast = new Map<string, number>(); private nr = 0; private wzn: object | null = null;
  /** Kilka razy na sekundę. `skala` — długość boiska względem 105 m. */
  krok(od: Od, skala: number): void {
    const g = od.g, t = od.t, b = g.b.p, los = new Los(`dyr|${this.nr++}|${Math.round(t * 4)}`), H = Math.hypot; if (g.faza === "gol" || g.faza === "koniec" || g.seria) return;
    for (const D of g.dr) { const z = D.z.find((q) => q.br && !q.poza); if (!z || z.a || g.trzyma === z || g.wl === z || g.wzn?.kto === z || od.gestTrwa(z.id)) continue; const kiedy = this.nast.get(z.id); if (kiedy === undefined) { this.nast.set(z.id, t + los.od(3, 14)); continue; } if (t < kiedy) continue;
      const d = H(b[0] - z.c.p[0], b[2] - z.c.p[1]) / skala, broni = g.posiada !== D.sd; if (d < 26 && g.faza === "gra") { this.nast.set(z.id, t + los.od(2, 5)); continue; }
      const co = g.faza !== "gra" && broni ? los.z(["wskazujeMiejsce", "wyzej", "uspokaja"] as const, (x) => ({ wskazujeMiejsce: 5, wyzej: 1, uspokaja: 2 })[x]) : broni ? los.z(["wskazujeMiejsce", "uspokaja", "wyzej", "klaszcze"] as const, (x) => ({ wskazujeMiejsce: 4, uspokaja: 3, wyzej: 2, klaszcze: 1 })[x]) : los.z(["wyzej", "klaszcze", "wskazujeMiejsce"] as const, (x) => ({ wyzej: 6, klaszcze: 2, wskazujeMiejsce: 2 })[x]);
      if (co) od.ustawGest(z.id, co, t, t + los.od(0.9, 1.8)); this.nast.set(z.id, t + los.od(8, 26) * (broni ? 0.8 : 1.3)); }
    /* stały fragment: raz na wznowienie jeden do trzech obrońców pokazuje krycie, każdy w swojej chwili */ const w = g.faza === "wznowienie" ? g.wzn : null; if (w && w !== this.wzn && /^(rozny|wolny|aut)$/.test(w.typ)) { const sd = (1 - w.sd) as Strona, k = g.dr[w.sd].kier, blisko = w.x * k > 0; if (blisko || los.szansa(0.3)) { const L: Zaw[] = g.dr[sd].z.filter((z) => !z.br && !z.poza && !z.a && z !== g.ster && !g.mur.includes(z) && g.zastawia?.z !== z).sort(() => los.n() - 0.5).slice(0, w.typ === "aut" ? 1 : Math.floor(los.od(1, 3.99))); for (const z of L) { const a = t + los.od(0.1, 1.1); if (!od.gestTrwa(z.id)) od.ustawGest(z.id, los.szansa(0.75) ? "wskazujeMiejsce" : "rekaWGorze", a, a + los.od(0.7, 1.4)); } } }
    this.wzn = w;
  }
}
