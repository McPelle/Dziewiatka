// Łatka 1.17.1 — przeglądarka testowa skanera (Playwright + SwiftShader): mały serwer HTTP (strona testowa + pliki detektora
// z skaner-modele/ pod /skaner/, jak w grze), strona zbudowana esbuildem ze scripts/latka1171/strona/strona.ts.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const GRA = path.resolve(__dirname, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
export const TMP = process.env.L1171_TMP || (fs.existsSync(SCR) ? path.join(SCR, "l1171") : path.join(os.tmpdir(), "l1171"));

export interface Przegladarka {
  wywolaj<T>(f: string, ...a: unknown[]): Promise<T>;
  strona: { screenshot(o: object): Promise<unknown>; setContent(h: string): Promise<void>; setViewportSize(o: object): Promise<void>; evaluate<T>(f: string | ((...a: never[]) => T), a?: unknown): Promise<T> };
  zamknij(): Promise<void>;
}

export async function otworz(): Promise<Przegladarka> {
  fs.mkdirSync(TMP, { recursive: true });
  const js = path.join(TMP, "strona.js");
  await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(GRA, "scripts/latka1171/strona/strona.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
    loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" },
    plugins: [{ name: "zaslepka-wizerunku", setup(b: { onResolve: Function; onLoad: Function }) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
  const serwer = http.createServer((q, r) => {
    const u = decodeURIComponent((q.url || "/").split("?")[0]);
    const plik = u === "/" ? null : u === "/strona.js" ? js : u.startsWith("/skaner/") ? path.join(GRA, "skaner-modele", path.basename(u)) : null;
    if (u === "/") { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0d1117"><script src="strona.js"></script>`); return; }
    if (!plik || !fs.existsSync(plik)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": plik.endsWith(".js") || plik.endsWith(".cjs") ? "text/javascript" : "application/octet-stream" }); fs.createReadStream(plik).pipe(r);
  });
  await new Promise<void>((ok) => serwer.listen(0, "127.0.0.1", () => ok()));
  const port = (serwer.address() as { port: number }).port;
  let chromium: { launch(o: object): Promise<{ newPage(o: object): Promise<Przegladarka["strona"] & { goto(u: string): Promise<unknown>; waitForFunction(f: string, a: unknown, o: object): Promise<unknown>; on(e: string, f: (x: { message?: string; text?(): string; type?(): string }) => void): void }>; close(): Promise<void> }> };
  try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  p.on("pageerror", (e) => console.error("BŁĄD strony:", e.message));
  await p.goto(`http://127.0.0.1:${port}/`);
  await p.waitForFunction("window.gotowe === true", null, { timeout: 120000 });
  return {
    strona: p,
    wywolaj: <T>(f: string, ...a: unknown[]) => p.evaluate<T>(`(async () => window.${f}(...${JSON.stringify(a)}))()`),
    zamknij: async () => { await b.close(); serwer.close(); },
  };
}
