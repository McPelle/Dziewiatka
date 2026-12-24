// Zapis kariery do audytu przewijania (wstrzykiwany do IndexedDB przez tester.mjs). Długie kariery = dłuższe ekrany
// (historia, muzeum, kronika, archiwa), krótkie ligi niższe = inne układy — każdy wariant musi się przewijać.
//   npx tsx scripts/przewijanie/zapis.ts [plik.json] [--poziom ekstraklasa|3liga|klasaB] [--sezony 0] [--dni 60]
//   ekstraklasa → Górnik Zabrze; 3liga → pierwszy klub III ligi; klasaB → pierwszy klub najniższej ligi ścieżki.
//   --sezony N: N pełnych sezonów (dalejDzien do końca + nowySezon), potem --dni dni nowego sezonu.
import "../testy-gry/srodowisko"; // zaślepki natywne — przed silnikiem
import fs from "node:fs";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const plik = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/przewijanie/zapis.json";
  const poziom = arg("--poziom", "ekstraklasa"), sezony = Number(arg("--sezony", "0")), dni = Number(arg("--dni", "60"));
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(2026);
  const s = nowaGra("Tester Przewijania");
  const kluby = Object.values(s.kluby);
  const klub = poziom === "3liga" ? kluby.find((k) => k.poziom === 4)!
    : poziom === "klasaB" ? kluby.filter((k) => k.poziom === Math.max(...kluby.map((x) => x.poziom)))[0]
    : kluby.find((k) => k.nazwa === "Górnik Zabrze") ?? kluby.find((k) => k.poziom === 1)!;
  rozpocznijKariere(s, klub.id);
  for (let n = 0; n < sezony; n++) {
    for (let d = 0; d < 520 && !s.koniecSezonu; d++) {
      // zwolnienie = jedyna blokada wymagająca decyzji (Pulpit: „Zostałeś zwolniony”) — jak gracz: pierwszy klub z listy
      if (s.zwolniony) { const nowe = wolneKlubyDlaZwolnionego(s); if (!nowe.length) break; console.log(`  zwolniony po ${s.kolejka}. kolejce → ${s.kluby[nowe[0]]?.nazwa}`); przejmijKlub(s, nowe[0]); }
      dalejDzien(s);
    }
    if (!s.koniecSezonu) { console.warn(`sezon ${s.sezon} nie skończył się po 520 dniach (kolejka ${s.kolejka}${s.zwolniony ? ", trener zwolniony" : ""}${s.okres ? `, okres ${s.okres.rodzaj}` : ""})`); break; }
    nowySezon(s);
    console.log(`  sezon zakończony → ${s.sezon}`);
  }
  for (let i = 0; i < dni && !s.koniecSezonu; i++) dalejDzien(s);
  przywrocLosowosc();
  fs.writeFileSync(plik, JSON.stringify(s));
  const k = s.kluby[s.mojKlub];
  console.log(`${plik}: ${k?.nazwa} (poziom ${k?.poziom}), sezon ${s.sezon}, kolejka ${s.kolejka}, ${(fs.statSync(plik).size / 1e6).toFixed(1)} MB`);
}
main();
