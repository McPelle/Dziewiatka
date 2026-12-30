// BUDOWA POSTACI W KROKACH (LD2). Zbudowanie jednego zawodnika to jedno długie zadanie i na telefonie zatrzymuje ekran. Z podanych niżej funkcji gry powstają przy budowaniu ich
// bliźniaki „…Kroki”: dokładnie ta sama treść (kopia z drzewa składni), tylko `async` i z oddaniem ekranu między instrukcjami, gdy minął budżet czasu (szybkieWczytanie.pora/oddechKroku).
// Dzięki temu wygląd jest z definicji ten sam, a zwykłe wersje zostają dla reszty gry. Sprawdzenie: narzedzia/zrzut-postaci.mjs --porownaj.
import { createRequire } from "node:module"; import path from "node:path";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../.."), SZYBKO = path.join(TU, "../silnik/obraz/szybkieWczytanie"); let TS = null;
/** plik → funkcje: `f` nazwa, `petle` — do jakiej głębokości pętli wolno oddychać (0: tylko między instrukcjami funkcji i jej bloków). */
export const KROKI = {
  "src/ui/three/zawodnik3d.ts": [{ f: "stworzPostac" }],
  "src/ui/three/pilkarzModel.ts": [{ f: "stworzModel", petle: 1 }],
  "src/ui/three/twarzModelu.ts": [{ f: "ustawTwarz", petle: 1 }],
  "src/ui/mecz3d/MeczGrany3D.tsx": [{ f: "dodajPostac" }],
};
const nowa = (n) => `${n}Kroki`;
/** Nazwy wszystkich funkcji z bliźniakami — wywołania między nimi zamieniają się na wersje w krokach. */
const WSZYSTKIE = () => new Set(Object.values(KROKI).flat().map((q) => q.f));
export function dopiszKroki(plik, tekst) {
  const L = KROKI[plik]; if (!L) return { tekst, raport: [] }; const ts = (TS ??= createRequire(GRA + "/package.json")("typescript")), S = ts.createSourceFile(plik, tekst, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS), nazwy = WSZYSTKIE(), raport = [], wstaw = [], uzyte = new Set();
  const znajdz = (n) => { let w = null; const v = (x) => { if (w) return; if (ts.isFunctionDeclaration(x) && x.body && x.name?.text === n) { w = { wezel: x, fn: x }; return; } if (ts.isVariableStatement(x) && x.declarationList.declarations.length === 1) { const d = x.declarationList.declarations[0]; if (d.name.getText() === n && d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) && ts.isBlock(d.initializer.body)) { w = { wezel: x, fn: d.initializer }; return; } } ts.forEachChild(x, v); }; v(S); return w; };
  const wModule = new Set(); for (const x of S.statements) if (ts.isVariableStatement(x)) for (const d of x.declarationList.declarations) if (d.initializer && /^new THREE\.(Vector|Matrix|Quaternion|Euler|Box|Sphere|Color|Raycaster)/.test(d.initializer.getText())) wModule.add(d.name.getText());
  for (const { f, petle = 0 } of L) {
    const z = znajdz(f); if (!z) throw new Error(`kroki: brak funkcji ${f} w ${plik}`); const { wezel, fn } = z, od = wezel.getStart(), txt = tekst.slice(od, wezel.getEnd()), zm = [], dod = (poz, usun, t) => zm.push([poz - od, usun, t]); let ile = 0, sync = [];
    const PUNKT = "if (pora()) await oddechKroku(); ", fun = (x) => ts.isFunctionLike(x) || ts.isClassLike(x), petla = (x) => ts.isForStatement(x) || ts.isForOfStatement(x) || ts.isForInStatement(x) || ts.isWhileStatement(x) || ts.isDoStatement(x);
    const wspolne = new Map(), idz = (x, wFun, gl) => {
      if (ts.isCallExpression(x) && ts.isIdentifier(x.expression) && nazwy.has(x.expression.text)) { if (wFun) sync.push(x.expression.text); else { dod(x.getStart(), 0, "(await "); dod(x.expression.getStart(), x.expression.text.length, nowa(x.expression.text)); dod(x.getEnd(), 0, ")"); uzyte.add(x.expression.text); } }
      if (!wFun && ts.isIdentifier(x) && wModule.has(x.text)) wspolne.set(x.text, (wspolne.get(x.text) ?? 0) + 1);
      if (!wFun && gl <= petle && ts.isBlock(x)) x.statements.forEach((s, i) => { if (i === 0 && x === fn.body) return; if (ts.isFunctionDeclaration(s)) return; dod(s.getStart(), 0, PUNKT); ile++; });
      ts.forEachChild(x, (c) => idz(c, wFun || (fun(c) && c !== fn), petla(x) && c === x.statement ? gl + 1 : gl)); };
    idz(fn.body, false, 0);
    if (fn.type) dod(fn.type.getStart(), fn.type.getEnd() - fn.type.getStart(), `Promise<${fn.type.getText()}>`);
    if (ts.isFunctionDeclaration(wezel)) { const kw = wezel.getChildren().find((c) => c.kind === ts.SyntaxKind.FunctionKeyword); dod(od, kw.getStart() - od, "export async "); dod(wezel.name.getStart(), f.length, nowa(f)); }
    else { const d = wezel.declarationList.declarations[0]; dod(d.name.getStart(), f.length, nowa(f)); dod(fn.getStart(), 0, "async "); }
    zm.sort((a, b) => a[0] - b[0] || (b[1] > 0) - (a[1] > 0)); let o = "", p = 0; for (const [poz, usun, t] of zm.map((q, i) => [...q, i]).sort((a, b) => a[0] - b[0] || (a[1] > 0) - (b[1] > 0) || a[3] - b[3])) { o += tekst.slice(od + p, od + poz) + t; p = poz + usun; } o += txt.slice(p);
    wstaw.push([wezel.getEnd(), `\n/** ${f} w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */\n${o}`]); raport.push(`${f}: ${ile} miejsc na oddech${sync.length ? `, w środku domknięć bez kroków: ${[...new Set(sync)].join(", ")}` : ""}${wspolne.size ? `, wspólne obiekty modułu: ${[...wspolne].map(([k, v]) => `${k}×${v}`).join(" ")}` : ""}`);
  }
  // importy: bliźniaki z innych plików i narzędzia oddechu
  const swoje = new Set(L.map((q) => q.f)); for (const x of S.statements) if (ts.isImportDeclaration(x) && x.importClause?.namedBindings && ts.isNamedImports(x.importClause.namedBindings) && !x.importClause.isTypeOnly) for (const e of x.importClause.namedBindings.elements) { const n = (e.propertyName ?? e.name).text; if (uzyte.has(n) && !swoje.has(n)) { wstaw.push([e.getEnd(), `, ${nowa(n)}`]); uzyte.delete(n); } }
  for (const n of uzyte) if (!swoje.has(n)) throw new Error(`kroki: ${plik} woła ${n}, ale go nie importuje`);
  const pierwszy = S.statements.find((x) => ts.isImportDeclaration(x)); wstaw.push([pierwszy ? pierwszy.getStart() : 0, `import { oddechKroku, pora } from ${JSON.stringify(SZYBKO)};\n`]);
  for (const [poz, t] of wstaw.sort((a, b) => b[0] - a[0])) tekst = tekst.slice(0, poz) + t + tekst.slice(poz); return { tekst, raport };
}
