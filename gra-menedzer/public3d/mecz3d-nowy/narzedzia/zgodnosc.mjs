// node narzedzia/zgodnosc.mjs <ref> [<ref>…] — czy łatki z podlaczenie/laty.mjs pasują do źródeł gry z innej gałęzi (np. origin/claude/latka-next): każdy szukany fragment ma wystąpić dokładnie raz. Nic nie zmienia.
import { execFileSync } from "node:child_process"; import { LATY, nalozLatki } from "../podlaczenie/laty.mjs";
const KAT = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim(); let zle = 0;
for (const ref of process.argv.slice(2)) { let n = 0, b = 0, z = 0; const W = []; for (const plik of Object.keys(LATY)) { n += LATY[plik].length; let t; try { t = execFileSync("git", ["-C", KAT, "show", `${ref}:gra-menedzer/${plik}`], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { b += LATY[plik].length; W.push(`  ✗ brak pliku ${plik}`); continue; }
    const w = nalozLatki(plik, t); b += w.bledy.length; z += w.pominiete.length; w.bledy.forEach((q) => W.push(`  ✗ ${plik.split("/").pop()}: ${q}`)); }
  console.log(`${ref}: pasuje ${n - b - z}, już w grze ${z}, nie pasuje ${b} (razem ${n})`); W.forEach((q) => console.log(q)); zle += b; }
process.exit(zle ? 1 : 0);
