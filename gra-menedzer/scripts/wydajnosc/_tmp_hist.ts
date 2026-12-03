import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { historiaKlubu } from "../../src/engine/generatorSwiata/historia";
const s = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
for (let i = 0; i < 50; i++) dalejDzien(s);
const ids = Object.keys(s.kluby).slice(0, 40);
for (const id of ids) historiaKlubu(s, id);
const k0 = s.kolejka; const N = 20; let t = performance.now();
for (let r = 0; r < N; r++) { s.kolejka = 1000 + r; for (const id of ids) historiaKlubu(s, id); }
console.log("historia/klub (cache miss)", ((performance.now() - t) / N / ids.length).toFixed(3), "ms");
s.kolejka = k0;
let wolan = 0; const org = (historiaKlubu as any);
ustawZiarno(0);
import * as H from "../../src/engine/generatorSwiata/historia";
import { faktyKlubu, mediaKlubu } from "../../src/engine/generatorSwiata/fakty";
{
  const kl = ids.map((id) => s.kluby[id]);
  const T = (n: string, f: (k: any) => unknown) => { const t = performance.now(); for (let r = 0; r < 10; r++) for (const k of kl) f(k); console.log(n, ((performance.now() - t) / 10 / kl.length).toFixed(3)); };
  T("fakty", (k) => faktyKlubu(s, k));
  T("media", (k) => mediaKlubu(s, faktyKlubu(s, k)));
  T("legendy", (k) => H.legendyKlubu(s, k));
  T("postacie", (k) => H.postacieKlubu(s, k));
  T("rywalizacje", (k) => H.rywalizacjeKlubu(s, k));
  T("tradycje", (k) => H.tradycjeKlubu(s, k));
  T("sezony", (k) => H.sezonyKlubu(s, k));
  T("rekordW", (k) => H.rekordWygranej(s, k));
}
import { jestDerby } from "../../src/engine/derby";
import { wspolrzedneMiasta as wsp, odlegloscMiast as odl } from "../../src/data/miasta";
{
  const kl = ids.map((id) => s.kluby[id]); const all = Object.values(s.kluby);
  let t = performance.now(); for (const k of kl) for (const o of all) jestDerby(s, k.id, o.id); console.log("derby/klub", ((performance.now() - t) / kl.length).toFixed(3));
  t = performance.now(); for (const k of kl) for (const o of all) { wsp(o.miasto, o.woj); odl(k.miasto, o.miasto, k.woj, o.woj); } console.log("odl/klub", ((performance.now() - t) / kl.length).toFixed(3));
}
