// Tester krawędzi herbów: żaden herb z assets/herby/** nie może mieć
//  - jasnej „otoczki” (halo) — resztek białego tła na obrysie: piksele brzegu jaśniejsze od właściwego obrysu i będące
//    mieszanką jego koloru z bielą, na > 12% konturu (na ciemnym UI widać jasny pierścień, np. KP Starogard),
//  - schodkowej, binarnej alfy na zaokrąglonych/ukośnych krawędziach (≥ 30% schodków konturu bez antyaliasingu),
//  - jasnej „mgły” — półprzezroczystych jasnych resztek tła dalej niż 1 px od herbu (poświata, linia ramki tła),
//  - „pyłu” — maleńkich jasnych wysepek resztek tła obok herbu.
// Zamierzone białe obwódki (czysta biel, szersze niż 2 px) i napisy obok tarczy nie są halo — patrz napraw.py.
// Wyjątki (ocenione wzrokowo) — scripts/herby-krawedzie/wyjatki.json: ścieżka → uzasadnienie („zamierzone: …”);
// wpis dla nieistniejącego pliku albo herbu, który już nie ma błędu, to błąd (lista ma być aktualna).
//   npx tsx scripts/herby-krawedzie/tester.ts [PLIK.png …]      kod 0 = zielono
// Naprawa: python3 -I scripts/herby-krawedzie/napraw.py PLIK.png (te same progi).
import { execFileSync } from "child_process";
import { existsSync, readFileSync } from "fs";
import { join, resolve } from "path";

const GRA = resolve(__dirname, "../..");
const SKRYPT = join(GRA, "scripts/herby-krawedzie/napraw.py");
const wyjatki: Record<string, string> = JSON.parse(readFileSync(join(GRA, "scripts/herby-krawedzie/wyjatki.json"), "utf8"));
const py = (arg: string[]) => JSON.parse(execFileSync("python3", ["-I", SKRYPT, ...arg], { cwd: GRA, encoding: "utf8", maxBuffer: 64 << 20 }));

const bledy: string[] = [];

// 1. samotest — skaner musi wykryć i naprawić koło z otoczką, a nie ruszać zamierzonej białej obwódki
const st = py(["--samotest"]) as { przypadki: number; bledy: string[] };
for (const b of st.bledy) bledy.push(`samotest: ${b}`);
console.log(`samotest: ${st.przypadki - st.bledy.length}/${st.przypadki}`);

// 2. wszystkie herby (albo podane pliki)
const pliki = process.argv.slice(2).filter((a) => a.endsWith(".png"));
const wyn = py(["--sprawdz", ...pliki]) as { sprawdzone: number; zle: { plik: string; bledy: string[] }[] };
const zle = new Set<string>();
for (const { plik, bledy: b } of wyn.zle) {
  zle.add(plik);
  if (wyjatki[plik]) continue;
  bledy.push(`${plik}: ${b.join("; ")} — napraw: python3 -I scripts/herby-krawedzie/napraw.py ${plik} (albo wyjątek w wyjatki.json z uzasadnieniem)`);
}
console.log(`herby sprawdzone: ${wyn.sprawdzone}, ze złą krawędzią: ${wyn.zle.length} (w tym wyjątki: ${[...zle].filter((p) => wyjatki[p]).length})`);

// 3. wyjątki aktualne i uzasadnione
for (const [p, why] of Object.entries(wyjatki)) {
  if (!existsSync(join(GRA, p))) bledy.push(`wyjatki.json: ${p} — plik nie istnieje, usuń wpis`);
  else if (!pliki.length && !zle.has(p)) bledy.push(`wyjatki.json: ${p} — herb nie ma już błędu krawędzi, usuń wpis`);
  if (!/^zamierzone: ./.test(why)) bledy.push(`wyjatki.json: ${p} — uzasadnienie musi zaczynać się od „zamierzone: …”`);
}

for (const b of bledy) console.log("BŁĄD " + b);
console.log(bledy.length ? `CZERWONO: ${bledy.length} błędów` : "ZIELONO");
process.exit(bledy.length ? 1 : 0);
