import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { brakiLicencyjne } from "../../src/engine/sztab";
ustawZiarno(5);
const sc = SCIEZKI.find((x) => x.id === "krakow-i")!;
for (const pz of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const s = nowaGra("T", sc); const l = s.ligi[pz - 1]; if (!l) continue;
  rozpocznijKariere(s, l.kluby[0]);
  console.log(pz, l.nazwa, "licencja", s.trenerLicencja, "braki sztabu:", brakiLicencyjne(s).map((b) => b.opis).join("; ") || "brak");
}
