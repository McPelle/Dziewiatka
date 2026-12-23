// Laboratorium sesji 6: kształt drużyny AI w meczu 3D na odgrywaczu sesji 4 — długość i szerokość bloku (w posiadaniu / w obronie),
// wysokość linii obrony, odległość linii obrony od piłki, wprowadzanie piłki przez bramkarza (krótko / długo).
// Wymaga rdzenia sesji 4 (gałąź scalona z claude/sesja4-mecz). Uruchom: npx tsx scripts/mecz3d-ai/ksztalt.ts [--mecze 6] [--ai-sesja6]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "6"), POZIOM = +arg("poziom", "1"), AI6 = process.argv.includes("--ai-sesja6");
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sciezka = "../../src/ui/mecz3d/most";
type C = { id: string; sd: 0 | 1; p: [number, number]; bramkarz: boolean };
(async () => {
  const most = await import(sciezka).catch(() => null);
  if (!most) { console.log("Brak rdzenia sesji 4 — uruchom na gałęzi scalonej z claude/sesja4-mecz."); return; }
  const s = nowaGra("Laboratorium kształtu"); const liga = s.ligi[POZIOM - 1]; s.mojKlub = liga.kluby[0];
  const acc = { pos: { L: [] as number[], W: [] as number[] }, obr: { L: [] as number[], W: [] as number[] }, linia: { pos: [] as number[], obr: [] as number[] }, odPilki: [] as number[], liniaSr: [] as number[], LsrObr: [] as number[], gkKrotko: 0, gkDlugo: 0 };
  let kol = 0, n = 0;
  while (n < MECZE) {
    const pary = liga.terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) {
      if (n >= MECZE) break; n++;
      const m = rozpocznijMeczNaZywo(s, d, g); m.tlo = true;
      const o = most.odgrywaczMeczu(s, m, { tryb: "pelny", aiSesji6: AI6 }) as { t: number; ciala: Map<string, C>; pilka: { p: [number, number, number] }; druzyny: { kier: 1 | -1 }[]; ostSd: 0 | 1 | null; zdarzenia: { t: number; typ: string; kto?: string; x: number; z: number; dl?: number }[]; minuta: (w: unknown) => void; krok: (dt: number) => void; gotowa: boolean };
      let tNext = 0; const L2 = 52.5;
      while (!m.koniec) {
        const { wejscie } = most.nastepnaMinuta(s, m, most.znani(o)); o.minuta(wejscie);
        let k = 0; while (!o.gotowa && k < 60 * 240) { o.krok(1 / 60); k++;
          if (o.t >= tNext && o.ostSd != null) { tNext = o.t + 1;
            for (const sd of [0, 1] as const) { const kier = o.druzyny[sd].kier; const pole = [...o.ciala.values()].filter((c) => c.sd === sd && !c.bramkarz);
              if (pole.length < 8) continue; const xs = pole.map((c) => kier * c.p[0]), zs = pole.map((c) => c.p[1]);
              const L = Math.max(...xs) - Math.min(...xs), W = Math.max(...zs) - Math.min(...zs), linia = Math.min(...xs) + L2; // od własnej linii bramkowej
              const f = o.ostSd === sd ? "pos" : "obr"; acc[f].L.push(L); acc[f].W.push(W); acc.linia[f].push(linia);
              if (f === "obr") { const bx = kier * o.pilka.p[0] + L2; acc.odPilki.push(bx - linia); if (bx > 35 && bx < 70) { acc.liniaSr.push(linia); acc.LsrObr.push(L); } } } } }
      }
      const gk = new Set([...o.ciala.values()].filter((c) => c.bramkarz).map((c) => c.id));
      const zd = o.zdarzenia; for (let i = 0; i < zd.length; i++) { const z = zd[i]; if (z.typ !== "podanie" || !z.kto || !gk.has(z.kto)) continue; const dl = z.dl ?? 0; if (dl >= 32) acc.gkDlugo++; else acc.gkKrotko++; }
      console.log(`mecz ${n} gotowy`);
    }
  }
  const sr = (x: number[]) => (x.reduce((p, q) => p + q, 0) / Math.max(1, x.length)).toFixed(1);
  console.log(`W POSIADANIU: długość ${sr(acc.pos.L)} m, szerokość ${sr(acc.pos.W)} m, linia obrony ${sr(acc.linia.pos)} m od własnej bramki`);
  console.log(`W OBRONIE: długość ${sr(acc.obr.L)} m, szerokość ${sr(acc.obr.W)} m, linia obrony ${sr(acc.linia.obr)} m, piłka ${sr(acc.odPilki)} m przed linią`);
  console.log(`W OBRONIE, piłka w środkowej tercji (35–70 m od naszej bramki): linia obrony ${sr(acc.liniaSr)} m, długość ${sr(acc.LsrObr)} m (próbek ${acc.liniaSr.length})`);
  console.log(`BRAMKARZ: podania krótkie (< 32 m, próg Opta) ${acc.gkKrotko}, długie ${acc.gkDlugo} (${(100 * acc.gkDlugo / Math.max(1, acc.gkKrotko + acc.gkDlugo)).toFixed(0)}% długich)`);
})();
