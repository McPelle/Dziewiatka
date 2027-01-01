#!/usr/bin/env node
// node narzedzia/typy-latek.mjs — kontrola typów plików gry PO nałożeniu łatek (test-latek sprawdza tylko, czy łatka trafia i czy wynik się parsuje; błędna nazwa pola przechodziła po cichu).
// Pliki gry zostają nietknięte: kompilator dostaje połatane wersje w pamięci. Błędy, które gra ma bez łatek, nie są liczone. Wersje w krokach (kroki.mjs) powstają z kodu i nie są tu sprawdzane.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { GRA, MOJE } from "./wtyczka.mjs"; import { LATY, nalozLatki } from "../podlaczenie/laty.mjs";
const ts = createRequire(path.join(GRA, "package.json"))("typescript"), pliki = Object.keys(LATY).map((p) => path.join(GRA, p)), latane = new Map(pliki.map((f) => [f, nalozLatki(path.relative(GRA, f), fs.readFileSync(f, "utf8")).tekst.replace(/from "\.\/most"/g, `from ${JSON.stringify(path.join(MOJE, "podlaczenie/most2.ts"))}`)])); // ./most podmienia wtyczka.mjs
const cfg = ts.getParsedCommandLineOfConfigFile(path.join(MOJE, "tsconfig.json"), { noEmit: true, allowImportingTsExtensions: true, incremental: false, composite: false, skipLibCheck: true }, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, " ")); } });
const zbierz = (zLatkami, stary) => {
  const host = ts.createCompilerHost(cfg.options, true), czytaj = host.readFile.bind(host), zrodlo = host.getSourceFile.bind(host);
  if (zLatkami) { host.readFile = (f) => latane.get(path.resolve(f)) ?? czytaj(f); host.getSourceFile = (f, w, ...r) => { const t = latane.get(path.resolve(f)); return t === undefined ? stary?.getSourceFile(f) ?? zrodlo(f, w, ...r) : ts.createSourceFile(f, t, w, true); }; }
  const p = ts.createProgram({ rootNames: [...new Set([...cfg.fileNames, ...pliki])], options: cfg.options, host }), w = [];
  for (const f of pliki) { const S = p.getSourceFile(f); if (!S) continue; for (const d of [...p.getSyntacticDiagnostics(S), ...p.getSemanticDiagnostics(S)]) { const L = S.getLineAndCharacterOfPosition(d.start ?? 0); w.push({ plik: path.relative(GRA, f), kod: d.code, tekst: ts.flattenDiagnosticMessageText(d.messageText, " ").slice(0, 260), wiersz: S.text.split("\n")[L.line].trim(), kol: L.character, linia: L.line + 1 }); } }
  return { p, w };
};
const bez = zbierz(false), po = zbierz(true, bez.p), klucz = (e) => `${e.plik}|${e.kod}|${e.tekst}`, znane = new Map(); for (const e of bez.w) znane.set(klucz(e), (znane.get(klucz(e)) ?? 0) + 1);
const nowe = po.w.filter((e) => { const n = znane.get(klucz(e)) ?? 0; if (n > 0) { znane.set(klucz(e), n - 1); return false; } return true; });
for (const e of nowe) console.log(`✗ ${e.plik}:${e.linia}:${e.kol} TS${e.kod} ${e.tekst}\n    ${e.wiersz.slice(Math.max(0, e.kol - 90), e.kol + 150)}`);
console.log(`${nowe.length ? "✗" : "✓"} pliki połatane ${pliki.length}, nowe błędy typów ${nowe.length} (bez łatek gra ma ${bez.w.length})`); process.exit(nowe.length ? 1 : 0);
