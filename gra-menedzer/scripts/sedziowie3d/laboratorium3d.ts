// Laboratorium sesji 6 (obszar D) NA ODGRYWACZU SESJI 4: prawdziwy ruch zawodników i piłki z rdzenia 3D (src/ui/mecz3d) +
// intencje zespołu sędziowskiego (engine/aiSedziow3d) → dystans sędziego i asystentów w 90 minut.
// Wymaga rdzenia sesji 4 (gałąź claude/sesja4-mecz scalona z claude/sesja6-taktyka) — moduły rdzenia ładowane dynamicznie.
// Uruchom: npx tsx scripts/sedziowie3d/laboratorium3d.ts [--mecze 6] [--poziom 1] [--ai-sesja6]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { decyzjeSedziow, zespolSedziowski3D, type MigawkaSedziow, type SedziaMigawki, type ZdarzenieMeczu } from "../../src/engine/aiSedziow3d";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "6"), POZIOM = +arg("poziom", "1"), AI6 = process.argv.includes("--ai-sesja6");
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const sciezka = "../../src/ui/mecz3d/most";
type Ciało = { id: string; sd: 0 | 1; p: [number, number]; bramkarz: boolean };
(async () => {
  const most = await import(sciezka).catch(() => null);
  if (!most) { console.log("Brak rdzenia sesji 4 (src/ui/mecz3d/most) — uruchom na gałęzi scalonej z claude/sesja4-mecz."); return; }
  const s = nowaGra("Laboratorium Sędziów 3D"); const liga = s.ligi[POZIOM - 1]; s.mojKlub = liga.kluby[0];
  const HZ: Record<string, number> = {}; const km: Record<string, number[]> = {}, hir: Record<string, number[]> = {}; const odl: number[] = [];
  let kol = 0, n = 0;
  while (n < MECZE) {
    const pary = liga.terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) {
      if (n >= MECZE) break; n++;
      const m = rozpocznijMeczNaZywo(s, d, g); m.tlo = true;
      const o = most.odgrywaczMeczu(s, m, { tryb: "pelny", aiSesji6: AI6 }) as { t: number; ciala: Map<string, Ciało>; pilka: { p: [number, number, number] }; zdarzenia: ZdarzenieMeczu[]; druzyny: { kier: 1 | -1 }[]; posiadanie: number[]; ostSd: 0 | 1 | null; minuta: (w: unknown) => void; krok: (dt: number) => void; gotowa: boolean };
      const zesp = zespolSedziowski3D(s, m);
      const sed: SedziaMigawki[] = [{ id: "S", p: [0, 8], kondycja: 1 }, { id: "A1", p: [10, 35], kondycja: 1 }, { id: "A2", p: [-10, -35], kondycja: 1 }];
      const dist: Record<string, number> = {}, szyb: Record<string, number> = {}; let sOdl = 0, nO = 0, tAi = -1;
      const DT = 1 / 60, CO = 0.2; let intencje: ReturnType<typeof decyzjeSedziow>["intencje"] = [];
      while (!m.koniec) {
        const { wejscie } = most.nastepnaMinuta(s, m, most.znani(o));
        o.minuta(wejscie);
        let k = 0;
        while (!o.gotowa && k < 60 * 240) {
          o.krok(DT); k++;
          if (o.t - tAi >= CO) {
            tAi = o.t;
            const ciala = [...o.ciala.values()];
            const mg: MigawkaSedziow = { t: o.t, ziarno: `lab3d|${n}`, pilka: { p: o.pilka.p }, posiada: o.ostSd,
              druzyny: [0, 1].map((sd) => ({ sd: sd as 0 | 1, kier: o.druzyny[sd].kier, zawodnicy: ciala.filter((c) => c.sd === sd).map((c) => ({ id: c.id, p: [c.p[0], c.p[1]] as [number, number], bramkarz: c.bramkarz })) })) as MigawkaSedziow["druzyny"],
              zdarzenia: o.zdarzenia.filter((z) => o.t - z.t < 15).slice(-12), sedziowie: sed, tryb: "pelny" };
            intencje = decyzjeSedziow(mg, zesp).intencje;
            const S = sed[0]; sOdl += Math.hypot(S.p[0] - o.pilka.p[0], S.p[1] - o.pilka.p[2]); nO++;
          }
          for (const q of intencje) {
            const sd = sed.find((x) => x.id === q.id); if (!sd) continue;
            const dx = q.ruch.cel[0] - sd.p[0], dz = q.ruch.cel[1] - sd.p[1], L = Math.hypot(dx, dz), st = Math.min(L, q.ruch.v * DT);
            if (L > 1e-6) sd.p = [sd.p[0] + dx / L * st, sd.p[1] + dz / L * st];
            dist[q.id] = (dist[q.id] ?? 0) + st; if (q.ruch.v > 5.5) { szyb[q.id] = (szyb[q.id] ?? 0) + st; if (q.id === "S") { const k = q.zadanie.split(":")[0].slice(0, 30); HZ[k] = (HZ[k] ?? 0) + st; } }
          }
        }
      }
      const skala = 90 * 60 / Math.max(1, o.t);
      for (const id of Object.keys(dist)) { (km[id] ??= []).push(dist[id] * skala / 1000); (hir[id] ??= []).push((szyb[id] ?? 0) * skala / 1000); }
      odl.push(sOdl / Math.max(1, nO));
      console.log(`mecz ${n}: ` + Object.keys(dist).map((id) => `${id} ${(dist[id] * skala / 1000).toFixed(2)} km`).join(" · ") + ` · czas odgrywania ${(o.t / 60).toFixed(0)} min`);
    }
  }
  if (process.argv.includes("--zadania")) console.log("sędzia > 19,8 km/h wg zadania [km]:", Object.entries(HZ).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / 1000).toFixed(2)}`).join(" · "));
  const sr = (x: number[]) => (x.reduce((p, q) => p + q, 0) / x.length).toFixed(2);
  console.log(`ŚREDNIO (${n} meczów, poziom ${POZIOM}): ` + Object.keys(km).map((id) => `${id} ${sr(km[id])} km (> 19,8 km/h ${sr(hir[id])} km)`).join(" · ") + ` · sędzia od piłki ${sr(odl)} m`);
})();
