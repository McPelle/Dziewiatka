// Pomiar P52 (łatka 2.1.20): model szybki (zagrajMecz — Poisson z siły składów) vs model na żywo (rozpocznijMeczNaZywo →
// dograjDoKonca) na tych samych parach, z izolacją stanu zawodników. Mierzy: gole, W/R/P gospodarza, 0:0, żółte, czerwone,
// urazy na mecz. Wynik zapisuje do src/engine/statystykiMeczu/pomiarModeli.json (czyta go gra: ostrzeżenie w ustawieniach
// trybu meczów tła i w relacji meczu liczonego modelem szybkim).
// Uruchom: npx tsx scripts/statystyki-meczu/pomiar-modeli.ts [--mecze 300] [--ziarno 2120] [--zapisz]
import fs from "node:fs";
import path from "node:path";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { formacjaAI } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
import type { PomiarModeli, MiaryModelu } from "../../src/engine/statystykiMeczu/modele";

const arg = process.argv.slice(2);
const opt = (n: string, d: number) => { const i = arg.indexOf(`--${n}`); return i >= 0 ? Number(arg[i + 1]) : d; };
const N = opt("mecze", 300), ZIARNO = opt("ziarno", 2120), SZCZEBLE = opt("szczeble", 4);

interface Agr { m: number; gole: number; wd: number; rem: number; wg: number; zero: number; zolte: number; czerwone: number; urazy: number }
const nowy = (): Agr => ({ m: 0, gole: 0, wd: 0, rem: 0, wg: 0, zero: 0, zolte: 0, czerwone: 0, urazy: 0 });
function dodaj(a: Agr, gd: number, gg: number, zo: number, cz: number, ur: number) {
  a.m++; a.gole += gd + gg; if (gd > gg) a.wd++; else if (gd === gg) a.rem++; else a.wg++; if (gd + gg === 0) a.zero++;
  a.zolte += zo; a.czerwone += cz; a.urazy += ur;
}
const r2 = (x: number) => Math.round(x * 100) / 100;
const miary = (a: Agr): MiaryModelu => ({
  mecze: a.m, gole: r2(a.gole / a.m), wygraneGosp: r2((100 * a.wd) / a.m), remisy: r2((100 * a.rem) / a.m), wygraneGosci: r2((100 * a.wg) / a.m),
  zeroZero: r2((100 * a.zero) / a.m), zolte: r2(a.zolte / a.m), czerwone: r2(a.czerwone / a.m), urazy: r2(a.urazy / a.m),
});
function izoluj(s: StanGry, ...kluby: string[]) {
  const kop = kluby.flatMap((k) => s.kluby[k].zawodnicy).map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => JSON.parse(JSON.stringify(z)));
  const kl = kluby.map((k) => JSON.parse(JSON.stringify(s.kluby[k])));
  const wiad = s.wiadomosci.length;
  return () => { for (const z of kop) s.zawodnicy[z.id] = z; for (const k of kl) s.kluby[k.id] = k; s.wiadomosci.splice(0, s.wiadomosci.length - wiad); };
}
function pary(s: StanGry, poziom: number, n: number): [string, string][] {
  const l = s.ligi[poziom - 1]; if (!l) return [];
  const w: [string, string][] = [];
  while (w.length < n) for (const kol of l.terminarz) for (const p of kol) if (w.length < n && p[0] !== s.mojKlub && p[1] !== s.mojKlub) w.push(p);
  return w;
}

ustawZiarno(ZIARNO);
const s = nowaGra("Pomiar modeli");
s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0]; // klub gracza spoza badanych par
const wynik: PomiarModeli = { wersja: 1, ziarno: ZIARNO, meczeNaSzczebel: N, szczeble: [] };
const druz = (id: string) => ({ klubId: id, sklad: autoSklad(s, id, formacjaAI(id)), formacja: formacjaAI(id), nastawienie: "zrownowazone" as const });
for (let p = 1; p <= Math.min(SZCZEBLE, s.ligi.length); p++) {
  const A = nowy(), B = nowy();
  for (const [d, g] of pary(s, p, N)) {
    let prz = izoluj(s, d, g);
    const w = zagrajMecz(s, druz(d), druz(g), true);
    const zd = w.zdarzenia ?? [];
    dodaj(A, w.gd, w.gg, zd.filter((e) => e.typ === "zolta").length, zd.filter((e) => e.typ === "czerwona").length, zd.filter((e) => e.typ === "kontuzja").length);
    prz();
    prz = izoluj(s, d, g);
    s.licznikDni = (s.licznikDni ?? 0) + 1; // P43: inne ziarno meczu dla powtórzonej pary
    const m = rozpocznijMeczNaZywo(s, d, g, { tlo: true }); dograjDoKonca(s, m);
    dodaj(B, m.gd, m.gg, m.kartki.filter((k) => k.typ === "zolta").length, m.kartki.filter((k) => k.typ === "czerwona").length, m.urazy.length);
    prz();
  }
  wynik.szczeble.push({ poziom: p, szybki: miary(A), naZywo: miary(B) });
  console.log(`[${p}] szybki ${JSON.stringify(miary(A))}\n    naŻywo ${JSON.stringify(miary(B))}`);
}
if (arg.includes("--zapisz")) {
  const plik = path.join(__dirname, "../../src/engine/statystykiMeczu/pomiarModeli.json");
  fs.writeFileSync(plik, JSON.stringify(wynik, null, 1) + "\n");
  console.log("zapisano", plik);
}
