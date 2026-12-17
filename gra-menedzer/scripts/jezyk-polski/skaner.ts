// Język polski — skaner szablonów tekstów w src/ (parser TypeScript, bez uruchamiania gry).
// Wyciąga literały, szablony `…${x}…` i teksty JSX, podstawia przykładowe dane (liczby 0, 1, 2, 5, 12, 22; kluby i ligi
// o różnej odmianie) i wypisuje podejrzane formy:
//   liczebnik   — „${n} goli” bez odm(): sprawdza formy dla 0/1/2/5/12/22; literały „2 goli”;
//   przyimek    — „z ${klub.nazwa}”, „do ${liga}” bez dopKlubu/narzKlubu/zKlubem/dopLigi/wLidze (mianownik po przyimku);
//   czasownik   — „${odm(n, …)} przyszło/przyszli” (orzeczenie przy liczebniku nie zmienia się z liczbą);
//   mala-litera — tytuły, etykiety, teksty JSX i wiadomości zaczynające się małą literą;
//   angielski   — angielskie wtrącenia w tekście dla gracza;
//   termin      — terminologia niezgodna z PZPN / Przepisami gry;
//   literowka   — wyrazy nieznane słownikowi pl_PL (Hunspell) i rzadkie w grze (wymaga --slownik).
// Użycie:
//   npx tsx scripts/jezyk-polski/skaner.ts [--slownik <ścieżka/pl_PL>] [--reguly liczebnik,przyimek,…] [--json plik] [--dane] [ścieżki…]
// Domyślnie: src/engine i src/ui (bez src/data). Pliki zmienione w git (niezacommitowane) są oznaczane „[zmieniony]”.
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ANGIELSKIE, ANG_WYJATKI, FORMY, PRZED_DOPELNIACZ, PRZYIMKI_NAZWA, TERMINOLOGIA, TERMIN_OK, zgodna } from "./wspolne";
import { wczytajSlownik } from "./slownik";
import { dopKlubu, narzKlubu } from "../../src/engine/odmiana";
import { dopLigi } from "../../src/engine/generatorAwansowSpadkow/tekst";

const arg = process.argv.slice(2);
const opcja = (n: string) => { const i = arg.indexOf(n); if (i < 0) return undefined; const v = arg[i + 1]; arg.splice(i, 2); return v; };
const flaga = (n: string) => { const i = arg.indexOf(n); if (i < 0) return false; arg.splice(i, 1); return true; };
const sciezkaSlownika = opcja("--slownik") ?? process.env.SLOWNIK_PL;
const regulyArg = opcja("--reguly");
const plikJson = opcja("--json");
const zDanymi = flaga("--dane");
const REGULY = new Set((regulyArg ?? "liczebnik,przyimek,czasownik,mala-litera,angielski,termin,literowka").split(","));
const KORZEN = path.resolve(__dirname, "../..");
const katalogi = arg.length ? arg : ["src/engine", "src/ui", ...(zDanymi ? ["src/data"] : [])];

let zmienione = new Set<string>();
try { zmienione = new Set(execSync("git status --porcelain -- src", { cwd: KORZEN, encoding: "utf8" }).split("\n").filter(Boolean).map((l) => { const x = l.slice(3).trim().replace(/^"|"$/g, ""); return x.replace(/^gra-menedzer\//, ""); })); } catch { /* bez gita */ }
const zmieniony = (p: string) => zmienione.has(p) || [...zmienione].some((z) => z.endsWith("/") && p.startsWith(z));

function pliki(k: string): string[] {
  const p = path.join(KORZEN, k); if (!fs.existsSync(p)) return [];
  if (fs.statSync(p).isFile()) return [p];
  return fs.readdirSync(p, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === "node_modules" ? [] : pliki(path.join(k, e.name))) : /\.tsx?$/.test(e.name) && !/\.d\.ts$/.test(e.name) ? [path.join(KORZEN, k, e.name)] : []);
}

interface Znalezisko { regula: string; plik: string; linia: number; tekst: string; uwaga: string; zmieniony: boolean }
const wyniki: Znalezisko[] = [];
const dodaj = (regula: string, plik: string, linia: number, tekst: string, uwaga: string) => {
  if (!REGULY.has(regula)) return;
  const rel = path.relative(KORZEN, plik);
  wyniki.push({ regula, plik: rel, linia, tekst: tekst.replace(/\s+/g, " ").slice(0, 200), uwaga, zmieniony: zmieniony(rel) });
};

/** Szablon: tekst z miejscami «0», «1"… i wyrażeniami. */
interface Szablon { tekst: string; wyr: string[]; wezel: ts.Node; jsx: boolean; prop?: string }

const ODM_FUNKCJE = /\b(odm|odmSlowo|odmiana|odmien|liczbaSlownie|slownie|formaL|plural|mnoga|lp\(|osob\(|zawodnikow\(|meczow\(|goli\(|razy\()/i;
const NAZWA_WYR = /(nazwa|klub|rywal|druzyn|drużyn|przeciwnik|gosc|gość|gospodarz|liga|ligi|miasto|miejscowo)/i;
const ODMIANA_WYR = /(dop|narz|bier|miejsc|wLidze|Dopel|zKlub|zZe|odm|skrot|skrót|length|liczba|ile|sezon|kolejk|data|dzien|dzień|godz|minut|wynik|pkt|punkt|kwota|zl\(|procent|\bwiek|herb|id\b|Id\b|kolor|nr\b|numer|poziom|rok|wLig|doLig|naLig|Lidze|Ligi\(|ligaW|ligaD|nazwaLigiDop|miejscownik|wMiasto|wMiejsc|zMiejsc|doMiejsc|dop[A-Z])/;
const PROZA = /\p{Ll}{2,}/u;

function przeanalizuj(sz: Szablon, plik: string, sf: ts.SourceFile) {
  const linia = sf.getLineAndCharacterOfPosition(sz.wezel.getStart(sf)).line + 1;
  const t = sz.tekst;
  const czysty = t.replace(/«\d+»/g, "X");
  // ——— liczebnik: miejsce + rzeczownik ———
  for (const m of t.matchAll(/«(\d+)»\s+(\p{L}+)(?!«|\.|\(|\p{L})/gu)) {
    const slowo = m[2]; if (!FORMY.has(slowo)) continue;
    const w = sz.wyr[Number(m[1])] ?? "";
    if (ODM_FUNKCJE.test(w) || /toFixed|\.\d|procent|%|zl\(|kwota|data|rok|sezon|nazwa|imie|nazwisko|wynik/i.test(w)) continue;
    if (/^["'`]|^\d/.test(w.trim())) continue;
    const przed = t.slice(0, m.index); if (PRZED_DOPELNIACZ.test(przed.slice(-24)) || /\bw wieku\s*$|\bśr\.\s*$/.test(przed)) continue;
    if (/[-–]\s*$/.test(przed) || /\d\s*[-–:]\s*$/.test(przed)) continue; // „2–5 meczów”, wynik „2:1”
    const zle = [0, 1, 2, 5, 12, 22].filter((n) => !zgodna(n, slowo));
    if (zle.length) dodaj("liczebnik", plik, linia, czysty, `„\${${w}} ${slowo}” — źle dla n = ${zle.join(", ")}; użyj odm(n, …)`);
  }
  for (const m of czysty.matchAll(/(?<![\d.,:\-–/])\b(\d+)\s+(\p{L}+)/gu)) {
    const n = Number(m[1]), slowo = m[2]; if (!FORMY.has(slowo)) continue;
    if (PRZED_DOPELNIACZ.test(czysty.slice(Math.max(0, (m.index ?? 0) - 24), m.index))) continue;
    if (!zgodna(n, slowo)) dodaj("liczebnik", plik, linia, czysty, `literał „${m[0]}”`);
  }
  // ——— przyimek + nazwa w mianowniku ———
  for (const m of t.matchAll(/«(\d+)»/g)) {
    const przed = t.slice(0, m.index);
    const p = przed.match(PRZYIMKI_NAZWA); if (!p) continue;
    const w = sz.wyr[Number(m[1])] ?? "";
    if (/^(los\.|r\.|wez\(|wybierz\(|cz\()/.test(w) || /D\b|_DOP|Dop|Dop_|\bD\[/.test(w)) continue;
    if (!NAZWA_WYR.test(w) || ODMIANA_WYR.test(w) || /\?|&&|\|\|/.test(w) && !/\.nazwa\b/.test(w)) continue;
    if (/\bstadion|herbu|barw|koszulk|logo|grafik|kolor/i.test(w)) continue;
    const przyimek = p[1].toLowerCase();
    if (/^(na|po)$/.test(przyimek)) continue;
    const liga = /lig/i.test(w);
    const przyklad = liga ? ["Klasa okręgowa", "IV liga śląska", "Klasa A — opolska"].map((x) => `${przyimek} ${x} → ${przyimek} ${dopLigi(x)}`).join("; ")
      : ["Pogoń Szczecin", "Stal Mielec", "Lech Poznań"].map((x) => `${przyimek} ${x} → ${przyimek} ${/^(nad|przed|pod|z|ze)$/.test(przyimek) ? narzKlubu(x) : dopKlubu(x)}`).join("; ");
    dodaj("przyimek", plik, linia, czysty, `„${przyimek} \${${w}}” — mianownik po przyimku? (${przyklad})`);
  }
  // ——— czasownik po liczebniku z odm() ———
  for (const m of t.matchAll(/«(\d+)»\s+(\p{Ll}+(?:ło|li|ły|ła|ją|ują|ają|eją|uje|eje|ie))\b/gu)) {
    const w = sz.wyr[Number(m[1])] ?? "";
    if (!/\bodm\(/.test(w)) continue;
    if (/^(nie|cie|swoje|moje|twoje|całe|stałe|małe|wie|tylko|dalej|już|pod|na|za)$/.test(m[2])) continue;
    dodaj("czasownik", plik, linia, czysty, `„\${${w}} ${m[2]}” — orzeczenie zależy od liczby (1 kibic przyszedł / 2 kibice przyszli / 5 kibiców przyszło)`);
  }
  // ——— mała litera na początku tekstu dla gracza ———
  const start = t.trimStart();
  const bezZnaczka = start.replace(/^[\p{Extended_Pictographic}️‍\s•·–—-]+/u, "");
  if ((sz.jsx || sz.prop) && /^\p{Ll}/u.test(bezZnaczka) && /\p{L}{3,}/u.test(bezZnaczka.split(/\s/)[0] ?? "") && !/^(np\.|m\.in\.|vs\.?|km|zł|ok\.|pkt|kg|cm|min\.?|tys\.|mln|mld|ur\.|godz\.|ul\.|al\.|im\.|św\.|gr\.|nr|r\.|x\b|e-|iOS|iPhone|eFootball|px|ms)/.test(bezZnaczka) && bezZnaczka.split(/\s+/).length >= (sz.jsx ? 1 : 2)) {
    dodaj("mala-litera", plik, linia, czysty, sz.prop ? `właściwość „${sz.prop}” zaczyna się małą literą` : "tekst JSX zaczyna się małą literą");
  }
  // ——— angielski ———
  if (PROZA.test(czysty) || sz.jsx) {
    const a = czysty.match(ANGIELSKIE);
    if (a && !ANG_WYJATKI.test(a[1]) && (sz.jsx || sz.prop || /\s/.test(czysty))) dodaj("angielski", plik, linia, czysty, `„${a[1]}”`);
  }
  // ——— terminologia ———
  for (const [re, zal] of TERMINOLOGIA) { if (TERMIN_OK.test(zal)) continue; const x = czysty.match(re); if (x) dodaj("termin", plik, linia, czysty, `„${x[0]}” → ${zal}`); }
}

const WLASCIWOSCI_UI = /^(tytul|tytuł|title|naglowek|nagłówek|etykieta|label|placeholder|podpis|opis|tekst|komunikat|tresc|treść|lead|tytulKrotki|podtytul|podtytuł|accessibilityLabel|wiadomosc|wiadomość|message)$/;

// ——— literówki: słowa z tekstów (z liczbą wystąpień) ———
const slowa = new Map<string, { n: number; gdzie: string }>();

function szablonZ(n: ts.Node, sf: ts.SourceFile): Szablon | null {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return { tekst: n.text, wyr: [], wezel: n, jsx: false };
  if (ts.isTemplateExpression(n)) {
    let t = n.head.text; const wyr: string[] = [];
    for (const sp of n.templateSpans) { t += `«${wyr.length}»`; wyr.push(sp.expression.getText(sf)); t += sp.literal.text; }
    return { tekst: t, wyr, wezel: n, jsx: false };
  }
  return null;
}

/** Kontekst, w którym literał NIE jest tekstem dla gracza (import, klucz, porównanie, console, regex, klasa CSS…). */
function nieTekst(n: ts.Node): boolean {
  const p = n.parent; if (!p) return false;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === n) return true;
  if (ts.isPropertyAssignment(p) && p.name === n) return true;
  if (ts.isBinaryExpression(p) && /^(===|!==|==|!=|in)$/.test(p.operatorToken.getText())) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isLiteralTypeNode(p)) return true;
  if (ts.isCallExpression(p)) { const e = p.expression.getText(); if (/^console\.|\.(includes|startsWith|endsWith|indexOf|split|join|replace|test|match|get|has|set|getItem|setItem|querySelector|addEventListener|fetch|require)$|^(require|fetch|new RegExp|RegExp)$/.test(e)) return true; }
  if (ts.isJsxAttribute(p)) { const nm = p.name.getText(); if (/^(style|key|testID|nativeID|source|uri|name|icon|ikona|kolor|color|resizeMode|pointerEvents|variant|wariant|typ|rodzaj|id|href|className|autoCapitalize|keyboardType|textContentType|returnKeyType)$/.test(nm)) return true; }
  return false;
}

const wszystkiePliki = katalogi.flatMap(pliki);
for (const plik of wszystkiePliki) {
  const tekst = fs.readFileSync(plik, "utf8");
  const sf = ts.createSourceFile(plik, tekst, ts.ScriptTarget.Latest, true, plik.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rel = path.relative(KORZEN, plik);
  const odwiedz = (n: ts.Node) => {
    if (ts.isJsxText(n)) {
      const t = n.text.trim();
      if (t && /\p{L}{2,}/u.test(t)) {
        // pierwszy element dziecka: brak wcześniejszego rodzeństwa z wyrażeniem/elementem
        const rodz = n.parent && (ts.isJsxElement(n.parent) ? n.parent.children : undefined);
        const idx = rodz ? rodz.indexOf(n as ts.JsxChild) : 0;
        const pierwszy = !rodz || rodz.slice(0, idx).every((c) => ts.isJsxText(c) && !c.text.trim());
        przeanalizuj({ tekst: t, wyr: [], wezel: n, jsx: pierwszy }, plik, sf);
        zbierzSlowa(t, rel, sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1);
      }
      return;
    }
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) && !nieTekst(n)) {
      const sz = szablonZ(n, sf);
      if (sz && PROZA.test(sz.tekst) && (/\s/.test(sz.tekst.trim()) || ts.isJsxAttribute(n.parent) || ts.isJsxExpression(n.parent))) {
        const p = n.parent;
        let prop: string | undefined;
        if (ts.isPropertyAssignment(p) && p.initializer === n) { const nm = p.name.getText(sf).replace(/["']/g, ""); if (WLASCIWOSCI_UI.test(nm)) prop = nm; }
        if (ts.isJsxAttribute(p)) { const nm = p.name.getText(sf); if (WLASCIWOSCI_UI.test(nm)) prop = nm; }
        if (p && ts.isJsxExpression(p) && p.parent && ts.isJsxAttribute(p.parent)) { const nm = p.parent.name.getText(sf); if (WLASCIWOSCI_UI.test(nm)) prop = nm; }
        sz.prop = prop;
        // wiadomość dla gracza: wiadomosc(s, "…"), s.wiadomosci.unshift({ tekst: "…" }) — tekst JSX-owy w sensie „start zdania”
        if (!prop && ts.isCallExpression(p) && /(^|\.)(wiadomosc|dodajWiadomosc|wiad|news|komunikat|pokazKomunikat|alert|toast|dodajNews|powiadom)$/i.test(p.expression.getText(sf)) && p.arguments.indexOf(n as ts.Expression) === p.arguments.length - 1) sz.prop = "wiadomość";
        przeanalizuj(sz, plik, sf);
        zbierzSlowa(sz.tekst.replace(/«\d+»/g, " "), rel, sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1);
      }
      if (ts.isTemplateExpression(n)) for (const sp of n.templateSpans) odwiedz(sp.expression);
      return;
    }
    ts.forEachChild(n, odwiedz);
  };
  odwiedz(sf);
}

function zbierzSlowa(t: string, rel: string, linia: number) {
  for (const w of t.match(/\p{L}+/gu) ?? []) {
    if (w.length < 4 || /\p{Lu}.*\p{Lu}/u.test(w) || !/[a-ząćęłńóśźż]/.test(w)) continue;
    const e = slowa.get(w); if (e) e.n++; else slowa.set(w, { n: 1, gdzie: `${rel}:${linia}` });
  }
}

if (REGULY.has("literowka")) {
  const sl = sciezkaSlownika ? wczytajSlownik(sciezkaSlownika) : null;
  if (!sl) console.error("literowka: brak słownika (--slownik <ścieżka/pl_PL>) — reguła pominięta");
  else {
    for (const [w, e] of slowa) {
      if (e.n > 2 || /^\p{Lu}/u.test(w)) continue; // nazwy własne i słowa częste pomijamy
      if (sl.zna(w)) continue;
      if (/^(ów|owie)$/.test(w)) continue;
      const [plik, l] = e.gdzie.split(":");
      wyniki.push({ regula: "literowka", plik, linia: Number(l), tekst: w, uwaga: `nieznane słownikowi (×${e.n})`, zmieniony: zmieniony(plik) });
    }
  }
}

// ——— wynik ———
const wgReguly = new Map<string, Znalezisko[]>();
for (const z of wyniki) (wgReguly.get(z.regula) ?? wgReguly.set(z.regula, []).get(z.regula)!).push(z);
for (const [r, lista] of wgReguly) {
  console.log(`\n=== ${r} (${lista.length}) ===`);
  for (const z of lista) console.log(`${z.plik}:${z.linia}${z.zmieniony ? " [zmieniony]" : ""}  ${z.uwaga}\n    ${z.tekst}`);
}
console.log(`\nPliki: ${wszystkiePliki.length}; znaleziska: ${[...wgReguly].map(([r, l]) => `${r} ${l.length}`).join(", ")}`);
if (plikJson) fs.writeFileSync(plikJson, JSON.stringify(wyniki, null, 1));
