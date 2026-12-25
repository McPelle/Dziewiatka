// Sesja 2 (2.1.25): zapis kariery menedżera po N sezonach z PRACUJĄCYM trenerem — do pomiarów ekranów (Mój klub, Skład) na
// dużym zapisie. Gdy trener zostanie zwolniony, przejmuje pierwszy wolny klub z listy, którą gra pokazuje zwolnionemu
// (wolneKlubyDlaZwolnionego → przejmijKlub, jak wybór gracza). Zapis jak autozapis (JSON stanu po doZapisu), gzip.
//   npx tsx scripts/zapis-migracje/sezonyZTrenerem.ts <wyj.json.gz> [sezony=10] [ziarno=4242]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import zlib from "node:zlib";
import * as Z from "../../src/ui/zapis";
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
const [wyj, sezT = "10", ziarnoT = "4242"] = process.argv.slice(2); const SEZ = Number(sezT);
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
(async () => {
  await Z.wczytajDaneGry();
  const s = cisza(() => swiatKariery(Number(ziarnoT), "menedzer")); let sez = 0, d = 0, zwolnien = 0;
  while (sez < SEZ && d < SEZ * 400) {
    ustawZiarno(Number(ziarnoT) * 1000 + d);
    if (s.zwolniony) { const w = cisza(() => wolneKlubyDlaZwolnionego(s)); if (!w.length) { console.log("brak wolnych klubów — koniec"); break; } cisza(() => przejmijKlub(s, w[0])); zwolnien++; }
    if (s.koniecSezonu) { cisza(() => nowySezon(s)); s.koniecSezonu = false; sez++; } else cisza(() => dalejDzien(s));
    d++;
  }
  const t = JSON.stringify(Z.doZapisu(s)); fs.writeFileSync(wyj, zlib.gzipSync(t));
  const k = s.kluby[s.mojKlub];
  console.log(`${sez} sezonów, ${d} dni, zwolnień ${zwolnien}; klub ${k.nazwa} (poziom ${k.poziom}), kadra ${k.zawodnicy.length}, zwolniony ${!!s.zwolniony}; ${(t.length / 1048576).toFixed(1)} MB`);
})();
