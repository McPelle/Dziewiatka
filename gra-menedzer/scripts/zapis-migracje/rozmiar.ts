// G2-B (sesja 2): rozmiar zapisu kariery po kolejnych sezonach (JSON.stringify stanu — jak autozapis) i szacunek miejsca
// w IndexedDB: zapis główny + roboczy (na czas zapisu) + 3 autozapisy pierścienia + kopia zapasowa (ui/zapis, P117).
//   npx tsx scripts/zapis-migracje/rozmiar.ts [sezony=5] [menedzer|zawodnik]
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import zlib from "node:zlib";
import fs from "node:fs";
const SEZ = Number(process.argv[2] ?? 5), TRYB = (process.argv[3] ?? "menedzer") as "menedzer" | "zawodnik";
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const s = cisza(() => swiatKariery(4242, TRYB));
const mb = (n: number) => (n / 1048576).toFixed(2) + " MB";
const pomiar = (et: string) => { const t = JSON.stringify(s); const gz = zlib.gzipSync(t).length; console.log(`${et}: zapis ${mb(t.length)} (gzip ${mb(gz)}) · w IndexedDB ok. ${mb(t.length * 5)} (główny + 3 autozapisy + kopia; +1 roboczy na czas zapisu)`); return t.length; };
const wyniki: number[] = [pomiar("start")];
for (let sez = 1; sez <= SEZ; sez++) {
  let d = 0; while (!s.koniecSezonu && d < 420) { cisza(() => (TRYB === "zawodnik" ? dalejDzienZawodnika(s) : dalejDzien(s))); d++; }
  wyniki.push(pomiar(`po sezonie ${sez} (${s.sezon}/${(s.sezon + 1) % 100}, ${d} dni)`));
  // DZ_ZRZUT=<katalog>: zapis stanu po sezonach 1 i ostatnim (do pomiaru czasu wczytania na słabym telefonie)
  if (process.env.DZ_ZRZUT && (sez === 1 || sez === SEZ)) fs.writeFileSync(`${process.env.DZ_ZRZUT}/${TRYB}-sezon${sez}.json.gz`, zlib.gzipSync(JSON.stringify(s)));
  if (TRYB === "zawodnik") { s.koniecSezonu = true; cisza(() => dalejDzienZawodnika(s)); } else cisza(() => nowySezon(s));
}
console.log(`WYNIK ${TRYB}: ${wyniki.map(mb).join(" → ")}; przyrost na sezon średnio ${mb((wyniki[wyniki.length - 1] - wyniki[0]) / SEZ)}`);
