// Tester „Silnik i symulacja” — porównanie modelu meczu tła (zagrajMecz) z meczem na żywo (krokMinuty) na tych samych parach,
// rozkład wyników wg szczebla, czas symulacji, spalone z pozycji, blok/pressing, fizyka zagrań, trener AI.
// Użycie: npx tsx scripts/silnik-symulacja/tester.ts [porownaj|czas|spalone|wszystko] [--mecze N] [--ziarno Z]
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { dograjDoKonca, krokMinuty, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { formacjaAI } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
import { warstwaSezonow } from "../laboratorium/silnik";
import { wzorce } from "../laboratorium/wzorce";
import { wymusTrybTla, type TrybTla } from "../../src/engine/silnikSymulacja";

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

/** Pełne sezony kalendarza (dalejDzien) — przed/po: mecze tła modelem szybkim vs modelem na żywo; wzorce z laboratorium. */
function sezon() {
  const tryby = (arg.find((a) => a.startsWith("--tryby="))?.slice(8) ?? "szybki,wszystko").split(",") as TrybTla[];
  const ile = opt("sezony", 1);
  const wyn: Record<string, ReturnType<typeof warstwaSezonow>> = {};
  for (const tr of tryby) {
    wymusTrybTla(tr);
    const t0 = performance.now();
    const cl = console.log; console.log = () => {}; console.warn = () => {};
    wyn[tr] = warstwaSezonow(ile); console.log = cl;
    const ms = performance.now() - t0, mecze = Object.values(wyn[tr].poziomy).reduce((a, p) => a + p.mecze.mecze, 0);
    console.log(`[${tr}] ${ile} sez., ${mecze} meczów ligowych, ${(ms / 1000).toFixed(1)} s (${(ms / Math.max(1, mecze)).toFixed(1)} ms/mecz z całym dniem gry)`);
  }
  wymusTrybTla(null);
  const pct = (a: number, b: number) => (100 * a / Math.max(1, b)).toFixed(0);
  for (const p of Object.keys(wyn[tryby[0]].poziomy).map(Number).sort((a, b) => a - b)) {
    const W = wzorce(p);
    console.log(`\n[${p}] wzorzec: gole ${W.goleNaMecz?.wartosc}±${W.goleNaMecz?.tol}, gosp/remis ${W.wygraneGospPct?.wartosc}/${W.remisyPct?.wartosc}%, 0:0 ${W.zeroZeroPct?.wartosc}%, mistrz ${W.mistrzPktNaMecz?.wartosc} pkt/m`);
    for (const tr of tryby) {
      const P = wyn[tr].poziomy[p]; const M = P.mecze; if (!M.mecze) continue;
      const mistrz = P.mistrz.length ? (P.mistrz.reduce((a, b) => a + b, 0) / P.mistrz.length).toFixed(2) : "—";
      console.log(`  ${tr.padEnd(9)} mecze ${M.mecze} | gole ${(M.gole / M.mecze).toFixed(2)} | W/R/P gosp ${pct(M.dom, M.mecze)}/${pct(M.remis, M.mecze)}/${pct(M.gosc, M.mecze)}% | 0:0 ${(100 * M.zero / M.mecze).toFixed(1)}% | 5+ ${(100 * M.piecPlus / M.mecze).toFixed(1)}% | mistrz ${mistrz} pkt/m | ${M.najczestsze(4).map((x) => `${x.wynik} ${x.pct}%`).join(", ")}`);
    }
  }
}

/** Spalone z pozycji, blok, trener AI, fizyka zagrań — mecze na żywo (z relacją) na wybranych szczeblach. */
function spalone() {
  const s = nowaGra("Tester"); s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0];
  const ile = Math.min(400, opt("mecze", 150));
  const przyklady = new Map<string, string[]>();
  for (const p of [1, 4, 7, 8]) {
    const l = s.ligi[p - 1]; if (!l) continue;
    let sp = 0, bl = 0, fz = 0, pk = 0, ust = 0, lin: Record<string, number[]> = {}, n = 0;
    for (const [d, g] of pary(s, p, ile)) {
      if (d === s.mojKlub || g === s.mojKlub) continue;
      const przywroc = izoluj(s, d, g);
      const m = rozpocznijMeczNaZywo(s, d, g);
      let ostSek: unknown = null;
      while (!m.koniec) {
        krokMinuty(s, m);
        if (m.sekwencja !== ostSek) { ostSek = m.sekwencja; for (const q of m.sekwencja) { pk++; if (q.fiz) fz++; } }
        if (m.blok) for (const sd of ["dom", "gosc"] as const) { const z = sd === "dom" ? m.dom : m.gosc; (lin[z.nastawienie] ??= []).push(m.blok[sd].linia); }
      }
      n++; sp += m.staty.spalone[0] + m.staty.spalone[1];
      for (const c of m.komentarz) {
        const k = c.tekst.startsWith("🚩") ? "spalony" : c.tekst.startsWith("🙈") ? "puszczony" : c.tekst.startsWith("📏") ? "linia" : c.tekst.startsWith("📐 Zmiana ustawienia") || /zamyka mecz/.test(c.tekst) ? "ustawienie" : c.tekst.startsWith("📐") ? "blok" : "";
        if (!k) continue; if (k === "blok") bl++; if (k === "ustawienie") ust++;
        const t = przyklady.get(k) ?? []; if (t.length < 4 && Math.random() < 0.1) t.push(`[${p}] ${c.min} ${c.tekst}`); przyklady.set(k, t);
      }
      przywroc();
    }
    const sr = (x: number[]) => (x.reduce((a, b) => a + b, 0) / Math.max(1, x.length)).toFixed(1);
    console.log(`[${p}] ${l.nazwa}: ${n} meczów | spalone ${(sp / n).toFixed(2)}/mecz | zmiany ustawienia AI ${(ust / n).toFixed(2)}/mecz | komentarze bloku ${(bl / n).toFixed(2)}/mecz | fizyka zagrań ${(100 * fz / Math.max(1, pk)).toFixed(0)}% punktów`);
    console.log(`     linia obrony (m od bramki) wg nastawienia: ${Object.entries(lin).map(([k, v]) => `${k} ${sr(v)}`).join(", ")}`);
  }
  console.log("\nPrzykłady relacji:"); for (const [k, v] of przyklady) for (const x of v) console.log(`  (${k}) ${x}`);
}

if (tryb === "spalone" || tryb === "wszystko") spalone();
if (tryb === "porownaj" || tryb === "wszystko") porownaj();
if (tryb === "sezon" || tryb === "wszystko") sezon();
