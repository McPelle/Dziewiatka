// Szybki mecz reprezentacji: bez podanego stadionu gospodarz gra na swoim prawdziwym obiekcie; źródło: ten sam zapis co w „Meczach świata”.
import { wczytajReprezentacjeZ } from "../src/engine/reprezentacjeZagraniczne";
import { KRAJE_SWIATA, nazwaRz } from "../src/engine/generatorSwiataReprezentacji";
(async () => {
  let bl = 0, z = 0, bez: string[] = [];
  for (const k of KRAJE_SWIATA.filter((x) => x.fifa && !x.zawieszony)) {
    const r = await wczytajReprezentacjeZ(nazwaRz(k.kod), "2026-12-04"); const st = r?.kategorie.A?.stadiony?.[0];
    if (k.kod === "POL") { console.log("POL:", st?.nazwa, st?.miasto, st?.pojemnosc); if (!/Narodowy/.test(st?.nazwa ?? "") || st?.miasto !== "Warszawa") { bl++; console.log("✗ Polska bez Narodowego"); } }
    if (st?.nazwa) z++; else bez.push(k.kod);
  }
  console.log(`stadion gospodarza: ${z} krajów, bez: ${bez.length} ${bez.slice(0, 20).join(" ")}`); console.log(`${bl} błędów`); process.exit(bl ? 1 : 0);
})();
