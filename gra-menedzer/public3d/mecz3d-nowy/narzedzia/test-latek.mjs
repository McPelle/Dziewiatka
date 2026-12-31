#!/usr/bin/env node
// node narzedzia/test-latek.mjs [--pominiete] — czy każda łatka silnika trafia w obecne źródła gry: plik istnieje, fragment występuje tyle razy, ile ma, funkcje dostające wersję w krokach są na
// miejscu, a wynik się parsuje. Wypisuje WSZYSTKIE chybione łatki naraz (budowanie zatrzymuje się na pierwszej). Nic nie buduje, trwa kilka sekund — uruchamiać po każdym scaleniu.
// --pominiete: także łatki zbędne, bo gra ma już tę zmianę.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { GRA } from "./wtyczka.mjs"; import { LATY, nalozLatki } from "../podlaczenie/laty.mjs"; import { KROKI } from "../podlaczenie/kroki.mjs";
const ts = createRequire(path.join(GRA, "package.json"))("typescript"), zle = [], zbedne = []; let ile = 0, funkcji = 0;
/* ten sam plik wpisany dwa razy: drugi wpis po cichu wyłącza pierwszy */ for (const [plikL, wzor] of [["laty.mjs", /^ {2}"(src\/[^"]+)": \[/gm], ["kroki.mjs", /^ {2}"(src\/[^"]+)": \[/gm]]) { const byly = new Set(); for (const m of fs.readFileSync(new URL(`../podlaczenie/${plikL}`, import.meta.url), "utf8").matchAll(wzor)) { if (byly.has(m[1])) zle.push(`${plikL}: plik ${m[1]} wpisany dwa razy`); byly.add(m[1]); } }
for (const [plik, lista] of Object.entries(LATY)) {
  ile += lista.length; funkcji += (KROKI[plik] ?? []).length; const f = path.join(GRA, plik); if (!fs.existsSync(f)) { zle.push(`${plik}: nie ma takiego pliku`); continue; }
  let w; try { w = nalozLatki(plik, fs.readFileSync(f, "utf8")); } catch (e) { zle.push(`${plik}: ${String(e.message ?? e).slice(0, 300)}`); continue; }
  for (const b of w.bledy) zle.push(`${plik}: ${b}`); for (const q of w.pominiete) zbedne.push(`${plik}: ${q}`); if (w.bledy.length) continue;
  const S = ts.createSourceFile(plik, w.tekst, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  for (const d of (S.parseDiagnostics ?? []).slice(0, 3)) { const L = S.getLineAndCharacterOfPosition(d.start); zle.push(`${plik}: składnia, wiersz ${L.line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")} | ${w.tekst.split("\n")[L.line].slice(Math.max(0, L.character - 60), L.character + 60)}`); }
}
for (const q of zle) console.log("✗", q); if (process.argv.includes("--pominiete")) for (const q of zbedne) console.log("· zbędna (gra już to ma):", q);
console.log(`${zle.length ? "✗" : "✓"} pliki ${Object.keys(LATY).length}, łatki ${ile}, wersje w krokach ${funkcji}: chybione ${zle.length}, zbędne ${zbedne.length}`); process.exit(zle.length ? 1 : 0);
