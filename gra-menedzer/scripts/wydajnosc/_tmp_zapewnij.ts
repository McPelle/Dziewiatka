import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
import { zapewnijUmiejetnosci } from "../../src/engine/umiejetnosci";
import { zapewnijBiografie } from "../../src/engine/generatorKarier/biografia";
import { zarejestrujFormacjeWlasne } from "../../src/engine/taktyka";
const s = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
for (let i = 0; i < 50; i++) dalejDzien(s);
const N = 200;
for (const [n, f] of [["dna", () => zapewnijDna(s as any)], ["umiej", () => zapewnijUmiejetnosci(s)], ["bio", () => zapewnijBiografie(s)], ["form", () => zarejestrujFormacjeWlasne(s)]] as const) {
  f(); const t = performance.now(); for (let i = 0; i < N; i++) f(); console.log(n, ((performance.now() - t) / N).toFixed(3), "ms");
}
ustawZiarno(0);
