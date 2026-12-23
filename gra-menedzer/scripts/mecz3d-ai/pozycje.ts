// Laboratorium sesji 6: bieg z wysoką intensywnością (> 14,4 km/h) wg pozycji w meczu 3D na odgrywaczu sesji 4 — porównanie
// z Bradley i in. 2009 (J Sports Sci 27: 159–168, Premier League 2005/06, 28 meczów, 370 zawodników): boczni pomocnicy 3138 m,
// środkowi pomocnicy 2825, boczni obrońcy 2605, napastnicy 2341, środkowi obrońcy 1834 m na mecz.
// Wymaga rdzenia sesji 4 (gałąź scalona z claude/sesja4-mecz). Uruchom: npx tsx scripts/mecz3d-ai/pozycje.ts [--mecze 6]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { przydzielSloty } from "../../src/engine/mecz";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "6");
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GRUPA: Record<string, string> = { SO: "SO", LO: "BO", PO: "BO", LWA: "BO", PWA: "BO", DP: "SP", SP: "SP", OP: "SP", LP: "BP", PP: "BP", LS: "BP", PS: "BP", NAP: "N", DN: "N" };
const BRADLEY: Record<string, number> = { BP: 3138, SP: 2825, BO: 2605, N: 2341, SO: 1834 };
const NAZWA: Record<string, string> = { BP: "boczni pomocnicy / skrzydłowi", SP: "środkowi pomocnicy", BO: "boczni obrońcy / wahadłowi", N: "napastnicy", SO: "środkowi obrońcy" };
const sciezka = "../../src/ui/mecz3d/most";
type C = { id: string; p: [number, number]; bramkarz: boolean };
(async () => {
  const most = await import(sciezka).catch(() => null);
  if (!most) { console.log("Brak rdzenia sesji 4 — uruchom na gałęzi scalonej z claude/sesja4-mecz."); return; }
  const s = nowaGra("Laboratorium pozycji"); const liga = s.ligi[0]; s.mojKlub = liga.kluby[0];
  const hir: Record<string, number> = {}, czas: Record<string, number> = {}; const okres = [0, 0, 0, 0, 0, 0], czasO = [0, 0, 0, 0, 0, 0], spr = [0, 0, 0, 0, 0, 0]; const wSpr = new Set<string>();
  let kol = 0, n = 0;
  while (n < MECZE) {
    const pary = liga.terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) {
      if (n >= MECZE) break; n++;
      const m = rozpocznijMeczNaZywo(s, d, g); m.tlo = true;
      const grupa = new Map<string, string>();
      for (const z of [m.dom, m.gosc]) for (const r of przydzielSloty(s, z.naBoisku, z.formacja)) if (r.id && GRUPA[r.slot]) grupa.set(r.id, GRUPA[r.slot]);
      const o = most.odgrywaczMeczu(s, m, { tryb: "pelny", aiSesji6: true }) as { ciala: Map<string, C>; minuta: (w: unknown) => void; krok: (dt: number) => void; gotowa: boolean };
      const pop = new Map<string, [number, number]>(); const dt = 1 / 60;
      while (!m.koniec) {
        const { wejscie } = most.nastepnaMinuta(s, m, most.znani(o)); o.minuta(wejscie);
        let k = 0; while (!o.gotowa && k < 60 * 240) { o.krok(dt); k++;
          for (const c of o.ciala.values()) { const gr = grupa.get(c.id); if (!gr) continue; const pp = pop.get(c.id);
            if (pp) { const v = Math.hypot(c.p[0] - pp[0], c.p[1] - pp[1]) / dt; if (v > 4) hir[gr] = (hir[gr] ?? 0) + v * dt; czas[gr] = (czas[gr] ?? 0) + dt; const ok = Math.min(5, Math.floor(((m.polowa >= 2 ? 45 : 0) + Math.min(45, m.min - (m.polowa >= 2 ? 45 : 0))) / 15.0001)); if (v > 4) okres[ok] += v * dt; czasO[ok] += dt; if (v > 25 / 3.6 && !wSpr.has(c.id)) { wSpr.add(c.id); spr[ok]++; } else if (v < 23 / 3.6) wSpr.delete(c.id); }
            pop.set(c.id, [c.p[0], c.p[1]]); } }
      }
      console.log(`mecz ${n} gotowy`);
    }
  }
  const na90 = (g: string) => (hir[g] ?? 0) / Math.max(1, czas[g] ?? 0) * 5400;
  const gr = Object.keys(BRADLEY), sr = gr.reduce((x, g) => x + na90(g), 0) / gr.length, srB = gr.reduce((x, g) => x + BRADLEY[g], 0) / gr.length;
  const o15 = okres.map((x, i) => x / Math.max(1, czasO[i]) * 900); const s15 = spr.map((x, i) => x / Math.max(1, czasO[i]) * 900); console.log(`SPRINTY > 25 km/h wg 15 min (na zawodnika): ${s15.map((x) => x.toFixed(1)).join(" / ")} — ostatnie vs pierwsze: ${(100 * (s15[5] / Math.max(0.01, s15[0]) - 1)).toFixed(0)}% (Bradley 2009: bieg > 19,8 km/h −15…−30% w 75–90′)`); console.log(`BIEG > 14,4 km/h wg 15 min (m na zawodnika na 15 min): ${o15.map((x) => x.toFixed(0)).join(" / ")} — ostatnie 15 vs pierwsze 15: ${(100 * (o15[5] / Math.max(1, o15[0]) - 1)).toFixed(0)}% (Bradley 2009, boczni pomocnicy: −26%)`);
  for (const g of gr) console.log(`${NAZWA[g]}: ${na90(g).toFixed(0)} m / 90 min (×${(na90(g) / sr).toFixed(2)}), Bradley ${BRADLEY[g]} m (×${(BRADLEY[g] / srB).toFixed(2)})`);
})();
