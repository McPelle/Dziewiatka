// Łatka 1.18 — statyczny audyt API dostępnych tylko w przeglądarce (aplikacja natywna Android/iOS).
// W React Native (Hermes) `window` ISTNIEJE (alias global), ale nie ma w nim document, localStorage, addEventListener,
// innerWidth, WebGLRenderingContext itd. Dlatego `typeof window !== "undefined"` NIE chroni przed awarią w aplikacji —
// bezpieczne osłony to: Platform.OS === "web", typeof document/localStorage/indexedDB…, try/catch, `?.` na brakującym polu.
//   npx tsx scripts/latka118/apiWeb.ts            — lista luk (pliki ścieżki startowej i reszta)
import fs from "node:fs"; import path from "node:path";
import ts from "typescript";

export const GRA = path.resolve(__dirname, "../..");

/** Globalne nazwy, których nie ma w React Native. */
const GLOBALNE_WEB = new Set(["document", "localStorage", "sessionStorage", "indexedDB", "AudioContext", "webkitAudioContext", "speechSynthesis",
  "SpeechSynthesisUtterance", "OffscreenCanvas", "createImageBitmap", "matchMedia", "HTMLCanvasElement", "HTMLElement", "caches", "getComputedStyle"]);
/** Pola `window`, których nie ma w React Native (window === global). */
const POLA_WINDOW_WEB = new Set(["document", "localStorage", "sessionStorage", "indexedDB", "addEventListener", "removeEventListener", "innerWidth", "innerHeight",
  "location", "history", "matchMedia", "open", "visualViewport", "getComputedStyle", "scrollTo", "WebGLRenderingContext", "WebGL2RenderingContext", "AudioContext",
  "webkitAudioContext", "speechSynthesis", "caches", "dispatchEvent", "screen", "devicePixelRatio", "onerror", "onunhandledrejection", "print", "parent", "top", "opener"]);
/** Pola navigator nieobecne w RN (navigator.product === "ReactNative"). */
const POLA_NAVIGATOR_WEB = new Set(["serviceWorker", "clipboard", "connection", "storage", "share", "gpu", "userAgentData", "maxTouchPoints", "vibrate", "deviceMemory", "hardwareConcurrency", "getBattery", "wakeLock", "mediaDevices", "platform", "userAgent", "onLine"]);

const OSLONA = /Platform\.OS\s*[!=]==?\s*["']web|typeof\s+(document|localStorage|sessionStorage|indexedDB|AudioContext|speechSynthesis|HTMLCanvasElement|OffscreenCanvas|createImageBitmap|matchMedia)\b|\bWEB\b|\bjestWeb\b|\bnaWebie\b|\bisWeb\b|\bWEBOWY\b|grafika3D\(|\.WebGLRenderingContext|\bdocument\b|\blocalStorage\b|\bspeechSynthesis\b|\bAudioContext\b|\bindexedDB\b|\bserviceWorker\b|\bclipboard\b|\bwindow\.(addEventListener|innerWidth|matchMedia|location)\b|\bweb\b/;

export type Luka = { plik: string; linia: number; kod: string; api: string; modul: boolean; slaba: boolean };

function czyWebowe(n: ts.Node): string | null {
  if (ts.isIdentifier(n) && GLOBALNE_WEB.has(n.text)) {
    const p = n.parent;
    if (ts.isPropertyAccessExpression(p) && p.name === n) return null; // x.document — pole obiektu
    if (ts.isPropertyAssignment(p) && p.name === n) return null;
    if (ts.isShorthandPropertyAssignment(p)) return null;
    if ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isFunctionDeclaration(p) || ts.isBindingElement(p) || ts.isImportSpecifier(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p)) && (p as any).name === n) return null;
    if (ts.isTypeReferenceNode(p) || ts.isTypeQueryNode(p) || ts.isQualifiedName(p) || ts.isExpressionWithTypeArguments(p)) return null;
    if (ts.isTypeOfExpression(p)) return null;
    // użycie z ?. od razu (document?.x) — bezpieczne tylko jeśli nazwa istnieje; gołe `document` w RN to ReferenceError
    return n.text;
  }
  if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression)) {
    const o = n.expression.text, pole = n.name.text;
    if ((o === "window" || o === "globalThis") && POLA_WINDOW_WEB.has(pole)) {
      const p = n.parent;
      if (ts.isTypeOfExpression(p)) return null;
      // samo odczytanie pola (undefined) nie wywraca; wywraca dopiero .x / () bez ?.
      if (ts.isPropertyAccessExpression(p) && p.expression === n && !p.questionDotToken) return `${o}.${pole}`;
      if (ts.isElementAccessExpression(p) && p.expression === n && !p.questionDotToken) return `${o}.${pole}`;
      if (ts.isCallExpression(p) && p.expression === n && !p.questionDotToken) return `${o}.${pole}`;
      if (ts.isNewExpression(p) && p.expression === n) return `${o}.${pole}`;
      return null;
    }
    if (o === "navigator" && POLA_NAVIGATOR_WEB.has(pole)) {
      const p = n.parent;
      if (ts.isPropertyAccessExpression(p) && p.expression === n && !p.questionDotToken) return `navigator.${pole}`;
      if (ts.isCallExpression(p) && p.expression === n && !p.questionDotToken) return `navigator.${pole}`;
      return null;
    }
  }
  return null;
}

/** Czy węzeł jest chroniony przez try / warunek / wcześniejszy return w funkcji. Zwraca "mocna" | "slaba" | null. */
function oslona(n: ts.Node, zr: ts.SourceFile): "mocna" | "slaba" | null {
  let dziecko: ts.Node = n; let slaba = false;
  for (let p = n.parent; p; dziecko = p, p = p.parent) {
    if (ts.isTryStatement(p) && p.tryBlock === dziecko) return "mocna";
    if (ts.isCatchClause(p)) return "mocna"; // obsługa błędu
    const warunek = (ts.isIfStatement(p) && p.expression !== dziecko) ? p.expression
      : (ts.isConditionalExpression(p) && p.condition !== dziecko) ? p.condition
      : (ts.isBinaryExpression(p) && (p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken || p.operatorToken.kind === ts.SyntaxKind.BarBarToken || p.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) && p.right === dziecko) ? p.left
      : null;
    if (warunek) { const t = warunek.getText(zr); if (OSLONA.test(t)) return "mocna"; if (/typeof\s+window/.test(t)) slaba = true; }
    // wcześniejsza instrukcja w bloku: if (<brak web>) return;
    if (ts.isBlock(p) || ts.isSourceFile(p)) {
      for (const s of (p as ts.Block).statements) {
        if (s === dziecko) break;
        if (ts.isIfStatement(s)) { const t = s.expression.getText(zr); const ret = s.thenStatement.getText(zr);
          if (/^\{?\s*return\b|^\{?\s*throw\b/.test(ret.trim())) { if (OSLONA.test(t)) return "mocna"; if (/typeof\s+window/.test(t)) slaba = true; } }
      }
    }
  }
  return slaba ? "slaba" : null;
}

/** Czy węzeł wykonuje się przy ładowaniu modułu (poza ciałem funkcji/klasy). */
function przyLadowaniu(n: ts.Node): boolean {
  for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p) || ts.isClassLike(p)) return false;
  return true;
}

export function lukiPliku(plik: string): Luka[] {
  const kod = fs.readFileSync(plik, "utf8");
  const zr = ts.createSourceFile(plik, kod, ts.ScriptTarget.Latest, true, plik.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: Luka[] = [];
  const odwiedz = (n: ts.Node) => {
    const api = czyWebowe(n);
    if (api) { const os = oslona(n, zr); if (os !== "mocna") { const { line } = zr.getLineAndCharacterOfPosition(n.getStart(zr));
      out.push({ plik: path.relative(GRA, plik), linia: line + 1, kod: kod.split("\n")[line].trim().slice(0, 140), api, modul: przyLadowaniu(n), slaba: os === "slaba" }); } }
    ts.forEachChild(n, odwiedz);
  };
  odwiedz(zr);
  return out;
}

/** Statyczny graf importów od wejścia (bez `import type` i bez dynamicznego import()). */
export function sciezkaStartowa(wejscie = "index.ts"): string[] {
  const odw = new Set<string>(); const kolejka = [path.join(GRA, wejscie)];
  const rozwiaz = (od: string, spec: string) => {
    if (!spec.startsWith(".")) return null;
    const b = path.resolve(path.dirname(od), spec);
    for (const k of [b, b + ".ts", b + ".tsx", path.join(b, "index.ts"), path.join(b, "index.tsx")]) if (/\.tsx?$/.test(k) && fs.existsSync(k) && fs.statSync(k).isFile()) return k;
    return null;
  };
  while (kolejka.length) {
    const f = kolejka.pop()!; if (odw.has(f)) continue; odw.add(f);
    const zr = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, false);
    for (const s of zr.statements) {
      let spec: string | null = null;
      if (ts.isImportDeclaration(s) && !s.importClause?.isTypeOnly && ts.isStringLiteral(s.moduleSpecifier)) {
        const ic = s.importClause; const nb = ic?.namedBindings;
        if (ic && !ic.name && nb && ts.isNamedImports(nb) && nb.elements.length && nb.elements.every((e) => e.isTypeOnly)) continue;
        spec = s.moduleSpecifier.text;
      } else if (ts.isExportDeclaration(s) && !s.isTypeOnly && s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier)) spec = s.moduleSpecifier.text;
      if (spec) { const r = rozwiaz(f, spec); if (r) kolejka.push(r); }
    }
  }
  return [...odw];
}

export function wszystkiePliki(kat = path.join(GRA, "src")): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(kat, { withFileTypes: true })) { const p = path.join(kat, e.name);
    if (e.isDirectory()) out.push(...wszystkiePliki(p)); else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p); }
  return out;
}

if (require.main === module) {
  const start = new Set(sciezkaStartowa());
  const pliki = [...new Set([...start, ...wszystkiePliki()])];
  const luki = pliki.flatMap(lukiPliku);
  const grupy = { "START, przy ładowaniu modułu": luki.filter((l) => l.modul && start.has(path.join(GRA, l.plik))),
    "START, w funkcjach": luki.filter((l) => !l.modul && start.has(path.join(GRA, l.plik))),
    "części leniwe / reszta": luki.filter((l) => !start.has(path.join(GRA, l.plik))) };
  console.log(`Pliki ścieżki startowej: ${start.size}, wszystkich: ${pliki.length}`);
  for (const [n, ls] of Object.entries(grupy)) { console.log(`\n== ${n}: ${ls.length}`); for (const l of ls) console.log(`${l.plik}:${l.linia}  [${l.api}${l.slaba ? ", osłona typeof window — w RN za słaba" : ""}]  ${l.kod}`); }
}
