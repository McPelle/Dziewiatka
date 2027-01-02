#!/usr/bin/env node
// node narzedzia/test-latek.mjs [--pominiete] — czy każda łatka silnika trafia w obecne źródła gry: plik istnieje, fragment występuje tyle razy, ile ma, funkcje dostające wersję w krokach są na
// miejscu, a wynik się parsuje. Wypisuje WSZYSTKIE chybione łatki naraz (budowanie zatrzymuje się na pierwszej). Nic nie buduje, trwa kilka sekund — uruchamiać po każdym scaleniu.
// --pominiete: także łatki zbędne, bo gra ma już tę zmianę.
import { createHash } from "node:crypto"; import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { GRA } from "./wtyczka.mjs"; import { LATY, nalozLatki } from "../podlaczenie/laty.mjs"; import { KROKI } from "../podlaczenie/kroki.mjs";
const ts = createRequire(path.join(GRA, "package.json"))("typescript"), zle = [], zbedne = []; let ile = 0, funkcji = 0;
/* ten sam plik wpisany dwa razy: drugi wpis po cichu wyłącza pierwszy */ for (const [plikL, wzor] of [["laty.mjs", /^ {2}"(src\/[^"]+)": \[/gm], ["kroki.mjs", /^ {2}"(src\/[^"]+)": \[/gm]]) { const byly = new Set(); for (const m of fs.readFileSync(new URL(`../podlaczenie/${plikL}`, import.meta.url), "utf8").matchAll(wzor)) { if (byly.has(m[1])) zle.push(`${plikL}: plik ${m[1]} wpisany dwa razy`); byly.add(m[1]); } }
for (const [plik, lista] of Object.entries(LATY)) {
  ile += lista.length; funkcji += (KROKI[plik] ?? []).length; const f = path.join(GRA, plik); if (!fs.existsSync(f)) { zle.push(`${plik}: nie ma takiego pliku`); continue; }
  let w; try { w = nalozLatki(plik, fs.readFileSync(f, "utf8")); } catch (e) { zle.push(`${plik}: ${String(e.message ?? e).slice(0, 300)}`); continue; }
  for (const b of w.bledy) zle.push(`${plik}: ${b}`); for (const q of w.pominiete) zbedne.push(`${plik}: ${q}`); if (w.bledy.length) continue;
  const S = ts.createSourceFile(plik, w.tekst, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  for (const d of (S.parseDiagnostics ?? []).slice(0, 3)) { const L = S.getLineAndCharacterOfPosition(d.start); zle.push(`${plik}: składnia, wiersz ${L.line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")} | ${w.tekst.split("\n")[L.line].slice(Math.max(0, L.character - 60), L.character + 60)}`); }
}
// Funkcje gry, które w meczu w całości zastępuje szybsza wersja (silnik/obraz/szybkieWczytanie.ts). Łatka trafia w sam nagłówek, więc poprawka grafiki w środku przepadałaby po cichu (31.12: ucho przy upiętych włosach, światło na szyi
// i skroniach). Skrót treści bez komentarzy: gdy się zmieni, trzeba przenieść zmianę do szybkiej wersji i wpisać nowy skrót (wypisuje go ten test).
const ZASTAPIONE = [["src/ui/three/wlosy/wlosyModelu.ts", "glowaKart4k", "46e702154b4f"], ["src/ui/three/lodKsztalt.ts", "wypalona", "23a3418e4a61"], ["src/ui/three/twarzMeczu/ksztaltTwarzy4k.ts", "normalneOsoby", "b64f38d4743b"]];
{ const druk = ts.createPrinter({ removeComments: true }); for (const [plik, f, skrot] of ZASTAPIONE) { const txt = fs.readFileSync(path.join(GRA, plik), "utf8"); if (new RegExp(`const ${f}\\b[^\\n]*${f}Szybko`).test(txt)) continue; /* drzewo z włożonym meczem: szybka wersja już tu stoi */ const S = ts.createSourceFile(plik, txt, ts.ScriptTarget.Latest, true), w = S.statements.find((x) => ts.isFunctionDeclaration(x) && x.name?.text === f), t = w ? createHash("sha1").update(druk.printNode(ts.EmitHint.Unspecified, w, S).replace(/\s+/g, " ")).digest("hex").slice(0, 12) : "brak funkcji"; if (t !== skrot) zle.push(`${plik}: ${f} zmieniła się w grze (${t}) — przenieś zmianę do szybkiej wersji w silnik/obraz/szybkieWczytanie.ts i wpisz nowy skrót`); } }
for (const q of zle) console.log("✗", q); if (process.argv.includes("--pominiete")) for (const q of zbedne) console.log("· zbędna (gra już to ma):", q);
console.log(`${zle.length ? "✗" : "✓"} pliki ${Object.keys(LATY).length}, łatki ${ile}, wersje w krokach ${funkcji}: chybione ${zle.length}, zbędne ${zbedne.length}`); process.exit(zle.length ? 1 : 0);
