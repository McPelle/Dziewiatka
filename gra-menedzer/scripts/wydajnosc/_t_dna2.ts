import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
const s: any = startKariery(zKodu("20261203:slaskie-b-bytom:4:istniejacy:kariera:0"));
let dni = 0, zm = 0, czas = 0; const wolne: number[] = [];
const ids = () => new Set(Object.keys(s.zawodnicy));
let pop = ids();
for (let i = 0; i < 300 && !s.koniecSezonu; i++) {
  dalejDzien(s); dni++;
  const t = performance.now(); const n = zapewnijDna(s); const dt = performance.now() - t; czas += dt;
  const nowe = ids(); let dod = 0; for (const x of nowe) if (!pop.has(x)) dod++; pop = nowe;
  if (n) zm++;
  if (i % 40 === 0 || dt > 8) wolne.push(Math.round(dt * 10) / 10), console.log("dzień", i, "n", n, "ms", dt.toFixed(1), "nowi zawodnicy", dod);
}
console.log({ dni, dniZeZmiana: zm, srMs: (czas / dni).toFixed(2) });
ustawZiarno(0);
