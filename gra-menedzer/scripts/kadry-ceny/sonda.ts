import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, wartosc } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, cenaKupna, cenaWywolawcza } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
const log = console.log; console.log = () => {}; console.warn = () => {};
ustawZiarno(7);
const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
const s = nowaGra("Jan", sc);
rozpocznijKariere(s, s.ligi[0].kluby[3]);
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
function stat(t: string) {
  log(`--- ${t} (sezon ${s.sezon}) ---`);
  for (const l of s.ligi) {
    const kl = l.kluby.map((id) => s.kluby[id]).filter((k) => k && !k.rezerwaDla);
    const n = kl.map((k) => k.zawodnicy.length);
    const ws = kl.flatMap((k) => k.zawodnicy.map((id) => s.zawodnicy[id])).filter(Boolean);
    const ce = ws.map((z) => cenaWywolawcza(s, z.id)); const wa = ws.map((z) => wartosc(z));
    log(`${l.poziom} ${l.nazwa.slice(0, 28).padEnd(28)} kadra min/med/max ${Math.min(...n)}/${med(n)}/${Math.max(...n)}  wartość med ${med(wa)} max ${Math.max(...wa)}  cena wyw. med ${med(ce)} max ${Math.max(...ce)}  klauzule ${ws.filter((z) => z.klauzula).length} med ${med(ws.filter((z) => z.klauzula).map((z) => z.klauzula!))}`);
  }
}
stat("start");
const w0 = wpisyTransferow(s).length;
for (let d = 0; d < 380; d++) { if (s.koniecSezonu) nowySezon(s); dalejDzien(s); }
stat("po sezonie");
const w = wpisyTransferow(s).slice(w0);
const byT: Record<string, number[]> = {};
for (const x of w) if (x.k) (byT[x.t + "@" + (x.do ?? "")] ??= []).push(x.k);
const kw = w.filter((x) => x.k && x.k > 0).sort((a, b) => b.k! - a.k!).slice(0, 25);
for (const x of kw) log(`${x.t} ${x.n} ${x.w}l u${x.u} ${x.od} -> ${x.do} ${x.k}`);
log("typy", Object.entries(w.reduce((a, x) => { a[x.t] = (a[x.t] ?? 0) + 1; return a; }, {} as Record<string, number>)));
