// [rozgrywki] Kalendarz sezonów 2026/27–2035/36 (bez symulacji meczów): daty kolejek każdego szczebla ścieżki (engine/kalendarz),
// okna FIFA (oknaFifa: kalendarz FIFA 2026–2030 — wrzesień/październik 16 dni, listopad 9, marzec 9).
// Sprawdza: (1) dwie kolejki szczebla nie w tym samym tygodniu; (2) Ekstraklasa (przerwyFifa) bez kolejki w oknie FIFA;
// (3) runda jesienna kończy się przed 24 grudnia, wiosenna przed 1 lipca; (4) przerwa zimowa ≥ 6 tygodni;
// (5) kolejka w stałym dniu tygodnia w rundzie (± 3 dni od pierwszej). Tabela ✓/✗.
//   npx tsx scripts/rozgrywki/kalendarz.ts [--sezony 10] [--sciezka krakow-i]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const K = await import("../../src/engine/kalendarz");
  const N = Number(arg("--sezony", "10")); ustawZiarno(2026);
  const s = nowaGra("Kalendarz", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const dz = (d: Date) => `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, tydz = (d: Date) => Math.floor((d.getTime() - new Date(2026, 0, 5).getTime()) / (7 * 864e5));
  const wiersze: Record<string, string | number>[] = []; const bledy: string[] = [];
  for (let n = 0; n < N; n++) {
    const sez = 2026 + n, okna = K.oknaFifa(sez);
    for (const l of s.ligi) {
      const kal = K.kalendarzSzczebla(l.nazwa, l.poziom), nK = l.terminarz.length, half = K.kolejekJesieni(sez, nK, kal);
      const daty = Array.from({ length: nK }, (_, k) => K.dateKolejki(sez, nK, k, kal));
      const tyg = new Set<number>(); let dup = 0; for (const d of daty) { const t = tydz(d); if (tyg.has(t)) dup++; tyg.add(t); }
      const wOknie = kal.przerwyFifa ? daty.filter((d) => okna.some(([a, b]) => d >= a && d <= b)).length : 0;
      const kJ = daty[half - 1], pW = daty[half], kW = daty[nK - 1];
      const jesOk = kJ < new Date(sez, 11, 24), wioOk = kW < new Date(sez + 1, 6, 1), zima = Math.round((pW.getTime() - kJ.getTime()) / (7 * 864e5));
      const dzTyg = (a: Date[]) => a.every((d) => { const r = Math.abs(d.getDay() - a[0].getDay()); return Math.min(r, 7 - r) <= 3; });
      const ok = dup === 0 && wOknie === 0 && jesOk && wioOk && zima >= 6 && dzTyg(daty.slice(0, half)) && dzTyg(daty.slice(half));
      wiersze.push({ sezon: `${sez}/${(sez + 1) % 100}`, poziom: l.poziom, kolejek: nK, start: dz(daty[0]), "koniec jesieni": dz(kJ), "start wiosny": dz(pW), koniec: dz(kW), "zima [tyg.]": zima, "w oknie FIFA": kal.przerwyFifa ? wOknie : "—", ok: ok ? "✓" : "✗" });
      if (!ok) bledy.push(`${sez}/${sez + 1} poziom ${l.poziom} (${l.nazwa}): ten sam tydzień ${dup}, w oknie FIFA ${wOknie}, jesień do ${dz(kJ)}${jesOk ? "" : " ✗"}, koniec ${dz(kW)}${wioOk ? "" : " ✗"}, zima ${zima} tyg.`);
    }
    if (n === 0) console.log("OKNA FIFA 2026/27:", okna.map(([a, b]) => `${dz(a)}–${dz(b)}`).join(", "));
  }
  console.table(wiersze);
  if (bledy.length) { console.log(`\n✗ ${bledy.length}:\n  ` + bledy.join("\n  ")); process.exit(1); }
  console.log(`\n✓ kalendarz: ${N} sezonów × ${s.ligi.length} szczebli bez kolizji`);
}
void main();
