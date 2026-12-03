import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { Session } from "node:inspector";
import fs from "node:fs";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { historiaKlubu, rywalizacjeKlubu } from "../../src/engine/generatorSwiata/historia";
const s = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
for (let i = 0; i < 50; i++) dalejDzien(s);
const ids = Object.keys(s.kluby).slice(0, 40);
for (const id of ids) historiaKlubu(s, id);
const ses = new Session(); ses.connect();
const post = (m: string, p: object = {}) => new Promise<any>((ok) => ses.post(m, p, (e, r) => ok(r)));
(async () => {
  await post("Profiler.enable"); await post("Profiler.setSamplingInterval", { interval: 100 }); await post("Profiler.start");
  const t = performance.now();
  for (let r = 0; r < 30; r++) { s.kolejka = 1000 + r; for (const id of ids) historiaKlubu(s, id); }
  console.log("ms/klub", ((performance.now() - t) / 30 / 40).toFixed(3));
  const { profile } = await post("Profiler.stop"); fs.writeFileSync(process.argv[2], JSON.stringify(profile));
  ustawZiarno(0);
})();
