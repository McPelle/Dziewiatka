// npx tsx scripts/jakosc4k/zamknietyMecz.test.ts — zamknięty mecz niczego nie trzyma: moduły, które dostają silnik rysowania. Bez przeglądarki, kilka sekund.
// Zmienna modułu żyje tak długo jak gra. Zapamiętany w niej silnik (policja konna, kon3d.ts) trzymał po wyjściu cały zamknięty mecz: w dawnym meczu z końmi strona miała po wyjściu 785 MB zamiast ok. 300.
// Całą grę w przeglądarce (awatary → mecz → wyjście → okno 360° → mecz) sprawdza public3d/mecz3d-nowy/narzedzia/wyciek-gry.mjs, dla dawnego i nowego meczu.
import { spawnSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import ts from "typescript";
const GRA = path.resolve(__dirname, "../.."), SRC = path.join(GRA, "src"), /** nowy mecz jest włożony do gry (wydanie); w źródłach przed włożeniem pudełka dokłada dopiero laty.mjs, więc pliki czytamy już z łatami */ WLOZONY = fs.existsSync(path.join(SRC, "ui/mecz2/silnik/obraz/sluchaczeKarty.ts"));
/** Kto może mieć silnik w zmiennej modułu i dlaczego: własny silnik tego modułu (sam go zamyka i zeruje) albo uchwyt puszczany od razu po użyciu. */
const WOLNO: Record<string, string> = {
  "src/ui/obraz3d/renderer.ts: r": "własny silnik miniatur i awatarów, zamykany w tym pliku", "src/ui/three/twarz3d.ts: silnik": "własny silnik portretów, zamykany w tym pliku", "src/ui/stroj360/scena360.ts: wspolny": "własny silnik okna 360°, zamykany w tym pliku",
  "src/ui/obraz3d/renderer.ts: otocz": "światło tego samego własnego silnika, zerowane razem z nim", "src/ui/three/stroj3d.ts: silnik": "pożyczony silnik miniatur, zerowany przy jego zamknięciu (poZwolnieniu)",
  "src/ui/three/debugSilnika.ts: uchwyt": "tylko audyt włączony ręcznie (dz_silnik = 1), w grze zawsze pusty", "src/ui/three/twarzSkora4k.ts: karta": "czeka na mapy skóry; puszczana po ich wczytaniu i po błędzie",
};
/** próby w osobnym procesie (`--expose-gc`, świeże moduły) */
const PROBY: Record<string, () => Promise<string>> = {
  "policja konna nie pamięta silnika rysowania": async () => {
    const { ustawRendererKoni } = await import("../../src/ui/three/kon3d"); const slad = (() => { const r = { extensions: { has: () => false, get: () => null } }; ustawRendererKoni(r as never); return new WeakRef(r); })();
    for (let i = 0; i < 6; i++) { await new Promise((ok) => setTimeout(ok, 20)); (globalThis as unknown as { gc: () => void }).gc(); } return slad.deref() ? "silnik został w module kon3d.ts" : ""; },
  ...Object.fromEntries((WLOZONY ? [["miniatury i awatary", "obraz3d/renderer"], ["portrety", "three/twarz3d"], ["sceny", "three/renderer/utworzRenderer"], ["okno 360°", "stroj360/scena360"]] : []).map(([co, plik]) => [`${co}: pudełka słuchaczy są od razu, bez wczytania meczu`, async () => { await import(`../../src/ui/${plik}`); return typeof (globalThis as { __sluchaczeKarty?: unknown }).__sluchaczeKarty === "function" ? "" : `samo ${plik}.ts nie wczytuje sluchaczeKarty.ts`; }])),
};
function pliki(k: string, w: string[] = []): string[] { for (const d of fs.readdirSync(k, { withFileTypes: true })) { const p = path.join(k, d.name); if (d.isDirectory()) pliki(p, w); else if (/\.tsx?$/.test(d.name)) w.push(p); } return w; }
async function kod(): Promise<string[]> {
  const zle: string[] = [], uzyte = new Set<string>(), L = WLOZONY ? null : ((await import(pathToFileURL(path.join(GRA, "public3d/mecz3d-nowy/podlaczenie/laty.mjs")).href)) as { LATY: Record<string, unknown>; naloz(n: string, t: string): string });
  for (const p of pliki(SRC)) {
    const n = path.relative(GRA, p).split(path.sep).join("/"), t0 = fs.readFileSync(p, "utf8"), t = L?.LATY[n] ? L.naloz(n, t0) : t0;
    if (/\bodpnijScene = useRef/.test(t) && !/odpnijScene\.current\?\.\(\); odpnijScene\.current = null; \}, \[\]\)/.test(t)) zle.push(`${n}: po wyjściu z meczu odpnijScene zostaje pełne — zapamiętany przycisk ekranu trzyma wtedy całą scenę`);
    if (!/\bWebGLRenderer\b/.test(t)) continue;
    const f = ts.createSourceFile(n, t, ts.ScriptTarget.Latest, true, p.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    /** typy tego pliku, które mają w sobie silnik */ const typy = new Set<string>(); for (const s of f.statements) if ((ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) && /\bWebGLRenderer\b/.test(s.getText())) typy.add(s.name.text);
    const maSilnik = (q: ts.TypeNode): boolean => { const x = q.getText(); if (ts.isFunctionTypeNode(q) || /^(WeakRef|WeakMap|WeakSet)</.test(x)) return false; if (ts.isUnionTypeNode(q)) return q.types.some(maSilnik); if (ts.isParenthesizedTypeNode(q)) return maSilnik(q.type); return /\bWebGLRenderer\b/.test(x) || [...typy].some((y) => new RegExp(`\\b${y}\\b`).test(x)); };
    for (const s of f.statements) if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) { const naj = d.initializer && ts.isNewExpression(d.initializer) ? d.initializer.typeArguments?.filter(() => !/^Weak/.test((d.initializer as ts.NewExpression).expression.getText())) ?? [] : []; if (!((d.type && maSilnik(d.type)) || naj.some(maSilnik))) continue; const k = `${n}: ${d.name.getText()}`; if (WOLNO[k]) uzyte.add(k); else zle.push(`${k} — zmienna modułu z silnikiem rysowania; zapamiętaj tylko to, co z niego potrzebne, albo dopisz własny silnik do WOLNO`); }
    let tworzy = false; const idz = (q: ts.Node): void => { if (ts.isNewExpression(q) && /(^|\.)WebGLRenderer$/.test(q.expression.getText())) tworzy = true; ts.forEachChild(q, idz); }; idz(f);
    if (tworzy) { const wczytuje = f.statements.some((s) => ts.isImportDeclaration(s) && /\/sluchaczeKarty["']$/.test(s.moduleSpecifier.getText())), wola = /[^"/\w]sluchaczeKarty\(|__sluchaczeKarty\?\.\(/.test(t); if (!wczytuje || !wola) zle.push(`${n}: tworzy silnik rysowania bez pudełek (${wczytuje ? "" : "brak importu sluchaczeKarty.ts"}${!wczytuje && !wola ? ", " : ""}${wola ? "" : "brak wywołania zaraz po powstaniu"})`); }
  }
  for (const k of Object.keys(WOLNO)) if (!uzyte.has(k)) zle.push(`${k} — jest na liście WOLNO, a w kodzie już go nie ma`); return zle;
}
const ktora = process.argv[2];
if (ktora) void PROBY[ktora]().then((w) => { if (w) console.log(w); process.exit(w ? 1 : 0); }, (e) => { console.log(String(e?.message ?? e).slice(0, 300)); process.exit(1); });
else void (async () => {
  let zle = 0; const pokaz = (w: boolean, co: string, opis = "") => { if (!w) zle++; console.log(`${w ? "✓" : "✗"} ${co}${opis ? ": " + opis : ""}`); };
  for (const k of Object.keys(PROBY)) { const w = spawnSync(process.execPath, ["--expose-gc", ...process.execArgv, process.argv[1], k], { encoding: "utf8" }); pokaz(!w.status, k, w.status ? (w.stdout + w.stderr).trim().slice(0, 400) : ""); }
  const z = await kod(); pokaz(!z.length, "kod gry: żaden moduł nie trzyma cudzego silnika, każdy nowy silnik ma pudełka, ekran meczu puszcza scenę", z.join("\n    "));
  console.log(zle ? `✗ ZAMKNIĘTY MECZ: ${zle} prób na czerwono` : "✓ ZAMKNIĘTY MECZ: po wyjściu nikt nie trzyma silnika rysowania"); process.exit(zle ? 1 : 0);
})();
