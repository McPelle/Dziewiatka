// Dwa palce naraz w meczu 3D: gałka trzymana jednym, przycisk wciśnięty drugim. Prawdziwy dotyk przeglądarki (CDP).
//   npx tsx scripts/sterowanie-dotyk/tester.ts [ścieżka/do/Sterowanie.tsx]
import path from "node:path"; import * as esbuild from "esbuild";
// @ts-ignore — moduł .mjs bez typów
import { playwright } from "../studio-meczu/urzadzenia.mjs";
const GRA = path.resolve(__dirname, "../.."), PLIK = path.resolve(process.argv[2] ?? GRA + "/src/ui/mecz3d/hud/Sterowanie.tsx");
(async () => {
  const w = await esbuild.build({
    stdin: { contents: `import React from "react"; import { createRoot } from "react-dom/client"; import { View } from "react-native"; import { Galka, PrzyciskiMeczu } from ${JSON.stringify(PLIK)};
      window.__z = []; const A = () => <View style={{ width: 956, height: 440 }}><Galka onZmiana={(x, y) => window.__z.push(["galka", +x.toFixed(2), +y.toFixed(2)])} /><PrzyciskiMeczu tryb="atak" onAkcja={(a) => window.__z.push(["akcja", a])} /></View>;
      createRoot(document.getElementById("root")).render(<A />);`, loader: "tsx", resolveDir: GRA },
    bundle: true, write: false, format: "iife", jsx: "automatic", platform: "browser", mainFields: ["browser", "module", "main"], resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".json"],
    define: { "process.env.NODE_ENV": '"development"', __DEV__: "true", global: "window" }, loader: { ".js": "jsx", ".png": "empty", ".webp": "empty", ".ttf": "empty" }, logLevel: "error",
    plugins: [{ name: "rn", setup(b) { b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" })); b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" })); } }],
  });
  const b = await playwright().chromium.launch({ headless: true }), c = await b.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true }), p = await c.newPage(), bledy: string[] = [];
  p.on("pageerror", (e: Error) => bledy.push(String(e).slice(0, 200)));
  await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root"></div>'); await p.addScriptTag({ content: w.outputFiles[0].text });
  await p.waitForSelector('[data-testid="galka"]', { timeout: 20000 }); await p.waitForTimeout(400);
  const cdp = await c.newCDPSession(p), dot = (type: string, t: [number, number, number][]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: t.map(([id, x, y]) => ({ id, x, y })) });
  const srodek = async (s: string) => { const r = (await p.locator(s).first().boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2] as const; };
  const zd = () => p.evaluate("window.__z.splice(0)") as Promise<unknown[][]>;
  let zle = 0; const ok = (n: string, x: boolean, d: unknown = "") => { if (!x) zle++; console.log(x ? "OK " : "BŁĄD", n, x ? "" : JSON.stringify(d)); };
  const G = [130, 320] as const, przyciski = await p.locator('[data-testid^="przycisk-"]').evaluateAll((e: Element[]) => e.map((x) => x.getAttribute("data-testid")!));
  await dot("touchStart", [[1, ...G]]); await dot("touchMove", [[1, G[0] + 50, G[1]]]); await p.waitForTimeout(60);
  let z = await zd(); ok("gałka rusza zawodnikiem", z.some((x) => x[0] === "galka" && (x[1] as number) > 0.5), z);
  for (const t of przyciski) {
    const [x, y] = await srodek(`[data-testid="${t}"]`); await dot("touchStart", [[1, G[0] + 50, G[1]], [2, x, y]]); await p.waitForTimeout(80); await dot("touchEnd", [[2, x, y]]); await p.waitForTimeout(60);
    z = await zd(); ok(`${t} przy trzymanej gałce`, z.some((q) => q[0] === "akcja" && `przycisk-${q[1]}` === t), z); ok(`  gałka nie puściła (${t})`, !z.some((q) => q[0] === "galka" && q[1] === 0 && q[2] === 0), z);
  }
  await dot("touchMove", [[1, G[0], G[1] - 50]]); await p.waitForTimeout(60); z = await zd(); ok("gałka działa dalej po przyciskach", z.some((q) => q[0] === "galka" && (q[2] as number) < -0.5), z);
  await dot("touchEnd", [[1, G[0], G[1] - 50]]); await p.waitForTimeout(60); z = await zd(); ok("puszczenie gałki zatrzymuje bieg", z.length > 0 && z.at(-1)![1] === 0 && z.at(-1)![2] === 0, z);
  ok("bez błędów strony", !bledy.length, bledy); await b.close(); console.log(zle ? `${zle} błędów` : "wszystko OK"); process.exit(zle ? 1 : 0);
})();
