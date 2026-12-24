/**
 * STRAŻNIK KONFLIKTÓW I ZDROWIA KODU
 *   npx tsx scripts/straznik/sprawdz.ts [--pelny] [--bez-startu] [--json plik] [--minuty N] [--cicho]
 *
 * Sprawdza src/ (+ App.tsx, index.ts):
 *  1. cykle importów (graf uruchomieniowy, bez importów samych typów), warstwy data/* → engine|ui,
 *     symulacja kolejności startu od index.ts (pewne TDZ) i cykle z gorliwym użyciem (ryzyko TDZ),
 *  2. test uruchomieniowy esbuild+node (importy w kolejności z App.tsx; --pelny: każdy moduł engine/data osobno),
 *  3. zdublowane deklaracje, eksporty, importy, znaczniki konfliktu gita,
 *  4. importy nieistniejących modułów / zasobów / pakietów,
 *  5. pliki zmieniane jednocześnie przez wiele źródeł (git status + mtime + generatory w scripts/),
 *  6. martwy kod: nieużywane eksporty, pliki nieosiągalne ze startu, nieużywane zasoby,
 *  7. zbyt duże pliki i zasoby,
 *  8. „bez-zrodel”: żadnych źródeł danych widocznych dla gracza (URL-e, serwisy, „źródło”, przypisy art./§) — scripts/bez-zrodel/.
 * 10. „nic-nie-ginie”: nowa scena meczu woła wszystko, co stara (albo jawny brak z wersją) — scripts/mecz3d/nicNieGinie.ts.
 *  9. „herb-tlo”: herby i emblematy bez tła — żadnego kafelka za <Herb>/<LogoLigi>/…, PNG z przezroczystym tłem — scripts/herby-audyt-tla/.
 * Kod wyjścia: 0 = brak błędów (ostrzeżenia dozwolone), 1 = są błędy.
 */
import { execFileSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { cykle, Graf, KORZEN, Modul, rodzajEksportu, rozwiaz, sciezka, symulujStart, zbudujGraf } from "./graf";
import { katalogRoboczy, testStartuApp, testStartuModulow, WynikStartu } from "./testStartu";
import { sprawdzHerbyNazw } from "../herby-transferow/regula";
import { SAMOTEST_MIN, sprawdzBezZrodel } from "../bez-zrodel/tester";
import { SAMOTEST_TLA_MIN, samotestTla, sprawdzTlaHerbow } from "../herby-audyt-tla/regula";
import { sprawdzNicNieGinie } from "../mecz3d/nicNieGinie";

const arg = process.argv.slice(2);
const opcja = (n: string) => arg.includes(n);
const wartosc = (n: string, d: string) => { const i = arg.indexOf(n); return i >= 0 && arg[i + 1] ? arg[i + 1] : d; };
const PELNY = opcja("--pelny");
const BEZ_STARTU = opcja("--bez-startu");
const CICHO = opcja("--cicho");
const MINUTY = Number(wartosc("--minuty", "30"));
const PLIK_JSON = wartosc("--json", "");

type Poziom = "BŁĄD" | "UWAGA" | "INFO";
interface Wpis { poziom: Poziom; kategoria: string; tekst: string; szczegoly?: string[] }
const wpisy: Wpis[] = [];
const dodaj = (poziom: Poziom, kategoria: string, tekst: string, szczegoly?: string[]) => wpisy.push({ poziom, kategoria, tekst, szczegoly });

const kb = (b: number) => b >= 1 << 20 ? (b / (1 << 20)).toFixed(1) + " MB" : Math.round(b / 1024) + " KB";
const warstwa = (p: string) => p.startsWith("src/data/") ? "data" : p.startsWith("src/engine/") ? "engine" : p.startsWith("src/ui/") ? "ui" : "app";

function git(...a: string[]): string {
  try { return execFileSync("git", a, { cwd: KORZEN, encoding: "utf8", maxBuffer: 256 << 20, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; }
}

// ───────────────────────── 1. cykle ─────────────────────────
function sprawdzCykle(g: Graf) {
  // pewne błędy startu przy obecnej kolejności (statyczna symulacja ESM)
  for (const wej of ["index.ts", "App.tsx"]) {
    if (!g.moduly.has(wej)) continue;
    const b = symulujStart(g, wej);
    const uniq = new Map<string, (typeof b)[number]>();
    for (const x of b) uniq.set(x.modul + ":" + x.nazwa, x);
    for (const x of uniq.values())
      dodaj("BŁĄD", "cykl-start", `${x.modul}:${x.linia} używa „${x.nazwa}” (${x.rodzaj}) z ${x.z} zanim ten moduł się zainicjował — gra wywróci się przy starcie (TDZ/undefined)`,
        ["łańcuch: " + x.lancuch.join(" → ")]);
    if (b.length) break;
  }

  for (const skl of cykle(g)) {
    const w = new Set(skl);
    // przykładowy obieg
    const a = skl[0];
    let obieg: string[] | null = null;
    for (const k of g.moduly.get(a)!.krawedzie) if (k.rodzaj === "run" && k.cel && w.has(k.cel)) { const s = sciezka(g, k.cel, a, w); if (s) { obieg = [a, ...s]; break; } }
    // gorliwe użycia wewnątrz składowej
    const gorliwe: string[] = [];
    for (const p of skl) {
      const m = g.moduly.get(p)!;
      const widziane = new Set<string>();
      for (const u of m.gorliwe) {
        const pw = m.powiazania.find(x => x.lokalna === u.lokalna && !x.typ);
        if (!pw || !w.has(pw.z) || widziane.has(u.lokalna)) continue;
        const r = pw.importowana === "*" ? { rodzaj: "namespace" } : rodzajEksportu(g, pw.z, pw.importowana);
        if (r.rodzaj === "function") continue;
        widziane.add(u.lokalna);
        gorliwe.push(`${p}:${u.linia} „${u.lokalna}” (${r.rodzaj}) z ${pw.z} — użyte przy ładowaniu modułu`);
      }
    }
    // krawędzie data → engine/ui w cyklu
    const warstwowe: string[] = [];
    for (const p of skl) if (warstwa(p) === "data")
      for (const k of g.moduly.get(p)!.krawedzie) if (k.rodzaj === "run" && k.cel && w.has(k.cel) && warstwa(k.cel) !== "data") warstwowe.push(`${p}:${k.linia} → ${k.cel}`);
    const opis = `cykl ${skl.length} modułów: ${skl.length <= 6 ? skl.join(", ") : skl.slice(0, 6).join(", ") + ` … (+${skl.length - 6})`}`;
    const szcz = [...(obieg ? ["obieg: " + obieg.join(" → ")] : []), ...warstwowe.map(x => "warstwa data→engine/ui: " + x), ...gorliwe.slice(0, 12)];
    if (gorliwe.length || warstwowe.length) dodaj("BŁĄD", "cykl", (gorliwe.length ? "RYZYKO TDZ — " : "data/* w cyklu z engine/ui — ") + opis, szcz);
    else dodaj("UWAGA", "cykl", opis + " (tylko leniwe użycia w funkcjach — dziś działa, ale kruche)", szcz);
  }

  // warstwy poza cyklami
  for (const m of g.moduly.values()) {
    if (warstwa(m.plik) !== "data") continue;
    for (const k of m.krawedzie) if (k.rodzaj === "run" && k.cel && /^src\/(engine|ui)\//.test(k.cel))
      dodaj("UWAGA", "warstwy", `${m.plik}:${k.linia} importuje w czasie wykonania ${k.cel} (data/* powinno zależeć tylko od data/*)`);
  }
}

// ───────────────────────── 3. duplikaty ─────────────────────────
function sprawdzDuplikaty(g: Graf) {
  for (const m of g.moduly.values()) {
    for (const d of m.duplikaty) dodaj("BŁĄD", "duplikat", `${m.plik}: „${d.nazwa}” zadeklarowane ${d.linie.length}× (przestrzeń ${d.przestrzen}) w liniach ${d.linie.join(", ")}`);
    for (const d of m.zdublowaneEksporty) dodaj("BŁĄD", "duplikat", `${m.plik}: eksport „${d.nazwa}” ${d.linie.length}× (linie ${d.linie.join(", ")})`);
    if (m.znacznikiKonfliktu.length) dodaj("BŁĄD", "konflikt", `${m.plik}: znaczniki konfliktu gita w liniach ${m.znacznikiKonfliktu.slice(0, 10).join(", ")}`);
    // export * z dwóch modułów z tą samą nazwą → nazwa po cichu znika (ESM)
    if (m.gwiazdki.length > 1) {
      const zrodla = new Map<string, string[]>();
      for (const gw of m.gwiazdki) for (const e of g.moduly.get(gw)?.eksporty ?? []) if (e.nazwa !== "default" && e.rodzaj !== "typ") zrodla.set(e.nazwa, [...(zrodla.get(e.nazwa) ?? []), gw]);
      const wlasne = new Set(m.eksporty.map(e => e.nazwa));
      for (const [n, z] of zrodla) if (z.length > 1 && !wlasne.has(n)) dodaj("BŁĄD", "duplikat", `${m.plik}: „${n}” przychodzi z wielu „export *” (${z.join(", ")}) — w ESM taka nazwa jest niejednoznaczna i znika`);
    }
  }
  const dupImp = [...g.moduly.values()].flatMap(m => m.zdublowaneImporty.map(d => `${m.plik}: „${d.spec}” w liniach ${d.linie.join(", ")}`));
  if (dupImp.length) dodaj("INFO", "duplikat", `${dupImp.length}× ten sam moduł importowany kilkoma instrukcjami w jednym pliku (ślad równoległych dopisków — warto scalić)`, dupImp.slice(0, 30));
  // ta sama nazwa wartości eksportowana z wielu modułów (informacyjnie — mylące importy)
  const nazwy = new Map<string, string[]>();
  for (const m of g.moduly.values()) for (const e of m.eksporty) if (!e.z && e.rodzaj !== "typ" && e.nazwa !== "default" && e.rodzaj !== "reeksport") nazwy.set(e.nazwa, [...(nazwy.get(e.nazwa) ?? []), m.plik]);
  const wielo = [...nazwy].filter(([, p]) => p.length > 1).sort((a, b) => b[1].length - a[1].length);
  if (wielo.length) dodaj("INFO", "duplikat", `${wielo.length} nazw eksportowanych przez więcej niż jeden moduł (różne implementacje pod tą samą nazwą — łatwo zaimportować nie tę)`,
    wielo.slice(0, 15).map(([n, p]) => `${n}: ${p.join(", ")}`));
}

// ───────────────────────── 4. brakujące moduły ─────────────────────────
function sprawdzBraki(g: Graf) {
  const pkg = JSON.parse(fs.readFileSync(path.join(KORZEN, "package.json"), "utf8"));
  const zalezne = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
  const wbudowane = new Set(["fs", "path", "os", "child_process", "crypto", "util", "url", "events", "stream", "buffer", "zlib", "http", "https"]);
  for (const m of g.moduly.values()) for (const k of m.krawedzie) {
    if (k.rodzaj === "typ" && k.pakiet) continue;
    if (k.pakiet) {
      if (wbudowane.has(k.pakiet.replace(/^node:/, ""))) { dodaj("UWAGA", "brak", `${m.plik}:${k.linia} importuje moduł node „${k.spec}” — nie zadziała w przeglądarce/telefonie`); continue; }
      const jest = fs.existsSync(path.join(KORZEN, "node_modules", k.pakiet, "package.json"));
      if (!jest) dodaj(k.wTry ? "INFO" : "BŁĄD", "brak", `${m.plik}:${k.linia} pakiet „${k.pakiet}” nie jest zainstalowany${k.wTry ? " (require w try — opcjonalny)" : ""}`);
      else if (!zalezne.has(k.pakiet) && !["react", "react-native"].includes(k.pakiet)) dodaj("UWAGA", "brak", `${m.plik}:${k.linia} pakiet „${k.pakiet}” nie jest w package.json (działa tylko jako zależność przechodnia)`);
      else if (k.spec !== k.pakiet && !/\.(js|mjs|cjs|json)$/.test(k.spec)) {
        // podścieżka pakietu, np. three/examples/jsm/... — sprawdź plik
      }
      if (jest && k.spec !== k.pakiet) {
        const p = path.join(KORZEN, "node_modules", k.spec);
        const exists = [p, p + ".js", p + ".mjs", p + ".cjs", path.join(p, "index.js"), path.join(p, "package.json")].some(f => fs.existsSync(f));
        if (!exists) {
          // pole "exports" może mapować ścieżkę — wtedy nie zgłaszamy błędu
          let exp = false; try { exp = !!JSON.parse(fs.readFileSync(path.join(KORZEN, "node_modules", k.pakiet, "package.json"), "utf8")).exports; } catch { /* */ }
          if (!exp) dodaj("BŁĄD", "brak", `${m.plik}:${k.linia} nie istnieje „${k.spec}” w pakiecie ${k.pakiet}`);
        }
      }
      continue;
    }
    if (!k.cel) dodaj(k.wTry ? "UWAGA" : "BŁĄD", "brak", `${m.plik}:${k.linia} ${k.zasob ? "zasób" : "moduł"} „${k.spec}” nie istnieje${k.rodzaj === "typ" ? " (import typu)" : ""}`);
  }
  // nazwy importowane, których moduł docelowy nie eksportuje (np. po zmianie nazwy przez innego agenta)
  for (const m of g.moduly.values()) for (const pw of m.powiazania) {
    if (pw.importowana === "*" || !g.moduly.has(pw.z)) continue;
    const r = rodzajEksportu(g, pw.z, pw.importowana);
    const typ = g.moduly.get(pw.z)!.eksporty.some(e => e.nazwa === pw.importowana && e.rodzaj === "typ");
    if (r.rodzaj === "nieznany" && !typ && !maTypGwiazdka(g, pw.z, pw.importowana))
      dodaj(pw.z.endsWith(".json") ? "INFO" : "BŁĄD", "brak", `${m.plik}:${pw.linia} importuje „${pw.importowana}” z ${pw.z}, ale ten moduł tego nie eksportuje`);
  }
}
function maTypGwiazdka(g: Graf, plik: string, nazwa: string, gl = 0): boolean {
  const m = g.moduly.get(plik); if (!m || gl > 20) return false;
  if (m.eksporty.some(e => e.nazwa === nazwa)) return true;
  return m.gwiazdki.some(x => maTypGwiazdka(g, x, nazwa, gl + 1)) ||
    m.krawedzie.some(k => k.reeksport && k.rodzaj === "typ" && k.cel && maTypGwiazdka(g, k.cel, nazwa, gl + 1));
}

// ───────────────────────── 5. równoległe zmiany ─────────────────────────
const WSPOLNE_WEZLY = ["src/engine/types.ts", "src/engine/dzien.ts", "src/engine/swiat.ts", "src/ui/zapis.ts", "src/engine/sezon.ts", "App.tsx", "src/ui/Wiecej.tsx", "src/ui/Pulpit.tsx"];

function generatoryPlikow(): Map<string, string[]> {
  // skrypty w scripts/, które zapisują pliki w src/ (wygenerowane dane) — ręczna edycja takiego pliku zostanie nadpisana
  const wynik = new Map<string, string[]>();
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { if (!["node_modules", "dane", "wyniki", "straznik"].includes(w.name) && !w.name.startsWith(".")) idz(p); continue; }
      if (!/\.(ts|mjs|js|py|sh)$/.test(w.name)) continue;
      let t: string; try { t = fs.readFileSync(p, "utf8"); } catch { continue; }
      if (t.length > 3_000_000 || !/writeFileSync|write_text|open\([^)]*["']w|>\s*["']?[\w./$-]*src\//.test(t)) continue;
      const linieT = t.split("\n");
      const ZAPIS = /writeFileSync|write_text|writeFile\(|open\([^)]*["'][wa]["']|>\s*["']?[\w./$-]*src\//;
      linieT.forEach((l, nr) => {
        for (const mm of l.matchAll(/src\/(?:data|engine|ui)\/[\w/.\-ąćęłńóśźż]+\.(?:tsx?|json)/g)) {
          let pisze = ZAPIS.test(l);
          if (!pisze) {
            // ścieżka przypisana do zmiennej, a zmienna użyta w operacji zapisu
            const zm = l.match(/(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*[^=]/);
            if (zm) {
              const v = zm[1].replace(/[$]/g, "\\$");
              const re = new RegExp(`(writeFileSync|writeFile|write_text|open)\\(\\s*${v}\\b|\\b${v}\\.write_text|open\\(\\s*${v}\\s*,\\s*["'][wa]`);
              pisze = linieT.some((x, i) => i !== nr && re.test(x));
            }
          }
          if (!pisze) continue;
          const kto = path.relative(KORZEN, p);
          const lista = wynik.get(mm[0]) ?? [];
          if (!lista.includes(kto)) lista.push(kto);
          wynik.set(mm[0], lista);
        }
      });
    }
  };
  try { idz(path.join(KORZEN, "scripts")); } catch { /* */ }
  return wynik;
}

function sprawdzRownolegle(g: Graf) {
  const status = git("status", "--porcelain", "--untracked-files=all", "--", "src", "App.tsx", "index.ts");
  const numstat = git("diff", "--numstat", "HEAD", "--", "src", "App.tsx", "index.ts");
  const diffU0 = git("diff", "-U0", "HEAD", "--", "src", "App.tsx", "index.ts");
  const prefiks = git("rev-parse", "--show-prefix").trim();
  const bezPrefiksu = (p: string) => p.startsWith(prefiks) ? p.slice(prefiks.length) : p;
  const zmiany = new Map<string, { stan: string; plus: number; minus: number; fragmenty: number }>();
  for (const l of status.split("\n").filter(Boolean)) {
    const stan = l.slice(0, 2).trim(); let p = l.slice(3); if (p.includes(" -> ")) p = p.split(" -> ")[1];
    p = bezPrefiksu(p.replace(/^"|"$/g, "")); // porcelain podaje ścieżki od korzenia repozytorium
    zmiany.set(p, { stan, plus: 0, minus: 0, fragmenty: 0 });
  }
  for (const l of numstat.split("\n").filter(Boolean)) {
    const [a, b, p] = l.split("\t"); const r = zmiany.get(bezPrefiksu(p)); if (r) { r.plus = Number(a) || 0; r.minus = Number(b) || 0; }
  }
  let biezacy = "";
  for (const l of diffU0.split("\n")) {
    if (l.startsWith("+++ b/")) biezacy = bezPrefiksu(l.slice(6));
    else if (l.startsWith("@@") && zmiany.has(biezacy)) zmiany.get(biezacy)!.fragmenty++;
  }
  // churn: ile commitów w ostatnich 3 dniach dotknęło pliku
  const churn = new Map<string, number>();
  for (const l of git("log", "--since=3.days", "--name-only", "--format=", "--", "src", "App.tsx").split("\n").filter(Boolean)) {
    const p = bezPrefiksu(l); churn.set(p, (churn.get(p) ?? 0) + 1);
  }
  // fan-in (ilu importerów)
  const fanIn = new Map<string, number>();
  for (const m of g.moduly.values()) for (const k of new Set(m.krawedzie.filter(x => x.cel).map(x => x.cel!))) fanIn.set(k, (fanIn.get(k) ?? 0) + 1);
  const generatory = generatoryPlikow();
  const teraz = Date.now();

  const ryzyka: { p: string; pkt: number; opis: string }[] = [];
  for (const [p, z] of zmiany) {
    let mt = 0; try { mt = fs.statSync(path.join(KORZEN, p)).mtimeMs; } catch { /* usunięty */ }
    const min = mt ? (teraz - mt) / 60000 : Infinity;
    const fi = fanIn.get(p) ?? 0;
    const gen = generatory.get(p) ?? [];
    let pkt = 0; const powody: string[] = [];
    if (min < 3) { pkt += 3; powody.push(`edytowany ${min.toFixed(1)} min temu (ktoś pracuje TERAZ)`); }
    else if (min < MINUTY) { pkt += 2; powody.push(`edytowany ${Math.round(min)} min temu`); }
    if (WSPOLNE_WEZLY.includes(p)) { pkt += 3; powody.push("wspólny węzeł (wielu agentów)"); }
    if (fi >= 15) { pkt += 2; powody.push(`importuje go ${fi} modułów`); } else if (fi >= 6) { pkt += 1; powody.push(`importuje go ${fi} modułów`); }
    if (z.fragmenty >= 8) { pkt += 2; powody.push(`${z.fragmenty} rozproszonych fragmentów zmian (typowe dla kilku niezależnych edycji)`); }
    else if (z.fragmenty >= 4) { pkt += 1; powody.push(`${z.fragmenty} fragmentów zmian`); }
    if ((churn.get(p) ?? 0) >= 4) { pkt += 1; powody.push(`${churn.get(p)} commitów w 3 dni`); }
    if (gen.length) { pkt += 3; powody.push(`plik GENEROWANY przez ${gen.join(", ")} — ręczne zmiany zostaną nadpisane`); }
    const opis = `[${z.stan}] +${z.plus}/−${z.minus}` + (powody.length ? " — " + powody.join("; ") : "");
    ryzyka.push({ p, pkt, opis });
  }
  ryzyka.sort((a, b) => b.pkt - a.pkt || a.p.localeCompare(b.p));
  if (zmiany.size) {
    const wysokie = ryzyka.filter(r => r.pkt >= 6);
    dodaj(wysokie.length ? "UWAGA" : "INFO", "równoległe", `${zmiany.size} niezatwierdzonych plików w src/ — ryzyko konfliktu: ${wysokie.length} wysokie, ${ryzyka.filter(r => r.pkt >= 3 && r.pkt < 6).length} średnie`,
      ryzyka.slice(0, 25).map(r => `${r.pkt >= 6 ? "WYSOKIE" : r.pkt >= 3 ? "średnie" : "niskie "} ${String(r.pkt).padStart(2)} ${r.p} ${r.opis}`));
  } else dodaj("INFO", "równoległe", "brak niezatwierdzonych zmian w src/");
  // pliki zapisywane przez więcej niż jeden generator
  for (const [p, kto] of generatory) if (kto.length > 1) dodaj("UWAGA", "równoległe", `${p} zapisywany przez ${kto.length} skrypty: ${kto.join(", ")} — ostatni wygrywa`);
}

// ───────────────────────── 6. martwy kod ─────────────────────────
function sprawdzMartwy(g: Graf) {
  // osiągalność ze startu (uruchomieniowe + leniwe)
  const osiag = new Set<string>(); const kol = ["index.ts"];
  while (kol.length) { const p = kol.pop()!; if (osiag.has(p) || !g.moduly.has(p)) continue; osiag.add(p); for (const k of g.moduly.get(p)!.krawedzie) if (k.cel && k.rodzaj !== "typ") kol.push(k.cel); }
  const typowo = new Set<string>(); for (const m of g.moduly.values()) for (const k of m.krawedzie) if (k.cel && k.rodzaj === "typ") typowo.add(k.cel);
  // użycia w skryptach (testery itp.)
  const wSkryptach = new Map<string, Set<string>>();
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { if (!["node_modules", "dane", "wyniki"].includes(w.name)) idz(p); continue; }
      if (!/\.(ts|tsx|mjs)$/.test(w.name)) continue;
      const t = fs.readFileSync(p, "utf8"); if (t.length > 2_000_000) continue;
      for (const mm of t.matchAll(/import\s+(?:type\s+)?(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s+as\s+[\w$]+)?\s*from\s*["'](\.[^"']+)["']/g)) {
        const cel = rozwiaz(path.relative(KORZEN, p), mm[3]); if (!cel) continue;
        const s = wSkryptach.get(cel) ?? new Set<string>();
        if (mm[0].includes("* as")) s.add("*");
        if (mm[1]) s.add("default");
        for (const n of (mm[2] ?? "").split(",")) { const x = n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]; if (x) s.add(x); }
        wSkryptach.set(cel, s);
      }
    }
  };
  try { idz(path.join(KORZEN, "scripts")); } catch { /* */ }

  const nieosiag = [...g.moduly.keys()].filter(p => !osiag.has(p) && !typowo.has(p) && p.startsWith("src/"));
  if (nieosiag.length) dodaj("INFO", "martwy", `${nieosiag.length} plików src/ nieosiągalnych ze startu gry (index.ts)`,
    nieosiag.map(p => `${p} (${kb(g.moduly.get(p)!.bajty)})${wSkryptach.has(p) ? " — używany tylko przez scripts/" : ""}`).slice(0, 40));

  // nieużywane eksporty
  const uzyte = new Map<string, Set<string>>();
  const ozn = (plik: string, n: string, gl = 0) => {
    if (gl > 20) return;
    const s = uzyte.get(plik) ?? new Set<string>(); if (s.has(n)) return; s.add(n); uzyte.set(plik, s);
    const m = g.moduly.get(plik); if (!m) return;
    if (n === "*") { for (const e of m.eksporty) if (e.z) ozn(e.z, e.importowana ?? e.nazwa, gl + 1); for (const gw of m.gwiazdki) ozn(gw, "*", gl + 1); return; }
    const e = m.eksporty.find(x => x.nazwa === n);
    if (e?.z) ozn(e.z, e.importowana ?? n, gl + 1);
    else if (!e) for (const gw of m.gwiazdki) ozn(gw, n, gl + 1);
  };
  for (const m of g.moduly.values()) for (const pw of m.powiazania) if (g.moduly.has(pw.z)) ozn(pw.z, pw.importowana);
  const martwe: string[] = []; const tylkoLokalne: string[] = []; const tylkoSkrypty: string[] = [];
  let liczba = 0;
  for (const m of g.moduly.values()) {
    if (m.plik === "App.tsx" || m.plik === "index.ts") continue;
    const u = uzyte.get(m.plik) ?? new Set();
    if (u.has("*")) continue;
    const sk = wSkryptach.get(m.plik);
    for (const e of m.eksporty) {
      if (e.z || u.has(e.nazwa)) continue;
      if (sk && (sk.has(e.nazwa) || sk.has("*"))) { tylkoSkrypty.push(`${m.plik}:${e.linia} ${e.nazwa}`); continue; }
      liczba++;
      const lok = (m.odwolania[e.importowana ?? e.nazwa] ?? 0) - 1;
      (lok > 0 ? tylkoLokalne : martwe).push(`${m.plik}:${e.linia} ${e.nazwa}${e.rodzaj === "typ" ? " (typ)" : ""}`);
    }
  }
  if (martwe.length) dodaj("INFO", "martwy", `${martwe.length} eksportów nigdzie nieużywanych (martwy kod — do usunięcia po sprawdzeniu)`, martwe.slice(0, 60));
  if (tylkoLokalne.length) dodaj("INFO", "martwy", `${tylkoLokalne.length} eksportów używanych tylko we własnym pliku (można zdjąć „export”)`, tylkoLokalne.slice(0, 20));
  if (tylkoSkrypty.length) dodaj("INFO", "martwy", `${tylkoSkrypty.length} eksportów używanych wyłącznie przez scripts/`, tylkoSkrypty.slice(0, 10));
  void liczba;
}

// ───────────────────────── 7. rozmiary ─────────────────────────
function sprawdzRozmiary(g: Graf) {
  const duze = [...g.moduly.values()].filter(m => m.bajty > 400 * 1024 || m.linie > 5000).sort((a, b) => b.bajty - a.bajty);
  for (const m of duze) dodaj(m.bajty > 3 << 20 ? "UWAGA" : "INFO", "rozmiar", `${m.plik}: ${kb(m.bajty)}, ${m.linie} linii${m.bajty > 3 << 20 ? " — rozważ JSON w assets/ lub podział" : ""}`);
  // zasoby
  const zasoby: { p: string; b: number }[] = [];
  const idz = (kat: string) => { for (const w of fs.readdirSync(kat, { withFileTypes: true })) { const p = path.join(kat, w.name); if (w.isDirectory()) idz(p); else zasoby.push({ p: path.relative(KORZEN, p), b: fs.statSync(p).size }); } };
  idz(path.join(KORZEN, "assets"));
  const suma = zasoby.reduce((s, z) => s + z.b, 0);
  const wielkie = zasoby.filter(z => z.b > 512 * 1024 && !z.p.startsWith("assets/herby/")).sort((a, b) => b.b - a.b);
  dodaj("INFO", "rozmiar", `assets/: ${zasoby.length} plików, łącznie ${kb(suma)}`);
  for (const z of wielkie) dodaj(z.b > 4 << 20 ? "UWAGA" : "INFO", "rozmiar", `${z.p}: ${kb(z.b)}`);
  const herbyDuze = zasoby.filter(z => z.p.startsWith("assets/herby/") && z.b > 200 * 1024).sort((a, b) => b.b - a.b);
  if (herbyDuze.length) dodaj("UWAGA", "rozmiar", `${herbyDuze.length} herbów > 200 KB (herb w grze wyświetla się w ~64–128 px)`, herbyDuze.slice(0, 10).map(z => `${z.p}: ${kb(z.b)}`));
  // nieużywane zasoby (nie wskazane przez require/import z src/)
  const wskazane = new Set<string>();
  for (const m of g.moduly.values()) for (const k of m.krawedzie) if (k.cel) wskazane.add(k.cel);
  let tekstApp = ""; try { tekstApp = fs.readFileSync(path.join(KORZEN, "app.json"), "utf8"); } catch { /* */ }
  const nieuzyte = zasoby.filter(z => !wskazane.has(z.p) && !tekstApp.includes(z.p.replace(/^assets\//, "")) && !/\.json$/.test(z.p) || (/\.json$/.test(z.p) && !wskazane.has(z.p) && !tekstApp.includes(path.basename(z.p))));
  const ich = nieuzyte.reduce((s, z) => s + z.b, 0);
  if (nieuzyte.length) dodaj("INFO", "martwy", `${nieuzyte.length} plików w assets/ bez odwołania z src/ ani app.json (${kb(ich)}) — nie trafią do paczki Metro, ale zaśmiecają repo`,
    nieuzyte.sort((a, b) => b.b - a.b).slice(0, 12).map(z => `${z.p}: ${kb(z.b)}`));
}

// ───────────────────────── 2. test startu ─────────────────────────
function opiszStart(r: WynikStartu): string {
  const typ = r.tdz ? "ReferenceError (TDZ — cykl importów)" : r.typ === "TypeError" && /undefined/.test(r.blad ?? "") ? "TypeError (wartość undefined — najpewniej cykl importów)" : r.typ;
  return `${r.wejscie}: ${typ}: ${r.blad}`;
}

async function main() {
  const t0 = Date.now();
  const g = zbudujGraf();
  const tGraf = Date.now() - t0;
  sprawdzCykle(g);
  sprawdzDuplikaty(g);
  sprawdzBraki(g);
  sprawdzRownolegle(g);
  sprawdzMartwy(g);
  sprawdzRozmiary(g);
  // herb przy każdej nazwie klubu z transferu/historii/kadry (scripts/herby-transferow/regula.ts)
  for (const x of sprawdzHerbyNazw(KORZEN)) dodaj(x.znany ? "UWAGA" : "BŁĄD", "herb-nazwy", `${x.plik}:${x.linia} ${x.tekst}`);
  // bez źródeł w grze (scripts/bez-zrodel/tester.ts): każde źródło/URL/przypis widoczny dla gracza zamyka bramkę.
  // Tekst z src/data pokazywany graczowi → bezZrodel() z src/engine/bezZrodel.ts. Wyjątek: ekran licencji (AutorzyZdjec.tsx).
  {
    const bz = sprawdzBezZrodel();
    if (bz.samotest < SAMOTEST_MIN) dodaj("BŁĄD", "bez-zrodel", `samotest skanera źródeł wykrył ${bz.samotest}/${SAMOTEST_MIN} przypadków — skaner zepsuty`);
    for (const x of bz.trafienia) dodaj("BŁĄD", "bez-zrodel", `${x.plik}:${x.linia} [${x.rodzaj}] ${x.tekst}`);
    if (!bz.trafienia.length && bz.samotest >= SAMOTEST_MIN) dodaj("INFO", "bez-zrodel", "brak źródeł widocznych dla gracza (samotest " + bz.samotest + "/" + SAMOTEST_MIN + ")");
  }

  // „nic nie ginie” (zasada gracza): nowa scena meczu MeczGrany3D woła każdą funkcję starej Mecz3D albo brak jest na jawnej liście
  // z wersją i właścicielem; brak po terminie, brak bez wersji albo działająca pozycja z listy braków → BŁĄD (scripts/mecz3d/nicNieGinie.ts)
  {
    const nn = sprawdzNicNieGinie();
    for (const x of nn.bledy) dodaj("BŁĄD", "nic-nie-ginie", x);
    if (!nn.bledy.length) dodaj("INFO", "nic-nie-ginie", `scena meczu: ${nn.obecne.length} funkcji starej sceny obecnych, ${nn.braki.length} znanych braków z wersją`, nn.braki);
  }

  // herby i emblematy BEZ TŁA (decyzja gracza): kafelek/plakietka za <Herb>/<LogoLigi>/… w UI albo PNG z tłem → BŁĄD
  // (scripts/herby-audyt-tla/regula.ts; pełny audyt z arkuszami: scripts/herby-audyt-tla/audyt.py)
  {
    const st = samotestTla();
    if (st < SAMOTEST_TLA_MIN) dodaj("BŁĄD", "herb-tlo", `samotest reguły tła herbów wykrył ${st}/${SAMOTEST_TLA_MIN} przypadków — skaner zepsuty`);
    const ht = sprawdzTlaHerbow(KORZEN);
    for (const x of ht.naruszenia) dodaj("BŁĄD", "herb-tlo", `${x.plik}${x.linia ? ":" + x.linia : ""} ${x.tekst}`);
    if (!ht.naruszenia.length) dodaj("INFO", "herb-tlo", `herby i emblematy bez tła: ${ht.sprawdzone} plików PNG w grze + kod UI (samotest ${st}/${SAMOTEST_TLA_MIN})`);
  }

  let starty: WynikStartu[] = [];
  if (!BEZ_STARTU) {
    const kat = katalogRoboczy();
    try {
      const r = await testStartuApp(kat);
      starty.push(r);
      if (r.ok) dodaj("INFO", "start", `test startu (esbuild+node, kolejność importów z App.tsx): OK w ${(r.ms / 1000).toFixed(1)} s`);
      else dodaj("BŁĄD", "start", "test startu nie przeszedł — " + opiszStart(r), r.stos ? r.stos.split("\n") : undefined);
      if (PELNY) {
        const pliki = [...g.moduly.keys()].filter(p => /^src\/(engine|data)\/.*\.tsx?$/.test(p));
        const wyn = await testStartuModulow(pliki, kat);
        starty = starty.concat(wyn);
        const zle = wyn.filter(x => !x.ok);
        if (zle.length) dodaj("BŁĄD", "start", `${zle.length}/${wyn.length} modułów engine/data wywraca się, gdy zostanie załadowany jako pierwszy`, zle.flatMap(x => [opiszStart(x), ...(x.stos ? x.stos.split("\n").slice(0, 3).map(s => "   " + s) : [])]));
        else dodaj("INFO", "start", `każdy z ${wyn.length} modułów engine/data ładuje się samodzielnie bez błędu`);
      }
    } finally { fs.rmSync(kat, { recursive: true, force: true }); }
  }

  // ───── raport ─────
  const kolejnosc: Poziom[] = ["BŁĄD", "UWAGA", "INFO"];
  const kat = ["start", "cykl-start", "cykl", "warstwy", "brak", "duplikat", "konflikt", "herb-nazwy", "herb-tlo", "bez-zrodel", "nic-nie-ginie", "równoległe", "rozmiar", "martwy"];
  wpisy.sort((a, b) => kolejnosc.indexOf(a.poziom) - kolejnosc.indexOf(b.poziom) || kat.indexOf(a.kategoria) - kat.indexOf(b.kategoria));
  const ile = (p: Poziom) => wpisy.filter(w => w.poziom === p).length;
  const linie: string[] = [];
  linie.push(`STRAŻNIK — ${g.moduly.size} modułów, ${[...g.moduly.values()].reduce((s, m) => s + m.krawedzie.length, 0)} importów (graf ${(tGraf / 1000).toFixed(1)} s)`);
  for (const w of wpisy) {
    if (CICHO && w.poziom === "INFO") continue;
    linie.push(`${w.poziom === "BŁĄD" ? "✗ BŁĄD " : w.poziom === "UWAGA" ? "! UWAGA" : "· info "} [${w.kategoria}] ${w.tekst}`);
    for (const s of w.szczegoly ?? []) linie.push("      " + s);
  }
  linie.push(`\nPODSUMOWANIE: ${ile("BŁĄD")} błędów, ${ile("UWAGA")} uwag, ${ile("INFO")} informacji — ${ile("BŁĄD") ? "BRAMKA ZAMKNIĘTA" : "OK"} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  console.log(linie.join("\n"));
  if (PLIK_JSON) fs.writeFileSync(PLIK_JSON, JSON.stringify({ wpisy, starty, czas: new Date().toISOString() }, null, 1));
  process.exit(ile("BŁĄD") ? 1 : 0);
}

main().catch(e => { console.error("Strażnik: błąd wewnętrzny", e); process.exit(2); });
