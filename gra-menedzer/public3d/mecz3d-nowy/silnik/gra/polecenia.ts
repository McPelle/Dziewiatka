// Dwa przyciski obrony wspólne dla trzech silników (jak przyciski z gier na konsole): PODWOJENIE — drugi obrońca doskakuje do rywala z piłką z drugiej strony niż zawodnik gracza
// (zostawia swojego, więc rywal ma komu podać), i WYJŚCIE — bramkarz rusza do piłki, w swoim polu ją łapie albo rzuca się pod nogi, a bramka zostaje pusta.
import { H, HX, kl, znak, type Strona } from "./model";
import type { StanMeczu, Zaw } from "./stan";
import type { Wejscie } from "./wejscie";

export const CZAS_PODWOJENIA = 3.2, CZAS_WYJSCIA = 2.4;
export function podwoj(g: StanMeczu, z: Zaw): boolean {
  const o = g.wl; if (g.faza !== "gra" || !o || o.sd === z.sd || o.br || g.tylko) return false; let n: Zaw | null = null, bs = 1e9; const zx = z.c.p[0] - o.c.p[0], zz = z.c.p[1] - o.c.p[1], zn = H(zx, zz) || 1;
  const juz = g.dr[z.sd].press; // ten i tak już naciska — podwaja następny
  for (const q of g.dr[z.sd].z) { if (q === z || q === juz || q.br || q.poza || q.stun > 0 || q.a) continue; const x = q.c.p[0] - o.c.p[0], y = q.c.p[1] - o.c.p[1], d = H(x, y), s = d + 2.5 * Math.max(0, (x * zx + y * zz) / ((d || 1) * zn)); if (s < bs) { bs = s; n = q; } }
  if (!n) return false; g.pomocO = { z: n, do: g.t + CZAS_PODWOJENIA }; g.licz("~podwojenie"); return true;
}
/** Co krok po decyzjach SI: pomocnik naciska rywala z piłką, dopóki trwa polecenie. */
export function krokPomocy(g: StanMeczu, naciskaj: (z: Zaw, o: Zaw) => void): void {
  const q = g.pomocO, o = g.wl; if (!q) return; if (g.t > q.do || g.faza !== "gra" || q.z.poza || q.z === g.ster || (o && (o.sd === q.z.sd || o.br))) { g.pomocO = null; return; } if (!o || q.z.a || q.z.stun > 0) return;
  naciskaj(q.z, o); const s = g.ster; if (!s) return; const x = o.c.p[0] - s.c.p[0], y = o.c.p[1] - s.c.p[1], n = H(x, y) || 1, d = H(q.z.c.p[0] - o.c.p[0], q.z.c.p[1] - o.c.p[1]); if (d > 1.3) q.z.c.cel = [q.z.c.cel[0] + (x / n) * 0.7, q.z.c.cel[1] + (y / n) * 0.7]; if (d > 2.6) { q.z.c.celV = Math.max(q.z.c.celV, q.z.c.vMax); q.z.pil = 1; } // od drugiej strony i pełnym biegiem, nie spokojnym doskokiem
}
/** WYJŚCIE: dokąd biegnie bramkarz (najdalej `zasieg` od bramki). true — polecenie działa, zwykłe ustawienie bramkarza pominąć. */
export function wyjscieBramkarza(g: StanMeczu & { wPolu(x: number, z: number, sd: Strona): boolean; idz(z: Zaw, x: number, y: number, v: number, pil?: number): void }, z: Zaw, zasieg: number, rzut: number): boolean {
  if (g.wyjscieDo[z.sd] < g.t || g.trzyma || g.wl === z) return false; const o = g.wl, k = g.dr[z.sd].kier, gx = -HX * k, b = g.b; if (o && o.sd === z.sd) return false;
  const x = o ? b.p[0] + o.c.v[0] * 0.3 : z.prz.x, y = o ? b.p[2] + o.c.v[1] * 0.3 : z.prz.z, L = H(x - gx, y) || 1, s = Math.min(1, zasieg / L); g.idz(z, gx + (x - gx) * s, y * s, 9.8, 1);
  if (o && H(z.c.p[0] - b.p[0], z.c.p[1] - b.p[2]) < rzut && H(b.p[0] - o.c.p[0], b.p[2] - o.c.p[1]) > 0.45 && g.wPolu(b.p[0], b.p[2], z.sd)) { const dz = b.p[2] - z.c.p[1]; z.a = { r: "parada", t: 0, koniec: 0.9, s: znak(dz) as 1 | -1, y: 0.25, v: kl(Math.abs(dz) / 0.2, 0.3, 3.6) }; z.c.h = [k, 0]; g.zd.push({ r: "parada", kto: z }); g.wyjscieDo[z.sd] = 0; }
  return true;
}

const KOPNIECIA = /^(podanie|gora|prostopadle|strzal)$/;
/** Wznowienie mojej drużyny: kopnięcie zawsze wykonuje ten, kto stoi przy piłce, a przycisk naciśnięty, zanim piłka i wykonawca są na miejscu, czeka na niego (dotąd przepadał bez śladu). `null` — polecenie zapamiętane. */
export function doWykonawcy(g: StanMeczu, z: Zaw, p: Wejscie["polecenia"][number]): Zaw | null {
  if (!KOPNIECIA.test(p.b) || g.tylko) return z; const w = g.faza === "wznowienie" ? g.wzn : null; if (w ? w.sd !== z.sd || !!w.rozb : g.faza !== "stop" || g.nast?.sd !== z.sd) return z; if (w && w.kto !== z) z = g.ster = w.kto; if (w?.gotowy) return z; g.bufor = { akcja: p, do: g.t + 2.5 }; return null;
}
/** Czy zapamiętane polecenie może teraz wykonać `z`: stoi przy piłce gotowy do wznowienia. */
export const gotowyDoWznowienia = (g: StanMeczu, z: Zaw | null): boolean => !!z && g.faza === "wznowienie" && g.wzn?.kto === z && g.wzn.gotowy && !g.wzn.rozb && !z.a;
