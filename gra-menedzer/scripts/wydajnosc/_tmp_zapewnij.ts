import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
import { zapewnijUmiejetnosci } from "../../src/engine/umiejetnosci";
import { zapewnijBiografie } from "../../src/engine/generatorKarier/biografia";
const s = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
for (let i = 0; i < 50; i++) dalejDzien(s);
const N = 200;
const nowe = typeof (zapewnijDna as any).length === "number" && (zapewnijDna as any).length >= 2;
for (const [n, f] of [["stare-styl", () => { zapewnijUmiejetnosci(s); zapewnijDna(s as any); zapewnijBiografie(s); }], ["lista", () => { const o = Object.values(s.zawodnicy); zapewnijUmiejetnosci(s, o as any); (zapewnijDna as any)(s, o); (zapewnijBiografie as any)(s, o); }]] as const) {
  f(); const t = performance.now(); for (let i = 0; i < N; i++) f(); console.log(n, ((performance.now() - t) / N).toFixed(3), "ms", nowe);
}
ustawZiarno(0);
