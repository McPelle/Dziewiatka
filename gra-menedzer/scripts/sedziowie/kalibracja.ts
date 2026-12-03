// Laboratorium kalibracji kartek PRZED / PO generatorze sędziów — ten sam silnik, to samo ziarno losowania,
// różni się tylko wpływ profilu sędziego (ustawGeneratorSedziow(false) = zachowanie sprzed generatora).
//   npx tsx scripts/sedziowie/kalibracja.ts [--poziom 1,4,7,9] [--mecze 1500] [--na-zywo 120] [--ziarno 7]
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { formacjaAI } from "../../src/engine/sezon";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { ustawGeneratorSedziow } from "../../src/engine/generatorSedziow";
import type { StanGry } from "../../src/engine/types";

console.log = ((orig) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) orig(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {};
const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const POZ = arg("poziom", "1,4,7,9").split(",").map(Number);
const MECZE = Number(arg("mecze", "1500")), LIVE = Number(arg("na-zywo", "120")), ZIARNO = arg("ziarno", "7");
const pisz = (t: string) => console.log("§" + t);

function ziarno(z: string) {
  let a = [...z].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const druz = (s: StanGry, id: string) => ({ klubId: id, sklad: autoSklad(s, id, formacjaAI(id)), formacja: formacjaAI(id), nastawienie: "zrownowazone" as const });
const odnowa = (s: StanGry, kl: string[]) => { for (const k of kl) for (const id of s.kluby[k]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) { z.kondycja = 100; z.kontuzja = 0; z.uraz = undefined; z.zawieszenie = 0; } } };

interface St { n: number; zolte: number[]; czerwone: number; karne: number }
const nowe = (): St => ({ n: 0, zolte: [], czerwone: 0, karne: 0 });

function szybkie(poziom: number, ile: number): St {
  const st = nowe();
  while (st.n < ile) {
    const s = nowaGra("Laboratorium"); const liga = s.ligi[poziom - 1]; if (!liga) break;
    for (let r = 0; r < liga.terminarz.length && st.n < ile; r++) {
      s.kolejka = r;
      for (const [d, g] of liga.terminarz[r]) {
        if (d === PAUZA || g === PAUZA || !s.kluby[d] || !s.kluby[g]) continue;
        const w = zagrajMecz(s, druz(s, d), druz(s, g), true, { domAtut: 1.12 });
        const z = w.zdarzenia ?? [];
        st.n++; st.zolte.push(z.filter((e) => e.typ === "zolta").length); st.czerwone += z.filter((e) => e.typ === "czerwona").length; st.karne += z.filter((e) => e.typ === "karny").length;
      }
      odnowa(s, liga.kluby);
    }
  }
  return st;
}
function naZywo(poziom: number, ile: number): St {
  const st = nowe();
  while (st.n < ile) {
    const s = nowaGra("Laboratorium"); const liga = s.ligi[poziom - 1]; if (!liga) break; s.mojKlub = liga.kluby[0];
    for (let r = 0; r < liga.terminarz.length && st.n < ile; r++) {
      s.kolejka = r;
      for (const [d, g] of liga.terminarz[r]) {
        if (st.n >= ile || d === PAUZA || g === PAUZA || d === s.mojKlub || g === s.mojKlub) continue;
        const m = rozpocznijMeczNaZywo(s, d, g); dograjDoKonca(s, m);
        st.n++; st.zolte.push(m.kartki.filter((k) => k.typ === "zolta").length); st.czerwone += m.kartki.filter((k) => k.typ === "czerwona").length;
        st.karne += m.komentarz.filter((c) => c.typ === "karny" && c.tekst.includes("RZUT KARNY")).length;
      }
      odnowa(s, liga.kluby);
    }
  }
  return st;
}
const opis = (st: St) => {
  const mu = st.zolte.reduce((a, b) => a + b, 0) / Math.max(1, st.n);
  const war = st.zolte.reduce((a, b) => a + (b - mu) ** 2, 0) / Math.max(1, st.n - 1);
  return { zolte: mu, czerwone: st.czerwone / Math.max(1, st.n), karne: st.karne / Math.max(1, st.n), dysp: mu ? war / mu : 0 };
};
const f = (x: number) => x.toFixed(3);
const roz = (a: number, b: number) => `${b >= a ? "+" : ""}${(((b - a) / Math.max(1e-9, a)) * 100).toFixed(1)}%`;

pisz(`Kalibracja kartek PRZED/PO generatorze sędziów (ziarno ${ZIARNO}; szybka symulacja: ${MECZE}/szczebel, na żywo: ${LIVE}/szczebel)`);
pisz("szczebel  warstwa   | żółte/mecz przed → po        | czerwone przed → po          | karne* przed → po            | dyspersja żółtych");
for (const p of POZ) {
  for (const [nazwa, fn, ile] of [["szybka", szybkie, MECZE], ["na żywo", naZywo, LIVE]] as const) {
    if (!ile) continue;
    ustawGeneratorSedziow(false); ziarno(`${ZIARNO}:${p}:${nazwa}`); const a = opis(fn(p, ile));
    ustawGeneratorSedziow(true); ziarno(`${ZIARNO}:${p}:${nazwa}`); const b = opis(fn(p, ile));
    pisz(`${String(p).padEnd(9)} ${nazwa.padEnd(9)} | ${f(a.zolte)} → ${f(b.zolte)} (${roz(a.zolte, b.zolte)}) | ${f(a.czerwone)} → ${f(b.czerwone)} (${roz(a.czerwone, b.czerwone)}) | ${f(a.karne)} → ${f(b.karne)} (${roz(a.karne, b.karne)}) | ${a.dysp.toFixed(2)} → ${b.dysp.toFixed(2)}`);
  }
}
pisz("* karne: szybka symulacja — gole z rzutów karnych; na żywo — podyktowane rzuty karne.");
