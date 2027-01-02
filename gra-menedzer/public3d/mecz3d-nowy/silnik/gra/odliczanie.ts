// CZAS NA PIŁKĘ: ile sekund ma wykonawca, od kiedy sędzia odlicza na palcach i co się dzieje, gdy czas minie — wspólne dla trzech silników.
// 11 × 11 (Przepisy Gry IFAB 2026/27): bramkarz 8 s z piłką w rękach, potem rzut rożny (Przepis 12); celowe opóźnianie wrzutu i rzutu od bramki — 5 s na palcach, potem wrzut rywala albo rzut rożny (15, 16).
// Futsal (FIFA 2025/26, Przepisy 12, 13, 15–17): 4 s na aut, róg, rzut od bramki, wolny i rzut z 10 m; bramkarz najwyżej 4 s na własnej połowie — ręką albo nogą.
// Plaża (FIFA 2024/25, te same przepisy): 4 s jak w hali; za bramkarza i za trzymanie piłki dłużej niż 4 s we własnym polu karnym — wolny ze środka boiska.
import { BZ, HX, HZ, KARNY, kl, POLE_KARNE, znak, type Strona } from "./model";
import type { RodzajWzn, StanMeczu, Zaw } from "./stan";

export interface Odlicza { /** od kiedy biegnie czas [s silnika] */ od: number; ile: 4 | 5 | 8; sd: Strona; kto: Zaw; /** wznowienie (nie bramkarz w grze) */ wzn: boolean }
/** MODEL: po tylu sekundach spokojnego stania z piłką sędzia uznaje, że to gra na czas (11 × 11), i zaczyna liczyć 5 s. */
export const NAMYSL = 6, ZWLOKA = 2.2;

export function odlicza(g: StanMeczu): Odlicza | null {
  if (g.seria || g.bezLimitu) return null; const w = g.faza === "wznowienie" ? g.wzn : null;
  if (w) {
    if (!w.gotowy || w.kto.a || w.rozb) return null; const o = { sd: w.sd, kto: w.kto, wzn: true };
    if (g.mala) return w.typ === "aut" || w.typ === "rozny" || w.typ === "odBramki" || w.typ === "wolny" || (g.mala === "futsal" && w.typ === "karny" && w.dg > KARNY + 1) ? { ...o, od: w.od, ile: 4 } : null;
    if (w.typ !== "aut" && w.typ !== "odBramki") return null; const od = w.od + (w.zwleka ? ZWLOKA : NAMYSL); return g.t >= od ? { ...o, od, ile: 5 } : null;
  }
  const z = g.faza === "gra" ? g.trzyma ?? (g.mala ? g.wl : null) : null; if (!z?.br || z.a || (g.mala && z.c.p[0] * g.dr[z.sd].kier > 0)) return null;
  return { od: g.t - z.trzymaOd, ile: g.mala ? 4 : 8, sd: z.sd, kto: z, wzn: false };
}

/** Rzut wolny pośredni we własnym polu karnym (hala): z linii pola, najbliżej miejsca przewinienia (Przepis 13). `sd` — drużyna winna. */
export function zLiniiPola(g: StanMeczu, sd: Strona, x: number, z: number): [number, number] { const kw = g.dr[sd].kier; return -kw * x > HX - POLE_KARNE && Math.abs(z) < BZ + POLE_KARNE ? [-kw * (HX - POLE_KARNE), z] : [x, z]; }

/** Czas minął: gwizdek i piłka dla rywala. */
export function zaDlugo(g: StanMeczu, q: Odlicza) {
  const r = (1 - q.sd) as Strona, w = q.wzn ? g.wzn : null, plaza = g.mala === "plaza", kw = g.dr[q.sd].kier; let typ: RodzajWzn = "wolny", x = 0, z = 0, posredni = false;
  if (!g.mala) { typ = w?.typ === "aut" ? "aut" : "rozny"; if (w?.typ === "aut") { x = w.x; z = w.z; } else { x = -kw * (HX - 0.25); z = znak(q.kto.c.p[1] || 1) * (HZ - 0.25); } }
  else if (w?.typ === "aut") { typ = "aut"; x = w.x; z = w.z; } else if (w?.typ === "rozny") { typ = "odBramki"; x = znak(w.x) * (HX - 2); z = znak(w.z) * 0.8; }
  else if (plaza) { if (w && w.typ !== "odBramki" && w.x * kw > 0) { x = w.x; z = w.z; } } // reszta: wolny ze środka boiska
  else { posredni = true; const px = w && w.typ !== "odBramki" ? w.x : q.kto.c.p[0], pz = w && w.typ !== "odBramki" ? w.z : q.kto.c.p[1]; [x, z] = zLiniiPola(g, q.sd, kl(px, -HX + 0.5, HX - 0.5), kl(pz, -HZ + 0.4, HZ - 0.4)); }
  g.licz(`~${q.ile} s`); g.zd.push({ r: "osiem", kto: q.kto, ile: q.ile, po: typ }, { r: "gwizdek" }); if (typ === "rozny") g.dr[r].st.rozne++; g.przerwa(typ, r, x, z, typ === "wolny" ? 1.4 : 1.2); if (posredni && g.nast) g.nast.posredni = true;
}
