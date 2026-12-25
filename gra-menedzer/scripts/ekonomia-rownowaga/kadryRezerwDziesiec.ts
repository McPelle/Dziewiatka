// Łowca błędów B7 (2.1.23): przez N sezonów — ile klubów (pierwsze zespoły poziomów 1–9 osobno, rezerwy osobno) ma kadrę < 16 i < 14
// oraz kasę < 0. Pomiar co 3 dni (maksimum w trakcie sezonu) i na koniec sezonu. Kluby = polskie, w rozgrywkach (bez pozaLiga /
// pozaPiramida / wycofany), bez zespołów gracza (klub gracza i jego rezerwy — decyzje gracza).
//   npx tsx scripts/ekonomia-rownowaga/kadryRezerwDziesiec.ts [--sezony 10] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const N = Number(arg("--sezony", "10"));
  ustawZiarno(Number(arg("--ziarno", "2026"))); const s = nowaGra("KadryRezerw", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const wLigach = () => new Set(s.ligi.flatMap((l) => l.kluby));
  const kluby = () => { const w = wLigach(); return Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && k.rezerwaDla !== s.mojKlub && w.has(k.id) && !k.pozaLiga && !k.pozaPiramida && !k.wycofany
    && (!(k as { kraj?: string }).kraj || (k as { kraj?: string }).kraj === "Polska")); };
  type P = { k16: number; k14: number; kasa: number; ile: number; min: number; np: string[] };
  const grupa = (k: { rezerwaDla?: string; poziom: number }) => k.rezerwaDla ? "R" : String(k.poziom);
  const GR = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "R"];
  const pomiar = () => { const m = new Map<string, P>(GR.map((g) => [g, { k16: 0, k14: 0, kasa: 0, ile: 0, min: 99, np: [] }]));
    for (const k of kluby()) { const x = m.get(grupa(k))!; if (!x) continue; const n = k.zawodnicy.length; x.ile++; x.min = Math.min(x.min, n);
      if (n < 16) { x.k16++; if (x.np.length < 2) x.np.push(`${k.nazwa} ${n}`); } if (n < 14) x.k14++; if ((k.kasa ?? 0) < 0) x.kasa++; }
    return m; };
  const fmt = (m: Map<string, P>) => GR.map((g) => { const x = m.get(g)!; return `${g === "R" ? "rez" : "p" + g}:${x.k16}/${x.k14}/${x.kasa}/${x.ile}`; }).join(" ");
  console.log(`start: ${fmt(pomiar())}  (grupa: <16 / <14 / kasa<0 / klubów)`);
  const razem = { k16: 0, k14: 0, kasaR: 0, kasaP: 0 };
  for (let n = 0; n < N; n++) {
    const maks = new Map<string, P>(GR.map((g) => [g, { k16: 0, k14: 0, kasa: 0, ile: 0, min: 99, np: [] }]));
    const zbierz = () => { for (const [g, x] of pomiar()) { const y = maks.get(g)!; y.k16 = Math.max(y.k16, x.k16); y.k14 = Math.max(y.k14, x.k14); y.kasa = Math.max(y.kasa, x.kasa); y.ile = x.ile; y.min = Math.min(y.min, x.min); } };
    for (let d = 0; d < 600 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); if (d % 3 === 0) zbierz(); }
    zbierz(); const kon = pomiar(); const sez = s.sezon;
    for (const [g, x] of kon) { razem.k16 += x.k16; razem.k14 += x.k14; if (g === "R") razem.kasaR += x.kasa; else razem.kasaP += x.kasa; }
    console.log(`sezon ${sez} koniec: ${fmt(kon)}`);
    console.log(`        maks w trakcie: ${fmt(maks)} | min kadry: ${GR.map((g) => `${g}:${maks.get(g)!.min}`).join(" ")}${[...kon.values()].some((x) => x.np.length) ? ` | np. ${[...kon.values()].flatMap((x) => x.np).slice(0, 4).join(", ")}` : ""}`);
    if (s.koniecSezonu) nowySezon(s);
  }
  console.log(`RAZEM ${N} sezonów (koniec sezonu): kadra<16 ${razem.k16}, <14 ${razem.k14}, kasa<0 pierwsze zespoły ${razem.kasaP}, rezerwy ${razem.kasaR}`);
}
main();
