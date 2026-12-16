// Łatka 1.6.7 — pomocnik determinizmu i parytetu: osobny proces (świeży stan modułów) przechodzi te same sezony i wypisuje hasz
// rejestru ludzi świata w każdym sezonie. Używany przez scripts/latka167/tester.ts i scripts/parytet-trybow/tester.ts.
//   npx tsx scripts/latka167/hasz.ts --tryb menedzer|zawodnik [--sezony 6] [--ziarno 1671]
import { symuluj, haszPrzebiegu, type Tryb } from "./symulacja";
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
void symuluj(arg("tryb", "menedzer") as Tryb, { sezony: +arg("sezony", "6"), ziarno: +arg("ziarno", "1671"), klubKreatora: argv.includes("--klub-kreatora") }).then((p) => {
  console.log(`HASZ ${JSON.stringify({ hasz: haszPrzebiegu(p), osob: Object.keys(p.s.ludzieSwiata?.osoby ?? {}).length, emulacja: p.emulacja })}`);
  process.exit(0);
});
