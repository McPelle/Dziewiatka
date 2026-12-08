// Profil wczytania zapisu (parse + migracje `przygotuj`) — co spowalnia powrót kariery po ponownym uruchomieniu.
//   npx tsx scripts/stabilnosc/profil-wczytania.ts <zapis.json> [powtórzenia=3]
// Zapis: npx tsx scripts/stabilnosc/zapis.ts ekstraklasa 400 /tmp/z.json  (albo eksport z gry).
import "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { zapisZTekstu } from "../../src/ui/zapis";

const [plik, ileTxt = "3"] = process.argv.slice(2);
const t = fs.readFileSync(plik, "utf8");
const czasy = (globalThis as unknown as { __dzCzasyMigracji?: Record<string, number> });
for (let i = 0; i < Number(ileTxt); i++) {
  czasy.__dzCzasyMigracji = {};
  const t0 = performance.now(); JSON.parse(t); const t1 = performance.now(); zapisZTekstu(t); const t2 = performance.now();
  const top = Object.entries(czasy.__dzCzasyMigracji).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${Math.round(v)} ms`).join(", ");
  console.log(`próba ${i + 1}: ${Math.round(t.length / 1024)} KB · parse ${Math.round(t1 - t0)} ms · parse+przygotuj ${Math.round(t2 - t1)} ms${top ? ` · najwolniejsze kroki: ${top}` : ""}`);
}
