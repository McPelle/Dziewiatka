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
// --wszystkie [--woj <przedrostek id ścieżki, np. podlaskie>]: kluby z danych WSZYSTKICH ścieżek (bez budowy świata), grupowane po
// województwie (przedrostek id ścieżki) — do pracy partiami po województwach; --lista N wypisuje kluby bez danych (poziom ≤ 9).
const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
if (process.argv.includes("--wszystkie")) {
  const woj = arg("--woj"); const N = Number(arg("--lista")) || 0;
  const pod = (n: string) => n.replace(/\s+(II|III|IV|2)\b/g, "").replace(/\s+/g, " ").trim();
  const wojId = (id: string) => (id.match(/^(krakow|chrzanow|nowy-sacz|limanowa|bochnia|zabno|wieliczka|olkusz|oswiecim|wadowice|podhale|brzesko|tarnow)/) ? "malopolskie" : id.split("-")[0]);
  const widz = new Set<string>(); const tab: Record<string, { klubow: number; bezRoku: number; bezPojemnosci: number; bezAdresu: number }> = {}; const lista: string[] = [];
  for (const sc of SCIEZKI as unknown as { id: string; ligi: { nazwa: string; poziom?: number; kluby: { nazwa: string; miasto?: string; adres?: string }[] }[] }[]) {
    const w = wojId(sc.id); if (woj && w !== woj) continue;
    sc.ligi.forEach((l, i) => { const poziom = l.poziom ?? i + 1; if (poziom <= 3) return; // E–II liga: krajowe, liczone w trybie podstawowym
      for (const k of l.kluby) { if (widz.has(k.nazwa)) continue; widz.add(k.nazwa);
        const rok = rokZalozenia(k.nazwa), poj = POJEMNOSC_KLUBOW[k.nazwa] ?? POJEMNOSC_KLUBOW[pod(k.nazwa)];
        const adr = k.adres || KRAJOWE_DANE[k.nazwa]?.adres || REGIONALNE_DANE[k.nazwa]?.adres || KRAJOWE_DANE[pod(k.nazwa)]?.adres || REGIONALNE_DANE[pod(k.nazwa)]?.adres;
        const t = (tab[w] ??= { klubow: 0, bezRoku: 0, bezPojemnosci: 0, bezAdresu: 0 }); t.klubow++; if (!rok) t.bezRoku++; if (!poj) t.bezPojemnosci++; if (!adr) t.bezAdresu++;
        if (N && (!rok || !poj || !adr) && lista.length < N) lista.push(`${w}\t${poziom}\t${k.nazwa}\t${k.miasto ?? ""}\t${rok ? "" : "rok "}${poj ? "" : "pojemność "}${adr ? "" : "adres"}`); } });
  }
  const sum = Object.values(tab).reduce((a, t) => ({ klubow: a.klubow + t.klubow, bezRoku: a.bezRoku + t.bezRoku, bezPojemnosci: a.bezPojemnosci + t.bezPojemnosci, bezAdresu: a.bezAdresu + t.bezAdresu }), { klubow: 0, bezRoku: 0, bezPojemnosci: 0, bezAdresu: 0 });
  console.table({ ...tab, RAZEM: sum }); for (const x of lista) console.log(x); console.log("@@JSON" + JSON.stringify({ tab, sum })); process.exit(0);
}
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
