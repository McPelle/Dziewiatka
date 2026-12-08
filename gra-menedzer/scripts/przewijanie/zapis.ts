// Zapis kariery do audytu przewijania: Górnik Zabrze (Ekstraklasa), środek rundy (rozegrane mecze → karty meczu, tabela, statystyki).
//   npx tsx scripts/przewijanie/zapis.ts [plik.json] [dni=60]
import "../testy-gry/srodowisko"; // zaślepki natywne — przed silnikiem
import fs from "node:fs";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

async function main() {
  const plik = process.argv[2] ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/przewijanie/zapis.json";
  const dni = Number(process.argv[3] ?? 60);
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(2026);
  const s = nowaGra("Tester Przewijania");
  const klub = Object.values(s.kluby).find((k) => k.nazwa === "Górnik Zabrze") ?? Object.values(s.kluby).find((k) => k.poziom === 1)!;
  rozpocznijKariere(s, klub.id);
  for (let i = 0; i < dni && !s.koniecSezonu; i++) dalejDzien(s);
  przywrocLosowosc();
  fs.writeFileSync(plik, JSON.stringify(s));
  console.log(`${plik}: ${klub.nazwa}, sezon ${s.sezon}, kolejka ${s.kolejka}, ${(fs.statSync(plik).size / 1e6).toFixed(1)} MB`);
}
main();
