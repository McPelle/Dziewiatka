// Sesja 6 (2.1.21): zmiany trenerów klubów AI przez N sezonów (kronika świata: notujZmianeTrenera) — na szczebel i powód.
// Odniesienie: Ekstraklasa ~14 zmian/sezon bez tymczasowych (12–19, sezony 2016/17–2025/26, tabele Wikipedii); Stachnik i Wolak
// (Zeszyty Naukowe Pol. Śl. OiZ 218, 2025): 387 zmian w 2006/07–2023/24 ≈ 21,5/sezon z tymczasowymi, ~7 w trakcie rundy.
//   npx tsx scripts/ekonomia-rownowaga/trenerzyDziesiec.ts [--sezony 10] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { stanKroniki } = await import("../../src/engine/kronikaSwiata/stan");
  const N = Number(arg("--sezony", "10"));
  ustawZiarno(Number(arg("--ziarno", "2026"))); const s = nowaGra("Trenerzy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const widziane = new Set<string>(); let sezonowe: { poziom: number; powod: string }[] = [];
  const zbierz = () => { for (const t of stanKroniki(s).trenerzy) { const k = `${t.s}|${t.l}|${t.klub}|${t.nowy}`; if (widziane.has(k)) continue; widziane.add(k); sezonowe.push({ poziom: t.poziom, powod: t.powod }); } };
  for (let n = 0; n < N; n++) {
    for (let d = 0; d < 600 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); zbierz(); }
    const sez = s.sezon; if (s.koniecSezonu) { nowySezon(s); zbierz(); }
    const na = (p: number) => sezonowe.filter((x) => x.poziom === p); const pow = (t: { powod: string }[]) => Object.entries(t.reduce((a, x) => ({ ...a, [x.powod]: (a[x.powod] ?? 0) + 1 }), {} as Record<string, number>)).map(([k, v]) => `${k} ${v}`).join(", ");
    console.log(`sezon ${sez}: Ekstraklasa ${na(1).length} (${pow(na(1))}) · I liga ${na(2).length} · II liga ${na(3).length} · III liga ${na(4).length} · poziom 5–9: ${[5, 6, 7, 8, 9].map((p) => `${p}:${na(p).length}/${s.ligi.filter((l) => l.poziom === p).length}`).join(" ")} (zmian/lig)`);
    sezonowe = [];
  }
}
main();
