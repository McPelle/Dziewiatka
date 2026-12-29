// Test silnika bez grafiki: pełne mecze Ekstraklasy z prawdziwymi składami, tą samą pętlą co scena (gotowa → krokMinuty → minuta).
import { nowaGra } from "../../../src/engine/swiat";
import { rozpocznijMeczNaZywo, krokMinuty, type MeczLive } from "../../../src/engine/meczNaZywo";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import type { StanGry } from "../../../src/engine/types";
import { kluczMinuty, odgrywaczMeczu, przedMinuta, ustawieniaGry, wejscieMinuty, znani } from "../podlaczenie/most2";
import type { OdgrywaczGra } from "../silnik/odgrywaczGra";

export interface WynikTestu { gole: [number, number]; strz: number; celne: number; rozne: number; faule: number; spalone: number; zolte: number; czerwone: number; pod: number; podC: number; pos: number; xg: number; zmiany: number; min: number; krokow: number; ms: number; bledy: string[]; dystans: number; sprinty: number; vMax: number; wGrze: number }
export const przygotuj = () => wczytajDaneGry();
let swiat: StanGry | null = null;
/** Jeden mecz SI–SI od pierwszego do ostatniego gwizdka. */
export function mecz(nr: number, minuty = 3): WynikTestu {
  let a = 1000 + nr; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const s = (swiat ??= nowaGra("Test silnika")); s.mojKlub = s.ligi[1].kluby[0]; const l = s.ligi[0].kluby, d = l[nr % l.length], g = l[(nr * 7 + 1 + (nr % l.length)) % l.length === nr % l.length ? (nr + 1) % l.length : (nr * 7 + 1 + (nr % l.length)) % l.length];
  const kond = Object.fromEntries(Object.values(s.zawodnicy).filter((z) => z.klubId === d || z.klubId === g).map((z) => [z.id, z.kondycja])); for (const id of Object.keys(kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = 95;
  ustawieniaGry.minuty = minuty; const m: MeczLive = rozpocznijMeczNaZywo(s, d, g, { ziarno: 7000 + nr } as never), od = odgrywaczMeczu(s, m, { sedziowie: false }) as unknown as OdgrywaczGra, znaniTu = () => znani(od as unknown as Parameters<typeof znani>[0]);
  const t0 = Date.now(), bledy: string[] = []; let n = 0, przed: ReturnType<typeof przedMinuta> | null = null; let wGrze = 0;
  while (!m.koniec && n < 60 * 60 * minuty * 8) {
    if (od.gotowa) { przed ??= przedMinuta(m); krokMinuty(s, m); if (kluczMinuty(m) !== przed.klucz) { od.minuta(wejscieMinuty(s, m, przed, znaniTu())); przed = null; } }
    od.krok(1 / 60); n++; if (od.g.faza === "gra") wGrze++;
    if (n % 600 === 0) for (const c of od.ciala.values()) if (!Number.isFinite(c.p[0] + c.p[1] + c.v[0])) { bledy.push(`NaN ${c.id}`); break; }
    if (bledy.length) break;
  }
  if (!m.koniec) bledy.push(`mecz nie skończony (min ${m.min}, połowa ${m.polowa}, faza ${od.g.faza})`);
  if (od.g.dr[0].gole !== m.gd || od.g.dr[1].gole !== m.gg) bledy.push(`wynik boiska ${od.g.dr[0].gole}:${od.g.dr[1].gole} ≠ mecz ${m.gd}:${m.gg}`);
  if (m.gole.length !== m.gd + m.gg) bledy.push("lista goli ≠ wynik"); const na = new Set([...m.dom.naBoisku, ...m.gosc.naBoisku]); for (const id of od.ciala.keys()) if (!na.has(id)) { bledy.push("na boisku ktoś spoza składu"); break; }
  const S = m.staty, st = od.g.dr.map((D) => D.st), c = [...od.ciala.values()].filter((x) => !x.bramkarz); for (const [id, k] of Object.entries(kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k;
  return { gole: [m.gd, m.gg], strz: S.strz[0] + S.strz[1], celne: S.celne[0] + S.celne[1], rozne: S.rozne[0] + S.rozne[1], faule: S.faule[0] + S.faule[1], spalone: S.spalone[0] + S.spalone[1], zolte: m.kartki.filter((k) => k.typ === "zolta").length, czerwone: m.kartki.filter((k) => k.typ === "czerwona").length, pod: st[0].pod + st[1].pod, podC: st[0].podC + st[1].podC, pos: S.posD / Math.max(1, S.posN), xg: S.xg[0] + S.xg[1], zmiany: m.dom.zmiany + m.gosc.zmiany, min: m.min, krokow: n, ms: Date.now() - t0, bledy, dystans: c.reduce((q, x) => q + x.dystans, 0) / c.length, sprinty: c.reduce((q, x) => q + x.sprinty, 0) / c.length, vMax: Math.max(...c.map((x) => x.vSzczyt)), wGrze: wGrze / n };
}
