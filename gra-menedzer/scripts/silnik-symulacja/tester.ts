// Tester „Silnik i symulacja” — porównanie modelu meczu tła (zagrajMecz) z meczem na żywo (krokMinuty) na tych samych parach,
if (process.env.BF) (globalThis as any).__BEZ_FORM = true;
// rozkład wyników wg szczebla, czas symulacji, spalone z pozycji, blok/pressing, fizyka zagrań, trener AI.
// Użycie: npx tsx scripts/silnik-symulacja/tester.ts [porownaj|czas|spalone|wszystko] [--mecze N] [--ziarno Z]
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { formacjaAI } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";

const arg = process.argv.slice(2);
const tryb = arg.find((a) => !a.startsWith("--")) ?? "wszystko";
const opt = (n: string, d: number) => { const i = arg.indexOf(`--${n}`); return i >= 0 ? Number(arg[i + 1]) : d; };
const N = opt("mecze", 1200);

interface Agr { m: number; gole: number; dom: number; gosc: number; rem: number; wd: number; wg: number; zero: number; duze: number; spal: number; xg: number; strz: number; rozk: Record<string, number> }
const nowy = (): Agr => ({ m: 0, gole: 0, dom: 0, gosc: 0, rem: 0, wd: 0, wg: 0, zero: 0, duze: 0, spal: 0, xg: 0, strz: 0, rozk: {} });
function dodaj(a: Agr, gd: number, gg: number, spal = 0, xg = 0, strz = 0) {
  a.m++; a.gole += gd + gg; a.dom += gd; a.gosc += gg; if (gd === gg) a.rem++; else if (gd > gg) a.wd++; else a.wg++;
  if (gd + gg === 0) a.zero++; if (gd + gg >= 6) a.duze++; a.spal += spal; a.xg += xg; a.strz += strz;
  const k = `${Math.min(gd, 5)}:${Math.min(gg, 5)}`; a.rozk[k] = (a.rozk[k] ?? 0) + 1;
}
const opis = (a: Agr) => `mecze ${a.m} | gole ${(a.gole / a.m).toFixed(2)} (gosp ${(a.dom / a.m).toFixed(2)}, gość ${(a.gosc / a.m).toFixed(2)}) | W/R/P gosp ${(100 * a.wd / a.m).toFixed(0)}/${(100 * a.rem / a.m).toFixed(0)}/${(100 * a.wg / a.m).toFixed(0)}% | 0:0 ${(100 * a.zero / a.m).toFixed(1)}% | 6+ ${(100 * a.duze / a.m).toFixed(1)}%` + (a.strz ? ` | strzały ${(a.strz / a.m).toFixed(1)} xG ${(a.xg / a.m).toFixed(2)} spalone ${(a.spal / a.m).toFixed(1)}` : "");
const top = (a: Agr) => Object.entries(a.rozk).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${(100 * v / a.m).toFixed(1)}%`).join(", ");

/** Izolacja meczów: zapamiętuje zawodników obu klubów (kondycja, kartki, urazy, forma…) i przywraca ich po meczu. */
function izoluj(s: StanGry, ...kluby: string[]) {
  const kop = kluby.flatMap((k) => s.kluby[k].zawodnicy).map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => JSON.parse(JSON.stringify(z)));
  const kl = kluby.map((k) => JSON.parse(JSON.stringify({ ...s.kluby[k], zawodnicy: s.kluby[k].zawodnicy })));
  return () => { for (const z of kop) s.zawodnicy[z.id] = z; for (const k of kl) s.kluby[k.id] = k; };
}

function pary(s: StanGry, poziom: number, n: number): [string, string][] {
  const l = s.ligi[poziom - 1]; if (!l) return [];
  const w: [string, string][] = [];
  for (let r = 0; w.length < n; r++) for (const kol of l.terminarz) for (const p of kol) { if (w.length < n) w.push(p); }
  return w;
}

function porownaj() {
  const s = nowaGra("Tester");
  const mojDomyslny = s.ligi[s.ligi.length - 1].kluby[0];
  s.mojKlub = mojDomyslny; // drużyna gracza spoza badanych par (tylko AI vs AI)
  console.log(`\n=== Tło (zagrajMecz) vs na żywo (krokMinuty) — ${N} meczów na szczebel, te same pary ===`);
  let tT = 0, tL = 0, nT = 0, nL = 0;
  for (let p = 1; p <= Math.min(9, s.ligi.length); p++) {
    const lista = pary(s, p, N).filter(([d, g]) => d !== s.mojKlub && g !== s.mojKlub);
    if (!lista.length) continue;
    const A = nowy(), B = nowy();
    let t0 = performance.now();
    for (const [d, g] of lista) {
      const przywroc = izoluj(s, d, g);
      const w = zagrajMecz(s, { klubId: d, sklad: autoSklad(s, d, formacjaAI(d)), formacja: formacjaAI(d), nastawienie: "zrownowazone" }, { klubId: g, sklad: autoSklad(s, g, formacjaAI(g)), formacja: formacjaAI(g), nastawienie: "zrownowazone" }, false);
      dodaj(A, w.gd, w.gg); przywroc();
    }
    tT += performance.now() - t0; nT += lista.length;
    const nLive = Math.min(lista.length, Math.max(200, Math.round(N / 2)));
    t0 = performance.now();
    for (const [d, g] of lista.slice(0, nLive)) {
      const przywroc = izoluj(s, d, g);
      const m = rozpocznijMeczNaZywo(s, d, g); dograjDoKonca(s, m); przywroc();
      dodaj(B, m.gd, m.gg, m.staty.spalone[0] + m.staty.spalone[1], m.staty.xg[0] + m.staty.xg[1], m.staty.strz[0] + m.staty.strz[1]);
    }
    tL += performance.now() - t0; nL += nLive;
    console.log(`\n[${p}] ${s.ligi[p - 1].nazwa}`);
    console.log(`  tło    : ${opis(A)}\n           ${top(A)}`);
    console.log(`  żywo   : ${opis(B)}\n           ${top(B)}`);
  }
  console.log(`\nCzas: tło ${(tT / nT).toFixed(3)} ms/mecz, na żywo ${(tL / nL).toFixed(2)} ms/mecz (×${((tL / nL) / (tT / nT)).toFixed(0)})`);
}

if (tryb === "porownaj" || tryb === "wszystko") porownaj();
