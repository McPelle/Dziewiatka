// BUDOWA POSTACI W KROKACH (LD2). Zbudowanie jednej osoby to jedno długie zadanie i na telefonie zatrzymuje ekran. Z podanych niżej funkcji gry powstają przy budowaniu ich
// bliźniaki „…Kroki”: dokładnie ta sama treść (przepisana z drzewa składni), tylko `async` i z oddaniem ekranu między instrukcjami, gdy minął budżet czasu (szybkieWczytanie.pora/oddechKroku).
// Dzięki temu wygląd jest z definicji ten sam, a zwykłe wersje zostają dla reszty gry. W plikach z `fabryki` także przepisy na osobę podawane jako funkcje (`() => postacOsoby(…)`) dostają
// drugą wersję: zKrokami(zwykła, w krokach) — woła ją kolejka dobudowy. Sprawdzenie: narzedzia/zrzut-postaci.mjs --porownaj; `MECZ_BEZ_KROKOW=1` buduje grę, w której bliźniaki wołają zwykłe wersje jednym ciągiem (pomiar „przed”).
import { createRequire } from "node:module"; import path from "node:path";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../.."), SZYBKO = path.join(TU, "../silnik/obraz/szybkieWczytanie"); let TS = null;
/** plik → funkcje: `f` nazwa, `petle` — do jakiej głębokości pętli wolno oddychać (domyślnie 3; 0: tylko między instrukcjami funkcji i jej bloków), `rejestr` — wersja w krokach dostępna też dla modułów silnika
 *  (KROKOWE), `stan` — zmienne modułu, które funkcja ustawia na czas swojej pracy (inna budowa w przerwie ich nie zepsuje), `mapy` — stałe liczone przez `lista.map(…)`, w których wolno oddychać po każdym elemencie,
 *  `wewn` — funkcje pomocnicze w środku (albo parametry), które też mają iść w krokach, `cb` — które argumenty są funkcją do wykonania w krokach, `drzewa` — oddech także w `obiekt.traverse(…)` (gdy nie zmienia drzewa). */
const F = (...n) => n.map((f) => (typeof f === "string" ? { f } : f));
export const KROKI = {
  "src/ui/three/zawodnik3d.ts": F({ f: "stworzPostac", rejestr: true }),
  "src/ui/three/pilkarzModel.ts": F("stworzModel", "getrJednymKawalkiem"),
  "src/ui/three/twarzModelu.ts": [{ fabryki: true }, ...F("ustawTwarz")],
  "src/ui/three/wlosy/wlosyModelu.ts": F("siatkaWlosowModelu", "geometriaWlosow", "karty4k", "siatkaOpaskiModelu", "glowaKart4k"),
  "src/ui/three/wlosy/lokiMasa.ts": F("teksturaLokow"),
  "src/ui/three/maskotka3d.ts": F("zbudujMaskotke"),
  "src/ui/three/twarzMeczu/ksztaltTwarzy4k.ts": F("poprawMorfyTwarzy"),
  "src/ui/three/wlosy/karty.ts": F({ f: "kartyWlosow", stan: ["gladkiPromien", "bezMalzowin"] }, "mapaDokladna", "przygotujMape", "siatkaOpaskiGlowy"),
  "src/ui/three/krojKolnierza3d.ts": F("krojKolnierza3d", "zbuduj"),
  "src/ui/three/kolnierzSzyja3d.ts": F("dodajKolnierzSzyi", "geometriaKolnierzaSzyi"),
  "src/ui/three/getrZeSkory.ts": F("getrZeSkory", "zbuduj"),
  "src/ui/three/bielizna3d.ts": F("nalozRekawice3d"),
  "src/ui/three/rekawice3d.ts": F("dodajMankiet"),
  "src/ui/three/tuleja3d.ts": F("trojkatyKonczyny", "ksztaltTulei"),
  "src/ui/three/rekawDlugi3d.ts": F("dlugiRekaw3d", "ukryjSzew", "wytnij", "mostek"),
  "src/ui/three/wyglad3d2110.ts": F("opaskaKapitana3D", "opaskaNaRamie3D", "geometriaOpaskiNaRamie", "opaskaZSiatki", "oblozenieReki", "geometriaOpaskiKapitana", { f: "morfyOpaski", mapy: ["WEZLY"] }, { f: "teksturaOpaskiKapitana", wewn: ["rysuj"] }, "pierscienRamienia", "pierscienCiasny", "pasNaRece", "pierscienNadgarstka", "opaskaDopasowana", "bandazNaRekach", "plasterNaNosie"),
  "src/ui/three/sprzet3d.ts": F("nalozSprzetOsoby", "bandazOsoby3d", { f: "ustawKoszulke", drzewa: true, wewn: ["war"] }, "koszulkaWpuszczona4k", "spodenkiPodWlozona", "naObwod", "gumkaPasa", "nawinZgodnie", "zaszyjDziurki", "zamknijDrzazgi"),
  "src/ui/three/osoby3d.ts": F({ f: "postacZUbioru", rejestr: true }, { f: "postacOsoby", rejestr: true }),
  "src/ui/three/rynsztunek3d.ts": F("rynsztunek"),
  "src/ui/three/odziez3d.ts": F("zalozOdziez", { f: "geometriaOdziezy", rejestr: true }, "zbuduj"),
  "src/ui/three/odziez4k.ts": F({ f: "ubierz4k", wewn: ["dodaj", "szal"] }, "geometriaKolnierza", "geometriaSzalika", "pierscien", "doczep", "zejscie", { f: "zPamieci", wewn: ["f"], cb: [2] }, "ksztaltGory", "ksztaltSpodni", "obwiednia", "normalne", "brzegi", "promien", "szyja", "poly", "wagiUd", "podUbraniem", "kafel", "materialOdziezy"),
  "src/ui/three/opaski3d.ts": F("zageszczonyGetr", "naKsztaltOsoby", "kotwicePierscienia"),
  "src/ui/ubior3d.ts": F("warstwyPoUtworzeniu", "getryKompletu", "zalozOpaski", "nalozWierzch"),
  "src/ui/ubiorSztabu3d.ts": F({ f: "ubierzSztab", rejestr: true }),
  "src/ui/three/podKoszulka3d.ts": F({ f: "teksturaOwlosienia", rejestr: true }, { f: "ubierzPodKoszulke", rejestr: true, drzewa: true }, "geometria", { f: "pasNaTalii", wewn: ["w"] }, "pasWyzej", { f: "goraSpodenek", wewn: ["przekroj"] }, "bezStarejGory", "gladkieWagi", "sznurekSpodenek"),
  "src/ui/three/sprzetSedziego3d.ts": F("sprzetSedziego3d", "zegarek", "gwizdek", "zestaw", "kieszen", "naSkorze", "naPiersi"),
  "src/ui/mecz3d/haki.ts": F("wywolajHakiPostaci", "wywolajHakiSedziego"),
  "src/ui/mecz3d/ubiorPostaci.ts": [{ fabryki: true }],
  "src/ui/mecz3d/MeczGrany3D.tsx": F("dodajPostac", "dodajSedziego"),
  "src/ui/three/otoczenieNowejSceny/ludzie.ts": [{ fabryki: true }, ...F("zbudujJedna")],
  "src/ui/three/wagiBarku.ts": F({ f: "gladkiBark", drzewa: true }, "gladkieWagi"),
  "src/ui/three/kibiceZBliska.ts": [{ fabryki: true }, ...F("gesteWlosy", { f: "przylegajace", drzewa: true }, { f: "zapiszOsobe", drzewa: true }, "rysyWidza", "mankiety")],
  "src/ui/three/strojGladki4k.ts": F("gladkiStroj", "gesteSpodenki", "nogawka", "rantNogawki"),
  "src/ui/three/koszulkaHD.ts": F("przygotujKoszulke", "koszulkaHD", "podzielSiatke", "wyprostujDekolt", "wygladzKoszulke"),
  "src/ui/futsalPlaza/lawkaFP.ts": [{ fabryki: true }, ...F("sztabFP")],
  "src/ui/three/zamaskowani3d.ts": F("zamaskowany"),
  "src/ui/three/otoczenieMeczu/akcjeKibicow.ts": [{ fabryki: true }, ...F("zbudujMaskotkeKlubu")],
  "src/ui/three/korki3d.ts": F("przebudujButy"),
  "src/ui/three/korki4k.ts": F("podmienButy", "butyLod", "para", "lustroSiatki"),
  "src/ui/three/skoraKolana.ts": F("zageszczSkoreKolana", "zageszczObszar", "przebieg"),
};
/** Funkcje silnika meczu, które mają ręcznie napisane obie wersje (nazwa i nazwa + „Kroki”). */
const PARY = new Set(["zawolaj"]);
const TABLICOWE = /^(forEach|traverse|traverseVisible|map|flatMap|filter|find|findIndex|some|every|reduce|sort|then|catch|finally|replace|from)$/, PUNKT = "if (pora()) await oddechKroku(); ", nowa = (n) => `${n}Kroki`;
const NAZWY = !!process.env.MECZ_KROKI_NAZWY; // próby: oddech podaje miejsce, więc widać, między którymi instrukcjami krok był długi
/** `proste` — bliźniaki bez oddechu, wołające zwykłą wersję (do porównań). */
export function dopiszKroki(plik, tekst, proste = false) {
  const cfg = KROKI[plik]; if (!cfg) return { tekst, raport: [] }; const ts = (TS ??= createRequire(GRA + "/package.json")("typescript")), S = ts.createSourceFile(plik, tekst, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS), raport = [];
  if (proste) { let wy = tekst; for (const q of cfg) if (q.f) { const wew = new RegExp(`(^|\\n)( +)const ${q.f} = `).exec(tekst); const t = `const ${nowa(q.f)} = async (...a: Parameters<typeof ${q.f}>) => ${q.f}(...a);`; if (wew) { const S2 = ts.createSourceFile(plik, wy, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS); let kon = -1; const sz = (x) => { if (kon >= 0) return; if (ts.isVariableStatement(x) && x.declarationList.declarations[0].name.getText() === q.f) { kon = x.end; return; } ts.forEachChild(x, sz); }; sz(S2); wy = wy.slice(0, kon) + `\n${t}` + wy.slice(kon); } else wy += `\nexport ${t}`; if (q.rejestr) wy += `\nKROKOWE_.${q.f} = ${nowa(q.f)} as never;`; } if (cfg.some((q) => q.rejestr)) wy = `import { KROKOWE as KROKOWE_ } from ${JSON.stringify(SZYBKO)};\n` + wy; return { tekst: wy, raport: ["proste"] }; }
  const L = cfg.filter((q) => q.f), mapy = new Set(L.flatMap((q) => q.mapy ?? [])), wewn = new Set(L.flatMap((q) => q.wewn ?? [])), cbArg = new Map(L.filter((q) => q.cb).map((q) => [q.f, q.cb])), fab = cfg.find((q) => q.fabryki), blizniak = new Map(L.map((q) => [q.f, nowa(q.f)])), importy = new Map(), uzyte = new Set(), potrzebne = new Set();
  const juzSa = new Set(S.statements.filter((x) => ts.isImportDeclaration(x)).flatMap((x) => (x.importClause?.namedBindings?.elements ?? []).map((e) => e.name.text)));
  const zPliku = (spec) => { if (!spec.startsWith(".")) return null; const b = path.posix.normalize(path.posix.join(path.posix.dirname(plik), spec)); return [`${b}.ts`, `${b}.tsx`, `${b}/index.ts`].find((k) => KROKI[k]) ?? null; };
  for (const x of S.statements) if (ts.isImportDeclaration(x) && x.importClause?.namedBindings && ts.isNamedImports(x.importClause.namedBindings) && !x.importClause.isTypeOnly) {
    const spec = x.moduleSpecifier.text, z = zPliku(spec); for (const e of x.importClause.namedBindings.elements) { if (e.isTypeOnly) continue; const n = (e.propertyName ?? e.name).text, l = e.name.text; if (!(z ? KROKI[z].some((q) => q.f === n) : path.resolve(spec) === SZYBKO && PARY.has(n))) continue; blizniak.set(l, nowa(l)); if (!juzSa.has(nowa(l))) importy.set(l, { e, t: l === n ? nowa(n) : `${nowa(n)} as ${nowa(l)}` }); } }
  // ——— co jest funkcją, co wywołuje się na miejscu ———
  const fun = (x) => ts.isFunctionLike(x) && !!x.body, strz = (x) => (ts.isArrowFunction(x) || ts.isFunctionExpression(x)) && !(x.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) && !x.asteriskToken, bezNawiasow = (x) => { while (x && ts.isParenthesizedExpression(x)) x = x.expression; return x; };
  const naMiejscu = (x) => ts.isCallExpression(x) && ts.isParenthesizedExpression(x.expression) && strz(bezNawiasow(x.expression)); // (() => { … })()
  const petlaCb = (x) => ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression) && /^(forEach|traverse)$/.test(x.expression.name.text) && x.arguments.length === 1 && strz(x.arguments[0]) && ts.isExpressionStatement(x.parent); // lista.forEach((q) => { … });
  const krokowe = new Set(), owin = new Set(); // stałe z przepisem w dwóch wersjach; przepisy do owinięcia
  const wola = (korzen) => { let w = false; const idz = (x) => { if (w) return; if (ts.isCallExpression(x) && ts.isIdentifier(x.expression) && (blizniak.has(x.expression.text) || krokowe.has(x.expression.text) || wewn.has(x.expression.text))) { w = true; return; } if (naMiejscu(x)) { idz(bezNawiasow(x.expression).body); x.arguments.forEach(idz); return; } if (petlaCb(x)) { idz(x.expression); idz(x.arguments[0].body); return; } if (x !== korzen && (fun(x) || ts.isClassLike(x))) return; ts.forEachChild(x, idz); }; idz(korzen); return w; };
  if (fab) { const kand = []; const zb = (x) => { if (strz(x)) { let p = x.parent; while (ts.isParenthesizedExpression(p)) p = p.parent; const wKolekcji = ts.isCallExpression(p) && p.arguments.includes(x) && ts.isPropertyAccessExpression(p.expression) && TABLICOWE.test(p.expression.name.text), stala = ts.isVariableDeclaration(p) && ts.isIdentifier(p.name) ? p.name.text : null; if (!wKolekcji && !(ts.isCallExpression(p) && bezNawiasow(p.expression) === x)) kand.push({ x, stala }); } ts.forEachChild(x, zb); }; zb(S);
    for (let zm = true; zm;) { zm = false; for (const k of kand) if (!owin.has(k.x) && wola(k.x.body)) { owin.add(k.x); if (k.stala) krokowe.add(k.stala); zm = true; } } }
  // ——— przepisywanie: `kr` — w wersji w krokach, `gl` — głębokość pętli, `mx` — do której wolno oddychać ———
  let ile = 0, sync = new Set(), drzewa = false; const wiodace = (x) => tekst.slice(x.getFullStart(), x.getStart()), dzieci = (x) => { const d = []; ts.forEachChild(x, (c) => { d.push(c); }); return d.sort((a, b) => a.getFullStart() - b.getFullStart()); }, linia = (x) => S.getLineAndCharacterOfPosition(x.getStart());
  const MIEJSCA = []; const licznik = () => { potrzebne.add("poraP").add("oddechKroku").add("miejsce"); MIEJSCA.push(`kL${MIEJSCA.length}_`); return MIEJSCA[MIEJSCA.length - 1]; }, etykieta = (x) => (NAZWY ? JSON.stringify(`${plik.split("/").pop()}:${linia(x).line + 1}:${linia(x).character}`) : "");
  const malaPetla = (x) => ts.isForStatement(x) && x.condition && ts.isBinaryExpression(x.condition) && ts.isNumericLiteral(x.condition.right) && Number(x.condition.right.text) <= 32, maPetle = (x) => { let w = false; const v = (q) => { if (w || (q !== x && fun(q))) return; if (q !== x && petla(q)) { w = true; return; } ts.forEachChild(q, v); }; v(x); return w; };
  /** `lista.map((q) => { … pętla … })`: element po elemencie z oddechem. */
  const duzaMapa = (x) => { const c = x.expression, f = x.arguments[0]; return ts.isPropertyAccessExpression(c) && c.name.text === "map" && x.arguments.length === 1 && strz(f) && ts.isBlock(f.body) && maPetle(f.body) && !(c.questionDotToken && wola(f.body)); };
  /** Instrukcja, która może trwać: woła funkcję albo ma w sobie pętlę. */
  const pracuje = (x) => { let w = false; const v = (q) => { if (w || (q !== x && fun(q))) return; if (ts.isCallExpression(q) || petla(q)) { w = true; return; } ts.forEachChild(q, v); }; v(x); return w; };
  const punktPetli = (x) => { ile++; return `if (poraP(${licznik()})) await oddechKroku(${etykieta(x)}); `; };
  const punkt = (x) => { ile++; potrzebne.add("pora").add("oddechKroku"); return NAZWY ? `if (pora()) await oddechKroku(${etykieta(x)}); ` : PUNKT; };
  const petla = (x) => ts.isForStatement(x) || ts.isForOfStatement(x) || ts.isForInStatement(x) || ts.isWhileStatement(x) || ts.isDoStatement(x);
  const gen = (x, kr, gl, mx) => {
    if (kr && ts.isCallExpression(x)) {
      const c = x.expression, zl = (od) => { let o = "", p = od; const doK = ts.isIdentifier(c) ? cbArg.get(c.text) : undefined; for (const a of [...(x.typeArguments ?? []), ...x.arguments]) { o += tekst.slice(p, a.getFullStart()) + (doK?.includes(x.arguments.indexOf(a)) && strz(a) ? `${wiodace(a)}${asynch(a, mx)}` : gen(a, true, gl, mx)); p = a.end; } return o + tekst.slice(p, x.end); };
      if (ts.isIdentifier(c) && (blizniak.has(c.text) || krokowe.has(c.text))) { uzyte.add(c.text); return `${wiodace(x)}(await ${blizniak.get(c.text) ?? `${c.text}.kroki`}${zl(c.end)})`; }
      if (naMiejscu(x) && wola(x)) return `${wiodace(x)}(await (${asynch(bezNawiasow(c), mx)})${zl(c.end)})`;
      if (mapy.size && ts.isVariableDeclaration(x.parent) && mapy.has(x.parent.name.getText()) && ts.isPropertyAccessExpression(c) && c.name.text === "map" && strz(x.arguments[0])) { potrzebne.add("mapaKroki"); return `${wiodace(x)}(await mapaKroki(${gen(c.expression, true, gl, mx).trim()}, ${asynch(x.arguments[0], mx)}))`; }
      if (ts.isIdentifier(c) && wewn.has(c.text)) return `${wiodace(x)}(await ${c.text}${zl(c.end)})`;
      if (wewn.size && ts.isPropertyAccessExpression(c) && c.name.text === "then" && x.arguments.length === 1 && strz(x.arguments[0]) && wola(x.arguments[0].body)) return `${wiodace(x)}${gen(c, true, gl, mx).trim()}(${asynch(x.arguments[0], mx)})`;
      if (duzaMapa(x)) { const ew = !!c.questionDotToken, n = wola(x.arguments[0].body) ? "mapaKroki" : ew ? "mapaPoLubNic" : "mapaPo"; potrzebne.add(n); ile++; return `${wiodace(x)}(await ${n}(${gen(c.expression, true, gl, mx).trim()}, ${n === "mapaKroki" ? asynch(x.arguments[0], mx) : gen(x.arguments[0], false, 0, mx).trim()}))`; }
      if (petlaCb(x) && c.name.text === "forEach" && !wola(x) && ts.isBlock(x.arguments[0].body)) { potrzebne.add("petlaPo"); return `${wiodace(x)}(await petlaPo(${gen(c.expression, true, gl, mx).trim()}, ${gen(x.arguments[0], false, 0, mx).trim()}, ${licznik()}))`; }
      if (petlaCb(x) && (wola(x) || (drzewa && c.name.text === "traverse" && ts.isBlock(x.arguments[0].body)))) { const n = c.name.text === "traverse" ? "drzewoKroki" : "petlaKroki"; potrzebne.add(n); return `${wiodace(x)}(await ${n}(${gen(c.expression, true, gl, mx).trim()}, ${asynch(x.arguments[0], mx)}))`; }
    }
    if (kr && wewn.size && fun(x) && strz(x) && ts.isVariableDeclaration(x.parent) && wewn.has(x.parent.name.getText())) return `${wiodace(x)}${asynch(x, mx)}`;
    if (fun(x)) { const zwykla = zlozone(x, false, 0, mx); if (!owin.has(x)) { if (kr && wola(x.body)) sync.add(linia(x).line + 1); return zwykla; } potrzebne.add("zKrokami"); const w = wiodace(x); return `${w}zKrokami(${zwykla.slice(w.length)}, ${asynch(x, fab.petle ?? 3)})`; }
    if (ts.isClassLike(x)) return zlozone(x, false, 0, mx); return zlozone(x, kr, gl, mx);
  };
  const zlozone = (x, kr, gl, mx) => {
    let o = "", p = x.getFullStart(); const blok = kr && ts.isBlock(x), pierwszy = blok && fun(x.parent) ? x.statements[0] : null;
    for (const c of dzieci(x)) {
      if (c.end <= p) continue; const cialo = petla(x) && c === x.statement, g0 = gl + (cialo ? 1 : 0); let g = gen(c, kr, g0, mx); const w = wiodace(c).length;
      if (blok && gl === 0) { if (c !== pierwszy && !ts.isFunctionDeclaration(c)) g = g.slice(0, w) + punkt(c) + g.slice(w); }
      else if (kr && cialo && g0 <= mx && !malaPetla(x) && (g0 < 2 || maPetle(x) || wola(c))) { if (ts.isBlock(c)) { const i = g.indexOf("{") + 1; g = g.slice(0, i) + " " + punktPetli(c) + g.slice(i); } else g = `${g.slice(0, w)}{ ${punktPetli(c)}${g.slice(w)} }`; }
      else if (blok && gl <= Math.min(mx, 2) && c !== x.statements[0] && !ts.isFunctionDeclaration(c) && pracuje(c)) g = g.slice(0, w) + punktPetli(c) + g.slice(w);
      o += tekst.slice(p, c.getFullStart()) + g; p = c.end; }
    return o + tekst.slice(p, x.end);
  };
  /** Wersja `async` funkcji bez nazwy (albo z nazwą `n`). */
  const asynch = (f, mx, n) => {
    const par = `${f.typeParameters ? `<${f.typeParameters.map((q) => q.getText()).join(", ")}>` : ""}(${f.parameters.map((q) => gen(q, false, 0, mx)).join(",").trim()})${f.type ? `: Promise<${f.type.getText()}>` : ""}`, cialo = gen(f.body, true, 0, mx).trim();
    return ts.isArrowFunction(f) ? `async ${par} => ${cialo}` : `async function${n ? ` ${n}` : ""}${par} ${cialo}`;
  };
  // ——— bliźniaki funkcji z nazwą, tuż za oryginałem ———
  const znajdz = (n) => { let w = null; const v = (x) => { if (w) return; if (ts.isFunctionDeclaration(x) && x.body && x.name?.text === n) { w = { wezel: x, fn: x }; return; } if (ts.isVariableStatement(x) && x.declarationList.declarations.length === 1) { const d = x.declarationList.declarations[0]; if (d.name.getText() === n && d.initializer && strz(d.initializer)) { w = { wezel: x, fn: d.initializer }; return; } } ts.forEachChild(x, v); }; v(S); return w; };
  const wModule = new Set(); for (const x of S.statements) if (ts.isVariableStatement(x)) for (const d of x.declarationList.declarations) if ((d.initializer && /^new THREE\.(Vector|Matrix|Quaternion|Euler|Box|Sphere|Color|Raycaster)/.test(d.initializer.getText())) || (x.declarationList.flags & ts.NodeFlags.Let)) wModule.add(d.name.getText());
  const za = new Map(), KON = []; for (const { f, petle = 3, rejestr, stan, drzewa: dr } of L) { drzewa = !!dr;
    const z = znajdz(f); if (!z) throw new Error(`kroki: brak funkcji ${f} w ${plik}`); ile = 0; sync = new Set(); const { wezel, fn } = z, jawna = wezel.parent === S;
    const t = ts.isFunctionDeclaration(wezel) ? `${jawna ? "export " : ""}${asynch(fn, petle, nowa(f))}` : `${jawna ? "export " : ""}const ${nowa(f)} = ${asynch(fn, petle)};`; za.set(wezel, `\n/** ${f} w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */\n${t}`); if (rejestr) { KON.push(`KROKOWE.${f} = ${nowa(f)} as never;`); potrzebne.add("KROKOWE"); } if (stan) { KON.push(`KONTEKSTY.push({ daj: () => [${stan.join(", ")}] as const, wez: (w: never) => { [${stan.join(", ")}] = w as unknown as [${stan.map((q) => `typeof ${q}`).join(", ")}]; } });`); potrzebne.add("KONTEKSTY"); }
    drzewa = false; const wsp = new Map(), sz = (x) => { if (x !== fn && fun(x)) return; if (ts.isIdentifier(x) && wModule.has(x.text) && !(ts.isPropertyAccessExpression(x.parent) && x.parent.name === x)) wsp.set(x.text, (wsp.get(x.text) ?? 0) + 1); ts.forEachChild(x, sz); }; sz(fn);
    raport.push(`${f}: ${ile} miejsc na oddech${sync.size ? `, domknięcia bez kroków w liniach ${[...sync].join(", ")}` : ""}${wsp.size ? `, wspólne w module: ${[...wsp].map(([k, v]) => `${k}×${v}`).join(" ")}` : ""}`);
  }
  // ——— cały plik: zwykła treść (z owiniętymi przepisami) + bliźniaki + importy ———
  ile = 0; sync = new Set(); const pisz = (x) => { let o = "", p = x.getFullStart(); for (const c of dzieci(x)) { if (c.end <= p) continue; o += tekst.slice(p, c.getFullStart()) + (owin.has(c) ? gen(c, false, 0, 0) : pisz(c)) + (za.get(c) ?? ""); p = c.end; } return o + tekst.slice(p, x.end); };
  const zapas = MIEJSCA.length; pisz(S); MIEJSCA.length = zapas; for (const [l, { e, t }] of importy) if (uzyte.has(l)) za.set(e, `, ${t}`); ile = 0; // pierwszy przebieg mówi, które bliźniaki są potrzebne
  let wy = pisz(S); if (owin.size) raport.push(`przepisy na osobę w dwóch wersjach: ${owin.size}${krokowe.size ? ` (stałe: ${[...krokowe].join(", ")})` : ""}, ${ile} miejsc na oddech${sync.size ? `, domknięcia bez kroków w liniach ${[...sync].join(", ")}` : ""}`);
  for (const n of uzyte) if (!importy.has(n) && !juzSa.has(nowa(n)) && !L.some((q) => q.f === n) && !krokowe.has(n)) throw new Error(`kroki: ${plik} woła ${n} bez wersji w krokach`);
  for (const x of S.statements) if (ts.isImportDeclaration(x) && path.resolve(x.moduleSpecifier.text) === SZYBKO) for (const e of x.importClause?.namedBindings?.elements ?? []) potrzebne.delete(e.name.text); // już zaimportowane przez łatki
  const pierwszy = S.statements.find((x) => ts.isImportDeclaration(x)), i0 = pierwszy ? pierwszy.getStart() : 0; if (potrzebne.size) wy = wy.slice(0, i0) + `import { ${[...potrzebne].join(", ")} } from ${JSON.stringify(SZYBKO)};\n${MIEJSCA.length ? `const ${MIEJSCA.map((n) => `${n} = miejsce()`).join(", ")};\n` : ""}` + wy.slice(i0); if (KON.length) wy += `\n${KON.join("\n")}\n`;
  return { tekst: wy, raport };
}
