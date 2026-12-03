import { nowaGra } from "../../../src/engine/swiat";
import { SCIEZKI } from "../../../src/data/sciezki";
import { rozpocznijKariere } from "../../../src/engine/sezon";
import { kadraSedziow, aktywni, KLASY, rozliczSezonSedziow } from "../../../src/engine/generatorSedziow";
import { wczytajRealnychZpn } from "../../../src/engine/generatorSedziow/realniZpn";
console.warn = () => {};
void (async () => { await wczytajRealnychZpn();
for (const f of ["Racibórz II"]) {
  const sc = SCIEZKI.find((x) => x.nazwa.includes(f))!;
  const s = nowaGra("T", sc); const dol = s.ligi[s.ligi.length - 1]; rozpocznijKariere(s, dol.kluby[1]);
  const k = kadraSedziow(s);
  const st = () => KLASY.map((kl) => { const a = aktywni(k).filter((o) => o.klasa === kl); return `${kl}:${a.filter((o) => o.real != null).length}r+${a.filter((o) => o.real == null && o.rola==="glowny").length}g+${a.filter((o) => o.real == null && o.rola!=="glowny").length}a(r:${a.filter((o)=>o.real!=null&&o.rola!=="glowny").length})`; }).join(" ");
  console.log(sc.nazwa, Object.keys(k.osoby).length, JSON.stringify(k).length, st());
  for (let i = 0; i < 3; i++) { rozliczSezonSedziow(s); s.sezon++; console.log("  po", i + 1, st(), Object.keys(k.osoby).length); }
}})();
