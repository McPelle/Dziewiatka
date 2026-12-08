// Zapis kariery z prawdziwego silnika do testu stabilności w przeglądarce (sesja.cjs wstrzykuje go do IndexedDB).
//   npx tsx scripts/stabilnosc/zapis.ts <ekstraklasa|iii|b> <dni> <plik.json> [ziarno]
// Mierzy też rozmiar zapisu i czas JSON.stringify/parse (autozapis gry robi to po każdej zmianie).
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { startKariery } from "../testy-gry/kariera";

const [poz = "iii", dniTxt = "60", plik = "/dev/stdout", ziarnoTxt = "4242"] = process.argv.slice(2);
const ziarno = Number(ziarnoTxt) >>> 0;
const sc0 = SCIEZKI[ziarno % SCIEZKI.length];
const sonda = nowaGra("Sonda", sc0);
const re = poz === "ekstraklasa" ? /Ekstraklasa/ : poz === "iii" ? /3\. Liga|III liga/i : /Klasa B/i;
const idx = sonda.ligi.findIndex((l) => re.test(l.nazwa));
const poziom = idx >= 0 ? idx + 1 : sonda.ligi.length;
const s = startKariery({ nr: 0, ziarno, woj: "", sciezkaId: sc0.id, poziom, typ: "istniejacy", tryb: "kariera", klubIdx: ziarno % 7 });
ustawZiarno(ziarno);
const dni = Number(dniTxt);
for (let i = 0; i < dni && !s.koniecSezonu; i++) dalejDzien(s);
przywrocLosowosc();
const t0 = performance.now(); const json = JSON.stringify(s); const t1 = performance.now(); JSON.parse(json); const t2 = performance.now();
fs.writeFileSync(plik, json);
const k = s.kluby[s.mojKlub];
console.error(`zapis: ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa}), sezon ${s.sezon}, kolejka ${s.kolejka}, ${Math.round(json.length / 1024)} KB, stringify ${Math.round(t1 - t0)} ms, parse ${Math.round(t2 - t1)} ms`);
