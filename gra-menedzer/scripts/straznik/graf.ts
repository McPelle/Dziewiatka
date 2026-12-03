/**
 * Strażnik — graf importów src/ (+ App.tsx, index.ts).
 * Parsuje każdy plik kompilatorem TypeScript (bez sprawdzania typów), rozwiązuje ścieżki
 * i zbiera: krawędzie (uruchomieniowe / tylko typy / leniwe), powiązania importów,
 * użycia „gorliwe” (wykonywane przy ładowaniu modułu — ryzyko TDZ w cyklu),
 * eksporty z rodzajem deklaracji oraz deklaracje najwyższego poziomu.
 */
import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

export const KORZEN = process.env.STRAZNIK_KORZEN ? path.resolve(process.env.STRAZNIK_KORZEN) : path.resolve(__dirname, "..", "..");
export const rel = (p: string) => path.relative(KORZEN, p).split(path.sep).join("/");

export type RodzajKrawedzi = "run" | "typ" | "leniwa";
export interface Krawedz {
  spec: string;            // tekst ze ścieżki importu
  cel: string | null;      // ścieżka względna rozwiązanego pliku (null = nie istnieje / pakiet)
  pakiet?: string;         // nazwa pakietu (dla importów „gołych”)
  rodzaj: RodzajKrawedzi;
  linia: number;
  wTry?: boolean;          // require(...) w bloku try (opcjonalny pakiet)
  reeksport?: boolean;     // export ... from
  zasob?: boolean;         // .png/.glb itd.
}
export interface Powiazanie { lokalna: string; importowana: string; z: string; typ: boolean; linia: number; krawedz?: number } // importowana: "default" | "*" | nazwa
export interface UzycieGorliwe { lokalna: string; linia: number }
export type RodzajEksportu = "function" | "class" | "const" | "let" | "var" | "enum" | "typ" | "reeksport" | "default-wyr" | "namespace";
export interface Eksport { nazwa: string; rodzaj: RodzajEksportu; linia: number; z?: string; importowana?: string }
export interface Modul {
  plik: string;            // ścieżka względna od gra-menedzer
  bajty: number;
  linie: number;
  krawedzie: Krawedz[];
  powiazania: Powiazanie[];
  gorliwe: UzycieGorliwe[];          // użycia importowanych wiązań wykonywane przy ładowaniu modułu
  uzyteWartosciowo: Set<string>;     // lokalne nazwy importów użyte w pozycji wartości (gdziekolwiek)
  eksporty: Eksport[];
  gwiazdki: string[];                // export * from (rozwiązane cele)
  duplikaty: { nazwa: string; linie: number[]; przestrzen: "wartość" | "typ" }[];
  zdublowaneEksporty: { nazwa: string; linie: number[] }[];
  zdublowaneImporty: { spec: string; linie: number[] }[];
  znacznikiKonfliktu: number[];
  odwolania: Record<string, number>; // liczba wystąpień identyfikatora (dla eksportowanych nazw) w pliku
}

const ROZSZ = [".ts", ".tsx", ".web.ts", ".web.tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"];
const ZASOBY = /\.(png|jpe?g|gif|webp|svg|glb|gltf|mp3|wav|ogg|m4a|ttf|otf|woff2?|bin|hdr|ktx2|mp4)$/i;

export function rozwiaz(zPliku: string, spec: string): string | null {
  const baza = path.resolve(path.dirname(path.join(KORZEN, zPliku)), spec);
  const kandydaci = [baza, ...ROZSZ.map(r => baza + r), ...ROZSZ.map(r => path.join(baza, "index" + r))];
  for (const k of kandydaci) {
    try { if (fs.statSync(k).isFile()) return rel(k); } catch { /* brak */ }
  }
  return null;
}

export function nazwaPakietu(spec: string): string {
  const cz = spec.split("/");
  return spec.startsWith("@") ? cz.slice(0, 2).join("/") : cz[0];
}

/** Lista plików źródłowych objętych analizą. */
export function plikiZrodlowe(): string[] {
  const wynik: string[] = [];
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { if (w.name !== "node_modules" && !w.name.startsWith(".")) idz(p); }
      else if (/\.(ts|tsx|js|jsx|mjs)$/.test(w.name) && !w.name.endsWith(".d.ts")) wynik.push(rel(p));
    }
  };
  idz(path.join(KORZEN, "src"));
  for (const f of ["App.tsx", "index.ts"]) if (fs.existsSync(path.join(KORZEN, f))) wynik.push(f);
  return wynik.sort();
}

const czyFunkcja = (n: ts.Node) =>
  ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n) ||
  ts.isConstructorDeclaration(n) || ts.isGetAccessorDeclaration(n) || ts.isSetAccessorDeclaration(n);

/** Czy identyfikator jest w pozycji wartości (nie typ, nie nazwa właściwości). */
function wPozycjiWartosci(id: ts.Identifier): boolean {
  const p = id.parent;
  if (!p) return false;
  if (ts.isPropertyAccessExpression(p) && p.name === id) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p) ||
    ts.isMethodSignature(p) || ts.isGetAccessorDeclaration(p) || ts.isSetAccessorDeclaration(p) || ts.isEnumMember(p)) && p.name === id) return false;
  if (ts.isQualifiedName(p)) return false;
  if (ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p) || ts.isImportEqualsDeclaration(p)) return false;
  if (ts.isExportSpecifier(p)) return !p.parent.parent.moduleSpecifier; // export { x } — lokalny reeksport importu = użycie
  if (ts.isBindingElement(p) && p.propertyName === id) return false;
  if (ts.isJsxAttribute(p)) return false;
  if (ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p)) return false;
  if ((ts.isVariableDeclaration(p) || ts.isFunctionDeclaration(p) || ts.isClassDeclaration(p) || ts.isParameter(p) ||
    ts.isInterfaceDeclaration(p) || ts.isTypeAliasDeclaration(p) || ts.isEnumDeclaration(p) || ts.isModuleDeclaration(p) || ts.isBindingElement(p)) && (p as any).name === id) return false;
  for (let a: ts.Node | undefined = p; a; a = a.parent) {
    if (ts.isTypeNode(a) && !ts.isExpressionWithTypeArguments(a)) return false;
    if (ts.isExpressionWithTypeArguments(a) && ts.isHeritageClause(a.parent) && a.parent.token === ts.SyntaxKind.ImplementsKeyword) return false;
    if (ts.isInterfaceDeclaration(a) || ts.isTypeAliasDeclaration(a)) return false;
    if (ts.isSourceFile(a)) break;
  }
  return true;
}

/** Czy węzeł wykonuje się przy ładowaniu modułu (nie wewnątrz funkcji / niestatycznego pola klasy). */
function gorliwy(n: ts.Node): boolean {
  for (let a: ts.Node | undefined = n.parent; a; a = a.parent) {
    if (czyFunkcja(a)) return false;
    if (ts.isPropertyDeclaration(a) && !a.modifiers?.some(m => m.kind === ts.SyntaxKind.StaticKeyword)) return false;
    if (ts.isSourceFile(a)) return true;
  }
  return true;
}

function nazwyWiazania(n: ts.BindingName, wy: { nazwa: string; linia: number }[], sf: ts.SourceFile) {
  if (ts.isIdentifier(n)) wy.push({ nazwa: n.text, linia: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 });
  else for (const e of n.elements) if (!ts.isOmittedExpression(e)) nazwyWiazania(e.name, wy, sf);
}

const maExport = (n: ts.Node) => !!(ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword));
const maDefault = (n: ts.Node) => !!(ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword));
const maDeclare = (n: ts.Node) => !!(ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === ts.SyntaxKind.DeclareKeyword));

export function analizujPlik(plik: string): Modul {
  const abs = path.join(KORZEN, plik);
  const tekst = fs.readFileSync(abs, "utf8");
  const bajty = Buffer.byteLength(tekst);
  const linieTekstu = tekst.split("\n");
  const m: Modul = {
    plik, bajty, linie: linieTekstu.length, krawedzie: [], powiazania: [], gorliwe: [], uzyteWartosciowo: new Set(),
    eksporty: [], gwiazdki: [], duplikaty: [], zdublowaneEksporty: [], zdublowaneImporty: [], znacznikiKonfliktu: [], odwolania: {},
  };
  linieTekstu.forEach((l, i) => { if (/^(<<<<<<<|>>>>>>>)( |$)|^=======$/.test(l)) m.znacznikiKonfliktu.push(i + 1); });

  const sf = ts.createSourceFile(abs, tekst, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const linia = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

  const dodajKrawedz = (spec: string, rodzaj: RodzajKrawedzi, n: ts.Node, extra: Partial<Krawedz> = {}) => {
    const k: Krawedz = { spec, cel: null, rodzaj, linia: linia(n), ...extra };
    if (spec.startsWith(".") || spec.startsWith("/")) { k.cel = rozwiaz(plik, spec); k.zasob = ZASOBY.test(spec); }
    else k.pakiet = nazwaPakietu(spec);
    m.krawedzie.push(k);
    return k;
  };

  // deklaracje najwyższego poziomu (duplikaty): przestrzeń wartości i typów
  const wartosci = new Map<string, number[]>();
  const typy = new Map<string, number[]>();
  const funkcjeZCialem = new Map<string, number[]>();
  const dodaj = (mapa: Map<string, number[]>, n: string, l: number) => { const a = mapa.get(n) ?? []; a.push(l); mapa.set(n, a); };
  const eksportowane = new Map<string, number[]>();
  const importySpec = new Map<string, number[]>();

  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      const spec = (st.moduleSpecifier as ts.StringLiteral).text;
      const klauzula = st.importClause;
      const tylkoTyp = !!klauzula?.isTypeOnly;
      dodaj(importySpec, spec + (tylkoTyp ? " (type)" : ""), linia(st));
      const k = dodajKrawedz(spec, klauzula ? (tylkoTyp ? "typ" : "run") : "run", st);
      const ki = m.krawedzie.length - 1;
      if (klauzula) {
        let wszystkieTypowe = true;
        if (klauzula.name) {
          m.powiazania.push({ lokalna: klauzula.name.text, importowana: "default", z: k.cel ?? spec, typ: tylkoTyp, linia: linia(st), krawedz: ki });
          dodaj(tylkoTyp ? typy : wartosci, klauzula.name.text, linia(st)); wszystkieTypowe = tylkoTyp;
        }
        const nb = klauzula.namedBindings;
        if (nb && ts.isNamespaceImport(nb)) {
          m.powiazania.push({ lokalna: nb.name.text, importowana: "*", z: k.cel ?? spec, typ: tylkoTyp, linia: linia(st), krawedz: ki });
          dodaj(tylkoTyp ? typy : wartosci, nb.name.text, linia(st)); wszystkieTypowe = tylkoTyp;
        } else if (nb) {
          for (const e of nb.elements) {
            const typ = tylkoTyp || e.isTypeOnly;
            m.powiazania.push({ lokalna: e.name.text, importowana: (e.propertyName ?? e.name).text, z: k.cel ?? spec, typ, linia: linia(e), krawedz: ki });
            dodaj(typ ? typy : wartosci, e.name.text, linia(e));
            if (!typ) wszystkieTypowe = false;
          }
        }
        if (wszystkieTypowe && (klauzula.name || klauzula.namedBindings)) k.rodzaj = "typ";
      }
      continue;
    }
    if (ts.isExportDeclaration(st)) {
      const spec = st.moduleSpecifier ? (st.moduleSpecifier as ts.StringLiteral).text : null;
      if (spec) {
        const tylkoTyp = st.isTypeOnly || (!!st.exportClause && ts.isNamedExports(st.exportClause) && st.exportClause.elements.every(e => e.isTypeOnly));
        const k = dodajKrawedz(spec, tylkoTyp ? "typ" : "run", st, { reeksport: true });
        if (!st.exportClause) { if (k.cel && !tylkoTyp) m.gwiazdki.push(k.cel); }
        else if (ts.isNamespaceExport(st.exportClause)) {
          m.eksporty.push({ nazwa: st.exportClause.name.text, rodzaj: "reeksport", linia: linia(st), z: k.cel ?? spec, importowana: "*" });
          dodaj(eksportowane, st.exportClause.name.text, linia(st));
        } else for (const e of st.exportClause.elements) {
          m.eksporty.push({ nazwa: e.name.text, rodzaj: st.isTypeOnly || e.isTypeOnly ? "typ" : "reeksport", linia: linia(e), z: k.cel ?? spec, importowana: (e.propertyName ?? e.name).text });
          dodaj(eksportowane, e.name.text, linia(e));
        }
      } else if (st.exportClause && ts.isNamedExports(st.exportClause)) {
        for (const e of st.exportClause.elements) {
          m.eksporty.push({ nazwa: e.name.text, rodzaj: st.isTypeOnly || e.isTypeOnly ? "typ" : "reeksport", linia: linia(e), importowana: (e.propertyName ?? e.name).text });
          dodaj(eksportowane, e.name.text, linia(e));
        }
      }
      continue;
    }
    if (ts.isExportAssignment(st)) {
      m.eksporty.push({ nazwa: "default", rodzaj: ts.isIdentifier(st.expression) ? "reeksport" : "default-wyr", linia: linia(st), importowana: ts.isIdentifier(st.expression) ? st.expression.text : undefined });
      dodaj(eksportowane, "default", linia(st));
      continue;
    }
    if (maDeclare(st)) continue;
    const eks = maExport(st), def = maDefault(st);
    const zapiszEksport = (nazwa: string, rodzaj: RodzajEksportu, l: number) => {
      if (!eks) return;
      const n = def ? "default" : nazwa;
      m.eksporty.push({ nazwa: n, rodzaj, linia: l, importowana: def ? nazwa : undefined });
      dodaj(eksportowane, n, l);
    };
    if (ts.isVariableStatement(st)) {
      const fl = st.declarationList.flags;
      const rodzaj: RodzajEksportu = fl & ts.NodeFlags.Const ? "const" : fl & ts.NodeFlags.Let ? "let" : "var";
      for (const d of st.declarationList.declarations) {
        const nazwy: { nazwa: string; linia: number }[] = [];
        nazwyWiazania(d.name, nazwy, sf);
        for (const x of nazwy) { dodaj(wartosci, x.nazwa, x.linia); zapiszEksport(x.nazwa, rodzaj, x.linia); }
      }
    } else if (ts.isFunctionDeclaration(st) && st.name) {
      if (st.body) { dodaj(funkcjeZCialem, st.name.text, linia(st)); zapiszEksport(st.name.text, "function", linia(st)); }
    } else if (ts.isFunctionDeclaration(st) && def) {
      zapiszEksport("default", "function", linia(st));
    } else if (ts.isClassDeclaration(st)) {
      if (st.name) { dodaj(wartosci, st.name.text, linia(st)); dodaj(typy, st.name.text, linia(st)); }
      zapiszEksport(st.name?.text ?? "default", "class", linia(st));
    } else if (ts.isEnumDeclaration(st)) {
      zapiszEksport(st.name.text, "enum", linia(st));
    } else if (ts.isTypeAliasDeclaration(st)) {
      dodaj(typy, st.name.text, linia(st)); zapiszEksport(st.name.text, "typ", linia(st));
    } else if (ts.isInterfaceDeclaration(st)) {
      zapiszEksport(st.name.text, "typ", linia(st)); // interfejsy łączą się — nie liczymy jako duplikat
    } else if (ts.isModuleDeclaration(st) && ts.isIdentifier(st.name)) {
      zapiszEksport(st.name.text, "namespace", linia(st));
    }
  }
  for (const [n, l] of funkcjeZCialem) for (const x of l) dodaj(wartosci, n, x);
  for (const [n, l] of wartosci) if (l.length > 1) m.duplikaty.push({ nazwa: n, linie: l, przestrzen: "wartość" });
  for (const [n, l] of typy) if (l.length > 1 && !(wartosci.get(n)?.length)) m.duplikaty.push({ nazwa: n, linie: l, przestrzen: "typ" });
  for (const [n, l] of eksportowane) {
    const wart = m.eksporty.filter(e => e.nazwa === n && e.rodzaj !== "typ");
    if (wart.length > 1) m.zdublowaneEksporty.push({ nazwa: n, linie: l });
  }
  for (const [s, l] of importySpec) if (l.length > 1) m.zdublowaneImporty.push({ spec: s, linie: l });

  // przejście po całym drzewie: require/import() oraz użycia importów
  const importowaneLok = new Map<string, Powiazanie>();
  for (const p of m.powiazania) if (!p.typ) importowaneLok.set(p.lokalna, p);
  const wTry = (n: ts.Node) => { for (let a = n.parent; a; a = a.parent) { if (ts.isTryStatement(a)) return true; if (ts.isSourceFile(a)) break; } return false; };
  const nazwyEks = new Set(m.eksporty.filter(e => !e.z).map(e => e.importowana ?? e.nazwa));
  const idz = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && nazwyEks.has(n.text)) m.odwolania[n.text] = (m.odwolania[n.text] ?? 0) + 1;
    if (ts.isCallExpression(n)) {
      const a0 = n.arguments[0];
      if (a0 && ts.isStringLiteralLike(a0)) {
        if (ts.isIdentifier(n.expression) && n.expression.text === "require") dodajKrawedz(a0.text, gorliwy(n) ? "run" : "leniwa", n, { wTry: wTry(n) });
        else if (n.expression.kind === ts.SyntaxKind.ImportKeyword) dodajKrawedz(a0.text, "leniwa", n, { wTry: wTry(n) });
      }
    }
    if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) dodajKrawedz(n.argument.literal.text, "typ", n);
    if (ts.isIdentifier(n) && importowaneLok.has(n.text) && wPozycjiWartosci(n)) {
      m.uzyteWartosciowo.add(n.text);
      if (gorliwy(n)) m.gorliwe.push({ lokalna: n.text, linia: linia(n) });
    }
    if (ts.isShorthandPropertyAssignment(n) && importowaneLok.has(n.name.text)) {
      m.uzyteWartosciowo.add(n.name.text);
      if (gorliwy(n)) m.gorliwe.push({ lokalna: n.name.text, linia: linia(n) });
    }
    ts.forEachChild(n, idz);
  };
  idz(sf);

  // import bez żadnego użycia wartościowego jest wycinany przy kompilacji (Babel/esbuild) → krawędź tylko typów
  m.krawedzie.forEach((k, i) => {
    if (k.rodzaj !== "run" || k.reeksport) return;
    const lok = m.powiazania.filter(p => p.krawedz === i);
    if (lok.length && lok.every(p => p.typ || !m.uzyteWartosciowo.has(p.lokalna))) k.rodzaj = "typ";
  });
  return m;
}

export interface Graf { moduly: Map<string, Modul>; }

const WERSJA_PAMIECI = 3;
/** Graf z pamięcią podręczną (node_modules/.cache/straznik) — przeparsowuje tylko zmienione pliki. */
export function zbudujGraf(): Graf {
  const moduly = new Map<string, Modul>();
  const plikPam = path.join(KORZEN, "node_modules", ".cache", "straznik", "graf.json");
  let pam: Record<string, { klucz: string; m: any }> = {};
  const wersja = WERSJA_PAMIECI + ":" + fs.statSync(__filename).mtimeMs;
  try { const j = JSON.parse(fs.readFileSync(plikPam, "utf8")); if (j.wersja === wersja) pam = j.pliki; } catch { /* brak pamięci */ }
  const nowa: typeof pam = {};
  for (const p of plikiZrodlowe()) {
    const st = fs.statSync(path.join(KORZEN, p));
    const klucz = st.mtimeMs + ":" + st.size;
    let m: Modul;
    if (pam[p]?.klucz === klucz) m = { ...pam[p].m, uzyteWartosciowo: new Set(pam[p].m.uzyteWartosciowo) };
    else m = analizujPlik(p);
    // cele krawędzi mogły się zmienić (nowy/usunięty plik) — rozwiąż ponownie
    for (const k of m.krawedzie) if (k.spec.startsWith(".")) k.cel = rozwiaz(p, k.spec);
    for (const pw of m.powiazania) if (pw.krawedz !== undefined) { const k = m.krawedzie[pw.krawedz]; pw.z = k.cel ?? k.spec; }
    moduly.set(p, m);
    nowa[p] = { klucz, m: { ...m, uzyteWartosciowo: [...m.uzyteWartosciowo] } };
  }
  try { fs.mkdirSync(path.dirname(plikPam), { recursive: true }); fs.writeFileSync(plikPam, JSON.stringify({ wersja, pliki: nowa })); } catch { /* tylko pamięć */ }
  return { moduly };
}

/** Rodzaj deklaracji eksportu (podąża za reeksportami). */
export function rodzajEksportu(g: Graf, plik: string, nazwa: string, glebokosc = 0): { rodzaj: RodzajEksportu | "nieznany"; plik: string } {
  const m = g.moduly.get(plik);
  if (!m || glebokosc > 20) return { rodzaj: "nieznany", plik };
  const e = m.eksporty.find(x => x.nazwa === nazwa && x.rodzaj !== "typ");
  if (e) {
    if (e.rodzaj === "reeksport" && e.z && g.moduly.has(e.z) && e.importowana !== "*") return rodzajEksportu(g, e.z, e.importowana!, glebokosc + 1);
    if (e.rodzaj === "reeksport" && !e.z && e.importowana) {
      const p = m.powiazania.find(x => x.lokalna === e.importowana);
      if (p && g.moduly.has(p.z)) return rodzajEksportu(g, p.z, p.importowana, glebokosc + 1);
      return { rodzaj: "const", plik }; // lokalny export { x } — x to const/let/var/funkcja; bezpieczniej założyć const
    }
    return { rodzaj: e.rodzaj, plik };
  }
  for (const gw of m.gwiazdki) { const r = rodzajEksportu(g, gw, nazwa, glebokosc + 1); if (r.rodzaj !== "nieznany") return r; }
  return { rodzaj: "nieznany", plik };
}

/** Silnie spójne składowe (Tarjan) po krawędziach uruchomieniowych. */
export function cykle(g: Graf): string[][] {
  const idx = new Map<string, number>(), low = new Map<string, number>(), naStosie = new Set<string>();
  const stos: string[] = []; const wynik: string[][] = []; let licznik = 0;
  const sasiedzi = (p: string) => [...new Set(g.moduly.get(p)!.krawedzie.filter(k => k.rodzaj === "run" && k.cel && g.moduly.has(k.cel)).map(k => k.cel!))];
  const odwiedz = (v: string) => {
    // iteracyjnie (głęboki graf)
    const ramki: { v: string; s: string[]; i: number }[] = [{ v, s: sasiedzi(v), i: 0 }];
    idx.set(v, licznik); low.set(v, licznik); licznik++; stos.push(v); naStosie.add(v);
    while (ramki.length) {
      const r = ramki[ramki.length - 1];
      if (r.i < r.s.length) {
        const w = r.s[r.i++];
        if (!idx.has(w)) { idx.set(w, licznik); low.set(w, licznik); licznik++; stos.push(w); naStosie.add(w); ramki.push({ v: w, s: sasiedzi(w), i: 0 }); }
        else if (naStosie.has(w)) low.set(r.v, Math.min(low.get(r.v)!, idx.get(w)!));
      } else {
        ramki.pop();
        if (ramki.length) { const ojciec = ramki[ramki.length - 1].v; low.set(ojciec, Math.min(low.get(ojciec)!, low.get(r.v)!)); }
        if (low.get(r.v) === idx.get(r.v)) {
          const skl: string[] = []; let w: string;
          do { w = stos.pop()!; naStosie.delete(w); skl.push(w); } while (w !== r.v);
          if (skl.length > 1 || g.moduly.get(r.v)!.krawedzie.some(k => k.rodzaj === "run" && k.cel === r.v)) wynik.push(skl.sort());
        }
      }
    }
  };
  for (const p of g.moduly.keys()) if (!idx.has(p)) odwiedz(p);
  return wynik;
}

/** Najkrótsza ścieżka a → b po krawędziach uruchomieniowych wewnątrz zbioru (do pokazania cyklu). */
export function sciezka(g: Graf, a: string, b: string, w: Set<string>): string[] | null {
  const poprz = new Map<string, string>(); const kol = [a]; const byl = new Set([a]);
  while (kol.length) {
    const v = kol.shift()!;
    for (const k of g.moduly.get(v)!.krawedzie) {
      if (k.rodzaj !== "run" || !k.cel || !w.has(k.cel)) continue;
      if (k.cel === b) { const s = [b, v]; let x = v; while (poprz.has(x)) { x = poprz.get(x)!; s.push(x); } return s.reverse(); }
      if (!byl.has(k.cel)) { byl.add(k.cel); poprz.set(k.cel, v); kol.push(k.cel); }
    }
  }
  return null;
}

/**
 * Symulacja kolejności ewaluacji ES-modułów od wejścia (jak esbuild/przeglądarka):
 * moduł jest „w trakcie” od wejścia do końca ewaluacji; gorliwe użycie wiązania const/let/class
 * z modułu, który jest jeszcze „w trakcie” = pewny ReferenceError (TDZ) przy tej kolejności.
 */
export function symulujStart(g: Graf, wejscie: string): { modul: string; nazwa: string; linia: number; z: string; rodzaj: string; lancuch: string[] }[] {
  const stan = new Map<string, "trwa" | "gotowy">();
  const bledy: { modul: string; nazwa: string; linia: number; z: string; rodzaj: string; lancuch: string[] }[] = [];
  const stosNazw: string[] = [];
  const ewaluuj = (p: string) => {
    if (stan.has(p)) return;
    const m = g.moduly.get(p); if (!m) return;
    stan.set(p, "trwa"); stosNazw.push(p);
    for (const k of m.krawedzie) if (k.rodzaj === "run" && k.cel && !k.zasob && g.moduly.has(k.cel)) ewaluuj(k.cel);
    // teraz ciało modułu
    for (const u of m.gorliwe) {
      const pw = m.powiazania.find(x => x.lokalna === u.lokalna && !x.typ);
      if (!pw || !g.moduly.has(pw.z)) continue;
      if (stan.get(pw.z) !== "trwa") continue;
      const r = pw.importowana === "*" ? { rodzaj: "namespace" as const, plik: pw.z } : rodzajEksportu(g, pw.z, pw.importowana);
      if (r.rodzaj === "function") continue; // deklaracje funkcji są wynoszone (hoisting) — bezpieczne
      // namespace (import * as X) — dostęp X.y do niezainicjowanego const też rzuca
      bledy.push({ modul: p, nazwa: u.lokalna, linia: u.linia, z: pw.z, rodzaj: r.rodzaj, lancuch: [...stosNazw.slice(stosNazw.indexOf(pw.z))] });
    }
    stan.set(p, "gotowy"); stosNazw.pop();
  };
  ewaluuj(wejscie);
  return bledy;
}
