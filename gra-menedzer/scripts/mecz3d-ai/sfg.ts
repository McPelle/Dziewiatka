// Laboratorium sesji 6: ustawienie przy stałych fragmentach w meczu 3D na odgrywaczu sesji 4 — rożne (ilu atakujących i broniących
// w polu karnym, krótkie rozegranie), rzuty wolne w strefie strzału (mur: liczba, odległość od piłki — Przepis 13: ≥ 9,15 m).
// Wymaga rdzenia sesji 4 (gałąź scalona z claude/sesja4-mecz). Uruchom: npx tsx scripts/mecz3d-ai/sfg.ts [--mecze 6]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "6"), POZIOM = +arg("poziom", "1");
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sciezka = "../../src/ui/mecz3d/most";
type C = { id: string; sd: 0 | 1; p: [number, number]; bramkarz: boolean };
const HX = 52.5, POLE_GL = 16.5, POLE_SZ = 20.16;
(async () => {
  const most = await import(sciezka).catch(() => null);
  if (!most) { console.log("Brak rdzenia sesji 4 — uruchom na gałęzi scalonej z claude/sesja4-mecz."); return; }
  const s = nowaGra("Laboratorium SFG"); const liga = s.ligi[POZIOM - 1]; s.mojKlub = liga.kluby[0];
  const r = { krotkieWykon: 0, rozneWykon: 0, rozne: 0, atak: 0, obr: 0, krotkie: 0, wolne: 0, mur: 0, murMin: [] as number[], blizej: 0 };
  let kol = 0, n = 0;
  while (n < MECZE) {
    const pary = liga.terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) {
      if (n >= MECZE) break; n++;
      const m = rozpocznijMeczNaZywo(s, d, g); m.tlo = true;
      const o = most.odgrywaczMeczu(s, m, { tryb: "pelny", aiSesji6: true }) as { t: number; ciala: Map<string, C>; pilka: { p: [number, number, number] }; zdarzenia: { t: number; typ: string; sd?: 0 | 1; x: number; z: number }[]; minuta: (w: unknown) => void; krok: (dt: number) => void; gotowa: boolean };
      let ostatni = 0; const czeka: { t: number; typ: string; sd: 0 | 1; x: number; z: number }[] = [];
      while (!m.koniec) {
        const { wejscie } = most.nastepnaMinuta(s, m, most.znani(o)); o.minuta(wejscie);
        let k = 0; while (!o.gotowa && k < 60 * 240) { o.krok(1 / 60); k++;
          for (; ostatni < o.zdarzenia.length; ostatni++) { const z = o.zdarzenia[ostatni]; if ((z.typ === "rozny" || z.typ === "wolny") && z.sd !== undefined) czeka.push({ t: z.t, typ: z.typ, sd: z.sd, x: z.x, z: z.z }); }
          while (czeka.length && o.t >= czeka[0].t + 20) { // ~8 s przed wykonaniem (przerwa rożnego 28 s, wolnego 30 s)
            const e = czeka.shift()!; const sx = Math.sign(e.x || 1); const pole = [...o.ciala.values()];
            const wPolu = (c: C) => sx * c.p[0] > HX - POLE_GL && Math.abs(c.p[1]) < POLE_SZ;
            if (e.typ === "rozny") { r.rozne++; r.atak += pole.filter((c) => c.sd === e.sd && wPolu(c)).length; r.obr += pole.filter((c) => c.sd !== e.sd && wPolu(c)).length;
              if (pole.some((c) => c.sd === e.sd && Math.hypot(c.p[0] - e.x, c.p[1] - e.z) > 2 && Math.hypot(c.p[0] - e.x, c.p[1] - e.z) < 14 && !wPolu(c))) r.krotkie++; }
            else if (HX - sx * e.x < 35) { r.wolne++; const ob = pole.filter((c) => c.sd !== e.sd && !c.bramkarz).map((c) => Math.hypot(c.p[0] - e.x, c.p[1] - e.z));
              const mur = ob.filter((dd) => dd >= 8 && dd <= 11).length; r.mur += mur; r.murMin.push(Math.min(...ob)); if (Math.min(...ob) < 9.15 - 0.5) r.blizej++; }
          } }
      }
      { const zd = o.zdarzenia as { t: number; typ: string; dl?: number }[]; for (let i = 0; i < zd.length; i++) if (zd[i].typ === "rozny") { const nx = zd.slice(i + 1).find((q) => q.typ === "podanie" || q.typ === "strzal"); if (nx?.typ === "podanie") { r.rozneWykon++; if ((nx.dl ?? 99) < 20) r.krotkieWykon++; } } }
      console.log(`mecz ${n} gotowy`);
    }
  }
  const sr = (x: number) => (x / Math.max(1, r.rozne)).toFixed(1);
  console.log(`ROŻNE (${r.rozne}): w polu karnym atakujących ${sr(r.atak)}, broniących ${sr(r.obr)}; z opcją krótkiego rozegrania ${(100 * r.krotkie / Math.max(1, r.rozne)).toFixed(0)}%`);
  console.log(`ROŻNE wykonane: pierwsze podanie < 20 m (krótkie rozegranie) ${(100 * r.krotkieWykon / Math.max(1, r.rozneWykon)).toFixed(0)}% z ${r.rozneWykon} — Premier League: 18,5% (2024/25), 18,8% (2023/24), 17,7% (2022/23)`);
  console.log(`WOLNE w strefie strzału (${r.wolne}): w murze (8–11 m od piłki) ${(r.mur / Math.max(1, r.wolne)).toFixed(1)}; najbliższy rywal ${(r.murMin.reduce((p, q) => p + q, 0) / Math.max(1, r.murMin.length)).toFixed(1)} m; bliżej niż 9,15 m: ${r.blizej}`);
})();
