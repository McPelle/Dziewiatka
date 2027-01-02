// RUCH POZORNY: zanim zawodnik ruszy po piłkę, robi dwa–trzy kroki w przeciwną stronę i gwałtownie zmienia kierunek. Kryjący idzie za pierwszym ruchem i zostaje o krok. Robi się to tylko wtedy, gdy ktoś go pilnuje.
// Wspólne dla trawy, hali i plaży: kto czyta grę gorzej, niż rywal się rusza, traci pół kroku. Częstość: MODEL (podręczniki PFU11, P25, PBS73 uczą tego przed każdym wyjściem pod piłkę).
import { H, HX, HZ, kl, lin, um, type Strona } from "./model";
import type { StanMeczu, Zaw } from "./stan";

type Silnik = StanMeczu & { idz(z: Zaw, x: number, y: number, v?: number, pil?: number): void; licz(k: string): void };
/** Woła się przed każdym krokiem biegu bez piłki (`z.bieg`). Zwraca true, dopóki trwa ruch pozorny. `blisko` — z jakiej odległości kryjący da się nabrać [m]. */
export function pozoruje(g: Silnik, z: Zaw, blisko: number): boolean {
  const b = z.bieg; if (!b) return false;
  if (b.poz === undefined) {
    b.poz = null; const c = z.c.p, dx = b.x - c[0], dz = b.z - c[1], n = H(dx, dz); if (n < 3 || b.wcz) return false; const q = g.najblizszy(c[0], c[1], (1 - z.sd) as Strona, null, false); if (!q.z || q.d > blisko || !g.los.szansa(lin(0.07, 0.22, um(z.u.ust)))) return false;
    const s = g.los.n() < 0.5 ? -1 : 1, d = 1.1 + 0.6 * g.los.n(), ux = dx / n, uz = dz / n; b.poz = { x: kl(c[0] - ux * d - uz * s * 0.7, -HX + 1, HX - 1), z: kl(c[1] - uz * d + ux * s * 0.7, -HZ + 0.8, HZ - 0.8), do: g.t + 0.34 + 0.14 * g.los.n(), kto: q.z }; b.do += 0.4; g.licz("~ruch pozorny");
  }
  if (!b.poz) return false; if (g.t >= b.poz.do) { const q = b.poz.kto; b.poz = null; /* kryjący poszedł za pierwszym krokiem: im gorzej czyta grę, tym częściej traci pół kroku */ if (q && q.stun <= 0 && !q.a && !g.steruje(q) && g.odl(q, z.c.p[0], z.c.p[1]) < blisko + 0.6 && g.los.szansa(kl(0.42 + 0.6 * (um(z.u.ust) - um(q.u.kryc)), 0.1, 0.8))) { q.stun = 0.16 + 0.14 * g.los.n(); g.licz("~nabrany ruchem"); } return false; } g.idz(z, b.poz.x, b.poz.z, 4.4, 1); return true;
}
