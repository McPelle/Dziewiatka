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
{
  const { detale } = require("../../src/engine/umiejetnosci");
  let bezBio = 0; for (const z of Object.values(s.zawodnicy)) if (!z.bio) bezBio++;
  console.log("bezBio", bezBio, "zaw", Object.keys(s.zawodnicy).length);
  let t = performance.now(); for (let i = 0; i < N; i++) for (const z of Object.values(s.zawodnicy)) detale(z); console.log("detale only", ((performance.now() - t) / N).toFixed(3));
  t = performance.now(); let x = 0; for (let i = 0; i < N; i++) for (const z of Object.values(s.zawodnicy)) if (z.bio) x++; console.log("values loop", ((performance.now() - t) / N).toFixed(3));
}
{
  let t = performance.now(); let x = 0; for (let i = 0; i < N; i++) x += Object.values(s.zawodnicy).length; console.log("values only", ((performance.now() - t) / N).toFixed(3));
  t = performance.now(); for (let i = 0; i < N; i++) x += Object.keys(s.zawodnicy).length; console.log("keys only", ((performance.now() - t) / N).toFixed(3));
  t = performance.now(); for (let i = 0; i < N; i++) for (const k in s.zawodnicy) x++; console.log("for in", ((performance.now() - t) / N).toFixed(3));
}
