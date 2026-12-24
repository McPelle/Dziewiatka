// Sesja 7: luki w danych polskich klubów — rok założenia, pojemność stadionu, adres (prawdziwe, ze źródłem) wg szczebla.
// Liczy na świecie nowej gry (wszystkie województwa, oba końce piramidy). Wynik: tabela + @@JSON; --lista N: kluby E–IV bez danych.
//   npx tsx scripts/dane-klubow/luki.ts [--lista 40]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rokZalozenia } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";
import { KRAJOWE_DANE } from "../../src/data/krajowe-adresy";
import { REGIONALNE_DANE } from "../../src/data/regionalne-adresy";
ustawZiarno(2026);
const log = console.log; console.log = () => {}; console.warn = () => {};
const s = nowaGra("Audyt Danych", SCIEZKI[0]);
console.log = log;
const N = Number(process.argv[process.argv.indexOf("--lista") + 1]) || 0;
const pod = (n: string) => n.replace(/\s+(II|III|IV|2)\b/g, "").replace(/\s+/g, " ").trim();
const tab: Record<string, { klubow: number; bezRoku: number; bezPojemnosci: number; bezAdresu: number }> = {};
const lista: string[] = [];
for (const k of Object.values(s.kluby)) {
  if (k.wlasny || (k as { kraj?: string }).kraj && (k as { kraj?: string }).kraj !== "Polska") continue;
  if (!k.poziom || k.poziom > 12) continue;
  const rok = k.zalozony ?? rokZalozenia(k.nazwa);
  const poj = POJEMNOSC_KLUBOW[k.nazwa] ?? POJEMNOSC_KLUBOW[pod(k.nazwa)];
  const adr = k.adresUrzedowy || KRAJOWE_DANE[k.nazwa]?.adres || REGIONALNE_DANE[k.nazwa]?.adres || KRAJOWE_DANE[pod(k.nazwa)]?.adres || REGIONALNE_DANE[pod(k.nazwa)]?.adres;
  const t = (tab[`poziom ${k.poziom}`] ??= { klubow: 0, bezRoku: 0, bezPojemnosci: 0, bezAdresu: 0 });
  t.klubow++; if (!rok) t.bezRoku++; if (!poj) t.bezPojemnosci++; if (!adr) t.bezAdresu++;
  if (N && (k.poziom <= 5 ? (!rok || !poj || !adr) : (!rok || !poj))) lista.push(`${k.poziom}\t${k.nazwa}\t${k.miasto}\t${rok ? "" : "rok "}${poj ? "" : "pojemność "}${adr ? "" : "adres"}`);
}
const sum = Object.values(tab).reduce((a, t) => ({ klubow: a.klubow + t.klubow, bezRoku: a.bezRoku + t.bezRoku, bezPojemnosci: a.bezPojemnosci + t.bezPojemnosci, bezAdresu: a.bezAdresu + t.bezAdresu }), { klubow: 0, bezRoku: 0, bezPojemnosci: 0, bezAdresu: 0 });
console.table({ ...Object.fromEntries(Object.entries(tab).sort((a, b) => parseInt(a[0].slice(7)) - parseInt(b[0].slice(7)))), RAZEM: sum });
if (N) for (const l of lista.sort().slice(0, N)) console.log(l);
console.log("@@JSON" + JSON.stringify({ tab, sum }));
