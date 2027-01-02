// PODANIE DO BRAMKARZA w hali i na plaży (Przepis 12.2): kiedy wolno mu zagrać piłkę od kolegi, a kiedy gwizdek.
// Futsal Laws of the Game 2025/26: po zagraniu piłki nie dotyka jej drugi raz na własnej połowie, gdy celowo zagrał mu ją kolega, a rywal jej nie dotknął; w swoim polu nie dotyka ręką piłki celowo kopniętej przez kolegę (także z autu). Rzut wolny pośredni, bez kartki.
// Beach Soccer Laws of the Game 2024/25: pierwsze podanie kolegi może złapać; drugiego ręką już nie, póki piłki nie dotknie rywal albo nie wyjdzie z gry (nogą wolno). Rzut wolny ze środka boiska, bez kartki.
// Błędy są rzadkie (MODEL): drużyny zawodowe znają ten przepis, a graczowi gra pomaga — jego bramkarz nie sięga ręką, gdy nie wolno.
import { H, HX, HZ, kl, type Strona } from "./model";
import { zLiniiPola } from "./odliczanie";
import type { StanMeczu, Zaw } from "./stan";

export const PODANIE_BR = { /** plaża: pierwsze podanie łapie, zamiast grać nogą */ lapie: 0.7, /** sięga ręką, choć nie wolno (na jedno podanie) */ reka: { futsal: 0.006, plaza: 0.05 }, /** podanie do bramkarza, którego drużyna powinna unikać: w hali to przewinienie, na plaży tylko trudniejsze przyjęcie nogą */ podaje: { futsal: 0.012, plaza: 0.3 } } as const;
/** MODEL: po ilu sekundach od dotknięcia słychać gwizdek. Bramkarz zdąży wziąć piłkę w dłonie, a dopiero potem ją wypuszcza. */ const GWIZDEK = { reka: 0.65, noga: 0.35 } as const;
/** Stały los jednego zagrania: przy tej samej piłce wszyscy pytają o to samo i dostają tę samą odpowiedź. */
const los01 = (a: number, b: number): number => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Ostatni kopnął kolega (nie strzał, nie odbicie). */
export const odKolegi = (g: StanMeczu, z: Zaw): boolean => { const k = g.ost; return !!k && k !== z && k.sd === z.sd && !g.strzal && g.kopnal === k; };
/** Piłka była zagrana właśnie do niego. */
const celowe = (g: StanMeczu, z: Zaw): boolean => odKolegi(g, z) && (g.adresat === z || (!!g.plan && g.plan.typ !== "strzal" && H(g.plan.cel[0] - z.c.p[0], g.plan.cel[2] - z.c.p[1]) < 3));
/** SI: czy mimo zakazu bierze bramkarza pod uwagę przy tym podaniu. */
export const mimoZakazu = (g: StanMeczu): boolean => los01(g.nrDotk, 3.1) < PODANIE_BR.podaje[g.mala === "plaza" ? "plaza" : "futsal"];
/** Czy bramkarz sięga rękami po podanie kolegi. */
export function siegaReka(g: StanMeczu, z: Zaw): boolean { const plaza = g.mala === "plaza", wolno = plaza && !g.rekaOdKolegi[z.sd]; return wolno ? los01(g.nrDotk, 1.7) < PODANIE_BR.lapie : !g.palec(z) && los01(g.nrDotk, 5.3) < PODANIE_BR.reka[plaza ? "plaza" : "futsal"]; }
/** Dotknął ręką piłki od kolegi (woła `rece`, zanim zapisze dotknięcie). */
export function rekaPoPodaniu(g: StanMeczu, z: Zaw): void { if (g.mala === "plaza" && !g.rekaOdKolegi[z.sd]) g.rekaOdKolegi[z.sd] = true; else g.zlePodanie = { z, rodzaj: "rekaBramkarza", t: g.t + GWIZDEK.reka }; }
/** Hala: drugie dotknięcie po celowym podaniu kolegi na własnej połowie (woła `dotknal`, zanim zapisze dotknięcie). */
export function drugiePodanie(g: StanMeczu, z: Zaw): void { if (z.br && g.faza === "gra" && !g.seria && z.c.p[0] * g.dr[z.sd].kier < 0 && celowe(g, z)) g.zlePodanie ??= { z, rodzaj: "drugiePodanie", t: g.t + GWIZDEK.noga }; }
/** Gwizdek za niedozwolone podanie. Woła `krokPrzepisow`. */
export function gwizdekZaPodanie(g: StanMeczu): boolean {
  const q = g.zlePodanie; if (!q || g.faza !== "gra") { g.zlePodanie = null; return false; } if (g.t < q.t) return false; g.zlePodanie = null; const z = q.z, r = (1 - z.sd) as Strona, plaza = g.mala === "plaza", [bx, , by] = g.b.p, o = g.najblizszy(bx, by, r).z ?? g.na(r)[0]; if (!o) return false;
  const [x, y] = plaza ? [0, 0] : zLiniiPola(g, z.sd, kl(bx, -HX + 0.5, HX - 0.5), kl(by, -HZ + 0.4, HZ - 0.4)); g.licz(q.rodzaj === "drugiePodanie" ? "~drugie podanie do bramkarza" : "~ręka bramkarza po podaniu");
  g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: 0, karny: false, x, z: y, rodzaj: q.rodzaj, ...(plaza ? { zeSrodka: true } : { posredni: true }) }, { r: "gwizdek" }); g.przerwa("wolny", r, x, y, 1.5); if (!plaza && g.nast) g.nast.posredni = true; return true;
}
