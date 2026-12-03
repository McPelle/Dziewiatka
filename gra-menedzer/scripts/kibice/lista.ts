// Lista klubów gry + stan relacji kibicowskich (krok 1 zbierania relacji kibiców w całym kraju).
// npx tsx scripts/kibice/lista.ts [plik_wyjścia.json]   (domyślnie scripts/kibice/dane/kluby.json)
// Wynik: { kluby: { nazwa: { woj, miasto, poziom, pierwsza? } }, stan } + tabela: % klubów z relacjami per województwo
// i szczebel (relacja = zgoda/układ/kosa w RELACJE_KIBICOW, lista zgód/kos w GRUPY_KIBICOW, wzmianka u innego klubu,
// przyjaźń z derby.ts; rezerwy liczą relacje pierwszej drużyny).
import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { RELACJE_KIBICOW, RELACJE_KIBICOW_BAZA } from "../../src/data/relacjeKibicow";
import { ZGODY_KOSY_BAZA } from "../../src/data/grupyKibicow";
import { AFILIACJE, DERBY, DERBY_BAZA, PRZYJAZNIE, PRZYJAZNIE_BAZA } from "../../src/data/derby";

const WYJ = process.argv[2] ?? join(__dirname, "dane/kluby.json");
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/; // jak ui/Herb.tsx i audyt
export const pierwszaDruzyna = (n: string) => REZERWA.test(n) ? n.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim() : null;

const kluby: Record<string, { woj: string; miasto: string; poziom: number; pierwsza?: string }> = {};
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa) ?? "";
  sc.ligi.forEach((l, i) => {
    for (const k of l.kluby) {
      const st = kluby[k.nazwa];
      const w = i >= 4 ? woj : "";
      if (!st) kluby[k.nazwa] = { woj: w, miasto: k.miasto, poziom: i + 1, ...(pierwszaDruzyna(k.nazwa) ? { pierwsza: pierwszaDruzyna(k.nazwa)! } : {}) };
      else { if (i + 1 < st.poziom) st.poziom = i + 1; if (!st.woj && w) st.woj = w; }
    }
  });
}
// kluby szczebla centralnego: województwo z ich rezerw (jeśli grają w lidze regionalnej) — tylko do statystyki
for (const [n, k] of Object.entries(kluby)) if (k.pierwsza && kluby[k.pierwsza] && !kluby[k.pierwsza].woj && k.woj) kluby[k.pierwsza].woj = k.woj;

const zRel = new Set<string>();
for (const r of RELACJE_KIBICOW) { zRel.add(r.a); zRel.add(r.b); }
for (const [n, g] of Object.entries(GRUPY_KIBICOW)) if (g.zgody?.length || g.kosy?.length) { zRel.add(n); for (const x of [...(g.zgody ?? []), ...(g.kosy ?? [])]) zRel.add(x.replace(/\s*\(.*?\)\s*$/, "").trim()); }
for (const p of PRZYJAZNIE) { zRel.add(p.a); zRel.add(p.b); }
const zDerby = new Set<string>(); for (const d of DERBY) { zDerby.add(d.a); zDerby.add(d.b); }
const ma = (n: string) => zRel.has(n) || (!!kluby[n]?.pierwsza && zRel.has(kluby[n].pierwsza!));

const SZ = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "poz.6 (V/okręg.)", "poz.7 (okręg./A)", "poz.8 (A/B)", "poz.9 (B/C)"];
const stan: Record<string, { kluby: number; zRelacjami: number; zDerby: number; szczeble: Record<string, [number, number]> }> = {};
for (const [n, k] of Object.entries(kluby)) {
  const w = k.poziom <= 4 ? "centralne (Ekstraklasa–III liga)" : k.woj || "?";
  const s = (stan[w] ??= { kluby: 0, zRelacjami: 0, zDerby: 0, szczeble: {} });
  s.kluby++; if (ma(n)) s.zRelacjami++; if (zDerby.has(n)) s.zDerby++;
  const sz = (s.szczeble[SZ[k.poziom - 1] ?? "?"] ??= [0, 0]); sz[0]++; if (ma(n)) sz[1]++;
}
mkdirSync(dirname(WYJ), { recursive: true });
// stan danych przed relacjami z sieci (wejście scal.py — żeby oznaczenie „była” nie znikało przy kolejnym przebiegu)
const baza = { relacje: RELACJE_KIBICOW_BAZA.map((r) => ({ a: r.a, b: r.b, typ: r.typ, nazwa: r.nazwa })), grupy: ZGODY_KOSY_BAZA, przyjaznie: PRZYJAZNIE_BAZA.map((p) => ({ a: p.a, b: p.b, nazwa: p.nazwa })), derby: DERBY_BAZA.map((d) => ({ a: d.a, b: d.b })), afiliacje: AFILIACJE };
writeFileSync(WYJ, JSON.stringify({ kluby, stan, baza }, null, 1));
const proc = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
console.log(`klubów w grze: ${Object.keys(kluby).length}`);
for (const [w, s] of Object.entries(stan).sort((a, b) => a[0].localeCompare(b[0], "pl")))
  console.log(`${w.padEnd(34)} ${String(s.kluby).padStart(5)}  z relacjami ${String(proc(s.zRelacjami, s.kluby)).padStart(3)}%  derby ${String(proc(s.zDerby, s.kluby)).padStart(3)}%   ` +
    Object.entries(s.szczeble).map(([sz, [a, b]]) => `${sz}: ${proc(b, a)}%/${a}`).join(", "));
