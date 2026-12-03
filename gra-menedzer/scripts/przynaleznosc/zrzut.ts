// Zrzut klubów gry do pipeline'u przynależności terytorialnej (scripts/przynaleznosc/buduj.py).
// Dla każdego klubu z danych 2026/27 (wszystkie ścieżki 16 województw): nazwa, miejscowość, województwo, liga i szczebel,
// nazwy ścieżek (podokręg w nazwie), współrzędne stadionu (scripts/stadiony/dane/obiekty.json — OSM) lub miejscowości.
// Użycie: npx tsx scripts/przynaleznosc/zrzut.ts <wyjście.json>
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki, wojKlubu } from "../../src/engine/regiony";
import { wspolrzedneMiasta } from "../../src/data/miasta";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
const OBIEKTY = join(__dirname, "../stadiony/dane/obiekty.json");
const obiekty: Record<string, { lat?: number; lon?: number; typ?: string }> = existsSync(OBIEKTY) ? JSON.parse(readFileSync(OBIEKTY, "utf8")) : {};
type Wpis = { nazwa: string; miasto: string; woj: string | null; ligi: { poz: number; liga: string; sciezki: string[] }[]; stadion: [number, number] | null; miejsc: [number, number] | null };
const kluby = new Map<string, Wpis>();
const ligi: Record<string, { poz: number; woj: string[]; rodzice: string[]; dzieci: string[]; sciezki: string[] }> = {};
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa) ?? null;
  sc.ligi.forEach((l, i) => {
    const L = (ligi[l.nazwa] ??= { poz: i + 1, woj: [], rodzice: [], dzieci: [], sciezki: [] });
    if (woj && !L.woj.includes(woj)) L.woj.push(woj);
    if (!L.sciezki.includes(sc.nazwa)) L.sciezki.push(sc.nazwa);
    const rod = sc.ligi[i - 1]?.nazwa, dz = sc.ligi[i + 1]?.nazwa;
    if (rod && !L.rodzice.includes(rod)) L.rodzice.push(rod);
    if (dz && !L.dzieci.includes(dz)) L.dzieci.push(dz);
    for (const k of l.kluby ?? []) {
      const klucz = `${k.nazwa}|${k.miasto}`;
      const w = kluby.get(klucz) ?? { nazwa: k.nazwa, miasto: k.miasto, woj: null, ligi: [], stadion: null, miejsc: null };
      const wk = i >= 4 ? woj : (wojKlubu(k) ?? null);
      if (wk) w.woj = wk;
      let x = w.ligi.find((y) => y.liga === l.nazwa);
      if (!x) { x = { poz: i + 1, liga: l.nazwa, sciezki: [] }; w.ligi.push(x); }
      if (!x.sciezki.includes(sc.nazwa)) x.sciezki.push(sc.nazwa);
      kluby.set(klucz, w);
    }
  });
}
for (const w of kluby.values()) {
  const o = obiekty[w.nazwa];
  if (o?.lat && o?.lon) w.stadion = [o.lat, o.lon];
  w.miejsc = wspolrzedneMiasta(w.miasto, w.woj ?? undefined) ?? null;
}
writeFileSync(process.argv[2], JSON.stringify({ kluby: [...kluby.values()], ligi }, null, 0));
console.log(`klubów ${kluby.size}, lig ${Object.keys(ligi).length}, ze stadionem ${[...kluby.values()].filter((w) => w.stadion).length}, bez współrzędnych ${[...kluby.values()].filter((w) => !w.stadion && !w.miejsc).length}`);
