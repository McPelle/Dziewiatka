// TESTER „BEZ ŹRÓDEŁ W UI” — statyczny skan kodu gry (TypeScript AST, bez komentarzy).
//   npx tsx scripts/bez-zrodel/tester.ts [--wszystko] [--json plik]
// Sprawdza:
//  A) UI (App.tsx, src/ui/**): czy JSX / szablony tekstu renderują pola źródeł (`zrodlo`, `zrodla`, `url`, `linki`…),
//     otwierają linki (Linking.openURL, otworz(…)) albo używają stałych archiwum (ZRODLO_ARCHIWUM, zrodlaArchiwum());
//  B) literały tekstu (JSX, '…', `…`) w UI, silniku i danych — zakazane wzorce: URL-e, nazwy serwisów, „źródło”,
//     „infobox”, „potwierdzone”, kody techniczne (_pol26h), przypisy z numerami artykułów (art. 26.02, § 14 ust. 8,
//     uchwała IX/140). Pomijane: komentarze, importy, klucze obiektów, wartości pól danych źródeł (zrodlo, url, licencja…),
//     przestrzeń nazw SVG.
// Wyjątek świadomy: ekran licencji (AutorzyZdjec.tsx) — atrybucja wymagana przez licencje CC BY-SA / ODbL.
// Kod wyjścia 0 = zero trafień.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const GRA = path.resolve(__dirname, "../..");
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };

/** Pliki, które gracz widzi wprost albo pośrednio (teksty silnika trafiają do wiadomości, opisy danych do ekranów). */
function pliki(): string[] {
  const wynik: string[] = [path.join(GRA, "App.tsx")];
  const chodz = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "node_modules" && !e.name.startsWith(".")) chodz(p); continue; }
      if (/\.(ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) wynik.push(p);
    }
  };
  for (const k of ["src/ui", "src/engine", "src/data"]) chodz(path.join(GRA, k));
  return wynik;
}

// Pliki z samymi rekordami źródeł / dokumentacją dla programistów (nie czyta ich żaden ekran) i ekran licencji.
const POMIN_PLIKI = [
  /src\/ui\/AutorzyZdjec\.tsx$/,
  /src\/engine\/bezZrodel\.ts$/,   // wzorce wykrywania (nie tekst)
  /\/zrodla\.ts$/,               // katalogi źródeł generatorów (komentarzowe rekordy dla programistów)
  /src\/ui\/dzwiek\/workerKod\.ts$/, // skompilowany kod workera (nie tekst)
];

// Słowa z wzorców, które w grze znaczą coś innego (fikcja gry, nazwy własne, finanse) — plik + wzorzec tekstu.
const WYJATKI: [RegExp, RegExp][] = [
  [/./, /LKS Źródło|Źródło (Krośnica|Kromołów)|Źródłowa \d/],                       // nazwy klubów, miejscowości i ulic
  [/./, /źródł\w* (finansowani|przychod|dochod|utrzymani|wpływ)|główne źródło:/i],  // finanse klubu
  [/./, /R-GOL\.com/],                                                               // oficjalna nazwa ligi (sponsor tytularny)
  [/generatorSpolecznosci\/teksty\.ts$/, /wróbelek z parkingu|dobrze poinformowanych źródeł|#zrodlo#/], // plotki kibiców w grze
  [/generatorRynku\/plotki\.ts$/, /Źródło nie podaje|Informacja niepotwierdzona/],   // dziennikarz w grze
  [/GieldaPlotek\.tsx$/, /potwierdzone/],                                           // status plotki transferowej w grze
  [/extranet\.ts$/, /potwierdzony w Extranecie/],                                   // procedura w grze
];

// Pola, których UI nie czyta (sprawdzone grepem po src/ui i App.tsx) — notatki dla programistów: plik → klucz.
const NIECZYTANE: [RegExp, RegExp][] = [
  [/generatorNaszywek\/|generatorReprezentacji\/stroje\.ts$/, /^uwaga$/],          // naszywka.uwaga / STROJE_KADR.uwaga („nie wyświetlać”)
];

// Zakazane wzorce w tekście widocznym dla gracza.
const WZORCE: [string, RegExp][] = [
  ["URL", /https?:\/\/|\bwww\.|\b[a-z0-9-]+\.(pl|com|org|eu|net|de|uk)\/\S/i],
  ["domena", /\b[a-z0-9-]{3,}\.(com\.pl|org\.pl|pl|com|org|net|eu)\b(?!\s*[a-ząęółśżźćń])/i],
  ["źródło", /źródł|zrodl/i],
  ["skąd dane", /skąd (są )?dane/i],
  ["Wikipedia/Wikidane", /wiki(pedi|dan|dat|media)|\ben\.wiki|commons\b/i],
  ["infobox", /infobo[kx]/i],
  ["serwis danych", /90minut|regiowyniki|łączy ?nas ?piłka|laczynaspilka|kassiesa|transfermarkt|openstreetmap|\bOSM\b|rsssf|worldfootball|eu-football|national-football-teams|soccerway|flashscore|footballdatabase|uefa\.com|fifa\.com|pzpn\.pl/i],
  ["potwierdzone", /\bpotwierdzon[a-ząęółśżźćń]*\b(?!\s+(transfer|przez|oficjalnie))|\bniepotwierdzon/i],
  ["kod techniczny", /(^|[\s(])_[a-z]{2,}[0-9]+[a-z]*\b/i],
  ["przypis: art.", /\bart\.\s*\d/i],
  ["przypis: §", /§/],
  ["przypis: ust.", /\bust\.\s*\d/i],
  ["przypis: uchwała", /\b[IVXL]{1,6}\/\d{1,4}\b/],
  ["przypis: wg danych", /\bwg (infobox|danych|wikipedi|archiwum|oryginał|artykuł|strony|OSM|regulamin\w* (UEFA|FIFA|PZPN) art)/i],
  ["otwórz źródło", /otwórz (źródło|link|stronę)/i],
];

// Wartości tych pól to dane źródeł/techniczne (UI ich nie wyświetla — sprawdza to część A).
const KLUCZ_DANYCH = /^(zrodl\w*|faktyZrodla|url\w*|urle|link\w*|wiki\w*|qid|osm\w*|commons|licencja|autor|plik|sciezka|src|uri|svg|kod|infobox\w*|pewnosc|dowod\w*|weryfikacja|uwagiZrodla|przypis\w*|podstawa\w*|regulamin(Id|Url|Kod)?|dokument\w*|artykul\w*|zrodloOpisu|paragraf\w*)$/i;
const ZMIENNA_DANYCH = /^(ZRODL|ZR_|URL|LINK|WIKI|SVG_NS|ZRODLA_)/i;

// Część A: pola źródeł renderowane w UI.
const POLA_UI = new Set(["zrodlo", "zrodla", "zrodloUrl", "zrodlaUrl", "url", "urle", "linki", "link", "faktyZrodla", "infobox", "wiki", "zrodloOpisu", "przypis"]);
const IDENT_UI = new Set(["ZRODLO_ARCHIWUM", "zrodlaArchiwum", "openURL"]);

interface Trafienie { plik: string; linia: number; rodzaj: string; tekst: string; pelny?: string }

function nazwaWlasciwosci(n: ts.Node | undefined): string | undefined {
  if (!n) return undefined;
  if (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isPrivateIdentifier(n)) return n.text;
  return undefined;
}

/** Czy literał jest „danymi źródła” (wartość pola zrodlo/url…, stała ZRODLA_…, import, klucz obiektu). */
function wDanychZrodla(n: ts.Node, rel = ""): boolean {
  const p = n.parent;
  if (!p) return false;
  if ((ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p)) && p.name === n) return true; // klucz
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || ts.isImportTypeNode(p) || ts.isLiteralTypeNode(p)) return true;
  if (ts.isCallExpression(p) && ts.isIdentifier(p.expression) && p.expression.text === "require") return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === n) return true; // indeks obj["…"]
  for (let a: ts.Node | undefined = p; a; a = a.parent) {
    if (ts.isPropertyAssignment(a) || ts.isPropertySignature(a) || ts.isPropertyDeclaration(a)) {
      const k = nazwaWlasciwosci(a.name); if (k && (KLUCZ_DANYCH.test(k) || NIECZYTANE.some(([f, re]) => f.test(rel) && re.test(k)))) return true;
    }
    if (ts.isVariableDeclaration(a) && ts.isIdentifier(a.name) && ZMIENNA_DANYCH.test(a.name.text)) return true;
    if (ts.isBinaryExpression(a) && a.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(a.left) && KLUCZ_DANYCH.test(a.left.name.text)) return true;
    if (ts.isFunctionDeclaration(a) && a.name && /^zrodl/i.test(a.name.text)) return true;
    if (ts.isJsxAttribute(a)) { const k = a.name.getText(); if (/^(testID|nativeID|key|href|source|uri|accessibilityRole)$/.test(k)) return true; }
    if (ts.isSourceFile(a)) break;
  }
  return false;
}

/** Użycie pola wyłącznie w warunku (porównanie, `in`, `typeof`, długość w warunku) — nie wyświetla nic. */
function tylkoLogika(n: ts.Node): boolean {
  let x: ts.Node = n;
  while (x.parent && (ts.isPropertyAccessExpression(x.parent) && x.parent.expression === x && /^(length|some|every|includes|startsWith|endsWith|test)$/.test(x.parent.name.text)
    || ts.isCallExpression(x.parent) && x.parent.expression === x
    || ts.isParenthesizedExpression(x.parent) || ts.isNonNullExpression(x.parent))) x = x.parent;
  const p = x.parent;
  if (!p) return false;
  if (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken,
    ts.SyntaxKind.GreaterThanToken, ts.SyntaxKind.LessThanToken, ts.SyntaxKind.GreaterThanEqualsToken, ts.SyntaxKind.LessThanEqualsToken, ts.SyntaxKind.InKeyword].includes(p.operatorToken.kind)) return true;
  if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && p.left === x) return true;
  if (ts.isConditionalExpression(p) && p.condition === x) return true;
  if (ts.isPrefixUnaryExpression(p) || ts.isTypeOfExpression(p)) return true;
  if ((ts.isIfStatement(p) || ts.isWhileStatement(p)) && p.expression === x) return true;
  return false;
}

/** Czy węzeł trafia na ekran: wnętrze JSX, szablon tekstu w pliku UI, argument otwierania linku. */
function wyswietlane(n: ts.Node): boolean {
  for (let a: ts.Node | undefined = n.parent; a; a = a.parent) {
    if (ts.isJsxExpression(a) || ts.isJsxAttribute(a) || ts.isTemplateSpan(a)) return true;
    if (ts.isCallExpression(a) && /(openURL|otworz|otwórz|Alert\.alert|push|unshift)$/.test(a.expression.getText())) return true;
    if (ts.isSourceFile(a) || ts.isFunctionDeclaration(a)) break;
  }
  return false;
}

function skanuj(plik: string, wszystko: boolean): Trafienie[] {
  const rel = path.relative(GRA, plik);
  if (!wszystko && POMIN_PLIKI.some((r) => r.test(rel))) return [];
  const kod = fs.readFileSync(plik, "utf8");
  const sf = ts.createSourceFile(plik, kod, ts.ScriptTarget.Latest, true, plik.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const ui = rel === "App.tsx" || rel.startsWith("src/ui/");
  const out: Trafienie[] = [];
  const linia = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const sprawdzTekst = (t: string, n: ts.Node, gdzie = "") => {
    if (WYJATKI.some(([f, re]) => f.test(rel) && re.test(t))) return;
    for (const [rodzaj, re] of WZORCE) if (re.test(t)) { out.push({ plik: rel, linia: linia(n), rodzaj, tekst: (gdzie ? gdzie + ": " : "") + t.replace(/\s+/g, " ").trim().slice(0, 160), pelny: t }); break; }
  };
  /** Teksty w zagnieżdżonym JSON-ie (dane wczytywane JSON.parse) — z pominięciem pól źródeł. */
  const json = (v: unknown, n: ts.Node, klucz: string) => {
    if (KLUCZ_DANYCH.test(klucz)) return;
    if (typeof v === "string") { if (/\s/.test(v.trim())) sprawdzTekst(v, n, klucz); }
    else if (Array.isArray(v)) v.forEach((x) => json(x, n, klucz));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) json(x, n, k);
  };
  const tekstLiterału = (t: string, n: ts.Node, jsx: boolean) => {
    if (/^data:|^[A-Za-z0-9+/=]{300,}$/.test(t) || /^\s*<svg[\s>]/.test(t)) return; // obrazy (base64, SVG) — nie tekst
    if (wDanychZrodla(n, rel)) return;
    if (/^\s*[[{]/.test(t) && t.length > 200) { try { json(JSON.parse(t), n, ""); return; } catch { /* nie JSON */ } }
    if (t.length > 5000 && !/\s/.test(t.slice(0, 200))) return; // dane spakowane (pary id|nazwa itp.)
    if (!jsx && !/\s/.test(t.trim())) return; // poza JSX: tylko teksty (proza), nie identyfikatory
    sprawdzTekst(t, n);
  };
  const wJsx = (n: ts.Node) => { for (let a: ts.Node | undefined = n.parent; a; a = a.parent) { if (ts.isJsxExpression(a) || ts.isJsxAttribute(a)) return true; if (ts.isSourceFile(a) || ts.isFunctionLike(a)) return false; } return false; };
  const odwiedz = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) tekstLiterału(n.text, n, ui && wJsx(n));
    else if (ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) tekstLiterału(n.text, n, ui && wJsx(n));
    else if (ts.isJsxText(n)) tekstLiterału(n.text, n, true);
    else if (ui && ts.isPropertyAccessExpression(n) && POLA_UI.has(n.name.text) && wyswietlane(n) && !tylkoLogika(n))
      out.push({ plik: rel, linia: linia(n), rodzaj: `UI renderuje pole .${n.name.text}`, tekst: n.parent.getText(sf).replace(/\s+/g, " ").slice(0, 160) });
    else if (ui && ts.isIdentifier(n) && IDENT_UI.has(n.text) && !(ts.isImportSpecifier(n.parent)) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name !== n && false))
      { if (!(ts.isImportSpecifier(n.parent) || ts.isImportClause(n.parent))) out.push({ plik: rel, linia: linia(n), rodzaj: `UI używa ${n.text}`, tekst: n.parent.getText(sf).replace(/\s+/g, " ").slice(0, 160) }); }
    ts.forEachChild(n, odwiedz);
  };
  odwiedz(sf);
  return out;
}

const wszystko = process.argv.includes("--wszystko");
const traf = pliki().flatMap((p) => skanuj(p, wszystko));
const wgPliku = new Map<string, Trafienie[]>();
for (const t of traf) { const l = wgPliku.get(t.plik) ?? []; l.push(t); wgPliku.set(t.plik, l); }
for (const [p, l] of [...wgPliku].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n${p} — ${l.length}`);
  for (const t of l.slice(0, process.argv.includes("--pelny") ? 9999 : 30)) console.log(`  ${t.linia}: [${t.rodzaj}] ${t.tekst}`);
}
const j = arg("--json"); if (j) fs.writeFileSync(j, JSON.stringify(traf, null, 1));
console.log(`\nBEZ ŹRÓDEŁ: ${traf.length} trafień w ${wgPliku.size} plikach.`);
process.exit(traf.length ? 1 : 0);
