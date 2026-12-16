// Tester „dziur” w herbach: żaden herb z assets/herby/** nie może mieć wewnętrznych przezroczystych obszarów
// (niepołączonych z krawędzią obrazka) większych niż 2% pikseli kryjących — to białe pola tarczy / obwódki / tło napisów
// wycięte razem z białym tłem (na ciemnym UI herb wygląda „czarno”, np. Pogoń Lębork).
// Środki liter napisów poza tarczą („A” w „MALTA FA”) to zwykłe tło i się nie liczą. Wyjątki („prawdziwy otwór”,
// ocenione wzrokowo) — scripts/herby-dziury/wyjatki.json: ścieżka → uzasadnienie; wpis dla nieistniejącego pliku albo
// pliku, który już nie ma dziur, to błąd (lista ma być aktualna).
//   npx tsx scripts/herby-dziury/tester.ts [PLIK.png …]      kod 0 = zielono
// Analiza obrazu: python3 scripts/herby-dziury/napraw.py --sprawdz / --samotest (te same progi co naprawa).
import { execFileSync } from "child_process";
import { existsSync, readFileSync } from "fs";
import { join, resolve } from "path";

const GRA = resolve(__dirname, "../..");
const SKRYPT = join(GRA, "scripts/herby-dziury/napraw.py");
const wyjatki: Record<string, string> = JSON.parse(readFileSync(join(GRA, "scripts/herby-dziury/wyjatki.json"), "utf8"));
const py = (arg: string[]) => JSON.parse(execFileSync("python3", ["-I", SKRYPT, ...arg], { cwd: GRA, encoding: "utf8", maxBuffer: 64 << 20 }));

const bledy: string[] = [];

// 1. samotest — skaner musi odróżniać wycięte pole tarczy od litery i logo konturowego
const st = py(["--samotest"]) as { przypadki: number; bledy: string[] };
for (const b of st.bledy) bledy.push(`samotest: ${b}`);
console.log(`samotest: ${st.przypadki - st.bledy.length}/${st.przypadki}`);

// 2. wszystkie herby (albo podane pliki)
const pliki = process.argv.slice(2).filter((a) => a.endsWith(".png"));
const wyn = py(["--sprawdz", ...pliki]) as { sprawdzone: number; dziury: { plik: string; dziury: number }[] };
const zDziurami = new Set<string>();
for (const { plik, dziury } of wyn.dziury) {
  zDziurami.add(plik);
  if (wyjatki[plik]) continue;
  bledy.push(`${plik}: wewnętrzne przezroczyste dziury ${(dziury * 100).toFixed(1)}% herbu — napraw: python3 -I scripts/herby-dziury/napraw.py ${plik} (albo wyjątek w wyjatki.json z uzasadnieniem)`);
}
console.log(`herby sprawdzone: ${wyn.sprawdzone}, z dziurami > 2%: ${wyn.dziury.length} (w tym wyjątki: ${[...zDziurami].filter((p) => wyjatki[p]).length})`);

// 3. wyjątki aktualne i uzasadnione
for (const [p, why] of Object.entries(wyjatki)) {
  if (!existsSync(join(GRA, p))) bledy.push(`wyjatki.json: ${p} — plik nie istnieje, usuń wpis`);
  else if (!pliki.length && !zDziurami.has(p)) bledy.push(`wyjatki.json: ${p} — herb nie ma już dziur, usuń wpis`);
  if (!/^prawdziwy otwór: ./.test(why)) bledy.push(`wyjatki.json: ${p} — uzasadnienie musi zaczynać się od „prawdziwy otwór: …”`);
}

for (const b of bledy) console.log("BŁĄD " + b);
console.log(bledy.length ? `CZERWONO: ${bledy.length} błędów` : "ZIELONO");
process.exit(bledy.length ? 1 : 0);
