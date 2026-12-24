// Sesja 7 (B4, 2.1.22): trener tymczasowy — imię i nazwisko zawsze unikalne, nigdy imiennik prawdziwej osoby; po zapisie
// i wczytaniu bez zmian (dawniej awaryjne losowanie bez kontroli: straż po wczytaniu zmieniała imię, id i DNA).
//   npx tsx scripts/latka19/test-tymczasowi.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { przydzielTymczasowego } from "../../src/engine/karuzelaTrenerska/tymczasowi";
import { imiennikRealnej } from "../../src/engine/osobyGenerowane/bariera";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { zapewnijDna } from "../../src/engine/dna";
import { IMIONA, NAZWISKA } from "../../src/data/nazwy";
import { zajmijWSwiecie } from "../../src/engine/osobyGenerowane/indeks";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log; const cisza = <T>(f: () => T): T => { console.log = () => {}; try { return f(); } finally { console.log = log; } };
ustawZiarno(4242);
const s = cisza(() => nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry);
if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[2].kluby[0];
const kluby = Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && k.poziom && k.poziom <= 9 && !k.wlasny);
const imiona = new Map<string, number>(); let real = 0;
const N = 300;
cisza(() => { for (let i = 0; i < N; i++) { const k = kluby[i % kluby.length]; const t = przydzielTymczasowego(s, k, `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`, 3); const n = `${t.imie} ${t.nazwisko}`;
  if (imiennikRealnej(t.imie, t.nazwisko)) real++; imiona.set(n, (imiona.get(n) ?? 0) + 1); } });
// trenerzy klubów (tymczasowi zastępują poprzednich — porównujemy obecnych)
const obecni = new Map<string, number>(); for (const k of Object.values(s.kluby)) if (k.trenerNazwisko && !k.trenerReal) { const n = `${k.trenerImie} ${k.trenerNazwisko}`; obecni.set(n, (obecni.get(n) ?? 0) + 1); }
const dup = [...obecni].filter(([, c]) => c > 1);
ok(real === 0, `${N} przydziałów trenera tymczasowego: imiennicy prawdziwych osób ${real}`);
ok(dup.length === 0, `obecni trenerzy generowani klubów: bez imienników (${dup.slice(0, 4).map(([n, c]) => `${n} ×${c}`).join(", ") || "brak"})`);
cisza(() => zapewnijDna(s as never)); // koniec dnia gry (dzien.ts): id i DNA trenera z osoby — jak w prawdziwej rozgrywce przed zapisem
const przed = JSON.stringify(Object.values(s.kluby).map((k) => [k.id, k.trenerImie, k.trenerNazwisko, k.trenerId, k.trenerDna]));
const z = cisza(() => { const r = przygotujZTekstu(JSON.stringify(s)) as unknown as { s?: StanGry }; return (r.s ?? r) as StanGry; });
const po = JSON.stringify(Object.values(z.kluby).map((k) => [k.id, k.trenerImie, k.trenerNazwisko, k.trenerId, k.trenerDna]));
const rozne = (JSON.parse(przed) as unknown[][]).filter((x, i) => JSON.stringify(x) !== JSON.stringify((JSON.parse(po) as unknown[][])[i]));
for (const x of rozne.slice(0, 3)) { const i = (JSON.parse(przed) as unknown[][]).findIndex((y) => JSON.stringify(y) === JSON.stringify(x)); console.log("   przed", JSON.stringify(x), "po", JSON.stringify((JSON.parse(po) as unknown[][])[i])); }
ok(rozne.length === 0, `zapis → wczytanie: trenerzy bez zmian imienia, id i DNA (zmienionych ${rozne.length}${rozne.length ? ": " + rozne.slice(0, 3).map((x) => x.join(" ")).join("; ") : ""})`);
// pule wyczerpane (awaryjna ścieżka): wszystkie pary IMIONA × NAZWISKA zajęte w indeksie świata — dawniej losowe imię bez kontroli
{ const w = cisza(() => nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry); if (!w.kluby[w.mojKlub]) w.mojKlub = w.ligi[2].kluby[0];
  for (const i of IMIONA) for (const n of NAZWISKA) zajmijWSwiecie(w, i, n);
  const kl = Object.values(w.kluby).filter((k) => k.id !== w.mojKlub && k.poziom && k.poziom <= 9).slice(0, 20); const nowe: string[] = [];
  cisza(() => { for (const k of kl) { const t = przydzielTymczasowego(w, k, "", 3); nowe.push(`${t.imie} ${t.nazwisko}`); } });
  const zajete = nowe.filter((n) => { const [i, ...r] = n.split(" "); return IMIONA.includes(i) && NAZWISKA.includes(r.join(" ")); });
  ok(zajete.length === 0 && new Set(nowe).size === nowe.length && nowe.every((n) => { const [i, ...r] = n.split(" "); return !imiennikRealnej(i, r.join(" ")); }),
    `pule wyczerpane: ${nowe.length} tymczasowych z wolnych imion szerszych pul (zajętych ${zajete.length}, powtórzeń ${nowe.length - new Set(nowe).size}; np. ${nowe.slice(0, 3).join(", ")})`); }
console.log(bl ? `BŁĘDY: ${bl}` : "OK — trenerzy tymczasowi unikalni"); if (bl) process.exitCode = 1;
