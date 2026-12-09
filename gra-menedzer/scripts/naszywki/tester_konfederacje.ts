// Tester naszywek konfederacji spoza UEFA (#1162 D, src/ui/naszywkiKonfederacji.ts):
//   npx tsx scripts/naszywki/tester_konfederacje.ts
// • pliki      — każdy plik z rejestru istnieje w assets/naszywki, proporcja w kodzie = proporcja PNG (±1%), dłuższy bok ≤ 512 px
// • katalog    — każdy klucz katalogu w rejestrze istnieje w engine/naszywkiReprezentacji (bez literówek), org się zgadza
// • edycje     — znaki edycji tylko w swoim roku (Copa 2024, PNA 2027, PA 2027, Qualifiers 2026), znaki marek w każdym roku
// • hak        — obrazEmblematu (naszywkiObraz.ts) dla odznak z kluczem katalogu: prawdziwy znak tam, gdzie jest; gdzie nie ma —
//                dotychczasowy obraz generatora (nigdy null); obrońca tytułu (wariant) nie dostaje zwykłej łaty
// • kluby      — rozgrywki klubowe (dane gotowe, gra ich nie rozgrywa): wszystkie mają obraz i pole wolne / miejsce
import "../naszywki-meczu/atrapaRN";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { NASZYWKI_KONFEDERACJI, BRAK_ORYGINALU, naszywkaKonfederacji, obrazKonfederacji, naszywkaKlubowaKonfederacji, obrazNaszywkiKonfederacji } from "../../src/ui/naszywkiKonfederacji";
import { PO_KLUCZU, wpisDlaRozgrywek } from "../../src/engine/naszywkiReprezentacji";
import { obrazEmblematu } from "../../src/ui/naszywkiObraz";
import type { Emblemat } from "../../src/engine/generatorNaszywek";

const KAT = join(__dirname, "../../assets/naszywki");
let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  BŁĄD:", opis); } };
const rozmiarPng = (p: string) => { const b = readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

console.log("== pliki");
const src = readFileSync(join(__dirname, "../../src/ui/naszywkiKonfederacji.ts"), "utf8");
for (const m of src.matchAll(/require\("\.\.\/\.\.\/assets\/naszywki\/(konf_[a-z0-9_]+\.png)"\), ([0-9 /.]+)\]/g)) {
  const p = join(KAT, m[1]); const prop = Function(`return ${m[2]}`)() as number;
  ok(existsSync(p), `brak pliku ${m[1]}`); if (!existsSync(p)) continue;
  const { w, h } = rozmiarPng(p);
  ok(Math.abs(w / h - prop) / prop < 0.01, `${m[1]}: proporcja ${(w / h).toFixed(3)} ≠ ${prop.toFixed(3)}`);
  ok(Math.max(w, h) <= 512, `${m[1]}: za duży (${w}×${h})`);
  console.log(`  ${m[1].padEnd(40)} ${w}×${h}`);
}

console.log("== katalog");
for (const n of NASZYWKI_KONFEDERACJI) for (const k of n.katalog) {
  ok(!!PO_KLUCZU[k], `${n.klucz}: klucz katalogu ${k} nie istnieje`);
  const org = PO_KLUCZU[k]?.org;
  ok(org === n.org || org === "FIFA", `${n.klucz}: org ${n.org} ≠ katalog ${org}`);
}
for (const b of BRAK_ORYGINALU) ok(!!PO_KLUCZU[b.katalog], `brak: klucz ${b.katalog} nie istnieje`);

console.log("== edycje (rok → znak)");
const PRZYPADKI: [string, string | undefined][] = [["conmebol:copa", "CONMEBOL"], ["caf:pna", "CAF"], ["afc:pa", "AFC"], ["afc:elPa", "AFC"], ["concacaf:gc", "CONCACAF"], ["concacaf:cnl", "CONCACAF"],
  ["fifa:elMs", "AFC"], ["fifa:elMs", "CONCACAF"], ["fifa:elMs", "CONMEBOL"], ["fifa:elMs", "CAF"], ["fifa:elMs", "OFC"], ["fifa:elMs", undefined], ["ofc:nc", "OFC"], ["caf:elPna", "CAF"], ["concacaf:elGc", "CONCACAF"]];
for (const [k, konf] of PRZYPADKI) {
  const lata = [2024, 2026, 2027, 2028, 2030, 2031].map((r) => `${r}:${naszywkaKonfederacji(k, r, konf)?.klucz ?? "—"}`);
  console.log(`  ${k.padEnd(14)} ${String(konf ?? "?").padEnd(9)} ${lata.join("  ")}`);
}
ok(naszywkaKonfederacji("conmebol:copa", 2024)?.klucz === "conmebol:copa:2024", "Copa 2024");
ok(naszywkaKonfederacji("conmebol:copa", 2028) === null, "Copa 2028 nie może dostać znaku 2024");
ok(naszywkaKonfederacji("caf:pna", 2027)?.klucz === "caf:pna:2027" && naszywkaKonfederacji("caf:pna", 2029) === null, "PNA tylko 2027");
ok(naszywkaKonfederacji("afc:pa", 2027) !== null && naszywkaKonfederacji("afc:pa", 2031) === null, "Puchar Azji tylko 2027");
ok(naszywkaKonfederacji("fifa:elMs", 2030, "AFC")?.klucz === "afc:eliminacje", "el. MŚ AFC → Asian Qualifiers");
ok(naszywkaKonfederacji("fifa:elMs", 2030, "CONCACAF") === null && naszywkaKonfederacji("fifa:elMs", 2026, "CONCACAF") !== null, "Concacaf Qualifiers tylko cykl 2026");
ok(naszywkaKonfederacji("fifa:elMs", 2030, "UEFA") === null && naszywkaKonfederacji("fifa:elMs", 2030) === null, "el. MŚ bez konfederacji / UEFA — bez znaku konfederacji");
ok(naszywkaKonfederacji("concacaf:gc", 2031) !== null, "Złoty Puchar — znak marki w każdym roku");

console.log("== hak obrazEmblematu (od wpisu katalogu, jak generator)");
const mecze: [string, Parameters<typeof wpisDlaRozgrywek>[0], number][] = [
  ["Złoty Puchar 2027", { repr: "kontynentalny", skrot: "Złoty Puchar", konf: "CONCACAF" }, 2027],
  ["LN CONCACAF", { repr: "kontynentalny", skrot: "LN CONCACAF", konf: "CONCACAF" }, 2027],
  ["Puchar Azji 2027", { repr: "kontynentalny", skrot: "Puchar Azji", konf: "AFC" }, 2027],
  ["El. Pucharu Azji", { repr: "eliminacjeKontynentalne", skrot: "Pucharu Azji", konf: "AFC" }, 2031],
  ["PNA 2027", { repr: "kontynentalny", skrot: "PNA", konf: "CAF" }, 2027],
  ["PNA 2029", { repr: "kontynentalny", skrot: "PNA", konf: "CAF" }, 2029],
  ["Copa América 2028", { repr: "kontynentalny", skrot: "Copa América", konf: "CONMEBOL" }, 2028],
  ["Puchar OFC", { repr: "kontynentalny", skrot: "Puchar OFC", konf: "OFC" }, 2028],
  ["El. MŚ AFC", { repr: "eliminacjeMS", konf: "AFC" }, 2030],
  ["El. MŚ CONMEBOL", { repr: "eliminacjeMS", konf: "CONMEBOL" }, 2030],
];
for (const [opis, r, rok] of mecze) {
  const w = wpisDlaRozgrywek(r);
  const e = { typ: "odznaka", wzor: r.repr === "eliminacjeMS" ? "elMs" : r.repr === "eliminacjeKontynentalne" ? "elKontynentalny" : "kontynentalny", klucz: w.klucz, rok, konf: r.konf, gosp: [] } as Emblemat;
  const k = obrazNaszywkiKonfederacji(e), o = obrazEmblematu(e);
  ok(!!o, `${opis}: brak obrazu`);
  if (k) ok(o?.uri === k.uri, `${opis}: hak nie ma pierwszeństwa`);
  console.log(`  ${opis.padEnd(20)} ${w.klucz.padEnd(15)} → ${k ? `PRAWDZIWY ${k.uri}` : `generator (${String(o?.uri).slice(0, 30)}…)`}`);
}
const obr = { typ: "odznaka", wzor: "kontynentalny", klucz: "concacaf:gc", rok: 2027, konf: "CONCACAF", wariant: "obronca" } as Emblemat;
ok(obrazNaszywkiKonfederacji(obr) === null, "obrońca tytułu nie dostaje zwykłej łaty");
ok(obrazNaszywkiKonfederacji({ typ: "tekst", tekst: "RESPECT", tlo: "#000", kolor: "#fff" }) === null, "tekst → null");

console.log("== kluby (dane gotowe)");
for (const n of NASZYWKI_KONFEDERACJI.filter((x) => x.rodzaj === "klub")) {
  const k = naszywkaKlubowaKonfederacji(n.klucz);
  ok(!!k?.obraz, `${n.klucz}: brak obrazu`); ok(!n.wGrze, `${n.klucz}: oznaczone jako w grze`);
  console.log(`  ${n.nazwa.padEnd(30)} ${n.org.padEnd(9)} pole ${n.poleCm ? n.poleCm.join("×") + " cm" : "—"}  mistrz ${n.mistrz ?? "—"}  tytuły L ${n.tytulyLewyRekaw ? "tak" : "—"}  ${n.pewnosc}`);
}
ok(obrazKonfederacji("nieistnieje") === null, "nieznany klucz → null");

console.log(`\n${testy} testów, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
