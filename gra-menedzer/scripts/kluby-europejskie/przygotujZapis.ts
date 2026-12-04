// Zapis gry do zrzutów ekranu klubów europejskich: kariera Lecha Poznań (LM, II runda el.) rozegrana headless do dnia meczu
// pucharowego (rywal-gość z prawdziwą kadrą, trenerem, strojami, herbem i stadionem już w świecie gry).
//   npx tsx scripts/kluby-europejskie/przygotujZapis.ts --wyjscie zapis_puchar.json [--mecz 2] [--od 2026-07-01]
import "../testy-gry/srodowisko";
import fs from "node:fs";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
(async () => {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { zaladujUefa, meczUefaDnia } = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { dataGry } = await import("../../src/engine/extranet");
  const { dataOkresu } = await import("../../src/engine/okres");
  ustawZiarno(Number(arg("ziarno", "4242")));
  await zaladujUefa();
  const sc = SCIEZKI.find((x) => /wielkopol/i.test(x.nazwa)) ?? SCIEZKI[0];
  const s = cisza(() => nowaGra("Trener", sc));
  const lech = Object.values(s.kluby).find((k) => k.nazwa === "Lech Poznań")!;
  cisza(() => rozpocznijKariere(s, lech.id));
  const ktory = Number(arg("mecz", "1")); let traf = 0;
  const dzis = () => (s.okres ? dataOkresu(s) : dataGry(s));
  for (let i = 0; i < 500; i++) {
    const m = meczUefaDnia(s, dzis());
    if (m?.para && ++traf >= ktory) { console.log(`mecz: ${m.nazwa} ${m.etap} — ${s.kluby[m.para[0]].nazwa} vs ${s.kluby[m.para[1]].nazwa}, ${m.m.data}`); break; }
    cisza(() => dalejDzien(s));
    if (i % 3 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  s.raportyDni = (s.raportyDni ?? []).slice(0, 8);
  delete (s as { konferencja?: unknown }).konferencja;
  const wy = arg("wyjscie", "zapis_puchar.json");
  fs.writeFileSync(wy, JSON.stringify(s));
  console.log(`zapis ${wy}: ${(fs.statSync(wy).size / 1e6).toFixed(1)} MB`);
  process.exit(0);
})();
