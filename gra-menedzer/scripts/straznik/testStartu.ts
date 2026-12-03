/**
 * Strażnik — test uruchomieniowy (esbuild + node).
 * Pakuje moduły src/ jako ES-moduły (zachowuje TDZ const/let/class), zastępuje pakiety zewnętrzne
 * (react-native, three, expo…) atrapą-Proxy i wykonuje paczkę w node. Łapie ReferenceError
 * („Cannot access 'X' before initialization”) i inne wyjątki rzucone przy ładowaniu modułów.
 *
 * Tryby:
 *  - wejście „App”: importy z App.tsx w tej samej kolejności, co App.tsx (jak przy starcie gry),
 *  - wejście pojedynczego modułu (tryb --pelny): każdy moduł src/engine i src/data osobno jako pierwszy —
 *    wykrywa cykle, które wywrócą grę, gdy ktoś zmieni kolejność importów lub doda leniwe ładowanie.
 */
import { spawn } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as esbuild from "esbuild";
import { KORZEN } from "./graf";

const ATRAPA = `
const f = function () {};
const h = {
  get(t, p) {
    if (p === Symbol.toPrimitive) return (hint) => (hint === "number" ? 0 : "");
    if (p === Symbol.iterator) return function* () {};
    if (p === "then") return undefined;
    if (p === "__esModule") return false;
    if (p === "prototype") return f.prototype;
    if (p === "toString" || p === "valueOf") return () => "";
    if (p === "length") return 0;
    return P;
  },
  apply() { return P; },
  construct() { return P; },
  has() { return true; },
  getPrototypeOf() { return PROTO; },
  set() { return true; },
};
const PROTO = new Proxy({}, { get(t, p) { return h.get(t, p); } });
const P = new Proxy(f, h);
module.exports = P;
`;

const BANER = `
globalThis.__DEV__ = false;
globalThis.window = globalThis.window ?? globalThis;
const __atr = (() => { const f = function(){}; let P; const h = { get(t,p){ if (p===Symbol.toPrimitive) return () => 0; if (p==="then") return undefined; return P; }, apply(){ return P; }, construct(){ return P; } }; P = new Proxy(f,h); return P; })();
globalThis.document = globalThis.document ?? __atr;
globalThis.localStorage = globalThis.localStorage ?? { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame ?? ((f) => setTimeout(f, 16));
globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame ?? ((i) => clearTimeout(i));
globalThis.matchMedia = globalThis.matchMedia ?? (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
globalThis.addEventListener = globalThis.addEventListener ?? (() => {});
globalThis.removeEventListener = globalThis.removeEventListener ?? (() => {});
globalThis.Image = globalThis.Image ?? class { };
globalThis.AudioContext = globalThis.AudioContext ?? class { };
`;

const atrapaPlugin: esbuild.Plugin = {
  name: "atrapa-pakietow",
  setup(b) {
    b.onResolve({ filter: /^[^./]/ }, a => (a.kind === "entry-point" ? undefined : { path: a.path, namespace: "atrapa" }));
    b.onLoad({ filter: /.*/, namespace: "atrapa" }, () => ({ contents: ATRAPA, loader: "js" }));
    // zasoby (obrazy, modele, dźwięki) — pusty moduł; brakujące pliki raportuje analiza grafu
    b.onResolve({ filter: /\.(png|jpe?g|gif|webp|svg|glb|gltf|mp3|wav|ogg|m4a|ttf|otf|woff2?|bin|hdr|ktx2|mp4)$/i }, a => ({ path: a.path, namespace: "zasob" }));
    b.onLoad({ filter: /.*/, namespace: "zasob" }, () => ({ contents: "module.exports = 1;", loader: "js" }));
  },
};

export interface WynikStartu { ok: boolean; wejscie: string; blad?: string; typ?: string; tdz?: boolean; stos?: string; ms: number }

const ZASOBY_LOADER: Record<string, esbuild.Loader> = Object.fromEntries(
  ["png", "jpg", "jpeg", "gif", "webp", "svg", "glb", "gltf", "mp3", "wav", "ogg", "m4a", "ttf", "otf", "woff", "woff2", "bin", "hdr", "ktx2", "mp4", "html"].map(r => ["." + r, "empty" as esbuild.Loader]));

const OPCJE_BUDOWY: esbuild.BuildOptions = {
  bundle: true, format: "esm", platform: "node", write: true, outExtension: { ".js": ".mjs" },
  plugins: [atrapaPlugin], loader: ZASOBY_LOADER, logLevel: "silent", target: "node20",
  banner: { js: BANER }, define: { __DEV__: "false", "process.env.NODE_ENV": '"production"' },
  jsx: "automatic", sourcemap: "linked",
};
const bladBudowy = (e: any) => (e.errors ?? []).slice(0, 5).map((x: any) => `${x.location?.file ?? ""}:${x.location?.line ?? ""} ${x.text}`).join("\n") || String(e);

function uruchom(plikWy: string, nazwa: string, t0: number): Promise<WynikStartu> {
  return new Promise(res => {
    const kod = `import(${JSON.stringify("file://" + plikWy)}).then(() => { console.log("__STRAZNIK_OK__"); setTimeout(() => process.exit(0), 50); }, e => { console.log("__STRAZNIK_BLAD__" + JSON.stringify({ n: e && e.name, m: e && e.message, s: e && e.stack })); process.exit(3); })`;
    const p = spawn(process.execPath, ["--enable-source-maps", "--stack-trace-limit=30", "-e", kod], { stdio: ["ignore", "pipe", "pipe"] });
    let wy = "";
    p.stdout.on("data", d => { wy += d; }); p.stderr.on("data", d => { wy += d; });
    const zegar = setTimeout(() => p.kill("SIGKILL"), 90000);
    p.on("close", (_kod, sygnal) => {
      clearTimeout(zegar);
      if (wy.includes("__STRAZNIK_OK__")) return res({ ok: true, wejscie: nazwa, ms: Date.now() - t0 });
      const mm = wy.match(/__STRAZNIK_BLAD__(.*)/);
      if (mm) {
        const e = JSON.parse(mm[1]);
        const stos = String(e.s ?? "").split("\n").filter((l: string) => /src\/|App\.tsx/.test(l)).slice(0, 8).map((l: string) => l.trim().replace(KORZEN + "/", "")).join("\n");
        return res({ ok: false, wejscie: nazwa, typ: e.n, blad: e.m, tdz: e.n === "ReferenceError" && /before initialization/.test(e.m), stos, ms: Date.now() - t0 });
      }
      res({ ok: false, wejscie: nazwa, typ: sygnal ? "przekroczony czas / zabity (" + sygnal + ")" : "proces", blad: wy.slice(-1500), ms: Date.now() - t0 });
    });
  });
}

async function pakujIUruchom(kodWejscia: string, nazwa: string, katalog: string): Promise<WynikStartu> {
  const t0 = Date.now();
  const plikWy = path.join(katalog, nazwa.replace(/[^a-z0-9]+/gi, "_") + ".mjs");
  try {
    await esbuild.build({ ...OPCJE_BUDOWY, outExtension: undefined, stdin: { contents: kodWejscia, resolveDir: KORZEN, loader: "ts", sourcefile: "wejscie-straznika.ts" }, outfile: plikWy });
  } catch (e: any) {
    return { ok: false, wejscie: nazwa, typ: "budowanie", blad: bladBudowy(e), ms: Date.now() - t0 };
  }
  return uruchom(plikWy, nazwa, t0);
}

/** Kolejność importów z App.tsx (bez pakietów). */
export function importyApp(): string[] {
  const t = fs.readFileSync(path.join(KORZEN, "App.tsx"), "utf8");
  const wy: string[] = [];
  for (const m of t.matchAll(/^import\s+(?!type\b)[^;]*?from\s+["'](\.[^"']+)["']/gm)) if (!wy.includes(m[1])) wy.push(m[1]);
  return wy;
}

export async function testStartuApp(katalog: string): Promise<WynikStartu> {
  const kod = importyApp().map(s => `import ${JSON.stringify(s)};`).join("\n") + `\nimport "./App";\n`;
  return pakujIUruchom(kod, "App", katalog);
}

export async function testStartuModulow(pliki: string[], katalog: string, rownolegle = 3, paczka = 12): Promise<WynikStartu[]> {
  // budowy esbuild po kilka wejść naraz (każde wejście to osobna paczka — moduł ładowany jako pierwszy);
  // małe porcje, bo paczki z danymi są duże (pamięć współdzielona z innymi agentami)
  const wyniki: WynikStartu[] = [];
  for (let start = 0; start < pliki.length; start += paczka) {
    const porcja = pliki.slice(start, start + paczka);
    const t0 = Date.now();
    const wej = porcja.map((p, i) => ({ in: path.join(KORZEN, p), out: "m" + i }));
    try { await esbuild.build({ ...OPCJE_BUDOWY, entryPoints: wej, outdir: katalog }); }
    catch (e: any) { for (const p of porcja) wyniki.push({ ok: false, wejscie: p, typ: "budowanie", blad: bladBudowy(e), ms: Date.now() - t0 }); continue; }
    let i = 0;
    const pracownik = async () => {
      while (i < porcja.length) {
        const k = i++;
        wyniki.push(await uruchom(path.join(katalog, "m" + k + ".mjs"), porcja[k], Date.now()));
      }
    };
    await Promise.all(Array.from({ length: rownolegle }, pracownik));
    for (const f of fs.readdirSync(katalog)) if (/^m\d+\.mjs/.test(f)) fs.rmSync(path.join(katalog, f), { force: true });
  }
  return wyniki.sort((a, b) => a.wejscie.localeCompare(b.wejscie));
}

export function katalogRoboczy(): string {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), "straznik-"));
  return k;
}
