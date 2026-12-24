// Pkt 47 cz. 2 (sesja 2): czy ta sama osoba powtarza tę samą kwestię w sezonie? Kariera menedżera przez N dni; z każdej
// NOWEJ wiadomości (skrzynka) wyciągamy cytaty „…” z mówiącym tuż przed nimi („Jan Kowalski: „…”” albo „Jan Kowalski — „…””)
// i liczymy powtórzenia par (mówiący, kwestia). Cytaty krótsze niż 25 znaków (okrzyki, hasła) pomijamy.
// npx tsx scripts/jezyk/powtorkiKwestii.ts [dni=300] [ziarno=47] [raport.json]
import fs from "fs";
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";
import type { Wiadomosc } from "../../src/engine/types";

export function powtorkiKwestii(dni: number, ziarno: number) {
  const s = swiatKariery(ziarno, "menedzer"), byly = new WeakSet<Wiadomosc>(), pary = new Map<string, number>(), bezMowcy = new Map<string, number>();
  let cytatow = 0;
  for (let i = 0; i < dni; i++) {
    const sez = s.sezon; dalejDzien(s); if (s.sezon !== sez) break; // jeden sezon
    for (const w of s.wiadomosci) {
      if (byly.has(w)) continue; byly.add(w);
      for (const m of w.tekst.matchAll(/(?:([A-ZŁŚŻŹĆ][\p{L}'-]+ [A-ZŁŚŻŹĆ][\p{L}'-]+(?:-[A-ZŁŚŻŹĆ][\p{L}'-]+)?)\s*(?::|—|–|-)\s*)?„([^”]{25,})”/gu)) {
        cytatow++;
        if (m[1]) { const k = `${m[1]}|${m[2]}`; pary.set(k, (pary.get(k) ?? 0) + 1); } else bezMowcy.set(m[2], (bezMowcy.get(m[2]) ?? 0) + 1);
      }
    }
  }
  const powt = [...pary].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  const powtB = [...bezMowcy].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  return { dzien: s.dzien, cytatow, par: pary.size, powtorzonychPar: powt.length, powt, bezMowcy: bezMowcy.size, powtBezMowcy: powtB };
}
if (require.main === module) {
  const r = powtorkiKwestii(Number(process.argv[2] ?? 300), Number(process.argv[3] ?? 47));
  console.log(`cytatów ${r.cytatow}; par (osoba, kwestia) ${r.par}, powtórzonych ${r.powtorzonychPar}; cytatów bez mówcy ${r.bezMowcy}, powtórzonych ${r.powtBezMowcy.length}`);
  for (const [k, n] of r.powt.slice(0, 15)) console.log(`${n}× ${k.replace("|", ": „")}”`.slice(0, 200));
  for (const [k, n] of r.powtBezMowcy.slice(0, 15)) console.log(`${n}× (bez mówcy) „${k}”`.slice(0, 200));
  if (process.argv[4]) fs.writeFileSync(process.argv[4], JSON.stringify(r, null, 1));
}
