// Łatka 1.10 (równowaga): skąd się bierze morale i forma — klub gracza (bot AUTO) vs kluby AI jego ligi.
// Przechwytuje każdą zmianę z.forma / z.morale zawodników ligi gracza (akcesory na obiektach), grupuje po miejscu
// w kodzie (plik:linia ze stosu) i sumuje na zawodnika kadry (gracz vs średni klub AI). Pokazuje, których bodźców
// kluby AI nie dostają.
//   npx tsx scripts/asystent-auto/zrodlaMorale.ts [--ziarno 2026] [--klub "Górnik Zabrze"] [--dni 400]
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };

async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, mojaLiga } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  console.warn = () => {};
  ustawZiarno(Number(opt("ziarno", "2026")));
  const s = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i"));
  const nazwa = opt("klub", "Górnik Zabrze");
  const klub = Object.values(s.kluby).find((k) => k.nazwa === nazwa && k.poziom === 1) ?? Object.values(s.kluby).find((k) => k.poziom === 1)!;
  rozpocznijKariere(s, klub.id);
  const liga = mojaLiga(s);
  const klubyLigi = new Set(liga.kluby);
  // suma[pole][miejsce] = [delta gracza, delta AI]
  const suma: Record<string, Map<string, [number, number]>> = { forma: new Map(), morale: new Map() };
  const miejsce = () => {
    const st = (new Error().stack ?? "").split("\n").slice(3, 6);
    const l = st.find((x) => !x.includes("zrodlaMorale")) ?? st[0] ?? "?";
    const m = l.match(/src\/engine\/(.+?):(\d+)/); const f = l.match(/at (\S+)/);
    return m ? `${m[1]}:${m[2]} ${f?.[1] ?? ""}` : l.trim();
  };
  const owin = (z: Record<string, unknown>) => {
    for (const pole of ["forma", "morale"]) {
      let v = z[pole] as number;
      Object.defineProperty(z, pole, { configurable: true, enumerable: true, get: () => v, set: (n: number) => {
        const d = n - (v ?? 0); v = n; if (!d) return;
        const kid = z.klubId as string; if (!klubyLigi.has(kid)) return;
        const k = miejsce(); const a = suma[pole].get(k) ?? [0, 0];
        a[kid === s.mojKlub ? 0 : 1] += d; suma[pole].set(k, a);
      } });
    }
  };
  const owiniete = new Set<string>();
  const owinWszystkich = () => { for (const id of liga.kluby) for (const zid of s.kluby[id]?.zawodnicy ?? []) if (!owiniete.has(zid) && s.zawodnicy[zid]) { owiniete.add(zid); owin(s.zawodnicy[zid] as unknown as Record<string, unknown>); } };
  owinWszystkich();
  const dni = Number(opt("dni", "400"));
  // przebieg sezonu: średnia forma i morale 14 najlepszych zdrowych (gracz | AI) co kilka kolejek
  const top = (id: string) => (s.kluby[id]?.zawodnicy ?? []).map((x) => s.zawodnicy[x]).filter((z) => z && z.kontuzja === 0).sort((a, b) => b.umiej - a.umiej).slice(0, 14);
  const sr = (zs: { forma: number; morale: number }[]) => [zs.reduce((a, z) => a + z.forma, 0) / Math.max(1, zs.length), zs.reduce((a, z) => a + (z.morale ?? 68), 0) / Math.max(1, zs.length)];
  let kol = -1;
  const migawka = (et: string) => {
    const [fg, mg] = sr(top(s.mojKlub)); const ai = liga.kluby.filter((x) => x !== s.mojKlub).map((x) => sr(top(x)));
    console.log(`${et.padEnd(14)} forma ${fg.toFixed(2)} vs AI ${(ai.reduce((a, x) => a + x[0], 0) / ai.length).toFixed(2)} · morale ${mg.toFixed(1)} vs AI ${(ai.reduce((a, x) => a + x[1], 0) / ai.length).toFixed(1)}`);
  };
  migawka("start");
  for (let d = 0; d < dni && !s.koniecSezonu; d++) {
    dalejDzien(s); if (d % 7 === 0) owinWszystkich();
    if (s.kolejka !== kol && [1, 3, 6, 10, 15, 20, 25, 30].includes(s.kolejka)) { kol = s.kolejka; migawka(`kolejka ${s.kolejka}`); }
  }
  przywrocLosowosc();
  const nAI = liga.kluby.length - 1;
  const kadra = (id: string) => s.kluby[id]?.zawodnicy.length ?? 25;
  const kG = kadra(s.mojKlub), kAI = liga.kluby.filter((x) => x !== s.mojKlub).reduce((a, x) => a + kadra(x), 0) / nAI;
  for (const pole of ["forma", "morale"]) {
    console.log(`\n== ${pole}: suma zmian na zawodnika kadry w sezonie (gracz | średni klub AI | różnica) ==`);
    const rows = [...suma[pole].entries()].map(([k, [g, a]]) => [k, g / kG, a / nAI / kAI] as const).sort((x, y) => Math.abs(y[1] - y[2]) - Math.abs(x[1] - x[2]));
    let tg = 0, ta = 0;
    for (const [k, g, a] of rows) { tg += g; ta += a; if (Math.abs(g) + Math.abs(a) > 0.05) console.log(`${g.toFixed(2).padStart(8)} ${a.toFixed(2).padStart(8)} ${(g - a).toFixed(2).padStart(8)}  ${k}`); }
    console.log(`${tg.toFixed(2).padStart(8)} ${ta.toFixed(2).padStart(8)} ${(tg - ta).toFixed(2).padStart(8)}  RAZEM`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
