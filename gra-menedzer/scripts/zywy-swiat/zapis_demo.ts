// Zapis demonstracyjny do zrzutów UI żywego świata: kariera w niższej klasie, kilka kolejek rozegranych,
// zatrzymanie w dniu przed meczem wyjazdowym (odprawa) — „Co dziś ważne” pokazuje mecz, zbiórkę, pogodę i nieobecnych.
//   npx tsx scripts/zywy-swiat/zapis_demo.ts <plik.json> [nr_sciezki] [poziom: dol|n]
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import fs from "node:fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien, dzisiaj } from "../../src/engine/dzien";

const [plik = "zapis.json", nr = "3", poz = "dol"] = process.argv.slice(2);
ustawZiarno(20261204);
const log = console.log; console.log = () => {}; console.warn = () => {};
const sc = SCIEZKI[Number(nr) % SCIEZKI.length];
const s = nowaGra("Trener Testowy", sc);
const lg = poz === "dol" ? s.ligi[s.ligi.length - 1] : s.ligi[Number(poz) - 1];
rozpocznijKariere(s, lg.kluby[1]);
let dni = 0;
for (; dni < 400 && !s.koniecSezonu; dni++) {
  dalejDzien(s);
  if (s.okres || (s.prasa?.length ?? 0) < 4) continue;
  try {
    const d = dzisiaj(s); const l = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    const para = l.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    if (d.typ === "odprawa" && para && para[1] === s.mojKlub) break;
  } catch { /* dalej */ }
}
przywrocLosowosc();
fs.writeFileSync(plik, JSON.stringify(s));
log(`${sc.nazwa} — ${s.kluby[s.mojKlub].nazwa} (${lg.nazwa}), dni: ${dni}, kolejka ${s.kolejka + 1}, artykułów ${s.prasa?.length ?? 0}`);
