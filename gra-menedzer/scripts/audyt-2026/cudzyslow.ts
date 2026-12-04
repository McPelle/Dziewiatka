// Audyt 2026 — polskie cudzysłowy w tekstach gry: „tekst" (zamknięcie prostym ") → „tekst”.
// Zmienia WYŁĄCZNIE zawartość literałów (szablony `…`, '…') znalezionych przez parser TypeScript — kod i komentarze bez zmian.
// Użycie: npx tsx scripts/audyt-2026/cudzyslow.ts [--zapisz] plik.ts [plik2.tsx …]
import ts from "typescript";
import fs from "node:fs";

const zapisz = process.argv.includes("--zapisz");
const pliki = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const WZOR = /„([^"„”\n`$]{1,80})"/g;
let razem = 0;
for (const plik of pliki) {
  const tekst = fs.readFileSync(plik, "utf8");
  const sf = ts.createSourceFile(plik, tekst, ts.ScriptTarget.Latest, true, plik.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const zmiany: { od: number; do: number; nowy: string }[] = [];
  const odwiedz = (n: ts.Node) => {
    if (ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) || ts.isStringLiteral(n) || ts.isJsxText(n)) {
      const od = n.getStart(sf), d = n.getEnd(); const surowy = tekst.slice(od, d);
      // w '…' i `…` prosty " nie zamyka literału — można bezpiecznie zamienić; w "…" nie wystąpi (zamknąłby literał)
      if (!surowy.startsWith('"')) { const nowy = surowy.replace(WZOR, "„$1”"); if (nowy !== surowy) zmiany.push({ od, do: d, nowy }); }
    }
    ts.forEachChild(n, odwiedz);
  };
  odwiedz(sf);
  if (!zmiany.length) continue;
  let wyn = tekst; for (const z of zmiany.sort((a, b) => b.od - a.od)) wyn = wyn.slice(0, z.od) + z.nowy + wyn.slice(z.do);
  razem += zmiany.length; console.log(`${plik}: ${zmiany.length}`);
  if (zapisz) fs.writeFileSync(plik, wyn);
}
console.log(`razem literałów: ${razem}${zapisz ? " (zapisano)" : " (podgląd — dodaj --zapisz)"}`);
