// PROTESTY, GRA NA CZAS I OBRAŹLIWE SŁOWA (Przepis 12.3–12.4), wspólne dla trzech dyscyplin. Po gwizdku ktoś z ukaranej drużyny idzie do sędziego z pretensjami albo odkopuje piłkę, żeby opóźnić wznowienie. Gra i tak stoi, więc wznowienie się nie zmienia; kartka jest przed nim.
// Źródła: IFAB Laws of the Game 2026/27, 12.3 (okazywanie niezadowolenia, opóźnianie wznowienia) i 12.4 (obraźliwy język); Futsal Laws 2025/26 i Beach Soccer Laws 2024/25, art. 12. Liczby NA to MODEL: udział powodów kartek jak w engine/przepisyIfab/sytuacje.ts (protesty 13%, gra na czas 6%, słowa 10% czerwonych).
import { H, kl, lin, um, type P2, type Strona } from "./model";
import { POWOD, wolnoZolta } from "./przepisyGry";
import type { StanMeczu, Zaw } from "./stan";

export type RodzajProtestu = "protest" | "slowa" | "naCzas";
export interface Protest { kto: Zaw; rodzaj: RodzajProtestu; kartka: 1 | 2; /** kiedy sędzia sięga po kartkę [s przerwy] */ t: number; /** gdzie miał stać przy tym wznowieniu */ cel: P2 | null; /** piłka odkopnięta */ kop?: number }
/** na jeden odgwizdany faul: pretensje do sędziego, obraźliwe słowa; odkopnięta piłka — tylko gdy drużyna prowadzi w ostatnich 15% meczu */
const NA = { "11": { protest: 0.022, slowa: 0.001, naCzas: 0.07 }, futsal: { protest: 0.016, slowa: 0.0008, naCzas: 0.03 }, plaza: { protest: 0.014, slowa: 0.0006, naCzas: 0.02 } } as const;

/** Po gwizdku przeciw drużynie `sd`. `winny` — za kogo gwizdek, `ostra` — karny, czerwona albo cofnięty gol. Woła `faul` każdego silnika. */
export function protest(g: StanMeczu, sd: Strona, winny: Zaw | null, ostra: boolean): void {
  const n = g.nast; if (!n || g.protest || g.odwet || g.seria || g.korzysc) return; const P = NA[(g.mala ?? "11") as "11" | "futsal" | "plaza"], los = g.los.n(), b = g.b.p, zas = g.mala ? 10 : 20, wolny = (q: Zaw) => !q.br && !q.poza && !q.a && q.stun <= 0.6 && !g.palec(q);
  const kto = winny && wolny(winny) && los * 7919 % 1 < 0.6 ? winny : g.na(sd).filter((q) => wolny(q) && g.odl(q, b[0], b[2]) < zas).sort((p, q) => q.u.agr * (1 - g.odl(q, b[0], b[2]) / 60) - p.u.agr * (1 - g.odl(p, b[0], b[2]) / 60))[0]; if (!kto || !wolnoZolta(g, kto)) return;
  const mn = lin(0.35, 1.8, um(kto.u.agr)) * (ostra ? 4 : 1) * (kto.zolte ? 0.15 : 1) /* z żółtą na koncie prawie nikt nie ryzykuje */, prowadzi = g.dr[sd].gole > g.dr[1 - sd].gole && g.zegar / 60 > g.minutMeczu * 0.85, blisko = g.odl(kto, b[0], b[2]) < 3.2, pSl = g.scen ? 0 : P.slowa * mn, pPr = pSl + P.protest * mn, pCz = pPr + (prowadzi && blisko && n.typ !== "karny" ? P.naCzas * mn : 0);
  const rodzaj: RodzajProtestu | null = los < pSl ? "slowa" : los < pPr ? "protest" : los < pCz ? "naCzas" : null; if (!rodzaj) return; zacznij(g, kto, rodzaj);
}
/** Zaczyna scenę (używa jej też stała próba). */
export function zacznij(g: StanMeczu, kto: Zaw, rodzaj: RodzajProtestu): void {
  const n = g.nast; if (!n) return; const S = sedzia(g), d = S ? g.odl(kto, S[0], S[1]) : 3, t = rodzaj === "naCzas" ? 2.6 : kl(1.5 + d / 4.5 + g.los.n() * 0.8, 2, g.mala ? 4 : 6); g.protest = { kto, rodzaj, kartka: rodzaj === "slowa" ? 2 : 1, t, cel: g.cele.get(kto.id) ?? null };
  n.czas = Math.max(n.czas, t + 3.4); g.licz(`~${rodzaj === "naCzas" ? "odkopnięta piłka" : rodzaj === "slowa" ? "obraźliwe słowa" : "protest"}`); g.zd.push({ r: "protest", kto, t, rodzaj });
}
const sedzia = (g: StanMeczu): P2 | null => { const c = g.sedziowieNaBoisku?.[0]; return c ? [c.p[0], c.p[1]] : null; };
/** Co krok przerwy: podchodzi do sędziego na półtora metra albo odkopuje piłkę, potem dostaje kartkę. */
export function krokProtestu(g: StanMeczu): void {
  const q = g.protest, n = g.nast; if (!q || !n) return; const z = q.kto; if (z.poza) { g.protest = null; return; }
  if (q.t > 0 && q.rodzaj !== "naCzas") { const S = sedzia(g) ?? [g.b.p[0], g.b.p[2]], dx = z.c.p[0] - S[0], dy = z.c.p[1] - S[1], d = H(dx, dy) || 1; g.cele.set(z.id, [S[0] + (dx / d) * 1.5, S[1] + (dy / d) * 1.5]); z.pil = d > 3 ? 0.7 : 0.35; }
  if (q.rodzaj === "naCzas" && q.t > 0) { /* dochodzi do piłki i odkopuje ją kilka metrów w bok */
    const b = g.b, d = g.odl(z, b.p[0], b.p[2]); if (q.kop === undefined) { g.cele.set(z.id, [b.p[0], b.p[2]]); z.pil = 0.6; if (d < 0.75 && !z.a) { q.kop = g.tFazy + 0.2; const s = z.c.p[1] > 0 ? 1 : -1; z.a = { r: "kop", t: 0, kontakt: 0.2, koniec: 0.55, zrobione: true, noga: g.nogaDoPilki(z), mocne: false, plan: { typ: "podanie", cel: [b.p[0] - g.dr[z.sd].kier * 5, 0.11, b.p[2] + s * 6], sila: 0.3 } } as Zaw["a"]; } } else if (q.kop > 0 && g.tFazy >= q.kop) { const s = z.c.p[1] > 0 ? 1 : -1, w = g.mala === "plaza" ? 1.5 : 1; b.v = [-g.dr[z.sd].kier * 4.2 * w, 0.6, s * 5 * w]; b.ziemia = false; q.kop = -1; if (q.cel) g.cele.set(z.id, q.cel); }
    if (q.kop === undefined && g.tFazy > q.t + 1.5) { if (q.cel) g.cele.set(z.id, q.cel); g.protest = null; return; } /* nie zdążył do piłki: nic się nie stało */ if (q.kop !== -1) return;
  }
  if (q.t > 0 && g.tFazy >= q.t) { q.t = -1; if (q.cel) g.cele.set(z.id, q.cel); if (q.kartka === 1 && !wolnoZolta(g, z)) { g.protest = null; return; } /* za faul dostał już żółtą z zapisu ligi: kończy się na upomnieniu */ if (q.kartka === 1) z.zolte++; const kk: 1 | 2 = q.kartka === 2 || z.zolte > 1 ? 2 : 1; n.czas = Math.max(n.czas, g.tFazy + 3); g.zd.push({ r: "kartka", kto: z, kartka: kk, powod: q.rodzaj === "slowa" ? POWOD.slowa : q.rodzaj === "naCzas" ? POWOD.naCzas : POWOD.protesty }); if (kk === 2) g.wyklucz(z); g.protest = null; }
}
